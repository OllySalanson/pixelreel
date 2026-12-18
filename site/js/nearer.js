// Who reads to somebody who has chosen no voice: one from nearer their home, where they are somewhere that English is a
// main language and there is a voice from there; whoever is usual everywhere else. Nobody is given English in a French
// accent for being in France: that is theirs to choose. The page shows it before a reel is asked for (voice.js), and the
// service goes by the same list (service/server.mjs), so both always say the same. Nothing here touches a page.

/** The narrator of each place (place.js), by first name. Nigeria's stands for the English-speaking countries near it too, and English is an everyday language in the Philippines. */
export const NEARER = {
  US: 'harper', CA: 'harper',
  'GB-SCT': 'catriona',
  IN: 'mihika',
  AU: 'linda', NZ: 'linda',
  NG: 'elijah', GH: 'elijah', SL: 'elijah', LR: 'elijah', GM: 'elijah',
  PH: 'mayumi'
};

/** Who reads in `place` where nobody is chosen, if they are one of those `offered` (first names), or null: the usual narrator does. */
export function nearerHome(place, offered = []) {
  const narrator = typeof place === 'string' && Object.hasOwn(NEARER, place) ? NEARER[place] : null;
  return narrator && offered.includes(narrator) ? narrator : null;
}
