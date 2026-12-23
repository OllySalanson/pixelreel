// The weather of a scene is the weather it is about. A reel has a few settings of its own, and its open air is always a
// fine day: penguins "happy on ice" stood on green hills, a storm was counted in sunshine, and rain with nothing to fall
// from came down inside a living room (looked over, 23 Dec 2026). So where a scene's title, caption, things or moves say
// snow, cold, a storm, rain or night, and it stands in one of those, it stands in a setting of the bank's that has that
// weather instead (docs/bank.md). A setting somebody chose for itself, such as a farmyard, stays, as does any scene with
// the sun, a hot day or a rainbow in it. What is only said does not count, as a line may name winter in passing.
import { SKY, weatherOf } from '../src/stage.js';

/** The player's own settings that are open air by day. The seaside is not one: what is at sea has nowhere else to be. */
const FINE_DAY = new Set(['outside', 'park', 'street']);

/** Rooms, the player's own and the bank's, where nothing falls from the sky. */
const ROOMS = new Set([
  'home', 'office', 'surgery', 'shop', 'school', 'kitchen', 'bedroom', 'cafe',
  'bathroom', 'bedroom-studio', 'community-hall', 'computer-lab', 'dining-room', 'factory-floor', 'food-factory', 'gymnasium', 'health-clinic', 'home-study', 'hospital-corridor',
  'hospital-ward', 'hotel-room', 'laboratory', 'lecture-hall', 'library-room', 'meeting-room', 'museum-hall', 'music-room', 'nursery-playroom', 'restaurant-kitchen', 'school-corridor',
  'school-hall', 'server-room', 'supermarket-aisles', 'victorian-classroom', 'victorian-parlour', 'waiting-room', 'warehouse-aisles', 'workshop'
]);

/** Words that say the sun is out, that it is by day, or that somewhere hot is in it too, whatever else is said. */
const SUN = /\b(?:cactus|cacti|palm trees?|deserts?|tropical|sun|suns|sunny|sunshine|sunlight|sunlit|sunrise|sunset|sunbeams?|rainbows?|summers?|heatwave|daytime|daylight|by day)\b/;
/** And that it is hot, which is no snow; lightning is hot too, and stays a storm. */
const HOT = /\b(?:hot|hottest|hotter)\b/;
const POLAR = /\b(?:penguins?|polar|icebergs?|igloos?|ice floes?|arctic|antarctic|antarctica)\b/;
const SNOW = /\b(?:snow|snows|snowy|snowing|snowfall|snowstorms?|snowflakes?|snowdrifts?|snowman|snowmen|blizzards?|frost|frosty|frozen (?:over|top|lake|pond|river|ground)|below freezing|(?:cold|coldest|freezing|icy) (?:day|days|weather|air|snap|outside|winds?|ground|winters?|nights?)|(?:in|out in|hate|hates) the cold|(?:in|through|over|during|this|deep|mid) (?:the )?winter)\b/;
const STORM = /\b(?:storms?|stormy|thunder|thunderstorms?|thunderclouds?|lightning(?! (?:cable|port|connector|fast|speed|quick))|hurricanes?|typhoons?|cyclones?|tornado|tornadoes)\b/;
const RAIN = /\b(?:rain|rains|raining|rainy|rainfall|raindrops?|downpours?|monsoons?)\b/;
const NIGHT = /\b(?:at night|through the nights?|by night|all night|overnight|night ?time|night sky|midnight|moonlight|moonlit|after dark|in the dark)\b/;

const plain = (...texts) => texts.filter((text) => typeof text === 'string').join(' . ').toLowerCase().replace(/[-_\s]+/g, ' ');
const isList = (value) => (Array.isArray(value) ? value.filter((one) => one !== null && typeof one === 'object') : []);

/** What falls from the sky in a scene with `moves` and `things`: 'rain', 'snow', or null. From a cloud is from the sky; from a tap is not. */
function fromSky(moves, things) {
  const clouds = new Set(things.filter((th) => /\b(?:cloud|clouds|rain|storm|sky|snow)\b/.test(plain(th.is, th.id))).map((th) => th.id));
  const kinds = moves.filter((m) => m.do === 'fall' && (m.on === undefined || clouds.has(m.on))).map((m) => weatherOf(m.what));
  return ['snow', 'rain'].find((kind) => kinds.includes(kind)) ?? null;
}

/**
 * The setting `scene` should stand in, where it stands in `place` (a name the player or the bank has): one with the
 * weather it is about, or `place` itself where that will do. One that names none has the weather its reel, called
 * `title`, is about: in "Why phones die in the cold", the scene of the phone switching off is as cold as the rest.
 */
export function placeInWeather(scene, place, title = '') {
  const things = isList(scene?.picture?.things), moves = isList(scene?.picture?.moves);
  if (!FINE_DAY.has(place)) return place;
  const shown = plain(scene.title, scene.caption, ...things.flatMap((th) => [th.is, th.label]));
  return settingFor(shown, place, things, moves) ?? (HOT.test(shown) ? null : settingFor(plain(title), place, things, moves)) ?? place;
}

/** The setting for a scene of `things` and `moves` that stands in `place`, going by the words it is `about`: `place` itself where that is right, or null where they name no weather. */
function settingFor(about, place, things, moves) {
  if (SUN.test(about) || things.some((th) => SKY.sun.is.includes(th.is))) return place;
  const falls = fromSky(moves, things), dark = NIGHT.test(about);
  const cold = !HOT.test(about) && (falls === 'snow' || SNOW.test(about));
  if (cold && RAIN.test(about)) return place;   // one season against another: no one weather is right
  if (POLAR.test(about)) return 'snowfield';
  if (cold) return place === 'street' ? 'snowy-street' : 'snowy-forest';
  if (dark) return 'night';
  // the street by day has no sun in it, and the houses rain falls on: only open country goes under a grey sky
  if (place !== 'street' && (falls === 'rain' || STORM.test(about) || RAIN.test(about))) return 'moorland';
  return null;
}

/**
 * The moves of `scene`, which stands in `place`, with nothing falling from the ceiling of a room: rain runs from the first
 * thing in it that is not somebody, as meltwater does from an ice box, and snow does not fall. As they were where there is nothing to mend.
 */
export function movesInRoom(scene, place, isSomebody = () => false) {
  const moves = scene?.picture?.moves, things = isList(scene?.picture?.things);
  if (!ROOMS.has(place) || !Array.isArray(moves)) return moves;
  const loose = (m) => m?.do === 'fall' && m.on === undefined && ['rain', 'snow'].includes(weatherOf(m.what));
  if (!moves.some(loose)) return moves;
  const source = things.find((th) => typeof th.id === 'string' && !isSomebody(th.is));
  const kept = moves.flatMap((m) => (!loose(m) ? [m] : weatherOf(m.what) === 'rain' && source ? [{ ...m, on: source.id }] : []));
  return kept.length ? kept : moves;
}
