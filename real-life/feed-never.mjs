// The same, where Claude's word on the film never comes.
process.env.STAND_FILM_NEVER = '1';
const { BILL, DARK, end, one, PHONE, PLAIN, together } = await import('./feed-kit.mjs');
await together(one('never-child', 'A child, on the school laptop, Claude away', DARK, true), one('never-child-phone', 'The same, on a phone', DARK, true, { device: PHONE }), one('never-letter', 'An ordinary letter, Claude away', PLAIN, false));
await end();
