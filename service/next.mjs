// What to offer at the end of a reel somebody was sent: two questions to tap, each with its reel ready, one on the same
// subject and one on another.
//
// Of ten made-up friends sent a reel about a cat, none watched another where it ended on "The end." and Make your own now,
// which asks for a question of one's own; with two questions there to tap, 6 and then 7 of the ten did, and 12 of those 13
// taps were on the question about cats (23 Dec 2026). So the first is about what they have just watched.
//
// Nothing is asked of anybody to choose them: a reel's subject is told by the words of its question, its name and its
// captions, and what its writer filed it under. Only questions whose reels are ready are given (Saved.offered), and only
// those the home page offers, as those are the ones whose pictures show the answer (TRY_MORE in site.mjs), so a tap plays at
// once and costs nothing.
import { sad } from '../site/js/gentle.js';
import { aboutTheirs, emergencyIn, troubleIn } from '../site/js/trouble.js';
import { has, tidied } from '../site/js/urgent.js';
import { moods, realIn } from '../src/grave.js';
import { stem, wordsOf } from './alike.mjs';
import { ORDINARY } from './moment.mjs';
import { TRY_KEPT, TRY_MORE, TRY_ONE } from './site.mjs';

/**
 * What the things to try are about, each in one: its questions, the words a reel about it uses, and what a writer may file
 * one under (TOPICS in daybook.mjs). A question new to the lists in site.mjs goes in one here (test/next.test.js).
 */
export const SUBJECTS = {
  animals: {
    topics: ['nature'],
    words: `animal cat kitten dog puppy pet bird parrot owl pigeon duck chicken hen penguin flamingo woodpecker fish shark whale dolphin octopus frog
      snake lizard chameleon tortoise spider bee wasp ant butterfly moth caterpillar firefly insect bug beetle worm snail horse cow pig sheep goat
      rabbit hamster mouse rat squirrel hedgehog fox bear lion tiger zebra elephant giraffe monkey ape dinosaur wing feather fur paw claw beak tail
      nest hive web prey species wildlife zoo`,
    questions: [
      'How do fireflies glow?', "Why don't spiders stick to their own webs?", 'Why do flamingos stand on one leg?', 'How do bees make honey?', 'How do pigeons find their way home?',
      'How do woodpeckers avoid headaches?', 'How do ants all find your picnic?', 'Why do zebras have stripes?',
      'How do chameleons change colour?', "Why don't penguins' feet freeze?", 'Why do cats knead blankets?', 'How do birds sleep without falling off?', 'Why do cats always land on their feet?'
    ]
  },
  body: {
    topics: ['health'],
    words: `body brain heart blood lung breath breathe sneeze cough yawn hiccup tickle tummy stomach muscle bone skin nerve tooth teeth tongue ear eye nose
      hair nail finger toe foot feet sleep asleep dream memory remember forget mood goosebump itch sweat blush laugh age baby hurt`,
    questions: [
      'Why do songs get stuck in your head?', "Why can't you tickle yourself?", 'Why does your tummy rumble?', 'What actually is a hiccup?', 'Why does music give you goosebumps?',
      'Why does your voice sound odd recorded?', 'Why does ice cream give you brain freeze?', 'Why is yawning catching?', 'Why do you walk in and forget why?', 'Why do your feet get pins and needles?',
      'Why do paper cuts hurt so much?', 'Why do you jolt awake as you fall asleep?', 'Why do dreams vanish when you wake up?', 'Why does time speed up as you get older?',
      'Why do fingers go wrinkly in the bath?'
    ]
  },
  food: {
    topics: ['cooking'],
    words: `food cook cooking kitchen recipe bake baking oven fry boil roast grill eat meal breakfast lunch dinner bread toast dough yeast flour cake
      biscuit egg milk cheese butter cream chocolate sugar salt pepper chilli spice mint honey fruit apple banana orange grape lemon onion garlic potato
      tomato carrot vegetable rice pasta meat chicken fish soup tea coffee caffeine cola juice drink wine beer popcorn microwave kettle pan flavour taste`,
    questions: [
      'Why does popcorn pop?', 'Why does toothpaste ruin orange juice?', 'Why does shaken cola explode?', 'Why do bananas ripen everything near them?', 'How do the holes get into Swiss cheese?',
      'Why does honey never go off?', 'How does non-stick stick to the pan?', 'Why do onions make you cry?', 'Why does chilli feel hot?', "Why don't microwaves heat the plate?",
      'Why do eggs go hard when you boil them?', 'How do they get the caffeine out of coffee?', 'Why do kettles go quiet before they boil?', 'Why does mint taste cold?',
      'How do you grow a seedless grape?', 'Why do cut apples go brown?', 'Why does toast land butter side down?'
    ]
  },
  tech: {
    topics: ['tech help'],
    words: `phone computer laptop tablet screen touchscreen app internet website online email password hacker scam software code robot printer
      wifi wi-fi signal bluetooth router download upload battery charge charger camera photo video tv television headphone speaker satnav gps keyboard
      mouse autocorrect cloud data file qr barcode chip ai update backup`,
    questions: [
      'How does noise-cancelling work?', 'How does a QR code still work when torn?', 'Why does turning it off and on again work?', 'How do you make a strong password?', 'How do touchscreens feel your finger?',
      "How does a phone know it's your face?", 'What actually is the cloud?', 'How does a video call cross the ocean?', 'How does Wi-Fi get through walls?', 'How does a whole song fit in a phone?',
      'How does a phone charge with no wire?', 'How does your phone know which way is up?', 'How do you spot a fake email?', 'How does autocorrect guess your word?',
      'Why do phones die faster in the cold?', "Why aren't keyboards in ABC order?", 'How does a barcode know the price?'
    ]
  },
  money: {
    topics: ['money', 'bills'],
    words: `money bank banknote cash coin pound dollar euro price pay paid pension saving save interest loan mortgage debt credit rent tax wage salary
      inflation insurance invest investment share stock budget shop shopping supermarket sale sell buy cost cheap expensive bill economy`,
    questions: [
      "Why can't a country just print more money?", 'How do supermarkets get you to buy more?', 'How do banks make money from savings?', 'How do vending machines know a coin?',
      'How does a small debt grow so big?', 'How does insurance make any money?', 'Why is a banknote worth anything?', 'Why do prices end in 99?', 'What actually is inflation?'
    ]
  },
  sky: {
    topics: ['weather'],
    words: `sky space star planet moon sun sunlight sunset sunrise earth mars venus jupiter saturn pluto orbit rocket astronaut satellite telescope galaxy universe
      comet asteroid meteor eclipse gravity weather rain rainbow snow ice storm thunder lightning cloud fog wind hurricane tornado sea ocean tide wave
      beach volcano lava earthquake mountain river season winter summer climate atmosphere`,
    questions: [
      'Why do stars twinkle?', 'Why can you hear the sea in a shell?', 'Why does rain smell so good?', 'Why is space dark if the Sun is so bright?', 'What if you fell into a black hole?',
      'Why is the sea salty?', "Why don't satellites fall down?", "Why isn't Pluto a planet any more?", 'How does the Moon move the sea?',
      'Why does thunder come after lightning?', 'Why does the Moon follow your car?', "Why don't clouds fall out of the sky?", 'Why can you see the Moon in the daytime?', 'Why is snow white when water is clear?', 'Why do sunsets turn red?'
    ]
  },
  home: {
    topics: ['home'],
    words: `house home room door window wall floor floorboard roof bath bathroom toilet flush tap pipe drain leak radiator boiler heating fridge
      freezer oven lamp bulb lock key soap clean cleaning laundry washing iron dust mould damp paint nail screw drill glue tape candle garden plant flower
      seed lawn weed vase cable jar`,
    questions: [
      'How does soap actually clean things?', 'Why do cables tangle themselves?', 'How do you open a stuck jar?', 'What does a candle flame actually burn?', 'Why do old books smell so good?',
      'How do you keep cut flowers alive longer?', 'Why do floorboards creak at night?', 'How does a fridge keep cold?', 'How does a key know its own lock?', 'How does a toilet flush with no power?',
      'Why does cling film cling?', 'How do you stop a door squeaking?', 'Why do radiators go under the window?', "Why doesn't glue stick to its own bottle?"
    ]
  },
  travel: {
    topics: ['travel'],
    words: `travel trip holiday plane aeroplane airport fly flying flight pilot helicopter train railway track tube bus car drive driving driver road traffic
      motorway engine wheel tyre brake bike bicycle cycle ship boat sail sailor ferry submarine compass map north bridge tunnel boomerang`,
    questions: [
      'Why do traffic jams come from nowhere?', 'How does a compass know where north is?', 'Why do boomerangs come back?', 'Why do plane windows have a tiny hole?', 'How does a plane stay up?',
      'How does a heavy ship float?', 'Why do wheels spin backwards in films?', 'How does a train steer round a bend?', 'Why do golf balls have dimples?', 'How did sailors steer by the stars?',
      'Why is the other queue always faster?'
    ]
  },
  past: {
    topics: ['history'],
    words: `history ancient roman egypt egyptian pharaoh pyramid greek viking medieval castle knight king queen empire century victorian tudor
      museum archaeology invented invention inventor calendar clock tower stonehenge`,
    questions: [
      'How did people wake before alarm clocks?', 'Why does an hour have 60 minutes?', 'Why does the Tower of Pisa lean?', 'Why is February so short?',
      'How did they keep ice before freezers?', 'How did they move the pyramid stones?'
    ]
  }
};

/**
 * A light question is out of place after a reel about these, so it ends as it did: the words of loss, illness and trouble (one in
 * its question or its name, or two among its captions, as Romans died and batteries do), and what such reels are filed under.
 */
const HEAVY = new Set(`die died dying death dead funeral grief grieving bereavement bereaved widow cancer chemotherapy tumour dementia alzheimer stroke
  miscarriage stillbirth suicide suicidal overdose addiction abuse abused assault rape violence violent murder killed war divorce eviction evicted
  bailiff bankrupt bankruptcy redundancy redundant hospital surgery diagnosis diagnosed`.split(/\s+/).map(stem));
const GRAVE = new Set(['health', 'law', 'letters and forms', 'news']);

/** How much a reel must say of a subject to be about it: a word of its question or its name is three, one of its captions, or what it is filed under, one. */
const ENOUGH = 3;
/** How many of the first that suit take their turn, so that one friend sent several reels is not asked the same each time. */
const IN_TURN = 4;
/** How many are given for each place: the page passes over one its visitor has had a reel of (watch.js). */
const EACH = 6;

const OFFERED = [...TRY_ONE, ...TRY_MORE];
/** `asked` as one question is told from another by every word of it: only its capitals, its spaces, its kind of apostrophe and the marks at its end are nothing. */
export const asWritten = (asked) => asked.toLowerCase().replaceAll('\u2019', "'").replace(/\s+/g, ' ').trim().replace(/[?!. ]{1,9}$/, '');
const LISTED = new Set([...OFFERED, ...TRY_KEPT].map(asWritten));
/** Longer than this is none of them, and is not looked at. */
const LISTED_MOST = 200;
const VOCABULARY = Object.entries(SUBJECTS).map(([name, { words, topics }]) => ({ name, topics, words: new Set(words.split(/\s+/).map(stem)) }));
const SUBJECT_OF = new Map(Object.entries(SUBJECTS).flatMap(([name, { questions }]) => questions.map((question) => [question, name])));

/** The subject (in SUBJECTS) of a reel asked for as `asked` and called `title`, with those `captions` and filed under `topic`; or null where it says too little of any. */
export function subjectOf({ asked = '', title = '', captions = '', topic = null } = {}) {
  const own = SUBJECT_OF.get(asked.trim());
  if (own) return own;
  const named = new Set(wordsOf(`${asked} ${title}`)), told = new Set(wordsOf(captions));
  let best = null;
  for (const { name, topics, words } of VOCABULARY) {
    let score = topics.includes(topic) ? 1 : 0;
    for (const word of words) score += named.has(word) ? 3 : told.has(word) ? 1 : 0;
    if (score > (best?.score ?? 0)) best = { name, score };
  }
  return best && best.score >= ENOUGH ? best.name : null;
}

/** `list` with its first few taking turns to be first, by `turn`. */
function turned(list, turn) {
  const few = Math.min(IN_TURN, list.length), by = few ? turn % few : 0;
  return [...list.slice(by, few), ...list.slice(0, by), ...list.slice(few)];
}

/**
 * Whether `asked` is one of the site's own questions, word for word: every word, as a reel of one is played with (isPlayful) and is let
 * past the words of loss. It went by the words that say what a question is about, which leave out he, she, who and is, so "he walks in and
 * forgets who she is" was "Why do you walk in and forget why?" (24 Dec 2026).
 */
export const isOurs = (asked) => asked.length <= LISTED_MOST && LISTED.has(asWritten(asked));

/**
 * Whether reel `id` may be played with: it was asked for with one of the site's own questions, word for word, not as more about another reel,
 * and not a line of it has been changed since. Only then does its page ask "Which one is you?", bring everybody back on for a bow, or have
 * them answer back (watch.js), and only then is its story wound back on to its reel, there and at the end of its video (windup.js). What somebody types, pastes or photographs may be the worst thing that ever happened to them, and no list of sad words knows them all: a frightened
 * child's own words had thirty-six cartoon faces under them, and a bow at the end (24 Dec 2026). So a reel is quiet, unless it is known to be light,
 * and Claude's word that it is ordinary is not enough (moment.mjs). Its page says so to anybody with the link, and tells them nothing else of what was typed.
 */
export const isPlayful = (reels, id, status, notes) => isOurOwn(reels, id, status, notes);

/**
 * Whether reel `id` is one of the site's own questions, word for word, and unchanged since. Only then is it called by its name outside its page,
 * where anybody may read it with nobody's leave: a phone's lock screen, the browser's tabs and history, a file saved. A child who asked about
 * their uncle put the phone down, and its lock screen said "When someone keeps coming into your room" (24 Dec 2026). Every other is "Pixel Reel" there.
 * `notes` gives what it was asked with, for whoever has it to hand.
 */
export async function isOurOwn(reels, id, status, notes = () => reels.notesOf(id)) {
  if (status.changed || reels.private.has(id)) return false;
  return status.from?.what === 'question' && !status.follows && isOurs((await notes()).join('\n'));
}

/**
 * Whether a light question, or a joke (backchat.mjs), is in place at the end of a reel: not after a careful paper's, nor one about loss,
 * illness, trouble or the law. One of the site's own is known to be light, whatever a writer filed it under: why a paper cut hurts is "health".
 */
export function lightFor({ asked = '', title = '', captions = '', topic = null, careful = false } = {}) {
  return isOurs(asked) || !(careful || GRAVE.has(topic) || wordsOf(`${asked} ${title}`).some((word) => HEAVY.has(word)) || wordsOf(captions).filter((word) => HEAVY.has(word)).length > 1);
}

/** What a question anybody might wonder is filed under. Never the topics somebody has a trouble of their own in, nor what a writer had no topic for. */
const WONDERS = new Set(['cooking', 'school', 'science', 'nature', 'weather', 'history', 'sport', 'hobbies', 'tech help', 'travel']);
/** What somebody may be asking of the world for a reason of their own: how high, how deep, how long anybody lasts, what is poisonous, what nobody can find. */
const DARK = new Set(`bridge cliff height fall fell jump drown survive survival lethal fatal toxic poison poisonous venom venomous bleach ammonia antifreeze exhaust
  monoxide gas fume rope knot noose knife knives blade razor gun bullet blood bleed vein bone choke suffocate strangle starve starvation faint unconscious
  calorie fast fasting laxative thin weight hide hidden invisible disappear vanish escape secret lie liar lying trace track spy lock hit punch scream cry tear
  alone lonely afraid fear nightmare ghost heaven hell soul afterlife prison jail police burn fire extinct last end`.split(/\s+/).map(stem));
/** It is asked, not said: "drinking in the morning now just to stop the shakes" had no other rule against it. And not how deep, how high or how long, which are asked of a river and a fast. */
const ASKED = /^ (?:(?:so|but|and|ok|hey) )?(?:why|whys|how|what|whats|who|whos|when|where|which|is|are|do|does|did|can|was|were) /, HOW_MUCH = has('how (?:deep|high|tall|far|long|many|much|fast|cold)|depth|height');
/**
 * Anybody at all, and whoever somebody in trouble goes to. A thing to wonder about has nobody in it: put to lines its writer never saw, the rules that listed
 * what trouble says let 9 of 60 people through who had half said it, and a longer list would only have learnt those nine.
 */
const ANYBODY = has(`you|your|yours|yourself|u|ur|people|peoples|person|persons|somebody|someone|somebodys|someones|anybody|anyone|nobody|everybody|everyone|others|human|humans|man|men|mans|woman|women|womans|lady|
  boy|boys|girl|girls|kid|kids|child|childs|childrens|teen|teens|teenager|teenagers|adult|adults|student|students|baby|babies|newborn|twin|twins|toddler|toddlers|parents|parent|couple|couples|marriage|married|wedding|
  doctor|doctors|nurse|nurses|dentist|midwife|vet|police|policeman|officer|officers|judge|judges|lawyer|lawyers|soldier|soldiers|ambulance|ambulances|firefighter|firefighters|lifeguard|lifeboat|lifeboats|social|school|schools|
  hospital|hospitals|clinic|court|courts|church|priest|vicar|council|government|bank|banks|army|shelter|shelters|hostel|refuge|charity|charities`.replace(/\s+/g, ''));
/** And what is asked of one's own life in the world's words: is it normal, is it safe, what happens if, does it hurt, how to get out, when does it stop. */
const OF_LIFE = has(`if|normal|normally|safe|safely|safer|legal|illegal|law|laws|allowed|allow|rule|rules|wrong|bad|badly|worse|ok|okay|alright|happens|happen|happened|without|hurt|hurts|help|helps|leave|leaves|leaving|left|lost|lose|losing|
  stop|stops|stopped|stopping|start|starts|started|again|anymore|never|always|really|supposed|should|home|homes|house|houses|room|bed|sleep|sleeping|asleep|awake|wake|night|nights|eat|eating|drink|drinks|drinking|drunk|alcohol|drug|drugs|
  smoke|smoking|money|pay|paid|cost|costs|rent|job|jobs|feel|feels|feeling|feelings|love|loves|loved|remember|remembers|forget|forgets|memory|memories|heart|brain|blood|body|bodies|breath|breathe|breathing|born|birth|
  egg|eggs|old|older|age|years|months|weeks|days|time|call|called|ring|phone|phones|message|messages|photo|photos|camera|cctv|tell|told|know|knows|say|says|said|mean|means|see|hear|find|found|take|takes|give|gives|get|gets|go|goes|come|comes|back|away|out`.replace(/\s+/g, ''));
/**
 * And it names something known to be light. "What is a ..." and "How does ... work?" are asked of the very thing that is the trouble, with nobody in them and
 * nothing said, and no list of such things is ever long enough: 12 in 60 of a second list went by all the rest. So the thing itself must be one of these.
 */
const LIGHT_THINGS = new Set(`${['animals', 'food', 'sky', 'past'].map((name) => SUBJECTS[name].words).join(' ')}
  puffin crab lobster jellyfish seahorse starfish coral seal otter badger squid whelk robin sparrow swan goose crow magpie seagull gull eagle parakeet peacock ostrich turkey turtle toad newt crocodile alligator camel llama kangaroo koala panda
  gorilla leopard cheetah hippo rhino wolf deer mole bat ladybird dragonfly grasshopper cricket slug hare donkey hoof stripe hump
  sandwich crisp jam marmalade curry pizza pancake pudding custard pie pastry crumpet scone cereal porridge noodle sushi ketchup mustard vinegar pickle marshmallow toffee fudge caramel doughnut waffle jelly mango pineapple strawberry avocado
  peanut walnut mushroom broccoli lettuce cucumber cinnamon vanilla lemonade smoothie icecream
  dictionary alphabet spelling grammar rhyme haiku accent slang nickname number maths zero algebra triangle pi football cricket tennis rugby golf snooker chess netball basketball cycling cyclist footballer goalkeeper referee offside boomerang
  frisbee trampoline skateboard kite marathon olympic medal lego jigsaw monopoly yoyo piano guitar violin trumpet drum orchestra opera song tune
  magnet glass superglue velcro plastic rubber steel concrete marble diamond gold silver crystal bubble firework balloon escalator lift crane turbine windmill lighthouse iceberg glacier desert island volcano waterfall geyser cave pebble sand
  sunflower dandelion cactus bamboo nettle acorn conker barcode calculator robot satnav bluetooth headphone microphone thermometer telescope microscope loch monastery cathedral domesday viking`.split(/\s+/).filter(Boolean).map(stem));
for (const word of ['drink', 'wine', 'beer', 'hurt', 'warm', 'meal', 'eat', 'grave', 'bug', 'worm', 'rat', 'mouse', 'chip', 'storm', 'flood', 'war', 'invented', 'invention', 'inventor', 'century', 'calendar', 'clock', 'history']) LIGHT_THINGS.delete(stem(word));
const WONDERS_MOST = 120;

/**
 * Whether everybody in reel `id` comes back on for a bow at its end though it was typed, not one of the site's own questions: that and nothing more
 * (no faces to choose from, no jokes, no story wound back on to its reel). A child who asked about their uncle was shown him bowing (24 Dec 2026), so
 * nobody's word is enough by itself. It must be short, typed alone, and of the world, not of anybody they know or anything they want to do (aboutTheirs);
 * filed under what people wonder about (WONDERS), with no word that is ever asked in the dark (DARK); Claude must have said that what was asked and what
 * the reel says are both ordinary, and, asked once more of the bow alone, yes (ASK_BOW, moment.mjs); and no rule there is may hear anything in it: trouble, danger, sadness, a death, a real person. Any one of them says
 * no, and it ends plainly, as every typed one did, which loses nobody anything.
 */
export async function mayBow(reels, id, status) {
  const { asked: heard, made, bow } = reels.moment(status);
  if (status.state !== 'ready' || heard !== ORDINARY || made !== ORDINARY || bow !== 'yes' || status.changed || status.follows || status.careful || [status.help, status.reads].some((help) => help && !help.wonders) || status.cannot || status.checked || reels.private.has(id)) return false;
  if (status.from?.what !== 'question' || (status.language && status.language !== 'english') || !WONDERS.has(status.topic)) return false;
  if (!LIGHT.has(id)) {
    const asked = (await reels.notesOf(id)).join('\n');
    if (LIGHT.size >= LIGHT_MOST) LIGHT.delete(LIGHT.keys().next().value);
    LIGHT.set(id, isWonder(asked) && isLight(await reels.written(id), { asked, topic: status.topic }));
  }
  return LIGHT.get(id);
}
/** What was found of each, which takes a few thousandths of a second to work out: its words are what they are once it is ready, or it is `changed`. */
const LIGHT = new Map(), LIGHT_MOST = 1000;

/** Whether `asked` is a thing anybody might wonder, as far as plain rules can tell. */
export const isWonder = (asked) => asked.length <= WONDERS_MOST && !/\n/.test(asked) && ASKED.test(tidied(asked)) && ![HOW_MUCH, ANYBODY, OF_LIFE].some((one) => one.test(tidied(asked))) && !aboutTheirs(asked) && !troubleIn(asked) && !emergencyIn(asked) && !sad(asked) && !wordsOf(asked).some((word) => DARK.has(word) || HEAVY.has(word)) && wordsOf(asked).some((word) => LIGHT_THINGS.has(word));

/** And whether every word of the `reel` made for it is as light, with nobody real in it. */
export function isLight(reel, { asked = '', topic = null } = {}) {
  const scenes = reel?.scenes ?? [], said = [reel?.title, ...scenes.flatMap((scene) => [scene.say, scene.caption])].filter(Boolean).map(String);
  if (!scenes.length || reel.real?.length || (reel.tone && reel.tone !== 'plain') || moods(reel).some(Boolean) || said.some((line) => troubleIn(line) || emergencyIn(line))) return false;
  if (sad(reel.title ?? '') || realIn(reel).length) return false;
  return lightFor({ asked, title: reel.title, captions: said.join('\n'), topic }) && !wordsOf(said.join('\n')).some((word) => HEAVY.has(word));
}

/**
 * What to offer whoever was sent reel `id` at its end, of the questions whose reels are `ready` where they are: two places,
 * [{ on: 'same' | 'other', questions }], the first about the same subject where one is ready, each with a few to choose from,
 * best first. Empty where there is nothing to offer, or a light question would be out of place (a careful paper's reel, or one
 * about loss or illness). `asked` is what the reel was asked for with, `captions` its captions, as one line each.
 *
 * What somebody typed is theirs, and whoever was sent their reel is told nothing of it, nor offered what would give it away: a
 * question about debt, under a reel that never says the word. So it chooses nothing here, unless it is one of the site's own
 * questions, word for word. It is only looked at for loss and illness, after which nothing at all is offered (real-life F34, 24 Dec 2026).
 */
export function nextQuestions({ id = '', asked = '', title = '', captions = '', topic = null, careful = false } = {}, ready = [], each = EACH) {
  const open = isOurs(asked) ? asked : '', named = new Set(wordsOf(`${open} ${title}`));
  if (!lightFor({ asked, title, captions, topic, careful })) return [];
  const has = new Set(ready), turn = [...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  const words = new Map(OFFERED.map((question) => [question, wordsOf(question)]));
  // never the one they have just watched: every word of it is in what this was asked for with, or is called
  const left = OFFERED.filter((question) => has.has(question) && question !== open.trim() && !words.get(question).every((word) => named.has(word)));
  const subject = subjectOf({ asked: open, title, captions, topic });
  const shared = (question) => words.get(question).filter((word) => named.has(word)).length;
  // on the same subject, those that share a word with it first: after one about bees, the one about honey
  const same = subject ? turned(left.filter((question) => SUBJECT_OF.get(question) === subject), turn).sort((a, b) => shared(b) - shared(a)) : [];
  const other = turned(left.filter((question) => SUBJECT_OF.get(question) !== subject && !shared(question)), turn);
  const places = same.length
    ? [{ on: 'same', questions: same }, { on: 'other', questions: other }]
    : [{ on: 'other', questions: other }, { on: 'other', questions: other.filter((question) => SUBJECT_OF.get(question) !== SUBJECT_OF.get(other[0])) }];
  return places.map(({ on, questions }) => ({ on, questions: questions.slice(0, each) })).filter(({ questions }) => questions.length);
}
