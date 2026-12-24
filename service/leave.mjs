// What the page an account is deleted on (site/pages/delete.html) shows that no other page does: the skip the things that go stand in,
// drawn here at the size of the pictures in it, and who else keeps something, which differs from service to service.
import { COMPANIES } from './ways.mjs';

const WIDE = 108, TALL = 40, RIM = 7;

/** The front of a yellow builder's skip, from its rim down, as rows of a picture's letters: its sides lean in, with two ribs, a red and white board at each end, and its shade at the foot. */
export function skipRows() {
  return Array.from({ length: TALL }, (nothing, y) => {
    const lean = y < RIM ? 0 : 3 + Math.floor((y - RIM) * 0.42), last = WIDE - 1 - lean;
    return Array.from({ length: WIDE }, (none, x) => {
      if (x < lean || x > last) return '.';
      if (y < RIM) return x === 0 || x === last || y === 0 || y === RIM - 1 ? 'k' : y === 1 ? 'c' : 'y';
      if (x === lean || x === last || y === TALL - 1) return 'k';
      const in_ = Math.min(x - lean, last - x);
      if (y > RIM + 4 && y < RIM + 14 && in_ > 5 && in_ < 21) return in_ === 6 || in_ === 20 || y === RIM + 5 || y === RIM + 13 ? 'k' : (in_ + y) % 8 < 4 ? 'r' : 'w';
      if (y === RIM || y > TALL - 7) return 'o';   // the rim's shade, and the foot's
      return Math.abs(x - WIDE / 2 + 0.5) > 19 && Math.abs(x - WIDE / 2 + 0.5) < 23 ? 'o' : 'y';
    }).join('');
  });
}

/** Two names or more as they are said: "Google", "Google or Facebook", "Google, Facebook or Microsoft". */
const either = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}` : names[0]);

/** What the page says that is not the same on every service: the companies people sign in with here (`door`, Door.page), and what whoever pays is told. `spriteSvg` draws. */
export function leaveSays({ door, spriteSvg }) {
  const ways = (door?.ways ?? []).map((way) => COMPANIES[way]).filter(Boolean);
  return {
    leaveskip: spriteSvg(skipRows(), { scale: 4 }),
    leavetill: door?.till ? ' data-till' : '',
    leaveways: ways.length ? `\n      <li><strong>${either(ways)}</strong>, if you signed in with ${ways.length > 1 ? 'one of them' : 'it'}, keeps a list of the websites you signed in to. You can take Pixel Reel off it, in your account there.</li>` : '',
    leavepays: door?.till ? '\n      <li><strong>Stripe</strong>, if you paid, keeps its own record of what you paid.</li>' : ''
  };
}
