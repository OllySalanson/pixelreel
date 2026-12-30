// Every visit (scripts/visit.mjs) leaves the seller's line out of what it saves and says: stills, films, words and files.
// .github/workflows/visit.yml puts this in before a visit's own script, in every program of Node's it starts (NODE_OPTIONS),
// and runs it by itself twice:
//
//   node left-out.mjs from <address>   before the visit: has GitHub leave it out of the log too, whatever prints it
//   node left-out.mjs over <folder>    after it: goes over what was saved, before that is handed back
//
// A page's own mark says what it is ([[words]] in a page of service/site.mjs). Playwright's browsers and Node's own fetch are
// looked after by themselves. A visit that brings a browser of its own takes this file with it (scripts/visit-older-iphones.sh),
// and one that does not is given no way to the live site: it visits the stand (--stand).
//
// And every browser it opens says that it is ours (OURS, site/js/count.js), as the owner's own do, and
// nothing it tells that count is sent, so no visit is counted as a person on the live site. One that hid that a program worked it, and meant to stop what its pages send, put five people who were
// nobody in the count: Safari's engine sends some of it past Playwright (29 Dec 2026).
/* global document, location, MutationObserver */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

export const MARK = 'data-nosnippet', SAYS = 'left out of visits';
/** What a browser of ours keeps, so that nobody counts it: OURS in site/js/count.js, which this file goes without. */
export const OURS = 'pixelreel-ours';
/** Where Stripe shows a receipt, a bill or a page to pay on. No page there is ours to mark, so a visit reaches none of them. */
export const RECEIPTS = ['billing', 'buy', 'checkout', 'files', 'invoice', 'pay', 'receipts'].map((name) => `${name}.stripe.com`);
/** Those of a visit's files that hold no words: pictures, films, sounds and letters. */
const SHOWN = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.ico', '.webm', '.mp4', '.mov', '.mp3', '.wav', '.woff', '.woff2', '.ttf'];
const PACKED = ['.zip', '.gz', '.tgz', '.br', '.7z', '.bz2', '.xz'];
/** Where `from` writes what it found: beside this file, so never in the visit's folder. */
const FOUND = new URL('left-out.json', import.meta.url);

const known = existsSync(FOUND) ? JSON.parse(readFileSync(FOUND, 'utf8')) : [];
const marked = new RegExp(`(<([a-z][a-z0-9]*)\\b[^<>]*\\b${MARK}\\b[^<>]*>)([\\s\\S]*?)(?=<\\\\*/\\2\\b)`, 'gi');
/** `words` as they may stand anywhere, in a page's own letters as well. */
const spelt = (words) => words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+').replaceAll('&', '&(?:amp;)?').replaceAll('\'', '(?:\'|&#39;|&apos;)');
/**
 * `html`, on its own or inside something else that was saved, with nothing in what is marked, and with none of `lines`, where
 * no mark is left to know them by.
 */
export const leaveOut = (html, lines = known) => lines.reduce((all, line) => all.replace(new RegExp(spelt(line), 'gi'), SAYS), html.replace(marked, `$1${SAYS}`));

const plain = (html) => html.replace(/<br\b[^<>]*>/gi, '\n').replace(/<[^<>]*>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&(?:amp|lt|gt|quot|apos);/g, (one) => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': '\'' })[one]);
/** What `page` marks, longest first: each whole, each part of it between commas, and a street without its number. Nothing the page says elsewhere, or a visit would lose that as well. */
export function linesOf(page) {
  const rest = plain(leaveOut(page, [])).toLowerCase(), lines = [...page.matchAll(marked)].flatMap(([, , , inside]) => [plain(inside), ...plain(inside).split(/[,\n]/)]).flatMap((one) => [one, one.replace(/^\s*\d+[a-z]?\s+/i, '')]).map((one) => one.replace(/\s+/g, ' ').trim());
  return [...new Set(lines)].filter((one) => one.length > 4 && !rest.includes(one.toLowerCase())).sort((a, b) => b.length - a.length);
}
/** What tells GitHub to leave `lines` out of the log, as they are and as a page is written. */
export const unsaid = (lines) => [...new Set(lines.flatMap((one) => [one, one.replaceAll('&', '&amp;'), one.replaceAll('&', '&amp;').replaceAll('\'', '&#39;')]))].map((one) => `::add-mask::${one}`);

/** In a page, before anything of its own runs: what is marked is emptied as it comes, before it is ever drawn. */
export function emptyIt([mark, says]) {
  const empty = () => { for (const one of document.querySelectorAll(`[${mark}]`)) if (one.textContent && one.textContent !== says) one.textContent = says; };
  new MutationObserver(empty).observe(document, { childList: true, subtree: true, characterData: true });
  empty();
}

/** In a page, before anything of its own runs: this browser is ours, and is not counted. And nothing is sent to the count, should the visit wipe what is kept. Not on the stand, where a visit may be there to see the count. */
export function saysOurs(name) {
  if (/^(?:localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;
  try { localStorage.setItem(name, 'yes'); } catch { /* it keeps nothing */ }
  const ask = globalThis.fetch.bind(globalThis);
  globalThis.fetch = (to, ...how) => (new URL(to?.url ?? to, location.href).pathname === '/came' ? Promise.resolve(new Response(null, { status: 204 })) : ask(to, ...how));
}

const isPage = (type) => /\b(?:html|xml)\b/i.test(type ?? '');
/** `proto`'s body(), which its text() and json() read, without what is marked. */
function quieten(proto) {
  if (Object.hasOwn(proto, 'leavesOut')) return;
  const { body } = proto;
  Object.assign(proto, { leavesOut: true, async body() { const all = await body.call(this); return isPage(this.headers()['content-type']) ? Buffer.from(leaveOut(all.toString())) : all; } });
}

/** `request`, what asks for a page with no browser, whose pages come without it. */
export function quietAsk(request) {
  const ask = request.fetch.bind(request);
  for (const [name, how] of Object.entries({ fetch: {}, get: { method: 'GET' }, post: { method: 'POST' } })) {
    request[name] = async (address, more) => { const res = await ask(address, { ...more, ...how }); quieten(Object.getPrototypeOf(res)); return res; };
  }
  return request;
}

/** `context`, a new one of a browser's, made to leave it out. With its scripts off a page cannot empty itself, so it is handed over empty. */
export async function quietly(context, { javaScriptEnabled = true } = {}) {
  if (context.leavesOut) return context;
  context.leavesOut = true;
  await context.addInitScript(emptyIt, [MARK, SAYS]);
  await context.addInitScript(saysOurs, OURS);
  context.once('response', (res) => quieten(Object.getPrototypeOf(res)));
  quietAsk(context.request);
  if (!javaScriptEnabled) {
    await context.route(() => true, async (route) => {
      if (route.request().resourceType() !== 'document') return route.fallback();
      const res = await route.fetch().catch(() => null);
      return res ? route.fulfill({ response: res, body: leaveOut(await res.text()) }) : route.abort();
    });
    quietRoutes(context);
    context.on('page', quietRoutes);
  }
  return context;
}

/** `on`, a context or a page whose scripts are off: whatever a visit's own route does with a page, it is handed over without it. */
function quietRoutes(on) {
  const add = on.route.bind(on);
  on.route = (which, hand, how) => add(which, (route, asked) => hand(asked.resourceType() === 'document' ? quietRoute(route) : route, asked), how);
}
const quietRoute = (route) => new Proxy(route, {
  get(on, name) {
    if (name === 'continue') return (how) => on.fallback(how);   // to the one above, which was there first
    if (name === 'fulfill') return async (how = {}) => on.fulfill({ ...how, path: undefined, body: leaveOut(`${how.body ?? (how.path ? readFileSync(how.path) : await how.response?.text()) ?? ''}`) });
    return typeof on[name] === 'function' ? on[name].bind(on) : on[name];
  }
});

/** `kind`, one of Playwright's three browsers, whose every new context leaves it out, however it is come by. */
export function quietBrowser(kind) {
  const quiet = (browser) => {
    const fresh = browser.newContext.bind(browser);
    browser.newContext = async (how) => quietly(await fresh(how), how);
    return browser;
  };
  for (const name of ['launch', 'connect']) {
    const was = kind[name].bind(kind);
    kind[name] = async (...given) => quiet(await was(...given));
  }
  const over = kind.connectOverCDP.bind(kind), kept = kind.launchPersistentContext.bind(kind);
  kind.connectOverCDP = async (...given) => { const browser = quiet(await over(...given)); await Promise.all(browser.contexts().map((one) => quietly(one))); return browser; };
  kind.launchPersistentContext = async (folder, how) => quietly(await kept(folder, how), how);
  return kind;
}

/** `ask`, a fetch, whose pages come without it. */
export const quietFetch = (ask) => async (...given) => {
  const res = await ask(...given);
  if (!isPage(res.headers.get('content-type'))) return res;
  const { text } = res;
  return Object.assign(res, { text: async () => leaveOut(await text.call(res)), arrayBuffer: async () => new TextEncoder().encode(leaveOut(await text.call(res))).buffer });
};

/** Goes over all that a visit saved in `folder`: whatever may hold words loses what is marked, and `lines`; a bundle that holds one is not kept. Gives back the names of those it changed. */
export function tidy(folder, { lines = known, inside = (file) => (/z$/.test(file) ? gunzipSync(readFileSync(file)) : execFileSync('unzip', ['-p', file], { maxBuffer: 1024 ** 3 })) } = {}) {
  const changed = [];
  for (const one of readdirSync(folder, { recursive: true, withFileTypes: true }).filter((each) => each.isFile())) {
    const file = join(one.parentPath ?? one.path, one.name), kind = extname(file).toLowerCase();
    if (SHOWN.includes(kind)) continue;
    if (PACKED.includes(kind)) {
      let holds = true;   // one that cannot be opened is not kept either
      try { const all = `${inside(file)}`; holds = all.includes(MARK) || leaveOut(all, lines) !== all; } catch { /* it cannot */ }
      if (holds) { rmSync(file); changed.push(one.name); }
    } else {
      const was = readFileSync(file, 'utf8'), now = leaveOut(was, lines);
      if (now !== was) { writeFileSync(file, now); changed.push(one.name); }
    }
  }
  return changed;
}

const where = (file) => { try { return realpathSync(file); } catch { return ''; } };
const [, ran = '', job, of] = process.argv;
if (where(ran) === where(fileURLToPath(import.meta.url))) {
  if (job === 'from') {
    const res = await fetch(of, { signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`${of} answered ${res.status}.`);
    const lines = linesOf(await res.text());
    for (const line of unsaid(lines)) console.log(line);
    writeFileSync(FOUND, JSON.stringify(lines));
  } else {
    const changed = tidy(of);
    if (changed.length) console.log(`Left out of ${changed.join(', ')}.`);
  }
} else if (process.env.VISIT_OUT && !/\/(?:npm|npx)(?:-cli\.js)?$|\/scripts\/flow-stand\.mjs$/.test(ran)) {
  globalThis.fetch = quietFetch(globalThis.fetch);
  const { chromium, firefox, webkit, request } = createRequire(import.meta.url)('playwright'), alone = request.newContext.bind(request);
  for (const kind of [chromium, firefox, webkit]) quietBrowser(kind);
  request.newContext = async (...given) => quietAsk(await alone(...given));
}
