// The picture bank on one page (scripts/bank-browse.mjs serves it): every picture, every name
// still to draw, searched and counted, with pictures, colour and place doing the work rather
// than words. It asks the server for the bank every few seconds and draws itself afresh when
// a file of the bank has changed. A press on a picture opens it large, with one button that
// flags it to be drawn again.

const POLL_MS = 3000;

/** What the page can show, and how each looks: its word, its icon and its colour. */
const SHOW = {
  drawn: { word: 'Drawn', icon: 'tick', colour: '#2a7a35' },
  left: { word: 'To draw', icon: 'frame', colour: '#5d6d87' },
  'gave-up': { word: 'Gave up', icon: 'cross', colour: '#b42828' },
  flagged: { word: 'Flagged', icon: 'flag', colour: '#c2580a' }
};

/** Small pixel icons, # where the icon's colour goes. */
const ICONS = {
  tick: ['........##', '.......###', '......###.', '##...###..', '###.###...', '.#####....', '..###.....'],
  cross: ['##.....##', '###...###', '.###.###.', '..#####..', '...###...', '..#####..', '.###.###.', '###...###', '##.....##'],
  frame: ['###.#.###', '#.......#', '#.......#', '.........', '#.......#', '.........', '#.......#', '#.......#', '###.#.###'],
  'frame-small': ['##.#.##', '#.....#', '.......', '#.....#', '.......', '#.....#', '##.#.##'],
  flag: ['##.......', '######...', '#########', '#########', '######...', '##.......', '##.......', '##.......', '##.......'],
  search: ['..####....', '.##..##...', '##....##..', '#......#..', '##....##..', '.##..##...', '..######..', '......###.', '.......###', '........##'],
  eye: ['...#####...', '.##.....##.', '#...###...#', '#..#####..#', '#...###...#', '.##.....##.', '...#####...'],
  pen: ['......##.', '.....####', '....####.', '...####..', '..####...', '.####....', '.###.....', '##.......'],
  back: ['...##', '..##.', '.##..', '##...', '.##..', '..##.', '...##'],
  on: ['##...', '.##..', '..##.', '...##', '..##.', '.##..', '##...'],
  pie: ['..#####..', '.#...###.', '#....####', '#....####', '#########', '#########', '#########', '.#######.', '..#####..'],
  gap: ['#########', '#.......#', '#.#####.#', '#.#...#.#', '#.#...#.#', '#.#####.#', '#.......#', '#########']
};

/** The page's own little picture: a framed hill under a sun, in the palette's letters. */
const LOGO = ['kkkkkkkkkkkkk', 'kbbbbbbbbbbbk', 'kbbbbbbbbyybk', 'kbbbbbbbbyybk', 'kbbbbgbbbbbbk', 'kbbbgggbbbbbk', 'kbbgggggbbgbk', 'kbgggggggggGk', 'kgGgggggggGGk', 'kkkkkkkkkkkkk'];

/** The colour of coverage, worked out elsewhere (bank/coverage.json). */
const COVER = '#1f4e9c';

const $ = (id) => document.getElementById(id);

/** A new element, with a class and words if given. */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const number = (n) => n.toLocaleString('en-GB');
const percent = (part, whole) => (whole ? Math.floor((part / whole) * 100) : 0);
/** A name as words: honey-jar is "honey jar". */
const words = (name) => name.replace(/-/g, ' ');
/** A group as words: food-made is "Food made". */
const groupWords = (group) => { const said = words(group); return said[0].toUpperCase() + said.slice(1); };

/** Text as the search compares it: small letters and numbers, one space between words. */
const plain = (text) => String(text ?? '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** What a search may mean: the word as typed, and then what one of the thing may be called (bee, box, berry, knife), as the website's own has it (searchForms, site/js/bank.js). */
function searchForms(query) {
  const said = plain(query), forms = [said], off = (letters, on = '') => forms.push(`${said.slice(0, -letters)}${on}`);
  if (!said) return [];
  if (said.length < 3 || !said.endsWith('s') || said.endsWith('ss')) return forms;
  if (said.endsWith('ies')) off(3, 'y');
  if (/(?:s|x|z|ch|sh|[^ ]{3}o)es$/.test(said)) off(2);
  if (said.endsWith('ves')) { off(3, 'f'); off(3, 'fe'); }
  off(1);
  return forms;
}

let palette = {};
const hexRgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

/**
 * Rows of letters drawn on a canvas one pixel a letter, sized by CSS (--w and --h, in its own
 * pixels) so it is as big as the place it is in says. `colourOf` gives a letter's colour.
 */
function pixels(rows, colourOf, className) {
  const height = rows.length, width = Math.max(...rows.map((row) => [...row].length));
  const canvas = el('canvas', className);
  canvas.width = width;
  canvas.height = height;
  canvas.style.setProperty('--w', width);
  canvas.style.setProperty('--h', height);
  const g = canvas.getContext('2d'), image = g.createImageData(width, height);
  rows.forEach((row, y) => [...row].forEach((letter, x) => {
    const colour = colourOf(letter);
    if (!colour) return;
    const at = (y * width + x) * 4, [r, gr, b] = hexRgb(colour);
    image.data.set([r, gr, b, 255], at);
  }));
  g.putImageData(image, 0, 0);
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}

/** A picture of the bank's, as drawn: its own colours, then the palette's. */
const picture = (thing, className = 'pic-px') => pixels(thing.rows, (letter) => (letter === '.' ? null : thing.colours?.[letter] ?? palette[letter] ?? null), `${className}${thing.place ? ' is-place' : ''}`);

/** One of the page's icons in a colour. */
const icon = (name, colour, className = 'icon') => pixels(ICONS[name], (letter) => (letter === '#' ? colour : null), className);

// ---------------------------------------------------------------- the bank, as the server last sent it

let bank = null, tag = null;
const byName = new Map();
const pictureCache = new Map();   // a drawing's print: its tile's canvas, kept while the bank changes round it
const state = { q: '', show: 'all', look: null };

/** The groups' badges: each group's first listed name that has a picture, so its most everyday thing. */
const badges = new Map();

function indexBank() {
  byName.clear();
  badges.clear();
  for (const thing of bank.things) {
    byName.set(thing.name, thing);
    thing.hay = ` ${plain([words(thing.name), thing.says, ...thing.words].join(' '))} `;
    if (thing.state === 'drawn' && !badges.has(thing.group)) badges.set(thing.group, thing);
  }
}

/** Whether a thing is among what the page is showing now. */
function shown(thing, forms) {
  if (state.show === 'flagged' ? !thing.flagged : state.show !== 'all' && thing.state !== state.show) return false;
  return !forms.length || forms.some((form, i) => thing.hay.includes(i ? ` ${form} ` : ` ${form}`));   // what was typed may be the start of a word, and the rest are whole words
}

/** A group's badge, drawn small, or an empty frame for a group with nothing drawn yet. */
function badge(group) {
  const thing = badges.get(group);
  const holder = el('span', 'badge');
  holder.append(thing ? picture(thing, 'badge-px') : icon('frame', SHOW.left.colour, 'badge-px'));
  return holder;
}

/** A bar of drawn, to draw and gave up, in their colours, with what it says for whoever cannot see it. */
function meter({ listed, drawn, left, gaveUp }, className = 'meter') {
  const bar = el('span', className);
  bar.setAttribute('role', 'img');
  bar.setAttribute('aria-label', `${number(drawn)} drawn, ${number(left)} to draw, ${number(gaveUp)} gave up, of ${number(listed)}`);
  for (const [part, kind] of [[drawn, 'drawn'], [left, 'left'], [gaveUp, 'gave-up']]) {
    if (!part) continue;
    const piece = el('span', `meter-${kind}`);
    piece.style.setProperty('--part', part / Math.max(listed, 1));
    bar.append(piece);
  }
  return bar;
}

/** How many are still to draw, with the icon the To draw count has, so the number says what it is. */
function toDraw(count, className) {
  const said = el('span', className);
  said.append(icon('frame-small', SHOW.left.colour, 'icon'), el('span', '', number(count)));
  return said;
}

// ---------------------------------------------------------------- the top: the numbers

function drawHeadline() {
  const { all, groups } = bank.counts, head = $('headline');
  head.replaceChildren();

  const whole = el('div', 'whole');
  const big = el('p', 'whole-big');
  big.append(el('strong', 'whole-n', number(all.drawn)), el('span', 'whole-of', ` drawn of ${number(all.listed)}`), el('span', 'whole-pc', `${percent(all.drawn, all.listed)}%`));
  whole.append(big, meter(all, 'meter meter-big'));
  head.append(whole);

  const tiles = el('div', 'stats');
  for (const [show, count] of [['drawn', all.drawn], ['left', all.left], ['gave-up', all.gaveUp], ['flagged', all.flagged]]) {
    const look = SHOW[show], button = el('button', `stat stat-${show}`);
    button.type = 'button';
    button.dataset.show = show;
    button.setAttribute('aria-pressed', String(state.show === show));
    button.append(icon(look.icon, look.colour, 'stat-icon'), el('strong', 'stat-n', number(count)), el('span', 'stat-word', look.word));
    tiles.append(button);
  }
  head.append(tiles);

  const gaps = [...groups].filter((g) => g.left > 0).sort((a, b) => b.left - a.left).slice(0, 3);
  if (gaps.length) {
    const row = el('div', 'gaps');
    const label = el('p', 'gaps-label');
    label.append(icon('gap', SHOW.left.colour, 'icon'), el('span', '', 'Biggest gaps'));
    row.append(label);
    for (const g of gaps) {
      const jump = el('button', 'gap');
      jump.type = 'button';
      jump.dataset.group = g.group;
      jump.append(badge(g.group), el('span', 'gap-name', groupWords(g.group)), toDraw(g.left, 'gap-n'));
      jump.setAttribute('aria-label', `${groupWords(g.group)}: ${number(g.left)} to draw`);
      row.append(jump);
    }
    head.append(row);
  }

  if (bank.coverage) {
    const cover = el('div', 'coverage');
    const label = el('p', 'coverage-label');
    label.append(icon('pie', COVER, 'icon'), el('span', '', 'Coverage'));
    if (bank.coverage.day) label.append(el('span', 'coverage-day', bank.coverage.day));
    cover.append(label);
    for (const figure of bank.coverage.figures) {
      const card = el('div', 'cover');
      const pc = percent(figure.have, figure.of), bar = el('span', 'cover-bar'), fill = el('span', 'cover-fill');
      fill.style.setProperty('--part', figure.have / figure.of);
      bar.append(fill);
      card.append(el('strong', 'cover-pc', `${pc}%`), el('span', 'cover-label', figure.label), bar, el('span', 'cover-of', `${number(figure.have)} of ${number(figure.of)}`));
      cover.append(card);
    }
    if (bank.coverage.about) cover.append(el('p', 'coverage-about', bank.coverage.about));
    head.append(cover);
  }
}

// ---------------------------------------------------------------- the groups down the side

function drawGroups() {
  const nav = $('groups');
  nav.replaceChildren();
  for (const counts of bank.counts.groups) {
    const item = el('button', 'group-key');
    item.type = 'button';
    item.dataset.group = counts.group;
    item.setAttribute('aria-label', `${groupWords(counts.group)}: ${number(counts.drawn)} of ${number(counts.listed)} drawn`);
    const said = el('span', 'group-key-words');
    said.append(el('span', 'group-key-name', groupWords(counts.group)), meter(counts, 'meter meter-small'));
    item.append(badge(counts.group), said, toDraw(counts.left, 'group-key-n'));
    nav.append(item);
  }
}

// ---------------------------------------------------------------- the album: every group, every thing

const ORDER = { drawn: 0, left: 1, 'gave-up': 2 };

/** Whether a name has a word too long for a tile in its usual letters: it gets smaller ones, as no word is ever cut in two. */
const long = (said) => said.split(' ').some((word) => word.length > 11);

function tile(thing) {
  const button = el('button', `tile tile-${thing.state}${thing.flagged ? ' is-flagged' : ''}${thing.place ? ' is-place' : ''}`);
  button.type = 'button';
  button.dataset.name = thing.name;
  const said = words(thing.name);
  if (thing.state === 'drawn') {
    const frame = el('span', 'tile-pic');
    let canvas = pictureCache.get(thing.drawing);
    if (!canvas) { canvas = picture(thing); pictureCache.set(thing.drawing, canvas); }
    frame.append(canvas);
    button.append(frame, el('span', `tile-name${long(said) ? ' is-long' : ''}`, said));
    button.setAttribute('aria-label', `${said}${thing.flagged ? ', flagged' : ''}`);
  } else {
    button.append(el('span', `tile-empty${long(said) ? ' is-long' : ''}`, said));
    button.setAttribute('aria-label', `${said}, ${SHOW[thing.state].word.toLowerCase()}`);
  }
  if (thing.flagged) button.append(icon('flag', SHOW.flagged.colour, 'tile-mark'));
  else if (thing.state === 'gave-up') button.append(icon('cross', SHOW['gave-up'].colour, 'tile-mark'));
  return button;
}

function drawAlbum() {
  const album = $('album'), groups = new Map(bank.counts.groups.map((counts) => [counts.group, { counts, things: [] }]));
  for (const thing of bank.things) groups.get(thing.group)?.things.push(thing);
  const sections = [];
  for (const [group, { counts, things }] of groups) {
    const section = el('section', 'group');
    section.id = `group-${group}`;
    section.dataset.group = group;
    const head = el('h2', 'group-head');
    const tally = el('span', 'group-tally');
    tally.append(el('strong', '', number(counts.drawn)), el('span', '', ` of ${number(counts.listed)}`));
    head.append(badge(group), el('span', 'group-name', groupWords(group)), meter(counts), tally);
    const covered = bank.coverage?.groups?.[group];
    if (covered) {
      const chip = el('span', 'group-cover');
      chip.append(icon('pie', COVER, 'icon'), el('span', '', `${percent(covered.have, covered.of)}%`));
      chip.setAttribute('aria-label', `Coverage ${percent(covered.have, covered.of)}%`);
      head.append(chip);
    }
    // places are each as big as a whole scene, so they have tiles of their own size
    const tiles = el('div', things.length && things.every((thing) => thing.place) ? 'tiles is-places' : 'tiles');
    tiles.append(...things.sort((a, b) => ORDER[a.state] - ORDER[b.state] || (a.name < b.name ? -1 : 1)).map(tile));
    section.append(head, tiles);
    sections.push(section);
  }
  const none = el('div', 'nothing');
  none.id = 'nothing';
  none.hidden = true;
  none.append(icon('search', '#454f68', 'nothing-icon'), el('p', '', 'Nothing found'));
  album.replaceChildren(...sections, none);
  // a drawing no longer in the bank needs no canvas kept for it
  const prints = new Set(bank.things.map((thing) => thing.drawing).filter(Boolean));
  for (const print of pictureCache.keys()) if (!prints.has(print)) pictureCache.delete(print);
}

/** Shows only what the search and the chosen kind ask for, and says how many that is. */
function applyFilter() {
  const forms = searchForms(state.q);
  let total = 0;
  for (const section of document.querySelectorAll('.group')) {
    let inGroup = 0;
    for (const button of section.querySelectorAll('.tile')) {
      const visible = shown(byName.get(button.dataset.name), forms);
      button.hidden = !visible;
      if (visible) inGroup++;
    }
    section.hidden = !inGroup;
    total += inGroup;
    document.querySelector(`.group-key[data-group="${section.dataset.group}"]`)?.classList.toggle('is-empty', !inGroup);
  }
  markHere();
  $('nothing').hidden = total > 0;
  const narrowed = Boolean(forms.length) || state.show !== 'all';
  $('found').textContent = narrowed ? `${number(total)} found` : '';
  const chip = $('showing');
  chip.hidden = state.show === 'all';
  if (state.show !== 'all') {
    const look = SHOW[state.show];
    chip.replaceChildren(icon(look.icon, look.colour, 'icon'), el('span', '', look.word), icon('cross', '#141b2d', 'icon icon-x'));
    chip.setAttribute('aria-label', `Showing ${look.word.toLowerCase()} only: show all`);
  }
  for (const button of document.querySelectorAll('.stat')) button.setAttribute('aria-pressed', String(button.dataset.show === state.show));
  keepInAddress();
}

// ---------------------------------------------------------------- one thing, large

const look = $('look');

/** The things showing now, in their order on the page, for stepping through. */
const showingNow = () => [...document.querySelectorAll('.tile:not([hidden])')].filter((button) => !button.closest('[hidden]')).map((button) => button.dataset.name);

function fact(iconName, colour, text) {
  const item = el('li', 'fact');
  item.append(icon(iconName, colour, 'icon'), el('span', '', text));
  return item;
}

function drawLook() {
  const thing = byName.get(state.look);
  if (!thing) { closeLook(); return; }
  const pic = $('look-pic');
  pic.className = `look-pic look-pic-${thing.state}${thing.flagged ? ' is-flagged' : ''}`;
  pic.replaceChildren(thing.state === 'drawn' ? picture(thing, 'look-px') : icon(SHOW[thing.state].icon, SHOW[thing.state].colour, 'look-empty'));
  $('look-name').textContent = words(thing.name);
  $('look-says').textContent = thing.says;
  $('look-words').replaceChildren(...thing.words.map((word) => el('li', 'word', word)));
  const facts = [];
  if (thing.state === 'drawn') {
    facts.push(fact('eye', SHOW.drawn.colour, `Seen as "${thing.seen}"`));
    facts.push(fact('pen', '#454f68', `${thing.by}, ${thing.day}`));
  } else if (thing.state === 'gave-up') facts.push(fact('cross', SHOW['gave-up'].colour, 'Nobody knew it twice'));
  else facts.push(fact('frame', SHOW.left.colour, 'Not drawn yet'));
  for (const seen of thing.tries ?? []) facts.push(fact('eye', SHOW['gave-up'].colour, `Taken for "${seen}"`));
  $('look-facts').replaceChildren(...facts);

  const flagPlace = $('look-flag');
  flagPlace.replaceChildren();
  if (thing.state === 'drawn') {
    const button = el('button', `btn ${thing.flagged ? 'btn-paper' : 'btn-flag'}`);
    button.type = 'button';
    button.id = 'flag';
    if (thing.flagged) {
      const note = el('p', 'flagged-note');
      note.append(icon('flag', SHOW.flagged.colour, 'icon'), el('span', '', 'Flagged to redraw'));
      button.append(el('span', '', 'Unflag'));
      flagPlace.append(note, button);
    } else {
      button.append(icon('flag', '#141b2d', 'icon'), el('span', '', 'Flag to redraw'));
      flagPlace.append(button);
    }
    button.addEventListener('click', () => setFlag(thing, !thing.flagged));
  }
  const order = showingNow(), at = order.indexOf(thing.name);
  $('look-back').disabled = at <= 0;
  $('look-on').disabled = at < 0 || at >= order.length - 1;
}

function openLook(name) {
  state.look = name;
  drawLook();
  showLook();
  keepInAddress();
}

/** Opens the panel, holding the keys itself until one is chosen: the arrows step, Tab goes to the buttons. */
function showLook() {
  if (look.open) return;
  look.showModal();
  look.focus();
}

function closeLook() {
  const was = state.look;
  state.look = null;
  if (look.open) look.close();
  keepInAddress();
  if (was) document.querySelector(`.tile[data-name="${was}"]`)?.focus({ preventScroll: true });
}

function step(by) {
  const order = showingNow(), at = order.indexOf(state.look);
  const next = order[at + by];
  if (at < 0 || !next) return;
  state.look = next;
  drawLook();
  keepKeys();
  keepInAddress();
  document.querySelector(`.tile[data-name="${next}"]`)?.scrollIntoView({ block: 'nearest' });
}

async function setFlag(thing, on) {
  const button = $('flag');
  if (button) button.disabled = true;
  try {
    const answer = await fetch('/flag', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: thing.name, drawing: thing.drawing, on }) });
    if (!answer.ok && answer.status !== 409) throw new Error(`${answer.status}`);
  } catch {
    setLive(false);
  }
  await refresh();   // the bank as it is now: the flag, or the picture drawn again since
  if (state.look) { drawLook(); ($('flag') ?? look).focus(); }
}

/** Gives the keys back to the panel when what held them is gone or greyed out, so the arrows still step. */
function keepKeys() {
  const at = document.activeElement;
  if (!look.contains(at) || at.disabled) look.focus();
}

// ---------------------------------------------------------------- where the page is, kept in its address

function keepInAddress() {
  const parts = new URLSearchParams();
  if (state.q) parts.set('q', state.q);
  if (state.show !== 'all') parts.set('show', state.show);
  if (state.look) parts.set('look', state.look);
  const hash = parts.toString();
  history.replaceState(null, '', hash ? `#${hash}` : location.pathname);
}

function readAddress() {
  const parts = new URLSearchParams(location.hash.slice(1));
  state.q = parts.get('q') ?? '';
  state.show = Object.hasOwn(SHOW, parts.get('show') ?? '') ? parts.get('show') : 'all';
  state.look = parts.get('look');
  $('q').value = state.q;
}

// ---------------------------------------------------------------- keeping up with the bank

function setLive(live) {
  const dot = $('live');
  dot.hidden = live;
  dot.textContent = live ? '' : 'Stopped';
}

function draw() {
  indexBank();
  drawHeadline();
  drawGroups();
  drawAlbum();
  applyFilter();
  if (state.look) {
    if (byName.has(state.look)) { drawLook(); showLook(); } else closeLook();
  }
}

async function refresh() {
  try {
    const answer = await fetch('/bank.json', { cache: 'no-store', headers: tag ? { 'if-none-match': tag } : {} });
    if (answer.status === 304) { setLive(true); return; }
    if (!answer.ok) throw new Error(`${answer.status}`);
    const next = await answer.json();
    tag = answer.headers.get('etag');
    bank = next;
    palette = bank.palette;
    document.documentElement.style.setProperty('--cols', bank.size.cols);
    document.documentElement.style.setProperty('--rows', bank.size.rows);
    draw();
    setLive(true);
  } catch {
    setLive(false);
  }
}

// ---------------------------------------------------------------- presses

/** Brings what is shown into sight when it is out of sight under the numbers, as on a phone. */
function toAlbum() {
  const first = document.querySelector('.group:not([hidden])') ?? $('nothing');
  if (first.getBoundingClientRect().top > innerHeight * 0.6) first.scrollIntoView({ block: 'start' });
}

function jumpTo(group) {
  const section = $(`group-${group}`);
  if (!section) return;
  if (section.hidden) { state.q = ''; $('q').value = ''; state.show = 'all'; applyFilter(); }
  section.scrollIntoView({ block: 'start' });
}

/** Marks the group the page is at, down the side or in the strip, and keeps it in sight there. */
function markHere() {
  const strip = $('groups'), top = document.querySelector('.find').offsetHeight + (getComputedStyle(strip).flexDirection === 'row' ? strip.offsetHeight : 0) + 24;
  const here = [...document.querySelectorAll('.group:not([hidden])')].find((section) => section.getBoundingClientRect().bottom > top)?.dataset.group;
  for (const key of strip.querySelectorAll('.group-key')) {
    const at = key.dataset.group === here;
    if (at === key.classList.contains('is-here')) continue;
    key.classList.toggle('is-here', at);
    if (at) {
      // in sight in its own list, without moving the page
      const { offsetLeft: left, offsetTop: down, offsetWidth: wide, offsetHeight: tall } = key;
      if (left < strip.scrollLeft || left + wide > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = left - strip.clientWidth / 2 + wide / 2;
      if (down < strip.scrollTop || down + tall > strip.scrollTop + strip.clientHeight) strip.scrollTop = down - strip.clientHeight / 2 + tall / 2;
    }
  }
}

/** Keeps the page told how tall the search bar is, and the strip of groups under it on a phone, so nothing hides under them. */
function measure() {
  const root = document.documentElement.style, find = document.querySelector('.find'), strip = $('groups');
  const update = () => {
    root.setProperty('--find-h', `${find.offsetHeight}px`);
    root.setProperty('--strip-h', getComputedStyle(strip).flexDirection === 'row' ? `${strip.offsetHeight}px` : '0px');
  };
  new ResizeObserver(update).observe(find);
  new ResizeObserver(update).observe(strip);
  update();
}

function wire() {
  $('logo').append(pixels(LOGO, (letter) => ({ k: '#1a1a1a', b: '#8bcff5', y: '#ffcc4d', g: '#3fa34d', G: '#2a7a35' })[letter] ?? null, 'logo-px'));
  $('search-icon').append(icon('search', '#454f68', 'icon icon-search'));
  $('look-back').append(icon('back', '#141b2d', 'icon'));
  $('look-on').append(icon('on', '#141b2d', 'icon'));
  $('look-close').append(icon('cross', '#141b2d', 'icon'));

  let typing = 0;
  $('q').addEventListener('input', () => {
    clearTimeout(typing);
    typing = setTimeout(() => { state.q = $('q').value; applyFilter(); }, 90);
  });
  $('showing').addEventListener('click', () => { state.show = 'all'; applyFilter(); });
  $('headline').addEventListener('click', (event) => {
    const stat = event.target.closest('.stat');
    if (stat) { state.show = state.show === stat.dataset.show ? 'all' : stat.dataset.show; applyFilter(); toAlbum(); return; }
    const gap = event.target.closest('.gap');
    if (gap) jumpTo(gap.dataset.group);
  });
  $('groups').addEventListener('click', (event) => {
    const key = event.target.closest('.group-key');
    if (key) jumpTo(key.dataset.group);
  });
  $('album').addEventListener('click', (event) => {
    const button = event.target.closest('.tile');
    if (button) openLook(button.dataset.name);
  });
  $('look-back').addEventListener('click', () => step(-1));
  $('look-on').addEventListener('click', () => step(1));
  $('look-close').addEventListener('click', closeLook);
  look.addEventListener('close', () => { if (state.look) closeLook(); });
  // a press on the dim page round it closes it, as a press outside any panel does
  look.addEventListener('click', (event) => { if (event.target === look) closeLook(); });
  look.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); step(1); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  let marking = 0;
  addEventListener('scroll', () => { cancelAnimationFrame(marking); marking = requestAnimationFrame(markHere); }, { passive: true });
}

readAddress();
wire();
measure();
await refresh();
$('loading')?.remove();
setInterval(() => { if (!document.hidden) refresh(); }, POLL_MS);
