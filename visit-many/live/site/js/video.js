// A made reel (/r/<id>) as an MP4 with its sound, for Send it (sendit.js): handed to a phone's own way of sending things,
// so it plays inside WhatsApp, Telegram or anything else where a link would only show a picture, or on a computer, which
// has no such way, downloaded from its panel (Download video). The service makes every reel's MP4 once its voice is
// recorded and it has nothing more pressing to do (service/reels.mjs), so it is usually there already; one that is not is
// asked for (POST /r/<id>/video), which puts it before those nobody wants yet, and the panel says how far it has got.
// A phone is given one made for a phone held upright, which it fills (`upright`): the one for a computer is a strip across its middle, with words
// 13 pixels high. Nothing here touches the page, so Node can test it.
import { deviceName } from './app.js';

import { ANSWER_MS, reach, within } from './older.js';

const AGAIN_MS = 2000;   // how often to ask how far the video has got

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

/** Which of a reel's films is the one for this device: 'upright' on a phone, else 'video'. The service goes by the same (made in server.mjs), as the one made of a reel with nobody asking is in the shape of what it was begun on. */
export const filmHere = (nav = globalThis.navigator) => (deviceName(nav ?? {}) === 'phone' ? 'upright' : 'video');

/**
 * What Send it's panel says while the video is had for Download video: `state` is play.json's videoState ('queued',
 * 'making', with `part` drawn, or 'failed'), or 'saved' once the computer has it.
 */
export function videoWords(state, part = 0) {
  if (state === 'queued') return 'Making the video. One moment.';
  if (state === 'making') return `Making the video: ${Math.min(99, Math.round(part * 100))}% done.`;
  if (state === 'saved') return 'Done. It is in your downloads.';
  if (state === 'failed') return 'The video could not be made. Try again in a while.';
  return '';
}

/** Asks the service for reel `id`'s MP4, or its upright one (`kind`), before those that nobody has asked for; or among them, `ahead` of anybody's wanting it. */
export const askForVideo = (id, { get = fetch, kind = 'video', ahead = false } = {}) => within(ANSWER_MS.page, (signal) => get(`/r/${id}/${kind}${ahead ? '?ahead' : ''}`, { method: 'POST', signal }));

/** `address` of a reel's video from this page's own address, wherever the service says it lives, and as it says it has changed (asChanged in service/server.mjs). */
export function onThisPage(address, here = location.href) {
  const { pathname, search } = new URL(address, here);
  return pathname + search;
}

/**
 * The address of reel `id`'s MP4, once it is made: asks for it if it has not been, and waits, telling `onState` how far it
 * has got. Throws a TypeError if the service cannot be reached, or an Error with words to say if it cannot be made.
 */
export async function madeVideo(id, { get = fetch, onState = () => {}, wait = (ms) => new Promise((ok) => setTimeout(ok, ms)) } = {}) {
  let asked = false;
  for (;;) {
    const play = await reach(`/r/${id}/play.json`, { cache: 'no-store' }, ANSWER_MS.page, get).then(({ answer }) => answer ?? Promise.reject(new TypeError('No answer came')));
    if (play.video) return onThisPage(play.video);
    if (play.state !== 'ready') throw new Error(play.state === 'gone' ? 'This reel has gone.' : 'The reel is not made yet.');
    let state = play.videoState;
    if (!asked && ['none', 'queued', 'failed'].includes(state)) {
      asked = true;
      const res = await askForVideo(id, { get });
      const answer = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(answer.error || videoWords('failed'));
      if (answer.video) return onThisPage(answer.video);
      state = answer.videoState;
    }
    if (state === 'failed') throw new Error(videoWords('failed'));
    onState(state, play.videoPart ?? 0);
    await wait(AGAIN_MS);
  }
}
