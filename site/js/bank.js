// The picture bank's page (/bank, site/pages/bank.html): every picture a reel can use, a shelf for each group, slid along
// sideways or opened out, and found by any word that finds it. The service sends it in three goes (service/shelf.mjs):
// every group and picture's name at once, the words that find each picture besides its name once
// the search box is used, and a group's pictures only as the page comes near that shelf, each
// drawn on a canvas of its own size, so the page is quick however big the bank grows: a shelf has only the pictures
// somebody has slid it to. A press on a picture shows it large, with what it is and its other words, which come with its
// group's pictures. Over the shelves is the cartoon machine (daft.js), and a picture it can use can be put in it.
// The page asks for this script itself (its module: line), so no other page carries it.
import { PALETTE } from '../../src/palette.js';
import { calm } from './calm.js';
import { asks, startDaft } from './daft.js';
import { LISTS } from './daft-list.js';
import { unreached } from './reels.js';

/** A picture's name as words, with a capital: honey-jar is "Honey jar". */
export const nameWords = (name) => { const said = String(name).replace(/-/g, ' '); return said ? said[0].toUpperCase() + said.slice(1) : said; };

/**
 * Text as the search compares it: small letters and numbers, of any alphabet, one space between words. With only ours kept, a word
 * in Arabic was no search at all, and every picture was shown for it (24 Dec 2026).
 */
export const plain = (text) => String(text ?? '').toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/['\u2019]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/**
 * What a search may mean: the words as typed, which find the start of a word too, as more of it may be on its way, and then what one
 * of the thing may be called (bee, box, berry, knife), which finds only whole words. As the start of one, the "be" of "bees" found
 * beagles and bears, 507 pictures where "bee" finds 40, the "to" of "toes" 742, and the "bu" of "bus" 538 (24 Dec 2026).
 */
export function searchForms(query) {
  const said = plain(query), forms = [said], off = (letters, on = '') => forms.push(`${said.slice(0, -letters)}${on}`);
  if (!said) return [];
  if (said.length < 3 || !said.endsWith('s') || said.endsWith('ss')) return forms;
  if (said.endsWith('ies')) off(3, 'y');
  if (/(?:s|x|z|ch|sh|[^ ]{3}o)es$/.test(said)) off(2);   // buses, boxes, dishes, potatoes: and never toes
  if (said.endsWith('ves')) { off(3, 'f'); off(3, 'fe'); }
  off(1);
  return forms;
}

/** Everything that finds a picture, as one line the search looks in: its name, what it is, and its other words. */
export const hayOf = ([name, says, words]) => ` ${plain([name.replace(/-/g, ' '), says, ...words].join(' '))} `;

/** Whether a picture's words (hayOf) hold what was typed at the start of a word, or one of the search's other forms as a word. */
export const found = (hay, [typed, ...others]) => typed === undefined || hay.includes(` ${typed}`) || others.some((form) => hay.includes(` ${form} `));

/**
 * How well a picture fits a search, the best lowest, or null where it does not: called just that; called that and more, by
 * its last word (a hot dog is a dog of a kind less than a guide dog is) or its first; with that somewhere in its name; found
 * by one of its other words; and last, only by the start of one. Before this the pictures came in the order of their groups,
 * and "cat" gave a black cat after 27 others (24 Dec 2026).
 */
export function fits(name, hay, forms) {
  if (!found(hay, forms)) return null;
  const said = plain(name.replace(/-/g, ' ')), named = ` ${said} `;
  const [typed] = forms, any = (is) => () => forms.some(is);   // only what was typed may be the start of a word (found)
  const ways = [any((form) => said === form), any((form) => named.endsWith(` ${form} `)), any((form) => said.startsWith(`${form} `)), any((form) => named.includes(` ${form} `)), () => said.startsWith(typed), () => named.includes(` ${typed}`), any((form) => hay.includes(` ${form} `))];
  const way = ways.findIndex((is) => is());
  return way < 0 ? ways.length : way;
}

/** Words that say nothing of what is looked for: "cats and dogs", "a dog with a hat". */
const SMALL = new Set('a an the and or of in on at to with some my your our any for from is are it picture pictures drawing'.split(' '));

/** Words that only say what something is like, and people, who are not in the bank: beside another word they find nothing by themselves, or "black girl" was answered with a black bin, and "black man" with a wicker one. */
const LIKE = new Set('red orange yellow green blue purple pink brown black white grey gray gold silver dark light big small little tiny huge tall short long thin fat old young new good bad happy sad angry cute funny pretty nice cool best hot cold'.split(' '));
const PEOPLE = new Set('me im you youre he she we us man men woman women girl girls boy boys child children kid kids baby babies lady ladies person people somebody someone friend'.split(' '));

/** Words nobody is ever said to have meant, as what is typed near them is a name, a faith, or something that hurt somebody: a child called Louise was asked whether she meant louse. */
export const NEVER_MEANT = new Set('louse lice nit nits flea niger nigeria china cancer cooking hanger sacred roped wrapped condom nose anus hairy ugly monster slug toad pig rat cow goat dead death dying grave skull'.split(' '));

/** A word as it is said, near enough, so that "elefant" and "elephant" are one word: only for telling how near two spellings are. */
const HEARD = [[/sch/g, 'sk'], [/ph/g, 'f'], [/gh/g, 'g'], [/tch/g, 'ch'], [/ck/g, 'k'], [/c(?=[eiy])/g, 's'], [/z/g, 's'], [/qu/g, 'kw'], [/[cq]/g, 'k'], [/x/g, 'ks'], [/wh/g, 'w'], [/\bkn/g, 'n'], [/\bwr/g, 'r'], [/au/g, 'o'], [/ai/g, 'a'], [/ea|ee/g, 'e'], [/oa/g, 'o'], [/oo/g, 'u'], [/ey\b/g, 'i'], [/irl\b/g, 'irel'], [/y/g, 'i'], [/(.)\1+/g, '$1'], [/(?<=..)e\b/g, '']];
export const sound = (word) => HEARD.reduce((said, [letters, as]) => said.replace(letters, as), word);

/** How many letters have to be changed, put in, left out or swapped with the next to make one word the other, or more than `most`. */
export function apart(a, b, most) {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let before = [], row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    if (Math.min(...next) > most) return most + 1;
    [before, row] = [row, next];
  }
  return row[b.length];
}

/** How far from what was typed a word may be and still be what was meant, by how long the word typed is: a short one is near too many. */
const mostOff = ({ length }) => (length < 4 ? 0 : length < 5 ? 0.5 : length < 9 ? 1 : length < 11 ? 1.5 : 2);

/** Whether every letter of `few` is in `all`, in that order. */
const within = (few, all) => { let at = -1; return [...few].every((letter) => (at = all.indexOf(letter, at + 1)) >= 0); };

/**
 * The word somebody meant by one that finds nothing, or null: the nearest by its letters, or by its sound, of the words in
 * pictures' names, and then the one that finds more. In a short word a consonant put in place of another makes another word, and not
 * the same one spelt by ear: "sister" is no sifter. `word` is one, or the ways it may be meant (searchForms); `words` is wordsIn(things).
 */
export function meantBy(word, words) {
  let best = null;
  for (const one of [word].flat()) {
    const most = mostOff(one), heard = sound(one), bones = heard.replace(/[aeiou]/g, ''), far = Math.ceil(most);
    for (const [other, at] of words) {
      if (!at.named || Math.abs(other.length - one.length) > far + 1 || NEVER_MEANT.has(other)) continue;
      const as = at.as ??= sound(other);
      if (as[0] !== heard[0] && most < 2) continue;   // too far whatever follows, and most of them, so a phone has little left to measure
      const off = Math.min(apart(one, other, far), apart(heard, as, far) + 0.5) + (as[0] === heard[0] ? 0 : 0.7) + (one.length > 6 || within(bones, as) ? 0 : 0.6);
      if (off <= most && (!best || off < best.off || (off === best.off && at.times > best.times))) best = { off, times: at.times, other };
    }
  }
  return best?.other ?? null;
}

/** Every word that finds a picture, as a Map of each to how many it finds (`times`), and whether it is in one's name, or is one of `called`, what else the everyday things are called (a bike is a bicycle). */
export function wordsIn(things, called = []) {
  const words = new Map(), names = new Set(called);
  for (const [name, hay] of things) {
    const its = new Set(plain(name.replace(/-/g, ' ')).split(' '));
    for (const word of new Set(hay.trim().split(' '))) {
      if (word.length < 3) continue;
      const at = words.get(word) ?? { times: 0, named: false };
      at.times++;
      at.named ||= its.has(word) || names.has(word);
      words.set(word, at);
    }
  }
  return words;
}

/** What two or three words written as one are when they are not ("icecream", "trex"), as they stand in a picture's words, or null. */
export function asWords(word, things) {
  if (word.length < 4) return null;
  const spaced = new RegExp(` (${[...word].join(' ?')}) `);
  for (const [, hay] of things) { const at = spaced.exec(hay); if (at && !at[1].split(' ').some((part) => SMALL.has(part))) return at[1]; }   // "adam" is no dam
  return null;
}

/** What fits() says at most of a word that is in a picture's name, and what a picture that has nothing of a word counts as here: more than any way it can fit one. */
const IN_NAME = 5, NOTHING = 9;

/**
 * What a search finds among `things` ([name, hay], hay as hayOf makes it), the best first: { hits, meant }. What has all that was
 * typed, together, and no more where a picture is called just that; then, of several words, what they are as one ("star fish"), and what is
 * any of them ("cats and dogs", "a red bus"), those nearest to them all first. Where
 * a word finds nothing it is read as the nearest that does ("elefant"), and `meant` is what was then looked for. Until 25 Dec 2026 a
 * search for two things, or one spelt by ear, was told that nobody had drawn it. `words` is wordsIn(things), asked for only if it is wanted.
 */
export function searchIn(query, things, words = () => wordsIn(things)) {
  const inOrder = (all) => all.sort((a, b) => a.fit - b.fit || a.name.length - b.name.length || (a.name < b.name ? -1 : 1)).map(({ name }) => name);
  const forms = searchForms(plain(query).replace(/^(?:an?|the|my|some) (?=..)/, ''));   // "the moon" is in none of what is said of the moon
  if (!forms.length) return { hits: [], meant: null };
  const named = (all, most = Infinity) => things.map(([name, hay]) => ({ name, fit: fits(name, hay, all) })).filter(({ fit }) => fit !== null && fit <= most);
  const fit = named(forms), whole = inOrder(fit);
  const typed = [...new Set(forms[0].split(' '))].filter((word) => !SMALL.has(word) && !/^[a-z0-9]$/.test(word));
  if (!typed.length || (whole.length && typed.length < 2) || fit.some((one) => one.fit === 0)) return { hits: whole, meant: null };
  let guessed = false;
  const read = typed.map((word) => {
    const its = searchForms(word);
    if (things.some(([, hay]) => found(hay, its))) return word;
    const meant = asWords(word, things) ?? meantBy(its, words());
    guessed ||= meant !== null;
    return meant;
  });
  const asks = read.filter((word) => word !== null).map(searchForms), one = typed.length > 1 ? inOrder(named(searchForms(typed.join('')), IN_NAME - 1)) : [];
  const counts = asks.map(([word]) => typed.length < 2 || !(LIKE.has(word) || PEOPLE.has(word))), nobody = typed.length > 1 && !counts.includes(true) && typed.some((word) => PEOPLE.has(word));   // only somebody, and what they are like
  const rest = things.map(([name, hay]) => {
    const each = asks.map((ways) => (ways[0].length < 3 && !hay.includes(` ${ways[0]} `) ? null : fits(name, hay, ways))), has = each.filter((way) => way !== null);
    // one that only mentions one of several words is left out: "blue" is said of 400 pictures
    const is = has.length > 0 && ((has.length === typed.length && !nobody) || each.some((way, i) => way !== null && way <= IN_NAME && counts[i]));
    return { name, is, fit: each.reduce((sum, way) => sum + (way ?? NOTHING), 0) };
  }).filter(({ is }) => is);
  const hits = [...new Set([...whole, ...one, ...inOrder(rest)])];
  return { hits, meant: guessed && hits.length ? asks.map(([word]) => word).join(' ') : null };
}

/** Whether a word is too long for a tile in its usual letters: it gets smaller ones, as no word is ever cut in two, and three tiles still go across a phone (chromosome). */
const long = (said) => said.split(' ').some((word) => word.length > 9);

/** The pixels of a picture of the bank's: { width, height, data } to put on a canvas, its own colours and then the palette's. */
export function picturePixels({ rows, colours = {} }) {
  const height = rows.length, width = Math.max(...rows.map((row) => row.length));
  const data = new Uint8ClampedArray(width * height * 4);
  rows.forEach((row, y) => [...row].forEach((letter, x) => {
    const hex = letter === '.' ? null : colours[letter] ?? PALETTE[letter];
    if (!hex) return;
    data.set([1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).concat(255), (y * width + x) * 4);
  }));
  return { width, height, data };
}

/** A picture on a canvas one pixel a pixel, its size in them for the page's styles (--w, --h) to make it as big as its place says. */
function canvasOf(picture, className) {
  const { width, height, data } = picturePixels(picture);
  const canvas = document.createElement('canvas');
  canvas.className = className;
  canvas.width = width;
  canvas.height = height;
  canvas.style.setProperty('--w', width);
  canvas.style.setProperty('--h', height);
  canvas.setAttribute('aria-hidden', 'true');
  canvas.getContext('2d')?.putImageData(new ImageData(data, width, height), 0, 0);
  return canvas;
}

/** What the large picture is called, its name and its group: a screen reader says it, and so does a note about it (Suggest a change). */
export const pictureLabel = (name, title) => `${nameWords(name)}, in ${title}`;

/** The large picture, as an image with its name and group, which the small ones on their cards need not have, as the card says the name. */
function lookOf(canvas, name, title) {
  canvas.removeAttribute('aria-hidden');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', pictureLabel(name, title));
  return canvas;
}

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

/** How long after somebody last moved the page it notes where they are. Safari takes 100 such notes in half a minute, and no more. */
const RESTS_MS = 400;

/** How many pictures a shelf, or what a search found, is given at a time. */
const LOT = 24;

/** The page, once its index is here: a shelf for every group, its pictures put on it as it is come to and slid along. */
export function startBank() {
  const album = document.getElementById('bank-album');
  if (!album) return;
  const $ = (id) => document.getElementById(id);
  const things = new Map();   // name: { group, title, place, hay }
  const loads = new Map();    // group: its pictures, as a promise
  const rows = new Map();     // a row of pictures (<ul>): { names, given }, what is to go on it and how many are there
  const number = (n) => n.toLocaleString('en-GB');
  const machine = startDaft();
  let finding = null, sought = false, missed = false;   // the words that find each picture, as a promise, whether they have come (or could not), and whether they could not
  let others = [];    // what else the everyday things are called (called, in words.json)
  let known = null;   // every word that finds a picture (wordsIn), worked out the first time a search finds nothing by itself

  /** A group's pictures, asked for once. */
  const picturesOf = (group) => {
    if (!loads.has(group)) {
      loads.set(group, asks(`/bank/${group}.json`).then((shelf) => shelf.pictures).catch((err) => { loads.delete(group); throw err; }));
    }
    return loads.get(group);
  };

  /** A picture's own card, its name at once and its drawing as soon as its group's are here. */
  const tileOf = (name) => {
    const { group } = things.get(name), said = nameWords(name);
    const item = el('li'), tile = el('button', 'bank-tile'), pic = el('span', 'bank-pic');
    tile.type = 'button';
    tile.tabIndex = -1;
    tile.dataset.name = name;
    tile.append(pic, el('span', `bank-name${long(said) ? ' is-long' : ''}`, said));
    item.append(tile);
    if (things.get(name).place) item.className = 'is-place';
    const draw = () => picturesOf(group).then((pictures) => { if (pictures[name]) pic.replaceChildren(canvasOf(pictures[name], 'bank-px')); });
    draw().catch(() => setTimeout(() => draw().catch(() => { /* its name is there */ }), 4000));
    return item;
  };

  /** Puts the next lot on a row, and leaves one of its cards for the Tab key to land on: the arrow keys go along the rest. */
  const more = (row) => {
    const { names, given } = rows.get(row);
    if (given >= names.length) return;
    row.append(...names.slice(given, given + LOT).map(tileOf));
    rows.get(row).given = Math.min(names.length, given + LOT);
    if (!given && row.firstChild) row.firstChild.firstChild.tabIndex = 0;
  };
  /** Whether the end of what a row has is near: along it on a shelf, down the page where it is opened out. */
  const wants = (row) => {
    const { names, given } = rows.get(row);
    if (given >= names.length) return false;
    const box = row.getBoundingClientRect();
    return row.classList.contains('is-open') ? box.bottom < innerHeight * 2 && box.bottom > 0 : row.scrollLeft + row.clientWidth * 2 > row.scrollWidth;
  };
  const fillUp = (row) => { if (wants(row)) { more(row); requestAnimationFrame(() => fillUp(row)); } ends(row); };
  /** Which way there is more of a shelf to see, for the two keys at its ends. */
  const ends = (row) => {
    const shelf = row.parentElement;
    shelf.classList.toggle('has-before', row.scrollLeft > 8);
    shelf.classList.toggle('has-after', row.scrollLeft + row.clientWidth < row.scrollWidth - 8);
  };

  // a shelf's pictures are asked for when it is a screen or so away, so they are there as it comes into sight
  const near = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) if (isIntersecting) { near.unobserve(target); if (!rows.get(target).given) more(target); fillUp(target); }
  }, { rootMargin: '100% 0px' });
  let filling = 0;
  addEventListener('scroll', () => { cancelAnimationFrame(filling); filling = requestAnimationFrame(() => { for (const row of document.querySelectorAll('.bank-row.is-open')) if (rows.get(row)?.given) fillUp(row); }); }, { passive: true });

  const look = $('bank-look'), into = $('bank-look-into');
  /** What a picture is and its other words, under it when it is large. */
  const sayOf = ({ says = '', words = [] } = {}) => {
    $('bank-look-says').textContent = says ? `${says[0].toUpperCase()}${says.slice(1)}.` : '';
    $('bank-look-words').textContent = words.length ? `Also found by: ${words.join(', ')}.` : '';
    $('bank-look-words').hidden = !words.length;
  };
  /** The part of the machine's cartoon a picture can be: who, what or where. */
  const partFor = (name) => Object.keys(LISTS).find((part) => part !== 'does' && LISTS[part].some((one) => one.name === name));
  let opener = null;
  const openLook = async (name) => {
    const thing = things.get(name);
    if (!thing) return;
    look.dataset.name = name;
    $('bank-look-name').textContent = nameWords(name);
    into.hidden = !machine || !partFor(name);
    sayOf();
    const pic = $('bank-look-pic');
    pic.classList.toggle('is-place', thing.place);
    pic.replaceChildren();
    look.showModal();
    try {
      const picture = (await picturesOf(thing.group))[name];
      if (!picture || !look.open || look.dataset.name !== name) return;   // closed, or another picture opened, while it came
      pic.replaceChildren(lookOf(canvasOf(picture, 'bank-look-px'), name, thing.title));
      sayOf(picture);
    } catch { /* its name is there, and the picture and its words come when the page can reach the service again */ }
  };
  look?.addEventListener('click', (event) => {
    if (event.target === look || event.target.closest('[data-close]')) look.close();
  });
  look?.addEventListener('close', () => { opener?.focus({ preventScroll: true }); opener = null; });
  into?.addEventListener('click', () => {
    const name = look.dataset.name;
    opener = null;
    look.close();
    if ($('bank-q').value) { $('bank-q').value = ''; filter(); }   // what a search found stands in the cartoon's place
    $('daft').scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
    machine.put(partFor(name), name);
    $('daft').querySelector(`[data-part="${partFor(name)}"]`).focus({ preventScroll: true });
  });

  /** Along a row by the arrow keys, Home and End, as one stop for Tab. */
  const along = (event) => {
    const row = event.currentTarget, tiles = [...row.querySelectorAll('.bank-tile')], i = tiles.indexOf(document.activeElement);
    const step = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: row.classList.contains('is-open') ? i + 1 : null, ArrowUp: row.classList.contains('is-open') ? i - 1 : null, Home: 0, End: tiles.length - 1 }[event.key];
    if (i < 0 || step === undefined || step === null || !tiles[step]) return;
    event.preventDefault();
    tiles[i].tabIndex = -1;
    tiles[step].tabIndex = 0;
    tiles[step].focus();
  };
  const wake = (row, names) => {
    rows.set(row, { names, given: 0 });
    row.addEventListener('scroll', () => fillUp(row), { passive: true });
    row.addEventListener('keydown', along);
    row.addEventListener('focusin', () => fillUp(row));
    row.addEventListener('click', (event) => {
      const tile = event.target.closest('.bank-tile');
      if (!tile) return;
      opener = tile;
      openLook(tile.dataset.name);
    });
  };

  const build = (index) => {
    const sections = [];
    for (const { group, title, place = false, names } of index.groups) {
      for (const name of names) things.set(name, { group, title, place, hay: hayOf([name, '', []]) });   // found by its name until its other words come (wordsOf)
      const section = el('section', `bank-group${place ? ' is-places' : ''}`);
      section.id = `group-${group}`;
      const head = el('div', 'bank-group-head'), row = el('ul', 'bank-row'), shelf = el('div', 'bank-shelf');
      const all = el('button', 'bank-all', `See all ${number(names.length)}`);
      all.type = 'button';
      all.setAttribute('aria-expanded', 'false');
      all.setAttribute('aria-label', `See all ${number(names.length)} in ${title}`);
      head.append(el('h2', '', title), all);
      row.setAttribute('aria-label', title);
      wake(row, names);
      const slide = (way) => {
        const key = el('button', `bank-slide is-${way}`);
        key.type = 'button';
        key.tabIndex = -1;   // the arrow keys do this from the row itself
        key.setAttribute('aria-hidden', 'true');
        key.addEventListener('click', () => row.scrollBy({ left: (way === 'after' ? 0.8 : -0.8) * row.clientWidth, behavior: calm() ? 'auto' : 'smooth' }));
        return key;
      };
      rows.get(row).open = () => {
        const open = row.classList.toggle('is-open');
        all.setAttribute('aria-expanded', String(open));
        all.textContent = open ? 'Close this shelf' : `See all ${number(names.length)}`;
        all.setAttribute('aria-label', open ? `Close the ${title} shelf` : `See all ${number(names.length)} in ${title}`);
        return open;
      };
      all.addEventListener('click', () => {
        const open = rows.get(row).open();
        if (!open) { row.scrollLeft = 0; if (section.getBoundingClientRect().top < 0) section.scrollIntoView({ block: 'start', behavior: 'instant' }); }
        fillUp(row);
      });
      shelf.append(row, slide('before'), slide('after'));
      section.append(head, shelf);
      sections.push(section);
    }
    album.replaceChildren(...sections);
    for (const row of album.querySelectorAll('.bank-row')) near.observe(row);
  };

  /**
   * The words that find each picture besides its name, asked for once, as the search box is first used, and the search
   * done again with them. Asked for again the next time it is used if they could not be fetched.
   */
  const wordsOf = () => {
    finding ??= asks('/bank/words.json').then(({ words, called = '' }) => {
      others = called.split(' ');
      for (const [name, said] of Object.entries(words)) {
        const thing = things.get(name);
        if (thing) thing.hay = hayOf([name, said, []]);
      }
    }).then(() => { missed = false; }, () => { finding = null; missed = true; }).finally(() => {
      sought = true;
      known = null;
      if ($('bank-q').value.trim()) filter();
    });
    return finding;
  };

  /** Shows the pictures the search finds, the best first, in the place of the cartoon and the shelves, and says how many, or that there are none, once it has every word to look in. */
  const results = $('bank-results');
  const filter = () => {
    const query = $('bank-q').value.trim(), asked = searchForms(query).length > 0;
    // a picture is found by the name on the page too: a browser that translates the page has written another there
    for (const tile of album.querySelectorAll('.bank-tile')) {
      const thing = things.get(tile.dataset.name), shown = plain(tile.textContent);
      if (!thing.hay.includes(` ${shown} `)) { thing.hay += `${shown} `; known = null; }
    }
    const all = [...things].map(([name, { hay }]) => [name, hay]);
    // a word is read as another only once every word is here to look in: until then the one typed may be one of them
    const { hits, meant } = searchIn(query, all, () => (sought && !missed ? known ??= wordsIn(all, others) : new Map()));
    const looking = asked && !hits.length && !sought;   // none by its name, and the other words are still coming
    $('bank-browse').hidden = asked;
    results.hidden = !hits.length;
    const many = hits.length === 1 ? '1 picture' : `${number(hits.length)} pictures`;
    $('bank-found').textContent = hits.length ? (meant ? `Did you mean ${meant}? ${many}` : many) : looking ? 'Looking' : '';
    $('bank-none').hidden = !asked || hits.length > 0 || looking;
    // with the other words not come, it is not known that there is none: "drone bee" finds the bee (24 Dec 2026)
    if (asked && !hits.length) $('bank-none-says').textContent = missed ? unreached(navigator.onLine) : `No picture of "${query}" here.`;
    results.replaceChildren();
    if (!hits.length) return;
    rows.set(results, { names: hits, given: 0 });
    more(results);
    fillUp(results);
  };

  /**
   * Where somebody is on the page, kept with this visit in the tab's history: how far down, the shelves they opened or slid along, and
   * what they looked for. A phone lets go of a page to save memory, and the browser put them back while the page was still a fifth of its
   * height, as its shelves had not come: at its foot, or 3,000 pixels from what they were looking at (24 Dec 2026).
   */
  const was = history.state?.bank ?? null;
  let built = false, back = !was, moved = false;   // built: the names are here, and the search can begin; back: they are where they were; moved: by their own hand, since it opened
  const keepPlace = () => {
    if (!built || !back) return;   // half put back, it would keep half
    const shelves = [...album.querySelectorAll('.bank-row')].map((row) => [row.closest('.bank-group').id, row.classList.contains('is-open'), rows.get(row).given, Math.round(row.scrollLeft)]).filter(([, open, , left]) => open || left > 8);
    history.replaceState({ ...history.state, bank: { y: Math.round(scrollY), tall: album.offsetHeight, shelves, sought: $('bank-q').value.trim(), given: rows.get(results).given } }, '');
  };
  addEventListener('pagehide', keepPlace);
  document.addEventListener('visibilitychange', () => { if (document.hidden) keepPlace(); });
  // and as they rest on the way: loading the page again, Chrome and Firefox have read this before the page is told it is leaving
  let resting = 0;
  const keepSoon = () => { clearTimeout(resting); resting = setTimeout(keepPlace, RESTS_MS); };
  for (const by of ['scroll', 'click', 'input']) addEventListener(by, keepSoon, { passive: true, capture: true });   // a shelf slid along is a scroll of its own
  const giveTo = (row, given) => { while (rows.get(row).given < Math.min(given, rows.get(row).names.length)) more(row); };
  const toPlace = () => { if (!moved) scrollTo({ top: was.y, behavior: 'instant' }); };
  if (was && !was.sought) {
    album.style.minHeight = `${was.tall}px`;   // as tall as it was, until its shelves are here
    toPlace();
  }
  if (was) for (const by of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(by, () => { moved = true; }, { once: true, passive: true });
  const putBack = async () => {
    for (const [id, open, given, left] of was.shelves) {
      const row = document.getElementById(id)?.querySelector('.bank-row');
      if (!row) continue;
      if (open) rows.get(row).open();
      giveTo(row, given);
      row.scrollLeft = left;
    }
    album.style.minHeight = '';
    const q = $('bank-q');
    if (was.sought && !q.value && !touched) q.value = was.sought;   // on the way Back the browser has often put it there itself, and searched for nothing
    if (q.value.trim()) {
      const again = () => { if (q.value.trim() !== was.sought) return; giveTo(results, was.given); toPlace(); };
      filter();   // by the names alone, at once
      again();
      await wordsOf();   // which looks again, now by every word
      again();
      return;
    }
    toPlace();
  };

  $('bank-find').addEventListener('submit', (event) => { event.preventDefault(); $('bank-q').blur(); });
  const box = $('bank-q');
  let typing = 0, touched = false;   // touched: they have written in the box, or cleared it, since the page opened
  box.addEventListener('focus', () => { if (built) wordsOf(); });
  box.addEventListener('input', () => {
    touched = true;
    if (!built) { if (navigator.onLine !== false) begin(); waits(); return; }
    wordsOf();
    clearTimeout(typing);
    typing = setTimeout(filter, 120);
  });
  $('bank-none-all').addEventListener('click', () => { box.value = ''; filter(); box.focus(); });
  wake(results, []);

  /** What is said under the box while the names are not here to look in: that it is looking, or why it cannot. */
  let asking = false, over = false;   // over: the internet came back while they were being asked for on the line that had gone
  const waits = () => { $('bank-found').textContent = !box.value.trim() ? '' : asking && navigator.onLine !== false ? 'Looking' : unreached(navigator.onLine); };
  /**
   * The names, asked for as the page opens, and again when somebody types or the internet comes back if they did not come. They were
   * asked for once, so that a phone that lost its signal for a moment was told it was not online until the page was loaded again, and
   * its search box did nothing (25 Dec 2026).
   */
  const begin = () => {
    if (built || asking) return;
    asking = true;
    if ($('bank-loading')) $('bank-loading').textContent = 'Getting the pictures';
    asks('/bank/names.json').then((index) => {
      build(index);
      built = true;
      if (was) { putBack().finally(() => { back = true; }); return; }
      if (location.hash.startsWith('#group-')) document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'instant' });
      if (box.value || document.activeElement === box) wordsOf();
      if (box.value) filter();   // words the browser kept in the box from before, or typed while the names came
    }).catch(() => {
      if (!built) $('bank-loading').textContent = navigator.onLine === false ? unreached(false) : 'The pictures could not be fetched. Try again in a while.';
    }).finally(() => { asking = false; if (!built && over) begin(); over = false; if (!built) waits(); });
  };
  begin();
  addEventListener('online', () => { over = asking; begin(); if (missed && box.value.trim()) wordsOf(); });
}

if (globalThis.document?.getElementById('bank-album')) startBank();
