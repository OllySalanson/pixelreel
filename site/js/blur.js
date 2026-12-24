// Whether a photo of a page is too blurred for its small print to be read, told as it goes in the box, before a reel is spent on it.
// From a photo of a council tax letter this blurred, reels said £65.73 for £85.73, and the 8th for the 9th, as plain facts: whoever
// reads it cannot tell that it cannot, however it is told to be careful (24 Dec 2026). So the photo itself is measured.

/** How big a photo is made to be measured: its longest side, in pixels. */
export const MEASURED_AT = 1500;

/** The side of a tile of it, in pixels, and how far from dark to light a tile must go to have print in it. */
const TILE = 48, CONTRAST = 40;

/** How many such tiles a page of print has at least: a cake, a cat or a street has fewer, and nothing in them to misread. */
export const PRINT_TILES = 200;

/**
 * How many pixels an edge is spread over, from which a photo counts as blurred. Of photos of the same letters, sharp ones come to
 * 2.8 to 3.0 and dim, creased ones to 3.9; their figures were read right up to 5.0, and wrong from 5.3. Five real papers: 3.0 to 4.6.
 */
export const BLURRED_FROM = 4.8;

/**
 * How many pixels edges are spread over in a picture ({ data, width, height }, a canvas's ImageData), or 0 where it is not a
 * page of print. In each tile, how far it goes from dark to light is set against its steepest step: in a sharp one the ink begins
 * within a pixel or two. The sharper quarter of the tiles is asked, as some have only a shadow in them; and across and down apart, as a
 * hand that shook blurs one way only. Grain is smoothed out first, or a dim photo's would count as edges.
 */
export function spread({ data, width, height }) {
  const grey = new Float32Array(width * height), calm = new Float32Array(width * height);
  for (let i = 0; i < grey.length; i++) grey[i] = 0.3 * data[i * 4] + 0.59 * data[i * 4 + 1] + 0.11 * data[i * 4 + 2];
  for (let y = 1; y < height - 1; y++) {
    for (let i = y * width + 1; i < (y + 1) * width - 1; i++) {
      calm[i] = (grey[i - width - 1] + grey[i - width] + grey[i - width + 1] + grey[i - 1] + grey[i] + grey[i + 1] + grey[i + width - 1] + grey[i + width] + grey[i + width + 1]) / 9;
    }
  }
  const across = [], down = [];
  for (let top = 2; top + TILE < height - 2; top += TILE) {
    for (let left = 2; left + TILE < width - 2; left += TILE) {
      let low = 255, high = 0, steepAcross = 0, steepDown = 0;
      for (let y = top; y < top + TILE; y++) {
        for (let i = y * width + left; i < y * width + left + TILE; i++) {
          low = Math.min(low, calm[i]);
          high = Math.max(high, calm[i]);
          steepAcross = Math.max(steepAcross, Math.abs(calm[i + 1] - calm[i - 1]) / 2);
          steepDown = Math.max(steepDown, Math.abs(calm[i + width] - calm[i - width]) / 2);
        }
      }
      if (high - low <= CONTRAST) continue;
      across.push((high - low) / Math.max(steepAcross, 1));
      down.push((high - low) / Math.max(steepDown, 1));
    }
  }
  if (across.length < PRINT_TILES) return 0;
  const quarter = (list) => list.sort((a, b) => a - b)[Math.floor(list.length / 4)];
  return Math.max(quarter(across), quarter(down));
}

/** True if `file`, a photo, is a page of print too blurred to be sure of (spread). False where it cannot be measured: it goes in as it is. */
export async function isBlurred(file) {
  let picture = null;
  try {
    picture = await createImageBitmap(file);
    const scale = Math.min(1, MEASURED_AT / Math.max(picture.width, picture.height)), width = Math.round(picture.width * scale), height = Math.round(picture.height * scale);
    const g = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d', { willReadFrequently: true });
    g.drawImage(picture, 0, 0, width, height);
    return spread(g.getImageData(0, 0, width, height)) >= BLURRED_FROM;
  } catch {
    return false;
  } finally {
    picture?.close();
  }
}
