// Looks for whose letter a photo is beside the page and not in it (looker.js), two photos at once: done in the page itself, the second page of a letter kept a slow phone waiting as long again
// as the first, with the pen standing still (24 Dec 2026). Where a browser has nothing to run beside the page, it is done in it as it was.
import { letterReader } from './reader.js';
import { whoseLetter } from './whose.js';

/** How many photos are looked at at once: a big one is 12 MB of pixels. */
const AT_ONCE = 2;
/** The longest one is waited for to say that it is there, in ms. */
const UP_MS = 4000;

const start = () => new Worker(new URL('./looker.js', import.meta.url), { type: 'module' });

/** What looks at photos, `made` by whatever starts one beside the page: look(pixels) gives what whoseLetter does, `pixels` giving the photo ({ data, width, height }) as it is its turn, and again where it has to be done here. */
export function lookers({ made = start, can = typeof Worker === 'function', here = async (photo) => { const read = await letterReader(); return read ? whoseLetter(photo, read) : null; } } = {}) {
  const waiting = [];
  let running = 0, last = Promise.resolve(), early = null;
  const one = () => {
    const worker = made(), answers = { ok: null, no: null };
    const next = () => new Promise((ok, no) => { Object.assign(answers, { ok, no }); });
    worker.addEventListener('message', ({ data }) => answers.ok(data));
    worker.addEventListener('error', (e) => { e.preventDefault?.(); answers.no(new Error('it does not run here')); });
    let late;
    const up = Promise.race([next(), new Promise((_, no) => { late = setTimeout(() => no(new Error('it did not start')), UP_MS); })]).finally(() => clearTimeout(late));
    return { up, ask: (photo) => { const said = next(); worker.postMessage(photo, [photo.data.buffer]); return said; }, stop: () => worker.terminate() };
  };
  const turn = () => {
    if (early) { const its = early; early = null; return its; }
    if (running < AT_ONCE) { running++; return one(); }
    return new Promise((ok) => { waiting.push(ok); });
  };
  /** One is done with a photo: it goes to whoever waits for it, or away, and a phone has its room back. */
  const done = (its) => { if (waiting.length) waiting.shift()(its); else { its.stop(); running--; } };
  /** Has one there before there is a photo, as somebody goes to choose it. */
  const ready = () => { if (!can) letterReader(); else if (!early && running < AT_ONCE) { running++; early = one(); early.up.catch(() => {}); } };
  return Object.assign(async function look(pixels) {
    const its = can ? await turn() : null;
    if (its) {
      let photo = null;
      try {
        await its.up;
        photo = await pixels();
        const { whose } = await its.ask({ data: photo.data, width: photo.width, height: photo.height });
        done(its);
        return whose;
      } catch (err) {
        if (photo === null && can && (await its.up.then(() => true, () => false))) { done(its); throw err; }   // the photo could not be opened, and it may well open the next
        can = false;
        its.stop();
        for (const other of waiting.splice(0)) other(null);
      }
    }
    // in the page itself, one after another
    const mine = last.then(async () => here(await pixels()));
    last = mine.catch(() => {});
    return mine;
  }, { ready });
}
