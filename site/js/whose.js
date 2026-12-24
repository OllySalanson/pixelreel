// Whose letter it is, found on the photo itself, on the device: where the name and address of whoever it was sent to stand, and the name after "Dear", so
// that the black pen (pen.js) can go over them before anybody has to ask who sees them. Nothing is read: it knows the shapes of a letter. An address
// is a few short lines one under another, mostly with a postcode last, and "Dear" is a tall letter and three small ones. Nothing here touches the page.

/** How big a photo is made to be looked at: its longest side, in pixels. A line of print is then 12 or more of them tall. */
export const LOOKED_AT = 2000;

/** How light the paper is round each tile of this many pixels, and how much darker than it ink is, as a share of it. */
const TILE = 24, INK = 0.76;

const middle = (list, at = 0.5) => (list.length ? [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * at))] : 0);

/** How light each pixel of a picture ({ data, width, height }) is, 0 to 255. */
export function greyOf({ data, width, height }) {
  const grey = new Uint8Array(width * height);
  for (let i = 0; i < grey.length; i++) grey[i] = 0.3 * data[i * 4] + 0.59 * data[i * 4 + 1] + 0.11 * data[i * 4 + 2];
  return grey;
}

/** Each pixel of a picture, `grey` (greyOf), that is ink, as 1: darker than the paper round it, however the light falls on it. */
export function inkOf(grey, width, height) {
  const across = Math.ceil(width / TILE), down = Math.ceil(height / TILE), paper = new Float32Array(across * down);
  const counts = new Uint16Array(256);
  for (let ty = 0; ty < down; ty++) for (let tx = 0; tx < across; tx++) {
    counts.fill(0);
    let n = 0;
    for (let y = Math.max(0, ty * TILE - TILE / 2); y < Math.min(height, (ty + 1.5) * TILE); y += 2) for (let x = Math.max(0, tx * TILE - TILE / 2); x < Math.min(width, (tx + 1.5) * TILE); x += 2) { counts[grey[Math.floor(y) * width + Math.floor(x)]]++; n++; }
    let light = 255, left = n * 0.15;
    while (light > 0 && (left -= counts[light]) > 0) light--;
    paper[ty * across + tx] = light;
  }
  // the table it lies on is no paper: far darker than the page, and its grain would be taken for print
  const page = middle(paper, 0.7) * 0.6, ink = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const fy = Math.max(0, Math.min(down - 1, y / TILE - 0.5)), y0 = Math.floor(fy), y1 = Math.min(down - 1, y0 + 1), dy = fy - y0;
    for (let x = 0; x < width; x++) {
      const fx = Math.max(0, Math.min(across - 1, x / TILE - 0.5)), x0 = Math.floor(fx), x1 = Math.min(across - 1, x0 + 1), dx = fx - x0;
      const light = (paper[y0 * across + x0] * (1 - dx) + paper[y0 * across + x1] * dx) * (1 - dy) + (paper[y1 * across + x0] * (1 - dx) + paper[y1 * across + x1] * dx) * dy;
      if (light > page && grey[y * width + x] < light * INK) ink[y * width + x] = 1;
    }
  }
  return ink;
}

/** The marks in the ink: each lot of pixels that touch, by the box round it: { x0, y0, x1, y1, n }. A picture, a rule or the edge of a table is one too, and too big to be a letter. */
export function marksIn(ink, width, height) {
  const of = new Int32Array(width * height), boxes = [], up = [];
  const root = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x;
    if (!ink[i]) continue;
    let mine = 0;
    for (const near of [x > 0 ? of[i - 1] : 0, y > 0 && x > 0 ? of[i - width - 1] : 0, y > 0 ? of[i - width] : 0, y > 0 && x < width - 1 ? of[i - width + 1] : 0]) {
      if (!near) continue;
      const its = root(near);
      if (!mine) mine = its;
      else if (its !== mine) { const [keep, go] = its < mine ? [its, mine] : [mine, its]; up[go] = keep; mine = keep; }
    }
    if (!mine) { mine = up.length || 1; if (!up.length) { up.push(0); boxes.push(null); } up[mine] = mine; boxes[mine] = { x0: x, y0: y, x1: x, y1: y, n: 0 }; }
    of[i] = mine;
    const box = boxes[mine];
    if (x < box.x0) box.x0 = x;
    if (x > box.x1) box.x1 = x;
    if (y > box.y1) box.y1 = y;
    box.n++;
  }
  for (let i = boxes.length - 1; i > 0; i--) {
    const its = root(i);
    if (its === i) continue;
    const [a, b] = [boxes[its], boxes[i]];
    a.x0 = Math.min(a.x0, b.x0); a.y0 = Math.min(a.y0, b.y0); a.x1 = Math.max(a.x1, b.x1); a.y1 = Math.max(a.y1, b.y1); a.n += b.n;
    boxes[i] = null;
  }
  return boxes.filter((box) => box && box.n >= 4);
}

/**
 * The lines of print in those marks, each { left, right, top, bottom, em, words }, in a page put straight: `turned` is how far round it was, in radians. `em` is
 * the size of its letters, and its words are { left, right, letters: [{ left, right, top, bottom }] }.
 */
export function linesIn(marks) {
  const letters = marks.map(({ x0, y0, x1, y1, n }) => ({ x0, y0, x1: x1 + 1, y1: y1 + 1, w: x1 - x0 + 1, h: y1 - y0 + 1, n })).filter(({ w, h }) => h >= 5 && h <= 75 && w >= 1 && w <= 110 && w / h < 7).sort((a, b) => a.x0 - b.x0);
  const up = letters.map((_, i) => i), root = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  // each is joined to the next on its right that stands level with it, no further off than a wide space
  const ROW = 40, rows = new Map();
  letters.forEach((one, i) => { for (let r = Math.floor(one.y0 / ROW); r <= Math.floor(one.y1 / ROW); r++) { if (!rows.has(r)) rows.set(r, []); rows.get(r).push(i); } });
  const next = letters.map(() => null);
  letters.forEach((one, i) => {
    let best = null;
    for (let r = Math.floor(one.y0 / ROW); r <= Math.floor(one.y1 / ROW); r++) for (const j of rows.get(r)) {
      const two = letters[j];
      if (j === i || two.x0 < one.x0 || (two.x0 === one.x0 && j < i)) continue;
      const gap = two.x0 - one.x1, tall = Math.max(one.h, two.h), level = Math.min(one.y1, two.y1) - Math.max(one.y0, two.y0);
      if (gap > 1.25 * tall || level < 0.4 * Math.min(one.h, two.h) || tall > 3.2 * Math.min(one.h, two.h)) continue;
      if (!best || gap < best.gap) best = { j, gap };
    }
    if (best) { next[i] = best.j; up[root(best.j)] = root(i); }
  });
  const groups = new Map();
  letters.forEach((one, i) => { const its = root(i); if (!groups.has(its)) groups.set(its, []); groups.get(its).push(one); });
  // how far round the page is: the middle of how far each long line is
  const slopes = [];
  for (const group of groups.values()) {
    if (group.length < 9) continue;
    const xs = group.map(({ x0, x1 }) => (x0 + x1) / 2), ys = group.map(({ y0, y1 }) => (y0 + y1) / 2), mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
    slopes.push(xs.reduce((sum, x, i) => sum + (x - mx) * (ys[i] - my), 0) / xs.reduce((sum, x) => sum + (x - mx) ** 2, 1e-9));
  }
  const turned = Math.atan(middle(slopes)), cos = Math.cos(turned), sin = Math.sin(turned);
  const lines = [...groups.values()].map((group) => {
    const own = group.map((one) => { const cx = (one.x0 + one.x1) / 2, cy = (one.y0 + one.y1) / 2, u = cx * cos + cy * sin, v = -cx * sin + cy * cos; return { ...one, left: u - one.w / 2, right: u + one.w / 2, top: v - one.h / 2, bottom: v + one.h / 2 }; }).sort((a, b) => a.left - b.left);
    const cap = middle(own.map(({ h }) => h), 0.85), em = cap / 0.74, full = own.filter(({ h }) => h > cap * 0.45);
    if (full.length < 2) return null;
    const words = [];
    for (const one of own) {
      const last = words.at(-1);
      if (last && one.left - last.right < em * 0.18) { last.right = Math.max(last.right, one.right); last.letters.push(one); } else words.push({ left: one.left, right: one.right, letters: [one] });
    }
    return { left: own[0].left, right: Math.max(...own.map(({ right }) => right)), top: middle(full.map(({ top }) => top), 0.1), bottom: middle(full.map(({ bottom }) => bottom), 0.8), em, words, n: full.length };
  }).filter(Boolean).sort((a, b) => a.top - b.top);
  return { lines, turned };
}

/** How many rows a line is made to be read, and how much of them is over and under a capital that stands on its line: 1.25 capitals from the line up, 0.45 down. */
export const ROWS = 24;
const UP = 1.25, DOWN = 0.45;

/**
 * A line of print (linesIn, on a page `turned` so far) cut out of the photo's `grey` and put straight, ROWS tall: { width, cells }, each cell how dark it is, 0 to 255, a column at a time
 * as wide as a row is tall. Straight along its own letters, as a page seen from one side has no two lines quite level.
 */
export function stripOf(line, grey, width, height, turned) {
  const all = line.words.flatMap(({ letters }) => letters), cap = line.em * 0.74, feet = all.filter(({ h }) => h > cap * 0.45).map(({ left, right, bottom }) => [(left + right) / 2, bottom]), leans = [];
  for (let i = 0; i < feet.length; i++) for (let j = i + 1; j < feet.length; j++) if (feet[j][0] - feet[i][0] > line.em * 2) leans.push((feet[j][1] - feet[i][1]) / (feet[j][0] - feet[i][0]));
  const lean = Math.max(-0.05, Math.min(0.05, middle(leans))), foot = middle(feet.map(([u, v]) => v - lean * u)), step = ((UP + DOWN) * cap) / ROWS, from = line.left - cap * 0.4;
  const across = Math.max(8, Math.min(900, Math.round((line.right - line.left + cap * 0.8) / step))), cells = new Uint8Array(across * ROWS), seen = new Float32Array(across * ROWS), cos = Math.cos(turned), sin = Math.sin(turned), much = Math.max(1, Math.min(4, Math.round(step)));
  for (let c = 0; c < across; c++) for (let r = 0; r < ROWS; r++) {
    let sum = 0;
    for (let a = 0; a < much; a++) for (let b = 0; b < much; b++) {
      const u = from + (c + (a + 0.5) / much) * step, v = foot + lean * u + ((r + (b + 0.5) / much) / ROWS) * (UP + DOWN) * cap - UP * cap;
      const x = Math.max(0, Math.min(width - 1.01, u * cos - v * sin - 0.5)), y = Math.max(0, Math.min(height - 1.01, u * sin + v * cos - 0.5)), i = Math.floor(x), j = Math.floor(y), dx = x - i, dy = y - j, at = j * width + i;
      sum += (grey[at] * (1 - dx) + grey[at + 1] * dx) * (1 - dy) + (grey[at + width] * (1 - dx) + grey[at + width + 1] * dx) * dy;
    }
    seen[c * ROWS + r] = sum / (much * much);
  }
  const sorted = Float32Array.from(seen).sort(), paper = sorted[Math.floor(sorted.length * 0.85)], ink = sorted[Math.floor(sorted.length * 0.02)];
  for (let i = 0; i < cells.length; i++) cells[i] = Math.max(0, Math.min(255, Math.round((255 * (paper - seen[i])) / Math.max(20, paper - ink))));
  return { width: across, cells };
}

const level = (letters) => { const tall = letters.map(({ h }) => h), most = Math.max(...tall); return Math.min(...tall) > most * 0.8 && Math.max(...letters.map(({ bottom }) => bottom)) - Math.min(...letters.map(({ bottom }) => bottom)) < most * 0.25; };
/** How many letters a word has: one for each that stands apart, and as many as it has room for where the photo runs some together. */
const lettersIn = (word, em) => word.letters.filter(({ h }) => h > em * 0.3).reduce((sum, { w }) => sum + (w < em * 0.95 ? 1 : Math.round(w / (em * 0.6))), 0);

/** Whether a line ends in the shape of a postcode: two short words of capitals and figures, all as tall as each other, the last of three. */
export function endsInPostcode({ words, em }) {
  if (words.length < 2) return false;
  const [first, last] = words.slice(-2), both = [...first.letters, ...last.letters];
  return both.length >= 4 && level(both) && lettersIn(last, em) === 3 && lettersIn(first, em) >= 2 && lettersIn(first, em) <= 4 && last.left - first.right < em * 0.75;
}

/** A picture of 30 squares by 12, each square with some of those round it in it, so that a letter a little out of its place is still the same one. */
function softened(cells) {
  return cells.map((_, at) => {
    const x = at % 30, y = (at - x) / 30;
    let sum = 0, all = 0;
    for (const [dx, dy, much] of [[0, 0, 4], [1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 1], [1, -1, 1], [-1, 1, 1], [-1, -1, 1]]) if (x + dx >= 0 && x + dx < 30 && y + dy >= 0 && y + dy < 12) { sum += much * cells[(y + dy) * 30 + x + dx]; all += much; }
    return sum / all;
  });
}

/** What "Dear" looks like in the faces letters are set in: 30 squares across and 12 down, each with how much of it is ink, from 0 to 9. By its shape alone "Your" is the same word. */
const DEAR = [
  '999997200000000000000000000000953347920000000000000000000000920000770000000000000000000000920000392005896100168972017387920000193058326600772377019854920000094093001921720029119400920000193293333840001369119200920000293297777740489769119200920000491290000002951029119200920001860193001823900049119200965568810058326802942489119200777774100005897100489627217200',
  '389766740000000000000000000000058000287100000000000000000000058000039500000000000000000000058000007800014300014420002122058000004920342760181282059488058000003921600392380074009402058000004923744572020285008200058000005914600000025275008200058000007804700001270075008200058000049303930022560075008200058000494000795460582386209200367656510000179710177246147510',
  '999974000000000000000000000000953369500000000000000000000000930005920000210000001000000001930000850027996000589840027288930000670085028401621492029844930000570381004700000083029500930000570583335800013383029100930000660587777600597793029100930001840570000003810083029100930005910391000005700183029100964579300087325403943793029100888762000026997200598463018100',
  '999873000000000000000000000000953469400000000000000000000000920004920000220000122100000000920000660028897101999940046378920000480085017501411491049844920000390370003700000182048100920000390585556800378993047000920000470575555503952283047000920000750470000006500083047000920005810291000106500193047000965688300068435704844893047000777751000015897301697362036000',
  '698567510000000000000000000000067001671000000000000000000000067000186000000000000000000000067000059100355100146510145155067000039304603700740650159569067000029418200931930470029225067000029438333840100580029100067000039349444420155580029100067000058149000001840380029100067000184029300024800470029100078101650006710533920680039100677755200001687401786276167620',
  '777750000000000000000000000000330043000000000000000000000000330005000021000000210000000021330004101656400036563000471566330002305100520010005000035402330002315000150000004000036000330002325222250014656000031000330003236555540054226000031000330005124000000140004000031000330015005000000230005000031000442361003400350150157200253220666520000477610047733500666650'
].map((cells) => softened([...cells].map(Number)));
const ALIKE = 0.62;

/** How alike two pictures of 360 squares are, from 1 for the same one down to 0. */
function alike(a, b) {
  const [ma, mb] = [a, b].map((all) => all.reduce((sum, one) => sum + one, 0) / all.length);
  let both = 0, own = 0, other = 0;
  for (let i = 0; i < a.length; i++) { both += (a[i] - ma) * (b[i] - mb); own += (a[i] - ma) ** 2; other += (b[i] - mb) ** 2; }
  return own && other ? both / Math.sqrt(own * other) : 0;
}

/** How like "Dear" the first word of a line looks in the `ink` of a picture `width` across, where somebody comes after it. */
export function dearness({ words, em }, ink, width, turned = 0) {
  if (words.length < 2) return 0;
  // the word as it stands in the picture, which may be a little turned: its own corners, and how far down each column of it is
  const [{ letters }] = words, x0 = Math.min(...letters.map((one) => one.x0)), x1 = Math.max(...letters.map((one) => one.x1)), lean = Math.tan(turned), down = ({ x0: a, x1: b }) => ((a + b) / 2 - x0) * lean;
  const y0 = Math.min(...letters.map((one) => one.y0 - down(one))), y1 = Math.max(...letters.map((one) => one.y1 - down(one))), w = x1 - x0, h = y1 - y0;
  if (w < h * 2.2 || w > h * 4.4 || h < em * 0.55 || h < 8) return 0;
  const cells = [];
  for (let j = 0; j < 12; j++) for (let i = 0; i < 30; i++) {
    let all = 0, on = 0;
    for (let b = 0.1; b < 1; b += 0.2) for (let a = 0.1; a < 1; a += 0.2) { const x = x0 + ((i + a) * w) / 30, y = y0 + ((j + b) * h) / 12 + (x - x0) * lean; all++; on += ink[Math.floor(y) * width + Math.floor(x)] ?? 0; }
    cells.push((9 * on) / all);
  }
  const seen = softened(cells);
  return Math.max(...DEAR.map((one) => alike(one, seen)));
}

/** Whether a line says what something is: two dots, one over the other, after a word ("Date:", "Our ref:"). */
const named = ({ words, em }) => words.some(({ letters }, at) => at < 4 && letters.some((dot, i) => dot.h < em * 0.24 && dot.w < em * 0.24 && letters.some((two, j) => j !== i && two.h < em * 0.24 && Math.abs(two.left - dot.left) < em * 0.08 && Math.abs(two.top - dot.top) > em * 0.2)));

/**
 * What to black out on a page of `lines` (linesIn), `like` saying of each how much it looks as if it began with "Dear" (dearness): { address, dear }, `address` the lines whoever it was sent to is on and `dear` what stands after that word, each
 * [{ left, right, top, bottom }] in the straight page; or null where it is no letter to somebody.
 */
export function whoseOf(lines, like = () => 0) {
  if (lines.length < 5) return null;
  const long = lines.filter(({ n }) => n >= 9), from = middle(long.map(({ left }) => left), 0.05), to = middle(long.map(({ right }) => right), 0.95), wide = to - from, first = lines[0].top, tall = lines.at(-1).bottom - first;
  const greets = lines.filter((line) => line.left < from + wide * 0.4 && line.right - line.left < wide * 0.75 && !named(line)).map((line) => ({ line, sure: like(line) })).sort((a, b) => b.sure - a.sure)[0], dear = greets?.sure > ALIKE ? greets.line : null;
  // lines straight under one another, as tall as each other and beginning together
  const under = (line) => lines.filter((one) => one !== line && one.bottom - line.bottom > line.em * 0.75 && one.bottom - line.bottom < line.em * 2.1 && Math.abs(one.left - line.left) < line.em * 0.8 && one.em / line.em > 0.78 && one.em / line.em < 1.28)
    .sort((a, b) => a.bottom - b.bottom)[0] ?? null;
  const below = new Map(lines.map((line) => [line, under(line)])), led = new Set([...below.values()].filter(Boolean)), blocks = [];
  for (const line of lines) {
    if (led.has(line)) continue;
    const chain = [];
    for (let one = line; one && !chain.includes(one); one = below.get(one)) chain.push(one);
    blocks.push(chain);
  }
  const candidates = [];
  for (const chain of blocks) {
    // cut where the space between lines grows, where a line is wide, and where one says what it is
    let run = [];
    const runs = [run], step = middle(chain.slice(1).map((one, i) => one.bottom - chain[i].bottom), 0.25);
    chain.forEach((line, i) => {
      const apart = i && line.bottom - chain[i - 1].bottom > step * 1.35;
      if (apart) runs.push(run = []);
      if (line.right - line.left > wide * 0.5 || named(line) || line === dear) { runs.push(run = []); return; }
      run.push(line);
    });
    for (const one of runs) {
      const code = one.findLastIndex((line, i) => i >= 2 && i < 9 && endsInPostcode(line)), block = code >= 0 ? one.slice(Math.max(0, code - 7), code + 1) : one;
      if (block.length < 3 || block.length > 8) continue;
      const left = middle(block.map((line) => line.left)), top = block[0].top;
      if (left > from + wide * 0.45 || top > first + tall * 0.5) continue;
      if (code < 0 && !(dear && dear.top > block.at(-1).top)) continue;
      candidates.push({ block, score: (code >= 0 ? 3 : 0) + (dear && dear.top > top ? 1.5 : 0) + (block.length >= 4 ? 0.5 : 0) + (top - first) / tall });
    }
  }
  const best = candidates.sort((a, b) => b.score - a.score)[0];
  if (!best && !dear) return null;
  const bar = ({ left, right, top, bottom, em }) => ({ left: left - em * 0.25, right: right + em * 0.25, top: Math.min(top, bottom - em * 0.8) - em * 0.12, bottom: bottom + em * 0.3 });
  return { address: (best?.block ?? []).map(bar), dear: dear ? [bar({ ...dear, left: dear.words[1].left })] : [] };
}

/** Where to black out a photo ({ data, width, height }): { address, dear }, each a list of bars of four corners, [[x, y], ...], in its own pixels; or null where it is no letter to somebody. */
export function whoseLetter(photo) {
  const { width, height } = photo, ink = inkOf(greyOf(photo), width, height), { lines, turned } = linesIn(marksIn(ink, photo.width, photo.height)), whose = whoseOf(lines, (line) => dearness(line, ink, photo.width, turned)), cos = Math.cos(turned), sin = Math.sin(turned);
  if (!whose) return null;
  const corners = ({ left, right, top, bottom }) => [[left, top], [right, top], [right, bottom], [left, bottom]].map(([u, v]) => [u * cos - v * sin, u * sin + v * cos]);
  return { address: whose.address.map(corners), dear: whose.dear.map(corners) };
}
