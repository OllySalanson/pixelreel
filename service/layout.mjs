// The service's own mends to where things stand on a stage: the small slips a writer makes in
// laying a scene out, put right here rather than sent back to be written again, which costs a
// whole second reel. Two things in one spot, or side by side and too wide for it, step apart,
// keeping their order left to right and moving as little as can be, and a big one is drawn at
// the usual size only where no step will do; a walk that ends where something else stands ends
// at a free spot beside it instead, clear of it, as the writer itself mends one when told. Only
// spots and sizes change: every thing and every move stays, every walk still goes somewhere,
// and nothing is pushed off the picture's edge, so a mended scene shows the same things doing
// the same thing. A mend is kept only where the format's own checks (pictureProblems) then find
// less wrong and nothing new, so whatever cannot be mended so is left as it was, for the checks
// to answer and the writer to put right. And a price that lost its point ("9.99" said, 999 counted
// up to) has it put back (pointed). And a building or a vehicle stood in a room goes outdoors (buildingIndoors).
import { W } from '../src/kit.js';
import { pictureProblems } from '../src/pictures.js';
import { CAST, crowded, DRAWN_MAX, drawingsProblems, SPOTS, takenBy, thingWidth } from '../src/stage.js';
import { sumsShown } from './sums.mjs';

const SPOT_NAMES = Object.keys(SPOTS);
const place = (spot) => SPOT_NAMES.indexOf(spot);
const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const placed = (th) => isPlain(th) && Object.hasOwn(SPOTS, th.spot);
const layerOf = (th) => (th.up ? 'air' : 'ground');
/** How far a spot is from the middle, so that what steps aside is not pushed to the edge when it need not be. */
const fromMiddle = (spot) => Math.abs(SPOTS[spot] - SPOTS.middle);
/**
 * How far a thing standing in `spot` runs off the picture's edge, in picture pixels. A mend may
 * run a thing off it by no more than two things side by side may run into each other (stage.js).
 */
const offEdge = (th, spot, drawn) => {
  const half = thingWidth(th, drawn) / 2;
  return Math.max(0, half - SPOTS[spot]) + Math.max(0, SPOTS[spot] + half - W);
};
const EDGE = 6;
/** Whether `me`, standing in `spot`, runs into any of `others` (those in its layer). */
const runsInto = (me, spot, others, drawn) => crowded([...others, { ...me, spot }], drawn).some((pair) => pair.some((th) => th.id === me.id));
/** What a thing is known by from scene to scene: its label, or for the cast, who it is. */
const knownBy = (th) => (typeof th.label === 'string' && th.label.trim() ? th.label.trim().toLowerCase() : CAST.includes(th.is) ? th.is : null);

/** Whether `things` (one layer's, as placed) stand clear of each other: each in a spot of its own, and none running into its neighbour. */
function clear(things, drawn) {
  return new Set(things.map((th) => th.spot)).size === things.length && crowded(things, drawn).length === 0;
}

/**
 * Every way to stand `things` (one layer's) in spots of their own, keeping each left of every
 * thing it stood left of (two that shared a spot may go either way round): lists of spots, in
 * the order of `things`.
 */
function orders(things) {
  const out = [], was = things.map((th) => place(th.spot));
  const go = (i, chosen) => {
    if (i === things.length) { out.push(chosen.map((at) => SPOT_NAMES[at])); return; }
    for (let at = 0; at < SPOT_NAMES.length; at++) {
      if (chosen.includes(at) || chosen.some((other, j) => (was[j] < was[i] && other >= at) || (was[j] > was[i] && other <= at))) continue;
      go(i + 1, [...chosen, at]);
    }
  };
  go(0, []);
  return out;
}

/** Whether list of numbers `a` comes before `b`, the first that differs deciding. */
function before(a, b) {
  const i = a.findIndex((v, n) => v !== b[n]);
  return i >= 0 && a[i] < b[i];
}

/** Every way of choosing some of `items`, the empty choice first. */
const choices = (items) => items.reduce((all, item) => [...all, ...all.map((some) => [...some, item])], [[]]);

/**
 * The ways the things of a stage could start out: in each layer, every placing of its things
 * in spots of their own that keeps their order and leaves none running into its neighbour, with
 * any big ones there drawn at the usual size or not where they are not clear as they stand. Each
 * is { spots, sizes }: the spot and size of each thing of `things` (null for one that has no
 * spot, which is left as it is). A walk may need room as much as a crowd does: a walker beside
 * what it walks to, with no other spot beside it free, steps back a spot to walk up to it.
 */
function startings(things, drawn) {
  const layers = ['ground', 'air'].map((layer) => things.filter((th) => placed(th) && layerOf(th) === layer));
  let ways = [{ spots: things.map((th) => (placed(th) ? th.spot : null)), sizes: things.map((th) => (placed(th) ? th.size : undefined)) }];
  for (const layer of layers) {
    if (!layer.length || layer.length > SPOT_NAMES.length) continue;
    const at = layer.map((th) => things.indexOf(th)), bigs = clear(layer, drawn) ? [] : layer.filter((th) => th.size === 'big');
    const next = [];
    for (const way of ways) {
      for (const smaller of choices(bigs)) {
        for (const spots of orders(layer)) {
          const tried = layer.map((th, i) => ({ ...th, spot: spots[i], size: smaller.includes(th) ? 'medium' : th.size }));
          if (!clear(tried, drawn)) continue;
          const each = { spots: [...way.spots], sizes: [...way.sizes] };
          at.forEach((n, i) => { each.spots[n] = spots[i]; each.sizes[n] = tried[i].size; });
          next.push(each);
        }
      }
    }
    if (next.length) ways = [ways[0], ...next.filter((way) => way.spots.some((spot, i) => spot !== ways[0].spots[i]) || way.sizes.some((size, i) => size !== ways[0].sizes[i]))];
  }
  return ways;
}

/**
 * What each move of a stage does as written, so a mend can keep it: for a walk that takes its
 * thing somewhere it was not, { onto, ran, off }, where `onto` is the id of the thing standing
 * where it ends (in its own layer) or null, `ran` whether it ends running into anything there,
 * and `off` how far it then runs off the picture's edge; null for any other move.
 */
function asWritten(things, moves, drawn) {
  const at = new Map(things.filter(placed).map((th) => [th.id, th]));
  return moves.map((m) => {
    if (!isPlain(m)) return null;
    at.delete(takenBy(m));
    const me = at.get(m.who);
    if (m.do !== 'walk' || !me || !Object.hasOwn(SPOTS, m.to) || me.spot === m.to) return null;
    const others = [...at.values()].filter((th) => th !== me && layerOf(th) === layerOf(me));
    const onto = others.find((th) => th.spot === m.to)?.id ?? null;
    at.set(me.id, { ...me, spot: m.to });
    return { onto, ran: runsInto(me, m.to, others, drawn), off: offEdge(me, m.to, drawn) };
  });
}

/**
 * The moves of a stage whose things start as `things` (placed afresh), with each walk that was
 * written to end where another thing stands sent instead to a free spot beside that thing, where
 * it runs into nothing: of the two, the one it was sent to if that is one, then the one that
 * keeps it on the picture, then the one short of the thing. Gives { moves, walks, off } (`walks`
 * the walks so sent, as { n, from, to }, and `off` how much further off the picture's edge they
 * end than as written), or null when a walk cannot be kept as it was written (`written`, from
 * asWritten): one onto a thing with no such spot beside it, one to a free spot that is free no
 * longer, or that it now runs into a neighbour at, or one that would go nowhere.
 */
function walked(things, moves, drawn, written) {
  const at = new Map(things.filter(placed).map((th) => [th.id, th])), out = [], walks = [];
  let off = 0;
  for (const [n, m] of moves.entries()) {
    if (!isPlain(m)) { out.push(m); continue; }
    at.delete(takenBy(m));
    const me = at.get(m.who), was = written[n];
    if (!was || !me) { out.push(m); continue; }
    const others = [...at.values()].filter((th) => th !== me && layerOf(th) === layerOf(me));
    const taken = (spot) => others.some((th) => th.spot === spot);
    let to = m.to;
    if (was.onto !== null) {
      const goal = others.find((th) => th.id === was.onto);
      if (!goal) return null;
      // only beside what it walked to, and clear of it: a walk that ends further off no longer goes to it
      const ahead = Math.sign(place(me.spot) - place(goal.spot));
      const beside = SPOT_NAMES.filter((spot) => spot !== me.spot && !taken(spot) && Math.abs(place(spot) - place(goal.spot)) === 1 && !runsInto(me, spot, others, drawn))
        .map((spot) => ({ spot, sent: spot === m.to ? 0 : 1, off: Math.max(0, offEdge(me, spot, drawn) - was.off), past: Math.sign(place(spot) - place(goal.spot)) === ahead ? 0 : 1 }))
        .filter((way) => way.off <= EDGE)
        .sort((a, b) => a.sent - b.sent || a.off - b.off || a.past - b.past);
      if (!beside.length) return null;
      to = beside[0].spot;
      off += beside[0].off;
    } else if (taken(to) || to === me.spot || (!was.ran && runsInto(me, to, others, drawn))) return null;   // a walk to a free spot still goes there, as clear as it was
    if (to !== m.to) walks.push({ n, from: m.to, to });
    at.set(me.id, { ...me, spot: to });
    out.push(to === m.to ? m : { ...m, to });
  }
  return { moves: out, walks, off };
}

/**
 * Stage picture `p` with its layout mended, if a mend makes it less wrong (`problems` is what is
 * wrong with it as it is): { picture, steps }, or null when no mend will do. `stood` is where
 * things stood in the scene before (what each is known by, to its spot), so that of two mends
 * as small, the one that keeps the cast where it was is taken.
 */
function mended(p, problems, check, drawn, stood) {
  const things = p.things, moves = Array.isArray(p.moves) ? p.moves : [];
  const written = asWritten(things, moves, drawn);
  let best = null;
  for (const { spots, sizes } of startings(things, drawn)) {
    const now = things.map((th, i) => (spots[i] === null ? th : { ...th, spot: spots[i], ...(sizes[i] === undefined ? {} : { size: sizes[i] }) }));
    const after = walked(now, moves, drawn, written);
    if (!after) continue;
    const picture = { ...p, things: now, moves: after.moves };
    const left = check(picture);
    if (left.length >= problems.length || !left.every((problem) => problems.includes(problem))) continue;
    const steps = [], cost = { left: left.length, off: after.off, resized: 0, moved: 0, walks: after.walks.length, broken: 0, far: 0, edge: 0 };
    let over = false;
    things.forEach((th, i) => {
      if (spots[i] === null) return;
      // nothing is pushed further off the picture's edge than it was, beyond a little
      const off = offEdge(now[i], spots[i], drawn) - offEdge(th, th.spot, drawn);
      if (off > EDGE) over = true;
      cost.off += Math.max(0, off);
      if (spots[i] !== th.spot) {
        steps.push({ id: th.id, from: th.spot, to: spots[i] });
        cost.moved++;
        cost.far += Math.abs(place(spots[i]) - place(th.spot));
        cost.edge += fromMiddle(spots[i]);
        if (!th.up && stood.get(knownBy(th)) === th.spot) cost.broken++;
      }
      if (sizes[i] !== th.size) { steps.push({ id: th.id, size: sizes[i], was: th.size }); cost.resized++; }
    });
    if (over) continue;
    for (const { n, from, to } of after.walks) steps.push({ walk: n, id: moves[n].who, from, to });
    // the least left wrong, then the least run off the picture's edge, nothing drawn smaller, the fewest things moved, then walks,
    // the cast kept where it was, the shortest steps, and nearest the middle
    const key = [cost.left, cost.off, cost.resized, cost.moved, cost.walks, cost.broken, cost.far, cost.edge];
    if (!best || before(key, best.key)) best = { key, picture, steps };
  }
  return best && best.steps.length ? { picture: best.picture, steps: best.steps } : null;
}

/**
 * What a number counting up in `scene` should come to, where it lost its point: its words say 9.99, and nothing in the
 * scene says 999 (versus F2, 23 Dec 2026). Null where it is right, or may be: "99" and then "p" is 0.99 said another way,
 * so one that brings a word after it must be said with that word too. Only what has two places, as money does: 15 may well
 * be fifteen where 1.5 is said too. A number the words never say is left alone, as it is mostly an example (a loaf at £4).
 */
function pointed(scene, move) {
  if (!isPlain(move) || move.do !== 'count' || !Number.isInteger(move.to)) return null;
  const texts = (list, key) => (Array.isArray(list) ? list.map((one) => one?.[key]) : []);
  const said = [scene.title, scene.caption, scene.say, ...texts(scene.picture.things, 'label'), ...texts(scene.picture.moves, 'text')].filter((text) => typeof text === 'string').join(' | ');
  // each number as it is written, its thousands' commas gone and its point a point (a French price is 9,99)
  const numbers = [...said.matchAll(/\d+(?:[.,]\d+)*/g)].map((found) => ({ is: found[0].replace(/,(?=\d{3}(?!\d))/g, '').replace(',', '.'), then: said.slice(found.index + found[0].length).trimStart() }));
  if (numbers.some(({ is }) => Number(is) === move.to)) return null;
  const after = String(move.after ?? '').trim();
  const meant = numbers.find(({ is, then }) => /^\d+\.\d\d$/.test(is) && Number(is.replace('.', '')) === move.to && then.startsWith(after));
  return meant ? Number(meant.is) : null;
}

/**
 * Reel `given` (reel.json, parsed) with the slips in where the things of its stages stand mended,
 * where they can be: { raw, steps }. `steps` says what changed, scene by scene: a thing that
 * stepped aside { scene, id, from, to }, one drawn smaller { scene, id, size, was }, a walk
 * sent to another spot { scene, walk (the move's index), id (who walks), from, to }, a number
 * given its point back { scene, count (the move's index), id (what it is over), from, to }, and a
 * building or a vehicle taken out of a room { scene, place, was }. The reel
 * given is not changed; what comes back may still not play, for the checks to say.
 */
export function laidOut(given) {
  // a board in it for a sum shows the sum the reel writes for it (sumsShown), and only signs where the sum, which is wider,
  // would keep the reel from playing
  const summed = sumsShown(given), out = placedIn(summed);
  if (summed === given || !faulty(out.raw)) return out;
  const plain = placedIn(sumsShown(given, { plain: true }));
  return faulty(plain.raw) ? out : plain;
}

/** Whether any picture of reel `raw` would not play. */
function faulty(raw) {
  const images = isPlain(raw.images) ? Object.keys(raw.images) : [];
  return drawingsProblems(raw.drawings).length > 0 || raw.scenes.some((scene) => isPlain(scene?.picture) && pictureProblems(scene.picture, images, raw.drawings).length > 0);
}

/** What shows a scene really is a room, whatever else is in it: a boiler or a sofa stands in no field. */
const FURNITURE = ['armchair', 'bath', 'bed', 'boiler', 'cooker', 'cupboard', 'desk', 'fridge', 'heater', 'lamp', 'oven', 'radiator', 'router', 'shower', 'sink', 'sofa', 'television', 'toilet', 'tv', 'washing-machine'];

/** The rooms no building stands in. A museum's hall, a showroom or a court is left: what is shown there may be in it. */
const ROOMS = ['home', 'office', 'surgery', 'shop', 'school', 'kitchen', 'bedroom', 'cafe', 'bathroom', 'dining-room', 'home-study', 'hospital-corridor', 'hospital-ward', 'school-corridor', 'school-hall', 'waiting-room'];

/** What is too big for any of them: buildings, and what is driven, flown or sailed. A shop may sell a car (VEHICLES), but no bank stands in one. */
const VEHICLES = ['ambulance', 'boat', 'bus', 'car', 'coach', 'double-decker-bus', 'electric-car', 'electric-train', 'fire-engine', 'helicopter', 'high-speed-train', 'jet-plane', 'lorry', 'minibus', 'plane', 'police-car', 'removal-van', 'school-bus', 'ship', 'steam-train', 'tanker-lorry', 'taxi', 'tractor', 'train', 'tram', 'underground-train', 'van'];
const BUILDINGS = [
  'airport', 'bank', 'bank-building', 'barn', 'bungalow', 'capitol-building', 'care-home', 'castle', 'cathedral', 'church', 'cinema', 'cottage', 'courthouse', 'doctors-surgery', 'factory', 'farmhouse', 'fire-station', 'flats', 'food-bank',
  'garage', 'garden-shed', 'half-built-house', 'hospital', 'hotel', 'house', 'hut', 'library', 'mansion', 'mosque', 'museum', 'office-block', 'old-house', 'palace', 'parliament', 'petrol-station', 'pharmacy', 'police-station', 'post-office',
  'power-station', 'prison', 'pub', 'railway-station', 'restaurant', 'school', 'school-building', 'school-gate', 'semi-detached-house', 'shop', 'skyscraper', 'sports-centre', 'stadium', 'supermarket',
  'terraced-house', 'theatre', 'tower-block', 'town-hall', 'university', 'village-hall', 'warehouse', 'white-house', 'wooden-house'
];

/**
 * Whether the room stage `p` is in has something in it no room holds (BUILDINGS, VEHICLES): "your home" in a bill, the bank in a
 * living room, the school in its own classroom, an ambulance beside the bed. One scene in six with a house in it was written
 * so (88 of 535, 23 Dec 2026), and 8 of the 25 reels Claude wrote for a test had one (a power station on the living
 * room floor). It goes to the open country ("outside", or "night" from a bedroom, which is one at night), where it and what stands beside it are plain to see: the street's own
 * doors and windows crowd a bill. One up in the air is only thought of, and stays, as does a room with its furniture in it.
 */
export function buildingIndoors(p) {
  if (!ROOMS.includes(p.place) || !Array.isArray(p.things)) return false;
  const named = (th) => String(th?.is ?? '').toLowerCase().replace(/[\s_]+/g, '-');
  return p.things.some((th) => !th?.up && (BUILDINGS.includes(named(th)) || (p.place !== 'shop' && VEHICLES.includes(named(th))))) && !p.things.some((th) => FURNITURE.includes(named(th)));
}

/** laidOut, for where things stand alone. */
function placedIn(given) {
  if (!isPlain(given) || !Array.isArray(given.scenes)) return { raw: given, steps: [] };
  const drawn = given.drawings !== undefined && !drawingsProblems(given.drawings).length ? given.drawings : {};
  const images = isPlain(given.images) ? Object.keys(given.images) : [];
  const check = (picture) => pictureProblems(picture, images, drawn);
  let raw = given, stood = new Map();
  const steps = [];
  given.scenes.forEach((scene, i) => {
    let p = scene?.picture;
    if (p?.type !== 'stage' || !Array.isArray(p.things)) return;
    (Array.isArray(p.moves) ? p.moves : []).forEach((move, n) => {
      const to = pointed(scene, move);
      if (to === null) return;
      if (raw === given) raw = structuredClone(given);
      raw.scenes[i].picture.moves[n].to = to;
      steps.push({ scene: i + 1, count: n, id: move.on, from: move.to, to });
    });
    p = raw.scenes[i].picture;
    // the bedroom is a room at night, so it is night outside it too: whoever woke at 3am was put on a sunny hill (23 Dec 2026)
    const out = p.place === 'bedroom' ? 'night' : 'outside';
    if (buildingIndoors(p) && check({ ...p, place: out }).length <= check(p).length) {
      const was = p.place;
      if (raw === given) raw = structuredClone(given);
      raw.scenes[i].picture = p = { ...raw.scenes[i].picture, place: out };
      steps.push({ scene: i + 1, place: out, was });
    }
    const problems = check(p), mend = problems.length ? mended(p, problems, check, drawn, stood) : null;
    if (mend) {
      if (raw === given) raw = structuredClone(given);
      raw.scenes[i].picture = p = structuredClone(mend.picture);
      steps.push(...mend.steps.map((step) => ({ scene: i + 1, ...step })));
    }
    stood = new Map(p.things.filter((th) => placed(th) && !th.up && knownBy(th)).map((th) => [knownBy(th), th.spot]));
  });
  return { raw, steps };
}

/**
 * How many letters across each of `names` (the things reel `given` has a plain card for, to be
 * drawn) may be drawn and the reel still play, all of them at once: { name: letters }, for each
 * that stands on a stage where not even the widest drawing a reel may carry (DRAWN_MAX) would
 * fit. In each scene the new things share its room alike (those on the ground theirs, and those
 * up in the air theirs), at whatever spots the service could mend them into (laidOut), and a
 * thing's room is the least any scene it stands in gives it; so
 * however they come, none drawn as wide as its room crowds another. What is only sent flies
 * small, and needs no room. A scene that does not play even with the cards is left to the checks.
 */
export function roomFor(given, names) {
  const room = {};
  if (!isPlain(given) || !Array.isArray(given.scenes) || !names.length || !isPlain(given.drawings) || drawingsProblems(given.drawings).length) return room;
  const images = isPlain(given.images) ? Object.keys(given.images) : [];
  const box = (cols) => ({ rows: Array.from({ length: 12 }, () => 'k'.repeat(cols)) });
  /** Whether stage `p` plays with each of `here` drawn `cols` across, as it stands or as the service would mend it. */
  const fits = (p, here, cols) => {
    const drawn = { ...given.drawings, ...Object.fromEntries(here.map((name) => [name, box(cols)])) };
    if (!pictureProblems(p, images, drawn).length) return true;
    const { raw } = laidOut({ ...given, scenes: [{ picture: p }], drawings: drawn });
    return !pictureProblems(raw.scenes[0].picture, images, drawn).length;
  };
  for (const scene of given.scenes) {
    const p = scene?.picture;
    if (p?.type !== 'stage' || !Array.isArray(p.things)) continue;
    // what stands on the ground and what is up in the air never run into each other, so each shares its own room
    for (const layer of ['ground', 'air']) {
      const here = [...new Set(p.things.filter((th) => isPlain(th) && layerOf(th) === layer && th.rows === undefined && names.includes(th.is) && Object.hasOwn(given.drawings, th.is)).map((th) => th.is))];
      const now = Math.max(0, ...here.flatMap((name) => given.drawings[name].rows.map((row) => String(row).length)));   // the cards they have now
      if (!here.length || fits(p, here, DRAWN_MAX.cols) || !fits(p, here, now)) continue;
      let cols = DRAWN_MAX.cols - 1;
      while (cols > now && !fits(p, here, cols)) cols--;
      for (const name of here) room[name] = Math.min(room[name] ?? Infinity, cols);
    }
  }
  return room;
}

/** One step laidOut took, in words for the log: with the ids of what moved (`named`), or without them, as the writer's log has it. */
export function stepInWords(step, { named = true } = {}) {
  if (step.place !== undefined) return `what is too big for a room stands ${step.place === 'night' ? 'outside at night' : step.place}, not in ${step.was}`;
  if (step.count !== undefined) return named ? `counted ${step.id} to ${step.to}, not ${step.from}` : 'a number has its point back';
  if (step.walk !== undefined) return named ? `walked ${step.id} to ${step.to}, not ${step.from}` : `a walk ends ${step.to}, not ${step.from}`;
  if (step.size !== undefined) return named ? `drew ${step.id} ${step.size}, not ${step.was}` : `a ${step.was} thing is drawn ${step.size}`;
  return named ? `moved ${step.id} from ${step.from} to ${step.to}` : `a thing stands ${step.to}, not ${step.from}`;
}

/** What laidOut mended, for the log, with nothing quoted: no id, which the writer chose, perhaps from the visitor's words. */
export const layoutInShort = (steps) => steps.map((step) => `scene ${step.scene}: ${stepInWords(step, { named: false })}`).join(' | ');
