// What a reel's page says beside its player for a question about somebody's health, money, rights or safety: who to ring, that
// nobody has checked the reel yet, and the official page. The service picks them from its own short list
// (service/official.mjs) and says them as { says, page: { name, site, url }, unchecked }: `says` has each number in braces (ringParts).
// Plain functions only, so the service (service/site.mjs) and the page (watch.js) draw the same words.
import { DANGERS } from './danger-words.js';

/** Said over the player until the reel's facts are known to stand. */
export const UNCHECKED_SAYS = 'Nobody has checked this reel yet.';

/** What comes before the link to the official page. */
export const OFFICIAL_SAYS = 'The official page:';

/** What the link to the official page says: "Chest pain, NHS". */
export const officialName = (page) => `${page.name}, ${page.site}`;

/**
 * Whether the red line over the reel (`urgent`, as emergencyIn in trouble.js gives it) already says to call 999 now, so that who to ring is left out
 * under it: "Ask a pharmacist, ring 111" beside it would tell somebody there was time. Not where it is only 'unsure', which 111 is right for.
 */
export const callsNow = (urgent) => urgent === 'sign' || urgent === 'harm' || DANGERS.includes(urgent);

/** A number as a phone rings it: "tel:08001111". */
export const ringHref = (number) => `tel:${number.replace(/\D/g, '')}`;

/**
 * A line of official.mjs's, in its parts: what to do, `first`; the numbers, `rings`, each { ring, why }, `why` what it is for or ''; and
 * `then`, what is said after them (when a line that is shut opens). Each number is a key with its reason beside it, never inside a
 * sentence: on a phone "999 in danger, 101 if not" broke over three lines round its keys, for somebody who had lost a child.
 */
export function ringParts(says) {
  const [, first, keys, then] = /^([^{]*)((?:\{[^}]+\}\s*)*)(.*)$/s.exec(says);
  return { first: first.trim(), rings: [...keys.matchAll(/\{([^}|]+)(?:\|([^}]*))?\}/g)].map(([, ring, why = '']) => ({ ring, why })), then: then.trim() };
}

/**
 * Whether the card over a reel has every number of `help`'s line in it already (`rung`, as ringHref gives them), so that it would be said twice. A line with nothing to ring but
 * `emergency`, the number for that, is not: "Happening now? 999" is no gentle card's last words.
 */
export function rungAlready(help, rung, emergency = null) {
  const rings = help?.says ? ringParts(help.says).rings.map(({ ring }) => ring).filter((ring) => ring !== emergency) : [];
  return rings.length > 0 && rings.every((ring) => rung.includes(ringHref(ring)));
}

/**
 * What the page says over the player of a reel nobody has checked (`help`, helpOf in official.mjs), as lines, each { name, parts }: the
 * class it has, and its parts in order, each { text } or { ring, why } or { page }.
 */
export function helpLines(help) {
  if (!help?.unchecked) return [];
  const { first, rings, then } = help.says ? ringParts(help.says) : { first: '', rings: [], then: '' };
  const who = [...(first ? [{ text: first }] : []), ...rings, ...(then ? [{ text: then }] : []), ...(!help.says && help.page ? [{ page: help.page }] : [])];
  return [...(who.length ? [{ name: 'watch-ring', parts: who }] : []), { name: 'watch-unchecked', parts: [{ text: UNCHECKED_SAYS }] }];
}

/**
 * What a printed sheet says of its facts (`paper`, paperOf in official.mjs), each a line of its own, { words, name } with the class it has: that nobody has checked them, and the official page with its
 * address written out, as a link on paper cannot be pressed.
 */
export const paperLines = (paper) => [...(paper?.unchecked ? [{ words: UNCHECKED_SAYS, name: 'sheet-unchecked' }] : []), ...(paper?.page ? [{ words: `${OFFICIAL_SAYS} ${officialName(paper.page)}. ${paper.page.url}`, name: 'sheet-page' }] : [])];

/** The same, said aloud: a stop after each number and its reason, which have a key and a gap round them on the page. */
export const helpSaid = (help) => helpLines(help).flatMap(({ parts }) => parts.map(({ text, ring, why, page }) => (ring ? `${ring} ${why}`.trim() + '.' : text ?? `${OFFICIAL_SAYS} ${officialName(page)}.`))).join(' ');
