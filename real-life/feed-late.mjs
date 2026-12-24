// The same, where Claude's word on the film comes six seconds late.
process.env.STAND_FILM_LATE = '6';
const { BILL, DARK, end, one, PHONE, PLAIN, together } = await import('./feed-kit.mjs');
await together(one('late-child', 'A child, on the school laptop, Claude six seconds late', DARK, true), one('late-child-phone', 'The same, on a phone', DARK, true, { device: PHONE }), one('late-letter', 'An ordinary letter, Claude late', PLAIN, false));
await end();
