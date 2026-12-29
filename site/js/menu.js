// The bar across the top: the account's menu, under the little person in it, and Make a reel, which joins it
// once nothing on the screen says so. boot.js keeps the bar on one row, and site.css says who sees what in it.
/**
 * Whether a link leads to the page someone is on: the same page, and not to a part of it (a
 * link to "/#examples" or to the box, "/#make", leads somewhere on the home page, which is not
 * where they are). The service marks such links where it draws the page (markHere in service/site.mjs), the
 * account's menu's rows among them.
 */
export const leadsHere = (href, path) => href !== '' && !href.includes('#') && href.replace(/\/$/, '') === path.replace(/\/$/, '');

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
 * Lines up the rows of ways to send a reel (sendit.js), measured as they are now: where any row's words cannot sit beside
 * its picture (a long word, in big letters made for dyslexia), every row puts its words under
 * its picture, rather than some beside and some under.
 */
export function lineUpRows(list) {
  list.classList.remove('words-under');
  const under = (row) => {
    const [picture, words] = [row.firstElementChild, row.querySelector(':scope > span:last-child')];
    if (row.hidden || !picture || !words || picture === words) return false;
    return words.getBoundingClientRect().top >= picture.getBoundingClientRect().bottom;   // measured as boxes: the picture is drawn (an svg), with no offsetTop
  };
  if ([...list.children].some(under)) list.classList.add('words-under');
}

/**
 * A line under a panel's head once anything has gone under it: the head stays at the top as the panel scrolls (site.css,
 * .comfort-head), such as Easier reading's. Said by this rather than by the scroll itself in the styles, as less
 * motion, when asked, stops every animation there, and this is not one.
 */
export function lineUnderHead(dialog) {
  const head = dialog?.querySelector?.('.comfort-head');
  if (head) dialog.addEventListener('scroll', () => head.toggleAttribute('data-under', dialog.scrollTop > 0), { passive: true });
}

/** How far off the screen the page's own way to make one goes, in pixels, before the bar has one: more than a second row of the bar, which is what threw the page about. */
const GAP = 96;

/**
 * Make a reel, in the bar, there only while nothing on the screen says it already (`data-make` on <html>: site.css): not
 * while the page's box is in sight, nor a button of the page's own that leads to it. It joins as they go off the screen, and
 * goes as they come back. Between the two is a gap (GAP), where it stays as it was, so that nothing that moves the page a little can
 * turn it round and round (24 Dec 2026). Until this has looked, the pages that begin with one (home and Your reels) have it out of sight.
 */
export function startMakeKey(page = document) {
  const root = page.documentElement, ways = page.querySelectorAll('main .mynotes, main .used-now, main a.btn[href="/#make"], main a.btn[href="#mynotes-box"]');
  if (!ways.length || !globalThis.IntersectionObserver) { root.dataset.make = 'bar'; return; }
  const seen = new Set(), near = new Set(), bar = Math.round(page.querySelector('header.top')?.getBoundingClientRect().height ?? 0);
  const look = (which, rootMargin) => {
    const watch = new IntersectionObserver((all) => {
      for (const { target, isIntersecting } of all) if (isIntersecting) which.add(target); else which.delete(target);
      const now = seen.size ? 'page' : !near.size || !root.dataset.make ? 'bar' : root.dataset.make;
      if (now !== root.dataset.make) root.dataset.make = now;   // said again as it was, it had the whole page measured afresh (boot.js), which can move the box, which says it again
    }, { rootMargin });
    for (const way of ways) watch.observe(way);
  };
  look(near, `${GAP - bar}px 0px ${GAP}px`);
  look(seen, `-${bar}px 0px 0px`);
}

/**
 * The menu under the little person in the bar, for somebody signed in (personHtml in service/site.mjs). The person is written as a
 * link to the account's page, which it is without this script; with it, it is a button that opens the menu, and says whether it
 * is open. Escape closes it, and a press anywhere else, and the keyboard going on past it. `leave` signs out (door.js); once
 * they are, the menu says so, under the bar's Sign in. Gives { key, press(), name() }: the button; opens or closes; says what it is now.
 */
export function startPerson({ leave }, page = document) {
  const menu = page.getElementById('person-menu');
  if (!menu) return null;
  const person = menu.parentElement, key = person.querySelector('.top-account'), says = page.getElementById('person-says'), out = page.getElementById('person-out');
  const parts = [menu.querySelector('.person-left'), menu.querySelector('ul')], root = page.documentElement;
  const name = () => {
    const inside = root.dataset.account === 'in';
    if (!inside && !out.disabled && !parts[1].hidden) menu.hidden = true;   // signed out in another tab, with it open here
    key.setAttribute('role', 'button');
    for (const [what, how] of [['aria-haspopup', inside ? null : 'dialog'], ['aria-controls', inside ? menu.id : null], ['aria-expanded', inside ? String(!menu.hidden) : null]]) {
      if (how) key.setAttribute(what, how); else key.removeAttribute(what);
    }
  };
  const show = (open) => {
    menu.hidden = !open;
    if (open) { says.textContent = ''; for (const part of parts) part.hidden = false; }
    name();
  };
  page.addEventListener('pointerdown', (e) => { if (!menu.hidden && !person.contains(e.target)) show(false); });
  person.addEventListener('focusout', (e) => { if (!menu.hidden && e.relatedTarget && !person.contains(e.relatedTarget)) show(false); });
  person.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || menu.hidden) return;
    show(false);
    key.focus();
  });
  // a way pressed closes it, on the way down: so it has closed before Easier reading opens, which gives the keyboard back to the
  // person as it closes, and not to a row out of sight
  menu.addEventListener('click', (e) => {
    const way = e.target.closest('li')?.firstElementChild;
    if (!way || way === out) return;
    show(false);
    key.focus({ preventScroll: true });
  }, true);
  globalThis.addEventListener?.('pageshow', (e) => { if (e.persisted) show(false); });
  out.addEventListener('click', async () => {
    out.disabled = true;
    says.textContent = 'One moment.';
    const { out: gone, said } = await leave();
    out.disabled = false;
    says.textContent = said;
    if (!gone) { out.focus(); return; }
    for (const part of parts) part.hidden = true;   // nothing in it is theirs to press now: it says so, and the keyboard is on Sign in
    name();
    key.focus();
  });
  return { key, press: () => show(menu.hidden), close: () => show(false), name };
}
