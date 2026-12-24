// What the cast say for themselves once a reel is over, each pressed in turn (site/js/cast.js): the kettle has a line about being a
// kettle, and leaves whoever is watching with a question whose reel is ready, so another plays at one press and costs nothing. Of eight
// made-up people shown the end of a reel, six chose it over the end as it was and over reading the reel out themselves (24 Dec 2026).
//
// Nothing here is asked of Claude, then or while anybody waits: every line is written below. A thing with no question of its own, or
// none ready where it is, has a grumble about the show instead, told from the reel itself: how long it was on, and who was on more.
// Only things speak, never a person, and never in a reel about loss, illness, money trouble or the law (lightFor, next.mjs).
import { lightFor, nextQuestions } from './next.mjs';
import { stem } from './alike.mjs';
import { isSomebody } from './bank.mjs';
import { PEOPLE } from '../src/library.js';

/** The longest a line may be, in letters: longer, it is written small across the sky (skyWords, making.js). */
export const LINE_MOST = 64;

/**
 * Who says what: each question on the home page's list (TRY_MORE, TRY_KEPT in site.mjs), with the things that might ask it, each by
 * its name or the last word of it (what it is drawn as, never its label: a coffin labelled Bed is no bed), and what they say. Every line says something true, sounds like the thing, and stops short of the
 * answer. One whose question is not offered, as its reel is not good enough yet, is not said until it is.
 */
export const BACKCHAT = {
  'Why does popcorn pop?': { 'popcorn kernel corn': 'There is a drop of water in every one of us. Guess what it does.' },
  'Why do songs get stuck in your head?': { 'music radio guitar flute oboe trumpet violin horn bassoon piano song': "I'll be in your head at three in the morning. Ask me why." },
  'How do fireflies glow?': { 'lightbulb bulb lamp torch lantern': 'I need a plug to glow. A beetle does it with its bottom. Ask me.' },
  'Why do traffic jams come from nowhere?': { 'car van bus lorry coach': 'Nobody crashed. I still sat there an hour. Want to know why?', 'road traffic jam motorway': 'All stopped. No crash, no cones, no reason. Or is there? Ask me.' },
  'Why does toothpaste ruin orange juice?': { 'toothpaste toothbrush tooth': "Brush, then orange juice. You'll pull a face. Ask me why.", 'juice': 'Never have me just after brushing. Shall I say why?' },
  'How does noise-cancelling work?': { 'headphone headphones earphones': 'That plane is ever so loud. What plane? Ask me how.' },
  'Why do stars twinkle?': { 'star': "I don't twinkle, you know. Ask me who does it.", 'telescope': "Stars don't twinkle, you know. Ask me who does it." },
  "Why can't a country just print more money?": { 'printer money': 'Print more money? They tried. Ask me how it went.' },
  'Why does shaken cola explode?': { 'cola bottle can fizz lemonade': "Don't shake me. I mean it. Shall I tell you why?" },
  "Why can't you tickle yourself?": { 'feather hand': 'Go on, tickle your own foot. See? Nothing. Ask me why.' },
  "Why don't spiders stick to their own webs?": { 'spider': 'Everybody sticks to my web but me. You may ask me why.', 'web cobweb': 'I stick to everybody but the spider. She never says thank you.' },
  'How does soap actually clean things?': { 'soap bubble sponge cloth': "Water alone won't shift gravy. Soap will. Ask me how." },
  'Why do bananas ripen everything near them?': { 'banana fruit bowl': "One banana, and the whole bowl's ripe by Friday. Guess how." },
  'How does a QR code still work when torn?': { 'code qr-code': "Tear a little bit off me. I'll probably cope. Ask me how." },
  'How do supermarkets get you to buy more?': { 'shop supermarket trolley basket milk shelf': 'You came in for milk. You left with a kayak. Ask me how.' },
  'Why do cables tangle themselves?': { 'cable wire charger rope': 'Leave me in a drawer. Come back in a week. Ask me why.', 'christmas-tree': 'My lights were in one big knot again. Ask me why.' },
  'Why do flamingos stand on one leg?': { 'flamingo': 'One leg, for hours. Well? Is nobody going to ask?' },
  'Why does your tummy rumble?': { 'stomach meal burger pizza dinner plate': 'That was you, that noise. Not me. Ask me what it is.' },
  'How does a compass know where north is?': { 'compass': "I'm never lost. It's a bit lonely. Ask me how I do it.", 'map': "I can't tell you which way is north. Ask who can, and how." },
  'Why does turning it off and on again work?': { 'computer laptop router server tv television': 'Have you tried turning me off and on again? Ask why it works.' },
  'How do the holes get into Swiss cheese?': { 'cheese': "The holes? All mine. It wasn't mice. Ask me what it was.", 'mouse': "The holes in the cheese? It wasn't me. Ask what did it." },
  'Why can you hear the sea in a shell?': { 'shell seashell beach': "It isn't the sea you can hear in a shell. Ask me what it is." },
  'How do you open a stuck jar?': { 'jar jam lid': "You can't open me. Nobody can. All right, ask me how." },
  'How do you make a strong password?': {
    'dog puppy': 'Stop using my name as your password. Ask me what to use.', 'padlock lock password login': 'The name of your dog? Really? Ask me for a better password.'
  },
  'How do bees make honey?': { 'bee': 'One teaspoon takes twelve of us all our lives. Ask me how.', 'beehive hive honeycomb': 'Sixty thousand sisters live here. Ask what they do all day.' },
  'What actually is a hiccup?': { 'glass cup glass-of-water': 'Hic. Pardon. Hic. Oh dear. Hic. Ask me what a hic is.' },
  'How do touchscreens feel your finger?': { 'phone tablet screen touchscreen': 'Ooh. I felt that. Try it with a glove on. Ask me why not.' },
  'What does a candle flame actually burn?': { 'candle flame match': "The string takes the credit. Ask me what a candle burns." },
  'Why does honey never go off?': { 'honey': 'I never go off. Not in a thousand years. Want to know why?' },
  'How do banks make money from savings?': { 'bank vault piggy-bank': 'You think the bank keeps your coins in the back? Ask me.' },
  'How does non-stick stick to the pan?': { 'pan saucepan frying-pan spatula wok': 'Nobody ever thanks the pan. Ask me how non-stick sticks.' },
  "How does a phone know it's your face?": { 'phone camera mirror': 'A phone knows you, even in a bobble hat. Ask me how.' },
  'Why do onions make you cry?': { 'onion knife': "Onions make everybody cry. They're lovely, really. Ask me why." },
  'Why do boomerangs come back?': { 'boomerang': 'I come back. Frisbees go next door. Ask me why.' },
  'How do pigeons find their way home?': { 'pigeon': "Drop me anywhere. I'll be home before you. Guess how.", 'parcel postbox envelope': 'Pigeons once took the post. No map, no van. Ask me how.' },
  'How do vending machines know a coin?': { 'coin vending-machine token': "You can't fool the machine with a button. People try. Ask me." },
  'Why does chilli feel hot?': { 'chilli pepper': "I'm as cool as a cucumber. Ask me why you're crying." },
  'What actually is the cloud?': { 'server filing-cabinet cabinet': 'They call it the cloud. It lives in a shed. Shall I explain?' },
  "Why don't microwaves heat the plate?": { 'microwave microwave-oven oven cooker': 'Hot dinner, cold plate. Ask me how a microwave does that.' },
  'Why do old books smell so good?': { 'book books library': "Old books smell wonderful. Old socks don't. Ask me why." },
  'Why do eggs go hard when you boil them?': { 'egg': 'Boil a carrot and it goes soft. Boil me. Ask me why not.' },
  'How does a video call cross the ocean?': { 'video-call webcam': 'Wave, and Gran in Australia waves back. Ask me how.' },
  'How do you keep cut flowers alive longer?': { 'flower flowers vase rose daffodil': "Flowers get a week, if you're kind. Ask me how to get two." },
  'How do they get the caffeine out of coffee?': { 'coffee mug': 'Somebody takes the wide-awake out of coffee. Ask me how.' },
  'How does Wi-Fi get through walls?': { 'wifi router mast aerial': 'Wi-Fi walks through walls and never knocks. Ask me how.' },
  'How does insurance make any money?': { 'umbrella shield': "Insurance is paying for rain and hoping for sun. Ask me." },
  'Why do kettles go quiet before they boil?': { 'kettle': 'I go quiet, then I boil. So does Nan. Ask me why.' },
  'How does a whole song fit in a phone?': { 'drum drums kettledrum double-bass orchestra baton': 'The whole band of us fits in your pocket. Ask me how.' },
  'Why is a banknote worth anything?': { 'banknote note': "I'm a bit of plastic with a face on. Ask me why you want me.", 'money-bag wallet purse cash': 'A tenner is a bit of plastic. Ask me why you want it.' },
  'How does a phone charge with no wire?': { 'battery phone-charger low-battery charging-battery battery-cutaway': 'You can fill up a phone without touching it. Guess how.' },
  'How does your phone know which way is up?': { 'phone laptop': 'Turn a phone over, and it knows. Shall I tell you how?' },
  'Why does mint taste cold?': { 'mint tongue': 'Mint tastes cold, even from a hot pocket. Ask me why.' },
  'How did people wake before alarm clocks?': { 'alarm-clock clock alarm': 'Somebody had my job before me. She had a stick. Ask me.' },
  'Why does rain smell so good?': { 'rain umbrella raincoat puddle grey-cloud heavy-rain water-drop drop': 'You know that smell after rain? It has a name. Ask me.' },
  'Why does music give you goosebumps?': { 'speaker microphone loudspeaker concert festival-stage': 'I can make your hair stand up from over here. Ask me how.' },
  'Why do plane windows have a tiny hole?': { 'plane aeroplane': "My windows have a tiny hole. Don't panic. Ask me why." },
  'Why is space dark if the Sun is so bright?': {
    'sun': "I'm on all day, and space is still dark. I do my best. Ask me.", 'space capsule spaceship rocket lander telescope': 'The Sun is on all day and space is still dark. Ask me why.'
  },
  'Why do prices end in 99?': { 'price price-tag tag receipt till sale calculator': "\u00a34.99. It's five pounds. Ask me who I think I'm fooling." },
  'Why does your voice sound odd recorded?': { 'microphone recorder speech speech-bubble answerphone': 'That IS what you sound like. Sorry. Want to know why?' },
  'Why does ice cream give you brain freeze?': { 'ice-cream lolly ice-lolly': "That pain in your head? It isn't in your head. Ask me." },
  'What if you fell into a black hole?': { 'black-hole spacecraft': 'Never drop your lunch in a black hole. Ask me why.' },
  'How do you spot a fake email?': { 'email laptop computer inbox': "It says you've won a pony. You haven't. Ask me how I know." },
  'How does a plane stay up?': { 'plane aeroplane jet': "I'm far too heavy for this, and I stay up. Ask me how." },
  'Why is yawning catching?': { 'lion pillow teddy teddy-bear hippo sofa': "Don't yawn. Don't. Oh, now you've started me off. Ask why." },
  'Why is the sea salty?': { 'sea ocean wave salt salt-shaker fish': 'Somebody salted the sea. Not the chip shop. Ask me who.' },
  'How do woodpeckers avoid headaches?': { 'woodpecker': 'I bang my head for a living. Ask me about the headaches.', 'tree log': 'A bird bangs its head on me all day. Ask me how it copes.' },
  'Why do you walk in and forget why?': { 'door cupboard fridge drawer desk wardrobe': 'You came in for something. No idea? Ask me why not.' },
  'Why does an hour have 60 minutes?': { 'clock watch stopwatch hourglass': 'Sixty minutes. Who picked sixty? I know. Go on, ask.' },
  'Why do your feet get pins and needles?': { 'shoe boot sock trainer': 'Your foot went to sleep before you did. Ask me why.' },
  'Why do floorboards creak at night?': { 'house stairs home bungalow': "I creak at night. It isn't ghosts. Ask me what it is." },
  'What actually is inflation?': { 'tin loaf bread': "I haven't changed. My price has. Ask me why." },
  'Why do paper cuts hurt so much?': { 'document letter paper page envelope card form ticket': 'One bit of paper can make a grown-up cry. Ask me why.' },
  'How do you grow a seedless grape?': { 'grape': 'No seeds. So where do I come from? Good question. Ask it.' },
  "Why don't satellites fall down?": { 'satellite spacecraft stages rocket': 'Satellites stay up for years. No string. Ask me how.' },
  'How does a fridge keep cold?': { 'fridge freezer': "Cold tummy. Warm bottom. That's me. Ask me why." },
  'How does a heavy ship float?': { 'ship boat ferry anchor canal-boat': 'A spoon sinks. A ship full of spoons floats. Ask me how.' },
  'How does autocorrect guess your word?': { 'keyboard phone': 'You typed see you soon. It sent see you spoon. Ask me how.' },
  "Why isn't Pluto a planet any more?": { 'planet earth world globe saturn mars': 'There used to be nine of us. Ask me what Pluto did.' },
  'How does a key know its own lock?': { 'key keys': 'A thousand locks, and I only like one. Ask me how I know.' },
  'Why do you jolt awake as you fall asleep?': { 'bed blanket mattress sleeping-bag': 'You kick, you know. Just as you drop off. Ask me why.' },
  'Why does the Tower of Pisa lean?': {
    'castle tower church town-hall hall flats skyscraper lighthouse palace parliament school museum': 'I stand up straight. One of my cousins does not. Ask me.'
  },
  'How does the Moon move the sea?': { 'moon full-moon': 'I move the whole sea, twice a day, from here. Guess how.' },
  'How do ants all find your picnic?': { 'ant': 'I found your picnic. I told everybody. Ask me how.', 'picnic picnic-basket sandwich lunchbox crumb biscuit cake': 'One ant finds me. Then all of them do. Ask me how.' },
  'Why do wheels spin backwards in films?': { 'wheel bike bicycle film cinema film-poster cinema-ticket': 'In films, wheels go backwards. Nobody says a word. Ask me.' },
  'How does a toilet flush with no power?': { 'toilet cistern': "No plug, no motor, and I've never let you down. Ask me how." },
  'Why do dreams vanish when you wake up?': { 'brain pillow bed': 'I know what you dreamt last night. You forgot. Ask me why.' },
  'Why do cut apples go brown?': { 'apple': 'Cut me in half and I sulk. I go brown. Shall I say why?' },
  'Why do zebras have stripes?': { 'zebra': "The stripes aren't just for show. Go on, ask.", 'horse donkey': 'My cousin wears stripes to work. Ask me why.' },
  'Why does time speed up as you get older?': { 'birthday-cake calendar diary': 'Is it that time of year already? Ask me why it feels so quick.' },
  'Why is February so short?': { 'calendar': "February is short. It wasn't my idea. Ask me whose." },
  'Why does cling film cling?': { 'cling-film': 'Clingy? Me? Only to everything. Ask me why.' },
  'How do you stop a door squeaking?': { 'door gate hinge school-gate castle-gate garden-shed shed': 'I squeak loudest at bedtime. Sorry. Ask me how to stop it.' },
  // not offered yet: their reels stay ready but their pictures work against the answer (TRY_KEPT)
  "Why don't clouds fall out of the sky?": { 'cloud': 'I weigh more than a jumbo jet. Ask me why I stay up.' },
  'Why does thunder come after lightning?': { 'bolt lightning storm': "I'm always early. Thunder missed the bus. Ask me why." },
  'How does a train steer round a bend?': { 'train steam-train tram': 'No steering wheel. Look at me go. Guess how I turn.' },
  'Why do cats always land on their feet?': { 'cat kitten black-cat': "I land on my feet. Mostly. Do not test this. Ask me why." },
  "Why don't penguins' feet freeze?": { 'penguin': 'Bare feet. On ice. All winter. And not one sock. Ask me.' },
  'Why do radiators go under the window?': { 'radiator': 'I always get the chilly seat. Ask me why.' },
  'Why is snow white when water is clear?': { 'snow snowflake snowman snowdrift': "I'm only water. So why am I white? Go on, ask me." },
  'Why do golf balls have dimples?': { 'golf-ball': 'All these dents? Nobody sat on me. Ask me.', 'football ball': 'All those dents in a golf ball. Nobody sat on it. Ask me.' },
  "Why doesn't glue stick to its own bottle?": { 'glue': 'I stick to everything but my own bottle. Ask me why.' },
  'How did they move the pyramid stones?': { 'pyramid stone rock': 'Two and a half tonnes each, and no crane. Ask me how.' },
  'Why do sunsets turn red?': { 'sun': "I go red every evening. I'm not shy. Ask me." },
  'How does a barcode know the price?': { 'barcode scanner': 'Beep. Beans, 90p. Ask me how the till knew that.' }
};

/** What Reelie says, with a question that is ready at its end: he ran the show, and pressed again he always knows another. */
export const REELIE_SAYS = ['I know a good one.', 'One more? Go on.', "I've got another."];

/** The grumbles of a thing in one scene, of one in most of them, and of anybody: {seconds} and {scenes} from the reel, {other} somebody else in it. */
export const GRUMBLES = {
  once: ['One scene. One. My mum stayed up for that.', 'I was on for {seconds} seconds. Did you blink?', 'I learned the whole show, and they gave me one scene.', 'All this way for {seconds} seconds. I brought a sandwich.'],
  most: ['{scenes} scenes, and not one cup of tea.', "I was in {scenes} scenes. The {other} wasn't. Just saying."],
  any: [
    'The {other} stood on my foot the whole time.', 'I had a line. They cut it.', 'I do all my own stunts.', 'I waved at you. Did you see me wave?', 'Was that my good side? I think that was my good side.',
    "I won't say a word about the {other}. Not one.", "I'm {wide} pixels wide. It's a big job for somebody small.", 'First time on a stage. Could you tell?', "Don't clap. All right, clap."
  ]
};

const BY_WHO = new Map();
for (const [question, lines] of Object.entries(BACKCHAT)) {
  for (const [who, line] of Object.entries(lines)) for (const word of who.split(' ')) BY_WHO.set(word, [...(BY_WHO.get(word) ?? []), { question, line }]);
}

/** Every name a thing goes by here: its own, whole, and the last word of it. */
const namesOf = (is) => [...new Set([is, is.split('-').at(-1)].flatMap((name) => [name, stem(name)]).filter(Boolean))];

/** Those who are in a reel and say nothing: signs, which are nobody and nothing (bow.js), and everybody who is a person. */
const QUIET = new Set(['reelie', 'person', 'people', 'children', 'crowd', 'tick', 'cross', 'question', 'warning', ...Object.keys(PEOPLE)]);

/** The things in a reel, each once, in the order they came on: { is, scenes, seconds }. */
export function thingsOf(raw, seconds = []) {
  const all = new Map();
  (raw?.scenes ?? []).forEach((scene, i) => {
    const { picture } = scene ?? {}, here = picture?.type === 'stage' ? picture.things ?? [] : (picture?.items ?? []).map((item) => ({ ...item, is: item.icon }));
    const seen = new Set();
    for (const { is } of here) {
      if (typeof is !== 'string' || seen.has(is) || QUIET.has(is) || isSomebody(is)) continue;
      seen.add(is);
      const known = all.get(is) ?? { is, scenes: 0, seconds: 0 };
      known.scenes++; known.seconds += seconds[i] ?? 0;
      all.set(is, known);
    }
  });
  return [...all.values()];
}

/** What a thing is called by another: its name as it is written, where that is short enough to say. */
const calledBy = ({ is }) => { const name = is.replace(/-/g, ' '); return /^[a-z ]{3,16}$/.test(name) && !['speech', 'search'].includes(name) ? name : null; };

/**
 * What each thing in reel `id` (`raw`, its lines `seconds` long) says when it is pressed, once the reel is over: { [is]: { says, asks? } },
 * `asks` one of the questions whose reels are `ready` where they are. `reelie` is among them, where there is one to ask, with what he says
 * pressed again (`then`). No two say the same, nor ask the same; and none asks what was just answered. Empty where a joke would be out of place. `about` is what next.mjs is told of the reel.
 */
export function backchatFor(raw, { id = '', about = {}, ready = [], seconds = [] } = {}) {
  if (!lightFor(about)) return {};
  const cast = thingsOf(raw, seconds), scenes = raw?.scenes?.length ?? 0, offered = nextQuestions({ ...about, id }, ready, Infinity).flatMap(({ questions }) => questions), left = new Set(offered);
  const turn = [...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0), said = new Set(), all = {};
  const take = (list, i) => { const free = list.filter((line) => !said.has(line)); return free.length ? free[(turn + i) % free.length] : null; };
  // those with the fewest questions to choose from choose first, so that a mug does not take the only one a kettle has
  const could = cast.map((thing) => ({ thing, lines: [...new Set(namesOf(thing.is).flatMap((name) => BY_WHO.get(name) ?? []))].filter(({ question }) => left.has(question)) }));
  for (const { thing, lines } of [...could].sort((a, b) => a.lines.length - b.lines.length)) {
    const free = lines.filter(({ question }) => left.has(question)), one = free[turn % (free.length || 1)];
    if (!one) continue;
    left.delete(one.question);
    all[thing.is] = { says: one.line, asks: one.question };
  }
  cast.forEach((thing, i) => {
    if (all[thing.is]) return;
    const other = cast.filter((one) => one.is !== thing.is && calledBy(one))[(turn + i) % Math.max(1, cast.filter((one) => one.is !== thing.is && calledBy(one)).length)];
    const fits = (line) => (!line.includes('{other}') || Boolean(other)) && (!line.includes('{seconds}') || thing.seconds >= 2) && (!line.includes("wasn't") || (other.scenes === 1 && !other.is.endsWith('s'))) && (!line.includes('{wide}') || widthOf(raw, thing) > 0);
    const own = thing.scenes === 1 ? GRUMBLES.once : thing.scenes > 2 && thing.scenes > scenes / 2 ? GRUMBLES.most : [], line = take([...own, ...GRUMBLES.any].filter(fits), i);
    if (!line) return;
    said.add(line);
    all[thing.is] = { says: line.replace('{other}', other ? calledBy(other) : '').replace('{seconds}', String(Math.round(thing.seconds))).replace('{scenes}', numberWord(thing.scenes)).replace('{wide}', String(widthOf(raw, thing))) };
  });
  const [first, ...then] = offered.filter((question) => left.has(question)).slice(0, REELIE_SAYS.length).map((asks, i) => ({ says: REELIE_SAYS[(turn + i) % REELIE_SAYS.length], asks }));
  if (first) all.reelie = { ...first, then };
  return all;
}

const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const numberWord = (n) => NUMBERS[n] ?? String(n);
/** How many dots wide a drawing of the reel's own is. */
const widthOf = (raw, { is }) => Math.max(0, ...(raw?.drawings?.[is]?.rows ?? []).map((row) => row.length));
