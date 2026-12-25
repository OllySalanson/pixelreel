// The reading ruler (Easier reading): a clear band across the page, with the rest dimmed, to
// keep a reader's place on the line. It follows the pointer, a finger, or whatever the
// keyboard has reached, and gets out of the way of a reel that is playing.

/** Where the top of a band `band` tall goes for something at height `y` on a screen `view` tall: centred on it, never off the screen. */
export const rulerTop = (y, band, view) => Math.round(Math.max(0, Math.min(view - band, y - band / 2)));

/**
 * The band, `{ top, height }`, for the pointer at height `y` on a screen `view` tall, the
 * band's usual depth `depth` and its gold edges `edge` deep. On a line of words, `line` (its
 * middle, and `step` from one line to the next), it holds an odd number of such lines, as near
 * the usual depth as that goes, with the line being read in the middle, and each edge on the
 * gap between two lines: a band of one depth for every size of words cut through the lines
 * above and below the one read, so they looked struck out (round 157, Maureen). Elsewhere it
 * is the usual depth, with its middle on the pointer.
 */
export function rulerBand(y, depth, view, line = null, edge = 0) {
  if (!line) return { top: rulerTop(y, depth, view), height: depth };
  const height = Math.round(line.step * Math.max(1, 2 * Math.round((depth / line.step - 1) / 2) + 1) + edge);
  return { top: rulerTop(line.middle, height, view), height };
}

/**
 * Where a gold edge `edge` deep goes, near `at`: of the heights within `reach` of it, and
 * between `low` and `high`, the one that runs through the fewest of the words across the page,
 * each given by where its letters are, `[top, bottom, weight]` (2 in the column being read,
 * whose words matter more than those beside it), and of those the nearest; `at` itself where
 * it cuts none. A band of whole lines of what is read still cut through the words beside
 * it, and the next paragraph up or down (round 157, Maureen).
 */
export function edgeBetween(at, words, { edge = 0, reach = 0, low = -Infinity, high = Infinity } = {}) {
  const half = edge / 2;
  const cuts = (y) => words.reduce((sum, [top, bottom, weight = 1]) => sum + (y + half > top && y - half < bottom ? weight : 0), 0);
  let best = at, fewest = cuts(at), far = 0;
  if (!fewest) return at;
  for (const [top, bottom] of words) {
    for (const y of [top - half, bottom + half]) {
      if (Math.abs(y - at) > reach || y < low || y > high) continue;
      const these = cuts(y), away = Math.abs(y - at);
      if (these < fewest || (these === fewest && away < far)) { best = y; fewest = these; far = away; }
    }
  }
  return best;
}

const INK = 0.05;   // of a line of words' box, top and foot, that its letters seldom reach: the pixel letters fill nearly all of theirs
/**
 * Where the letters of every line of words on the screen under `bar` (the bar at the top, over
 * what is scrolled under it) are, as edgeBetween takes them: those across `column`, the
 * `[left, right]` of what is read, count twice.
 */
function wordsOnScreen(bar, [left, right]) {
  const found = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let node; (node = walk.nextNode());) {
    if (!node.data.trim()) continue;
    range.selectNodeContents(node);
    for (const box of range.getClientRects()) {
      const top = box.top + box.height * INK, bottom = box.bottom - box.height * INK;
      if (bottom > bar && top < innerHeight && box.width && box.height && !node.parentElement.closest('.top')) found.push([Math.max(top, bar), bottom, box.right > left && box.left < right ? 2 : 1]);
    }
  }
  return found;
}

const caretAt = (x, y) => {
  if (document.caretPositionFromPoint) { const at = document.caretPositionFromPoint(x, y); return at && { node: at.offsetNode, offset: at.offset }; }
  const at = document.caretRangeFromPoint?.(x, y);
  return at && { node: at.startContainer, offset: at.startOffset };
};

/** The line of words under the point `x`, `y`, as rulerBand takes it, or null where there are none. */
function lineAt(x, y) {
  const at = caretAt(x, y);
  if (!at || at.node.nodeType !== Node.TEXT_NODE || !at.node.length) return null;
  let block = at.node.parentElement;   // the step from line to line is the block's: a bigger word inside a line does not change it
  while (block.parentElement && ['inline', 'contents'].includes(getComputedStyle(block).display)) block = block.parentElement;
  const step = parseFloat(getComputedStyle(block).lineHeight);
  if (!step) return null;
  const range = document.createRange();
  for (const i of [at.offset, at.offset - 1]) {   // the letter after the caret, or at the end of a line the one before it
    if (i < 0 || i >= at.node.length) continue;
    range.setStart(at.node, i);
    range.setEnd(at.node, i + 1);
    const box = range.getClientRects()[0];
    const middle = box && box.top + box.height / 2;
    if (box?.height && Math.abs(middle - y) <= step / 2 + 2) {
      const { left, right } = block.getBoundingClientRect();
      return { middle, step, top: box.top + box.height * INK, bottom: box.bottom - box.height * INK, column: [left, right] };
    }
  }
  return null;
}

export function startRuler() {
  const ruler = document.querySelector('.ruler');
  if (!ruler) return;
  const root = document.documentElement;
  let y = innerHeight * 0.4, x = null, queued = false;   // it starts two fifths of the way down, where eyes tend to rest; x is the pointer's, when it is on the page
  const place = () => {
    queued = false;
    const on = root.dataset.ruler === 'on' && !document.querySelector('.reel.is-playing');
    ruler.hidden = !on;
    if (!on) return;
    ruler.style.height = '';
    const edge = parseFloat(getComputedStyle(ruler).borderTopWidth) || 0;
    const line = x === null ? null : lineAt(x, y), band = rulerBand(y, ruler.offsetHeight, innerHeight, line, edge);
    // each edge then goes where it cuts no words, near where it is and never into the line read, nor over the bar at the top
    const bar = document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0, read = { top: line?.top ?? y, bottom: line?.bottom ?? y };
    const words = wordsOnScreen(bar, line?.column ?? [x ?? 0, x ?? innerWidth]), reach = (line?.step ?? band.height / 2.5) * 1.5, half = edge / 2;
    const top = edgeBetween(Math.max(band.top + half, Math.min(bar + half, read.top - half)), words, { edge, reach, low: Math.min(bar + half, read.top - half), high: read.top - half });
    const foot = edgeBetween(band.top + band.height - half, words, { edge, reach, low: read.bottom + half, high: innerHeight - half });
    const from = Math.ceil(top - half);   // rounded outwards, so an edge put beside a line of words stays off it
    ruler.style.height = `${Math.floor(foot + half) - from}px`;
    ruler.style.transform = `translateY(${from}px)`;
  };
  const soon = () => { if (!queued) { queued = true; requestAnimationFrame(place); } };
  const follow = (e) => { y = e.clientY; x = e.clientX; soon(); };
  addEventListener('pointermove', follow, { passive: true });
  addEventListener('pointerdown', follow, { passive: true });
  addEventListener('focusin', (e) => {
    if (!(e.target instanceof Element) || !e.target.matches(':focus-visible')) return;   // the keyboard, not a press
    const box = e.target.getBoundingClientRect();
    y = box.top + box.height / 2;
    x = null;   // the band goes to what the keyboard reached, as it is
    soon();
  });
  // a press may have started or stopped a reel, or one started by itself, which the ruler lay over until something was touched (25 Dec 2026), and Easier reading may have switched the ruler
  // and once the page has scrolled under a pointer held still, it lines up with the words now there
  for (const kind of ['click', 'keyup', 'comfort', 'resize', 'scrollend', 'reelplay', 'reelend']) addEventListener(kind, soon);
  place();
}
