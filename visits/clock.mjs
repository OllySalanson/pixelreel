// The practice site's clock, put on by the days in the file CLOCK_AT names: node --import=<this file>. For a visit, never merged.
import { readFileSync } from 'node:fs';
const Real = Date; let ahead = 0;
setInterval(() => { try { ahead = Number(readFileSync(process.env.CLOCK_AT, 'utf8')) * 86_400_000 || 0; } catch { /* none yet */ } }, 100).unref();
globalThis.Date = class extends Real { constructor(...given) { if (given.length) super(...given); else super(Real.now() + ahead); } static now() { return Real.now() + ahead; } };
