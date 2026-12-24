#!/usr/bin/env node
// The library's sheet: every drawing on one page, numbered and big, for a maintainer to say yes or no
// to before it goes in (docs/library.md). Drawn in Node with the player's own kit, so what is
// on the sheet is what a reel shows.
//
//   npm run library -- sheet [--only name,name] [--new name,name] [--out sheet.html] [--title "..."]
//       one page: the people in every skin and in their work clothes, the places, and each
//       thing, with its number, its name and what it is.
//   npm run library -- wanted [--days 7]
//       the drawings the reels wished for over the last week, from the service's day book.
//   npm run library -- week [--names "a,b"] [--most 8]
//       the weekly drawing: Opus draws the most wanted things, a second Claude is shown each
//       without its name and says what it sees, and they go on one sheet to approve.
//   npm run library -- add library-week.json [--skip name,name]
//       writes the drawings approved into src/library.js.
//   npm run library -- outfits [--only spacesuit,judge] [--people woman,man] [--out outfits/] [--look] [--weekly 0.9]
//       what people wear (WEARS), each on two people (a woman and a man, unless asked), on numbered pages without their
//       names (outfits-01.png, ...) and key.json, which says which number is which. --look shows
//       each page to two fresh Claudes, Sonnet and Opus, on a Claude Code login (scripts/claude-login.mjs,
//       never an API key), which each say who each is, and says which were known: by one of the
//       outfit's `who` words, in both answers. No call is made once the login's weekly use reaches --weekly.
//   npm run library -- moves [--only fall,burst] [--still] [--out moves/] [--look] [--weekly 0.9]
//       the moves that show something happening (MOVE_LOOKS: rain falling, a rocket lifting off),
//       each as a strip of four moments on numbered pages with nothing that names it, and
//       key.json. --look asks a fresh Claude on a Claude Code login what is happening in each, and
//       says which were known: by one of the look's words. With --still, each is one picture instead,
//       as it is held for somebody whose device asks for less motion (px.still in src/kit.js).
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createKit, H, W } from '../src/kit.js';
import { PEOPLE, THINGS, WEARS } from '../src/library.js';
import { drawPicture, SKINS } from '../src/pictures.js';
import { GROUND, PLACES, SPOTS } from '../src/stage.js';
import { createBank, fill, namesIt } from '../service/bank.mjs';
import { checkLogin, loginAsker, loginSettings, newMeter, WEEKLY_MOST } from './claude-login.mjs';
import { addToLibrary, blindLook, drawingProblems, drawThing, libraryHas, libraryName } from './drawer.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

let canvasModule = null;
async function canvas() {
  if (!canvasModule) {
    canvasModule = await import('@napi-rs/canvas');
    canvasModule.GlobalFonts.registerFromPath(join(ROOT, 'fonts', 'orange-kid.woff2'), 'Orange Kid');
  }
  return canvasModule;
}

/** A stage picture drawn as a PNG data address, `scale` sheet pixels to a picture pixel, at `t` seconds in. */
async function stagePng(picture, { scale = 2, t = 6, width = W, height = H, left = 0, top = 0 } = {}) {
  const { createCanvas } = await canvas();
  const c = createCanvas(width * scale, height * scale), g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
  drawPicture(picture, t, createKit(g));
  return `data:image/png;base64,${c.toBuffer('image/png').toString('base64')}`;
}

/** One thing by itself on a pale card, as big as fits at a whole number of sheet pixels to one of its own, so it stays crisp. */
async function thingPng(thing) {
  const { createCanvas } = await canvas();
  const cols = thing.rows[0].length, rows = thing.rows.length, width = 300, height = 200;
  const scale = Math.max(1, Math.min(8, Math.floor((width - 40) / cols), Math.floor((height - 40) / rows)));
  const c = createCanvas(width, height), g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#dfe7ee';
  g.fillRect(0, 0, width, height);
  g.fillStyle = '#c3ced8';
  g.fillRect(0, height - 24, width, 24);
  createKit(g).sprite(thing.rows, Math.round((width - cols * scale) / 2), height - 24 - rows * scale, scale, false, thing.colours ?? null);
  return `data:image/png;base64,${c.toBuffer('image/png').toString('base64')}`;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const SPOTS3 = ['left', 'middle', 'right'];

/** The sheet as one page of HTML. `things` are the names of the things on it (all, unless asked). */
export async function sheetHtml({ things = Object.keys(THINGS), people = Object.keys(PEOPLE), places = Object.keys(PLACES), title = 'New drawings for Pixel Reel', fresh = [], drafts = {} } = {}) {
  let n = 0;
  const cards = [];
  // the people: each in the three skins, then in each thing they can wear
  const peopleRows = [];
  for (const is of people) {
    const outline = PEOPLE[is].outline;
    const skins = outline ? [undefined] : Object.keys(SKINS);
    const crowd = skins.map((skin, i) => ({ id: `p${i}`, is, spot: SPOTS3[i] ?? 'middle', skin, label: skin ?? 'anyone' }));
    const png = await stagePng({ type: 'stage', place: 'plain', things: crowd, moves: [{ do: 'pulse', on: 'p0', at: 99 }] }, { scale: 3, top: 84, height: 82 });
    peopleRows.push({ n: ++n, name: is, says: outline ? 'anyone at all: a plain outline' : `${is.replace('-', ' ')}, in each skin, with hair of their own`, png });
  }
  const wears = Object.entries(WEARS).filter(([, w]) => w), slots = ['far-left', 'left', 'middle', 'right', 'far-right'];
  for (let i = 0; i < wears.length; i += 5) {
    const five = wears.slice(i, i + 5);
    const dressed = five.map(([name], k) => ({ id: `w${k}`, is: ['woman', 'man', 'girl', 'older-man', 'boy', 'older-woman'][(i + k) % 6], spot: slots[k], wears: name, label: name, skin: Object.keys(SKINS)[(i + k) % 3] }));
    const png = await stagePng({ type: 'stage', place: 'plain', things: dressed, moves: [{ do: 'pulse', on: 'w0', at: 99 }] }, { scale: 3, top: 76, height: 90 });
    peopleRows.push({ n: ++n, name: 'what people wear', says: five.map(([name, w]) => `${name}: ${w.says}`).join('. '), png });
  }
  for (const name of things) {
    const thing = drafts[name] ?? THINGS[name];
    const png = await thingPng(thing);
    // a new drawing says what a second Claude, not told its name, took it for
    const seen = thing.seen ? ` Shown it without its name, Claude saw: ${thing.seen}.${thing.recognised ? '' : ' Not known at a glance.'}` : '';
    cards.push({ n: ++n, name, says: `${thing.says}.${seen}`.replace(/\.\./g, '.'), group: thing.group, png, unknown: thing.seen && !thing.recognised });
  }
  const placeCards = [];
  for (const place of places) {
    const png = await stagePng({ type: 'stage', place, things: [{ id: 'r', is: 'reelie', spot: 'far-left' }], moves: [{ do: 'pulse', on: 'r', at: 99 }] }, { scale: 2, t: 3 });
    placeCards.push({ n: ++n, name: place, says: PLACES[place], png });
  }
  const groups = [...new Set(cards.map((c) => c.group))];
  const card = (c, wide = false) => `<figure class="${[wide ? 'wide' : '', c.unknown ? 'unknown' : ''].join(' ').trim()}"><span class="n">${c.n}</span>${fresh.includes(c.name) || c.says.split('. ').some((bit) => fresh.includes(bit.split(':')[0])) ? '<span class="new">new</span>' : ''}<img src="${c.png}" alt="${esc(c.name)}"><figcaption><b>${esc(c.name)}</b> ${esc(c.says)}</figcaption></figure>`;
  return `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
  :root { --bg: #0d1b2a; --card: #13203a; --ink: #ebeac5; --gold: #ffcc4d; --faint: #9fb3c8; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--ink); font: 18px/1.5 Verdana, 'DejaVu Sans', sans-serif; }
  main { max-width: 1240px; margin: 0 auto; padding: 24px 16px 64px; }
  h1 { color: var(--gold); font-size: 30px; margin: 0 0 4px; }
  h2 { color: var(--gold); font-size: 22px; margin: 36px 0 12px; }
  p { margin: 0 0 8px; color: var(--faint); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px; }
  .grid.wide { grid-template-columns: repeat(auto-fill, minmax(560px, 1fr)); }
  figure { position: relative; margin: 0; background: var(--card); border: 2px solid #24476b; border-radius: 6px; overflow: hidden; }
  figure img { display: block; width: 100%; height: auto; image-rendering: pixelated; }
  figcaption { padding: 8px 12px 10px; font-size: 16px; color: var(--faint); }
  figcaption b { display: block; color: var(--ink); font-size: 18px; }
  figure.unknown { border-color: #ff8c2a; }
  .new { position: absolute; top: 8px; right: 8px; padding: 2px 8px; background: #55d6be; color: #1a1a1a; font-weight: bold; border-radius: 4px; }
  .n { position: absolute; top: 8px; left: 8px; min-width: 36px; padding: 2px 8px; background: var(--gold); color: #1a1a1a; font-weight: bold; text-align: center; border-radius: 4px; }
</style></head>
<body><main>
<h1>${esc(title)}</h1>
<p>${n} drawings${fresh.length ? ', the new ones marked' : ''}. Say yes to the sheet, or give the numbers to draw again.</p>
<h2>People</h2>
<div class="grid wide">${peopleRows.map((c) => card(c, true)).join('')}</div>
${groups.map((group) => `<h2>${esc(group)}</h2>\n<div class="grid">${cards.filter((c) => c.group === group).map((c) => card(c)).join('')}</div>`).join('\n')}
${placeCards.length ? `<h2>Places</h2>\n<div class="grid wide">${placeCards.map((c) => card(c, true)).join('')}</div>` : ''}
</main></body></html>
`;
}

/** What a reader shown the outfits without their names is asked. */
export const OUTFIT_LOOK = 'Each numbered box shows two people dressed the same way. For each number, say who someone dressed like this is, ' +
  'or what they are dressed for, in four words at most. Reply with one line of JSON for each number, such as {"n": 1, "seen": "your answer"}, and nothing else.';

/**
 * The outfits `names` on numbered pages without their names, six to a page, each worn by two
 * `people` of different skins on a plain stage, as the player draws them: { pages, key },
 * `pages` PNGs and `key` the outfit at each number.
 */
export async function outfitPages(names = Object.keys(WEARS).filter((name) => WEARS[name]), { people = ['woman', 'man'], per = 6, cols = 3 } = {}) {
  const { createCanvas } = await canvas();
  // a cell is 140 by 100 picture pixels: the left and middle spots, from above the tallest hat to the ground
  const cellW = 140, cellH = 100, scale = 3, left = SPOTS.left - 39, top = GROUND - 94, skins = Object.keys(SKINS);
  const pages = [], key = {};
  for (let start = 0; start < names.length; start += per) {
    const these = names.slice(start, start + per), rows = Math.ceil(these.length / cols);
    const c = createCanvas(Math.min(cols, these.length) * cellW * scale, rows * cellH * scale), g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    for (const [k, name] of these.entries()) {
      const n = start + k + 1, x = (k % cols) * cellW * scale, y = Math.floor(k / cols) * cellH * scale;
      key[n] = name;
      const things = people.slice(0, 2).map((is, p) => ({ id: `p${p}`, is, spot: ['left', 'middle'][p], wears: name, ...(PEOPLE[is].outline ? {} : { skin: skins[(n + p) % 3] }) }));
      g.save();
      g.beginPath();
      g.rect(x, y, cellW * scale, cellH * scale);
      g.clip();
      g.setTransform(scale, 0, 0, scale, x - left * scale, y - top * scale);
      drawPicture({ type: 'stage', place: 'plain', things, moves: [{ do: 'pulse', on: 'p0', at: 99 }] }, 6, createKit(g));
      g.restore();
      g.fillStyle = '#ffcc4d';
      g.fillRect(x + 8, y + 8, 48, 34);
      g.fillStyle = '#1a1a1a';
      g.font = 'bold 26px sans-serif';
      g.fillText(String(n), x + 14, y + 35);
      g.strokeStyle = '#24476b';
      g.lineWidth = 2;
      g.strokeRect(x + 1, y + 1, cellW * scale - 2, cellH * scale - 2);
    }
    pages.push(c.toBuffer('image/png'));
  }
  return { pages, key };
}

/**
 * What a reader on a Claude Code login (`ask`, loginAsker) says of each numbered outfit on `pages`,
 * and whether it is known (`key` says which outfit each number is): [{ n, name, seen, known }].
 */
export async function lookAtOutfits(pages, key, ask, { model = 'claude-sonnet-5-5' } = {}) {
  const seen = {};
  for (const page of pages) {
    const { result } = await ask('looker', {
      model, output_config: { effort: 'low' }, system: '',
      messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: page.toString('base64') } }, { type: 'text', text: OUTFIT_LOOK }] }]
    });
    for (const line of String(result.result ?? '').split('\n')) {
      try { const said = JSON.parse(line.trim()); if (Number.isInteger(said?.n) && typeof said.seen === 'string') seen[said.n] = said.seen.trim().slice(0, 60); } catch { /* not a line of JSON */ }
    }
  }
  return Object.entries(key).map(([n, name]) => ({ n: Number(n), name, seen: seen[n] ?? '', known: namesIt({ name, words: WEARS[name].who ?? [] }, seen[n] ?? '') }));
}

/** Who looks at the outfits: an outfit is known when both say it, as a bank picture is kept (JUDGES in bank-lot.mjs). */
export const OUTFIT_JUDGES = [['sonnet', 'claude-sonnet-5-5'], ['opus', 'claude-opus-5-5']];

/**
 * What each of OUTFIT_JUDGES says of each numbered outfit on `pages`, asked side by side:
 * [{ n, name, sonnet, opus, known }], known when every judge's answer names it.
 */
export async function judgeOutfits(pages, key, ask) {
  const looks = await Promise.all(OUTFIT_JUDGES.map(([, model]) => lookAtOutfits(pages, key, ask, { model })));
  return looks[0].map(({ n, name }, k) => ({ n, name, ...Object.fromEntries(OUTFIT_JUDGES.map(([who], j) => [who, looks[j][k].seen])), known: looks.every((look) => look[k].known) }));
}

/**
 * Each move that shows something happening (an event), in the uses the study found most, as
 * a stage with no labels, the moments to draw it at, and the words that say what is going on,
 * which a reader's answer is matched against. `pictures` are the bank's, which the service
 * would hand the reel by name (fill in service/bank.mjs).
 */
export const MOVE_LOOKS = [
  { move: 'fall', use: 'rain', pictures: ['water-drop'], times: [1.1, 1.9, 2.9, 4.1], words: ['rain', 'raining', 'rainy', 'rainfall', 'downpour', 'drizzle', 'shower', 'wet weather'],
    stage: { place: 'street', things: [{ id: 'a', is: 'woman', spot: 'left' }, { id: 'b', is: 'house', spot: 'right' }], moves: [{ do: 'fall', what: 'water-drop', at: 1.2 }] } },
  { move: 'fall', use: 'snow', pictures: ['snowflake'], times: [1.1, 2.3, 3.5, 4.9], words: ['snow', 'snowing', 'snowfall', 'snowflakes', 'snowy', 'blizzard'],
    stage: { place: 'park', things: [{ id: 'a', is: 'boy', spot: 'middle', wears: 'winter-coat' }], moves: [{ do: 'fall', what: 'snowflake', at: 1.2 }] } },
  { move: 'fall', use: 'leaves', pictures: ['leaf'], times: [1.1, 2.3, 3.5, 4.9], words: ['leaves falling', 'leaf falling', 'falling leaves', 'autumn', 'fall', 'leaves drop', 'leaves blowing', 'shedding'],
    stage: { place: 'park', things: [{ id: 'a', is: 'tree', spot: 'middle', size: 'big' }], moves: [{ do: 'fall', what: 'leaf', on: 'a', at: 1.2 }] } },
  { move: 'rise', use: 'steam', pictures: [], times: [1.1, 2.1, 3.1, 4.3], words: ['steam', 'steaming', 'steamy', 'boil', 'boiling', 'boils', 'smoke', 'smoking'],
    stage: { place: 'kitchen', things: [{ id: 'a', is: 'kettle', spot: 'middle' }], moves: [{ do: 'rise', on: 'a', at: 1.2 }] } },
  { move: 'grow', use: 'a tree', pictures: [], times: [1, 1.6, 2.1, 3.3], words: ['grow', 'growing', 'grows', 'sprout', 'sprouting', 'sprouts'],
    stage: { place: 'outside', things: [{ id: 'a', is: 'tree', spot: 'middle', size: 'big' }], moves: [{ do: 'grow', who: 'a', at: 1.2 }] } },
  { move: 'shrink', use: 'ice melting', pictures: ['ice-cube'], times: [1, 1.7, 2.3, 3.1], words: ['melt', 'melting', 'melts', 'shrink', 'shrinking', 'shrinks', 'disappear', 'disappearing', 'vanish', 'vanishing'],
    stage: { place: 'kitchen', things: [{ id: 'a', is: 'ice-cube', spot: 'middle' }], moves: [{ do: 'shrink', who: 'a', at: 1.2 }] } },
  { move: 'burst', use: 'a volcano', pictures: ['volcano'], times: [1, 1.3, 1.6, 2.3], words: ['erupt', 'erupting', 'erupts', 'eruption', 'explode', 'exploding', 'explodes', 'explosion', 'burst', 'bursting', 'blast', 'blowing up', 'blows up'],
    stage: { place: 'outside', things: [{ id: 'a', is: 'volcano', spot: 'middle', size: 'big' }], moves: [{ do: 'burst', on: 'a', at: 1.2 }] } },
  { move: 'burst', use: 'a firework', pictures: [], times: [1, 1.3, 1.6, 2.3], words: ['firework', 'fireworks', 'explode', 'exploding', 'explodes', 'explosion', 'burst', 'bursting', 'bang', 'blast', 'blowing up', 'blows up'],
    stage: { place: 'night', things: [{ id: 'a', is: 'rocket', spot: 'middle', up: true }], moves: [{ do: 'burst', on: 'a', at: 1.2 }] } },
  { move: 'launch', use: 'a rocket', pictures: [], times: [1, 1.6, 2.3, 2.9], words: ['launch', 'launching', 'launches', 'lift off', 'lifting off', 'lifts off', 'liftoff', 'blast off', 'blasting off', 'blasts off', 'take off', 'taking off', 'takes off', 'takeoff'],
    stage: { place: 'outside', things: [{ id: 'a', is: 'rocket', spot: 'middle', size: 'big' }], moves: [{ do: 'launch', who: 'a', at: 1.2 }] } },
  { move: 'launch', use: 'a plane', pictures: [], times: [1, 1.6, 2.2, 2.7], words: ['take off', 'taking off', 'takes off', 'takeoff', 'launch', 'launching', 'lift off', 'lifting off', 'flying away', 'flies away', 'flying off'],
    stage: { place: 'outside', things: [{ id: 'a', is: 'plane', spot: 'left' }], moves: [{ do: 'launch', who: 'a', at: 1.2 }] } },
  { move: 'burn', use: 'a house on fire', pictures: [], times: [1, 1.5, 2.3, 3.3], words: ['fire', 'burning', 'burn', 'burns', 'burnt', 'flames', 'flaming', 'ablaze', 'blaze', 'alight'],
    stage: { place: 'street', things: [{ id: 'a', is: 'house', spot: 'middle' }], moves: [{ do: 'burn', on: 'a', at: 1.2 }] } },
  { move: 'break', use: 'a glass', pictures: ['glass'], times: [1, 1.45, 1.85, 2.7], words: ['break', 'breaking', 'breaks', 'broken', 'broke', 'smash', 'smashing', 'smashes', 'smashed', 'shatter', 'shattering', 'shatters', 'shattered', 'crack', 'cracking', 'cracks', 'cracked'],
    stage: { place: 'kitchen', things: [{ id: 'a', is: 'glass', spot: 'middle' }], moves: [{ do: 'break', who: 'a', at: 1.2 }] } },
  { move: 'break', use: 'a phone', pictures: [], times: [1, 1.45, 1.85, 2.7], words: ['break', 'breaking', 'breaks', 'broken', 'broke', 'smash', 'smashing', 'smashes', 'smashed', 'shatter', 'shattering', 'shatters', 'shattered', 'crack', 'cracking', 'cracks', 'cracked'],
    stage: { place: 'home', things: [{ id: 'a', is: 'phone', spot: 'middle' }], moves: [{ do: 'break', who: 'a', at: 1.2 }] } },
  { move: 'shake', use: 'a phone buzzing', pictures: [], times: [1, 1.3, 1.6, 1.9], words: ['shake', 'shaking', 'shakes', 'vibrate', 'vibrating', 'vibrates', 'buzz', 'buzzing', 'buzzes', 'ring', 'ringing', 'rings', 'tremble', 'trembling', 'shudder', 'shuddering', 'wobble', 'wobbling', 'jiggle', 'jiggling'],
    stage: { place: 'home', things: [{ id: 'a', is: 'phone', spot: 'middle' }], moves: [{ do: 'shake', who: 'a', at: 1.2, again: true }] } },
  { move: 'shake', use: 'an earthquake', pictures: [], times: [1, 1.3, 1.6, 1.9], words: ['earthquake', 'quake', 'tremor', 'shake', 'shaking', 'shakes', 'tremble', 'trembling', 'shudder', 'shuddering', 'wobble', 'wobbling', 'rattle', 'rattling'],
    stage: { place: 'street', things: [{ id: 'a', is: 'house', spot: 'left' }, { id: 'b', is: 'flats', spot: 'right' }], moves: [{ do: 'shake', who: 'a', at: 1.2 }, { do: 'shake', who: 'b', at: 1.2 }] } },
  { move: 'crash', use: 'a car crash', pictures: [], times: [1, 1.5, 1.8, 2.6], words: ['crash', 'crashing', 'crashes', 'crashed', 'collide', 'colliding', 'collides', 'collision', 'hit', 'hits', 'hitting', 'smash', 'smashing', 'bump', 'bumping', 'accident', 'pile up', 'ram', 'rams', 'ramming'],
    stage: { place: 'street', things: [{ id: 'a', is: 'car', spot: 'far-left' }, { id: 'b', is: 'van', spot: 'right', flip: true }], moves: [{ do: 'crash', who: 'a', to: 'b', at: 1.2 }] } },
  { move: 'glow', use: 'a light bulb', pictures: [], times: [1, 1.4, 1.9, 2.7], words: ['light', 'lights', 'lit', 'lighting', 'light up', 'lights up', 'glow', 'glowing', 'glows', 'shine', 'shining', 'shines', 'bright', 'idea', 'switched on', 'turned on', 'turns on', 'illuminated'],
    stage: { place: 'home', things: [{ id: 'a', is: 'lightbulb', spot: 'middle' }], moves: [{ do: 'glow', on: 'a', at: 1.2 }] } },
  { move: 'spin', use: 'a wheel', pictures: ['wheel'], times: [1.2, 1.4, 1.6, 1.8], words: ['spin', 'spinning', 'spins', 'turn', 'turning', 'turns', 'rotate', 'rotating', 'rotates', 'rotation', 'roll', 'rolling', 'rolls', 'whirl', 'whirling', 'twirl', 'twirling'],
    stage: { place: 'plain', things: [{ id: 'a', is: 'wheel', spot: 'middle', size: 'big' }], moves: [{ do: 'spin', who: 'a', at: 1.2 }] } },
  { move: 'beat', use: 'a heart', pictures: [], times: [1.2, 1.26, 1.5, 2.1], words: ['beat', 'beating', 'beats', 'heartbeat', 'pulse', 'pulsing', 'pulses', 'pulsating', 'throb', 'throbbing', 'pump', 'pumping', 'pounding'],
    stage: { place: 'plain', things: [{ id: 'a', is: 'heart', spot: 'middle', size: 'big' }], moves: [{ do: 'beat', who: 'a', at: 1.2 }] } },
  { move: 'cheer', use: 'people cheering', pictures: [], times: [1, 1.3, 1.55, 1.9], words: ['cheer', 'cheering', 'cheers', 'celebrate', 'celebrating', 'celebrates', 'celebration', 'jump', 'jumping', 'jumps', 'joy', 'joyful', 'party', 'partying', 'win', 'winning', 'excited', 'excitement', 'dance', 'dancing', 'hooray', 'happy'],
    stage: { place: 'festival', things: [{ id: 'a', is: 'woman', spot: 'left' }, { id: 'b', is: 'man', spot: 'middle' }, { id: 'c', is: 'girl', spot: 'right' }], moves: [{ do: 'cheer', at: 1.2 }] } },
  { move: 'fight', use: 'two soldiers', pictures: [], times: [1, 1.75, 1.95, 2.3], words: ['fight', 'fights', 'fighting', 'fought', 'battle', 'battling', 'clash', 'clashing', 'combat', 'duel', 'duelling', 'dueling', 'spar', 'sparring', 'box', 'boxing', 'brawl', 'punch', 'punching', 'attack', 'attacking', 'attacks', 'strike', 'strikes', 'swings', 'swinging', 'war'],
    stage: { place: 'outside', things: [{ id: 'a', is: 'man', spot: 'left', wears: 'roman-soldier' }, { id: 'b', is: 'man', spot: 'right', wears: 'armour' }], moves: [{ do: 'fight', who: 'a', to: 'b', at: 1.2 }] } },
  { move: 'fight', use: 'two animals', pictures: ['lion', 'crocodile'], times: [1, 1.75, 1.95, 2.3], words: ['fight', 'fights', 'fighting', 'fought', 'battle', 'battling', 'clash', 'clashing', 'combat', 'duel', 'duelling', 'dueling', 'spar', 'sparring', 'box', 'boxing', 'brawl', 'punch', 'punching', 'attack', 'attacking', 'attacks', 'strike', 'strikes', 'swings', 'swinging', 'war'],
    stage: { place: 'outside', things: [{ id: 'a', is: 'lion', spot: 'left', flip: true }, { id: 'b', is: 'crocodile', spot: 'right' }], moves: [{ do: 'fight', who: 'a', to: 'b', at: 1.2 }] } },
  { move: 'change', use: 'a caterpillar', pictures: ['caterpillar', 'butterfly'], times: [1, 2, 2.35, 3.4], words: ['turn into', 'turns into', 'turning into', 'turned into', 'change', 'changes', 'changing', 'transform', 'transforms', 'transforming', 'transformation', 'become', 'becomes', 'becoming', 'metamorphosis', 'evolve', 'evolves', 'evolving', 'morph', 'morphs', 'morphing'],
    stage: { place: 'park', things: [{ id: 'a', is: 'caterpillar', spot: 'middle' }], moves: [{ do: 'change', who: 'a', what: 'butterfly', at: 1.2 }] } },
  { move: 'change', use: 'a man', pictures: [], times: [1, 2, 2.35, 3.4], words: ['turn into', 'turns into', 'turning into', 'turned into', 'change', 'changes', 'changing', 'transform', 'transforms', 'transforming', 'transformation', 'become', 'becomes', 'becoming', 'metamorphosis', 'evolve', 'evolves', 'evolving', 'morph', 'morphs', 'morphing'],
    stage: { place: 'street', things: [{ id: 'a', is: 'man', spot: 'middle' }], moves: [{ do: 'change', who: 'a', what: 'man', wears: 'superhero', at: 1.2 }] } },
  { move: 'eat', use: 'somebody and bread', pictures: [], times: [1.3, 2, 2.85, 3.7], words: ['eat', 'eats', 'eating', 'ate', 'eaten', 'bite', 'bites', 'biting', 'chew', 'chewing', 'munch', 'munching', 'munches', 'graze', 'grazing', 'grazes', 'devour', 'devouring', 'feed', 'feeding'],
    stage: { place: 'home', things: [{ id: 'a', is: 'woman', spot: 'middle' }], moves: [{ do: 'eat', who: 'a', what: 'bread', at: 1.2 }] } },
  { move: 'eat', use: 'a cow and grass', pictures: ['cow', 'grass'], times: [1, 2, 2.85, 3.7], words: ['eat', 'eats', 'eating', 'ate', 'eaten', 'bite', 'bites', 'biting', 'chew', 'chewing', 'munch', 'munching', 'munches', 'graze', 'grazing', 'grazes', 'devour', 'devouring', 'feed', 'feeding'],
    stage: { place: 'outside', things: [{ id: 'a', is: 'cow', spot: 'right' }, { id: 'b', is: 'grass', spot: 'left' }], moves: [{ do: 'eat', who: 'a', what: 'b', at: 1.2 }] } },
  { move: 'pour', use: 'tea', pictures: ['teapot'], times: [1, 2.1, 3, 4.4], words: ['pour', 'pours', 'pouring', 'poured', 'fill', 'fills', 'filling', 'filled'],
    stage: { place: 'kitchen', things: [{ id: 'a', is: 'teapot', spot: 'left' }, { id: 'b', is: 'cup', spot: 'middle' }], moves: [{ do: 'pour', from: 'a', to: 'b', what: 'tea', at: 1.2 }] } },
  { move: 'pour', use: 'a watering can', pictures: ['watering-can', 'plant'], times: [1, 2.1, 3, 4.4], words: ['pour', 'pours', 'pouring', 'poured', 'fill', 'fills', 'filling', 'filled', 'water', 'watering', 'waters'],
    stage: { place: 'park', things: [{ id: 'a', is: 'watering-can', spot: 'left' }, { id: 'b', is: 'plant', spot: 'middle' }], moves: [{ do: 'pour', from: 'a', to: 'b', at: 1.2 }] } },
  { move: 'pour', use: 'wine on a rug', pictures: ['glass-of-wine', 'rug'], times: [1, 2.1, 3, 5.4], words: ['spill', 'spills', 'spilling', 'spilled', 'spilt', 'stain', 'stains', 'staining', 'stained'],
    stage: { place: 'home', things: [{ id: 'a', is: 'glass-of-wine', spot: 'left' }, { id: 'b', is: 'rug', spot: 'middle' }], moves: [{ do: 'pour', from: 'a', to: 'b', what: 'wine', at: 1.2 }] } },
  { move: 'orbit', use: 'the Moon', pictures: ['earth'], times: [1.2, 2.6, 4, 5.4], words: ['orbit', 'orbits', 'orbiting', 'revolve', 'revolves', 'revolving', 'circle', 'circles', 'circling', 'go around', 'goes around', 'going around', 'moves around', 'moving around', 'travels around', 'rotates around', 'rotating around', 'spins around', 'round'],
    stage: { place: 'night', things: [{ id: 'a', is: 'moon', spot: 'right' }, { id: 'b', is: 'earth', spot: 'middle' }], moves: [{ do: 'orbit', who: 'a', to: 'b', at: 1.2 }] } },
  { move: 'put', use: 'somebody into bed', pictures: [], times: [1, 1.6, 2.2, 3.4], words: ['bed', 'sleep', 'sleeps', 'sleeping', 'asleep', 'lies', 'lying', 'nap', 'napping'],
    stage: { place: 'bedroom', things: [{ id: 'a', is: 'woman', spot: 'left' }, { id: 'b', is: 'bed', spot: 'middle' }], moves: [{ do: 'put', what: 'a', on: 'b', at: 1.2 }] } },
  { move: 'put', use: 'a cloth on a stain', pictures: ['cleaning-cloth', 'rug'], times: [1, 1.6, 2.2, 3.4], words: ['onto', 'cover', 'covers', 'covering', 'covered', 'clean', 'cleans', 'cleaning', 'put on', 'placed on', 'laid', 'lays', 'on stain', 'stain', 'stained', 'spill', 'blot', 'blotting', 'wipe', 'wipes', 'wiping'],
    stage: { place: 'home', things: [{ id: 'a', is: 'cleaning-cloth', spot: 'left' }, { id: 'b', is: 'rug', spot: 'middle', stain: 'wine' }], moves: [{ do: 'put', what: 'a', on: 'b', at: 1.2 }] } },
  { move: 'join', use: 'jump leads', pictures: ['car-battery'], times: [1, 1.7, 2.3, 3.4], words: ['jump', 'jumper', 'leads', 'cable', 'cables', 'wire', 'wires', 'wired', 'connect', 'connects', 'connected', 'connecting', 'linked', 'linking', 'joined'],
    stage: { place: 'street', things: [{ id: 'a', is: 'car-battery', spot: 'left' }, { id: 'b', is: 'car-battery', spot: 'right' }], moves: [{ do: 'join', from: 'a', to: 'b', what: 'leads', at: 1.2 }] } },
  { move: 'join', use: 'a boat and a rope', pictures: ['boat', 'mooring-post'], times: [1, 1.7, 2.3, 3.4], words: ['tied', 'tie', 'ties', 'tying', 'rope', 'roped', 'moor', 'moored', 'mooring', 'anchor', 'anchored', 'attached', 'tether', 'tethered', 'towed', 'towing', 'pulled', 'connected'],
    stage: { place: 'sea', things: [{ id: 'a', is: 'boat', spot: 'left' }, { id: 'b', is: 'mooring-post', spot: 'right' }], moves: [{ do: 'join', from: 'a', to: 'b', what: 'rope', at: 1.2 }] } },
  { move: 'push', use: 'a pipe full of marbles', pictures: ['bucket'], times: [0.5, 1.4, 1.6, 2.4], words: ['push', 'pushes', 'pushing', 'pushed', 'marble', 'marbles', 'ball', 'balls', 'bead', 'beads', 'tube', 'pipe', 'rolls', 'rolling'],
    stage: { place: 'park', things: [{ id: 'a', is: 'girl', spot: 'far-left' }, { id: 'b', is: 'bucket', spot: 'far-right' }], moves: [{ do: 'push', from: 'a', to: 'b', at: 1.2 }] } }
];

/** What a reader shown the moves without their names is asked. */
export const MOVE_LOOK = 'Each numbered strip is a short animation: four moments from it, left to right, in order. For each number, say what is happening, ' +
  'in six words at most. Reply with one line of JSON for each number, such as {"n": 1, "seen": "your answer"}, and nothing else.';
/** And one shown each held still, as a single picture. */
export const STILL_LOOK = MOVE_LOOK.replace('Each numbered strip is a short animation: four moments from it, left to right, in order.', 'Each numbered picture shows something happening.');

/**
 * The moves' looks (MOVE_LOOKS, or those for `moves`) on numbered pages, three strips to a
 * page, each four frames of a stage drawn as the player draws it, with nothing that names
 * what happens: { pages, key }, `key` the look at each number. `bank` gives the bank's
 * pictures by name (createBank in service/bank.mjs). With `still`, each is the one picture
 * a player holds it at, not four moments.
 */
export async function movePages(bank, { moves = null, per = 3, looks = MOVE_LOOKS, still = false } = {}) {
  const { createCanvas } = await canvas();
  const chosen = looks.filter((look) => !moves || moves.includes(look.move)), scale = still ? 3 : 1, frameW = W * scale, frameH = H * scale, gap = 10, band = 44;
  const pages = [], key = {}, across = still ? 1 : 4;
  for (let start = 0; start < chosen.length; start += per) {
    const these = chosen.slice(start, start + per);
    const c = createCanvas(band + across * frameW + (across - 1) * gap, these.length * (frameH + gap)), g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
    for (const [k, look] of these.entries()) {
      const n = start + k + 1, y = k * (frameH + gap);
      key[n] = look;
      // handed its pictures as a reel is
      for (const name of look.pictures) if (!bank.find(name)) throw new Error(`the bank has no picture of ${name}`);
      const { raw } = fill({ scenes: [{ picture: { type: 'stage', ...structuredClone(look.stage) } }] }, bank), stage = raw.scenes[0].picture, drawn = raw.drawings ?? {};
      (still ? [8] : look.times).forEach((t, f) => {
        const x = band + f * (frameW + gap);
        g.save();
        g.beginPath();
        g.rect(x, y, frameW, frameH);
        g.clip();
        g.setTransform(scale, 0, 0, scale, x, y);
        drawPicture(stage, t, Object.assign(createKit(g), { still }), drawn);
        g.restore();
      });
      g.fillStyle = '#ffcc4d';
      g.fillRect(2, y + 4, band - 6, 34);
      g.fillStyle = '#1a1a1a';
      g.font = 'bold 24px sans-serif';
      g.fillText(String(n), 6, y + 30);
    }
    pages.push(c.toBuffer('image/png'));
  }
  return { pages, key };
}

/**
 * What a reader on a Claude Code login (`ask`, loginAsker) says is happening in each numbered strip
 * (or, `still`, picture) on `pages`, and whether it is known (`key` says which look each number is): [{ n, move, use, seen, known }].
 */
export async function lookAtMoves(pages, key, ask, { model = 'claude-sonnet-5-5', still = false } = {}) {
  const seen = {};
  for (const page of pages) {
    const { result } = await ask('looker', {
      model, output_config: { effort: 'low' }, system: '',
      messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: page.toString('base64') } }, { type: 'text', text: still ? STILL_LOOK : MOVE_LOOK }] }]
    });
    for (const line of String(result.result ?? '').split('\n')) {
      try { const said = JSON.parse(line.trim()); if (Number.isInteger(said?.n) && typeof said.seen === 'string') seen[said.n] = said.seen.trim().slice(0, 60); } catch { /* not a line of JSON */ }
    }
  }
  return Object.entries(key).map(([n, look]) => ({ n: Number(n), move: look.move, use: look.use, seen: seen[n] ?? '', known: namesIt({ name: look.words[0], words: look.words.slice(1) }, seen[n] ?? '') }));
}

/** The admin key, to read the day book: PIXELREEL_BOTTLE_READER, or the live service's own secret. */
function adminKey() {
  if (process.env.PIXELREEL_BOTTLE_READER) return process.env.PIXELREEL_BOTTLE_READER;
  const got = spawnSync('gcloud', ['secrets', 'versions', 'access', 'latest', '--secret', 'pixelreel-bottle-reader', '--project', 'pixelreel-515501'], { encoding: 'utf8', shell: process.platform === 'win32' });
  if (got.status !== 0 || !got.stdout.trim()) throw new Error('no admin key: set PIXELREEL_BOTTLE_READER, or sign in to gcloud');
  return got.stdout.trim();
}

/** The drawings the reels wanted over the last `days` days, most wanted first, from the service's day book. */
async function wantedFrom(service, days) {
  const res = await fetch(`${service}/day/wanted?days=${days}`, { headers: { authorization: `Bearer ${adminKey()}` } });
  if (!res.ok) throw new Error(`${service} said ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

const USAGE = `npm run library -- sheet [--only name,name] [--new name,name] [--out sheet.html] [--title "..."]
npm run library -- wanted [--service https://pixelreel.pro] [--days 7]
npm run library -- week [--names "gas meter,wheelchair"] [--most 8] [--days 7] [--out library-week.json]
npm run library -- add library-week.json [--skip name,name]
npm run library -- outfits [--only spacesuit,judge] [--people woman,man] [--out outfits/] [--look] [--weekly 0.9]
npm run library -- moves [--only fall,burst] [--still] [--out moves/] [--look] [--weekly 0.9]`;

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      only: { type: 'string' }, still: { type: 'boolean', default: false }, new: { type: 'string' }, out: { type: 'string' }, title: { type: 'string' }, service: { type: 'string', default: 'https://pixelreel.pro' },
      days: { type: 'string', default: '7' }, names: { type: 'string' }, most: { type: 'string', default: '8' }, skip: { type: 'string' }, look: { type: 'boolean', default: false }, people: { type: 'string' },
      weekly: { type: 'string' }
    }
  });
  const weeklyMost = values.weekly === undefined ? WEEKLY_MOST : Number(values.weekly);
  if (!(weeklyMost > 0 && weeklyMost <= 1)) throw new Error(`--weekly is the most of the login's weekly use to reach, from 0 to 1, not ${values.weekly}`);
  const list = (text) => text?.split(',').map((x) => x.trim()).filter(Boolean);
  const [command, file] = positionals;
  if (command === 'sheet') {
    const only = list(values.only);
    for (const name of only ?? []) if (!THINGS[name] && !PEOPLE[name] && !PLACES[name]) throw new Error(`there is nothing called ${name} in the library`);
    const out = values.out ?? 'library-sheet.html';
    writeFileSync(out, await sheetHtml({
      ...(only ? { things: only.filter((x) => THINGS[x]), people: only.filter((x) => PEOPLE[x]), places: only.filter((x) => PLACES[x]) } : {}),
      ...(values.title ? { title: values.title } : {}),
      fresh: list(values.new) ?? []
    }));
    console.log(out);
  } else if (command === 'wanted') {
    const got = await wantedFrom(values.service, Number(values.days) || 7);
    console.log(`${got.reels} reels from ${got.from} to ${got.to}; wanted:`);
    for (const w of got.wanted) console.log(`  ${w.name} (${w.reels})${libraryHas(libraryName(w.name) ?? '') ? ' - the library has it' : ''}`);
  } else if (command === 'week') {
    const Anthropic = (await import('@anthropic-ai/sdk')).default, client = new Anthropic({ timeout: 300_000, maxRetries: 1 });
    const asked = list(values.names) ?? (await wantedFrom(values.service, Number(values.days) || 7)).wanted.map((w) => w.name);
    const names = [...new Set(asked.map(libraryName).filter((n) => n && !libraryHas(n)))].slice(0, Number(values.most) || 8);
    if (!names.length) { console.log('Nothing new is wanted this week.'); return; }
    const drafts = {}, log = (line) => console.log(line);
    for (const name of names) {
      try {
        const drawing = await drawThing(client, name, { log });
        drafts[name] = { ...drawing, ...(await blindLook(client, name, drawing, { log })) };
        console.log(`${name}: drawn; shown it without its name, Claude saw "${drafts[name].seen}"${drafts[name].recognised ? '' : ' (not known at a glance)'}`);
      } catch (err) {
        console.log(`${name}: ${err.message}`);
      }
    }
    const out = values.out ?? 'library-week.json';
    writeFileSync(out, `${JSON.stringify(drafts, null, 1)}\n`);
    const sheet = out.replace(/\.json$/, '') + '.html';
    writeFileSync(sheet, await sheetHtml({ things: Object.keys(drafts), people: [], places: [], drafts, fresh: Object.keys(drafts), title: values.title ?? `New drawings for Pixel Reel, week of ${new Date().toISOString().slice(0, 10)}` }));
    console.log(`${out}\n${sheet}`);
  } else if (command === 'outfits') {
    const names = list(values.only) ?? Object.keys(WEARS).filter((name) => WEARS[name]);
    for (const name of names) if (!WEARS[name]) throw new Error(`nobody wears anything called ${name}: it is one of ${Object.keys(WEARS).filter((n) => WEARS[n]).join(', ')}`);
    const people = list(values.people) ?? ['woman', 'man'];
    for (const is of people) if (!PEOPLE[is]) throw new Error(`there is nobody called ${is}: people are ${Object.keys(PEOPLE).join(', ')}`);
    const out = values.out ?? 'outfits', { pages, key } = await outfitPages(names, { people });
    mkdirSync(out, { recursive: true });
    pages.forEach((page, i) => writeFileSync(join(out, `outfits-${String(i + 1).padStart(2, '0')}.png`), page));
    writeFileSync(join(out, 'key.json'), `${JSON.stringify(key, null, 1)}\n`);
    console.log(`${pages.length} pages of ${names.length} outfits in ${out}/, and which is which in key.json`);
    if (!values.look) return;
    const login = loginSettings(), ask = loginAsker({ settings: login.dir, meter: newMeter(), weeklyMost, log: (line) => console.log(line) });
    try {
      const check = await checkLogin({ ask, weeklyMost });
      if (check.problems.length) throw new Error(`not looked at: ${check.problems.join('; ')}`);
      const looks = await judgeOutfits(pages, key, ask);
      writeFileSync(join(out, 'seen.jsonl'), looks.map((look) => JSON.stringify(look)).join('\n') + '\n');
      for (const look of looks) console.log(`${String(look.n).padStart(3)} ${look.name}: ${OUTFIT_JUDGES.map(([who]) => `${who} "${look[who]}"`).join(', ')}${look.known ? '' : '  NOT KNOWN'}`);
      console.log(`${looks.filter((look) => look.known).length} of ${looks.length} known by both without their names`);
    } finally {
      login.remove();
      ask.remove();
    }
  } else if (command === 'moves') {
    const moves = list(values.only) ?? null;
    for (const move of moves ?? []) if (!MOVE_LOOKS.some((look) => look.move === move)) throw new Error(`there is no look at a move called ${move}: they are ${[...new Set(MOVE_LOOKS.map((look) => look.move))].join(', ')}`);
    const out = values.out ?? 'moves', { pages, key } = await movePages(await createBank(), { moves, still: values.still });
    mkdirSync(out, { recursive: true });
    pages.forEach((page, i) => writeFileSync(join(out, `moves-${String(i + 1).padStart(2, '0')}.png`), page));
    writeFileSync(join(out, 'key.json'), `${JSON.stringify(Object.fromEntries(Object.entries(key).map(([n, look]) => [n, `${look.move}: ${look.use}`])), null, 1)}\n`);
    console.log(`${pages.length} pages of ${Object.keys(key).length} moves in ${out}/, and which is which in key.json`);
    if (!values.look) return;
    const login = loginSettings(), ask = loginAsker({ settings: login.dir, meter: newMeter(), weeklyMost, log: (line) => console.log(line) });
    try {
      const check = await checkLogin({ ask, weeklyMost });
      if (check.problems.length) throw new Error(`not looked at: ${check.problems.join('; ')}`);
      const looks = await lookAtMoves(pages, key, ask, { still: values.still });
      writeFileSync(join(out, 'seen.jsonl'), looks.map((look) => JSON.stringify(look)).join('\n') + '\n');
      for (const look of looks) console.log(`${String(look.n).padStart(3)} ${look.move} (${look.use}): "${look.seen}"${look.known ? '' : '  NOT KNOWN'}`);
      console.log(`${looks.filter((look) => look.known).length} of ${looks.length} known without their names`);
    } finally {
      login.remove();
      ask.remove();
    }
  } else if (command === 'add' && file) {
    const drafts = JSON.parse(readFileSync(file, 'utf8')), skip = new Set(list(values.skip) ?? []);
    const chosen = Object.fromEntries(Object.entries(drafts).filter(([name, d]) => !skip.has(name) && !drawingProblems(d).length));
    const added = addToLibrary(chosen);
    console.log(added.length ? `Added to src/library.js: ${added.join(', ')}. Run npm run skill and the tests, then open a pull request.` : 'Nothing to add.');
  } else {
    console.error(USAGE);
    process.exitCode = 2;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
