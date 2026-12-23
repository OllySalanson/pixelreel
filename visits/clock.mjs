// For a visit: moves the stand's clock by the milliseconds written in the file VISIT_CLOCK names.
import { readFileSync, watchFile } from 'node:fs';
const file = process.env.VISIT_CLOCK;
let off = 0;
const read = () => { try { off = Number(readFileSync(file, 'utf8')) || 0; } catch { off = 0; } };
if (file) { read(); watchFile(file, { interval: 200 }, read); }
const Real = Date;
globalThis.Date = class extends Real {
  constructor(...given) { if (given.length) super(...given); else super(Real.now() + off); }
  static now() { return Real.now() + off; }
};
