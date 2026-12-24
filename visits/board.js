// The other version tried: the whole screen is a sheet of paper. Appended to site/js/making.js by three.sh, in place of its paintMaking.
export function paintMaking(px, { t = 0, step = 0, words = '', things = [], draws = [], written = 0, recorded = 0, easel = new Easel(), still = false }) {
  const { W, H } = px, LINE = '#c9c3ad', EMPTY = '#efe6cd', DESK = '#22395c';
  px.rect(DESK, 0, 0, W, H);
  px.rect('#17294a', 9, 9, W - 14, H - 14); px.rect(INK, 5, 5, W - 12, H - 12); px.rect(CREAM, 6, 6, W - 14, H - 14);
  const now = easel.at(draws.length, t, { still });
  let tip = null;
  if (!draws.length) {
    const { size, lines } = skyWords(px, words, W - 48, 60), top = 14;
    const letters = lines.join('').length, done = still ? letters : Math.floor(t * 26);
    let n = 0;
    lines.forEach((line, j) => { const part = line.slice(0, Math.max(0, done - n)); if (part) { px.text(part, 22, top + j * lineOf(size), size, INK); if (part.length < line.length) tip = [24 + px.textW(part, size), top + j * lineOf(size) + size - 4]; } n += line.length; });
    const row = things.map((th) => ({ ...th, w: Math.max(...th.rows.map((line) => line.length)) * 2, h: th.rows.length * 2 })), foot = 160, since = things.length ? easel.since('things', t) : 0;
    let x = 22;
    row.forEach((th, i) => {
      if (x + th.w > W - 66) return;
      const k = still ? 1 : Math.max(0, Math.min(1, (Math.min(since, t - letters / 26) - i * 0.6) / 0.6)), y = foot - th.h;
      if (k > 0) {
        px.clip([[x, y, Math.ceil(th.w * Math.min(1, k * 2)), th.h]], () => px.toned(CREAM, 0.72, () => px.sprite(th.rows, x, y, 2, false, th.colours ?? null)));
        if (k > 0.4) px.clip([[x, y, Math.ceil(th.w * (k - 0.4) / 0.6), th.h]], () => px.sprite(th.rows, x, y, 2, false, th.colours ?? null));
        if (k < 1) tip = [x + Math.round(th.w * k), y + Math.round(th.h * Math.abs(((t * 5) % 2) - 1))];
      }
      x += th.w + 8;
    });
    stand(px, W - 66, 160, t, { still, look: [-1, tip && tip[1] < 80 ? -1 : 0] });
  } else {
    const n = Math.max(6, written, draws.length), cols = n > 6 ? 4 : 3, rows = Math.ceil(n / cols), gap = 6;
    const w = Math.min(Math.floor((W - 26 - (cols - 1) * gap) / cols), Math.floor(((H - 26 - (rows - 1) * gap) / rows) * 16 / 9)), h = Math.round(w * 9 / 16);
    const x0 = Math.round((W - 2 - (cols * w + (cols - 1) * gap)) / 2), y0 = Math.round((H - 2 - (rows * h + (rows - 1) * gap)) / 2);
    for (let i = 0; i < n; i++) {
      const x = x0 + (i % cols) * (w + gap), y = y0 + Math.floor(i / cols) * (h + gap), box = [x, y, w, h];
      px.rect(i < written ? INK : LINE, x - 1, y - 1, w + 2, h + 2); px.rect(EMPTY, ...box);
      if (i < now.placed || (i === now.i && now.fly > 0)) shrunk(px, draws[i], box);
      else if (i === now.i) { shrunk(px, draws[i], box, now.k); if (now.k < 1) tip = [x + Math.round(w * now.k), y + 3 + Math.round((h - 6) * Math.abs(((t * 3.2) % 2) - 1))]; }
      if (step === 2 && i === recorded) { px.rect(GOLD, x - 3, y - 3, w + 6, 3); px.rect(GOLD, x - 3, y + h, w + 6, 3); px.rect(GOLD, x - 3, y, 3, h); px.rect(GOLD, x + w, y, 3, h); }
    }
  }
  if (tip) pencil(px, ...tip);
}
