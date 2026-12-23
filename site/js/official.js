// What a reel's page says beside its player for a question about somebody's health, money, rights or safety: who to ring, that
// nobody has checked the reel yet, and the official page. The service picks them from its own short list
// (service/official.mjs) and says them as { says, page: { name, site, url }, unchecked }: `says` has each number in braces.
// Plain functions only, so the service (service/site.mjs) and the page (watch.js) draw the same words.

/** Said over the player until the reel's facts are known to stand. */
export const UNCHECKED_SAYS = 'Nobody has checked this reel yet.';

/** What comes before the link to the official page. */
export const OFFICIAL_SAYS = 'The official page:';

/** What the link to the official page says: "Chest pain, NHS". */
export const officialName = (page) => `${page.name}, ${page.site}`;

/**
 * Whether the red line over the reel (`urgent`, as urgentIn in urgent.js gives it) already says to call 999 now, so that who to ring is left out
 * under it: "Ask a pharmacist, ring 111" beside it would tell somebody there was time. Not where it is only 'unsure', which 111 is right for.
 */
export const callsNow = (urgent) => urgent === 'sign' || urgent === 'harm';

/** A number as a phone rings it: "tel:08001111". */
export const ringHref = (number) => `tel:${number.replace(/\D/g, '')}`;

/**
 * A line with numbers in braces, in pieces: { ring } for each number, to make a key of; { stop } for a full stop right after one,
 * for a screen reader alone, as beside a key's frame it stood on its own; and { text } for the rest of its words.
 */
export const ringParts = (says) => says.split(/\{([^}]+)\}/).flatMap((piece, i) => {
  if (i % 2) return [{ ring: piece }];
  const stop = i > 0 && piece.startsWith('.');
  return [...(stop ? [{ stop: '.' }] : []), { text: stop ? piece.slice(1) : piece }];
}).filter((piece) => piece.ring || piece.stop || piece.text);
