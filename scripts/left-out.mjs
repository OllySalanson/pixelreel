// Every visit (scripts/visit.mjs) leaves the seller's line out of what it saves and says: stills, films, words and files.
// .github/workflows/visit.yml puts this in before a visit's own script, in every program of Node's it starts (NODE_OPTIONS),
// and runs it once more over the visit's folder before that is handed back:
//
//   node left-out.mjs <folder>
//
// The line is known by the page's own mark ([[words]] in a page of service/site.mjs), never by its words, so they are not here.
// Only Playwright's browsers and Node's own fetch are looked after: a visit that drives another browser, or curl, looks at the
// terms on the stand (--stand), whose seller is made up.
/* global document, MutationObserver */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const MARK = 'data-nosnippet', SAYS = 'left out of visits';
/** Where Stripe shows a receipt, a bill or a page to pay on. No page there is ours to mark, so a visit reaches none of them. */
export const RECEIPTS = ['billing', 'buy', 'checkout', 'files', 'invoice', 'pay', 'receipts'].map((name) => `${name}.stripe.com`);
const WORDS = ['.txt', '.log', '.json', '.md', '.csv', '.html', '.htm', '.har', '.mhtml', '.xml', '.svg'];

/** `html`, on its own or inside something else that was saved, with nothing in what is marked. */
export const leaveOut = (html) => html.replace(new RegExp(`(<([a-z][a-z0-9]*)\\b[^<>]*\\b${MARK}\\b[^<>]*>)[\\s\\S]*?(?=<\\\\*/\\2\\b)`, 'gi'), `$1${SAYS}`);

/** In a page, before anything of its own runs: what is marked is emptied as it comes, before it is ever drawn. */
export function emptyIt([mark, says]) {
  const empty = () => { for (const one of document.querySelectorAll(`[${mark}]`)) if (one.textContent && one.textContent !== says) one.textContent = says; };
  new MutationObserver(empty).observe(document, { childList: true, subtree: true, characterData: true });
  empty();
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
  context.once('response', (res) => quieten(Object.getPrototypeOf(res)));
  quietAsk(context.request);
  if (!javaScriptEnabled) {
    await context.route(() => true, async (route) => {
      if (route.request().resourceType() !== 'document') return route.fallback();
      const res = await route.fetch();
      return route.fulfill({ response: res, body: leaveOut(await res.text()) });
    });
  }
  return context;
}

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

/** Goes over all that a visit saved in `folder`: a page kept as words loses what is marked, and a bundle that holds one is not kept. Gives back the names of those it changed. */
export function tidy(folder, { inside = (file) => execFileSync('unzip', ['-p', file], { maxBuffer: 1024 ** 3 }) } = {}) {
  const changed = [];
  for (const one of readdirSync(folder, { recursive: true, withFileTypes: true }).filter((each) => each.isFile())) {
    const file = join(one.parentPath ?? one.path, one.name), kind = extname(file).toLowerCase();
    if (kind === '.zip') {
      let holds = true;   // one that cannot be opened is not kept either
      try { holds = inside(file).includes(MARK); } catch { /* it cannot */ }
      if (holds) { rmSync(file); changed.push(one.name); }
    } else if (WORDS.includes(kind)) {
      const was = readFileSync(file, 'utf8'), now = leaveOut(was);
      if (now !== was) { writeFileSync(file, now); changed.push(one.name); }
    }
  }
  return changed;
}

const ours = realpathSync(fileURLToPath(import.meta.url)), [, ran, folder] = process.argv;
if (ran && realpathSync(ran) === ours) {
  const changed = tidy(folder);
  if (changed.length) console.log(`Left out of ${changed.join(', ')}.`);
} else if (process.env.VISIT_OUT && ran && !/node_modules|\/npm|flow-stand/.test(ran)) {
  globalThis.fetch = quietFetch(globalThis.fetch);
  const { chromium, firefox, webkit, request } = createRequire(import.meta.url)('playwright'), alone = request.newContext.bind(request);
  for (const kind of [chromium, firefox, webkit]) quietBrowser(kind);
  request.newContext = async (...given) => quietAsk(await alone(...given));
}
