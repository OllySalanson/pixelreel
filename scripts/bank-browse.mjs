// The picture bank on one page, for looking through it on this computer (docs/bank.md,
// "Looking through it"): npm run bank -- browse
//
// A small web server on 127.0.0.1 only, never part of the website and never deployed
// (.dockerignore leaves it out of the image). It reads the bank's own files each time the page
// asks, so the page is never out of step and there is no copy of the bank to keep: the page
// (scripts/bank-browse/) asks again every few seconds and draws itself afresh when a file has
// changed. The one thing it writes is a flag on a picture, through flag() in scripts/bank.mjs.
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PALETTE } from '../src/palette.js';
import { DRAWN_MAX } from '../src/stage.js';
import { BANK_DIR, PLACE_GROUP, readNames, readPictures } from '../service/bank.mjs';
import { bankCounts, COVERAGE, FLAGS, flag, leftOut, printOf, readCoverage, readFlags, readTried } from './bank.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..');

/** The port the page is at unless another is asked for, so the same address finds it each time. */
export const PORT = 8077;

/** How many ports after the first are tried when one is in use. */
const PORTS_TRIED = 10;

/** The files the server hands out besides the bank itself: the page, and its letters. */
const FILES = {
  '/': [join(HERE, 'bank-browse', 'index.html'), 'text/html; charset=utf-8'],
  '/browse.js': [join(HERE, 'bank-browse', 'browse.js'), 'text/javascript; charset=utf-8'],
  '/browse.css': [join(HERE, 'bank-browse', 'browse.css'), 'text/css; charset=utf-8'],
  '/lexend.woff2': [join(ROOT, 'site', 'fonts', 'lexend.woff2'), 'font/woff2']
};

/** Only the page's own files run in it: nothing from elsewhere, nothing written into it. */
const POLICY = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

/**
 * Everything the page shows, read from the bank in `dir` as it is now:
 *   palette, size     the palette's letters and the biggest a picture may be, to draw with
 *   counts            bankCounts(): each group's and the whole bank's numbers
 *   things            every listed name, group by group in the order of the lists, each
 *                     { group, name, says, words, state } where state is 'drawn' (with its rows,
 *                     colours, by, day, seen and print, `drawing`, and `flagged`, when, if it is
 *                     flagged), 'left' (still to draw) or 'gave-up' (no brief asks for it any more);
 *                     `tries` is what drawings of it that nobody knew were taken for, and
 *                     `place` is there for a place (the places group), as big as a whole scene
 *   coverage          readCoverage(), or null
 */
export function bankView(dir = BANK_DIR) {
  const pictures = new Map(readPictures(dir).filter((picture) => picture.broken === undefined && Array.isArray(picture.rows)).map((picture) => [picture.name, picture]));
  const tried = readTried(dir), out = leftOut(dir), flags = readFlags(dir);
  const things = readNames(dir).filter((entry) => entry.broken === undefined && typeof entry.name === 'string').map(({ group, name, says, words }) => {
    const thing = { group, name, says: String(says ?? ''), words: Array.isArray(words) ? words : [], ...(group === PLACE_GROUP ? { place: true } : {}) }, picture = pictures.get(name);
    const tries = (tried.get(name) ?? []).map((one) => String(one.seen ?? ''));
    if (tries.length && !picture) thing.tries = tries;
    if (!picture) return { ...thing, state: out.has(name) ? 'gave-up' : 'left' };
    const drawing = printOf(picture), flagged = flags.get(name);
    return {
      ...thing, state: 'drawn', rows: picture.rows, ...(picture.colours ? { colours: picture.colours } : {}), by: picture.by, day: picture.day, seen: picture.seen, drawing,
      ...(flagged?.drawing === drawing ? { flagged: flagged.at } : {})
    };
  });
  return { palette: PALETTE, size: { cols: DRAWN_MAX.cols, rows: DRAWN_MAX.rows }, counts: bankCounts(dir), things, coverage: readCoverage(dir).coverage };
}

/** A tag for the bank as it is now, from its files' sizes and times: the page is sent nothing new while it stays the same. */
export function bankTag(dir = BANK_DIR) {
  const parts = [];
  const look = (file) => { try { const { size, mtimeMs } = statSync(join(dir, file)); parts.push(`${file}:${size}:${mtimeMs}`); } catch { /* not there: nothing to add */ } };
  for (const folder of ['names', 'pictures']) {
    let files = [];
    try { files = readdirSync(join(dir, folder)).filter((file) => file.endsWith('.jsonl')).sort(); } catch { /* not there */ }
    for (const file of files) look(join(folder, file));
  }
  for (const file of ['tried.jsonl', FLAGS, COVERAGE]) look(file);
  let hash = 2166136261;
  for (const ch of parts.join('|')) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619) >>> 0;
  return `"${hash.toString(36)}-${parts.length}"`;
}

/** Whether a request is meant for this server on this computer, not a page elsewhere reaching it by a name that leads here. */
const ownHost = (host) => /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(String(host ?? ''));

/** Reads a small JSON body: null if it is not one. */
async function bodyOf(req) {
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 4096) return null;
  }
  try { return JSON.parse(text); } catch { return null; }
}

/**
 * The server for the bank in `dir`: the page, the bank as it is now (GET /bank.json), and a
 * flag on a picture (POST /flag { name, drawing, on }). Not yet listening.
 */
export function browseServer({ dir = BANK_DIR, log = () => {} } = {}) {
  return createServer(async (req, res) => {
    const send = (status, body, type = 'application/json; charset=utf-8', more = {}) => {
      res.writeHead(status, { 'content-type': type, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', ...more });
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    const answer = (status, value) => send(status, JSON.stringify(value));
    try {
      if (!ownHost(req.headers.host)) return answer(403, { error: 'this page is for this computer only' });
      const path = new URL(req.url, 'http://127.0.0.1').pathname;
      if (req.method === 'POST' && path === '/flag') {
        // only the page itself: another site's page cannot send JSON here without asking first, and is never answered
        if (req.headers.origin !== undefined && !ownHost(String(req.headers.origin).replace(/^http:\/\//, ''))) return answer(403, { error: 'only the bank\'s own page may flag a picture' });
        if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) return answer(415, { error: 'send JSON' });
        const body = await bodyOf(req);
        if (typeof body?.name !== 'string' || (body.drawing !== undefined && typeof body.drawing !== 'string')) return answer(400, { error: 'send { "name", "drawing", "on" }' });
        try {
          const flagged = flag(body.name, { dir, on: body.on !== false, drawing: body.drawing });
          log(flagged ? `flagged ${body.name} to be drawn again` : `took the flag off ${body.name}`);
          return answer(200, { flag: flagged });
        } catch (err) {
          if (err.code === 'missing') return answer(404, { error: err.message });
          if (err.code === 'redrawn') return answer(409, { error: err.message });
          throw err;
        }
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return answer(405, { error: 'the page only looks, and flags' });
      if (path === '/bank.json') {
        const tag = bankTag(dir);
        if (req.headers['if-none-match'] === tag) return send(304, undefined, undefined, { etag: tag });
        return send(200, JSON.stringify(bankView(dir)), undefined, { etag: tag });
      }
      const file = FILES[path];
      if (!file) return answer(404, { error: 'not here' });
      return send(200, readFileSync(file[0]), file[1], { 'content-security-policy': POLICY });
    } catch (err) {
      log(`bank browser: ${err.stack ?? err.message}`);
      return answer(500, { error: err.message });
    }
  });
}

/** Opens `url` in this computer's own browser, wherever this runs: Windows's under WSL. Says nothing if it cannot. */
export function openInBrowser(url) {
  let wsl = false;
  try { wsl = process.platform === 'linux' && /microsoft/i.test(readFileSync('/proc/version', 'utf8')); } catch { /* not Linux as we know it */ }
  // the address is ours, with no space or & in it, so start needs no quoted title before it
  const [command, args] = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' || wsl ? ['cmd.exe', ['/c', 'start', url]] : ['xdg-open', [url]];
  try {
    spawn(command, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
  } catch { /* the address is printed for whoever cannot be shown it */ }
}

/** Listens on the first free port from `port`, on this computer only. Resolves to the port. */
function listen(server, port) {
  return new Promise((resolve, reject) => {
    const attempt = (at) => {
      const failed = (err) => (err.code === 'EADDRINUSE' && at < port + PORTS_TRIED ? attempt(at + 1) : reject(err));
      server.once('error', failed);
      server.listen(at, '127.0.0.1', () => { server.off('error', failed); resolve(server.address().port); });
    };
    attempt(port);
  });
}

/** npm run bank -- browse: serves the bank in `dir` and opens it, until stopped. */
export async function browse({ dir = BANK_DIR, port, open = true } = {}) {
  const asked = port === undefined ? PORT : Number(port);
  if (!Number.isInteger(asked) || asked < 1 || asked > 65535) throw new Error(`"${port}" is not a port: npm run bank -- browse --port 8078`);
  const server = browseServer({ dir, log: (line) => console.log(line) });
  const at = await listen(server, asked), url = `http://127.0.0.1:${at}/`;
  console.log(`The picture bank is at ${url} (Ctrl+C stops it)`);
  if (open) openInBrowser(url);
  return server;
}
