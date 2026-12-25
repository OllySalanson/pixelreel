// The page for an address with nothing at it (site/pages/not-found.html): lost property. The page asked for is not there, but
// something else has been handed in: "Are these your teeth?" A press on Not mine brings the next (site/js/lost.js). Everything
// handed in is one of the picture bank's pictures, drawn by the service, so the page needs nothing fetched and works on its own.
import { readPictures } from './bank.mjs';

/**
 * What has been handed in, in the order it is shown: the picture's name, what is asked, and what is said of it.
 * The last is Reelie, whom nobody has come for: a drawing of the site's own, not of the bank's.
 */
export const HANDED_IN = [
  ['dentures', 'Are these your teeth?', 'Found in an apple.'],
  ['canoe', 'Is this your canoe?', 'Found in a lift. Nobody knows how.'],
  ['wig', 'Is this your wig?', 'We gave it milk for two days.'],
  ['garden-gnome', 'Is this your gnome?', 'He moves when we look away.'],
  ['unicycle', 'Is this your bicycle?', 'We only found half of it.'],
  ['crown', 'Is this your crown?', 'If so, very sorry, Your Majesty.'],
  ['goldfish', 'Is this your goldfish?', 'He says he has never met you.'],
  ['pumpkin', 'Is this your pumpkin?', 'It was a coach until midnight.'],
  ['snowman', 'Is this your snowman?', 'Please hurry.'],
  ['cactus', 'Is this your cactus?', 'Handed in very carefully.'],
  ['anchor', 'Is this your anchor?', 'If so, where is your boat?'],
  ['bagpipes', 'Are these your bagpipes?', 'Please say yes.'],
  ['reelie', 'Is this your reel?', 'He has been waiting for you.']
];

let drawn = null;

/**
 * What the page says of them, as HTML: `asks` and `label`, of the first; `things`, one after another on the counter, the first shown and the rest waiting; `shelves`, all
 * but Reelie, small, on the shelves behind it, with a gap for the one on the counter. `draw` is spriteSvg, `escape` escapeHtml and `reelie` the drawing of
 * him (site.mjs), which this may not ask for itself, as site.mjs asks for this.
 */
export function lostHtml(draw, escape, reelie) {
  drawn ??= new Map(readPictures().filter(({ name }) => HANDED_IN.some(([one]) => one === name)).map((picture) => [picture.name, picture]));
  const picture = (name, scale) => { const { rows, colours } = name === 'reelie' ? reelie : drawn.get(name); return draw(rows, { colours, scale }); };
  const [, asks, label] = HANDED_IN[0], shelved = HANDED_IN.slice(0, -1);
  return {
    asks: escape(asks), label: escape(label),
    things: HANDED_IN.map(([name, asked, says], i) => `<li class="lost-thing" data-asks="${escape(asked)}" data-label="${escape(says)}"${i ? ' hidden' : ''}>${picture(name, 10)}</li>`).join('\n        '),
    shelves: [0, 6].map((from) => `<div class="lost-shelf">${shelved.slice(from, from + 6).map(([name], i) => `<span${from + i ? '' : ' class="is-out"'}>${picture(name, 2)}</span>`).join('')}</div>`).join('')
  };
}
