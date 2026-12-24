// A page of print as a canvas's ImageData, for the tests of blurred photos: dark strokes on light paper, out of focus by `blur` pixels each
// way (or only `across` or `down`, as by a hand that shook), as dim as `light` and with `grain`. The same page every time.
export function printed({ width = 1100, height = 1500, lines = Infinity, blur = 0, across = blur, down = blur, light = 1, grain = 0 } = {}) {
  let seed = 7, page = new Float32Array(width * height).fill(235);
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let row = 0, y = 60; y < height - 60 && row < lines; row++, y += 34) {
    for (let x = 60; x < width - 70; x += 16) {
      if (next() < 0.15) continue;   // a space between words
      for (let i = 0; i < 18; i++) for (let j = 0; j < 3; j++) page[(y + i) * width + x + j] = 30;   // a letter's upright, and its bar
      const bar = y + Math.floor(next() * 15);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 11; j++) page[(bar + i) * width + x + j] = 30;
    }
  }
  const smear = (step, by) => {   // three times over, as a lens does it: each dot spread over those beside it
    for (let times = 0; by && times < 3; times++) {
      const was = page;
      page = Float32Array.from(was, (_dot, at) => { let sum = 0; for (let k = -Math.floor(by / 2); k <= Math.floor(by / 2); k++) sum += was[at + k * step] ?? 235; return sum / (2 * Math.floor(by / 2) + 1); });
    }
  };
  smear(1, across);
  smear(width, down);
  const data = new Uint8ClampedArray(width * height * 4);
  page.forEach((dot, i) => { const at = dot * light + (next() - 0.5) * 2 * grain; data.set([at, at, at, 255], i * 4); });
  return { data, width, height };
}
