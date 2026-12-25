// Whoever is sent a reel about one of the site's own questions guesses first: three stand in a line-up, one of them did it, and a press on
// any starts the reel, which then keeps its answer for the end (site/js/guess.js). Of eight made-up people sent a link with no words, seven
// would rather have had this than the reel by itself, and said they were likelier to watch it out and to write back (24 Dec 2026).
//
// Nothing here is asked of Claude: every line-up is written below, and is shown only where the reel's own words bear it out. Only for a
// question whose answer is one thing that did it: never how to do something, what might be so, nor anything sad.
import { isThingName } from '../src/stage.js';
import { createBank } from './bank.mjs';
import { asWritten } from './next.mjs';

/** The longest a label may be, in letters: two short lines of a third of a phone's picture. */
export const LABEL_MOST = 18;

/**
 * Each question, word for word as the site asks it (TRY_MORE, TRY_KEPT in site.mjs): `about`, the picture that says what it is about; `of`, the
 * three, each the bank's own name for its picture (aFewOf in bank.mjs finds it by no other), its label, and how the verdict says it ("Not the mice. It was the bacteria.", or a sentence of its
 * own); `did`, which of them did it, counted from 0, and `it` where "It was" does not say it well, or says for sure what the reel says is only thought to be so; and `proof`, a word the reel's first line must have, which is the line that says the answer.
 */
export const GUESSES = {
  'Why does popcorn pop?': { about: 'popcorn', of: [['bubble', 'The air', 'the air'], ['water drop', 'The water', 'the water'], ['cooking oil', 'The hot oil', 'the oil']], did: 1, proof: /water|steam/i },
  'Why do songs get stuck in your head?': { about: 'music', of: [['radio', 'The radio', 'the radio'], ['ear', 'Your ears', 'your ears'], ['brain', 'Your brain', 'your brain']], did: 2, proof: /brain/i },
  'Why do traffic jams come from nowhere?': { about: 'traffic jam', of: [['car', 'One driver braking', 'one driver braking'], ['road-cone', 'Roadworks', 'roadworks'], ['traffic light', 'A red light', 'a red light']], did: 0, proof: /brak/i },
  'Why does toothpaste ruin orange juice?': { about: 'juice-glass', of: [['mint leaf', 'The mint', 'the mint'], ['toothbrush', 'The brush', 'the brush'], ['foam', 'The foam', 'the foam']], did: 2, it: 'It was the foam, which dulls the sweet.', proof: /sweet/i },
  'How does noise-cancelling work?': { about: 'headphones', of: [['vacuum cleaner', 'A tiny hoover', 'a hoover'], ['speaker', 'More sound', 'more sound'], ['cotton wool', 'Cotton wool', 'cotton wool']], did: 1, proof: /second sound/i },
  'Why do stars twinkle?': { about: 'telescope', of: [['star', 'The star', 'the star'], ['eye', 'Your eyes', 'your eyes'], ['wind', 'The air', 'the air']], did: 2, proof: /\bair\b/i },
  "Why can't you tickle yourself?": { about: 'feather', of: [['brain', 'Your brain', 'your brain'], ['hand', 'Your fingers', 'your fingers'], ['foot', 'Your feet', 'your feet']], did: 0, proof: /brain/i },
  'Why do bananas ripen everything near them?': { about: 'banana', of: [['sun', 'The sunshine', 'the sunshine'], ['gas jar', 'A gas', 'a gas'], ['fruit-fly', 'The fruit flies', 'the flies']], did: 1, proof: /gas|ethylene/i },
  'How does a QR code still work when torn?': { about: 'qr code', of: [['photocopier', 'Spare data', 'spare data'], ['crystal ball', 'A lucky guess', 'a lucky guess'], ['sticky tape', 'Sticky tape', 'sticky tape']], did: 0, proof: /spare (?:copies|clues)/i },
  'Why do cables tangle themselves?': { about: 'cable', of: [['cat', 'The cat', 'the cat'], ['bolt', 'Static', 'static'], ['plug', 'A loose end', 'a loose end']], did: 2, proof: /loose end/i },
  'Why do flamingos stand on one leg?': { about: 'flamingo', of: [['fish', 'Hiding from fish', 'hiding from fish'], ['scarf', 'Keeping warm', 'keeping warm'], ['plaster', 'A sore foot', 'a sore foot']], did: 1, it: 'It is probably to keep warm.', proof: /warm|heat/i },
  'How does a compass know where north is?': { about: 'compass', of: [['star', 'The North Star', 'the North Star'], ['sun', 'The Sun', 'the Sun'], ['earth', 'The Earth', 'the Earth']], did: 2, proof: /earth/i },
  'Why does turning it off and on again work?': { about: 'laptop', of: [['broom', 'A fresh start', 'a fresh start'], ['battery', 'New batteries', 'new batteries'], ['plug', 'Wiggling the plug', 'the plug']], did: 0, proof: /fresh|clears?/i },
  'How do the holes get into Swiss cheese?': { about: 'block-of-cheese', of: [['mouse', 'The mice', 'the mice'], ['drill', 'A drill', 'a drill'], ['bacterium', 'The bacteria', 'the bacteria']], did: 2, proof: /bacteria/i },
  'Why can you hear the sea in a shell?': { about: 'shell', of: [['sea-wave', 'The sea', 'the sea'], ['armchair', 'The room', 'the room'], ['heart', 'Your blood', 'your blood']], did: 1, proof: /room/i },
  'How do bees make honey?': { about: 'bee', of: [['electric-fan', 'Drying nectar', 'dried nectar'], ['bag-of-sugar', 'Adding sugar', 'sugar'], ['flower', 'Squashed flowers', 'squashed flowers']], did: 0, it: 'They dry the nectar.', proof: /\bdry/i },
  'What actually is a hiccup?': { about: 'glass of water', of: [['bubble', 'A trapped burp', 'a burp'], ['muscle', 'A muscle twitch', 'a muscle twitch'], ['trumpet', 'A tiny cough', 'a cough']], did: 1, proof: /diaphragm/i },
  'How do touchscreens feel your finger?': { about: 'phone', of: [['radiator', 'Its warmth', 'the warmth'], ['nose', 'Its smell', 'the smell'], ['bolt', 'Electricity', 'electricity']], did: 2, proof: /electric/i },
  'What does a candle flame actually burn?': { about: 'candle', of: [['string', 'Just the wick', 'the wick'], ['smoke', 'Wax turned to gas', 'wax turned to gas'], ['bubble', 'Thin air', 'thin air']], did: 1, proof: /vapour|gas/i },
  'Why does honey never go off?': { about: 'honey', of: [['water drop', 'Hardly any water', 'the missing water'], ['paint-tin', 'Its golden colour', 'the colour'], ['snowflake', 'The cold', 'the cold']], did: 0, proof: /no water|without water|little water/i },
  'How do banks make money from savings?': { about: 'piggy-bank', of: [['printing press', 'Printing more', 'printing more'], ['pen', 'Selling the pens', 'the pens'], ['handshake', 'Lending it out', 'lending it out']], did: 2, it: 'They lend it out.', proof: /\blend|\bborrowers/i },
  'How does non-stick stick to the pan?': { about: 'frying pan', of: [['nail', 'Tiny nails', 'nails'], ['grater', 'A rough pan', 'a rough pan'], ['magnet', 'Magnets', 'magnets']], did: 1, proof: /rough|pits/i },
  "How does a phone know it's your face?": { about: 'phone', of: [['map', 'A map of it', 'a map'], ['comb', 'Your haircut', 'your haircut'], ['eye', 'Your eye colour', 'your eye colour']], did: 0, it: 'It was a map of your face.', proof: /\bmaps?\b/i },
  'Why do onions make you cry?': { about: 'onion', of: [['paint-tin', 'The colour', 'the colour'], ['onion-peel', 'The dry skin', 'the skin'], ['gas jar', 'A gas', 'a gas']], did: 2, proof: /\bgas\b/i },
  'Why do boomerangs come back?': { about: 'boomerang', of: [['wind', 'The wind', 'the wind'], ['spinning top', 'The spin', 'the spin'], ['string', 'A bit of string', 'string']], did: 1, proof: /spin/i },
  'How do vending machines know a coin?': { about: 'vending machine', of: [['ruler', 'Size and metal', 'the size and metal'], ['camera', 'The picture on it', 'the picture'], ['nose', 'The smell', 'the smell']], did: 0, proof: /size/i },
  'Why does chilli feel hot?': { about: 'chilli', of: [['flame', 'Real heat', 'real heat'], ['cactus', 'Tiny spikes', 'tiny spikes'], ['alarm bell', 'A false alarm', 'a false alarm']], did: 2, proof: /fool|alarm|trick/i },
  'What actually is the cloud?': { about: 'cloud', of: [['satellite', 'Satellites', 'satellites'], ['computer', 'Other computers', 'other computers'], ['wind', 'Thin air', 'thin air']], did: 1, proof: /computers/i },
  "Why don't microwaves heat the plate?": { about: 'microwave-oven', of: [['plate', 'A dry plate', 'the dry plate'], ['paint-tin', 'The shiny glaze', 'the glaze'], ['electric-fan', 'A cooling fan', 'a fan']], did: 0, proof: /water/i },
  'Why do old books smell so good?': { about: 'book', of: [['duster', 'The dust', 'the dust'], ['bookcase', 'The shelf', 'the shelf'], ['sheet-of-paper', 'Old paper', 'the paper']], did: 2, proof: /paper/i },
  'Why do eggs go hard when you boil them?': { about: 'egg', of: [['eggshell', 'The shell melts', 'the shell'], ['ball of wool', 'Tangled proteins', 'tangled proteins'], ['water drop', 'Water gets in', 'the water']], did: 1, proof: /protein/i },
  'How does a video call cross the ocean?': { about: 'laptop', of: [['lightbulb', 'As light', 'light'], ['speaker', 'As sound', 'sound'], ['bottle', 'In a bottle', 'a bottle']], did: 0, it: 'It goes as light.', proof: /\blight\b/i },
  'How do they get the caffeine out of coffee?': { about: 'cup-of-coffee', of: [['tweezers', 'Tiny tweezers', 'tweezers'], ['magnet', 'A magnet', 'a magnet'], ['shower', 'A good wash', 'a good wash']], did: 2, proof: /wash/i },
  'How does Wi-Fi get through walls?': { about: 'router', of: [['wire', 'A secret wire', 'a wire'], ['radio', 'Radio waves', 'radio waves'], ['drill', 'Tiny holes', 'tiny holes']], did: 1, proof: /radio/i },
  'Why do kettles go quiet before they boil?': { about: 'kettle', of: [['bubble', 'The bubbles', 'the bubbles'], ['pan-lid', 'The lid', 'the lid'], ['light-switch', 'The switch', 'the switch']], did: 0, proof: /bubbles/i },
  'How does a whole song fit in a phone?': { about: 'phone', of: [['vinyl record', 'A tiny record', 'a tiny record'], ['violin', 'A tiny band', 'a tiny band'], ['calculator', 'As numbers', 'numbers']], did: 2, proof: /numbers/i },
  'Why is a banknote worth anything?': { about: 'banknote', of: [['gold bar', 'Gold in a vault', 'the gold'], ['handshake', 'Trust', 'trust'], ['scroll', 'The fancy paper', 'the paper']], did: 1, proof: /trust|expects/i },
  'How does a phone charge with no wire?': { about: 'phone', of: [['magnet', 'A magnetic field', 'a magnetic field'], ['radiator', 'Warmth', 'the warmth'], ['router', 'The Wi-Fi', 'the Wi-Fi']], did: 0, proof: /magnetic/i },
  'Why does mint taste cold?': { about: 'mint leaf', of: [['ice cube', 'It really is cold', 'real cold'], ['wind', 'A cool breeze', 'a breeze'], ['tongue', 'A fooled tongue', 'a fooled tongue']], did: 2, proof: /sensors|signal/i },
  'Why does rain smell so good?': { about: 'rain', of: [['umbrella', 'Wet umbrellas', 'umbrellas'], ['soil', 'The dry soil', 'the soil'], ['puddle', 'The puddles', 'the puddles']], did: 1, proof: /soil/i },
  'Why does music give you goosebumps?': { about: 'music', of: [['alarm bell', 'A tiny alarm', 'a tiny alarm'], ['snowflake', 'A cold draught', 'the cold'], ['ghost', 'A passing ghost', 'a ghost']], did: 0, proof: /alarm/i },
  'Why do plane windows have a tiny hole?': { about: 'plane', of: [['bird', 'A cheeky bird', 'a bird'], ['screw', 'A lost screw', 'a lost screw'], ['pressure gauge', 'Air pressure', 'air pressure']], did: 2, proof: /pressure|cabin air/i },
  'Why do prices end in 99?': { about: 'price tag', of: [['till', 'A broken till', 'the till'], ['number-nine', 'The first number', 'the first number'], ['crown', 'An old tax', 'a tax']], did: 1, proof: /\bnine\b/i },
  'Why does your voice sound odd recorded?': { about: 'microphone', of: [['skull', 'Your skull', 'your skull'], ['parrot', 'A cheeky parrot', 'a parrot'], ['handkerchief', 'A bit of a cold', 'a cold']], did: 0, proof: /skull/i },
  'How does a plane stay up?': { about: 'plane', of: [['jet engine', 'Just the engines', 'just the engines'], ['balloons', 'It is full of gas', 'gas'], ['wing', 'Air on the wings', 'air on the wings']], did: 2, proof: /wings/i },
  'Why is the sea salty?': { about: 'sea-wave', of: [['whale', 'Whales crying', 'the whales'], ['river', 'The rivers', 'the rivers'], ['crisps', 'Dropped crisps', 'the crisps']], did: 1, proof: /rivers/i },
  'How do woodpeckers avoid headaches?': { about: 'woodpecker', of: [['brain', 'A small brain', 'a small brain'], ['helmet', 'A tiny helmet', 'a helmet'], ['tree', 'Soft trees', 'soft trees']], did: 0, proof: /brain/i },
  'Why do you walk in and forget why?': { about: 'light switch', of: [['slippers', 'Your slippers', 'your slippers'], ['clock', 'The time of day', 'the time'], ['door', 'The doorway', 'the doorway']], did: 2, it: 'It may be the doorway.', proof: /doorway/i },
  'Why does an hour have 60 minutes?': { about: 'clock', of: [['roman helmet', 'The Romans', 'the Romans'], ['clay tablet', 'The Babylonians', 'the Babylonians'], ['grandfather-clock', 'A clockmaker', 'a clockmaker']], did: 1, proof: /babylon/i },
  'Why do floorboards creak at night?': { about: 'moon', of: [['snowflake', 'The cooling house', 'the cooling house'], ['ghost', 'A ghost', 'a ghost'], ['mouse', 'A mouse', 'a mouse']], did: 0, proof: /cool/i },
  "Why don't satellites fall down?": { about: 'satellite', of: [['feather', 'No gravity there', 'Gravity is there.'], ['string', 'Hidden strings', 'strings'], ['speedometer', 'Their speed', 'their speed']], did: 2, proof: /\bfast\b/i },
  'How does a fridge keep cold?': { about: 'fridge', of: [['ice cube', 'It makes cold', 'It never makes cold.'], ['radiator', 'It moves heat out', 'moving heat out'], ['lightbulb', 'The light goes off', 'the light']], did: 1, it: 'It moves heat out.', proof: /heat outside|moving heat/i },
  'How does a heavy ship float?': { about: 'ship', of: [['sea-wave', "The water's push", 'the push of the water'], ['feather', 'Very light steel', 'light steel'], ['engine', 'The engines', 'the engines']], did: 0, proof: /pushes/i },
  "Why isn't Pluto a planet any more?": { about: 'telescope', of: [['balloons', 'It shrank', 'shrinking'], ['rocket', 'It moved away', 'moving away'], ['rule book', 'A new rule', 'a new rule']], did: 2, proof: /meaning/i },
  'How does a key know its own lock?': { about: 'padlock', of: [['magnet', 'A magnet', 'a magnet'], ['key', 'The cuts in it', 'the cuts in it'], ['paint-tin', 'Its colour', 'its colour']], did: 1, proof: /\bcuts\b/i },
  'Why do you jolt awake as you fall asleep?': { about: 'bed', of: [['brain', 'Your brain', 'your brain'], ['cat', 'The cat', 'the cat'], ['coiled-spring', 'A loose spring', 'a spring']], did: 0, it: 'It may be your brain.', proof: /brain/i },
  'Why does the Tower of Pisa lean?': { about: 'tower-of-pisa', of: [['wind', 'The wind', 'the wind'], ['brick', 'Wonky bricks', 'the bricks'], ['soil', 'Soft ground', 'soft ground']], did: 2, proof: /ground/i },
  'How do ants all find your picnic?': { about: 'picnic basket', of: [['binoculars', 'Sharp eyes', 'sharp eyes'], ['nose', 'A trail of smell', 'a trail of smell'], ['whistle', 'A loud whistle', 'a whistle']], did: 1, proof: /scent|smell/i },
  'Why do wheels spin backwards in films?': { about: 'wheel', of: [['film camera', 'The camera', 'the camera'], ['road', 'The road', 'the road'], ['eye', 'Tired eyes', 'tired eyes']], did: 0, proof: /camera/i },
  'How does a toilet flush with no power?': { about: 'toilet', of: [['coiled-spring', 'A big spring', 'a spring'], ['battery', 'A hidden battery', 'a battery'], ['water drop', 'Falling water', 'falling water']], did: 2, proof: /water/i },
  'Why do cut apples go brown?': { about: 'apple', of: [['sun', 'Sunburn', 'sunburn'], ['wind', 'The air', 'the air'], ['worm', 'A worm', 'a worm']], did: 1, proof: /\bair\b/i },
  'Why do zebras have stripes?': { about: 'zebra', of: [['fly', 'Biting flies', 'the flies'], ['zebra crossing', 'Road safety', 'road safety'], ['mirror', 'Showing off', 'showing off']], did: 0, it: 'It is probably the flies.', proof: /flies/i },
  'Why is February so short?': { about: 'calendar', of: [['crown', 'A greedy emperor', 'a greedy emperor'], ['snowflake', 'The cold', 'the cold'], ['cardboard-box', 'Leftover days', 'leftover days']], did: 2, proof: /left/i },
  'Why does cling film cling?': { about: 'cling film', of: [['hook', 'Little hooks', 'hooks'], ['chain', 'Tiny chains', 'tiny chains'], ['water drop', 'Damp hands', 'damp hands']], did: 1, proof: /chains/i }
};

/** What the site's other questions are about, each by the bank's name for its picture: it stands on the key to that question, at the end of a reel somebody was sent (starsFor). */
const STARS = {
  'How do fireflies glow?': 'firefly',
  "Why don't spiders stick to their own webs?": 'spider',
  'How do pigeons find their way home?': 'pigeon',
  'Why does your tummy rumble?': 'stomach',
  'Why does ice cream give you brain freeze?': 'ice-lolly',
  'Why is yawning catching?': 'pillow',
  'Why do your feet get pins and needles?': 'foot',
  'Why do paper cuts hurt so much?': 'sheet of paper',
  'Why do dreams vanish when you wake up?': 'dreamcatcher',
  'Why does time speed up as you get older?': 'hourglass',
  'Why does shaken cola explode?': 'drink-can',
  'How do you grow a seedless grape?': 'grapes',
  'How do you make a strong password?': 'padlock',
  'How does your phone know which way is up?': 'phone',
  'How do you spot a fake email?': 'email',
  'How does autocorrect guess your word?': 'text message',
  "Why can't a country just print more money?": 'banknote',
  'How do supermarkets get you to buy more?': 'shopping trolley',
  'How does a small debt grow so big?': 'snowball',
  'How does insurance make any money?': 'umbrella',
  'What actually is inflation?': 'price-tag',
  'Why is space dark if the Sun is so bright?': 'sun',
  'What if you fell into a black hole?': 'black hole',
  'How does the Moon move the sea?': 'sea-wave',
  'How does soap actually clean things?': 'soap',
  'How do you open a stuck jar?': 'jam jar',
  'How do you keep cut flowers alive longer?': 'bunch-of-flowers',
  'How do you stop a door squeaking?': 'door',
  'How did people wake before alarm clocks?': 'cockerel'
};

/** A line that leans on the one before it, so it cannot be a reel's first: "That gas is squeezed into the cola". */
export const LEANS = /^(so|but|and|then|because|that|those|these|this|it|its|it's|they|their|he|she|in there|there|here|in it|both|each time|now|the driver behind)\b/i;

let bank = null;
const ASKED = new Map(Object.keys(GUESSES).map((question) => [asWritten(question), question]));

const ABOUT = new Map([...Object.entries(STARS), ...Object.entries(GUESSES).map(([question, { about }]) => [question, about])]);

/** What each of `questions` is about, as a page draws it: { [question]: { is, rows?, colours? } }, its drawing with it where the player has none of its own. */
export function starsFor(questions, from = bank ??= createBank()) {
  return Object.fromEntries(questions.flatMap((question) => {
    const name = ABOUT.get(question), found = !name || isThingName(name) ? null : from.find(name);
    return name && (found?.rows || isThingName(name)) ? [[question, found ? { is: found.name, rows: found.rows, ...(found.colours ? { colours: found.colours } : {}) } : { is: name }]] : [];
  }));
}

/** The line-up for what was `asked`, one of the site's own questions, over its `reel` as written, its drawings from the bank with it; null where there is none, or the reel does not bear it out. */
export function guessFor(asked, reel, from = bank ??= createBank()) {
  const question = ASKED.get(asWritten(asked)), guess = GUESSES[question], scenes = reel?.scenes ?? [];
  return guess && scenes.length >= 4 && guess.proof.test(scenes[0].say) && !LEANS.test(scenes[1].say) ? lineUpOf(question, from) : null;
}

/** The three that might have done it, for `question` as it is written above, and its drawings from the bank with it; null where there is none. */
export function lineUpOf(question, from = bank ??= createBank()) {
  const guess = GUESSES[question];
  if (!guess) return null;
  // the player draws its own things by name: the page is sent the bank's
  const drawings = {}, name = (asked) => {
    if (isThingName(asked)) return asked;
    const { name: is, rows, colours } = from.find(asked) ?? {};
    if (rows) drawings[is] = { rows, ...(colours ? { colours } : {}) };
    return is ?? null;
  };
  const about = name(guess.about), of = guess.of.map(([asked, label, says]) => ({ is: name(asked), label, says }));
  return about && of.every(({ is }) => is) ? { asks: question, about, of, did: guess.did, it: guess.it ?? `It was ${of[guess.did].says}.`, drawings } : null;
}
