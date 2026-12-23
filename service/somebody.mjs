// The people a reel names by what they do or who they are, and how each is drawn.
//
// Nobody in the bank is a person, so a thing a reel calls "police", "judge" or "customer" was
// a plain card with its label, however often it was asked for. The player draws people itself:
// this says which of its people each such name is, and which of their outfits (WEARS in
// src/library.js) they wear, for fill in bank.mjs to put on the stage in the card's place.
//
// A name is here only where it means somebody and nobody is shown as what they may not be:
// - it is `person`, the outline who may be anyone, unless the word itself says who ("king",
//   "policewoman", "grandma"), as whoever writes a reel is told too (PEOPLE_ADVICE in mcp.mjs);
// - a word that as often means something else in an explainer is left out, and looked for as
//   any thing is: a conductor carries electricity, a pilgrim may be on the Hajj, a queen may be
//   a bee, and a coach, a trainer or a monarch is no more a person than a bus, a shoe or a butterfly;
// - nobody is dressed by where they are from ("Japanese", "Arab"), and no prophet, god or holy
//   person of a living faith is drawn for a word.
// What the bank has a picture of under a name is that picture (somebodyFor in bank.mjs), and
// `npm run bank -- check` keeps the lists from claiming a name that is here.
import { WEARS } from '../src/library.js';

/** The outfits whose own names mean something else as often as whoever wears them, so they are nobody's name. */
export const NOT_A_NAME = Object.freeze(['everyday', 'habit', 'camouflage', 'pilgrim', 'conductor', 'flapper', 'alice', 'dorothy', 'cheshire-cat', 'catrina']);

/**
 * The outfits that are clothes the bank may have a picture of with nobody in them: named as a thing, they are that picture,
 * unless the reel labels one as somebody ("Driver", for a racing-suit), when somebody is wearing them (fill in bank.mjs).
 */
export const CLOTHES = Object.freeze(['racing-suit', 'spacesuit', 'suit', 'apron', 'overalls', 'scrubs', 'school-uniform', 'sports-kit', 'winter-coat', 'royal-robe', 'armour', 'ball-gown', 'period-coat', 'period-dress', 'ancient-robe', 'protective-suit', 'hospital-gown', 'wedding-dress', 'pyjamas', 'wetsuit', 'trench-coat', 'sari', 'thobe', 'hijab', 'kimono', 'kilt', 'monk-robe', 'lederhosen', 'hanbok', 'ao-dai', 'dirndl', 'qipao', 'barong', 'folk-dress', 'native-american-dress', 'sparkly-stage-outfit', 'gele', 'agbada', 'galabeya', 'xhosa-dress']);

/** What whoever wears each outfit is called, beside the outfit's own name: each as one of them, as fill looks up a name in both ways. */
export const WORN_BY = Object.freeze({
  'doctor-coat': ['doctor', 'gp', 'physician', 'surgeon', 'medic', 'scientist', 'researcher', 'lab technician', 'pharmacist'],
  nurse: ['midwife', 'matron'],
  scrubs: ['vet', 'veterinarian', 'dental nurse', 'hospital worker', 'healthcare worker', 'health worker'],
  'hi-vis': ['road worker', 'railway worker', 'rail worker', 'steward', 'refuse collector', 'bin man', 'binman'],
  builder: ['construction worker', 'engineer', 'civil engineer', 'bricklayer', 'roofer', 'site manager', 'building worker'],
  suit: ['businessman', 'businesswoman', 'businessperson', 'business person', 'banker', 'bank manager', 'manager', 'executive', 'ceo', 'boss', 'politician', 'mp', 'prime minister', 'president', 'office worker', 'accountant', 'lawyer', 'solicitor', 'attorney', 'estate agent', 'salesperson', 'salesman', 'saleswoman', 'diplomat'],
  chef: ['cook'],
  apron: ['shopkeeper', 'shop assistant', 'shop worker', 'cashier', 'barista', 'grocer', 'greengrocer', 'market trader', 'stallholder', 'cafe worker'],
  overalls: ['mechanic', 'car mechanic', 'plumber', 'electrician', 'handyman', 'carpenter', 'joiner', 'factory worker', 'gas engineer', 'heating engineer', 'repairman'],
  police: ['police officer', 'policeman', 'policewoman', 'traffic police', 'cop', 'constable'],
  firefighter: ['fireman', 'firewoman', 'fire fighter'],
  postie: ['postman', 'postwoman', 'postal worker', 'mailman', 'mail carrier', 'courier', 'delivery driver', 'delivery person', 'delivery man', 'delivery woman'],
  'winter-coat': ['polar explorer', 'arctic explorer'],
  'sports-kit': ['footballer', 'football player', 'soccer player', 'athlete', 'sportsperson', 'sportsman', 'sportswoman'],
  goalkeeper: ['goalie'],
  'american-football': ['american football player', 'quarterback'],
  camouflage: ['soldier', 'infantryman', 'army', 'troop'],
  'royal-robe': ['king', 'emperor', 'empress', 'prince', 'princess'],
  armour: ['knight', 'medieval knight', 'medieval soldier'],
  barrister: ['prosecutor', 'defence lawyer', 'defense lawyer'],
  officer: ['pilot', 'airline pilot', 'captain', 'ship captain', 'sea captain', 'admiral', 'naval officer', 'navy officer'],
  sailor: ['seaman', 'navy sailor'],
  habit: ['monk', 'nun'],
  referee: ['umpire', 'match official'],
  'period-coat': ['founding father', 'nobleman'],
  clergy: ['priest', 'vicar', 'pastor', 'clergyman', 'preacher', 'reverend', 'chaplain'],
  toga: ['roman senator', 'roman citizen', 'roman emperor', 'ancient roman'],
  'ancient-robe': ['ancient greek', 'greek philosopher'],
  'racing-suit': ['racing driver', 'race car driver', 'racing car driver', 'f1 driver', 'formula 1 driver', 'formula one driver', 'motorcyclist', 'biker'],
  superhero: ['super hero'],
  'period-dress': ['victorian woman', 'victorian lady'],
  graduate: ['professor'],
  wizard: ['sorcerer', 'warlock'],
  prisoner: ['inmate', 'convict'],
  paramedic: ['ambulance worker', 'emt', 'first aider'],
  'protective-suit': ['hazmat worker', 'cleanroom worker'],
  'hospital-gown': ['patient', 'hospital patient'],
  'wedding-dress': ['bride'],
  'black-tie': ['groom', 'bridegroom'],
  cowboy: ['cowgirl'],
  magician: ['conjurer', 'conjuror', 'illusionist'],
  mayor: ['mayoress', 'lord mayor'],
  wetsuit: ['diver', 'scuba diver', 'deep sea diver', 'surfer', 'snorkeller', 'snorkeler'],
  kimono: ['geisha'],
  'santa-suit': ['santa', 'santa claus', 'father christmas'],
  'monk-robe': ['buddhist monk', 'tibetan monk'],
  pharaoh: ['egyptian pharaoh', 'egyptian king'],
  piper: ['bagpiper'],
  kilt: ['highlander'],
  'roman-soldier': ['legionary', 'roman legionary', 'centurion', 'gladiator'],
  samurai: ['shogun', 'samurai warrior'],
  cricketer: ['cricket player', 'batsman', 'batswoman'],
  boxer: ['prizefighter'],
  bishop: ['archbishop'],
  pope: ['pontiff'],
  'judo-gi': ['judoka', 'judo player', 'karateka', 'karate fighter', 'martial artist'],
  redcoat: ['redcoat soldier'],
  farmer: ['farmhand', 'farm worker', 'rancher'],
  'ww1-soldier': ['first world war soldier', 'world war one soldier', 'wwi soldier'],
  'park-ranger': ['ranger', 'forest ranger', 'wildlife ranger', 'game warden'],
  pirate: ['buccaneer'],
  elf: ['christmas elf'],
  maid: ['housemaid'],
  waiter: ['waitress', 'butler', 'waiting staff'],
  explorer: ['archaeologist', 'palaeontologist', 'paleontologist', 'adventurer', 'naturalist'],
  fisherman: ['fisherwoman', 'fisher', 'angler'],
  guardsman: ['royal guard', 'palace guard', 'kings guard', 'queens guard'],
  beefeater: ['yeoman warder'],
  'chimney-sweep': ['chimney sweeper'],
  'stone-age': ['caveman', 'cavewoman', 'cave man', 'cave woman', 'cave person', 'neanderthal', 'early human', 'prehistoric human', 'prehistoric person', 'stone age person', 'hunter gatherer'],
  jester: ['court jester'],
  hoplite: ['spartan', 'spartan warrior', 'greek soldier', 'greek warrior'],
  beekeeper: ['bee keeper', 'apiarist'],
  ballet: ['ballerina', 'ballet dancer'],
  mariachi: ['mariachi player', 'mariachi musician'],
  lumberjack: ['woodcutter', 'forester'],
  'victorian-gent': ['victorian gentleman', 'victorian man'],
  pilgrim: ['pilgrim father', 'mayflower pilgrim'],
  archer: ['medieval archer', 'bowman', 'longbowman'],
  aviator: ['airman', 'fighter pilot', 'raf pilot', 'wartime pilot'],
  miner: ['coal miner', 'gold miner'],
  artist: ['painter'],
  detective: ['investigator', 'private detective', 'private investigator'],
  'trench-coat': ['spy', 'secret agent', 'private eye'],
  'lion-dance': ['lion dancer'],
  'dragon-dance': ['dragon dancer'],
  'thai-dance': ['thai dancer'],
  'rice-farmer': ['rice grower'],
  samba: ['samba dancer', 'carnival dancer'],
  'ancient-egyptian': ['egyptian scribe', 'scribe'],
  scout: ['boy scout', 'girl scout', 'girl guide', 'cub scout'],
  friar: ['medieval monk', 'christian monk', 'franciscan', 'abbot'],
  tennis: ['tennis player'],
  basketball: ['basketball player'],
  baseball: ['baseball player'],
  rugby: ['rugby player'],
  'ice-hockey': ['ice hockey player'],
  'snooker-player': ['pool player'],
  conductor: ['orchestra conductor', 'maestro'],
  skier: ['ski instructor'],
  hiker: ['rambler', 'backpacker', 'trekker'],
  fairy: ['tooth fairy', 'fairy godmother', 'pixie'],
  'chinese-emperor': ['emperor of china'],
  burglar: ['robber', 'bank robber', 'thief', 'bandit'],
  bellhop: ['bellboy', 'hotel porter', 'doorman'],
  janitor: ['cleaner', 'caretaker'],
  'rock-star': ['rock musician', 'guitarist'],
  violinist: ['fiddler'],
  sheriff: ['deputy sheriff'],
  shepherd: ['shepherdess', 'herdsman'],
  mermaid: ['merman'],
  weightlifter: ['bodybuilder', 'powerlifter', 'strongman'],
  blacksmith: ['farrier'],
  gardener: ['horticulturist', 'groundskeeper'],
  dj: ['disc jockey'],
  gamer: ['video gamer'],
  flamenco: ['flamenco dancer'],
  hula: ['hula dancer'],
  'chaniya-choli': ['garba dancer'],
  'crossing-patrol': ['lollipop lady', 'lollipop man', 'lollipop person', 'crossing guard'],
  decorator: ['house painter', 'painter and decorator'],
  punk: ['punk rocker'],
  mime: ['mime artist'],
  medusa: ['gorgon'],
  flapper: ['flapper girl'],
  alice: ['alice in wonderland'],
  tourist: ['sightseer', 'holidaymaker'],
  hippie: ['hippy'],
  'traffic-warden': ['parking warden', 'parking attendant'],
  cyclist: ['bike rider'],
  'delivery-rider': ['delivery cyclist', 'food courier'],
  'ice-cream-seller': ['ice cream man', 'ice cream vendor'],
  'ice-skater': ['figure skater'],
  runner: ['jogger', 'sprinter', 'marathon runner'],
  matador: ['bullfighter'],
  'medieval-lady': ['noblewoman', 'medieval woman', 'medieval princess'],
  florist: ['flower seller'],
  'flight-attendant': ['air hostess', 'stewardess', 'cabin crew'],
  viking: ['norseman', 'viking warrior'],
  welder: ['metalworker'],
  maasai: ['maasai warrior'],
  'security-guard': ['security officer', 'bouncer'],
  'sparkly-stage-outfit': ['pop star', 'pop singer'],
  catrina: ['la catrina'],
  'marching-band': ['drum major', 'marching drummer', 'band drummer', 'marching band drummer']
});

/** The names of people in no outfit of their own, by which of the player's people (or its groups of them) each is. */
export const PLAIN = Object.freeze({
  person: ['somebody', 'someone', 'anyone', 'adult', 'human', 'human being', 'character', 'customer', 'shopper', 'buyer', 'seller', 'trader', 'merchant', 'passenger', 'commuter', 'pedestrian', 'visitor', 'guest', 'neighbour', 'neighbor', 'tenant', 'landlord', 'homeowner', 'worker', 'employee', 'employer', 'colleague', 'coworker', 'volunteer', 'teacher', 'tutor', 'lecturer', 'student', 'teenager', 'teen', 'parent', 'carer', 'caregiver', 'care worker', 'social worker', 'friend', 'victim', 'witness', 'suspect', 'criminal', 'voter', 'citizen', 'taxpayer', 'journalist', 'reporter', 'author', 'writer', 'poet', 'actor', 'singer', 'dancer', 'musician', 'composer', 'celebrity', 'inventor', 'philosopher', 'historian', 'astronomer', 'architect', 'programmer', 'software developer', 'hacker', 'scammer', 'librarian', 'hairdresser', 'tailor', 'photographer', 'refugee', 'immigrant', 'migrant', 'protester', 'traveller', 'traveler', 'climber', 'mountaineer', 'driver', 'bus driver', 'taxi driver', 'lorry driver', 'truck driver', 'train driver', 'investor', 'borrower', 'older person', 'old person', 'elderly person', 'pensioner', 'rabbi', 'imam', 'peasant', 'servant', 'slave', 'enslaved person'],
  woman: ['lady', 'women', 'mum', 'mom', 'mother', 'wife', 'sister', 'aunt', 'girlfriend', 'actress', 'landlady'],
  man: ['gentleman', 'men', 'dad', 'father', 'husband', 'brother', 'uncle', 'boyfriend'],
  girl: ['daughter', 'schoolgirl'],
  boy: ['son', 'schoolboy'],
  baby: ['newborn', 'newborn baby', 'infant', 'toddler'],
  'older-woman': ['grandmother', 'grandma', 'granny', 'old woman', 'old lady', 'elderly woman'],
  'older-man': ['grandfather', 'grandad', 'granddad', 'grandpa', 'old man', 'elderly man'],
  people: ['family', 'couple', 'crowd', 'audience', 'team', 'public', 'villager', 'crowd of people', 'group of people'],
  children: ['child', 'kid', 'schoolchild', 'school child', 'schoolkid', 'pupil', 'school pupil']
});

/** Who the outfits' names and words say somebody is, where the word itself says it: anybody else is the outline, who may be anyone. One that ends in "man" or "woman" says it by that. */
const SAYS_WHO = Object.freeze({
  man: ['king', 'emperor', 'prince', 'groom', 'bridegroom', 'butler', 'emperor of china', 'chinese emperor', 'egyptian king', 'roman emperor', 'founding father', 'pilgrim father', 'uncle sam', 'victorian gent', 'zeus', 'poseidon', 'mad hatter'],
  woman: ['empress', 'princess', 'bride', 'nun', 'waitress', 'ballerina', 'geisha', 'maid', 'housemaid', 'mayoress', 'shepherdess', 'witch', 'mermaid', 'medieval lady', 'medieval princess', 'victorian lady', 'lollipop lady', 'fairy godmother', 'air hostess', 'stewardess', 'medusa', 'gorgon', 'britannia', 'flapper girl', 'cowgirl', 'lucia'],
  girl: ['girl scout', 'girl guide', 'alice in wonderland', 'red riding hood'],
  boy: ['boy scout', 'cub scout', 'peter pan', 'pinocchio', 'aladdin'],
  'older-man': ['santa suit', 'santa', 'santa claus', 'father christmas', 'father time'],
  'older-woman': ['mrs claus']
});

/** A word as several of them where that is more than an "s" (which keysOf in bank.mjs looks past): "policemen". */
const irregular = (word) => (word.endsWith('man') ? [`${word.slice(0, -3)}men`] : word.endsWith('person') ? [`${word.slice(0, -6)}people`] : []);

/** A word as several of them. */
const several = (word) => (irregular(word).length ? irregular(word) : [/[^aeiou]y$/.test(word) ? `${word.slice(0, -1)}ies` : /(s|x|ch|sh)$/.test(word) ? `${word}es` : `${word}s`]);

const saysWho = new Map(Object.entries(SAYS_WHO).flatMap(([is, words]) => words.map((word) => [word, is])));

/** Which of the player's people somebody called `word` is. */
const whoIs = (word) => saysWho.get(word) ?? (/woman$/.test(word) ? 'woman' : /man$/.test(word) ? 'man' : 'person');

/** Every name of somebody, as written and run together, and who that is: { is, wears? }. */
const NAMES = new Map();
const add = (word, who) => { for (const key of [word, word.replace(/ /g, '')]) if (!NAMES.has(key)) NAMES.set(key, Object.freeze(who)); };
for (const [wears, outfit] of Object.entries(WEARS)) {
  if (!outfit) continue;
  for (const word of [...(NOT_A_NAME.includes(wears) ? [] : [wears.replace(/-/g, ' ')]), ...(WORN_BY[wears] ?? [])]) for (const said of [word, ...irregular(word)]) add(said, { is: whoIs(word), wears });
}
for (const [is, words] of Object.entries(PLAIN)) {
  for (const word of words) {
    add(word, { is });
    // more than one of somebody who may be anyone is a group of them
    if (is === 'person') for (const said of several(word)) add(said, { is: 'people' });
  }
}

/** Who one key of a name is (keysOf in bank.mjs), as { is, wears? }: the person or group the player draws, and the outfit they wear, if one says what they do. Null for what is nobody. */
export const somebodyAt = (key) => NAMES.get(key) ?? null;

/** The names given here to somebody (WORN_BY, PLAIN), as plain words: none may be a name or word on the bank's lists. An outfit's own name may, as a bank picture of the thing itself ("scarecrow") comes first. */
export const CALLED = Object.freeze([...Object.values(WORN_BY), ...Object.values(PLAIN)].flat());
