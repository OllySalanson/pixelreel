// How far a reel's answer holds, so that one saved reel serves everybody it is right for, and nobody it is not.
//
// "Why does the Moon follow your car?" has one answer for the whole world, and "How do I get a passport?" another in every
// country. So each reel made for a question somebody typed is saved for one of three (spotOf), the widest that two both
// say is right:
//
//   everywhere          given to anyone, wherever they are
//   the whole country   given to anyone in it: for the UK, in any of its four nations too
//   that place alone    England, or Scotland, or a country whose own parts differ
//
// The two are whoever wrote the reel, who is asked in the request (REACH_ASK) and says "reach" with it, and the rules here,
// which read the question and every word of the reel for what changes from place to place. The rules err towards local: a reel kept
// too close to home costs another reel, about a cent, and a local answer shared with the world tells somebody abroad what
// is not so. The same rules look at a question asked in other words before it is given a shared reel (Saved.alike).
import { countryOf, NATIONS, placeName } from '../site/js/place.js';

/** The place of a reel that is for everyone (an entry's `place` in saved.mjs). Not "anywhere", which is a visitor who is nowhere known. */
export const EVERYWHERE = 'everywhere';

/**
 * True if a visitor in `place` reads American English: in the United States (18 Dec 2026). Their reels are written in American
 * spelling and words (spellingOf in writer.mjs), so one is never kept for everyone, and one kept for everyone, which is in
 * British spelling, is never given them: a world reel is kept for the US on its own.
 */
export const american = (place) => typeof place === 'string' && countryOf(place) === 'US';

/** What a writer may say of it. */
export const REACHES = ['world', 'country', 'place'];

/**
 * What the writer is told of it, in the request and only with a question whose reel may be saved (shareable in saved.mjs):
 * in what it is told with every reel, it would put the things to try out of date.
 */
export const REACH_ASK = `Other people may ask this too, so decide first who the right answer holds for, and write the reel for them. Add "reach" to the reel, right after "general", one of:
- "world": the right answer is the same in every country: how nature, the body, space or a thing works, history, an idea.
- "country": it changes from one country to another, but is the same in every part of the visitor's own country: a passport, a national tax, a price, an emergency number.
- "place": it may differ between parts of their country too, such as its nations or states (schools, courts, health services, local councils), or you are not sure.
Anything about laws, money to pay, prices, official papers, schools, health services, medicines, food safety and cooking temperatures, what is sold, dates kept, seasons in named months, or what is usual or polite is never "world".
A "world" reel is shown to people in every country, as lively as any other and with real examples, but ones known everywhere: never name the visitor's country, or its money, shops, brands or services. Say a measurement both ways, such as "ten metres, or 33 feet" or "100 Celsius, or 212 Fahrenheit", unless it needs no number, and where a thing has another name elsewhere, use the word known in most countries. Never leave "reach" out.`;

const word = (list) => new RegExp(`(^|[^\\p{L}\\p{N}])(${list.trim().split(/\s*\n\s*/).join('|')})(?![\\p{L}\\p{N}])`, 'iu');

/** What differs inside one country, the UK above all: whatever its nations settle for themselves. */
const IN_PARTS = word(String.raw`
  schools?|pupils?|teachers?|exams?|gcses?|a-levels?|nurser(y|ies)|universit(y|ies)|college|tuition|student|students|term|terms|apprentice\w*|qualifications?
  health|healthcare|nhs|hospitals?|doctors?|gp|dentists?|dental|prescriptions?|pharmac\w+|vaccin\w+|jabs?|screening|opticians?|eye tests?|care homes?|social care|carers?|organ donor|organ donation
  councils?|bins?|rubbish|recycl\w+|planning permission|potholes?|librar(y|ies)
  laws?|lawyers?|legal|legally|illegal|courts?|jury|juries|judges?|police|arrest\w*|crimes?|criminal|prisons?|fines?|fined|solicitors?|wills|a will|probate|inherit\w*|power of attorney|rights?|trespass\w*|allowed|banned|age limit|how old do
  rent|renting|rented|landlords?|tenants?|tenanc(y|ies)|evict\w*|deposits?|conveyancing|stamp duty|(buy|buying|sell|selling) (a|your) (house|home|flat)|taxe?s?|benefits?|allowances?|grants?|bus pass(es)?
  vote|votes|voting|elections?|parliaments?|government|bank holidays?|public holidays?|holidays
  certificates?|marry|married|marriages?|weddings?|divorces?|adopt\w*|births?|deaths?|funerals?|registrar|register
  alcohol|drinking age|smok\w+|vap(e|es|ing)|drugs?|cannabis|drink[- ]driv\w+|driving|licen[cs]\w+|speed limits?|speeding|parking|mot|fishing|hunting|wild camping|camping|fireworks?|bonfires?
  water bills?|energy bills?
  (non[- ]?)?molestation|occupation orders?|divorced|custody|debt relief|debts? (be |been |being |get |gets |getting |is |are )?written off|(write|writes|writing) off (a |your |the )?debts?
  gas leaks?|smells? (of )?gas|power cuts?
  bail|bailed|bail+iff?s?|sheriff officers?|cautioned|(police|a|the) caution|stop and search|injunctions?|restraining orders?|asbos?|anti-?social behaviour|inquests?|coroners?|tribunals?|small claims?|sue|sued|suing|squatt\w+
  ccjs?|ivas?|bankrupt\w*|executors?|intesta\w+|prenups?|pre-?nuptial|common[- ]law|child maintenance|leaseholds?|freeholds?|ground rents?|gazump\w*|home reports?|section 21
  pip|personal independence|disability|universal credit|ofsted|sixth forms?|(11|eleven) ?plus|grammar schools?|ehcps?|send (plan|support)s?|age of consent|(what|which) age (can|could|do|does|is it)(?!.{0,40}\b(bab(y|ies)|toddlers?|pupp(y|ies)|kittens?|dogs?|cats?|grow\w*|teeth\w*|tooth|puberty|brains?|bald|gr[ae]y)\b)|home alone|move out|moving out|record (a |my |the |your )?(phone )?calls?|111|101`);

/** What differs from country to country besides: papers, money, numbers to call, what is sold, and what is usual. */
const BY_COUNTRY = word(String.raw`
  passports?|visas?|citizen\w*|immigra\w+|customs|permits?|id cards?|national insurance|social security|vat|pensions?|retire\w*|insurance|insured|mortgages?|loans?|credit (cards?|scores?|ratings?)|bank accounts?|bills?|invoices?
  prices? (of|for)|costs?|cheap\w*|expensive|afford|salar(y|ies)|wages?|paid|pay|earn|earns|minimum|redundan\w+|maternity|paternity|sick leave|annual leave|notice period|contracts?|refunds?|warrant(y|ies)|consumers?|complain\w*|scams?|currenc(y|ies)
  how much (is|are|does|do|should|can|money).*|how (do|can|would|should) (you|i|people|someone) (apply|claim|register|renew|report|book|pay|order|cancel|become|contact|call|ring|get an?|get the|buy|sell|hire|appeal|move|send|post)|where (do|can|should|to)|who (do|can|should) (you|i)|what (time|day|date)|when (is|are|do|does|will|should)
  what should (you|i|people)|first aid|bites?|bitten|stings?|stung|burns?|poison\w*|venomous|dangerous
  emergenc\w+|ambulances?|fire brigade|999|911|112|111|000|phone numbers?|dial\w*
  medicines?|medications?|tablets?|painkillers?|paracetamol|acetaminophen|ibuprofen|antibiotics?|doses?|dosage|diets?|calories|safe to
  cook(ed|ing)? to|(safe|core|internal|cooking) temperatures?|food (safety|hygiene)|undercooked|raw (meat|chicken|poultry|eggs?|pork|fish|milk|flour)|reheat\w*|leftovers|use[- ]by|best[- ]before
  post office|postage|stamps?|parcels?|postcodes?|zip codes?|drive on|side of the road|motorways?|highways?|roundabouts?|petrol|train tickets?|plugs?|plug sockets?|sockets?|voltage|mains|broadband
  president|prime minister|mps?|senators?|the (king|queen)|royal family|minister|political part(y|ies)|army|national service|flag|anthem
  mother['’]?s['’]? day|father['’]?s['’]? day|thanksgiving|clocks (go|change)|(change|put) the clocks|daylight saving|in (january|february|march|april|may|june|july|august|september|october|november|december)|(to|you|i|we) (plant|sow|prune|grow)|gardens?|gardening|weather|climate
  tips?|tipping|rude|polite|manners|etiquette|normal|usual|usually|typical\w*|average|most popular|most common|traditions?|traditional|customary|football|pudding|chips|public school|(shoe|dress|clothes|clothing|bra|ring|paper|bed) sizes?|tap water
  here|this country|nearby|locally|local|abroad|jobs?`);

/** What a reel says that holds in one country and not another, whatever it was asked. */
const LOCAL_WORDS = word(String.raw`
  uk|u\.k|united kingdom|great britain|britain|british|england|english|scotland|scottish|wales|welsh|northern ireland|northern irish|usa|u\.s|united states|america|american|americans
  pounds?|quid|pence|penny|pennies|dollars?|(?<!per )cents?|euros?
  gov\.uk|www\.gov|nhs|hmrc|dvla|irs|medicare|999|911|112|111
  (your|this|our|the visitor['’]?s) (own )?(country|state|council|local \w+|region|area|government|school|doctor|gp|town hall)|where you live|(some|most|many|other|different|certain) (countries|states|places)|(country|place|state) to (country|place|state)|(each|every) (country|state) has
  councils?|illegal|legally|by law|the law|licen[cs]es?|gp|high street|bank holidays?|emergency (help|number|services?)|ambulances?|down under|(spring|summer|autumn|winter)( time)? here|(round|around|over|up|down) here
  (safe|core|internal) temperatures?|food safety`);
/** Money, and the US by its two letters, which are "us" in any other case. */
const MONEY = /[£€]|\$\s?\d|\bUS\b/u;
/** How hot food must get to be safe, which each country's own guidance says (75 Celsius in Australia, 165 Fahrenheit in the US): a line with both. */
const COOKED = word(String.raw`cook\w*|undercooked|reheat\w*|safe|safely|germs|bacteria|salmonella|thickest part`), HEAT = word('celsius|fahrenheit|degrees');
const MONTH = word('january|february|april|june|july|august|september|october|november|december|christmas');
const SEASON = word('spring|summer|autumn|winter'), HALF = /north|south|hemisphere/i;
/** One of the UK's nations named: the reel, or the question, is about that one, not them all. */
const NATION = word('england|english|scotland|scottish|scots|wales|welsh|northern ireland|northern irish|nidirect|mygov|senedd|stormont|holyrood');

/** What people and things of a country are called, where its name is no part of it ("Australian" has Australia in it). */
const PEOPLE_OF = { AT: 'austrian', BE: 'belgian', BR: 'brazilian', CA: 'canadian', CH: 'swiss', CN: 'chinese', DE: 'german', DK: 'danish', ES: 'spanish', FI: 'finnish', FR: 'french', GR: 'greek', HU: 'hungarian', IE: 'irish', IT: 'italian', MX: 'mexican', NL: 'dutch', NO: 'norwegian', PL: 'polish', PT: 'portuguese', SE: 'swedish', TR: 'turkish', UA: 'ukrainian' };

const plain = (words) => String(words ?? '').normalize('NFKC').replace(/\s+/gu, ' ').trim();
/** Every word of a reel that is seen or heard, on one line each. Its pictures' own names for things ("is") are nobody's to read. */
function wordsIn(reel) {
  const said = [reel?.title], walk = (value, name = '') => {
    if (typeof value === 'string') { if (!['type', 'is', 'place', 'id', 'on', 'icon', 'colour', 'color'].includes(name)) said.push(value); }
    else if (Array.isArray(value)) value.forEach((one) => walk(one, name));
    else if (value && typeof value === 'object') for (const [key, one] of Object.entries(value)) walk(one, key);
  };
  walk(reel?.scenes ?? []);
  return said.filter(Boolean).map(plain);
}

/** True if the answer to `question` is the same the world over, as far as its words say: none is of a thing that changes by country. */
export const sameEverywhere = (question) => !IN_PARTS.test(plain(question)) && !BY_COUNTRY.test(plain(question));

/** True if the answer to `question` is the same in every part of the country it is asked in, as far as its words say. */
export const sameInCountry = (question) => !IN_PARTS.test(plain(question)) && !NATION.test(plain(question));

/** True if `reel`, made for `question` asked in `place`, says something that holds in one country only: not where the question named it itself ("Why did the Romans leave Britain?"). */
export function saysLocal(reel, question, place = null) {
  const asked = plain(question).toLowerCase(), words = wordsIn(reel);
  const names = place ? [placeName(place), placeName(countryOf(place)), PEOPLE_OF[place]].filter(Boolean).map((name) => name.toLowerCase()) : [];
  const own = (found) => asked.includes(found.trim().toLowerCase());
  for (const line of words) {
    for (let rest = line, hit; (hit = LOCAL_WORDS.exec(rest)); rest = rest.slice(hit.index + hit[0].length)) if (!own(hit[2])) return true;
    if (MONEY.test(line) || (COOKED.test(line) && HEAT.test(line)) || names.some((name) => line.toLowerCase().includes(name) && !own(name))) return true;
  }
  // December is winter in half the world only: a line that says so must say which half
  return SEASON.test(words.join('\n')) && words.some((line) => MONTH.test(line) && !HALF.test(line));
}

/**
 * Where the reel of `question`, asked in `place` (null for nowhere known), is to be saved: { place, whole }. `said` is what its
 * writer says of it ("world", "country" or "place"; anything else is "place"), and it goes no further than the rules here
 * agree to. `place` is EVERYWHERE, the country or the place asked in, and `whole` is true of one for every nation of the UK.
 */
export function spotOf({ said, question, reel, place = null }) {
  if (said === 'world' && !american(place) && sameEverywhere(question) && !saysLocal(reel, question, place)) return { place: EVERYWHERE, whole: false };
  if (place && countryOf(place) === 'GB' && ['world', 'country'].includes(said) && sameInCountry(question) && !NATION.test(wordsIn(reel).join('\n'))) return { place: 'GB', whole: true };
  return { place, whole: false };
}

/** True if what is saved for `spot` ({ place, whole }) may be given to somebody in `place` who asked `question`. */
export function reaches(spot, place, question) {
  if (spot.place === EVERYWHERE) return !american(place) && sameEverywhere(question);
  if (spot.place === place) return true;
  return spot.place === 'GB' && spot.whole === true && Object.hasOwn(NATIONS, place ?? '') && sameInCountry(question);
}
