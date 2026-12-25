// What to do about a danger that is happening now and is no illness, and who to ring: a fire, a smell of gas, fumes, a fallen power line, somebody in
// the water, a crash, a break-in, somebody trapped (danger.js hears it). The signs of an illness are the NHS's own, and had no fire in them: "my kitchen
// is on fire" and "I can smell gas" were told nothing, and waited a minute for a cartoon (24 Dec 2026).
//
// Every number, and what is said to do, is from the page named beside it, read on 24 Dec 2026, never from memory: add nothing that is not on one.
// `npm run official` opens each of them again.
import { ANYWHERE, countryOf } from './place.js';

/** Where each was read, with the numbers it shows. */
const PAGES = {
  // "In the event of a fire, get out, stay out and call 999." A pan, clothes on fire, and a way out that is blocked are on it too
  fire: { url: 'https://www.gov.uk/government/publications/make-your-home-safe-from-fire/fire-safety-in-the-home-accessible-version', numbers: ['999'] },
  // "Do not smoke or light matches. Do not turn electrical switches on or off. Open doors and windows. Turn off the meter at the control handle unless the meter is in the cellar."
  gas: { url: 'https://www.nationalgas.com/emergency-contacts', numbers: ['0800 111 999'] },
  gasNI: { url: 'https://www.nidirect.gov.uk/articles/energy-power-supply-and-utilities', numbers: ['0800 002 001'] },
  gasIE: { url: 'https://www.gasnetworks.ie/gas-safety/do-you-smell-gas', numbers: ['1800 20 50 50'] },
  gasUS: { url: 'https://www.ready.gov/safety-skills', numbers: [] },   // "open a window and get everyone out quickly"
  // "go outside ... do not go back into the affected building", with who rings 999
  fumes: { url: 'https://www.nhs.uk/conditions/carbon-monoxide-poisoning/', numbers: ['0800 111 999', '999'] },
  fumesUS: { url: 'https://www.cpsc.gov/Safety-Education/Safety-Education-Centers/Carbon-Monoxide-Information-Center', numbers: ['911'] },   // "get outside to fresh air immediately, and then call 911"
  // "Please treat electricity cables as live, stay at least 10 metres away, and call us on 105"
  wire: { url: 'https://www.ssen.co.uk/power-cuts-emergencies/', numbers: ['105'] },
  wireGB: { url: 'https://www.warwickshire.gov.uk/community-safety/emergency-advice-residents/3', numbers: ['105'] },   // in England, Scotland and Wales, and "if there's a serious immediate risk, call the emergency services too"
  wireNI: { url: 'https://www.nienetworks.co.uk/help-advice/contact-us', numbers: ['03457 643 643'] },   // day and night, "to report a loss of electricity supply or hazard"
  wireIE: { url: 'https://www.esbnetworks.ie/safety', numbers: ['1800 372 999'] },
  cab: { url: 'https://www.hse.gov.uk/electricity/information/overhead.htm', numbers: [] },   // "you should remain in the cab ... Try to drive clear ... to escape fire, JUMP CLEAR"
  wireUS: { url: 'https://www.weather.gov/safety/wind-after', numbers: [] },   // "Do not go near downed power lines"
  // "encourage the person in the water to try and float on their back and if there is rescue equipment nearby, throw it to them; never enter the water"
  // and, for whoever is in it, "lie on your back and float ... fight the instinct to panic or swim"
  water: { url: 'https://www.nidirect.gov.uk/articles/keeping-safe-waterways-and-coast', numbers: ['999'] },
  crash: { url: 'https://www.gov.uk/guidance/the-highway-code/breakdowns-and-incidents-274-to-287', numbers: ['999'] },   // rule 283
  lane: { url: 'https://www.gov.uk/guidance/the-highway-code/breakdowns-and-incidents-274-to-287', numbers: ['999'] },   // rule 277: who cannot get out safely stays in, with seat belts and hazard lights on
  crossing: { url: 'https://www.gov.uk/guidance/the-highway-code/road-works-level-crossings-and-tramways-288-to-307', numbers: [] },   // rule 299
  crime: { url: 'https://www.gov.uk/contact-police', numbers: ['999'] },   // "a crime that is in progress or if someone is in immediate danger"
  quiet: { url: 'https://www.gov.uk/guidance/domestic-abuse-how-to-get-help', numbers: ['999'] }   // "If you can't speak and are calling on a mobile press 55"
};
/** Every page a number or a word here was read on, for `npm run official` to open again. */
export const dangerPages = () => Object.values(PAGES).map(({ url, numbers }) => ({ url, numbers, hours: [] }));

/** The kinds dangerIn (danger.js) tells: a pan, clothes, somebody shut in by a fire, one whose way out may be blocked by it, one out of doors, any other fire; gas, fumes, somebody passed out in them, and somebody shut in with an engine running; a power line down, somebody touching it, somebody in a car it touches, and a car it touches with nobody known to be in it; somebody else in the water, and whoever is typing in it; and the rest. 'danger' is one that Claude heard and these did not (service/moment.mjs), who never says which. */
export const DANGERS = ['pan', 'clothes', 'shutin', 'wayout', 'blaze', 'fire', 'gas', 'fumes', 'faint', 'engine', 'wire', 'live', 'cab', 'onto', 'water', 'adrift', 'crash', 'lane', 'crossing', 'crime', 'trapped', 'danger'];

/** The gas emergency line, by place: Northern Ireland has its own. A visitor whose nation is not known is told of both. */
const GAS = { 'GB-NIR': '0800 002 001', GB: '0800 111 999', IE: '1800 20 50 50' };
/** Who to ring about a power line that is down. */
const WIRE = { 'GB-NIR': '03457 643 643', GB: '105', IE: '1800 372 999' };
const lineFor = (lines, place) => (place === ANYWHERE ? null : lines[place] ?? lines[countryOf(place)] ?? null);
const digits = (number) => number.replace(/\D/g, '');

/**
 * What to say of danger `kind` (one of DANGERS) to somebody in `place`, whose emergency number is `number` if one is known: { first, then }, each a list of
 * words and numbers to ring, { ring, says }, as urgentWords gives them. What to do comes first, as somebody may stop reading to ring.
 */
export function dangerWords(kind, place = ANYWHERE, number = undefined) {
  const call = (says = 'call') => (number ? { ring: number, says: `${says} ${number}` } : `${says} your emergency number`), Call = call('Call');
  const line = (ring, says = 'call') => ({ ring: digits(ring), says: `${says} ${ring}` });
  const gas = lineFor(GAS, place), wire = lineFor(WIRE, place), wait = 'This could be an emergency. Please don\u2019t wait for a reel.';
  const flames = 'Don\u2019t smoke or light a match. Don\u2019t turn any switch on or off.';
  const nation = place === 'GB';   // guessed from a time zone, which cannot tell Belfast from London
  switch (kind) {
    case 'pan': return { first: ['Never throw water over it. Get out, stay out and ', call()], then: ['Turn off the heat only if it is safe to. Don\u2019t tackle the fire yourself.'] };
    case 'clothes': return { first: ['Stop, drop and roll. Then ', call()], then: ['Lie down and roll around. Smother the flames with something heavy, like a coat or a blanket.'] };
    case 'shutin': return { first: [Call, ' now and say that you can\u2019t get out'], then: ['Get everyone into one room with a window. Put bedding along the bottom of the door. Then open the window and shout \u201cHELP, FIRE\u201d.'] };
    // said so that it is right for whoever can leave and whoever cannot, as the words typed seldom say which
    case 'wayout': return { first: ['Way out blocked? Stay in a room with a window and ', call()], then: ['Put bedding along the bottom of the door. Open the window and shout \u201cHELP, FIRE\u201d. Way out clear? Get out and stay out.'] };
    case 'blaze': return { first: ['Get everyone well away and ', call()], then: ['Don\u2019t tackle the fire yourself. Leave it to the firefighters.'] };
    case 'fire': return { first: ['Get out, stay out and ', call()], then: ['Can\u2019t get out? Get everyone into one room with a window. Put bedding along the bottom of the door.'] };
    case 'gas': return gas
      ? { first: ['Open the doors and windows, then ', line(gas)], then: [`${place === 'IE' ? 'Ring from outside, away from the smell. ' : ''}${flames} Turn off the gas at the meter, unless it is in the cellar.`, ...(nation ? [' In Northern Ireland, ', line(GAS['GB-NIR'])] : [])] }
      : { first: ['Open a window, get everyone out, then ', call()], then: [`${flames} Tell your gas company too, from outside.`] };
    case 'fumes': return gas && countryOf(place) === 'GB'
      ? { first: ['Go outside now, then ', line(gas)], then: ['Don\u2019t go back in. Hard to breathe, confused, weak or passed out? ', Call, ...(nation ? [' (In Northern Ireland, the gas line is ', { ring: digits(GAS['GB-NIR']), says: GAS['GB-NIR'] }, ')'] : [])] }
      : { first: ['Go outside now, then ', call()], then: ['Get everyone out into fresh air. Don\u2019t go back in.'] };
    case 'faint': return { first: ['Get everyone outside now and ', call()], then: gas && countryOf(place) === 'GB' ? ['Don\u2019t go back in. Then, for the gas, ', line(gas)] : ['Don\u2019t go back in.'] };
    // whoever sits there may mean to, and whoever finds them needs somebody too, so who to talk to comes after 999 (urgentWords)
    case 'engine': return { first: ['Get everyone outside now and ', call()], then: ['Don\u2019t go back in.'] };
    case 'wire': return wire
      ? { first: [countryOf(place) === 'GB' && place !== 'GB-NIR' ? 'Stay at least 10 metres away and ' : 'Stay well away and ', line(wire)], then: ['Treat it as live. In a car it is touching? Stay in the car. If anybody is hurt or in danger, ', call()] }
      : { first: ['Stay well away and ', call()], then: ['Treat it as live. In a car it is touching? Stay in the car.'] };
    case 'cab': return { first: ['Stay inside and ', call()], then: ['Drive clear of it if you can. Only if there is a fire, jump well clear: never touch the car and the ground at once.'] };
    case 'onto': return { first: ['In the car? Stay in it. Outside? Keep well away. ', Call, ' now'], then: ['Inside, drive clear of it if you can. Only if there is a fire, jump well clear: never touch the car and the ground at once.'] };
    case 'live': return { first: ['Stay well away from the wire and ', call()], then: ['Keep everybody else away. In a car it is touching? Stay in the car.', ...(wire ? [' Then, for the power, ', line(wire)] : [])] };
    case 'water': return { first: ['Don\u2019t go in after them. ', Call, ' now'], then: ['Tell them to float on their back. Throw them anything that floats. At the coast, ask for the coastguard.'] };
    case 'adrift': return { first: [Call, ' now. At the coast, ask for the coastguard'], then: ['In the water? Don\u2019t try to swim. Lie on your back and float.'] };
    case 'crash': return { first: [Call, ' now'], then: ['Don\u2019t move anybody who is hurt, unless they are in danger where they are. Turn off the engine and put the hazard lights on.'] };
    case 'lane': return { first: ['Hazard lights on, and ', call()], then: ['If you can, get out on the side away from the traffic and well away from the car. If you can\u2019t do that safely, stay in with your seat belt on.'] };
    case 'crossing': return { first: ['Get everybody off the crossing now'], then: ['Use the railway phone beside it if there is one, or ', call(), '. Leave the car.'] };
    case 'crime': return { first: [Call, ' now and ask for the police'], then: number === '999' && countryOf(place) === 'GB' ? ['Can\u2019t speak? On a mobile, call and then press 55.'] : [wait] };
    default: return { first: [Call, ' now'], then: [wait] };
  }
}

/**
 * What stands over the film of a letter that tells of a danger here and now, as Claude read it (DANGER, service/moment.mjs): who to ring, and nothing to do, as the letter says that
 * and knows more than any rule. `kind` is filmLine's (danger.js).
 */
export function toldWords(kind, place = ANYWHERE, number = undefined) {
  const line = (ring) => ({ ring: digits(ring), says: `call ${ring}` }), gas = lineFor(GAS, place), wire = lineFor(WIRE, place);
  return {
    first: ['In danger now? ', number ? { ring: number, says: `Call ${number}` } : 'Call your emergency number'],
    then: kind === 'told-gas' && gas ? ['Smell gas? You can ', line(gas), ...(place === 'GB' ? [' (in Northern Ireland, ', { ring: digits(GAS['GB-NIR']), says: GAS['GB-NIR'] }, ')'] : [])]
      : kind === 'told-wire' && wire ? ['A power line down? You can ', line(wire)] : []
  };
}
