// The readable words of a web page, by one set of rules for both its ways in: a link the service reads for a writer
// (wordsOfPage in service/pages.mjs, parsed by htmlparser2), and a page saved as a file and given in the browser
// (wordsOfDocument, parsed by the browser's own DOMParser: fileGiven in given.js). A saved page went into the box as its
// raw code, 60,000 letters of styles and scripts and none of its article (odd-data hunt F6, 18 Dec 2026). Nothing here
// touches the page or Node, so either can load it.

/** Where a page, or its header, says what letters it is written in. */
export const CHARSET = /charset\s*=\s*["']?([\w:.-]+)/i;

/** What Windows' older letters have from 0x80 to 0x9f: Node 22 reads each as a sign nobody can see, and an older page lost its euros, its dashes and every curly quote (24 Dec 2026). */
const OLDER = '\u20ac\u0081\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u008d\u017d\u008f\u0090\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u009d\u017e\u0178';
/** `bytes` as words, written in the letters called `letters` ('utf-8', 'iso-8859-1'). Throws where nobody has heard of them. */
export function readAs(letters, bytes) {
  const reader = new TextDecoder(letters), words = reader.decode(bytes);
  return reader.encoding === 'windows-1252' ? words.replace(/[\u0080-\u009f]/g, (one) => OLDER[one.charCodeAt(0) - 0x80]) : words;
}

/**
 * The words of a file or a page (`bytes`), in the letters it was saved in: UTF-16, as Notepad's "Unicode" is and what a Windows command line writes; what a
 * `page` says of itself; UTF-8, as nearly all are; else the older letters of Windows. Read as UTF-8 whatever it was, a rent letter saved by an older
 * Notepad, or a bank's list of payments, lost every pound sign ("goes up by \ufffd45"), and the other was nonsense from end to end (24 Dec 2026).
 */
export function wordsSaved(bytes, { page = false } = {}) {
  const as = (letters) => readAs(letters, bytes), [one, two] = bytes;
  if ((one === 0xff && two === 0xfe) || (one && two === 0)) return as('utf-16le');
  if ((one === 0xfe && two === 0xff) || (one === 0 && two)) return as('utf-16be');
  const said = page ? CHARSET.exec(new TextDecoder('latin1').decode(bytes.subarray(0, 2048)))?.[1] : null;
  try { if (said && !/^utf-?8$/i.test(said)) return as(said); } catch { /* letters nobody has heard of */ }
  const words = as('utf-8'), lost = words.split('\ufffd').length - 1;
  // a byte or two spoiled in a newer file does not make it an older one, which has next to nothing that reads as UTF-8 but its plain letters
  return lost > (words.match(/[\u0080-\ufffc]/g) ?? []).length ? as('windows-1252') : words;
}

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
const NEVER = new Set(['script', 'style', 'noscript', 'template', 'svg', 'iframe', 'object', 'canvas', 'audio', 'video', 'select', 'textarea', 'button', 'dialog', 'nav', 'footer', 'aside', 'menu']);
/** And what an element's role says is the same. */
const NEVER_ROLES = new Set(['navigation', 'banner', 'contentinfo', 'complementary', 'search', 'dialog', 'alertdialog', 'menu', 'menubar']);
/** Words that go on in the same line; any other element begins a new one. */
const INLINE = new Set(['math', 'a', 'abbr', 'acronym', 'b', 'bdi', 'bdo', 'big', 'cite', 'code', 'data', 'del', 'dfn', 'em', 'font', 'i', 'img', 'ins', 'kbd', 'label', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong', 'strike', 'sub', 'sup', 'time', 'tt', 'u', 'var', 'wbr']);

/** True for an element nobody looking at the page sees: what it holds is not what the page says (and may be there to be read by a machine alone). */
const unseen = (attribs) => ('hidden' in attribs && attribs.hidden !== 'until-found') || attribs['aria-hidden'] === 'true' || /display\s*:\s*none|visibility\s*:\s*hidden/i.test(attribs.style ?? '');

const RAISED = { 0: '\u2070', 1: '\u00b9', 2: '\u00b2', 3: '\u00b3', 4: '\u2074', 5: '\u2075', 6: '\u2076', 7: '\u2077', 8: '\u2078', 9: '\u2079', '+': '\u207a', '-': '\u207b', '\u2212': '\u207b', '\u2013': '\u207b' };
/**
 * Words that stand raised, as plain writing has them: a number in small raised figures, so that ten to the sixth is no 106, nor the year
 * 1066 with a footnote after it 10661 (24 Dec 2026), and anything else ("th", "TM", "[1]") as it is.
 */
export const raised = (words) => (/^\s*[-+\u2212\u2013]?\d+\s*$/.test(words) ? `${[...words.trim()].map((one) => RAISED[one]).join('')}${/\s$/.test(words) ? ' ' : ''}` : words);
/** How much of what stands before a raised or lowered number is looked at (raisedAfter, loweredAfter). */
export const LOOKED_AT = 16;
/** What raised `words` say after `before`: "\u00a314" with 50 raised is \u00a314.50, "2" with 1/2 raised is two and a half, and any other number is raised. */
export function raisedAfter(before, words) {
  const number = words.trim(), gap = /\s$/.test(words) ? ' ' : '';
  if (/^\d\d$/.test(number) && /[\u00a3$\u20ac]\s?\d[\d,]*$/.test(before)) return `.${number}${gap}`;
  if (/^\d{1,2}[/\u2044]\d{1,2}$/.test(number) && /\d$/.test(before)) return ` ${number}${gap}`;
  return raised(words);
}
const FIGURES = Object.fromEntries(Object.entries(RAISED).filter(([one]) => /\d/.test(one)).map(([one, small]) => [small, one]));
/** `before` with lowered `words` after it: under a raised number and a stroke it is the foot of a fraction, \u00bd as 1/2, and two and a half 2 1/2, never 21/2. */
export function loweredAfter(before, words) {
  const top = /^\s*\d{1,3}\s*$/.test(words) ? /([\p{L}\p{Nd}]?)([\u2070\u00b9\u00b2\u00b3\u2074-\u2079]{1,3})\s*[/\u2044\u2215]\s*$/u.exec(before) : null;
  return top ? `${before.slice(0, top.index)}${top[1]}${top[1] ? ' ' : ''}${[...top[2]].map((one) => FIGURES[one]).join('')}/${words.trimStart()}` : before + words;
}
/** Part of a sum, in brackets where it is more than one number or word: (x+1)/10 is no x+1/10, nor 1/(2n) 1/2n. */
export const grouped = (words) => (/^(?:[\p{N}.,]*|\p{L}+|\([^()]*\))$/u.test(words.trim()) ? words.trim() : `(${words.trim()})`);
/** What a sum raises something to: a number in small raised figures, and anything else after a caret. */
export const power = (words) => { const small = raised(words.trim()); return small !== words.trim() || !words.trim() ? small : /^\s*\p{L}{2,}\s*$/u.test(words) ? `^(${words.trim()})` : `^${grouped(words)}`; };
/** A fraction's two parts, after what stands before it: two and a half is 2 1/2, and no 21/2. */
const MIXED = /\d$/;
/** How a sum's markup (MathML) is read, from what each of its parts says, in order; any other element says its parts one after another. */
const SUM = {
  mfrac: ([top = '', foot = '']) => `${grouped(top)}/${grouped(foot)}`, msup: ([base = '', to = '']) => `${base}${power(to)}`, msub: ([base = '', of = '']) => `${base}_${grouped(of)}`,
  msubsup: ([base = '', of = '', to = '']) => `${base}_${grouped(of)}${power(to)}`, munderover: ([base = '', of = '', to = '']) => `${base}_${grouped(of)}^${grouped(to)}`, munder: ([base = '', of = '']) => `${base}_${grouped(of)}`,
  msqrt: (parts) => `\u221a${grouped(parts.join(''))}`, mroot: ([base = '', of = '']) => `${raised(of)}\u221a${grouped(base)}`, annotation: () => '', 'annotation-xml': () => ''
};
/** The most letters of one sum that are read, and the deepest its parts are read by what they are to each other: no real one is near either. */
const SUM_MOST = 2_000, SUM_DEEPEST = 40;
/** A reader of one sum, told its elements as pageReader is: `close()` gives what it says once its last is closed, and null until then. */
function sumReader() {
  const parts = [{ name: 'math', said: [] }];
  let letters = 0, deeper = 0;
  return {
    open(name) { if (parts.length < SUM_DEEPEST) parts.push({ name, said: [] }); else deeper++; },
    text(words) {
      const plain = tidy(words.replace(/[\u2061-\u2064]/g, ''));   // signs nobody sees: "times", "the function of"
      if (!plain || letters > SUM_MOST) return;
      letters += plain.length;
      parts.at(-1).said.push(plain);
    },
    close() {
      if (deeper) { deeper--; return null; }
      const { name, said } = parts.pop(), words = Object.hasOwn(SUM, name) ? SUM[name](said) : said.join('');
      if (!parts.length) return words;
      const before = parts.at(-1).said;
      if (name === 'mfrac' && !Object.hasOwn(SUM, parts.at(-1).name) && MIXED.test(before.at(-1) ?? '')) before.push(' ');
      before.push(words);
      return null;
    }
  };
}
/** A line in which a number raised over nothing, or a 1 raised over a figure, is the top of a fraction when a stroke and a figure follow it: "\u00b9/2 price" is 1/2 price, and x\u00b2/2 stays. */
export const fractions = (line) => line.replace(/(^|[\s(\u00a3$\u20ac])([\u2070\u00b9\u00b2\u00b3\u2074-\u2079]{1,3})(?=[/\u2044]\d)/g, (_, before, top) => before + [...top].map((one) => FIGURES[one]).join('')).replace(/(\d)\u00b9(?=[/\u2044]\d)/g, '$1 1');

/** What stands between a raised number and a lowered one under it: a stroke, so that the two are a fraction. */
const FOOT = /^(?:<(?!sub\b)[^>]{0,3000}>|\s)*(?:[/\u2044\u2215]|&frasl;|&#8260;|&#x2044;)(?:<(?!sub\b|span\b[^>]{0,3000}vertical-align\s*:\s*sub\b)[^>]{0,3000}>|\s)*<s/i;
const RAISES = /<(?:sup\b[^>]{0,3000}|span\b[^>]{0,3000}?vertical-align\s*:\s*super[^>]{0,3000})>/gi;
/** The words of a short piece of HTML, near enough to find them again: a new paragraph, line or cell is a space, and of a tag cut in two nothing is kept. */
const bare = (html) => html.replace(/^[^<>]*>/, '').replace(/<!--[^>]{0,200}-->/g, '').replace(/<\/?(?:p|div|br|li|ul|ol|t[dhr]|h[1-6]|blockquote)\b[^>]{0,3000}>/gi, ' ').replace(/<[^>]{0,3000}>/g, '').replace(/&nbsp;|&#160;/g, '\u00a0').replace(/&frasl;|&#8260;|&#x2044;/gi, '\u2044').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
/** The most raised numbers of one paste that are looked for, how many may not be found before the rest are left, and how many letters before each say which it is. */
const RAISED_MOST = 500, MISSED_MOST = 20, BEFORE = 24;
/**
 * Copied words (`plain`) with the numbers raised that stand raised in the HTML copied with them, which plain words cannot say: ten to the sixth
 * comes as 106. Each is found by the words before it, one after another, so a true 106 stays one; one that is not found is left as it came.
 */
function raisedIn(plain, html) {
  if (!html) return plain;
  let words = '', rest = plain, seen = 0, missed = 0, before = '', from = 0;
  for (const { 0: tag, index } of html.matchAll(RAISES)) {
    if (++seen > RAISED_MOST || missed > MISSED_MOST) break;
    const start = index + tag.length, end = html.indexOf('</', start), number = end === -1 || end - start > 200 ? '' : bare(html.slice(start, end)).trim();
    before = (before + bare(html.slice(Math.max(from, index - 3000), index))).slice(-BEFORE);
    from = start;
    const small = /^\d{1,3}$/.test(number) && FOOT.test(html.slice(end, end + 4000)) ? `${/[\p{L}\p{Nd}]$/u.test(before) ? ' ' : ''}${number}` : raisedAfter(before, number);
    if (small === number || !number) continue;
    // its spaces may be written another way in the plain words, and a new line is one
    const said = before.trimStart().split(/\s+/).map((one) => one.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'), found = new RegExp(`${said}(${number.replace('+', '\\+')})(?!\\d)`, 'u').exec(rest);
    if (!found || (!said && found.index)) { missed++; continue; }
    const at = found.index + found[0].length;
    words += rest.slice(0, at - found[1].length) + small;
    rest = rest.slice(at);
    before = '';
    from = end;
  }
  return fractions(words + rest);
}

/** Words that stand crossed out, which whoever wrote them no longer says. */
export const crossedOut = (words) => (words.trim() ? `${/^\s/.test(words) ? ' ' : ''}(crossed out: ${words.trim()})${/\s$/.test(words) ? ' ' : ''}` : words);
const struck = (before, words) => before + crossedOut(words);
/** What an element's words, held apart until it ends, make of what stands before them. */
const HELD = { sup: (before, words) => before + raisedAfter(before, words), sub: loweredAfter, s: struck, strike: struck, del: struck };
/** How an element's words are held apart, or null: by its name, or crossed out by its style, as an email's are. */
const heldBy = (name, { style = '' }) => (Object.hasOwn(HELD, name) ? HELD[name] : INLINE.has(name) && /text-decoration(?:-line)?\s*:[^;]{0,60}line-through/i.test(style) ? struck : null);
/** A tag of some HTML (a stroke where it closes, its name, and what it says of itself), anything else in sharp brackets, or words. */
const PIECES = /<(\/?)([a-z][a-z\d]{0,15}(?::[a-z\d-]{1,30})?)\b([^<>]{0,3000})>|<[^<>]{0,3000}>|[^<]+|</gi;
/** What a tag's words say of its style, and of nothing else: a class may be called "hover:line-through" (25 Dec 2026). */
const STYLE = /(?:^|\s)style\s*=\s*(?:"([^"]*)"|'([^']*)')/i, styleOf = (more) => { const [, one, other] = STYLE.exec(more) ?? []; return one ?? other; };
/** The most pieces of a paste that stand crossed out and are looked for, and the most places each is looked for in; and a letter or a figure. */
const STRUCK_MOST = 100, PLACES_MOST = 1_000, LETTER = /[\p{L}\p{N}]/u;
/**
 * What stands crossed out in some copied HTML: { words, joined } for each piece of it, in one however many tags it is in, but a line's or a cell's its own.
 * `joined` says that a letter or a figure that is not crossed out stands against it, as in "<s>500</s>250 mg".
 */
function struckOut(html) {
  const pieces = [], open = [];   // open: the elements being read that cross out, with how many of the same name stand open in each
  let piece = '', from = 0, last = '', joined = false;   // last: the letter before what is read next, in its line
  const done = (to, next = '') => {
    if (LETTER.test(piece)) pieces.push({ words: raisedIn(bare(piece), html.slice(from, to)).replace(/\s+/g, ''), joined: joined || (/\S$/.test(piece) && LETTER.test(next)) });
    piece = '';
  };
  for (const { 0: said, 1: closes, 2: name, 3: more = '', index } of html.matchAll(PIECES)) {
    if (pieces.length >= STRUCK_MOST) break;
    if (name) {
      const tag = name.toLowerCase(), top = open.at(-1);
      if (!INLINE.has(tag) && !tag.includes(':')) { done(index); last = ''; }
      if (closes) { if (top?.tag === tag && !top.inside--) open.pop(); }
      else if (top?.tag === tag) top.inside++;
      else if (heldBy(tag, { style: styleOf(more) }) === struck) open.push({ tag, inside: 0 });
    } else if (said[0] !== '<') {
      if (open.length || (piece && !said.trim())) {
        if (!piece) { from = index; joined = LETTER.test(last) && /^\S/.test(said); }
        piece += said;
      } else done(index, said[0]);
      last = said.at(-1);
    }
  }
  done(html.length);
  return pieces;
}
/**
 * Copied words (`plain`) as they stood in the HTML copied with them: a number that was raised (raisedIn), and what was crossed out, which plain words say as if
 * it stood: "500 mg 250 mg" (25 Dec 2026). That is marked only where its words, but for the spaces between them, are in the plain words once: "50 mg" is not
 * in "250 mg", unless it is joined to what stands beside it.
 */
export function asCopied(plain, html) {
  const shown = raisedIn(plain, html), pieces = html ? struckOut(html) : [];
  if (!pieces.length) return shown;
  const places = [], marks = [];   // places: where each letter of the words without their spaces stands in them
  for (let i = 0; i < shown.length; i++) if (/\S/.test(shown[i])) places.push(i);
  const tight = shown.replace(/\s+/g, '');
  for (const { words, joined } of pieces) {
    const found = [];
    let at = tight.indexOf(words), tried = 0;
    for (; at !== -1 && found.length < 2 && tried < PLACES_MOST; at = tight.indexOf(words, at + 1), tried++) {
      const from = places[at], to = places[at + words.length - 1] + 1;
      if (joined || !(LETTER.test(shown[from - 1] ?? '') || LETTER.test(shown[to] ?? ''))) found.push([from, to]);
    }
    if (found.length === 1 && at === -1) marks.push(found[0]);
  }
  let words = '', upTo = 0;
  for (const [from, to] of marks.sort((a, b) => a[0] - b[0])) {
    if (from < upTo) continue;
    words += shown.slice(upTo, from) + crossedOut(shown.slice(from, to));
    upTo = to;
  }
  return words + shown.slice(upTo);
}
/** Whether words held `how` are held apart inside those that are already (`held`): what is crossed out is so once, and a number in it may be raised. */
const holds = (how, held) => Boolean(how) && !held.some((one) => one.how === how || one.how === HELD.sup || one.how === HELD.sub);
/** Words as they come, piece by piece, so that the last few letters can be looked at, and put another way, without going over all that came before. */
function writing() {
  const pieces = [];
  return {
    add(words) { if (words) pieces.push(words); },
    /** Takes the last few letters back off it. */
    takeBack() {
      let last = '';
      while (pieces.length && last.length < LOOKED_AT) last = pieces.pop() + last;
      if (last.length > LOOKED_AT) { pieces.push(last.slice(0, -LOOKED_AT)); last = last.slice(-LOOKED_AT); }
      return last;
    },
    all: () => pieces.join('')
  };
}

/** How a numbered list's items are marked: a list numbered in figures or letters says so, as the words may speak of "step 3"; any other's have a dash. */
function markOf(list) {
  if (!list || list.at === null) return '- ';
  const at = list.at++;
  return list.letters ? (at >= 1 && at <= 26 ? `${String.fromCharCode((list.letters === 'A' ? 64 : 96) + at)}. ` : '- ') : `${at}. `;
}
const listOf = (name, { type = '1', start = '1' }) => ({ name, at: name === 'ol' && /^[1aA]$/.test(type) && /^\d{1,6}$/.test(start) ? Number(start) : null, letters: /^[aA]$/.test(type) ? type : '' });
/** A sum shown as a picture says what it is in words for whoever cannot see it, as Wikipedia's do: "{\\displaystyle x^{2}}". */
const sumIn = (alt = '') => /^\{\\displaystyle\s*([^]{1,400})\}$/.exec(alt.trim())?.[1].trim();

/** Without what nobody sees: where a long word may be broken (a soft hyphen, in nearly every long word of a German page). */
const tidy = (words) => words.replace(/[\u00ad\u200b\u2060]/g, '').replace(/\s+/g, ' ').trim();
const count = (lines) => lines.reduce((sum, line) => sum + line.text.split(' ').length, 0);

/** The lines without any run of three or more that are links and nothing else: menus, and what else there is to read. A heading that is a link is a story's, on a page of them, and stays. */
const OF_THE_SITE = /\b(?:share|follow|find us|connect|related|recommended|popular|trending|latest|top|more|also|next|articles|stories|news|posts|videos|events|touch|partners|sponsors|cookies|websites?|tags?|tagged|topics?|categor\w+|filed|posted|contents|pages?|sections?|article|guide|jump|skip|menu|browse|languages?|subscribe|sites?|links?|navigation)\b/i;
const ITEM = /^(?:- |\w{1,3}\. )/;
/** True for list items that are links where the line before them ends in a colon and asks for them, as "You will need these forms:" does, and not as "Share this:" does. */
const isAskedFor = (before, run) => Boolean(before) && !before.link && /:$/.test(before.text) && before.text.split(' ').length >= 3 && !OF_THE_SITE.test(before.text) && run.length <= 20;
function withoutMenus(lines) {
  const kept = [];
  for (let at = 0; at < lines.length;) {
    let end = at;
    while (end < lines.length && lines[end].link) end++;
    // the list that was asked for, and not a lone link after it: with "Next step" under them, all the forms went
    let items = at;
    while (items < end && ITEM.test(lines[items].text)) items++;
    const asked = end - at > 2 && items - at > 1 && isAskedFor(kept.at(-1), lines.slice(at, items));
    if (asked) end = items;
    if (asked || end - at < 3) kept.push(...lines.slice(at, Math.max(end, at + 1)));
    at = Math.max(end, at + 1);
  }
  return kept;
}

/** The most letters of a cell of a table that is one, and not what a page or a letter is laid out in, as old pages are, and some letters; and its most lines, where one is a paragraph. */
const CELL_MOST = 500, CELL_LINES = 3, PARAGRAPH = 100;
const laidOut = (lines) => lines.reduce((sum, line) => sum + line.length, 0) > CELL_MOST || (lines.length > CELL_LINES && lines.some((line) => line.length > PARAGRAPH));
/** The most columns a cell is read as standing across, as many as a table in Word may have. */
const COLUMNS_MOST = 63;
/** How many columns a cell says it stands across. */
export const spanOf = (said) => Math.min(Math.max(1, Math.trunc(Number(said)) || 1), COLUMNS_MOST);
/** What a minus typed before a sum of money in a cell is until the rest of its table is known (tableLines): "- £20.00" may be a credit, and was read as a charge (25 Dec 2026), or a list's or a joining dash. */
const DASH = '\ufdd1';
export const dashed = (line) => line.replace(/^- (?=[£$€] ?\d[\d,.]*(?: ?(?:CR|DR))?$)/gm, DASH);
/** The dash of a list's item, or one typed before a sum. */
const DASHES = new RegExp(`^(?:- |${DASH})`);
/** A line with such a minus put back as it was typed. */
export const undashed = (line) => (line.startsWith(DASH) ? `- ${line.slice(1)}` : line);
/** What a cell may say with no letter or figure: a tick, a cross or a box ("Knives | \u2717" lost its cross, 25 Dec 2026), or a dash, which is nothing owed. A bullet or an ornament is none. */
const TICKED = /^(?:[\u2610-\u2612\u2705\u2713-\u2718\u274c\u274e\u00d7\u221a]\ufe0f?\s?)+$/, DASHED = /^[-\u2012-\u2015\u2212]{1,3}$/;
/**
 * A row of a table as the words of its cells, from the lines of each and the columns they begin in (`at`); or null where it is only what something is laid out in,
 * whose lines stay as they are.
 */
export function rowOf(cells, at = []) {
  // the only cell of its row is one of a table's where it stands under one that is merged and says one thing
  if ((cells.length < 2 && !(at[0] && cells[0].length === 1 && !DASHES.test(cells[0][0]))) || cells.some(laidOut)) return null;
  return cells.map((lines) => (lines.length === 1 && lines[0].startsWith(DASH) ? lines[0] : lines.map((line) => line.replace(DASHES, '')).join('; ').replace(/([.,:;!?]); /g, '$1 ')));
}
/** What says of a row that it is money off, or paid already; and the same words where they say nothing of the kind. */
const OFF = /\b(?:discounts?|refund(?:s|ed)?|credit(?:s|ed)?|rebates?|reductions?|reduced|less|deduct(?:ed|ions?)|relief|support|exemptions?|cashback|overpaid|overpayments?|writ(?:e|ten)[ -]offs?|vouchers?|returned|payments? (?:received|made|to date)|paid)\b/i;
const NOT_OFF = /\b(?:payments? due|(?:be|if|until|unless|when|once) paid|(?:no|not)(?: yet)?(?: been)? [a-z]+|less than|reduced (?:price|rate|fee|fare|ticket)s?|credit (?:cards?|union)|(?:universal|pension|tax) credits?|(?:income|child) support|support allowance)\b/gi;
/** The name of a column of a statement, where a minus is money out. */
const STATEMENT = /^(?:[a-z]+ )?(?:balance|money in|money out|paid in|paid out|withdrawn|transactions?)(?: (?:details|description|type|date|amount))?[^a-z]*$/i;
/**
 * A table's rows ([{ cells, at }]: the words of each cell, and the column it begins in) as a line each, its cells between bars. In a row with fewer cells than the
 * widest, a merged cell leaves the columns it stands across empty, so that each is still under its own name: "Heating | £85" stood under "Already paid" and not
 * "Still to pay" (25 Dec 2026). A dash typed before a sum is a minus where its row says it is money off or paid, or the table's first row names a statement's
 * columns, and else is only a dash: "Deposit - £20".
 */
export function tableLines(rows) {
  const widest = rows.reduce((most, { at }) => (at.length > most.length ? at : most), []), names = rows.find(({ cells }) => cells.length > 1)?.cells ?? [];
  const statement = names.some((name) => STATEMENT.test(name)) && !names.some((name) => /\d/.test(name));
  return rows.map(({ cells, at }) => {
    const row = [], merged = cells.length < widest.length && widest.length <= COLUMNS_MOST;
    for (const [i, cell] of cells.entries()) {
      while (merged && widest[row.length + 1] <= at[i]) row.push('');
      row.push(cell.startsWith(DASH) ? `${statement || cells.some((one) => OFF.test(one.replace(NOT_OFF, ' '))) ? '-' : ''}${cell.slice(1)}` : cell);
    }
    return tidy(row.join(' | '));
  });
}

/**
 * A reader of a page, told its elements as they open and close and the words between them, in the order they stand
 * (`open(name, attribs)` with the element's name in small letters, `text(words)`, `close(name)`); `done()` gives the
 * page's words: { title, text, signIn }, a line to a paragraph, a heading begun with "# ", a list's items with "- " or their number, a
 * table's row on a line with bars between its cells. The page's own <main> or <article> where it has one with enough in
 * it, else all of it; without its menus, its footer, anything hidden, or its scripts. `signIn` says it asks for a
 * password. Throws TooDeep for a page whose elements stand deeper than DEEPEST. `leaves(attribs)` gives what to say in the place of an element that is left out, or null.
 */
export function pageReader({ leaves = () => null } = {}) {
  let sum = null;   // the sum being read, if one is
  const opened = [], lines = [], lists = [], held = [];   // held: what is raised or crossed out, until it ends
  // the tables being read ({ said: its rows so far, count: how many it has had, hung: by its column, a cell that stands over the rows under it too }), and their rows, each
  // { table, next: the column its next cell begins in, cells: [{ at, column, alt }] }, `at` its first line
  const tables = [], rows = [];
  // the parts of the page that a question in a heading opens as it is pressed, by their names: each is read as if it were open. A page of answers that open was read
  // without any of its questions, nor the answers still shut, and nobody was told (25 Dec 2026)
  const opens = new Set();
  let signIn = false, pre = 0, dropped = 0, main = 0, links = 0, now = writing(), linked = 0, mark = '', heading = '', named = '', inTitle = false, asked = false;   // asked: the line being read is a question that opens
  const to = () => held.at(-1)?.words ?? now, say = (words) => to().add(words);
  const letGo = () => { const { how, words } = held.pop(); say(how(to().takeBack(), words.all())); };
  const end = () => {
    const over = held.map(({ how }) => how);
    while (held.length) letGo();
    held.push(...over.map((how) => ({ how, words: writing() })));   // crossed out over several lines is crossed out in each
    const text = fractions(tidy(now.all())), cell = rows.at(-1)?.cells.at(-1);
    const said = /[\p{L}\p{N}]/u.test(text), nil = cell && DASHED.test(text);   // a dash between the links of a menu leaves it a menu
    if (said || nil || (cell && TICKED.test(text))) {
      lines.push({ text: `${mark}${text}`, main: main > 0, link: nil || (mark !== '# ' && linked >= text.replace(/\s/g, '').length), typed: !mark, sign: !said, asked });
      mark = '';   // its first line alone: a list's item may be a paragraph, or several
    }
    now = writing(); linked = 0; asked = false;
  };
  /**
   * A row of a table is one line, its cells between bars, whatever each is written in: a page pasted from Word has a paragraph in every cell, and was read as
   * "Knives", "Not allowed", "Food", "Allowed", a line each (24 Dec 2026). A row of a table a page is laid out in stays the lines it is.
   */
  const asRow = ({ table, cells }) => {
    if (!cells.length) return;
    const from = cells[0].at, all = lines.slice(from), at = cells.map(({ column }) => column);
    // a cell that holds more than a cell of a row does settles it, and no more of it is looked at than says so
    const much = cells.some(({ at: first }, i) => { let sum = 0; for (let n = first, end = cells[i + 1]?.at ?? lines.length; n < end; n++) if ((sum += lines[n].text.length) > CELL_MOST) return true; return false; });
    const read = much || !all.length || all.some((line) => line.row || line.text.startsWith('# ')) ? null
      : rowOf(cells.map((cell, i) => lines.slice(cell.at, cells[i + 1]?.at).map((line) => (line.typed ? dashed(line.text) : line.text))), at);
    if (read === null) {   // a tick or a dash alone in a line is what a cell says, and nothing in what is only laid out
      if (all.some((line) => line.sign)) { lines.length = from; for (const line of all) if (!line.sign) lines.push(line); }
      return;
    }
    const row = { cells: read, at, line: { text: '', main: main > 0, link: all.every((line) => line.link), row: true } };
    lines.length = from;
    lines.push(row.line);
    if (table) table.said.push(row); else asTable([row]);
  };
  const asTable = (said) => { for (const [i, text] of tableLines(said).entries()) said[i].line.text = text; };
  return {
    open(name, attribs) {
      if (opened.length >= DEEPEST) throw new TooDeep();
      if (sum || (name === 'math' && !dropped && !unseen(attribs))) {
        if (sum) sum.open(name); else sum = sumReader();
        opened.push({ name, sum: true });
        return;
      }
      const how = heldBy(name, attribs), isMain = name === 'main' || name === 'article' || attribs.role === 'main';
      // a page's own heading is often in the <header> of its article; the website's is not in one
      const shown = name === 'img' && !dropped ? sumIn(attribs.alt) : null;   // hidden from who has it read out, who has the sum itself
      if (shown) say(shown);
      // a tick or a cross that is a picture is all its cell says
      const cell = !dropped && !unseen(attribs) && rows.at(-1)?.cells.at(-1), pictured = cell && (name === 'img' ? attribs.alt : (name === 'svg' || attribs.role === 'img') && attribs['aria-label']);
      if (pictured) cell.alt ||= tidy(pictured);
      const asks = !dropped && 'aria-expanded' in attribs && opened.some((one) => /^h[1-6]$/.test(one.name)) && !unseen(attribs) && !(name === 'button' && tidy(now.all()));   // beside a heading's own words, it is "Manage"
      if (asks) for (const its of [...(attribs['aria-controls'] ?? '').split(/\s+/), attribs.id]) if (its) opens.add(its);
      const answer = opens.has(attribs.id) || opens.has(attribs['aria-labelledby']);
      const instead = dropped || unseen(attribs) ? null : leaves(attribs);
      const drop = Boolean(instead) || (NEVER.has(name) && !(asks && name === 'button')) || NEVER_ROLES.has(attribs.role) || (name === 'header' && !main) || (unseen(attribs) && !answer && name !== 'body' && name !== 'html');
      const one = { name, drop, main: isMain, link: name === 'a', line: !INLINE.has(name) && !(asks && name === 'button'), held: !drop && !dropped && holds(how, held) };
      opened.push(one);
      if (name === 'input' && attribs.type === 'password') signIn = true;
      if (name === 'meta' && /^(og:title)$/i.test(attribs.property ?? '')) named ||= tidy(attribs.content ?? '');
      if (name === 'title' && !dropped) inTitle = true;
      if (drop) { if (!dropped && one.line) end(); if (instead) say(instead); dropped++; }
      if (dropped) return;
      if (one.line) end();
      if (asks) asked = true;
      if (name === 'table') tables.push({ said: [], count: 0, hung: new Map() });
      if (name === 'tr') {
        const table = tables.at(-1);
        if (table) table.count++;
        rows.push({ table, next: 0, cells: [] });
      }
      if ((name === 'td' || name === 'th') && rows.length) {
        const row = rows.at(-1), { table } = row, wide = spanOf(attribs.colspan), over = Number(attribs.rowspan) || 1;
        for (let above; (above = table?.hung.get(row.next)) && above.until > table.count;) row.next += above.wide;
        row.cells.push({ at: lines.length, column: row.next, alt: '' });
        if (table && over > 1 && row.next < COLUMNS_MOST) table.hung.set(row.next, { until: table.count + over, wide });
        row.next += wide;
      }
      if (name === 'pre') pre++;
      if (isMain) main++;
      if (one.link) links++;
      if (one.held) held.push({ how, words: writing() });
      if (name === 'ol' || name === 'ul') lists.push(listOf(name, attribs));
      if (/^h[1-6]$/.test(name)) mark = '# ';
      else if (name === 'li') {
        if (lists.length && lists.at(-1).at !== null && /^\d{1,6}$/.test(attribs.value ?? '')) lists.at(-1).at = Number(attribs.value);
        mark = markOf(lists.at(-1));
      }
    },
    text(words) {
      if (sum) { sum.text(words); return; }
      if (inTitle) { heading += words; return; }
      if (dropped) return;
      for (const [i, line] of (pre ? words.split('\n') : [words]).entries()) {   // as it is set out, in a <pre>
        if (i) end();
        say(line);
        if (links) linked += line.replace(/\s/g, '').length;
      }
    },
    close(name) {
      const one = opened.at(-1);
      if (one?.name !== name) return;   // a page that ends inside a tag, cut off on its way or with a quote left open: it is closed, and never was opened
      opened.pop();
      if (one.sum) {
        const words = sum.close();
        if (words === null) return;
        sum = null;
        const before = to().takeBack();
        say(`${before}${/^\d/.test(words) && MIXED.test(before) ? ' ' : ''}${words}`);
        return;
      }
      if (name === 'title') inTitle = false;
      if (one.drop) { dropped--; return; }
      if (dropped) return;
      if (one.held) letGo();
      if (one.line) end();
      if (name === 'pre') pre--;
      if (name === 'td' || name === 'th') {
        const { at, alt } = rows.at(-1)?.cells.at(-1) ?? {};
        if (alt && at === lines.length) lines.push({ text: alt, main: main > 0, link: false });
      }
      if (name === 'tr') asRow(rows.pop());
      if (name === 'table') asTable(tables.pop().said);
      if (name === 'ol' || name === 'ul') lists.pop();
      if (name === 'li' || /^h[1-6]$/.test(name)) mark = '';
      if (one.main) main--;
      if (one.link) links--;
    },
    done() {
      end();
      const inMain = lines.filter((line) => line.main), all = count(inMain) >= WORDS_LEAST ? inMain : lines;
      // a question whose answer the page fetches only as it is pressed is left out: with nothing under it, whoever explains the page might make one up
      const kept = withoutMenus(all.filter((line, i) => !(line.asked && (all[i + 1]?.text ?? '# ').startsWith('# '))));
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
