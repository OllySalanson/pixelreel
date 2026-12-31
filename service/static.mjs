// The files the website is made of: its styles, scripts, fonts and pictures, the player's
// own modules, and the reels it plays. Only addresses that match a rule here are served, so
// nothing else in the project can be asked for. Text is sent compressed, and everything
// carries a tag, so a browser that already has a file is told so instead of sent it again.
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { brotliCompress, brotliCompressSync, constants, gzip, gzipSync } from 'node:zlib';
import { everyName } from '../scripts/voices.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

const TYPES = {
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.films': 'application/octet-stream', '.bin': 'application/octet-stream'
};
const TEXT = new Set(['.css', '.js', '.json', '.svg', '.txt', '.webmanifest']);

const DAY = 24 * 3600, YEAR = 365 * DAY;
const NAME = '[A-Za-z0-9][A-Za-z0-9._-]*';

/**
 * What may be served: the address it must match, and how long a browser may keep it. Fonts
 * and recordings never change under the same name (a clip is named after its words), so
 * they are kept for good, and pictures are checked again after a day. Scripts, styles and a
 * reel's words and the list of its recordings (0) are checked with the service every time
 * (a tag that has not changed costs only a "you have it"). Every page asks for its scripts and
 * styles by an address with their version in it (CODE_AT, below), where they are kept for good.
 */
const RULES = [
  [new RegExp(`^/site/fonts/${NAME}\\.woff2$`), YEAR],
  [new RegExp(`^/site/(?:css|js)/${NAME}\\.(?:css|js)$`), 0],
  [new RegExp(`^/site/art/${NAME}\\.(?:png|jpg|webp|svg|ico|webmanifest|mp3|mp4|films)$`), DAY],
  [/^\/site\/art\/reader\.bin$/, DAY],   // what reads a line of print on a photo (site/js/reader.js)
  [new RegExp(`^/src/${NAME}\\.js$`), 0],
  [/^\/fonts\/orange-kid\.woff2$/, YEAR],
  [/^\/reels\/[a-z0-9][a-z0-9-]{0,63}\/reel\.json$/, 0],
  [/^\/reels\/[a-z0-9][a-z0-9-]{0,63}\/audio\/manifest\.json$/, 0],
  [/^\/reels\/[a-z0-9][a-z0-9-]{0,63}\/audio\/[A-Za-z0-9_-]{1,64}\.mp3$/, YEAR]
];

/**
 * A few files asked for at the top of the site, and where they really are. The service worker
 * is one: a browser lets it look after the pages beside and below its own address, so it
 * has to be at the top.
 */
const ALIASES = { '/favicon.ico': '/site/art/favicon.ico', '/sw.js': '/site/js/sw.js' };

const files = new Map();

/**
 * The file at address `path`, if the site serves it: { bytes, type, tag, keep } and, for
 * text, `br` and `gzip`. Null if there is no such file or it is not the site's to serve.
 * Read once and kept, until the file on disk changes.
 */
export function staticFile(path) {
  path = ALIASES[path] ?? path;
  const rule = RULES.find(([pattern]) => pattern.test(path));
  if (!rule) return null;
  const file = join(ROOT, path);
  let stat;
  try { stat = statSync(file); } catch { return renamed(path); }
  if (!stat.isFile()) return null;
  const kept = files.get(path);
  if (kept && kept.mtimeMs === stat.mtimeMs && kept.size === stat.size) return kept;
  const bytes = readFileSync(file), ext = extname(file);
  const bare = { '.css': bareCss, '.js': bareJs }[ext];   // their notes are for whoever changes them
  const tag = tagOf(bytes), entry = Object.assign(TEXT.has(ext) ? squeezed(bytes, { bare, tag: bare && tag }) : { bytes }, { type: TYPES[ext], keep: rule[1], mtimeMs: stat.mtimeMs, size: stat.size, tag });
  files.set(path, entry);
  return entry;
}

const SOUND = /^\/reels\/([a-z0-9-]+)\/audio\/([0-9a-f]{16}\.mp3)$/;
/**
 * The same line as it is recorded now, for a recording asked for by a name it had before every narrator was as loud as the next
 * (24 Dec 2026), or at another pace (26 and 31 Dec 2026): a page that was open as the new ones went live asks for it so, and heard nobody at all. Null for any other.
 */
function renamed(path) {
  const [, reel, file] = SOUND.exec(path) ?? [], manifest = reel && staticFile(`/reels/${reel}/audio/manifest.json`);
  if (!manifest) return null;
  const { clips = [], ...by } = JSON.parse(manifest.bytes), now = clips.find(({ text }) => everyName(text, by).includes(file))?.file;
  return now && now !== file ? staticFile(`/reels/${reel}/audio/${now}`) : null;
}

/**
 * Styles as a browser needs them: without their notes (comments), which were more than half
 * of site.css even compressed (41 kilobytes with them, 18 without), all sent before a page can be drawn. On
 * a phone on a slow connection that drew the page a second later (round P18 on a phone).
 * A note between two words leaves a space, so they stay two; quoted text is left as it is.
 */
export function bareCss(css) {
  let out = '', i = 0;
  while (i < css.length) {
    const c = css[i];
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== c && css[j] !== '\n') j += css[j] === '\\' ? 2 : 1;
      out += css.slice(i, j + 1);
      i = j + 1;
    } else if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end < 0 ? css.length : end + 2;
      if (out && !/\s$/.test(out) && i < css.length && !/\s/.test(css[i])) out += ' ';
    } else {
      out += c;
      i++;
    }
  }
  return out.replace(/[ \t]+$/gm, '').replace(/\n{2,}/g, '\n');
}

/** What runs on with nothing in it for bareJs to look at, and what a word is made of. */
const PLAIN = /[^/"'`{}\n]+/y, WORD = /[\w$]/;

/** After one of these words a `/` begins a pattern, as after a sign; after any other word, a number or a closing bracket it divides. */
const BEFORE_PATTERN = new Set(['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do', 'await', 'yield', 'instanceof']);

/**
 * A script as a browser needs it: without its notes (comments), which were a third of the 627 kilobytes of scripts the front page
 * asks for, compressed (24 Dec 2026). Every line stays where it was, so a fault a browser tells of still names the line in the file.
 * What is quoted, in a pattern (`/like this/`) or in a template's words is left as it is. It knows a pattern from a division by what stands
 * before the `/`: right for every script the site serves, which test/service.test.js reads both ways, and that is where a new one would fail.
 */
export function bareJs(js) {
  let out = '', gap = '', i = 0, last = '';   // `gap` is the spaces not yet needed, `last` the last word or sign that was not a space or a note
  const open = [];   // for each `{` still open: whether it began a place in a template's words
  /** Takes what runs from here to `end` as it is. */
  const take = (end) => { out += gap + js.slice(i, end); gap = ''; i = end; };
  /** A template's words, from here to the next place in them, or to their end. */
  const words = () => {
    let j = i;
    while (j < js.length && js[j] !== '`' && !(js[j] === '$' && js[j + 1] === '{')) j += js[j] === '\\' ? 2 : 1;
    if (js[j] === '$') { open.push(true); last = '{'; take(j + 2); } else { last = '`'; take(j + 1); }
  };
  while (i < js.length) {
    const c = js[i], next = js[i + 1];
    if (c === '/' && next === '/') {
      const end = js.indexOf('\n', i);
      i = end < 0 ? js.length : end;
    } else if (c === '/' && next === '*') {
      const end = js.indexOf('*/', i + 2), stop = end < 0 ? js.length : end + 2, lines = js.slice(i, stop).replace(/[^\n]+/g, '');
      if (lines) { out += lines; gap = ''; } else gap ||= ' ';   // two lines stay two, and two words
      i = stop;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < js.length && js[j] !== c) j += js[j] === '\\' ? 2 : 1;
      take(j + 1);
      last = c;
    } else if (c === '`') {
      take(i + 1);
      words();
    } else if (c === '/' && (/[(,=:[!&|?{};+\-*%<>~^/]/.test(last || ';') || BEFORE_PATTERN.has(last)) && !/(?:\+\+|--)$/.test(out.slice(-2))) {   // `n++ / 2` divides
      let j = i + 1, inSet = false;
      while (j < js.length && (inSet || js[j] !== '/')) {
        if (js[j] === '[') inSet = true;
        else if (js[j] === ']') inSet = false;
        j += js[j] === '\\' ? 2 : 1;
      }
      take(j + 1);
      last = ')';   // a pattern is a thing, and what follows a thing divides it
    } else if (c === '\n') {
      out += c;
      gap = '';
      i++;
    } else if (c === '{' || c === '}' || c === '/') {
      last = c;
      if (c === '{') open.push(false);
      const ends = c === '}' && open.pop();
      take(i + 1);
      if (ends) words();
    } else {   // the rest of the line, up to the next of those above
      PLAIN.lastIndex = i;
      const run = PLAIN.exec(js)[0], said = run.trimEnd();
      if (said) {
        let j = said.length - 1;
        while (j > 0 && WORD.test(said[j]) && WORD.test(said[j - 1])) j--;
        last = said.slice(j);
        take(i + said.length);
      }
      const spaces = run.slice(said.length);
      gap += spaces;
      i += spaces.length;
    }
  }
  return out;
}

/**
 * A script or styles, at the address every page asks for it by: `/v/<version>/site/js/main.js`, the version that of all of them
 * together (codeVersion). They have to be of one version with the page and with each other, and an address that never
 * means anything else is the one thing no browser, and no keeper of pages (site/js/sw.js), can get wrong. Named the
 * same from one version to the next, a new page was given an old script twice: from the browser's own copy (16 Dec 2026), and from
 * the kept one where the new could not be fetched that moment, which left the new Sign in button dead (23 Dec 2026). A
 * script that imports another does so by where it stands beside it, so that one is of the same version too.
 */
const CODE = new RegExp(`^/(?:site/css/${NAME}\\.css|(?:site/js|src)/${NAME}\\.js)$`), CODE_AT = /^\/v\/([A-Za-z0-9_-]{12})(\/.+)$/;
const CODE_IN = ['/site/css', '/site/js', '/src'];

/** The version last worked out, and when: every page and script asks for it, and it takes a look at every one of the files. */
let known = null;

/** The address of each of the site's scripts and styles, in the order their version is made in. */
const codePaths = () => CODE_IN.flatMap((folder) => readdirSync(join(ROOT, folder)).sort().map((name) => `${folder}/${name}`).filter((path) => CODE.test(path)));

/** The version of the site's scripts and styles, all of them together: it changes as any one of them does, within a second. */
export function codeVersion() {
  if (known && performance.now() - known.at < 1000) return known.version;
  const tags = codePaths().map((path) => path + staticFile(path).tag);
  known = { version: createHash('sha256').update(tags.join('\n')).digest('base64url').slice(0, 12), at: performance.now() };
  return known.version;
}

/** `html`, a page's, with each script and style it names asked for by `version`. */
export const ofVersion = (html, version) => html.replace(/(\s(?:href|src)=")(\/[^"?#]+)(?=")/g, (all, before, path) => (CODE.test(path) ? `${before}/v/${version}${path}` : all));

/** What boot.js, the first script of a page, begins with where that page is of another version than this copy of the service: it loads the page anew (loadAnew there). */
const GONE = 'globalThis.pixelreelGone = true;\n';

/** A tag that changes when the bytes do, for a browser to say which copy it has. */
export const tagOf = (bytes) => `"${createHash('sha256').update(bytes).digest('base64url').slice(0, 20)}"`;

/** Text of so many bytes or fewer is sent as it is. */
const TINY = 512;

/**
 * How hard the best way squeezes what is kept. One more, 9, makes the front page's 97 scripts and styles 519 KB and not 520, for a second of the one
 * processor every visitor waits on, and not a fifth of one (24 Dec 2026).
 */
const KEPT = 8;

/** Where the image has the site's scripts and styles squeezed already (keptSqueezed), each by its tag; there is none on a computer somebody works on. */
export const squeezedIn = { folder: join(ROOT, '.squeezed') };

/** How they are made here: a name made any other way is another file's, so one squeezed by other rules than these is never sent. */
let how = null;
const squeezedName = (tag, way) => `${tag.replaceAll('"', '')}-${(how ??= tagOf(readFileSync(fileURLToPath(import.meta.url))).slice(1, 13))}.${way}`;

/** Bytes, less what `bare` takes out of them, and the same compressed two ways, `br` and `gzip`: each made the first time it is asked for, and kept, or as the image has it by its `tag`. */
class Squeezed {
  #bytes;
  #bare;
  #tag;
  #br = null;
  #gzip = null;
  constructor(bytes, bare = null, tag = null) { this.#bytes = bytes; this.#bare = bare; this.#tag = tag; }
  get bytes() {
    if (this.#bare) { this.#bytes = Buffer.from(this.#bare(this.#bytes.toString('utf8'))); this.#bare = null; }
    return this.#bytes;
  }
  get br() { return (this.#br ??= this.#made('br') ?? brotliCompressSync(this.bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: KEPT } })); }
  get gzip() { return (this.#gzip ??= this.#made('gzip') ?? gzipSync(this.bytes, { level: 9 })); }
  #made(way) {
    if (!this.#tag) return null;
    try { return readFileSync(join(squeezedIn.folder, squeezedName(this.#tag, way))); } catch { return null; }
  }
}

/** Squeezes every script and style of the site into `folder`, as the image is built (Dockerfile): on the service that has just woken, whoever woke it waited half a second for that. Gives how many. */
export function keptSqueezed(folder = squeezedIn.folder) {
  mkdirSync(folder, { recursive: true });
  const paths = codePaths().filter((path) => 'br' in staticFile(path));
  for (const path of paths) for (const way of ['br', 'gzip']) {
    const file = join(folder, squeezedName(staticFile(path).tag, way));
    writeFileSync(`${file}.part`, staticFile(path)[way]);
    renameSync(`${file}.part`, file);   // whole or not at all: half of one, had this been stopped, was sent as it was
  }
  return paths.length;
}

/**
 * Text that is kept and sent again and again: { bytes }, without what `bare` takes out of it, and, unless it is tiny, `br` and `gzip`. None is made before a
 * browser that takes it asks: the first page after the service woke waited for every script and style of the site to be squeezed both ways, a second and more,
 * though all it wanted of them was their version (24 Dec 2026), and then for the notes to be taken out of them all, a third of one (25 Dec 2026).
 */
export function squeezed(text, { bare = null, tag = null } = {}) {
  const bytes = Buffer.from(text);
  return bytes.length <= TINY ? { bytes: bare ? Buffer.from(bare(bytes.toString('utf8'))) : bytes } : new Squeezed(bytes, bare, tag);
}

/**
 * Text written for this one answer, for sendSqueezed: compressed the one way the browser that asks takes, and quickly, as everybody else waits on
 * it. A drawn reel's 200 KB (docs/service.md, "Drawn answers") is 85 KB after 5 ms, where the best `br` can do is 83 KB after 64; a reel's page
 * is 9.4 KB after 1 ms, where the best is 8.6 KB after 16, and both ways were made of it for everybody who opened it (24 Dec 2026).
 */
export function squeezedNow(req, text) {
  const bytes = Buffer.from(text), accepts = String(req.headers['accept-encoding'] ?? '');
  if (bytes.length <= TINY) return { bytes };
  if (/\bbr\b/.test(accepts)) return { bytes, br: brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } }) };
  return /\bgzip\b/.test(accepts) ? { bytes, gzip: gzipSync(bytes) } : { bytes };
}

/** Sends `entry` (from squeezed, or squeezedNow) compressed the best way the browser takes, or as it is. */
export function sendSqueezed(req, res, status, entry, headers) {
  const accepts = String(req.headers['accept-encoding'] ?? '');
  const coding = 'br' in entry && /\bbr\b/.test(accepts) ? 'br' : 'gzip' in entry && /\bgzip\b/.test(accepts) ? 'gzip' : null;
  const body = coding ? entry[coding] : entry.bytes;
  res.writeHead(status, { ...headers, ...(coding ? { 'content-encoding': coding } : {}), ...('br' in entry || entry.bytes.length > TINY ? { vary: 'accept-encoding' } : {}), 'content-length': body.length });
  res.end(req.method === 'HEAD' ? undefined : body);
}

/** Sends `entry` as sendSqueezed does, with its tag: a browser that has it already is told so, and sent nothing again. */
export function sendTagged(req, res, entry, headers) {
  const tagged = { ...headers, etag: (entry.tag ??= tagOf(entry.bytes)) };
  if (req.headers['if-none-match'] === entry.tag) { res.writeHead(304, tagged).end(); return; }
  sendSqueezed(req, res, 200, entry, tagged);
}

/**
 * What draws a PDF's pages in the box (site/js/pages.js): Mozilla's PDF.js as it is installed here, by its version, so it never changes under the same address. It is two megabytes, so
 * it is compressed once, off the service's one thread, and whoever asks waits for that and nobody else does.
 */
const READER_AT = /^\/site\/pdf\/(\d+\.\d+\.\d+)\/(pdf(?:\.worker)?\.min\.mjs)$/, READER_IN = join(ROOT, 'node_modules/pdfjs-dist'), readers = new Map();
async function readerFile(version, name) {
  if (JSON.parse(await readFile(join(READER_IN, 'package.json'), 'utf8')).version !== version) return null;
  const bytes = await readFile(join(READER_IN, 'legacy/build', name)), [br, zipped] = await Promise.all([promisify(brotliCompress)(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }), promisify(gzip)(bytes)]);
  return { bytes, br, gzip: zipped };
}
/** Answers a GET or HEAD for it, or returns false, having sent nothing, where `path` is not that. */
export async function sendReader(req, res, path, safe = {}) {
  const [, version, name] = READER_AT.exec(path) ?? [];
  if (!name) return false;
  if (!readers.has(path)) readers.set(path, readerFile(version, name).catch(() => null));
  const file = await readers.get(path);
  if (!file) { readers.delete(path); return false; }
  sendSqueezed(req, res, 200, file, { ...safe, 'content-type': TYPES['.js'], 'cache-control': `public, max-age=${YEAR}, immutable` });
  return true;
}

/**
 * Answers a GET or HEAD for one of the site's files. `safe` are headers every answer
 * carries; with `fresh`, browsers are told to check for a newer copy every time (for working
 * on the site). Returns false, having sent nothing, if `path` is not one of the site's files.
 */
export function sendStatic(req, res, path, safe = {}, fresh = false) {
  const [, version, code] = CODE_AT.exec(path) ?? [];
  if (version && !CODE.test(code)) return false;
  const file = staticFile(code ?? path);
  if (!file) return false;
  if (version && version !== codeVersion()) {
    // a page kept or open since before this version, or of the next, as a deploy hands over: never a script of this one in its place
    if (code !== '/site/js/boot.js') return false;
    sendSqueezed(req, res, 200, squeezed(GONE + file.bytes), { ...safe, 'content-type': file.type, 'cache-control': 'no-store' });
    return true;
  }
  const most = version ? YEAR : file.keep, keep = fresh || !most ? 'no-cache' : `public, max-age=${most}${most >= YEAR ? ', immutable' : ''}`;
  const headers = { ...safe, 'content-type': file.type, etag: file.tag, 'cache-control': keep };
  if (req.headers['if-none-match'] === file.tag) { res.writeHead(304, headers).end(); return true; }
  if ('br' in file) sendSqueezed(req, res, 200, file, headers);
  else sendBytes(req, res, file.bytes, headers);   // sound and pictures: as they are, a part at a time if asked
  return true;
}

/** Sends `bytes` with `headers`, answering Range requests so audio and video can seek. */
export function sendBytes(req, res, bytes, headers) {
  headers = { ...headers, 'accept-ranges': 'bytes' };
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  if (range && (range[1] || range[2])) {
    const size = bytes.length;
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end || start >= size) { res.writeHead(416, { ...headers, 'content-range': `bytes */${size}` }).end(); return; }
    res.writeHead(206, { ...headers, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1 });
    res.end(req.method === 'HEAD' ? undefined : bytes.subarray(start, end + 1));
    return;
  }
  res.writeHead(200, { ...headers, 'content-length': bytes.length });
  res.end(req.method === 'HEAD' ? undefined : bytes);
}
