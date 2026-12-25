// Every poster in a list gives what kind of reel it is and how long it lasts alike: on one line
// where every poster's fit, and the length under the kind on all of them where any one's would
// not (side by side, two posters across a phone fitted on some and not others).

/** Lines up the kinds and lengths of the posters in one list, measured as it is now. */
export function lineUpMeta(list) {
  list.classList.remove('meta-under');
  // a part with nothing in it (a reel kept with no day it goes) sits at its own height, on no line of its own. Parts on one line
  // may start at different heights (on a small poster the last is as tall as the Play beside it, and the kind is set at its
  // words' foot), so a part is on a line of its own only where it starts at or under the foot of the one before it
  const wraps = (meta) => [...meta.children].filter((one) => one.textContent.trim()).some((one, i, parts) => i > 0 && one.offsetTop >= parts[i - 1].offsetTop + parts[i - 1].offsetHeight);
  if ([...list.querySelectorAll('.poster-meta')].some(wraps)) list.classList.add('meta-under');
}

/** Keeps every list of posters lined up as the page's width, its letters and what the posters say change. */
export function startPosterMeta() {
  for (const list of document.querySelectorAll('.posters')) {
    const line = () => lineUpMeta(list);
    new ResizeObserver(line).observe(list);
    new MutationObserver(line).observe(list, { childList: true, characterData: true, subtree: true });   // posters added, and each length once it is known
    document.fonts?.addEventListener('loadingdone', line);
    new MutationObserver(line).observe(document.documentElement, { attributes: true, attributeFilter: ['data-font', 'data-size', 'data-space'] });
  }
}
