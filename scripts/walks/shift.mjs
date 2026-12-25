// The stand's clock, moved on by as many milliseconds as the file SHIFT_FILE says
import { readFileSync } from 'node:fs';
const Real = Date; let by = 0; const read = () => { try { by = Number(readFileSync(process.env.SHIFT_FILE, 'utf8')) || 0; } catch {} }; read(); setInterval(read, 100).unref();
globalThis.Date = class Date extends Real { constructor(...g) { if (g.length) super(...g); else super(Real.now() + by); } static now() { return Real.now() + by; } };
