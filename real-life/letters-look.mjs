// A look at the sixty-four photographs of hard letters, before any pen is tried on them.
// sheet: 230 wide, 64 of them, /./
process.env.KIT_BRAKE_MS = '200000';
const { chromium } = await import('./kit.mjs'), { photograph } = await import('./hard-letters.mjs'); const b = await chromium.launch(), truth = await photograph(b, process.argv[3]);
console.log(`[letters] ${Object.keys(truth).length} photographs; ${Object.values(truth).reduce((n, t) => n + t.secret.length, 0)} words that tell who somebody is, ${Object.values(truth).reduce((n, t) => n + t.plain.length, 0)} that must stay`); console.log('[letters] == done'); await b.close(); process.exit(0);
