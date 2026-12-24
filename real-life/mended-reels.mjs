// The home page and Your reels for somebody with reels, signed out and in: Something new to watch is there for them.
import { run, walk } from './mended-kit.mjs';
const Z = [[360, 640], [390, 664], [412, 780], [430, 830]];
await run(['webkit', 'chromium', 'firefox'].flatMap((b) => Z.flatMap((x) => [walk(`r-${b.slice(0, 2)}-${x[0]}`, b, '/', x, { mine: true }), walk(`rs-${b.slice(0, 2)}-${x[0]}`, b, '/', x, { mine: true, signed: true }), ...(x[0] === 390 ? [walk(`ry-${b.slice(0, 2)}-${x[0]}`, b, '/yours', x, { mine: true })] : [])])));
