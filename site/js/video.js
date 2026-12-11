// Share video, under a made reel (/r/<id>): the reel itself as an MP4 with its sound, handed to
// a phone's own way of sending things, so it plays inside WhatsApp, Telegram or anything else
// where a link would only show a picture. On a computer, which has no such way, the same
// button downloads the file, and says so (Download video). The service makes every reel's MP4 once its voice is recorded
// (service/reels.mjs), so it is usually there already; a reel made before that asks for one
// (POST /r/<id>/video), and the button says how far it has got. The top half touches no page,
// so Node can test it.
import { count, reelName } from './count.js';
import { unreached } from './mine.js';
import { sayInRow } from './send.js';

const AGAIN_MS = 2000;   // how often to ask how far the video has got
const FRESH_MS = 4000;   // how long after a press a phone still lets the page open its way of sending things

/** What the file is called where it lands: the reel's name, as a person would type it ("Why do cats purr.mp4"). */
export function videoName(title) {
  const name = String(title ?? '').normalize('NFC').replace(/[^\p{L}\p{N} '-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
  return `${name || 'Pixel Reel'}.mp4`;
}

/** Whether this device can hand a video file to its own way of sending things: a phone that can, not a computer. */
export function sharesFiles({ nav = globalThis.navigator, coarse = () => matchMedia('(pointer: coarse)').matches } = {}) {
  try {
    return Boolean(nav?.canShare?.({ files: [new File([new Uint8Array(1)], 'reel.mp4', { type: 'video/mp4' })] })) && coarse();
  } catch {
    return false;
  }
}

/**
 * What the line under Share video says while the video is had: `state` is play.json's videoState ('queued', 'making',
 * with `part` drawn, or 'failed'), or 'getting' while the made file comes, 'ready' when a phone needs a second press
 * (one made while it waited is no longer the press that asked), 'saved' once a computer has it.
 */
export function videoWords(state, part = 0) {
  if (state === 'queued') return 'Making the video. One moment.';
  if (state === 'making') return `Making the video: ${Math.min(99, Math.round(part * 100))}% done.`;
  if (state === 'getting') return 'Getting the video. One moment.';
  if (state === 'ready') return 'The video is ready. Press Share video again.';
  if (state === 'saved') return 'Done. It is in your downloads.';
  if (state === 'failed') return 'The video could not be made. Try again in a while.';
  return '';
}

/**
 * The address of reel `id`'s MP4, once it is made: asks for it if it has not been, and waits, telling `onState` how far it
 * has got. Throws a TypeError if the service cannot be reached, or an Error with words to say if it cannot be made.
 */
export async function madeVideo(id, { get = fetch, onState = () => {}, wait = (ms) => new Promise((ok) => setTimeout(ok, ms)) } = {}) {
  let asked = false;
  for (;;) {
    const play = await (await get(`/r/${id}/play.json`, { cache: 'no-store' })).json();
    if (play.video) return new URL(play.video, location.href).pathname;   // from this address, wherever the service says it lives
    if (play.state !== 'ready') throw new Error(play.state === 'gone' ? 'This reel has gone.' : 'The reel is not made yet.');
    let state = play.videoState;
    if (state === 'none' || (state === 'failed' && !asked)) {
      asked = true;
      const res = await get(`/r/${id}/video`, { method: 'POST' });
      const answer = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(answer.error || videoWords('failed'));
      if (answer.video) return new URL(answer.video, location.href).pathname;
      state = answer.videoState;
    }
    if (state === 'failed') throw new Error(videoWords('failed'));
    onState(state, play.videoPart ?? 0);
    await wait(AGAIN_MS);
  }
}

/** Counts a video passed on or saved (count.js): how, and which reel, never to whom. */
const counted = (how, id) => count('reel_shared', { method: how, reel: reelName(id) });

/**
 * Wakes Share video (#watch-video, two labels in it: Share video, gold, on a phone that can send files; Download video, a
 * paper button like Save beside it, elsewhere), and shows it once the reel's voice is all recorded, saying how it goes on
 * the line `#watch-video-says`.
 */
export function startVideo() {
  const holder = document.getElementById('watch'), button = document.getElementById('watch-video'), says = document.getElementById('watch-video-says');
  if (!holder?.dataset.watch || !button || !says) return;
  const id = holder.dataset.watch, title = () => document.getElementById('watch-title')?.textContent ?? '';
  const sharing = sharesFiles(), [shareIt, saveIt] = button.children;
  shareIt.classList.toggle('on', sharing);
  saveIt.classList.toggle('on', !sharing);
  button.classList.toggle('btn-gold', sharing);
  button.classList.toggle('btn-paper', !sharing);
  let file = null, busy = false;

  const share = async () => {
    try {
      await navigator.share({ files: [file], title: title() });
      sayInRow(says, '');
      counted('video', id);
    } catch (err) {
      if (err?.name === 'AbortError') sayInRow(says, '');   // they changed their mind
      else if (err?.name === 'NotAllowedError') sayInRow(says, videoWords('ready'));   // too long since the press: the next one will do
      else sayInRow(says, 'That did not work. Try again.');
    }
  };
  const save = (url) => {
    const link = Object.assign(document.createElement('a'), { href: url, download: videoName(title()) });
    document.body.append(link);
    link.click();
    link.remove();
    sayInRow(says, videoWords('saved'));
    counted('video_saved', id);
  };

  holder.addEventListener('reelready', () => {
    button.hidden = false;
    delete button.dataset.coming;   // on the page of a reel that was being made, it was there out of sight, keeping its room
  }, { once: true });
  button.addEventListener('click', async () => {
    if (busy) return;
    const pressed = performance.now();
    if (file) { await share(); return; }
    busy = true;
    button.setAttribute('aria-busy', 'true');
    try {
      let waited = false;
      const url = await madeVideo(id, { onState: (state, part) => { waited = true; sayInRow(says, videoWords(state, part)); } });
      if (!sharing) save(url);
      else {
        sayInRow(says, videoWords('getting'));
        const res = await fetch(url);
        if (!res.ok) throw new Error('That did not work. Try again.');
        file = new File([await res.blob()], videoName(title()), { type: 'video/mp4' });
        // a phone opens its way of sending things only straight after a press: one that waited for the video is pressed again
        if (waited || performance.now() - pressed > FRESH_MS) sayInRow(says, videoWords('ready'));
        else await share();
      }
    } catch (err) {
      sayInRow(says, err instanceof TypeError ? unreached(navigator.onLine) : err.message);
    } finally {
      busy = false;
      button.removeAttribute('aria-busy');
    }
  });
}
