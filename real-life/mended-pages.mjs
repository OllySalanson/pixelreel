// Every other page that stuck, three engines, two phones; and all of them in the biggest letters.
import { run, walk } from './mended-kit.mjs';
const P = ['/how', '/plans', '/yours', 'REEL', '/watch/offside-rule'];
await run(['webkit', 'chromium', 'firefox'].flatMap((b) => P.flatMap((x) => [walk(`p-${b.slice(0, 2)}${x.replace(/\W+/g, '-')}`, b, x, [390, 664], { mine: x === '/yours' }), walk(`s-${b.slice(0, 2)}${x.replace(/\W+/g, '-')}`, b, x, [360, 600], { mine: true })])));
