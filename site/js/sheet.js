// The whole reel as a page of a comic: every scene as its finished picture with all that is said over it, under the player on
// the page a reel is watched on, for whoever would rather read. Its last square is empty: whoever is reading. On paper it is
// each scene's number, title and few words, as it always was: how to read the gas meter, stuck on the fridge. It fills itself
// in once the reel is ready to play, from the reel the page's own player has loaded.
// The top half touches no page, so Node can test it.
import { onComfortChange } from './calm.js';
import { createKit, H, W } from '../../src/kit.js';
import { copyText } from './send.js';
import { slipElement } from './slip.js';

/** What the page says for each scene of a reel that is ready to play (see showOf in reels.js): its number, its title, its few words, or with `all` every word said in it, and the moment its picture is finished, in seconds. */
export const sheetOf = (show, all = false) => show.reel.scenes.map((scene, i) => ({ n: i + 1, title: scene.title, words: all ? scene.say ?? scene.caption : scene.caption, at: show.durations[i] / 1000 }));

/**
 * A scene's few words, where they have what its line only says is on the screen, or says in words: a number to ring, an address, a sum in figures. Nobody can ring "the
 * number on the screen" from a page that does not show it (25 Dec 2026). Else ''.
 */
export const onlyShown = ({ say, caption }) => (say && (String(caption ?? '').match(/\S*(?:\d|@|\w\.\w)\S*/g) ?? []).some((one) => !say.includes(one.replace(/^[("'\u201c\u2018]+|[.,;:?!)"'\u201d\u2019]+$/g, ''))) ? caption : '');

/**
 * Every word of a reel, plain, to keep or send where a picture and a voice are no use: its name, then each scene's number and
 * name with all that is said in it. A reader whose partner reads by a braille display looked for this and could not find it
 * (24 Dec 2026).
 */
export const plainWordsOf = (show) => `${[show.reel.title, ...sheetOf(show, true).map(({ n, title, words }) => [`${n}. ${title}`, words, onlyShown(show.reel.scenes[n - 1])].filter(Boolean).join('\n'))].join('\n\n')}\n`;

export function startSheet() {
  const part = document.getElementById('sheet'), holder = document.querySelector('main .reel');
  if (!part || !holder) return;
  const list = document.getElementById('sheet-list'), title = document.getElementById('sheet-name'), root = document.documentElement;
  // the empty square asks for a reel of one's own: not of whoever made this one, who has Ask more about it, nor under one about somebody's own trouble, or that says 999
  const yours = list.querySelector('.strip-yours'), asks = () => yours && root.dataset.made === undefined && !document.querySelector('.watch-in:is([data-care], [data-unasked]), #watch-urgent:not([hidden])');
  let shown = null, every = false;
  const fill = () => {
    const show = holder.pixelreel?.show;
    // every word he says, where somebody chose that in Easier reading, as the player's own box has (24 Dec 2026)
    const all = root.dataset.words === 'all';
    if (!show || (show === shown && all === every)) return;
    shown = show;
    every = all;
    title.textContent = show.reel.title;
    const said = sheetOf(show, true);
    const steps = sheetOf(show, all).map(({ n, title: name, words, at }) => {
      const item = Object.assign(document.createElement('li'), { className: 'step' });
      const picture = Object.assign(document.createElement('canvas'), { className: 'shot', width: W * 3, height: H * 3 });
      picture.setAttribute('aria-hidden', 'true');
      const number = Object.assign(document.createElement('p'), { className: 'step-n', textContent: String(n) });
      number.setAttribute('aria-hidden', 'true');
      const shows = onlyShown(show.reel.scenes[n - 1]), slip = holder.pixelreel?.slips?.[n - 1];   // where the letter it was made from says that, for whoever made it (slip.js)
      item.append(picture, number, Object.assign(document.createElement('h3'), { textContent: name }), Object.assign(document.createElement('p'), { className: 'on-screen', textContent: said[n - 1].words }), ...(shows ? [Object.assign(document.createElement('p'), { className: 'on-screen strip-shown', textContent: shows })] : []), Object.assign(document.createElement('p'), { className: 'on-paper', textContent: words }), ...(slip ? [slipElement(slip, 'sheet-slip')] : []));
      // the scene as it stands when Peter has finished saying it
      const g = picture.getContext('2d'), scene = show.reel.scenes[n - 1];
      g.setTransform(3, 0, 0, 3, 0, 0);
      g.imageSmoothingEnabled = false;
      try { scene.draw(at, createKit(g), scene); } catch (err) { console.error(`scene ${n} could not draw:`, err); }
      return item;
    });
    // the empty square stays where it is while the others are drawn again: taken out and put back, it lost whoever was typing in it their keyboard (25 Dec 2026)
    for (const old of [...list.children]) if (old !== yours) old.remove();
    list.prepend(...steps);
    if (!asks()) yours?.remove(); else if (!yours.isConnected) list.append(yours);
    part.hidden = false;
  };
  // from the square to the box beside the reel, and not by its address: a link copied from the bar after that opened at the box and not at the reel
  yours?.querySelector('a[href="#mynotes-box"]')?.addEventListener('click', (e) => {
    const box = document.getElementById('mynotes-box');
    if (!box || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    box.focus({ preventScroll: true });
    box.closest('#mynotes').scrollIntoView({ block: 'center' });
  });
  document.addEventListener('reelopen', (e) => { if (e.target === holder) fill(); });
  document.addEventListener('reelslips', () => { shown = null; fill(); });   // the lines of a letter beside its scenes (slip.js)
  document.addEventListener('reelline', () => { shown = null; fill(); });   // a line of it was changed (line.js)
  // or put right by the fact check while it played: printed for a fridge, it said Monday where the reel said Tuesday (24 Dec 2026)
  document.addEventListener('reelwords', () => queueMicrotask(() => { shown = null; fill(); }));
  onComfortChange(fill);
  fill();   // the reel may have been ready before this was
  // printed for a fridge, or for somebody else, a reel about a medicine said neither where the official page is nor that nobody had checked it (25 Dec 2026)
  const paper = document.getElementById('sheet-official');
  const onPaper = () => {
    const link = document.querySelector('#watch-official:not([hidden]) a'), unchecked = document.querySelector('#watch-help:not([hidden]) .watch-unchecked:not(.is-done)');
    if (!paper) return;
    paper.textContent = [unchecked?.textContent, link && `${link.parentElement.textContent} ${link.href}`].filter(Boolean).join(' ');
    paper.hidden = !paper.textContent;
  };
  addEventListener('beforeprint', onPaper);
  document.getElementById('sheet-print')?.addEventListener('click', () => { onPaper(); print(); });
  const says = document.getElementById('sheet-copied');
  document.getElementById('sheet-copy')?.addEventListener('click', async () => {
    const show = holder.pixelreel?.show;
    if (!show) return;
    says.textContent = '';
    const went = await copyText(plainWordsOf(show));
    // a moment later, so that a screen reader says it a second time too
    setTimeout(() => { says.textContent = went ? 'Copied. Paste them anywhere.' : 'That did not copy.'; }, 50);
  });
  // the pixel font may arrive after the pictures are drawn: draw them again with it
  document.fonts?.ready.then(() => { shown = null; fill(); });
}
