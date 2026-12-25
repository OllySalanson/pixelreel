// What is left of the old make-one form, now that the box on the home page makes a reel
// (notes.js): the words to give to Claude for something (askFor), the buttons that copy
// words, and the photo made smaller before it is sent.
import { isLink, joinedSize, linkWithTitle, PICTURE_MAX, shrunkSize } from './given.js';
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

/** A canvas `width` by `height`, white all over (a JPEG has no see-through: what was, is white paper), drawn on by `draw`, as a JPEG. */
function asJpeg(width, height, draw) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const g = canvas.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, width, height);
  draw(g);
  return new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.85));
}

/** What `make(scale)` makes, made smaller again, a few times at most, while it is bigger than can be sent. */
async function smallEnough(make) {
  let made = null;
  for (let tries = 0, scale = 1; tries < 3; tries++, scale *= 0.8) {
    made = await make(scale);
    if (!made || made.size <= PICTURE_MAX) return made;
  }
  return made;
}

/** A picture `width` by `height` drawn by `draw(g)`, in those sizes, as a JPEG small enough to be sent. */
export const redrawn = (width, height, draw) => smallEnough((scale) => asJpeg(Math.round(width * scale), Math.round(height * scale), (g) => { g.scale(scale, scale); draw(g); }));

/**
 * A smaller copy of a picture, as a JPEG: an everyday one no more than PICTURE_SIDE pixels along its longest side, and a long
 * one (a scroll capture) kept as wide as its words can be read at (shrunkSize). One that still comes out bigger than can be
 * sent is made smaller again.
 */
export async function shrinkPicture(file) {
  const picture = await createImageBitmap(file), size = shrunkSize(picture.width, picture.height);
  try {
    return await smallEnough((scale) => {
      const width = Math.round(size.width * scale), height = Math.round(size.height * scale);
      return asJpeg(width, height, (g) => g.drawImage(picture, 0, 0, width, height));
    });
  } finally {
    picture.close();
  }
}

/** Photos `files`, the pages of one letter, one under the other in the order given, as one JPEG (joinedSize). */
export async function joinPictures(files) {
  const pictures = [];
  try {
    for (const file of files) pictures.push(await createImageBitmap(file));
    const size = joinedSize(pictures);
    return await smallEnough((scale) => asJpeg(Math.round(size.width * scale), Math.round(size.height * scale), (g) => {
      pictures.forEach((picture, i) => g.drawImage(picture, 0, Math.round(size.pages[i].at * scale), Math.round(size.width * scale), Math.round(size.pages[i].height * scale)));
    }));
  } finally {
    for (const picture of pictures) picture.close();
  }
}
