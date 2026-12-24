// A clock that can be moved on while the site runs: CLOCK_FILE holds how many milliseconds ahead it is.
import { readFileSync } from 'node:fs';
const Real = Date, ahead = () => { try { return Number(readFileSync(process.env.CLOCK_FILE, 'utf8')) || 0; } catch { return 0; } };
let by = 0, read = 0;
const now = () => { const real = Real.now(); if (real - read > 200) { read = real; by = ahead(); } return real + by; };
globalThis.Date = class Date extends Real { constructor(...given) { if (given.length) super(...given); else super(now()); } static now() { return now(); } };
