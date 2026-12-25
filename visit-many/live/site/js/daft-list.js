// What the picture bank's cartoon machine can say (/bank, daft.js): somebody, what they do, a thing, and a place, any of
// them with any other, each one a picture or a move the reels are made of. Chosen by hand from the bank for being funny
// beside anything at all: no flags, nobody's faith, no weapon, nothing about illness, war or a grave, and no way to say
// that a thing is blown up. Nothing here touches the page, so Node can test it and the service can draw a cartoon's card.
import { THINGS } from '../../src/library.js';

const an = (words) => `${/^(?!uni)[aeiou]/i.test(words) ? 'an' : 'a'} ${words}`;   // a unicorn, a unicycle
const spoken = (name) => name.replace(/-/g, ' ');

/** People, each in an outfit of the stage's own; everybody else is a picture of the bank's. */
const PEOPLE = {
  astronaut: { is: 'woman', wears: 'spacesuit', skin: 'deep' }, wizard: { is: 'older-man', wears: 'wizard', skin: 'light' }, pirate: { is: 'man', wears: 'pirate', skin: 'medium' },
  knight: { is: 'woman', wears: 'armour', skin: 'light', hair: 'ginger' }, superhero: { is: 'man', wears: 'superhero', skin: 'deep' }, vampire: { is: 'man', wears: 'vampire', skin: 'light' },
  mermaid: { is: 'woman', wears: 'mermaid', skin: 'medium' }, clown: { is: 'man', wears: 'clown', skin: 'light' }, chef: { is: 'man', wears: 'chef', skin: 'medium' }, ninja: { is: 'girl', wears: 'ninja', skin: 'medium' },
  granny: { is: 'older-woman', skin: 'deep', hair: 'grey' }, postie: { is: 'woman', wears: 'postie', skin: 'light', hair: 'blonde' }, king: { is: 'older-man', wears: 'royal-robe', skin: 'deep' }
};

/** Who: [name, what the sentence says]. */
const who = 'aardvark alligator alpaca anteater armadillo badger bear beaver bison camel capybara chameleon cheetah chicken cow crocodile dachshund dinosaur dodo donkey elephant fox frog giraffe goat gorilla guinea-pig hamster hedgehog hippo hyena iguana kangaroo koala lemur lion llama lobster meerkat mole moose octopus orangutan ostrich otter owl panda parrot pelican penguin platypus polar-bear pony porcupine puffin pug rabbit raccoon red-panda rhino sheep skunk sloth snail squirrel tiger toad tortoise toucan turkey walrus warthog wombat yak zebra dragon unicorn goblin ghost troll zombie bigfoot robot alien snowman garden-gnome scarecrow gingerbread-man'.split(' ');
const SAID = { bigfoot: 'Bigfoot', 'garden-gnome': 'a garden gnome' };
export const WHO = [...Object.keys(PEOPLE), ...who].map((name) => ({ name, says: SAID[name] ?? an(spoken(name)), ...(PEOPLE[name] ? { person: PEOPLE[name] } : {}) }));

/** What: one of it, and many of it, for when it rains them. */
const what = {
  sandwich: 'sandwiches', doughnut: 'doughnuts', pizza: 'pizzas', burger: 'burgers', 'birthday-cake': 'birthday cakes', banana: 'bananas', pineapple: 'pineapples', watermelon: 'watermelons', jelly: 'jellies', 'ice-lolly': 'ice lollies',
  'hot-dog': 'hot dogs', 'fried-egg': 'fried eggs', crumpet: 'crumpets', 'scotch-egg': 'Scotch eggs', baguette: 'baguettes', turnip: 'turnips', cabbage: 'cabbages', carrot: 'carrots', gherkin: 'gherkins', lollipop: 'lollipops', pretzel: 'pretzels',
  sofa: 'sofas', armchair: 'armchairs', toaster: 'toasters', kettle: 'kettles', teapot: 'teapots', bath: 'baths', 'grandfather-clock': 'grandfather clocks', 'alarm-clock': 'alarm clocks', umbrella: 'umbrellas', bucket: 'buckets', 'lava-lamp': 'lava lamps',
  'washing-machine': 'washing machines', fridge: 'fridges', 'garden-shed': 'garden sheds', lawnmower: 'lawnmowers', wheelbarrow: 'wheelbarrows', trampoline: 'trampolines', 'bouncy-castle': 'bouncy castles', 'rubber-duck': 'rubber ducks', 'teddy-bear': 'teddy bears',
  'double-decker-bus': 'double-decker buses', tractor: 'tractors', 'fire-engine': 'fire engines', 'steam-train': 'steam trains', 'hot-air-balloon': 'hot air balloons', submarine: 'submarines', 'ice-cream-van': 'ice cream vans', 'camper-van': 'camper vans', unicycle: 'unicycles', skateboard: 'skateboards', 'pirate-ship': 'pirate ships',
  'grand-piano': 'grand pianos', trumpet: 'trumpets', tuba: 'tubas', accordion: 'accordions', bagpipes: 'bagpipes', banjo: 'banjos', 'disco-ball': 'disco balls', guitar: 'guitars', xylophone: 'xylophones',
  'top-hat': 'top hats', wellies: 'wellies', underpants: 'underpants', socks: 'socks', cactus: 'cacti', sunflower: 'sunflowers', 'christmas-tree': 'Christmas trees', toadstool: 'toadstools', 'full-moon': 'moons', iceberg: 'icebergs', snowman: 'snowmen',
  lighthouse: 'lighthouses', windmill: 'windmills', castle: 'castles', igloo: 'igloos', treehouse: 'treehouses', 'eiffel-tower': 'Eiffel Towers', 'big-ben': 'Big Bens', stonehenge: 'Stonehenges', 'phone-box': 'phone boxes', postbox: 'postboxes', 'road-cone': 'traffic cones', 'traffic-light': 'traffic lights', scarecrow: 'scarecrows',
  jellyfish: 'jellyfish', goldfish: 'goldfish', caterpillar: 'caterpillars', 'paper-plane': 'paper planes', 'rocking-horse': 'rocking horses', kite: 'kites', spaceship: 'spaceships', ufo: 'flying saucers', robot: 'robots', computer: 'computers', 'old-tv': 'old televisions', piggy: 'piggy banks', 'magic-lamp': 'magic lamps', crown: 'crowns', anchor: 'anchors', haystack: 'haystacks'
};
const ONE = {
  'double-decker-bus': 'a double-decker bus', bagpipes: 'some bagpipes', wellies: 'some wellies', underpants: 'some underpants', socks: 'some socks', 'full-moon': 'the Moon', 'eiffel-tower': 'the Eiffel Tower', 'big-ben': 'Big Ben', stonehenge: 'Stonehenge', 'scotch-egg': 'a Scotch egg',
  'christmas-tree': 'a Christmas tree', 'road-cone': 'a traffic cone', 'old-tv': 'an old television', piggy: 'a piggy bank', ufo: 'a flying saucer'
};
const FILED = { piggy: 'piggy-bank' };
export const WHAT = Object.entries(what).map(([key, many]) => ({ name: FILED[key] ?? key, says: ONE[key] ?? an(spoken(key)), many }));

/** Where: the place's picture, and how the sentence ends. */
export const WHERE = Object.entries({
  'mars-surface': 'on Mars', 'moon-surface': 'on the Moon', 'under-the-sea': 'under the sea', 'outer-space': 'in space', sea: 'at the seaside', 'circus-big-top': 'at the circus', 'castle-grounds': 'outside a castle', 'supermarket-aisles': 'in the supermarket',
  'library-room': 'in the library', jungle: 'in the jungle', 'desert-dunes': 'in the desert', 'ski-slope': 'on a ski slope', snowfield: 'in the snow', 'tropical-beach': 'on a desert island', 'swimming-baths': 'at the swimming baths', 'ship-deck': 'on a ship', 'inside-bus': 'on a bus', 'museum-hall': 'in a museum',
  'london-street': 'in London', 'paris-street': 'in Paris', 'new-york-street': 'in New York', 'volcano-slopes': 'on a volcano', 'haunted-mansion': 'at a haunted house', 'throne-room': 'in a throne room', 'party-room': 'at a party', farmyard: 'on a farm', 'golf-course': 'on a golf course', 'motorway-lanes': 'on the motorway',
  'picture-gallery': 'in an art gallery', 'pyramid-site': 'by the pyramids', 'race-circuit': 'on a race track', 'restaurant-dining': 'in a posh restaurant', 'savanna-plain': 'on safari', 'tennis-arena': 'at the tennis', 'concert-stage': 'on stage', 'village-green': 'on the village green', zoo: 'at the zoo', bathroom: 'in the bathroom',
  'futuristic-city': 'in the future', 'alien-planet': 'on another planet', 'meeting-room': 'in a meeting', 'dentist-surgery': 'at the dentist', 'exam-hall': 'in an exam', courtroom: 'in court', 'post-office-counter': 'at the post office', 'inside-lift': 'in a lift', 'news-studio': 'on the news', kitchen: 'in the kitchen', school: 'at school',
  festival: 'at a festival', station: 'at the station', park: 'in the park', 'football-ground': 'at the football', 'theme-park': 'at a theme park', 'neon-street': 'in the city at night', 'flying': null
}).filter(([, says]) => says).map(([name, says]) => ({ name, says }));

/**
 * What they do: { name, says, moves(what) }, its moves each one of the stage's own (MOVES, src/stage.js). `many` is a verb
 * that takes many of a thing, and `alone` one whose thing is not there from the start, so whoever does it stands in the middle.
 */
export const DOES = [
  { name: 'eats', says: 'eats', moves: () => [{ do: 'eat', who: 'who', what: 'what', at: 0.9 }] },
  { name: 'loves', says: 'falls in love with', moves: () => [{ do: 'mark', on: 'who', with: 'heart', at: 0.8 }, { do: 'beat', who: 'who', at: 1.1 }, { do: 'rise', on: 'what', what: 'heart', at: 1.8 }] },
  { name: 'fights', says: 'fights', moves: () => [{ do: 'fight', who: 'who', to: 'what', at: 0.8 }] },
  { name: 'circles', says: 'runs rings round', moves: () => [{ do: 'orbit', who: 'who', to: 'what', at: 0.8 }] },
  { name: 'sits-on', says: 'sits on', moves: () => [{ do: 'put', what: 'who', on: 'what', at: 0.9 }] },
  { name: 'launches', says: 'launches', moves: () => [{ do: 'shake', who: 'what', at: 0.8 }, { do: 'launch', who: 'what', at: 1.8 }, { do: 'cheer', who: 'who', at: 2.6 }] },
  { name: 'sings-to', says: 'sings to', moves: () => [{ do: 'rise', on: 'who', what: 'music', at: 0.7 }, { do: 'wave', from: 'who', to: 'what', at: 0.9 }, { do: 'cheer', who: 'what', at: 2.2 }] },
  { name: 'fears', says: 'is scared of', moves: () => [{ do: 'say', who: 'who', text: 'Eek!', at: 0.8 }, { do: 'shake', who: 'who', again: true, at: 0.9 }] },
  { name: 'rains', says: 'makes it rain', many: true, alone: true, moves: (what) => [{ do: 'cheer', who: 'who', at: 0.8 }, { do: 'fall', what, at: 1 }] },
  { name: 'grows', says: 'grows', moves: () => [{ do: 'grow', who: 'what', at: 0.9 }, { do: 'cheer', who: 'who', at: 2.4 }] },
  { name: 'parties-with', says: 'throws a party for', moves: () => [{ do: 'fall', what: 'confetti', at: 0.7 }, { do: 'cheer', who: 'who', at: 1 }, { do: 'cheer', who: 'what', at: 1.3 }] },
  { name: 'spins', says: 'spins', moves: () => [{ do: 'spin', who: 'what', at: 0.8 }, { do: 'cheer', who: 'who', at: 1.8 }] },
  { name: 'bumps-into', says: 'bumps into', moves: () => [{ do: 'crash', who: 'who', to: 'what', at: 0.9 }] },
  { name: 'becomes', says: 'turns into', alone: true, moves: (what) => [{ do: 'shake', who: 'who', at: 0.8 }, { do: 'change', who: 'who', what, at: 1.9 }] }
];

export const LISTS = { who: WHO, does: DOES, what: WHAT, where: WHERE };
export const PARTS = Object.keys(LISTS);
/** How many cartoons there are. */
export const HOW_MANY = PARTS.reduce((n, part) => n * LISTS[part].length, 1);

const one = (part, name) => LISTS[part].find((entry) => entry.name === name) ?? null;

/** A cartoon ({ who, does, what, where }, each a name) as its address says it: penguin.eats.double-decker-bus.mars-surface */
export const addressOf = (daft) => PARTS.map((part) => daft[part]).join('.');

/** The cartoon an address says, or null where any part of it is not on the lists: only what is on them is ever drawn. */
export function daftFrom(address) {
  const said = String(address ?? '').split('.');
  if (said.length !== PARTS.length) return null;
  const daft = Object.fromEntries(PARTS.map((part, i) => [part, said[i]]));
  return PARTS.every((part) => one(part, daft[part])) && daft.who !== daft.what ? daft : null;
}

/** What each part of a cartoon says: { who: 'A penguin', does: 'eats', what: 'a double-decker bus', where: 'on Mars' }. */
export function saysOf(daft) {
  const does = one('does', daft.does), thing = one('what', daft.what), start = one('who', daft.who).says;
  return { who: start[0].toUpperCase() + start.slice(1), does: does.says, what: does.many ? thing.many : thing.says, where: one('where', daft.where).says };
}

export const sentenceOf = (daft) => `${Object.values(saysOf(daft)).join(' ')}.`;

/** The names of the pictures a cartoon needs from the bank (its people and a few places are the player's own). */
export const picturesOf = (daft) => [daft.who, daft.what, daft.where].filter((name) => !Object.hasOwn(PEOPLE, name));

/** The cartoon as a stage (src/stage.js), as a reel's own picture is written. Whoever does it faces what they do it to: the bank's pictures face left, and are turned. */
export function stageOf(daft) {
  const does = one('does', daft.does), { person } = one('who', daft.who);
  const things = [{ id: 'who', spot: does.alone ? 'middle' : 'left', ...(person ?? { is: daft.who, ...(Object.hasOwn(THINGS, daft.who) ? {} : { flip: true }) }) }];
  if (!does.alone) things.push({ id: 'what', spot: 'right', is: daft.what });
  return { type: 'stage', place: daft.where, things, moves: does.moves(daft.what) };
}

/** Another cartoon, by `random` (0 to 1): `daft` with only its `part` changed, or with every part of it changed. Never what it was, and nobody does anything to one of themselves. */
export function another(daft, part = null, random = Math.random) {
  const next = { ...daft };
  for (const from of part ? [part] : PARTS) {
    const rest = LISTS[from].filter(({ name }) => name !== daft?.[from] && !(from === 'what' && name === next.who) && !(part === 'who' && name === next.what));
    next[from] = rest[Math.floor(random() * rest.length)].name;
  }
  return next;
}
