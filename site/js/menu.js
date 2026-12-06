// The menu: where the bar across the top has no room for its links (a phone, or big letters),
// boot.js lets go of them and a Menu button takes their place. It opens them as a list of big
// rows, with Make it comfy and the way to add Pixel Reel to Claude.
/**
 * Whether a link leads to the page someone is on: the same page, and not to a part of it (a
 * link to "/#how" leads somewhere on the home page, which is not where they are). The service
 * marks such links where it draws the page (markHere in service/site.mjs), the menu's rows among them.
 */
export const leadsHere = (href, path) => !href.includes('#') && href.replace(/\/$/, '') === path.replace(/\/$/, '');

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
  // way down, so that it has closed before Make it comfy opens.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('a, button')) dialog.close();
  }, true);
}
