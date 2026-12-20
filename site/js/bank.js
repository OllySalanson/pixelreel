// The picture bank's page (/bank, site/pages/bank.html): every picture a reel can use, group by
// group, found by any word that finds it. The service sends it in three goes (service/shelf.mjs):
// every group and picture's name at once, the words that find each picture besides its name once
// the search box is used, and a group's pictures only as the page comes near that group, each
// drawn on a canvas of its own size, so the page is quick however big the bank grows. A press on
// a picture shows it large, with what it is and its other words, which come with its group's
// pictures. Nothing here runs until startBank() is called on that page.
import { PALETTE } from '../../src/palette.js';

/** A picture's name as words, with a capital: honey-jar is "Honey jar". */
export const nameWords = (name) => { const said = String(name).replace(/-/g, ' '); return said ? said[0].toUpperCase() + said.slice(1) : said; };

/** Text as the search compares it: small letters and numbers, one space between words. */
export const plain = (text) => String(text ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** What a search may mean: the words as typed, and as one of a thing (helmets, boxes, berries). */
export function searchForms(query) {
  const said = plain(query);
  if (!said) return [];
  const forms = [said];
  if (said.length > 3 && said.endsWith('ies')) forms.push(`${said.slice(0, -3)}y`);
  if (said.length > 3 && said.endsWith('es')) forms.push(said.slice(0, -2));
  if (said.length > 2 && said.endsWith('s') && !said.endsWith('ss')) forms.push(said.slice(0, -1));
  return forms;
}

/** Everything that finds a picture, as one line the search looks in: its name, what it is, and its other words. */
export const hayOf = ([name, says, words]) => ` ${plain([name.replace(/-/g, ' '), says, ...words].join(' '))} `;

/** Whether a picture's words (hayOf) hold one of the search's forms at the start of a word. */
export const found = (hay, forms) => !forms.length || forms.some((form) => hay.includes(` ${form}`));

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

/** The page, once its index is here: every group's section with a tile for each picture, drawn as it comes near. */
export function startBank() {
  const album = document.getElementById('bank-album');
  if (!album) return;
  const $ = (id) => document.getElementById(id);
  const things = new Map();   // name: { group, title, place, hay, tile, item }
  const loads = new Map();    // group: its pictures, as a promise
  const number = (n) => n.toLocaleString('en-GB');
  let finding = null, sought = false;   // the words that find each picture, as a promise, and whether they have come (or could not)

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

  /** Draws every picture of a group's section, once its pictures are here. */
  const drawGroup = async (section) => {
    if (section.dataset.drawn) return;
    section.dataset.drawn = 'coming';
    try {
      const pictures = await picturesOf(section.dataset.group);
      for (const tile of section.querySelectorAll('.bank-tile')) {
        const picture = pictures[tile.dataset.name];
        if (picture) tile.querySelector('.bank-pic').replaceChildren(canvasOf(picture, 'bank-px'));
      }
      section.dataset.drawn = 'yes';
    } catch {
      delete section.dataset.drawn;   // tried again when it next comes near
    }
  };

  // a group's pictures are asked for when it is a screen or so away, so they are there as it comes into sight
  const near = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) drawGroup(entry.target);
  }, { rootMargin: '100% 0px' }) : null;

  const look = $('bank-look');
  /** What a picture is and its other words, under it when it is large. */
  const sayOf = ({ says = '', words = [] } = {}) => {
    $('bank-look-says').textContent = says ? `${says[0].toUpperCase()}${says.slice(1)}.` : '';
    $('bank-look-words').textContent = words.length ? `Also found by: ${words.join(', ')}.` : '';
    $('bank-look-words').hidden = !words.length;
  };
  const openLook = async (name) => {
    const thing = things.get(name);
    if (!thing) return;
    $('bank-look-name').textContent = nameWords(name);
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
  look?.addEventListener('close', () => things.get(look.dataset.name)?.tile.focus({ preventScroll: true }));

  const build = (index) => {
    const nav = $('bank-groups'), sections = [];
    for (const { group, title, place = false, names } of index.groups) {
      const section = el('section', `bank-group${place ? ' is-places' : ''}`);
      section.id = `group-${group}`;
      section.dataset.group = group;
      const head = el('h2', 'bank-group-head');
      head.append(el('span', '', title), el('span', 'bank-group-n', number(names.length)));
      const tiles = el('ul', 'bank-tiles');
      for (const name of names) {
        const said = nameWords(name);
        const item = el('li'), tile = el('button', 'bank-tile');
        tile.type = 'button';
        tile.dataset.name = name;
        tile.append(el('span', 'bank-pic'), el('span', `bank-name${long(said) ? ' is-long' : ''}`, said));
        item.append(tile);
        tiles.append(item);
        things.set(name, { group, title, place, hay: hayOf([name, '', []]), tile, item });   // found by its name until its other words come (wordsOf)
      }
      section.append(head, tiles);
      sections.push(section);
      const jump = el('a', 'bank-jump', title);
      jump.href = `#group-${group}`;
      nav.append(jump);
    }
    album.replaceChildren(...sections);
    for (const section of sections) near ? near.observe(section) : drawGroup(section);
  };

  /**
   * Keeps every tile as wide as the longest word of any name needs, in the letters and the spacing chosen in Easier
   * reading (--name-room, site.css): each word long enough to matter, set as a name is, measured once, then taken away.
   */
  const fitNames = async () => {
    await document.fonts?.ready;
    const ruler = el('div', 'bank-ruler'), seen = new Set();
    ruler.setAttribute('aria-hidden', 'true');
    for (const name of things.keys()) {
      const said = nameWords(name), size = long(said) ? 'bank-name is-long' : 'bank-name';
      for (const word of said.split(' ')) {
        if (word.length < 8 || seen.has(`${size} ${word}`)) continue;
        seen.add(`${size} ${word}`);
        ruler.append(el('span', size, word));
      }
    }
    album.append(ruler);
    const widest = Math.max(0, ...[...ruler.children].map((word) => word.getBoundingClientRect().width));
    ruler.remove();
    album.style.setProperty('--name-room', `${Math.ceil(widest)}px`);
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
    }).catch(() => { finding = null; }).finally(() => {
      sought = true;
      if ($('bank-q').value.trim()) filter();
    });
    return finding;
  };

  /** Shows only the pictures the search finds, and says how many, or that there are none, once it has every word to look in. */
  const filter = () => {
    const query = $('bank-q').value.trim(), forms = searchForms(query);
    let total = 0;
    for (const section of album.querySelectorAll('.bank-group')) {
      let inGroup = 0;
      for (const item of section.querySelectorAll('.bank-tiles > li')) {
        const shown = found(things.get(item.firstChild.dataset.name).hay, forms);
        item.hidden = !shown;
        if (shown) inGroup++;
      }
      section.hidden = !inGroup;
      section.querySelector('.bank-group-n').textContent = number(inGroup);   // how many of the group are showing: all of it, or those found
      total += inGroup;
    }
    const looking = forms.length > 0 && !total && !sought;   // none by its name, and the other words are still coming
    $('bank-groups').hidden = forms.length > 0;
    $('bank-found').textContent = forms.length && total ? (total === 1 ? '1 picture found' : `${number(total)} pictures found`) : looking ? 'Looking' : '';
    album.hidden = !total;
    $('bank-none').hidden = total > 0 || looking;
    if (forms.length && !total) $('bank-none-says').textContent = `Nobody has drawn "${query}" yet.`;
  };

  album.addEventListener('click', (event) => {
    const tile = event.target.closest('.bank-tile');
    if (!tile) return;
    look.dataset.name = tile.dataset.name;
    openLook(tile.dataset.name);
  });
  $('bank-find').addEventListener('submit', (event) => { event.preventDefault(); $('bank-q').blur(); });
  const box = $('bank-q');
  let typing = 0, built = false;   // built: the names are here, and the search can begin
  box.addEventListener('focus', () => { if (built) wordsOf(); });
  box.addEventListener('input', () => {
    if (!built) return;
    wordsOf();
    clearTimeout(typing);
    typing = setTimeout(filter, 120);
  });

  fetch('/bank/names.json').then((answer) => {
    if (!answer.ok) throw new Error(`${answer.status}`);
    return answer.json();
  }).then((index) => {
    build(index);
    built = true;
    fitNames();
    // and again whenever the letters, their size or their spacing change (Easier reading sets them on the page, comfort.js)
    let fitting = 0;
    new MutationObserver(() => { cancelAnimationFrame(fitting); fitting = requestAnimationFrame(fitNames); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-font', 'data-size', 'data-space'] });
    if (box.value || document.activeElement === box) wordsOf();
    if (box.value) filter();   // words the browser kept in the box from before, or typed while the names came
  }).catch(() => {
    $('bank-loading').textContent = 'The pictures could not be fetched. Try again in a while.';
  });
}
