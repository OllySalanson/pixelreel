// Real people and grave subjects, by what the reel's writer says of them (`real` and `tone`, format.js) and by plain rules beneath it, in every reel however it was made. A person nobody has described gets a look chosen
// from their label, and a list ticks its lines off: right for a shopkeeper and for things to do, never for a real person or for the
// dead (24 Dec 2026). So a real person is a plain grey figure with their name, and what tells of people's deaths is told with still
// pictures on one dark backdrop, which only fade in. The words said are never touched.
import { ICONS } from './icons.js';
import { PEOPLE } from './library.js';
import { PALETTE } from './palette.js';
import { countSays, drawingOf, isBlankCard } from './stage.js';

/** How a reel is to be told, as its writer says: as any reel is, calmly (calmPicture) or with the quiet pictures alone (quietPicture). */
export const TONES = ['plain', 'calm', 'grave'];
/** The most names a reel may give of the real people in it, and the most letters in one. */
export const REAL_MAX = { count: 20, letters: 60 };

/** Reel `raw` with a `tone` or a `real` that is not one left out: a slip of its writer's in either is no reason to write a reel again. */
export function tidySaid(raw) {
  if (raw === null || typeof raw !== 'object' || (raw.tone === undefined && raw.real === undefined)) return raw;
  const { tone, real, ...rest } = raw, names = (Array.isArray(real) ? real : []).filter((name) => typeof name === 'string' && name.trim() && name.length <= REAL_MAX.letters).slice(0, REAL_MAX.count);
  return { ...rest, ...(tone !== 'plain' && TONES.includes(tone) ? { tone } : {}), ...(Array.isArray(real) && (names.length || !real.length) ? { real: names } : {}) };
}

/** What a real person is drawn in: one plain grey, head to foot. */
export const FIGURE = '#8f96a3';

const words = (text) => String(text ?? '').match(/[\p{L}][\p{L}\p{M}'\u2019-]*/gu) ?? [];
const plain = (word) => word.toLowerCase().replace(/['\u2019]s?$/, '');
/** What a scene says and shows in words: said, written under it, and its name. */
const wordsOf = (scene) => [scene?.say, scene?.caption, scene?.title].filter((text) => typeof text === 'string').join('. ');

// ---------- when it was ----------

/** Words for long ago; a year before Christ; and a king or queen by number. */
const LONG_AGO = /\b(?:medieval|middle ages|ancient|romans?|vikings?|tudors?|victorians?|pharaohs?|aztecs?|behead\w*|guillotin\w*|1?\d(?:st|nd|rd|th)[ -]centur(?:y|ies))\b/i, BEFORE_CHRIST = /\b\d+ ?(?:BC|BCE|AD)\b|\bAD ?\d/, REGNAL = /\b(?:Henry|Edward|Richard|Charles|James|George|Louis|William|Catherine|Philip|Rameses) (?:I|II|III|IV|V|VI|VII|VIII|IX|X|XIV|XVI)\b/;
/**
 * What says that a number is no year: money, part of a longer number, a helpline ("1300 555 018"), a time ("at 1400"), how much or how far, and how many, but where it says when ("In
 * 1864 children worked here"). "It killed 1500" was the year 1500, so an earthquake of this week was old history, and its film ticked and cheered (24 Dec 2026).
 */
const PART_BEFORE = /(?:[\u00a3$\u20ac] ?|\d[.,]|\d{3,} |\bat )$/, PART_AFTER = /^(?:[.,]\d|[ -]\d{3}(?!\d)|[\u00b0%]| ?(?:mph|km|kg|mg|ml|cm|mm|kwh|[mgl])\b| (?:square |cubic )?(?:miles?|metres?|meters?|kilometres?|kilometers?|feet|foot|yards|inches|tonnes?|tons?|kilos?|grams?|litres?|liters?|degrees|calories|watts|volts|pounds|dollars|euros|pence)\b| (?:a|an|per|each|every) (?:hour|day|week|month|year|person|night)\b)/i;
const WHEN = /\b(?:in|since|until|till|during) $/i;
const MANY_BEFORE = /\b(?:kill(?:s|ed|ing)?|drown(?:s|ed)?|claim(?:s|ed)?|injur(?:es|ed)|hurt|wound(?:s|ed)|carr(?:y|ies|ied|ying)|costs?|weigh(?:s|ed)?|holds?|more than|less than|fewer than|at least|at most|up to|over|nearly|almost|another|some|only|an extra) (?:(?:about|around|over|nearly|almost|some|up to|more than|at least|another) )?$/i;
const MANY_AFTER = /^ (?:people|men|women|children|soldiers|passengers|lives|of|died|dead|deaths|drowned|(?:were|are) (?:killed|dead|hurt|injured|wounded|missing)|years|months|weeks|days|hours|minutes|seconds|times|cars|homes|houses|containers|ships|words|pages|jobs|animals|species|others|more)\b/i;

/** Every year `text` says. */
export const yearsIn = (text) => [...text.matchAll(/\b(?:1\d{3}|20[0-2]\d)(?=s?\b)/g)].filter(({ index }) => {
  const before = text.slice(Math.max(0, index - 40), index), after = text.slice(index + 4, index + 40);
  if (/^s\b/.test(after)) return !PART_BEFORE.test(before);
  return !PART_BEFORE.test(before) && !PART_AFTER.test(after) && (WHEN.test(before) || !(MANY_BEFORE.test(before) || MANY_AFTER.test(after)));
}).map(({ 0: said }) => Number(said));

// ---------- who is a real person ----------

/** Whether a thing by this name is somebody. */
const isSomebody = (name) => Object.hasOwn(PEOPLE, name) || ['people', 'children'].includes(name);

/** Words a label has for somebody who is nobody by name: what they do, whose they are, how they are. Not the outfits' own words (WEARS): Gandhi, Napoleon and Cleopatra are among those. */
const ANYBODY = new Set([
  ...Object.keys(PEOPLE).flatMap((name) => name.split('-')),
  ...`you i me we us your my our his her their its other another someone somebody anyone anybody everyone nobody people folk person adult grown-up grownup kid kids child children teen teenager toddler newborn baby babies
  mum mam mom mummy dad daddy mother father parent parents son daughter brother sister sibling twin twins aunt auntie uncle cousin nephew niece nan nana gran granny grandma grandad grandpa grandmother grandfather grandparent grandchild
  husband wife partner spouse fiance bride groom boyfriend girlfriend friend friends mate mates pal neighbour neighbours neighbor family relative carer guardian lodger housemate flatmate
  customer customers shopper buyer seller shopkeeper cashier assistant owner landlord landlady tenant tenants renter homeowner lender borrower saver payer payee holder policyholder cardholder claimant insurer broker banker bank teller adviser advisor agent accountant
  company firm employer employee worker workers staff boss manager colleague trainee apprentice builder plumber electrician engineer mechanic driver passenger passengers pilot crew cyclist rider walker pedestrian commuter traveller tourist guest guests host visitor visitors
  doctor nurse gp dentist surgeon patient patients vet pharmacist chemist optician midwife paramedic scientist teacher pupil pupils student students tutor coach player players fan fans singer dancer actor artist writer author reader viewer listener speaker narrator
  police officer officers constable detective judge jury lawyer solicitor barrister witness suspect thief burglar scammer fraudster hacker criminal prisoner guard firefighter soldier soldiers sailor sailors captain farmer fisherman miner baker cook chef waiter waitress cleaner gardener postman postwoman postie courier delivery
  king queen prince princess emperor pharaoh knight monk nun priest vicar bishop pope peasant servant lord lady viking vikings roman romans greek greeks egyptian egyptians victorian victorians tudor tudors norman normans saxon saxons celt celts aztec aztecs babylonian babylonians caveman cavewoman hunter gatherer trader merchant pirate explorer inventor
  academic archaeologist archer architect athlete ballerina barber beekeeper blacksmith bouncer boxer bride butcher butler caretaker clown conductor cowboy cowgirl cricketer decorator detective diver dj fairy fireman firewoman florist footballer forester gamer giant gladiator golfer guide guitarist hairdresser handyman hero hiker housekeeper inmate instructor janitor jester jockey journalist judo juggler librarian lifeguard lumberjack magician maid mermaid monarch musician ninja nutritionist pianist piper policeman policewoman politician porter potter presenter printer professor programmer ranger rapper reporter robber rower samurai scout sculptor security shepherd sheriff showman spy stall steward surfer superhero sweep swimmer tailor tenor trekker umpire usher vampire warden warrior weaver welder witch wizard zookeeper alien angel ghost robot
  bidder enemy critic critics astronomer rival rivals ally allies opponent ancestor ancestors follower followers
  shop bank school office court government council hospital knocker-upper knocker upper iceman milkman lamplighter town crier supplier referee umpire goalkeeper goalie striker defender batter bowler runner swimmer climber skater diver astronaut winner loser leader voter mp minister mayor president councillor clerk official inspector spokesman spokeswoman spokesperson historian expert researcher volunteer crowd sender receiver receives maker campaigner campaigners protester protesters marcher marchers supporter supporters emigrant emigrants immigrant immigrants landowner refugee refugees survivor survivors
  young old older younger tall short big small little strong tired sleepy asleep awake happy sad angry worried scared calm busy hungry thirsty full hot cold warm wet dry ill poorly sick well better fine safe rich poor new first second third last next right left near far early late fast slow still moving waiting watching listening looking talking reading working sleeping resting settled retired injured shouting guesser watcher
  the a an and or of in on at to for from with without by as is are was not no yes who what when where now then today tomorrow yesterday before after later soon ever never always one two three four five six seven eight nine ten both all any some every each more less most same`.split(/\s+/)
]);
/** More of the same, and more peoples, that may yet be somebody's name (Alaric the Goth, William Painter): a label with one of these alone in it names nobody, but whoever has it is never given a look by chance (`unsure`, in namesOf). */
const PERHAPS = new Set(`briton britons gaul gauls goth goths hun huns vandal vandals
  invader invaders raider raiders attacker attackers barbarian barbarians enemies army armies troops warriors settler settlers villager villagers townsfolk citizen citizens
  gunner gunners messenger rebel rebels mob tribe legion legionary centurion scribe priestess philosopher poet painter photographer spectator spectators juror jurors smuggler evacuee evacuees colonist colonists medic navigator stonemason nobles finder newcomer resident`.split(/\s+/));
/** Peoples of long ago, always said with a capital, and dressed as they were by us. */
const PEOPLES = new Set('viking vikings roman romans greek greeks egyptian egyptians victorian victorians tudor tudors norman normans saxon saxons celt celts aztec aztecs babylonian babylonians'.split(' '));
/** People of ours: made up, and drawn by us as they are. */
const OURS = new Set(['reelie', 'peter', 'imogen', 'count dracula', 'dracula', 'santa', 'father christmas', 'robin hood', 'sherlock holmes', 'cinderella']);

/** Names everybody knows by the one word. */
const FAMOUS = new Set(`cleopatra caesar gandhi napoleon jesus buddha muhammad mohammed moses confucius plato aristotle socrates archimedes boudicca nefertiti tutankhamun hannibal pocahontas shakespeare mozart beethoven bach michelangelo leonardo galileo newton darwin einstein picasso
  hitler stalin lenin mussolini churchill thatcher blair gorbachev putin trump biden obama clinton kennedy zelensky macron merkel modi starmer sunak farage mandela lincoln malala elvis madonna beyoncé beyonce rihanna adele drake eminem oprah zendaya bono sting banksy pelé pele maradona messi ronaldo ronaldinho neymar mbappé mbappe haaland beckham rooney`.split(/\s+/));
/** What goes before a name that everybody is told: never Mr, Miss or Dr, who may be anybody's teacher or doctor. */
const TITLES = new Set('king queen prince princess emperor empress pharaoh president sir lord lady saint pope chairman general admiral tsar'.split(' '));
/** Words that begin a sentence beside somebody's first name, and are no name themselves: "Dear Maya", "On Monday Maya". */
const BESIDE = new Set('mum mam mom mummy dad daddy nan nana nanna nanny gran granny grandma grandad granddad grandpa auntie aunty aunt uncle cousin dear hello hi hey congratulations thanks thank please meet ask tell help give let make send call mr mrs miss ms mx dr sister if but so and because while although since until how why which will can could should would does did has have had is was once this that these those there here it its he she they monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december christmas easter year class team school'.split(' '));
/** What makes two words with capitals an office or a firm, not somebody: Coal Board, British Gas. */
const OFFICES = /^(?:advice|air|airlines?|airways|agency|army|association|bank|board|broadband|centre|church|club|college|committee|company|corporation|council|court|credit|department|direct|energy|express|fund|gas|government|group|hospital|house|housing|insurance|limited|ltd|media|office|ombudsman|parking|party|pensions|police|power|practice|primary|rail|railway|revenue|school|service|services|society|solutions|street|support|surgery|team|telecom|trust|union|university|water)$/;
/** Somebody's own letter or paper, in which nobody is anybody the world knows: their doctor, their landlord, Mr Patel at the school. */
const LETTER = /\b(?:your|our|my) (?:\p{L}+ )?(?:letter|school|nursery|class|teacher|headteacher|landlord|landlady|tenancy|rent|doctor|gp|surgery|appointment|solicitor|employer|manager|payslip|contract|claim|lesson|trip)s?\b|\b(?:the|this) (?:letter|notice|email)\b|\bletter (?:says|from|is)\b/iu;
/** A film about somebody's own family, whatever year it says. */
const FAMILY = /\b(?:your|our|my) (?:\p{L}+ )?(?:nan\w*|nana|gran\w*|mum\w*|mom\w*|dad\w*|family|son|daughter|brother|sister|wife|husband|aunt\w*|uncle|cousin|twins?|children|kids?)\b/iu;

/** One or more names in a row: "Tom and Sarah Okafor". */
const NAMES = "((?:\\p{Lu}[\\p{L}\\p{M}'\u2019-]+(?:,? (?:and|&) | )?)+)";
/** Somebody's own family by name: "your sister Elsie". */
const KIN_TO = new RegExp(`\\b(?:[Yy]our|[Oo]ur) (?:\\p{Ll}+ )?(?:mum|mam|mom|mother|dad|father|nan|nana|nanna|gran|granny|grandma|grandmother|grandad|granddad|grandpa|grandfather|son|daughter|brother|sister|twin|wife|husband|aunt|auntie|uncle|cousin|friend|mate) ${NAMES}`, 'gu');
/** As a family says a name, "Nan Rose", but no Uncle Sam, nor Uncle Joe, who was Stalin; and whoever is wished a happy birthday, or Christmas. */
const KIN_CALLED = new RegExp(`\\b(?:Mum|Mam|Mom|Mummy|Dad|Daddy|Nan|Nana|Nanna|Gran|Granny|Grandma|Grandad|Granddad|Grandpa|Auntie|Aunty|Uncle(?! (?:Sam|Joe|Tom)\\b)) ${NAMES}`, 'gu');
const GREETED = new RegExp(`\\b(?:[Hh]appy (?:[\\p{L}\\p{N}]+ ){0,3}(?:[Bb]irthday|[Aa]nniversary|[Rr]etirement|[Cc]hristmas)|[Mm]erry [Cc]hristmas|[Cc]ongratulations),? (?:to )?(?!To You\\b)(?:dear )?${NAMES}`, 'gu');
/** What only a film made for somebody says to them. */
const TO_THEM = /\byou (?:\w+ ){0,2}(?:were born|grew up|met|married|worked|served|moved|retired|left school|came here)\b|\byour story\b|\b(?:film|reel) is (?:all )?(?:about|for) you\b|\b(?:from|love from) (?:all of us|us all|everyone|everybody|all the family)\b/i;
/**
 * Whose own film reel `raw`, whose words are `texts`, is: { names, gift }, the words of the names in it that are somebody's own, and whether it is a
 * present. A film that greets somebody is one only where it speaks to them, or greets a first name alone that is said with no other name beside
 * it and is somebody drawn in it; and never where it tells of a year before 1900 or names somebody everybody knows. "Happy birthday, Rosa Parks"
 * is no present (24 Dec 2026).
 */
function ownIn(raw, texts, paired) {
  const whole = texts.join('. '), called = (re) => [...whole.matchAll(re)].map(([, names]) => words(names).map(plain).filter((word) => word !== 'and' && !BESIDE.has(word))).filter((names) => names.length);
  const names = new Set(called(KIN_TO).flat().filter((word) => !FAMOUS.has(word)));
  if (yearsIn(whole).some((year) => year < 1900) || LONG_AGO.test(whole) || words(whole).some((word) => /^\p{Lu}/u.test(word) && FAMOUS.has(plain(word)))) return { names, gift: false };
  const kin = called(KIN_CALLED), greeted = called(GREETED), spoken = TO_THEM.test(whole);
  const people = new Set((raw?.scenes ?? []).flatMap((scene) => scene?.picture?.things ?? []).filter((thing) => isSomebody(thing?.is)).flatMap((thing) => words(thing.label).map(plain)));
  const alone = greeted.filter((one) => one.length === 1 && !paired.has(one[0]) && people.has(one[0])), mine = [...(spoken ? [...kin, ...greeted.filter((one) => kin.length || !one.some((word) => paired.has(word)))] : []), ...alone];
  for (const word of mine.flat()) names.add(word);
  return { names, gift: mine.length > 0 };
}

/** A year or two beside a name, which leave it the name it was: "Rosa Parks, 1955". */
const YEAR_BESIDE = /[,:]? \(?(?:1\d{3}|20\d\d)(?: ?[-\u2013] ?(?:1\d{3}|20\d\d))?\)?$/;
/** A crowd that is somebody's, or somewhere's, is nobody by name: "Rome's army", but "Henry's wife" is Catherine. Nor is it given a look by chance (`unsure`). */
const CROWD = /['\u2019]s? (?:army|armies|troops|soldiers|sailors|warriors|navy|forces|men|people|crew|enemies|allies|leaders|workers|farmers|citizens|followers|supporters|children|families|neighbours)$/i;
/** Somebody's own ("Your daughter", "Her twin") is nobody by name. */
/** "Nan Rose", in a film of somebody's own family. */
const KIN = /^(?:nan\w*|nana|gran\w*|mum\w*|mom\w*|dad\w*|aunt\w*|uncle|cousin|baby|little|young|old|great)\s/i;
const THEIRS = /^(?:your|my|our|his|her|their|another|other|some)\s/i;

/**
 * Whether a label on somebody in reel `raw` is a real person's name, or a country's or a firm's, as nobody can say what either looks like:
 * asked of a label. A word is a name where it starts with a capital, is no word for anybody at all (ANYBODY), and is nowhere in the reel
 * in small letters. A first name alone is somebody's own, and drawn as anybody is ("Maya has been picked for the gala"), unless the reel
 * also gives it with a surname or a title beside it, tells of a year before 2000, or it is one everybody knows (FAMOUS). Nobody in
 * somebody's own letter (LETTER) is, nor in a film made for them (ownIn).
 */
export function namesOf(raw) {
  // (a word beside a name is read by its last 40 letters: no name is longer)
  const small = new Set((raw?.scenes ?? []).flatMap((scene) => words(wordsOf(scene))).filter((word) => /^\p{Ll}/u.test(word)).map(plain));
  // said as a name is, with its capital in the middle of a sentence: "so King led a boycott", but "the King" is only what he was
  const said = new Set((raw?.scenes ?? []).flatMap((scene) => [scene?.say, scene?.caption]).flatMap((text) => [...String(text ?? '').matchAll(/([\p{L}\p{M}'\u2019-]{1,40}),? (?=(\p{Lu}[\p{L}\p{M}'\u2019-]+))/gu)]).filter(([, before]) => !/^(?:the|a|an|old|new|our|your)$/i.test(before)).map(([, , name]) => plain(name)));
  // what somebody does is no name either: a sneezer sneezes, and a cheesemaker makes
  const does = (word) => /(?:maker|holder|keeper|worker|owner|seller|man|woman|men|women)s?$/.test(word) || [...small].some((one) => one.length > 3 && [`${one}r`, `${one}er`, `${one}rs`, `${one}ers`, `${one.replace(/e$/, '')}ing`].includes(word));
  const known = (word) => (!said.has(word) || PEOPLES.has(word)) && (ANYBODY.has(word) || small.has(word) || does(word) || [word.replace(/s$/, ''), word.replace(/es$/, ''), `${word}s`].some((one) => ANYBODY.has(one) || small.has(one)));
  /** Each word of `text` that stands beside another name or a title: Alexander Graham Bell, King Harold. */
  const pairs = (text) => [...text.matchAll(/(\p{Lu}[\p{L}\p{M}'\u2019-]{1,40}|\p{Lu}\.?) (?:(?:of|the|de|van|von|da|bin|al) )?(?=(\p{Lu}[\p{L}\p{M}'\u2019-]+))/gu)].map(([, one, two]) => [plain(one), plain(two)])
    .filter(([one, two]) => !OFFICES.test(two) && !BESIDE.has(one) && !BESIDE.has(two) && !known(two) && (TITLES.has(one) || !known(one))).flat();
  const texts = [raw?.title, ...(raw?.scenes ?? []).flatMap((scene) => [scene?.say, scene?.caption])].map((text) => String(text ?? '')), whole = texts.join('. ');
  const family = FAMILY.test(whole), full = new Set(texts.flatMap(pairs)), { names: own, gift } = ownIn(raw, texts, full), old = yearsIn(whole).some((year) => year < 2000), past = !gift && !family && (old || LONG_AGO.test(whole) || BEFORE_CHRIST.test(whole) || REGNAL.test(whole));
  const theirs = !old && LETTER.test(whole);
  // whoever wrote the reel says who in it the world knows, by the words that are their own: "King", never "Dr"
  const real = Array.isArray(raw?.real) ? new Set(raw.real.flatMap((name) => words(name).map(plain)).filter((word) => !BESIDE.has(word) && !TITLES.has(word) || raw.real.some((name) => plain(name) === word))) : null;
  // an empty list is its word that they are somebody's own, whenever they were born: then only a name the whole world knows is somebody real
  const theirOwn = real !== null && raw.real.length === 0;
  /** Whether a label is a name, where whatever `may` be nobody's is nobody's, or, without it, is taken for somebody's. */
  const isName = (label, may) => {
    const text = String(label ?? '').trim();
    if (!text || (may && CROWD.test(text))) return false;
    if (real && words(text).some((word) => /^\p{Lu}./u.test(word) && real.has(plain(word)))) return true;
    if (theirs || OURS.has(text.toLowerCase()) || THEIRS.test(text) || (family && KIN.test(text))) return false;
    const [first, ...rest] = words(text);
    // "Chilly crew" and "School office" only begin with a capital, as any label does
    if (rest.length && rest.every((word) => /^\p{Ll}/u.test(word)) && ANYBODY.has(plain(rest.at(-1))) && !said.has(plain(first))) return false;
    const all = words(text), names = all.filter((word) => /^\p{Lu}./u.test(word) && !known(plain(word)) && !(may && PERHAPS.has(plain(word))));
    if (own.size && names.every((word) => own.has(plain(word)))) return false;
    // whose reel's writer has said who is real leaves only a name said as one, with its capital in the middle of a sentence: "Israelis", "Rome", never "Townsperson"
    return names.length > 0 && ((past && !theirOwn && !/\d/.test(text.replace(YEAR_BESIDE, '')) && (raw?.tone === undefined || names.some((word) => said.has(plain(word))))) || names.some((word) => FAMOUS.has(plain(word)) || (!real && full.has(plain(word)))) || (!real && pairs(text).length > 0));
  };
  // what is grave is worked out from everybody who may be somebody (`maybe`)
  // whoever may be somebody real, and is not taken for them, is told apart from everybody else: they keep their clothes, and have nobody's face (samePeople)
  return Object.assign((label) => isName(label, true), { unsure: (label) => !isName(label, true) && isName(label, false), maybe: (label) => isName(label, false) });
}

/** An item of a row of small pictures (icons, flow, compare) as it is drawn: a real person's is the plain figure in grey, unless its skin and hair are both told. */
export function greyItem(item, named) {
  return ['woman', 'man', 'girl', 'boy', 'baby', 'person'].includes(item?.icon) && (named.maybe ?? named)(item.label) && !(item.skin && item.hair) ? { icon: 'person', label: item.label, grey: true } : item;
}

// ---------- what is grave, and what is only calm ----------

/** Words that make a whole reel grave wherever they are said. */
const ALWAYS = /\b(?:genocid|holocaust|shoah|pogrom|ethnic cleansing|(?:concentration|death|extermination) camp|gas chamber|mass (?:murder|grave|shooting|killing)|lynch(?:ed|ing)|child abuse|sexual abuse|génocid|völkermord|genocidio|genocídio|olocausto)/i;
/** What is grave however long ago it was. */
const ATROCITY = /\b(?:enslav\w*|slavery|slaves?|esclav\w*|sklaver\w*|massacres?|massacred|atrocit\w*|war crimes?|terrorists?|terrorism|terror attacks?|famines?|starvation|starved|ku klux klan|auschwitz|hiroshima|nagasaki|aberfan|hillsborough|grenfell|chernobyl|9\/11|september 11|raped?|rapists?)\b/i;
/** What is grave unless its writer, who read the question, says it is calm: what to do when somebody dies, why we wear poppies. */
const SORROW = /\b(?:war dead|bereave\w*|grie(?:f|ving)|stillb(?:orn|irths?)|miscarr\w*)\b/i;
/** Somebody killed, and not only dying: grave even in a reel its writer says is calm. */
const KILLED = /\b(?:kill(?:s|ed|ing)?|shot|shoot(?:s|ing)?|murder\w*|assassinat\w*|execut(?:ed|ion)|hanged|stabbed|bombed|beaten|tortur\w*)\b/i;
const KIN_WORDS = '(?:mum|mom|dad|mother|father|gran\\w*|great-gran\\w*|nan|nana|baby|son|daughter|husband|wife|brother|sister|twin|uncle|aunt\\w*)';
/** Somebody's own, killed: "Your son was killed by a drunk driver" is of today where no year is said, whatever its writer says of the rest. */
const OWN_KILLED = new RegExp(`\\b(?:my|your|our) (?:\\w+ )?(?:${KIN_WORDS}|friend|partner|boyfriend|girlfriend|child|children|parents)\\b[^.!?]{0,40}\\b(?:killed|shot|stabbed|murdered|beaten to death)\\b`, 'i');
/** Somebody's own death, or somebody put to death. */
const DEATH = new RegExp([
  "\\b(?:murder\\w*|assassinat\\w*|behead\\w*|guillotin\\w*|hanged|tortur\\w*|funerals?|death toll|suicid\\w*|suizid\\w*|selbstmord\\w*)\\b",
  '\\b(?:took|take|taking|taken|ended|end|ending) (?:his|her|their|your|my) own (?:life|lives)\\b|\\bkill(?:s|ed|ing)? (?:himself|herself|themselves)\\b',
  '\\b(?:was|been|be|being) (?:\\w+ly )?(?:executed|killed|shot|stabbed|drowned|burned alive|buried alive)\\b',
  '\\b(?:he|she)\\b[^.!?]{0,80}\\bdied (?:in|on|at|aged|from|of)\\b',
  '\\bshot (?:him|her) dead\\b|\\b(?:stabbed|beaten|crushed|burned|burnt|trampled|frozen|froze) to death\\b|\\b(?:teenager|boy|girl|man|woman|child|baby|student|toddler)\\b[^.!?]{0,30}\\b(?:killed|stabbed|murdered|shot dead)\\b',
  '\\b(?:his|her|their) (?:own )?(?:death|execution|murder|killing)\\b',
  '\\b(?:on board|aboard|astronauts?|the crew)\\b[^.!?]{0,30}\\b(?:died|were killed|perished|drowned|lost their lives)\\b|\\b(?:lost (?:his|her|their) (?:life|lives)|passed away|slipped away (?:peacefully|quietly|just|in)|born still|(?:he|she) never recovered|(?:he|she|they|people) did(?: not|n.t) survive|heart stopped (?:suddenly|beating)|did(?: not|n.t) live to see|never seen alive|bod(?:y was|ies were) found)\\b',
  '\\b(?:he|she)\\b[^.!?]{0,20}\\b(?:never|did(?: not|n.t)) (?:come|came|get|got) home(?: again| that (?:day|night))?(?=[.!?,;]|$)',
  '\\b(?:my|your|our|his|her|their) (?:(?:old|poor|dear|family|pet) )?(?:pet|dog|puppy|cat|kitten|rabbit|hamster|guinea pig|pony|horse|goldfish|budgie|parrot)\\b[^.!?]{0,20}\\b(?:died|dying|passed away|put to sleep(?! (?:for|by|with|before)\\b))',
  `\\b(?:lost|losing) (?:(?:my|your|our|his|her|their|a) )?${KIN_WORDS}\\b(?!['\u2019-]| (?:teeth|tooth|weight|hair|fat|fluff|feathers|fur|bump)\\b)|\\bdid (?:my|your|our|his|her|their) ${KIN_WORDS} die\\b|\\b${KIN_WORDS} was dying(?! (?:to|for|of (?:boredom|embarrassment|shame|laughter))\\b)|\\b(?:he|she)(?: is| was|['\u2019]s) dead(?=[.,!?;:]|$| (?:and|now|when|before|by)\\b)|\\b${KIN_WORDS}(?: is|['\u2019]s) (?:dead(?=[.,!?;:]|$| (?:and|now|so|but)\\b)|dying(?! (?:her|his|their|my|your|the|it|to|for|of (?:boredom|embarrassment|shame|laughter))\\b))|\\b(?:was|were|been) found dead(?=[.,!?;:]|$| (?:in|at|on|by|near|after|this|last)\\b)`,
  '\\b(?:he|she|son|daughter|classmate|colleague|loved one|great-gran\\w*|wife|husband|mother|father|mum|dad|king|queen|baby|brother|sister|friend|gran|granny|grandma|grandmother|grandad|grandpa|grandfather|nan|nana|aunt|auntie|uncle|cousin|partner|twin|neighbour|teacher)\\s+(?:(?:later|soon|then|finally|sadly|also|both|had|has|was|were|been|and|\\w+ly)\\s+){0,3}(?:died|dead|dying|drowned|perished)\\b'
].join('|'), 'i');
/** A name before a death: "Mary Seacole died", never "The battery died" or "Phones died". */
const NAMED_DEATH = /(?:^|[^.!?\s]\s+)(?!(?:Mine|Yours|Ours|Theirs|It|This|That|One|Everything|Nothing)\s)\p{Lu}\p{L}+\s+(?:\p{Ll}+ly\s+)?(?:died|was (?:killed|shot|hanged|executed|murdered))\b|\b(?:shot|murdered|stabbed|assassinated) (?:President |King |Queen |Prince |Dr )?\p{Lu}\p{L}+|\bdid (?:the )?\p{Lu}[\p{L}'\u2019-]+ (?:\p{Lu}[\p{L}.]* )*die\b/u;
const NUMBERS = '(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|[a-z]+teen|(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:-[a-z]+)?|hundreds?|thousands?)';
/** What is sold under a name, whose end is nobody's: "My Toyota died". Anybody else called something is somebody ("My Nanna died"). */
const SOLD = /\b(?:[Mm]y|[Yy]our|[Oo]ur|[Tt]he) (?:(?:old|new) )?(?:Toyota|Ford|Nissan|Honda|Vauxhall|Volkswagen|VW|Audi|BMW|Mercedes|Renault|Peugeot|Citroen|Skoda|Seat|Fiat|Kia|Hyundai|Mazda|Volvo|Tesla|Mini|Fiesta|Corsa|Golf|Astra|iPhone|iPad|MacBook|Mac|Kindle|Xbox|PlayStation|Nintendo|Switch|Samsung|Galaxy|Pixel|Dell|Lenovo|Chromebook|Fitbit|Garmin|Apple Watch|Hoover|Dyson|Roomba|Alexa|Wi-?Fi)\w* (?=(?:\p{Ll}+ly )?died\b)/gu;
/** A reel named for something that happened: one line that tells how many died is what it is about. */
const EVENT = /^what happened\b(?! in (?:the )?\d)|\bday the music died\b|\b(?:disasters?|fires?|floods?|earthquakes?|tragedy|crash|explosion|bombing|attacks?|shooting|sinking|collapse|crush)\b/i;
/** Many people's deaths, as a number of them or as something that kills. */
const DEATHS = new RegExp([
  '\\b(?:black death|bubonic plague|great plague|titanic|lusitania|pompeii)\\b',
  "\\b(?:people|men|women|children|child|babies|soldiers|sailors|troops|passengers|crew|civilians|prisoners|patients|victims|workers|miners|villagers|pupils|lives|thousands|millions?|hundreds|dozens)\\b[^.!?]{0,60}\\b(?:died|die|killed|drowned|perished|dead|deaths?|lost their lives)\\b",
  '\\b(?:killed|killing|claimed|deaths? of)\\b[^.!?]{0,40}\\b(?:people|men|women|children|soldiers|civilians|passengers|lives|thousands|millions?|hundreds)\\b|\\bcosts?\\b[^.!?]{0,40}\\blives\\b',
  '\\b(?:covid\\S*|corona\\w*|flu|influenza|cholera|plague|smallpox|typh\\w+|tuberculosis|pandemic|epidemic|outbreak|disease|virus|war|battle|fire|famine|earthquake|floods?|tsunami|storm|hurricane|cyclone|avalanche|landslide|explosion|disaster|heatwave|measles|polio|malaria|aids|ebola|crash|sinking|bombing) (?:has |have |had )?(?:claimed|cost)\\b[^.!?]{0,40}\\b(?:people|men|women|children|soldiers|civilians|passengers|victims|thousands|millions?|hundreds|dozens|\\d[\\d,]{0,20})\\b(?!%)',
  '\\bkill(?:s|ed) (?:\\w+ ){0,3}(?:villagers|sailors|pupils|miners|workers|patients|prisoners|troops|babies)\\b',
  `\\b(?:people|men|women|children|fans|workers|crew|passengers|pupils|families|them|\\d{2,}|${NUMBERS})\\b[^.!?]{0,50}\\b(?:(?:never|not|didn't|n't) (?:make it|made it|come|came|get|got|go|went|returned?|reach(?:ed)?)\\b[^.!?]{0,20}(?:home|back|out|shore|returned?|again)|never (?:returned|came home))\\b|\\b(?:\\d{2,}|${NUMBERS}) (?:people |children )?were crushed(?=[.!?,;]|$| to death)`,
  `\\b(?:lives were lost|(?:${NUMBERS}|all|both|everyone|everybody)\\b[^.!?]{0,30}\\bwere (?:all |both )?(?:lost|killed))\\b|\\b(?:${NUMBERS}) (?:[a-z]+ ){0,3}(?:died|perished)\\b`,
  '\\bkill(?:s|ed|ing) (?:(?:about|around|over|nearly|almost|some|up to|more than|at least|another|an estimated) )?\\d[\\d,]{0,20}(?![\\d%]|[.,]\\d)(?: (?:million|thousand|hundred))?(?=[.!?,;]|$| (?:in(?! (?:every|each|an? hundred|a thousand)\\b)|on|and|that|when|here|there)\\b)',
  '\\bwere (?:\\w+ly |all |both )?(?:executed|killed|shot|stabbed|drowned|burned alive|buried alive)\\b',
  '\\bshot dead (?:\\w+[ -]){0,2}(?:\\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\\w+teen|\\w+ty(?:-\\w+)?|dozens|hundreds|of them)\\b',
  '\\b(?:\\d{2,}|\\d[\\d,]{0,20},\\d{3})(?: ?%| per cent| percent)? (?:[\\w\'-]+,? ){0,8}(?:died|die|killed|drowned|perished|dead|deaths?|lost their lives)\\b',
  '\\b(?:most|many|more|some|few|half|all) (?:of (?:them|us|those) |people [^.!?]{0,20})?died\\b'
].join('|'), 'i');
/** What asks for calm pictures without anybody's death being told. */
const SOMBRE = /\b(?:apartheid|nazis?|hitler|atom(?:ic)? bombs?|deported|deportations?|windrush scandal|jack the ripper|blitz|aids (?:crisis|epidemic)|cot deaths?|sudden infant death|(?:when|if|after|once|before) (?:some(?:one|body)|a (?:person|parent|relative|partner|friend|loved one)) (?:dies|died|has died)(?! (?:in|on) (?:the |a |your )?(?:game|level|round|board|film|story|play|show|episode|match|book|series)\b)|regist(?:er|ers|ered|ering|ration of) (?:a|the|their|his|her|your|my|(?:my|your|his|her|their) \w+['\u2019]s) death|death certificates?|(?:lost|lose|losing|loss of) (?:the|a|my|your|our|his|her|their) (?:baby|child|pregnancy)(?=[.,!?;:]|$| (?:and|at (?:birth|\w+ weeks|\w+ months)|before|after|last|when|but|is|hurts?|can|feels?)\b)|end(?:ing|ed)? (?:it all|(?:my|your|his|her|their) life)(?! (?:insurance|assurance|cover|policy|membership|sentence|in|as|with)\b)|overdos(?:e|es|ed|ing)(?! on (?:chocolate|sun\w*|sugar|cakes?|sweets|coffee|telly|tv|cheese|colou?r)\b)|samaritans|self[- ]harm\w*|suicidal|want(?:s|ed|ing)? to die|kill(?:ing)? (?:your|my|him|her)self|been (?:hurting|cutting) (?:your|my|him|her)self|(?:when|if|after|once|before) (?:my|your|our|his|her|their) (?:\w+ )?(?:mum|mom|dad|mother|father|parents?|husband|wife|partner|spouse|brother|sister|son|daughter|child|baby|gran\w*|nan|nana) (?:dies|die|has died)|(?:partner|husband|wife|boyfriend|girlfriend|dad|mum|father|mother|stepdad|stepmum) (?:hits|hit|beats|hurts|is hitting|is hurting) (?:me|you|him|her|them)(?! (?:at|in|to|on|by|every time)\b)|domestic (?:abuse|violence)|(?:dog|cat|pet|puppy|kitten|rabbit|horse|pony|hamster)\b[^.!?,]{0,12}\b(?:is|was|be|been|being|get|getting|have|having|had) (?:\w+ly )?(?:put down|put to sleep(?! (?:by|with|for)\b))|(?:have|having|had|put|putting) (?:my|your|our|his|her|their|the|a) (?:\w+ )?(?:dog|cat|pet|puppy|kitten|rabbit|horse|pony|hamster) (?:put )?(?:down(?! (?:on|in|for)\b)|to sleep(?! (?:by|with|for)\b))|no heartbeat|heartbeat (?:could not|cannot|couldn.t|was not) be found|(?:he|she) (?:hits|beats|hurts|is hitting|is hurting) me(?! (?:at|in|to|on|by|every time)\b)|(?:biopsy|scan|tests?|results?) (?:has |have |had )?(?:found|shows?|showed) (?:that you have |you have |signs of |it is |a )?(?:\w+ )?(?:cancer|tumour))\b/i;
/** Long ago by name, whatever year is said beside it; and the wars whose dead are not long ago yet. */
const HISTORY = /\b(?:titanic|lusitania|pompeii|black death|bubonic plague|great plague)\b/i, WARS = /\b(?:world wars?|somme|passchendaele|gallipoli|verdun|ypres|d-day|dunkirk)\b/i;
/** The ancient world, whose slaves are part of its history, as those of the Atlantic trade never are. */
const ANCIENT = /\b(?:ancient|romans?|rome|egypt\w*|pharaohs?|pyramids?|greeks?|sparta\w*|vikings?|aztecs?|babylon\w*|gladiators?)\b/i, SLAVES = /\b(?:enslav\w*|slavery|slaves?)\b/gi, TRADE = /\b(?:atlantic|transatlantic|plantations?|abolish\w*|abolition\w*)\b/i;
/** The first year still in somebody's memory, or their mother's. */
const REMEMBERED = 1930;
/** The same words said of nothing grave, taken out before anything is looked for. */
const HARMLESS = /\b(?:one touch[^.!?]{0,20} dead|pretend\w*[^.!?]{0,20} dead|dead and buried|claimed (?:by|back|for|that|as|on|benefits?|tax|credit|universal|\w+ benefit)|(?:you|i|we|he|she|they|people|families|customers|parents|employers|companies|firms|carers|workers|scammers|some|many|who|both|have|had) claimed|(?:dying|dyed) (?:(?:her|his|their|my|your|the) )?(?:own )?(?:hair|eyebrows|beard|roots|fringe|clothes|jeans|shirt|dress|fabric|wool|cloth|eggs?)|(?:oilseed|fields? of) rape|rape[ -]?(?:seeds?|oil|plants?|fields?|crops?|flowers?|honey)|(?:a|the|one|fair|loaded|biased|weighted|sided) die|(?:code|programs?|commands?|scripts?|lines?|functions?|instructions?|quer(?:y|ies)|trades?|orders?|plans?|loops?|wills|(?:the|a|his|her|their|your|my) will) (?:(?:in|inside|of|for|to|that|this|each|then|has|have|had|will|can|must|should|may|might|to|only|\w+ly) (?:the |a |your |this )?(?:loop |file |block |function |script |program |page )?){0,2}(?:be|is|are|was|were|been|being) (?:\w+ly )?executed|(?:videos?|films?|movies?|scenes?|adverts?|ads?|clips?|footage|episodes?|photos?|pictures?) (?:was|were|been|being) (?:\w+ly )?shot (?=on|in|at|with|by|over|from|using)|(?:batter(?:y|ies)|phones?|laptops?|computers?|tablets?|engines?|cars?|screens?|chargers?|boilers?|motors?|consoles?|routers?|signals?|cells?) (?:(?:is|are|was|were|has|have|had|just|then|also|soon|\w+ly) ){0,3}(?:dead|died|dies?|dying)|suicide (?:squeezes?|runs?|sprints?|doors?|pass(?:es)?|burns?)|(?:like|blue|bloody) murder|murder on |(?:away with|pretend) murder\w*|murder(?:ed|ing|s)? (?:a |an |the |that |this |my |your |our |his |her |their )?(?:songs?|chorus|tune|solo|notes?|classic|accent|dance|drink|pint|curry|sandwich|language|in minutes)|(?:after|since|until|before) (?:his|her|their) death|(?:after|since|until|before|when|once) (?:he|she|they) (?:had )?died|murder of crows|killer whales?|slave to|bath bombs?|slave names?|starved of (?:oxygen|light|sleep|water|air|cash|money|attention)|dead (?:sea|end|ends|skin|batter(?:y|ies)|heat|weight|leaves|leaf|cells?|wood|stars?|pixels?|links?)|death (?:valley|star|cap)|execut\w+ (?:an? |the |your )?(?:code|programs?|commands?|scripts?|files?|orders?|plan)|(?:fish|plants?|flowers?|roses?|trees?|seedlings|crops|grass|lawn|bees|wasps|ants|insects|flies|moths|butterflies|slugs|corals?|mammoths|dinosaurs) (?:(?:have|had|has|all|just|then|also|soon|\w+ly) ){0,2}(?:died|dies?|dead|dying|perished)|died (?:on stage|on (?:his|her|their|its|my|your) (?:feet|arse)|laughing|of (?:laughter|laughing|embarrassment|boredom|shame|curiosity)|down|out|away)|(?:kill|kills|killed|killing) (?:the |off |any |most |all )?(?:germs?|bacteria|bugs?|weeds?|mould|yeast|viruses|time|pain)|drown(?:ed|ing) (?:out|in))\b/gi;

/** The Prophet Muhammad, in any spelling, and what tells him from anybody else of that name (a boxer, a friend). */
const PROPHET = 'm[ou]hamm?[ae]d', FAITH = "prophet|islam\\w*|muslims?|allah|q[ou]r['\u2019]?an|koran|mecca|makkah|medina";

/** Whether reel `raw` tells of the Prophet Muhammad, whom nobody is to draw, not even as an outline: then there are no people in it at all, only words and things. */
export function drawsNobody(raw) {
  const all = [raw?.title, ...(raw?.scenes ?? []).map(wordsOf)].join('. ');
  return new RegExp(`\\b${PROPHET}\\b(?! ali\\b)`, 'i').test(all) && new RegExp(`\\b(?:${FAITH})\\b`, 'i').test(all.replace(/\bm[ou]hamm?[ae]d ali\b[^.]*/gi, ' '));
}

/** A thing somebody was in or beside, which is not what died: "All four people in the car died". */
const WITHIN = /\b(in|on|inside|aboard|from|of|by|near|behind|with|without|using|under|beside|outside|at) (?:[\w'\u2019-]+ ){0,3}?(?:videos?|films?|movies?|photos?|pictures?|clips?|footage|phones?|laptops?|computers?|tablets?|engines?|cars?|cells?|batter(?:y|ies)|screens?)\b/gi;
/** What of a film was filmed, which nobody died of: "The first scenes of the film were shot in Leeds". */
const FILMED = /\b(?:scenes?|parts?|bits?|endings?|openings?|episodes?|shots?|most|half|all|rest|much|some) (?:of|in|from) (?:[\w'\u2019-]+ ){0,3}?(?:videos?|films?|movies?|adverts?|series|shows?|footage) (?:was|were|been|being) (?:\w+ly )?shot\b/gi;
const told = (text) => text.replace(FILMED, ' ').replace(WITHIN, '$1 it').replace(HARMLESS, ' ');
const THE = /\b(?:der|das|und|ist|nicht|ein|eine|het|een|niet|voor|je)\b/gi;
/** Whether `text` is German or Dutch, by two of its small words: "van der Berg" is one. */
const isTheirs = (text) => new Set((text.match(THE) ?? []).map((word) => word.toLowerCase())).size > 1;
/** A tale, or a game, where somebody who is dead is up again on the next page: "The dwarfs think she is dead". */
const TALE = /\b(?:snow white|sleeping beauty|dwar(?:fs|ves)|prince charming|fairy ?(?:tales?|godmother)|knock,? knock|only joking|once upon a time|juliet|zombies?|vampires?|final boss|boss (?:fight|battle)|respawns?|extra li(?:fe|ves)|hit points|health bar|minecraft|roblox|fortnite|mario|bowser|zelda|pok[eé]mon|(?:hit|stomp on|jump on|shoot|punch|bop) (?:him|her|it) (?:\w+ ){0,2}times|(?:this|next|each|every|last|first) level|level (?:up|\d+))\b/i;
/** A murder in a reel about crows, and what was shot in one about photographs and films, with nobody hurt in it: neither is anything grave. */
const CROWS = /\bcrows?\b/i, GAME = /\b(?:murder myster\w*|wink murder|whodunn?its?|cluedo|board games?|video games?|card games?|playground games?)\b/i, CAMERA = /\b(?:photo\w*|cameras?|film(?:s|ed|ing|makers?)?|lens(?:es)?|portraits?|movies?|cinema\w*|black and white|sunrise|sunset|close-ups?)\b/i, HURT = /\b(?:kill\w*|dead|died|dies|death|murder\w*|assassin\w*|wound\w*|guns?|gunman|bullets?|rifles?|police|soldiers?)\b/i;
function unharmed(all) {
  if (TALE.test(all)) return (text) => text.replace(/\b(he|she)(?: is| was|['\u2019]s) dead\b/gi, '$1');
  if (CROWS.test(all)) return (text) => text.replace(/\bmurders?\b/gi, ' ');
  if (GAME.test(all)) return (text) => text.replace(/\b(?:murder\w*|victims?|die|died|dead|killers?|killed)\b/gi, ' ');
  return CAMERA.test(all) && !HURT.test(all) ? (text) => text.replace(/\bshot\b/gi, ' ') : (text) => text;
}

/** Whether reel `raw` is the story of real people, not of slavery itself: some are on the stage in three scenes or more, one of them named as it opens. */
function isLife(raw) {
  const named = namesOf(raw).maybe, title = String(raw?.title ?? ''), opens = `${title} ${wordsOf(raw?.scenes?.[0])}`;
  const met = (raw?.scenes ?? []).map((scene) => (scene?.picture?.things ?? []).filter((th) => isSomebody(th?.is) && named(th.label)).map((th) => words(th.label).at(-1))).filter((all) => all.length);
  return title.search(SLAVES) < 0 && met.length > 2 && met.flat().some((name) => opens.includes(name));
}

/**
 * How each scene of reel `raw` is to be shown, in order: 'grave' (quiet pictures: quietPicture), 'calm' (its own pictures, with nothing ticked, crossed,
 * cheered or joked in them: calmPicture) or null (as it is). A death within living memory is grave and an atrocity always is; older history is calm, so that
 * Henry VIII, the Black Death and Nelson Mandela are the school questions they are. Both hold for the whole reel where its name, its first scene or two scenes tell of it.
 */
export function moods(raw) {
  const heard = [String(raw?.title ?? ''), ...(raw?.scenes ?? []).map(wordsOf)].map(told).map((text, _, all) => (['german', 'dutch'].includes(raw?.language) || isTheirs(all.join(' ')) ? text.replace(/\bdie\b/gi, ' ') : text)), [name, ...scenes] = heard.map(unharmed(heard.join('. '))), all = [name, ...scenes].join('. ');
  if (drawsNobody(raw)) return (raw?.scenes ?? []).map((scene) => (nobodyIn(scene?.picture) ? 'calm' : 'grave'));   // its own places and things, with nobody there, or else its words alone
  if (ALWAYS.test(all)) return scenes.map(() => 'grave');
  const years = yearsIn(all), war = WARS.test(all), history = HISTORY.test(all),
    part = isLife(raw) || (ANCIENT.test(all) && !TRADE.test(all));   // slavery, where it is part of somebody's story, or of the ancient world's
  const longAgo = years.length ? years.filter((year) => year < REMEMBERED).length > years.length / 2 : LONG_AGO.test(all) || BEFORE_CHRIST.test(all) || REGNAL.test(all) || (ANCIENT.test(all) && !TRADE.test(all));
  /** What `text` tells of: 'grave', 'calm', 'deaths' (many people's, of today, and nothing more: grave only where the reel is about them), or null. */
  const tells = (text) => {
    if (ATROCITY.test(part ? text.replace(SLAVES, ' ') : text) || (SORROW.test(text) && raw?.tone !== 'calm')) return 'grave';
    const one = DEATH.test(text) || NAMED_DEATH.test(text.replace(SOLD, 'it '));
    if (!one && !DEATHS.test(text)) return SOMBRE.test(text) || ATROCITY.test(text) ? 'calm' : null;
    const here = yearsIn(text);
    // its writer says it is calm, which is older history: so it is, but where somebody was killed in a year still in living memory
    if (raw?.tone === 'calm' && !years.length && OWN_KILLED.test(text)) return 'grave';
    if (raw?.tone === 'calm') return KILLED.test(text) && (here.length ? here : years).some((year) => year >= REMEMBERED) ? (one ? 'grave' : 'deaths') : 'calm';
    const past = history || (!war && (here.length ? here.every((year) => year < REMEMBERED) : longAgo));
    return past ? 'calm' : one ? 'grave' : 'deaths';
  };
  if (raw?.tone === 'grave') return scenes.map(() => 'grave');
  const found = scenes.map(tells), named = tells(name), first = [named, found[0]], heavy = (mood) => mood === 'grave' || mood === 'deaths';
  // and where one scene is grave, nobody cheers in the others: Dr King's crowd threw confetti two scenes before he was shot
  const calm = raw?.tone === 'calm' || first.some(Boolean) || found.includes('grave') || found.filter(Boolean).length > 1;
  // one line alone makes its own scene quiet, and no more ("She died on stage at her first gig"), unless it opens a reel named for whoever died
  const theirs = heavy(found[0]) && String(raw?.title ?? '').split(/[^\p{L}'\u2019-]+/u).slice(1).some((word) => /^\p{Lu}./u.test(word) && scenes[0].includes(word));
  const event = EVENT.test(name) && !SOMBRE.test(name) && found.some(heavy);
  if (heavy(named) || theirs || event || found.filter(heavy).length > 1) {
    // its writer, who read the question, says it is not: calm, then, but where it is an atrocity after all
    const calmly = TONES.includes(raw?.tone) && ![name, ...scenes].some((text) => ATROCITY.test(part ? text.replace(SLAVES, ' ') : text));
    if (!calmly || (raw.tone === 'calm' && found.filter(heavy).length > scenes.length / 2)) return scenes.map(() => 'grave');   // mostly dark is dark throughout
  }
  // the dead of today are told of quietly wherever the reel is calm, and are only said in one about something else (road deaths, in why there are speed limits)
  return found.map((mood) => (mood === 'grave' || (mood === 'deaths' && calm && raw?.tone !== 'plain') ? 'grave' : mood || calm ? 'calm' : null));
}

/** Which scenes of reel `raw` are grave, in order. */
export const graveScenes = (raw) => moods(raw).map((mood) => mood === 'grave');

// ---------- the calm pictures ----------

/** Marks that judge, which nothing in a calm scene has. */
const JUDGES = new Set(['tick', 'cross']);
/** Things that do erupt, where that is what happened. */
const ERUPTS = /volcano|geyser|mountain/;

/** Things that are of somebody, whoever they are of. */
const LIKENESS = /(?:^|-)(?:statue|bust|portrait|person|man|woman|prophet|angel|soldier|army|crowd|family)(?:-|$)/;
/** Picture `p` with nobody in it at all, nor what they do or is done to them, or null where nothing is left to show (drawsNobody). */
export function nobodyIn(p) {
  if (!p || typeof p !== 'object') return null;
  const him = new RegExp(PROPHET, 'i'), someone = (name) => typeof name === 'string' && (name === 'reelie' || isSomebody(name) || LIKENESS.test(name) || him.test(name));
  const ofHim = (th) => th.rows !== undefined || someone(th.is) || him.test(th.label ?? '');   // what a reel draws for itself could be anybody
  if (p.type === 'stage' && Array.isArray(p.things)) {
    const things = p.things.filter((th) => !ofHim(th)), gone = new Set(p.things.filter(ofHim).map((th) => th.id));
    return things.length ? { ...p, things, moves: (p.moves ?? []).filter((m) => !['who', 'on', 'from', 'to', 'what'].some((key) => gone.has(m[key])) && !someone(m.what)) } : null;
  }
  if (Array.isArray(p.items) && p.items.some((item) => item?.icon)) { const items = p.items.filter((item) => !someone(item.icon)); return items.length ? { ...p, items } : null; }
  if (p.bad && p.good) return someone(p.bad.icon) || someone(p.good.icon) ? null : p;
  return p.type === 'sprite' || p.type === 'image' ? null : p;   // nobody can say who is in one of these
}

/** What tells somebody to get help, where which is right matters more than how quietly it is said: "Leave them alone" and "Call 999 now" stood side by side, with nothing to tell them apart (25 Dec 2026). */
const HELP = /(?:^|[^£$€\d.,])(?:999|112|111|911|9-1-1|988|116 ?123)(?=[.!?,;:)]|$| (?:now|if|for|or|and|straight|at|in|when|first|immediately|on|free|any)\b)|\b0[38]\d{2} ?\d{2,}|\b(?:(?:call|ring|phone) (?:for (?:help|an ambulance)|an ambulance|the police|samaritans|childline)|(?:call|ring|phone|text|dial) (?:or (?:call|ring|phone|text) )?(?:shout\b|\d\d)|samaritans|childline|helplines?)|(?:^|[.:!] )get (?:out|help)\b/i;
/** And what else somebody is told to do, in the first word of it: "Let them sleep it off" and "Stay with them" had lost what tells them apart as well. */
const ADVICE = /^(?:please |always |never |do not |don.t |just )?(?:stay|start|ring|call|phone|text|tell|ask|talk|speak|give|get|go|keep|save|check|use|put|push|press|lay|lie|sit|stand|hold|open|move|turn|leave|wait|let|listen|say|write|send|take|make|find|see|visit|read|report|stop|cover|cool|wash|wear|pull|help|show|praise|shout|offer|remember|delete|ignore|hide|share|apply|register|claim|pay|book|drink|eat|rest|sleep|carry|try|look|bring|plan|change|run|walk|grab|climb|crawl|shake|slap|tip|wake|begin|count|breathe|squeeze|copy|fill|sign|post|dial|block|do cpr|cpr)\b/i;
/** Whether what is said on `labels` tells somebody what to do, so that which is right has to be seen. */
const advises = (...labels) => labels.some((label) => HELP.test(label ?? '')) || (labels.length > 0 && labels.map((label) => String(label ?? '').trim()).every((label) => ADVICE.test(label) || plainly(label)));
/** Words for anybody at all, of whom nothing is ticked or crossed. */
const PERSONS = /\b(?:kings?|queens?|princ\w+|popes?|emperors?|lords?|nobles?|bishops?|priests?|slaves?|servants?|masters?|people|persons?|everyone|everybody|nobody|m[ae]n|wom[ae]n|child(?:ren)?|kids?|bab(?:y|ies)|boys?|girls?|famil(?:y|ies)|jews?|muslims?|christians?|catholics?|protestants?|witch(?:es)?|soldiers?|army|armies|rebels?|enem(?:y|ies)|allies|police|workers?|owners?|settlers?|natives?|refugees?|migrants?|immigrants?|poor|rich)\b/i;
/** A plain thing with an article or an amount before it, and nobody's name nor anybody in it: "10 tablets", "A photocopy". Of two of those, which is right is something to do, and says nothing of anybody. */
const plainly = (label) => /^(?:[Aa]n? |[Tt]he |[Nn]o |\d[\d,.]* ?|\p{Lu}[\p{Ll}-]+ )\p{Ll}[^\p{Lu}]*$/u.test(label) && !/\b(?:li(?:fe|ves)|dead|deaths?|died|killed|victims?|souls?)\b/i.test(label) && !PERSONS.test(label);
/** A choice that is somebody's own to make, where neither is wrong: "It is up to you". */
const CHOICE = /\b(?:up to (?:you|them)|(?:your|their) (?:own )?choice|you (?:can )?(?:choose|decide)|whichever|either (?:is|way|one))\b/i;
/** A heading that asks for the wrong answer, under which the right one says the opposite ("What not to do"); and one that says when, which goes with what to do whatever is in it: "If they are not breathing". */
const TURNED = /(?:^|[^\p{L}])(?:not|never|don.t|avoid|mistakes?|wrong|myths?|worst|risky|dangerous|bad|instead of|nicht|nie|falsch|fehler|pas|jamais|erreurs?|no|nunca|errores|non|mai|errori?|não|erros?|niet|nooit|fouten|peidiwch)(?=[^\p{L}]|$)/iu;
const TO_DO_WHEN = /^\s*(?:if|when|once|while|until|after|before|as soon as|in an emergency|wenn|si|quand|cuando|se|quando|als)\b/i;
/** Smiling faces, jokes and parties, which no calm scene has either; and what is said in a bubble only to raise a smile: "zzz" from a dog being put to sleep (24 Dec 2026). */
const JOLLY = new Set(['reelie', 'happy-face', 'laughing-face', 'smile', 'joke-glasses', 'clown-mask', 'red-nose', 'funny-hat', 'party-hat', 'party-popper', 'confetti', 'confetti-ball', 'balloon-dog']);
const FUNNY = /^\W*(?:z{2,}|(?:ha|hee|ho|he){2,}|(?:ha|hee|ho|he)(?:\W+(?:ha|hee|ho|he))+|lol)\b/i;

/** Picture `p` with nothing ticked or crossed, nobody cheering, no confetti, nothing jolly (Reelie, a smiling face) and nothing bursting but a volcano: for a calm scene. */
export function calmPicture(p) {
  if (!p || typeof p !== 'object') return p;
  if (p.type === 'compare' && !CHOICE.test(p.heading ?? '') && advises(p.bad?.label, p.good?.label)) return p;
  if (p.type === 'list' || p.type === 'compare') return { ...p, calm: true };
  if (p.type !== 'stage' || !Array.isArray(p.things)) return p;
  // a smile that is one of two answers is what it says, beside the face that is the other: "Say it out loud" was taken from beside "Bottle it up" (25 Dec 2026)
  const face = (th) => /(?:^|-)(?:face|smile)$/.test(th.is ?? '') && String(th.label ?? '').trim(), answers = p.things.filter(face).length > 1;
  const jolly = (th) => JOLLY.has(th.is) && !(answers && face(th)), things = p.things.some((th) => !jolly(th)) ? p.things.filter((th) => !jolly(th)) : p.things, gone = new Set(p.things.filter((th) => !things.includes(th)).map((th) => th.id));
  const is = (id) => p.things.find((th) => th.id === id)?.is ?? '';
  const marked = new Set((p.moves ?? []).filter((m) => m.do === 'mark' && JUDGES.has(m.with)).map((m) => m.on)), help = advises(...p.things.filter((th) => marked.has(th.id)).map((th) => th.label)) || (answers && p.things.every((th) => !marked.has(th.id) || face(th))) || p.things.some((th) => HELP.test(th.label ?? ''));
  const stays = (m) => m.do !== 'cheer' && !(m.do === 'mark' && JUDGES.has(m.with) && !help) && !(m.do === 'burst' && !ERUPTS.test(is(m.on))) && !(m.do === 'fall' && m.what === 'confetti') && !(m.do === 'say' && FUNNY.test(m.text ?? ''))
    && !(m.do === 'pour' && isSomebody(is(m.to)))   // the fire hoses turned on Dr King's marchers were a watering can tipped over somebody's head
    && !['who', 'on', 'from', 'to', 'what'].some((key) => gone.has(m[key]));
  return { ...p, things, moves: (p.moves ?? []).filter(stays) };
}

// ---------- the quiet pictures ----------

const BACK = '#10141d', INKY = '#05070b', PALE = '#d9d6cc', SOFT = '#9aa1ad';
/**
 * The things a grave scene may have in it, by name: what stands still and says what happened, or remembers it, of every faith alike. Each was looked at by eye
 * in the dark: `ruins` are a Roman temple's, `box-of-belongings` is for leaving an office and `cross` is a wrong mark, so none of them is here.
 */
export const QUIET = new Set(['candle', 'lantern', 'map', 'globe', 'railway-track', 'barbed-wire', 'gate', 'fence', 'wire-fence', 'prison', 'shackles', 'chain',
  'gravestone', 'grave-flower', 'war-grave', 'war-memorial', 'poppy', 'flower', 'wreath', 'ribbon', 'aids-ribbon', 'bell', 'statue',
  'letter', 'document', 'scroll', 'petition', 'book', 'diary', 'law-book', 'newspaper', 'photo', 'picture-frame', 'calendar', 'clock', 'scales-of-justice', 'courthouse',
  'suitcase', 'shoe', 'key', 'old-key', 'house', 'broken-house', 'rubble', 'tent', 'refugee-camp', 'hospital', 'parcel', 'school', 'potato-plant', 'olive-tree', 'olive-branch',
  'ocean-liner', 'ship', 'sailing-ship', 'boat', 'church', 'mosque', 'synagogue', 'hindu-temple', 'gurdwara', 'pagoda',
  'star-of-david', 'crescent-and-star', 'crucifix', 'bible', 'quran', 'torah-scroll', 'menorah', 'prayer-beads']);
const isQuiet = (name) => QUIET.has(name) || /^map-of-|-map$/.test(name ?? '');
/** How many of a scene's things a grave scene shows as pictures, and how many as their words alone. */
const shownIn = (scene) => { const things = (scene?.picture?.things ?? []).filter((th) => th?.is !== 'reelie'), pictures = things.filter((th) => isSomebody(th?.is) || isQuiet(th?.is)).length; return { pictures, words: things.length - pictures }; };
/**
 * Reel `after`, whose pictures somebody looked at and changed since it was `before` (the swapper, the critic), with each grave scene that lost by it as
 * it was: a suitcase became a refugee camp and a fence a barricade, which such a scene did not show, and words stood there alone. It
 * had happened in 43 of 86 dark trial cartoons (24 Dec 2026). The same reel where none lost.
 */
export function stillKept(before, after) {
  if (after === before || !Array.isArray(after?.scenes)) return after;
  const grave = graveScenes(after), drawings = { ...(after.drawings ?? {}) };
  const scenes = after.scenes.map((scene, i) => {
    const was = before?.scenes?.[i];
    if (!grave[i] || was?.picture?.type !== 'stage' || scene.picture === was.picture) return scene;
    const [then, now] = [shownIn(was), shownIn(scene)];
    if (scene.picture?.type === 'stage' && now.pictures >= then.pictures && now.words <= then.words) return scene;
    const { place, things = [], moves = [] } = was.picture;   // and what is sent from one to another: without it the reel would not play at all
    for (const name of [place, ...things.map((thing) => thing?.is), ...moves.map((move) => move?.what)]) if (Object.hasOwn(before.drawings ?? {}, name)) drawings[name] = before.drawings[name];
    return { ...scene, picture: was.picture };
  });
  return scenes.every((scene, i) => scene === after.scenes[i]) ? after : { ...after, scenes, ...(Object.keys(drawings).length ? { drawings } : {}) };
}
const CHILD = new Set(['girl', 'boy', 'baby', 'children']);
/** A candle, lit: the one thing every grave reel has to hand. */
const CANDLE = {
  rows: ['......k......', '.....kok.....', '....koook....', '...kooyook...', '...koyyyok...', '...koyyyok...', '...kooyook...', '....koook....', '.....kkk.....', '..kkkkkkkk...', '.kcccccccck..', '.kwcwwcwcck..', '.kwcwwcwcck..', '.kwcwwcwcck..', '.kwcwwcwcck..', '.kwwwwcwcck..', '.kwwwwwwcck..', '.kwwwwwwcck..', 'kkwwwwwwcckk.', 'kyyyyyyyyyyk.', '.kSSSSSSSSk..', '..kkkkkkkk...'],
  colours: { S: '#a9762f' }
};

const channels = (hex) => { const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
/** Colour `a`, `k` of the way to colour `b`. */
const mixed = (a, b, k) => { const [x, y] = [channels(a), channels(b)]; return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')}`; };
/** A colour with most of its brightness of colour gone, as an old photograph is. */
const faded = (hex) => { const [r, g, b] = channels(hex), v = Math.round(r * 0.3 + g * 0.59 + b * 0.11).toString(16).padStart(2, '0'); return mixed(mixed(hex, `#${v}${v}${v}`, 0.72), PALE, 0.12); };
/** How light a colour is, and how far one stands off the backdrop, from 1 (not at all) to 21, as the web's rules for contrast count it. */
const light = (hex) => { const [r, g, b] = channels(hex).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const offBack = (hex) => (Math.max(light(hex), light(BACK)) + 0.05) / (Math.min(light(hex), light(BACK)) + 0.05);
/** Colour `hex`, faded, and lightened towards a pale one of its own until it stands off the backdrop by `least`: a blue stays blue. */
const lifted = (hex, least) => { const pale = mixed(hex, '#ffffff', 0.7); let c = faded(hex); for (let i = 0; offBack(c) < least && i < 40; i++) c = mixed(c, pale, 0.08); return c; };
/** The colours of a drawing's `rows` in the dark, by letter: faded, and light enough to be seen: what most of it is drawn in the most, and its outline the least, though a church's cross is nothing else. The Star of David was slate on near black, and looked defaced (24 Dec 2026). */
function darkColours(rows, colourOf) {
  const count = {};
  for (const ch of rows.join('')) if (ch !== '.' && ch !== ' ') count[ch] = (count[ch] ?? 0) + 1;
  const outline = (ch) => light(colourOf(ch)) < 0.02, [main] = Object.keys(count).filter((ch) => !outline(ch)).sort((a, b) => count[b] - count[a]);
  return Object.fromEntries(Object.keys(count).map((ch) => [ch, lifted(colourOf(ch), outline(ch) ? 2 : ch === main ? 4.5 : 3)]));
}

/** Somebody said to have died, themselves: "he was shot", never "his brother was shot" or "he heard that people had died". */
const DIED = '(?:died|was (?:\\w+ly )?(?:shot|killed|murdered|assassinated|executed|hanged)|took (?:his|her) own life)\\b';
const HE_DIED = new RegExp(`\\b(?:he|she)\\b((?:(?!\\b(?:people|men|women|children|others?|(?:his|her|their|a) (?!own)|when|while|after|before|until|because|since|where|if|that|as)\\b)[^.!?]){0,80})\\b${DIED}`, 'gi');
/** Whether `says` tells that he or she died, and not somebody named there: "He was 15 when Diana died" stood under a candle beside him, who is alive (25 Dec 2026). */
const heDied = (says) => [...says.matchAll(HE_DIED)].some(([, between]) => !/(?:^|\s)(?!I\b)\p{Lu}[\p{L}'\u2019-]+\s*$/u.test(between));

/** Whose death scene `scene` of reel `raw` tells of, where it is plainly one real person's: the one name on somebody in it, or else the one named most, or null. */
export function mourned(raw, scene) {
  const says = told(wordsOf(scene)), named = namesOf(raw).maybe, on = (one) => (one?.picture?.things ?? []).filter((th) => isSomebody(th?.is) && named(th.label)).map((th) => th.label.trim());
  const here = [...new Set(on(scene))], all = (raw?.scenes ?? []).flatMap(on), often = (label) => all.filter((one) => one === label).length;
  const who = here.length ? here[0] : all.sort((a, b) => often(b) - often(a))[0];
  if (here.length > 1 || !who) return null;
  return heDied(says) || new RegExp(`${words(who).at(-1)} (?:\\w+ly )?${DIED}`).test(says) ? who : null;
}

/** How the whole of a reel is told, for what stands round it (its wait, the end of its film): 'grave', 'calm' where nobody cheers in it, though one scene of it may be grave, or null for any other. */
export function toldAs(raw) {
  return toldBy(moods(raw));
}

/** The same, of a reel whose moods (moods) are known. */
export function toldBy(found) {
  return !found.length || !found.every(Boolean) ? null : found.every((mood) => mood === 'grave') ? 'grave' : 'calm';
}

/** The labels in a reel that name somebody real, for a picture of it that is drawn without its words (a reel's wait). */
export function realIn(raw) {
  const named = namesOf(raw).maybe, labels = new Set();
  const look = (part) => { for (const [key, value] of Object.entries(part ?? {})) { if (value && typeof value === 'object') look(value); else if (key === 'label' && typeof value === 'string' && named(value)) labels.add(value); } };
  for (const scene of raw?.scenes ?? []) look(scene?.picture);
  return [...labels].filter((label) => label.length <= REAL_MAX.letters).slice(0, REAL_MAX.count);
}

/** What stands in a grave scene for `thing` ({ is, label }): somebody as a grey figure, a quiet thing as it is with its colours faded, anything else as its words alone, or null. */
function quietThing({ is, label }, drawn, people) {
  const name = typeof label === 'string' && label.trim() ? { label: label.trim() } : {};
  if (is === 'reelie') return null;   // who has no part in this
  if (!people && (isSomebody(is) || ['statue', 'candle'].includes(is))) return name.label ? name : null;
  if (isSomebody(is)) return { rows: PEOPLE.person.rows, colours: { F: FIGURE, C: FIGURE, T: FIGURE }, small: CHILD.has(is), ...name };
  if (is === 'candle') return { ...CANDLE, ...name };
  const drawing = isQuiet(is) ? drawingOf(is, drawn) ?? (Object.hasOwn(ICONS, is) ? { rows: ICONS[is] } : null) : null;
  if (!drawing?.rows || isBlankCard({ drawing })) return name.label ? name : null;   // a map nobody has drawn (Wales, for Aberfan) is its name, not an empty white square
  return { rows: drawing.rows, colours: darkColours(drawing.rows, (ch) => drawing.colours?.[ch] ?? PALETTE[ch] ?? PALE), ...name };
}

/** A number to ring and a sum, which have four figures together too: "Ring Childline free on 0800 1111" was shown as a large 1111 (25 Dec 2026). */
const NO_YEAR = /\b0\d{2,4}(?:[ -]?\d{3,4}){1,2}\b|[£€$] ?\d[\d,.]*/g;

/**
 * The quiet picture for a scene: what its own picture says in words (a title, a name on a list, a line of a table), or the still things and people from
 * it, each number over whoever it counts, or else the year it says and its name; without `people`, their names alone (drawsNobody). Where it tells of one real person's death in a reel of
 * something else (`who`: mourned), it is always them and a candle. { big, sub, lines, row, candle }, for quiet() to draw.
 */
export function quietPicture(scene, drawn = {}, people = true, who = null) {
  if (who && people) return { row: [quietThing({ is: 'person', label: who }, drawn, people), { ...CANDLE }] };
  const p = scene?.picture ?? {}, text = (value) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);
  const year = wordsOf(scene).replace(NO_YEAR, ' ').match(/\b1\d{3}\b|\b20[0-2]\d\b/)?.[0], name = text(scene?.title) ?? text(scene?.caption) ?? '';
  if (p.type === 'title') return { big: text(p.text) ?? name, sub: text(p.sub), candle: people && !HELP.test(`${p.text ?? ''}. ${p.sub ?? ''}`) };   // a candle is for the dead: it stood under "Ring 116 123"
  if (p.type === 'big') return { big: text(p.text) ?? name, sub: text(p.sub) };
  // what to do, by itself, and when to do it: "Stay with them" stood over its own heading, "What not to do" (25 Dec 2026)
  if (p.type === 'compare' && (HELP.test(p.good?.label ?? '') || (!CHOICE.test(`${p.heading ?? ''}. ${wordsOf(scene)}`) && advises(p.bad?.label, p.good?.label)))) return { big: text(p.good.label), sub: TURNED.test(p.heading ?? '') && !TO_DO_WHEN.test(p.heading) ? undefined : text(p.heading) };
  if (p.type === 'list' && Array.isArray(p.items)) return { heading: text(p.heading), lines: p.items.map((item, i) => (p.numbered && !/^\d+[.)]/.test(item) ? `${i + 1}. ${item}` : String(item))) };
  if (p.type === 'table' && Array.isArray(p.rows)) return { heading: text(p.heading), lines: p.rows.map((row) => row.map((cell, i) => (i && row.length > 2 && text(p.columns?.[i]) ? `${p.columns[i].trim()}: ${cell}` : cell)).join('  -  ')) };
  // how many, where the stage counts them, each over its own thing: Sharpeville's 69. A number by itself was taken for whoever stood next to it (25 Dec 2026)
  const counts = new Map(p.type === 'stage' ? (p.moves ?? []).filter((m) => m.do === 'count' && ['number', 'string'].includes(typeof m.to)).map((m) => [m.on, typeof m.to === 'number' ? countSays({ ...m, cue: `${m.cue ?? ''} ${wordsOf(scene)}` }) : `${m.before ?? ''}${m.to}${m.after ?? ''}`]) : []);
  // and of a choice about help, never what is crossed out, as nothing here is
  const marks = p.type === 'stage' ? (p.moves ?? []).filter((m) => m.do === 'mark' && JUDGES.has(m.with)) : [], named999 = (label) => HELP.test(label ?? '');
  const wrong = p.type === 'stage' && (p.things.some((th) => named999(th.label)) || (!CHOICE.test(wordsOf(scene)) && advises(...p.things.filter((th) => marks.some((m) => m.on === th.id)).map((th) => th.label))));
  // "No aspirin" is right as it is, with a cross on it
  const crossed = new Set(wrong ? marks.filter((m) => m.with === 'cross' && !/^(?:no|not|never|don.t|do not)\b/i.test(p.things.find((th) => th.id === m.on)?.label ?? '')).map((m) => m.on) : []);
  const things = p.type === 'stage' ? p.things.filter((th) => !crossed.has(th.id)) : Array.isArray(p.items) ? p.items.map((item) => ({ is: item?.icon, label: item?.label })) : [p.bad, p.good].filter(Boolean).map((side) => ({ is: side.icon, label: side.label }));
  const made = (things ?? []).map((thing) => {
    const shown = quietThing(thing, drawn, people), count = counts.get(thing.id);
    return count === undefined ? shown && { ...shown, somebody: isSomebody(thing.is) } : { ...shown, count, somebody: isSomebody(thing.is) };
  }).filter(Boolean);
  const all = made.filter((one) => one.rows || one.label || !made.some((other) => other.label));   // a number of what is not named or drawn would be taken for the next one's
  // two grey figures with one name beside somebody else's, or one with none beside those who have theirs, tell nothing; and where nobody and nothing has a name, a figure alone says nothing
  const names = new Set(all.filter((one) => one.somebody && one.label).map((one) => one.label));
  const again = (one, n) => !one.count && (one.somebody ? names.size > 1 : !one.rows) && all.some((other, m) => other.label === one.label && (other.somebody || !one.somebody) && (other.count || m < n));
  const named = all.filter((one, n) => (one.label || one.count) && !again(one, n));
  if (named.length) {
    const nameless = all.filter((one) => !one.label && !one.count && (!one.somebody || !names.size)), first = [...named.filter((one) => named999(one.label)), ...named.filter((one) => one.count), ...named.filter((one) => !one.count && one.somebody), ...named.filter((one) => !one.count && !one.somebody), ...nameless];
    const shown = [...new Set(first)].slice(0, Math.max(3, Math.min(4, named.length)));
    return { row: all.filter((one) => shown.includes(one)).map(({ somebody: _, ...one }) => one) };
  }
  return year ? { big: year, sub: name === year ? text(scene?.caption) : name } : { big: name, candle: people && !HELP.test(name) };
}

const clamp01 = (k) => Math.max(0, Math.min(1, k));

/** Draws quiet picture `q` at `t`: each part fades slowly in, one after another, and then nothing moves. */
export function quiet(t, px, q) {
  const { W, H } = px, seen = (i) => (px.still ? 1 : clamp01((t - 0.2 - i * 0.9) / 1.4));
  const ink = (colour, i) => mixed(BACK, colour, seen(i));
  px.rect(BACK, 0, 0, W, H);
  /** Words in the middle, over as many lines as they need, from `y` down: where they end. */
  const say = (words, y, size, colour, i, most = 3) => {
    let s = size;
    while (s > 12 && px.wrap(words, W - 40, s).length > most) s -= 2;
    const lines = px.wrap(words, W - 40, s);
    lines.forEach((line, n) => px.text(line, W / 2, y + n * (s + 2), s, ink(colour, i), 'center'));
    return y + lines.length * (s + 2);
  };
  const put = (thing, cx, foot, sc, i) => {
    const colours = Object.fromEntries([...new Set(thing.rows.join(''))].filter((ch) => ch !== '.' && ch !== ' ').map((ch) => [ch, ink(ch === 'k' && !thing.colours.k ? INKY : thing.colours[ch] ?? PALETTE[ch] ?? PALE, i)]));
    px.sprite(thing.rows, Math.round(cx - (thing.rows[0].length * sc) / 2), Math.round(foot - thing.rows.length * sc), sc, false, colours);
  };
  if (q.lines) {
    const top = q.heading ? say(q.heading, 14, 14, SOFT, 0, 1) + 8 : 14, each = Math.min(30, Math.floor((H - top - 10) / q.lines.length)), size = Math.max(10, Math.min(18, each - 6) & ~1);
    const from = top + Math.max(0, Math.floor((H - top - 10 - each * q.lines.length) / 2));
    q.lines.forEach((line, i) => { let s = size; while (s > 10 && px.textW(line, s) > W - 24) s -= 2; px.text(line, W / 2, from + i * each, s, ink(PALE, i + 1), 'center'); });
    return;
  }
  if (q.row) {
    const slot = W / q.row.length, counted = q.row.map((one) => one.count).filter(Boolean);
    let much = 32;   // every number the same size, or 1,200 stands larger than 70,000
    while (much > 12 && counted.some((one) => px.textW(one, much) > slot - 8)) much -= 2;
    const room = q.row.some((one) => one.count) ? 86 : 104;   // everybody in it the same size, with a number over them or not
    q.row.forEach((thing, i) => {
      const cx = slot * (i + 0.5);
      const wide = thing.rows?.[0].length, tall = thing.rows?.length, fits = thing.rows && Math.max(1, Math.min(4, Math.floor((slot - 14) / wide), Math.floor(room / tall)) - (thing.small ? 1 : 0));
      if (thing.count) {   // how many died is said large, over whoever they were
        px.text(thing.count, cx, (thing.rows ? 124 - tall * fits : 74) - much, much, ink(PALE, i), 'center');
        if (!thing.rows && !thing.label) return;
      }
      if (!thing.rows) {   // its words alone, where a thing would stand
        let s = !thing.count && /^[\d,.]+\+?$/.test(thing.label) && !/^(?:1\d|20)\d\d$/.test(thing.label) ? 44 : 20;   // how many died is said large, a year is not
        while (s > 12 && (px.wrap(thing.label, slot - 14, s).length > 3 || thing.label.split(/\s+/).some((word) => px.textW(word, s) > slot - 10))) s -= 2;
        const lines = px.wrap(thing.label, slot - 14, s);
        lines.forEach((line, n) => px.text(line, cx, (thing.count ? 76 : 84 - Math.round((lines.length * (s + 2)) / 2)) + n * (s + 2), s, ink(PALE, i), 'center'));
        return;
      }
      put(thing, cx, 128, fits, i);
      if (!thing.label) return;
      let s = 16;
      while (s > 10 && px.wrap(thing.label, slot - 8, s).length > 2) s -= 2;
      px.wrap(thing.label, slot - 8, s).slice(0, 2).forEach((line, n) => px.text(line, cx, 136 + n * (s + 1), s, ink(PALE, i), 'center'));
    });
    return;
  }
  const foot = say(q.big, q.candle ? 22 : 52, 32, PALE, 0, 2);
  if (q.sub) say(q.sub, foot + 4, 14, SOFT, 1, 2);
  if (q.candle) put(CANDLE, W / 2, H - 8, H - 8 - foot - (q.sub ? 36 : 6) >= 66 ? 3 : 2, 1);
}
