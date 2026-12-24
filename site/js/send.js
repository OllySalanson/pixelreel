// Getting things out of the page and into someone's hands: copying words, and passing a
// reel on. Nothing here touches the page until it is asked to, so Node can test it.
import { calm } from './calm.js';
import { count, reelName } from './count.js';

/** Puts `text` on the clipboard. Resolves to whether it worked. */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // an older browser, or a page not allowed the clipboard: select it and copy the old way
    const box = Object.assign(document.createElement('textarea'), { value: text, readOnly: true });
    box.className = 'sr-only';
    document.body.append(box);
    box.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      box.remove();
    }
  }
}

/**
 * The words that go with a reel sent from a phone: "Your gas bill, as a pixel reel. Press
 * Play.", or for a title that ends a sentence itself, as a question does, "Why do cats purr?
 * A pixel reel. Press Play.", not "purr?, as". One that is not to be named is "A pixel reel. Press Play."
 */
export const sendWords = (title) => (title === 'Pixel Reel' ? 'A pixel reel. Press Play.' : /[.?!…]["'”’)]?$/.test(String(title).trim()) ? `${String(title).trim()} A pixel reel. Press Play.` : `${title}, as a pixel reel. Press Play.`);

/**
 * Passes a reel on. With `share` (a phone's own way of sending things) it opens that, with
 * the reel's title and address, and `words` to go with them where the page is not a reel;
 * without, or if that fails, it copies the address with `copy`.
 * Resolves to how it went: 'shared' (the phone has taken over), 'stopped' (they changed
 * their mind), 'copied' or 'failed'.
 */
export async function sendReel(title, url, { share = null, copy = copyText, words = null } = {}) {
  if (share) {
    try {
      await share({ title, text: words ?? sendWords(title), url });
      return 'shared';
    } catch (err) {
      if (err?.name === 'AbortError') return 'stopped';
    }
  }
  return (await copy(url)) ? 'copied' : 'failed';
}

/** Counts a reel passed on (count.js), by the page it is on (`path`): how it went, and which reel, never to whom. */
export function countSent(how, path) {
  if (how !== 'shared' && how !== 'copied') return;
  const reel = /^\/(?:r|watch)\/([^/]+)$/.exec(path)?.[1];
  count('reel_shared', { method: how === 'shared' ? 'share' : 'copy', reel: reel ? reelName(reel) : 'page' });
}

/**
 * What to say after sendReel, on the line under the button pressed: nothing when a phone took over, or when they changed
 * their mind. Copied, that it was and what to do next: a button saying Link copied over a line saying what next said
 * it in two places, and Send it to someone did not say it copied at all, so it is Copy link (11 December 2026).
 */
export const sentWords = (how, url) => ({ copied: 'Link copied. Now paste it into an email or a message.', failed: `That did not copy. The link is ${url}` })[how] ?? '';

/**
 * Says `words` in `says`, and empties what the other lines of its row said (<p class="watch-sent">): a row says one thing,
 * the latest. Under a reel, Save pressed after Copy link said its words on a line of their own under Copy link's, which
 * moved what is under them down a line (round 123, Lee); now they take the room Copy link's had (site.css).
 */
export function sayInRow(says, words) {
  says.textContent = words;
  if (words) for (const other of says.parentElement?.children ?? []) if (other !== says && other.classList?.contains('watch-sent')) other.textContent = '';
}

/** A phone's own way of sending things (to WhatsApp, to a message), or null on a computer, which copies the link. */
export const phoneShare = () => (navigator.share && matchMedia('(pointer: coarse)').matches ? (what) => navigator.share(what) : null);

/**
 * Wakes every <button data-send="A reel's name" data-says="#where-to-say-so">: pressed, it
 * passes on the page it is on, or the page at data-path, with the words in data-words if it
 * has any, and says how that went. One with data-copy-link (Copy link, under an example) always
 * copies the link, as it says, where the others hand it to a phone's own way of sending. What it says is brought into sight where
 * it is under the bottom of the window: Send looked dead on a laptop (24 Dec 2026). Send it,
 * on a made reel's page, is sendit.js's (data-send-it).
 */
export function startSending() {
  for (const button of document.querySelectorAll('button[data-send]:not([data-send-it])')) {
    const says = document.querySelector(button.dataset.says), share = () => (button.hasAttribute('data-copy-link') ? null : phoneShare());
    // <p data-room> keeps room for what it will say where the link is copied, so nothing moves when it does (a
    // reel's end); a phone that hands the link to its own way of sending says nothing, so there it keeps none
    if (says?.hasAttribute('data-room')) says.dataset.room = share() ? '' : sentWords('copied');
    button.hidden = false;
    button.addEventListener('click', async () => {
      const path = button.dataset.path ?? location.pathname, url = location.origin + path;
      const how = await sendReel(button.dataset.send, url, { share: share(), words: button.dataset.words ?? null });
      countSent(how, path);
      const words = sentWords(how, url);
      sayInRow(says, words);
      if (words) says.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
    });
  }
}
