// Getting things out of the page and into someone's hands: copying words, and passing a
// reel on. Nothing here touches the page until it is asked to, so Node can test it.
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
 * A pixel reel. Press Play.", not "purr?, as".
 */
export const sendWords = (title) => (/[.?!…]["'”’)]?$/.test(String(title).trim()) ? `${String(title).trim()} A pixel reel. Press Play.` : `${title}, as a pixel reel. Press Play.`);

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
 * What to say after sendReel: nothing when a phone took over, or when they changed their mind.
 * Copied, what to do next, as the button pressed says Link copied itself (sayOnButton): the two
 * said it twice, one over the other (round 50).
 */
export const sentWords = (how, url) => ({ copied: 'Now paste the link into an email or a message.', failed: `That did not copy. The link is ${url}` })[how] ?? '';

/**
 * Says `words` in `says`, and empties what the other lines of its row said (<p class="watch-sent">): a row says one thing,
 * the latest. Under a reel, Keep pressed after Send said its words on a line of their own under Send's, which moved what
 * is under them down a line (round 123, Lee); now they take the room Send's had (site.css).
 */
export function sayInRow(says, words) {
  says.textContent = words;
  if (words) for (const other of says.parentElement?.children ?? []) if (other !== says && other.classList?.contains('watch-sent')) other.textContent = '';
}

/** How long a button that has copied a link says so. */
export const COPIED_MS = 4000;
const saying = new WeakMap();   // a button saying something for a while: when it stops

/**
 * Has `button` say `words` for `ms`, then its own `label` again: an answer where the eye is
 * when it is pressed, as the words saying it elsewhere may be off the screen (a Send under a
 * reel's last picture says it under the reel). It keeps its width while it does, so nothing
 * beside it moves; pressed again, it says it for longer.
 */
export function sayOnButton(button, words, label, ms = COPIED_MS, { set = setTimeout, clear = clearTimeout } = {}) {
  if (saying.has(button)) clear(saying.get(button));
  else button.style.minWidth = `${button.getBoundingClientRect().width}px`;
  button.textContent = words;
  saying.set(button, set(() => {
    saying.delete(button);
    button.textContent = label;
    button.style.minWidth = '';
  }, ms));
}

/** A phone's own way of sending things (to WhatsApp, to a message), or null on a computer, which copies the link. */
export const phoneShare = () => (navigator.share && matchMedia('(pointer: coarse)').matches ? (what) => navigator.share(what) : null);

/**
 * The Send buttons of `buttons` that send what `button` does: the same name, page and words.
 * A reel's page has two, one over the end of the reel and one under it.
 */
export const sameSends = (buttons, button) => buttons.filter(({ dataset: one }) =>
  one.send === button.dataset.send && one.path === button.dataset.path && one.words === button.dataset.words);

/**
 * Wakes every <button data-send="A reel's name" data-says="#where-to-say-so">: pressed, it
 * passes on the page it is on, or the page at data-path, with the words in data-words if it
 * has any. Once it has copied the link, it says so itself, and so does any other button
 * that sends the same thing, so that no Send still offers to do what has been done.
 */
export function startSending() {
  const buttons = [...document.querySelectorAll('button[data-send]')], labels = new Map(buttons.map((button) => [button, button.textContent]));
  for (const button of buttons) {
    const says = document.querySelector(button.dataset.says);
    // <p data-room> keeps room for what it will say where the link is copied, so nothing moves when it does (a
    // reel's end); a phone hands the link to its own way of sending, and says nothing, so there it keeps none
    if (says?.hasAttribute('data-room')) says.dataset.room = phoneShare() ? '' : sentWords('copied');
    button.hidden = false;
    button.addEventListener('click', async () => {
      const path = button.dataset.path ?? location.pathname, url = location.origin + path;
      const how = await sendReel(button.dataset.send, url, { share: phoneShare(), words: button.dataset.words ?? null });
      countSent(how, path);
      sayInRow(says, sentWords(how, url));
      if (how === 'copied') for (const one of sameSends(buttons, button)) sayOnButton(one, 'Link copied', labels.get(one));
    });
  }
}
