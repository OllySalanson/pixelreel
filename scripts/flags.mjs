#!/usr/bin/env node
// Country flags for the picture bank (docs/bank.md, "Flags"), made by code from an open flag
// set, so every flag is exact and nobody draws one: flag-icons (MIT, a dev dependency), each
// flag's 4:3 picture drawn on a canvas and each of the bank's pixels given the flag colour most
// of its patch is, so no colour is blended and none is made up.
//
//   npm run flags -- --out flags/            writes flags/flags.jsonl (the names, for `bank -- list`)
//                                            and flags/tray.jsonl (the pictures, for `bank -- sheet`)
//   npm run flags -- --take                  lists the names and takes the pictures into the bank,
//                                            replacing any flag it has, as `npm run bank` would
//
// Look at the flags on one sheet before taking them (`npm run bank -- sheet flags/tray.jsonl
// --out flags.png`): a flag whose emblem turns to mush at this size is mended in SIMPLER, by
// hand, never by guessing in the code.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { PALETTE } from '../src/palette.js';
import { BANK_DIR, readPictures } from '../service/bank.mjs';
import { bankFaults, listNames, readTray, take } from './bank.mjs';
import { EMBLEMS, withEmblem } from './flag-emblems.mjs';

/** The group of the bank the flags are in. */
export const FLAG_GROUP = 'country-flags';

/** Where the flags come from, as each picture's `by` says. */
const SOURCE = 'flag-icons';

/** The flag itself, inside its outline: four to three, as flag-icons draws every flag. */
export const FIELD = { cols: 20, rows: 15 };

/** How far the pole goes on under the flag. */
const POLE = 6;

/**
 * Every flag: its flag-icons code, the country as it is said, its name in the bank (flag-<this>),
 * the words a flag is called by after its people ("Brazilian"), and other words that find it.
 * Every sovereign country (the 193 members of the United Nations, its two observers, Kosovo
 * and Taiwan), the four nations of the United Kingdom, the European Union and the United
 * Nations. A word two countries share ("Congolese", "Guinean", "Korean") finds neither.
 * `the` is a country said with "the" ("the flag of the Netherlands").
 */
export const COUNTRIES = [
  ['af', 'Afghanistan', 'afghanistan', ['afghan']],
  ['al', 'Albania', 'albania', ['albanian']],
  ['dz', 'Algeria', 'algeria', ['algerian']],
  ['ad', 'Andorra', 'andorra', ['andorran']],
  ['ao', 'Angola', 'angola', ['angolan']],
  ['ag', 'Antigua and Barbuda', 'antigua-and-barbuda', ['antiguan'], ['antigua flag']],
  ['ar', 'Argentina', 'argentina', ['argentine', 'argentinian']],
  ['am', 'Armenia', 'armenia', ['armenian']],
  ['au', 'Australia', 'australia', ['australian']],
  ['at', 'Austria', 'austria', ['austrian']],
  ['az', 'Azerbaijan', 'azerbaijan', ['azerbaijani']],
  ['bs', 'the Bahamas', 'bahamas', ['bahamian']],
  ['bh', 'Bahrain', 'bahrain', ['bahraini']],
  ['bd', 'Bangladesh', 'bangladesh', ['bangladeshi']],
  ['bb', 'Barbados', 'barbados', ['barbadian', 'bajan']],
  ['by', 'Belarus', 'belarus', ['belarusian']],
  ['be', 'Belgium', 'belgium', ['belgian']],
  ['bz', 'Belize', 'belize', ['belizean']],
  ['bj', 'Benin', 'benin', ['beninese']],
  ['bt', 'Bhutan', 'bhutan', ['bhutanese']],
  ['bo', 'Bolivia', 'bolivia', ['bolivian']],
  ['ba', 'Bosnia and Herzegovina', 'bosnia-and-herzegovina', ['bosnian'], ['bosnia flag']],
  ['bw', 'Botswana', 'botswana', ['botswanan']],
  ['br', 'Brazil', 'brazil', ['brazilian']],
  ['bn', 'Brunei', 'brunei', ['bruneian']],
  ['bg', 'Bulgaria', 'bulgaria', ['bulgarian']],
  ['bf', 'Burkina Faso', 'burkina-faso', ['burkinabe']],
  ['bi', 'Burundi', 'burundi', ['burundian']],
  ['cv', 'Cape Verde', 'cape-verde', ['cape verdean'], ['cabo verde flag', 'flag of cabo verde']],
  ['kh', 'Cambodia', 'cambodia', ['cambodian']],
  ['cm', 'Cameroon', 'cameroon', ['cameroonian']],
  ['ca', 'Canada', 'canada', ['canadian'], ['maple leaf flag']],
  ['cf', 'the Central African Republic', 'central-african-republic', ['central african']],
  ['td', 'Chad', 'chad', ['chadian']],
  ['cl', 'Chile', 'chile', ['chilean']],
  ['cn', 'China', 'china', ['chinese']],
  ['co', 'Colombia', 'colombia', ['colombian']],
  ['km', 'the Comoros', 'comoros', ['comorian']],
  ['cg', 'the Republic of the Congo', 'republic-of-the-congo', [], ['congo brazzaville flag', 'congo republic flag']],
  ['cd', 'the Democratic Republic of the Congo', 'dr-congo', [], ['dr congo flag', 'drc flag', 'congo kinshasa flag', 'flag of dr congo']],
  ['cr', 'Costa Rica', 'costa-rica', ['costa rican']],
  ['ci', 'Ivory Coast', 'ivory-coast', ['ivorian'], ['cote divoire flag', 'flag of cote divoire']],
  ['hr', 'Croatia', 'croatia', ['croatian']],
  ['cu', 'Cuba', 'cuba', ['cuban']],
  ['cy', 'Cyprus', 'cyprus', ['cypriot']],
  ['cz', 'Czechia', 'czechia', ['czech'], ['czech republic flag', 'flag of the czech republic']],
  ['dk', 'Denmark', 'denmark', ['danish'], ['dannebrog']],
  ['dj', 'Djibouti', 'djibouti', ['djiboutian']],
  ['dm', 'Dominica', 'dominica', []],
  ['do', 'the Dominican Republic', 'dominican-republic', ['dominican']],
  ['ec', 'Ecuador', 'ecuador', ['ecuadorian']],
  ['eg', 'Egypt', 'egypt', ['egyptian']],
  ['sv', 'El Salvador', 'el-salvador', ['salvadoran']],
  ['gq', 'Equatorial Guinea', 'equatorial-guinea', ['equatoguinean']],
  ['er', 'Eritrea', 'eritrea', ['eritrean']],
  ['ee', 'Estonia', 'estonia', ['estonian']],
  ['sz', 'Eswatini', 'eswatini', ['swazi'], ['swaziland flag']],
  ['et', 'Ethiopia', 'ethiopia', ['ethiopian']],
  ['fj', 'Fiji', 'fiji', ['fijian']],
  ['fi', 'Finland', 'finland', ['finnish']],
  ['fr', 'France', 'france', ['french']],
  ['ga', 'Gabon', 'gabon', ['gabonese']],
  ['gm', 'the Gambia', 'gambia', ['gambian']],
  ['ge', 'Georgia', 'georgia', ['georgian']],
  ['de', 'Germany', 'germany', ['german']],
  ['gh', 'Ghana', 'ghana', ['ghanaian']],
  ['gr', 'Greece', 'greece', ['greek']],
  ['gd', 'Grenada', 'grenada', ['grenadian']],
  ['gt', 'Guatemala', 'guatemala', ['guatemalan']],
  ['gn', 'Guinea', 'guinea', []],
  ['gw', 'Guinea-Bissau', 'guinea-bissau', ['bissau guinean']],
  ['gy', 'Guyana', 'guyana', ['guyanese']],
  ['ht', 'Haiti', 'haiti', ['haitian']],
  ['hn', 'Honduras', 'honduras', ['honduran']],
  ['hu', 'Hungary', 'hungary', ['hungarian']],
  ['is', 'Iceland', 'iceland', ['icelandic']],
  ['in', 'India', 'india', ['indian']],
  ['id', 'Indonesia', 'indonesia', ['indonesian']],
  ['ir', 'Iran', 'iran', ['iranian']],
  ['iq', 'Iraq', 'iraq', ['iraqi']],
  ['ie', 'Ireland', 'ireland', ['irish'], ['irish tricolour']],
  ['il', 'Israel', 'israel', ['israeli']],
  ['it', 'Italy', 'italy', ['italian']],
  ['jm', 'Jamaica', 'jamaica', ['jamaican']],
  ['jp', 'Japan', 'japan', ['japanese']],
  ['jo', 'Jordan', 'jordan', ['jordanian']],
  ['kz', 'Kazakhstan', 'kazakhstan', ['kazakh']],
  ['ke', 'Kenya', 'kenya', ['kenyan']],
  ['ki', 'Kiribati', 'kiribati', []],
  ['kp', 'North Korea', 'north-korea', ['north korean']],
  ['kr', 'South Korea', 'south-korea', ['south korean']],
  ['xk', 'Kosovo', 'kosovo', ['kosovan', 'kosovar']],
  ['kw', 'Kuwait', 'kuwait', ['kuwaiti']],
  ['kg', 'Kyrgyzstan', 'kyrgyzstan', ['kyrgyz']],
  ['la', 'Laos', 'laos', ['lao', 'laotian']],
  ['lv', 'Latvia', 'latvia', ['latvian']],
  ['lb', 'Lebanon', 'lebanon', ['lebanese']],
  ['ls', 'Lesotho', 'lesotho', []],
  ['lr', 'Liberia', 'liberia', ['liberian']],
  ['ly', 'Libya', 'libya', ['libyan']],
  ['li', 'Liechtenstein', 'liechtenstein', []],
  ['lt', 'Lithuania', 'lithuania', ['lithuanian']],
  ['lu', 'Luxembourg', 'luxembourg', ['luxembourgish']],
  ['mg', 'Madagascar', 'madagascar', ['malagasy']],
  ['mw', 'Malawi', 'malawi', ['malawian']],
  ['my', 'Malaysia', 'malaysia', ['malaysian']],
  ['mv', 'the Maldives', 'maldives', ['maldivian']],
  ['ml', 'Mali', 'mali', ['malian']],
  ['mt', 'Malta', 'malta', ['maltese']],
  ['mh', 'the Marshall Islands', 'marshall-islands', ['marshallese']],
  ['mr', 'Mauritania', 'mauritania', ['mauritanian']],
  ['mu', 'Mauritius', 'mauritius', ['mauritian']],
  ['mx', 'Mexico', 'mexico', ['mexican']],
  ['fm', 'Micronesia', 'micronesia', ['micronesian']],
  ['md', 'Moldova', 'moldova', ['moldovan']],
  ['mc', 'Monaco', 'monaco', ['monegasque']],
  ['mn', 'Mongolia', 'mongolia', ['mongolian']],
  ['me', 'Montenegro', 'montenegro', ['montenegrin']],
  ['ma', 'Morocco', 'morocco', ['moroccan']],
  ['mz', 'Mozambique', 'mozambique', ['mozambican']],
  ['mm', 'Myanmar', 'myanmar', ['burmese'], ['burma flag']],
  ['na', 'Namibia', 'namibia', ['namibian']],
  ['nr', 'Nauru', 'nauru', ['nauruan']],
  ['np', 'Nepal', 'nepal', ['nepali', 'nepalese']],
  ['nl', 'the Netherlands', 'netherlands', ['dutch'], ['holland flag']],
  ['nz', 'New Zealand', 'new-zealand', []],
  ['ni', 'Nicaragua', 'nicaragua', ['nicaraguan']],
  ['ne', 'Niger', 'niger', ['nigerien']],
  ['ng', 'Nigeria', 'nigeria', ['nigerian']],
  ['mk', 'North Macedonia', 'north-macedonia', ['macedonian', 'north macedonian'], ['macedonia flag']],
  ['no', 'Norway', 'norway', ['norwegian']],
  ['om', 'Oman', 'oman', ['omani']],
  ['pk', 'Pakistan', 'pakistan', ['pakistani']],
  ['pw', 'Palau', 'palau', ['palauan']],
  ['ps', 'Palestine', 'palestine', ['palestinian']],
  ['pa', 'Panama', 'panama', ['panamanian']],
  ['pg', 'Papua New Guinea', 'papua-new-guinea', ['papua new guinean']],
  ['py', 'Paraguay', 'paraguay', ['paraguayan']],
  ['pe', 'Peru', 'peru', ['peruvian']],
  ['ph', 'the Philippines', 'philippines', ['filipino', 'philippine']],
  ['pl', 'Poland', 'poland', ['polish']],
  ['pt', 'Portugal', 'portugal', ['portuguese']],
  ['qa', 'Qatar', 'qatar', ['qatari']],
  ['ro', 'Romania', 'romania', ['romanian']],
  ['ru', 'Russia', 'russia', ['russian']],
  ['rw', 'Rwanda', 'rwanda', ['rwandan']],
  ['kn', 'Saint Kitts and Nevis', 'saint-kitts-and-nevis', [], ['st kitts and nevis flag', 'st kitts flag']],
  ['lc', 'Saint Lucia', 'saint-lucia', ['saint lucian'], ['st lucia flag']],
  ['vc', 'Saint Vincent and the Grenadines', 'saint-vincent', ['vincentian'], ['st vincent flag', 'saint vincent and the grenadines flag']],
  ['ws', 'Samoa', 'samoa', ['samoan']],
  ['sm', 'San Marino', 'san-marino', ['sammarinese']],
  ['st', 'Sao Tome and Principe', 'sao-tome-and-principe', [], ['sao tome flag']],
  ['sa', 'Saudi Arabia', 'saudi-arabia', ['saudi', 'saudi arabian']],
  ['sn', 'Senegal', 'senegal', ['senegalese']],
  ['rs', 'Serbia', 'serbia', ['serbian']],
  ['sc', 'the Seychelles', 'seychelles', ['seychellois']],
  ['sl', 'Sierra Leone', 'sierra-leone', ['sierra leonean']],
  ['sg', 'Singapore', 'singapore', ['singaporean']],
  ['sk', 'Slovakia', 'slovakia', ['slovak']],
  ['si', 'Slovenia', 'slovenia', ['slovenian']],
  ['sb', 'the Solomon Islands', 'solomon-islands', []],
  ['so', 'Somalia', 'somalia', ['somali']],
  ['za', 'South Africa', 'south-africa', ['south african']],
  ['ss', 'South Sudan', 'south-sudan', ['south sudanese']],
  ['es', 'Spain', 'spain', ['spanish']],
  ['lk', 'Sri Lanka', 'sri-lanka', ['sri lankan']],
  ['sd', 'Sudan', 'sudan', ['sudanese']],
  ['sr', 'Suriname', 'suriname', ['surinamese']],
  ['se', 'Sweden', 'sweden', ['swedish']],
  ['ch', 'Switzerland', 'switzerland', ['swiss']],
  ['sy', 'Syria', 'syria', ['syrian']],
  ['tw', 'Taiwan', 'taiwan', ['taiwanese']],
  ['tj', 'Tajikistan', 'tajikistan', ['tajik']],
  ['tz', 'Tanzania', 'tanzania', ['tanzanian']],
  ['th', 'Thailand', 'thailand', ['thai']],
  ['tl', 'East Timor', 'east-timor', ['timorese'], ['timor leste flag']],
  ['tg', 'Togo', 'togo', ['togolese']],
  ['to', 'Tonga', 'tonga', ['tongan']],
  ['tt', 'Trinidad and Tobago', 'trinidad-and-tobago', ['trinidadian'], ['trinidad flag']],
  ['tn', 'Tunisia', 'tunisia', ['tunisian']],
  ['tr', 'Turkey', 'turkey', ['turkish'], ['turkiye flag']],
  ['tm', 'Turkmenistan', 'turkmenistan', ['turkmen']],
  ['tv', 'Tuvalu', 'tuvalu', ['tuvaluan']],
  ['ug', 'Uganda', 'uganda', ['ugandan']],
  ['ua', 'Ukraine', 'ukraine', ['ukrainian']],
  ['ae', 'the United Arab Emirates', 'united-arab-emirates', ['emirati'], ['uae flag']],
  ['gb', 'the United Kingdom', 'united-kingdom', ['british'], ['union jack', 'union flag', 'uk flag', 'great britain flag']],
  ['us', 'the United States', 'united-states', ['american'], ['us flag', 'usa flag', 'stars and stripes', 'america flag']],
  ['uy', 'Uruguay', 'uruguay', ['uruguayan']],
  ['uz', 'Uzbekistan', 'uzbekistan', ['uzbek']],
  ['vu', 'Vanuatu', 'vanuatu', []],
  ['va', 'Vatican City', 'vatican-city', ['vatican'], ['holy see flag']],
  ['ve', 'Venezuela', 'venezuela', ['venezuelan']],
  ['vn', 'Vietnam', 'vietnam', ['vietnamese']],
  ['ye', 'Yemen', 'yemen', ['yemeni']],
  ['zm', 'Zambia', 'zambia', ['zambian']],
  ['zw', 'Zimbabwe', 'zimbabwe', ['zimbabwean']],
  ['gb-eng', 'England', 'england', ['english'], ['st georges cross', 'saint georges cross', 'cross of st george']],
  ['gb-sct', 'Scotland', 'scotland', ['scottish'], ['saltire', 'st andrews cross', 'saint andrews cross']],
  ['gb-wls', 'Wales', 'wales', ['welsh'], ['welsh dragon flag', 'red dragon flag']],
  ['gb-nir', 'Northern Ireland', 'northern-ireland', ['northern irish'], ['ulster banner']],
  ['eu', 'the European Union', 'european-union', ['european'], ['eu flag', 'flag of europe']],
  ['un', 'the United Nations', 'united-nations', [], ['un flag']]
].map(([code, country, slug, people, also = []]) => ({ code, country, name: `flag-${slug}`, people, also }));

/** A country as it is written in a word: small letters, no "the" in front ("the Bahamas" is bahamas). */
const bare = (country) => country.replace(/^the /, '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** The words that find a country's flag, eight at most: "brazil flag", "flag of brazil", "brazilian flag", and its others. */
export function flagWords({ country, people, also }) {
  const place = bare(country), of = country.startsWith('the ') ? `flag of the ${place}` : `flag of ${place}`;
  return [...new Set([`${place} flag`, of, ...people.map((who) => `${who} flag`), ...also])].slice(0, 8);
}

/** The flag's entry in the lists of names: { name, says, words }. */
export const flagEntry = (flag) => ({ name: flag.name, says: `the flag of ${flag.country}`, words: flagWords(flag) });

/** A flag's field (rows of hex) with a dot of `hex` at each [x, y] of `at`. */
const dotted = (field, hex, at) => field.map((row, y) => row.map((colour, x) => (at.some(([ax, ay]) => ax === x && ay === y) ? hex : colour)));
/** A flag's field with a shape laid on it in `hex`, its top left at (`left`, `top`): a "#" is the shape, and the rest of its box is white. */
const laid = (field, hex, left, top, shape) => field.map((row, y) => row.map((colour, x) => { const cell = shape[y - top]?.[x - left]; return cell ? (cell === '#' ? hex : '#ffffff') : colour; }));

/**
 * Flags whose stars are lost at this size (too small for any pixel to be mostly star), mended by
 * hand from what was worked out (a field: rows of hex), in the flag's own colours only. Each was
 * looked at on the sheet: these are the ones that lost what says which flag it is.
 */
export const SIMPLER = {
  // the twelve gold stars, in a ring
  eu: (field) => dotted(field.map((row) => row.map(() => '#003399')), '#ffcc00', [[8, 3], [11, 3], [13, 4], [14, 6], [14, 8], [13, 10], [11, 11], [8, 11], [6, 10], [5, 8], [5, 6], [6, 4]]),
  // thirteen stripes are fifteen at this size, red at the top and the bottom, and the stars a field of dots
  us: (field) => field.map((row, y) => row.map((_, x) => (x < 9 && y < 8 ? ((y >= 1 && y <= 6 && (x + y) % 2 === 0 && x >= 1 && x <= 7) ? '#ffffff' : '#192f5d') : y % 2 ? '#ffffff' : '#bd3d44'))),
  // the arc of eight white stars on the blue
  ve: (field) => dotted(field, '#ffffff', [[3, 8], [5, 7], [7, 6], [9, 6], [10, 6], [12, 6], [14, 7], [16, 8]]),
  // the five blue stars on the white
  hn: (field) => dotted(field, '#0d3b99', [[6, 6], [12, 6], [6, 8], [12, 8], [9, 7]]),
  // the star of David, its lines too thin for any pixel to be mostly line: it came out as crumbs
  il: (field) => laid(field, '#0038b8', 6, 4, ['...##...', '########', '.#....#.', '..#..#..', '.#....#.', '########', '...##...']),
  ...Object.fromEntries(Object.entries(EMBLEMS).map(([code, emblem]) => [code, (field) => withEmblem(field, emblem)]))
};

const require = createRequire(import.meta.url);

/** The folder flag-icons keeps its 4:3 flags in. */
const flagsDir = () => join(dirname(require.resolve('flag-icons/package.json')), 'flags', '4x3');

/** The colours a flag's picture is drawn in, from the picture itself: every #rgb, #rrggbb and colour's name in it, and black, which a shape with no fill is. */
export function coloursOf(svg) {
  const found = new Set(['#000000']);
  for (const [, hex] of svg.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)) {
    found.add(`#${(hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex).toLowerCase()}`);
  }
  // or by its name, which the canvas knows, all 148 of them ("none" is no colour, and leaves it as it was). A list of six once stood here: Ukraine's yellow is "gold", so its flag was blue and black
  const ctx = createCanvas(1, 1).getContext('2d');
  for (const [, name] of svg.matchAll(/(?:fill|stroke|stop-color)\s*[=:]\s*"?([a-z]+)/gi)) {
    ctx.fillStyle = '#010203';
    ctx.fillStyle = name;
    if (/^#[0-9a-f]{6}$/.test(ctx.fillStyle) && ctx.fillStyle !== '#010203') found.add(ctx.fillStyle);
  }
  return [...found].map((hex) => ({ hex, rgb: [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) }));
}

/** The flag in `svg` at FIELD's size, as rows of its colours' hex ('' for see-through): each cell the colour most of its patch is. */
export async function fieldOf(svg) {
  const colours = coloursOf(svg), cell = 24;
  const width = FIELD.cols * cell, height = FIELD.rows * cell;
  const canvas = createCanvas(width, height), ctx = canvas.getContext('2d');
  ctx.drawImage(await loadImage(Buffer.from(svg)), 0, 0, width, height);
  const { data } = ctx.getImageData(0, 0, width, height);
  const nearest = (r, g, b) => {
    let best = null, least = Infinity;
    for (const colour of colours) {
      const d = (colour.rgb[0] - r) ** 2 + (colour.rgb[1] - g) ** 2 + (colour.rgb[2] - b) ** 2;
      if (d < least) { least = d; best = colour.hex; }
    }
    return best;
  };
  const rows = [];
  for (let y = 0; y < FIELD.rows; y++) {
    const row = [];
    for (let x = 0; x < FIELD.cols; x++) {
      const count = new Map();
      for (let py = y * cell; py < (y + 1) * cell; py++) {
        for (let px = x * cell; px < (x + 1) * cell; px++) {
          const at = (py * width + px) * 4, key = data[at + 3] < 128 ? '' : nearest(data[at], data[at + 1], data[at + 2]);
          count.set(key, (count.get(key) ?? 0) + 1);
        }
      }
      row.push([...count].sort((a, b) => b[1] - a[1])[0][0]);
    }
    rows.push(row);
  }
  return rows;
}

/** Letters a flag's own colours may have: none the palette has, nor "." */
const FREE = [...'acfhijlmquvxzACDEFHIJKLMOPQTUVWXYZ0123456789'].filter((letter) => !Object.hasOwn(PALETTE, letter));

/**
 * The bank's picture of a flag from its field (rows of hex, '' see-through): outlined in black,
 * on a pole down its left side. A colour the palette has exactly is its letter; any other is a
 * letter of the flag's own, so the flag's colours are kept exactly.
 */
export function pictureOf(name, field) {
  const letterOf = new Map(Object.entries(PALETTE).filter(([letter]) => letter !== 'k').map(([letter, hex]) => [hex.toLowerCase(), letter]));
  const colours = {}, free = [...FREE];
  const letter = (hex) => {
    if (!hex) return '.';
    if (!letterOf.has(hex)) { const own = free.shift(); if (!own) throw new Error(`${name}: too many colours`); letterOf.set(hex, own); colours[own] = hex; }
    return letterOf.get(hex);
  };
  const high = field.length, wide = field[0].length, left = 3;
  const grid = Array.from({ length: high + 2 + POLE }, () => Array(left + wide + 1).fill('.'));
  field.forEach((row, y) => row.forEach((hex, x) => { grid[y + 1][x + left] = letter(hex); }));
  // the outline: every empty cell beside the flag, corners too
  const filled = (y, x) => y >= 1 && y <= high && x >= left && x < left + wide && grid[y][x] !== '.' && grid[y][x] !== 'k';
  for (let y = 0; y <= high + 1; y++) {
    for (let x = left - 1; x <= left + wide; x++) {
      if (grid[y][x] === '.' && [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => filled(y + dy, x + dx)))) grid[y][x] = 'k';
    }
  }
  // the pole, its wood outlined, its top capped
  for (let y = 0; y < grid.length; y++) { grid[y][0] = 'k'; grid[y][1] = 'n'; grid[y][2] = 'k'; }
  grid[0][1] = 'k';
  grid.at(-1).splice(0, 3, 'k', 'k', 'k');
  return { name, rows: grid.map((row) => row.join('')), ...(Object.keys(colours).length ? { colours } : {}) };
}

/** Every flag's picture, from flag-icons, those in SIMPLER mended by hand. */
export async function flagPictures() {
  const out = [];
  for (const flag of COUNTRIES) {
    const svg = readFileSync(join(flagsDir(), `${flag.code}.svg`), 'utf8');
    const field = await fieldOf(svg);
    out.push(pictureOf(flag.name, SIMPLER[flag.code] ? SIMPLER[flag.code](field) : field));
  }
  return out;
}

/** Who made the flags, as each picture's `by` says. */
export function madeBy() {
  const { version } = JSON.parse(readFileSync(join(dirname(require.resolve('flag-icons/package.json')), 'package.json'), 'utf8'));
  return `${SOURCE} ${version} (MIT, Panayiotis Lipiridis), made into pixels by scripts/flags.mjs`;
}

async function main() {
  const { values } = parseArgs({ options: { out: { type: 'string' }, take: { type: 'boolean' }, dir: { type: 'string' } } });
  if (!values.out && !values.take) throw new Error('npm run flags -- --out flags/   or   npm run flags -- --take');
  const dir = values.dir ?? BANK_DIR, out = values.out ?? mkdtempSync(join(tmpdir(), 'flags-'));
  mkdirSync(out, { recursive: true });
  const lines = (list) => list.map((line) => `${JSON.stringify(line)}\n`).join('');
  writeFileSync(join(out, `${FLAG_GROUP}.jsonl`), lines(COUNTRIES.map(flagEntry)));
  writeFileSync(join(out, 'tray.jsonl'), lines(await flagPictures()));
  console.log(`${COUNTRIES.length} flags: ${join(out, `${FLAG_GROUP}.jsonl`)} and ${join(out, 'tray.jsonl')}`);
  if (!values.take) return;
  const { added, widened, left, dropped } = listNames({ [FLAG_GROUP]: COUNTRIES.map(flagEntry) }, { dir });
  // a flag listed already, as each is when this is run again, keeps its words and gains any new one
  for (const { name, why } of left.filter(({ why }) => why !== 'it is listed already')) console.log(`left out: ${name}: ${why}`);
  for (const { name, word, why } of dropped) console.log(`${name}: without "${word}": ${why}`);
  console.log(`${added} names added to the lists, ${widened} given more words`);
  // every flag is the flag itself, looked at on a sheet by eye: passed by eye, and made again whenever this is run
  const had = new Set(readPictures(dir).map((picture) => picture.name));
  const { taken, left: notTaken } = take(readTray(join(out, 'tray.jsonl'), { dir }), { dir, pass: COUNTRIES.map((flag) => flag.name), again: COUNTRIES.some((flag) => had.has(flag.name)), by: madeBy() });
  for (const { name, why } of notTaken) console.log(`not taken: ${name}: ${why}`);
  console.log(`${taken.length} flags taken into the bank, ${notTaken.length} not`);
  const faults = bankFaults(dir);
  for (const fault of faults) console.log(`the bank: ${fault}`);
  process.exitCode = faults.length || notTaken.length ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => { console.error(err.message); process.exitCode = 1; });
}
