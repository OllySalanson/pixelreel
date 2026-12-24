// Somebody's own letter, fed to Reelie on the home page (24 Dec 2026). They press "Feed me yours" and choose a photo or a PDF (letter.js);
// he holds it up, big enough to see whether a thumb is over the name, and nothing is sent until they press again. Then he eats it as fast
// as it is sent, and chews while its reel is made. Half a minute of chewing was a long time to be shown nothing, so the scenes come out of the
// top of his head on the film before there is any voice to play: a picture out of their own reel, and what the letter says there. The moment it can be
// played, the film says it in one line, and leads to the reel's page, which has everything else. The box makes the reel (makeFrom in notes.js, whose rules and
// refusals are the same whoever asks) and only tells the page how it goes: boxfile, boxsending, boxbegun, boxunmade.
//
// It plays with a letter, so it gives way at once to the reel's own page where there is something that must be said first: who to ring, somebody's own
// trouble, or that no reel came of it.
import { screenKeeper } from './awake.js';
import { calm } from './calm.js';
import { count } from './count.js';
import { chewSide, clamp, INK, paintCrumbs, paintEating, paintReelie, paintStrip, pictureIn, placesOf, SIZE, sized } from './letter.js';
import { drawerOf } from './making.js';
import { FINE, keyHeaders } from './mine.js';
import { BLACKED_SAYS, FILE_SAYS } from './notes.js';
import { placeHeaders } from './place.js';
import { askToPlay, secondsWords, steadyReady } from './reels.js';
import { reelTrouble } from './trouble.js';
import { createKit, H, W } from '../../src/kit.js';

/** How long he takes to eat it at the least, for the film to come out of him, to wind it on by a picture, and to hold one while its line is read; and how often the service is asked after the reel. */
export const EATS_MS = 1500, COMES_MS = 700, WINDS_MS = 600, HOLDS_MS = 1800, ASK_MS = 1500;
/** How many times more it asks whether a reel that can be played already is nobody's trouble: it is known a second or so after the reel is written. */
const HUSHED = 3;
/** How many seconds into a scene its picture is whole, however long its line. */
const DONE_AT = 10;
/** The sheet he is given: a letter's shape, whatever the shape of the photo. */
const SHEET = { width: 704, height: 985 };
/** What goes round in his head as he reads. */
const READS = ['A', 'b', '\u00a3', '?', 'e', '&', 'R', '3', 't', 'g', '%', 'Y'];

/**
 * What he says while the reel is made, by what the service last said of it (`play`, play.json) and whether any of its scenes is `drawn`: in few
 * words, and never of the letter itself, which may be no joke. `soon` is in how many seconds it can be played, where that is known (steadyReady).
 */
export function chewingSays(play, drawn = false, soon = 0) {
  if (soon > 0) return `Ready in ${secondsWords(soon)}.`;
  if (play?.state === 'recording' || play?.state === 'queued') return 'Nearly done.';
  return drawn ? 'Drawing it.' : 'Reading it: about half a minute.';   // as the reel's own page says it
}

/** Whether a reel's own page has something to say first (play.json): it came to nothing, there is somebody to ring, or it is somebody's own trouble. */
export const ownPageFirst = (play) => ['failed', 'gone'].includes(play?.state) || Boolean(play?.help || play?.cannot || play?.instead)
  || Boolean(play?.moment && !FINE.includes(play.moment)) || Boolean(play?.reel && reelTrouble(play.reel));

/** What there is to show of a reel so far (play.json's `pictures`, or the reel itself): each scene that can be drawn, and what it says. */
export const shownOf = (pictures) => (pictures?.scenes ?? []).map((scene) => ({ draw: drawerOf(scene, pictures.drawings), line: lineOf(scene) })).filter(({ draw }) => draw);

/** What the film says beside a scene's picture as it comes: what it is called, and the line it shows. */
export const lineOf = (scene) => ({ over: String(scene?.title ?? '').trim(), says: String(scene?.caption ?? '').trim() });

/** And once the reel can be played: its name, and the one line its writer says it taught, or else its first scene's. */
export const saidOf = (play) => ({ over: String(play?.title ?? play?.reel?.title ?? '').trim(), says: String(play?.taught ?? '').trim() || lineOf(play?.reel?.scenes?.[0] ?? play?.pictures?.scenes?.[0]).says });

const wordsIn = (words) => new Set(String(words).toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);
/** Which of the scenes' `lines` that one line is best beside, by the words they share: "Pay £14 by Monday" stands under the £14, not under the reel's title. The first, where none does. */
export function besideOf(lines, { says }) {
  const asked = wordsIn(says), shared = lines.map((line) => [...wordsIn(`${line.over} ${line.says}`)].filter((word) => asked.has(word)).length);
  return Math.max(0, shared.indexOf(Math.max(...shared)));
}

const el = (tag, className, words = '', more = {}) => Object.assign(document.createElement(tag), { className, textContent: words, ...more });

/** Photos of these sizes ({ width, height }) laid out to be seen at once, every one of them whole: { width, height, at: [{ x, y, w, h }] }, in as many across as shows them biggest over him. */
export function laidOut(sizes) {
  const cell = { w: 700, h: 700 * Math.max(...sizes.map(({ width, height }) => height / width)) }, gap = sizes.length > 1 ? 12 : 0;
  const all = (across) => { const down = Math.ceil(sizes.length / across); return { across, width: across * cell.w + (across - 1) * gap, height: down * cell.h + (down - 1) * gap }; };
  const { across, width, height } = sizes.map((_, i) => all(i + 1)).reduce((best, one) => (Math.min(7 / one.width, 6 / one.height) > Math.min(7 / best.width, 6 / best.height) ? one : best));
  const shrink = Math.min(1, 1600 / Math.max(width, height));
  return {
    width: Math.round(width * shrink), height: Math.round(height * shrink),
    at: sizes.map((one, i) => {
      const k = Math.min(cell.w / one.width, cell.h / one.height), w = one.width * k, h = one.height * k;
      return { x: ((i % across) * (cell.w + gap) + (cell.w - w) / 2) * shrink, y: (Math.floor(i / across) * (cell.h + gap) + (cell.h - h) / 2) * shrink, w: w * shrink, h: h * shrink };
    })
  };
}

/**
 * The biggest place in a space `w` by `h` for something `ratio` times as tall as it is wide, clear of what is `taken` ([{ x, y, w, h }]): { x, y, w }, or null.
 * He asks whether a name is covered, so nothing of the photo may be cut off or stood on: one taken sideways lost both its edges, with a name on one of
 * them and an account number on the other, and both would have been sent (24 Dec 2026).
 */
export function roomFor(ratio, { w, h }, taken, gap = 6) {
  let best = null;
  for (const left of [0, ...taken.map((one) => one.x + one.w + gap)]) for (const right of [w, ...taken.map((one) => one.x - gap)]) {
    for (const top of [0, ...taken.map((one) => one.y + one.h + gap)]) for (const foot of [h, ...taken.map((one) => one.y - gap)]) {
      const wide = Math.min(right - left, (foot - top) / ratio);
      if (!(wide > (best?.w ?? 0)) || taken.some((one) => one.x < right && one.x + one.w > left && one.y < foot && one.y + one.h > top)) continue;
      best = { x: left + (right - left - wide) / 2, y: top, w: wide };
    }
  }
  return best;
}

/** A clean page as big as `sheet`: what he holds while a name is being rubbed out of the one he had, which would still have it on. */
const cleanAs = ({ width, height, photo }) => {
  const clean = Object.assign(document.createElement('canvas'), { width, height, photo }), g = clean.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, width, height);
  return clean;
};

/** The letter as he is given it: every photo of it, whole (`photo`), or, for a PDF or a document, a page with its name on it. */
async function sheetOf(clip, face) {
  const sheet = document.createElement('canvas');
  const photos = /^image\//.test(clip.type) ? await Promise.all((clip.pages ?? [clip.file]).map((page) => createImageBitmap(page))).catch(() => []) : [];
  if (photos.length) {
    const { width, height, at } = laidOut(photos), on = Object.assign(sheet, { width, height, photo: true }).getContext('2d');
    on.fillStyle = '#fff'; on.fillRect(0, 0, width, height);
    on.imageSmoothingQuality = 'high';
    photos.forEach((photo, i) => { on.fillStyle = INK; if (photos.length > 1) on.fillRect(at[i].x - 6, at[i].y - 6, at[i].w + 12, at[i].h + 12); on.drawImage(photo, at[i].x, at[i].y, at[i].w, at[i].h); photo.close?.(); });
    return sheet;
  }
  const g = Object.assign(sheet, SHEET).getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, SHEET.width, SHEET.height);
  g.fillStyle = INK; g.font = `700 44px ${face}`;
  let name = clip.name || 'Your letter';
  while (name.length > 4 && g.measureText(name).width > SHEET.width - 120) name = `${name.replace(/\u2026$/, '').slice(0, -1)}\u2026`;
  g.fillText(name, 60, 110);
  g.fillStyle = '#c3c9d6';
  for (let i = 0; i < 20; i++) if (i % 5 !== 4) g.fillRect(60, 180 + i * 38, (SHEET.width - 120) * (i % 5 === 3 ? 0.55 : 0.92 + 0.08 * Math.sin(i * 5)), 12);
  return sheet;
}

/** One scene of the reel, as its picture is once all of it has come on: a fine's amount, a tick, a cross. */
function pictureOf(draw) {
  const picture = Object.assign(document.createElement('canvas'), { width: W * 3, height: H * 3 }), g = picture.getContext('2d');
  g.setTransform(3, 0, 0, 3, 0, 0);
  draw(DONE_AT, Object.assign(createKit(g), { still: true }));
  return picture;
}

/**
 * Reelie, for somebody's own letter: { hold(clip) }, given what is in the box (notes.js). `holder` is where he stands, `canvas` and `x` what he is drawn on and
 * `small` he himself (letter.js), and `leave` has him as he was before it.
 */
export function startFeed({ holder, canvas, x, small, leave }) {
  const hero = document.getElementById('make'), make = document.getElementById('mynotes-make'), filer = document.getElementById('mynotes-file');
  const own = el('div', 'munch-own'), says = el('p', 'munch-bubble', '', { id: 'munch-bubble', role: 'status' }), asks = el('span'), reads = el('small', '', FILE_SAYS.join(' '));
  const go = el('button', 'btn btn-gold munch-go', 'Feed me this', { type: 'button' }), more = el('button', 'btn btn-paper munch-more', 'Add another page', { type: 'button' });
  const black = el('button', 'btn btn-paper munch-more', 'Black it out', { type: 'button' }), penOf = () => document.querySelector('#mynotes-list .mynotes-pen');   // the box's own black pen (pen.js)
  const see = el('a', 'btn btn-gold munch-see', 'Watch it'), not = el('button', 'munch-not', '', { type: 'button', title: 'Not this one' });
  const answer = el('div', 'munch-answer munch-own-answer', '', { role: 'status' }), over = el('p', 'munch-kicker'), told = el('p', 'munch-says');
  not.setAttribute('aria-label', 'Not this one');
  go.setAttribute('aria-describedby', says.id);   // as the keyboard comes to the key, what he asks of the letter is said with it
  not.append(document.getElementById('mynotes-cross').content.firstElementChild.cloneNode(true));
  own.tabIndex = -1;
  says.append(asks, reads);
  black.setAttribute('aria-haspopup', 'dialog');
  own.append(says, go, black, more, see);
  answer.append(over, told);
  const face = getComputedStyle(holder).fontFamily, pixel = getComputedStyle(document.documentElement).getPropertyValue('--pixel') || 'monospace', keeper = screenKeeper();
  let lines = [], shows = -1;   // what each scene on the film says, and which of them is said beside it
  let at = null, since = 0, sent = 0, sheet = null, reel = null, seen = '', pictures = [], first = 0, best = 0, on = 0, from = 0, turned = 0, ready = null, lost = 0, hushed = 0, frame = 0;

  const again = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); };
  const write = (line) => { over.textContent = line?.over ?? ''; told.textContent = line?.says ?? ''; };
  let clean = null;   // the page in his hands while the pen is out
  let drawn = 0;   // how many letters he has been given to hold: only the last is held, however long an earlier one took to draw (one with the name still on it)
  const holds = async (clip) => { const nth = ++drawn, made = await sheetOf(clip, face); if (nth === drawn) sheet = made; return nth === drawn; };
  let held = null;   // where the photo is, while he holds it, and from where he eats it
  /** Where `part` of the page is on the canvas, whose own `box` is given. */
  const within = (part, box) => { const { left, top, width, height } = part.getBoundingClientRect(); return { x: left - box.left, y: top - box.top, w: width, h: height }; };
  let saying = '';   // kept here, never read off the page, where a browser may have put it in another language
  const say = (words) => { if (words !== saying) asks.textContent = saying = words; says.hidden = !words; };
  let photo = false;
  /** What only a photo has: a pen for what is private on it, which is the answer to what he asks of it, and room for its other pages. */
  const forPhotos = () => { more.hidden = at !== 'held' || !photo; black.hidden = more.hidden || !penOf(); };
  /** Goes on to `next`: what he is doing, and the keys that go with it. */
  const now = (next) => {
    at = next;
    since = performance.now();
    if (next) { holder.dataset.own = next; hero.dataset.feeding = next; } else { delete holder.dataset.own; delete hero.dataset.feeding; }
    for (const part of [go, not, reads]) part.hidden = next !== 'held';   // and who reads it, and that it is not kept, is said before it is given: the box says so of a file, and he has it
    forPhotos();
    see.hidden = next !== 'out';
    if (next !== 'out' && next !== 'chewing') answer.hidden = true;   // it comes once the film is behind it (draw)
    if (next !== 'chewing') holder.toggleAttribute('data-film', next === 'out');
    again();
  };
  const away = () => {
    drawn++;
    if (!at) return;
    keeper.keep(false);
    own.remove(); answer.remove(); not.remove();
    [sheet, reel, pictures, lines, play, ready, known] = [null, null, [], [], null, null, null];
    write(null);
    holder.style.removeProperty('--needs');
    canvas.width = 0;   // and nothing of it is left on the film (sized, letter.js)
    now(null);
    leave();
  };
  /** To the reel's own page, which plays it, or says what must be said. */
  const open = () => { keeper.keep(false); location.assign(reel.watch); };

  function draw(time) {
    if (!at) return;
    const { box, sharp } = sized(canvas, x);
    if (!box.width) { again(); return; }
    const still = calm(), places = placesOf(box.width, box.height), { reelie: r } = places, t = (time - since) / 1000, g = small.getContext('2d');
    x.clearRect(0, 0, box.width, box.height);
    holder.style.setProperty('--by', `${r.wide}px`);
    if (at === 'held' || at === 'going') {
      // as tall as what he says and his keys, with the X over them: of a blurred photo, in the biggest letters, his first words went up under the bar
      if (at === 'held') holder.style.setProperty('--needs', `${Math.ceil(within(own, box).h) + 74}px`);
      if (at === 'held') held = sheet.photo ? roomFor(sheet.height / sheet.width, { w: box.width, h: box.height }, [{ x: r.x, y: r.y, w: r.wide, h: r.high }, ...[own, not].map((part) => within(part, box))]) : null;
      if (held) places.letter = held;
      const gone = at === 'held' ? null : still ? 1 : Math.min(clamp((time - since) / EATS_MS), 0.25 + 0.75 * sent);   // no faster than it is sent
      paintReelie(g, { open: gone === null && !still ? 0.75 + 0.25 * Math.sin(t * 3) : 1, turn: gone === null ? 0 : gone * 10, shut: false });
      if (at === 'held' && document.querySelector('dialog.pen')) clean ??= cleanAs(sheet);
      else clean = null;
      paintEating(x, places, { gone, letter: clean ?? sheet, small, sharp });
      if (gone === 1 && reel) { now('chewing'); look(); }
    } else {
      const out = pictures.length ? (still ? 1 : 1 - (1 - clamp((time - first) / COMES_MS)) ** 3) : 0, picture = pictureIn(places);
      answer.hidden = pictures.length ? out < 1 : at !== 'out';   // white and yellow, they could not be read on the pale sky till the film was behind them
      if (out > 0) {
        const wanted = ready ? best : pictures.length - 1;   // once it can be played, it is wound back to the scene its one line is about
        if (still) from = on = wanted;
        else if (on !== wanted && time - turned > (ready ? WINDS_MS : HOLDS_MS)) { from = on; on = ready ? best : on + 1; turned = time; }
        const k = still ? 1 : clamp((time - turned) / WINDS_MS), where = from + (on - from) * (1 - (1 - k) ** 3), next = picture.h + 14;
        paintStrip(x, places, out, (dx, dy) => {
          x.save(); x.beginPath(); x.rect(picture.x, picture.y + dy - 4, picture.w, picture.h + 8); x.clip(); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
          for (let i = Math.floor(where); i <= Math.ceil(where); i++) if (pictures[i]) x.drawImage(pictures[i], picture.x + dx, picture.y + dy + (i - where) * next, picture.w, picture.h);
          x.restore();
        }, where * next);
        answer.style.setProperty('top', `${picture.y + picture.h + 12}px`);
        if (at === 'chewing' && shows !== on) { shows = on; write(lines[on]); }
      } else if (!still) for (let i = 0; i < 9; i++) {
        const k = (t / 3.2 + i / 9) % 1, sway = Math.sin(t * 1.3 + i * 2.1) * r.s * 3;   // what he reads goes up over him, and fades
        if (t < i * 0.36) continue;
        x.globalAlpha = Math.min(1, k * 6, (1 - k) * 2);
        x.font = `${r.s * 6}px ${pixel}`; x.textAlign = 'center'; x.fillStyle = INK;
        x.fillText(READS[(i * 5 + Math.floor(t / 3.2 + i / 9)) % READS.length], r.x + r.wide * (0.5 + (((i * 7) % 9) - 4) * 0.13) + sway, r.y - k * r.y * 0.75);
        x.globalAlpha = 1;
      }
      const chews = at === 'chewing' && !still, bite = t % 2.4, munch = chews && bite < 1.5 ? Math.sin(bite * Math.PI * 4) : 0, squash = Math.round(munch * r.s * 0.6);
      const hop = at === 'out' && !still ? Math.round(Math.max(0, Math.sin(clamp(t / 0.35) * Math.PI)) * r.s * 4) : 0;
      paintReelie(g, { turn: still ? 0 : at === 'out' ? 0 : t * 2, open: Math.max(0, munch) * 0.4, shut: chews ? bite < 1.5 : t % 3.7 > 3.56, full: at === 'chewing', side: chewSide(munch, bite * Math.PI * 2) });
      x.imageSmoothingEnabled = false;
      x.drawImage(small, 0, 0, SIZE, 33, r.x - squash / 2, r.y - hop + squash, r.wide + squash, r.high - squash);
      if (chews && t < 6) paintCrumbs(x, places, bite);
      const steady = at === 'chewing' ? Math.ceil((soon.kept ? soon.kept.seconds - (Date.now() - soon.kept.at) / 1000 : 0)) : 0;
      if (at === 'chewing') say(chewingSays(play, pictures.length > 0, steady));
    }
    if (!still || at !== 'out') again();   // held, it stays clear of his keys however big the letters are made
  }

  let play = null, soon = { kept: null }, known = null, may = 0;   // `known`: the pictures of all its scenes so far, and `may` how many of them may be shown
  /** Asks the service how the reel is getting on, until it can be played. */
  async function look() {
    if (at !== 'chewing') return;
    const eaten = reel;
    try {
      const res = await fetch(`/r/${reel.id}/play.json?seen=${encodeURIComponent(seen)}`, { cache: 'no-store', headers: { ...placeHeaders(), ...keyHeaders(reel.id) }, signal: AbortSignal.timeout?.(10_000) });
      play = await res.json();
      lost = 0;
    } catch {
      lost += 1;
      if (lost > 3) { open(); return; }   // its own page waits for the internet, and says so
      setTimeout(look, ASK_MS * 2);
      return;
    }
    if (reel !== eaten) return;   // put down while the service was asked
    if (ownPageFirst(play)) { open(); return; }
    // nothing out of it is shown until it is known to be nobody's trouble (`unsaid`), but for its first scenes where those are (`fineSoFar`, how many), and
    // not one more: a letter about being hurt is not for the rest of the room to see. Nor does he wait for that for good, where nobody can say: its own page
    // plays it then, by its own rules
    if (play.unsaid && (play.state === 'ready' || play.playable)) { if (++hushed > HUSHED) open(); else setTimeout(look, ASK_MS); return; }
    if (play.unsaid && !play.fineSoFar) { setTimeout(look, ASK_MS); return; }
    const news = Boolean(play.pictures?.scenes), many = play.unsaid ? play.fineSoFar : Infinity;
    if (news) [known, seen] = [play.pictures, play.pictures.mark];
    if (known && (news || many !== may)) {
      may = many;
      const frames = shownOf({ ...known, scenes: known.scenes.slice(0, many) });
      if (!pictures.length && frames.length) { first = turned = performance.now(); holder.toggleAttribute('data-film', true); }
      shows = -1;
      // each as it comes, and all of them afresh where what they show was put right
      lines = frames.map(({ line }) => line);
      pictures = frames.map(({ draw }) => pictureOf(draw));
    }
    soon = steadyReady(soon.kept, play.readyIn, Date.now());
    if (play.state === 'ready' || play.playable) {
      const had = own.contains(document.activeElement) || document.activeElement === document.body;
      const said = saidOf({ ...play, pictures: { scenes: [{ caption: lines[0]?.says }] } });
      write(said);
      best = besideOf(lines, said);
      if (!pictures.length && play.reel) { pictures = shownOf(play.reel).slice(0, 1).map(({ draw }) => pictureOf(draw)); first = performance.now(); }
      ready = play;
      see.href = reel.watch;
      now('out');
      say('');
      if (had) see.focus({ preventScroll: true });
      keeper.keep(false);
      count('letter_yours_out');
      return;
    }
    setTimeout(look, ASK_MS);
  }

  go.addEventListener('click', () => { if (at === 'held') make.click(); });
  more.addEventListener('click', () => filer.click());
  black.addEventListener('click', () => { black.focus(); penOf()?.click(); });   // focused first, as Safari does not by itself: it is where the pen gives the keyboard back to
  not.addEventListener('click', () => {
    document.querySelector('#mynotes-list .is-file .mynotes-x')?.click();   // the box's own X for it, which says that it is gone
    [...document.querySelectorAll('.munch-yours')].find((key) => key.getClientRects().length)?.focus({ preventScroll: true });
  });
  see.addEventListener('click', () => {
    try { askToPlay(sessionStorage, reel.id); } catch { /* it keeps nothing: it waits for Play */ }
    count('letter_yours_watched');
  });
  document.addEventListener('boxfile', async (e) => {
    const clip = e.detail;
    if (at !== 'held') return;
    if (clip) {
      e.preventDefault();
      if (clip.told === BLACKED_SAYS) sheet = cleanAs(sheet);   // never the name again, for the moment it takes to draw the black one
      if (!await holds(clip)) return;
      fits(clip);
      again();
    } else away();
  });
  document.addEventListener('boxsending', ({ detail }) => {
    if (at === 'held') { sent = 0; now('going'); say(''); keeper.keep(true); own.focus({ preventScroll: true }); count('letter_yours_fed'); }
    sent = Math.max(sent, detail);
  });
  document.addEventListener('boxbegun', (e) => {
    if (at !== 'going') return;
    e.preventDefault();   // the page stays, and he chews
    [reel, sent, seen, pictures, lines, shows, on, from, ready, play, soon, hushed, lost, known] = [e.detail, 1, '', [], [], -1, 0, 0, null, null, { kept: null }, 0, 0, null];
    sight();   // a tick to show they are no robot was brought to the middle of the screen (door.js), and he was off it
  });
  // turned away, or taken out while it was sent: he gives it back, and the box says why. With no reels to be had, he puts it down: there is one to watch there instead
  document.addEventListener('boxunmade', ({ detail }) => {
    if (at !== 'going') return;
    if (detail?.full) {
      const panel = document.getElementById('mynotes');
      away();
      if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: 'start', behavior: 'instant' });   // on a phone he stood under it, and what it says was off the screen
      return;
    }
    now('held'); say(question); go.focus({ preventScroll: true });
  });

  // a page left is kept whole by the browser for Back, on a computer others use too: what he ate goes as they leave, as it does from the box (notes.js)
  addEventListener('pagehide', () => { if (at && at !== 'going') away(); });

  /** All of him on the screen, under the bar. */
  const sight = () => {
    const { top, bottom } = holder.getBoundingClientRect();
    if (top < 64 || bottom > innerHeight) holder.scrollIntoView({ block: 'start', behavior: calm() ? 'instant' : 'smooth' });
  };
  let question = '';
  const fits = (clip) => {
    photo = /^image\//.test(clip.type);
    // whatever else there is to say of a photo first (it is blurred, a fifth was not added), he still asks that, unless it has just been blacked out
    const asksName = photo && clip.told !== BLACKED_SAYS ? 'Name covered?' : '', before = clip.told || (photo ? (clip.photos > 1 ? `${clip.photos} pages.` : '') : 'Is this it?');
    question = [before, asksName].filter(Boolean).join(' ');
    forPhotos();
    say(question);
  };
  return {
    async hold(clip) {
      if (at && at !== 'out' && at !== 'held') return;   // his mouth is full
      if (!await holds(clip)) return;
      holder.append(answer, own, not);
      now('held');
      fits(clip);
      go.focus({ preventScroll: true });
      sight();
    }
  };
}
