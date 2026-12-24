// How whoever is watching looks, for the person a reel calls You: thirty-six everyday people to choose from, and how each is
// drawn, on the site and in a reel. Which of them somebody chose is kept on their own device and never sent anywhere: it says
// what no website should be told (which.js, and the privacy page). DOM-free, so test/ draws them.
import { YOU } from './stored.js';
import { outfitOn, personRows } from '../../src/library.js';
import { HAIRS, SKINS } from '../../src/pictures.js';

// a head, a top and legs, laid over each other, 13 wide: 9, 6 and 8 rows. S skin, H hair, C the top, T the legs, X and x what is
// on the head, U shoes, w white, k ink and R a mouth
const HEADS = {
  long: ['.....HHHH....', '...HHHHHHH...', '..HHHHHHHHH..', '..HHSSSSSHH..', '..HSSkSkSSH..', '..HSSSSSSSH..', '..HHSSRSSHH..', '..HHHSSSHHH..', '..HHH.S.HHH..'],
  short: ['.............', '....HHHHH....', '...HHHHHHH...', '...HSSSSSH...', '...SSkSkSS...', '...SSSSSSS...', '...SSSRSSS...', '....SSSSS....', '.....SSS.....'],
  bob: ['.............', '...HHHHHHH...', '..HHHHHHHHH..', '..HHHHSSSHH..', '..HSSkSkSSH..', '..HSSSSSSSH..', '..HSSSRSSSH..', '...HSSSSSH...', '.....SSS.....'],
  bun: ['.....HHH.....', '.....HHH.....', '...HHHHHHH...', '...HHSSSHH...', '...HSkSkSH...', '...SSSSSSS...', '...SSSRSSS...', '....SSSSS....', '.....SSS.....'],
  afro: ['...HHHHHHH...', '..HHHHHHHHH..', '.HHHHHHHHHHH.', '.HHHSSSSSHHH.', '.HHSSkSkSSHH.', '.HHSSSSSSSHH.', '..HSSSRSSSH..', '....SSSSS....', '.....SSS.....'],
  curls: ['..HH.HHH.HH..', '.HHHHHHHHHHH.', '.HHHHHHHHHHH.', '..HHSSSSSHH..', '.HHSSkSkSSHH.', '.HHSSSSSSSHH.', '..HSSSRSSSH..', '.HH.SSSSS.HH.', '..H..SSS..H..'],
  tail: ['.............', '...HHHHHHH...', '..HHHHHHHHHH.', '..HSSSSSSHHHH', '...SSkSkSS.HH', '...SSSSSSS.HH', '...SSSRSSS.HH', '....SSSSS..H.', '.....SSS.....'],
  braids: ['.....HHH.....', '...HHHHHHH...', '..HHHHHHHHH..', '..HHSSSSSHH..', '..HSSkSkSSH..', '..HSSSSSSSH..', '..H.SSRSS.H..', '..HH.SSS.HH..', '..H..SSS..H..'],
  bald: ['.............', '.............', '....SSSSS....', '...SSSSSSS...', '...SSkSkSS...', '...SSSSSSS...', '...SSSRSSS...', '....SSSSS....', '.....SSS.....'],
  quiff: ['...HHHHHH....', '..HHHHHHHH...', '...HHHHHHH...', '...HSSSSSH...', '...SSkSkSS...', '...SSSSSSS...', '...SSSRSSS...', '....SSSSS....', '.....SSS.....'],
  set: ['.....HHH.....', '....HHHHH....', '...HHHHHHH...', '..HHSSSSSHH..', '..HSSkSkSSH..', '..HSSSSSSSH..', '...SSSRSSS...', '....SSSSS....', '.....SSS.....'],
  thin: ['.............', '.............', '....SSSSS....', '..HSSSSSSSH..', '..HSSkSkSSH..', '...SSSSSSS...', '...SSSRSSS...', '....SSSSS....', '.....SSS.....'],
  turban: ['...XXXXXXX...', '..XXXxXXXXX..', '..XXxXXxXXX..', '..XxXXXXxXX..', '...SSkSkSS...', '...SSSSSSS...', '...HHHRHHH...', '....HHHHH....', '.....HHH.....'],
  hijab: ['.............', '....XXXXX....', '...XXXXXXX...', '..XXSSSSSXX..', '..XSSkSkSSX..', '..XSSSSSSSX..', '..XXSSRSSXX..', '..XXXXXXXXX..', '..XXXXXXXXX..'],
  cap: ['.............', '....XXXXX....', '...XXXXXXX...', '...XXXXXXXXX.', '...SSkSkSS...', '...SSSSSSS...', '...SSSRSSS...', '....SSSSS....', '.....SSS.....'],
  hoops: ['.............', '.............', '....SSSSS....', '...SSSSSSS...', '...SSkSkSS...', '...SSSSSSS...', '..eSSSRSSSe..', '....SSSSS....', '.....SSS.....'],
  pixie: ['.............', '....HHHHHH...', '...HHHHHHHH..', '...HHHHHSSH..', '...HSkSkSS...', '...SSSSSSS...', '..eSSSRSSSe..', '....SSSSS....', '.....SSS.....'],
  wrap: ['.............', '....XXXXX....', '...XXXxXXX...', '..XXxXXXXXX..', '...SSkSkSSXX.', '...SSSSSSS.X.', '...SSSRSSS.x.', '....SSSSS....', '.....SSS.....'],
  beanie: ['.....xxx.....', '....XXXXX....', '...XXXXXXX...', '...xxxxxxx...', '...SSkSkSS...', '...SSSSSSS...', '...SSSRSSS...', '....SSSSS....', '.....SSS.....']
};
const TOPS = {
  tee: ['...CCCCCCC...', '..CCCCCCCCC..', '.CCCCCCCCCCC.', '.SSCCCCCCCSS.', '.S.CCCCCCC.S.', '.S.CCCCCCC.S.'],
  jumper: ['...CCCCCCC...', '..CCCCCCCCC..', '.CCCCCCCCCCC.', '.CCCCCCCCCCC.', '.C.CCCCCCC.C.', '.S.CCCCCCC.S.'],
  stripes: ['...CCCCCCC...', '..wwwwwwwww..', '.CCCCCCCCCCC.', '.wwwwwwwwwww.', '.C.CCCCCCC.C.', '.S.wwwwwww.S.'],
  shirt: ['...CwCCCwC...', '..CCCCwCCCC..', '.CCCCCwCCCCC.', '.CCCCCwCCCCC.', '.C.CCCwCCC.C.', '.S.CCCCCCC.S.'],
  coat: ['...CCwwwCC...', '..CCCwwwCCC..', '.CCCCwwwCCCC.', '.CCCCwwwCCCC.', '.C.CCwwwCC.C.', '.S.CCwwwCC.S.'],
  dungarees: ['...wTwwwTw...', '..wwTwwwTww..', '.wwwTTTTTwww.', '.wwwTTTTTwww.', '.S.TTTTTTT.S.', '.S.TTTTTTT.S.']
};
const LEGS = {
  trousers: ['...TTTTTTT...', '...TTTTTTT...', '...TTTTTTT...', '...TTT.TTT...', '...TTT.TTT...', '...TTT.TTT...', '...TTT.TTT...', '..UUUU.UUUU..'],
  skirt: ['...TTTTTTT...', '..TTTTTTTTT..', '..TTTTTTTTT..', '.TTTTTTTTTTT.', '....SS.SS....', '....SS.SS....', '....SS.SS....', '...UUU.UUU...'],
  long: ['...TTTTTTT...', '..TTTTTTTTT..', '..TTTTTTTTT..', '..TTTTTTTTT..', '..TTTTTTTTT..', '..TTTTTTTTT..', '..TTTTTTTTT..', '...UUU.UUU...'],
  shorts: ['...TTTTTTT...', '...TTTTTTT...', '...TTT.TTT...', '...TTT.TTT...', '...SS...SS...', '...SS...SS...', '...SS...SS...', '..UUU...UUU..']
};
const COLOURS = { red: '#d63a3a', blue: '#1f4e9c', teal: '#2fae98', green: '#3fa34d', yellow: '#ffcc4d', orange: '#ff8c2a', pink: '#ff7eb6', purple: '#8e5bd6', navy: '#2b3a52', grey: '#7a86a0', denim: '#5b7fb0', brown: '#7a4a24', black: '#24262e', white: '#fffcf2', wine: '#8e3a5a', sand: '#d8b888' };

/**
 * The people, each by the name kept on a device that chose them: never change or give away a name, only add. `head`, `top` and
 * `legs` (tee and trousers unless said) are the parts above, `skin` and `hair` as anybody's in a reel (light and brown unless
 * said), and `c`, `t` and `x` the colours of the top, the legs and what is on the head.
 */
export const LOOKS = {
  ash: { head: 'long', c: 'teal', t: 'denim' },
  bay: { head: 'short', c: 'red', t: 'navy' },
  cob: { head: 'afro', skin: 'deep', hair: 'black', top: 'jumper', c: 'yellow', t: 'denim' },
  dot: { head: 'hijab', x: 'teal', skin: 'medium', hair: 'black', top: 'coat', c: 'wine', legs: 'long', t: 'navy' },
  elm: { head: 'bald', beard: true, hair: 'ginger', top: 'shirt', c: 'green', t: 'brown' },
  fin: { head: 'bob', hair: 'black', glasses: true, top: 'stripes', c: 'red', legs: 'skirt', t: 'navy' },
  gem: { head: 'turban', x: 'orange', skin: 'medium', hair: 'black', beard: true, top: 'shirt', c: 'blue', t: 'grey' },
  hop: { head: 'set', hair: 'grey', glasses: true, top: 'coat', c: 'pink', legs: 'long', t: 'wine' },
  ivy: { head: 'thin', hair: 'grey', glasses: true, top: 'jumper', c: 'green', t: 'sand', stick: true },
  jay: { head: 'short', skin: 'deep', hair: 'black', sits: true, c: 'orange', t: 'denim' },
  kit: { head: 'tail', hair: 'blonde', c: 'pink', t: 'black' },
  lee: { head: 'quiff', skin: 'medium', hair: 'black', top: 'coat', c: 'navy', t: 'denim' },
  may: { head: 'braids', skin: 'deep', hair: 'black', top: 'dungarees', c: 'white', t: 'denim' },
  nib: { head: 'short', hair: 'blonde', beard: true, top: 'stripes', c: 'blue', t: 'black' },
  oak: { head: 'curls', hair: 'ginger', c: 'green', legs: 'skirt', t: 'yellow' },
  pip: { head: 'bun', skin: 'medium', hair: 'black', top: 'coat', c: 'red', t: 'black' },
  rye: { head: 'long', hair: 'blonde', sits: true, c: 'purple', t: 'navy' },
  sol: { head: 'bald', skin: 'deep', beard: true, hair: 'black', c: 'teal', t: 'sand' },
  tam: { head: 'cap', x: 'red', c: 'yellow', legs: 'shorts', t: 'navy' },
  una: { head: 'bob', skin: 'medium', top: 'jumper', c: 'orange', t: 'denim' },
  val: { head: 'long', hair: 'black', beard: true, top: 'shirt', c: 'wine', t: 'black' },
  wyn: { head: 'afro', skin: 'medium', glasses: true, c: 'green', legs: 'skirt', t: 'pink' },
  yew: { head: 'beanie', x: 'teal', x2: 'navy', top: 'jumper', c: 'grey', t: 'black' },
  zed: { head: 'set', skin: 'deep', hair: 'grey', c: 'yellow', legs: 'long', t: 'purple' },
  lou: { head: 'long', hair: 'grey', top: 'shirt', c: 'teal', t: 'navy' },
  ned: { head: 'thin', skin: 'medium', hair: 'grey', beard: true, top: 'coat', c: 'brown', t: 'grey' },
  fay: { head: 'hoops', top: 'jumper', c: 'red', legs: 'skirt', t: 'navy' },
  ida: { head: 'wrap', x: 'pink', x2: 'wine', c: 'blue', t: 'denim' },
  noor: { head: 'hijab', x: 'yellow', skin: 'deep', hair: 'black', top: 'jumper', c: 'green', legs: 'long', t: 'brown' },
  raj: { head: 'turban', x: 'navy', skin: 'medium', hair: 'grey', beard: true, top: 'coat', c: 'grey', t: 'black' },
  roz: { head: 'pixie', hair: 'ginger', glasses: true, top: 'shirt', c: 'purple', t: 'black' },
  bo: { head: 'short', hair: 'ginger', child: true, c: 'blue', legs: 'shorts', t: 'red' },
  di: { head: 'braids', child: true, c: 'yellow', legs: 'skirt', t: 'teal' },
  jo: { head: 'afro', skin: 'deep', hair: 'black', child: true, top: 'stripes', c: 'purple', t: 'denim' },
  mo: { head: 'quiff', skin: 'medium', hair: 'black', child: true, c: 'green', legs: 'shorts', t: 'navy' },
  sky: { head: 'tail', skin: 'medium', hair: 'black', child: true, sits: true, c: 'red', t: 'denim' }
};

const over = (rows, marks) => rows.map((row, y) => marks.filter((m) => m[0] === y).reduce((r, [, x, letters]) => r.slice(0, x) + letters + r.slice(x + letters.length), row));

/** Whoever's `rows`, the last `legs` of them their legs, sitting in a wheelchair: on its seat, their lap forward and feet on its rest, its big wheel nearest us. */
function inChair(rows, legs) {
  const wide = Math.max(...rows.map((r) => r.length)), side = Math.max(0, Math.ceil((13 - wide) / 2)), up = rows.length - legs - 1;
  const at = (y) => (y < up ? `${'.'.repeat(3 + side)}${rows[y].padEnd(wide, '.')}`.padEnd(20, '.') : '.'.repeat(20)), all = Array.from({ length: up + 7 }, (_, y) => at(y));
  const lay = (y, x, letters) => { all[y] = [...all[y]].map((ch, i) => (letters[i - x] && letters[i - x] !== '.' ? letters[i - x] : ch)).join(''); };
  lay(up - 5, 0, 'kkkk'); for (let y = up - 4; y < up; y++) lay(y, 3, 'k');   // its handle, and its back
  for (const [i, lap] of ['TTTTTTTTTTT', 'TTTTTTTTTTT', 'TTTTTTTTTTT'].entries()) lay(up + i, 5, lap);
  for (const y of [up + 3, up + 4]) lay(y, 13, 'TTT');
  lay(up + 5, 13, 'UUUUU'); lay(up + 6, 11, 'kkkkkkkk');
  ['...kkkkk...', '..k..e..k..', '.k...e...k.', 'k.e..e..e.k', 'k..e.e.e..k', 'keeeekeeeek', 'k..e.e.e..k', 'k.e..e..e.k', '.k...e...k.', '..k..e..k..', '...kkkkk...'].forEach((line, i) => lay(up - 4 + i, 1, line));
  return all;
}

/** How the person called `name` is drawn, dressed as a scene has them (`wears`, a name in WEARS), or in their own clothes: { rows, colours }. */
export function drawnAs(name, wears = null, { stood = false } = {}) {
  const { head, top = 'tee', legs = 'trousers', skin = 'light', hair = 'brown', c, t, x = c, x2 = x, glasses, beard, sits, stick, child } = LOOKS[name];
  const outfit = outfitOn('person', wears), worn = ({ C, T, U, A, Z }) => Object.fromEntries(Object.entries({ C, T, U, A, Z }).filter(([, v]) => v));
  const face = beard ? over(HEADS[head], [[6, 3, 'HHHRHHH'], [7, 4, 'HHHHH']]) : HEADS[head], cloth = TOPS[outfit ? 'tee' : top];
  const body = child ? cloth.filter((_, i) => i !== 3) : cloth, under = child ? LEGS[legs].filter((_, i) => [0, 3, 4, 7].includes(i)) : LEGS[legs];
  let rows = [...face, ...body, ...under];
  if (outfit) rows = personRows('person', wears, rows);
  if (glasses) rows = rows.map((r) => r.replace('SSkSkSS', 'kwkkkwk'));   // once they are dressed, which looks for their eyes
  if (sits && !stood) rows = inChair(rows, under.length);
  if (stick) rows = rows.map((r, y) => r.padEnd(13, '.') + (y < rows.length - 10 ? '..' : y === rows.length - 10 ? 'nn' : '.n'));
  return { rows, colours: { S: SKINS[skin], H: HAIRS[hair], C: COLOURS[c], T: COLOURS[t], X: COLOURS[x], x: COLOURS[x2], U: COLOURS.black, ...(outfit ? worn(outfit) : {}) } };
}

/** How much of somebody a window of the board shows: their head and shoulders. */
const BUST = 14;

/** The top of `name`, for a window: { rows, colours }. Somebody in a wheelchair has its wheel and handle up beside them, or a window showed a black stick (24 Dec 2026). */
export function bustOf(name) {
  const { rows, colours } = drawnAs(name, null, { stood: true }), seen = rows.slice(0, BUST);
  if (!LOOKS[name].sits) return { rows: seen, colours };
  const wheel = ['..kkkkk..', '.kwwewwk.', 'kwewewewk', 'kwwewewwk', 'keeekeeek'];
  const all = seen.map((row) => `..${row}`);
  const lay = (y, x, letters) => { all[y] = [...all[y]].map((ch, i) => (letters[i - x] && letters[i - x] !== '.' ? letters[i - x] : ch)).join(''); };
  wheel.forEach((line, i) => lay(BUST - wheel.length + i, 0, line));
  return { rows: all, colours };
}

/** Where the one somebody chose is kept, in the browser's own storage: their name in LOOKS, or NOBODY where they chose none of them. */
export { YOU };
export const NOBODY = 'nobody';

/** Who was chosen on this device: a name in LOOKS, NOBODY, or null where nobody has been asked. */
export function readYou(storage) {
  let name = null;
  try { name = storage?.getItem(YOU) ?? null; } catch { /* nowhere to look */ }
  return name === NOBODY || (name !== null && Object.hasOwn(LOOKS, name)) ? name : null;
}

/** Keeps `name` as who is watching on this device. Kept nowhere, it lasts as long as the page does. */
export function keepYou(storage, name) { try { storage?.setItem(YOU, name); } catch { /* full, or refused */ } }

/** How whoever `name` is is drawn in a reel, for reelFromData's `you`: a function of what a scene has them wear, or null where they are nobody. */
export const youAs = (name) => (name && name !== NOBODY ? (wears) => drawnAs(name, wears) : null);

const HAIR = { long: 'long HAIR hair', short: 'short HAIR hair', bob: 'HAIR hair to the chin', bun: 'HAIR hair in a bun', afro: 'big curly HAIR hair', curls: 'long curly HAIR hair', tail: 'HAIR hair in a ponytail', braids: 'long HAIR braids', bald: 'no hair', quiff: 'short HAIR hair', set: 'short HAIR hair', thin: 'a little HAIR hair', turban: 'a WORN turban', hijab: 'a WORN headscarf', cap: 'a WORN cap', beanie: 'a WORN woolly hat', hoops: 'no hair and earrings', pixie: 'short HAIR hair and earrings', wrap: 'a WORN scarf tied round their head' };
const SKIN = { light: 'light skin', medium: 'brown skin', deep: 'dark skin' };

/** `name` in words, for somebody who cannot see them: "A grown-up with dark skin and short black hair, in a wheelchair". */
export function saysLook(name) {
  const { head, skin = 'light', hair = 'brown', x, glasses, beard, sits, stick, child } = LOOKS[name];
  const has = [SKIN[skin], HAIR[head].replace('HAIR', hair).replace('WORN', x === 'navy' ? 'dark blue' : x), ...(beard ? ['a beard'] : []), ...(glasses ? ['glasses'] : []), ...(stick ? ['a walking stick'] : [])];
  return `A ${child ? 'child' : 'grown-up'} with ${has.slice(0, -1).join(', ')} and ${has.at(-1)}${sits ? ', in a wheelchair' : ''}`;
}
