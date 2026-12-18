// The readable words of a web page, by one set of rules for both its ways in: a link the service reads for a writer
// (wordsOfPage in service/pages.mjs, parsed by htmlparser2), and a page saved as a file and given in the browser
// (wordsOfDocument, parsed by the browser's own DOMParser: fileGiven in given.js). A saved page went into the box as its
// raw code, 60,000 letters of styles and scripts and none of its article (odd-data hunt F6, 18 Dec 2026). Nothing here
// touches the page or Node, so either can load it.

/** Fewer words than this are not a page to explain: one that needs scripts, signing in or a cookie's leave shows about as many. */
export const WORDS_LEAST = 100;

/** The deepest that one thing on a page may stand in another: no real page comes near it, and a page made to be slow to read does. */
export const DEEPEST = 1_000;

/** A page whose elements stand deeper than DEEPEST: not read. */
export class TooDeep extends Error {
  constructor() {
    super('not a page that can be read');
    this.name = 'TooDeep';
  }
}

/** What a page holds besides what it says: never read, with everything inside it. */
const NEVER = new Set(['script', 'style', 'noscript', 'template', 'svg', 'math', 'iframe', 'object', 'canvas', 'audio', 'video', 'select', 'textarea', 'button', 'dialog', 'nav', 'footer', 'aside', 'menu']);
/** And what an element's role says is the same. */
const NEVER_ROLES = new Set(['navigation', 'banner', 'contentinfo', 'complementary', 'search', 'dialog', 'alertdialog', 'menu', 'menubar']);
/** Words that go on in the same line; any other element begins a new one. */
const INLINE = new Set(['a', 'abbr', 'acronym', 'b', 'bdi', 'bdo', 'big', 'cite', 'code', 'data', 'del', 'dfn', 'em', 'font', 'i', 'img', 'ins', 'kbd', 'label', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong', 'strike', 'sub', 'sup', 'time', 'tt', 'u', 'var', 'wbr']);

/** True for an element nobody looking at the page sees: what it holds is not what the page says (and may be there to be read by a machine alone). */
const unseen = (attribs) => 'hidden' in attribs || attribs['aria-hidden'] === 'true' || /display\s*:\s*none|visibility\s*:\s*hidden/i.test(attribs.style ?? '');

const tidy = (words) => words.replace(/\s+/g, ' ').trim();
const count = (lines) => lines.reduce((sum, line) => sum + line.text.split(' ').length, 0);

/** The lines without any run of three or more that are links and nothing else: menus, and what else there is to read. A heading that is a link is a story's, on a page of them, and stays. */
function withoutMenus(lines) {
  const kept = [];
  for (let at = 0; at < lines.length;) {
    let end = at;
    while (end < lines.length && lines[end].link) end++;
    if (end - at < 3) kept.push(...lines.slice(at, Math.max(end, at + 1)));
    at = Math.max(end, at + 1);
  }
  return kept;
}

/**
 * A reader of a page, told its elements as they open and close and the words between them, in the order they stand
 * (`open(name, attribs)` with the element's name in small letters, `text(words)`, `close(name)`); `done()` gives the
 * page's words: { title, text, signIn }, a line to a paragraph, a heading begun with "# ", a list's items with "- ", a
 * table's row on a line with bars between its cells. The page's own <main> or <article> where it has one with enough in
 * it, else all of it; without its menus, its footer, anything hidden, or its scripts. `signIn` says it asks for a
 * password. Throws TooDeep for a page whose elements stand deeper than DEEPEST.
 */
export function pageReader() {
  const opened = [], lines = [];
  let signIn = false, begun = false, dropped = 0, main = 0, links = 0, now = '', linked = 0, mark = '', heading = '', named = '', inTitle = false;
  const end = () => {
    const text = tidy(now);
    if (/[\p{L}\p{N}]/u.test(text)) {
      lines.push({ text: `${mark}${text}`, main: main > 0, link: mark !== '# ' && linked >= text.replace(/\s/g, '').length });
      mark = '';   // its first line alone: a list's item may be a paragraph, or several
    }
    now = ''; linked = 0; begun = false;
  };
  return {
    open(name, attribs) {
      if (opened.length >= DEEPEST) throw new TooDeep();
      const isMain = name === 'main' || name === 'article' || attribs.role === 'main';
      // a page's own heading is often in the <header> of its article; the website's is not in one
      const drop = NEVER.has(name) || NEVER_ROLES.has(attribs.role) || (name === 'header' && !main) || (unseen(attribs) && name !== 'body' && name !== 'html');
      const one = { name, drop, main: isMain, link: name === 'a', line: !INLINE.has(name) };
      opened.push(one);
      if (name === 'input' && attribs.type === 'password') signIn = true;
      if (name === 'meta' && /^(og:title)$/i.test(attribs.property ?? '')) named ||= tidy(attribs.content ?? '');
      if (name === 'title' && !dropped) inTitle = true;
      if (drop) { if (!dropped) end(); dropped++; }
      if (dropped) return;
      if (name === 'td' || name === 'th') { if (begun) now += ' | '; return; }
      if (one.line) end();
      if (isMain) main++;
      if (one.link) links++;
      if (/^h[1-6]$/.test(name)) mark = '# ';
      else if (name === 'li') mark = '- ';
    },
    text(words) {
      if (inTitle) { heading += words; return; }
      if (dropped) return;
      now += words;
      begun ||= /\S/.test(words);
      if (links) linked += words.replace(/\s/g, '').length;
    },
    close(name) {
      const one = opened.pop();
      if (name === 'title') inTitle = false;
      if (one.drop) { dropped--; return; }
      if (dropped || name === 'td' || name === 'th') return;
      if (one.line) end();
      if (name === 'li' || /^h[1-6]$/.test(name)) mark = '';
      if (one.main) main--;
      if (one.link) links--;
    },
    done() {
      end();
      const inMain = lines.filter((line) => line.main), all = count(inMain) >= WORDS_LEAST ? inMain : lines;
      const kept = withoutMenus(all);
      return { title: (named || tidy(heading)).slice(0, 300), text: kept.map((line) => line.text).join('\n'), signIn };
    }
  };
}

/**
 * The readable words of a page the browser has parsed (a Document from DOMParser), by pageReader's rules: { title, text,
 * signIn }. Its elements are walked in the order they stand, without a call for each, so a deep page costs no stack.
 * Throws TooDeep as pageReader does.
 */
export function wordsOfDocument(doc) {
  const reader = pageReader();
  const walk = doc.documentElement ? [{ node: doc.documentElement, at: -1 }] : [];
  while (walk.length) {
    const top = walk[walk.length - 1], { node } = top;
    if (top.at < 0) {
      top.at = 0;
      if (node.nodeType === 3) { reader.text(node.data); walk.pop(); continue; }
      if (node.nodeType !== 1) { walk.pop(); continue; }   // a comment, or anything else that is not said
      reader.open(node.localName, Object.fromEntries(Array.from(node.attributes, (one) => [one.name, one.value])));
    }
    const next = node.childNodes[top.at++];
    if (next) walk.push({ node: next, at: -1 });
    else { reader.close(node.localName); walk.pop(); }
  }
  return reader.done();
}
