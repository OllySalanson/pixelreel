// The cast answer back: at the end of a reel, everybody who took a bow stays on, each with a mark over it, and whichever is pressed says
// something for itself, in the sky where what the reel taught was (24 Dec 2026). What each says is the service's (service/backchat.mjs), asked
// for while the reel plays; one that ends with a question has that question's reel ready, to watch at one more press. bow.js draws it; what is
// pressed is real buttons laid over them, for a finger, a keyboard and a screen reader. For whoever made the reel (watch.js).
import { BOW_LASTS, placesOn, saidFor, STAGE } from './bow.js';
import { calm } from './calm.js';

/** What a key over somebody is called, for a screen reader: "Ask the kettle". */
export const askName = (is) => (is === 'reelie' ? 'Ask Reelie' : `Ask the ${is.replace(/-/g, ' ')}`);

/** A line and the question it leaves, as they are read out: Reelie's question is his line. */
export const lineSaid = ({ says, asks }, is) => (is === 'reelie' && asks ? `${says} ${asks}` : says);

/** How high somebody's voice is, in hertz, by how wide they are drawn: a key squeaks and a castle rumbles. */
export const pitchOf = (w) => Math.max(130, Math.min(620, Math.round(16000 / Math.max(20, w))));

/** The little noises somebody talks in: one for about each syllable of `line`, [{ at, hz }], `at` in seconds. */
export function babble(line, w) {
  const all = [], base = pitchOf(w);
  for (const { index, 0: beat } of line.matchAll(/[aeiouy]+[^aeiouy\s]*|\d/gi)) all.push({ at: saidFor(line.slice(0, index)), hz: Math.round(base * (1 + ((beat.charCodeAt(0) * 7 + index) % 9 - 4) / 28)) });
  return all;
}

/**
 * Wakes the cast at the end of the reel in `player`: `holder` is where their keys go, `key` the one that plays what was asked, `says` where a
 * screen reader hears them. `ask` fetches what they say ({ [is]: { says, asks?, then? } }), and `watch` plays a question's reel. Gives { lasts, at(), hush() }:
 * how long the end's picture moves for, what paintBow is to draw, and quiet.
 */
export function startCast({ player, holder, key, says, cast, ask, watch, pressed = () => {} }) {
  const places = placesOn(cast), heard = new Set();
  let lines = null, now = null, since = 0, asking = false, hushed = false, context = null, voice = null;

  const quiet = () => { voice?.disconnect(); voice = null; };
  function sound(line, w) {
    quiet();
    if (document.documentElement.dataset.sound === 'off' || typeof AudioContext !== 'function') return;
    context ??= new AudioContext();
    context.resume().catch(() => {});
    voice = context.createGain();
    voice.gain.value = 0.05;
    voice.connect(context.destination);
    const from = context.currentTime + 0.03;
    for (const { at, hz } of babble(line, w)) {
      const one = context.createOscillator(), soft = context.createGain();
      one.type = 'square'; one.frequency.value = hz;
      soft.gain.setValueAtTime(1, from + at); soft.gain.exponentialRampToValueAtTime(0.01, from + at + 0.07);
      one.connect(soft).connect(voice);
      one.start(from + at); one.stop(from + at + 0.08);
    }
  }

  /**
   * The key that plays `asks`, in its row, or none. Where there is no room for all three keys the others give way, Send it (which is under the reel
   * too) and then Make another, and last of all this one: never the cast, who are what was pressed (at 320 across they all went, and their line with them).
   * Once it has come its place is kept, seen or not, so the keys beside it stay where they are while one after another is pressed.
   */
  function offer(asks) {
    const row = key.parentElement, { classList } = player.root;
    const fits = () => {
      player.markEndOver();
      const room = row.parentElement.getBoundingClientRect(), all = [...row.children].map((one) => one.getBoundingClientRect()).filter(({ width }) => width);
      return !classList.contains('end-plain') && !classList.contains('end-over') && all.every(({ left, right }) => left >= room.left && right <= room.right);
    };
    key.dataset.question = asks ?? '';
    key.classList.toggle('is-off', !asks);
    if (!key.hidden && (asks || row.dataset.few !== 'one')) return;
    key.hidden = !asks;
    for (const few of asks ? ['all', 'two', 'one'] : ['all']) { row.dataset.few = few; if (fits() || !asks) return; }
    key.hidden = true;
    row.dataset.few = 'all';
    fits();
  }

  const draw = () => { if (calm()) player.paint(performance.now()); else player.wake(); };
  function say(is, line, asks = null) {
    now = { is, line };
    since = performance.now();
    says.textContent = line;
    offer(asks);
    sound(line, places.find((place) => place.is === is)?.w ?? 40);
    draw();
  }

  function put() {
    if (!lines || hushed || holder.childElementCount) return;
    for (const place of places) {
      const one = lines[place.is], turns = one ? [one, ...one.then ?? []] : [];
      let turn = 0;
      if (!one) continue;
      const button = Object.assign(document.createElement('button'), { type: 'button', className: 'cast-key' });
      button.setAttribute('aria-label', askName(place.is));
      // as wide as they are and half the gap either side, from under the words in the sky down to the stage
      Object.assign(button.style, { left: `${((place.x - 3) / 320) * 100}%`, width: `${((place.w + 6) / 320) * 100}%`, top: `${(74 / 180) * 100}%`, height: `${((STAGE - 72) / 180) * 100}%` });
      button.addEventListener('click', () => {
        const next = turns[turn++ % turns.length];
        if (turn >= turns.length) heard.add(place.is);   // its mark stays while it has more to say
        pressed();
        say(place.is, lineSaid(next, place.is), next.asks);
      });
      holder.append(button);
    }
    holder.hidden = !holder.childElementCount;
  }
  async function begin() {
    now = null; heard.clear(); quiet();
    key.hidden = true;
    key.parentElement.dataset.few = 'all';
    says.textContent = '';
    if (asking || lines || hushed) return;
    asking = true;
    try { lines = await ask(); } catch { /* not reached: asked for again the next time it plays */ }
    asking = false;
    put();
  }
  player.root.addEventListener('reelplay', begin);
  key.addEventListener('click', () => {
    const { question } = key.dataset;
    watch(key, question, (line) => say(now?.is ?? 'reelie', line, question));   // it could not be had: why, and the key still there to try again with
  });

  return {
    get lasts() { return now && performance.now() - since < (saidFor(now.line) + 0.3) * 1000 ? Infinity : BOW_LASTS; },
    /** Nobody says anything more, on a page that has begun to say who to ring. */
    hush() { hushed = true; now = null; quiet(); holder.replaceChildren(); holder.hidden = key.hidden = true; says.textContent = ''; draw(); },
    at: () => (lines && !hushed ? { kinds: Object.fromEntries(Object.entries(lines).map(([is, { asks }]) => [is, asks ? 'asks' : 'says'])), heard, now: now && { ...now, since: (performance.now() - since) / 1000 } } : null)
  };
}
