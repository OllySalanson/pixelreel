// Real people and grave subjects, by plain rules, in every reel however it was made. A person nobody has described gets a look chosen
// from their label, and a list ticks its lines off: right for a shopkeeper and for things to do, never for a real person or for the
// dead (24 Dec 2026). So a real person is a plain grey figure with their name, and what tells of people's deaths is told with still
// pictures on one dark backdrop, which only fade in. The words said are never touched.
import { ICONS } from './icons.js';
import { PEOPLE } from './library.js';
import { PALETTE } from './palette.js';
import { drawingOf } from './stage.js';

/** What a real person is drawn in: one plain grey, head to foot. */
export const FIGURE = '#8f96a3';

const words = (text) => String(text ?? '').match(/[\p{L}][\p{L}\p{M}'\u2019-]*/gu) ?? [];
const plain = (word) => word.toLowerCase().replace(/['\u2019]s?$/, '');
/** What a scene says and shows in words: said, written under it, and its name. */
const wordsOf = (scene) => [scene?.say, scene?.caption, scene?.title].filter((text) => typeof text === 'string').join('. ');

// ---------- who is a real person ----------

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
  shop bank school court government council hospital knocker-upper knocker upper iceman milkman lamplighter town crier supplier referee umpire goalkeeper goalie striker defender batter bowler runner swimmer climber skater diver astronaut winner loser leader voter mp minister mayor president councillor clerk official inspector spokesman spokeswoman spokesperson historian expert researcher volunteer crowd sender receiver receives maker campaigner campaigners protester protesters marcher marchers supporter supporters emigrant emigrants immigrant immigrants landowner refugee refugees survivor survivors
  young old older younger tall short big small little strong tired sleepy asleep awake happy sad angry worried scared calm busy hungry thirsty full hot cold warm wet dry ill poorly sick well better fine safe rich poor new first second third last next right left near far early late fast slow still moving waiting watching listening looking talking reading working sleeping resting settled retired injured shouting guesser watcher
  the a an and or of in on at to for from with without by as is are was not no yes who what when where now then today tomorrow yesterday before after later soon ever never always one two three four five six seven eight nine ten both all any some every each more less most same`.split(/\s+/)
]);
/** Peoples of long ago, always said with a capital, and dressed as they were by us. */
const PEOPLES = new Set('viking vikings roman romans greek greeks egyptian egyptians victorian victorians tudor tudors norman normans saxon saxons celt celts aztec aztecs babylonian babylonians'.split(' '));
/** People of ours: made up, and drawn by us as they are. */
const OURS = new Set(['reelie', 'peter', 'imogen', 'count dracula', 'dracula', 'santa', 'father christmas', 'robin hood', 'sherlock holmes', 'cinderella']);

/** Somebody's own ("Your daughter", "Her twin") is nobody by name. */
const THEIRS = /^(?:your|my|our|his|her|their|another|other|some)\s/i;

/**
 * Whether a label on somebody in reel `raw` is a real person's name, or a country's or a firm's, as nobody can say what either looks like:
 * asked of a label. A word is a name where it starts with a capital, is no word for anybody at all (ANYBODY), and is nowhere in the reel
 * in small letters. One that cannot be told is taken for a name, as a sailor drawn grey is plain and a real person drawn wrong is not.
 */
export function namesOf(raw) {
  const small = new Set((raw?.scenes ?? []).flatMap((scene) => words(wordsOf(scene))).filter((word) => /^\p{Ll}/u.test(word)).map(plain));
  // said as a name is, with its capital in the middle of a sentence: "so King led a boycott", but "the King" is only what he was
  const said = new Set((raw?.scenes ?? []).flatMap((scene) => [scene?.say, scene?.caption]).flatMap((text) => [...String(text ?? '').matchAll(/([\p{L}\p{M}'\u2019-]+),? (\p{Lu}[\p{L}\p{M}'\u2019-]+)/gu)]).filter(([, before]) => !/^(?:the|a|an|old|new|our|your)$/i.test(before)).map(([, , name]) => plain(name)));
  // what somebody does is no name either: a sneezer sneezes, and a cheesemaker makes
  const does = (word) => /(?:maker|holder|keeper|worker|owner|seller|man|woman|men|women)s?$/.test(word) || [...small].some((one) => one.length > 3 && [`${one}r`, `${one}er`, `${one}rs`, `${one}ers`, `${one.replace(/e$/, '')}ing`].includes(word));
  const known = (word) => (!said.has(word) || PEOPLES.has(word)) && (ANYBODY.has(word) || small.has(word) || does(word) || [word.replace(/s$/, ''), word.replace(/es$/, ''), `${word}s`].some((one) => ANYBODY.has(one) || small.has(one)));
  return (label) => {
    const text = String(label ?? '').trim();
    if (!text || OURS.has(text.toLowerCase()) || THEIRS.test(text)) return false;
    return words(text).some((word) => /^\p{Lu}./u.test(word) && !known(plain(word)));
  };
}

/** An item of a row of small pictures (icons, flow, compare) as it is drawn: a real person's is the plain figure in grey, unless its skin and hair are both told. */
export function greyItem(item, named) {
  return ['woman', 'man', 'girl', 'boy', 'baby', 'person'].includes(item?.icon) && named(item.label) && !(item.skin && item.hair) ? { icon: 'person', label: item.label, grey: true } : item;
}

// ---------- what is grave ----------

/** Words that make a whole reel grave wherever they are said. */
const ALWAYS = /\b(?:genocid|holocaust|shoah|pogrom|ethnic cleansing|(?:concentration|death|extermination) camp|gas chamber|massacre|mass (?:murder|grave|shooting|killing)|lynch(?:ed|ing)|atrocit|war crime|war dead|terroris|terror attack|suicid|(?:took|take|taking|taken|ended|end|ending) (?:his|her|their|your|my) own (?:life|lives)|killed (?:himself|herself|themselves)|child abuse|sexual abuse|stillb(?:orn|irth)|miscarr|génocid|völkermord|genocidio|genocídio|olocausto|suizid|selbstmord)/i;
/** Words that make the scene they are in grave, and the reel where its name or its first scene has one, or two scenes do. */
const DEATHS = new RegExp([
  "\\b(?:enslav\\w*|slavery|slaves?|esclav\\w*|sklaver\\w*|murder\\w*|assassinat\\w*|behead\\w*|guillotin\\w*|hanged|tortur\\w*|raped?|rapists?|deported|deportations?|famines?|starved|starvation|black death|bubonic plague|great plague|nazis?|hitler|auschwitz|hiroshima|nagasaki|atom(?:ic)? bombs?|apartheid|ku klux klan|aberfan|hillsborough|grenfell|chernobyl|windrush scandal|titanic|lusitania|pompeii|9/11|september 11|funerals?|death toll|bereave\\w*|grie(?:f|ving))\\b",
  '\\b(?:was|were|been|be|being) (?:\\w+ly )?(?:executed|killed|shot|stabbed|drowned|burned alive|buried alive)\\b',
  "\\b(?:people|men|women|children|child|babies|soldiers|sailors|troops|passengers|crew|civilians|prisoners|patients|victims|workers|miners|villagers|pupils|lives|thousands|millions?|hundreds|dozens|\\d{2,}|\\d[\\d,]*,\\d{3})\\b[^.!?]{0,60}\\b(?:died|die|killed|drowned|perished|dead|deaths?|lost their lives|starv\\w*)\\b",
  '\\b(?:killed|killing|claimed|deaths? of|cost)\\b[^.!?]{0,40}\\b(?:people|men|women|children|soldiers|civilians|passengers|lives|thousands|millions?|hundreds)\\b',
  '\\b(?:most|many|more|some|few|half|all) (?:of (?:them|us|those) |people [^.!?]{0,20})?died\\b',
  '\\b(?:his|her|their) (?:own )?(?:death|execution|murder|killing)\\b',
  '\\b(?:he|she|son|daughter|wife|husband|mother|father|mum|dad|king|queen|baby|brother|sister|friend)\\s+(?:(?:later|soon|then|finally|sadly|also|both|had|has|was|were|been|and|\\w+ly)\\s+){0,3}(?:died|dead|dying|drowned|perished)\\b'
].join('|'), 'i');
/** A name before a death: "Mary Seacole died", never "The battery died" or "Phones died". */
const NAMED_DEATH = /(?:^|[^.!?\s]\s+)\p{Lu}\p{L}+\s+(?:\p{Ll}+ly\s+)?(?:died|was (?:killed|shot|hanged|executed|murdered))\b/u;
/** The same words said of nothing grave, taken out before anything is looked for. */
const HARMLESS = /\b(?:(?:after|since|until|before) (?:his|her|their) death|murder of crows|killer whales?|slave to|bath bombs?|dead (?:sea|end|ends|skin|batter(?:y|ies)|heat|weight|leaves|leaf|cells?|wood|stars?|pixels?|links?)|death (?:valley|star|cap)|execut\w+ (?:an? |the |your )?(?:code|programs?|commands?|scripts?|files?|orders?|plan)|(?:kill|kills|killed|killing) (?:the |off |any |most |all )?(?:germs?|bacteria|bugs?|weeds?|mould|yeast|viruses|time|pain)|drown(?:ed|ing) (?:out|in))\b/gi;

/** The Prophet Muhammad, in any spelling, and what tells him from anybody else of that name (a boxer, a friend). */
const PROPHET = 'm[ou]hamm?[ae]d', FAITH = "prophet|islam\\w*|muslims?|allah|q[ou]r['\u2019]?an|koran|mecca|makkah|medina";

/** Whether reel `raw` tells of the Prophet Muhammad, whom nobody is to draw, not even as an outline: then there are no people in it at all, only words and things. */
export function drawsNobody(raw) {
  const all = [raw?.title, ...(raw?.scenes ?? []).map(wordsOf)].join('. ');
  return new RegExp(`\\b${PROPHET}\\b(?! ali\\b)`, 'i').test(all) && new RegExp(`\\b(?:${FAITH})\\b`, 'i').test(all.replace(/\bm[ou]hamm?[ae]d ali\b[^.]*/gi, ' '));
}

const told = (text) => text.replace(HARMLESS, ' ');
const tellsDeaths = (text) => DEATHS.test(text) || NAMED_DEATH.test(text);

/** Which scenes of reel `raw` are grave, in order: every one, where the reel is about it, or only those that tell of it. */
export function graveScenes(raw) {
  const scenes = (raw?.scenes ?? []).map((scene) => told(wordsOf(scene))), name = told(String(raw?.title ?? '')), hits = scenes.map(tellsDeaths);
  const whole = drawsNobody(raw) || [name, ...scenes].some((text) => ALWAYS.test(text)) || tellsDeaths(name) || hits[0] === true || hits.filter(Boolean).length > 1;
  return hits.map((hit) => whole || hit);
}

// ---------- the quiet pictures ----------

const BACK = '#10141d', INKY = '#05070b', PALE = '#d9d6cc', SOFT = '#9aa1ad';
/** The things a grave scene may have in it, by name: what stands still and says what happened, or remembers it. */
const QUIET = new Set(['candle', 'map', 'globe', 'railway-track', 'barbed-wire', 'gate', 'fence', 'gravestone', 'war-memorial', 'poppy', 'flower', 'wreath', 'star-of-david', 'letter', 'document', 'scroll', 'book', 'newspaper', 'photo', 'picture-frame', 'suitcase', 'shoe', 'statue', 'ocean-liner', 'church']);
const isQuiet = (name) => QUIET.has(name) || /^map-of-|-map$/.test(name ?? '');
const CHILD = new Set(['girl', 'boy', 'baby', 'children']);
const isSomebody = (name) => Object.hasOwn(PEOPLE, name) || ['people', 'children'].includes(name);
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

/** What stands in a grave scene for `thing` ({ is, label }): somebody as a grey figure, a quiet thing as it is with its colours faded, anything else as its words alone, or null. */
function quietThing({ is, label }, drawn, people) {
  const name = typeof label === 'string' && label.trim() ? { label: label.trim() } : {};
  if (is === 'reelie') return null;   // who has no part in this
  if (!people && (isSomebody(is) || ['statue', 'candle'].includes(is))) return name.label ? name : null;
  if (isSomebody(is)) return { rows: PEOPLE.person.rows, colours: { F: FIGURE, C: FIGURE, T: FIGURE }, small: CHILD.has(is), ...name };
  if (is === 'candle') return { ...CANDLE, ...name };
  const drawing = isQuiet(is) ? drawingOf(is, drawn) ?? (Object.hasOwn(ICONS, is) ? { rows: ICONS[is] } : null) : null;
  if (!drawing?.rows) return name.label ? name : null;
  const letters = new Set(drawing.rows.join(''));
  return { rows: drawing.rows, colours: Object.fromEntries([...letters].filter((ch) => ch !== '.' && ch !== ' ').map((ch) => [ch, faded(drawing.colours?.[ch] ?? PALETTE[ch] ?? PALE)])), ...name };
}

/**
 * The quiet picture for a scene: what its own picture says in words (a title, a name on a list, a line of a table), or up to three still things and people from
 * it, or else the year it says and its name; without `people`, their names alone (drawsNobody). { big, sub, lines, row, candle }, for quiet() to draw.
 */
export function quietPicture(scene, drawn = {}, people = true) {
  const p = scene?.picture ?? {}, text = (value) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);
  const year = wordsOf(scene).match(/\b1\d{3}\b|\b20[0-2]\d\b/)?.[0], name = text(scene?.title) ?? text(scene?.caption) ?? '';
  if (p.type === 'title') return { big: text(p.text) ?? name, sub: text(p.sub), candle: people };
  if (p.type === 'big') return { big: text(p.text) ?? name, sub: text(p.sub) };
  if (p.type === 'list' && Array.isArray(p.items)) return { heading: text(p.heading), lines: p.items.map(String) };
  if (p.type === 'table' && Array.isArray(p.rows)) return { heading: text(p.heading), lines: p.rows.map((row) => row.join('  -  ')) };
  const things = p.type === 'stage' ? p.things : Array.isArray(p.items) ? p.items.map((item) => ({ is: item?.icon, label: item?.label })) : [p.bad, p.good].filter(Boolean).map((side) => ({ is: side.icon, label: side.label }));
  const row = (things ?? []).map((thing) => quietThing(thing, drawn, people)).filter((one, i, all) => one && (one.rows || !all.slice(0, i).some((other) => other?.label === one.label))), named = row.filter((one) => one.label);
  // three at most, those with a name first; and where nobody and nothing has one, a figure alone says nothing
  const kept = new Set([...named, ...row.filter((one) => !one.label && one.rows)].slice(0, 3));
  if (named.length) return { row: row.filter((one) => kept.has(one)) };
  return year ? { big: year, sub: name } : { big: name, candle: people };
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
    const slot = W / q.row.length;
    q.row.forEach((thing, i) => {
      const cx = slot * (i + 0.5);
      if (!thing.rows) {   // its words alone, where a thing would stand
        let s = 20;
        while (s > 12 && (px.wrap(thing.label, slot - 14, s).length > 3 || thing.label.split(/\s+/).some((word) => px.textW(word, s) > slot - 10))) s -= 2;
        const lines = px.wrap(thing.label, slot - 14, s);
        lines.forEach((line, n) => px.text(line, cx, 84 - Math.round((lines.length * (s + 2)) / 2) + n * (s + 2), s, ink(PALE, i), 'center'));
        return;
      }
      const wide = thing.rows[0].length, tall = thing.rows.length, fits = Math.max(1, Math.min(4, Math.floor((slot - 14) / wide), Math.floor(104 / tall)));
      put(thing, cx, 128, thing.small ? Math.max(1, fits - 1) : fits, i);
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
