// The menu: where the bar across the top has no room for its links (a phone, or big letters),
// boot.js lets go of them and a Menu button takes their place. It opens them as a list of big
// rows, with Easier reading and, last, the way to add Pixel Reel to Claude.
/**
 * Whether a link leads to the page someone is on: the same page, and not to a part of it (a
 * link to "/#examples" or to the box, "/#make", leads somewhere on the home page, which is not
 * where they are: in the menu, Home says You are here, once). The service marks such links where
 * it draws the page (markHere in service/site.mjs), the menu's rows among them.
 */
export const leadsHere = (href, path) => !href.includes('#') && href.replace(/\/$/, '') === path.replace(/\/$/, '');

/**
 * Keeps a page opened at one of its parts (/#questions, from the bar on another page) there while it settles. It is
 * taken there as it is read, and then the players over it wake and keep the room their names need: on a 320 phone the
 * part ended 31 pixels too low, a strip of the part before it under the bar (round 80, Lee). So until the page has
 * settled, or whoever opened it moves, the part is brought back under the bar whenever the page changes size. Not on
 * a page opened again, or gone back to, where the browser puts back where they were.
 */
export function holdPart(page = document) {
  const part = location.hash.length > 1 ? page.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
  const how = performance.getEntriesByType?.('navigation')[0]?.type;
  if (!part || (how && how !== 'navigate')) return;
  const hold = new ResizeObserver(() => part.scrollIntoView({ block: 'start', behavior: 'instant' }));
  const stop = () => hold.disconnect();
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(type, stop, { once: true, passive: true });
  addEventListener('load', () => setTimeout(stop, 2000), { once: true });
  hold.observe(page.querySelector('main') ?? page.body);
}

/**
 * Lines up the menu's rows, measured as they are now: where any row's words cannot sit beside
 * its picture (a long word, in big letters made for dyslexia), every row puts its words under
 * its picture, rather than some beside and some under.
 */
export function lineUpRows(list) {
  list.classList.remove('words-under');
  const under = (row) => {
    const [picture, words] = [row.firstElementChild, row.querySelector(':scope > span:last-child')];
    if (!picture || !words || picture === words) return false;
    return words.getBoundingClientRect().top >= picture.getBoundingClientRect().bottom;   // measured as boxes: the picture is drawn (an svg), with no offsetTop
  };
  if ([...list.children].some(under)) list.classList.add('words-under');
}

/**
 * A line under a panel's head once anything has gone under it: the head stays at the top as the panel scrolls (site.css,
 * .comfort-head), Easier reading's and the menu's. Said by this rather than by the scroll itself in the styles, as less
 * motion, when asked, stops every animation there, and this is not one.
 */
export function lineUnderHead(dialog) {
  const head = dialog?.querySelector?.('.comfort-head');
  if (head) dialog.addEventListener('scroll', () => head.toggleAttribute('data-under', dialog.scrollTop > 0), { passive: true });
}

export function startMenu(page = document) {
  const dialog = page.getElementById('menu');
  if (!dialog) return;
  // its rows are measured once they are drawn, as it opens, and again if the window changes while it is open
  const list = dialog.querySelector?.('.menu-list');
  const lineUp = () => { if (list && dialog.open) lineUpRows(list); };
  globalThis.addEventListener?.('resize', lineUp);
  for (const opener of page.querySelectorAll('[data-open="menu"]')) {
    // Written as a link to the links at the foot, which is where it leads if this script
    // never runs. With it, it is a button that opens the menu, and says so.
    opener.setAttribute('role', 'button');
    opener.setAttribute('aria-haspopup', 'dialog');
    const open = (e) => { e.preventDefault(); dialog.showModal(); lineUp(); };
    opener.addEventListener('click', open);
    opener.addEventListener('keydown', (e) => { if (e.key === ' ') open(e); });   // a button answers to Space, which a link does not
  }
  // Anything pressed in it closes it, and so does a press on the dimmed page beside it. A
  // link to a part of this page would otherwise scroll there behind it. It listens on the
  // way down, so that it has closed before Easier reading opens.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('a, button')) dialog.close();
  }, true);
}
