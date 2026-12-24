// The emblems of the flags that lose theirs at the bank's size, drawn by hand (scripts/flags.mjs, SIMPLER): a crescent, a star or a
// crest whose lines are thinner than one of the bank's pixels came out as crumbs, or not at all. Paraguay's flag was the
// Netherlands', and Iran's emblem looked like a smile (24 Dec 2026). Each was looked at beside the real flag, and is in its colours only.
//
// A flag is one or more of { at: [left, top], ink: { letter: colour }, rows }, laid on its field of 20 by 15 in order. A "." leaves
// the field as it is, or is `on`, where that is given: the colour the emblem stands on.

const star = (letter) => [`..${letter}..`, letter.repeat(5), `.${letter.repeat(3)}.`, `.${letter}.${letter}.`];
const wide = (letter) => [`..${letter.repeat(2)}..`, letter.repeat(6), `.${letter.repeat(4)}.`, `.${letter}..${letter}.`];
const small = (letter) => [`.${letter}.`, letter.repeat(3), `${letter}.${letter}`];

/** The Union Jack in the corner of another flag, ten by seven, in that flag's own red and blue. */
const jack = (red, blue = '#012169') => ({ at: [0, 0], ink: { r: red, w: '#ffffff', b: blue }, rows: ['rwbwrrwbwr', 'brwwrrwwrb', 'wwwwrrwwww', 'rrrrrrrrrr', 'wwwwrrwwww', 'brwwrrwwrb', 'rwbwrrwbwr'] });

/** A cross within a cross, as Norway and Iceland have: `out` on the ground, `within` inside it. */
const nordic = (ground, out, within) => {
  const over = 'g'.repeat(6) + 'owwo' + 'g'.repeat(10), rows = [over, over, over, over, over, over, `${'o'.repeat(7)}ww${'o'.repeat(11)}`, 'w'.repeat(20), 'w'.repeat(20), `${'o'.repeat(7)}ww${'o'.repeat(11)}`, over, over, over, over, over];
  return [{ at: [0, 0], ink: { g: ground, o: out, w: within }, rows }];
};

export const EMBLEMS = {
  al: [{ at: [6, 3], on: '#ff0000', ink: { k: '#000001' }, rows: ['.kk..kk.', '..kkkk..', 'kkkkkkkk', 'kkkkkkkk', 'k.kkkk.k', '..kkkk..', '.k.kk.k.', '...kk...'] }],
  ar: [{ at: [7, 5], on: '#ffffff', ink: { g: '#f6b40e' }, rows: ['..gg..', '.gggg.', 'gggggg', '.gggg.', '..gg..'] }],
  au: [jack('#e4002b'), { at: [2, 9], on: '#012169', ink: { w: '#ffffff' }, rows: star('w') }, { at: [11, 2], on: '#012169', ink: { w: '#ffffff' }, rows: ['....w....', '...www...', '....w..w.', '.w....www', 'www....w.', '.w.......', '......w..', '.........', '....w....', '...www...', '....w....'] }],
  az: [{ at: [6, 5], on: '#ed2939', ink: { w: '#ffffff' }, rows: ['.www....', 'ww....w.', 'w....www', 'ww....w.', '.www....'] }],
  bb: [{ at: [7, 4], on: '#ffc726', ink: { k: '#000001' }, rows: ['k.k.k.', 'k.k.k.', 'k.k.k.', 'kkkkk.', '..k...', '..k...', '..k...'] }],
  bf: [{ at: [7, 5], ink: { y: '#fcd116' }, rows: wide('y') }],
  bi: [{ at: [8, 4], on: '#ffffff', ink: { r: '#cf0921' }, rows: ['.rr.', '.rr.', '....', '....', 'r..r', 'r..r'] }],
  cf: [{ at: [1, 0], on: '#003082', ink: { y: '#ffce00' }, rows: small('y') }],
  cl: [{ at: [1, 2], on: '#0039a6', ink: { w: '#ffffff' }, rows: [...star('w')] }, { at: [7, 7], ink: { b: '#0039a6' }, rows: ['b'] }],
  cm: [{ at: [8, 5], on: '#ce1126', ink: { y: '#fcd116' }, rows: star('y') }],
  cn: [{ at: [1, 1], on: '#ee1c25', ink: { y: '#ffff00' }, rows: ['......y..', '..y......', 'yyyyy...y', '.yyy.....', '.y.y....y', '.........', '......y..'] }],
  cu: [{ at: [1, 5], on: '#cb1515', ink: { w: '#ffffff' }, rows: star('w') }],
  cy: [{ at: [6, 10], on: '#ffffff', ink: { g: '#435125' }, rows: ['g......g', '.ggg.gg.'] }],
  dj: [{ at: [2, 6], on: '#fffefe', ink: { r: '#d7141a' }, rows: small('r') }],
  eg: [{ at: [7, 5], on: '#ffffff', ink: { g: '#c09300' }, rows: ['..gg..', 'gggggg', 'g.gg.g', '..gg..', '.gggg.'] }],
  fj: [jack('#c8102e'), { at: [0, 7], ink: { s: '#68bfe5' }, rows: ['ssssssssss'] }],
  fm: [{ at: [4, 1], on: '#6797d6', ink: { w: '#ffffff' }, rows: ['.....w.....', '....www....', '....w.w....', '...........', '...........', '.w.......w.', 'www.....www', 'w.w.....w.w', '...........', '...........', '.....w.....', '....www....', '....w.w....'] }],
  gb: [{ at: [0, 0], ink: { r: '#c8102e', w: '#ffffff', b: '#012169' }, rows: [
    'rrwwbbbbwrrrwbbbbwrr', 'wrrrwwbbwrrrwbbwrrrw', 'bbwrrrwwwrrrwwrrrwwb', 'bbbbwrrrwrrrwrrwwbbb', 'bbbbbbwrwrrrwwwbbbbb', 'wwwwwwwwwrrrwwwwwwww',
    'rrrrrrrrrrrrrrrrrrrr', 'rrrrrrrrrrrrrrrrrrrr', 'rrrrrrrrrrrrrrrrrrrr',
    'wwwwwwwwwrrrwwwwwwww', 'bbbbbwwrwrrrwwbbbbbb', 'bbbwwrrrwrrrwrrwbbbb', 'bwwrrrwbwrrrwwrrrwbb', 'wrrrwbbbwrrrwbwwrrrw', 'rrwbbbbbwrrrwbbbwwrr'] }],
  'gb-nir': [{ at: [0, 0], ink: { r: '#cc0000', w: '#ffffff', y: '#cca715' }, rows: [
    'wwwwwwwwrrrrwwwwwwww', 'wwwwwwwwrrrrwwwwwwww', 'wwwwwwwwyrrywwwwwwww', 'wwwwwwwwyyyywwwwwwww', 'wwwwwwwwrwwrwwwwwwww', 'wwwwwwwwwwwwwwwwwwww',
    'rrrrrrwwrrrrwwrrrrrr', 'rrrrrrrwrrrrwrrrrrrr', 'rrrrrrwwwrrwwwrrrrrr',
    'wwwwwwwwwwwwwwwwwwww', 'wwwwwwwwrwwrwwwwwwww', 'wwwwwwwwrrrrwwwwwwww', 'wwwwwwwwrrrrwwwwwwww', 'wwwwwwwwrrrrwwwwwwww', 'wwwwwwwwrrrrwwwwwwww'] }],
  ge: [[3, 1], [14, 1], [3, 11], [14, 11]].map((at) => ({ at, on: '#ffffff', ink: { r: '#ff0000' }, rows: ['.r.', 'rrr', '.r.'] })),
  gh: [{ at: [7, 5], on: '#fcd116', ink: { k: '#000001' }, rows: wide('k') }],
  gt: [{ at: [7, 5], on: '#ffffff', ink: { g: '#67923d', y: '#f9f0aa', b: '#b07e09' }, rows: ['.g..g.', 'gyyyyg', 'gyyyyg', 'g.bb.g', '.gggg.'] }],
  gw: [{ at: [1, 5], on: '#ce1126', ink: { k: '#000001' }, rows: star('k') }],
  in: [{ at: [8, 6], on: '#ffffff', ink: { n: '#000088' }, rows: ['.nn.', 'n..n', '.nn.'] }],
  ir: [{ at: [7, 6], on: '#ffffff', ink: { r: '#da0000' }, rows: ['r.rr.r', 'r.rr.r', '.rrrr.'] }],
  is: nordic('#003897', '#ffffff', '#d72828'),
  jo: [{ at: [2, 6], on: '#ce1126', ink: { w: '#ffffff' }, rows: ['.w.', 'www', '.w.'] }],
  kg: [{ at: [6, 3], on: '#ff0000', ink: { y: '#ffff00' }, rows: ['.y.yy.y.', 'y.yyyy.y', '.y.yy.y.', 'yyy..yyy', 'yyy..yyy', '.y.yy.y.', 'y.yyyy.y', '.y.yy.y.'] }],
  kp: [{ at: [0, 2], ink: { w: '#ffffff' }, rows: ['w'.repeat(20)] }, { at: [0, 12], ink: { w: '#ffffff' }, rows: ['w'.repeat(20)] },
    { at: [3, 4], on: '#ec1d25', ink: { w: '#ffffff', r: '#ec1d25' }, rows: ['..www..', '.wwrww.', 'wrrrrrw', 'wwrrrww', 'wwrwrww', '.wwwww.', '..www..'] }],
  li: [{ at: [3, 2], on: '#002b7f', ink: { y: '#ffd83d' }, rows: ['y.y.y', 'yyyyy', 'yyyyy', '.....'] }],
  lr: [{ at: [1, 1], on: '#00205b', ink: { w: '#ffffff' }, rows: star('w') }],
  ly: [{ at: [6, 5], on: '#000001', ink: { w: '#ffffff' }, rows: ['.www....', 'ww....w.', 'w....www', 'ww....w.', '.www....'] }],
  ma: [{ at: [7, 5], on: '#c1272d', ink: { g: '#006233' }, rows: star('g') }],
  mt: [{ at: [1, 1], on: '#ffffff', ink: { r: '#cf142b' }, rows: ['..rrr..', '..r.r..', 'rrr.rrr', 'r.....r', 'rrr.rrr', '..r.r..', '..rrr..'] }],
  mv: [{ at: [7, 5], on: '#007e3a', ink: { w: '#ffffff' }, rows: ['..ww.', '.ww..', '.w...', '.ww..', '..ww.'] }],
  mx: [{ at: [7, 5], on: '#ffffff', ink: { n: '#8f4620', g: '#04534e' }, rows: ['..nn..', '.nnnn.', 'nnnn..', '.gnng.', '..gg..'] }],
  my: [{ at: [0, 1], on: '#000066', ink: { y: '#ffcc00' }, rows: ['.yyy......', 'yy...y.y..', 'y.....y...', 'yy...y.y..', '.yyy......'] }],
  ni: [{ at: [7, 5], on: '#ffffff', ink: { y: '#c8a400', g: '#97c924', b: '#17c0eb' }, rows: ['.yyyy.', 'y.gg.y', 'ygbbgy', 'y....y', '.yyyy.'] }],
  no: nordic('#ba0c2f', '#ffffff', '#00205b'),
  nz: [jack('#c8102e'), { at: [11, 2], on: '#012169', ink: { w: '#ffffff', r: '#cc142b' }, rows: ['....w....', '...wrw...', '....w..w.', '.w....wrw', 'wrw....w.', '.w.......', '.........', '.........', '....w....', '...wrw...', '....w....'] }],
  pa: [{ at: [3, 1], on: '#ffffff', ink: { b: '#072357' }, rows: star('b') }, { at: [12, 9], on: '#ffffff', ink: { r: '#da121a' }, rows: star('r') }],
  pg: [{ at: [3, 6], on: '#000001', ink: { w: '#ffffff' }, rows: ['..w..', '.....', 'w...w', '.....', '...w.', '.....', '..w..'] }],
  pk: [{ at: [7, 3], on: '#01411c', ink: { w: '#ffffff' }, rows: ['..ww....', '.ww...w.', 'ww...www', 'ww....w.', 'ww......', '.ww....w', '..wwwww.', '...www..'] }],
  py: [{ at: [7, 5], on: '#ffffff', ink: { g: '#009b3a', y: '#fedf00' }, rows: ['.gggg.', 'g....g', 'g.yy.g', 'g....g', '.gggg.'] }],
  sa: [{ at: [5, 9], on: '#165d31', ink: { w: '#ffffff' }, rows: ['.......w.', 'wwwwwwwww', '.......w.'] }],
  sb: [{ at: [1, 1], on: '#0051ba', ink: { w: '#ffffff' }, rows: ['w...w..', '.......', '..w....', '.......', 'w...w..', '.......'] }],
  sg: [{ at: [1, 1], on: '#ed2939', ink: { w: '#ffffff' }, rows: ['.www...w..', 'ww...w...w', 'w.........', 'ww....w.w.', '.www......'] }],
  sn: [{ at: [8, 5], on: '#fdef42', ink: { g: '#00853f' }, rows: star('g') }],
  sr: [{ at: [7, 5], on: '#b40a2d', ink: { y: '#ecc81d' }, rows: wide('y') }],
  st: [{ at: [9, 6], on: '#ffce00', ink: { k: '#000001' }, rows: ['..k....k..', '.kkk..kkk.', '.k.k..k.k.'] }],
  sv: [{ at: [7, 5], on: '#ffffff', ink: { g: '#1f601a', y: '#ffcc00' }, rows: ['.gggg.', 'g.yy.g', 'gyyyyg', 'g....g', '.gggg.'] }],
  sy: [{ at: [3, 6], on: '#ffffff', ink: { r: '#ce1126' }, rows: ['.r....rr....r.', 'rrr..rrrr..rrr', 'r.r..r..r..r.r'] }],
  tg: [{ at: [2, 2], on: '#d21034', ink: { w: '#ffffff' }, rows: star('w') }],
  tj: [{ at: [6, 5], on: '#ffffff', ink: { g: '#f8c300' }, rows: ['..g..g..', 'g......g', '..g..g..', '.g.gg.g.', '.gggggg.'] }],
  tm: [{ at: [3, 0], ink: { r: '#d22630', y: '#ffc72c' }, rows: ['rrrr', 'ryyr', 'rrrr', 'rrrr', 'ryyr', 'rrrr', 'rrrr', 'ryyr', 'rrrr', 'rrrr', 'ryyr', 'rrrr', 'rrrr', 'ryyr', 'rrrr'] }, { at: [8, 1], on: '#00843d', ink: { w: '#ffffff' }, rows: ['w.w.ww.', '.w...ww', 'w.w..ww', '...www.'] }],
  tv: [jack('#c8102e'), { at: [0, 7], ink: { s: '#009fca' }, rows: ['ssssssssss'] }],
  tw: [{ at: [2, 1], on: '#000095', ink: { w: '#ffffff' }, rows: ['w..w..w', '..www..', 'wwwwwww', '..www..', 'w..w..w'] }],
  uz: [{ at: [0, 5], ink: { r: '#ce1126' }, rows: ['r'.repeat(20)] }, { at: [0, 9], ink: { r: '#ce1126' }, rows: ['r'.repeat(20)] }, { at: [2, 0], on: '#0099b5', ink: { w: '#ffffff' }, rows: ['...........', '.ww......w.', 'w......w.w.', 'w....w.w.w.', '.ww........'] }],
  va: [{ at: [12, 4], on: '#ffffff', ink: { y: '#ffcc20', s: '#bdbec0', r: '#c9252c' }, rows: ['..yy..', '.yrry.', 's....y', '.s..y.', '..sy..', '..ys..', '.y..s.'] }],
  vn: [{ at: [6, 4], on: '#da251d', ink: { y: '#ffff00' }, rows: ['...yy...', '...yy...', 'yyyyyyyy', '.yyyyyy.', '..yyyy..', '.yyyyyy.', '.yy..yy.'] }],
  ws: [{ at: [2, 1], on: '#002b7f', ink: { w: '#ffffff' }, rows: ['...w...', '.......', 'w.....w', '.....w.', '.......', '...w...', '.......'] }],
  xk: [{ at: [5, 3], on: '#244aa5', ink: { w: '#ffffff' }, rows: ['..w.ww.w..', 'w........w'] }]
};

/** A flag's field (rows of hex) with its emblem on it. */
export const withEmblem = (field, emblem) => emblem.reduce((under, { at: [left, top], on = null, ink, rows }) => under.map((row, y) => row.map((colour, x) => {
  const letter = rows[y - top]?.[x - left];
  return letter === undefined ? colour : letter === '.' ? on ?? colour : ink[letter];
})), field);
