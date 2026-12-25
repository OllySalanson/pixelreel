// A long picture a visitor gives (a phone's scroll capture of a bill, a letter or a recipe: one picture 1080 pixels wide and
// 9,000 or more tall), cut into pieces a writer can read. Claude refuses a picture with a side over 8,000 pixels, and shrinks
// any other until its longest side is at most 2,576 and it is at most 4,784 visual tokens (28 by 28 pixels each): a 1080 by
// 12,000 capture shown whole is shrunk to 232 pixels wide, and its words to dots (Claude's vision docs, read 18 Dec 2026).
// So a long one is cut, top to bottom (or left to right), into pieces no bigger than that, each a little over the one
// before so that no line is lost in a cut, at a width its words can be read at; each goes to the writer as a picture of its
// own (shown in writer.mjs). Before 18 Dec 2026 one was sent whole, and Claude refused it, or shrunk on the page to 180
// pixels wide, when the reel read 275g of flour as 225g (odd-data hunt F1 and F2).
//
// A picture is a stranger's file: what it says of its size is read here from its first bytes (sizeOf), and only one that
// is long, or too big for Claude, is opened, in a thread of its own (picture-worker.mjs) with a limit on its time.
import { Worker } from 'node:worker_threads';
import { BIG_PICTURE_SAYS, LONG_PICTURE_SAYS } from '../site/js/given.js';
import { opened } from './opened.mjs';
import { TryError } from './try.mjs';

/** The longest side of a piece, in pixels: what Claude reads a picture at without shrinking it (its high-resolution models). */
export const PIECE_LONG = 2576;

/** The most pixels in a piece: under Claude's 4,784 visual tokens of 28 by 28 (3.75 million pixels), so that it is never shrunk. */
export const PIECE_PIXELS = 3_600_000;

/** The widest a long picture is kept, across, and the narrowest it may be made to fit PIECES_MOST: a phone's words read well at either. */
export const ACROSS_MOST = 1400;
export const ACROSS_LEAST = 800;

/** How much each piece has of the one before it, in pixels: more than a line of a phone's writing, so no line is only cut. */
export const OVERLAP = 120;

/** The most pieces one picture is cut into: each costs a writer as much to read as a page of a PDF. */
export const PIECES_MOST = 6;

/** The longest side Claude takes at all (its API refuses a picture with a longer one), and the most pixels a picture may have to be opened here. */
export const SIDE_MOST = 8000;
export const PIXELS_MOST = 40_000_000;

/** The longest one may take to be cut, in ms: the visitor is waiting for their reel to begin. */
export const PICTURE_MS = 10_000;

const be16 = (b, at) => (b[at] << 8) | b[at + 1];
const le16 = (b, at) => b[at] | (b[at + 1] << 8);
const le24 = (b, at) => b[at] | (b[at + 1] << 8) | (b[at + 2] << 16);
const be32 = (b, at) => ((b[at] << 24) >>> 0) + ((b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3]);

/**
 * How big a picture is, { width, height } in pixels, as its own first bytes say (a JPEG's frame, a PNG's header, a GIF's
 * screen, a WebP's frame), or null where they do not say. Nothing is opened to find out.
 */
export function sizeOf(bytes) {
  const b = bytes;
  if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { width: be32(b, 16), height: be32(b, 20) };
  if (b.length > 10 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return { width: le16(b, 6), height: le16(b, 8) };
  if (b.length > 30 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const chunk = b.toString('latin1', 12, 16);
    if (chunk === 'VP8X') return { width: le24(b, 24) + 1, height: le24(b, 27) + 1 };
    if (chunk === 'VP8L') return { width: (le16(b, 21) & 0x3fff) + 1, height: (((b[22] >> 6) | (b[23] << 2) | (b[24] << 10)) & 0x3fff) + 1 };
    if (chunk === 'VP8 ') return { width: le16(b, 26) & 0x3fff, height: le16(b, 28) & 0x3fff };
    return null;
  }
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  // a JPEG: its parts, each a marker and its length, up to the frame that says its size (any SOF but DHT, JPG and DAC)
  for (let at = 2; at + 9 < b.length;) {
    if (b[at] !== 0xff) return null;
    const marker = b[at + 1];
    if (marker === 0xff) { at++; continue; }
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { width: be16(b, at + 7), height: be16(b, at + 5) };
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) { at += 2; continue; }
    at += 2 + be16(b, at + 2);
  }
  return null;
}

/**
 * How a picture of `size` ({ width, height }) is to be cut: null where it goes as it is; else { scale, down, pieces }, `scale`
 * what it is made smaller by, `down` true where it is cut top to bottom (false: left to right), and `pieces` each piece's
 * { at, length } along it, in pixels of the picture as made smaller, a little over the one before. Throws a TryError for
 * one too long to cut into PIECES_MOST pieces that can still be read, or too big to open.
 */
export function cutsOf({ width, height }) {
  if (!(width > 0 && height > 0)) return null;
  if (width * height > PIXELS_MOST) throw new TryError(width > 2 * height || height > 2 * width ? LONG_PICTURE_SAYS : BIG_PICTURE_SAYS, { free: true, final: true });
  const long = Math.max(width, height), short = Math.min(width, height), down = height >= width;
  if (long <= PIECE_LONG) return null;
  // an everyday shape, however big, is read whole: Claude makes it smaller itself, unless a side of it is longer than it takes
  if (long < 2 * short) return long <= SIDE_MOST ? null : { scale: PIECE_LONG / long, down, pieces: [{ at: 0, length: PIECE_LONG }] };
  let scale = Math.min(1, ACROSS_MOST / short);
  const pieceOf = (across) => Math.min(PIECE_LONG, Math.floor(PIECE_PIXELS / across));
  let piece = pieceOf(short * scale), length = Math.round(long * scale);
  if (Math.ceil((length - OVERLAP) / (piece - OVERLAP)) > PIECES_MOST) {
    scale *= (PIECES_MOST * (piece - OVERLAP) + OVERLAP) / length;
    if (short * scale < ACROSS_LEAST) throw new TryError(LONG_PICTURE_SAYS, { free: true, final: true });
    piece = pieceOf(short * scale);
    length = Math.round(long * scale);
  }
  piece = Math.min(piece, length);
  const count = Math.max(1, Math.ceil((length - OVERLAP) / (piece - OVERLAP)));
  const pieces = Array.from({ length: count }, (_, i) => ({ at: count === 1 ? 0 : Math.round((i * (length - piece)) / (count - 1)), length: piece }));
  return { scale, down, pieces };
}

/** The pieces of a picture (`bytes`), cut as `cuts` says (cutsOf), each a JPEG in base64, from its thread; stopped at `timeout` ms. */
function cutInThread(bytes, cuts, { timeout }) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./picture-worker.mjs', import.meta.url), { workerData: { bytes: Uint8Array.from(bytes), cuts }, env: {}, stdout: true, stderr: true });
    const done = (settle, value) => {
      clearTimeout(timer);
      settle(value);
      void worker.terminate();
    };
    const timer = setTimeout(() => done(reject, new Error(`not cut in ${timeout / 1000} s`)), timeout);
    worker.once('message', (cut) => (cut.why ? done(reject, new Error(cut.why)) : done(resolve, cut.pieces)));
    worker.once('error', (err) => done(reject, err));
    worker.once('exit', () => done(reject, new Error('it broke what opens it')));
  });
}

/** A picture the visitor gave ({ kind: 'picture', type, data }: fileOf in try.mjs), as a writer can read it: cut into pieces where it must be (cutsOf). */
export async function readablePicture(file, { timeout = PICTURE_MS, log = () => {} } = {}) {
  const bytes = Buffer.from(file.data, 'base64'), size = sizeOf(bytes), cuts = size ? cutsOf(size) : null;
  if (!cuts) return file;
  try {
    const pieces = await opened(() => cutInThread(bytes, cuts, { timeout }));
    log(`try: a picture ${size.width} by ${size.height} was cut into ${pieces.length} ${pieces.length === 1 ? 'piece' : 'pieces'} to be read`);
    return { kind: 'picture', type: 'image/jpeg', pieces, down: cuts.down };
  } catch (err) {
    // one that cannot be opened here goes as it is: a writer that cannot read it says so (writer.mjs)
    log(`try: a picture ${size.width} by ${size.height} could not be cut: ${err.message}`);
    return file;
  }
}

/** What a visitor asked about (sourceOf in try.mjs) with any picture in it, given or clipped to notes, made readable (readablePicture). */
export async function readableSource(source, options) {
  if (source.kind === 'picture') {
    const made = await readablePicture(source, options);
    if (made === source) return source;
    const rest = { ...source };
    delete rest.data;   // the picture whole is not sent as well
    return { ...rest, ...made };
  }
  if (source.file?.kind === 'picture') {
    const file = await readablePicture(source.file, options);
    return file === source.file ? source : { ...source, file };
  }
  return source;
}
