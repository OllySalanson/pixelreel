// Whose letter it is, found on the photo itself, on the visitor's own device: where the name and address of whoever it was sent to stand, and the name after "Dear", so that the
// black pen (pen.js) can go over them before anybody has to ask who sees them. The lines of print are found by their shapes (linesIn), each short one is read (reader.js), and
// whose it is, is told from the words and where they stand (whoseOf): an address ends in a postcode, a name begins with Mrs, and the two on a letter say the same. Nothing here touches the page.

/** How big a photo is made to be looked at: its longest side, in pixels. A line of print is then 12 or more of them tall. */
export const LOOKED_AT = 2000;

/** How light the paper is round each tile of this many pixels, and how much darker than it ink is, as a share of it. */
const TILE = 24, INK = 0.76;
/** How much of the light of the page two tiles off a tile may have and still be the page, in a shadow; and how many pixels of ink in a row are no letter's. */
const FADES = 0.5, RUNS_ON = 80;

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
  // the table it lies on is no paper: far darker than the page, and its grain would be taken for print. A hand's shadow on the page is as dark, but the page fades into it, and ends at the table
  const page = middle(paper, 0.7) * 0.6, on = Uint8Array.from(paper, (light) => (light > page ? 1 : 0)), ink = new Uint8Array(width * height), look = [...on.keys()].filter((i) => on[i]);
  while (look.length) {
    const i = look.pop(), x = i % across, y = Math.floor(i / across);
    for (const [tx, ty] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      const j = ty * across + tx;
      if (tx < 0 || ty < 0 || tx >= across || ty >= down || on[j] || paper[j] < 24) continue;
      let near = 0;   // the lightest of the page within two tiles of it: a tile half on the page and half off it is no fading
      for (let b = Math.max(0, ty - 2); b <= Math.min(down - 1, ty + 2); b++) for (let a = Math.max(0, tx - 2); a <= Math.min(across - 1, tx + 2); a++) if (on[b * across + a]) near = Math.max(near, paper[b * across + a]);
      if (paper[j] > near * FADES) { on[j] = 1; look.push(j); }
    }
  }
  for (let y = 0; y < height; y++) {
    const fy = Math.max(0, Math.min(down - 1, y / TILE - 0.5)), y0 = Math.floor(fy), y1 = Math.min(down - 1, y0 + 1), dy = fy - y0;
    for (let x = 0; x < width; x++) {
      const fx = Math.max(0, Math.min(across - 1, x / TILE - 0.5)), x0 = Math.floor(fx), x1 = Math.min(across - 1, x0 + 1), dx = fx - x0;
      const light = (paper[y0 * across + x0] * (1 - dx) + paper[y0 * across + x1] * dx) * (1 - dy) + (paper[y1 * across + x0] * (1 - dx) + paper[y1 * across + x1] * dx) * dy;
      if (on[Math.floor(y / TILE) * across + Math.floor(x / TILE)] && grey[y * width + x] < light * INK) ink[y * width + x] = 1;
    }
  }
  // a rule, or the crease where a page was folded, runs on and on, and makes one mark of itself and of every letter that touches it
  const ran = new Uint16Array(width);   // how long each column has run on
  for (let y = 0; y <= height; y++) for (let x = 0, run = 0; x <= width; x++) {
    const i = y * width + x;
    if (y < height && x < width && ink[i]) { run++; ran[x]++; continue; }
    if (run > RUNS_ON) ink.fill(0, i - run, i);
    run = 0;
    if (x === width) continue;
    if (ran[x] > RUNS_ON) for (let up = 1; up <= ran[x]; up++) ink[i - up * width] = 0;
    ran[x] = 0;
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
 * as wide as a row is tall, the first of them `from` in the straight page and each `step` further on. Straight along its own letters, as a page seen from one side has no two lines quite level.
 */
export function stripOf(line, grey, width, height, turned, slant = 0) {
  const all = line.words.flatMap(({ letters }) => letters), cap = line.em * 0.74, feet = all.filter(({ h }) => h > cap * 0.45).map(({ left, right, bottom }) => [(left + right) / 2, bottom]), leans = [];
  for (let i = 0; i < feet.length; i++) for (let j = i + 1; j < feet.length; j++) if (feet[j][0] - feet[i][0] > line.em * 2) leans.push((feet[j][1] - feet[i][1]) / (feet[j][0] - feet[i][0]));
  const lean = Math.max(-0.05, Math.min(0.05, middle(leans))), foot = middle(feet.map(([u, v]) => v - lean * u)), step = ((UP + DOWN) * cap) / ROWS, from = line.left - cap * 0.4;
  const across = Math.max(8, Math.min(900, Math.round((line.right - line.left + cap * 0.8) / step))), cells = new Uint8Array(across * ROWS), seen = new Float32Array(across * ROWS), cos = Math.cos(turned), sin = Math.sin(turned), much = Math.max(1, Math.min(4, Math.round(step)));
  for (let c = 0; c < across; c++) for (let r = 0; r < ROWS; r++) {
    let sum = 0;
    for (let a = 0; a < much; a++) for (let b = 0; b < much; b++) {
      const high = UP * cap - ((r + (b + 0.5) / much) / ROWS) * (UP + DOWN) * cap, u = from + (c + (a + 0.5) / much) * step + slant * (high - cap / 2), v = foot + lean * u - high;
      const x = Math.max(0, Math.min(width - 1.01, u * cos - v * sin - 0.5)), y = Math.max(0, Math.min(height - 1.01, u * sin + v * cos - 0.5)), i = Math.floor(x), j = Math.floor(y), dx = x - i, dy = y - j, at = j * width + i;
      sum += (grey[at] * (1 - dx) + grey[at + 1] * dx) * (1 - dy) + (grey[at + width] * (1 - dx) + grey[at + width + 1] * dx) * dy;
    }
    seen[c * ROWS + r] = sum / (much * much);
  }
  const sorted = Float32Array.from(seen).sort(), paper = sorted[Math.floor(sorted.length * 0.85)], ink = sorted[Math.floor(sorted.length * 0.02)];
  for (let i = 0; i < cells.length; i++) cells[i] = Math.max(0, Math.min(255, Math.round((255 * (paper - seen[i])) / Math.max(20, paper - ink))));
  return { width: across, cells, from, step };
}

/** The beginning of a line, as a line of its own: `much` letters' sizes of it, to the end of the word there. */
export function startOf(line, much) {
  const words = line.words.filter(({ left }) => left < line.left + line.em * much);
  return words.length < line.words.length ? { ...line, words, right: words.at(-1).right, n: Math.round((line.n * words.length) / line.words.length), long: true } : line;
}

/**
 * How far the letters of a page lean over, as a page seen from one side has them do, whichever way it is turned: how far to the right their heads are for each step up. Found from its longest
 * lines: put upright, their strokes stand over one another, and the columns between them are clear.
 */
export function slantOf(lines, grey, width, height, turned) {
  const long = [...lines].sort((a, b) => b.n - a.n).slice(0, 3).map((line) => startOf(line, 10)), clear = (slant) => long.reduce((sum, line) => {
    const { width: across, cells } = stripOf(line, grey, width, height, turned, slant);
    let last = 0, all = 0;
    for (let c = 0; c < across; c++) { let dark = 0; for (let r = 0; r < ROWS; r++) dark += cells[c * ROWS + r]; all += (dark - last) ** 2; last = dark; }
    return sum + all / across;
  }, 0);
  let best = 0, much = clear(0) * 1.08;   // it is upright, unless another way is plainly clearer
  for (const slant of [-0.1, 0.1, -0.2, 0.2, -0.3, 0.3, -0.4, 0.4]) { const its = clear(slant); if (its > much) { best = slant; much = its; } }
  return best;
}

/** What a letter or a figure is often read as, on a poor photo. */
const FIGURE = { O: '0', o: '0', Q: '0', D: '0', I: '1', l: '1', i: '1', Z: '2', z: '2', S: '5', s: '5', G: '6', B: '8', '|': '1' }, LETTER = { 0: 'O', 1: 'I', 2: 'Z', 5: 'S', 6: 'G', 8: 'B' };
const figure = (one = '') => /\d/.test(one) || one in FIGURE, capital = (one = '') => /[A-Z]/.test(one) || one in LETTER;

/** Whether `text` ends in a postcode, as it is read: "Harrowdene HD3 9LP", and HD3 9LP by itself. */
export function endsInCode(text) {
  if (/\b[A-Z]{2},? \d{5}(?:-\d{4})?[.,]?$/.test(text)) return true;   // and an American one: Cedar Falls, OH 44017
  const end = text.replace(/[.,;:]+$/, '').split(' ').filter(Boolean), last = end.at(-1) ?? '', whole = last.length >= 5 && last.length <= 7 ? last : last.length === 3 ? `${end.at(-2) ?? ''}${last}` : '';
  if (whole.length < 5 || whole.length > 7 || (whole.match(/[a-z]/g) ?? []).length > 1) return false;
  const [one, two, three] = whole.slice(-3), out = whole.slice(0, -3);
  if (!figure(one) || !capital(two) || !capital(three) || !(/[A-Z]/.test(two) || /[A-Z]/.test(three)) || !/[A-Z]/.test(out[0])) return false;
  return [1, 2].some((n) => out.length > n && figure(out[n]) && (n === 1 || capital(out[1])) && out.length <= n + 2 && (out.length === n + 1 || figure(out[n + 1]) || capital(out[n + 1]))) && /\d/.test(whole);
}

const TITLE = /^(?:m[rs]|mrs|mlss|miss|mx|messrs|dr|rev|revd|prof|professor|sir|dame|lady|lord|master|cllr)\b[.,]?(?:\s*(?:&|and)\s*(?:m[rs]|mrs|miss|dr)\b\.?)?\s+[a-z]/i;
/** Somebody who is not named: nothing to black out after "Dear", though the address under it is still theirs. */
const NOBODY = /^(?:sirs?|madam|sir ?(?:or|\/) ?madam|customers?|residents?|tenants?|(?:owners? ?(?:or|and|&|\/) ?)?occupiers?|home ?owners?|owners?|householders?|parents?|carers?|guardians?|colleagues?|members?|friends?|neighbours?|all|student|patient|account holder|bill payer|voter|elector|(?:registered |vehicle |pet )?(?:keeper|owner)|(?:valued|policy|card).?(?:customer|holder)|there|everyone)\b/i;
const TO_SOMEBODY = /^(?:the |to the |to |fao |c\/o |care of )?(?:(?:owners? ?(?:or|and|&|\/) ?)?occupiers?|home ?owners?|residents?|householders?|parents?|guardians?|carers?|legal|personal representative|executors?|estate|tenants?|bill payer)\b/i;
/** Words of an office, a shop or a place, and not of somebody's home. */
const OFFICE = /\b(?:council|office|offices|department|dept|centre|trust|hospital|bank|ltd|limited|plc|llp|services?|team|agency|authority|surgery|school|academy|college|university|association|society|group|insurance|solicitors|pensions?|energy|water|revenue|registry|court service|county court|magistrates|ministry|directorate|unit|clinic|practice|lettings|estates|parking|enforcement|recovery|collections|company|partnership|foundation|charity|church hall|village hall|town hall|civic|committee|pub|inn|restaurant|box \d+|freepost|tel|telephone|phone|fax|email|open|www)\b|www\.|@|\.(?:co|gov|org|com)\b/i;
/** A line that says what something is: "Our ref: 41/22", "Date". */
const NAMED = /^[a-z][a-z /'&.-]{1,28}:|^(?:our|your) ref|^ref\b|^date\b|^(?:account|customer|policy|reference|invoice|order|nhs|case) (?:no|number|ref)|^private\b|^confidential|^by (?:post|hand|email)/i;
const plain = (word) => word.replace(/['’]s\b/, '').toLowerCase().replace(/[^a-z]/g, '');
/** Whether two words are one, but for a letter read wrong in a longer one, or a mark at its end read as one more. */
const same = (a, b) => (a.length > 1 && a === b) || (Math.min(a.length, b.length) > 4 && Math.abs(a.length - b.length) === 1 && (a.startsWith(b) || b.startsWith(a))) || (a.length > 4 && a.length === b.length && [...a].filter((one, i) => one !== b[i]).length === 1);
const greets = (text) => /^.?(?:dear|bear|oear|deor|doar|dcar|dea[ctiv]|annwyl|hello|hi)\s+\S/i.test(text) && !/^dear[a-z]/i.test(text);
/** What a Scottish patient's number is called, "CHI Number: 0303501234", which reads as "Hi" and went black with every "Number" on the page (25 Dec 2026): never Chi Wong. */
const CHI_SAYS = /^chi (?:(?:number|no)\b[.,:;]*(?: |$|(?=\d))|(?=\W*\d))/i;
/** Small words that are a part of many a name: Mr ap Dafydd, Ms de la Cruz. */
const PART = /^(?:ap|ab|ferch|de|del|da|di|du|van|von|der|den|ten|ter|la|le|al|el|bin|binti|ibn|y)$/;
/** Whoever a line that greets them does, "Dear Mr ap Dafydd": to its end, or, where the letter goes straight on after it ("Dear Sam, your price is changing"), as far as the comma. */
function named({ text, long }) {
  const words = text.split(' ').slice(1);
  if (!long) return words.join(' ');
  const end = words.findIndex((word, i) => /[,:!;]$/.test(word) || (/\.$/.test(word) && word.length > 4) || (/^[a-z]/.test(words[i + 1] ?? 'a') && !PART.test(words[i + 1]) && words[i + 1] !== 'and'));
  return words.slice(0, Math.min(6, end < 0 ? words.length : end + 1)).join(' ');
}
/** The first line of an address with no name over it: 9 Harbour View, Flat 3, Unit 4. A day of the month is none. */
const HOUSE = /^(?:(?:flat|unit|apt|apartment|room) ?\d|\d{1,4} ?[a-z]?,? +(?!(?:january|february|march|april|may|june|july|august|september|october|november|december|days?|months?|years?)\b)[a-z]{2})/i;
/** Where people are asked to, which is nobody's home: only as the last word, as many a home is in Church Lane. */
const PLACE = /\b(?:church|chapel|cathedral|hall|hotel|club|theatre|museum|library|inn|cafe|restaurant|station)$/i;
const ROAD = /\b(?:road|street|lane|avenue|close|drive|way|crescent|gardens|terrace|place|court|grove|house|square|row|mews|walk|parade|lodge|cottage|farm|buildings?|floor|park|estate)$/i;
/** A line of an address with its road taken out, where a school or a bank gave that its name: 14 Bank Street, Leamford is no bank. */
const roadless = (text) => text.replace(/\b(\d{1,4} ?[a-z]?,? +)(?:[\w'.-]+ ){1,2}(?:road|street|lane|avenue|close|drive|way|crescent|gardens|terrace|place|court|grove|square|row|mews|walk|hill|rise)\b/gi, '$1');
/** A sum, a year or a time of day, which no line of an address has. */
const SUM_OR_DAY = /[£€$]|\b(?:19|20)\d\d\b|\d[.:]\d\d(?!\d)|\d ?[ap]m\b/i;
/** A house by its number, and never how many or when: "14 Mill Lane", not "8 nights" or "9 am". */
const HOME = /^(?:(?:[Ff]lat|[Uu]nit|[Aa]p(?:ar)?t(?:ment)?) ?\d|\d{1,4} ?[A-Za-z]?,? +(?!(?:[AaPp][Mm]|[Nn]oon|[Mm]idnight|[Hh](?:ou)?rs?|[Mm]in(?:ute)?s?|[Ww]eeks?|[Nn]ights?|[Tt]ablets?|[Tt]imes)\b)[A-Z])/;
/** A line that may be the village or the town under it. */
const TOWN = /^[A-Z][\w'.-]*(?:,? (?:and|by|in|le|next|of|on|the|under|upon|with|[A-Z&][\w'.-]*))*,?$/;
/**
 * How many lines of `block`, a name that page one of the letter gave and the short lines under it, are their name and address: none without a house under the name. "Amount due £142.60, Pay by 19 January"
 * and "Tuesday 12 January, 8.30am, Ward 12" stand there too, and went black (25 Dec 2026).
 */
function homeUnder(block) {
  let at = 1;
  while (at < 4 && at < block.length && !/\d/.test(block[at].text)) at++;   // "The Old Rectory" over "3 Church Lane"
  const house = (line) => Boolean(line) && HOUSE.test(line.text) && HOME.test(line.text) && !SUM_OR_DAY.test(line.text);
  if (!house(block[at])) return 0;
  while (house(block[at])) at++;   // "Flat 2" over "14 Mill Lane"
  for (const most = at + 3; at < Math.min(most, block.length) && TOWN.test(block[at].text) && !/\d/.test(block[at].text);) at++;
  return at;
}

/** A line that is somebody's name, by itself: two to four words with no figure in them, no office's and no road's. */
const isName = (text) => TITLE.test(text) || (/^[A-Z][\w'.-]*(?: (?:and )?[A-Z&][\w'.-]*){1,4}$/.test(text) && !/\d/.test(text) && !OFFICE.test(text) && !ROAD.test(text) && !/^(?:the|our|your|this|all|how|what|when|why|dear|yours|thank|total|please)\b/i.test(text));

/** What a number may be and be nobody's own: a charity's, a form's, the one to ring. */
const NOT_THEIRS = `charity|company|firm|vat|(?:tele|free|text)?phones?|tel|fax|mobile|text|call|ring|dial|contact|helpline|enquir(?:y|ies)|minicom|relay|ext|extension|pages?|form|room|registered|england|wales|scotland|version|item|model|part|product|question|line|bus|route|platform|flight|section|schedule|total|large|whole|same|other|office|services?|care|quer(?:y|ies)|desk|emergency|hours|team|duty|nurse(?:['’]?s)?|worker(?:['’]?s)?|officer(?:['’]?s)?|bailiff(?:['’]?s)?|surgery|short|direct|the|an?|this|that|there|is|are|has|have|what|which|by|on|in|for|to|at|of|or|from|with`;
/**
 * What says that a number after it is somebody's own: "Account", "Sort code", "Vehicle", "Date of birth", and whatever ends in number, no, or reference ("Supporter no.", "Council's reference") and
 * is none of those. `[il1]`: a capital I is read as an l.
 */
export const OWN = new RegExp(`^(?:[a-z]+ ?\\/ ?)?(?:(?:your|our|my|patient['’]?s?|please|electricity|gas|water) )*(?:(?:account|acc(?:oun)?t|customer|client|policy|membership|member|patient|hospital|nhs|chi|national [il1]nsurance|ni|card|pupil|student|staff|payroll|employee|c[il1]aim|claimant|licen[cs]e|driver|passport|booking|billing|bill|[il1]nvoice|order|case|tenancy|rent|tax ?payer|unique tax(?:payer)?|council tax|supply|meter|penalty charge(?: notice)?|penalty|pcn|notice|ticket|payment|pension|plan|agreement|contract|loan|mortgage|(?:savings|current)(?= account\\b)) ?(?:account\\b ?)?(?:ref(?:erence)? (?:numbers?|no)|numbers?|no|ref(?:erence)?|id|code)?|h ?(?:&|and) ?c (?:numbers?|no)|mprn|mpan|utr|crn|urn|quot(?:e|ing)|ref(?:erence)?(?: (?:number|no|code))?|cyf|number|sort code|vehicle(?: (?:registration|reg))?(?: (?:mark|number|no))?|registration(?: (?:mark|number|no))?|reg(?: (?:number|no))?|date of birth|d\\.?o\\.?b|born|(?:(?!(?:${NOT_THEIRS})\\b)[a-z][a-z'’]* ){1,3}(?:numbers?|no|ref(?:erence)?))\\b(?: (?:is|was))?[ .,:;#-]*`, 'i');
const BORN = /birth|d\.?o\.?b\.?$|born/i, WHEEL = /vehicle|reg/i, COUNTED = /num|no\b|ref|cyf|code|id\b|utr|urn|crn|mp[ra]n|quot/i;
/** What may be shaped like a number to ring and is somebody's own all the same, where it is called so itself: not "Customer service number". */
const SURELY = /^(?:[a-z]+ ?\/ ?)?(?:(?:your|our|my|please|patient['’]?s?) )*(?:(?:nhs|chi|account|acc(?:oun)?t|customer|client|card|policy|membership|member|patient|council tax account) ?(?:account )?(?:numbers?|no|ref(?:erence)?|id)|utr)\b|^your number\b/i;
/** A Scottish patient's number after "CHI", which begins with the day they were born, 0303501234, and so as a number to ring does, which has a figure more. */
const isChi = (said, bare) => /\bchi\b/i.test(said) && /^(?:0[1-9]|[12]\d|3[01])(?:0[1-9]|1[0-2])\d{6}$/.test(bare);
/** And what a patient's number is called in Northern Ireland: ten figures, the first a 3. */
const H_AND_C = /\bh ?(?:&|and) ?c\b/i;
const MONTH = /^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?$/i;
/** A part of a number: digits, and letters in with them, or a few capitals by themselves, as at either end of a National Insurance number. */
const FIGURES = /^[#(]?(?:(?=[A-Za-z/.-]*\d)[A-Za-z\d]+(?:[/.-][A-Za-z\d]+)*|[A-Z]{1,4})[/-]?[),.;:]?$/;
/** What is made of figures and is nobody's number: a date however it is written, a year or a tax year, an amount (its £ is read as a letter now and then), the hours a line is open. */
const DAY = '(?:0?[1-9]|[12]\\d|3[01])', NTH = '(?:0?[1-9]|1[0-2])', WHOLE = '(?:19|20)\\d\\d', NAMES = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*';
const DATE = new RegExp(`^(?:${DAY}([ /.-])${NTH}\\1(?:${WHOLE}|\\d\\d)$|${DAY}(?:st|nd|rd|th)?[ /.-]?${NAMES}|${WHOLE}[/.-]${NTH}[/.-]${DAY}$)`, 'i'), YEAR = /^(?:19|20)\d\d(?:[/-](?:19|20)?\d\d)?$/, AMOUNT = /^[A-Z]?\d+(?:\.\d{3})*\.\d\d?[a-z]{0,2}$/i, HOURS = /^(?:(?:(?:[01]?\d|2[0-4])[.]?[0-5]\d|\d{1,2}(?:[.]\d\d)?(?:am|pm))(?:-(?=.)|$)){1,2}$/i;
/**
 * Whether a line is a day or a time and nothing else, "Monday 14 June 2027", "10.40am", and so no part of the address it stands in, but what the letter is about (25 Dec 2026). Never one with another
 * word in it (4.12 Skyline Tower), nor 5 April by itself, which may be on Marina Way, nor a day long gone, which is one somebody was born.
 */
const WEEK = '(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)', SOON = '20[2-9]\\d', MONTHS = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const TIMED = new RegExp(`^(?:every|on|at|from|to|until|and|noon|midday|${WEEK}(?:days?)?|${MONTHS}|${DAY}(?:st|nd|rd|th)?|${SOON}|${DAY}[/.]${NTH}[/.](?:20)?[23]\\d|(?:[01]?\\d|2[0-4])(?:[.:][0-5]\\d)?(?:[ap]\\.?m)?|[ap]\\.?m)\\.?$`, 'i');
const A_DAY = new RegExp(`\\b\\d\\d?\\D+${SOON}\\b|\\d[/.]\\d\\d?[/.]\\d\\d\\b|\\d[.:]\\d\\d\\b|\\d ?[ap]\\.?m\\b|days?\\b|\\b${WEEK}\\b.*\\d`, 'i'), isWhen = (text) => A_DAY.test(text) && /^[a-z\d]/i.test(text) && text.split(/[ ,-]+/).every((word) => !word || TIMED.test(word));
/** A day by itself, of a year or more before last: the birthday under a child's name, and no day to come. */
const longAgo = (text) => { const [, year] = /^\d\d?(?:st|nd|rd|th)?[ ,/.-]+(?:\d\d?|[a-z]{3,9})[ ,/.-]+((?:19|20)?\d\d)$/i.exec(text) ?? [], now = new Date().getFullYear(); return Boolean(year) && Number(year) + (year.length > 2 ? 0 : Number(year) > now % 100 + 1 ? 1900 : 2000) < now - 1; };
/** The day somebody was born, wherever it is said on a line, and a long number straight after it, as on a label from a hospital: "Mrs Delyth Prosser DOB 03/03/1950 (441 209 8877)". */
const WAS_BORN = new RegExp(`(?:^|[ (])(?:d\\.?o\\.?b\\b\\.?|date of birth)[ .,:;#-]*(${DAY}(?:( ?[/.-] ?)${NTH}\\2|(?:st|nd|rd|th)?[ -]${MONTHS},?[ -])(?:${WHOLE}|\\d\\d)(?!\\d))(?! (?:to|or|until) | ?[-–] ?\\d\\d?[/.])(?:([ ,/(-]{1,4})(\\d{9,12}|\\d{3}([ -])\\d{3}\\5\\d{4}|\\d{6} \\d{4})(?![\\d/.:-]*\\d))?`, 'gi');
/** What is theirs because it says "your" right before it: a mobile number, and an IBAN. */
const YOURS = [/^your mobile(?: phone)?(?: (?:number|no))?(?: is)?[ .,:;-]*((?:\+?44 ?(?:\(0\))? ?|0)7(?: ?\d){9})(?! ?\d)/i, /\byour iban(?: (?:number|no))?(?: is)?[ .,:;-]*([A-Z]{2}\d\d(?: ?[A-Z\d]{4}){3,7}(?: ?[A-Z\d]{1,3})?)(?![A-Z\d])/i];
/**
 * What asks for money on a page: one with any of it has the firm's sort code on it, wherever that stands. "You pay by Direct Debit" and "We will pay you by bank transfer" ask for none, and left the reader's own
 * sort code bare (25 Dec 2026), so a line that says one of those, and no "if", is looked at without it.
 */
const ASKS = /how (?:to|you(?: can)?) pay|ways to pay|\bto pay\b|\bpay(?:ing)? (?:us|by|to|into|online|now|it|this|the|£)|please (?:now )?(?:pay|send|transfer|make|return|use)|\bdue\b|\bow(?:e|es|ed|ing)\b|arrears|outstanding|overdue|overpa|unpaid|cheque|invoice|\bbills?\b|payable|\bre(?:pay|mit)|\bsend (?:us|£|it to)|payments? to\b|one-off|standing order|\brent\b|deposit|\bdebt|\bfailed|\bour (?:own )?(?:bank|account)/i;
const ASKS_NOT = /\bwe(?:['’]ll| will| shall)? pay\b|\byou(?: now| already| currently)? pay by (?:monthly )?direct debit|\bfor paying by direct debit/gi, IF = /\b(?:if|unless|when|until|before)\b/i;
const asksFor = (text) => ASKS.test(IF.test(text) ? text : text.replace(ASKS_NOT, ''));
/**
 * What says plainly, over a sort code, that it is the reader's: "Your bank details", "The account you gave us", "We will pay £20 into your account", "Your Direct Debit", "We will take it from", "We pay you by BACS". Not
 * "Money can be sent from your bank account", nor "It has not been paid into your account". Anything less sure is left bare, as a bar over a firm's hides where to pay it.
 */
const YOUR_BANK = 'your (?:own )?(?:bank|building society)(?: account)?', WE = "we(?:['’](?:ll|ve|re)| will| have| are)?";
const SAYS = new RegExp(`^(?:(?:the |this is |these are )?${YOUR_BANK}(?: details)?(?: (?:are|is|we (?:have|hold)(?: for you)?))*|(?:the |this is the )?(?:bank )?(?:account|details)(?: details)? (?:that )?(?:you (?:gave|told) us(?: about)?|we (?:have|hold) for you)(?: (?:are|is))?|your (?:new |monthly )?direct debit(?: details| instruction)?`
  + `|(?:.* )?(?:${WE} (?:pay|paid|paying|send|sent|sending|transfer(?:red)?|refund(?:ed)?)\\b.*|(?:will be|has been|have been|was|is|are|were) (?:paid|sent|transferred|refunded)) (?:into your (?:own )?(?:(?:bank|building society) )?account|to your (?:bank|building society) account)(?: (?:(?:on|by) [\\w ]+|from (?:\\d|now|today|next)[\\w ]*))?`
  + `|(?:.* )?we(?:['’]ll| will)? (?:take|collect)\\b.*\\bfrom(?: ${YOUR_BANK}| (?:your|this) account)?|(?:how |where |the account )?we(?:['’]ll| will)? pay (?:you|your (?:\\w+ )?(?:pension|refund|benefits?|wages|money|salary))(?: by (?:bacs|bank transfer))?(?: (?:in)?to)?|(?:the |this is the )account we(?:['’]ll| will)? pay (?:you )?into)[.:]?$`, 'i');
const NOT_SO = /\b(?:if|unless|when|until|before|not|never|cannot|please|mistake|error|wrong|too much|back|return)\b|n['’]t\b/i;
/** What else is said of an account between that and its sort code; and what stands before the name it is in. */
const HELD_BY = /^(?:(?:account|a\/c) (?:name|holder)|name on (?:the )?account)(?: name)?[ :.-]*/i, OF_IT = /^(?:bank )?account\b|^(?:bank|building society|branch)(?: name)?:|\bbank(?: plc)?$/i;
/** An email address at a post that anybody may have, and what stands before one on its line. */
const EMAIL = /^([\w.+'-]+)@(?:g(?:oogle)?mail|hotmail|outlook|live|msn|yahoo|ymail|icloud|me|aol|btinternet|virginmedia|talktalk|ntlworld|protonmail)\.(?:com|net|co\.uk|[a-z]{2})[.,;)]*$/i, MAIL = /\be-?mail(?: address:?|:) $/i;
/** Each of the people in a name: their title, their first name or its letter, and their last. */
const peopleIn = (text) => text.split(/,|\d/)[0].split(/ (?:&|and) /i).map((one) => { const words = one.split(/[ .]+/).map(plain).filter(Boolean), title = /^(?:m(?:r|rs|s|x|iss)|dr|prof(?:essor)?|revd?|sir|dame|lady|lord|master|cllr)$/.test(words[0] ?? '') ? words.shift() : ''; return { title, first: words.length > 1 ? words[0] : '', last: words.at(-1) ?? '' }; }).filter(({ last }) => last.length > 1);
/** A line that says how a firm is to be paid: the sort code and account beside that are the firm's, and whoever pays needs them. */
const PAID = /transfer|cheque|how (?:to|you(?: can)?) pay|ways to pay|\bpay(?:ing)? (?:us|by|to|into|online)\b|payable|\bbank:|by phone:|online:/i;
/**
 * And what asks for money just over a sort code: "Our bank details are:", "Make payment to:", "Deposit of £600 to book the work". One letter in twenty that gives a firm's had the bar over it, and whoever
 * was to pay could not see where (25 Dec 2026). Only straight over it, or over the name of whoever is paid, as a letter about somebody's benefits may say what they owe elsewhere; and never of what is the reader's (THEIR_BANK).
 */
const ASKED = /\bmy (?:bank|account) details (?:are|have)\b|\b(?:pay|send|transfer|payment|money|£[\d.,]+|it) (?:it )?(?:in)?to our (?:[a-z]+ )?(?:bank|account)\b|\bour (?:new )?(?:bank|account|bacs) (?:account )?details\b|^(?:or |please )?pay(?: £[\d.,]+ to| to)?:$|^(?:please )?(?:make|send) (?:a |the |your )?payments? (?:to|by)\b|\bdeposit (?:of £[\d.,]+ )?(?:to (?:book|secure|hold|confirm|reserve)|(?:is )?(?:needed|required))\b|\bto pay by\b|\bways you can pay\b|\bplease settle\b|\bplease pay (?:£[\d.,]+ (?:by|within|to)\b|us\b|within|by\b)|^payable to\b/i;
const THEIR_BANK = /\byour (?:own )?(?:bank|building society|account|direct debit|refund|pension|benefits?|wages)\b|\bwe(?:['’]ll| will| have| are)? (?:pay|paid|owe|send|sent|refund|transfer)|\byou (?:gave|told|asked) us\b|\b(?:pay|owe|refund) you\b|\bdirect debit\b|\bwe(?:['’]ll| will)? (?:take|collect)\b|^(?:account|a\/c) holder\b|\breturn(?:ed)?\b|\bback\b|\bfrom:?$/i;

/** What rings here, more than one of them, or from abroad; and `text`, as it is written, in America, or a short one to text. */
const ringsHere = (bare) => /^(?:1800[12])?(?:0[1-9]\d{8,9}|0[58]00\d{4,6})+$|^00[1-9]\d{8,}$|^44\d{9,10}$/.test(bare);
const rings = (text, bare) => ringsHere(bare) || /^(?:1[ .-])?\(?[2-9]\d{2}\)?[ .-]\d{3}[ .-]\d{4}$/.test(text) || /^[678]\d{4}$/.test(bare);

/** What may have the number to ring about it after it, in a list of them: "Rent account:", and never "Your account:". */
const A_LINE = /\w account:?[ .]*$/i, OUR_OWN = /^[ (]*(?:your|our|my|bank) account|(?:electricity|gas|water) account/i;
const toRing = (said, its) => A_LINE.test(said) && !OUR_OWN.test(said) && its.split(/(?=[ ,(/])/).some((_, i, all) => ringsHere(all.slice(0, i + 1).join('').replace(/\D/g, '')));

/**
 * How many letters of `text` are somebody's own number, where `said` is what stands before it and says so (OWN); nought where it is an amount, a date, a phone number or no number. With nothing to
 * say so it is a long one that stands alone, as on a slip for the bank, or a National Insurance number.
 */
export function ownNumber(text, said = '') {
  const all = text.split(' '), birth = BORN.test(said.replace(/[ .,:;#-]+$/, '')), words = [];
  for (const word of all) {
    if (birth ? !(/^\d/.test(word) || word === '/' || MONTH.test(word)) : !FIGURES.test(word) || (!/\d/.test(word) && /[).,;:]$/.test(words.at(-1) ?? ''))) break;
    words.push(word);
  }
  const its = words.join(' '), bare = its.replace(/[^A-Za-z\d]/g, ''), digits = bare.replace(/\D/g, '').length, short = words.map((word) => word.replace(/^[#(]|[),.;:]$/g, ''));
  if (birth) return digits >= 4 ? its.length : 0;
  if (isChi(said, bare)) return its.length;
  if (H_AND_C.test(said) && /^3\d{9}$/.test(bare)) return its.length;
  if (/sort/i.test(said)) return /^\d\d([ -]?)\d\d\1\d\d(?!\d)/.test(its) ? its.length : 0;
  if (DATE.test(its) || short.some((word) => DATE.test(word) || AMOUNT.test(word)) || short.every((word) => YEAR.test(word)) || short.every((word) => HOURS.test(word))) return 0;
  // "Council Tax account: 0345 734 5345 (8am-6pm)", "Rent account: 01632 441209/441210": to ring about it
  if ((/:[ .]*$/.test(said) || its[0] === '(') && toRing(said, its)) return 0;
  if (/^[A-Z]{2}\d{6}[A-D]$/i.test(bare)) return its.length;
  if (!said) return digits >= 9 && digits === bare.length && !/^0[1-9]/.test(bare) && !rings(its, bare) && !/^1?[2-9]\d{9}$/.test(bare) && words.length === all.length && short.some((word) => word.replace(/\D/g, '').length > 2) ? its.length : 0;
  if (WHEEL.test(said) && /^(?=.*\d)(?=.*[A-Z])[A-Z\d]{5,7}$/i.test(bare)) return its.length;
  return digits >= (COUNTED.test(said) ? 4 : 6) && (!rings(its, bare) || SURELY.test(said)) ? its.length : 0;
}

/**
 * What to black out on a page of `lines` (linesIn), each with its `text`, and `at`, where each of its letters is: the bars, { left, right, top, bottom } in the straight page,
 * as { address, dear, numbers }, or null where it is no letter to somebody; and in `to`, what says whose it is, for its other pages: given the `to` of another page of the letter, it is
 * to them, whatever it says itself.
 */
export function whoseOf(lines, to = null) {
  const all = lines.filter(({ text }) => text), read = all.filter(({ long }) => !long), dears = all.filter(({ text }) => greets(text)), called = new Set(to?.called);
  // "CHI Number" is no greeting, and its number is theirs; the page is a letter to somebody by it all the same
  const chis = dears.filter(({ text, long }) => CHI_SAYS.test(text) && (!long || /^.{4}[A-Z]/.test(text))).map((line) => ({ line, who: `chi ${named(line)}`.replace(CHI_SAYS, '') }));
  const dear = dears.filter(({ text }) => !CHI_SAYS.test(text)).map((line) => {
    const who = named(line), of = NOBODY.test(who) ? / of (?=\S)/.exec(who) : null, from = line.text.indexOf(who) + (of ? of.index + 4 : 0), to = line.text.indexOf(who) + who.length, { at = [] } = line;
    const wide = (line.right - line.left) / line.text.length, many = (n) => line.text.slice(0, n).replace(/ /g, '').length;
    return { line, who: line.text.slice(from, to), left: at[many(from)] ?? line.left + wide * from, right: to < line.text.length ? (at[many(to)] ?? line.left + wide * to) - line.em * 0.3 : line.right };
  }).filter(({ line, who }) => !NOBODY.test(who) && (!line.long || /^[A-Z]/.test(who)));   // "Hello and welcome to our newsletter" is to nobody
  // the last word of a name with a title, and every word of one without: "Dear Mrs Pemberton", "Dear Dilys"
  for (const { who } of [...dear, ...chis]) {
    const each = who.replace(/[.,!:]+$/, '').split(/ (?:&|and) /), titled = each.filter((one) => TITLE.test(one));
    for (const one of titled.length ? titled.map((all) => all.split(' ').at(-1)) : each) for (const word of one.match(/[A-Z][\w'-]+/g) ?? []) called.add(plain(word));
  }
  // its "No" was taken for a name, and found an address whose name could not be read, under "Patient No: 441209": it finds that still, and is nobody's name wherever else it stands
  const labels = chis.flatMap(({ line }) => /^.{4}(N(?:umber|o))\b/.exec(line.text)?.[1].toLowerCase() ?? []).filter((one) => !called.has(one));
  for (const one of labels) called.add(one);
  /** The line straight over `line`, as tall as it, that begins where it does, or has its middle over its middle. */
  const over = (line) => read.filter((one) => { const up = line.bottom - one.bottom; return one !== line && up > line.em * 0.7 && up < line.em * 2.2 && (Math.abs(one.left - line.left) < line.em * 0.9 || Math.abs(one.left + one.right - line.left - line.right) < line.em) && one.em / line.em > 0.66 && one.em / line.em < 1.5; }).sort((a, b) => b.bottom - a.bottom)[0] ?? null;
  const theirs = (block) => block.some(({ text }) => text.split(' ').some((word) => /[A-Z]/.test(word) && [...called].some((one) => same(one, plain(word)))));
  const taken = new Set([...dear, ...chis.filter(({ who }) => who)].map(({ line }) => line)), address = [];
  const take = (block) => { for (const line of block) if (!taken.has(line)) { taken.add(line); if (!isWhen(line.text) || longAgo(line.text)) address.push(line); } };
  const maybe = [], lanes = [], foot = Math.max(0, ...read.map(({ bottom }) => bottom));
  for (const end of read) {
    const lane = OFFICE.test(end.text), found = lane ? (own) => lanes.push(own) : take;
    if (!endsInCode(end.text) || (lane && OFFICE.test(roadless(end.text)))) continue;
    // all of it on one line: Ms P Raman, 8 Tannery Row, Nettlebridge NB2 9HD
    if (/,.*\d/.test(end.text) && (TITLE.test(end.text) || TO_SOMEBODY.test(end.text) || theirs([{ text: end.text.split(',')[0] }]))) { found([end]); continue; }
    const block = [end];
    let step = 0;
    for (let up = over(end); up && block.length < 9; up = over(up)) {
      const by = block[0].bottom - up.bottom;
      if ((step && by > step * 1.4) || greets(up.text) || endsInCode(up.text) || up.right - up.left > up.em * 24) break;
      step ||= by;
      block.unshift(up);
    }
    // it begins with the name: what stands over that is a reference, or "Private and confidential"
    const name = block.findIndex((line) => TITLE.test(line.text) || TO_SOMEBODY.test(line.text) || theirs([line])), first = name >= 0 ? name : block.findIndex(({ text }) => !NAMED.test(text) && (!/\d/.test(text) || HOUSE.test(text)));
    const own = first >= 0 ? block.slice(first) : block, top = own.find(({ text }) => !HOUSE.test(text)) ?? own[0];
    if (own.length < 2 || (to && own.some(({ text }) => SUM_OR_DAY.test(text)))) continue;
    if (name >= 0) found(own);
    else if (!lane && first >= 0 && own[0].bottom < foot / 2 && isName(top.text) && !own.some(({ text }) => OFFICE.test(text) || PLACE.test(text))) maybe.push(own);
  }
  // no postcode, or one that could not be read: a name with its title, and the short lines under it
  if (!address.length) for (const top of read) {
    if (!(TITLE.test(top.text) || (isName(top.text) && theirs([top]))) || greets(top.text) || top.right - top.left > top.em * 20) continue;
    const block = [top];
    for (let on = top; block.length < 8;) {
      let next = read.find((one) => over(one) === on && !greets(one.text) && !NAMED.test(one.text) && one.right - one.left < one.em * 20);
      // or what is left of one, where a crease goes through it: as wide as the one over it, and as far under it as that is under its own
      const torn = next ? ((next.sure ?? SURE) < SURE ? next : null) : HOUSE.test(on.text) ? lines.find((one) => one.bottom - on.bottom > on.em * 0.7 && one.bottom - on.bottom < on.em * 2.2 && Math.min(one.right, on.right) - Math.max(one.left, on.left) > on.em && one.right - one.left < on.em * 20 && !greets(one.text ?? '') && !NAMED.test(one.text ?? '')) : null;
      if (torn && on !== top) {
        const step = on.bottom - block.at(-2).bottom;
        taken.add(torn);
        next = { ...on, top: on.top + step, bottom: on.bottom + step, left: Math.min(torn.left, on.left), right: Math.max(torn.right, on.right) };
      }
      if (!next || (block.length > 1 && next.bottom - on.bottom > (on.bottom - block[0].bottom) / (block.length - 1) * 1.4)) break;
      block.push(on = next);
    }
    const home = to ? homeUnder(block) : block.length >= 3 && (theirs([top]) || dears.length || HOUSE.test(block[1].text)) ? block.length : 0;
    if (home) { take(block.slice(0, home)); break; }
  }
  // and only where nothing says whose any of it is, somebody's name over a postcode, high on the page: a piano teacher's own stood over their bill to somebody else (24 Dec 2026)
  if (!address.length && !to) for (const own of maybe) take(own);
  // and one whose last line is "14 Bank Street, Leamford LF2 1AA", which is no bank: by a title, or the name after "Dear", where whoever sent it stands over it, and nothing of an office's right by it
  const sentTo = ([top, ...more]) => {
    const end = more.at(-1) ?? top, near = (line) => line !== top && line !== end && !more.includes(line) && line.bottom > top.bottom - top.em * 2.6 && line.bottom < end.bottom + end.em * 2.6 && line.left < end.right + end.em && line.right > top.left - top.em;
    return (dear.length ? theirs([{ text: top.text.split(',')[0] }]) : TITLE.test(top.text) && !/^(?:dr|prof|rev)/i.test(top.text)) && !over(top) && top.bottom < foot / 2 && !dears.some(({ bottom }) => bottom < top.bottom)
      && more.slice(0, -1).every(({ text }) => !OFFICE.test(roadless(text))) && read.some(({ text, bottom }) => bottom < top.bottom - top.em * 0.7 && (OFFICE.test(text) || endsInCode(text))) && !read.some((line) => near(line) && OFFICE.test(line.text));
  };
  for (const one of labels) called.delete(one);
  const laned = !address.length && !to && lanes.length === 1 && sentTo(lanes[0]);
  if (laned) take(lanes[0]);
  if (!address.length && !dear.length && !chis.length && !to) return null;
  // and the same name again wherever else a short line has it: on a slip to send back, over a table
  for (const { text } of address) if (TITLE.test(text)) called.add(plain(text.split(' ').at(-1)));
  const again = read.filter((line) => !taken.has(line)).flatMap((line) => {
    const words = line.text.split(' '), last = words.findLastIndex((word) => /[A-Z]/.test(word) && [...called].some((one) => same(one, plain(word))));
    if (last < 0) return [];
    let first = last;
    while (first > 0 && last - first < 4 && (/^[A-Z][\w.'-]*$|^(?:&|and)$/.test(words[first - 1]) || PART.test(words[first - 1]))) first--;
    const count = (n) => words.slice(0, n).join('').length, { at = [] } = line;
    return [{ ...line, left: first ? at[count(first)] ?? line.left : line.left, right: last < words.length - 1 ? at[count(last + 1)] - line.em * 0.4 || line.right : line.right }];
  });
  // and the numbers that are theirs: after what says so, on its line, beside it or under it; or with nothing to say so, a long one by itself
  const numbers = [], known = new Set(to?.known), done = new Map(), bare = (text) => text.toLowerCase().replace(/[^a-z\d]/g, ''), homes = [...(to?.homes ?? []), ...address.map(({ text }) => bare(HOUSE.test(text) ? text : '')).filter((home) => home.length > 7)];
  const part = (line, from, to) => {
    const wide = (line.right - line.left) / line.text.length, many = (n) => line.text.slice(0, n).replace(/ /g, '').length, { at = [] } = line, had = done.get(line) ?? [];
    if (had.some(([a, b]) => a < to && b > from)) return;
    done.set(line, [...had, [from, to]]);
    numbers.push({ ...line, left: from ? at[many(from)] ?? line.left + wide * from : line.left, right: to < line.text.length ? (at[many(to)] ?? line.left + wide * to) - line.em * 0.3 : line.right });
    const its = bare(line.text.slice(from, to));
    if (its.length > 5 && /\d{4}/.test(its)) known.add(its);
  };
  const names = [...(to?.names ?? []), ...[...address.map(({ text }) => text).filter((text) => TITLE.test(text) || isName(text.split(',')[0])), ...dear.map(({ who }) => who)].flatMap(peopleIn)];
  /** Whether an account is in their name, by their first name, or its letter and their title: Mrs S Jones for Mrs Sarah Jones, and neither Mr D Jones, nor S Jones, nor Mrs Jones, nor Jones Vets. */
  const isThem = (text) => peopleIn(text).some(({ title, first, last }) => { const its = names.filter((one) => same(one.last, last)); return its.some((one) => (first.length > 2 && one.first === first) || (title && one.title === title && first && one.first[0] === first[0] && (first.length < 2 || one.first.length < 2))); });
  const codes = all.filter(({ text }) => /sort code/i.test(text)), asks = all.some(({ text }) => asksFor(text)), level = (one, line) => one !== line && Math.abs(one.bottom - line.bottom) < line.em * 0.7;
  /** Whether a sort code is surely theirs (SAYS): by what is over it, within four lines, with nothing between but more of the account; and by the name on it. */
  const isTheirs = (line) => {
    if (asks || line.long || !/^(?:bank )?sort code\b/i.test(line.text) || lines.some((one) => level(one, line) && one.right < line.left && line.left - one.right < line.em * 12)) return false;
    const beside = (one) => all.filter((other) => level(other, one) && other.left > one.right).sort((a, b) => a.left - b.left)[0]?.text ?? '', inLine = lines.filter((one) => Math.abs(one.left - line.left) < line.em * 2), held = inLine.filter((one) => HELD_BY.test(one.text ?? '') && Math.abs(one.bottom - line.bottom) < line.em * 4 && !codes.some((code) => code !== line && (code.bottom - line.bottom) * (code.bottom - one.bottom) < 0));
    if (held.length) return held.every((one) => isThem(one.text.replace(HELD_BY, '') || beside(one)));
    for (let on = line, i = 0; i < 4; i++) {
      on = inLine.filter((one) => on.bottom - one.bottom > on.em * 0.7 && on.bottom - one.bottom < on.em * 2.6).sort((a, b) => b.bottom - a.bottom)[0];
      if (!on?.text || on.long) return false;
      if (SAYS.test(on.text) && !NOT_SO.test(on.text)) return true;
      if (!OF_IT.test(on.text) && !isWhen(on.text)) return false;
    }
    return false;
  };
  const mine = codes.filter(isTheirs), askedFor = (line) => {
    const near = all.filter((one) => line.bottom - one.bottom > line.em * 0.7 && line.bottom - one.bottom < line.em * 6.5 && Math.abs(one.left - line.left) < line.em * 2).sort((a, b) => b.bottom - a.bottom).map(({ text }) => text);
    const [said, more = ''] = near.filter((text) => !OF_IT.test(text) && !HELD_BY.test(text));
    return !near.some((text) => isThem(text.replace(HELD_BY, ''))) && ![said, more].some((text) => THEIR_BANK.test(text)) && (ASKED.test(said) || (/(?::| to)$/.test(more) && ASKED.test(more)));
  };
  const sorts = (laned && !dear.length && !chis.length) || all.some(({ text }) => PAID.test(text)) ? codes : codes.filter((line) => !mine.includes(line) && askedFor(line)), firms = (line) => sorts.some((one) => { const down = line.bottom - one.bottom; return (!codes.includes(line) || one === line) && !codes.some((other) => other !== one && !sorts.includes(other) && Math.abs(other.left - line.left) < Math.abs(one.left - line.left)) && down > -line.em * 0.7 && down < line.em * 2.6 && !(mine.includes(one) && Math.abs(one.left - line.left) < line.em * 2); });
  const rest = all.filter((line) => !taken.has(line)), free = read.filter((line) => !taken.has(line));
  for (const { line, who } of chis) if (who) part(line, line.text.indexOf(who), line.text.indexOf(who) + who.length);
  for (const line of rest) {
    for (let from = 0; from < line.text.length; from = line.text.indexOf(' ', from) + 1 || line.text.length) {
      const [said = ''] = OWN.exec(line.text.slice(from).replace(/^\(/, ' ')) ?? [], to = from + said.length, after = line.text.slice(to);
      if (!said || (/sort|^[ (]*(?:bank )?account(?! ref)/i.test(said) && firms(line) && !/^\d{9}/.test(after)) || (/^[ (]*client account/i.test(said) && firms(line) && /^\W*\d{8}(?!\d)/.test(after)) || /\bcurrent account\W*$/i.test(said) || (/\bclient account\W*$/i.test(said) && (/:/.test(said) || !after)) || (from && ((!COUNTED.test(said) && !BORN.test(said)) || (/^[ (]*(?:numbers?|no|ref(?:erence)?)\b/i.test(said) && !/[.,;:(] ?$/.test(line.text.slice(0, from)))))) continue;
      const n = ownNumber(after, said) || ownNumber(after.split(/ \(?d\.?o\.?b\b/i)[0], said);   // "NHS No: 943 476 5919 DOB: 03/03/1950"
      if (n) part(line, to, to + n);
      else if (!from && !after) {
        const its = free.filter((one) => one !== line && !toRing(said, one.text) && ownNumber(one.text, said) === one.text.length && (!ringsHere(bare(one.text)) || isChi(said, bare(one.text))) && (/nhs|chi|patient|hospital/i.test(said) || H_AND_C.test(said) || !rings(one.text, '')));
        const between = (one) => read.some((other) => other !== one && Math.abs(other.bottom - line.bottom) < line.em * 0.7 && other.left > line.right && other.right < one.left), pick = (its) => {
          const beside = its.filter((one) => Math.abs(one.bottom - line.bottom) < line.em * 0.7 && one.left > line.right - line.em * 0.5).sort((a, b) => a.left - b.left)[0];
          return beside && !between(beside) ? beside : its.find((one) => { const down = one.bottom - line.bottom; return down > line.em * 0.7 && down < line.em * 2.6 && Math.min(Math.abs(one.left - line.left), Math.abs(one.right - line.right)) < line.em * 1.5; });
        };
        for (const one of [pick(its.filter((one) => !ringsHere(bare(one.text)))), pick(its)]) if (one) part(one, 0, one.text.length);
      }
    }
    if (free.includes(line) && ownNumber(line.text)) part(line, 0, line.text.length);
  }
  // and whatever of these, or of their address, is said again, or stands in a longer one, as on the slip for the bank
  for (const line of rest) {
    const words = line.text.split(' '), start = (n) => words.slice(0, n).join(' ').length + (n ? 1 : 0);
    for (let i = 0; i < words.length; i++) for (let j = i + 1; j <= Math.min(words.length, i + 7); j++) {
      const said = bare(words.slice(i, j).join(''));
      if (homes.includes(said) || [...known].some((its) => its === said || (j === i + 1 && its.length > 6 && said.includes(its)))) part(line, start(i), start(j) - 1);
    }
  }
  // and what is surely theirs by itself: the day they were born, wherever on a line, and the number after it; what is said to be yours; the account beside their own sort code; and their email, where it is their whole name
  for (const line of rest) {
    const { text } = line, put = (its, at) => part(line, at, at + its.length);
    for (const it of text.matchAll(WAS_BORN)) {
      const [whole, day, , gap = '', number = ''] = it, from = it.index + whole.length - number.length, figures = bare(number), [dd, mm] = day.split(/\D+/).map((one) => one.padStart(2, '0'));
      put(day, from - gap.length - day.length);
      if (number && (!ringsHere(figures) || (isChi('chi', figures) && figures.startsWith(dd + mm)))) put(number, from);
    }
    for (const says of YOURS) { const [whole, its] = says.exec(text) ?? []; if (its) put(its, text.indexOf(whole) + whole.length - its.length); }
    if (mine.includes(line)) { const [whole, its] = /\b(?:account|acc(?:oun)?t)(?: (?:number|no))?[ .:]*(\d{8})(?!\d)/i.exec(text) ?? []; if (its) put(its, text.indexOf(whole) + whole.length - its.length); }
    for (const it of text.split(' ')) {
      const [, who = ''] = EMAIL.exec(it) ?? [], from = text.indexOf(it), whole = who && (it === text || MAIL.test(text.slice(0, from))) && names.find(({ first, last }) => first.length > 2 && [first + last, last + first].includes(plain(who)));
      // not where a firm has their last name: Prosser and Daughter, builders
      if (whole && !rest.some((one) => { const words = one.text.replace(it, '').split(' '), next = words[words.findIndex((word) => plain(word) === whole.last) + 1] ?? ''; return words.some((word) => plain(word) === whole.last) && /^&|^and$|[a-z]{3}/i.test(next) && !/^d\.?o\.?b|^born/i.test(next); })) put(it, from);
    }
  }
  const bar = ({ left, right, top, bottom, em }) => ({ left: left - em * 0.25, right: right + em * 0.25, top: Math.min(top, bottom - em * 0.8) - em * 0.12, bottom: bottom + em * 0.3 });
  return { address: [...address, ...again].sort((a, b) => a.top - b.top).map(bar), dear: dear.map(({ line, left, right }) => bar({ ...line, left, right })), numbers: numbers.sort((a, b) => a.top - b.top).map(bar), to: { called: [...called], known: [...known], homes, names } };
}

/** How wide a line may be, in letters' sizes, and still be read: a name or an address is short. */
const SHORT = 26;

/** Lets the page go on for a moment, where it has been held up for longer than anybody notices. */
const rests = () => { let from = performance.now(); return async () => { if (performance.now() - from > 30) { await new Promise((on) => { setTimeout(on, 0); }); from = performance.now(); } }; };

/**
 * A letter is often photographed lying on its side, and now and then upside down. `quarter` is how many quarter turns to the right a picture `width` by `height` is given to be read:
 * its size then, its marks (marksIn), its greys, and where a point of it was before.
 */
const TURNS = [
  { size: (w, h) => [w, h], mark: (one) => one, from: () => (x, y) => [x, y] },
  { size: (w, h) => [h, w], mark: ({ x0, y0, x1, y1, n }, w, h) => ({ x0: h - 1 - y1, y0: x0, x1: h - 1 - y0, y1: x1, n }), from: (w, h) => (x, y) => [y, h - x] },
  { size: (w, h) => [w, h], mark: ({ x0, y0, x1, y1, n }, w, h) => ({ x0: w - 1 - x1, y0: h - 1 - y1, x1: w - 1 - x0, y1: h - 1 - y0, n }), from: (w, h) => (x, y) => [w - x, h - y] },
  { size: (w, h) => [h, w], mark: ({ x0, y0, x1, y1, n }, w) => ({ x0: y0, y0: w - 1 - x1, x1: y1, y1: w - 1 - x0, n }), from: (w) => (x, y) => [w - y, x] }
];
export function turnedBy(quarter, { grey, width, height, marks }) {
  const { size, mark, from } = TURNS[quarter], [w, h] = size(width, height), back = from(width, height), turned = quarter ? new Uint8Array(grey.length) : grey;
  if (quarter) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [a, b] = back(x + 0.5, y + 0.5); turned[y * w + x] = grey[Math.floor(b) * width + Math.floor(a)]; }
  return { grey: turned, width: w, height: h, marks: marks.map((one) => mark(one, width, height)), back };
}

/** How much of a picture is lines of print, by the marks in its long ones: far more the way it was printed than across it. */
const printed = ({ lines }) => lines.reduce((sum, { n }) => sum + (n >= 9 ? n : 0), 0);
/** How sure the reader is of its letters (`sure`, middling over a page, or a line) where it has the page the right way up: 10 or more, and 4 upside down, where all of it is guessed at. */
const SURE = 6;
/** And how many lines of it say that it has it the wrong way round, where they are middling under this: the rest is then left until the other way has been tried. */
const ENOUGH = 10, UNSURE = 4.5;
/** The most lines of a page that are read, from its top and from its foot, where a slip to send back has the name again: the back of a parking fine has 244, and kept a slow phone half a minute for nobody's name. */
const TOP = 70, FOOT = 30;

/** What whoseOf found on a page `seen`, each line as its four corners in the photo's own pixels. */
function barsOn({ address, dear, numbers }, { quarter, width, height, turned }) {
  const cos = Math.cos(turned), sin = Math.sin(turned), back = TURNS[quarter].from(width, height);
  const corners = ({ left, right, top, bottom }) => [[left, top], [right, top], [right, bottom], [left, bottom]].map(([u, v]) => back(u * cos - v * sin, u * sin + v * cos));
  return { address: address.map(corners), dear: dear.map(corners), numbers: numbers.map(corners) };
}

/** The same for a page that is to nobody by itself, as it was `seen` (whoseLetter), once another page of the letter has said whose it is, `to`: the back of a bill has only a name in its corner, and the account number. */
export const whoseSeen = (seen, to) => barsOn(whoseOf(seen.said, to), seen);

/**
 * Where to black out a photo ({ data, width, height }), its short lines read by `read` (readerOf in reader.js): { address, dear, numbers }, each a list of bars of four corners,
 * [[x, y], ...], in its own pixels, and `to` (whoseOf). None where it is no letter to somebody by itself, and what was read of it, `seen` (whoseSeen); or null where nothing on it could be read.
 */
export async function whoseLetter(photo, read) {
  const { width, height } = photo, grey = greyOf(photo), marks = marksIn(inkOf(grey, width, height), width, height), as = { grey, width, height, marks }, rest = rests();
  const along = linesIn(marks), across = linesIn(marks.map((one) => TURNS[1].mark(one, width, height)));
  const [one, other] = printed(across) > printed(along) * 1.5 ? [1, 3] : [0, 2];
  let left = false;   // the first way, not read to its end
  for (const [quarter, last] of [[one, false], [other, true], [one, true]]) {
    if (quarter === one && last && !left) return null;
    const page = turnedBy(quarter, as), { lines, turned } = [along, across][quarter] ?? linesIn(page.marks), slant = slantOf(lines, page.grey, page.width, page.height, turned), said = [], sure = [];
    if (lines.length < 4) return null;
    const reads = (line) => {
      const strip = stripOf(line, page.grey, page.width, page.height, turned, slant), got = read(strip);
      return { ...line, sure: got.sure, text: got.text.replace(/\s+/g, ' ').trim(), at: got.at.filter((_, i) => got.text[i] !== ' ').map((column) => strip.from + column * strip.step) };
    };
    let over = null;   // the long line before this one
    for (const [i, line] of lines.entries()) {
      if (i >= TOP && i < lines.length - FOOT) { said.push(line); over = null; continue; }
      const long = line.right - line.left > line.em * SHORT, goesOn = long && over && line.bottom - over.bottom < line.em * 1.9;
      if (long) over = line;
      if (goesOn) { said.push(line); continue; }
      await rest();
      // of a long one only how it begins, which may be with "Dear Sam,"; and all of it, where that is somebody's name, as their address may come after it
      let got = reads(long ? startOf(line, 9) : line);
      if (long && line.right - line.left < line.em * SHORT * 1.6 && (TITLE.test(got.text) || TO_SOMEBODY.test(got.text)) && !greets(got.text)) got = reads(line);
      // and all of one that begins with what says a number of theirs follows
      else if (long && OWN.test(got.text) && FIGURES.test(got.text.replace(OWN, '').split(' ')[0])) got = reads(line);
      if (got.sure !== undefined && got.text.length > 2) sure.push(got.sure);
      if (!last && (left = sure.length === ENOUGH && middle(sure) < UNSURE)) break;
      said.push(got);
    }
    if (left && !last) continue;
    const whose = whoseOf(said), seen = { said, quarter, width, height, turned };
    if (whose) return { ...barsOn(whose, seen), to: whose.to };
    if (!sure.length || middle(sure) > SURE) return { address: [], dear: [], numbers: [], seen };   // it was read, and is no letter to anybody: unless another page of it says whose it is (whoseSeen)
  }
  return null;
}
