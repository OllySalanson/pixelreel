// A moment of a drawn answer (answers/, src/drawn.js) as a PNG of its own few colours, with none of the words the player writes on it.
import { crc32, deflateSync } from 'node:zlib';
import { DRAWN, drawn } from '../src/drawn.js';

const { cols: COLS, rows: ROWS } = DRAWN;

const chunk = (name, data) => {
  const body = Buffer.concat([Buffer.from(name, 'latin1'), data]), out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

/** `cells`, rows of `wide` of them, each the number of one of `colours`, as a PNG with `big` pixels to a cell. */
export function pngOf({ cells, colours, wide = COLS, big = 1 }) {
  const high = cells.length / wide, across = wide * big, head = Buffer.alloc(13), rows = Buffer.alloc((across + 1) * high * big);
  head.writeUInt32BE(across, 0);
  head.writeUInt32BE(high * big, 4);
  head[8] = 8;   // eight bits a pixel, each the number of a colour
  head[9] = 3;
  for (let y = 0; y < high * big; y++) for (let x = 0, from = Math.floor(y / big) * wide, at = y * (across + 1) + 1; x < wide; x++) rows.fill(cells[from + x], at + x * big, at + (x + 1) * big);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', head), chunk('PLTE', Buffer.from(colours.map((c) => c.slice(1)).join(''), 'hex')), chunk('IDAT', deflateSync(rows, { level: 9, memLevel: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/** Drawn picture `picture` as it stands when its line has been said, `big` pixels to a cell. */
export function stillOf(picture, big = 1) {
  let cells = null;
  drawn(1, { grid: (now) => { cells = Uint8Array.from(now.subarray(0, COLS * ROWS)); }, text: () => {} }, { ...picture, seconds: 1 });
  return pngOf({ cells, colours: picture.colours, big });
}
