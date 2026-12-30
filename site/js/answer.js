// The lasting page of one of the site's questions (service/lasting.mjs): its reel plays as the page opens where the question was just pressed on the
// wall (examples.js), as a poster under Your reels does. Its player is the page's own (main.js).
import { count } from './count.js';
import { shutSays, untilSays } from './open.js';
import { askedToPlay } from './reels.js';
import { tabStorage } from './stored.js';

/**
 * How often the page looks for a line being read for it, how long the reel stands still for one, and how long nothing new may come before it looks no more, in
 * ms. Peter takes about eleven seconds over a line, and half a minute more where the site had been asleep and has to load him first (live's log, 24 Dec 2026).
 */
export const LINES = { every: 1000, held: 12_000, most: 90_000 };

/**
 * Has the lines of page `name` that have never been read aloud read as Play is pressed, and plays them as they come: a line put right since its reel was
 * kept, as 39 of the 64 pages had on 24 Dec 2026. What has been read plays at once, a line still to come is waited for in its place, as in a reel being
 * recorded, and the next to press has them all. One that is long in coming, or cannot be had, is shown in writing for as long as it would take to
 * say, and the reel goes on: the lines after it are heard as they come, and where none does, the next press asks again. Play once asked for the
 * question on the home page instead, and whoever had come from a search was on another page.
 */
export function readAsItPlays(player, name, { ask = (...of) => fetch(...of), wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); }), now = () => performance.now() } = {}) {
  const { start } = player, at = `/reels/${name}/audio`, get = async (path, how) => { const res = await ask(path, how); if (!res.ok) throw new Error(`${path}: ${res.status}`); return res.json(); };
  const lines = async () => {
    let had = null, more = true, heard = now(), still = null;   // since when it has stood still for a line
    try {
      await get(`/watch/${name}/voice`, { method: 'POST' });
      while (more && now() - heard < LINES.most) {
        const said = await get(`${at}/manifest.json`, { cache: 'no-store' }).catch(() => null);   // one look lost on a train: there is another in a second
        if (said && said.clips.length !== had) {
          // its pictures too, which are timed to its lines
          const raw = had === null && said.more ? null : await get(`/reels/${name}/reel.json`, { cache: 'no-store' }).catch(() => null), clips = said.clips.map((clip) => ({ ...clip, file: `${at}/${clip.file}` }));
          if (raw) player.takeReel(raw, clips, Boolean(said.more)); else player.takeClips(clips, Boolean(said.more));
          had = said.clips.length;
          heard = now();
        }
        more = said?.more ?? !said;
        still = more && player.narrator?.lastSource === 'waiting' ? still ?? now() : null;
        if (still !== null && now() - still >= LINES.held) { player.takeClips([], false); still = null; }   // on it goes, until there is another line to tell it of
        if (more) await wait(LINES.every);
      }
    } catch { /* nobody can read them now */ }
    if (more) { player.takeClips([], false); player.start = first; }
  };
  const first = () => {
    player.start = start;
    player.unlock();   // in the press, for a sound that comes after it
    if (!player.coming) player.takeClips([], true);
    lines();
    start.call(player);
  };
  const going = Boolean(player.player?.playing);   // Play was pressed before this script had come
  player.open({ ...player.show, coming: true });   // a line it lacks is waited for, never read in the device's own voice
  player.start = first;
  if (going) first();
}

/** Whether every line the open reel of `player` says has been read aloud. */
export const allRead = ({ show: { reel, clipFor } }) => reel.scenes.every((scene) => clipFor(scene));

/** Wakes the page of the reel `root` plays, for `name`. */
export function startAnswer(root, name, { storage = tabStorage(), page = document.documentElement, ask, wait, now } = {}) {
  const player = root.pixelreel, pressed = askedToPlay(storage, name);
  if (pressed && page.dataset.idea !== undefined) count('make_step', { step: 'next_pressed', how: 'idea' });   // here, as the page it was pressed on may have had no script yet to count it
  const ready = async () => {
    if (!allRead(player)) readAsItPlays(player, name, { ask, wait, now });
    if (pressed && (await player.soundAllowed())) player.start();
    delete page.dataset.asked;
  };
  if (player.show) return ready();
  return new Promise((done) => { root.addEventListener('reelopen', () => done(ready()), { once: true }); });
}

const root = globalThis.document?.querySelector('main .answer .reel');
if (root?.pixelreel) startAnswer(root, location.pathname.split('/').pop());
globalThis.document?.getElementById('strip-print')?.addEventListener('click', () => print());

/** Opens the answer the address names (`#also-3`), for whoever was sent to that one or came from a search for it. */
export function openNamed(doc = document, at = location) {
  const named = at.hash.length > 1 ? doc.getElementById(at.hash.slice(1)) : null;
  if (!named?.matches('.besides details')) return;
  named.open = true;
  named.scrollIntoView();
}
/** Beside each number in an answer that is shut as somebody reads it, when it opens; or that it shuts early today. One page is kept for everybody, so only the browser can say. */
export function sayWhenShut(doc = document, now = Date.now()) {
  for (const hours of doc.querySelectorAll('[data-hours]')) {
    const line = JSON.parse(hours.dataset.hours), until = untilSays(line, now), says = shutSays(line, now) || (until && `${until[0].toUpperCase()}${until.slice(1)}.`);
    if (says) hours.after(' ', Object.assign(doc.createElement('span'), { className: 'go-shut', textContent: says }));
  }
}
if (globalThis.document?.querySelector('.besides')) {
  sayWhenShut();
  openNamed();
  addEventListener('hashchange', () => openNamed());
  // the comic is a sheet of paper by itself, so what stands over it on a screen is printed after it
  const besides = document.querySelector('.besides'), strip = document.querySelector('.strip-part');
  addEventListener('beforeprint', () => strip.after(besides));
  addEventListener('afterprint', () => strip.before(besides));
}
