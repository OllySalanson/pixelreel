// The picture bank's cartoon machine (/bank): a sentence cut in four, somebody, what they do, a thing and a place, and the
// cartoon it says. A press on a part turns it over for another and leaves the rest. Every cartoon is a scene the reels
// themselves are drawn by (src/stage.js), from the lists in daft-list.js, whose pictures come in one file at the start
// (/bank/cartoon.json), so a press is answered at once. The page's address always says the cartoon on it, so whoever is
// sent it sees that one. Nothing here runs until startDaft() is called on that page.
import { createKit, H, W } from '../../src/kit.js';
import { drawPicture } from '../../src/pictures.js';
import { calm, onComfortChange } from './calm.js';
import { count } from './count.js';
import { addressOf, another, daftFrom, PARTS, saysOf, sentenceOf, stageOf } from './daft-list.js';
import { ANSWER_MS, reach } from './older.js';
import { fitCanvas } from './player.js';
import { phoneShare, sendReel, sentWords } from './send.js';

/** How long a cartoon plays before it rests, in ms: long enough for the slowest move there is. */
export const PLAYS_MS = 6500;
const FRAME_MS = 44;   // about 20 a second, on the screen's own beat (test/beat.test.js)

/** A file of the bank's, or an error where it does not come, or takes as long as a line that has died: with no end to it, "Looking" stood there for good (25 Dec 2026). */
export async function asks(path) {
  const { ok, status, answer } = await reach(path, {}, ANSWER_MS.money);
  if (!ok || !answer) throw new Error(`${status}`);
  return answer;
}

/** Where a cartoon is, for sending: its page's address with the cartoon in it. */
export const daftPath = (daft) => `/bank?cartoon=${addressOf(daft)}`;

/** Wakes the machine on the picture bank's page. Gives { put(part, name) }, which puts a picture in it, or null where there is none. */
export function startDaft(root = document.getElementById('daft')) {
  if (!root) return null;
  const canvas = root.querySelector('canvas'), g = canvas.getContext('2d'), px = createKit(g);
  const flaps = new Map([...root.querySelectorAll('[data-part]')].map((flap) => [flap.dataset.part, flap]));
  const says = root.querySelector('.daft-says'), heard = root.querySelector('.daft-heard');
  let daft = daftFrom(root.dataset.cartoon), pictures = null, asking = false, over = false, from = null, frame = 0, last = 0;

  const draw = (seconds, still = false) => {
    if (!pictures) return;
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, W, H);
    px.still = still;
    try { drawPicture(stageOf(daft), seconds, px, pictures); } catch (err) { console.error('a cartoon could not draw:', err); }
    root.dataset.drawn = '';
  };
  const show = () => {
    fitCanvas(canvas);
    if (calm()) draw(PLAYS_MS / 1000, true);
    else draw(Math.min(PLAYS_MS, from === null ? PLAYS_MS : performance.now() - from) / 1000);
  };
  const tick = (now) => {
    const at = now - from;
    if (now - last >= FRAME_MS || at >= PLAYS_MS) { last = now; draw(Math.min(at, PLAYS_MS) / 1000); }
    frame = at < PLAYS_MS ? requestAnimationFrame(tick) : 0;
  };
  /** Plays the cartoon from its start; held still where the reader asked for that. */
  const play = () => {
    cancelAnimationFrame(frame);
    if (!pictures) { get(); return; }
    if (calm()) { from = null; show(); return; }
    fitCanvas(canvas);
    from = performance.now(); last = 0;
    frame = requestAnimationFrame(tick);
  };

  /** Puts `next` in the machine: each part that changed turns over, and the cartoon plays. */
  const put = (next) => {
    const before = daft ? saysOf(daft) : {}, now = saysOf(next);
    daft = next;
    for (const part of PARTS) {
      if (before[part] === now[part]) continue;
      const words = flaps.get(part).querySelector('.daft-words');
      words.textContent = now[part];
      if (calm()) continue;
      words.classList.remove('is-new');
      void words.offsetWidth;   // so that the same part pressed again turns again
      words.classList.add('is-new');
    }
    const sentence = sentenceOf(daft);
    canvas.setAttribute('aria-label', sentence);
    heard.textContent = sentence;
    if (pictures) says.textContent = '';
    history.replaceState(history.state, '', daftPath(daft) + location.hash);
    play();
  };

  for (const [part, flap] of flaps) flap.addEventListener('click', () => { put(another(daft, part)); count('cartoon_changed', { part }); });
  root.querySelector('.daft-mix').addEventListener('click', () => { put(another(daft)); count('cartoon_changed', { part: 'all' }); });
  root.querySelector('.daft-screen').addEventListener('click', play);
  root.querySelector('.daft-send').addEventListener('click', async () => {
    const url = location.origin + daftPath(daft), sentence = sentenceOf(daft);
    const how = await sendReel(sentence, url, { share: phoneShare(), words: `${sentence} Can you make a dafter one?` });
    if (how === 'shared' || how === 'copied') count('cartoon_sent', { method: how === 'shared' ? 'share' : 'copy' });
    says.textContent = sentWords(how, url);
  });
  onComfortChange(() => { cancelAnimationFrame(frame); from = null; show(); });
  new ResizeObserver(() => { if (!frame) show(); }).observe(canvas);

  /** The pictures, asked for as the page opens, and again at a press or when the internet comes back if they did not come: until 25 Dec 2026 the screen stayed blank until the page was loaded again. */
  const get = () => {
    if (pictures || asking) return;
    asking = true;
    asks('/bank/cartoon.json').then(async (shelf) => {
      pictures = shelf.pictures;
      says.textContent = '';
      await document.fonts?.load("20px 'Orange Kid'").catch(() => { /* its words are in another letter */ });
      play();
    }).catch(() => { says.textContent = 'The cartoon could not be fetched. Press any line to try again.'; }).finally(() => { asking = false; if (over) { over = false; get(); } });
  };
  addEventListener('online', () => { over = asking; get(); });   // asked for on a line that has gone, it may only now be found lost

  // a copy of the page kept for when there is no internet (sw.js) opens on whichever cartoon it had on it: the address says which was sent
  const sent = daftFrom(new URLSearchParams(location.search).get('cartoon'));
  if (sent && addressOf(sent) !== addressOf(daft)) put(sent);
  get();
  return {
    put: (part, name) => {
      const next = { ...daft, [part]: name };
      // nobody does anything to one of themselves (daftFrom): a snowman put where there is a snowman already changes the other
      put(next.who === next.what ? another(next, part === 'who' ? 'what' : 'who') : next);
    }
  };
}
