// One frame of a reel's film as its encoder has it (yuv420p): how bright each pixel is, and one colour for every four. ffmpeg would do it for every
// pixel of every frame, having been handed two and a half times as much. Done here, what stays the same from frame to frame, the words under
// the picture, is done once, and so is each colour that comes again beside itself, as most of a pixel picture's do.

/** An empty frame `width` by `height`, both even: { data, width, height }. */
export const newFrame = (width, height) => ({ data: new Uint8Array((width * height * 3) / 2), width, height });

/** Puts `pixels` (a canvas's, RGBA, as wide as `frame`) into `frame` from its row `top` down, which is even, as the rows are: only the rows that are not as they were `before`, if that is given, what was put there last. The sums are ffmpeg's own, each four having the mean of its colours (test/film-frame.test.js). */
export function putPixels(frame, pixels, top = 0, before = null) {
  const { data, width, height } = frame, half = width / 2, rows = pixels.length / 4 / width;
  const from = pixels.byteOffset % 4 ? new Uint32Array(new Uint8Array(pixels).buffer) : new Uint32Array(pixels.buffer, pixels.byteOffset, pixels.length / 4);
  const bright = (c) => (16829 * (c & 255) + 33039 * ((c >>> 8) & 255) + 6416 * ((c >>> 16) & 255) + 1081344) >> 16;
  let last = -1, y = 0, u = 0, v = 0;
  for (let row = 0; row < rows; row += 2) {
    if (before && pixels.compare(before, row * width * 4, (row + 2) * width * 4, row * width * 4, (row + 2) * width * 4) === 0) continue;
    let a = row * width, b = a + width, to = (top + row) * width, under = to + width, blue = width * height + ((top + row) / 2) * half, red = blue + (half * height) / 2;
    for (const end = a + width; a < end; a += 2, b += 2, to += 2, under += 2, blue++, red++) {
      const one = from[a], two = from[a + 1], three = from[b], four = from[b + 1];
      if (one === two && one === three && one === four) {
        if (one !== last) {
          last = one;
          const r = one & 255, g = (one >>> 8) & 255, bl = (one >>> 16) & 255;
          y = bright(one);
          u = (-9714 * r - 19070 * g + 28784 * bl + 8421376) >> 16;
          v = (28784 * r - 24103 * g - 4681 * bl + 8421376) >> 16;
        }
        data[to] = data[to + 1] = data[under] = data[under + 1] = y;
        data[blue] = u;
        data[red] = v;
      } else {
        data[to] = bright(one);
        data[to + 1] = bright(two);
        data[under] = bright(three);
        data[under + 1] = bright(four);
        const r = (one & 255) + (two & 255) + (three & 255) + (four & 255), g = ((one >>> 8) & 255) + ((two >>> 8) & 255) + ((three >>> 8) & 255) + ((four >>> 8) & 255), bl = ((one >>> 16) & 255) + ((two >>> 16) & 255) + ((three >>> 16) & 255) + ((four >>> 16) & 255);
        data[blue] = (-9714 * r - 19070 * g + 28784 * bl + 33685504) >> 18;
        data[red] = (28784 * r - 24103 * g - 4681 * bl + 33685504) >> 18;
      }
    }
  }
}
