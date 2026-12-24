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
import { startDaft } from './daft.js';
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

  /** A group's pictures, asked for once. */
  const picturesOf = (group) => {
    if (!loads.has(group)) {
      loads.set(group, fetch(`/bank/${group}.json`).then((answer) => {
        if (!answer.ok) throw new Error(`${answer.status}`);
        return answer.json();
      }).then((shelf) => shelf.pictures).catch((err) => { loads.delete(group); throw err; }));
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
    finding ??= fetch('/bank/words.json').then((answer) => {
      if (!answer.ok) throw new Error(`${answer.status}`);
      return answer.json();
    }).then(({ words }) => {
      for (const [name, said] of Object.entries(words)) {
        const thing = things.get(name);
        if (thing) thing.hay = hayOf([name, said, []]);
      }
    }).then(() => { missed = false; }, () => { finding = null; missed = true; }).finally(() => {
      sought = true;
      if ($('bank-q').value.trim()) filter();
    });
    return finding;
  };

  /** Shows the pictures the search finds, the best first, in the place of the cartoon and the shelves, and says how many, or that there are none, once it has every word to look in. */
  const results = $('bank-results');
  const filter = () => {
    const query = $('bank-q').value.trim(), forms = searchForms(query);
    // a picture is found by the name on the page too: a browser that translates the page has written another there
    for (const tile of album.querySelectorAll('.bank-tile')) {
      const thing = things.get(tile.dataset.name), shown = plain(tile.textContent);
      if (!thing.hay.includes(` ${shown} `)) thing.hay += `${shown} `;
    }
    const hits = forms.length ? [...things].map(([name, { hay }]) => ({ name, fit: fits(name, hay, forms) })).filter(({ fit }) => fit !== null)
      .sort((a, b) => a.fit - b.fit || a.name.length - b.name.length || (a.name < b.name ? -1 : 1)).map(({ name }) => name) : [];
    const looking = forms.length > 0 && !hits.length && !sought;   // none by its name, and the other words are still coming
    $('bank-browse').hidden = forms.length > 0;
    results.hidden = !hits.length;
    $('bank-found').textContent = hits.length ? (hits.length === 1 ? '1 picture' : `${number(hits.length)} pictures`) : looking ? 'Looking' : '';
    $('bank-none').hidden = !forms.length || hits.length > 0 || looking;
    // with the other words not come, it is not known that nobody has drawn it: "drone bee" finds the bee (24 Dec 2026)
    if (forms.length && !hits.length) $('bank-none-says').textContent = missed ? unreached(navigator.onLine) : `Nobody has drawn "${query}" yet.`;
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
    if (was.sought && !q.value) q.value = was.sought;   // on the way Back the browser has often put it there itself, and searched for nothing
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
  let typing = 0;
  box.addEventListener('focus', () => { if (built) wordsOf(); });
  box.addEventListener('input', () => {
    if (!built) return;
    wordsOf();
    clearTimeout(typing);
    typing = setTimeout(filter, 120);
  });
  $('bank-none-all').addEventListener('click', () => { box.value = ''; filter(); box.focus(); });
  wake(results, []);

  fetch('/bank/names.json').then((answer) => {
    if (!answer.ok) throw new Error(`${answer.status}`);
    return answer.json();
  }).then((index) => {
    build(index);
    built = true;
    if (was) { putBack().finally(() => { back = true; }); return; }
    if (location.hash.startsWith('#group-')) document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'instant' });
    if (box.value || document.activeElement === box) wordsOf();
    if (box.value) filter();   // words the browser kept in the box from before, or typed while the names came
  }).catch(() => {
    $('bank-loading').textContent = navigator.onLine === false ? unreached(false) : 'The pictures could not be fetched. Try again in a while.';
  });
  addEventListener('online', () => { if (missed && box.value.trim()) wordsOf(); });
}

if (globalThis.document?.getElementById('bank-album')) startBank();
