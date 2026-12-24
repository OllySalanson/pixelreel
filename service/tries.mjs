// The picture beside each of the home page's things to try, by what is in the question ("Why does popcorn pop?" a box of
// popcorn): each a drawing the site has already, from the picture bank or the player's own library, so it looks as the reel
// it starts does. Drawn on one small sheet, site/art/tries.png (npm run site-art), of which each button shows its own
// square (.mynotes-try-one in site.css). There was an arrow by every one of them, the same by all, which said nothing.
// No two have the same picture. A new thing to try needs its own here (test/tries.test.js), then npm run site-art.
import { readPictures } from './bank.mjs';
import { THINGS } from '../src/library.js';
import { PALETTE } from '../src/palette.js';

/** Each thing to try and the name of its picture. Its place in the list is its square on the sheet. */
export const TRY_PICTURES = {
  'Why does popcorn pop?': 'popcorn', 'Why do songs get stuck in your head?': 'headphones', 'How do fireflies glow?': 'firefly',
  'Why do traffic jams come from nowhere?': 'traffic-jam', 'Why does toothpaste ruin orange juice?': 'toothpaste', 'How does noise-cancelling work?': 'sound-waves',
  'Why do stars twinkle?': 'shooting-star', "Why can't a country just print more money?": 'money-printer', 'Why does shaken cola explode?': 'cola-bottle',
  "Why can't you tickle yourself?": 'feather', "Why don't spiders stick to their own webs?": 'spider-web', 'How does soap actually clean things?': 'soap',
  'Why do bananas ripen everything near them?': 'bunch-of-bananas', 'How does a QR code still work when torn?': 'qr-code', 'How do supermarkets get you to buy more?': 'shopping-trolley',
  'Why do cables tangle themselves?': 'cable', 'Why do flamingos stand on one leg?': 'flamingo', 'Why does your tummy rumble?': 'stomach',
  'How does a compass know where north is?': 'compass', 'Why does turning it off and on again work?': 'power-button', 'How do the holes get into Swiss cheese?': 'cheese-wedge',
  'Why can you hear the sea in a shell?': 'shell', 'How do you open a stuck jar?': 'pickle-jar', 'How do you make a strong password?': 'padlock',
  'How do bees make honey?': 'bee', 'What actually is a hiccup?': 'diaphragm', 'How do touchscreens feel your finger?': 'touchscreen',
  'What does a candle flame actually burn?': 'candle', 'Why does honey never go off?': 'honey-jar', 'How do banks make money from savings?': 'piggy-bank',
  'How does non-stick stick to the pan?': 'frying-pan', "How does a phone know it's your face?": 'face-scan', 'Why do onions make you cry?': 'onion',
  'Why do boomerangs come back?': 'boomerang', 'How do pigeons find their way home?': 'pigeon', 'How do vending machines know a coin?': 'vending-machine',
  'Why does chilli feel hot?': 'chilli', 'What actually is the cloud?': 'cloud-storage', "Why don't microwaves heat the plate?": 'microwave-oven',
  'Why do old books smell so good?': 'old-book', 'Why do eggs go hard when you boil them?': 'boiled-egg', 'How does a video call cross the ocean?': 'video-call',
  'How does a small debt grow so big?': 'stack-of-coins', 'How do you keep cut flowers alive longer?': 'bunch-of-flowers', 'How do they get the caffeine out of coffee?': 'coffee-beans',
  'How does Wi-Fi get through walls?': 'wifi-router', 'How does insurance make any money?': 'umbrella', 'Why do kettles go quiet before they boil?': 'kettle',
  'How does a whole song fit in a phone?': 'vinyl-record', 'Why is a banknote worth anything?': 'banknote', 'How does a phone charge with no wire?': 'wireless-charger',
  'How does your phone know which way is up?': 'phone', 'Why does mint taste cold?': 'mint-leaf', 'How did people wake before alarm clocks?': 'cockerel',
  'Why does rain smell so good?': 'puddle', 'Why does music give you goosebumps?': 'goosebumps', 'Why do plane windows have a tiny hole?': 'plane-window',
  'Why is space dark if the Sun is so bright?': 'north-star', 'Why do prices end in 99?': 'price-tag', 'Why does your voice sound odd recorded?': 'cassette-tape',
  'Why does ice cream give you brain freeze?': 'ice-cream', 'What if you fell into a black hole?': 'black-hole', 'How do you spot a fake email?': 'phishing-email',
  'How does a plane stay up?': 'plane', 'Why is yawning catching?': 'mouth', 'Why is the sea salty?': 'salt-shaker',
  'How do woodpeckers avoid headaches?': 'woodpecker', 'Why do you walk in and forget why?': 'brain', 'Why does an hour have 60 minutes?': 'mantel-clock',
  'Why do your feet get pins and needles?': 'foot', 'Why do floorboards creak at night?': 'floorboard', 'What actually is inflation?': 'bread-loaf',
  'Why do paper cuts hurt so much?': 'plaster', 'How do you grow a seedless grape?': 'grapes', "Why don't satellites fall down?": 'satellite',
  'How does a fridge keep cold?': 'fridge', 'How does a heavy ship float?': 'container-ship', 'How does autocorrect guess your word?': 'computer-keyboard',
  "Why isn't Pluto a planet any more?": 'pluto', 'How does a key know its own lock?': 'lock-and-key', 'Why do you jolt awake as you fall asleep?': 'bed',
  'Why does the Tower of Pisa lean?': 'tower-of-pisa', 'How does the Moon move the sea?': 'sea-wave', 'How do ants all find your picnic?': 'ant',
  'Why do wheels spin backwards in films?': 'wooden-cart-wheel', 'How does a toilet flush with no power?': 'toilet', 'Why do dreams vanish when you wake up?': 'dream-cloud',
  'Why do cut apples go brown?': 'apple-core', 'Why do zebras have stripes?': 'zebra', 'Why does time speed up as you get older?': 'birthday-cake',
  'Why is February so short?': 'calendar', 'Why does cling film cling?': 'cling-film', 'How do you stop a door squeaking?': 'hinge'
};

/** One square of the sheet, in the drawings' own pixels, and how many go across it. */
export const TRY_SHEET = { wide: 30, high: 26, across: 10 };

/** Where the picture of a thing to try is on the sheet: [across, down], in squares, or null for one with no picture. */
export function tryPlace(words) {
  const at = Object.keys(TRY_PICTURES).indexOf(words);
  return at < 0 ? null : [at % TRY_SHEET.across, Math.floor(at / TRY_SHEET.across)];
}

/** The sheet, as a list of the pixels on it: [colour, x, y], each picture in the middle of its square. */
export function tryPixels() {
  const bank = readPictures(), pixels = [];
  for (const [words, name] of Object.entries(TRY_PICTURES)) {
    const { rows, colours = {} } = THINGS[name] ?? [...bank.values()].find((one) => one.name === name) ?? { rows: null };
    if (!rows) throw new Error(`Nothing is drawn as "${name}", for "${words}".`);
    const wide = Math.max(...rows.map((row) => row.length)), [across, down] = tryPlace(words);
    if (wide > TRY_SHEET.wide || rows.length > TRY_SHEET.high) throw new Error(`"${name}" is ${wide} by ${rows.length}, too big for its square.`);
    const left = across * TRY_SHEET.wide + Math.floor((TRY_SHEET.wide - wide) / 2), top = down * TRY_SHEET.high + Math.floor((TRY_SHEET.high - rows.length) / 2);
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.' && ch !== ' ') pixels.push([colours[ch] ?? PALETTE[ch], left + x, top + y]); }));
  }
  return pixels;
}
