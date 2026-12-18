// What is left of the old make-one form, now that the box on the home page makes a reel
// (notes.js): the words to give to Claude for something (askFor), the buttons that copy
// words, and the photo made smaller before it is sent.
import { isLink, linkWithTitle, PICTURE_MAX, shrunkSize } from './given.js';
import { copyText } from './send.js';

const EXAMPLE = 'my gas bill';

/**
 * The words to say to Claude for `what`: a web address, or a few words. With `narrator` (a
 * name, such as "Anna") they ask for that narrator to read it, and with `language` (such as
 * 'french') for the reel to be in that language.
 */
export function askFor(what, narrator = null, language = null) {
  const about = (linkWithTitle(what) ?? what).trim().replace(/\s+/g, ' ') || EXAMPLE;   // a link copied with its headline is asked about as the link
  const reel = `a pixel reel${language ? ` in ${language[0].toUpperCase()}${language.slice(1)}` : ''}${narrator ? `, read by ${narrator},` : ''}`;
  return isLink(about) ? `Make me ${reel} about this page: ${about}` : `Make me ${reel} about this: ${about}`;
}

/** Anything with data-copy="#id" copies that element's words when pressed, and says so. */
export function startCopying() {
  for (const el of document.querySelectorAll('[data-copy]')) {
    el.addEventListener('click', async () => {
      const from = document.querySelector(el.dataset.copy);
      if (!from) return;
      const ok = await copyText(from.textContent.trim());
      const says = el.dataset.says ? document.querySelector(el.dataset.says) : el.closest('form, section, article')?.querySelector('.said');
      if (says) says.textContent = ok ? (el.dataset.copied ?? 'Copied.') : 'That did not copy. Press and hold the words to copy them yourself.';
    });
  }
}

/**
 * A smaller copy of a picture, as a JPEG: an everyday one no more than PICTURE_SIDE pixels along its longest side, and a long
 * one (a scroll capture) kept as wide as its words can be read at (shrunkSize). One that still comes out bigger than can be
 * sent is made smaller again, a few times at most.
 */
export async function shrinkPicture(file) {
  const picture = await createImageBitmap(file);
  let { width, height } = shrunkSize(picture.width, picture.height), made = null;
  try {
    for (let tries = 0; tries < 3; tries++) {
      const canvas = Object.assign(document.createElement('canvas'), { width, height });
      const g = canvas.getContext('2d');
      g.fillStyle = '#ffffff';   // a JPEG has no see-through: what was, is white paper
      g.fillRect(0, 0, width, height);
      g.drawImage(picture, 0, 0, width, height);
      made = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.85));
      if (!made || made.size <= PICTURE_MAX) return made;
      [width, height] = [Math.round(width * 0.8), Math.round(height * 0.8)];
    }
    return made;
  } finally {
    picture.close();
  }
}
