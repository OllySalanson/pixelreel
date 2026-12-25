// The sprite palette: the letters px.sprite() and the ready-made pictures draw with.
// Its own module so the pictures can check sprite letters without importing the kit. And how a sprite is thinned out.

/** Palette letters for px.sprite(). Any other character is used as a CSS colour. */
export const PALETTE = {
  k: '#1a1a1a', s: '#f2c194', b: '#1f4e9c', B: '#163a75', y: '#ffcc4d', w: '#fdf6e3', r: '#d63a3a', R: '#a52222',
  n: '#7a4a24', N: '#5a3418', g: '#3fa34d', G: '#2a7a35', e: '#9fb3c8', o: '#ff8c2a', p: '#8e5bd6', t: '#55d6be',
  c: '#ebeac5', S: '#c68642', d: '#8d5524'
};

/** The thresholds of a 4x4 ordered dither, for px.dither() and thinned(). */
export const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

/** The rows of a sprite with some of its letters gone, in an ordered dither: `level` 0 leaves them all, 1 none. */
export const thinned = (rows, level) => rows.map((row, j) => [...row].map((ch, i) => (BAYER[j % 4][i % 4] < level * 16 ? '.' : ch)).join(''));
