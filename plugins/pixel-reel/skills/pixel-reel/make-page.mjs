#!/usr/bin/env node
// Checks a pixel reel and makes it into one web page: node make-page.mjs reel.json [page.html]
// Made by npm run skill in the pixelreel project from the player's own checks: do not edit.
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const __m = {};

__m['busts.js'] = (() => {
// Real people we have drawn ourselves, by hand, each as something made of them long ago: a marble bust, a head on a coin. Anybody else real is a
// plain grey figure with their name (grave.js), as nobody is given a face by guesswork. One goes in here only from what was made of them in
// their own time or soon after, with where it is said beside it, and only after it was looked at big. Nobody living, and never the Prophet Muhammad.

/** Marble: light, middle and shade, and a wreath of gold leaves. */
const MARBLE = { M: '#f1ede2', N: '#cfc8b8', D: '#a39b8b', E: '#7d7568', G: '#ffcc4d', g: '#c98a12' };

/** By the last word of a name: who they are in full (`is`), so that Augustus Caesar is not Julius, and the drawing. */
const BUSTS = {
  // the laurel wreath he was let wear always (Suetonius, Julius 45), thin cheeks and a high brow, hair combed forward: the Tusculum portrait, and his coins of 44 BC
  caesar: {
    is: /^(?:julius |gaius julius )?caesar$/i,
    rows: [
      '.......kkkkkk.......',
      '.....kkNMMMNNkk.....',
      '....kNMMNMMNMNDk....',
      '...kgMMNMMNMMNDgk...',
      '..kGGgNMMNMMNDgGGk..',
      '..kgGGgGgNNgGgGGgk..',
      '...kgGgGGggGGgGgk...',
      '...kNMNMNMNMNMNDk...',
      '...kMMMMMMMMMMNDk...',
      '..kkMEEEMMMEEENDkk..',
      '.kMNMMMMMNMMMMNDMDk.',
      '.kMNMNENMNMNENNDNDk.',
      '..kkMNNNMNMNNNNDkk..',
      '...kMMMMMNDMMMNDk...',
      '...kNMMMNNDDMMNDk...',
      '...kNNMMMMMMMNDDk...',
      '....kNMMDEEDMNDk....',
      '....kNMMMNNMMDDk....',
      '.....kNMMMMNDDk.....',
      '......kNNDDDEk......',
      '......kMMNDDEk......',
      '....kkkMMNNDEkkk....',
      '..kkMMMNMMNDENNDkk..',
      '.kMMMNMMNMMNNDNDDDk.',
      'kMMNMMNMMNMMNNDNDDDk',
      'kMNMMNMMNMMNNDNDDDEk',
      'kkkkkkkkkkkkkkkkkkkk',
      '....kNMMMNNDDDEk....',
      '...kNMMMMNNDDDDEk...',
      '...kkkkkkkkkkkkkk...'
    ],
    colours: MARBLE
  }
};

/** The drawing of the real person a label names, { rows, colours }, or null where we have drawn none. */
function bustOf(label) {
  const name = String(label ?? '').trim(), key = name.split(/\s+/).at(-1).toLowerCase(), bust = Object.hasOwn(BUSTS, key) ? BUSTS[key] : null;
  return bust && bust.is.test(name) ? { rows: bust.rows, colours: bust.colours } : null;
}

return { bustOf };
})();

__m['icons.js'] = (() => {
// Everyday icons for the ready-made pictures: 16 x 16 pixel art in palette letters (see
// PALETTE in palette.js; '.' is see-through). Data only, so a reel.json can name them.
// Each is outlined in black where it has a body, so it reads on the pictures' dark blue and
// on a compare card's cream alike; thin shapes with no body (rain, wifi, a chart's axis)
// are drawn in a colour that shows on both. A new icon goes in ICON_GROUPS too.

const ICON_SIZE = 16;

const ICONS = {
  letter: [
    '................',
    '................',
    '................',
    'kkkkkkkkkkkkkkkk',
    'kkwwwwwwwwwwwwkk',
    'kwkwwwwwwwwwwkwk',
    'kwwkwwwwwwwwkwwk',
    'kwwwkwwwwwwkwwwk',
    'kwwwwkwwwwkwwwwk',
    'kwwwwwkrrkwwwwwk',
    'kwwwwkwrrwkwwwwk',
    'kwwwkwwwwwwkwwwk',
    'kwwkwwwwwwwwkwwk',
    'kkkkkkkkkkkkkkkk',
    '................',
    '................'
  ],
  document: [
    '..kkkkkkkkk.....',
    '..kwwwwwwwkk....',
    '..kwwwwwwwkwk...',
    '..kweeeeewkkkk..',
    '..kwwwwwwwwwwk..',
    '..kweeeeeeeewk..',
    '..kwwwwwwwwwwk..',
    '..kweeeeeeeewk..',
    '..kwwwwwwwwwwk..',
    '..kweeeeeeeewk..',
    '..kwwwwwwwwwwk..',
    '..kweeeewwwwwk..',
    '..kwwwwwwwrrwk..',
    '..kwwwwwwrwwrk..',
    '..kkkkkkkkkkkk..',
    '................'
  ],
  phone: [
    '....kkkkkkkk....',
    '....kkkkkkkk....',
    '....kbbbbbbk....',
    '....kbttttbk....',
    '....kbttttbk....',
    '....kbbbbbbk....',
    '....kbyybbbk....',
    '....kbyybbbk....',
    '....kbbbbbbk....',
    '....kbbbttbk....',
    '....kbbbttbk....',
    '....kbbbbbbk....',
    '....kkkkkkkk....',
    '....kkkwwkkk....',
    '....kkkkkkkk....',
    '................'
  ],
  money: [
    '.....kkkkkk.....',
    '...kkyyyyyykk...',
    '..kyyyyyyyyyyk..',
    '.kyyyynnnyyyyyk.',
    '.kyyynyyynyyyyk.',
    'kyyyynyyyyyyyyyk',
    'kyyyynyyyyyyyyyk',
    'kyyynnnnnyyyyyyk',
    'kyyyynyyyyyyyyyk',
    'kyyyynyyyyyyyyyk',
    'kyyynnnnnnnyyyyk',
    '.kyyyyyyyyyyyyk.',
    '.koyyyyyyyyyyok.',
    '..kooyyyyyyook..',
    '...kkooooookk...',
    '.....kkkkkk.....'
  ],
  house: [
    '.......kk.......',
    '......krrk.kkk..',
    '.....krrrrkkek..',
    '....krrrrrrkek..',
    '...krrrrrrrrkk..',
    '..krrrrrrrrrrk..',
    '.krrrrrrrrrrrrk.',
    'kkkkkkkkkkkkkkkk',
    '.kcccccccccccck.',
    '.kcbbbcccnnnnck.',
    '.kcbtbcccnnnnck.',
    '.kcbbbcccnnnnck.',
    '.kcccccccnnynck.',
    '.kcccccccnnnnck.',
    '.kcccccccnnnnck.',
    '.kkkkkkkkkkkkkk.'
  ],
  calendar: [
    '...k......k.....',
    '..kkk....kkk....',
    'kkkkkkkkkkkkkkkk',
    'krrrrrrrrrrrrrrk',
    'krrrrrrrrrrrrrrk',
    'kkkkkkkkkkkkkkkk',
    'kwwwwwwwwwwwwwwk',
    'kweewweewweewwwk',
    'kweewweewweewwwk',
    'kwwwwwwwwwwwwwwk',
    'kweewweewrrrwwwk',
    'kweewweewrrrwwwk',
    'kwwwwwwwwwwwwwwk',
    'kweewweewweewwwk',
    'kwwwwwwwwwwwwwwk',
    'kkkkkkkkkkkkkkkk'
  ],
  clock: [
    '.....kkkkkk.....',
    '...kkwwwwwwkk...',
    '..kwwwwkwwwwwk..',
    '.kwwwwwkwwwwwwk.',
    '.kwwwwwkwwwwwwk.',
    'kwwwwwwkwwwwwwwk',
    'kwwwwwwkwwwwwwwk',
    'kkwwwwwkkkkkwwkk',
    'kwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwk',
    '.kwwwwwwwwwwwwk.',
    '.kwwwwwwwwwwwwk.',
    '..kwwwwwkwwwwk..',
    '...kkwwwwwwkk...',
    '.....kkkkkk.....'
  ],
  person: [
    '................',
    '......kkkk......',
    '.....kttttk.....',
    '....kttttttk....',
    '....kttttttk....',
    '....kttttttk....',
    '....kttttttk....',
    '.....kttttk.....',
    '......kkkk......',
    '................',
    '....kkkkkkkk....',
    '...kttttttttk...',
    '..kttttttttttk..',
    '..kttttttttttk..',
    '..kttttttttttk..',
    '..kkkkkkkkkkkk..'
  ],
  people: [
    '................',
    '..kkkk....nnnn..',
    '.kkkkkk..nnnnnn.',
    'kkddddkk.nssssn.',
    'kdkddkdk.skssks.',
    'kddddddk.ssssss.',
    'kddrrddk.ssrrss.',
    'kkddddkk..ssss..',
    'kkppppkk.tttttt.',
    '.pppppp..tttttt.',
    'dppppppdstttttts',
    '.pppppp..tttttt.',
    'pppppppp.bbbbbb.',
    'pppppppp.bb..bb.',
    '..d..d...bb..bb.',
    '..k..k...kk..kk.'
  ],
  heart: [
    '................',
    '..kkkk....kkkk..',
    '.krrrrk..krrrrk.',
    'krrwwrrkkrrrrrrk',
    'krwwrrrrrrrrrrrk',
    'krwrrrrrrrrrrrrk',
    'krrrrrrrrrrrrrrk',
    'krrrrrrrrrrrrrrk',
    '.krrrrrrrrrrrrk.',
    '..krrrrrrrrrrk..',
    '...krrrrrrrrk...',
    '....krrrrrrk....',
    '.....krrrrk.....',
    '......krrk......',
    '.......kk.......',
    '................'
  ],
  tick: [
    '................',
    '..............gg',
    '.............ggg',
    '............ggg.',
    '...........ggg..',
    '..........ggg...',
    '.........ggg....',
    'gg......ggg.....',
    'ggg....ggg......',
    '.ggg..ggg.......',
    '..ggggggg.......',
    '...ggggg........',
    '....ggg.........',
    '................',
    '................',
    '................'
  ],
  cross: [
    '................',
    '.rr..........rr.',
    '.rrr........rrr.',
    '..rrr......rrr..',
    '...rrr....rrr...',
    '....rrr..rrr....',
    '.....rrrrrr.....',
    '......rrrr......',
    '......rrrr......',
    '.....rrrrrr.....',
    '....rrr..rrr....',
    '...rrr....rrr...',
    '..rrr......rrr..',
    '.rrr........rrr.',
    '.rr..........rr.',
    '................'
  ],
  warning: [
    '.......kk.......',
    '......kyyk......',
    '......kyyk......',
    '.....kyyyyk.....',
    '.....kykkyk.....',
    '....kyykkyyk....',
    '....kyykkyyk....',
    '...kyyykkyyyk...',
    '...kyyykkyyyk...',
    '..kyyyykkyyyyk..',
    '..kyyyyyyyyyyk..',
    '.kyyyyykkyyyyyk.',
    '.kyyyyykkyyyyyk.',
    'kyyyyyyyyyyyyyyk',
    'kkkkkkkkkkkkkkkk',
    '................'
  ],
  lock: [
    '.....kkkkkk.....',
    '....kkeeeekk....',
    '...kke....ekk...',
    '...ke......ek...',
    '...ke......ek...',
    '...ke......ek...',
    '.kkkkkkkkkkkkkk.',
    '.kyyyyyyyyyyyyk.',
    '.kyyyyykkyyyyyk.',
    '.kyyyykkkkyyyyk.',
    '.kyyyykkkkyyyyk.',
    '.kyyyyykkyyyyyk.',
    '.kyyyyykkyyyyyk.',
    '.koyyyyyyyyyyok.',
    '.kkkkkkkkkkkkkk.',
    '................'
  ],
  computer: [
    '................',
    'kkkkkkkkkkkkkkkk',
    'keeeeeeeeeeeeeek',
    'kebbbbbbbbbbbbek',
    'kebttbbbbbbbbbek',
    'kebbbbbbbbbbbbek',
    'kebttttbbbbbbbek',
    'kebbbbbbbbbbbbek',
    'kebttbbbbbbbbbek',
    'kebbbbbbbbbbbbek',
    'keeeeeeeeeeeeeek',
    'kkkkkkkkkkkkkkkk',
    '......keek......',
    '......keek......',
    '...kkkkkkkkkk...',
    '...kkkkkkkkkk...'
  ],
  lightbulb: [
    '.....kkkkkk.....',
    '...kkyyyyyykk...',
    '..kyyywwyyyyyk..',
    '..kyywwyyyyyyk..',
    '.kyywyyyyyyyyyk.',
    '.kyyyyyyyyyyyyk.',
    '.kyyyyyyyyyyyyk.',
    '..kyyyyyyyyyyk..',
    '..kyyyyyyyyyyk..',
    '...kyyyyyyyyk...',
    '....kyyyyyyk....',
    '....keeeeeek....',
    '....kkkkkkkk....',
    '....keeeeeek....',
    '.....kkkkkk.....',
    '................'
  ],
  cup: [
    '.....w..w..w....',
    '....w..w..w.....',
    '.....w..w..w....',
    '....w..w..w.....',
    '.kkkkkkkkkkkk...',
    '.knnnnnnnnnnkkk.',
    '.kwnnnnnnnnwk.k.',
    '.kwwwwwwwwwwk.k.',
    '.kwwwwwwwwwwk.k.',
    '.kwwwwwwwwwwkkk.',
    '.kwwwwwwwwwwk...',
    '..kwwwwwwwwk....',
    '...kkkkkkkk.....',
    'kkkkkkkkkkkkkkk.',
    '.keeeeeeeeeeek..',
    '..kkkkkkkkkkk...'
  ],
  car: [
    '................',
    '................',
    '................',
    '.....kkkkkkk....',
    '....krrrrrrrk...',
    '...krtttkttttk..',
    '...krtttkttttk..',
    '.kkkrrrrrrrrrrkk',
    'krrrrrrrrrrrrrrk',
    'kyrrrrrrrrrrrrrk',
    'krrrrrrrrrrrrryk',
    'krrkkkrrrrkkkrrk',
    'kkkkekkkkkkekkkk',
    '...kkk....kkk...',
    '................',
    '................'
  ],
  question: [
    '.....kkkkkk.....',
    '...kkttttttkk...',
    '..kttttttttttk..',
    '.kttttwwwwttttk.',
    '.ktttwwttwwtttk.',
    'kttttttttwwttttk',
    'ktttttttwwtttttk',
    'kttttttwwttttttk',
    'kttttttwwttttttk',
    'kttttttttttttttk',
    'kttttttwwttttttk',
    '.ktttttwwtttttk.',
    '.kttttttttttttk.',
    '..kttttttttttk..',
    '...kkttttttkk...',
    '.....kkkkkk.....'
  ],
  star: [
    '.......kk.......',
    '.......kk.......',
    '......kyyk......',
    '......kyyk......',
    '.....kyyyyk.....',
    'kkkkkkyyyykkkkkk',
    'kyyyyyyyyyyyyyyk',
    '.kyyyyyyyyyyyyk.',
    '..kyyyyyyyyyyk..',
    '...kyyyyyyyyk...',
    '...kyyyyyyyyk...',
    '..kyyyyyyyyyyk..',
    '..kyyyykkyyyyk..',
    '.kyyykk..kkyyyk.',
    '.kykk......kkyk.',
    '.kk..........kk.'
  ],
  sun: [
    '.......oo.......',
    '.......oo.......',
    '..oo........oo..',
    '..ooo.kkkk.ooo..',
    '....kkyyyykk....',
    '...kyyyyyyyyk...',
    '...kyywyyyyyk...',
    'oo.kywyyyyyyk.oo',
    'oo.kyyyyyyyyk.oo',
    '...kyyyyyyyok...',
    '...kyyyyyyook...',
    '....kkyyookk....',
    '..ooo.kkkk.ooo..',
    '..oo........oo..',
    '.......oo.......',
    '.......oo.......'
  ],
  cloud: [
    '................',
    '................',
    '......kkkk......',
    '.....kwwwwk.....',
    '....kwwwwwwkkk..',
    '..kkkwwwwwwwwwk.',
    '.kwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwek',
    '.kwwwwwwwwwwweek',
    '..keeeeeeeeeeek.',
    '...kkkkkkkkkkk..',
    '................',
    '................',
    '................'
  ],
  rain: [
    '................',
    '.....kkkk.......',
    '....kwwwwkkk....',
    '..kkkwwwwwwwk...',
    '.kwwwwwwwwwwwk..',
    'kwwwwwwwwwwwwwk.',
    'kwwwwwwwwwwwwek.',
    '.keeeeeeeeeeek..',
    '..kkkkkkkkkkk...',
    '................',
    '..t...t...t.....',
    '..t...t...t.....',
    '....t...t...t...',
    '....t...t...t...',
    '..t...t...t.....',
    '................'
  ],
  water: [
    '.......kk.......',
    '.......kk.......',
    '......kttk......',
    '......kttk......',
    '.....kttttk.....',
    '.....kttttk.....',
    '....kttttttk....',
    '...kttttttttk...',
    '...ktwttttttk...',
    '..kttwttttttbk..',
    '..ktwtttttttbk..',
    '..kttttttttbbk..',
    '..kttttttttbbk..',
    '...kttttttbbk...',
    '....kkttbbkk....',
    '......kkkk......'
  ],
  fire: [
    '.......kk.......',
    '......krrk......',
    '......krrk......',
    '.....krrrrk.....',
    '.....krorrk.....',
    '....krroorrk....',
    '....kroooork....',
    '...krrooyoork...',
    '...kroyyyyork...',
    '..kroyyywyyork..',
    '..kroyywwyyork..',
    '..kroyywwyyork..',
    '..krooyyyyoork..',
    '...kroooooork...',
    '....kkrrrrkk....',
    '......kkkk......'
  ],
  bolt: [
    '.........kkkk...',
    '........kyyyk...',
    '.......kyyyk....',
    '......kyyyk.....',
    '.....kyyyk......',
    '....kyyyykkkk...',
    '...kyyyyyyyyk...',
    '...kkkkkyyyk....',
    '.......kyyyk....',
    '......kyyok.....',
    '.....kyyok......',
    '....kyyok.......',
    '....kyok........',
    '...kyok.........',
    '...kkk..........',
    '................'
  ],
  tree: [
    '......kkkk......',
    '....kkggggkk....',
    '...kggggggggk...',
    '..kgggGggggggk..',
    '..kggggggGgggk..',
    '.kgggggggggggGk.',
    '.kgGgggggggggGk.',
    '.kggggggggggGGk.',
    '..kggggggggGGk..',
    '...kkgggGGGkk...',
    '.....kknnkk.....',
    '......knnk......',
    '......knNk......',
    '......knNk......',
    '.....kknNkk.....',
    '....kkkkkkkk....'
  ],
  world: [
    '.....kkkkkk.....',
    '...kkbbggggkk...',
    '..kbbbggbggggk..',
    '.kbbbgbgggggggk.',
    '.kbbbbgggggbggk.',
    'kbbbggggbbgggggk',
    'kbbggggggggggbbk',
    'kbbgggggggbbggbk',
    'kbbgggggggggbbbk',
    'kbbbggggggggbbbk',
    'kbbbbbggggggbbbk',
    '.kbbbbgggggbbbk.',
    '.kbbbbggggbgbbk.',
    '..kbbbbgggbgbk..',
    '...kkbbggbbkk...',
    '.....kkkkkk.....'
  ],
  book: [
    '................',
    '................',
    '................',
    '.kkkkkk..kkkkkk.',
    'kwwwwwwkkwwwwwwk',
    'kweeeewkkweeeewk',
    'kwwwwwwkkwwwwwwk',
    'kweeeewkkweeeewk',
    'kwwwwwwkkwwwwwwk',
    'kweeeewkkweeeewk',
    'kwwwwwwkkwwwwwwk',
    'kwwwwwwkkwwwwwwk',
    'kbbbbbbkkbbbbbbk',
    '.kkkkkkkkkkkkkk.',
    '................',
    '................'
  ],
  pencil: [
    '............kk..',
    '...........krrk.',
    '..........kyrrrk',
    '.........kyyyrk.',
    '........kyyyok..',
    '.......kyyyok...',
    '......kyyyok....',
    '.....kyyyok.....',
    '....kyyyok......',
    '...kyyyok.......',
    '..kcyyok........',
    '..kccok.........',
    '.kkcck..........',
    '.kkkk...........',
    '.kk.............',
    '................'
  ],
  key: [
    '................',
    '................',
    '................',
    '..kkkk..........',
    '.kyyyyk.........',
    'kyyyyyyk........',
    'kyykkyykkkkkkkkk',
    'kyk..kyyyyyyyyyk',
    'kyk..kyyyyyyyyyk',
    'kyykkyyk.kyk.kyk',
    'kyyyyyyk.kyk.kok',
    '.kyyyok..kkk.kkk',
    '..kkkk..........',
    '................',
    '................',
    '................'
  ],
  bin: [
    '................',
    '......kkkk......',
    '..kkkkkeekkkkk..',
    '.keeeeeeeeeeeek.',
    '.kkkkkkkkkkkkkk.',
    '..keeeeeeeeeek..',
    '..kekeekeekeek..',
    '..kekeekeekeek..',
    '..kekeekeekeek..',
    '..kekeekeekeek..',
    '..kekeekeekeek..',
    '..kekeekeekeek..',
    '..kekeekeekeek..',
    '..keeeeeeeeeek..',
    '...kkkkkkkkkk...',
    '................'
  ],
  bell: [
    '.......kk.......',
    '......kyyk......',
    '.....kkyykk.....',
    '....kyyyyyyk....',
    '...kyywyyyyyk...',
    '...kywyyyyyyk...',
    '...kyyyyyyyyk...',
    '...kyyyyyyyok...',
    '...kyyyyyyyok...',
    '..kyyyyyyyyook..',
    '..kyyyyyyyyook..',
    '.kyyyyyyyyyyook.',
    '.kkkkkkkkkkkkkk.',
    '......kyyk......',
    '......kkkk......',
    '................'
  ],
  search: [
    '....kkkkk.......',
    '..kkeeeeekk.....',
    '.keewwwwweek....',
    '.kewwwwwwwek....',
    'kewwtwwwwwwek...',
    'kewtwwwwwwwek...',
    'kewwwwwwwwwek...',
    'kewwwwwwwwwek...',
    'kewwwwwwwwwek...',
    '.kewwwwwwwek....',
    '.keewwwwweekk...',
    '..kkeeeeekknnk..',
    '....kkkkk.knnnk.',
    '...........knnnk',
    '............knnk',
    '.............kk.'
  ],
  speech: [
    '................',
    '..kkkkkkkkkkkk..',
    '.kwwwwwwwwwwwwk.',
    'kwwwwwwwwwwwwwwk',
    'kwweeeeeeeeewwwk',
    'kwwwwwwwwwwwwwwk',
    'kwweeeeeeeewwwwk',
    'kwwwwwwwwwwwwwwk',
    'kwweeeeeewwwwwwk',
    'kwwwwwwwwwwwwwwk',
    '.kwwwwwwwwwwwwk.',
    '..kwwwkkkkkkkk..',
    '..kwwk..........',
    '..kwk...........',
    '..kk............',
    '................'
  ],
  pill: [
    '................',
    '................',
    '................',
    '................',
    '...kkkkkkkkkk...',
    '..krrrrrkwwwwk..',
    '.krrwrrrkwwwwwk.',
    '.krrrrrrkwwwwwk.',
    '.krrrrrrkwwwwwk.',
    '.kRrrrrrkwwwwek.',
    '..kRRRRRkeeeek..',
    '...kkkkkkkkkk...',
    '................',
    '................',
    '................',
    '................'
  ],
  basket: [
    '................',
    '.....kkkkkk.....',
    '....keeeeeek....',
    '...kekkkkkkek...',
    '...kek....kek...',
    'kkkkkkkkkkkkkkkk',
    'krrrrrrrrrrrrrrk',
    'kkkkkkkkkkkkkkkk',
    '.krkrrkrrkrrkrk.',
    '.krkrrkrrkrrkrk.',
    '.krkrrkrrkrrkrk.',
    '..kRRRRRRRRRRk..',
    '..kkkkkkkkkkkk..',
    '................',
    '................',
    '................'
  ],
  bus: [
    '................',
    '................',
    '.kkkkkkkkkkkkkk.',
    'krrrrrrrrrrrrrrk',
    'krttkttkttkttrrk',
    'krttkttkttkttrrk',
    'krttkttkttkttrrk',
    'krrrrrrrrrrrrrrk',
    'krrrrrrrrrrrryrk',
    'kRRRRRRRRRRRRRRk',
    'kkkkkkkkkkkkkkkk',
    '..kkkk....kkkk..',
    '..kwwk....kwwk..',
    '...kk......kk...',
    '................',
    '................'
  ],
  plane: [
    '.......kk.......',
    '......kwwk......',
    '......kwwk......',
    '......kwwk......',
    '.....kkwwkk.....',
    '...kkwwwwwwkk...',
    '.kkwwwwwwwwwwkk.',
    'keewwwwwwwwwweek',
    'kkkkkkwwwwkkkkkk',
    '......kwwk......',
    '......kwwk......',
    '......kwwk......',
    '....kkkwwkkk....',
    '...keewwwweek...',
    '...kkkkkkkkkk...',
    '................'
  ],
  pin: [
    '.....kkkkkk.....',
    '...kkrrrrrrkk...',
    '..krrrrrrrrrrk..',
    '.krrrrrwwrrrrrk.',
    '.krrrrwwwwrrrrk.',
    '.krrrrwwwwrrrrk.',
    '.krrrrrwwrrrrRk.',
    '.krrrrrrrrrrRRk.',
    '..krrrrrrrrRRk..',
    '..krrrrrrrrRRk..',
    '...krrrrrrRRk...',
    '....krrrrRRk....',
    '.....krrRRk.....',
    '......krRk......',
    '.......kk.......',
    '................'
  ],
  camera: [
    '................',
    '................',
    '.....kkkkk......',
    '.kkkkkeeekkkkkk.',
    'keeeeeeeeeeeeyek',
    'keeeekkkkkkeeeek',
    'keeekbbbbbbkeeek',
    'keekbbttbbbbkeek',
    'keekbtbbbbbbkeek',
    'keekbbbbbbbbkeek',
    'keekbbbbbbbbkeek',
    'keeekbbbbbbkeeek',
    'keeeekkkkkkeeeek',
    '.kkkkkkkkkkkkkk.',
    '................',
    '................'
  ],
  cog: [
    '......kkkk......',
    '..kk..keek..kk..',
    '.keekkkeekkkeek.',
    '.keeeeeeeeeeeek.',
    '..keeeeeeeeeek..',
    '..keeekkkkeeek..',
    'kkkeek....keekkk',
    'keeeek....keeeek',
    'keeeek....keeeek',
    'kkkeek....keekkk',
    '..keeekkkkeeek..',
    '..keeeeeeeeeek..',
    '.keeeeeeeeeeeek.',
    '.keekkkeekkkeek.',
    '..kk..keek..kk..',
    '......kkkk......'
  ],
  chart: [
    'e...............',
    'e...............',
    'e...........kkkk',
    'e...........kggk',
    'e...........kggk',
    'e......kkkk.kggk',
    'e......kyyk.kggk',
    'e......kyyk.kggk',
    'e.kkkk.kyyk.kggk',
    'e.krrk.kyyk.kggk',
    'e.krrk.kyyk.kggk',
    'e.krrk.kyyk.kggk',
    'eeeeeeeeeeeeeeee',
    '................',
    '................',
    '................'
  ],
  bank: [
    '.......kk.......',
    '.....kkwwkk.....',
    '...kkwwwwwwkk...',
    '.kkwwwwwwwwwwkk.',
    'kwwwwwwwwwwwwwwk',
    'kkkkkkkkkkkkkkkk',
    '.kwwk.kwwk.kwwk.',
    '.kwwk.kwwk.kwwk.',
    '.kwwk.kwwk.kwwk.',
    '.kwwk.kwwk.kwwk.',
    '.kwwk.kwwk.kwwk.',
    '.kwek.kwek.kwek.',
    'kkkkkkkkkkkkkkkk',
    'kwwwwwwwwwwwwwek',
    'kkkkkkkkkkkkkkkk',
    '................'
  ],
  gift: [
    '................',
    '...kkk....kkk...',
    '..kyyyk..kyyyk..',
    '..kyykykkykyyk..',
    '...kkyyyyyykk...',
    '.kkkkkkyykkkkkk.',
    'krrrrrkyykrrrrrk',
    'krrrrrkyykrrrrrk',
    'kkkkkkkyykkkkkkk',
    '.krrrrkyykrrrrk.',
    '.krrrrkyykrrrrk.',
    '.krrrrkyykrrrrk.',
    '.krrrrkyykrrrRk.',
    '.kRRRRkyykRRRRk.',
    '.kkkkkkkkkkkkkk.',
    '................'
  ],
  trophy: [
    '................',
    '..kkkkkkkkkkkk..',
    'kkkyyyyyyyyyykkk',
    'kykywyyyyyyoykyk',
    'kykywyyyyyyoykyk',
    'kkkyyyyyyyyoykkk',
    '..kyyyyyyyyoyk..',
    '...kyyyyyyoyk...',
    '....kyyyyoyk....',
    '.....kkyykk.....',
    '......kyyk......',
    '......kyyk......',
    '....kkkyykkk....',
    '...kyyyyyyyyk...',
    '...kkkkkkkkkk...',
    '................'
  ],
  apple: [
    '........kk......',
    '.......knk.kkk..',
    '.......knkkggk..',
    '.......knkggk...',
    '..kkkkkknkkkkk..',
    '.krrrrrkkrrrrrk.',
    'krrwrrrrrrrrrrrk',
    'krwrrrrrrrrrrrrk',
    'krrrrrrrrrrrrrRk',
    'krrrrrrrrrrrrrRk',
    'krrrrrrrrrrrrRRk',
    '.krrrrrrrrrrrRk.',
    '.krrrrrrrrrrRRk.',
    '..krrrrrrrrRRk..',
    '...kkrrkkRRkk...',
    '.....kk..kk.....'
  ],
  ball: [
    '.....kkkkkk.....',
    '...kkwwkkwwkk...',
    '..kwwwwkkwwwwk..',
    '.kwwwwweewwwwwk.',
    '.kwwwwwkkwwwwwk.',
    'kkwwwkkkkkkwwwkk',
    'kkkekkkkkkkkekkk',
    'kkkwwkkkkkkwwkkk',
    'kkwwwkkkkkkwwwkk',
    'kwwwwwkkkkwwwwwk',
    'kwwwwewwwwewwwwk',
    '.kwwkkwwwwkkwwk.',
    '.kwkkkwwwwkkkwk.',
    '..kwkkwwwwkkwk..',
    '...kkwwwwwwkk...',
    '.....kkkkkk.....'
  ],
  music: [
    '................',
    '.....kkkkkkkkkk.',
    '.....kppppppppk.',
    '.....kppppppppk.',
    '.....kpkkkkkkpk.',
    '.....kpk....kpk.',
    '.....kpk....kpk.',
    '.....kpk....kpk.',
    '.....kpk....kpk.',
    '..kkkkpk.kkkkpk.',
    '.kpppppkkpppppk.',
    '.kpppppkkpppppk.',
    '.kppppk.kppppk..',
    '..kkkk...kkkk...',
    '................',
    '................'
  ],
  wifi: [
    '................',
    '....tttttttt....',
    '..tttttttttttt..',
    '.ttt........ttt.',
    '.t............t.',
    '.....tttttt.....',
    '...tttttttttt...',
    '...tt......tt...',
    '................',
    '......tttt......',
    '.....tttttt.....',
    '.....t....t.....',
    '................',
    '.......tt.......',
    '.......tt.......',
    '................'
  ],
  rocket: [
    '.......kk.......',
    '......kwwk......',
    '.....kwwwwk.....',
    '.....kwwwwk.....',
    '....kwwttwwk....',
    '....kwtbbtwk....',
    '....kwtbbtwk....',
    '....kwwttwwk....',
    '....kwwwwwwk....',
    '...kkwwwwwwkk...',
    '..krkwwwwwwkrk..',
    '.krrkwwwwwwkrrk.',
    '.krkkkkkkkkkkrk.',
    '.kk..koyyok..kk.',
    '......kook......',
    '.......kk.......'
  ],
  hourglass: [
    '..kkkkkkkkkkkk..',
    '..knnnnnnnnnnk..',
    '..kkkkkkkkkkkk..',
    '...kwwwwwwwwk...',
    '...kwyyyyyywk...',
    '....kwyyyywk....',
    '.....kwyywk.....',
    '......kyyk......',
    '......kwyk......',
    '.....kwwywk.....',
    '....kwwwywwk....',
    '...kwwyyyywwk...',
    '...kwyyyyyywk...',
    '..kkkkkkkkkkkk..',
    '..knnnnnnnnnnk..',
    '..kkkkkkkkkkkk..'
  ],
  shield: [
    '................',
    '.kkkkkkkkkkkkkk.',
    '.kbbbbbbttttttk.',
    '.kbbbbbbttttttk.',
    '.kbbbbbbttttttk.',
    '.kbbbbbbttttttk.',
    '.kbbbbbbttttttk.',
    '.kbbbbbbttttttk.',
    '.kttttttbbbbbbk.',
    '..ktttttbbbbbk..',
    '..ktttttbbbbbk..',
    '...kttttbbbbk...',
    '....ktttbbbk....',
    '.....kttbbk.....',
    '......kkkk......',
    '................'
  ],
  battery: [
    '................',
    '................',
    '................',
    '................',
    '.kkkkkkkkkkkkk..',
    'kwwwwwwwwwwwwwk.',
    'kwggwggwggwwwwkk',
    'kwggwggwggwwwwek',
    'kwggwggwggwwwwek',
    'kwggwggwggwwwwkk',
    'kwwwwwwwwwwwwwk.',
    '.kkkkkkkkkkkkk..',
    '................',
    '................',
    '................',
    '................'
  ],
  thermometer: [
    '......kkkk......',
    '.....kwwwwk.....',
    '.....kwwwwk.ee..',
    '.....kwwwwk.....',
    '.....kwrrwk.ee..',
    '.....kwrrwk.....',
    '.....kwrrwk.ee..',
    '.....kwrrwk.....',
    '.....kwrrwk.ee..',
    '....kwwrrwwk....',
    '...kwwrrrrwwk...',
    '...kwrrrrrrwk...',
    '...kwrrrrrrwk...',
    '...kwwrrrrwwk...',
    '....kkwwwwkk....',
    '......kkkk......'
  ],
  eye: [
    '................',
    '................',
    '................',
    '.....kkkkkk.....',
    '...kkwwwwwwkk...',
    '..kwwwbbbbwwwk..',
    '.kwwwbbkkbbwwwk.',
    'kwwwwbkwkkbwwwwk',
    'kwwwwbkkkkbwwwwk',
    '.kwwwbbkkbbwwwk.',
    '..kwwwbbbbwwwk..',
    '...kkwwwwwwkk...',
    '.....kkkkkk.....',
    '................',
    '................',
    '................'
  ],
  bed: [
    '................',
    '................',
    '................',
    '................',
    '................',
    'nn..............',
    'nn.kkkk.........',
    'nnkwwwwkkkkkkkk.',
    'nnkwwwwktttttttk',
    'nnkkkkkttttttttk',
    'nnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnn',
    'nn............nn',
    'nn............nn',
    '................',
    '................'
  ],
  flag: [
    '..kk............',
    '..kekkkkkkkkk...',
    '..kerrrrrrrrrkk.',
    '..kerrrrrrrrrrk.',
    '..kerrrrrrrrrrk.',
    '..kerrrrrrrrrrk.',
    '..kerrrrrrrrrkk.',
    '..kekkkkkkkkk...',
    '..kek...........',
    '..kek...........',
    '..kek...........',
    '..kek...........',
    '..kek...........',
    '..kek...........',
    '.kkekk..........',
    '.kkkkk..........'
  ],
  dog: [
    '................',
    '....kkkkkkkk....',
    '..kkknnnnnnkkk..',
    '.kNNknnnnnnkNNk.',
    'kNNNknnnnnnkNNNk',
    'kNNNknknnknkNNNk',
    'kNNNknnnnnnkNNNk',
    'kNNkknssssnkkNNk',
    'kNNkksskksskkNNk',
    '.kk.ksskksskkkk.',
    '....ksssssssk...',
    '....kskkkkssk...',
    '.....ksrrssk....',
    '......krrkk.....',
    '.......kk.......',
    '................'
  ],
  cat: [
    '................',
    '.kk..........kk.',
    '.kok........kok.',
    '.kook......kook.',
    '.koookkkkkkoook.',
    '.kooooooooooook.',
    '.koookooookoook.',
    '.koookooookoook.',
    '.koooossssooook.',
    '.koooosrrsooook.',
    '..kooossssoook..',
    '...kkooooookk...',
    '.....kkkkkk.....',
    '................',
    '................',
    '................'
  ],
  card: [
    '................',
    '................',
    '................',
    '.kkkkkkkkkkkkkk.',
    'kbbbbbbbbbbbbbbk',
    'kkkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkk',
    'kbbbbbbbbbbbbbbk',
    'kbyyybbbbbbbbbbk',
    'kbyyybbbbbbbbbbk',
    'kbbbbbbwwbwwbwbk',
    'kbbbbbbbbbbbbbbk',
    '.kkkkkkkkkkkkkk.',
    '................',
    '................',
    '................'
  ],
  bag: [
    '................',
    '................',
    '.....nnnnnn.....',
    '....nn....nn....',
    '.kkkkkkkkkkkkkk.',
    'knnnnnnnnnnnnnnk',
    'knnnnnnnnnnnnnnk',
    'knnnnnnnnnnnnnnk',
    'kkkkkkkyykkkkkkk',
    'kNNNNNkyykNNNNNk',
    'kNNNNNNkkNNNNNNk',
    'kNNNNNNNNNNNNNNk',
    'kNNNNNNNNNNNNNNk',
    '.kkkkkkkkkkkkkk.',
    '................',
    '................'
  ],
  train: [
    '....kkkkkkkk....',
    '...krrrrrrrrk...',
    '..krrrrrrrrrrk..',
    '..krttttttttrk..',
    '..krttttttttrk..',
    '..krttttttttrk..',
    '..krrrrrrrrrrk..',
    '..kryrrrrrryrk..',
    '..krrrrrrrrrrk..',
    '..krrrkkkkrrrk..',
    '..kkkkkkkkkkkk..',
    '...kkk....kkk...',
    '..ee........ee..',
    '.ee..........ee.',
    'ee............ee',
    '................'
  ],
  baby: [
    '......kk........',
    '.....knnk.......',
    '....kkkkkkkk....',
    '..kksssssssskk..',
    '.kssssssssssssk.',
    '.kssssssssssssk.',
    '.kssskssssksssk.',
    '.kssssssssssssk.',
    '.krrssssssssrrk.',
    '.kssssrrrrssssk.',
    '..kssssrrssssk..',
    '...kksssssskk...',
    '.....kkkkkk.....',
    '................',
    '................',
    '................'
  ],
  egg: [
    '................',
    '................',
    '....kkkkkk......',
    '..kkwwwwwwkkk...',
    '.kwwwwwwwwwwwk..',
    'kwwwwkkkkwwwwwk.',
    'kwwwkyyyykwwwwwk',
    'kwwkyywyyykwwwwk',
    'kwwkyyyyyykwwwwk',
    'kwwkyyyyyokwwwwk',
    '.kwwkyyyokwwwwk.',
    '.kwwwkkkkwwwwwk.',
    '..kwwwwwwwwwkk..',
    '...kkkwwwwkk....',
    '......kkkk......',
    '................'
  ],
  pan: [
    '................',
    '................',
    '................',
    'kkkkkkkkkkkk....',
    'kwweeeeeeeekkkkk',
    'keeeeeeeeeeknnnk',
    'keeeeeeeeeekkkkk',
    'keeeeeeeeeek....',
    'keeeeeeeeeek....',
    'keeeeeeeeeek....',
    'keeeeeeeeeek....',
    'kkeeeeeeeekk....',
    '.kkkkkkkkkk.....',
    '................',
    '................',
    '................'
  ],
  moon: [
    '.......kkkkkk...',
    '.....kkyyyyk....',
    '....kyyyyyk.....',
    '...kyyyyyk......',
    '...kyyyyk.......',
    '..kyyyyyk.......',
    '..kyyyyk........',
    '..kyyyyk........',
    '..kyyyyk........',
    '..kyyyyk........',
    '..kyyyyyk.......',
    '...kyyyyk.......',
    '...kyyyyyk......',
    '....kyyyyyk.....',
    '.....kkyyyyk....',
    '.......kkkkkk...'
  ],
  plug: [
    '...kkk....kkk...',
    '...kek....kek...',
    '...kek....kek...',
    '...kek....kek...',
    '.kkkkkkkkkkkkkk.',
    '.kwwwwwwyywwwwk.',
    '.kwwwwwyywwwwwk.',
    '.kwwwwyyyyywwwk.',
    '.kwwwwwwyywwwek.',
    '..kwwwwyywwwek..',
    '...kwwwwwwwek...',
    '....kkkkkkkk....',
    '......kNNk......',
    '......kNNk......',
    '......kNNk......',
    '......kNNk......'
  ],
  tap: [
    '....kkkkkk......',
    '....keeeek......',
    '....kkeekk......',
    '.....keek.......',
    '.kkkkkeekkkkk...',
    'keeeeeeeeeeeek..',
    'keeeeeeeeeeeeek.',
    'kkkkkkkkkkkeeek.',
    '..........keeek.',
    '..........kkkkk.',
    '................',
    '............b...',
    '...........bbb..',
    '..........bwbbb.',
    '..........bbbbb.',
    '...........bbb..'
  ],
  bowl: [
    '................',
    '....w....w......',
    '.....w....w.....',
    '....w....w......',
    '................',
    'kkkkkkkkkkkkkkkk',
    'kooooooooooooook',
    'kkkkkkkkkkkkkkkk',
    '.kwwwwwwwwwwwwk.',
    '.kwwwwwwwwwwwek.',
    '..kwwwwwwwwwek..',
    '...kwwwwwwwek...',
    '....kkwwwwkk....',
    '.....kkkkkk.....',
    '....kkkkkkkk....',
    '................'
  ],
  bottle: [
    '......kkkk......',
    '......kbbk......',
    '......kkkk......',
    '......kttk......',
    '......kttk......',
    '.....kttttk.....',
    '....kttttttk....',
    '....ktwttttk....',
    '....ktwttttk....',
    '....kwwwwwwk....',
    '....kwwwwwwk....',
    '....kttttttk....',
    '....kttttttk....',
    '....kttttttk....',
    '....kkkkkkkk....',
    '................'
  ],
  bread: [
    '................',
    '...kkkkkkkkkk...',
    '..knnnnnnnnnnk..',
    '.knnccccccccnnk.',
    '.knccccccccccnk.',
    '.knccccccccccnk.',
    '..knccccccccnk..',
    '..knccccccccnk..',
    '..knccccccccnk..',
    '..knccccccccnk..',
    '..knccccccccnk..',
    '..knccccccccnk..',
    '..knccccccccnk..',
    '..knnnnnnnnnnk..',
    '..kkkkkkkkkkkk..',
    '................'
  ],
  shirt: [
    '................',
    '..kkkk....kkkk..',
    '.kttttkkkkttttk.',
    'kttttttttttttttk',
    'kttttttttttttttk',
    'kttkttttttttkttk',
    '.kk.kttttttk.kk.',
    '....kttttttk....',
    '....kttttttk....',
    '....kttttttk....',
    '....kttttttk....',
    '....kttttttk....',
    '....kttttttk....',
    '....kttttttk....',
    '....kkkkkkkk....',
    '................'
  ],
  tooth: [
    '................',
    '..kkkk....kkkk..',
    '.kwwwwkkkkwwwwk.',
    'kwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwek',
    '.kwwwwwwwwwwwek.',
    '.kwwwwwwwwwwwek.',
    '..kwwwwkkwwwek..',
    '..kwwwk..kwwek..',
    '..kwwk....kwek..',
    '..kwwk....kwek..',
    '...kk......kk...',
    '................',
    '................'
  ],
  woman: [
    '................',
    '.....nnnnnn.....',
    '....nnnnnnnn....',
    '...nnssssssnn...',
    '...nskssssksn...',
    '...nssssssssn...',
    '...nsssrrsssn...',
    '...nnssssssnn...',
    '...nnnssssnnn...',
    '...nnppppppnn...',
    '..pppppppppppp..',
    '..pp.pppppp.pp..',
    '..ss.pppppp.ss..',
    '...pppppppppp...',
    '..pppppppppppp..',
    '.....kk..kk.....'
  ],
  man: [
    '................',
    '.....nnnnnn.....',
    '....nnnnnnnn....',
    '....nssssssn....',
    '....skssssks....',
    '....ssssssss....',
    '....sssrrsss....',
    '.....ssssss.....',
    '......ssss......',
    '...tttttttttt...',
    '..tttttttttttt..',
    '..tt.tttttt.tt..',
    '..ss.tttttt.ss..',
    '....bbbbbbbb....',
    '....bbb..bbb....',
    '....kkk..kkk....'
  ],
  girl: [
    '................',
    '................',
    '.....nnnnnn.....',
    '....nnnnnnnn....',
    '..nnskssssksnn..',
    '..nnssssssssnn..',
    '..n.sssrrsss.n..',
    '..n..ssssss..n..',
    '.....oooooo.....',
    '...oooooooooo...',
    '...s.oooooo.s...',
    '....oooooooo....',
    '...oooooooooo...',
    '.....s....s.....',
    '.....s....s.....',
    '....kk....kk....'
  ],
  boy: [
    '................',
    '................',
    '.....nnnnnn.....',
    '....nnnnnnnn....',
    '....skssssks....',
    '....ssssssss....',
    '....sssrrsss....',
    '.....ssssss.....',
    '.....gggggg.....',
    '...gggggggggg...',
    '...s.gggggg.s...',
    '....gggggggg....',
    '....bbbbbbbb....',
    '....bbb..bbb....',
    '.....s....s.....',
    '....kk....kk....'
  ],
  children: [
    '................',
    '................',
    '................',
    '..kkkk....yyyy..',
    '.kkkkkk..yyyyyy.',
    'kSkSSkSk.skssks.',
    'kSSSSSSk.ssssss.',
    '.SSrrSS..ssrrss.',
    '..SSSS....ssss..',
    '.oooooo..gggggg.',
    'SooooooSsggggggs',
    '.oooooo..gggggg.',
    'oooooooo.bbbbbb.',
    '..S..S...bb..bb.',
    '..S..S....s..s..',
    '..k..k....k..k..'
  ]
};

/** The icons by what they are about, for the guides people and agents choose from. Every icon is in one group. */
const ICON_GROUPS = {
  'Paperwork and money': ['letter', 'document', 'money', 'card', 'bank', 'calendar', 'clock', 'hourglass', 'bag', 'basket', 'gift', 'chart'],
  'People and home': ['person', 'people', 'woman', 'man', 'girl', 'boy', 'children', 'baby', 'heart', 'house', 'bed', 'key', 'lock', 'bin', 'cup', 'apple', 'egg', 'bread', 'bowl', 'bottle', 'pan', 'tap', 'shirt', 'tooth', 'pill', 'thermometer', 'dog', 'cat'],
  'Out and about': ['car', 'bus', 'train', 'plane', 'pin', 'world', 'flag', 'ball', 'trophy', 'music', 'book', 'pencil'],
  Technology: ['phone', 'computer', 'camera', 'wifi', 'battery', 'plug', 'cog', 'search', 'speech', 'bell', 'eye', 'shield', 'rocket'],
  'Weather and nature': ['sun', 'moon', 'cloud', 'rain', 'water', 'fire', 'bolt', 'tree'],
  Signs: ['tick', 'cross', 'warning', 'question', 'star', 'lightbulb']
};

return { ICON_SIZE, ICONS, ICON_GROUPS };
})();

__m['library.js'] = (() => {
// The stage's library: the people, things and places a stage is built from, drawn once and
// used by every reel after. Each drawing is rows of palette letters (palette.js), drawn two
// picture pixels to one of its own, so the stage has one size of pixel throughout. A new
// drawing comes in through the weekly sheet (docs/library.md): what reels wished for, drawn,
// and said yes to before it goes in.
//
// People are drawn as who they are (26 Nov 2026): a woman, a man, a girl, a boy, a baby,
// an older woman and an older man, each taking any skin and hair, and a person, an outline that
// is anyone at all. What they wear says what they do: a doctor's coat, scrubs, a hi-vis vest, a
// suit. Pure data: no DOM.

/**
 * The people, in rows where S is skin, H hair, C their top, T their trousers or skirt and U
 * their shoes, so one drawing is anyone. `older` people are given grey or white hair when the
 * reel does not say.
 */
const PEOPLE = {
  woman: {
    rows: [
      '.....HHHH....',
      '...HHHHHHH...',
      '..HHHHHHHHH..',
      '..HHSSSSSHH..',
      '..HSSkSkSSH..',
      '..HSSSSSSSH..',
      '..HHSSRSSHH..',
      '..HHHSSSHHH..',
      '..HHH.S.HHH..',
      '...HCCCCCH...',
      '..CCCCCCCCC..',
      '.SCCCCCCCCCS.',
      '.SCCCCCCCCCS.',
      '.S.CCCCCCC.S.',
      '.S.CCCCCCC.S.',
      '...TTTTTTT...',
      '..TTTTTTTTT..',
      '..TTTTTTTTT..',
      '.TTTTTTTTTTT.',
      '....SS.SS....',
      '....SS.SS....',
      '....SS.SS....',
      '...UUU.UUU...'
    ]
  },
  man: {
    rows: [
      '.............',
      '....HHHHH....',
      '...HHHHHHH...',
      '...HSSSSSH...',
      '...SSkSkSS...',
      '...SSSSSSS...',
      '...SSSRSSS...',
      '....SSSSS....',
      '.....SSS.....',
      '...CCCCCCC...',
      '..CCCCCCCCC..',
      '.CCCCCCCCCCC.',
      '.CCCCCCCCCCC.',
      '.SCCCCCCCCCS.',
      '.S.CCCCCCC.S.',
      '...CCCCCCC...',
      '...TTTTTTT...',
      '...TTTTTTT...',
      '...TTT.TTT...',
      '...TTT.TTT...',
      '...TTT.TTT...',
      '...TTT.TTT...',
      '..UUUU.UUUU..'
    ]
  },
  girl: {
    rows: [
      '...HHHHH...',
      '.HHHHHHHHH.',
      'HHHSSSSSHHH',
      'HHSkSSSkSHH',
      'H.SSSSSSS.H',
      '..SSSRSSS..',
      '...SSSSS...',
      '..CCCCCCC..',
      '.CCCCCCCCC.',
      'SCCCCCCCCCS',
      'S.TTTTTTT.S',
      '.TTTTTTTTT.',
      'TTTTTTTTTTT',
      '...SS.SS...',
      '...SS.SS...',
      '..UUU.UUU..'
    ]
  },
  boy: {
    rows: [
      '...HHHHH...',
      '..HHHHHHH..',
      '..HSSSSSH..',
      '..SkSSSkS..',
      '..SSSSSSS..',
      '..SSSRSSS..',
      '...SSSSS...',
      '..CCCCCCC..',
      '.CCCCCCCCC.',
      'SCCCCCCCCCS',
      'S.CCCCCCC.S',
      '..TTTTTTT..',
      '..TTT.TTT..',
      '..SSS.SSS..',
      '..SSS.SSS..',
      '.UUUU.UUUU.'
    ]
  },
  baby: {
    rows: [
      '...HHH...',
      '..SSSSS..',
      '.SkSSSkS.',
      '.SSSRSSS.',
      '..SSSSS..',
      '.CCCCCCC.',
      'SCCCCCCCS',
      '.CCCCCCC.',
      'SSCCCCCSS',
      '.SS...SS.'
    ]
  },
  'older-woman': {
    older: true,
    rows: [
      '.....HHH.....',
      '....HHHHH....',
      '...HHHHHHH...',
      '..HHSSSSSHH..',
      '..HkkSSkkSH..',
      '..HSSSSSSSH..',
      '...SSSRSSS...',
      '....SSSSS....',
      '.....SSS.....',
      '...CCCCCCC...',
      '..CCCCCCCCC..',
      '.SCCCCCCCCCS.',
      '.SCCCCCCCCCS.',
      '.S.CCCCCCC.S.',
      '...CCCCCCC...',
      '..TTTTTTTTT..',
      '..TTTTTTTTT..',
      '..TTTTTTTTT..',
      '..TTTTTTTTT..',
      '....SS.SS....',
      '....SS.SS....',
      '....SS.SS....',
      '...UUU.UUU...'
    ]
  },
  'older-man': {
    older: true,
    rows: [
      '.............',
      '.............',
      '....SSSSS....',
      '..HSSSSSSSH..',
      '..HkkSSkkSH..',
      '...SSSSSSS...',
      '...SHHHHHS...',
      '....SSSSS....',
      '.....SSS.....',
      '...CCCCCCC...',
      '..CCCCCCCCC..',
      '.CCCCCCCCCCC.',
      '.CCCCCCCCCCC.',
      '.SCCCCCCCCCS.',
      '.S.CCCCCCC.S.',
      '...CCCCCCC...',
      '...TTTTTTT...',
      '...TTTTTTT...',
      '...TTT.TTT...',
      '...TTT.TTT...',
      '...TTT.TTT...',
      '...TTT.TTT...',
      '..UUUU.UUUU..'
    ]
  },
  // F is the outline's head and T its legs: everyday, both are the colour of its top, so it is one colour all over
  person: {
    outline: true,
    rows: [
      '.....kkk.....',
      '....kFFFk....',
      '...kFFFFFk...',
      '...kFFFFFk...',
      '...kFFFFFk...',
      '....kFFFk....',
      '.....kkk.....',
      '...kkkkkkk...',
      '..kCCCCCCCk..',
      '.kCCCCCCCCCk.',
      '.kCCCCCCCCCk.',
      '.kCkCCCCCkCk.',
      '.kCkCCCCCkCk.',
      '.kCkCCCCCkCk.',
      '..kkCCCCCkk..',
      '...kTTTTTk...',
      '...kTTkTTk...',
      '...kTTkTTk...',
      '...kTTkTTk...',
      '...kTTkTTk...',
      '...kTTkTTk...',
      '...kTTkTTk...',
      '...kkk.kkk...'
    ]
  }
};

/** Somebody nobody knows the look of, beside a real person: the outline with eyes. */
const EYED = PEOPLE.person.rows.map((row, i) => (i === 2 ? '...kFkFkFk...' : row));
/** Anybody at all, as a stage draws them: with a mouth too, and no skin or hair to make them anyone. */
const FACED = EYED.map((row, i) => (i === 4 ? '...kFFRFFk...' : row));

/** Hats, as rows drawn over the top of a person's head: C, A and Z are the outfit's own colours. */
const HATS = {
  chef: ['.kkkkk.', 'kwwwwwk', 'kwwwwwk', 'kwwwwwk', '.kwwwk.', 'kkkkkkk'],
  'hard-hat': ['..kkkkk..', '.kyyyyyk.', 'kyyyyyyyk', 'kkkkkkkkk'],
  helmet: ['..kkkkk...', '.kyyyyyk..', 'kyyykyyyk.', 'kkkkkkkkkk'],
  peaked: ['.kkkkkkk.', 'kBBBBBBBk', 'kwkwkwkwk', 'kkkkkkkkk'],
  woolly: ['...kk...', '..kwwk..', '.kkAAkk.', 'kAAAAAAk', 'kyAyAyAk'],
  cap: ['..kkkk...', '.kAAAAk..', 'kAAAAAAkk', 'kkkkkkkkk'],
  'sun-hat': ['...kkkkk...', '..kyyyyyk..', '.kkbbbbbkk.', 'kyyyyyyyyyk', '.kkkkkkkkk.'],
  crown: ['ky.kyk.yk', 'kyykyykyk', 'kyyyyyyyk', 'kyrybyryk', 'kkkkkkkkk'],
  'army-helmet': ['..kkkkk..', '.kAAZAAk.', 'kAZAAAZAk', 'kkkkkkkkk'],
  'officer-cap': ['.kkkkkkk.', 'kwwwwwwwk', 'kBBByBBBk', 'kkkkkkkkk'],
  tricorn: ['...kkkkk...', '.kkNNNNNkk.', 'kNNNNNNNNNk', 'kkNNNNNNNkk', '.kkkkkkkkk.'],
  bonnet: ['..kkkkkk..', '.kZZZZZZk.', 'kZZZZZZZZk', 'kZAAAAAAZk', 'kk......kk'],
  nightcap: ['...kkkkkkk.', '..kAAAAAAAk', '.kAAAAkkkwk', 'kAAAAAk.kk.', 'kkkkkkk....'],
  mortarboard: ['kkkkkkkkkkk', 'keeeeeeeeek', 'kkkkkkkkkky', '..kZZZZZk.y'],
  pointed: ['....kk.....', '...kCCk....', '...kCCk....', '..kCCyCk...', '..kCyyyCk..', '.kCCCCCCk..', 'kkkkkkkkkkk'],
  wreath: ['.gGgGgGg.', 'gG.....Gg'],
  plume: ['..rr.', '.rRr.', '.rr..', '..k..'],
  'nurse-cap': ['.kkkkk.', 'kwwgwwk', 'kwgggwk', 'kkkkkkk'],
  cowboy: ['....kkkkk....', '...knnknnk...', 'k..knnnnnk..k', 'knkkNNNNNkknk', '.knnnnnnnnnk.', '..kkkkkkkkk..'],
  sailor: ['...kkkkk...', '..kwwwwwk..', '.kwwwwwwwk.', '.kwwwwwwwk.', 'kweeeeeeewk', '.kkkkkkkkk.'],
  'top-hat': ['.kkkkkkk.', '.kZZZZZk.', '.kZZZZZk.', '.kAAAAAk.', 'kZZZZZZZk', 'kkkkkkkkk'],
  santa: ['.....kkk...', '....kCCCk..', '...kCCCCCkk', '..kCCCCCkwk', '.kAAAAAAAk.', 'kAAAAAAAAAk', '.kkkkkkkkk.'],
  tam: ['.kkkkkkkkk.', 'kZZZZZZZZZk', 'kZZZZZZZZZk', '.kkkkkkkkk.', '..kTwTwTk..'],
  halo: ['.yyyyy.', 'y.....y', '.yyyyy.', '.......', '.......'],
  candles: ['..y...y...y..', '..o...o...o..', '.kwk.kwk.kwk.', '.kwk.kwk.kwk.', 'kgGgGgGgGgGgk', '.kkkkkkkkkkk.'],
  crest: ['..rRrRr..', '.rRrRrRr.', '.........'],
  kuwagata: ['y.......y', '.y.....y.', '..yyryy..', '.........'],
  bicorne: ['.....kkk.....', '..kkkkkkkkk..', 'kkkkkkbwrkkkk', '.kkkkkkkkkkk.', '.............'],
  mitre: ['....k....', '...kAk...', '..kAZAk..', '.kAZZZAk.', '.kAAZAAk.', 'kZZZZZZZk', 'kkkkkkkkk'],
  'black-tricorn': ['...kkkkkkk...', 'kkkkkkkkkkkkk', 'kAAkkkkkkkAAk', '.kAAAAAAAAAk.'],
  'flat-cap': ['..kkkkkk...', '.knnNnnnk..', 'knnnnnnnnkk', 'kkkkkkkkkkk'],
  brodie: ['....kkkkk....', '..kkZZZZZkk..', '.kZZZZZZZZZk.', 'kkkkkkkkkkkkk'],
  kepi: ['.kkkkkkk.', '.kCCCCCk.', '.kCCyCCk.', '.kCCCCCk.', 'kkkkkkkkk'],
  slouch: ['...kkkkk...', '..kNNNNNk..', '.kkNNNNNkk.', 'kNNNNNNNNNk', '.kkkkkkkkk.'],
  campaign: ['....kkk....', '...knknk...', '..knnnnnk..', 'kkNNNNNNNkk', 'knnnnnnnnnk', '.kkkkkkkkk.'],
  bandana: ['..kkkkkk...', '.kAAwAAAk..', 'kAAAAAwAAkk', 'kkkkkkkkkAk'],
  'elf-hat': ['......kyk', '.....kCk.', '....kCCk.', '...kCCCk.', '.kAAAAAAk', 'kkkkkkkkk'],
  alpine: ['...kkkkk.w.', '..kGGGGGkw.', '..krrrrrk..', 'kkGGGGGGGkk', '.kkkkkkkkk.'],
  'frill-cap': ['..kwkwk..', '.kwwwwwk.', '.kkkkkkk.'],
  'pith-helmet': ['...kkkkk...', '..kccccck..', '.kccccccck.', '.kNNNNNNNk.', 'kccccccccck', '.kkkkkkkkk.'],
  'sou-wester': ['...kkkkk...', '..kyyyyyk..', '.kyyyyyyyk.', 'kyyyyyyyyyk', 'kkkkkkkkkkk'],
  ushanka: ['..kkkkkkk..', '.kNNNrNNNk.', 'kNNrrrrrNNk', 'kNNNrrrNNNk', 'kNNNrNrNNNk', 'kNNNNNNNNNk'],
  bearskin: ['..kkkkk..', '.kekkkkk.', '.kekkkkk.', 'rkekkkkk.', 'rkkkkkkk.', '.kkkkkkk.', '.kkkkkkk.'],
  'tudor-bonnet': ['..kkkkkkk..', '.kkkkkkkkk.', 'kkrkwkbkrkk', '.kkkkkkkkk.'],
  'jester-hat': ['y...y...y', 'C..kZk..Z', 'Ck.kZk.kZ', '.CCCZZZZ.', 'kkkkkkkkk'],
  'bee-hat': ['...kkkkk...', '..kwwwwwk..', 'kkwwwwwwwkk', 'kwwwwwwwwwk', '.kkkkkkkkk.'],
  sombrero: ['....kkkkk....', '...kccccck...', '...kcycyck...', '.kkkkkkkkkkk.', 'kcycycycycyck', '.kkkkkkkkkkk.'],
  'greek-crest': ['...rRr...', '..rRrRr..', '..rRrRr..', '.........'],
  'gent-hat': ['.kkkkkkk.', '.kekkkkk.', '.kekkkkk.', '.kekkkkk.', 'kkkkkkkkk', 'kkkkkkkkk'],
  capotain: ['..kkkkk..', '.kekkkkk.', '.kekkkkk.', '.kkyyykk.', '.kkykykk.', 'kkkkkkkkk'],
  'robin-cap': ['.......r.', '..kkkkkr.', '.kCCCCCk.', 'kCCCCCCCk', '.kkkkkkk.'],
  'miner-helmet': ['..kkkkk..', '.kAAAAAk.', 'kAAywyAAk', 'kkkkkkkkk'],
  beret: ['..kkkkk...', '.kAAAAAkk.', 'kAAAAAAAAk', '.kkkkkkkk.'],
  deerstalker: ['...kkkkk...', '..kCZCZCk..', '.kZCZCZCZk.', 'kkCZCZCZCkk', 'k.kkkkkkk.k'],
  'lion-head': ['..kkkkkkk..', '.kyrryrryk.', 'krrrwrwrrrk', 'krwkrrrkwrk', 'kyrrrrrrryk', 'kwwwwwwwwwk', '.kkkkkkkkk.'],
  'dragon-head': ['.y.......y.', '.yy.....yy.', '..kgggggk..', '.kgwkgkwgk.', 'kgggggggggk', 'rgrwwwwwrgr', 'r..kkkkk..r'],
  'non-la': ['......k......', '....kkckk....', '..kkccccckk..', 'kkccccccccckk', 'kkkkkkkkkkkkk'],
  'feather-crown': ['..r.y.g.p..', '.rr.yyg.pp.', '.rryyggbpp.', '..ryygbbp..', '.kyryyybyk.', '.kkkkkkkkk.'],
  'witch-hat': ['......kk...', '.....kCk...', '....kCCk...', '...kCCCk...', '..kAAAAAk..', '.kCCCCCCCk.', 'kkkkkkkkkkk'],
  'party-hat': ['...w...', '..kZk..', '..kAk..', '.kZAZk.', 'kkkkkkk'],
  'jockey-cap': ['..kkkkk...', '.kCZCZCk..', 'kCZCZCZCk.', 'kkkkkkkkkk'],
  fedora: ['...kkkkk...', '..kZZkZZk..', '..kZZZZZk..', '..kkkkkkk..', 'kZZZZZZZZZk', '.kkkkkkkkk.'],
  'hockey-helmet': ['...kkkkk...', '..kZZZZZk..', '.kZZZwZZZk.', '.kZkkkkkZk.', '.k.......k.'],
  'qing-hat': ['....y....', '...kyk...', '..krrrk..', '.krrrrrk.', 'kZZZZZZZk', 'kkkkkkkkk'],
  chada: ['....y....', '...kyk...', '...yry...', '..kyyyk..', '..yrgry..', '.kyyyyyk.', 'kyyyyyyyk'],
  pillbox: ['..kkkkk..', '.kZZyZZk.', '.kkkkkkk.'],
  boater: ['...kkkkk...', '..kccccck..', '..krrrrrk..', 'kkcccccccck', '.kkkkkkkkk.'],
  antenna: ['....r....', '....k....', '...kek...', '.kkkkkkk.'],
  'pumpkin-stalk': ['...gg....', '..gGg.gg.', '...Gggg..', '.kkkkkkk.'],
  antlers: ['n.n.....n.n', 'nnn.....nnn', '.nn.....nn.', '..n.....n..', '.kkkkkkkkk.'],
  'bee-antennae': ['k.......k', '.k.....k.', '..k...k..', '.kkkkkkk.'],
  'cat-ears': ['.k.....k.', 'kpk...kpk', 'kCCk.kCCk'],
  'tree-star': ['...y...', '..yyy..', 'yyyyyyy', '.yyyyy.', '.y...y.'],
  'unicorn-horn': ['..y..', '..o..', '.yyy.', '.oyo.'],
  'shark-fin': ['...k...', '..kCk..', '.kCCCk.', '.kCCCk.'],
  'bunny-ears': ['.kk...kk.', 'kCAk.kCAk', 'kCAk.kCAk', 'kCAk.kCAk', 'kCCk.kCCk'],
  'tiger-ears': ['.kkk...kkk.', 'kCwCk.kCwCk'],
  shako: ['...w...', '..kwk..', '.kkkkk.', '.kAAAk.', '.kkkkk.', '.kkkkk.', 'kkkkkkk'],
  'panda-ears': ['.kk.....kk.', 'kkkk...kkkk'],
  'plumed-hat': ['.........ww..', '...kkkkk.www.', '..kkkkkkk..w.', 'kkkkkkkkkkkkk'],
  'flower-hat': ['...kkkkk...', '..kyyyyyk..', '.kryAygAyk.', 'kkkkkkkkkkk'],
  holly: ['.gg.gg.', 'gGgrgGg', '..rrr..'],
  'gift-bow': ['.kk...kk.', 'kAAk.kAAk', '.kAAkAAk.', '..kAAAk..'],
  'fox-ears': ['.k.....k.', 'kCk...kCk', 'kCCk.kCCk'],
  'cow-horns': ['c.......c', 'ck.....kc'],
  'frog-eyes': ['.kkk...kkk.', 'kwwwk.kwwwk', 'kwkwkkkwkwk'],
  'pig-ears': ['.k.....k.', 'kAk...kAk'],
  comb: ['.k.k.k.', 'kAkAkAk', 'kAAAAAk'],
  'mouse-ears': ['.kkk.....kkk.', 'kCAAk...kAACk', 'kCAAk...kAACk', '.kkk.....kkk.'],
  'owl-eyes': ['.kkk.kkk.', 'kyyykyyyk', 'kykykykyk', '.kkkokkk.'],
  'giraffe-horns': ['.N...N.', '.N...N.'],
  'donkey-ears': ['.k.....k.', 'kAk...kAk', 'kCk...kCk', 'kZk...kZk', 'kZk...kZk', 'kCk...kCk'],
  'alien-antennae': ['g.......g', 'k.......k', '.k.....k.', '..k...k..'],
  'banana-tip': ['...nn...', '...nn...', '..kCCk..', '.kCCCCk.'],
  'strawberry-leaves': ['...gg...', 'g.gGGg.g', 'gGGGGGGg'],
  'carrot-leaves': ['.g.g.g.', '.g.g.g.', '..ggg..', '..GGG..'],
  'pineapple-crown': ['g..g..g', '.g.g.g.', '.gGgGg.', '..GGG..'],
  cherry: ['..g..', '.rrr.', 'rrwrr', '.rrr.'],
  'corn-silk': ['.n.n.n.', '.nnnnn.', '..ZZZ..'],
  'chick-tuft': ['..k..', '.kCk.'],
  'raccoon-ears': ['.kk...kk.', 'kZCk.kCZk'],
  'round-ears': ['.kk.....kk.', 'kCCk...kCCk'],
  'squirrel-ears': ['.k.....k.', 'kCk...kCk'],
  'pizza-crust': ['..kkkkk..', '.kZZZZZk.', 'kZZZZZZZk'],
  'fish-fin': ['...kk..', '..kwk..', '.kCCk..', 'kCCCCk.'],
  'ice-cream-top': ['..r..', '.rwr.', '..g..'],
  'devil-horns': ['.k.....k.', 'kCk...kCk', 'kCk...kCk'],
  'cactus-flower': ['.kpk.', 'kpypk', '.kpk.'],
  'apple-stalk': ['...kGk.', '..kGGk.', '.knkk..', '..n....'],
  'dragon-spikes': ['..k.k.k..', '.kAkAkAk.'],
  antennae: ['k.....k', '.k...k.', '..k.k..'],
  'cake-candles': ['.y.y.y.', '.r.b.g.', '.r.b.g.', 'kAAAAAk'],
  'peacock-crest': ['.k.k.k.', 'kZkZkZk', '.k.k.k.'],
  'grape-stalk': ['..n..', '.GnG.', 'GG.GG'],
  'gnome-hat': ['....k....', '...krk...', '...krk...', '..krrrk..', '..krrrk..', '.krrrrrk.', 'kkkkkkkkk'],
  'liberty-crown': ['k..k..k..k', '.kAkAkAkA.', '..kAAAAAk.', '.kkkkkkkk.'],
  'uncle-sam-hat': ['.kkkkkkk.', '.kwrwrwk.', '.kwrwrwk.', '.kbwbwbk.', 'kkkkkkkkk'],
  'flapper-band': ['.......w.', '......wk.', 'kAAAAAAAk'],
  morion: ['...rrr...', '..rrrr...', '.keeeeek.', 'keeeeeeek'],
  flame: ['....y....', '...yoy...', '..yoroy..', '...yoy...', '....k....', '....k....'],
  'jackal-ears': ['.k.....k.', 'kAk...kAk', 'kAk...kAk', 'kCCk.kCCk', 'kCCCkCCCk'],
  'bull-horns': ['c.........c', 'cc.......cc', '.cc.....cc.', '..ckkkkkc..'],
  'traffic-cone': ['....k....', '...kCk...', '...kwk...', '..kCCCk..', '..kwwwk..', '.kCCCCCk.'],
  'acorn-cap': ['....n....', '....n....', '.kNnNnNk.', 'kNnNnNnNk', 'kNnNnNnNk'],
  'aubergine-cap': ['....g....', '...gGg...', '.gGgGgGg.', 'gGg.g.gGg'],
  'britannia-helm': ['..rrrrr..', '.rrrrrrr.', '.kAAAAAk.', 'kAAAAAAAk', 'kAkkkkkAk'],
  'hatter-hat': ['.kkkkkkk.', '.kNNNNNk.', '.kNNwwNk.', '.kNNwwNk.', 'kkAAAAAkk', 'kNNNNNNNk'],
  funnel: ['....k....', '....e....', '...kek...', '..keeek..', '.keeeeek.'],
  'puss-hat': ['.C.......C.ww', '.CC.kkk.CCwww', '..kkkkkkkk.w.', 'kkkkkkkkkkkkk'],
  'pan-cap': ['.....kA..', '....kCkA.', '...kCCCk.', '..kCCCCCk', '.kkkkkkk.'],
  fez: ['..kkkkk..', '..krrrk.k', '..krrrkk.', '.kkkkkkk.'],
  'batting-helmet': ['..kkkkk..', '.kAAAAAk.', 'kAAwAAAAk', 'kAAAAAAAk', 'kAkkkkkkkk'],
  farion: ['..kkkkk..', '.kAAAAAk.', 'kAAAAAAAk'],
  'warden-cap': ['.kkkkkkk.', 'kCCCyCCCk', 'kAAAAAAAk', 'kkkkkkkkk'],
  'cycle-helmet': ['..kkkkk..', '.kAkAkAk.', 'kAAkAkAAk', 'kAAkAkAAk', 'kkkkkkkkk'],
  'paper-hat': ['...kkk...', '.kkwwwkk.', '.kwwwwwk.', '.kAAAAAk.', '.kkkkkkk.'],
  montera: ['...kkkkk...', '..kkkkkkk..', '.kkkkkkkkk.', 'kkkk...kkkk', 'kkk.....kkk'],
  'gandhi-cap': ['....www....', '..wwwewww..', '.wwwwewwww.', '.wwwwewwww.'],
  hennin: ['....Zw...', '....Zww..', '...ZZZww.', '...ZAZ.w.', '..ZZZZZww', '..ZAZAZ.w', '.AAAAAAAw'],
  'welsh-hat': ['..kkkkk..', '..kkkkk..', '.kkkkkkk.', '.kkkkkkk.', '.kkkkkkk.', 'kkkkkkkkk', '.wwwwwww.'],
  spangenhelm: ['....e....', '..keeek..', '.keeyeek.', 'keeeyeeek', 'kyyyyyyyk'],
  'air-hat': ['..kkkkkk..', '.kAAAyAAk.', '.kAAAAAAk.', '..kkkkkk..'],
  'weld-visor': ['.kkkkkkkkk.', 'kZZZZZZZZZk', 'kZkkkkkkkZk', 'kZkGGGGGkZk', 'kZkGwGGGkZk', 'kZkkkkkkkZk', '.kkkkkkkkk.'],
  'flower-ribbons': ['..r.y.r.y..', '.ryrwryrwyr', 'grbrgyrgbrg'],
  'rabbi-hat': ['...kkkkk...', '..kekkkkk..', '..kkkkkkk..', '..kkkkkkk..', 'kkkkkkkkkkk'],
  'guard-cap': ['.kkkkkkk.', 'kkkkykkkk', 'kyyyyyyyk', '.kkkkkkk.'],
  gele: ['....kkkkkkk....', '..kkCACCACCkk..', '.kCCACCACCACCk.', 'kCACCACCACCACCk', 'kCCACCACACCACCk', '.kCCACACACACCk.', '..kkkkkkkkkkk..'],
  fila: ['.kkkkk....', 'kCCCCCkk..', 'kCCACCCCk.', 'kACACACACk', 'kkkkkkkkkk'],
  'catrina-hat': ['...w....rrr..w...', '..www..rryrrwww..', '.pp.w.oorrroow...', 'pppp.ooyookkkk.pp', '.pkkkkoookkkkkppp', 'kkkkkkkkkkkkkkkkk', '.kAkAkAkAkAkAkAk.'],
  'white-turban': ['...kkkkk...', '.kkwwwwwkk.', 'kwwcwwwcwwk', 'kwcwwcwwcwk', 'kwwwcwwwwwk', '.kkkkkkkkk.'],
  'xhosa-wrap': ['...kkkkkkk...', '.kkCCkkCCkkk.', 'kCCkkCCkkCCkk', 'kkkCCkkCCkkCk', 'kCCkkkCCkkCCk', '.kwkwkwkwkwk.', '..kkkkkkkkk..'],
  'band-shako': ['....www..', '...www...', '.kkkkkkk.', '.kAAyAAk.', '.kAyyyAk.', '.kyyyyyk.', 'kkkkkkkkk']
};

/** How most of one people look, for somebody a reel gives no skin or hair (usualLook). */
const DEEP = { skins: ['deep'], hairs: ['black'] }, BROWN = { skins: ['medium', 'deep'], hairs: ['black'] }, TAN = { skins: ['medium'], hairs: ['black'] }, FAIR = { skins: ['light', 'medium'], hairs: ['black'] };
/** The dress of one people. A kilt, a hijab and everyday clothes go with anybody. */
const DRESS_LOOKS = {
  ...Object.fromEntries(['maasai', 'gele', 'agbada', 'xhosa-dress', 'kente'].map((name) => [name, DEEP])),
  ...Object.fromEntries(['sari', 'gandhi-cap', 'chaniya-choli', 'galabeya', 'thobe', 'pharaoh', 'ancient-egyptian'].map((name) => [name, BROWN])),
  ...Object.fromEntries(['barong', 'thai-dance', 'hula'].map((name) => [name, TAN])),
  ...Object.fromEntries(['kimono', 'samurai', 'hanbok', 'ao-dai', 'tang-suit', 'chinese-emperor', 'rice-farmer'].map((name) => [name, FAIR]))
};
/** The people a label names somebody as one of. Those who look every way, as the British, Romans, South Africans and Israelis do, are left to chance, and so is a girl called Maya. */
const NAMED_LOOKS = [
  [/\b(?:west indian|african|nigerian|ghanaian|kenyan|ugandan|tanzanian|ethiopian|somali|sudanese|congolese|rwandan|senegalese|zimbabwean|zulu|xhosa|yoruba|maasai|caribbean|jamaican|haitian|barbadian|windrush|aboriginal)s?\b/i, DEEP],
  [/\b(?:indian|pakistani|bengali?|bangladeshi|punjabi|tamil|sri lankan|egyptian)s?\b/i, BROWN],
  [/\b(?:nepali|nepalese|sherpa|thai|filipino|filipina|indonesian|malay|hawaiian|samoan|polynesian|m[a\u0101]ori|aztec|mayan|inca|native american)s?\b/i, TAN],
  [/\b(?:chinese|japanese|korean|mongol|mongolian|tibetan|vietnamese|inuit)s?\b/i, FAIR]
];
/**
 * The look that goes with somebody's dress or the people their label names, or null: by chance alone nearly half were pale, and a Maasai
 * herder was blond and so was an Egyptian baker (24 Dec 2026). Whoever is described is drawn as described, whatever they wear.
 */
function usualLook({ wears, label }) {
  if (Object.hasOwn(DRESS_LOOKS, wears ?? '')) return DRESS_LOOKS[wears];
  const says = String(label ?? '').replace(/\bsouth africans?\b/gi, '');
  return NAMED_LOOKS.find(([people]) => people.test(says))?.[1] ?? null;
}

/**
 * What a person can wear, which says what they do: the colours of their top (C), trousers or
 * skirt (T), shoes (U), an accent (A) and a second (Z), the parts added (PARTS, in their own
 * order), gloves (a letter their hands are drawn in), and a hat. `says` is what the writer is
 * told it is for, and `who` the words for whom it shows, any one of which a reader shown it
 * without its name must say (npm run library -- outfits --look). Where men and boys, or a baby, wear
 * something else, `men` and `baby` say what is different on them (outfitOn). A person with no `wears`
 * is in everyday clothes.
 */
const WEARS = {
  everyday: null,
  'doctor-coat': { C: '#f4f4ee', T: '#2b3a52', A: '#8fb8e8', add: ['coat', 'shirt', 'stethoscope'], says: 'a doctor or a scientist', who: ['doctor', 'scientist', 'surgeon', 'medic', 'lab'] },
  nurse: { C: '#2b5fa8', T: '#2b3a52', A: '#f4f4ee', add: ['collar'], hat: 'nurse-cap', says: 'a nurse', who: ['nurse'] },
  scrubs: { C: '#3aa6a0', T: '#3aa6a0', says: 'anyone working at a hospital, a dentist or a vet', who: ['nurse', 'doctor', 'surgeon', 'dentist', 'vet', 'medic', 'medical', 'hospital', 'healthcare'] },
  'hi-vis': { C: '#f2e12b', T: '#2b3a52', A: '#8a96a8', add: ['stripe'], says: 'someone working by a road or a railway, a steward', who: ['worker', 'hi vis', 'high vis', 'safety', 'steward', 'road', 'railway', 'construction'] },
  builder: { C: '#ff8c2a', T: '#4a4f5a', A: '#c9ced6', add: ['stripe'], hat: 'hard-hat', says: 'a builder or an engineer on a site', who: ['builder', 'construction', 'engineer', 'site'] },
  suit: { C: '#3a404c', T: '#3a404c', A: '#d63a3a', add: ['tie', 'lapels'], says: 'someone at work in an office, a bank or a council', who: ['business', 'businessman', 'businesswoman', 'office', 'banker', 'manager', 'executive', 'politician', 'lawyer'] },
  chef: { C: '#f4f4ee', T: '#3a3a44', hat: 'chef', says: 'a chef or a cook', who: ['chef', 'cook', 'baker'] },
  apron: { A: '#f4f4ee', add: ['apron'], says: 'someone serving in a shop, a cafe or a kitchen', who: ['shop', 'shopkeeper', 'cafe', 'waiter', 'waitress', 'barista', 'server', 'cook', 'kitchen', 'baker'] },
  overalls: { T: '#3b6fb6', add: ['straps'], says: 'a mechanic, a farmer, a plumber, someone doing a job with their hands', who: ['mechanic', 'farmer', 'plumber', 'painter', 'handyman', 'worker'] },
  police: { C: '#1f2d4a', T: '#1f2d4a', A: '#f4f4ee', add: ['collar'], hat: 'peaked', says: 'a police officer', who: ['police', 'policeman', 'policewoman', 'police officer', 'cop'] },
  firefighter: { C: '#2b2b33', T: '#2b2b33', A: '#f2e12b', add: ['stripe'], hat: 'helmet', says: 'a firefighter', who: ['firefighter', 'fireman', 'firewoman'] },
  postie: { C: '#d63a3a', T: '#1f2d4a', A: '#1f2d4a', Z: '#7a4a24', add: ['sash', 'bag'], hat: 'cap', says: 'someone delivering the post or parcels', who: ['postman', 'postwoman', 'postal', 'post', 'mail', 'delivery', 'courier'] },
  'school-uniform': { C: '#24476b', T: '#5a5f6a', A: '#d63a3a', add: ['tie'], says: 'a pupil at school', who: ['pupil', 'student', 'school', 'schoolboy', 'schoolgirl', 'schoolchild'] },
  'winter-coat': { C: '#6b7a3a', A: '#3a3a2a', Z: '#55622e', gloves: 'A', add: ['coat', 'sleeves', 'gloves', 'quilted', 'fur-hood'], says: 'someone out in the cold', who: ['winter', 'cold', 'snow', 'arctic', 'polar', 'ski', 'skier', 'parka'] },
  'sports-kit': { C: '#d63a3a', T: '#f4f4ee', add: ['shorts'], says: 'someone playing sport, in red', who: ['footballer', 'football', 'soccer', 'player', 'athlete', 'sport'] },
  cap: { A: '#1f4e9c', hat: 'cap', says: 'everyday clothes and a cap', who: ['cap', 'casual'] },
  'sun-hat': { hat: 'sun-hat', says: 'everyday clothes and a sun hat: summer, a festival, the beach', who: ['sun hat', 'summer', 'beach', 'tourist', 'holiday'] },
  spacesuit: { C: '#f4f4ee', T: '#f4f4ee', U: '#8a96a8', A: '#d63a3a', Z: '#1f4e9c', gloves: 'e', add: ['trousers', 'sleeves', 'gloves', 'panel', 'space-helmet'], says: 'an astronaut', who: ['astronaut', 'spaceman', 'spacewoman', 'cosmonaut', 'space'] },
  camouflage: { C: '#6b7a3a', T: '#6b7a3a', U: '#3a2f24', A: '#454f26', Z: '#a08f5c', add: ['trousers', 'sleeves', 'camo'], hat: 'army-helmet', says: 'a soldier', who: ['soldier', 'army', 'military', 'troops'] },
  'royal-robe': { C: '#6a2a8a', A: '#f4f4ee', add: ['robe', 'sleeves', 'ermine'], hat: 'crown', says: 'a king or a queen', who: ['king', 'queen', 'royal', 'royalty', 'monarch', 'prince', 'princess', 'emperor', 'empress'] },
  armour: { C: '#a9b3bf', T: '#a9b3bf', U: '#6f7a88', A: '#6f7a88', Z: '#d63a3a', gloves: 'A', add: ['trousers', 'sleeves', 'gloves', 'plates', 'emblem', 'helm'], hat: 'plume', says: 'a knight, or a soldier long ago', who: ['knight', 'armour', 'armor', 'medieval', 'warrior'] },
  judge: { C: '#b02a30', A: '#f4f4ee', add: ['robe', 'sleeves', 'bands', 'wig'], says: 'a judge', who: ['judge', 'justice'] },
  barrister: { C: '#24242c', T: '#3a404c', A: '#f4f4ee', add: ['coat', 'sleeves', 'bands', 'short-wig'], says: 'a barrister in court, for the prosecution or the defence', who: ['barrister', 'lawyer', 'prosecutor', 'prosecution', 'defence', 'counsel', 'advocate', 'attorney', 'solicitor'] },
  officer: { C: '#1f2d4a', T: '#1f2d4a', A: '#ffcc4d', add: ['trousers', 'sleeves', 'buttons'], hat: 'officer-cap', says: 'a pilot, a ship\u2019s captain or an officer in uniform', who: ['pilot', 'captain', 'officer', 'admiral', 'navy', 'naval', 'sailor'] },
  habit: { C: '#6b4a2a', A: '#d8c8a0', add: ['robe', 'sleeves', 'belt', 'hood'], says: 'a monk or a nun', who: ['monk', 'nun', 'friar'] },
  referee: { C: '#f4f4ee', T: '#1a1a1a', A: '#1a1a1a', add: ['stripes'], says: 'a referee', who: ['referee', 'umpire', 'ref'] },
  'ball-gown': { C: '#c2407a', add: ['gown'], says: 'someone dressed for a ball or a red carpet', who: ['gown', 'ball', 'evening dress', 'princess', 'red carpet', 'film star', 'celebrity', 'formal', 'party'] },
  'period-coat': { C: '#5a3a5a', T: '#d8c8a0', A: '#f4f4ee', Z: '#ffcc4d', add: ['breeches', 'coat', 'sleeves', 'cravat', 'buttons', 'wig'], hat: 'tricorn', says: 'someone from the 1700s', who: ['1700s', '18th century', 'colonial', 'georgian', 'founding father', 'revolution', 'historical', 'period'] },
  clergy: { C: '#2b2b33', A: '#f4f4ee', Z: '#ffcc4d', add: ['robe', 'sleeves', 'dog-collar', 'pendant'], says: 'a vicar or a priest', who: ['priest', 'vicar', 'pastor', 'minister', 'clergy', 'clergyman', 'reverend', 'preacher'] },
  'ancient-robe': { C: '#e0d2b0', A: '#9a4a2a', U: '#7a4a24', add: ['robe', 'sleeves', 'sash'], says: 'someone in ancient or Bible times', who: ['ancient', 'biblical', 'bible', 'roman', 'greek', 'shepherd', 'robe'] },
  'racing-suit': { C: '#d63a3a', T: '#d63a3a', A: '#f4f4ee', gloves: 'k', add: ['trousers', 'sleeves', 'gloves', 'stripe', 'crash-helmet'], says: 'a racing driver', who: ['racing', 'racer', 'race', 'driver', 'formula', 'f1', 'motorcyclist', 'biker'] },
  superhero: { C: '#1f4e9c', T: '#1f4e9c', U: '#d63a3a', A: '#d63a3a', Z: '#ffcc4d', gloves: 'A', add: ['trousers', 'sleeves', 'gloves', 'emblem', 'mask', 'cape'], says: 'a superhero', who: ['superhero', 'hero'] },
  'period-dress': { C: '#2f4a3a', A: '#f4f4ee', Z: '#c8a46a', add: ['gown', 'sleeves', 'collar'], hat: 'bonnet', says: 'someone from long ago, such as the 1800s, in a long dress', who: ['victorian', '1800s', '19th century', 'edwardian', 'tudor', 'pioneer', 'puritan', 'pilgrim', 'historical', 'period', 'olden', 'old-fashioned', 'noblewoman'] },
  graduate: { C: '#2b2b33', Z: '#2b2b33', add: ['robe', 'sleeves'], hat: 'mortarboard', says: 'a graduate', who: ['graduate', 'graduation', 'academic', 'professor'] },
  wizard: { C: '#4a2f8a', A: '#ffcc4d', add: ['robe', 'sleeves', 'stars'], hat: 'pointed', says: 'a witch or a wizard', who: ['wizard', 'witch', 'sorcerer', 'sorceress', 'mage', 'magician'] },
  prisoner: { C: '#ff7a1a', T: '#ff7a1a', add: ['trousers', 'patch'], says: 'a prisoner', who: ['prisoner', 'inmate', 'convict', 'prison', 'jail'] },
  paramedic: { C: '#2f6b3a', T: '#2f6b3a', A: '#e8f040', Z: '#f4f4ee', add: ['trousers', 'stripe', 'cross'], says: 'a paramedic', who: ['paramedic', 'ambulance', 'emt', 'medic', 'rescue'] },
  toga: { C: '#f4f4ee', A: '#8a2a3a', U: '#7a4a24', add: ['knee', 'sash'], hat: 'wreath', says: 'an ancient Roman or Greek', who: ['roman', 'greek', 'toga', 'ancient', 'senator', 'emperor'] },
  'protective-suit': { C: '#f2e12b', T: '#f2e12b', gloves: 'k', add: ['trousers', 'sleeves', 'gloves', 'hazmat'], says: 'someone kept safe from chemicals or germs', who: ['hazmat', 'protective', 'hazard', 'chemical', 'biohazard', 'decontamination', 'cleanroom', 'beekeeper'] },
  'hospital-gown': { C: '#a8d0e6', Z: '#5a8ab0', U: '#a8d0e6', add: ['knee', 'dots'], says: 'a patient in hospital', who: ['patient', 'hospital'] },
  'wedding-dress': { C: '#fdf6e3', add: ['gown', 'veil'], says: 'a bride', who: ['bride', 'wedding'] },
  pyjamas: { C: '#8fb8e8', T: '#8fb8e8', A: '#4a78b8', U: '#8a5a3a', add: ['trousers', 'sleeves', 'stripes'], hat: 'nightcap', says: 'someone ready for bed', who: ['pyjamas', 'pajamas', 'sleep', 'sleepy', 'bed', 'bedtime', 'sleepwear', 'nightcap', 'nightwear'] },
  'american-football': { C: '#1f4e9c', T: '#e8dcc0', A: '#c3c9d0', add: ['trousers', 'pads', 'football-helmet'], says: 'an American football player', who: ['american football', 'football player', 'quarterback', 'nfl', 'gridiron'] },
  goalkeeper: { C: '#ff8c2a', T: '#1a1a1a', gloves: 'w', add: ['shorts', 'sleeves', 'big-gloves'], says: 'a goalkeeper', who: ['goalkeeper', 'keeper', 'goalie'] },
  'away-kit': { C: '#2b6fd6', T: '#f4f4ee', add: ['shorts'], says: 'someone playing sport for the other team, in blue', who: ['footballer', 'football', 'soccer', 'player', 'athlete', 'sport'] },
  cowboy: { C: '#4a78b8', T: '#2f4a78', U: '#6b3f1f', A: '#d63a3a', Z: '#8a5a32', add: ['vest', 'cravat'], hat: 'cowboy', says: 'a cowboy or a cowgirl: a rancher, the Wild West, a rodeo', who: ['cowboy', 'cowgirl', 'rancher', 'ranch', 'wild west', 'western', 'sheriff', 'rodeo', 'cattle'] },
  sailor: { C: '#24365e', T: '#24365e', A: '#f4f4ee', Z: '#d63a3a', add: ['trousers', 'sailor-collar'], hat: 'sailor', says: 'a sailor in the navy', who: ['sailor', 'navy', 'naval', 'seaman', 'seafarer', 'crew'] },
  magician: { C: '#24242c', T: '#24242c', A: '#d63a3a', Z: '#3a3a48', add: ['trousers', 'bow-tie', 'wand'], hat: 'top-hat', says: 'a magician doing tricks on a stage', who: ['magician', 'magic', 'conjurer', 'conjuror', 'illusionist'] },
  mayor: { C: '#2b2f3a', T: '#2b2f3a', A: '#f4f4ee', Z: '#d4a017', add: ['shirt', 'lapels', 'chain'], says: 'a mayor, or anyone wearing a chain of office', who: ['mayor', 'mayoress', 'lord mayor', 'councillor', 'alderman', 'civic', 'chain of office', 'official', 'dignitary'] },
  wetsuit: { C: '#22252e', T: '#22252e', U: '#f2e12b', A: '#2bb0d6', Z: '#f2e12b', add: ['trousers', 'sleeves', 'seams', 'fins', 'dive-hood', 'dive-mask', 'snorkel'], says: 'a diver, a snorkeller or a surfer in a wetsuit', who: ['diver', 'diving', 'scuba', 'snorkel', 'snorkeller', 'snorkeler', 'snorkelling', 'snorkeling', 'wetsuit', 'surfer', 'swimmer'] },
  sari: { C: '#d6336c', A: '#f2c14e', Z: '#7a1f4a', U: '#c8a46a', add: ['robe', 'hem', 'pallu'], says: 'a woman or a girl in a sari', who: ['sari', 'saree', 'indian', 'india', 'south asian', 'hindu', 'bengali', 'tamil'] },
  thobe: { C: '#f4f4ee', A: '#f4f4ee', Z: '#c8323c', U: '#7a4a24', add: ['robe', 'sleeves', 'ghutra'], says: 'a man in a white thobe and headscarf, as worn in the Gulf', who: ['thobe', 'arab', 'arabian', 'saudi', 'emirati', 'gulf', 'sheikh', 'middle eastern', 'qatari', 'kuwaiti', 'omani', 'ghutra', 'keffiyeh', 'shemagh'] },
  hijab: { C: '#2b3a52', A: '#8e3a5a', U: '#3a2f24', add: ['robe', 'sleeves', 'hijab'], says: 'a woman or a girl in a hijab and a long dress', who: ['hijab', 'headscarf', 'head scarf', 'muslim', 'islamic', 'modest'] },
  kimono: { C: '#c8344a', A: '#f2c14e', Z: '#f4f4ee', U: '#f4f4ee', add: ['robe', 'wide-sleeves', 'kimono-collar', 'obi'], says: 'someone in a Japanese kimono', who: ['kimono', 'japanese', 'japan', 'geisha', 'yukata', 'tea ceremony'] },
  'santa-suit': { C: '#d0312d', T: '#d0312d', U: '#1a1a1a', A: '#f4f4ee', Z: '#1a1a1a', add: ['trousers', 'sleeves', 'coat', 'fur-trim', 'santa-belt', 'beard'], hat: 'santa', says: 'Father Christmas, or anyone dressed as him', who: ['santa', 'santa claus', 'father christmas', 'saint nicholas', 'st nicholas', 'kris kringle', 'christmas'] },
  'monk-robe': { C: '#e08a1f', A: '#b8650f', U: '#7a4a24', add: ['robe', 'one-sleeve', 'drape', 'shaved'], says: 'a Buddhist monk or nun, in a saffron robe', who: ['buddhist', 'monk', 'nun', 'lama', 'saffron', 'tibetan', 'theravada'] },
  angel: { C: '#f4f4ee', A: '#f2c14e', U: '#e8d9b0', Z: '#9fb8d6', add: ['robe', 'sleeves', 'belt', 'wings'], hat: 'halo', says: 'an angel, with wings and a halo', who: ['angel', 'angelic', 'heavenly', 'cherub', 'archangel', 'gabriel', 'nativity'] },
  lucia: { C: '#f4f4ee', A: '#d0312d', add: ['gown', 'sleeves', 'belt'], hat: 'candles', says: 'St Lucia, in a white gown, a red sash and a crown of candles', who: ['lucia', 'lucy', 'saint lucy', 'st lucy', 'santa lucia', 'candle crown', 'crown of candles', 'swedish', 'sweden', 'scandinavian'] },
  pharaoh: { C: '#f4f0e0', A: '#f2c14e', Z: '#1f4e9c', U: '#c8a046', add: ['knee', 'nemes', 'broad-collar', 'belt'], says: 'a pharaoh of ancient Egypt', who: ['pharaoh', 'egyptian', 'egypt', 'tutankhamun', 'ramesses', 'cleopatra', 'nefertiti', 'king tut', 'ancient egypt', 'nemes'] },
  kilt: { C: '#24242c', T: '#b8262f', U: '#1a1a1a', A: '#f4f4ee', Z: '#1f2f5a', add: ['kilt', 'sleeves', 'shirt', 'sporran'], hat: 'tam', says: 'someone in a Scottish kilt and bonnet', who: ['kilt', 'scottish', 'scotland', 'scot', 'highland', 'highlander', 'tartan', 'ceilidh', 'burns night', 'hogmanay'] },
  piper: { C: '#24242c', T: '#b8262f', U: '#1a1a1a', A: '#f4f4ee', Z: '#1f2f5a', add: ['kilt', 'sleeves', 'shirt', 'sporran', 'bagpipes'], hat: 'tam', says: 'a piper in a kilt, playing the bagpipes', who: ['piper', 'bagpipes', 'bagpipe', 'bagpiper', 'pipe band', 'pipes', 'scottish', 'scotland', 'highland', 'kilt'] },
  'roman-soldier': { C: '#c8323c', T: '#8a1f2a', U: '#7a4a24', A: '#c0c8d0', Z: '#d4a017', add: ['knee', 'segmenta', 'pteruges', 'galea', 'scutum'], hat: 'crest', says: 'a Roman soldier', who: ['roman', 'rome', 'legionary', 'legionnaire', 'legion', 'centurion', 'gladiator'] },
  samurai: { C: '#8a1f1f', T: '#2a2a3a', U: '#1a1a1a', A: '#d4a017', add: ['trousers', 'sleeves', 'sode', 'lames', 'kusazuri', 'kabuto'], hat: 'kuwagata', says: 'a samurai in armour', who: ['samurai', 'shogun', 'ronin', 'japanese warrior', 'feudal japan', 'daimyo'] },
  cricketer: { C: '#f4f4ee', T: '#f4f4ee', U: '#f4f4ee', A: '#1f2f5a', Z: '#7a1f2a', add: ['trousers', 'sleeves', 'cricket-v', 'cricket-pads', 'bat'], hat: 'cap', says: 'a cricketer, in whites with pads and a bat', who: ['cricket', 'cricketer', 'batter', 'batsman', 'batswoman', 'bowler', 'test match'] },
  boxer: { C: '#f4f4ee', T: '#1f4e9c', U: '#f4f4ee', A: '#f4f4ee', Z: '#d63a3a', add: ['shorts', 'waistband', 'bare-arms', 'boxing-gloves'], says: 'a boxer', who: ['boxer', 'boxing', 'fighter', 'prizefighter', 'pugilist'] },
  napoleonic: { C: '#1f3a7a', T: '#f4f4ee', U: '#1a1a1a', A: '#f4f4ee', Z: '#d4a017', add: ['trousers', 'sleeves', 'boots', 'cross-belts', 'epaulettes', 'buttons'], hat: 'bicorne', says: 'a soldier or a general of Napoleon\u2019s time', who: ['napoleon', 'napoleonic', 'bonaparte', 'emperor', 'general', 'french soldier', 'grenadier', 'waterloo', 'wellington', 'french revolution', 'french revolutionary', '1800s soldier', '19th century'] },
  bishop: { C: '#f4f4ee', A: '#d4a017', Z: '#c8323c', U: '#3a2f24', add: ['robe', 'sleeves', 'cope', 'crozier'], hat: 'mitre', says: 'a bishop, in a mitre with a crozier', who: ['bishop', 'archbishop', 'cardinal', 'mitre', 'crozier', 'catholic', 'anglican'] },
  'judo-gi': { C: '#f4f4ee', T: '#f4f4ee', add: ['trousers', 'sleeves', 'gi-collar', 'black-belt', 'barefoot'], says: 'someone in a white judo or karate suit with a black belt', who: ['judo', 'judoka', 'karate', 'karateka', 'martial arts', 'martial artist', 'black belt', 'taekwondo', 'jiu-jitsu', 'jujitsu', 'dojo'] },
  redcoat: { C: '#c8202a', T: '#f4f4ee', U: '#1a1a1a', A: '#f4f4ee', add: ['breeches', 'sleeves', 'boots', 'open-coat', 'cross-belts', 'musket'], hat: 'black-tricorn', says: 'a British soldier of the 1700s, in a red coat', who: ['redcoat', 'redcoats', 'british soldier', 'british army', 'grenadier', 'colonial soldier', 'revolutionary war', 'georgian soldier'] },
  farmer: { C: '#c8323c', T: '#3b6fb6', U: '#2a7a35', Z: '#f4f4ee', add: ['sleeves', 'checks', 'straps', 'wellies'], hat: 'flat-cap', says: 'a farmer, in a flat cap, a checked shirt, dungarees and wellies', who: ['farmer', 'farm', 'farmhand', 'farm worker', 'agricultural', 'rancher', 'countryside', 'rural'] },
  'ww1-soldier': { C: '#8a7a4a', T: '#8a7a4a', U: '#3a2f24', A: '#4a3a22', Z: '#6a5a32', add: ['trousers', 'sleeves', 'belt', 'cross-belts', 'puttees', 'rifle'], hat: 'brodie', says: 'a soldier of the First World War', who: ['first world war', 'world war one', 'world war 1', 'world war i', 'world war', 'ww1', 'wwi', 'great war', 'tommy', 'trenches', 'trench'] },
  'union-soldier': { C: '#1f2d5a', T: '#6a8cc0', U: '#1a1a1a', A: '#1a1a1a', Z: '#d4a017', add: ['trousers', 'sleeves', 'belt', 'buttons', 'rifle'], hat: 'kepi', says: 'a Union soldier of the American Civil War, in blue', who: ['union', 'union soldier', 'union army', 'civil war', 'american civil war', 'yankee', 'federal', 'northern'] },
  'confederate-soldier': { C: '#8a8a86', T: '#8a8a86', U: '#1a1a1a', A: '#1a1a1a', Z: '#d4a017', add: ['trousers', 'sleeves', 'belt', 'buttons', 'rifle'], hat: 'slouch', says: 'a Confederate soldier of the American Civil War, in grey', who: ['confederate', 'confederacy', 'confederate soldier', 'civil war', 'american civil war', 'rebel', 'southern'] },
  mountie: { C: '#c8202a', T: '#1a2440', U: '#5a3418', A: '#e0b030', Z: '#5a3418', add: ['trousers', 'sleeves', 'boots', 'leg-stripe', 'sam-browne'], hat: 'campaign', says: 'a Mountie, of the Royal Canadian Mounted Police', who: ['mountie', 'mounties', 'rcmp', 'royal canadian mounted police', 'mounted police', 'canadian police', 'canadian mountie'] },
  'park-ranger': { C: '#b0a07a', T: '#3a5a32', U: '#5a3418', A: '#d4a017', Z: '#3a5a32', add: ['trousers', 'sleeves', 'badge'], hat: 'campaign', says: 'a park ranger', who: ['ranger', 'park ranger', 'forest ranger', 'wildlife ranger', 'game warden', 'warden', 'national park'] },
  pirate: { C: '#f4f4ee', T: '#2a2a2a', U: '#1a1a1a', A: '#c8202a', Z: '#1a1a1a', add: ['trousers', 'sleeves', 'boots', 'hooped', 'santa-belt', 'eyepatch', 'cutlass'], hat: 'bandana', says: 'a pirate', who: ['pirate', 'pirates', 'buccaneer', 'blackbeard', 'privateer', 'corsair'] },
  elf: { C: '#2a8a3a', T: '#d63a3a', U: '#d63a3a', A: '#d63a3a', Z: '#f4f4ee', add: ['trousers', 'sleeves', 'elf-points', 'striped-legs', 'santa-belt'], hat: 'elf-hat', says: 'a Christmas elf', who: ['elf', 'elves', 'christmas elf', 'santa\u2019s elf', "santa's elf", 'santas elf', 'north pole', 'christmas'] },
  lederhosen: { C: '#f4f4ee', T: '#6a4424', U: '#3a2a1a', A: '#2a6a3a', add: ['shorts', 'knee-socks', 'braces'], hat: 'alpine', says: 'someone in Bavarian lederhosen and an Alpine hat', who: ['lederhosen', 'bavarian', 'bavaria', 'oktoberfest', 'tyrolean', 'tyrol', 'alpine', 'traditional german', 'german folk', 'german traditional', 'traditional austrian', 'austrian folk'] },
  maid: { C: '#24242c', A: '#f4f4ee', add: ['gown', 'sleeves', 'apron', 'pinafore', 'collar', 'duster'], hat: 'frill-cap', says: 'a maid or a servant in a big house, as in Victorian times', who: ['maid', 'housemaid', 'servant', 'domestic servant', 'victorian servant', 'parlourmaid', 'parlor maid', 'chambermaid', 'housekeeper', 'scullery maid'] },
  'soviet-soldier': { C: '#6a6a52', U: '#1a1a1a', A: '#1a1a1a', Z: '#d4a017', add: ['robe', 'sleeves', 'boots', 'belt', 'buttons', 'collar-tabs', 'ear-flaps'], hat: 'ushanka', says: 'a Soviet soldier, in a greatcoat and a fur hat with a red star', who: ['russian', 'soviet', 'red army', 'bolshevik', 'russian soldier', 'soviet soldier', 'russian revolution', 'ussr'] },
  explorer: { C: '#c8b48a', T: '#c8b48a', U: '#5a3418', Z: '#a8946a', add: ['trousers', 'sleeves', 'boots', 'pockets', 'binoculars'], hat: 'pith-helmet', says: 'an explorer, in a pith helmet with binoculars', who: ['explorer', 'safari', 'archaeologist', 'adventurer', 'naturalist', 'expedition', 'palaeontologist', 'paleontologist', 'victorian explorer', 'colonial explorer'] },
  fisherman: { C: '#f2c14e', T: '#1f2d4a', U: '#1a1a1a', Z: '#1a1a1a', add: ['trousers', 'coat', 'sleeves', 'wellies', 'buttons', 'fish'], hat: 'sou-wester', says: 'someone who fishes at sea, in oilskins with a fish', who: ['fisherman', 'fisherwoman', 'fisher', 'fishing', 'trawler', 'deckhand', 'lifeboat', 'oilskin', 'sou\u2019wester', "sou'wester", 'sea captain', 'angler'] },
  guardsman: { C: '#c8202a', T: '#1a1a2a', U: '#1a1a1a', A: '#f4f4ee', Z: '#d4a017', add: ['trousers', 'sleeves', 'belt', 'buttons', 'rifle'], hat: 'bearskin', says: 'a royal guard, in a red tunic and a tall bearskin hat', who: ['royal guard', 'queen\u2019s guard', "queen's guard", 'king\u2019s guard', "king's guard", 'guardsman', 'guardsmen', 'grenadier guards', 'coldstream', 'buckingham palace', 'changing of the guard', 'foot guards', 'palace guard', 'british guard'] },
  beefeater: { C: '#c8202a', T: '#c8202a', U: '#1a1a1a', A: '#d4a017', Z: '#1a1a1a', add: ['trousers', 'coat', 'sleeves', 'yeoman-bands', 'ruff', 'halberd'], hat: 'tudor-bonnet', says: 'a Beefeater, a Yeoman Warder of the Tower of London', who: ['beefeater', 'beefeaters', 'yeoman warder', 'yeoman warders', 'yeoman of the guard', 'tower of london', 'tower guard'] },
  'chimney-sweep': { C: '#3a3a40', T: '#3a3a40', U: '#1a1a1a', add: ['trousers', 'sleeves', 'soot', 'sweep-brush'], hat: 'flat-cap', says: 'a chimney sweep, with a brush on a pole', who: ['chimney sweep', 'chimney sweeps', 'sweep', 'chimney sweeper', 'victorian sweep'] },
  'stone-age': { C: '#b8864a', Z: '#6a4424', add: ['knee', 'bare-arms', 'hide', 'barefoot', 'club'], says: 'someone from the Stone Age, in an animal skin with a club', who: ['caveman', 'cavemen', 'cavewoman', 'cave man', 'cave woman', 'cave person', 'caveperson', 'cave people', 'stone age', 'prehistoric', 'neanderthal', 'early human'] },
  jester: { C: '#d63a3a', T: '#d63a3a', U: '#d63a3a', Z: '#f2c14e', A: '#1f4e9c', add: ['trousers', 'sleeves', 'motley', 'elf-points'], hat: 'jester-hat', says: 'a court jester', who: ['jester', 'court jester', 'fool', 'medieval jester', 'harlequin', 'jesters'] },
  hoplite: { C: '#c8202a', U: '#7a4a24', A: '#c8963a', Z: '#a8202a', add: ['knee', 'bare-arms', 'cuirass', 'greaves', 'cloak', 'corinthian', 'hoplon', 'spear'], hat: 'greek-crest', says: 'a soldier of ancient Greece, such as a Spartan', who: ['spartan', 'spartans', 'sparta', 'hoplite', 'hoplites', 'ancient greek', 'greek soldier', 'greek warrior', 'ancient greece', 'athenian', 'greek hoplite', 'trojan'] },
  beekeeper: { C: '#f4f4ee', T: '#f4f4ee', U: '#1a1a1a', A: '#e0c890', gloves: 'A', add: ['trousers', 'sleeves', 'gloves', 'bee-veil', 'honeycomb'], hat: 'bee-hat', says: 'a beekeeper, in a veil with a frame of honeycomb', who: ['beekeeper', 'bee keeper', 'beekeeping', 'apiarist', 'bees', 'honey'] },
  ballet: { C: '#f08ab0', T: '#f6c8d8', U: '#f08ab0', add: ['trousers', 'bare-arms', 'tutu'], says: 'a ballet dancer, in a tutu', who: ['ballerina', 'ballet dancer', 'ballet', 'tutu', 'prima ballerina', 'ballerinas'] },
  mariachi: { C: '#24242c', T: '#24242c', U: '#1a1a1a', A: '#c0c8d0', Z: '#c8202a', add: ['trousers', 'sleeves', 'leg-stripe', 'studs', 'mariachi-bow', 'guitar'], hat: 'sombrero', says: 'a mariachi musician, in a sombrero with a guitar', who: ['mariachi', 'mariachis', 'charro', 'mexican musician', 'mexican band', 'mexican folk', 'mariachi band', 'mexico', 'mexican'] },
  lumberjack: { C: '#c8202a', T: '#3a5a8a', U: '#5a3418', A: '#5a5a60', Z: '#1a1a1a', add: ['trousers', 'sleeves', 'boots', 'checks', 'axe'], hat: 'woolly', says: 'a lumberjack, in a checked shirt with an axe', who: ['lumberjack', 'lumberjacks', 'woodcutter', 'logger', 'forester', 'woodsman', 'lumberjill', 'woodcutters'] },
  'victorian-gent': { C: '#24242c', T: '#6a6a70', U: '#1a1a1a', A: '#f4f4ee', Z: '#d4a017', add: ['trousers', 'coat', 'sleeves', 'cravat', 'watch-chain', 'cane'], hat: 'gent-hat', says: 'a Victorian gentleman, in a top hat with a cane', who: ['victorian', 'victorian gentleman', 'gentleman', '1800s', '19th century', 'edwardian', 'dickens', 'dickensian', 'nineteenth century'] },
  pilgrim: { C: '#24242c', T: '#24242c', U: '#1a1a1a', add: ['breeches', 'sleeves', 'pilgrim-collar', 'shoe-buckles'], hat: 'capotain', says: 'a Pilgrim of the 1600s, in a tall hat and a white collar', who: ['pilgrim', 'pilgrims', 'puritan', 'puritans', 'mayflower', 'plymouth', 'thanksgiving', 'pilgrim fathers', 'colonist', 'colonists', 'quaker'] },
  archer: { C: '#3a6a2a', T: '#5a4a3a', U: '#5a3418', A: '#5a3418', add: ['trousers', 'sleeves', 'boots', 'belt', 'quiver', 'longbow'], hat: 'robin-cap', says: 'an archer of the Middle Ages, such as Robin Hood', who: ['archer', 'archers', 'medieval archer', 'longbowman', 'bowman', 'robin hood', 'outlaw', 'sherwood'] },
  aviator: { C: '#7a4a24', T: '#6a6248', U: '#1a1a1a', A: '#f0e8d8', Z: '#5a3418', add: ['trousers', 'sleeves', 'boots', 'fleece', 'scarf', 'flying-helmet'], says: 'an early pilot, in a leather flying helmet and goggles', who: ['pilot', 'aviator', 'raf pilot', 'ww2 pilot', 'wwii pilot', 'spitfire', 'fighter pilot', 'airman', 'aviatrix', 'amelia earhart', '1930s pilot', 'biplane pilot', 'flying ace', 'early aviator'] },
  miner: { C: '#3a3a40', T: '#3a3a40', U: '#1a1a1a', A: '#e8e8e0', add: ['trousers', 'sleeves', 'soot', 'pickaxe'], hat: 'miner-helmet', says: 'a coal miner, in a helmet with a lamp', who: ['miner', 'miners', 'coal miner', 'coal miners', 'mining', 'colliery', 'pitman', 'gold miner'] },
  artist: { C: '#f4f4ee', T: '#3a3a44', U: '#5a3418', A: '#c8202a', add: ['trousers', 'sleeves', 'splashes', 'palette'], hat: 'beret', says: 'a painter, in a beret with a palette', who: ['artist', 'artists', 'painter', 'painters', 'french artist', 'art student'] },
  detective: { C: '#b8a070', T: '#4a4a50', U: '#3a2a1a', Z: '#8a7448', add: ['trousers', 'coat', 'sleeves', 'capelet', 'magnifier'], hat: 'deerstalker', says: 'a detective in a deerstalker, such as Sherlock Holmes', who: ['detective', 'sherlock', 'sherlock holmes', 'investigator', 'private detective', 'private investigator', 'sleuth', 'inspector'] },
  ringmaster: { C: '#c8202a', T: '#f4f4ee', U: '#1a1a1a', A: '#1a1a1a', Z: '#d4a017', add: ['trousers', 'sleeves', 'boots', 'tails', 'open-coat', 'frogging', 'bow-tie', 'whip'], hat: 'gent-hat', says: 'a circus ringmaster', who: ['ringmaster', 'ring master', 'circus', 'ringleader', 'circus master', 'showman'] },
  'lion-dance': { C: '#d63a3a', T: '#d63a3a', U: '#1a1a1a', A: '#f2c14e', add: ['trousers', 'sleeves', 'lion-scales'], hat: 'lion-head', says: 'a lion dancer, for Chinese or Lunar New Year', who: ['lion dance', 'lion dancer', 'lion dancers', 'chinese lion', 'lion costume', 'chinese new year', 'lunar new year', 'spring festival'] },
  'dragon-dance': { C: '#f2c14e', T: '#d63a3a', U: '#1a1a1a', A: '#d63a3a', add: ['trousers', 'sleeves', 'sash', 'dragon-pole'], hat: 'dragon-head', says: 'a dragon dancer, holding up a Chinese dragon on a pole', who: ['dragon dance', 'dragon dancer', 'dragon dancers', 'chinese dragon', 'dragon costume', 'chinese new year', 'lunar new year', 'spring festival'] },
  'tang-suit': { C: '#c8202a', T: '#1a1a1a', U: '#1a1a1a', A: '#f2c14e', Z: '#f2c14e', add: ['trousers', 'sleeves', 'qipao-flowers', 'mandarin-collar', 'frog-buttons'], says: 'someone in a red Chinese jacket for Lunar New Year', who: ['tang suit', 'tangzhuang', 'chinese jacket', 'chinese new year', 'lunar new year', 'spring festival', 'chinese traditional', 'chinese costume', 'chinese outfit'] },
  kente: { C: '#f2c14e', A: '#1a1a1a', U: '#5a3418', add: ['robe', 'kente-cloth', 'drape'], says: 'someone in kente cloth from Ghana', who: ['kente', 'kente cloth', 'ghana', 'ghanaian', 'ashanti', 'asante', 'akan', 'west african', 'african'] },
  'rice-farmer': { C: '#d8d0b8', T: '#3a3a44', add: ['trousers', 'sleeves', 'barefoot', 'seedlings'], hat: 'non-la', says: 'a rice farmer in a paddy field, in a conical hat', who: ['rice farmer', 'rice farmers', 'rice', 'paddy', 'rice paddy', 'paddy field', 'rice grower', 'rice field'] },
  samba: { C: '#c82a8a', A: '#f2c14e', U: '#f2c14e', add: ['knee', 'bare-arms', 'sequins'], hat: 'feather-crown', says: 'a samba dancer at a carnival, in a feathered headdress', who: ['samba', 'samba dancer', 'samba dancers', 'carnival', 'rio carnival', 'carnival dancer', 'brazilian carnival', 'showgirl', 'rio'] },
  'ancient-egyptian': { C: '#f4f4ee', A: '#d4a017', Z: '#1f6ac8', U: '#c8a46a', add: ['robe', 'bare-arms', 'broad-collar', 'circlet'], says: 'someone from ancient Egypt, in white linen and a broad collar', who: ['ancient egyptian', 'ancient egyptians', 'egyptian', 'ancient egypt', 'egypt', 'scribe', 'egyptian scribe', 'nile'] },
  waiter: { C: '#24242c', T: '#24242c', U: '#1a1a1a', A: '#1a1a1a', gloves: 'w', add: ['trousers', 'sleeves', 'gloves', 'bow-tie', 'tray'], says: 'a waiter or a waitress, carrying a tray', who: ['waiter', 'waiters', 'waitress', 'waitresses', 'server', 'waiting staff', 'restaurant', 'cafe', 'butler', 'butlers'] },
  scout: { C: '#8a8a4a', T: '#5a5a3a', U: '#5a3418', A: '#c8202a', Z: '#3a6a2a', add: ['shorts', 'knee-socks', 'sleeves', 'scarf', 'badge-sash'], says: 'a scout or a guide, in a neckerchief and a sash of badges', who: ['scout', 'scouts', 'boy scout', 'boy scouts', 'girl scout', 'girl scouts', 'girl guide', 'girl guides', 'guide', 'guides', 'cub scout', 'cubs', 'brownie', 'brownies', 'scouting'] },
  witch: { C: '#3a3a4a', A: '#8e5bd6', U: '#1a1a1a', add: ['robe', 'sleeves', 'broom'], hat: 'witch-hat', says: 'a witch from a story or at Halloween, with a broomstick', who: ['witch', 'witches', 'witch costume', 'halloween witch', 'salem witch', 'sorceress'] },
  friar: { C: '#6a4a2a', T: '#6a4a2a', A: '#e8e0c8', Z: '#5a3a1a', U: '#7a4a24', add: ['robe', 'sleeves', 'rope-belt', 'cowl-down', 'tonsure'], says: 'a monk or a friar of the Middle Ages, in a brown habit', who: ['friar', 'friars', 'medieval monk', 'medieval monks', 'christian monk', 'catholic monk', 'franciscan', 'franciscans', 'benedictine', 'monastery', 'monastic', 'abbot'] },
  tennis: { C: '#f4f4ee', T: '#f4f4ee', U: '#f4f4ee', A: '#1f6ac8', add: ['shorts', 'bare-arms', 'sweatband', 'racket'], says: 'a tennis player, with a racket', who: ['tennis', 'tennis player', 'tennis players', 'wimbledon', 'tennis star', 'tennis match', 'tennis champion'] },
  ninja: { C: '#2a2a3a', T: '#2a2a3a', U: '#1a1a1a', A: '#c8202a', add: ['trousers', 'sleeves', 'belt', 'ninja-mask', 'sword-back'], says: 'a ninja of old Japan, all in black', who: ['ninja', 'ninjas', 'shinobi', 'ninja warrior'] },
  clown: { C: '#f2c14e', T: '#f2c14e', U: '#d63a3a', Z: '#d63a3a', A: '#1f6ac8', add: ['trousers', 'sleeves', 'dots', 'ruff', 'clown-nose', 'clown-shoes'], hat: 'party-hat', says: 'a circus clown, with a red nose', who: ['clown', 'clowns', 'circus clown', 'birthday clown', 'clown costume'] },
  jockey: { C: '#c8202a', Z: '#f2c14e', T: '#f4f4ee', U: '#1a1a1a', add: ['trousers', 'sleeves', 'boots', 'silks', 'crop'], hat: 'jockey-cap', says: 'a jockey in racing silks, for a horse race', who: ['jockey', 'jockeys', 'horse racing', 'horse race', 'grand national', 'kentucky derby', 'racing silks', 'horse racer'] },
  conductor: { C: '#24242c', T: '#24242c', U: '#1a1a1a', A: '#1a1a1a', add: ['trousers', 'sleeves', 'tails', 'open-coat', 'bow-tie', 'baton', 'music-note'], says: 'the conductor of an orchestra, with a baton', who: ['conductor', 'conductors', 'orchestra conductor', 'conducting', 'maestro', 'orchestra', 'symphony'] },
  skier: { C: '#d63a3a', T: '#1f2d4a', U: '#1a1a1a', A: '#1f6ac8', add: ['trousers', 'sleeves', 'gloves', 'goggles', 'ski-poles'], hat: 'woolly', says: 'a skier, with goggles and ski poles', who: ['skier', 'skiers', 'skiing', 'ski', 'ski instructor', 'winter olympics', 'slalom', 'downhill skier'] },
  hiker: { C: '#3a7a4a', T: '#6a5a4a', U: '#5a3418', Z: '#c8601e', A: '#f2c14e', add: ['trousers', 'sleeves', 'boots', 'rucksack', 'walking-pole'], says: 'a hiker or a walker, with a rucksack and a walking pole', who: ['hiker', 'hikers', 'hiking', 'walker', 'rambler', 'ramblers', 'backpacker', 'backpackers', 'trekker', 'trekking'] },
  fairy: { C: '#f08ab0', Z: '#d6336c', U: '#f08ab0', add: ['knee', 'bare-arms', 'fairy-wings', 'star-wand'], says: 'a fairy from a story, with wings and a wand', who: ['fairy', 'fairies', 'tooth fairy', 'fairy godmother', 'pixie', 'pixies', 'sprite'] },
  vampire: { C: '#1a1a1a', T: '#1a1a1a', U: '#1a1a1a', A: '#c8202a', add: ['trousers', 'sleeves', 'lapels', 'bow-tie', 'cape', 'high-collar', 'fangs'], says: 'a vampire, in a black cape with a high collar', who: ['vampire', 'vampires', 'dracula', 'count dracula', 'nosferatu', 'vampire costume'] },
  basketball: { C: '#7a3ab0', T: '#7a3ab0', U: '#f4f4ee', A: '#f2c14e', add: ['shorts', 'bare-arms', 'collar', 'basketball'], says: 'a basketball player, with the ball', who: ['basketball', 'basketball player', 'basketball players', 'nba', 'wnba', 'slam dunk'] },
  'trench-coat': { C: '#b89a64', T: '#3a3a44', U: '#1a1a1a', A: '#7a5a3a', Z: '#3a3a44', add: ['trousers', 'sleeves', 'long-coat', 'lapels', 'buttons', 'trench-belt', 'up-collar'], hat: 'fedora', says: 'a private detective or a spy, in a trench coat and a fedora', who: ['spy', 'spies', 'secret agent', 'private detective', 'private investigator', 'private eye', 'detective', 'investigator', 'film noir', 'noir', 'gumshoe', 'resistance fighter'] },
  'ice-hockey': { C: '#1f4ea0', T: '#1a1a1a', U: '#9fb3c8', A: '#f4f4ee', Z: '#1a1a1a', gloves: 'k', add: ['shorts', 'knee-socks', 'sleeves', 'stripe', 'gloves', 'hockey-stick'], hat: 'hockey-helmet', says: 'an ice hockey player, with a stick', who: ['ice hockey', 'hockey', 'hockey player', 'hockey players', 'nhl', 'stanley cup', 'ice hockey player'] },
  'chinese-emperor': { C: '#f2c14e', U: '#1a1a1a', Z: '#f2c14e', add: ['robe', 'sleeves', 'dragon-robe'], hat: 'qing-hat', says: 'an emperor of China in the Qing dynasty, in a yellow dragon robe', who: ['chinese emperor', 'emperor of china', 'qing', 'ming', 'manchu', 'qianlong', 'kangxi', 'puyi', 'forbidden city'] },
  burglar: { C: '#1a1a1a', T: '#1a1a1a', U: '#1a1a1a', A: '#f4f4ee', add: ['trousers', 'sleeves', 'top-hoops', 'mask', 'swag-bag'], hat: 'flat-cap', says: 'a burglar or a robber, as in a cartoon, with a bag of loot', who: ['burglar', 'burglars', 'robber', 'robbers', 'thief', 'thieves', 'criminal', 'crook', 'bank robber', 'cat burglar', 'bandit'] },
  'thai-dance': { C: '#d4a017', Z: '#c8202a', A: '#c8202a', U: '#d4a017', add: ['robe', 'bare-arms', 'drape', 'dots'], hat: 'chada', says: 'a Thai classical dancer, in a golden crown', who: ['thai dancer', 'thai dance', 'thai classical dance', 'thai', 'thailand', 'khon', 'lakhon', 'chut thai'] },
  bellhop: { C: '#c8202a', T: '#1a1a1a', U: '#1a1a1a', Z: '#d4a017', add: ['trousers', 'sleeves', 'buttons', 'suitcase'], hat: 'pillbox', says: 'a hotel bellhop or porter, carrying a suitcase', who: ['bellhop', 'bellboy', 'hotel porter', 'porter', 'doorman', 'hotel'] },
  gondolier: { C: '#f4f4ee', T: '#1a1a1a', U: '#1a1a1a', A: '#1f2d4a', add: ['trousers', 'sleeves', 'top-hoops', 'red-kerchief', 'oar'], hat: 'boater', says: 'a gondolier in Venice, with an oar', who: ['gondolier', 'gondoliers', 'gondola', 'venice', 'venetian'] },
  janitor: { C: '#5a6a7a', T: '#5a6a7a', U: '#1a1a1a', Z: '#3a4a5a', add: ['trousers', 'sleeves', 'pockets', 'mop'], says: 'a school caretaker, a janitor or a cleaner, with a mop and a bucket', who: ['janitor', 'janitors', 'cleaner', 'cleaners', 'caretaker', 'custodian', 'school caretaker', 'cleaning'] },
  'rock-star': { C: '#1a1a1a', T: '#2a4a7a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'lapels', 'electric-guitar'], says: 'a rock star or a guitarist in a band, with an electric guitar', who: ['rock star', 'rockstar', 'rock musician', 'guitarist', 'rock band', 'rock and roll', 'rock n roll', 'rocker'] },
  violinist: { C: '#1a1a1a', T: '#1a1a1a', U: '#1a1a1a', add: ['robe', 'sleeves', 'violin'], says: 'a violinist or a fiddler, in concert black', who: ['violinist', 'violin', 'violinists', 'fiddler', 'fiddle', 'string player'] },
  sheriff: { C: '#c8a46a', T: '#2f4a78', U: '#6b3f1f', Z: '#6a4a2a', add: ['trousers', 'sleeves', 'boots', 'vest', 'star-badge'], hat: 'cowboy', says: 'a sheriff or a marshal in the Wild West, with a star badge', who: ['sheriff', 'sheriffs', 'marshal', 'lawman', 'deputy', 'wild west sheriff', 'town sheriff'] },
  shepherd: { C: '#8a6a4a', U: '#6b3f1f', Z: '#e8dcc0', A: '#6a4a8a', add: ['robe', 'sleeves', 'belt', 'headcloth', 'crook', 'lamb'], says: 'a shepherd, as in a nativity play, with a crook and a lamb', who: ['shepherd', 'shepherds', 'shepherdess', 'nativity shepherd', 'herdsman'] },
  skeleton: { C: '#1a1a1a', T: '#1a1a1a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'bones'], says: 'someone in a skeleton costume, for Halloween', who: ['skeleton', 'skeletons', 'skeleton costume', 'bones', 'halloween'] },
  mummy: { C: '#e8dcc0', T: '#e8dcc0', U: '#e8dcc0', Z: '#a89878', add: ['trousers', 'sleeves', 'bandages'], says: 'a mummy wrapped in bandages, from a story or as a Halloween costume', who: ['mummy', 'mummies', 'mummy costume', 'egyptian mummy', 'bandaged'] },
  mermaid: { C: '#2a9a8a', Z: '#1a6a6a', A: '#5ac8b8', add: ['gown', 'bare-arms', 'mer-tail'], says: 'a mermaid or a merman, with a fish\u2019s tail', who: ['mermaid', 'mermaids', 'merman', 'mermen', 'merfolk', 'sea maiden', 'little mermaid'] },
  weightlifter: { C: '#c8202a', T: '#c8202a', U: '#f4f4ee', A: '#2a6ad0', add: ['shorts', 'bare-arms', 'barbell'], says: 'a weightlifter, holding a barbell', who: ['weightlifter', 'weightlifters', 'weightlifting', 'weight lifter', 'powerlifter', 'bodybuilder', 'strongman', 'lifter'] },
  rugby: { C: '#1f4e9c', T: '#f4f4ee', U: '#1a1a1a', A: '#f4f4ee', add: ['shorts', 'hooped', 'knee-socks', 'rugby-ball'], says: 'a rugby player, in a hooped shirt with the ball', who: ['rugby', 'rugby player', 'rugby players', 'rugby union', 'rugby league', 'rugger'] },
  blacksmith: { C: '#5a4a4a', T: '#2a2a2a', U: '#1a1a1a', A: '#7a4a24', add: ['trousers', 'bare-arms', 'apron', 'smithing'], says: 'a blacksmith at the forge, with a hammer and a red-hot horseshoe', who: ['blacksmith', 'blacksmiths', 'smith', 'farrier', 'forge', 'metalworker', 'ironworker'] },
  gardener: { C: '#e8dcc0', T: '#3a6a3a', U: '#3a6a3a', add: ['trousers', 'sleeves', 'straps', 'wellies', 'watering-can'], hat: 'sun-hat', says: 'a gardener, in a straw hat with a watering can', who: ['gardener', 'gardeners', 'gardening', 'allotment', 'horticulturist', 'groundskeeper'] },
  golfer: { C: '#e86a9a', T: '#2b3a52', U: '#f4f4ee', A: '#f4f4ee', add: ['trousers', 'golf-club'], hat: 'cap', says: 'a golfer, with a club and a ball', who: ['golfer', 'golfers', 'golf', 'golf player', 'golfing', 'pro golfer'] },
  butcher: { C: '#f4f4ee', T: '#2b3a52', U: '#1a1a1a', A: '#2a4a9a', add: ['trousers', 'sleeves', 'butcher-apron', 'cleaver', 'sausages'], says: 'a butcher, in a striped apron with a cleaver and sausages', who: ['butcher', 'butchers', 'butcher shop', 'meat', 'slaughterman'] },
  'robot-costume': { C: '#a8b0b8', T: '#a8b0b8', U: '#5a6470', Z: '#6a7480', add: ['trousers', 'sleeves', 'robot-panel'], hat: 'antenna', says: 'someone dressed as a robot, in a silver costume with an antenna', who: ['robot', 'robots', 'robot costume', 'android', 'cyborg'] },
  'pumpkin-costume': { C: '#e8781e', T: '#1a1a1a', U: '#1a1a1a', Z: '#b8520e', add: ['trousers', 'pumpkin-face'], hat: 'pumpkin-stalk', says: 'someone in a pumpkin costume, for Halloween', who: ['pumpkin', 'pumpkin costume', 'jack o lantern', "jack-o'-lantern", 'jack-o-lantern'] },
  'reindeer-costume': { C: '#8a5a3a', T: '#8a5a3a', U: '#3a2a1a', add: ['trousers', 'sleeves', 'red-nose'], hat: 'antlers', says: 'someone in a reindeer costume, with antlers and a red nose', who: ['reindeer', 'reindeer costume', 'rudolph', 'caribou'] },
  'bee-costume': { C: '#f2c14e', T: '#1a1a1a', U: '#1a1a1a', A: '#1a1a1a', Z: '#9ab0c8', add: ['trousers', 'sleeves', 'top-hoops', 'fairy-wings'], hat: 'bee-antennae', says: 'someone in a bee costume, with wings and antennae', who: ['bee', 'bees', 'bee costume', 'bumblebee', 'bumble bee', 'honeybee'] },
  'cat-costume': { C: '#1a1a1a', T: '#1a1a1a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'cat-tail'], hat: 'cat-ears', says: 'someone in a black cat costume, with ears and a tail', who: ['cat', 'cats', 'cat costume', 'black cat', 'kitty', 'kitten'] },
  'dinosaur-costume': { C: '#4a9a4a', T: '#4a9a4a', U: '#2a5a2a', A: '#f2c14e', add: ['trousers', 'sleeves', 'dino-hood'], says: 'someone in a dinosaur costume, its hood spiked', who: ['dinosaur', 'dinosaurs', 'dinosaur costume', 'dino', 't rex', 't-rex'] },
  'snowman-costume': { C: '#f4f4ee', T: '#f4f4ee', U: '#1a1a1a', A: '#c8202a', Z: '#1a1a1a', add: ['trousers', 'sleeves', 'scarf', 'snowman-buttons'], hat: 'top-hat', says: 'someone dressed as a snowman, in a top hat and a scarf', who: ['snowman', 'snowmen', 'snowman costume', 'frosty', 'snow man'] },
  'gingerbread-costume': { C: '#a0602a', T: '#a0602a', U: '#6a3a10', add: ['trousers', 'sleeves', 'icing'], says: 'someone in a gingerbread costume, iced and buttoned with sweets', who: ['gingerbread', 'gingerbread man', 'gingerbread costume', 'gingerbread person', 'gingerbread men'] },
  'christmas-tree-costume': { C: '#2a7a3a', add: ['gown', 'sleeves', 'baubles'], hat: 'tree-star', says: 'someone dressed as a Christmas tree, with baubles and a star', who: ['christmas tree', 'christmas tree costume', 'xmas tree', 'fir tree', 'tree costume'] },
  'lion-costume': { C: '#d89a3a', T: '#d89a3a', U: '#8a4a1a', A: '#a05a1a', Z: '#6a3a10', add: ['trousers', 'sleeves', 'mane'], says: 'someone in a lion costume, with a mane round the face', who: ['lion', 'lions', 'lion costume', 'lioness'] },
  'unicorn-costume': { C: '#f4f4ee', T: '#f4f4ee', U: '#c8a0d8', add: ['trousers', 'sleeves', 'unicorn-hood'], hat: 'unicorn-horn', says: 'someone in a unicorn costume, with a horn and a rainbow mane', who: ['unicorn', 'unicorns', 'unicorn costume'] },
  'shark-costume': { C: '#6a7a8a', T: '#6a7a8a', U: '#3a4a5a', add: ['trousers', 'sleeves', 'shark-hood'], hat: 'shark-fin', says: 'someone in a shark costume, a fin and teeth on its hood', who: ['shark', 'sharks', 'shark costume', 'baby shark'] },
  'bunny-costume': { C: '#f4f4ee', T: '#f4f4ee', U: '#f4f4ee', A: '#f4a0b8', add: ['trousers', 'sleeves', 'bunny-hood'], hat: 'bunny-ears', says: 'someone in a bunny costume, with long ears', who: ['bunny', 'rabbit', 'bunny costume', 'rabbit costume', 'easter bunny', 'bunnies', 'rabbits'] },
  'tiger-costume': { C: '#e8842a', T: '#e8842a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'tiger-hood', 'tiger-stripes'], hat: 'tiger-ears', says: 'someone in a striped tiger costume', who: ['tiger', 'tigers', 'tiger costume', 'tigress'] },
  scarecrow: { C: '#8a4a2a', T: '#3b6fb6', U: '#5a3418', Z: '#d8b04a', add: ['trousers', 'sleeves', 'straw'], hat: 'flat-cap', says: 'someone dressed as a scarecrow, patched, with straw at the cuffs', who: ['scarecrow', 'scarecrows', 'scarecrow costume'] },
  dj: { C: '#7a3a9a', T: '#2b3a52', U: '#f4f4ee', add: ['trousers', 'sleeves', 'dj-kit'], says: 'a DJ, in headphones with a record', who: ['dj', 'djs', 'disc jockey', 'deejay', 'club dj', 'radio dj'] },
  gamer: { C: '#2a8a8a', T: '#2b3a52', U: '#f4f4ee', A: '#3fd66b', Z: '#1f6a6a', add: ['trousers', 'sleeves', 'cowl-down', 'headset'], says: 'a gamer, in a headset with a controller', who: ['gamer', 'gamers', 'video gamer', 'gaming', 'esports', 'streamer', 'video games'] },
  flamenco: { C: '#c8202a', Z: '#f4f4ee', add: ['gown', 'sleeves', 'dots', 'frills'], says: 'a flamenco dancer, in a red dress with white spots and frills', who: ['flamenco', 'flamenco dancer', 'flamenco dancers', 'flamenco dress', 'sevillanas', 'spanish dancer'] },
  'crossing-patrol': { C: '#e8e040', T: '#2b3a52', U: '#1a1a1a', A: '#8a96a8', add: ['trousers', 'sleeves', 'stripe', 'lollipop'], says: 'a school crossing patrol, holding up a lollipop sign', who: ['lollipop lady', 'lollipop man', 'lollipop person', 'crossing guard', 'crossing patrol', 'school crossing patrol', 'school crossing guard', 'crossing warden'] },
  'black-tie': { C: '#1a1a1a', T: '#1a1a1a', U: '#1a1a1a', Z: '#f4f4ee', add: ['trousers', 'sleeves', 'dress-shirt', 'buttonhole'], says: 'someone in black tie: a groom, or a guest at a dinner or an awards night', who: ['black tie', 'tuxedo', 'tuxedos', 'tux', 'dinner jacket', 'dinner suit', 'groom', 'bridegroom'] },
  decorator: { C: '#f4f4ee', T: '#f4f4ee', U: '#5a3418', A: '#3a8ad6', add: ['trousers', 'sleeves', 'paint-drips', 'roller'], hat: 'cap', says: 'a painter and decorator, with a roller and a tin of paint', who: ['decorator', 'decorators', 'painter and decorator', 'house painter', 'painter', 'painters', 'decorating', 'paint roller'] },
  'christmas-jumper': { C: '#c8202a', T: '#2b3a52', U: '#5a3418', add: ['trousers', 'sleeves', 'snowflakes'], says: 'someone in a Christmas jumper', who: ['christmas jumper', 'christmas sweater', 'christmas jumpers', 'ugly christmas sweater', 'festive jumper', 'holiday sweater'] },
  nutcracker: { C: '#c8202a', T: '#f4f4ee', U: '#1a1a1a', A: '#e0b030', add: ['trousers', 'sleeves', 'boots', 'buttons', 'belt', 'rosy-cheeks'], hat: 'shako', says: 'someone dressed as a nutcracker, a toy soldier', who: ['nutcracker', 'nutcrackers', 'nutcracker soldier', 'toy soldier', 'toy soldiers', 'tin soldier', 'the nutcracker'] },
  'penguin-costume': { C: '#1a1a1a', T: '#1a1a1a', U: '#f08a1a', A: '#f2a01a', Z: '#f4f4ee', add: ['trousers', 'sleeves', 'penguin-hood'], says: 'someone in a penguin costume', who: ['penguin', 'penguins', 'penguin costume'] },
  'panda-costume': { C: '#f4f4ee', T: '#1a1a1a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'panda-hood'], hat: 'panda-ears', says: 'someone in a panda costume', who: ['panda', 'pandas', 'panda costume', 'giant panda', 'panda bear'] },
  'ladybird-costume': { C: '#d62a2a', T: '#1a1a1a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'ladybird-spots'], hat: 'bee-antennae', says: 'someone in a ladybird costume, red with black spots', who: ['ladybird', 'ladybug', 'ladybirds', 'ladybugs', 'ladybird costume', 'ladybug costume'] },
  fencer: { C: '#f4f4ee', T: '#f4f4ee', U: '#f4f4ee', A: '#c0c8d0', Z: '#3a3a44', add: ['breeches', 'sleeves', 'foil'], says: 'a fencer, in white with a foil and a mask', who: ['fencer', 'fencers', 'fencing', 'sabre', 'saber', 'epee', 'foil'] },
  musketeer: { C: '#2a4ab0', T: '#5a3418', U: '#1a1a1a', A: '#f4f4ee', add: ['breeches', 'sleeves', 'boots', 'tabard-cross'], hat: 'plumed-hat', says: 'a musketeer, in a plumed hat and a tabard with a cross', who: ['musketeer', 'musketeers', 'three musketeers', 'cavalier', 'cavaliers', 'royalist'] },
  'morris-dancer': { C: '#f4f4ee', T: '#f4f4ee', U: '#1a1a1a', A: '#c8202a', Z: '#2a7a3a', add: ['trousers', 'sleeves', 'cross-belts', 'morris-bells'], hat: 'flower-hat', says: 'a Morris dancer, with bells and handkerchiefs', who: ['morris dancer', 'morris dancers', 'morris dancing', 'morris men', 'morris side', 'morris'] },
  'pudding-costume': { C: '#5a3418', T: '#1a1a1a', U: '#1a1a1a', A: '#f4f4ee', add: ['trousers', 'sleeves', 'pudding-icing'], hat: 'holly', says: 'someone in a Christmas pudding costume', who: ['christmas pudding', 'plum pudding', 'figgy pudding', 'pudding costume', 'christmas pudding costume', 'pudding'] },
  'present-costume': { C: '#c8202a', T: '#1a1a1a', U: '#1a1a1a', A: '#f2d12e', add: ['trousers', 'sleeves', 'gift-ribbon'], hat: 'gift-bow', says: 'someone dressed as a wrapped present', who: ['present', 'presents', 'christmas present', 'gift', 'gift box', 'present costume', 'wrapped present', 'parcel'] },
  'candy-cane-costume': { C: '#f4f4ee', T: '#f4f4ee', U: '#c8202a', add: ['trousers', 'sleeves', 'candy-stripes'], says: 'someone in a candy cane costume', who: ['candy cane', 'candy canes', 'candy cane costume', 'peppermint', 'candy stick'] },
  punk: { C: '#1a1a1a', T: '#c8202a', U: '#1a1a1a', A: '#c0c8d0', Z: '#3fd66b', add: ['trousers', 'sleeves', 'studs', 'mohawk'], says: 'a punk, with a mohawk and a studded jacket', who: ['punk', 'punks', 'punk rocker', 'punk rock'] },
  'dalmatian-costume': { C: '#f4f4ee', T: '#f4f4ee', U: '#1a1a1a', add: ['trousers', 'sleeves', 'dalmatian-spots'], says: 'someone in a dalmatian costume, white with black spots', who: ['dalmatian', 'dalmatians', 'dalmatian costume', 'dog', 'dog costume', 'puppy', 'puppy costume', 'spotty dog'] },
  'fox-costume': { C: '#e0701a', T: '#e0701a', U: '#1a1a1a', Z: '#f4f4ee', add: ['trousers', 'sleeves', 'fox-hood'], hat: 'fox-ears', says: 'someone in a fox costume', who: ['fox', 'foxes', 'fox costume', 'vixen'] },
  'cow-costume': { C: '#f4f4ee', T: '#f4f4ee', U: '#1a1a1a', add: ['trousers', 'sleeves', 'cow-patches'], hat: 'cow-horns', says: 'someone in a cow costume', who: ['cow', 'cows', 'cow costume', 'cattle', 'calf', 'ox'] },
  'sheep-costume': { C: '#f4f4ee', T: '#1a1a1a', U: '#1a1a1a', Z: '#e0dcc8', add: ['trousers', 'sleeves', 'fleecy'], says: 'someone in a sheep costume, as in a nativity play', who: ['sheep', 'lamb', 'lambs', 'sheep costume', 'lamb costume', 'ewe'] },
  'frog-costume': { C: '#4ab04a', T: '#4ab04a', U: '#2a7a2a', Z: '#c8e07a', add: ['trousers', 'sleeves', 'frog-hood'], hat: 'frog-eyes', says: 'someone in a frog costume', who: ['frog', 'frogs', 'frog costume', 'toad', 'toads'] },
  'pig-costume': { C: '#f0a0b0', T: '#f0a0b0', U: '#c87080', A: '#d87888', add: ['trousers', 'sleeves', 'pig-hood'], hat: 'pig-ears', says: 'someone in a pig costume', who: ['pig', 'pigs', 'pig costume', 'piglet', 'hog'] },
  'chicken-costume': { C: '#f4f4ee', T: '#f4f4ee', U: '#f08a1a', A: '#d62a2a', Z: '#f2c14e', add: ['trousers', 'sleeves', 'chicken-hood'], hat: 'comb', says: 'someone in a chicken costume', who: ['chicken', 'chickens', 'chicken costume', 'hen', 'rooster', 'cockerel'] },
  'mouse-costume': { C: '#9a9aa8', T: '#9a9aa8', U: '#5a5a68', A: '#f0a0b0', add: ['trousers', 'sleeves', 'mouse-hood'], hat: 'mouse-ears', says: 'someone in a mouse costume', who: ['mouse', 'mice', 'mouse costume'] },
  'butterfly-costume': { C: '#1a1a1a', T: '#1a1a1a', U: '#1a1a1a', A: '#f08a1a', add: ['trousers', 'sleeves', 'butterfly-wings'], hat: 'bee-antennae', says: 'someone dressed as a butterfly, with big orange wings', who: ['butterfly', 'butterflies', 'butterfly costume', 'monarch butterfly'] },
  'owl-costume': { C: '#8a5a30', T: '#8a5a30', U: '#f2a01a', Z: '#e0c8a0', add: ['trousers', 'sleeves', 'owl-hood'], hat: 'owl-eyes', says: 'someone in an owl costume', who: ['owl', 'owls', 'owl costume'] },
  'giraffe-costume': { C: '#f2c14e', T: '#f2c14e', U: '#5a3418', A: '#9a5a20', add: ['trousers', 'sleeves', 'giraffe-patches'], hat: 'giraffe-horns', says: 'someone in a giraffe costume', who: ['giraffe', 'giraffes', 'giraffe costume'] },
  cheerleader: { C: '#d62a2a', U: '#f4f4ee', A: '#f4f4ee', Z: '#f2c414', add: ['bare-arms', 'cheer-skirt', 'cheer-v', 'pom-poms'], says: 'a cheerleader, with pom-poms', who: ['cheerleader', 'cheerleaders', 'cheerleading', 'cheer squad'] },
  'donkey-costume': { C: '#8a8a90', T: '#8a8a90', U: '#3a3a3a', A: '#3a3a3a', Z: '#e0e0e0', add: ['trousers', 'sleeves', 'donkey-hood'], hat: 'donkey-ears', says: 'someone in a donkey costume, as in a nativity play', who: ['donkey', 'donkeys', 'donkey costume'] },
  'zebra-costume': { C: '#f4f4ee', T: '#f4f4ee', U: '#1a1a1a', A: '#1a1a1a', add: ['trousers', 'sleeves', 'zebra-stripes'], hat: 'pig-ears', says: 'someone in a zebra costume', who: ['zebra', 'zebras', 'zebra costume'] },
  'ghost-costume': { C: '#f4f4ee', add: ['sleeves', 'gown', 'ghost-sheet'], says: 'someone dressed as a ghost, in a white sheet', who: ['ghost', 'ghosts', 'ghost costume', 'spook'] },
  'spider-costume': { C: '#2a2230', T: '#2a2230', U: '#1a1a1a', A: '#d62a2a', Z: '#8a7a9a', add: ['trousers', 'sleeves', 'spider-legs'], says: 'someone in a spider costume', who: ['spider', 'spiders', 'spider costume', 'tarantula'] },
  'alien-costume': { C: '#5ac85a', T: '#b8c0c8', U: '#8a929a', add: ['trousers', 'sleeves', 'alien-hood'], hat: 'alien-antennae', says: 'someone in an alien costume, green with antennae', who: ['alien', 'aliens', 'alien costume', 'martian', 'extraterrestrial', 'space alien'] },
  'monkey-costume': { C: '#7a4a24', T: '#7a4a24', U: '#4a2a14', Z: '#e0b890', add: ['trousers', 'sleeves', 'monkey-hood'], says: 'someone in a monkey costume', who: ['monkey', 'monkeys', 'monkey costume', 'chimpanzee', 'chimp'] },
  'banana-costume': { C: '#f2d03a', T: '#f2d03a', U: '#5a3418', A: '#c8a020', add: ['trousers', 'sleeves', 'banana-skin'], hat: 'banana-tip', says: 'someone in a banana costume', who: ['banana', 'bananas', 'banana costume'] },
  'strawberry-costume': { C: '#d62a3a', T: '#d62a3a', U: '#2a7a2a', A: '#f2e070', add: ['trousers', 'sleeves', 'strawberry-seeds'], hat: 'strawberry-leaves', says: 'someone in a strawberry costume', who: ['strawberry', 'strawberries', 'strawberry costume'] },
  'carrot-costume': { C: '#f08a1a', T: '#f08a1a', U: '#3a7a2a', A: '#c06010', add: ['trousers', 'sleeves', 'carrot-ridges'], hat: 'carrot-leaves', says: 'someone in a carrot costume', who: ['carrot', 'carrots', 'carrot costume'] },
  'pineapple-costume': { C: '#e8b830', T: '#e8b830', U: '#5a3418', A: '#8a5a20', add: ['trousers', 'sleeves', 'pineapple-skin'], hat: 'pineapple-crown', says: 'someone in a pineapple costume', who: ['pineapple', 'pineapples', 'pineapple costume'] },
  'cupcake-costume': { C: '#e8c890', T: '#e8c890', U: '#f0a0c8', A: '#f0a0c8', Z: '#c8a060', add: ['trousers', 'sleeves', 'cupcake-case'], hat: 'cherry', says: 'someone in a cupcake costume', who: ['cupcake', 'cupcakes', 'cupcake costume', 'fairy cake'] },
  'burger-costume': { C: '#d8963a', T: '#d8963a', U: '#7a4a24', A: '#6a3a1a', Z: '#4aaa3a', add: ['trousers', 'sleeves', 'burger'], says: 'someone in a burger costume', who: ['burger', 'burgers', 'hamburger', 'cheeseburger', 'burger costume'] },
  'hot-dog-costume': { C: '#e8b060', T: '#e8b060', U: '#8a5a2a', A: '#b8402a', Z: '#f2d020', add: ['trousers', 'sleeves', 'hot-dog'], says: 'someone in a hot dog costume', who: ['hot dog', 'hot dogs', 'hotdog', 'hot dog costume'] },
  'fried-egg-costume': { C: '#f4f4ee', T: '#f4f4ee', U: '#c8c8c0', A: '#f2b818', add: ['trousers', 'sleeves', 'fried-egg'], says: 'someone in a fried egg costume', who: ['fried egg', 'egg', 'eggs', 'egg costume', 'fried egg costume'] },
  'corn-costume': { C: '#f6e070', T: '#f6e070', U: '#3a7a2a', A: '#e0b830', Z: '#4a9a3a', add: ['trousers', 'sleeves', 'corn-cob'], hat: 'corn-silk', says: 'someone in a sweetcorn costume, a corn on the cob', who: ['corn', 'sweetcorn', 'corn on the cob', 'corn cob', 'maize', 'corn costume'] },
  'avocado-costume': { C: '#2f5a24', T: '#2f5a24', U: '#1f3a18', A: '#7a4a24', Z: '#c8e090', add: ['trousers', 'sleeves', 'avocado'], says: 'someone in an avocado costume', who: ['avocado', 'avocados', 'avocado costume'] },
  'chick-costume': { C: '#f2d03a', T: '#f2d03a', U: '#f08a1a', A: '#f08a1a', add: ['trousers', 'sleeves', 'chick-hood'], hat: 'chick-tuft', says: 'someone in a chick costume', who: ['chick', 'chicks', 'chick costume', 'baby chick', 'easter chick'] },
  'parrot-costume': { C: '#d62a2a', T: '#d62a2a', U: '#3a3a3a', A: '#2a6ad6', add: ['trousers', 'sleeves', 'parrot-hood'], says: 'someone in a parrot costume', who: ['parrot', 'parrots', 'parrot costume', 'macaw'] },
  'raccoon-costume': { C: '#8a8a90', T: '#8a8a90', U: '#3a3a40', A: '#3a3a40', Z: '#e8e8e8', add: ['trousers', 'sleeves', 'raccoon-hood'], hat: 'raccoon-ears', says: 'someone in a raccoon costume', who: ['raccoon', 'raccoons', 'raccoon costume'] },
  'skunk-costume': { C: '#1a1a1e', T: '#1a1a1e', U: '#1a1a1e', Z: '#f4f4ee', add: ['trousers', 'sleeves', 'skunk-tail'], hat: 'round-ears', says: 'someone in a skunk costume', who: ['skunk', 'skunks', 'skunk costume'] },
  'squirrel-costume': { C: '#b8602a', T: '#b8602a', U: '#6a3418', A: '#8a4418', Z: '#f0d8b0', add: ['trousers', 'sleeves', 'squirrel-tail'], hat: 'squirrel-ears', says: 'someone in a squirrel costume', who: ['squirrel', 'squirrels', 'squirrel costume', 'red squirrel'] },
  'badger-costume': { C: '#7a7a80', T: '#3a3a40', U: '#1a1a1e', A: '#1a1a1e', Z: '#f4f4ee', add: ['trousers', 'sleeves', 'badger-hood'], says: 'someone in a badger costume', who: ['badger', 'badgers', 'badger costume'] },
  'dog-costume': { C: '#c8904a', T: '#c8904a', U: '#6a4424', A: '#6a4424', Z: '#f0dcb8', add: ['trousers', 'sleeves', 'dog-hood'], says: 'someone in a dog costume', who: ['dog', 'dogs', 'puppy', 'dog costume', 'puppy costume'] },
  'walrus-costume': { C: '#9a7a60', T: '#9a7a60', U: '#5a4a3a', Z: '#e8d8c0', add: ['trousers', 'sleeves', 'walrus-hood'], says: 'someone in a walrus costume', who: ['walrus', 'walruses', 'walrus costume'] },
  'pizza-costume': { C: '#f2c84a', T: '#f2c84a', U: '#8a5a2a', A: '#c83a2a', Z: '#c8863a', add: ['trousers', 'sleeves', 'pizza'], hat: 'pizza-crust', says: 'someone in a pizza slice costume', who: ['pizza', 'pizzas', 'pizza slice', 'slice of pizza', 'pizza costume'] },
  'popcorn-costume': { C: '#d62a2a', T: '#d62a2a', U: '#8a1a1a', add: ['trousers', 'sleeves', 'popcorn'], says: 'someone in a popcorn costume', who: ['popcorn', 'popcorn costume', 'popcorn box', 'box of popcorn'] },
  'clownfish-costume': { C: '#f07a1a', T: '#f07a1a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'clownfish-bands'], hat: 'fish-fin', says: 'someone in a clownfish costume', who: ['clownfish', 'clown fish', 'clownfish costume', 'fish costume'] },
  'leopard-costume': { C: '#e0b040', T: '#e0b040', U: '#5a3418', A: '#3a2414', add: ['trousers', 'sleeves', 'leopard-spots'], hat: 'cat-ears', says: 'someone in a leopard costume', who: ['leopard', 'leopards', 'leopard costume'] },
  'watermelon-costume': { C: '#2a7a2a', T: '#2a7a2a', U: '#1a5a1a', A: '#e04050', Z: '#7ac85a', add: ['trousers', 'sleeves', 'watermelon'], says: 'someone in a watermelon costume', who: ['watermelon', 'watermelons', 'watermelon costume', 'melon'] },
  'ice-cream-costume': { C: '#d8a860', T: '#d8a860', U: '#8a5a2a', A: '#f0a0c8', Z: '#a8783a', add: ['trousers', 'sleeves', 'ice-cream'], hat: 'ice-cream-top', says: 'someone in an ice cream cone costume', who: ['ice cream', 'ice cream cone', 'ice-cream', 'ice cream costume', 'cornet'] },
  'bear-costume': { C: '#8a5430', T: '#8a5430', U: '#4a2a14', Z: '#e8c898', add: ['trousers', 'sleeves', 'bear-hood'], hat: 'round-ears', says: 'someone in a bear costume, a teddy bear', who: ['bear', 'bears', 'teddy bear', 'teddy', 'brown bear', 'bear costume'] },
  'devil-costume': { C: '#c8202a', T: '#c8202a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'devil-tail'], hat: 'devil-horns', says: 'someone in a little devil costume, with horns and a tail', who: ['devil', 'devils', 'devil costume', 'little devil', 'imp'] },
  'sunflower-costume': { C: '#3a8a3a', T: '#3a8a3a', U: '#2a5a2a', A: '#f2c820', Z: '#6a3a1a', add: ['trousers', 'sleeves', 'sunflower'], says: 'someone in a sunflower costume', who: ['sunflower', 'sunflowers', 'sunflower costume', 'flower costume'] },
  'cactus-costume': { C: '#3a9a4a', T: '#3a9a4a', U: '#2a6a2a', Z: '#2a7a3a', add: ['trousers', 'sleeves', 'cactus-spines'], hat: 'cactus-flower', says: 'someone in a cactus costume', who: ['cactus', 'cacti', 'cactus costume'] },
  'toadstool-costume': { C: '#f0e8d8', T: '#f0e8d8', U: '#a89880', A: '#d62a2a', add: ['trousers', 'sleeves', 'toadstool'], says: 'someone in a toadstool costume, a red mushroom with white spots', who: ['toadstool', 'toadstools', 'mushroom', 'mushrooms', 'mushroom costume', 'toadstool costume'] },
  'apple-costume': { C: '#d62a2a', T: '#d62a2a', U: '#6a1a1a', add: ['trousers', 'sleeves', 'apple-shine'], hat: 'apple-stalk', says: 'someone in an apple costume', who: ['apple', 'apples', 'apple costume', 'red apple'] },
  'dragon-costume': { C: '#7a3aa8', T: '#7a3aa8', U: '#3a1a5a', A: '#e8c040', Z: '#4ab84a', add: ['trousers', 'sleeves', 'dragon-wings'], hat: 'dragon-spikes', says: 'someone in a dragon costume, with wings', who: ['dragon', 'dragons', 'dragon costume'] },
  'eagle-costume': { C: '#5a3418', T: '#5a3418', U: '#e8b030', A: '#f2c020', Z: '#f4f4ee', add: ['trousers', 'sleeves', 'eagle-hood'], says: 'someone in a bald eagle costume', who: ['eagle', 'eagles', 'bald eagle', 'eagle costume'] },
  'caterpillar-costume': { C: '#6ac83a', T: '#6ac83a', U: '#3a7a1a', Z: '#3a9a2a', add: ['trousers', 'sleeves', 'caterpillar-segments'], hat: 'antennae', says: 'someone in a caterpillar costume', who: ['caterpillar', 'caterpillars', 'caterpillar costume'] },
  'cake-costume': { C: '#f2e0b8', T: '#f2e0b8', U: '#c89a6a', A: '#f090b8', add: ['trousers', 'sleeves', 'cake-tiers'], hat: 'cake-candles', says: 'someone in a birthday cake costume, candles on top', who: ['birthday cake', 'cake', 'cakes', 'cake costume', 'birthday cake costume'] },
  'peacock-costume': { C: '#1a5ac8', T: '#1a5ac8', U: '#0a2a6a', A: '#2a9a5a', Z: '#e8c040', add: ['trousers', 'sleeves', 'peacock-fan'], hat: 'peacock-crest', says: 'someone in a peacock costume, its tail fanned out', who: ['peacock', 'peacocks', 'peacock costume', 'peafowl'] },
  'lobster-costume': { C: '#d8402a', T: '#d8402a', U: '#8a1a10', A: '#a82a1a', add: ['trousers', 'sleeves', 'lobster-claws'], hat: 'antennae', says: 'someone in a lobster costume, a claw in each hand', who: ['lobster', 'lobsters', 'lobster costume', 'crayfish'] },
  'tree-costume': { C: '#7a4a24', T: '#7a4a24', U: '#4a2a14', A: '#3a9a3a', Z: '#2a7a2a', add: ['trousers', 'sleeves', 'tree-crown'], says: 'someone in a tree costume', who: ['tree', 'trees', 'tree costume', 'oak tree', 'oak'] },
  'rainbow-costume': { C: '#e0402a', T: '#e0402a', U: '#7a3aa8', add: ['trousers', 'sleeves', 'rainbow-bands'], says: 'someone in a rainbow costume', who: ['rainbow', 'rainbows', 'rainbow costume'] },
  'daisy-costume': { C: '#3a8a3a', T: '#3a8a3a', U: '#2a5a2a', A: '#f8f8f0', Z: '#f2c820', add: ['trousers', 'sleeves', 'daisy'], says: 'someone in a daisy costume, the face in its petals', who: ['daisy', 'daisies', 'daisy costume', 'flower', 'flowers', 'flower costume'] },
  'chips-costume': { C: '#d62a2a', T: '#d62a2a', U: '#8a1a1a', A: '#f2c84a', Z: '#e0a830', add: ['trousers', 'sleeves', 'chips-carton'], says: 'someone in a chips costume, a carton of french fries', who: ['chips', 'french fries', 'fries', 'chips costume', 'fries costume', 'portion of chips'] },
  'grapes-costume': { C: '#4a1a6a', T: '#4a1a6a', U: '#2a0a3a', A: '#9a50c8', Z: '#4a9a3a', add: ['trousers', 'sleeves', 'grape-bunch'], hat: 'grape-stalk', says: 'someone in a bunch of grapes costume', who: ['grapes', 'grape', 'bunch of grapes', 'grapes costume'] },
  tourist: { C: '#e0d8c0', T: '#3a4a6a', U: '#1a1a1a', A: '#2a2a2a', add: ['trousers', 'sleeves', 'camera'], says: 'a tourist, with a camera round the neck', who: ['tourist', 'tourists', 'sightseer', 'sightseeing', 'holidaymaker'] },
  'earth-costume': { C: '#2a6ac8', T: '#2a6ac8', U: '#1a3a7a', A: '#8a6a3a', Z: '#3aa84a', add: ['trousers', 'sleeves', 'earth-land'], says: 'someone in a costume of the Earth, a globe', who: ['earth', 'the earth', 'planet earth', 'globe', 'world', 'planet', 'earth costume', 'globe costume'] },
  gnome: { C: '#2a5ab8', T: '#7a4a24', U: '#3a2414', A: '#3a2414', add: ['trousers', 'sleeves', 'belt', 'beard'], hat: 'gnome-hat', says: 'someone dressed as a garden gnome, in a tall red hat and a white beard', who: ['gnome', 'gnomes', 'garden gnome', 'gnome costume'] },
  'statue-of-liberty': { C: '#5aa890', T: '#5aa890', U: '#3a7a68', A: '#5aa890', add: ['robe', 'sleeves', 'liberty-torch'], hat: 'liberty-crown', says: 'someone dressed as the Statue of Liberty, with its crown and torch', who: ['statue of liberty', 'lady liberty', 'liberty', 'statue of liberty costume'] },
  leprechaun: { C: '#2a8a3a', T: '#2a8a3a', U: '#1a1a1a', A: '#e8c040', Z: '#2a8a3a', add: ['trousers', 'sleeves', 'belt'], hat: 'top-hat', says: 'someone dressed as a leprechaun, all in green with a tall hat', who: ['leprechaun', 'leprechauns', 'leprechaun costume'] },
  'uncle-sam': { C: '#1f3a8a', T: '#f4f4ee', U: '#1a1a1a', A: '#d62a2a', Z: '#d62a2a', add: ['trousers', 'sleeves', 'tails', 'striped-legs', 'bow-tie'], hat: 'uncle-sam-hat', says: 'someone dressed as Uncle Sam, in a stars and stripes top hat', who: ['uncle sam', 'uncle sam costume'] },
  'grim-reaper': { C: '#1a1a1e', U: '#1a1a1e', add: ['robe', 'sleeves', 'hood', 'scythe'], says: 'the grim reaper, in a black hooded robe with a scythe', who: ['grim reaper', 'reaper', 'the reaper', 'death', 'grim reaper costume'] },
  flapper: { C: '#1a1a1e', U: '#1a1a1a', A: '#e8c040', add: ['knee', 'fringe'], hat: 'flapper-band', says: 'a flapper of the 1920s, in a fringed dress with a feather headband', who: ['flapper', 'flappers', '1920s', 'twenties', 'roaring twenties', 'charleston', 'jazz age', '20s'] },
  mime: { C: '#f4f4ee', T: '#1a1a1a', U: '#1a1a1a', A: '#1a1a1a', add: ['trousers', 'sleeves', 'mime-stripes', 'gloves'], hat: 'beret', gloves: 'w', says: 'a mime artist, in a striped top, a beret and white gloves', who: ['mime', 'mimes', 'mime artist', 'mime artists', 'street performer'] },
  'swiss-guard': { C: '#2a4aa8', U: '#1a1a1a', A: '#f2c12e', Z: '#d62a2a', add: ['trousers', 'sleeves', 'guard-stripes', 'ruff', 'gloves', 'halberd'], hat: 'morion', gloves: 'w', says: 'a Swiss Guard of the Vatican, in a striped uniform and a plumed helmet, with a halberd', who: ['swiss guard', 'swiss guards', 'papal guard', 'pontifical swiss guard', 'vatican guard'] },
  'red-riding-hood': { C: '#d62a2a', U: '#5a3418', A: '#f4f4ee', add: ['knee', 'sleeves', 'apron', 'hood', 'basket'], says: 'someone dressed as Little Red Riding Hood, in a red hood, with a basket', who: ['red riding hood', 'little red riding hood', 'riding hood'] },
  hula: { C: '#d62a2a', U: '#5a3418', A: '#ff7eb6', add: ['knee', 'bare-arms', 'grass-skirt', 'lei'], says: 'a hula dancer from Hawaii, in a skirt of leaves and a garland of flowers', who: ['hula', 'hula dancer', 'hula dancers', 'hawaiian dancer'] },
  'ao-dai': { C: '#d62a2a', T: '#f4f4ee', U: '#1a1a1a', A: '#f2c12e', add: ['trousers', 'sleeves', 'ao-dai', 'mandarin-collar'], hat: 'non-la', says: 'someone in a Vietnamese ao dai, a long tunic over trousers, and a conical hat', who: ['ao dai', 'áo dài', 'vietnamese', 'vietnam'] },
  cupid: { C: '#f4f4ee', U: '#e8d9b0', A: '#d62a4a', Z: '#9fb8d6', add: ['knee', 'sash', 'wings', 'longbow', 'heart-arrow'], says: 'Cupid, with wings and a bow and arrow', who: ['cupid', 'eros', 'cupid costume'] },
  'hedgehog-costume': { C: '#8a5a2a', T: '#8a5a2a', U: '#3a2a1a', A: '#e8d0a8', add: ['trousers', 'sleeves', 'hedgehog-hood'], says: 'someone in a hedgehog costume, its hood of brown spines', who: ['hedgehog', 'hedgehogs', 'hedgehog costume'] },
  'candle-costume': { C: '#d62a2a', T: '#d62a2a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'candle-wax'], hat: 'flame', says: 'someone in a costume of a lit candle, its flame on top', who: ['candle', 'candles', 'candle costume', 'candlestick'] },
  medusa: { C: '#f4f4ee', U: '#c8a46a', A: '#e8c040', add: ['robe', 'sleeves', 'belt', 'snake-hair'], says: 'Medusa from the Greek myths, with snakes for hair', who: ['medusa', 'gorgon', 'medusa costume'] },
  zeus: { C: '#f4f4ee', U: '#c8a46a', A: '#e8c040', add: ['robe', 'one-sleeve', 'belt', 'beard', 'thunderbolt'], hat: 'wreath', says: 'Zeus, king of the Greek gods, with a thunderbolt', who: ['zeus', 'jupiter', 'god of thunder', 'king of the gods'] },
  poseidon: { C: '#2a8a8a', U: '#c8a46a', A: '#e8c040', add: ['robe', 'sleeves', 'belt', 'beard', 'trident'], hat: 'crown', says: 'Poseidon, the Greek god of the sea, with his trident', who: ['poseidon', 'neptune', 'sea god', 'god of the sea', 'king neptune'] },
  anubis: { C: '#1a1a1e', U: '#c8a046', A: '#e8c040', Z: '#1f4e9c', add: ['knee', 'sleeves', 'anubis-hood', 'broad-collar'], hat: 'jackal-ears', says: 'Anubis, the ancient Egyptian god with the head of a jackal', who: ['anubis', 'god of the dead'] },
  minotaur: { C: '#6a3a1a', T: '#6a3a1a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'bull-hood'], hat: 'bull-horns', says: 'someone in a bull costume, or the Minotaur of the Greek myths', who: ['minotaur', 'bull', 'bulls', 'bull costume'] },
  'cone-costume': { C: '#f07020', T: '#f07020', U: '#1a1a1a', add: ['trousers', 'sleeves', 'cone-bands'], hat: 'traffic-cone', says: 'someone in a traffic cone costume', who: ['traffic cone', 'traffic cones', 'cone costume'] },
  'acorn-costume': { C: '#b8883a', T: '#b8883a', U: '#3a2a1a', add: ['trousers', 'sleeves', 'plain-hood'], hat: 'acorn-cap', says: 'someone in an acorn costume, its cap on the head', who: ['acorn', 'acorns', 'acorn costume'] },
  'aubergine-costume': { C: '#5a2a7a', T: '#5a2a7a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'aubergine-shine'], hat: 'aubergine-cap', says: 'someone in an aubergine costume', who: ['aubergine', 'eggplant', 'aubergines', 'eggplants', 'aubergine costume', 'eggplant costume'] },
  'father-time': { C: '#e8e8f0', U: '#8a6a3a', add: ['robe', 'sleeves', 'beard', 'hourglass', 'scythe'], says: 'Father Time, an old man with a long white beard, a scythe and an hourglass', who: ['father time', 'old father time'] },
  britannia: { C: '#f4f4ee', U: '#8a6a3a', A: '#d0a040', add: ['robe', 'sleeves', 'trident', 'union-shield'], hat: 'britannia-helm', says: 'Britannia, with her helmet, trident and a shield bearing the Union flag', who: ['britannia', 'rule britannia'] },
  alice: { C: '#6aa8e0', U: '#1a1a1a', A: '#f4f4ee', add: ['knee', 'sleeves', 'apron', 'alice-band'], says: 'Alice from Alice in Wonderland, in a blue dress and a white pinafore', who: ['alice', 'alice in wonderland'] },
  'white-rabbit': { C: '#f4f4ee', T: '#f4f4ee', U: '#f4f4ee', A: '#f4a0b8', Z: '#c8202a', add: ['trousers', 'sleeves', 'vest', 'bunny-hood', 'pocket-watch'], hat: 'bunny-ears', says: 'the White Rabbit from Alice in Wonderland, with his pocket watch', who: ['white rabbit', 'the white rabbit'] },
  'cheshire-cat': { C: '#c84a9a', T: '#c84a9a', U: '#1a1a1a', A: '#6a2a8a', add: ['trousers', 'sleeves', 'tiger-hood', 'hoops', 'grin'], hat: 'cat-ears', says: 'the Cheshire Cat from Alice in Wonderland, with its wide grin', who: ['cheshire cat', 'the cheshire cat'] },
  'mad-hatter': { C: '#3a7a4a', T: '#c8a050', U: '#1a1a1a', A: '#d62a2a', add: ['trousers', 'sleeves', 'bow-tie', 'teacup'], hat: 'hatter-hat', says: 'the Mad Hatter from Alice in Wonderland, in his tall hat with a teacup', who: ['mad hatter', 'the mad hatter', 'hatter', 'mad hatters'] },
  'queen-of-hearts': { C: '#c8202a', add: ['gown', 'sleeves', 'heart-dress', 'ruff', 'heart-sceptre'], hat: 'crown', says: 'the Queen of Hearts from Alice in Wonderland', who: ['queen of hearts', 'the queen of hearts', 'red queen'] },
  hamlet: { C: '#1a1a1a', T: '#1a1a1a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'ruff', 'skull'], says: 'Hamlet, in black with a ruff, holding up a skull', who: ['hamlet', 'prince hamlet', 'yorick'] },
  dorothy: { C: '#4a7ac8', U: '#d01a2a', add: ['knee', 'sleeves', 'gingham', 'bunches', 'basket'], says: 'Dorothy from The Wizard of Oz, in blue gingham with a basket and red shoes', who: ['dorothy', 'dorothy gale', 'wizard of oz'] },
  'tin-man': { C: '#b8c0c8', T: '#b8c0c8', U: '#8a929a', add: ['trousers', 'sleeves', 'tin-suit', 'axe', 'oil-can'], hat: 'funnel', says: 'the Tin Man from The Wizard of Oz, with his axe and oil can', who: ['tin man', 'tin woodman', 'the tin man', 'tin woodsman'] },
  'puss-in-boots': { C: '#e0901a', T: '#e0901a', U: '#5a3418', A: '#f4f4ee', add: ['trousers', 'sleeves', 'boots', 'belt', 'plain-hood', 'whiskers', 'cutlass'], hat: 'puss-hat', says: 'Puss in Boots, the cat of the fairy tale, in boots and a feathered hat, with a sword', who: ['puss in boots', 'puss-in-boots', 'puss'] },
  'peter-pan': { C: '#3a8a3a', T: '#3a8a3a', U: '#5a3418', A: '#d62a2a', add: ['trousers', 'sleeves', 'belt', 'pointed-hem', 'dagger'], hat: 'pan-cap', says: 'Peter Pan, in green with a pointed, feathered cap', who: ['peter pan'] },
  pinocchio: { C: '#f4f4ee', T: '#d62a2a', U: '#5a3418', A: '#2a4ab0', add: ['shorts', 'sleeves', 'straps', 'bow-tie', 'long-nose'], hat: 'alpine', says: 'Pinocchio, the wooden puppet of the story, with his long nose', who: ['pinocchio'] },
  aladdin: { C: '#f4f4ee', T: '#f4f4ee', U: '#c89030', A: '#d8b040', Z: '#2a6a8a', add: ['trousers', 'sleeves', 'vest', 'belt', 'oil-lamp'], hat: 'fez', says: 'Aladdin, of the Thousand and One Nights, in a fez with his lamp', who: ['aladdin'] },
  lifeguard: { C: '#f2c414', T: '#d62a2a', add: ['shorts', 'bare-arms', 'barefoot', 'whistle', 'life-ring'], says: 'a lifeguard at the beach or a pool, with a ring to throw', who: ['lifeguard', 'lifeguards', 'life guard', 'beach lifeguard', 'pool lifeguard'] },
  'snooker-player': { C: '#1a1a1a', T: '#1a1a1a', U: '#1a1a1a', add: ['trousers', 'dress-shirt', 'shirt-sleeves', 'cue'], says: 'a snooker or pool player, with a cue', who: ['snooker player', 'snooker', 'snooker players', 'pool player', 'billiards', 'billiards player'] },
  baseball: { C: '#f4f4ee', T: '#a8acb4', U: '#1a1a1a', A: '#1f3a8a', add: ['trousers', 'sleeves', 'raglan', 'belt', 'baseball-bat', 'mitt'], hat: 'batting-helmet', says: 'a baseball or softball player, with a bat and a glove', who: ['baseball', 'baseball player', 'baseball players', 'batter', 'pitcher', 'softball'] },
  hanbok: { C: '#f6e27a', A: '#c8202a', Z: '#e0408a', add: ['gown', 'sleeves', 'hanbok'], says: 'someone in a hanbok, the traditional dress of Korea', who: ['hanbok', 'korean traditional', 'traditional korean', 'korean dress', 'korean costume', 'korean outfit'] },
  evzone: { C: '#f4f4ee', U: '#d62a2a', A: '#d62a2a', Z: '#1a2a5a', add: ['knee', 'wide-sleeves', 'vest', 'pleats', 'tassel', 'pompoms'], hat: 'farion', says: 'an Evzone, a guard of Greece in a white kilt and a red cap with a tassel', who: ['evzone', 'evzones', 'greek guard', 'greek presidential guard', 'tsolias', 'fustanella'] },
  hippie: { C: '#e8c040', T: '#4a7ac8', U: '#8a5a2a', add: ['trousers', 'sleeves', 'tie-dye', 'fringe-vest', 'peace-sign', 'flares', 'flower-band'], says: 'a hippie, as in the 1960s and 70s, with flowers in the hair', who: ['hippie', 'hippies', 'hippy', 'flower power', 'woodstock', 'flower child'] },
  'mrs-claus': { C: '#d0312d', A: '#f4f4ee', add: ['robe', 'sleeves', 'apron', 'hair-bun', 'specs', 'holly-bun'], says: 'Mrs Claus, the wife of Father Christmas', who: ['mrs claus', 'mrs santa', 'mother christmas', 'mrs santa claus', 'mrs. claus'] },
  'traffic-warden': { C: '#1f2d4a', T: '#1f2d4a', U: '#1a1a1a', A: '#f2d12e', add: ['trousers', 'sleeves', 'stripe', 'parking-meter', 'parking-ticket'], hat: 'warden-cap', says: 'a traffic warden or parking attendant, by a parking meter with a ticket', who: ['traffic warden', 'traffic wardens', 'parking', 'meter maid', 'civil enforcement officer'] },
  cyclist: { C: '#f2c414', T: '#1a1a1a', U: '#f4f4ee', A: '#f4f4ee', Z: '#d62a2a', add: ['shorts', 'bicycle'], hat: 'cycle-helmet', says: 'a cyclist in a helmet and a yellow jersey, with a bicycle', who: ['cyclist', 'cyclists', 'cycling', 'bicycle', 'bike rider', 'bike racer', 'tour de france', 'biking'] },
  'delivery-rider': { C: '#3a3f4a', T: '#2b3a52', U: '#f4f4ee', A: '#12b8a6', Z: '#d62a2a', add: ['trousers', 'sleeves', 'bicycle', 'rack-box'], hat: 'cycle-helmet', says: 'a food delivery rider, on a bicycle with a box of food on the back', who: ['delivery rider', 'delivery riders', 'food delivery', 'courier', 'delivery person', 'takeaway delivery', 'delivery cyclist', 'delivery worker', 'delivery man', 'delivery woman', 'delivery boy', 'delivery girl', 'delivery biker', 'delivery driver', 'bike delivery', 'bicycle delivery', 'pizza delivery'] },
  swimmer: { C: '#1f2d6a', T: '#1f2d6a', A: '#f4f4ee', Z: '#d62a2a', add: ['shorts', 'bare-arms', 'barefoot', 'swim-cap', 'swim-goggles', 'pool-water'], says: 'a swimmer in a cap and goggles, standing in the water', who: ['swimmer', 'swimmers', 'swimming', 'swim team'] },
  'ice-cream-seller': { C: '#f4f4ee', T: '#2b3a52', A: '#f07ab0', add: ['trousers', 'sleeves', 'big-cone', 'ice-cream-cart'], hat: 'paper-hat', says: 'an ice cream seller behind an ice cream cart, holding a cone', who: ['ice cream seller', 'ice cream man', 'ice cream vendor', 'ice cream lady', 'ice cream van', 'ice cream parlour', 'ice cream parlor', 'ice cream server', 'ice cream shop', 'ice cream cart', 'ice cream truck', 'ice cream stand', 'ice cream scooper', 'soda jerk'] },
  'ice-skater': { C: '#7a3ad0', T: '#7a3ad0', A: '#e8d0ff', add: ['sleeves', 'skate-dress', 'skater-pose', 'ice-skates'], says: 'an ice skater or figure skater, on the ice in white skates', who: ['ice skater', 'ice skaters', 'figure skater', 'figure skaters', 'ice skating', 'figure skating'] },
  runner: { C: '#2ab8e0', T: '#1a1a2a', U: '#f2c414', A: '#d62a2a', add: ['shorts', 'bare-arms', 'arms-up', 'foot-up', 'finish-tape'], says: 'a runner winning a race, breaking the finishing tape with both arms up', who: ['runner', 'runners', 'running', 'marathon', 'jogger', 'fun run', 'sprinter', 'race winner', 'race finisher', 'finish line'] },
  matador: { C: '#6a2a8a', T: '#6a2a8a', U: '#1a1a1a', A: '#e8c040', Z: '#f0a0b8', add: ['breeches', 'sleeves', 'suit-of-lights', 'muleta', 'small-bull'], hat: 'montera', says: 'a matador, with a red cape and a small bull beside them', who: ['matador', 'matadors', 'bullfighter', 'bullfighters', 'toreador', 'torero', 'bullfighting'] },
  'chaniya-choli': { C: '#d0246a', Z: '#f28a1a', add: ['gown', 'arms-up', 'garba-skirt', 'dupatta-drape', 'dandiya-sticks', 'tikka'], says: 'somebody dancing garba in a chaniya choli, a full skirt in bright bands, with a stick in each hand', who: ['chaniya choli', 'garba', 'dandiya', 'navratri', 'lehenga', 'ghagra choli', 'gujarati', 'indian dancer', 'indian folk dancer'] },
  'gandhi-cap': { C: '#f4f4ee', T: '#f4f4ee', U: '#7a4a24', A: '#8a5a34', add: ['trousers', 'sleeves', 'kurta-tail', 'nehru-waistcoat', 'india-flag'], hat: 'gandhi-cap', says: 'a white Gandhi cap, a kurta and a brown waistcoat, with a small flag of India: a leader of India\u2019s freedom movement, or Independence Day', who: ['gandhi cap', 'nehru', 'gandhi', 'indian politician', 'indian independence', 'indian freedom fighter', 'freedom fighter', 'indian leader'] },
  'medieval-lady': { C: '#2a7a5a', A: '#e8c040', Z: '#e88ab8', add: ['gown', 'sleeves', 'hanging-sleeves', 'low-belt', 'long-veil'], hat: 'hennin', says: 'a medieval lady or princess, in a tall pointed hat with a veil', who: ['medieval lady', 'medieval princess', 'medieval noblewoman', 'medieval maiden', 'medieval woman', 'noblewoman', 'damsel', 'maid marian', 'guinevere'] },
  'welsh-dress': { C: '#3a2a3a', add: ['gown', 'sleeves', 'red-shawl', 'white-apron', 'frill-bonnet', 'welsh-flag'], hat: 'welsh-hat', says: 'Welsh national dress: a tall black hat, a red shawl and a white apron, with the flag of Wales', who: ['welsh', 'st davids day', 'wales'] },
  'town-crier': { C: '#b01e2a', T: '#1a1a1a', U: '#1a1a1a', A: '#e0b030', add: ['breeches', 'sleeves', 'crier-trim', 'crier-scroll', 'ringing-bell'], hat: 'black-tricorn', says: 'a town crier, with a bell and a scroll to read from', who: ['town crier', 'town criers', 'crier', 'bellman'] },
  florist: { C: '#f4f4ee', T: '#2b3a52', A: '#3a7a4a', add: ['trousers', 'sleeves', 'apron', 'big-bouquet', 'flower-stall'], says: 'a florist or a flower seller, behind buckets of flowers', who: ['florist', 'florists', 'flower seller', 'flower shop', 'flower stall', 'flower vendor', 'flower market'] },
  'flight-attendant': { C: '#c8202a', T: '#c8202a', U: '#1a1a1a', A: '#c8202a', add: ['knee', 'sleeves', 'air-scarf', 'wings-badge', 'small-jet'], hat: 'air-hat', says: 'cabin crew on a plane: a uniform, a hat and a yellow scarf, a white jet in front', who: ['flight attendant', 'flight attendants', 'air hostess', 'stewardess', 'air steward', 'cabin crew', 'cabin attendant'] },
  viking: { C: '#a83a2a', T: '#6a5a44', Z: '#b0a080', add: ['trousers', 'sleeves', 'fur-shoulders', 'axe', 'sail-ship'], hat: 'spangenhelm', says: 'a Viking in a helmet with an axe, a longship with a striped sail and shields in front', who: ['viking', 'vikings', 'norseman', 'norsemen', 'viking warrior', 'shieldmaiden', 'norse'] },
  welder: { C: '#3a5a8a', T: '#3a5a8a', A: '#8a5a30', Z: '#5a6270', gloves: 'A', add: ['trousers', 'sleeves', 'gloves', 'apron', 'weld-pipe'], hat: 'weld-visor', says: 'a welder with the mask tipped up, sparks flying off the steel in front', who: ['welder', 'welders', 'welding', 'metalworker', 'fabricator', 'metal worker'] },
  pope: { C: '#f4f4ee', A: '#f4f4ee', Z: '#e8c040', add: ['robe', 'sleeves', 'papal-cross', 'cross-staff', 'popemobile'], hat: 'mitre', says: 'the Pope, all in white with a gold cross and a tall white hat, in the popemobile', who: ['pope', 'the pope', 'pontiff', 'holy father', 'papal', 'vatican'] },
  maasai: { C: '#d0202a', T: '#d0202a', Z: '#5a1a5a', add: ['robe', 'one-sleeve', 'shuka', 'maasai-beads', 'staff', 'kenya-flag'], says: 'someone Maasai: a red checked shuka, a bead collar and a staff, with the flag of Kenya', who: ['maasai', 'masai', 'shuka'] },
  dirndl: { C: '#1a1a1a', T: '#b01e3a', A: '#f4f4ee', Z: '#f0c8d8', add: ['gown', 'sleeves', 'dirndl', 'plaits', 'big-pretzel'], hat: 'alpine', says: 'a dirndl and an Alpine hat, as worn in Bavaria and at Oktoberfest, with a great salted pretzel', who: ['dirndl', 'dirndls', 'bavarian', 'bavaria', 'oktoberfest', 'tyrolean'] },
  qipao: {
    C: '#d0202e', U: '#e0b030', A: '#f0c040', add: ['robe', 'sleeves', 'qipao-cut', 'mandarin-collar', 'gold-sprays'], says: 'someone in Chinese dress: on a woman or a girl a red and gold qipao, on a man or a boy a red tang suit',
    who: ['qipao', 'cheongsam', 'tang suit', 'tang jacket', 'tangzhuang', 'chinese', 'lunar new year'],
    men: { T: '#1a1a1a', U: '#1a1a1a', A: '#f2c14e', Z: '#f2c14e', add: ['trousers', 'sleeves', 'qipao-flowers', 'mandarin-collar', 'frog-buttons'] }, baby: { add: ['sleeves', 'frog-buttons'] }
  },
  barong: { C: '#f0e6c8', T: '#1a1a24', U: '#1a1a1a', Z: '#c8ac70', add: ['trousers', 'sleeves', 'barong-front', 'philippine-flag'], says: 'someone in a barong, the pale embroidered shirt of the Philippines, with its flag', who: ['barong', 'filipino', 'philippine'] },
  'native-american-dress': {
    C: '#e2cc9e', T: '#e2cc9e', U: '#c8a468', A: '#3f9be0', Z: '#a8895a', add: ['robe', 'sleeves', 'hide-dress', 'two-braids'], says: 'someone Lakota, a people of the Great Plains, in their own dress: on a woman a hide dress with a blue beaded yoke, on a man a hide shirt and leggings with beaded strips',
    who: ['native american', 'lakota', 'sioux', 'plains indian', 'american indian', 'first nations', 'indigenous', 'buckskin', 'powwow', 'pow wow'],
    men: { add: ['trousers', 'sleeves', 'hide-shirt', 'two-braids'] }, baby: { add: ['swaddle'] }
  },
  'folk-dress': { C: '#f8f4ea', Z: '#d0202e', add: ['gown', 'sleeves', 'folk-stitch', 'ribbon-ends'], hat: 'flower-ribbons', says: 'someone in the folk dress of central or eastern Europe: on a woman a flower crown with ribbons, a stitched blouse and a full skirt, on a man an embroidered waistcoat, a white shirt and dark trousers', who: ['folk dress', 'folk costume', 'folk dancer', 'folk', 'traditional festival', 'traditional dress', 'traditional costume'], men: { T: '#2a3148', U: '#1a1a1a', add: ['trousers', 'sleeves', 'folk-waistcoat'], hat: null }, baby: { add: ['sleeves', 'folk-stitch'], hat: null } },
  rabbi: { C: '#24242e', T: '#24242e', U: '#1a1a1a', Z: '#e0b030', add: ['trousers', 'sleeves', 'prayer-shawl', 'grey-beard', 'torah-open'], hat: 'rabbi-hat', says: 'a rabbi in a black hat and a striped prayer shawl, reading from an open Torah scroll', who: ['rabbi', 'rabbis', 'orthodox jewish', 'jewish prayer', 'jewish man', 'tallit', 'torah', 'synagogue'] },
  'security-guard': { C: '#24262e', T: '#24262e', U: '#1a1a1a', add: ['trousers', 'sleeves', 'guard-badge', 'earpiece', 'velvet-rope'], hat: 'guard-cap', says: 'a security guard or a bouncer, in dark glasses, a cap and an earpiece, behind a velvet rope', who: ['security', 'security guard', 'bouncer', 'doorman'] },
  'sparkly-stage-outfit': { C: '#e8b020', T: '#e8b020', A: '#fff0a8', Z: '#e0388a', add: ['knee', 'sleeves', 'glitter', 'mic-stand', 'stage-lights'], says: 'a pop star or a singer in a gold sequin outfit, at a microphone on a stage', who: ['pop star', 'pop singer', 'sequin', 'sequined', 'sparkly', 'singer', 'pop concert', 'stage performer'] },
  gele: { C: '#b8287a', A: '#f08cc0', T: '#1f6a8a', Z: '#f4c840', add: ['gown', 'sleeves', 'ankara', 'nigeria-flag'], hat: 'gele', says: 'someone Yoruba, of Nigeria, dressed for best: on a woman a great folded gele round the head, a blouse and a printed wrapper, on a man an agbada and a cap', who: ['gele', 'iro', 'ankara', 'yoruba', 'nigerian', 'nigeria', 'west african'], men: { C: '#e8ecf4', A: '#c89020', T: '#e8ecf4', U: '#8a5a30', add: ['robe', 'sleeves', 'agbada-stitch', 'nigeria-flag'], hat: 'fila' }, baby: { add: ['sleeves'], hat: null } },
  agbada: { C: '#e8ecf4', A: '#c89020', T: '#e8ecf4', U: '#8a5a30', add: ['robe', 'sleeves', 'agbada-stitch', 'nigeria-flag'], hat: 'fila', says: 'someone Yoruba, of Nigeria, dressed for best: on a man an agbada, a wide robe stitched in gold, and a cap, on a woman a gele and a printed wrapper', who: ['agbada', 'fila', 'yoruba', 'nigerian', 'nigeria', 'west african'], women: { C: '#b8287a', A: '#f08cc0', T: '#1f6a8a', Z: '#f4c840', add: ['gown', 'sleeves', 'ankara', 'nigeria-flag'], hat: 'gele' }, baby: { add: ['sleeves'], hat: null } },
  catrina: { C: '#7a2a9a', A: '#e8a0e0', add: ['gown', 'sleeves', 'catrina-dress', 'skull-face', 'marigolds'], hat: 'catrina-hat', says: 'someone dressed for the Day of the Dead, a face painted as a skull, among marigolds and candles: on a woman La Catrina in a great flowered hat, on a man a Catrín in a black suit and top hat', who: ['catrina', 'la catrina', 'catrin', 'day of the dead', 'dia de los muertos', 'dia de muertos', 'calavera', 'sugar skull'], men: { C: '#24242e', T: '#24242e', U: '#1a1a1a', A: '#f07818', Z: '#24242e', add: ['trousers', 'sleeves', 'catrin-suit', 'skull-face', 'marigolds'], hat: 'top-hat' }, baby: { add: ['sleeves', 'catrina-dress'], hat: null } },
  'marching-band': { C: '#c8202a', T: '#f4f4ee', U: '#1a1a1a', A: '#1f3a8a', add: ['trousers', 'sleeves', 'band-front', 'bass-drum', 'drumsticks'], hat: 'band-shako', says: 'a drummer in a marching band, in a red jacket and a plumed hat, with a bass drum', who: ['marching band', 'marching bands', 'brass band', 'drum major', 'band uniform', 'marching drummer', 'drumline', 'band drummer', 'military band'], baby: { hat: null } },
  galabeya: { C: '#8fb4d8', A: '#5f7f9a', U: '#8a5a30', add: ['robe', 'wide-sleeves', 'galabeya-stripes', 'egypt-flag'], hat: 'white-turban', says: 'someone in a galabeya, the long loose robe of Egypt, with a small flag of Egypt: striped and with a turban on a man, brightly printed on a woman', who: ['galabeya', 'galabiya', 'jellabiya', 'egyptian', 'egypt'], women: { C: '#b0246a', A: '#f0a0c8', add: ['robe', 'wide-sleeves', 'galabeya-yoke', 'egypt-flag'], hat: null }, boy: { hat: null }, baby: { hat: null } },
  'xhosa-dress': { C: '#d8782a', U: '#8a5a30', add: ['gown', 'sleeves', 'xhosa-bands', 'south-africa-flag'], hat: 'xhosa-wrap', says: 'someone Xhosa, of South Africa, in their own dress, with a small flag of South Africa: on a woman ochre cloth banded in black, beads and a headwrap, on a man a white wrap and a cloth over one shoulder, edged in black', who: ['xhosa', 'umbhaco', 'south african', 'south africa'], men: { C: '#f4f0e2', A: '#e0d8c0', add: ['xhosa-knee', 'sleeves', 'xhosa-men', 'south-africa-flag'], hat: null }, girl: { hat: null }, baby: { add: ['sleeves'], hat: null } }
};

/** Whose clothes an outfit's `men` and `women` are: some of what people wear is not the same on both. */
const MEN = ['man', 'boy', 'older-man'], WOMEN = ['woman', 'girl', 'older-woman'];

/** Outfit `wears` as the person `name` wears it: with what it says is different on men and boys, on women and girls (`men`, `women`), or on that one person (`baby`, `boy`). */
function outfitOn(name, wears) {
  const outfit = WEARS[wears] ?? null, theirs = outfit && [MEN.includes(name) && outfit.men, WOMEN.includes(name) && outfit.women, outfit[name]].filter(Boolean);
  return theirs?.length ? Object.assign({}, outfit, ...theirs) : outfit;
}

/** The order parts are put on in: what changes a person's shape first, then what goes over it. */
const PARTS = ['trousers', 'shorts', 'breeches', 'robe', 'gown', 'knee', 'kilt', 'cheer-skirt', 'kusazuri', 'cricket-pads', 'boots', 'barefoot', 'wellies', 'puttees', 'knee-socks', 'greaves', 'leg-stripe', 'shoe-buckles', 'tails', 'striped-legs', 'sleeves', 'one-sleeve', 'wide-sleeves', 'gloves', 'fins', 'hem', 'coat', 'vest', 'stripe', 'stripes', 'seams', 'hoops', 'camo', 'plates', 'quilted', 'stars', 'dots', 'collar', 'sailor-collar', 'kimono-collar', 'pallu', 'drape', 'tie', 'apron', 'straps',
  'big-gloves', 'lapels', 'buttons', 'belt', 'sash', 'cheer-v', 'camera', 'suit-of-lights', 'bag', 'panel', 'patch', 'emblem', 'cross', 'pendant', 'chain', 'bare-arms', 'sode', 'segmenta', 'lames', 'pteruges', 'waistband', 'cricket-v', 'cross-belts', 'sam-browne', 'epaulettes', 'cope', 'gi-collar', 'black-belt', 'open-coat', 'checks', 'hooped', 'badge', 'elf-points', 'pinafore', 'braces', 'pockets', 'binoculars', 'collar-tabs', 'hide', 'motley', 'cuirass', 'yeoman-bands', 'studs', 'mariachi-bow', 'tutu', 'watch-chain', 'pilgrim-collar', 'fleece', 'splashes', 'capelet', 'frogging', 'quiver', 'lion-scales', 'kente-cloth', 'qipao-flowers', 'mandarin-collar', 'sequins', 'frog-buttons', 'rope-belt', 'cowl-down', 'badge-sash', 'silks', 'rucksack', 'top-hoops', 'dragon-robe', 'red-kerchief', 'butcher-apron', 'robot-panel', 'pumpkin-face', 'snowman-buttons', 'icing', 'baubles', 'straw', 'snowflakes', 'frills', 'tiger-stripes', 'ladybird-spots', 'dalmatian-spots', 'cow-patches', 'fleecy', 'tabard-cross', 'pudding-icing', 'gift-ribbon', 'candy-stripes', 'paint-drips', 'dress-shirt', 'shirt-sleeves', 'buttonhole', 'bones', 'bandages', 'mer-tail', 'star-badge', 'lamb', 'trench-belt', 'long-coat', 'up-collar', 'sporran', 'obi', 'fur-trim', 'santa-belt', 'bands', 'cravat', 'bow-tie', 'dog-collar', 'shirt', 'stethoscope', 'scarf', 'ermine', 'pads', 'space-helmet', 'helm', 'hood', 'fur-hood', 'dive-hood', 'hijab', 'ghutra', 'nemes', 'broad-collar', 'galea', 'kabuto', 'hazmat', 'crash-helmet', 'football-helmet',
  'wig', 'short-wig', 'shaved', 'beard', 'eyepatch', 'ear-flaps', 'soot', 'circlet', 'tonsure', 'sweatband', 'headcloth', 'dino-hood', 'mane', 'unicorn-hood', 'bunny-hood', 'shark-hood', 'tiger-hood', 'penguin-hood', 'panda-hood', 'rosy-cheeks', 'mohawk', 'fox-hood', 'frog-hood', 'donkey-hood', 'pig-hood', 'chicken-hood', 'owl-hood', 'mouse-hood', 'giraffe-patches', 'zebra-stripes', 'ghost-sheet', 'spider-legs', 'banana-skin', 'strawberry-seeds', 'alien-hood', 'monkey-hood', 'carrot-ridges', 'pineapple-skin', 'cupcake-case', 'hot-dog', 'avocado', 'fried-egg', 'corn-cob', 'parrot-hood', 'chick-hood', 'burger', 'raccoon-hood', 'skunk-tail', 'squirrel-tail', 'badger-hood', 'walrus-hood', 'dog-hood', 'leopard-spots', 'watermelon', 'pizza', 'popcorn', 'ice-cream', 'clownfish-bands', 'bear-hood', 'devil-tail', 'sunflower', 'cactus-spines', 'toadstool', 'apple-shine', 'dragon-wings', 'eagle-hood', 'caterpillar-segments', 'cake-tiers', 'peacock-fan', 'lobster-claws', 'tree-crown', 'rainbow-bands', 'daisy', 'chips-carton', 'grape-bunch', 'earth-land', 'tie-dye', 'peace-sign', 'fringe', 'mime-stripes', 'guard-stripes', 'grass-skirt', 'lei', 'hanbok', 'white-apron', 'long-veil', 'red-shawl', 'frill-bonnet', 'nehru-waistcoat', 'tikka', 'garba-skirt', 'foot-up', 'arms-up', 'finish-tape', 'skate-dress', 'skater-pose', 'ice-skates', 'low-belt', 'hanging-sleeves', 'dupatta-drape', 'swim-goggles', 'swim-cap', 'whistle', 'holly-bun', 'fringe-vest', 'pompoms', 'specs', 'hair-bun', 'flares', 'flower-band', 'crier-trim', 'raglan', 'ao-dai', 'pleats', 'tassel', 'hedgehog-hood', 'candle-wax', 'snake-hair', 'anubis-hood', 'bull-hood', 'cone-bands', 'plain-hood', 'aubergine-shine', 'heart-dress', 'tin-suit', 'whiskers', 'alice-band', 'gingham', 'bunches', 'pointed-hem', 'kurta-tail', 'grin', 'long-nose', 'dj-kit', 'headset', 'ninja-mask', 'clown-nose', 'red-nose', 'goggles', 'fangs', 'bee-veil', 'corinthian', 'flying-helmet', 'ruff', 'guitar', 'veil', 'mask', 'dive-mask', 'snorkel', 'cape', 'high-collar', 'wings', 'bagpipes', 'scutum', 'bat', 'boxing-gloves', 'crozier', 'musket', 'rifle', 'cutlass', 'duster', 'fish', 'halberd', 'sweep-brush', 'club', 'honeycomb', 'hoplon', 'spear', 'cloak', 'axe', 'cane', 'longbow', 'pickaxe', 'palette', 'magnifier', 'whip', 'seedlings', 'dragon-pole', 'tray', 'broom', 'racket', 'crop', 'baton', 'golf-club', 'cat-tail', 'lollipop', 'pom-poms', 'muleta', 'liberty-torch', 'scythe', 'basket', 'baseball-bat', 'mitt', 'heart-arrow', 'thunderbolt', 'trident', 'heart-sceptre', 'teacup', 'oil-can', 'pocket-watch', 'dagger', 'oil-lamp', 'hourglass', 'union-shield', 'skull', 'roller', 'foil', 'cue', 'big-bouquet', 'flower-stall', 'ringing-bell', 'crier-scroll', 'welsh-flag', 'india-flag', 'small-bull', 'pool-water', 'bicycle', 'rack-box', 'parking-ticket', 'parking-meter', 'dandiya-sticks', 'big-cone', 'ice-cream-cart', 'life-ring', 'morris-bells', 'cleaver', 'sausages', 'smithing', 'watering-can', 'barbell', 'rugby-ball', 'mop', 'electric-guitar', 'violin', 'crook', 'swag-bag', 'suitcase', 'oar', 'hockey-stick', 'basketball', 'music-note', 'ski-poles', 'walking-pole', 'star-wand', 'wand', 'sword-back', 'clown-shoes', 'fairy-wings', 'butterfly-wings', 'dirndl', 'plaits', 'fur-shoulders', 'air-scarf', 'papal-cross', 'shuka', 'maasai-beads', 'staff', 'cross-staff', 'small-jet', 'kenya-flag', 'big-pretzel', 'wings-badge', 'sail-ship', 'weld-pipe', 'popemobile', 'prayer-shawl', 'grey-beard', 'torah-open', 'glitter', 'stage-lights', 'qipao-cut', 'hide-dress', 'hide-shirt', 'two-braids', 'swaddle', 'gold-sprays', 'folk-stitch', 'earpiece', 'guard-badge', 'velvet-rope', 'barong-front', 'philippine-flag', 'ribbon-ends', 'mic-stand', 'xhosa-knee', 'ankara', 'agbada-stitch', 'catrin-suit', 'catrina-dress', 'skull-face', 'band-front', 'galabeya-yoke', 'galabeya-stripes', 'xhosa-men', 'xhosa-bands', 'marigolds', 'bass-drum', 'drumsticks', 'nigeria-flag', 'egypt-flag', 'south-africa-flag', 'folk-waistcoat'];

/** The columns of `row` holding any of `letters`: [first, last], or null. */
function span(row, letters) {
  let first = -1, last = -1;
  [...row].forEach((ch, i) => { if (letters.includes(ch)) { if (first < 0) first = i; last = i; } });
  return first < 0 ? null : [first, last];
}

/** The runs of `row` holding any of `letters`, left to right: [[first, last], ...]. */
function runs(row, letters) {
  const found = [];
  [...row].forEach((ch, j) => {
    if (!letters.includes(ch)) return;
    if (found.length && found.at(-1)[1] === j - 1) found.at(-1)[1] = j;
    else found.push([j, j]);
  });
  return found;
}

/** The numbers from `a` up to, but not including, `b`. */
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k);

/**
 * Where a person's head, face, top, arms, hands, bare legs and shoes are, from their rows
 * (arrays of letters, `pad` columns and rows of room added round them).
 */
function bodyOf(rows) {
  const width = rows[0].length, mid = (width - 1) / 2;
  const top = rows.findIndex((r) => r.some((ch) => ch !== '.'));
  const torso = range(0, rows.length).filter((i) => rows[i].includes('C'));
  const firstTop = torso[0], lastTop = torso.at(-1);
  const shoes = rows.findIndex((r) => r.includes('U'));
  const end = shoes < 0 ? rows.findLastIndex((r) => r.some((ch) => ch !== '.')) : shoes;
  const lastT = rows.findLastIndex((r) => r.includes('T'));
  const clothed = Math.max(lastTop, lastT);   // bare legs are under the last row of clothes
  const arms = [], legs = [];
  for (const i of range(firstTop, end)) rows[i].forEach((ch, j) => { if (ch === 'S') (i <= clothed ? arms : legs).push([i, j]); });
  const hands = arms.filter(([i, j]) => !arms.some(([i2, j2]) => i2 > i && (j2 < mid) === (j < mid)));
  // the face: skin, eyes and mouth (or an outline's head) above the top
  const head = range(top, firstTop), faceLetters = head.some((i) => rows[i].includes('S')) ? 'SkR' : 'F';
  // an outline has eyes only beside a real person, or as anybody at all (EYED, FACED)
  const eyes = faceLetters === 'F' ? head.find((i) => /Fk+F/.test(rows[i].join(''))) : undefined, plain = eyes !== undefined;
  const eyeRow = faceLetters === 'F' ? eyes ?? head[Math.floor(head.length / 2)] : head.find((i) => rows[i].includes('k') && rows[i].includes('S'));
  const [faceL, faceR] = span(rows[eyeRow], faceLetters);
  const mouthRow = head.find((i) => rows[i].includes('R')) ?? Math.min(eyeRow + 2, firstTop - 1);
  // the waist: as wide as the top of the legs or skirt under it, without the sleeves either side
  const waist = span(rows[lastTop + 1] ?? [], 'T') ?? span(rows[firstTop], 'C');
  return { rows, width, mid, top, torso, firstTop, lastTop, shoes, end, lower: range(lastTop + 1, end), arms, hands, legs, head, faceLetters, plain, eyeRow, faceL, faceR, mouthRow, waist };
}

/** True for hair under the eyes with skin both sides of it, in its row: a moustache, which stays a person's own. */
function moustache(b, i, j) {
  const skin = span(b.rows[i], 'S');
  return b.rows[i][j] === 'H' && i > b.eyeRow && skin !== null && j > skin[0] && j < skin[1];
}

/** Sets row `i`, column `j` of `b` to `ch`, if it is in the rows and `only` (letters it may cover) allows. */
function put(b, i, j, ch, only = null) {
  const now = b.rows[i]?.[j];
  if (now === undefined || (only !== null && !only.includes(now))) return;
  b.rows[i][j] = ch;
}

/** Draws `lines` (rows of letters, '.' see-through) with their top left at row `i`, column `j`, over the letters `only` allows. */
function stamp(b, i, j, lines, only = null) {
  lines.forEach((line, r) => [...line].forEach((ch, c) => { if (ch !== '.') put(b, i + r, j + c, ch, only); }));
}

/** Fringe along `cells` ([row, column]) of a hide garment: every other one a shadow. */
function fringed(b, cells) {
  for (const [i, j] of cells) if ((i + j) % 2) put(b, i, j, 'Z', 'C');
}

/** Something big standing in front of the legs, `high` before a grown-up and `low` before a child; a baby is too small for it. */
function before(b, high, low) {
  const lines = b.lower.length >= 6 ? high : b.lower.length >= 3 ? low : null;
  if (lines) stamp(b, b.end - lines.length + 1, Math.floor((b.width - lines[0].length) / 2), lines);
}

/**
 * A helmet or a hood all round the head, the face showing through it: `shell` its letter, `rim`
 * its outline's, `glass` what is round the face in it (or the shell), `window` the face or
 * just the eyes. Hair under it is hidden.
 */
function enclose(b, { shell, rim = null, glass = null, window = 'face', hair = false }) {
  const { rows, top, firstTop, faceL, faceR, eyeRow, mouthRow, faceLetters, plain } = b;
  const edge = rim ? 1 : 0, r0 = top - 1 - edge, r1 = firstTop - 1, c0 = faceL - 1 - edge, c1 = faceR + 1 + edge;
  const w0 = window === 'eyes' ? eyeRow : eyeRow - 1, w1 = { eyes: eyeRow, face: mouthRow, chin: mouthRow + 1 }[window];
  // what shows through: skin, eyes and mouth, and a moustache under the eyes
  // (an outline with eyes shows its plain head so too)
  const shows = (i, j) => i >= w0 && i <= w1 && j >= faceL && j <= faceR && (faceLetters !== 'F' ? 'SkR'.includes(rows[i][j]) || moustache(b, i, j) : plain && 'FkR'.includes(rows[i][j]));
  const inside = (i, j) => {
    if (i < r0 || i > r1 || j < c0 || j > c1) return false;
    const fromSide = Math.min(j - c0, c1 - j), fromTop = i - r0;
    return !(fromTop === 0 && fromSide < 2) && !(fromTop === 1 && fromSide < 1);
  };
  if (!hair) for (const i of range(0, rows.length)) for (const j of range(0, b.width)) if (rows[i][j] === 'H' && !shows(i, j)) rows[i][j] = i >= firstTop ? 'C' : '.';
  for (const i of range(r0, r1 + 1)) {
    for (const j of range(c0, c1 + 1)) {
      if (!inside(i, j) || shows(i, j) || (hair && rows[i][j] === 'H')) continue;
      const face = i >= w0 && i <= w1 && j >= faceL && j <= faceR;
      const outer = rim && (!inside(i - 1, j) || !inside(i, j - 1) || !inside(i, j + 1));
      // an outline with no eyes has no face to show: what it wears shows a dark opening where its face would be, unless it has glass
      rows[i][j] = outer ? rim : face ? (glass ?? (faceLetters === 'F' ? 'k' : shell)) : shell;
    }
  }
}

/** A long garment from the waist down: `spread` columns wider each side at the hem, down to the shoes or (`floor`) over them, or to the knee. */
function skirt(b, { spread = 0, floor = false, knee = false, shorts = false, leg = 'S' } = {}) {
  const { rows, lower, lastTop, legs, shoes, mid } = b, outline = b.faceLetters === 'F';
  if (outline && (knee || shorts)) return;   // an outline has no skin to show: its legs stay as they are
  const [l, r] = span(rows[lastTop], 'C');
  const firstLeg = legs.length ? legs[0][0] : Infinity;
  // bare legs, or the legs of trousers, shown under a knee-length one: two wide, or as wide as they are
  const legRuns = (legs.length ? runs(rows[firstLeg], 'S') : runs(rows[lower.at(-1)] ?? [], 'T').map(([a, z]) => (z - a >= 2 ? (a < mid ? [a + 1, z] : [a, z - 1]) : [a, z])));
  for (const i of lower) for (const j of range(0, b.width)) if (rows[i][j] === 'T' || (rows[i][j] === 'S' && i >= firstLeg) || (outline && rows[i][j] === 'k')) rows[i][j] = '.';
  const hemRows = floor && shoes >= 0 ? [...lower, shoes] : lower, long = knee || shorts ? Math.ceil(lower.length / 2) : hemRows.length;
  hemRows.forEach((i, k) => {
    if (k >= long) { for (const [a, z] of legRuns) for (const j of range(a, z + 1)) put(b, i, j, leg, '.'); return; }
    if (shorts) {
      // shorts: the hips, then a leg each, a column wider than the leg under it
      const wide = legRuns.map(([a, z]) => [a < mid ? a - 1 : a, a < mid ? z : z + 1]);
      for (const [a, z] of k === 0 ? [[wide[0][0], wide.at(-1)[1]]] : wide) for (const j of range(a, z + 1)) put(b, i, j, 'T', '.');
      return;
    }
    const out = Math.round((spread * (k + 1)) / long);
    for (const j of range(l - out, r + out + 1)) put(b, i, j, 'C', '.U');
  });
  // an outline's garment is outlined too, as the rest of it is
  if (outline) {
    const edge = hemRows.flatMap((i) => range(0, b.width).filter((j) => rows[i][j] === '.' && [rows[i][j - 1], rows[i][j + 1], rows[i - 1]?.[j]].includes('C')).map((j) => [i, j]));
    for (const [i, j] of edge) rows[i][j] = 'k';
  }
}

/** What each part does to a person (`b`, from bodyOf) wearing outfit `o`. */
const PART = {
  // two legs of trousers to the shoes, over bare legs or a skirt
  trousers(b) {
    const { rows, legs, lower, mid } = b;
    if (!legs.length) return;
    const firstLeg = legs[0][0];
    const spans = runs(rows[firstLeg], 'S').map(([l, r]) => (r - l >= 2 ? [l, r] : l < mid ? [l - 1, r] : [l, r + 1]));
    for (const i of lower) for (const j of range(0, b.width)) if (rows[i][j] === 'T' || (rows[i][j] === 'S' && i >= firstLeg)) rows[i][j] = '.';
    const hips = Math.min(2, lower.length - 1);
    lower.forEach((i, k) => {
      for (const [l, r] of k < hips ? [[spans[0][0], spans.at(-1)[1]]] : spans) for (const j of range(l, r + 1)) put(b, i, j, 'T', '.');
    });
  },
  robe: (b) => skirt(b, { spread: 1 }),
  gown: (b) => skirt(b, { spread: 3, floor: true }),
  knee: (b) => skirt(b, { spread: 1, knee: true }),
  sleeves(b) { for (const [i, j] of b.arms) if (!b.hands.some(([hi, hj]) => hi === i && hj === j)) put(b, i, j, 'C'); },
  shorts: (b) => skirt(b, { shorts: true }),
  breeches: (b) => skirt(b, { shorts: true, leg: 'w' }),
  gloves(b, o) { for (const [i, j] of b.hands) put(b, i, j, o.gloves ?? 'A'); },
  // a goalkeeper's: the hand, the cuff above it and a thumb out to the side
  'big-gloves'(b, o) { for (const [i, j] of b.hands) { const out = j < b.mid ? -1 : 1; put(b, i, j, o.gloves); put(b, i - 1, j, o.gloves); put(b, i, j + out, o.gloves, '.'); put(b, i - 1, j + out, o.gloves, '.'); } },
  lapels(b) { const mid = Math.round(b.mid), [, i1] = b.torso; put(b, i1, mid - 1, 'w', 'C'); put(b, i1, mid + 1, 'w', 'C'); },
  coat(b) { for (const i of b.rows.map((r, i) => (r.includes('T') ? i : -1)).filter((i) => i >= 0).slice(0, 3)) b.rows[i] = b.rows[i].map((ch) => (ch === 'T' ? 'C' : ch)); },
  // a band across the middle of the top: low on a grown-up, on the last row of a child's short top
  stripe(b) { const { torso } = b; for (const i of torso.slice(Math.min(3, torso.length - 1), Math.min(3, torso.length - 1) + 2)) b.rows[i] = b.rows[i].map((ch) => (ch === 'C' ? 'A' : ch)); },
  stripes(b) { for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ((j - Math.round(b.mid)) % 2 !== 0) put(b, i, j, 'A', 'C'); },
  hoops(b) { for (const i of [...b.torso, ...b.lower]) if ((i - b.firstTop) % 2 === 1) for (const j of range(0, b.width)) put(b, i, j, 'A', 'CT'); },
  camo(b) {
    const tile = ['AA..Z.', '.A.ZZ.', '..Z..A', 'Z...AA', 'ZZ.A..', '.Z.A..'];
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) { const ch = tile[i % 6][j % 6]; if (ch !== '.') put(b, i, j, ch, 'CT'); }
  },
  quilted(b) { for (const i of [...b.torso, ...b.lower]) if ((i - b.firstTop) % 2 === 1) for (const j of range(0, b.width)) put(b, i, j, 'Z', 'C'); },
  stars(b) { for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ((i * 5 + j * 3) % 11 === 0) put(b, i, j, 'A', 'C'); },
  dots(b) { for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ((i + j) % 2 === 0 && i % 2 === 1) put(b, i, j, 'Z', 'C'); },
  plates(b) { for (const i of [...b.torso, ...b.lower]) if ((i - b.firstTop) % 3 === 2) for (const j of range(0, b.width)) put(b, i, j, 'A', 'CT'); },
  collar(b) { const { firstTop: i, mid } = b; for (const j of [mid - 1, mid, mid + 1]) put(b, i, Math.round(j), 'A'); },
  tie(b) { const { firstTop: i, torso } = b, mid = Math.round(b.mid); put(b, i, mid - 1, 'w'); put(b, i, mid + 1, 'w'); for (const t of torso.slice(0, 4)) put(b, t, mid, 'A'); },
  apron(b) { bib(b, 'apron'); },
  straps(b) { bib(b, 'straps'); },
  buttons(b, o) { const mid = Math.round(b.mid), gold = o.Z ? 'Z' : 'A'; for (const k of [1, 3, 5]) if (k < b.torso.length - 1) { put(b, b.torso[k], mid - 1, gold, 'C'); put(b, b.torso[k], mid + 1, gold, 'C'); } },
  belt(b) { for (const j of range(0, b.width)) put(b, b.lastTop, j, 'A', 'C'); },
  sash(b) { const [l] = span(b.rows[b.firstTop], 'C'); b.torso.forEach((i, k) => { put(b, i, l + k + 1, 'A', 'C'); put(b, i, l + k + 2, 'A', 'C'); }); },
  panel(b) { const mid = Math.round(b.mid), i = b.torso[2] ?? b.lastTop; put(b, i, mid - 1, 'A', 'C'); put(b, i, mid, 'Z', 'C'); put(b, i, mid + 1, 'e', 'C'); },
  patch(b) { const mid = Math.round(b.mid); for (const i of b.torso.slice(1, 3)) for (const j of [mid + 1, mid + 2]) put(b, i, j, 'w', 'C'); },
  bag(b) { const [, r] = span(b.rows[b.lastTop], 'C'); for (const i of [b.lastTop - 1, b.lastTop, b.lastTop + 1]) for (const j of [r - 1, r, r + 1]) put(b, i, j, 'Z', 'CTS.'); },
  cross(b) { const mid = Math.round(b.mid), [i0, i1, i2] = b.torso; put(b, i0, mid, 'Z', 'C'); for (const j of [mid - 1, mid, mid + 1]) put(b, i1, j, 'Z', 'C'); put(b, i2, mid, 'Z', 'C'); },
  pendant(b) { const mid = Math.round(b.mid), [, , i2, i3, i4, i5] = b.torso; for (const i of [i2, i3, i4, i5]) put(b, i, mid, 'Z', 'C'); put(b, i3, mid - 1, 'Z', 'C'); put(b, i3, mid + 1, 'Z', 'C'); },
  shirt(b) { const mid = Math.round(b.mid), [i0, i1] = b.torso; put(b, i0, mid, 'A', 'C'); put(b, i1, mid, 'A', 'C'); },
  stethoscope(b) {
    const mid = Math.round(b.mid), [i0, i1, i2, i3] = b.torso;
    for (const i of [i0, i1, i2]) put(b, i, mid - 2, 'k', 'C');
    put(b, i0, mid + 2, 'k', 'C'); put(b, i1, mid + 2, 'k', 'C');
    put(b, i3, mid - 2, 'e', 'C'); put(b, i3, mid - 1, 'e', 'C');
  },
  scarf(b) {
    const mid = Math.round(b.mid), [i0, i1, i2] = b.torso;
    for (const j of range(0, b.width)) put(b, i0, j, 'A', 'CZ');
    put(b, i1, mid - 2, 'A'); put(b, i2, mid - 2, 'A');
  },
  emblem(b) { const mid = Math.round(b.mid), [, i1, i2, i3] = b.torso; put(b, i1, mid, 'Z', 'C'); for (const j of [mid - 1, mid, mid + 1]) put(b, i2, j, 'Z', 'C'); put(b, i3, mid, 'Z', 'C'); },
  bands(b) { const mid = Math.round(b.mid), [i0, i1, i2] = b.torso; for (const j of [mid - 1, mid, mid + 1]) put(b, i0, j, 'A'); put(b, i1, mid, 'A'); put(b, i2, mid, 'A'); },
  'dog-collar'(b) { put(b, b.firstTop - 1, Math.round(b.mid), 'A', 'S'); put(b, b.firstTop, Math.round(b.mid), 'A'); },
  cravat(b) { const mid = Math.round(b.mid), [i0, i1] = b.torso; for (const j of [mid - 1, mid, mid + 1]) put(b, i0, j, 'A'); put(b, i1, mid, 'A'); },
  ermine(b) {
    const mid = Math.round(b.mid);
    for (const j of range(0, b.width)) put(b, b.firstTop, j, 'A', 'C');
    [...b.torso, ...b.lower].forEach((i, k) => put(b, i, mid, k % 3 === 1 ? 'k' : 'A', 'C'));
    const hem = b.lower.at(-1);
    if (hem !== undefined) for (const j of range(0, b.width)) put(b, hem, j, j % 3 === 1 ? 'k' : 'A', 'C');
  },
  pads(b) { for (const i of b.torso.slice(0, 2)) { const [l, r] = span(b.rows[i], 'C'); put(b, i, l - 1, 'C', '.'); put(b, i, r + 1, 'C', '.'); } },
  'space-helmet': (b) => enclose(b, { shell: 'w', rim: 'e', glass: 'B' }),
  helm(b) {
    enclose(b, { shell: 'C', rim: 'A', window: 'face' });
    for (const i of [b.eyeRow - 1, b.eyeRow, b.eyeRow + 1]) put(b, i, Math.round(b.mid), 'A');
  },
  hood: (b) => enclose(b, { shell: 'C', window: 'chin' }),
  // a hood whose fur lining rings the face: the hood's own pixels next to the face
  'fur-hood'(b) {
    const { rows } = b, face = (i, j) => 'SkR'.includes(rows[i]?.[j] ?? '.') && i < b.firstTop;
    enclose(b, { shell: 'C', window: 'chin' });
    const fur = [];
    for (const i of range(b.top - 1, b.firstTop)) for (const j of range(0, b.width)) {
      if (rows[i][j] === 'C' && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].some(([di, dj]) => face(i + di, j + dj))) fur.push([i, j]);
    }
    for (const [i, j] of fur) rows[i][j] = 'c';
  },
  hazmat: (b) => enclose(b, { shell: 'C', rim: 'k', glass: 'e', window: 'face' }),
  'crash-helmet'(b) {
    enclose(b, { shell: 'A', rim: 'k', glass: 'k', window: 'eyes' });
    for (const i of range(b.top - 1, b.eyeRow - 1)) put(b, i, Math.round(b.mid), 'C', 'A');
  },
  'football-helmet'(b) {
    const mid = Math.round(b.mid);
    enclose(b, { shell: 'C', rim: 'k', window: 'face' });
    // a stripe over the top, and a guard of bars over the mouth
    for (const i of range(b.top - 1, b.eyeRow - 1)) put(b, i, mid, 'w', 'C');
    for (const j of range(b.faceL, b.faceR + 1)) put(b, b.mouthRow, j, 'A');
    put(b, b.mouthRow - 1, mid, 'A');
  },
  veil(b) {
    if (b.faceLetters === 'F') return;   // round an outline's pale head, it is only a fringe of black and white
    for (const i of range(b.top, b.firstTop + 4)) {
      const [l, r] = span(b.rows[i], 'SkRHCFwXx');   // X and x: what somebody has on their head already (site/js/looks.js)
      put(b, i, l - 1, 'w', '.'); put(b, i, r + 1, 'w', '.');
    }
  },
  wig(b) {
    const { rows, top, firstTop, eyeRow, mouthRow, faceL, faceR } = b;
    for (const i of range(top, firstTop + 1)) for (const j of range(0, b.width)) {
      if (rows[i][j] === 'H' && !moustache(b, i, j)) rows[i][j] = 'w';
      if (i < eyeRow && (rows[i][j] === 'S' || rows[i][j] === 'F')) rows[i][j] = 'w';
    }
    for (const i of range(eyeRow - 1, mouthRow + 2)) for (const j of [faceL - 1, faceR + 1]) put(b, i, j, (i - eyeRow) % 2 === 0 ? 'e' : 'w', '.HS');
  },
  // a barrister's wig: white over the top of the head, with a grey roll at each side
  'short-wig'(b) {
    const { rows, top, eyeRow, faceL, faceR } = b;
    for (const i of range(top, eyeRow)) for (const j of range(0, b.width)) if ('HSF'.includes(rows[i][j]) && !moustache(b, i, j)) rows[i][j] = 'w';
    for (const i of [eyeRow - 1, eyeRow]) for (const j of [faceL - 1, faceR + 1]) put(b, i, j, i === eyeRow ? 'e' : 'w', '.H');
  },
  mask(b) { const { rows, eyeRow, faceL, faceR } = b; for (const j of range(faceL, faceR + 1)) rows[eyeRow][j] = rows[eyeRow][j] === 'k' ? 'w' : 'k'; },
  // a waistcoat over the body, open down the middle at the neck: the sleeves stay the top's own
  vest(b) {
    const mid = Math.round(b.mid), [l, r] = span(b.rows[b.lastTop], 'C');
    b.torso.forEach((i, k) => { for (const j of range(l, r + 1)) if (Math.abs(j - mid) > (k < 3 ? 1 : 0)) put(b, i, j, 'Z', 'C'); });
  },
  // a sailor's collar: a white-edged V from the shoulders, and the knot of a scarf where it meets
  'sailor-collar'(b) {
    const mid = Math.round(b.mid), [i0, i1, i2, i3] = b.torso;
    // the neck shows in the V: an outline's in the colour of its head, as it has no skin
    for (const j of range(0, b.width)) put(b, i0, j, Math.abs(j - mid) <= 1 ? (b.faceLetters === 'F' ? 'F' : 'S') : 'A', 'C');
    put(b, i1, mid - 1, 'A', 'C'); put(b, i1, mid + 1, 'A', 'C'); put(b, i1, mid, 'Z', 'C');
    put(b, i2, mid, 'Z', 'C'); put(b, i3, mid - 1, 'Z', 'C'); put(b, i3, mid + 1, 'Z', 'C');
  },
  // a white shirt front and a bow tie at the collar, its two wings either side of the knot
  'bow-tie'(b) {
    const mid = Math.round(b.mid), [i0, i1, i2, i3] = b.torso;
    for (const i of [i1, i2, i3]) put(b, i, mid, 'w', 'C');
    for (const j of [mid - 2, mid - 1, mid + 1, mid + 2]) put(b, i0, j, 'A', 'C');
    put(b, i0, mid, 'R', 'C'); put(b, i1, mid - 2, 'A', 'C'); put(b, i1, mid + 2, 'A', 'C');
  },
  // a chain of office: a collar of links over the shoulders, down each side, and an enamelled badge hung in the middle
  chain(b) {
    const { torso } = b, mid = Math.round(b.mid), [l] = span(b.rows[torso[1] ?? torso[0]], 'C'), out = mid - l - 1, [a, z] = span(b.rows[torso[0]], 'C');
    for (const j of range(a, z + 1)) if (Math.abs(j - mid) > 1) put(b, torso[0], j, j % 2 ? 'Z' : 'N', 'C');
    const sides = [out, out - 1, out - 2].slice(0, Math.max(1, torso.length - 4)).filter((o) => o > 0).map((o, k) => [torso[k + 1], o]);
    for (const [i, o] of sides) { put(b, i, mid - o, 'Z', 'Cw'); put(b, i, mid + o, 'Z', 'Cw'); }
    const at = torso[sides.length + 1];
    for (const i of [at, at + 1, at + 2]) for (const j of [mid - 1, mid, mid + 1]) put(b, i, j, 'Z');
    put(b, at + 1, mid, 'r');
  },
  // a border along the hem of a long garment
  hem(b) { const i = b.lower.at(-1); if (i !== undefined) for (const j of range(0, b.width)) put(b, i, j, 'A', 'C'); },
  // a sari's pallu: from the waist on one side up across the chest to the other shoulder, over a blouse, its edge bordered
  pallu(b) {
    const { torso } = b, [l, r] = span(b.rows[b.lastTop], 'C'), n = torso.length;
    for (const i of torso) for (const j of range(0, b.width)) put(b, i, j, 'Z', 'C');
    torso.forEach((i, k) => {
      const c = Math.round(r - ((r - l) * k) / Math.max(1, n - 1));
      for (const j of [c - 1, c, c + 1]) put(b, i, j, 'C', 'Z');
      put(b, i, c - 2, 'A', 'Z');
    });
    // over the shoulder and down the arm on that side
    const shoulder = b.arms.filter(([, j]) => j > b.mid);
    for (const [i, j] of shoulder) if (!b.hands.some(([hi, hj]) => hi === i && hj === j)) put(b, i, j, 'C');
  },
  // a kimono's sleeves: down over the arms, and hanging wide under them
  'wide-sleeves'(b) {
    for (const [i, j] of b.arms) if (!b.hands.some(([hi, hj]) => hi === i && hj === j)) put(b, i, j, 'C');
    for (const [i, j] of b.hands) { const out = j < b.mid ? -1 : 1; put(b, i - 1, j + out, 'C', '.'); put(b, i, j + out, 'C', '.'); }
  },
  // a kimono's collar: white lines from each shoulder, crossed left over right at the chest
  'kimono-collar'(b) {
    const mid = Math.round(b.mid), [i0, i1, i2, i3] = b.torso;
    put(b, i0, mid - 2, 'Z', 'C'); put(b, i0, mid + 2, 'Z', 'C');
    put(b, i1, mid - 1, 'Z', 'C'); put(b, i1, mid + 1, 'Z', 'C');
    put(b, i2, mid, 'Z', 'C'); put(b, i3, mid - 1, 'Z', 'C');
    for (const j of [mid - 1, mid, mid + 1]) put(b, i0, j, b.faceLetters === 'F' ? 'F' : 'S', 'C');
    put(b, i1, mid, b.faceLetters === 'F' ? 'F' : 'S', 'C');
  },
  // a wide sash round the waist, two rows deep
  obi(b) { const [l, r] = b.waist; for (const i of b.torso.slice(b.torso.length >= 5 ? -2 : -1)) for (const j of range(l, r + 1)) put(b, i, j, 'A', 'C'); },
  // a headscarf round the face, over the hair and the neck, and down onto the shoulders
  hijab(b) {
    enclose(b, { shell: 'A', window: 'face' });
    const mid = Math.round(b.mid);
    for (const i of range(b.mouthRow + 1, b.firstTop)) for (const j of range(0, b.width)) put(b, i, j, 'A', 'SH');
    const [l, r] = span(b.rows[b.firstTop], 'C');
    for (const j of range(l, r + 1)) put(b, b.firstTop, j, 'A', 'C');
    put(b, b.firstTop + 1, mid, 'A', 'C');
  },
  // a Gulf headscarf: a checked cloth over the head and down beside the face to the shoulders, held by a black cord
  ghutra(b) {
    enclose(b, { shell: 'A', window: 'chin' });
    const { rows, top, firstTop, faceL, faceR } = b;
    for (const i of range(top - 1, firstTop + 2)) for (const j of range(0, b.width)) if (rows[i][j] === 'A' && (i + j) % 2 === 0) rows[i][j] = 'Z';
    for (const i of range(b.eyeRow, firstTop + 2)) { put(b, i, faceL - 1, (i + faceL) % 2 ? 'A' : 'Z', '.SHC'); put(b, i, faceR + 1, (i + faceR) % 2 ? 'A' : 'Z', '.SHC'); }
    const [l, r] = span(rows[top], 'AZ') ?? [faceL, faceR];
    for (const j of range(l, r + 1)) put(b, top, j, 'k');
  },
  // white fur down the front of a coat, along its hem and round the cuffs
  'fur-trim'(b) {
    // the coat ends where the legs part: any of it below that is trousers again
    const mid = Math.round(b.mid), coat = b.rows.map((r, i) => (r.includes('C') ? i : -1)).filter((i) => i >= b.firstTop);
    const hem = coat.findLast((i) => runs(b.rows[i], 'C').length === 1 || i <= b.lastTop) ?? b.lastTop;
    for (const i of coat.filter((i) => i > hem)) for (const j of range(0, b.width)) put(b, i, j, 'T', 'C');
    for (const i of coat.filter((i) => i <= hem)) put(b, i, mid, 'A', 'C');
    for (const j of range(0, b.width)) put(b, hem, j, 'A', 'C');
    for (const [i, j] of b.hands) put(b, i - 1, j, 'A', 'C');
  },
  // a black belt round the waist with a gold buckle
  'santa-belt'(b) {
    const mid = Math.round(b.mid), i = b.lastTop, [l, r] = b.waist;
    for (const j of range(l, r + 1)) put(b, i, j, 'Z', 'CA');
    for (const j of [mid - 1, mid, mid + 1]) put(b, i, j, 'y');
  },
  // a long white beard: over the cheeks, the mouth and the chin, and down onto the chest
  beard(b) {
    if (b.faceLetters === 'F') return;
    const { rows, eyeRow, faceL, faceR, firstTop } = b, mid = Math.round(b.mid);
    for (const i of range(eyeRow + 1, firstTop)) for (const j of range(0, b.width)) {
      const face = 'SR'.includes(rows[i][j]) || (rows[i][j] === 'H' && j >= faceL && j <= faceR) || (rows[i][j] === '.' && i > eyeRow + 1 && j > faceL && j < faceR);
      if (i === eyeRow + 1 ? (j === faceL || j === faceR) && face : face) put(b, i, j, 'w');
    }
    for (const [k, i] of b.torso.slice(0, 2).entries()) for (const j of range(mid - 2 + k, mid + 3 - k)) put(b, i, j, 'w');
  },
  // a robe over one shoulder only: a sleeve down the left arm, the right arm bare
  'one-sleeve'(b) { for (const [i, j] of b.arms) if (j > b.mid && !b.hands.some(([hi, hj]) => hi === i && hj === j)) put(b, i, j, 'C'); },
  // a robe's fold, from the shoulder it covers across the chest to the other side
  drape(b) {
    const { torso } = b, [l, r] = span(b.rows[b.lastTop], 'C'), n = torso.length;
    torso.forEach((i, k) => put(b, i, Math.round(r - ((r - l) * k) / Math.max(1, n - 1)), 'A', 'C'));
    // the bare shoulder: skin where the robe leaves it
    put(b, torso[0], l, b.faceLetters === 'F' ? 'C' : 'S', 'C'); put(b, torso[1], l, b.faceLetters === 'F' ? 'C' : 'S', 'C');
  },
  // a head shaved: the scalp is skin and the rest of the hair is gone
  shaved(b) {
    const { rows, eyeRow, faceL, faceR, top } = b;
    for (const i of range(0, rows.length)) for (const j of range(0, b.width)) {
      if (rows[i][j] !== 'H' || moustache(b, i, j)) continue;
      rows[i][j] = i >= top && i < eyeRow && j >= faceL && j <= faceR ? 'S' : i >= b.firstTop ? 'C' : '.';
    }
  },
  // a kilt: tartan to the knee, its checks in the second colour, white socks below it
  kilt(b) {
    skirt(b, { knee: true, leg: 'w' });
    const { rows, lower } = b;
    for (const [k, i] of lower.entries()) for (const j of range(0, b.width)) {
      if (rows[i][j] !== 'C' && !(b.faceLetters === 'F' && rows[i][j] === 'T')) continue;
      rows[i][j] = (j % 3 === 1) || (k % 3 === 1) ? 'Z' : 'T';
    }
  },
  // a sporran: a leather pouch hung at the front of a kilt, two white tassels under it
  sporran(b) {
    const mid = Math.round(b.mid), i = b.lastTop + 1;
    for (const j of [mid - 1, mid, mid + 1]) put(b, i, j, 'N');
    put(b, i + 1, mid, 'N'); put(b, i + 1, mid - 1, 'w'); put(b, i + 1, mid + 1, 'w');
  },
  // bagpipes under the left arm: a tartan bag, and three drones, a column apart, up over the shoulder with white tops
  bagpipes(b) {
    const { torso } = b, [, r] = span(b.rows[torso[2]], 'C'), t = torso[0];
    for (const [k, i] of [torso[1], torso[2], torso[3]].entries()) for (const j of [r - 2, r - 1, r]) put(b, i, j, (k + j) % 3 === 0 ? 'Z' : 'T');
    [[r - 2, t - 4], [r, t - 3], [r + 2, t - 2]].forEach(([j, from]) => {
      for (const i of range(from, torso[1])) put(b, i, j, i === from ? 'w' : 'N', '.CH');
    });
  },
  // a Roman soldier's armour: iron bands round the body, a dark line between each
  segmenta(b) { for (const [k, i] of b.torso.entries()) for (const j of range(0, b.width)) if (b.rows[i][j] === 'C' && Math.abs(j - b.mid) < span(b.rows[b.lastTop], 'C')[1] - b.mid + 0.5) put(b, i, j, k % 2 ? 'e' : 'A'); },
  // leather strips hanging from the waist over the top of the tunic
  pteruges(b) { const [l, r] = span(b.rows[b.lastTop + 1], 'C') ?? [0, -1]; for (const i of b.lower.slice(0, 2)) for (const j of range(l, r + 1)) if ((j - l) % 2 === 0) put(b, i, j, 'N', 'C'); },
  // a Roman helmet: iron over the head and down the cheeks, the face showing
  galea: (b) => enclose(b, { shell: 'A', window: 'chin' }),
  // a tall shield held on the left, red with a gold rim and a gold band across its middle
  scutum(b) {
    const { torso } = b, [, r] = span(b.rows[torso[2]], 'CSAe'), rows = range(torso[1], Math.min(b.end - 1, torso[1] + 10));
    rows.forEach((i, k) => {
      for (const d of [0, 1, 2, 3]) {
        const j = r - 1 + d, edge = k === 0 || k === rows.length - 1 || d === 0 || d === 3;
        put(b, i, j, edge ? 'Z' : k === Math.floor(rows.length / 2) && (d === 1 || d === 2) ? 'Z' : 'T');
      }
    });
  },
  // a samurai's shoulder guards: plates out past each shoulder, laced across
  sode(b) {
    const { torso } = b, [l, r] = span(b.rows[torso[1]], 'C');
    for (const [k, i] of torso.slice(0, 3).entries()) for (const j of [l - 1, l, r, r + 1]) put(b, i, j, k === 1 ? 'A' : 'C', '.CS');
  },
  // lacquered plates laced in rows: a gold line of lacing across every other row
  lames(b) { for (const [k, i] of b.torso.entries()) if (k % 2 === 1) for (const j of range(0, b.width)) put(b, i, j, 'A', 'C'); },
  // a samurai's skirt of plates over the trousers, to the knee, laced like the body
  kusazuri(b) {
    const { lower } = b, [l, r] = span(b.rows[b.lastTop], 'C');
    for (const [k, i] of lower.slice(0, Math.max(2, Math.ceil(lower.length / 2) - 1)).entries()) for (const j of range(l, r + 1)) if (j !== Math.round(b.mid) || k === 0) put(b, i, j, k % 2 ? 'A' : 'C', '.TS');
  },
  // a samurai's helmet: a bowl and a neck guard flaring beside the face
  kabuto(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows, firstTop, faceL, faceR } = b;
    for (const i of [firstTop - 2, firstTop - 1]) { put(b, i, faceL - 2, 'C', '.H'); put(b, i, faceR + 2, 'C', '.H'); }
    for (let i = b.top - 1; i < firstTop; i++) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && (i - b.top) % 2 === 1 && (j < faceL || j > faceR)) rows[i][j] = 'A';
  },
  // a V of club colours at the neck of a cricket jumper
  'cricket-v'(b) {
    const { torso, mid } = b, m = Math.round(mid);
    for (const [i, d] of [[torso[0], 2], [torso[1], 1], [torso[2], 0]]) { put(b, i, m - d, 'A', 'C'); put(b, i, m + d, 'A', 'C'); put(b, i, m - d - 1, 'Z', 'C'); put(b, i, m + d + 1, 'Z', 'C'); }
    for (const [i, d] of [[torso[0], 1], [torso[1], 0]]) for (const j of range(m - d, m + d + 1)) put(b, i, j, b.faceLetters === 'F' ? 'F' : 'S', 'C');
  },
  // a batter's pads: white over the shins, wider than the legs, with lines down them
  'cricket-pads'(b) {
    const { rows, shoes } = b; if (shoes < 0) return;
    const pads = range(shoes - 4, shoes);
    for (const i of pads) for (const [l, r] of runs(rows[i], 'TS')) for (const j of range(l - (l < b.mid ? 1 : 0), r + (r > b.mid ? 2 : 1))) put(b, i, j, (j - l) % 2 ? 'e' : 'w', '.TS');
  },
  // a cricket bat held in the right hand, its blade down to the ground
  bat(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    put(b, i - 1, j - 1, 'n', '.'); put(b, i, j - 1, 'n', '.');
    for (const k of range(i + 1, b.end + 1)) { put(b, k, j - 1, 'c', '.'); put(b, k, j - 2, 'c', '.'); }
  },
  // arms bare to the shoulder, as in a vest
  'bare-arms'(b) {
    if (b.faceLetters === 'F') return;
    const [l, r] = b.waist;
    for (const [k, i] of b.torso.entries()) if (k >= 1) for (const j of range(0, b.width)) if ((j < l - (k === 1 ? 1 : 0) || j > r + (k === 1 ? 1 : 0)) && b.rows[i][j] === 'C') b.rows[i][j] = 'S';
  },
  // boxing gloves: a big round glove on each hand, a white cuff at the wrist
  'boxing-gloves'(b) {
    for (const side of ['right', 'left']) {
      const [i, j] = handOf(b, side) ?? [];
      if (i === undefined) continue;
      const out = side === 'right' ? -1 : 1;
      for (const di of [-1, 0, 1]) for (const dj of [0, out, -out]) put(b, i + di, j + dj, di === -1 ? 'w' : 'Z', di === -1 ? 'SC' : '.SCTk');
      put(b, i + 2, j, 'Z', '.'); put(b, i + 2, j + out, 'Z', '.');
    }
  },
  // a white waistband on boxing shorts
  waistband(b) { const i = b.lastTop + 1; for (const j of range(0, b.width)) put(b, i, j, 'A', 'T'); },
  // tall boots to the knee
  boots(b) { const { rows, shoes } = b; if (shoes < 0) return; for (const i of range(shoes - 3, shoes)) for (const j of range(0, b.width)) if ('TS'.includes(rows[i][j]) && i > b.lastTop + 1) rows[i][j] = 'U'; },
  // white belts crossing on the chest
  'cross-belts'(b) {
    const { torso } = b, [l, r] = span(b.rows[torso[1]], 'C'), n = torso.length;
    torso.slice(0, n - 1).forEach((i, k) => { const d = Math.round(((r - l) * k) / Math.max(1, n - 2)); put(b, i, l + 1 + Math.min(d, r - l - 2), 'A', 'C'); put(b, i, r - 1 - Math.min(d, r - l - 2), 'A', 'C'); });
  },
  // gold epaulettes on the shoulders
  epaulettes(b) { const i = b.torso[0], [l, r] = span(b.rows[b.torso[1]], 'C'); for (const j of [l, l + 1]) put(b, i, j, 'Z'); for (const j of [r - 1, r]) put(b, i, j, 'Z'); put(b, i + 1, l - 1, 'Z', '.'); put(b, i + 1, r + 1, 'Z', '.'); },
  // a bishop's cope: gold down its front edges with a band of the second colour between them, and gold along its hem
  cope(b) {
    const { rows, torso, lower } = b, m = Math.round(b.mid);
    for (const i of [...torso.slice(1), ...lower]) { put(b, i, m - 1, 'A', 'C'); put(b, i, m + 1, 'A', 'C'); put(b, i, m, 'Z', 'C'); }
    const hem = lower.findLast((i) => rows[i].includes('C'));
    if (hem !== undefined) for (const j of range(0, b.width)) put(b, hem, j, 'A', 'C');
  },
  // a crozier: a tall gold staff in the left hand, its top curled like a shepherd's crook
  crozier(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const c = j + 1, top = Math.max(0, b.firstTop - 6);
    for (const k of range(top + 2, b.end + 1)) put(b, k, c, 'y', '.CSk');
    for (const [di, dj] of [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1]]) put(b, top + di, c + dj, 'y', '.');
  },
  // a judo jacket's lapels crossing at the chest, the neck showing above them
  'gi-collar'(b) {
    const { torso, mid } = b, m = Math.round(mid), skin = b.faceLetters === 'F' ? 'F' : 'S';
    for (const [k, i] of torso.slice(0, 4).entries()) { put(b, i, m - 1 - (k < 2 ? 1 - k : 0), 'e', 'C'); put(b, i, m + 1 + (k < 2 ? 1 - k : 0), 'e', 'C'); }
    put(b, torso[0], m, skin, 'C'); put(b, torso[1], m, skin, 'C');
  },
  // a black belt tied at the front, its two ends hanging
  'black-belt'(b) {
    const m = Math.round(b.mid), [l, r] = b.waist;
    for (const j of range(l, r + 1)) put(b, b.lastTop, j, 'k', 'C');
    put(b, b.lastTop + 1, m - 1, 'k'); put(b, b.lastTop + 2, m - 1, 'k'); put(b, b.lastTop + 1, m + 1, 'k'); put(b, b.lastTop + 2, m + 2, 'k', '.CT');
  },
  // bare feet: the shoes are the person's own skin
  barefoot(b) { if (b.faceLetters === 'F' || b.shoes < 0) return; for (const j of range(0, b.width)) if (b.rows[b.shoes][j] === 'U') b.rows[b.shoes][j] = 'S'; },
  // a musket held upright at the right side, its wooden stock at the hand and its barrel up past the shoulder
  musket(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1;
    for (const k of range(b.firstTop - 4, i + 3)) put(b, k, c, k < b.firstTop + 1 ? 'k' : 'n', '.');
    put(b, b.firstTop - 5, c, 'e', '.');
  },
  // an open coat: a white waistcoat down the front between its two sides
  'open-coat'(b) {
    const m = Math.round(b.mid);
    for (const i of b.torso.slice(1)) for (const j of [m - 1, m, m + 1]) put(b, i, j, 'w', 'C');
  },
  // a checked shirt: lines of the second colour across and down, darker where they cross
  checks(b) { for (const i of b.torso) for (const j of range(0, b.width)) if (b.rows[i][j] === 'C' && (i % 2 === 0 || j % 2 === 0)) b.rows[i][j] = i % 2 === 0 && j % 2 === 0 ? 'k' : 'Z'; },
  // wellingtons: rubber boots to below the knee
  wellies(b) { const { rows, shoes } = b; if (shoes < 0) return; for (const i of range(shoes - 2, shoes)) for (const j of range(0, b.width)) if ('TS'.includes(rows[i][j]) && i > b.lastTop + 1) rows[i][j] = 'U'; },
  // puttees: cloth wound round the shins, in rings
  puttees(b) { const { rows, shoes } = b; if (shoes < 0) return; for (const [k, i] of range(shoes - 3, shoes).entries()) for (const j of range(0, b.width)) if ('TS'.includes(rows[i][j]) && i > b.lastTop + 1) rows[i][j] = k % 2 ? 'A' : 'Z'; },
  // a rifle slung over the right shoulder, its barrel up past the head
  rifle(b) {
    const { firstTop } = b, [l] = span(b.rows[b.torso[1]], 'C');
    for (const [k, i] of range(firstTop - 4, firstTop + 6).entries()) put(b, i, l - 1 + (k > 5 ? 1 : 0), k < 5 ? 'k' : 'n', '.CS');
  },
  // a stripe down the outside of each trouser leg
  'leg-stripe'(b) {
    for (const i of b.lower) { const rs = runs(b.rows[i], 'T'); if (!rs.length) continue; put(b, i, rs[0][0], 'A', 'T'); put(b, i, rs.at(-1)[1], 'A', 'T'); }
  },
  // a sword belt worn with one strap: a belt at the waist and a strap across the chest from the right shoulder
  'sam-browne'(b) {
    const { torso } = b, [l, r] = span(b.rows[torso[1]], 'C'), [wl, wr] = b.waist, n = torso.length;
    for (const j of range(wl, wr + 1)) put(b, b.lastTop, j, 'Z', 'C');
    torso.slice(0, n - 1).forEach((i, k) => { const d = Math.round(((r - l) * k) / Math.max(1, n - 2)); put(b, i, l + 1 + Math.min(d, r - l - 2), 'Z', 'C'); });
  },
  // a ranger's gold badge on the left of the chest, and a patch on the right sleeve
  badge(b) {
    const m = Math.round(b.mid), [i1, i2] = [b.torso[1], b.torso[2] ?? b.torso[1]], [l] = span(b.rows[i2], 'C');
    put(b, i1, m + 2, 'A', 'C'); put(b, i2, m + 2, 'A', 'C'); put(b, i2, m + 3, 'A', 'C');
    put(b, i1, l, 'Z', 'C'); put(b, i2, l, 'Z', 'C');
  },
  // a top in rings of the accent colour, the trousers left alone
  hooped(b) { for (const i of b.torso) if ((i - b.firstTop) % 2 === 1) for (const j of range(0, b.width)) put(b, i, j, 'A', 'C'); },
  // an elf's tunic: a collar of red points round the neck, and points at its hem
  'elf-points'(b) {
    const { torso } = b, [l, r] = span(b.rows[torso[0]], 'C');
    for (const j of range(l, r + 1)) { put(b, torso[0], j, 'A', 'C'); if ((j - l) % 2 === 0) put(b, torso[1], j, 'A', 'C'); }
    const hem = b.lastTop + 1, [hl, hr] = span(b.rows[hem], 'T') ?? [0, -1];
    for (const j of range(hl, hr + 1)) if ((j - hl) % 2 === 0) put(b, hem, j, 'C', 'T');
  },
  // striped stockings: rings of the second colour round the legs
  'striped-legs'(b) { for (const i of b.lower.slice(1)) if (i % 2 === 0) for (const j of range(0, b.width)) put(b, i, j, 'Z', 'T'); },
  // an eye patch over one eye, its strap up across the brow
  eyepatch(b) {
    const { eyeRow, faceL, faceR } = b, m = Math.round(b.mid), eye = range(faceL, faceR + 1).filter((j) => j > m && b.rows[eyeRow][j] === 'k')[0] ?? m + 1;
    for (const [i, j] of [[eyeRow, eye], [eyeRow, eye + 1], [eyeRow + 1, eye], [eyeRow + 1, eye + 1]]) put(b, i, j, 'k', 'kSF');
    for (let i = eyeRow - 1, j = eye - 1; j >= faceL - 1; i--, j--) if (b.rows[i]?.[j] !== undefined && 'SF'.includes(b.rows[i][j])) put(b, i, j, 'k'); else break;
  },
  // a cutlass held up in the left hand: a curved steel blade over a gold guard
  cutlass(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    put(b, i - 1, j + 1, 'y', '.'); put(b, i - 1, j, 'y', '.');
    for (const [di, dj] of [[-2, 1], [-3, 1], [-4, 2], [-5, 2], [-6, 3]]) put(b, i + di, j + dj, 'e', '.');
  },
  // thick socks to below the knee, the knee itself bare
  'knee-socks'(b) { const { rows, shoes } = b; if (shoes < 0) return; for (const i of range(shoes - 2, shoes)) for (const j of range(0, b.width)) if (rows[i][j] === 'S' && i > b.lastTop + 1) rows[i][j] = 'w'; },
  // braces: two straps over the shoulders joined by a band across the chest
  braces(b) {
    const { torso } = b, m = Math.round(b.mid), bar = torso[2] ?? torso.at(-1);
    for (const i of torso) { put(b, i, m - 2, 'T', 'C'); put(b, i, m + 2, 'T', 'C'); }
    for (const j of range(m - 2, m + 3)) put(b, bar, j, 'T', 'C');
    put(b, bar, m, 'A', 'T');
  },
  // a long apron down the front of a skirt
  pinafore(b) {
    const m = Math.round(b.mid), rows = b.lower.filter((i) => b.rows[i].includes('C')).slice(0, -1);
    for (const i of rows) for (const j of range(m - 2, m + 3)) put(b, i, j, 'A', 'C');
  },
  // a feather duster held up in the left hand
  duster(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const k of [1, 2, 3]) put(b, i - k, j + 1, 'n', '.');
    for (const [di, dj] of [[-4, 0], [-4, 1], [-4, 2], [-5, 0], [-5, 1], [-5, 2], [-6, 1]]) put(b, i + di, j + dj + 1, (di + dj) % 2 ? 'p' : 'e', '.');
  },
  // binoculars hung round the neck, on the chest
  binoculars(b) {
    const m = Math.round(b.mid), [i0, i1, i2, i3] = b.torso;
    put(b, i0, m - 2, 'k', 'C'); put(b, i0, m + 2, 'k', 'C'); put(b, i1, m - 2, 'k', 'C'); put(b, i1, m + 2, 'k', 'C');
    for (const i of [i2, i3]) for (const j of [m - 1, m + 1]) put(b, i, j, 'k', 'C');
    put(b, i2, m, 'k', 'C');
  },
  // two breast pockets
  pockets(b) { const m = Math.round(b.mid), [, i1, i2] = b.torso; for (const j of [m - 3, m - 2, m + 2, m + 3]) { put(b, i1, j, 'Z', 'C'); put(b, i2, j, 'Z', 'C'); } },
  // a fish held up by its tail in the left hand, hanging head down
  fish(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const c = j + 1;
    for (const [di, dj, ch] of [[1, -1, 'e'], [1, 1, 'e'], [2, 0, 'e'], [3, -1, 'e'], [3, 0, 'e'], [3, 1, 'e'], [4, -1, 'e'], [4, 0, 'w'], [4, 1, 'e'], [5, -1, 'e'], [5, 0, 'e'], [5, 1, 'e'], [6, -1, 'k'], [6, 0, 'e'], [6, 1, 'e'], [7, 0, 'e']]) put(b, i + di, c + dj, ch, '.');
  },
  // red tabs either side of the collar
  'collar-tabs'(b) { const m = Math.round(b.mid), [i0, i1] = b.torso; for (const j of [m - 2, m - 1, m + 1, m + 2]) put(b, i0, j, 'r', 'C'); put(b, i1, m - 1, 'r', 'C'); put(b, i1, m + 1, 'r', 'C'); },
  // a fur hat's ear flaps, down beside the face
  'ear-flaps'(b) {
    const { faceL, faceR, mouthRow, top } = b;
    for (const i of range(top + 1, mouthRow + 1)) { put(b, i, faceL - 1, 'N'); put(b, i, faceR + 1, 'N'); }
  },
  // a starched ruff round the neck, wider than the shoulders' start
  ruff(b) {
    const m = Math.round(b.mid), i = b.firstTop;
    for (const j of range(m - 3, m + 4)) { put(b, i - 1, j, Math.abs(j - m) % 2 ? 'e' : 'w', '.SCH'); put(b, i, j, Math.abs(j - m) % 2 ? 'w' : 'e', 'C.'); }
  },
  // bands of gold edged in black across a Yeoman's tunic, and a gold crown on the chest
  'yeoman-bands'(b) {
    const { torso } = b, m = Math.round(b.mid), hem = b.rows.map((r, i) => (r.includes('C') ? i : -1)).filter((i) => i > b.lastTop).at(-1) ?? b.lastTop;
    for (const i of [torso[1], hem]) for (const j of range(0, b.width)) put(b, i, j, 'A', 'C');
    for (const j of range(0, b.width)) put(b, b.lastTop, j, 'Z', 'C');
    const c = torso[3] ?? torso.at(-1);
    for (const [i, j] of [[c - 1, m - 1], [c - 1, m + 1], [c - 1, m], [c, m - 1], [c, m], [c, m + 1], [c - 2, m - 1], [c - 2, m + 1]]) put(b, i, j, 'A', 'C');
  },
  // a halberd: a tall staff in the right hand, a steel blade and spike at its top
  halberd(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1, top = b.firstTop - 6;
    for (const k of range(top + 2, b.end + 1)) put(b, k, c, 'n', '.CS');
    put(b, top, c, 'e', '.'); put(b, top + 1, c, 'e', '.'); put(b, top + 2, c - 1, 'e', '.'); put(b, top + 3, c - 1, 'e', '.'); put(b, top + 2, c + 1, 'e', '.');
  },
  // soot: smudges on the cheeks and on the clothes
  soot(b) {
    const { mouthRow, faceL, faceR } = b;
    put(b, mouthRow - 1, faceL, 'k', 'S'); put(b, mouthRow, faceR, 'k', 'S');
    for (const [i, j] of [[b.torso[2], Math.round(b.mid) + 2], [b.torso[4] ?? b.lastTop, Math.round(b.mid) - 2]]) put(b, i, j, 'k', 'C');
  },
  // a sweep's brush: a pole in the right hand and a round head of bristles at its top
  'sweep-brush'(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1, t = b.firstTop - 8;
    for (const k of range(t + 5, i + 2)) put(b, k, c, 'n', '.CS');
    const head = ['n.n.n', '.nNn.', 'nNNNn', '.nNn.', 'n.n.n'];
    head.forEach((line, di) => [...line].forEach((ch, dj) => { if (ch !== '.') put(b, t + di, c - 2 + dj, ch, '.'); }));
  },
  // an animal hide: spots on it, and a ragged hem
  hide(b) {
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if (b.rows[i][j] === 'C' && (i * 3 + j * 2) % 7 === 0) b.rows[i][j] = 'Z';
    const hem = b.lower.filter((i) => b.rows[i].includes('C')).at(-1);
    if (hem !== undefined) { const [l, r] = span(b.rows[hem], 'C'); for (const j of range(l, r + 1)) if ((j - l) % 3 === 1) put(b, hem, j, '.', 'CZ'); }
  },
  // a wooden club in the right hand, thick at its top
  club(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1;
    for (const k of [i - 1, i - 2, i - 3]) put(b, k, c, 'n', '.');
    for (const [di, dj] of [[-4, 0], [-4, -1], [-5, 0], [-5, -1], [-6, 0], [-6, -1], [-7, 0]]) put(b, i + di, c + dj, di === -5 && dj === 0 ? 'N' : 'n', '.');
  },
  // motley: one side of the top and the other leg in the second colour
  motley(b) {
    for (const i of b.torso) for (const j of range(0, b.width)) if (j > b.mid && b.rows[i][j] === 'C') b.rows[i][j] = 'Z';
    for (const i of b.lower) for (const j of range(0, b.width)) if (j < b.mid && b.rows[i][j] === 'T') b.rows[i][j] = 'Z';
  },
  // a beekeeper's veil: a hood of mesh round the head, the face seen through it
  'bee-veil'(b) {
    enclose(b, { shell: 'e', window: 'face' });
    const { faceL, faceR, eyeRow, mouthRow } = b, eye = range(faceL, faceR + 1).find((j) => b.rows[eyeRow][j] === 'k') ?? faceL;
    // the mesh falls on the squares the eyes are on, so the skin round each eye shows
    for (const i of range(eyeRow - 1, mouthRow + 1)) for (const j of range(faceL, faceR + 1)) if (b.rows[i][j] === 'S' && (i + j) % 2 === (eyeRow + eye) % 2) b.rows[i][j] = 'e';
  },
  // a frame of honeycomb held in the left hand
  honeycomb(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const di of [-4, -3, -2, -1]) for (const dj of [1, 2, 3]) put(b, i + di, j + dj, di === -4 || dj === 3 ? 'n' : (di + dj) % 2 ? 'y' : 'o', '.');
  },
  // a ballet dancer's tutu: a flat skirt standing out at the hips
  tutu(b) {
    const [l, r] = b.waist, i = b.lastTop + 1;
    for (const j of range(l - 2, r + 3)) put(b, i, j, 'C', '.TSk');
    for (const j of range(l - 3, r + 4)) put(b, i + 1, j, Math.abs(j - b.mid) % 2 ? 'w' : 'C', '.TSk');
  },
  // a mariachi's bow, red at the neck, over a white shirt front
  'mariachi-bow'(b) {
    const m = Math.round(b.mid), [i0, i1, i2] = b.torso;
    for (const i of [i1, i2]) put(b, i, m, 'w', 'C');
    for (const j of [m - 2, m - 1, m + 1, m + 2]) put(b, i0, j, 'Z', 'C');
    put(b, i0, m, 'R', 'C'); put(b, i1, m - 2, 'Z', 'C'); put(b, i1, m + 2, 'Z', 'C');
  },
  // silver studs down the front edges of a short jacket
  studs(b) { const m = Math.round(b.mid); for (const [k, i] of b.torso.entries()) if (k >= 1 && k % 2 === 1) { put(b, i, m - 2, 'A', 'C'); put(b, i, m + 2, 'A', 'C'); } },
  // a guitar held across the body, its neck up to the left shoulder
  guitar(b) {
    const { torso } = b, m = Math.round(b.mid), t = torso[3] ?? torso.at(-1);
    for (const di of [0, 1, 2]) for (const dj of [-3, -2, -1]) put(b, t + di, m + dj, di === 1 && dj === -2 ? 'k' : 'n', 'CTSw');
    for (const [di, dj] of [[0, 0], [-1, 1], [-2, 2], [-3, 3]]) put(b, t + di, m + dj, 'N', 'CSwZR');
  },
  // a bronze breastplate shaped to the chest
  cuirass(b) {
    const m = Math.round(b.mid), [wl, wr] = b.waist;
    for (const i of b.torso) for (const j of range(wl, wr + 1)) put(b, i, j, 'A', 'C');
    for (const i of b.torso.slice(1, 3)) put(b, i, m, 'n', 'A');
    put(b, b.torso[2] ?? b.lastTop, m - 2, 'n', 'A'); put(b, b.torso[2] ?? b.lastTop, m + 2, 'n', 'A');
  },
  // bronze greaves over the shins
  greaves(b) { const { rows, shoes } = b; if (shoes < 0) return; for (const i of range(shoes - 3, shoes)) for (const j of range(0, b.width)) if (rows[i][j] === 'S' && i > b.lastTop + 1) rows[i][j] = 'A'; },
  // a Greek helmet of bronze, the face hidden but for the eyes and a slit to the chin
  corinthian(b) { enclose(b, { shell: 'A', window: 'eyes' }); put(b, b.mouthRow, Math.round(b.mid), 'k', 'A'); put(b, b.mouthRow - 1, Math.round(b.mid), 'k', 'A'); },
  // a big round bronze shield on the left arm, a red letter on it
  hoplon(b) {
    const { torso } = b, [, r] = span(b.rows[torso[2]], 'CSA'), top = torso[1];
    const shield = ['..kkk..', '.kAAAk.', 'kAAZAAk', 'kAZAZAk', 'kZAAAZk', '.kAAAk.', '..kkk..'];
    shield.forEach((line, i) => [...line].forEach((ch, j) => { if (ch !== '.') put(b, top + i, r - 3 + j, ch); }));
  },
  // a spear upright in the right hand, its steel point above the head
  spear(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1, top = b.firstTop - 7;
    for (const k of range(top + 2, b.end + 1)) put(b, k, c, 'n', '.CS');
    put(b, top, c, 'e', '.'); put(b, top + 1, c, 'e', '.');
  },
  // a red cloak hung from the shoulders behind
  cloak(b) {
    for (const i of [...b.torso.slice(1), ...b.lower.slice(0, -1)]) {
      const [l, r] = span(b.rows[i], 'CTSAZn');
      put(b, i, l - 1, 'Z', '.'); put(b, i, r + 1, 'Z', '.');
    }
  },
  // an axe in the right hand
  axe(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const k of range(i - 5, i + 1)) put(b, k, j - 1, 'n', '.CS');
    for (const [di, dj] of [[-6, -2], [-5, -2], [-4, -2], [-5, -3], [-6, -3], [-4, -3], [-7, -3], [-3, -3]]) put(b, i + di, j + dj, 'e', '.');
  },
  // a walking cane in the right hand, a gold knob at its top
  cane(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    put(b, i - 1, j - 1, 'y', '.');
    for (const k of range(i, b.end + 1)) put(b, k, j - 1, 'k', '.');
  },
  // a watch chain across the waistcoat, gold
  'watch-chain'(b) { const m = Math.round(b.mid), i = b.torso[3] ?? b.lastTop; for (const [di, j] of [[0, m - 2], [1, m - 1], [1, m], [0, m + 1]]) put(b, i + di, j, 'Z', 'CZ'); },
  // a Pilgrim's wide white collar over the shoulders, and white cuffs
  'pilgrim-collar'(b) {
    const { torso } = b, m = Math.round(b.mid);
    for (const j of range(m - 3, m + 4)) { put(b, torso[0], j, 'w', 'C'); if (Math.abs(j - m) <= 2) put(b, torso[1], j, 'w', 'C'); }
    for (const [i, j] of b.hands) put(b, i - 1, j, 'w', 'C');
  },
  // a buckle on the shoes
  'shoe-buckles'(b) { const { rows, shoes } = b; if (shoes < 0) return; for (const [a, z] of runs(rows[shoes], 'U')) put(b, shoes, Math.round((a + z) / 2), 'y', 'U'); },
  // a longbow held upright in the left hand, its string beside it
  longbow(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const [di, dj] of [[-6, 1], [-5, 2], [-4, 2], [-3, 3], [-2, 3], [-1, 3], [0, 3], [1, 3], [2, 2], [3, 2], [4, 1]]) put(b, i + di, j + dj, 'n', '.');
    for (const di of [-5, -4, -3, -2, -1, 0, 1, 2, 3]) put(b, i + di, j + 1, 'w', '.');
  },
  // a quiver on the back: its strap across the chest and the arrows' feathers over the right shoulder
  quiver(b) {
    const [t0] = b.torso, [l, r] = span(b.rows[t0], 'C');
    b.torso.slice(0, -1).forEach((i, k) => put(b, i, r - 1 - k, 'N', 'C'));
    for (const [di, dj, ch] of [[0, -1, 'N'], [-1, -1, 'n'], [-2, -1, 'r'], [-3, -1, 'r'], [-1, -2, 'n'], [-2, -2, 'w'], [-3, -2, 'w']]) put(b, t0 + di, l + dj, ch, '.');
  },
  // a leather flying helmet round the face, goggles pushed up on the brow
  'flying-helmet'(b) {
    enclose(b, { shell: 'Z', window: 'face' });
    const { faceL, faceR, eyeRow } = b, m = Math.round(b.mid);
    for (const j of range(faceL - 1, faceR + 2)) put(b, eyeRow - 2, j, 'k');
    for (const j of [m - 2, m - 1, m + 1, m + 2]) put(b, eyeRow - 2, j, 'e');
  },
  // a fleece collar turned out over a leather jacket
  fleece(b) { const { torso } = b, m = Math.round(b.mid); for (const j of range(0, b.width)) put(b, torso[0], j, 'A', 'C'); for (const j of [m - 2, m - 1, m + 1, m + 2]) put(b, torso[1], j, 'A', 'C'); put(b, torso[2], m - 1, 'A', 'C'); put(b, torso[2], m + 1, 'A', 'C'); },
  // a pickaxe in the right hand, its iron head across the top
  pickaxe(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1;
    for (const k of range(i - 5, i + 1)) put(b, k, c, 'n', '.CS');
    for (const [di, dj] of [[-6, -2], [-6, -1], [-6, 0], [-6, 1], [-5, -3], [-5, 2]]) put(b, i + di, c + dj, 'e', '.');
  },
  // a painter's palette held in the left hand, dabs of paint on it
  palette(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const cells = [[-3, 1, 'c'], [-3, 2, 'r'], [-3, 3, 'c'], [-2, 1, 'b'], [-2, 2, 'c'], [-2, 3, 'y'], [-1, 1, 'c'], [-1, 2, 'g'], [-1, 3, 'c'], [0, 2, 'c']];
    for (const [di, dj, ch] of cells) put(b, i + di, j + dj, ch, '.');
  },
  // splashes of paint on a smock
  splashes(b) { const m = Math.round(b.mid), [, i1, i2, i3] = b.torso; put(b, i1, m + 2, 'r', 'C'); put(b, i2, m - 2, 'b', 'C'); put(b, i3, m + 1, 'y', 'C'); put(b, b.lastTop, m - 1, 'g', 'C'); },
  // a magnifying glass held up in the left hand: a ring of brass round the glass, and its handle
  magnifier(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    put(b, i - 1, j + 1, 'n', '.');
    for (const [di, dj, ch] of [[-4, 1, 'y'], [-4, 2, 'y'], [-3, 0, 'y'], [-3, 1, 'e'], [-3, 2, 'e'], [-3, 3, 'y'], [-2, 0, 'y'], [-2, 1, 'e'], [-2, 2, 'e'], [-2, 3, 'y'], [-1, 1, 'y'], [-1, 2, 'y']]) put(b, i + di, j + dj + 1, ch, '.');
  },
  // a short cape over the shoulders of a coat, in the second colour, a little wider than them
  capelet(b) {
    const { torso } = b;
    for (const i of torso.slice(0, 3)) for (const j of range(0, b.width)) if (b.rows[i][j] === 'C') b.rows[i][j] = 'Z';
    for (const i of torso.slice(1, 3)) { const [l, r] = span(b.rows[i], 'ZS'); put(b, i, l - 1, 'Z', '.'); put(b, i, r + 1, 'Z', '.'); }
  },
  // a ringmaster's whip held up in the right hand, its lash curling over
  whip(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const [di, dj] of [[-1, -1], [-2, -1], [-3, -1], [-4, -2], [-5, -2], [-6, -2], [-7, -1], [-7, 0], [-6, 1]]) put(b, i + di, j + dj, di > -3 ? 'k' : 'w', '.');
  },
  // a coat's tails: it goes on down at the sides behind the legs
  tails(b) { const { lower } = b; for (const i of lower.slice(0, Math.ceil(lower.length / 2))) { const rs = runs(b.rows[i], 'T'); if (!rs.length) continue; put(b, i, rs[0][0] - 1, 'C', '.'); put(b, i, rs.at(-1)[1] + 1, 'C', '.'); } },
  // braid in the second colour across the coat, either side of its open front
  frogging(b) { const m = Math.round(b.mid); for (const i of b.torso.slice(1, -1)) if ((i - b.firstTop) % 2) for (const j of [m - 3, m - 2, m + 2, m + 3]) put(b, i, j, 'Z', 'C'); },
  // a lion dancer's scales, gold on red, and white fur along the hem of the top
  'lion-scales'(b) {
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if (i % 2 === 0 ? j % 4 === 0 : j % 4 === 2) put(b, i, j, 'A', 'CT');
    for (const j of range(0, b.width)) if (j % 2) put(b, b.lastTop, j, 'w', 'CA');
  },
  // kente: bands of woven strips, in turn striped and plain with black marks
  'kente-cloth'(b) {
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) {
      const band = Math.floor((i - b.firstTop) / 2) % 2;
      put(b, i, j, band ? (j % 3 === 0 ? 'k' : 'y') : ['g', 'y', 'r', 'y'][j % 4], 'C');
    }
  },
  // small flowers scattered over a dress
  'qipao-flowers'(b) { for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ((i - b.firstTop) % 3 === 1 && (i + j) % 4 === 0) put(b, i, j, 'Z', 'C'); },
  // a high band collar, and the dress's opening across from it to one side, with knotted buttons
  'mandarin-collar'(b) { const m = Math.round(b.mid); for (const j of [m - 1, m, m + 1]) { put(b, b.firstTop, j, 'A'); put(b, b.firstTop - 1, j, 'A', 'S'); } },
  // sequins in the accent colour, catching the light over a dress
  sequins(b) { for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ((i + 2 * j) % 5 === 0) put(b, i, j, 'A', 'C'); },
  // knotted buttons across a Chinese jacket, in pairs, gold
  'frog-buttons'(b) { const m = Math.round(b.mid); for (const i of b.torso.slice(1, -1)) if ((i - b.firstTop) % 2) for (const j of [m - 1, m, m + 1]) put(b, i, j, j === m ? 'k' : 'A', 'CZ'); },
  // a bundle of rice seedlings in the left hand, their thin green blades fanning up from brown roots,
  // and the paddy's water rippling round the bare feet
  seedlings(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) {
      for (const di of [1, 2, 3, 4, 5, 6]) put(b, i - di, j + 1, 'g', '.CS');
      for (const [di, dj] of [[2, 0], [3, 0], [4, -1], [5, -1], [3, 2], [4, 2], [5, 2], [6, 2]]) put(b, i - di, j + dj, 'g', '.CS');
      put(b, i + 1, j, 'n', '.CTS'); put(b, i + 1, j + 1, 'n', '.');
    }
    const { end } = b;
    for (const jj of range(0, b.width)) put(b, end, jj, jj % 2 ? 'b' : 't', '.');
  },
  // a long pole held up in the right hand, for a dragon dance
  'dragon-pole'(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const k of range(b.top + 1, i + 2)) put(b, k, j - 1, 'n', '.CS');
  },
  // a rope tied round the waist, its end hanging down the front
  'rope-belt'(b) { const m = Math.round(b.mid); for (const j of range(0, b.width)) put(b, b.lastTop, j, 'A', 'C'); for (const i of b.lower.slice(0, 3)) put(b, i, m + 1, 'A', 'C'); },
  // a hood lying back on the shoulders
  'cowl-down'(b) {
    const { faceL, faceR, firstTop } = b;
    for (const j of range(0, b.width)) put(b, firstTop, j, 'Z', 'C');
    put(b, firstTop - 1, faceL - 1, 'Z', '.H'); put(b, firstTop - 1, faceR + 1, 'Z', '.H');
  },
  // a scout's sash from shoulder to hip, its badges sewn on in a line
  'badge-sash'(b) {
    const { torso } = b, [l] = span(b.rows[torso[0]], 'C'), badges = ['y', 'r', 'w', 'b'];
    torso.slice(0, -1).forEach((i, k) => { put(b, i, l + 1 + k, 'Z', 'C'); put(b, i, l + 2 + k, k % 2 ? badges[(k >> 1) % 4] : 'Z', 'C'); });
  },
  // a gold band round the brow, a blue stone at its middle
  circlet(b) { const { faceL, faceR, eyeRow } = b, m = Math.round(b.mid), i = eyeRow - 2; for (const j of range(faceL - 1, faceR + 2)) put(b, i, j, j === m ? 'Z' : 'A', 'SH'); },
  // a tonsure: the crown of the head shaved, a ring of hair left round it
  tonsure(b) { const { rows, top, faceL, faceR } = b; for (const i of [top, top + 1]) for (const j of range(faceL + 1, faceR)) if (rows[i][j] === 'H') rows[i][j] = 'S'; },
  // a sweatband round the forehead
  sweatband(b) { const { faceL, faceR, eyeRow } = b, i = eyeRow - 2; for (const j of range(faceL - 1, faceR + 2)) put(b, i, j, 'A', 'SH'); },
  // a tray held up on the left hand, a glass and a bottle on it
  tray(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const t = i - 1;
    for (const dj of [-1, 0, 1, 2, 3]) put(b, t, j + dj, 'w', '.CS');
    for (const dj of [0, 1, 2]) put(b, t - 1, j + dj, 'e', '.');
    put(b, t - 2, j + 1, 'e', '.');
  },
  // a broom held upright in the right hand, its bristles at the bottom
  broom(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1;
    for (const k of range(b.firstTop - 3, i + 3)) put(b, k, c, 'n', '.CS');
    for (const di of [3, 4, 5]) for (const dj of [-1, 0, 1]) put(b, i + di, c + dj, (di + dj) % 2 ? 'y' : 'o', '.');
  },
  // a tennis racket held up in the left hand
  racket(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const di of [-1, -2, -3]) put(b, i + di, j + 1, 'w', '.');
    const head = ['.bb.', 'bweb', 'bewb', 'bweb', '.bb.'];
    head.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, i - 8 + r, j + c, ch, '.'); }));
    // and a ball in the other hand
    const [bi, bj] = handOf(b, 'right') ?? [];
    if (bi !== undefined) put(b, bi + 1, bj, 'y', '.');
  },
  // a jockey's silks: big diamonds of the second colour over the top
  silks(b) { for (const i of b.torso) for (const j of range(0, b.width)) if (b.rows[i][j] === 'C' && ((i + j) % 4 === 0 || (i - j + 400) % 4 === 0)) b.rows[i][j] = 'Z'; },
  // a rucksack: its straps over the shoulders, its top standing up behind one shoulder
  rucksack(b) {
    const { torso, firstTop } = b, [l, r] = span(b.rows[torso[0]], 'C');
    for (const i of torso.slice(0, 4)) { put(b, i, l + 1, 'Z', 'C'); put(b, i, r - 1, 'Z', 'C'); }
    for (const di of [1, 2, 3, 4]) for (const dj of [-1, 0, 1]) put(b, firstTop - di, r + dj, 'Z', '.Hk');
    for (const dj of [-1, 0, 1]) put(b, firstTop - 5, r + dj, 'A', '.Hk');
  },
  // a ninja's hood and mask: the whole head covered but for a slit at the eyes
  'ninja-mask': (b) => enclose(b, { shell: 'C', window: 'eyes' }),
  // a clown's round red nose
  'clown-nose'(b) { const m = Math.round(b.mid); put(b, b.eyeRow + 1, m, 'r', 'S'); },
  // ski goggles pushed up on the brow, their lenses orange
  goggles(b) { const { faceL, faceR, eyeRow } = b, m = Math.round(b.mid), i = eyeRow - 2; for (const j of range(faceL - 1, faceR + 2)) put(b, i, j, 'k', 'SH'); for (const j of [m - 2, m - 1, m + 1, m + 2]) put(b, i, j, 'o', 'k'); },
  // a riding crop in the right hand
  crop(b) { const [i, j] = handOf(b, 'right') ?? []; if (i === undefined) return; for (const k of [1, 2, 3, 4]) put(b, i - k, j - 1 - (k > 2 ? 1 : 0), 'N', '.'); },
  // a conductor's baton raised in the right hand
  baton(b) { const [i, j] = handOf(b, 'right') ?? []; if (i === undefined) return; for (const k of [1, 2, 3]) put(b, i - k, j - k, 'w', '.'); },
  // a musical note in the air beside the head, on the other side from the baton
  'music-note'(b) {
    const { top, faceR } = b;
    ['.yy', '.y.', 'yy.', 'yy.'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, top + 1 + r, faceR + 2 + c, ch, '.'); }));
  },
  // a ski pole in each hand, down to the snow
  'ski-poles'(b) { for (const side of ['left', 'right']) { const [i, j] = handOf(b, side) ?? []; if (i === undefined) continue; const out = j < b.mid ? -1 : 1; for (const k of range(i + 1, b.end + 1)) put(b, k, j + out, 'e', '.'); put(b, b.end - 1, j + out * 2, 'e', '.'); } },
  // a walking pole in the right hand, down to the ground
  'walking-pole'(b) { const [i, j] = handOf(b, 'right') ?? []; if (i === undefined) return; for (const k of range(i - 2, b.end + 1)) put(b, k, j - 1, 'e', '.'); },
  // a sword's hilt standing up over the shoulder from a scabbard on the back
  'sword-back'(b) { const { firstTop } = b, [, r] = span(b.rows[firstTop], 'C'); for (const [di, dj, ch] of [[-1, 0, 'y'], [-2, 1, 'r'], [-3, 1, 'r'], [-4, 2, 'r']]) put(b, firstTop + di, r + dj, ch, '.H'); },
  // a clown's shoes: each a pixel longer, out to the side
  'clown-shoes'(b) { const { rows, shoes } = b; if (shoes < 0) return; const rs = runs(rows[shoes], 'U'); if (!rs.length) return; put(b, shoes, rs[0][0] - 1, 'U', '.'); put(b, shoes, rs.at(-1)[1] + 1, 'U', '.'); },
  // a trench coat's belt, its buckle at the front
  'trench-belt'(b) { const m = Math.round(b.mid); for (const j of range(0, b.width)) put(b, b.lastTop, j, 'A', 'C'); put(b, b.lastTop, m, 'y', 'A'); },
  // a long coat: down to the knee, the legs below it
  'long-coat'(b) { const legs = b.rows.map((r, i) => (r.includes('T') ? i : -1)).filter((i) => i >= 0); for (const i of legs.slice(0, Math.max(3, legs.length - 3))) b.rows[i] = b.rows[i].map((ch) => (ch === 'T' ? 'C' : ch)); },
  // a coat's collar turned up beside the neck
  'up-collar'(b) { const { firstTop } = b, [l, r] = span(b.rows[firstTop], 'CAZw') ?? []; if (l === undefined) return; put(b, firstTop - 1, l + 1, 'C', '.H'); put(b, firstTop - 1, r - 1, 'C', '.H'); },
  // two white fangs under the lip
  fangs(b) { if (b.faceLetters === 'F') return; const m = Math.round(b.mid); put(b, b.mouthRow + 1, m - 1, 'w', 'S'); put(b, b.mouthRow + 1, m + 1, 'w', 'S'); },
  // a vampire's high collar standing up behind the head, red inside
  'high-collar'(b) {
    const { firstTop } = b, [l, r] = span(b.rows[firstTop], 'CAk') ?? [];
    if (l === undefined) return;
    for (const di of [1, 2, 3]) { put(b, firstTop - di, l, di === 3 ? 'k' : 'A', '.H'); put(b, firstTop - di, r, di === 3 ? 'k' : 'A', '.H'); }
    for (const di of [1, 2]) { put(b, firstTop - di, l - 1, 'k', '.H'); put(b, firstTop - di, r + 1, 'k', '.H'); }
  },
  // an ice hockey stick: the shaft down from the hand, its blade along the ice, and a puck
  'hockey-stick'(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const half = Math.round((i + b.end) / 2);
    for (const k of range(i - 1, b.end)) put(b, k, k < half ? j - 1 : j - 2, 'n', '.');
    // the blade, taped white, along the ice towards the feet, and the puck beyond it
    for (const dj of [-2, -1, 0, 1]) put(b, b.end, j + dj, dj === -2 ? 'n' : 'w', '.');
    put(b, b.end, j + 3, 'k', '.');
  },
  // a basketball held in the left hand: orange, with its dark seams
  basketball(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    ['.ooo.', 'ooNoo', 'oNNNo', 'ooNoo', '.ooo.'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, i - 2 + r, j + c - 1, ch, '.'); }));
  },
  // a wand with a gold star on its tip, in the left hand
  'star-wand'(b) { const [i, j] = handOf(b, 'left') ?? []; if (i === undefined) return; put(b, i - 1, j + 1, 'w', '.'); put(b, i - 2, j + 1, 'w', '.'); for (const [di, dj] of [[-4, 1], [-3, 0], [-3, 1], [-3, 2]]) put(b, i + di, j + dj, 'y', '.'); },
  // a fairy's wings: pale, edged in the second colour, rising beside the head with a small pair below
  'fairy-wings'(b) {
    const { torso } = b, [l, r] = span(b.rows[torso[1]], 'CSAZ'), t = torso[0];
    // each row's cells from the outside in: up beside the head, clear of it, and a small pair lower down
    const shape = [[t - 5, 'Z..'], [t - 4, 'wZ.'], [t - 3, 'ewZ'], [t - 2, 'eeZ'], [t - 1, 'eZ.'], [t, 'Z..'], [t + 1, 'Z..'], [t + 2, 'wZ.'], [t + 3, 'Z..']];
    for (const [i, cells] of shape) [...cells].forEach((ch, k) => { if (ch === '.') return; put(b, i, l - 2 + k, ch, '.'); put(b, i, r + 2 - k, ch, '.'); });
  },
  // bands of the accent colour across the top only, every other row
  'top-hoops'(b) { for (const i of b.torso) if ((i - b.firstTop) % 2 === 1) for (const j of range(0, b.width)) put(b, i, j, 'A', 'C'); },
  // waves of blue and white at the hem of a Chinese emperor's robe, and a dragon on the chest
  'dragon-robe'(b) {
    const hem = b.rows.map((r, i) => (r.includes('C') ? i : -1)).filter((i) => i > b.lastTop);
    for (const [k, i] of hem.slice(-3).entries()) for (const j of range(0, b.width)) put(b, i, j, (j + k) % 3 === 0 ? 'w' : 'b', 'C');
    const m = Math.round(b.mid), [, i1, i2, i3] = b.torso;
    for (const [i, row] of [[i1, '.rr..'], [i2, 'rZZr.'], [i3, '.rZZr']]) [...row].forEach((ch, c) => { if (ch !== '.') put(b, i, m - 2 + c, ch, 'C'); });
  },
  // a red neckerchief knotted at the throat
  'red-kerchief'(b) { const m = Math.round(b.mid), [i0, i1] = b.torso; for (const j of [m - 1, m, m + 1]) put(b, i0, j, 'r'); put(b, i1, m, 'r'); put(b, i1, m + 1, 'r'); },
  // a sack of loot over the shoulder, held at its neck in the right hand
  'swag-bag'(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const k of range(b.firstTop, i)) put(b, k, j - 1, 'N', '.');
    ['.cc.', 'cccc', 'cccc', '.cc.'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, b.firstTop - 4 + r, j - 2 + c, ch, '.H'); }));
  },
  // a brown suitcase carried in the left hand, its catch gold
  suitcase(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    ['.kk.', 'NnnN', 'NnnN', 'NyyN', 'NnnN'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, i + 1 + r, j + c - 1, ch, '.'); }));
  },
  // a gondolier's long oar, upright from above the head down to the water, its blade at the foot
  oar(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const k of range(b.top - 2, b.end - 1)) put(b, k, j - 1, 'n', '.');
    for (const k of [b.end - 1, b.end]) { put(b, k, j - 1, 'N', '.'); put(b, k, j - 2, 'N', '.'); }
  },
  // a sheriff's gold star on the chest
  'star-badge'(b) { const [l] = span(b.rows[b.torso[2]], 'CZ') ?? []; if (l === undefined) return; const j = l + 2, i = b.torso[2]; put(b, i - 1, j, 'y'); put(b, i, j - 1, 'y'); put(b, i, j, 'y'); put(b, i, j + 1, 'y'); put(b, i + 1, j - 1, 'y'); put(b, i + 1, j + 1, 'y'); },
  // a white lamb held in the arms, its black face to one side
  lamb(b) {
    const m = Math.round(b.mid), i = b.torso[2] ?? b.torso.at(-1);
    ['kk.....', 'kkwcwcw', '.wwwwww', '..k..k.'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, i + r, m - 3 + c, ch); }));
  },
  // a shepherd's striped cloth over the head and shoulders, held by a band round the brow
  headcloth(b) {
    enclose(b, { shell: 'Z', window: 'face' });
    const { rows, top, firstTop } = b;
    for (const i of range(top - 1, firstTop + 1)) for (const j of range(0, b.width)) if (rows[i][j] === 'Z' && j % 3 === 0) rows[i][j] = 'A';
    const [l, r] = span(rows[top], 'ZA') ?? [];
    if (l !== undefined) for (const j of range(l, r + 1)) put(b, top + 1, j, 'k', 'ZA');
  },
  // a mop down to the floor in the right hand, and a yellow bucket beside the left
  mop(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i !== undefined) {
      for (const k of range(i - 4, b.end - 1)) put(b, k, j - 1, 'n', '.');
      for (const dj of [-2, -1, 0]) { put(b, b.end - 1, j - 1 + dj + 1, 'w', '.'); put(b, b.end, j - 1 + dj + 1, dj % 2 ? 'e' : 'w', '.'); }
    }
    const [gi, gj] = handOf(b, 'left') ?? [];
    if (gi !== undefined) ['kyyk', 'kyyk', '.kk.'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, b.end - 2 + r, gj + c, ch, '.'); }));
  },
  // an electric guitar slung across the body: a red body, a white guard, its neck up to the shoulder
  'electric-guitar'(b) {
    const { torso } = b, m = Math.round(b.mid), t = torso[3] ?? torso.at(-1);
    ['.rr..', 'rrrr.', 'rwkwr', 'rrrrr', '.rrr.'].forEach((row, di) => [...row].forEach((ch, dj) => { if (ch !== '.') put(b, t + di, m - 3 + dj, ch); }));
    for (const [di, dj] of [[0, 2], [-1, 3], [-2, 4], [-3, 5]]) put(b, t + di, m + dj, dj === 5 ? 'k' : 'c');
  },
  // a violin under the chin on the player's left shoulder, its neck out past it, and the bow drawn across it from the right hand
  violin(b) {
    const { torso } = b, [, r] = span(b.rows[torso[1]], 'CSA') ?? [];
    if (r === undefined) return;
    ['.nn.', 'nNNn', 'nnnn', '.nn.'].forEach((row, di) => [...row].forEach((ch, dj) => { if (ch !== '.') put(b, torso[0] + di, r - 3 + dj, ch); }));
    put(b, torso[0], r + 1, 'N', '.'); put(b, torso[0] - 1, r + 2, 'N', '.');
    const [i, j] = handOf(b, 'right') ?? [];
    if (i !== undefined) for (const k of [1, 2, 3, 4, 5, 6]) put(b, i - k, j + k, 'w', 'CAnN');
  },
  // a shepherd's crook: a tall staff, its top curled over
  crook(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const k of range(b.top - 1, b.end + 1)) put(b, k, j - 1, 'n', '.');
    for (const [di, dj] of [[-2, -1], [-3, 0], [-3, 1], [-2, 2], [-1, 2]]) put(b, b.top + di, j - 1 + dj, 'n', '.');
  },
  // a skeleton costume: white bones on black, ribs, spine and hips on the body and a bone down each arm and leg
  bones(b) {
    const m = Math.round(b.mid), { torso, rows } = b;
    for (const i of torso.slice(1)) put(b, i, m, 'w', 'C');
    for (const i of [torso[1], torso[3], torso[5]]) if (i !== undefined) for (const dj of [-2, -1, 1, 2]) put(b, i, m + dj, 'w', 'C');
    for (const dj of [-2, -1, 0, 1, 2]) put(b, b.lastTop, m + dj, 'w', 'CT');
    const [l, r] = b.waist;
    for (const i of torso.slice(2)) for (const j of range(0, b.width)) if ((j < l || j > r) && rows[i][j] === 'C') rows[i][j] = 'w';
    for (const i of b.lower.slice(1)) for (const [a, z] of runs(rows[i], 'T')) put(b, i, Math.round((a + z) / 2), 'w', 'T');
  },
  // a mummy's bandages wound all over, the head too, the face showing
  bandages(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (const i of range(0, b.end)) if (i % 3 === 0) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && (i + j) % 4 !== 0) rows[i][j] = 'Z';
  },
  // a mermaid's tail: a scaled skirt narrowing to the ankle, and a fin spread wide at its foot
  'mer-tail'(b) {
    const { rows, end } = b, m = Math.round(b.mid);
    for (const i of b.lower) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && (i + j) % 2 === 0) rows[i][j] = 'Z';
    const narrow = [end - 4, end - 3, end - 2];
    narrow.forEach((i, k) => { const half = k === 0 ? 2 : 1; for (const j of range(0, b.width)) if ('CZk'.includes(rows[i]?.[j] ?? '.') && Math.abs(j - m) > half) rows[i][j] = '.'; });
    for (const i of [end - 1, end]) for (const j of range(0, b.width)) if ('CZk'.includes(rows[i][j])) rows[i][j] = '.';
    ['.AAA.', 'AAAAA', 'AA.AA'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, end - 2 + r, m - 2 + c, ch); }));
    put(b, end, m - 3, 'A'); put(b, end, m + 3, 'A');
  },
  // a blacksmith's hammer raised in the right hand, and tongs in the left holding a red-hot horseshoe
  smithing(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i !== undefined) {
      for (const k of [1, 2, 3]) put(b, i - k, j, 'n', '.CS');
      for (const di of [4, 5]) for (const dj of [-1, 0, 1]) put(b, i - di, j + dj, dj === 0 && di === 4 ? 'n' : 'e', '.CS');
    }
    const [gi, gj] = handOf(b, 'left') ?? [];
    if (gi !== undefined) {
      put(b, gi + 1, gj, 'k', '.TSU'); put(b, gi + 2, gj, 'k', '.TSU');
      for (const [di, dj, ch] of [[3, -1, 'o'], [3, 1, 'o'], [4, -1, 'y'], [4, 0, 'o'], [4, 1, 'y']]) put(b, gi + di, gj + dj, ch, '.TSU');
    }
  },
  // a barbell held across in both hands, a plate in the accent colour at each end
  barbell(b) {
    const [i, j] = handOf(b, 'right') ?? [], [, gj] = handOf(b, 'left') ?? [];
    if (i === undefined || gj === undefined) return;
    for (const k of range(j - 2, gj + 3)) put(b, i, k, 'e');
    for (const di of [-2, -1, 0, 1, 2]) { put(b, i + di, j - 2, 'A'); put(b, i + di, gj + 2, 'A'); }
    for (const di of [-1, 0, 1]) { put(b, i + di, j - 1, 'A'); put(b, i + di, gj + 1, 'A'); }
  },
  // a rugby ball held at the left side, its white seam showing
  'rugby-ball'(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    ['.nn.', 'nnwn', 'nnwn', '.nn.'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, i - 2 + r, j - 1 + c, ch); }));
  },
  // a butcher's apron in blue and white stripes, down from the chest
  'butcher-apron'(b) {
    const { rows, torso } = b, legs = rows.map((r, i) => (r.includes('T') ? i : -1)).filter((i) => i >= 0);
    for (const [n, i] of [...torso, ...legs].entries()) {
      if (n < 1) continue;
      const [l, r] = span(rows[i].join(''), 'CT') ?? [0, -1];
      for (let j = l + 2; j <= r - 2; j++) if ('CT'.includes(rows[i][j])) rows[i][j] = j % 2 ? 'A' : 'w';
    }
  },
  // a robot costume's panel of lights on the chest, and darker bands round the body, arms and legs
  'robot-panel'(b) {
    const m = Math.round(b.mid), i1 = b.torso[1];
    ['kkkkk', 'krygk', 'kbkrk', 'kkkkk'].forEach((row, r) => [...row].forEach((ch, c) => put(b, i1 + r, m - 2 + c, ch, 'C')));
    for (const i of [...b.torso.slice(2), ...b.lower]) if ((i - b.firstTop) % 3 === 2) for (const j of range(0, b.width)) put(b, i, j, 'Z', 'CT');
  },
  // a jack-o'-lantern's face on a pumpkin costume, and its ribs
  'pumpkin-face'(b) {
    const m = Math.round(b.mid), { torso } = b;
    for (const i of torso) for (const j of [m - 3, m + 3]) put(b, i, j, 'Z', 'C');
    for (const [r, c] of [[1, -2], [1, 2], [2, -2], [2, -1], [2, 1], [2, 2], [4, -2], [4, 0], [4, 2], [5, -1], [5, 1]]) put(b, torso[r] ?? -1, m + c, 'k', 'CZ');
  },
  // a reindeer's red nose
  'red-nose'(b) { const m = Math.round(b.mid); put(b, b.eyeRow + 1, m, 'r', 'S'); put(b, b.eyeRow + 1, m - 1, 'r', 'S'); },
  // a golf club held in the right hand, its head on the ground, and a white ball by the left foot
  'golf-club'(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i !== undefined) {
      for (const k of range(i + 1, b.end)) put(b, k, j - 1, 'e', '.');
      for (const c of [j - 2, j - 1, j]) put(b, b.end, c, 'e', '.CTSU');
      put(b, b.end - 1, j - 2, 'e', '.');
    }
    const [gi, gj] = handOf(b, 'left') ?? [];
    if (gi !== undefined) put(b, b.end, gj + 2, 'w', '.');
  },
  // a butcher's cleaver in the right hand
  cleaver(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const [di, dj, ch] of [[-1, 0, 'n'], [-2, 0, 'n'], [-3, 0, 'e'], [-3, -1, 'e'], [-4, 0, 'e'], [-4, -1, 'e'], [-5, 0, 'e'], [-5, -1, 'e']]) put(b, i + di, j + dj, ch, '.CS');
  },
  // a string of sausages hanging from the left hand
  sausages(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const k of range(1, 8)) put(b, i + k, j + 1 + (k % 4 === 0 ? 1 : 0), k % 2 ? 'o' : 'n', '.TSU');
  },
  // a grey watering can hanging from the left hand, its spout up
  'watering-can'(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const di of [1, 2, 3]) for (const dj of [-1, 0, 1]) put(b, i + di, j + dj, 'e', '.TSU');
    put(b, i + 1, j, 'k', 'e');
    put(b, i + 2, j + 2, 'e', '.'); put(b, i + 1, j + 2, 'e', '.'); put(b, i, j + 2, 'w', '.');
  },
  // a snowman's coal buttons down the front, and a carrot for a nose
  'snowman-buttons'(b) {
    const m = Math.round(b.mid);
    for (const k of [2, 4, 6]) put(b, b.torso[k] ?? -1, m, 'k', 'C');
    put(b, b.eyeRow + 1, m, 'o', 'S'); put(b, b.eyeRow + 1, m + 1, 'o', 'S');
  },
  // a gingerbread costume's white icing at the neck, wrists and ankles, and three sweets for buttons
  icing(b) {
    const { rows, torso, lower } = b, m = Math.round(b.mid);
    for (const j of range(0, b.width)) put(b, torso[0], j, (j - m) % 2 ? 'w' : 'C', 'C');
    const [l, r] = b.waist;
    for (const j of range(0, b.width)) if ((j < l || j > r) && rows[torso.at(-1) - 1]?.[j] === 'C') put(b, torso.at(-1) - 1, j, 'w', 'C');
    const ankle = lower.at(-2);
    if (ankle !== undefined) for (const j of range(0, b.width)) put(b, ankle, j, 'w', 'C');
    for (const [k, ch] of [[2, 'r'], [3, 'g'], [4, 'y']]) put(b, torso[k] ?? -1, m, ch, 'C');
  },
  // baubles and gold tinsel over a Christmas tree costume
  baubles(b) {
    const { rows } = b;
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) {
      if (rows[i][j] !== 'C') continue;
      if ((i + j * 2) % 7 === 0) rows[i][j] = 'r';
      else if ((i * 3 + j) % 9 === 4) rows[i][j] = 'b';
      else if ((i - j + 99) % 6 === 0) rows[i][j] = 'y';
    }
  },
  // a dinosaur costume's hood, the face showing, with spikes along its top, and a tail at the left side
  'dino-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows, top } = b;
    const [l, r] = span(rows[top - 1] ?? [], 'C') ?? span(rows[top], 'C') ?? [];
    if (l !== undefined) for (let j = l; j <= r; j += 2) put(b, top - 2, j, 'A', '.');
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) for (const [di, dj, ch] of [[1, 1, 'C'], [2, 1, 'C'], [2, 2, 'A'], [3, 2, 'C'], [4, 2, 'C']]) put(b, i + di, j + dj, ch, '.');
  },
  // a cat costume's tail, curling up at the left side
  'cat-tail'(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const [di, dj] of [[2, 1], [3, 1], [3, 2], [2, 2], [1, 2], [0, 2], [-1, 2]]) put(b, i + di, j + dj, 'C', '.');
  },
  // a scarecrow's patches, and straw poking out at the neck, the wrists and the ankles
  straw(b) {
    const { rows, torso, firstTop } = b, m = Math.round(b.mid);
    for (const [r, c] of [[2, -3], [2, -2], [3, -3], [3, -2], [4, 2], [4, 3], [5, 2]]) put(b, torso[r] ?? -1, m + c, 'Z', 'C');
    for (const j of [m - 2, m, m + 2]) put(b, firstTop - 1, j, 'y', 'S.');
    for (const [i, j] of b.hands) put(b, i, j, 'y');
    const knee = b.lower.at(-3);
    if (knee !== undefined) for (const j of range(0, b.width)) if (rows[knee][j] === 'T' && (j + knee) % 3 === 0) rows[knee][j] = 'Z';
    if (b.shoes > 0) for (const j of range(0, b.width)) if (rows[b.shoes - 1][j] === 'T' && j % 2 === 0) rows[b.shoes - 1][j] = 'y';
  },
  // a tiger costume's black stripes, coming in from each edge of the body, the arms and the legs, and on the hood's brow
  'tiger-stripes'(b) {
    const { rows } = b, is = (i, j) => 'CT'.includes(rows[i]?.[j] ?? '.');
    const marks = [];
    for (const i of [...b.torso, ...b.lower]) {
      if ((i - b.firstTop) % 3 !== 1) continue;
      for (const j of range(0, b.width)) if (is(i, j) && (!is(i, j - 1) || !is(i, j - 2) || !is(i, j + 1) || !is(i, j + 2))) marks.push([i, j]);
    }
    for (const [i, j] of marks) rows[i][j] = 'k';
    const m = Math.round(b.mid);
    for (const j of [m - 1, m + 1]) put(b, b.top, j, 'k', 'C');
    put(b, b.top + 1, m, 'k', 'C');
  },
  // a lion costume's mane, big and round the face, darker at its edge, and a tail with a dark tuft at the left side
  mane(b) {
    enclose(b, { shell: 'A', rim: 'Z', window: 'face' });
    const { faceL, faceR, eyeRow, mouthRow } = b;
    for (const i of range(eyeRow - 1, mouthRow + 2)) { put(b, i, faceL - 3, 'Z', '.'); put(b, i, faceR + 3, 'Z', '.'); }
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) for (const [di, dj, ch] of [[1, 1, 'C'], [2, 1, 'C'], [3, 2, 'C'], [4, 2, 'Z'], [5, 2, 'Z']]) put(b, i + di, j + dj, ch, '.');
  },
  // a unicorn costume's hood, the face showing, with a mane in rainbow colours down one side
  'unicorn-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { top, faceR, firstTop } = b;
    [...'roygbp'].forEach((ch, k) => { if (top + k < firstTop) { put(b, top + k, faceR + 1, ch, 'C'); put(b, top + k, faceR + 2, ch, '.C'); } });
  },
  // a bunny costume's hood round the face, and a pink nose
  'bunny-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    if (b.faceLetters !== 'F') put(b, b.mouthRow - 1, Math.round(b.mid), 'A', 'S');
  },
  // a shark costume's hood: grey round the face, a row of white teeth over the brow, and a white belly
  'shark-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { faceL, faceR, eyeRow } = b;
    for (const j of range(faceL - 1, faceR + 2)) put(b, eyeRow - 2, j, (j - faceL) % 2 ? 'C' : 'w', 'C');
    const m = Math.round(b.mid);
    for (const i of b.torso.slice(1)) for (const j of [m - 1, m, m + 1]) put(b, i, j, 'w', 'C');
  },
  // a tiger costume's hood round the face, and a striped tail at the left side
  'tiger-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) for (const [di, dj, ch] of [[1, 1, 'C'], [2, 1, 'k'], [3, 2, 'C'], [4, 2, 'k'], [5, 2, 'C']]) put(b, i + di, j + dj, ch, '.');
  },
  // a flamenco dress's frills in rows down the skirt, and a red flower in the hair, where there is hair beside the brow
  frills(b) {
    const { rows } = b;
    for (const i of b.lower) if ((i - b.lastTop) % 3 === 0) for (const j of range(0, b.width)) if (rows[i][j] === 'C' || rows[i][j] === 'Z') rows[i][j] = 'k';
    for (const [i, j] of [[b.top + 1, b.faceR + 1], [b.top + 1, b.faceR + 2], [b.top + 2, b.faceR + 1], [b.top + 2, b.faceR + 2]]) put(b, i, j, 'r', 'H');
  },
  // a decorator's paint, a few spots of one colour on white overalls
  'paint-drips'(b) {
    const m = Math.round(b.mid), { torso, lower } = b;
    for (const [i, j] of [[torso[2], m - 2], [torso[3], m + 2], [lower[3], m + 2]]) put(b, i ?? -1, j, 'A', 'CT');
  },
  // a dinner jacket's white shirt front in a V, and a black bow tie at its collar
  'dress-shirt'(b) {
    const m = Math.round(b.mid), { torso } = b;
    for (const [k, row] of ['.www.', 'wkkkw', '.www.', '..w..'].entries()) [...row].forEach((ch, c) => { if (ch !== '.') put(b, torso[k] ?? -1, m - 2 + c, ch, 'C'); });
  },
  // a white flower in the buttonhole, on its green stem
  buttonhole(b) {
    const m = Math.round(b.mid), [, i1, i2] = b.torso;
    put(b, i1, m + 3, 'Z', 'C'); put(b, i1, m + 2, 'Z', 'C'); put(b, i2, m + 3, 'g', 'C');
  },
  // a DJ's headphones, a band over the head and a red cup on each ear, and a record held at the left side
  'dj-kit'(b) {
    const { top, eyeRow, faceL, faceR } = b;
    for (const j of range(faceL, faceR + 1)) put(b, top - 1, j, 'k', '.H');
    for (const i of [eyeRow - 1, eyeRow, eyeRow + 1]) { put(b, i, faceL - 1, 'r'); put(b, i, faceR + 1, 'r'); }
    for (const i of range(top, eyeRow - 1)) { put(b, i, faceL - 1, 'k', '.H'); put(b, i, faceR + 1, 'k', '.H'); }
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) ['.kkk.', 'kkkkk', 'kkrkk', 'kkkkk', '.kkk.'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, i - 2 + r, j - 2 + c, ch); }));
  },
  // a gamer's headset, a band over the head, a cup on each ear and a microphone to the mouth, and a controller held in both hands
  headset(b) {
    const { top, eyeRow, faceL, faceR, mouthRow } = b;
    for (const j of range(faceL, faceR + 1)) put(b, top - 1, j, 'k', '.H');
    for (const i of range(top, eyeRow)) { put(b, i, faceL - 1, 'k', '.H'); put(b, i, faceR + 1, 'k', '.H'); }
    for (const i of [eyeRow, eyeRow + 1]) { put(b, i, faceL - 1, 'A'); put(b, i, faceR + 1, 'A'); }
    put(b, eyeRow + 2, faceL - 1, 'k'); put(b, mouthRow, faceL, 'k', 'SH');
    const [ri, rj] = handOf(b, 'right') ?? [], [li, lj] = handOf(b, 'left') ?? [];
    if (ri === undefined || li === undefined) return;
    const i = Math.max(ri, li);
    for (const j of range(rj + 1, lj)) put(b, i - 1, j, 'e');
    for (const j of [rj + 1, rj + 2, lj - 2, lj - 1]) put(b, i, j, 'e');
    put(b, i - 1, rj + 2, 'k'); put(b, i - 1, lj - 2, 'r'); put(b, i - 1, lj - 3, 'g');
  },
  // a school crossing patrol's round sign on a pole, held up in the right hand
  lollipop(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1;
    for (const k of range(b.top + 2, i + 2)) put(b, k, c, 'w', '.CS');
    ['.rrr.', 'rwwwr', 'rwkwr', 'rwwwr', '.rrr.'].forEach((row, r) => [...row].forEach((ch, cc) => { if (ch !== '.') put(b, b.top - 3 + r, c - 1 + cc, ch, '.H'); }));
  },
  // a paint roller on a long handle held up in the right hand, wet with paint, and a tin of it in the left
  roller(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i !== undefined) {
      for (const k of [1, 2, 3, 4, 5, 6, 7]) put(b, i - k, j - 1, 'n', '.');
      for (const [di, dj, ch] of [[-8, -1, 'e'], [-8, 0, 'e'], [-9, 0, 'e'], [-10, -2, 'k'], [-10, -1, 'A'], [-10, 0, 'A'], [-10, 1, 'A'], [-10, 2, 'A'], [-10, 3, 'k'], [-11, -2, 'k'], [-11, -1, 'A'], [-11, 0, 'A'], [-11, 1, 'A'], [-11, 2, 'A'], [-11, 3, 'k']]) put(b, i + di, j + dj, ch, '.CSH');
    }
    const [i2, j2] = handOf(b, 'left') ?? [];
    if (i2 !== undefined) for (const [di, dj, ch] of [[1, 0, 'e'], [1, 1, 'e'], [1, 2, 'e'], [2, 0, 'e'], [2, 1, 'A'], [2, 2, 'e'], [3, 0, 'e'], [3, 1, 'e'], [3, 2, 'e']]) put(b, i2 + di, j2 + dj - 1, ch, '.T');
  },
  // a Christmas jumper's band of little white zigzags, like snowflakes, across the chest between green lines
  snowflakes(b) {
    const { torso } = b;
    for (const j of range(0, b.width)) { put(b, torso[1], j, 'G', 'C'); put(b, torso[4] ?? -1, j, 'G', 'C'); }
    for (const j of range(0, b.width)) { if (j % 3 === 1) { put(b, torso[2], j, 'w', 'C'); put(b, torso[3], j - 1, 'w', 'C'); put(b, torso[3], j + 1, 'w', 'C'); } }
  },
  // a ladybird costume's black spots, and the line down the middle where its wings part
  'ladybird-spots'(b) {
    const m = Math.round(b.mid), { torso } = b;
    for (const i of torso.slice(1)) put(b, i, m, 'k', 'C');
    for (const [k, d] of [[1, 2], [3, 3], [3, 2], [4, 2], [4, 3], [6, 2]]) { put(b, torso[k] ?? -1, m - d, 'k', 'C'); put(b, torso[k] ?? -1, m + d, 'k', 'C'); }
  },
  // a penguin costume's hood round the face, an orange beak over the brow, and a white front
  'penguin-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid), { eyeRow, torso } = b;
    for (const j of [m - 1, m, m + 1]) put(b, eyeRow - 2, j, 'A', 'C');
    put(b, eyeRow - 3, m, 'A', 'C');
    torso.forEach((i, k) => { if (k >= 1) for (const j of range(m - 2, m + 3)) put(b, i, j, 'Z', 'C'); });
  },
  // a panda costume's white hood, black patches either side of the face, and black shoulders and arms
  'panda-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { eyeRow, faceL, faceR, torso } = b, [l, r] = b.waist;
    for (const i of [eyeRow, eyeRow + 1]) { put(b, i, faceL - 1, 'k', 'C'); put(b, i, faceR + 1, 'k', 'C'); }
    torso.forEach((i, k) => { for (const j of range(0, b.width)) if (b.rows[i][j] === 'C' && (k === 0 || j < l || j > r)) b.rows[i][j] = 'k'; });
  },
  // a nutcracker's painted red cheeks
  'rosy-cheeks'(b) { if (b.faceLetters === 'F') return; put(b, b.eyeRow + 1, b.faceL, 'r', 'S'); put(b, b.eyeRow + 1, b.faceR, 'r', 'S'); },
  // a fencer's foil raised in the right hand, its bell guard at the hand, and the mesh mask held in the left
  foil(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i !== undefined) {
      for (const dj of [-1, 0, 1]) put(b, i - 1, j + dj, 'e', '.CS');
      for (const k of range(2, 10)) put(b, i - k, j, 'A', '.CSH');
    }
    const [i2, j2] = handOf(b, 'left') ?? [];
    if (i2 !== undefined) ['.kkk.', 'kZZZk', 'kZZZk', 'kZZZk', '.kkk.'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, i2 - 2 + r, j2 - 1 + c, ch, '.CT'); }));
  },
  // a musketeer's tabard: a white collar, and a white cross on the chest with its arms ending in points
  'tabard-cross'(b) {
    const m = Math.round(b.mid), { torso, firstTop } = b;
    for (const j of range(0, b.width)) put(b, firstTop, j, 'w', 'C');
    for (const i of torso.slice(1, 6)) put(b, i, m, 'A', 'C');
    for (const j of [m - 2, m - 1, m + 1, m + 2]) put(b, torso[2] ?? -1, j, 'A', 'C');
    for (const j of [m - 1, m + 1]) { put(b, torso[1] ?? -1, j, 'A', 'C'); put(b, torso[5] ?? -1, j, 'A', 'C'); }
  },
  // a Christmas pudding costume: white icing poured over the top, dripping down, and fruit through the rest
  'pudding-icing'(b) {
    const { rows, torso } = b;
    for (const [k, i] of torso.entries()) for (const j of range(0, b.width)) {
      if (rows[i][j] !== 'C') continue;
      if (k < 2 || (k === 2 && j % 2 === 0) || (k === 3 && j % 4 === 1)) rows[i][j] = 'A';
      else if ((i * 3 + j * 5) % 7 === 0) rows[i][j] = 'k';
    }
  },
  // a present costume: a gold ribbon down the front and across it
  'gift-ribbon'(b) {
    const m = Math.round(b.mid), { torso } = b;
    for (const i of torso) put(b, i, m, 'A', 'C');
    const t = torso[Math.floor(torso.length / 2)];
    for (const j of range(0, b.width)) put(b, t, j, 'A', 'C');
  },
  // a candy cane costume's red stripes, running slantwise, and a candy cane held up in the right hand
  'candy-stripes'(b) {
    const { rows } = b;
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && (i + j) % 4 < 2) rows[i][j] = 'r';
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1;
    for (const k of range(1, 8)) put(b, i - k, c, k % 2 ? 'r' : 'w', '.CS');
    for (const [di, dj, ch] of [[-8, 0, 'w'], [-9, 1, 'r'], [-9, 2, 'w'], [-8, 3, 'r'], [-7, 3, 'w']]) put(b, i + di, c + dj, ch, '.CSH');
  },
  // a punk's mohawk: the hair shaved at the sides and a crest of coloured spikes along the top
  mohawk(b) {
    const { rows, top, eyeRow, faceL, faceR } = b, m = Math.round(b.mid);
    for (const i of range(0, rows.length)) for (const j of range(0, b.width)) {
      if (rows[i][j] !== 'H' || moustache(b, i, j)) continue;
      rows[i][j] = i >= eyeRow || j < faceL || j > faceR ? '.' : Math.abs(j - m) <= 1 ? 'Z' : 'S';
    }
    for (const j of [m - 1, m, m + 1]) put(b, top, j, 'Z', 'S');
    for (const [i, j] of [[top - 1, m - 1], [top - 1, m], [top - 1, m + 1], [top - 2, m], [top - 2, m - 1], [top - 3, m]]) put(b, i, j, 'Z', '.');
  },
  // a Morris dancer's bells at the shins, and a white handkerchief flying from each hand
  'morris-bells'(b) {
    const { rows, shoes } = b;
    if (shoes > 0) for (const i of [shoes - 3, shoes - 2]) for (const j of range(0, b.width)) if (rows[i][j] === 'T') rows[i][j] = (i + j) % 2 ? 'y' : 'Z';
    for (const side of ['right', 'left']) {
      const [i, j] = handOf(b, side) ?? [];
      if (i === undefined) continue;
      const out = side === 'right' ? -1 : 1;
      for (const [di, dj] of [[-1, 1], [-2, 1], [-2, 2], [-3, 2]]) put(b, i + di, j + dj * out, 'w', '.');
    }
  },
  // a dalmatian costume's hood with black ears hanging down each side, and black spots over the white
  'dalmatian-spots'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows, eyeRow, faceL, faceR } = b;
    for (const i of [eyeRow - 1, eyeRow, eyeRow + 1, eyeRow + 2]) { put(b, i, faceL - 2, 'k', 'C.'); put(b, i, faceR + 2, 'k', 'C.'); }
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && (i * 5 + j * 7) % 9 === 0) rows[i][j] = 'k';
  },
  // a cow costume's hood, and big black patches over the white
  'cow-patches'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    const blobs = [[2, -3], [3, -3], [3, -2], [2, 2], [5, 1], [5, 2], [6, 2], [6, 3], [1, 3]];
    const m = Math.round(b.mid);
    for (const [k, d] of blobs) put(b, b.torso[k] ?? -1, m + d, 'k', 'C');
    for (const i of b.lower.slice(1, 3)) for (const j of range(0, b.width)) if (rows[i][j] === 'T' && j < m) rows[i][j] = 'k';
  },
  // a sheep costume's woolly hood and body, white and cream in turn, with black ears out at the sides
  fleecy(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows, eyeRow, faceL, faceR } = b;
    for (const i of range(0, rows.length)) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && (i + j) % 2 === 0) rows[i][j] = 'Z';
    for (const j of [faceL - 2, faceL - 3]) put(b, eyeRow, j, 'k', '.CZ');
    for (const j of [faceR + 2, faceR + 3]) put(b, eyeRow, j, 'k', '.CZ');
  },
  // a fox costume's hood round the face, a white front, and a bushy tail with a white tip at the left side
  'fox-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid);
    b.torso.forEach((i, k) => { if (k >= 1) for (const j of range(m - 1, m + 2)) put(b, i, j, 'Z', 'C'); });
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) for (const [di, dj, ch] of [[0, 1, 'C'], [1, 1, 'C'], [1, 2, 'C'], [2, 1, 'C'], [2, 2, 'C'], [3, 2, 'C'], [3, 1, 'C'], [4, 2, 'Z'], [4, 1, 'Z']]) put(b, i + di, j + dj, ch, '.');
  },
  // a frog costume's green hood round the face and a pale belly
  'frog-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid);
    b.torso.forEach((i, k) => { const w = k === 0 ? -1 : k === 1 ? 1 : 2; for (const j of range(m - w, m + w + 1)) put(b, i, j, 'Z', 'C'); });
  },
  // a pig costume's hood round the face, its snout over the brow, and a curly tail at the left side
  'pig-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid), { eyeRow } = b;
    for (const [d, ch] of [[-1, 'A'], [0, 'A'], [1, 'A']]) { put(b, eyeRow - 2, m + d, ch, 'C'); put(b, eyeRow - 3, m + d, 'A', 'C'); }
    put(b, eyeRow - 2, m - 1, 'k', 'A'); put(b, eyeRow - 2, m + 1, 'k', 'A');
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) for (const [di, dj] of [[0, 1], [0, 2], [-1, 2], [-1, 1]]) put(b, i + di, j + dj, 'A', '.');
  },
  // a chicken costume's white hood round the face, a yellow beak over the brow and a red wattle under the chin
  'chicken-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid), { eyeRow, firstTop } = b;
    for (const j of [m - 1, m, m + 1]) put(b, eyeRow - 2, j, 'Z', 'C');
    put(b, eyeRow - 3, m, 'Z', 'C');
    put(b, firstTop, m, 'A', 'C'); put(b, firstTop + 1, m, 'A', 'C');
  },
  // a mouse costume's grey hood round the face, and a long thin pink tail curling at the left side
  'mouse-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) for (const [di, dj] of [[1, 1], [2, 1], [3, 2], [4, 2], [5, 2], [5, 1]]) put(b, i + di, j + dj, 'A', '.');
  },
  // a butterfly's big wings either side, over the sleeves: orange, with white spots and a black vein between the pairs
  'butterfly-wings'(b) {
    const { torso } = b, [l, r] = span(b.rows[torso[1]], 'CSAZ'), t = torso[0];
    const shape = [[t - 3, 'AA.'], [t - 2, 'wAA'], [t - 1, 'AAA'], [t, 'AwA'], [t + 1, 'AAA'], [t + 2, 'kkA'], [t + 3, 'AAA'], [t + 4, 'wAA'], [t + 5, 'AA.']];
    for (const [i, cells] of shape) [...cells].forEach((ch, k) => { if (ch === '.') return; put(b, i, l - 2 + k, ch, '.C'); put(b, i, r + 2 - k, ch, '.C'); });
  },
  // an owl costume's hood with a pale face round the face, and a speckled pale front
  'owl-hood'(b) {
    enclose(b, { shell: 'C', rim: 'Z', window: 'face' });
    const m = Math.round(b.mid);
    b.torso.forEach((i, k) => { if (k >= 1) for (const j of range(m - 2, m + 3)) put(b, i, j, (i + j) % 3 === 0 ? 'n' : 'Z', 'C'); });
  },
  // a giraffe costume's brown patches over the yellow, and its little horns on the hood
  'giraffe-patches'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && ((i % 3 === 0 && j % 3 === 1) || (i % 3 === 1 && j % 3 === 1) || (i % 3 === 1 && j % 3 === 2))) rows[i][j] = 'A';
  },
  // a cheerleader's short skirt, white at its hem
  'cheer-skirt'(b) {
    skirt(b, { knee: true });
    const hem = b.lower.filter((i) => b.rows[i].includes('C')).at(-1);
    if (hem !== undefined) for (const j of range(0, b.width)) put(b, hem, j, 'A', 'C');
  },
  // a white V on the front of a cheerleader's top
  'cheer-v'(b) { const m = Math.round(b.mid), [i0, i1, i2] = b.torso; for (const [i, d] of [[i0, 2], [i1, 1]]) { put(b, i, m - d, 'A', 'C'); put(b, i, m + d, 'A', 'C'); } put(b, i2, m, 'A', 'C'); },
  // a cheerleader's pom-poms, one in each hand
  'pom-poms'(b) {
    for (const side of ['left', 'right']) {
      const [i, j] = handOf(b, side) ?? [];
      if (i === undefined) continue;
      const out = side === 'right' ? -1 : 1;
      for (const [di, dj] of [[-1, 0], [0, 0], [1, 0], [2, 0], [0, out], [1, out], [-1, out], [0, 2 * out], [1, 2 * out], [0, -out], [1, -out]]) put(b, i + di, j + dj, 'Z', '.CS');
    }
  },
  // a donkey costume's hood round the face, a dark mane down the crown, a pale muzzle over the brow, and a pale belly
  'donkey-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid), { top, eyeRow } = b;
    for (const i of range(top - 1, eyeRow - 3)) put(b, i, m, 'A', 'C');
    for (const j of [m - 1, m, m + 1]) { put(b, eyeRow - 2, j, 'Z', 'C'); put(b, eyeRow - 3, j, 'Z', 'C'); }
    put(b, eyeRow - 2, m - 1, 'k', 'Z'); put(b, eyeRow - 2, m + 1, 'k', 'Z');
    b.torso.forEach((i, k) => { if (k >= 2) for (const j of range(m - 1, m + 2)) put(b, i, j, 'Z', 'C'); });
  },
  // a zebra costume's black stripes in chevrons down a white body, and a black mane down the crown of its hood
  'zebra-stripes'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows, top, eyeRow } = b, m = Math.round(b.mid);
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && (i + Math.abs(j - m)) % 3 === 0) rows[i][j] = 'k';
    for (const i of range(top - 1, eyeRow - 1)) put(b, i, m, 'k', 'C');
  },
  // a ghost's white sheet over the head and all: the eyes looking out of two holes, a round dark mouth, its hem in points
  'ghost-sheet'(b) {
    enclose(b, { shell: 'C', window: 'eyes' });
    const { rows, eyeRow, mouthRow, faceL, faceR } = b, m = Math.round(b.mid), outline = b.faceLetters === 'F';
    // each hole shows an eye and the skin on its outer side; the sheet covers the rest
    const eyes = range(faceL, faceR + 1).filter((j) => rows[eyeRow][j] === 'k'), holes = outline ? [] : [eyes[0] - 1, ...eyes, eyes.at(-1) + 1];
    for (const j of range(faceL, faceR + 1)) if (!holes.includes(j)) rows[eyeRow][j] = 'C';
    if (outline) { put(b, eyeRow, m - 2, 'k'); put(b, eyeRow, m + 2, 'k'); }
    for (const [i, j] of [[mouthRow, m - 1], [mouthRow, m], [mouthRow + 1, m - 1], [mouthRow + 1, m]]) put(b, i, j, 'k', 'C');
    const hem = rows.map((r, i) => (r.includes('C') ? i : -1)).filter((i) => i >= 0).at(-1);
    if (hem !== undefined) for (const j of range(0, b.width)) if (rows[hem][j] === 'C' && j % 2 === 1) rows[hem][j] = '.';
  },
  // a spider costume's hood, red eyes along its brow, and four legs out each side, bent down at the knee
  'spider-legs'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows, top, faceL, faceR } = b;
    for (const j of range(faceL, faceR + 1)) if ((j - faceL) % 2 === 0) put(b, top, j, 'A', 'C');
    for (const [k, i] of b.torso.slice(0, 4).entries()) {
      const [l, r] = span(rows[i + 1] ?? rows[i], 'CS') ?? [];
      if (l === undefined) continue;
      for (const [di, dj] of [[0, 1], [0, 2], [1, 3], [2, 3]]) { put(b, i - 1 + k + di, l - dj, 'Z', '.'); put(b, i - 1 + k + di, r + dj, 'Z', '.'); }
    }
  },
  // an alien costume's green hood, its big dark eyes on top of the head
  'alien-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { top, faceL, faceR } = b;
    for (const j of [faceL, faceL + 1, faceR - 1, faceR]) { put(b, top, j, 'k', 'C'); put(b, top + 1, j, 'k', 'C'); }
  },
  // a monkey costume's brown hood, a pale rim round the face, round ears out at the sides, a pale belly and a curling tail
  'monkey-hood'(b) {
    enclose(b, { shell: 'C', rim: 'Z', window: 'face' });
    const { eyeRow, faceL, faceR } = b, m = Math.round(b.mid);
    for (const i of [eyeRow - 1, eyeRow, eyeRow + 1]) { put(b, i, faceL - 3, 'C', '.'); put(b, i, faceR + 3, 'C', '.'); }
    put(b, eyeRow, faceL - 3, 'Z'); put(b, eyeRow, faceR + 3, 'Z');
    b.torso.forEach((i, k) => { if (k >= 2) for (const j of range(m - 1, m + 2)) put(b, i, j, 'Z', 'C'); });
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) for (const [di, dj] of [[1, 1], [2, 1], [3, 2], [2, 3], [1, 3], [0, 3]]) put(b, i + di, j + dj, 'C', '.');
  },
  // a banana costume: a yellow skin over the head and all, the face looking out, darker lines down it
  'banana-skin'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid);
    for (const i of [...b.torso, ...b.lower]) for (const j of [m - 3, m + 3]) put(b, i, j, 'A', 'CT');
  },
  // a strawberry costume: a red hood and body, pale seeds dotted over it
  'strawberry-seeds'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && (i % 2 === 0 ? j % 3 === 0 : j % 3 === 2)) rows[i][j] = 'A';
  },
  // a carrot costume: an orange hood and body, short darker ridges across it, left and right in turn
  'carrot-ridges'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (const [k, i] of [...b.torso, ...b.lower].entries()) {
      if (k % 3 !== 1) continue;
      const [l, r] = span(rows[i], 'CT') ?? [];
      if (l === undefined) continue;
      for (const j of k % 6 === 1 ? [l, l + 1, l + 2] : [r - 2, r - 1, r]) put(b, i, j, 'A', 'CT');
    }
  },
  // a pineapple costume: a golden hood and body, criss-crossed in brown
  'pineapple-skin'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && ((i + j) % 3 === 0 || (i - j + 60) % 3 === 0)) rows[i][j] = 'A';
  },
  // a cupcake costume: a hood of pink icing dripping over the shoulders, and a paper case in stripes round the body
  'cupcake-case'(b) {
    enclose(b, { shell: 'A', window: 'face' });
    const { rows } = b, [t0, t1] = b.torso;
    for (const j of range(0, b.width)) { put(b, t0, j, 'A', 'C'); if (j % 2 === 0) put(b, t1, j, 'A', 'C'); }
    for (const i of [...b.torso.slice(2), ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && j % 2 === 1) rows[i][j] = 'Z';
  },
  // a burger costume: a sesame bun for a hood, then lettuce, cheese, the burger and tomato in bands down the body, the lower bun below
  burger(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows, top, eyeRow } = b;
    for (const i of range(top - 1, eyeRow - 1)) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && (i * 2 + j) % 4 === 0) rows[i][j] = 'w';
    // on a short body the cheese and half the burger are left out
    const long = b.torso.length >= 6, bands = long ? ['Z', 'y', 'A', 'A', 'r'] : ['Z', 'A', 'r'];
    b.torso.slice(long ? 1 : 0).slice(0, bands.length).forEach((i, k) => { for (const j of range(0, b.width)) if (rows[i][j] === 'C' && !(bands[k] === 'Z' && j % 2)) rows[i][j] = bands[k]; });
  },
  // a hot dog costume: a bun round the face and body, a sausage down the front with a zigzag of mustard along it
  'hot-dog'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid);
    for (const [k, i] of [...b.torso, ...b.lower].entries()) for (const j of [m - 1, m, m + 1]) put(b, i, j, j === m - 1 + (k % 3) ? 'Z' : 'A', 'CT');
  },
  // an avocado costume: dark green skin, a pale green front, and the big brown stone in its middle
  avocado(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid), body = [...b.torso, ...b.lower.slice(0, 3)], mid = Math.floor(body.length / 2);
    body.forEach((i, k) => { const w = k === 0 || k === body.length - 1 ? 1 : 2; for (const j of range(m - w, m + w + 1)) put(b, i, j, 'Z', 'CT'); });
    for (const i of [body[mid - 1], body[mid], body[mid + 1]]) for (const j of [m - 1, m, m + 1]) put(b, i, j, 'A', 'Z');
  },
  // a fried egg costume: white all over, a round yellow yolk on the chest
  'fried-egg'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid), [, t1, t2, t3, t4] = b.torso;
    for (const [i, w] of [[t1, 1], [t2, 2], [t3, 2], [t4, 1]]) if (i !== undefined) for (const j of range(m - w, m + w + 1)) put(b, i, j, 'A', 'C');
    put(b, t2, m - 1, 'w', 'A');
  },
  // a sweetcorn costume: rows of yellow kernels, and green leaves of husk down each side
  'corn-cob'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (const i of [...b.torso, ...b.lower]) {
      for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && (i % 2 === 0 || j % 2 === 0)) rows[i][j] = 'A';
      const [l, r] = span(rows[i], 'CTA') ?? [];
      if (l !== undefined && i <= b.lower[Math.min(3, b.lower.length - 1)]) { put(b, i, l, 'Z'); put(b, i, r, 'Z'); }
    }
  },
  // a parrot costume: a red hood and body, a hooked pale beak over the brow, and wings of blue and yellow feathers at the arms
  'parrot-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { eyeRow, torso } = b, m = Math.round(b.mid), [l, r] = span(b.rows[torso[1]], 'CS'), t = torso[0];
    for (const [i, j] of [[eyeRow - 3, m - 1], [eyeRow - 3, m], [eyeRow - 2, m], [eyeRow - 2, m + 1]]) put(b, i, j, 'w', 'C');
    put(b, eyeRow - 2, m - 1, 'k', 'C');
    const shape = [[t, 'yy.'], [t + 1, 'yyy'], [t + 2, 'Ayy'], [t + 3, 'AAy'], [t + 4, 'AAA'], [t + 5, '.AA'], [t + 6, '..A']];
    for (const [i, cells] of shape) [...cells].forEach((ch, k) => { if (ch === '.') return; put(b, i, l - 1 + k, ch, '.C'); put(b, i, r + 1 - k, ch, '.C'); });
  },
  // a chick costume: a yellow hood and body, a broad orange beak over the brow
  'chick-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { eyeRow, faceL, faceR } = b;
    for (const j of range(faceL, faceR + 1)) { put(b, eyeRow - 2, j, 'A', 'C'); if (j > faceL && j < faceR) put(b, eyeRow - 3, j, 'A', 'C'); }
    put(b, eyeRow - 4, faceL + 1, 'k', 'C'); put(b, eyeRow - 4, faceR - 1, 'k', 'C');
  },
  // a raccoon costume: a grey hood, a dark mask over the eyes, a pale rim round the face, and a ringed tail at the left side
  'raccoon-hood'(b) {
    enclose(b, { shell: 'C', rim: 'Z', window: 'face' });
    const { rows, eyeRow, faceL, faceR } = b, m = Math.round(b.mid);
    for (const j of range(faceL, faceR + 1)) if (j !== m && rows[eyeRow - 1][j] === 'S') rows[eyeRow - 1][j] = 'A';
    for (const j of [faceL, faceR]) if (rows[eyeRow][j] === 'S') rows[eyeRow][j] = 'A';
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) for (const [k, [di, dj]] of [[0, 1], [1, 1], [1, 2], [2, 2], [3, 2], [3, 3], [4, 3], [5, 3]].entries()) put(b, i + di, j + dj, k % 2 ? 'A' : 'C', '.');
  },
  // a skunk costume: a black hood and body, a white stripe from the brow over the crown, and a big bushy tail edged in white up beside the left side
  'skunk-tail'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid);
    for (const i of range(b.top - 1, b.eyeRow - 1)) for (const j of [m - 1, m]) put(b, i, j, 'Z', 'C');
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const k of range(b.torso[0] - 1, i + 2)) { put(b, k, j + 1, 'C', '.'); put(b, k, j + 2, 'Z', '.'); put(b, k, j + 3, 'C', '.'); }
    for (const [di, dj] of [[-1, 2], [-1, 3], [-2, 3]]) put(b, b.torso[0] + di, j + dj, 'Z', '.');
  },
  // a squirrel costume: a red-brown hood and body, a pale belly, and a big bushy tail curling up the left side past the shoulder
  'squirrel-tail'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid);
    b.torso.forEach((i, k) => { if (k >= 1) for (const j of range(m - 1, m + 2)) put(b, i, j, 'Z', 'C'); });
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const k of range(b.top + 1, i + 2)) for (const c of [j + 1, j + 2, j + 3]) put(b, k, c, 'C', '.');
    for (const c of [j + 1, j + 2]) put(b, b.top, c, 'C', '.');
    put(b, b.top + 1, j + 1, 'A', 'C'); put(b, b.top + 2, j + 2, 'A', 'C');
  },
  // a badger costume: a grey body, and a black hood with a broad white stripe from the brow over the crown and white edges round the face
  'badger-hood'(b) {
    enclose(b, { shell: 'A', rim: 'Z', window: 'face' });
    const m = Math.round(b.mid);
    for (const i of range(b.top - 2, b.eyeRow - 1)) for (const j of [m - 1, m, m + 1]) put(b, i, j, 'Z', 'A');
  },
  // a walrus costume: a grey-brown hood, whiskers over the brow, and two long white tusks hanging down the chest
  'walrus-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { eyeRow, firstTop } = b, m = Math.round(b.mid);
    for (const j of [m - 2, m - 1, m, m + 1]) put(b, eyeRow - 2, j, 'Z', 'C');
    for (const i of range(firstTop, firstTop + 4)) for (const j of [m - 2, m + 2]) put(b, i, j, 'w', 'C');
  },
  // a dog costume: a brown hood, long floppy ears hanging at the sides, a black nose over the brow, and a pale front
  'dog-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { top, eyeRow, faceL, faceR } = b, m = Math.round(b.mid);
    for (const i of range(top, eyeRow + 4)) for (const [j, w] of [[faceL - 2, 'A'], [faceL - 3, 'A'], [faceR + 2, 'A'], [faceR + 3, 'A']]) put(b, i, j, w, '.CS');
    for (const j of [m - 1, m]) put(b, eyeRow - 2, j, 'k', 'C');
    b.torso.forEach((i, k) => { if (k >= 1) for (const j of range(m - 1, m + 2)) put(b, i, j, 'Z', 'C'); });
  },
  // a leopard costume: a golden hood and body covered in dark spots
  'leopard-spots'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (let i = b.top - 1; i <= b.end; i++) for (const j of range(0, b.width)) if ('CT'.includes(rows[i]?.[j]) && (i * 2 + j * 3) % 7 === 0) rows[i][j] = 'A';
  },
  // a watermelon costume: a green striped rind for a hood, and a red front with black seeds
  watermelon(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (let i = b.top - 1; i < b.firstTop; i++) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && j % 2 === 0) rows[i][j] = 'Z';
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j])) rows[i][j] = (i * 3 + j) % 5 === 0 && i <= b.lastTop ? 'k' : 'A';
  },
  // a pizza slice costume: a crust over the head, and cheese with round red slices of pepperoni down the front
  pizza(b) {
    enclose(b, { shell: 'Z', window: 'face' });
    const { rows } = b;
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && ((i % 4 === 1 && j % 4 === 1) || (i % 4 === 3 && j % 4 === 3))) rows[i][j] = 'A';
  },
  // a popcorn costume: a box in red and white stripes, and white popcorn heaped round the face
  popcorn(b) {
    enclose(b, { shell: 'w', window: 'face' });
    const { rows } = b;
    for (let i = b.top - 1; i < b.firstTop; i++) for (const j of range(0, b.width)) if (rows[i][j] === 'w' && (i + j) % 3 === 0) rows[i][j] = 'y';
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && j % 2 === 1) rows[i][j] = 'w';
  },
  // an ice cream costume: a pink scoop for a hood, and a wafer cone criss-crossed down the body
  'ice-cream'(b) {
    enclose(b, { shell: 'A', window: 'face' });
    const { rows } = b, [t0] = b.torso;
    for (const j of range(0, b.width)) if (rows[t0][j] === 'C' && j % 2 === 0) rows[t0][j] = 'A';
    for (const i of [...b.torso.slice(1), ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && ((i + j) % 3 === 0 || (i - j + 60) % 3 === 0)) rows[i][j] = 'Z';
  },
  // a clownfish costume: an orange hood and body with white bands edged in black, and a fin on top of the hood
  'clownfish-bands'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b, body = [...b.torso, ...b.lower], bands = [1, Math.floor(body.length / 2)];
    for (const k of bands) {
      for (const [d, ch] of [[-1, 'k'], [0, 'w'], [1, 'w'], [2, 'k']]) { const i = body[k + d]; if (i !== undefined) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j])) rows[i][j] = ch; }
    }
  },
  // a bear costume: a brown hood with round ears, a pale muzzle with a black nose over the brow, and a round pale tummy
  'bear-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { eyeRow } = b, m = Math.round(b.mid), [, t1, t2, t3, t4] = b.torso;
    for (const j of [m - 1, m]) { put(b, eyeRow - 3, j, 'Z', 'C'); put(b, eyeRow - 2, j, 'k', 'C'); }
    for (const [i, w] of [[t1, 1], [t2, 2], [t3, 2], [t4, 1]]) if (i !== undefined) for (const j of range(m - w, m + w + 1)) put(b, i, j, 'Z', 'C');
  },
  // a devil costume: a red hood and body, and a pointed tail curling up at the left side
  'devil-tail'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b, i = b.lower[1] ?? b.torso.at(-1), [, r] = span(rows[i], 'CTU') ?? [];
    if (r === undefined) return;
    for (const [di, dj, ch] of [[0, 1, 'C'], [0, 2, 'C'], [-1, 3, 'C'], [-2, 3, 'C'], [-3, 3, 'k'], [-3, 2, 'k'], [-3, 4, 'k'], [-4, 3, 'k']]) put(b, i + di, r + dj, ch, '.');
  },
  // a sunflower costume: the face in a ring of yellow petals round a brown middle, and a green stalk of a body with leaves at the arms
  sunflower(b) {
    enclose(b, { shell: 'Z', window: 'face' });
    const { top, firstTop, faceL, faceR } = b;
    const i0 = top - 2, i1 = firstTop, j0 = faceL - 3, j1 = faceR + 3;
    for (let i = i0 - 1; i <= i1 + 1; i++) for (let j = j0 - 1; j <= j1 + 1; j++) {
      if (i >= top - 1 && i <= firstTop - 1 && j >= faceL - 1 && j <= faceR + 1) continue;
      const out = i < i0 || i > i1 || j < j0 || j > j1, corner = (i <= i0 || i >= i1) && (j <= j0 || j >= j1);
      if (corner) continue;
      if (!out || (i + j) % 2 === 0) put(b, i, j, 'A', '.CTHS');
    }
    for (const i of b.torso.slice(1, 3)) { const [l, r] = span(b.rows[i], 'CS') ?? []; if (l !== undefined) { put(b, i, l - 1, 'G', '.'); put(b, i, r + 1, 'G', '.'); } }
  },
  // a cactus costume: a green hood and body with pale spines dotted over it, and a pink flower on top
  'cactus-spines'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (let i = b.top - 1; i <= b.end; i++) for (const j of range(0, b.width)) if ('CT'.includes(rows[i]?.[j]) && (i % 3 === 0) && (j % 3 === 1)) rows[i][j] = 'w';
    for (let i = b.top - 1; i <= b.end; i++) for (const j of range(0, b.width)) if ('CT'.includes(rows[i]?.[j]) && j % 3 === 2 && (i % 3 !== 0)) rows[i][j] = 'Z';
  },
  // a toadstool costume: a red cap with white spots spreading out over the head and shoulders, and a pale stalk of a body
  toadstool(b) {
    enclose(b, { shell: 'A', window: 'face' });
    const { rows, top, firstTop, faceL, faceR } = b;
    for (let i = top - 2; i <= firstTop; i++) {
      const w = Math.min(i - (top - 2), 3);
      for (let j = faceL - 2 - w; j <= faceR + 2 + w; j++) put(b, i, j, i === firstTop ? 'k' : 'A', '.CHA');
    }
    for (let i = top - 2; i < firstTop; i++) for (let j = 0; j < b.width; j++) if (rows[i]?.[j] === 'A' && (i * 2 + j) % 5 === 0) rows[i][j] = 'w';
  },
  // an apple costume: a round red body with a pale shine on one side
  'apple-shine'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid), [, t1, t2, t3] = b.torso;
    for (const [i, j] of [[t1, m - 2], [t2, m - 3], [t3, m - 3]]) put(b, i, j, 'w', 'C');
  },
  // a dragon costume: a hood spiked down the middle, a pale belly in bands, and wings spread from the shoulders
  'dragon-wings'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { torso } = b, [l, r] = span(b.rows[torso[1]], 'CS'), t = torso[0], m = Math.round(b.mid);
    const shape = [[t - 2, '..Z'], [t - 1, '.ZZ'], [t, 'ZZZ'], [t + 1, 'ZZ.'], [t + 2, 'Z..']];
    for (const [i, cells] of shape) [...cells].forEach((ch, k) => { if (ch === '.') return; put(b, i, l - 3 + k, ch, '.'); put(b, i, r + 3 - k, ch, '.'); });
    torso.forEach((i, k) => { if (k >= 1) for (const j of range(m - 1, m + 2)) put(b, i, j, k % 2 ? 'A' : 'y', 'C'); });
  },
  // an eagle costume: a white hood, a hooked yellow beak over the brow, and brown wings of feathers at the arms
  'eagle-hood'(b) {
    enclose(b, { shell: 'Z', window: 'face' });
    const { eyeRow, torso } = b, m = Math.round(b.mid), [l, r] = span(b.rows[torso[1]], 'CS'), t = torso[0];
    for (const [i, j, ch] of [[eyeRow - 3, m - 1, 'A'], [eyeRow - 3, m, 'A'], [eyeRow - 3, m + 1, 'A'], [eyeRow - 2, m, 'A'], [eyeRow - 2, m + 1, 'A'], [eyeRow - 2, m - 1, 'k']]) put(b, i, j, ch, 'Z');
    const shape = [[t, 'CC.'], [t + 1, 'CCC'], [t + 2, 'CCC'], [t + 3, '.CC'], [t + 4, '.CC'], [t + 5, '..C']];
    for (const [i, cells] of shape) [...cells].forEach((ch, k) => { if (ch === '.') return; put(b, i, l - 1 + k, ch, '.C'); put(b, i, r + 1 - k, ch, '.C'); });
  },
  // a caterpillar costume: a green body in round segments of two greens, a row of little legs down each side
  'caterpillar-segments'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b, body = [...b.torso, ...b.lower];
    body.forEach((i, k) => {
      if (Math.floor(k / 2) % 2) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j])) rows[i][j] = 'Z';
      if (k % 2 === 0 && k < b.torso.length) { const [l, r] = span(rows[i], 'CZTS') ?? []; if (l !== undefined) { put(b, i, l - 1, 'k', '.'); put(b, i, r + 1, 'k', '.'); } }
    });
  },
  // a birthday cake costume: tiers of pink icing and sponge, with drips at the top of each
  'cake-tiers'(b) {
    enclose(b, { shell: 'w', window: 'face' });
    const { rows } = b, body = [...b.torso, ...b.lower];
    body.forEach((i, k) => {
      for (const j of range(0, b.width)) {
        if (!'CT'.includes(rows[i][j])) continue;
        const band = k % 4;
        rows[i][j] = band === 0 ? 'A' : band === 1 ? (j % 2 ? 'A' : 'C') : 'C';
      }
    });
  },
  // a peacock costume: a blue hood and body, and a fan of green tail feathers with eyes behind, standing up round the shoulders
  'peacock-fan'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    // the fan runs down to the fifth row of the body, or its last on a child
    const { torso, top } = b, [l, r] = span(b.rows[torso[1]], 'CS'), low = torso[Math.min(4, torso.length - 1)], mid = torso[Math.min(2, torso.length - 1)];
    for (let i = top + 1; i <= low; i++) for (const [j0, dir] of [[l - 1, -1], [r + 1, 1]]) for (const k of [0, 1, 2]) {
      const j = j0 + dir * k;
      if (k === 2 && (i < top + 3 || i > mid)) continue;
      put(b, i, j, (i + k) % 3 === 0 ? 'Z' : 'A', '.');
    }
  },
  // a lobster costume: a red hood and body, a tail of plates down the front, and a big claw raised in each hand
  'lobster-claws'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid);
    for (const [k, i] of b.torso.entries()) if (k >= 1 && k % 2 === 0) for (const j of range(m - 2, m + 3)) put(b, i, j, 'A', 'C');
    for (const side of ['left', 'right']) {
      const [i, j] = handOf(b, side) ?? [];
      if (i === undefined) continue;
      const d = side === 'left' ? 1 : -1;
      // the claw held up from the hand: a broad base, then two pincers open at the top
      for (const [di, dj] of [[0, 0], [-1, 0], [-1, d], [-2, 0], [-2, d], [-2, 2 * d], [-3, 0], [-3, 2 * d], [-4, 0], [-4, 2 * d]]) put(b, i + di, j + dj, 'C', '.CSk');
    }
  },
  // a camera held at the chest, its big round lens to the front, on a strap round the neck
  camera(b) {
    const m = Math.round(b.mid), [t0, t1] = b.torso;
    for (const [i, j] of [[t0, m - 2], [t0, m + 2], [t1, m - 2], [t1, m + 2]]) put(b, i, j, 'k', 'C');
    ['AAAAA', 'AeweA', 'AAAAA'].forEach((row, r) => [...row].forEach((ch, k) => put(b, t1 + 1 + r, m - 2 + k, ch, 'CST')));
  },
  // a tree costume: a round green crown of leaves round the face, and a brown trunk of a body with bark lines
  'tree-crown'(b) {
    enclose(b, { shell: 'A', window: 'face' });
    const { rows, top, firstTop, faceL, faceR } = b;
    for (let i = top - 3; i <= firstTop + 1; i++) {
      const edge = Math.min(i - (top - 3), firstTop + 1 - i);
      const w = Math.min(edge + 1, 3);
      for (let j = faceL - 1 - w; j <= faceR + 1 + w; j++) put(b, i, j, (i + j) % 4 === 0 ? 'Z' : 'A', '.CHA');
    }
    for (const i of [...b.torso.slice(2), ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && (j + Math.floor(i / 3)) % 3 === 0) rows[i][j] = 'n';
  },
  // a rainbow costume: a hood and body in bands of the rainbow's colours, red at the top to purple at the feet
  'rainbow-bands'(b) {
    enclose(b, { shell: 'r', window: 'face' });
    const { rows } = b, body = [...b.torso, ...b.lower], bands = 'royGbp', size = Math.max(1, Math.round(body.length / 6));
    body.forEach((i, k) => { for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j])) rows[i][j] = bands[Math.min(5, Math.floor(k / size))]; });
  },
  // a daisy costume: the face in a ring of white petals round a yellow middle, and a green stalk of a body with leaves at the arms
  daisy(b) {
    enclose(b, { shell: 'Z', window: 'face' });
    const { top, firstTop, faceL, faceR } = b;
    const i0 = top - 2, i1 = firstTop, j0 = faceL - 3, j1 = faceR + 3;
    for (let i = i0 - 1; i <= i1 + 1; i++) for (let j = j0 - 1; j <= j1 + 1; j++) {
      if (i >= top - 1 && i <= firstTop - 1 && j >= faceL - 1 && j <= faceR + 1) continue;
      const out = i < i0 || i > i1 || j < j0 || j > j1, corner = (i <= i0 || i >= i1) && (j <= j0 || j >= j1);
      if (corner) continue;
      if (!out || (i + j) % 2 === 0) put(b, i, j, 'A', '.CTHS');
    }
    for (const i of b.torso.slice(1, 3)) { const [l, r] = span(b.rows[i], 'CS') ?? []; if (l !== undefined) { put(b, i, l - 1, 'G', '.'); put(b, i, r + 1, 'G', '.'); } }
  },
  // a chips costume: a red carton for a body, and golden chips standing up round the face
  'chips-carton'(b) {
    enclose(b, { shell: 'A', window: 'face' });
    const { rows, top, firstTop, faceL, faceR } = b;
    for (let i = top - 1; i < firstTop; i++) for (const j of range(0, b.width)) if (rows[i][j] === 'A' && j % 2 === 1) rows[i][j] = 'Z';
    for (let j = faceL - 1; j <= faceR + 1; j += 2) { put(b, top - 2, j, 'A', '.'); if ((j - faceL + 1) % 4 === 0) put(b, top - 3, j, 'A', '.'); }
  },
  // a bunch of grapes costume: a purple body covered in round grapes, a green hood like a stalk
  'grape-bunch'(b) {
    enclose(b, { shell: 'Z', window: 'face' });
    const { rows } = b;
    // each grape two by two, pale, the gaps between them dark
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j])) rows[i][j] = i % 3 !== 0 && (j + (Math.floor(i / 3) % 2) * 2 + 1) % 3 !== 0 ? 'A' : 'C';
  },
  // a costume of the Earth: a blue hood and body, the sea, with green and brown land on it and white at the poles
  'earth-land'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (let i = b.top - 1; i <= b.end; i++) for (const j of range(0, b.width)) {
      if (!'CT'.includes(rows[i]?.[j])) continue;
      if (i === b.top - 1) rows[i][j] = 'w';
      else if (((i >> 1) * 7 + (j >> 1) * 5) % 9 < 3) rows[i][j] = (i + j) % 5 === 0 ? 'A' : 'Z';
    }
  },
  // the Statue of Liberty's torch held up in the right hand, its flame gold and orange
  'liberty-torch'(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const di of range(0, 6)) put(b, i - di, j - 1, di < 4 ? 'A' : 'y', '.');
    put(b, i - 6, j - 1, 'o', '.'); put(b, i - 5, j - 2, 'y', '.'); put(b, i - 5, j, 'y', '.');
  },
  // a short dress with a swinging fringe of gold at its skirt, and a long string of pearls
  fringe(b) {
    const { rows } = b, m = Math.round(b.mid);
    for (const i of b.lower) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && (i + j) % 2 === 0) rows[i][j] = 'A';
    b.torso.slice(0, 4).forEach((i, k) => { put(b, i, m - 2 + Math.min(k, 2), 'w', 'CA'); put(b, i, m + 2 - Math.min(k, 2), 'w', 'CA'); });
  },
  // a mime's top in black and white stripes, white gloves, and a red scarf at the neck
  'mime-stripes'(b) {
    const { rows } = b, m = Math.round(b.mid);
    for (const i of b.torso) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && i % 2 === 1) rows[i][j] = 'k';
    for (const j of [m - 1, m, m + 1]) put(b, b.torso[0], j, 'r', 'Ck');
    put(b, b.torso[1], m + 1, 'r', 'Ck');
  },
  // a grim reaper's scythe held in the right hand: a long dark pole up past the head, its curved blade at the top
  scythe(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1, tip = Math.max(0, b.top - 2);
    for (let r = tip; r <= i + 2; r++) put(b, r, c, 'n', '.');
    for (const [r, k] of [[tip, 1], [tip, 2], [tip, 3], [tip + 1, 4], [tip + 2, 5]]) put(b, r, c + k, 'e', '.');
  },
  // the Swiss Guard's stripes: the top, the sleeves and the breeches in bands of blue, yellow and red
  'guard-stripes'(b) {
    const { rows } = b;
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j])) rows[i][j] = 'CCAAZ'[j % 5];
  },
  // a skirt of long green leaves to the knee: an outline has no skirt of its own, so its legs to the knee are the leaves
  'grass-skirt'(b) {
    const { rows } = b, outline = b.faceLetters === 'F', knee = b.lower.slice(0, Math.ceil(b.lower.length / 2));
    for (const i of b.lower) for (const j of range(0, b.width)) if (rows[i][j] === 'C' || (outline && knee.includes(i) && rows[i][j] === 'T')) rows[i][j] = j % 2 ? 'g' : 'G';
  },
  // a garland of flowers round the neck, and a flower behind one ear
  lei(b) {
    const m = Math.round(b.mid), [i0, i1] = b.torso, flowers = 'AyAwAyA';
    for (const [k, j] of range(m - 3, m + 4).entries()) put(b, Math.abs(j - m) <= 1 ? i1 : i0, j, flowers[k], 'CS');
    put(b, b.eyeRow - 1, b.faceL - 1, 'A', 'H.'); put(b, b.eyeRow - 2, b.faceL - 1, 'y', 'H.');
  },
  // an ao dai's long tunic, on down the front over the trousers nearly to the ankles, open at the sides
  'ao-dai'(b) {
    const m = Math.round(b.mid), long = b.lower.slice(0, Math.ceil(b.lower.length * 0.7));
    for (const i of long) for (const j of range(m - 2, m + 3)) put(b, i, j, 'C', '.T');
  },
  // a basket held in the left hand, a white cloth over what is in it
  basket(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const [r, c] of [[i - 1, j - 1], [i - 1, j], [i, j - 2], [i, j + 1]]) put(b, r, c, 'n', '.');
    for (const c of range(j - 2, j + 2)) { put(b, i + 1, c, 'w', '.CS'); put(b, i + 2, c, 'n', '.CS'); put(b, i + 3, c, 'n', '.CS'); }
  },
  // Cupid's arrow across the bow, its head a red heart beyond the bow where a person's rows have room for it
  'heart-arrow'(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const dj of range(-2, 4)) put(b, i - 1, j + dj, 'n', '.CS');
    for (const [di, dj] of [[-2, 4], [-2, 6], [-1, 4], [-1, 5], [-1, 6], [0, 5]]) put(b, i + di, j + dj, 'r', '.');
  },
  // a hedgehog costume: a hood of brown spines standing out all round it, and a pale front
  'hedgehog-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b, m = Math.round(b.mid);
    for (const i of range(0, b.firstTop + 2)) {
      for (const j of range(0, b.width)) if (rows[i][j] === 'C' && (i + j) % 2 === 0) rows[i][j] = 'N';
      const [l, r] = span(rows[i], 'CN') ?? [];
      if (l !== undefined && i % 2 === 0) { put(b, i, l - 1, 'N', '.'); put(b, i, r + 1, 'N', '.'); }
    }
    const top = rows.findIndex((r) => r.includes('C') || r.includes('N')), [l, r] = span(rows[top], 'CN') ?? [];
    if (l !== undefined) for (let j = l; j <= r; j += 2) put(b, top - 1, j, 'N', '.');
    b.torso.slice(1).forEach((i) => { for (const j of range(m - 2, m + 3)) put(b, i, j, 'A', 'C'); });
  },
  // a candle costume: the head and body in its wax, drips of white wax running down from the top
  'candle-wax'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b, top = rows.findIndex((r) => r.includes('C')), [l, r] = span(rows[top], 'C') ?? [];
    if (l === undefined) return;
    for (const j of range(l, r + 1)) put(b, top, j, 'w', 'C');
    for (const [j, long] of [[l, 3], [l + 2, 1], [r - 1, 2], [r, 4]]) for (const i of range(top, top + long + 1)) put(b, i, j, 'w', 'C');
  },
  // Medusa's hair of green snakes, some of them reaching out from her head
  'snake-hair'(b) {
    const { rows, top, faceL, faceR } = b;
    for (const i of range(0, b.firstTop)) for (const j of range(0, b.width)) if (rows[i][j] === 'H' && !moustache(b, i, j)) rows[i][j] = (i + j) % 2 ? 'g' : 'G';
    for (const [i, j, ch] of [[top - 1, faceL, 'g'], [top - 2, faceL - 1, 'y'], [top - 1, faceR, 'g'], [top - 2, faceR + 1, 'y'], [top - 2, Math.round(b.mid), 'G'], [top - 3, Math.round(b.mid) + 1, 'y'], [b.eyeRow, faceL - 2, 'g'], [b.eyeRow - 1, faceL - 3, 'y'], [b.eyeRow, faceR + 2, 'g'], [b.eyeRow - 1, faceR + 3, 'y']]) put(b, i, j, ch, '.');
  },
  // a jackal's hood, black, and a short white kilt below it
  'anubis-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (const i of b.lower.slice(0, Math.ceil(b.lower.length / 2))) for (const j of range(0, b.width)) if (rows[i][j] === 'C') rows[i][j] = 'w';
  },
  // a thunderbolt held up in the right hand, zigzagging above it
  thunderbolt(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1;
    for (const [di, dj] of [[-1, 0], [-2, 0], [-2, -1], [-3, -1], [-4, -1], [-4, 0], [-5, 0], [-6, 0], [-6, -1], [-7, -1]]) put(b, i + di, c + dj, 'y', '.');
  },
  // a trident in the right hand: a gold staff with three prongs above the head
  trident(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    // its prongs below the crown of the head, so a hat is still put on the head's middle
    const c = j - 1, top = b.top + 5;
    for (const k of range(top, b.end + 1)) put(b, k, c, 'A', '.CSk');
    for (const dj of [-2, -1, 1, 2]) put(b, top, c + dj, 'A', '.');
    for (const dj of [-2, 0, 2]) { put(b, top - 1, c + dj, 'A', '.'); put(b, top - 2, c + dj, 'A', '.'); }
  },
  // a bull's hood, and the curl of hair between its horns
  'bull-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b, top = rows.findIndex((r) => r.includes('C')), m = Math.round(b.mid);
    for (const j of [m - 1, m, m + 1]) put(b, top + 1, j, 'N', 'C');
  },
  // a traffic cone costume: orange, with white bands round it
  'cone-bands'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (const i of [b.torso[2], b.torso[3], b.lower[1]].filter((i) => i !== undefined)) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j])) rows[i][j] = 'w';
  },
  // a hood in the costume's colour, nothing more: what it is is in its hat
  'plain-hood'(b) { enclose(b, { shell: 'C', window: 'face' }); },
  // an aubergine costume: a purple hood and body with a pale shine down one side
  'aubergine-shine'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (const i of [...b.torso, ...b.lower.slice(0, 3)]) { const [l] = span(rows[i], 'CT') ?? []; if (l !== undefined) put(b, i, l + 1, 'p', 'CT'); }
  },
  // an hourglass held up in the left hand, sand in its lower half
  hourglass(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const c = j + 2;
    for (const [di, row] of [[-5, 'nnn'], [-4, 'kwk'], [-3, '.y.'], [-2, 'kyk'], [-1, 'nnn']]) [...row].forEach((ch, k) => { if (ch !== '.') put(b, i + di, c - 1 + k, ch, '.CS'); });
    put(b, i, j + 1, 'n', '.CS');
  },
  // a round shield on the left arm painted with the Union flag: a red cross edged in white on blue
  'union-shield'(b) {
    const { torso } = b, [, r] = span(b.rows[torso[2] ?? b.lastTop], 'CSA') ?? [];
    if (r === undefined) return;
    const top = torso[1] ?? b.lastTop;
    const shield = ['..kkk..', '.kwrwk.', 'kbwrwbk', 'krrrrrk', 'kbwrwbk', '.kwrwk.', '..kkk..'];
    shield.forEach((line, i) => [...line].forEach((ch, j) => { if (ch !== '.') put(b, top + i, r - 3 + j, ch); }));
  },
  // the Queen of Hearts' dress: a black bodice with a red heart on it, and white hearts on the red skirt
  'heart-dress'(b) {
    const { rows } = b, m = Math.round(b.mid), [wl, wr] = b.waist;
    for (const i of b.torso.slice(1)) for (const j of range(wl, wr + 1)) if (rows[i][j] === 'C') rows[i][j] = 'k';
    const [, h1, h2, h3] = b.torso;
    for (const [i, js] of [[h1, [m - 1, m + 1]], [h2, [m - 1, m, m + 1]], [h3, [m]]]) if (i !== undefined) for (const j of js) put(b, i, j, 'r', 'k');
    for (const [k, i] of b.lower.entries()) if (k % 3 === 1) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && (j + k) % 4 === 0) { put(b, i, j, 'w', 'C'); put(b, i - 1, j - 1, 'w', 'C'); put(b, i - 1, j + 1, 'w', 'C'); }
  },
  // Alice's hair: golden, with a black band across it near the top, the hair golden either side
  'alice-band'(b) {
    const { rows } = b;
    const hair = range(0, b.firstTop).filter((i) => rows[i].includes('H'));
    for (const i of hair) for (const j of range(0, b.width)) if (rows[i][j] === 'H' && !moustache(b, i, j)) rows[i][j] = 'y';
    const band = hair[1] ?? hair[0], gold = band === undefined ? [] : range(0, b.width).filter((j) => rows[band][j] === 'y');
    for (const j of gold.slice(1, -1)) rows[band][j] = 'k';
  },
  // a wide white grin across the face
  grin(b) { const { mouthRow, faceL, faceR } = b; for (const j of range(faceL + 1, faceR)) put(b, mouthRow, j, 'w', 'SRk'); put(b, mouthRow - 1, faceL, 'k', 'S'); put(b, mouthRow - 1, faceR, 'k', 'S'); },
  // a sceptre in the left hand, a red heart at its top
  'heart-sceptre'(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const c = j + 1, top = b.firstTop - 1;
    for (const k of range(top, i + 3)) put(b, k, c, 'y', '.CSk');
    for (const [di, dj] of [[-2, -1], [-2, 1], [-1, -1], [-1, 0], [-1, 1], [0, 0]]) put(b, top + di - 1, c + dj, 'r', '.');
  },
  // a white teacup on its saucer, held out in the left hand
  teacup(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const dj of [0, 1, 2]) { put(b, i - 1, j + dj, 'w', '.'); put(b, i - 2, j + dj, 'w', '.'); }
    put(b, i - 2, j + 3, 'w', '.');
    for (const dj of [-1, 0, 1, 2, 3]) put(b, i, j + dj, 'e', '.CS');
  },
  // a gold pocket watch on its chain, held up in the left hand
  'pocket-watch'(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const [di, dj, ch] of [[-1, 1, 'y'], [-2, 0, 'y'], [-2, 1, 'w'], [-2, 2, 'y'], [-3, 1, 'y'], [-4, 1, 'k']]) put(b, i + di, j + dj, ch, '.');
  },
  // a skull held up in the left hand, in front of the body
  skull(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const [di, row] of [[-4, '.www.'], [-3, 'wwwww'], [-2, 'wkwkw'], [-1, 'wwwww'], [0, '.wkw.']]) [...row].forEach((ch, k) => { if (ch !== '.') put(b, i + di, j - 4 + k, ch, '.CSk'); });
  },
  // a tin suit: grey, rivets down the front, and a red heart on the chest
  'tin-suit'(b) {
    const m = Math.round(b.mid), [, t1, t2] = b.torso;
    for (const i of b.torso.slice(3)) put(b, i, m, 'e', 'C');
    for (const [i, js] of [[t1, [m - 1, m + 1]], [t2, [m]]]) if (i !== undefined) for (const j of js) put(b, i, j, 'r', 'C');
  },
  // a cat's whiskers out from the cheeks over the hood
  whiskers(b) { const { mouthRow, faceL, faceR } = b; for (const i of [mouthRow - 1, mouthRow]) { put(b, i, faceL - 1, 'k', 'CH'); put(b, i, faceR + 1, 'k', 'CH'); } },
  // a gingham dress: small checks of the dress's colour and white, top to hem
  gingham(b) { for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if (b.rows[i][j] === 'C' && (i + j) % 2 === 0) b.rows[i][j] = 'w'; },
  // two bunches of hair either side of the face, tied with ribbons of the outfit's own colour; the outline has no hair to tie
  bunches(b) {
    const { eyeRow, faceL, faceR } = b;
    if (b.faceLetters === 'F') return;
    for (const [j, s] of [[faceL - 2, -1], [faceR + 2, 1]]) { put(b, eyeRow + 1, j, 'C', '.'); for (const di of [2, 3, 4]) put(b, eyeRow + di, j + (di > 2 ? s : 0), 'H', '.'); }
  },
  // a tunic's hem cut in points over the legs
  'pointed-hem'(b) { const i = b.lastTop + 1, m = Math.round(b.mid); for (const j of range(0, b.width)) if ('TS'.includes(b.rows[i]?.[j]) && Math.abs(j - m) % 2 === 1) put(b, i, j, 'C'); },
  // a long nose out from the middle of the face to one side; the outline has no face to wear it on
  'long-nose'(b) {
    if (b.faceLetters === 'F') return;
    const { eyeRow, faceR } = b;
    for (const j of range(faceR + 1, faceR + 5)) put(b, eyeRow + 1, j, 'S');
  },
  // an oil can held out in the left hand, its long spout up
  'oil-can'(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const di of [-1, 0, 1]) for (const dj of [0, 1, 2]) put(b, i + di, j + dj, di === -1 && dj === 1 ? 'k' : 'e', '.CS');
    for (const [di, dj] of [[-2, 2], [-3, 3], [-4, 4]]) put(b, i + di, j + dj, 'k', '.');
  },
  // a small dagger at the belt, its silver blade down
  dagger(b) { const m = Math.round(b.mid), i = b.lastTop; put(b, i, m + 2, 'n', 'CA'); put(b, i + 1, m + 2, 'e', 'CTS'); put(b, i + 2, m + 2, 'e', 'TS'); },
  // a brass oil lamp held out in the left hand, its spout to the side and a curl of smoke above
  'oil-lamp'(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const [di, dj] of [[0, 0], [0, 1], [0, 2], [-1, 1], [-1, 2], [-1, 3], [-2, 4], [0, -1]]) put(b, i + di, j + dj, 'y', '.CS');
    for (const [di, dj] of [[-3, 4], [-4, 3], [-5, 4]]) put(b, i + di, j + dj, 'e', '.');
  },
  // white shirt sleeves under a waistcoat
  'shirt-sleeves'(b) { for (const [i, j] of b.arms) if (!b.hands.some(([hi, hj]) => hi === i && hj === j)) put(b, i, j, 'w'); },
  // a tie-dyed top in rings of bright colours
  'tie-dye'(b) {
    const { rows } = b, m = b.mid, c = b.torso[Math.floor(b.torso.length / 2)];
    for (const i of b.torso) for (const j of range(0, b.width)) if (rows[i][j] === 'C') rows[i][j] = 'yopbg'[Math.round(Math.hypot(i - c, (j - m) * 0.8)) % 5];
  },
  // a peace sign hanging on a cord at the chest
  'peace-sign'(b) {
    const m = Math.round(b.mid), [, i1, i2, i3] = b.torso;
    for (const [i, j] of [[i1, m - 1], [i1, m], [i1, m + 1], [i2, m - 1], [i2, m + 1], [i3, m - 1], [i3, m], [i3, m + 1]]) put(b, i, j, 'w');
    put(b, i2, m, 'w');
  },
  // a hanbok: a short jacket with a white collar band and a long red ribbon tied at the chest, over a full skirt from high on the chest
  hanbok(b) {
    const { rows } = b, m = Math.round(b.mid), [l, r] = b.waist;
    for (const [k, i] of b.torso.entries()) if (k >= 3) for (const j of range(l, r + 1)) if (rows[i][j] === 'C') rows[i][j] = 'Z';
    for (const i of [...b.lower, b.shoes].filter((i) => rows[i])) for (const j of range(0, b.width)) if (rows[i][j] === 'C') rows[i][j] = 'Z';
    const [t0, t1, t2] = b.torso;
    put(b, t0, m - 1, 'w', 'C'); put(b, t0, m, 'w', 'C'); put(b, t1, m, 'w', 'C'); put(b, t1, m + 1, 'w', 'C');
    put(b, t2, m + 1, 'A', 'CZ'); put(b, t2, m + 2, 'A', 'CZ');
    for (const i of [...b.torso.slice(3), ...b.lower.slice(0, 2)]) put(b, i, m + 1, 'A', 'CZ');
  },
  // a whistle on a cord round the neck
  whistle(b) {
    const m = Math.round(b.mid), [t0, t1, t2] = b.torso;
    put(b, t0, m - 1, 'k', 'C'); put(b, t0, m + 1, 'k', 'C'); put(b, t1, m, 'k', 'C'); put(b, t2, m, 'e', 'C'); put(b, t2, m + 1, 'e', 'C');
  },
  // a brown suede waistcoat, open down the front, with a fringe hanging from its hem
  'fringe-vest'(b) {
    const { rows } = b, m = Math.round(b.mid);
    for (const i of b.torso) { const [l, r] = span(rows[i], 'CSopbgy') ?? []; if (l === undefined) continue; for (const j of [l, l + 1, r - 1, r]) if (Math.abs(j - m) >= 2) put(b, i, j, 'n', 'Copbgy'); }
    const last = b.lastTop, [l, r] = span(rows[last], 'nCopbgy') ?? [];
    if (l !== undefined) for (const j of range(l, r + 1)) if (Math.abs(j - m) >= 2 && (j - l) % 2 === 0) put(b, last + 1, j, 'n', 'T');
  },
  // a big black pompom on the toe of each shoe
  pompoms(b) {
    if (b.shoes < 0) return;
    for (const [a, z] of runs(b.rows[b.shoes], 'U')) put(b, b.shoes, Math.round((a + z) / 2), 'k');
  },
  // trousers that flare out wide at the bottom
  flares(b) {
    const { rows } = b, i = rows.findLastIndex((r) => r.includes('T'));
    if (i < 0) return;
    for (const [a, z] of runs(rows[i], 'T')) { put(b, i, a - 1, 'T', '.'); put(b, i, z + 1, 'T', '.'); }
  },
  // flowers worn round the hair
  'flower-band'(b) {
    const i = b.top + 1, [l, r] = span(b.rows[i], 'HSF') ?? [];
    if (l === undefined) return;
    for (const j of range(l, r + 1)) put(b, i, j, 'rywp'[(j - l) % 4]);
  },
  // sleeves in the accent colour, as a baseball jersey's
  raglan(b) { for (const [i, j] of b.arms) if (!b.hands.some(([hi, hj]) => hi === i && hj === j)) put(b, i, j, 'A', 'C'); },
  // a fustanella: a short white kilt in many pleats, and white stockings below it
  pleats(b) {
    const { rows } = b;
    for (const i of b.lower) for (const j of range(0, b.width)) { if (rows[i][j] === 'C' && j % 2) rows[i][j] = 'e'; if (rows[i][j] === 'S') rows[i][j] = 'w'; }
  },
  // the long black tassel of a cap, hanging down beside the head
  tassel(b) { const { top, firstTop, faceR } = b; for (const i of range(top + 1, firstTop)) put(b, i, faceR + 2, 'k', '.'); put(b, firstTop, faceR + 2, 'k', '.'); },
  // a thin wooden baseball bat held up over the shoulder in the right hand
  'baseball-bat'(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const k of range(1, 10)) put(b, i - k, j - 1, k < 3 ? 'k' : 'n', '.');
  },
  // a big brown baseball glove on the left hand, a white ball in it
  mitt(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    ['nn.', 'nwn', 'nnn', '.n.'].forEach((row, r) => [...row].forEach((ch, k) => { if (ch !== '.') put(b, i - 2 + r, j - 1 + k, ch, '.SC'); }));
  },
  // a snooker cue held upright in the right hand, pale wood with a dark butt and a blue chalked tip, and a red ball in the left hand
  cue(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const k of range(-3, 11)) put(b, i - k, j - 1, k < 1 ? 'N' : k > 9 ? 'w' : 'c', '.CSH');
    put(b, i - 11, j - 1, 'b', '.H');
    const [i2, j2] = handOf(b, 'left') ?? [];
    if (i2 !== undefined) for (const [di, dj] of [[0, 1], [-1, 1], [0, 2], [-1, 2]]) put(b, i2 + di, j2 + dj, 'r', '.');
  },
  // a lifeguard's ring, orange with white bands, hanging from the right hand
  'life-ring'(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    ['.owo.', 'o...o', 'w...w', 'o...o', '.owo.'].forEach((row, r) => [...row].forEach((ch, k) => { if (ch !== '.') put(b, i + r - 1, j - 2 + k, ch); }));
  },
  // a sprig of holly, two green leaves and red berries, on the hair
  'holly-bun'(b) {
    const m = Math.round(b.mid), i = b.top;
    put(b, i, m - 2, 'g'); put(b, i, m + 2, 'g'); put(b, i, m - 1, 'r'); put(b, i, m + 1, 'r');
  },
  // little gold-rimmed glasses
  specs(b) {
    if (b.faceLetters === 'F') return;
    const m = Math.round(b.mid), i = b.eyeRow;
    for (const j of [m - 2, m, m + 2]) put(b, i, j, 'y', 'SH');
  },
  // grey hair put up in a round bun
  'hair-bun'(b) {
    const { rows, top } = b, m = Math.round(b.mid);
    for (const i of range(0, b.firstTop)) for (const j of range(0, b.width)) if (rows[i][j] === 'H' && !moustache(b, i, j)) rows[i][j] = 'e';
    for (const i of [top - 1, top - 2]) for (const j of [m - 1, m, m + 1]) put(b, i, j, 'e', '.');
  },
  // a skating dress: a sparkling neckline, a stone here and there, and a pale hem
  'skate-dress'(b) {
    const m = Math.round(b.mid), [t0, t1, t2] = b.torso;
    for (const d of [-2, -1, 1, 2]) put(b, d % 2 ? t1 : t0, m + d, 'A', 'C');
    put(b, t2, m, 'A', 'C');
    const hem = b.lower.filter((i) => b.rows[i].includes('T')).at(-1);
    if (hem !== undefined && b.legs.length) for (const j of range(0, b.width)) put(b, hem, j, 'A', 'T');
  },
  // a skater's arms: the right one held out, the left one up over the head
  'skater-pose'(b) {
    if (b.faceLetters === 'F') return;
    const { rows, firstTop, waist: [l, r] } = b, [, jr] = handOf(b, 'right') ?? [], [, jl] = handOf(b, 'left') ?? [];
    if (jr === undefined) return;
    for (const i of b.torso.slice(2)) for (const j of range(0, b.width)) if ((j < l || j > r) && 'CS'.includes(rows[i][j])) rows[i][j] = '.';
    for (const i of b.lower) for (const j of [jr, jl]) if (rows[i][j] === 'S' && (j < l - 1 || j > r + 1)) rows[i][j] = '.';
    const i = firstTop + 1;
    for (const j of range(jr - 3, l)) put(b, i, j, j === jr - 3 ? 'S' : 'C', '.CS');
    for (const [k, c] of [[0, jl], [1, jl + 1], [2, jl + 1], [3, jl + 1], [4, jl + 1], [5, jl + 1], [6, jl]]) put(b, i - k, c, k === 6 ? 'S' : 'C', '.CSH');
  },
  // white ice skates, a steel blade standing under each boot, on a strip of ice
  'ice-skates'(b) {
    const { rows, end, shoes } = b;
    if (shoes < 0) return;
    const feet = runs(rows[shoes], b.faceLetters === 'F' ? 'k' : 'U'), high = b.lower.length >= 6;
    for (const [a, z] of feet) {
      for (const j of range(a, z + 1)) { for (const k of high ? [4, 3] : [2]) if (rows[end - k][j] !== '.') rows[end - k][j] = 'w'; put(b, end, j, 'e'); }
      if (high) for (const j of range(a, z + 1)) { put(b, end - 2, j, 'w'); put(b, end - 1, j, j === a || j === z ? 'e' : '.'); }
      else for (const j of range(a, z + 1)) put(b, end - 1, j, 'w');
      put(b, end, a - 1, 'e', '.');
    }
    for (const j of range(0, b.width)) put(b, end, j, 't', '.');
  },
  // swimming goggles over the eyes: two pale blue lenses in dark rims, and the strap round the head
  'swim-goggles'(b) {
    const { eyeRow: i, faceL, faceR } = b, m = Math.round(b.mid);
    for (const [dj, ch] of [[-3, 'k'], [-2, 't'], [-1, 't'], [0, 'k'], [1, 't'], [2, 't'], [3, 'k']]) put(b, i, m + dj, ch);
    put(b, i, faceL - 1, 'k', '.'); put(b, i, faceR + 1, 'k', '.');
  },
  // a swimming cap close to the head, down to the brow and over the ears, all the hair tucked away under it
  'swim-cap'(b) {
    const { rows, eyeRow, faceL, faceR } = b;
    for (const i of range(0, b.firstTop + 2)) for (const j of range(0, b.width)) if (rows[i][j] === 'H' && !moustache(b, i, j)) rows[i][j] = i >= b.firstTop ? 'C' : '.';
    for (const [up, inset] of [[1, 0], [2, 0], [3, 1], [4, 2]]) for (const j of range(faceL + inset, faceR + 1 - inset)) put(b, eyeRow - up, j, 'A');
    for (const j of range(faceL, faceR + 1)) put(b, eyeRow - 1, j, 'Z', 'A');
  },
  // the water of a pool round the shins, its waves tipped with white
  'pool-water'(b) {
    const { end, width: w } = b, i = b.lower.length >= 6 ? end - 2 : end - 1;
    for (const k of range(i, end + 1)) for (const j of range(0, w)) put(b, k, j, k === i ? 'wtbbt'[j % 5] : (j + 2 * k) % 5 === 0 ? 't' : 'b');
    for (const j of range(0, w)) if (j % 5 === 0) put(b, i - 1, j, 'w', '.');
  },
  // a bicycle in front of the legs, seen from the side: wheels, the frame between them, the saddle and the handlebars; a smaller one for a child
  bicycle(b) {
    const { end, width: w, lower } = b;
    if (lower.length < 3) return;
    const lines = lower.length >= 6
      ? ['............kkkk.', '..nnnn.......Z..k', '....ZZZZZZZZZZ...', '....Z.......ZZ...', '.eee.Z.....Z.eee.', 'e...eZ...ZZ.eZ..e', 'e.ZZZZZkk...e.Z.e', 'e...e...k...e...e', '.eee...kk....eee.']
      : ['..........kkk..', '..nnn......Z...', '....ZZZZZZZZ...', '.eee.Z...Z.eee.', 'e...eZ.ZZ.eZ..e', 'e.ZZZZk...e.Z.e', 'e...e.k...e...e', '.eee.......eee.'];
    stamp(b, end - lines.length + 1, Math.floor((w - lines[0].length) / 2), lines);
  },
  // a food delivery box on the back of a bicycle, a burger painted on its side
  'rack-box'(b) {
    if (b.lower.length >= 6) stamp(b, b.end - 14, 0, ['wwwwwww', 'wAAAAAw', 'wAoooAw', 'wAgggAw', 'wANNNAw', 'wAoooAw', 'wwwwwww']);
    else if (b.lower.length >= 3) stamp(b, b.end - 10, 0, ['wwwww', 'wooow', 'wgggw', 'wNNNw', 'wwwww']);
  },
  // a parking ticket held up in the right hand: white paper with print on it
  'parking-ticket'(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    stamp(b, i - 5, j - 2, ['wwww', 'wkkw', 'wwww', 'wkkw', 'wwww'], b.faceLetters === 'F' ? '.CkA' : '.CSA');
  },
  // a parking meter on its post at the left side: a round-topped grey head with a window and a coin slot
  'parking-meter'(b) {
    const j = b.width - 5, i = Math.max(b.firstTop, b.end - 13);
    stamp(b, i, j, ['.eee.', 'ewwwe', 'ewrwe', 'eeeee', 'eekee', '.eee.']);
    for (const k of range(i + 6, b.end + 1)) stamp(b, k, j, ['..e..']);
    stamp(b, b.end, j, ['.eee.']);
  },
  // an ice cream cone held up in the left hand: a pink scoop, a cherry on it, and a golden wafer cone
  'big-cone'(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    stamp(b, i - 6, j - 2, ['..r..', '.AAA.', 'AAAAA', 'yoyoy', '.yoy.', '..y..'], b.faceLetters === 'F' ? '.Ck' : '.CSH');
  },
  // an ice cream cart in front of the legs: a white counter over a pink side with a cone painted on it, on two wheels
  'ice-cream-cart'(b) {
    const { end, width: w } = b, i = Math.max(b.lastTop, end - 8), m = Math.round(b.mid);
    if (end - i < 3) return;
    for (const k of range(i, end)) for (const j of range(0, w)) put(b, k, j, k === i ? 'w' : 'A');
    for (const j of range(0, w)) put(b, end, j, '.');
    stamp(b, i + 1, m - 2, ['.www.', 'wwwww', '.yyy.', '..y..'].slice(0, end - i - 1));
    for (const j of [1, w - 5]) stamp(b, end - 2, j, ['.kk.', 'kwwk', '.kk.']);
  },
  // a matador's short jacket, gold over the shoulders and down its fronts, a white shirt, a gold stripe down each leg, and pink stockings below the knee
  'suit-of-lights'(b) {
    const { rows } = b, m = Math.round(b.mid), [t0, t1] = b.torso;
    for (const i of [t0, t1]) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && Math.abs(j - m) >= 2) rows[i][j] = 'A';
    for (const i of b.torso) { put(b, i, m - 2, 'A', 'C'); put(b, i, m + 2, 'A', 'C'); for (const j of [m - 1, m, m + 1]) put(b, i, j, 'w', 'C'); put(b, i, m, 'k', 'w'); }
    for (const i of b.lower) { const [l, r] = span(rows[i], 'T') ?? []; if (l !== undefined) { put(b, i, l, 'A', 'T'); put(b, i, r, 'A', 'T'); } }
    for (const i of b.lower) for (const j of range(0, b.width)) if (rows[i][j] === 'w') rows[i][j] = 'Z';
  },
  // a thin white veil falling from a tall hat, down behind the hair to the waist
  'long-veil'(b) {
    const c = b.faceR + (b.rows[b.eyeRow][b.faceR + 1] === 'H' && b.rows[b.eyeRow][b.faceR + 2] === 'H' ? 3 : 2);
    for (const i of range(b.eyeRow - 1, b.lastTop + 1)) for (const j of [c, c + 1]) put(b, i, j + (i > b.firstTop ? 1 : 0), 'w', '.');
  },
  // a sleeveless Nehru waistcoat over a kurta: a stand-up collar, buttoned down the front
  'nehru-waistcoat'(b) {
    const m = Math.round(b.mid), [l, r] = b.waist;
    for (const i of b.torso) for (const j of range(l, r + 1)) put(b, i, j, 'A', 'C');
    for (const j of [m - 1, m + 1]) put(b, b.torso[0], j, 'w', 'A');
    b.torso.forEach((i, k) => { if (k % 2) put(b, i, m, 'y', 'A'); });
  },
  // a gold jewel on the forehead, hanging from the parting
  tikka(b) { const m = Math.round(b.mid); put(b, b.eyeRow - 1, m, 'y', 'S'); put(b, b.eyeRow - 2, m, 'y', 'SH'); },
  // a full skirt in bands of bright colour, gold between them, little mirrors sewn along the widest ones
  'garba-skirt'(b) {
    const { rows } = b, bands = ['y', 'C', 'g', 'y', 'C', 'b', 'y', 'C', 'y'];
    [...b.lower, b.shoes].filter((i) => rows[i]).forEach((i, k) => { for (const j of range(0, b.width)) if (rows[i][j] === 'C') rows[i][j] = bands[k] === 'C' && j % 3 === 0 ? 'w' : bands[k]; });
  },
  // the left foot off the ground, as somebody running
  'foot-up'(b) {
    const { rows, shoes } = b;
    if (b.faceLetters === 'F' || shoes < 0 || b.lower.length < 4) return;
    const up = b.lower.length >= 6 ? 2 : 1;
    for (const j of range(Math.round(b.mid) + 1, b.width)) {
      const shoe = rows[shoes][j];
      for (const k of range(shoes - up + 1, shoes + 1)) rows[k][j] = '.';
      if (shoe === 'U') rows[shoes - up][j] = 'U';
    }
  },
  // both arms up in the air beside the head
  'arms-up'(b) {
    if (b.faceLetters === 'F') return;
    const { rows, firstTop, waist: [l, r] } = b, hands = [handOf(b, 'right')?.[1], handOf(b, 'left')?.[1]];
    if (hands.includes(undefined)) return;
    for (const i of [...b.torso.slice(1), b.lastTop + 1]) for (const j of range(0, b.width)) if ((j < l || j > r) && 'CS'.includes(rows[i][j])) rows[i][j] = '.';
    for (const [j, out] of [[hands[0], -1], [hands[1], 1]]) {
      put(b, firstTop + 1, out < 0 ? l - 1 : r + 1, 'S', '.');
      for (const k of range(0, 6)) put(b, firstTop - k, j + (k >= 2 ? out : 0), 'S', '.H');
    }
  },
  // the finishing tape across the chest, its ends flying out at the sides, over the runner's paper number
  'finish-tape'(b) {
    const { torso, width: w } = b, m = Math.round(b.mid), i = torso[1], tall = torso.length >= 6;
    stamp(b, i + 1, m - 2, tall ? ['wwwww', 'wwkww', 'wwkww', 'wwkww', 'wwwww'] : ['wwkww', 'wwkww'], 'C');
    for (const j of range(0, w)) put(b, j < 2 || j > w - 3 ? i + 1 : i, j, 'A', '.CS');
    put(b, i + 2, 0, 'A', '.'); put(b, i + 2, w - 1, 'A', '.');
  },
  // a gold belt low on the hips, its end hanging down the front
  'low-belt'(b) {
    const i = b.lastTop + 1, m = Math.round(b.mid);
    for (const j of range(0, b.width)) put(b, i, j, 'A', 'C');
    for (const di of [1, 2, 3]) put(b, i + di, m, 'A', 'C');
  },
  // long sleeves hanging open from the elbow down past the hands, lined in the second colour
  'hanging-sleeves'(b) {
    const m = Math.round(b.mid);
    for (const [i, j] of b.hands) {
      const out = j < m ? -1 : 1;
      for (const di of range(0, 5)) put(b, i + di, j + out, di === 4 ? 'Z' : 'C', '.TS');
      for (const di of range(2, 5)) put(b, i + di, j + 2 * out, 'Z', '.TS');
    }
  },
  // a dupatta across the body, from one shoulder down to the other hip, two wide
  'dupatta-drape'(b) {
    const { torso } = b, [l, r] = span(b.rows[b.lastTop], 'C') ?? [];
    if (l === undefined) return;
    torso.forEach((i, k) => { const c = Math.round(r - ((r - l) * k) / Math.max(1, torso.length - 1)); put(b, i, c, 'Z', 'C'); put(b, i, c - 1, 'Z', 'C'); });
  },
  // the long tail of a kurta, over the trousers to the knee
  'kurta-tail'(b) {
    const { rows, lower } = b;
    for (const i of lower.slice(0, Math.ceil(lower.length / 2))) { const [l, r] = span(rows[i], 'TC') ?? []; if (l !== undefined) for (const j of range(l, r + 1)) put(b, i, j, 'C', 'T.'); }
  },
  // a matador's red cape on its stick, held out at the side in the right hand, dark folds down it
  muleta(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const last = b.end - 1;
    for (const c of range(0, j + 3)) put(b, i, c, 'n');
    for (const k of range(i + 1, last + 1)) for (const c of range(0, j + 2 + (k > i + 3 ? 1 : 0))) put(b, k, c, c % 3 === (k > i + 3 ? 2 : 1) ? 'R' : 'r');
    for (const c of range(0, j + 3)) if (c % 3 !== 0) put(b, last + 1, c, 'r', '.TUZw');
  },
  // the flag of India on a stick in the left hand: saffron, white with a blue wheel, green
  'india-flag'(b) {
    const [i] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const c = b.width - 5;
    for (const k of range(i - 8, i + 2)) put(b, k, c, 'n', k > i - 4 ? '.CTS' : '.CH');
    stamp(b, i - 9, c + 1, ['oooo', 'oooo', 'wwww', 'wbbw', 'wwww', 'gggg', 'gggg'], '.CH');
  },
  // a bull at the left foot, seen from the front: white horns, a brown face, its nose down
  'small-bull'(b) {
    stamp(b, b.end - 6, b.width - 6, ['w....w', 'wwNNww', '.NNNN.', 'NwNNwN', '.NNNN.', '.NppN.', '..NN..']);
  },
  // a striped dandiya stick in each raised hand, leaning in over the head, and gold bangles at the wrists
  'dandiya-sticks'(b) {
    const { firstTop } = b, hands = [handOf(b, 'right')?.[1], handOf(b, 'left')?.[1]];
    if (hands.includes(undefined)) return;
    const up = b.faceLetters === 'F' ? 0 : 5;
    for (const [j, inn] of [[hands[0] - (up ? 1 : 0), 1], [hands[1] + (up ? 1 : 0), -1]]) {
      const i = up ? firstTop - 5 : handOf(b, 'right')[0];
      if (up) put(b, firstTop - 3, j, 'y', 'S');
      for (const [di, dj, ch] of [[1, -1, 'y'], [-1, 1, 'r'], [-2, 2, 'y'], [-3, 3, 'r'], [-4, 4, 'y']]) put(b, i + di, j + dj * inn, ch, '.H');
    }
  },
  // a plain white apron from the waist down
  'white-apron'(b) { const m = Math.round(b.mid); for (const i of b.lower.slice(0, -1)) for (const j of range(m - 3, m + 4)) put(b, i, j, 'w', 'C'); },
  // a red shawl over the shoulders, its two ends crossed to a point at the waist, a darker check in it
  'red-shawl'(b) {
    const { torso } = b, m = Math.round(b.mid);
    torso.forEach((i, k) => { for (const j of range(0, b.width)) if (Math.abs(j - m) <= 6 - Math.max(0, k - 1) * 1.6) put(b, i, j, (i + j) % 3 === 0 ? 'R' : 'r', 'CS'); });
  },
  // a white lace cap's frill round the face, under a tall hat, tied in a bow under the chin
  'frill-bonnet'(b) {
    const { rows, eyeRow, faceL, faceR, firstTop } = b, m = Math.round(b.mid);
    if (b.faceLetters === 'F') return;
    for (const i of range(0, firstTop + 2)) for (const j of range(0, b.width)) if (rows[i][j] === 'H' && !moustache(b, i, j)) rows[i][j] = i >= firstTop ? 'C' : i < eyeRow - 1 ? 'w' : '.';
    for (const i of range(eyeRow - 1, firstTop)) for (const j of [faceL - 1, faceR + 1]) put(b, i, j, 'w', '.');
    for (const j of [m - 2, m - 1, m + 1, m + 2]) put(b, firstTop, j, 'w');
  },
  // a town crier's coat edged in gold down its fronts and at the cuffs, a white waistcoat between
  'crier-trim'(b) {
    const m = Math.round(b.mid);
    for (const i of b.torso) { put(b, i, m, 'w', 'C'); put(b, i, m - 1, 'A', 'C'); put(b, i, m + 1, 'A', 'C'); }
    for (const [i, j] of b.hands) put(b, i - 1, j, 'A', 'C');
  },
  // a big bunch of flowers wrapped in paper, held up in the left hand
  'big-bouquet'(b) {
    const [i] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    stamp(b, i - (b.lower.length >= 6 ? 8 : b.lower.length >= 3 ? 5 : 2), b.width - 8, ['..r.p...', '.rrrppy.', 'yyrgpyyy', '.ygrrgy.', '.wgrrgw.', '..wwww..', '...ww...', '...bb...', '...ww...'], '.CSAHT');
  },
  // a flower stall in front: buckets full of roses, sunflowers and tulips on a green bench
  'flower-stall'(b) {
    const { end, width: w } = b, high = b.lower.length >= 6, i = end - (high ? 8 : 6);
    if (b.lower.length < 3) return;
    const n = Math.floor((w + 1) / 5), l = Math.floor((w - (n * 5 - 1)) / 2);
    range(0, n).forEach((k) => {
      const f = ['r', 'y', 'p', 'o'][k % 4], c = l + k * 5;
      stamp(b, i, c, high ? [`.${f}${f}.`, `${f}${f}${f}${f}`, `${f}g${f}${f}`, 'gGgg', 'eeee', 'ewee', '.ee.'] : [`${f}${f}${f}${f}`, `${f}g${f}${f}`, 'gGgg', 'eeee', '.ee.']);
    });
    for (const j of range(0, w)) { put(b, end - 1, j, 'n'); put(b, end, j, j === 1 || j === w - 2 ? 'n' : '.'); }
  },
  // a big gold hand bell in the left hand, ringing: lines of sound either side of it
  'ringing-bell'(b) {
    const [i] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const c = b.width - 5;
    stamp(b, i - 2, c, ['..n..', '..n..', '..S..', '..y..', '.yyy.', '.yyy.', 'yyyyy', '..k..'].map((l) => (b.faceLetters === 'F' ? l.replace('S', 'C') : l)));
    if (b.lower.length >= 3) stamp(b, i + 1, c - 1, ['.w...w', 'w.....', '......', 'w.....'], 'T.C');
  },
  // a big scroll held open in the right hand, its writing in lines, rolled at the top and the foot
  'crier-scroll'(b) {
    const high = b.lower.length >= 6, i = b.firstTop + 1;
    stamp(b, i, 0, ['NnnnnnnN', '.cccccc.', '.ckkkkc.', '.cccccc.', '.ckkkkc.', '.cccccc.', '.ckkkkc.', '.cccccc.', 'NnnnnnnN'].filter((_, k) => high || ![1, 5, 6].includes(k)));
  },
  // the flag of Wales on a stick in the left hand: a red dragon on white over green
  'welsh-flag'(b) {
    const [i] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const c = b.width - 8, top = b.firstTop;
    for (const k of range(top, i + 4)) put(b, k, c, 'n');
    stamp(b, top, c + 1, ['wwwwwww', 'wrwrrwr', 'rrwrrwr', 'wrrrrrw', 'grrrrgg', 'grggrgg', 'ggggggg']);
  },
  // a fur over the shoulders, its ends falling down each side
  'fur-shoulders'(b) {
    const [t0, t1] = b.torso;
    for (const j of range(0, b.width)) put(b, t0, j, 'Z', 'C');
    const [l, r] = span(b.rows[t1], 'C') ?? [];
    if (l !== undefined) { put(b, t1, l, 'Z', 'C'); put(b, t1, r, 'Z', 'C'); }
  },
  // a dirndl: a white blouse with puffed sleeves, a laced bodice in the top's colour, a full skirt (T) and an apron (Z)
  dirndl(b) {
    const { rows } = b, m = Math.round(b.mid), [t0, t1] = b.torso;
    for (const i of [...b.lower, b.shoes].filter((i) => rows[i])) for (const j of range(0, b.width)) if (rows[i][j] === 'C') rows[i][j] = 'T';
    for (const [i, j] of b.arms) if (!b.hands.some(([hi, hj]) => hi === i && hj === j)) put(b, i, j, 'A', 'C');
    for (const j of range(0, b.width)) put(b, t0, j, 'A', 'C');
    for (const i of b.torso.slice(1)) put(b, i, m, (i - t1) % 2 ? 'C' : 'A', 'C');
    for (const i of b.lower.slice(0, -1)) for (const j of range(m - 2, m + 3)) put(b, i, j, 'Z', 'T');
  },
  // two long plaits in front of the shoulders, tied with red ribbon, on somebody with hair to plait
  plaits(b) {
    const { faceL, faceR, firstTop, lastTop } = b;
    if (b.faceLetters === 'F' || ['man', 'older-man', 'boy', 'baby'].includes(b.name)) return;
    for (const j of [faceL - 1, faceR + 1]) { for (const i of range(firstTop - 2, Math.min(firstTop + 4, lastTop))) put(b, i, j, 'H', '.CASH'); put(b, Math.min(firstTop + 4, lastTop), j, 'r'); }
  },
  // a tall staff in the right hand with a gold cross on its top
  'cross-staff'(b) {
    const j = handOf(b, 'right')?.[1];
    if (j === undefined) return;
    const c = Math.max(1, j - 1), top = b.top + 3;
    for (const i of range(top, b.end + 1)) put(b, i, c, 'y', '.CSUT');
    for (const d of [-1, 1]) { put(b, top + 2, c + d, 'y', '.H'); put(b, top + 3, c + d, 'y', '.H'); }
  },
  // a gold cross on a chain at the chest, and a wide white cape's edge in gold
  'papal-cross'(b) {
    const m = Math.round(b.mid), [t0, t1, t2, t3, t4] = b.torso;
    put(b, t0, m - 2, 'y', 'C'); put(b, t0, m + 2, 'y', 'C'); put(b, t1, m - 1, 'y', 'C'); put(b, t1, m + 1, 'y', 'C');
    for (const i of [t2, t3, t4]) put(b, i, m, 'y'); for (const d of [-1, 1]) put(b, t3, m + d, 'y');
  },
  // a wide flat collar of beads over the shoulders, white, orange and blue, with long beaded earrings
  'maasai-beads'(b) {
    const m = Math.round(b.mid), [t0, t1, t2] = b.torso;
    [[t0, 2, 'ww'], [t1, 4, 'oo'], [t2, 4, 'wr']].forEach(([i, h, two]) => { for (const j of range(m - h, m + h + 1)) put(b, i, j, two[Math.abs(j - m) % 2], 'CSHZ'); });
    for (const i of range(b.eyeRow + 1, b.firstTop)) for (const j of [b.faceL - 1, b.faceR + 1]) put(b, i, j, (i - b.eyeRow) % 2 ? 'w' : 'o', '.H');
  },
  // a shuka: the red cloth's blue check, lines across it and down it
  shuka(b) { const m = Math.round(b.mid); for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if (b.rows[i][j] === 'C' && ((i - b.firstTop) % 3 === 1 || Math.abs(j - m) % 3 === 2)) b.rows[i][j] = 'Z'; },
  // a yellow scarf tied at the neck over a white collar
  'air-scarf'(b) {
    const m = Math.round(b.mid), [t0, t1, t2] = b.torso;
    for (const j of range(m - 2, m + 3)) put(b, t0, j, 'y', 'CSH');
    put(b, t1, m, 'y', 'C'); put(b, t1, m + 1, 'y', 'C'); put(b, t2, m + 1, 'y', 'C'); put(b, t1, m - 1, 'w', 'C'); put(b, t1, m + 2, 'w', 'C');
  },
  // a long wooden staff held upright in the right hand
  staff(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const k of range(b.top + 2, b.end + 1)) put(b, k, j - 1, 'n', '.CSHk');
  },
  // a white jet plane in front, side on, with a red tail and a row of windows
  'small-jet'(b) {
    before(b, ['..............rrr', '.............rrrr', '............rrrr.', '..wwwwwwwwwwwwww.', '.wbwbwbwbwbwbwwww', 'wwwwwwwwwwwwwwww.', '.eeeeeeeeeeeeee..', '......eeeee......', '........eeeee....'],
      ['............rrr', '...........rrr.', '..wwwwwwwwwwww.', 'wbwbwbwbwbwwwww', 'wwwwwwwwwwwwww.', '.eeeeeeeeeeee..', '......eeeee....']);
  },
  // the flag of Kenya on a stick in the left hand: black, red and green, a Maasai shield in the middle
  'kenya-flag'(b) {
    const [i] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const c = b.width - 8, top = b.firstTop;
    for (const k of range(top, i + 3)) put(b, k, c, 'n');
    stamp(b, top, c + 1, ['kkkkkkk', 'kkkrkkk', 'wwrrrww', 'rrrwrrr', 'wwrrrww', 'gggrggg', 'ggggggg']);
  },
  // a pair of gold wings pinned on the chest
  'wings-badge'(b) { const m = Math.round(b.mid), i = b.torso[Math.min(3, b.torso.length - 1)]; for (const j of [m + 1, m + 2, m + 3]) put(b, i, j, 'y', 'C'); },
  // a great brown salted pretzel in front
  'big-pretzel'(b) {
    before(b, ['..nnnn.....nnnn..', '.nncnnnn.nnnncnn.', 'nnc...cnnnc...cnn', 'nn.w...nnn...w.nn', 'nn....nncnn....nn', 'nnn..nnc.cnn..nnn', '.nnwnnn...nnnwnn.', '..nnnnnnnnnnnnn..', '....nnnwnwnnn....'],
      ['..nnnn...nnnn..', '.nncnnn.nnncnn.', 'nn...cnnnc...nn', 'nn.w..nnn..w.nn', '.nn.nncccnn.nn.', '..nwnnnnnnnwn..', '....nnnnnnn....']);
  },
  // a Viking longship in front, side on: a red and white striped sail, a curled prow, shields along its side, the sea under it
  'sail-ship'(b) {
    before(b, ['......rwrwr......', '.nn...rwrwr......', 'nwnn..rwrwr...nn.', 'nn.n.rwrwrwr.n..n', '...n.rwrwrwr.n...', '...n....n....n...', '..nnnnnnnnnnnnn..', '..nyrynbwbnryrn..', '..nryrnwbwnyryn..', '...nnnnnnnnnnn...', 'wtbbwtbbwtbbwtbbw', 'bbtbbbtbbbtbbbtbb'],
      ['.....rwrwr.....', '.nn..rwrwr.....', 'nwn..rwrwr..nn.', '..n.rwrwrwr.n.n', '..n....n....n..', '..nyrynwbnyryn.', '...nnnnnnnnnn..', 'wtbbwtbbwtbbwtb', 'bbtbbbtbbbtbbbt']);
  },
  // welding in front: a big steel girder on the ground, a blue-white arc on it with sparks flying, a gas bottle on a trolley beside it
  'weld-pipe'(b) {
    before(b, ['..y....y.........', 'y...y....y..ee...', '..y..w.y....ee...', '.y..wtw..y.gggg..', '..ywtwtwy..gggg..', 'eeeewtweeeegGGg..', 'eeeeewreeeegGGg..', '.kkkkkkkkk.gGGg..', '.eeeeeeeee.gGGg..', 'eeeeeeeeeeekGGk..', 'kkkkkkkkkkkk..k..'],
      ['..y...y........', 'y..w.y...ee....', '.ywtwy..gggg...', '..wtwtw.gggg...', 'eeewtweegGGg...', '.kkkkkk.gGGg...', 'eeeeeeeegGGg...', 'kkkkkkkkk..k...']);
  },
  // the popemobile in front: a white car with a glass screen round whoever stands in it, a gold badge on its door
  popemobile(b) {
    before(b, ['..tt.........tt..', '..tt.........tt..', '..tt.........tt..', '.ettttttttttttte.', 'wwwwwwwwwwwwwwwww', 'wwwwwyywwwwwwwwyy', 'wwwwyyyywwwwwwwyy', 'wwwwwyywwwwwwwwww', 'eeekkkeeeeekkkeee', '.kkkekkkkkkkekkk.', '..kkkkkkkkkkkkk..'],
      ['..tt.......tt..', '.ettttttttttte.', 'wwwwwwwwwwwwwww', 'wwwyywwwwwwwwyy', 'wwyyyywwwwwwwww', 'eekkkeeeeekkkee', '.kkkkkkkkkkkkk.']);
  },
  // a white prayer shawl over both shoulders, blue stripes across it
  'prayer-shawl'(b) {
    const m = Math.round(b.mid), rows = [...b.torso, ...b.lower.slice(0, 3)], [l, r] = span(b.rows[b.torso[1]], 'C') ?? [];
    if (l === undefined) return;
    rows.forEach((i, k) => { for (const j of range(l, r + 1)) if (Math.abs(j - m) >= 2 - (k ? 0 : 1)) put(b, i, j, k === 2 || k === 4 ? 'b' : 'w', 'CTS'); });
  },
  // a long grey beard, on a grown-up
  'grey-beard'(b) {
    const beside = [...b.rows[b.mouthRow]].some((ch, j) => ch === 'H' && (j < b.faceL || j > b.faceR));
    if (b.faceLetters === 'F' || b.lower.length < 6 || beside) return;   // long hair beside the mouth: no beard
const hair = (i) => [...(b.rows[i] ?? [])].some((ch, j) => ch === 'H' && (j < b.faceL || j > b.faceR)), tash = [...b.rows[b.mouthRow]].some((ch, j) => ch === 'H' && j >= b.faceL && j <= b.faceR);
if (!tash && (hair(b.eyeRow) || hair(b.eyeRow + 1))) return;   // nor on an older woman, whose short hair stops above it
    const m = Math.round(b.mid);
    for (const i of range(b.mouthRow, b.firstTop + 3)) for (const j of range(m - 3, m + 4)) if (!(i === b.mouthRow && Math.abs(j - m) < 2) && Math.abs(j - m) <= 3 - Math.max(0, i - b.firstTop)) put(b, i, j, 'e', 'SCRwH.');
  },
  // a Torah scroll open on a reading desk in front, lines of writing on it, a wooden roller with gold ends at each side
  'torah-open'(b) {
    before(b, ['Z.Z...........Z.Z', 'nnn...........nnn', 'nnncccccccccccnnn', 'nnnckkckkkckkcnnn', 'nnncccccccccccnnn', 'nnnckkkckkkckcnnn', 'nnncccccccccccnnn', 'nnnckckkkckkkcnnn', 'nnnNNNNNNNNNNNnnn', 'Z.ZNNNNNNNNNNNZ.Z', '....NNN...NNN....'],
      ['Z.Z.........Z.Z', 'nnncccccccccnnn', 'nnnckkckkckcnnn', 'nnncccccccccnnn', 'nnnckckkckkcnnn', 'nnnNNNNNNNNNnnn', 'Z.ZNNNNNNNNNZ.Z']);
  },
  // gold sequins that glint, a pink belt
  glitter(b) {
    for (const [k, i] of [...b.torso, ...b.lower].entries()) for (const j of range(0, b.width)) put(b, i, j, (j + 2 * k) % 5 === 0 ? 'w' : (j + 2 * k) % 5 === 3 ? 'A' : 'C', 'CT');
    const [l, r] = span(b.rows[b.lastTop], 'CwA') ?? [0, -1];
    for (const j of range(l, r + 1)) put(b, b.torso.at(-1), j, 'Z');
  },
  // the front edge of a stage with a row of round lights along it, and music notes in the air
  'stage-lights'(b) {
    const { end, width, top } = b, tall = b.lower.length >= 6;
    stamp(b, top + 1, 0, ['.pp', '.p.', '.p.', 'pp.', 'pp.'], '.'); if (tall) { stamp(b, top + 10, 0, ['.t', '.t', 'tt'], '.'); stamp(b, top - 1, width - 3, ['ttt', 't.t', 't.t'], '.'); }
    for (const j of range(0, width)) { if (tall) put(b, end - 1, j, j % 4 < 2 ? 'y' : 'R'); put(b, end, j, j % 4 < 2 ? 'o' : 'R'); }
  },
  // a slim dress to the ankle, slit at one side, edged in gold down the slit and round the hem
  'qipao-cut'(b) {
    const { lower } = b, [l, r] = span(b.rows[b.lastTop], 'C') ?? [];
    if (l === undefined) return;
    const hem = lower.filter((i) => b.rows[i].includes('C'));
    hem.forEach((i, k) => {
      for (const j of range(0, b.width)) if ((j < l || j > r) && 'Ck'.includes(b.rows[i][j])) b.rows[i][j] = b.faceLetters === 'F' && (j === l - 1 || j === r + 1) ? 'k' : '.';
      if (k >= Math.floor(hem.length / 2)) { put(b, i, r, b.faceLetters === 'F' ? 'k' : 'S', 'C'); put(b, i, r - 1, 'A', 'C'); }
      if (k === hem.length - 1) for (const j of range(l, r)) put(b, i, j, 'A', 'C');
    });
    for (const [i, j] of b.arms) if (b.hands.some(([hi, hj]) => hj === j && hi === i + 1)) put(b, i, j, 'A', 'C');
  },
  // sprays of gold flowers on the cloth
  'gold-sprays'(b) {
    const m = Math.round(b.mid), t = b.torso, low = b.lower.filter((i) => b.rows[i].includes('C'));
    for (const [i, j] of [[t[2], m - 2], [t.at(-1), m + 2], ...(low.length > 3 ? [[low[2], m - 1]] : [])]) { put(b, i, j, 'w', 'C'); for (const [x, y] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) put(b, i + x, j + y, 'A', 'C'); }
    put(b, t[1], m + 1, 'A', 'C'); put(b, t[1], m + 2, 'A', 'C');
  },
  // a white blouse stitched in red, a black laced waistcoat, a red skirt banded with flowers and ribbon
  'folk-stitch'(b) {
    const { torso, lower } = b, m = Math.round(b.mid), [l, r] = span(b.rows[b.lastTop], 'C') ?? [];
    if (l === undefined) return;
    for (const [n, [i, j]] of b.arms.entries()) if (!b.hands.some(([hi, hj]) => hi === i && hj === j) && n % 3 !== 2) put(b, i, j, 'r', 'C');
    torso.forEach((i, k) => { for (const j of range(l, r + 1)) { if (k >= 2) put(b, i, j, Math.abs(j - m) < 1 ? 'r' : Math.abs(j - m) === 1 && k % 2 ? 'y' : 'k', 'C'); else if (Math.abs(j - m) === 1) put(b, i, j, 'r', 'C'); } });
    const hem = [...lower, b.shoes].filter((i) => b.rows[i]?.includes('C'));
    hem.forEach((i, k) => { for (const j of range(0, b.width)) put(b, i, j, k === hem.length - 1 ? 'gyrwby'[j % 6] : k === hem.length - 3 ? (j % 3 ? 'y' : 'w') : k === hem.length - 4 ? 'g' : 'Z', 'C'); });
    for (const i of hem.slice(0, -1)) for (const j of [m - 1, m, m + 1]) if (hem.length > 3) put(b, i, j, (i + j) % 3 ? 'w' : 'r');
  },
  // dark glasses, and a curly wire from one ear down to the collar
  earpiece(b) {
    if (b.faceLetters === 'F') return;
    for (const j of range(b.faceL, b.faceR + 1)) put(b, b.eyeRow, j, 'k');
    for (const j of [b.faceL + 2, b.faceR - 1]) put(b, b.eyeRow, j, 'e', 'k');
    for (const i of range(b.eyeRow + 1, b.firstTop + 1)) put(b, i, b.faceR + 1, (i - b.eyeRow) % 2 ? 'w' : 'e');
  },
  // a yellow badge, and a radio on the belt
  'guard-badge'(b) {
    const { torso } = b, m = Math.round(b.mid), [l, r] = span(b.rows[b.lastTop], 'C') ?? [];
    if (l === undefined) return;
    for (const [i, j] of [[torso[2], m + 2], [torso[2], m + 3], [torso[3], m + 2], [torso[3], m + 3]]) put(b, i, j, 'y', 'CAw');
    for (const j of [m - 1, m, m + 1]) put(b, torso[0], j, 'w', 'C'); for (const i of torso.slice(0, 4)) put(b, i, m, 'k');
    for (const j of range(l, r + 1)) put(b, torso.at(-1), j, 'n', 'C'); put(b, torso.at(-1), m, 'y');
  },
  // a red velvet rope hung between two gold posts in front
  'velvet-rope'(b) {
    before(b, ['.yyy.........yyy.', '.yyy.........yyy.', '..y...........y..', '..yr.........ry..', '..yrr.......rry..', '..y.rrr...rrr.y..', '..y...rrrrr...y..', '..y...........y..', '..y...........y..', '.yyy.........yyy.', 'yyyyy.......yyyyy'],
      ['.yyy.......yyy.', '..y.........y..', '..yrr.....rry..', '..y.rrrrrrr.y..', '..y.........y..', '..y.........y..', 'yyyyy.....yyyyy']);
  },
  // a thin cream shirt worn loose to the hip, stitched all down the front
  'barong-front'(b) {
    const { torso, lower } = b, m = Math.round(b.mid), [l, r] = span(b.rows[b.lastTop], 'C') ?? [];
    if (l === undefined) return;
    const long = [...torso, ...lower.slice(0, Math.min(2, Math.floor(lower.length / 2)))];
    for (const i of long.slice(torso.length)) for (const j of range(l, r + 1)) put(b, i, j, 'C');
    long.forEach((i, k) => { put(b, i, m, k < 4 ? 'w' : 'C', 'CS'); for (const d of [2, 3]) { put(b, i, m - d, (k + d) % 2 ? 'Z' : 'C', 'C'); put(b, i, m + d, (k + d) % 2 ? 'Z' : 'C', 'C'); } put(b, i, m - 1, 'Z', 'C'); put(b, i, m + 1, 'Z', 'C'); });
    for (const j of [m - 1, m, m + 1]) put(b, torso[0], j, 'w', 'CSZ');
  },
  // a small flag of the Philippines held up at the side
  'philippine-flag'(b) {
    const [i] = handOf(b, 'left') ?? [];
    if (i === undefined || b.lower.length < 3) return;
    const c = b.width - 5;
    for (const k of range(i - 9, i + 2)) put(b, k, c, 'n', k > i - 4 ? '.CTSZ' : '.CH');
    stamp(b, i - 10, c + 1, ['wbbb', 'wwbb', 'wywb', 'wywr', 'wwrr', 'wrrr'], '.CH');
  },
  // long ribbons in many colours, hanging down behind the shoulders
  'ribbon-ends'(b) {
    const down = b.firstTop + Math.min(5, b.torso.length);
    for (const i of range(b.eyeRow - 1, down)) for (const [n, j] of [b.faceL - 3, b.faceL - 2, b.faceR + 2, b.faceR + 3].entries()) put(b, i, j, (i + n) % 5 === 4 ? 'w' : 'ygrb'[n], '.H');
  },
  // a microphone on a tall stand in front
  'mic-stand'(b) {
    const c = b.faceR + 2;
    for (const i of range(b.mouthRow + 1, b.end)) put(b, i, c, 'e'); put(b, b.mouthRow + 1, c - 1, 'e');
    for (const [i, j] of [[b.mouthRow - 1, c - 1], [b.mouthRow - 1, c - 2], [b.mouthRow, c - 1], [b.mouthRow, c - 2]]) put(b, i, j, 'k');
    put(b, b.mouthRow - 1, c - 2, 'w');
    for (const j of [c - 2, c - 1, c, c + 1, c + 2]) put(b, b.end - 1, j, 'e');
  },
  // a Lakota woman's hide dress: a yoke of blue beads across the shoulders, edged in gold and red, and fringe at the sleeves and the hem
  'hide-dress'(b) {
    const { torso, lower } = b, m = Math.round(b.mid), small = lower.length < 6, yoke = torso.slice(0, small ? 2 : 3);
    const across = (i, f) => { for (const j of range(0, b.width)) f(j); };
    yoke.forEach((i, k) => across(i, (j) => put(b, i, j, i === yoke.at(-1) ? (Math.abs(j - m) % 3 === 0 ? 'r' : 'y') : k && Math.abs(j - m) % 3 === 2 ? 'y' : 'A', 'C')));
    fringed(b, b.arms.filter(([i, j]) => b.rows[i][j] === 'C'));
    const skirt = lower.filter((i) => b.rows[i].includes('C')), knee = skirt[Math.floor(skirt.length / 2) - 1];
    if (skirt.length > 4) across(knee, (j) => { if (Math.abs(j - m) % 3 === 1) for (const i of [knee, knee + 1]) put(b, i, j, 'Z', 'C'); });
    for (const i of skirt.slice(small ? -1 : -2)) fringed(b, range(0, b.width).map((j) => [i, j]));
  },
  // a Lakota man's hide shirt and leggings: strips of blue beads with gold and red blocks over the shoulders, down the sleeves and down
  // the outside of each leg, fringe at the hem and the seams, and a red cloth in front
  'hide-shirt'(b) {
    const { torso, lower } = b, m = Math.round(b.mid), small = lower.length < 6, bead = (k) => (k % 3 === 1 ? 'y' : k % 6 === 5 ? 'r' : 'A');
    for (const side of [-1, 1]) torso.slice(0, small ? 3 : 5).forEach((i, k) => put(b, i, m + side * 2, bead(k), 'C'));
    b.arms.forEach(([i, j]) => put(b, i, j, bead(i), 'C'));
    const [l, r] = span(b.rows[lower[0]] ?? [], 'T') ?? [];
    if (l === undefined) return;
    const shirt = lower.slice(0, small ? 1 : 2);
    for (const i of shirt) for (const j of range(l, r + 1)) put(b, i, j, 'C', 'T');
    fringed(b, range(l, r + 1).map((j) => [shirt.at(-1), j]));
    lower.slice(shirt.length).forEach((i, k) => {
      const [a, z] = span(b.rows[i], 'T') ?? [];
      if (a === undefined) return;
      for (const [j, out] of [[a, a - 1], [z, z + 1]]) { put(b, i, j, bead(k)); if (k % 2 === 0) put(b, i, out, 'Z', '.'); }
      if (k < (small ? 1 : 2)) for (const j of [m - 1, m, m + 1]) put(b, i, j, 'r', 'T.');
    });
  },
  // hair in two long braids, tied at the ends, down over the front of the shoulders
  'two-braids'(b) {
    if (b.faceLetters === 'F') return;
    const low = b.firstTop + (b.lower.length < 6 ? 2 : 4);
    // from the hair beside the face, or its edge where that is short
    const beside = b.rows[b.eyeRow][b.faceL - 1] === 'H' ? 1 : 0;
    for (const c of [b.faceL - beside, b.faceR + beside]) { for (const i of range(b.mouthRow, low)) put(b, i, c, 'H', '.HCSAZyr'); put(b, low, c, 'r', 'CAZyr'); }
  },
  // a baby wrapped in a blanket, arms and legs in it, one fold across the front
  swaddle(b) {
    const m = Math.round(b.mid), rows = range(b.firstTop, b.rows.length);
    rows.forEach((i, k) => {
      const half = k === rows.length - 1 ? 2 : 3;
      for (const j of range(0, b.width)) b.rows[i][j] = Math.abs(j - m) > half ? '.' : Math.abs(j - m + 2 - k) < 1 ? 'Z' : 'C';
    });
  },
  // a bright wrapper printed with spots, a yoke of beads, and a sash of the headwrap's cloth down one side
  ankara(b) {
    const m = Math.round(b.mid), all = [...b.torso, ...b.lower];
    all.forEach((i, k) => { for (const j of range(0, b.width)) if (k >= b.torso.length - 1 && 'C'.includes(b.rows[i][j])) b.rows[i][j] = (k % 4 === 0 && (j + m) % 4 === 0) || (k % 4 === 2 && (j + m) % 4 === 2) ? 'Z' : 'T'; });
    b.torso.slice(0, 2).forEach((i) => { for (const j of [m - 2, m - 1, m, m + 1, m + 2]) put(b, i, j, (i + j) % 2 ? 'y' : 'A', 'CS'); });
    all.slice(0, 9).forEach((i) => { for (const j of [m + 3, m + 4]) put(b, i, j, 'A', 'CTZ'); });
  },
  // a small flag of Nigeria on a stick
  'nigeria-flag'(b) {
    if (b.lower.length < 3) return;
    const c = b.width - 7, top = b.firstTop - (b.width > 15 ? 2 : 0);
    for (const k of range(top, top + 11)) put(b, k, c, 'n');
    stamp(b, top, c + 1, ['GGwwGG', 'GGwwGG', 'GGwwGG', 'GGwwGG', 'GGwwGG']);
  },
  // a wide robe to the wrists, gold stitching in a long panel at the chest
  'agbada-stitch'(b) {
    const m = Math.round(b.mid), { torso, lower } = b, [l, r] = span(b.rows[torso[1]], 'C') ?? [];
    if (l === undefined) return;
    [...torso.slice(1), ...lower.slice(0, Math.max(1, lower.length - 4))].forEach((i, k) => { for (const j of range(Math.max(0, l - 1 - (k > 1 ? 1 : 0)), Math.min(b.width, r + 2 + (k > 1 ? 1 : 0)))) put(b, i, j, 'C', '.TUS'); });
    torso.forEach((i, k) => { for (const j of range(m - 2, m + 3)) put(b, i, j, (j - m + k + 8) % 2 || Math.abs(j - m) === 2 ? 'A' : 'C', 'CS'); });
    for (const i of lower.slice(0, 2)) put(b, i, m, 'A', 'C');
  },
  // a black suit for the Day of the Dead: a white shirt front, a red bow tie and a marigold at the lapel
  'catrin-suit'(b) {
    const m = Math.round(b.mid), { torso } = b;
    torso.slice(0, 4).forEach((i, k) => { for (const j of range(m - (k < 2 ? 1 : 0), m + (k < 2 ? 2 : 1))) put(b, i, j, 'w', 'CS'); });
    for (const j of [m - 1, m, m + 1]) put(b, torso[0], j, j === m ? 'R' : 'r', 'wCS');
    put(b, torso[1], m + 3, 'o', 'C'); put(b, torso[1], m + 2, 'y', 'C'); put(b, torso[2], m + 3, 'y', 'C');
  },
  // a long purple dress with a lace front and hem, and a sash of marigold colours
  'catrina-dress'(b) {
    const m = Math.round(b.mid), { torso, lower } = b;
    for (const j of range(m - 2, m + 3)) put(b, torso[0], j, 'w', 'CS');
    torso.slice(1).forEach((i, k) => { put(b, i, m, 'w', 'C'); if (k % 2) { put(b, i, m - 1, 'w', 'C'); put(b, i, m + 1, 'w', 'C'); } });
    for (const j of range(0, b.width)) put(b, b.lastTop, j, (j % 2) ? 'o' : 'y', 'C');
    lower.forEach((i, k) => { for (const j of range(0, b.width)) if (k >= lower.length - 2) put(b, i, j, (j + k) % 2 ? 'w' : 'A', 'C'); else if (k === Math.floor(lower.length / 2)) put(b, i, j, (j % 3) ? 'C' : 'p', 'C'); });
  },
  // a face painted as a skull, their own skin at its edges and the neck: white, black round the eyes, a stitched mouth
  'skull-face'(b) {
    if (b.faceLetters === 'F') return;
    const m = Math.round(b.mid), { eyeRow, mouthRow, faceL, faceR } = b;
    for (const i of b.head) if (i <= mouthRow + 1) for (const j of range(faceL + 1, faceR)) put(b, i, j, 'w', 'SR');
    for (const j of range(faceL + 1, faceR)) if (b.rows[eyeRow][j] === 'k') { const s = j < b.mid ? -1 : 1; for (const [y, x] of [[1, 0], [0, s], [1, s]]) if (j + x > faceL && j + x < faceR) put(b, eyeRow + y, j + x, 'k', 'w'); }
    for (const j of range(faceL + 1, faceR)) put(b, mouthRow, j, (j - m) % 2 === 0 ? 'k' : 'w', 'wR');
  },
  // marigolds, candles and a sugar skull in front
  marigolds(b) {
    before(b, ['.y.............y.', '.w....kkkkk....w.', '.w...kwwwwwk...w.', '.w.o.kwkwkwk.o.w.', '.woyokwwkwwkoyow.', '.w.o..kwkwk..o.w.', 'ooyoooookooooyooo', 'oyoryooyoryooyory'],
      ['.y...........y.', '.w...kkkkk...w.', '.w..kwkwkwk..w.', '.wo.kwwkwwk.ow.', '.w...kwkwk...w.', 'ooyoooyoooyoooo']);
  },
  // white cross straps, gold buttons and gold at the shoulders of a red band jacket
  'band-front'(b) {
    const { torso } = b, m = Math.round(b.mid), [l, r] = span(b.rows[b.lastTop], 'C') ?? [], n = Math.max(1, torso.length - 1);
    if (l === undefined) return;
    torso.forEach((i, k) => { const c = Math.round(l + ((r - l) * k) / n); put(b, i, c, 'w', 'C'); put(b, i, l + r - c, 'w', 'C'); });
    for (const j of range(0, b.width)) if (Math.abs(j - m) > 2) put(b, torso[0], j, 'y', 'C');
  },
  // a padded beater in each hand, out at the sides of the drum
  drumsticks(b) {
    for (const side of ['left', 'right']) { const [i, j] = handOf(b, side) ?? []; if (i === undefined || b.lower.length < 3) continue; const s = side === 'left' ? 1 : -1; for (const [y, x, c] of [[-1, 1, 'n'], [-2, 1, 'n'], [-3, 1, 'w'], [-3, 2, 'w'], [-4, 1, 'w'], [-4, 2, 'w']]) put(b, i + y, j + s * x, c); }
  },
  // a woman's loose robe in Egypt: a yoke stitched in gold, printed cloth under it, gold at the cuffs
  'galabeya-yoke'(b) {
    const m = Math.round(b.mid), { torso, lower } = b;
    torso.slice(0, 3).forEach((i, k) => { for (const j of range(m - 3 + k, m + 4 - k)) put(b, i, j, k === 0 || Math.abs(j - m) === 3 - k ? 'y' : (j - m + k) % 2 ? 'o' : 'C', 'CS'); });
    [...torso.slice(4), ...lower].forEach((i, k) => { for (const j of range(0, b.width)) if (k % 3 === 0 && (j - m + 40 + (k % 2) * 2) % 4 === 0) put(b, i, j, 'A', 'C'); });
    for (const [i, j] of b.arms) if (b.hands.some(([hi, hj]) => hj === j && hi === i + 1)) put(b, i, j, 'y', 'C');
  },
  // a long loose robe with thin stripes, wide sleeves and an open round neck
  'galabeya-stripes'(b) {
    const m = Math.round(b.mid), all = [...b.torso, ...b.lower];
    for (const i of all) for (const j of range(0, b.width)) if (Math.abs(j - m) % 3 === 2) put(b, i, j, 'A', 'C');
    if (b.faceLetters !== 'F') put(b, b.torso[0], m, 'S', 'C'); put(b, b.torso[1], m, 'A', 'C'); put(b, b.torso[2], m, 'A', 'C');
  },
  // a small flag of Egypt on a stick
  'egypt-flag'(b) {
    if (b.lower.length < 3) return;
    const c = b.width - 7, top = b.firstTop - (b.width > 15 ? 2 : 0);
    for (const k of range(top, top + 11)) put(b, k, c, 'n');
    stamp(b, top, c + 1, ['rrrrrr', 'rrrrrr', 'wwyyww', 'wwyyww', 'kkkkkk', 'kkkkkk']);
  },
  // a Xhosa man in white umbhaco: a wrap to the knee and a long cloth over the left shoulder, both edged in black, strings of beads across the chest, beads round the wrists and the head
  'xhosa-men'(b) {
    const m = Math.round(b.mid), { torso, lower } = b, wrap = lower.filter((i) => b.rows[i].includes('C')), all = [...torso, ...wrap];
    wrap.slice(-3).forEach((i, k) => { if (k !== 1 || wrap.length < 3) for (const j of range(0, b.width)) put(b, i, j, 'k', 'C'); });
    all.forEach((i, k) => { const edge = m - 4 + k; for (const j of range(0, b.width)) if (k < torso.length + 1) { if (j === edge && j <= m + 4) put(b, i, j, 'k', 'C'); else if (j < edge) put(b, i, j, 'A', 'C'); } });
    torso.slice(0, 3).forEach((i, k) => { for (const j of range(m - 2, m + 3)) put(b, i, j, k === 0 ? 't' : k === 1 ? ((j - m) % 2 ? 'w' : 'r') : ((j - m) % 2 ? 'y' : 't'), 'CSkA'); });
    for (const [i, j] of b.hands) put(b, i - 1, j, 't', 'CSA');
    if (b.faceLetters !== 'F') for (const j of range(b.faceL, b.faceR + 1)) put(b, b.eyeRow - 1, j, 'twr'[(j - b.faceL) % 3], 'SH');
  },
  // black bands round an ochre skirt, and wide collars of beads in turquoise, white, red and yellow
  'xhosa-bands'(b) {
    const m = Math.round(b.mid), { torso, lower } = b;
    lower.forEach((i, k) => { const up = lower.length - 1 - k; if (up === 0 || up === 1 || up === 3 || up === 5) for (const j of range(0, b.width)) put(b, i, j, 'k', 'C'); });
    torso.slice(0, 4).forEach((i, k) => { for (const j of range(m - 4 + (k > 2 ? 1 : 0), m + 5 - (k > 2 ? 1 : 0))) put(b, i, j, k === 0 ? 't' : k === 1 ? ((j - m) % 2 ? 'w' : 'r') : k === 2 ? 't' : ((j - m) % 2 ? 'y' : 'k'), 'CS'); });
    for (const j of range(0, b.width)) put(b, b.lastTop, j, 'k', 'C');
  },
  // a small flag of South Africa on a stick
  'south-africa-flag'(b) {
    if (b.lower.length < 3) return;
    const c = b.width - 7, top = b.firstTop;
    for (const k of range(top, top + 11)) put(b, k, c, 'n');
    stamp(b, top, c + 1, ['Grrrrr', 'yGrrrr', 'kyGwww', 'kkyGGG', 'kyGwww', 'yGbbbb', 'Gbbbbb']);
  },
  // a cloth wrapped round the hips to the knee, over bare legs
  'xhosa-knee'(b) {
    const { lower } = b, [l, r] = span(b.rows[b.lastTop], 'C') ?? [];
    if (l === undefined) return;
    const long = Math.max(2, Math.round(lower.length * 0.6)), two = lower.length > 5;
    lower.forEach((i, k) => { for (const j of range(0, b.width)) if (b.rows[i][j] === 'T') b.rows[i][j] = k < long ? '.' : 'S'; if (k < long) for (const j of range(l - (k > 1 && two ? 1 : 0), r + 1 + (k > 1 && two ? 1 : 0))) b.rows[i][j] = 'C'; });
  },
  // a man's folk dress: a white shirt stitched in red at the neck and cuffs, a black waistcoat embroidered with flowers, a woven red sash with its ends hanging, dark trousers and tall boots
  'folk-waistcoat'(b) {
    const m = Math.round(b.mid), { torso, lower } = b, [l, r] = span(b.rows[b.lastTop], 'C') ?? [], small = lower.length < 6;
    if (l === undefined) return;
    torso.forEach((i, k) => { for (const j of range(l, r + 1)) { const d = Math.abs(j - m); if (d > 1) put(b, i, j, 'k', 'C'); else if (d === 1 && k > 1) put(b, i, j, 'y', 'C'); } });
    for (const side of [-1, 1]) for (const [k, d, c] of small ? [[1, 2, 'r'], [2, 3, 'g']] : [[1, 3, 'r'], [2, 2, 'g'], [2, 3, 'y'], [3, 3, 'r'], [4, 2, 'r'], [5, 3, 'g']]) if (torso[k] !== undefined) put(b, torso[k], m + side * d, c, 'k');
    for (const j of [m - 1, m, m + 1]) put(b, torso[0], j, 'r', 'CS');
    if (torso[1] !== undefined) put(b, torso[1], m, 'r', 'C');
    for (const [i, j] of b.arms) if (b.hands.some(([hi, hj]) => hj === j && hi === i + 1)) put(b, i, j, 'r', 'C');
    for (const j of range(l, r + 1)) put(b, small ? b.lastTop : lower[0], j, (j - m) % 2 ? 'r' : 'Z', 'CTky');
    if (!small) for (const i of lower.slice(1, 4)) { put(b, i, l + 1, i === lower[3] ? 'y' : 'r', 'T'); put(b, i, l + 2, i === lower[3] ? 'y' : 'Z', 'T'); }
    for (const i of lower.slice(small ? -1 : -3)) for (const j of range(0, b.width)) put(b, i, j, 'U', 'T');
  },
  // a great bass drum in front, a pair of music notes on its white skin, a red and gold rim
  'bass-drum'(b) {
    before(b, ['.....kkkkkkk.....', '...kkryryryrkk...', '..kyrwwwwwwwryk..', '.kyrwwwwwwwwwryk.', '.yrwwwkkkkkkwwry.', 'krwwwwkkkkkkwwwrk', 'kywwwwkwwwwkwwwyk', 'krwwwwkwwwwkwwwrk', 'kywwwkkwwwkkwwwyk', '.rywkkkwwkkkwwyr.', '.krykkwwwkkwwyrk.', '..krywwwwwwwyrk..', '...kkyryryrykk...', '.....kkkkkkk.....'],
      ['....kkkykkk....', '..kryrwwwryrk..', '.krwwwwwwwwwrk.', 'krwwwwkkkkwwwrk', 'kywwwwkwwkwwwyk', 'krwwwkkwkkwwwrk', 'kywwwkkwkkwwwyk', '.kywwwwwwwwwyk.', '..kyrywwwyryk..', '....kkkrkkk....']);
  },
  // a nemes: a striped headcloth over the head, its two lappets down beside the face onto the chest
  nemes(b) {
    enclose(b, { shell: 'A', window: 'face' });
    const { rows, top, firstTop, faceL, faceR } = b;
    for (const i of range(top - 1, firstTop)) for (const j of range(0, b.width)) if (rows[i][j] === 'A' && (i - top) % 2 === 0) rows[i][j] = 'Z';
    // the lappets: down from beside the face to the chest, striped
    for (const [k, i] of range(firstTop - 2, firstTop + 2).entries()) for (const j of [faceL - 1, faceR + 1]) put(b, i, j, k % 2 ? 'Z' : 'A', '.CSH');
    // the cobra on the brow
    put(b, top - 1, Math.round(b.mid), 'A');
  },
  // a broad collar of gold and blue beads over the shoulders
  'broad-collar'(b) {
    const { torso, mid } = b, m = Math.round(mid);
    for (const j of range(0, b.width)) { put(b, torso[0], j, Math.abs(j - m) <= 1 ? 'S' : 'A', 'C'); if (Math.abs(j - m) <= 3) put(b, torso[1], j, Math.abs(j - m) === 0 ? 'A' : 'Z', 'C'); }
    if (b.faceLetters === 'F') for (const j of [m - 1, m, m + 1]) put(b, torso[0], j, 'F', 'S');
  },
  // wings behind the shoulders: white feathers rising above them and out either side, narrowing down to the waist
  wings(b) {
    const { torso } = b, [l, r] = span(b.rows[torso[1]], 'CSAZ'), t = torso[0];
    // each row's feathers, from the body outwards: w white, Z the line between feathers
    const shape = [[t - 3, 'w'], [t - 2, 'ww'], [t - 1, 'wwZ'], [t, 'wwwZ'], [t + 1, 'wZww'], [t + 2, 'wwZ'], [t + 3, 'Zw'], [t + 4, 'w'], [t + 5, 'Z']];
    for (const [i, feathers] of shape) [...feathers].forEach((ch, k) => { put(b, i, l - 1 - k, ch, '.'); put(b, i, r + 1 + k, ch, '.'); });
  },
  // a seam down each side of a wetsuit, top and legs
  seams(b) {
    const [l, r] = span(b.rows[b.lastTop], 'C');
    for (const i of b.torso.slice(2)) { put(b, i, l, 'A', 'C'); put(b, i, r, 'A', 'C'); }
    for (const i of b.lower) { const found = span(b.rows[i], 'T'); if (found) { put(b, i, found[0], 'A', 'T'); put(b, i, found[1], 'A', 'T'); } }
  },
  // flippers: each shoe a column wider, outwards
  fins(b) {
    if (b.shoes < 0) return;
    const found = runs(b.rows[b.shoes], 'U');
    for (const [a, z] of found) if (a < b.mid) put(b, b.shoes, a - 1, 'U', '.'); else put(b, b.shoes, z + 1, 'U', '.');
  },
  'dive-hood': (b) => enclose(b, { shell: 'C', window: 'face' }),
  // a diving mask: a frame round the eyes, glass between, the eyes showing through it
  'dive-mask'(b) {
    const { rows, eyeRow, faceL, faceR } = b;
    for (const j of range(faceL, faceR + 1)) {
      put(b, eyeRow - 1, j, 'A');
      if (j === faceL || j === faceR) put(b, eyeRow, j, 'A');
      else if (rows[eyeRow][j] !== 'k' || b.faceLetters === 'F') put(b, eyeRow, j, 'e');
    }
  },
  // a snorkel up the side of the head, from the mouth to above it
  snorkel(b) {
    const j = b.faceR + 1;
    for (const i of range(b.top - 1, b.mouthRow + 1)) put(b, i, j, 'Z');
    put(b, b.mouthRow, b.faceR, 'Z');
  },
  // a magician's wand held out from the right hand, black with a white tip
  wand(b) {
    const [i, j] = b.hands.filter(([, hj]) => hj > b.mid).sort(([a], [z]) => z - a)[0] ?? [];
    if (i === undefined) return;
    put(b, i - 1, j + 1, 'k', '.'); put(b, i - 2, j + 2, 'k', '.'); put(b, i - 3, j + 3, 'w', '.');
  },
  cape(b) {
    for (const i of [...b.torso.slice(1), ...b.lower.slice(0, -1)]) {
      const [l, r] = span(b.rows[i], 'CTSAZ');
      put(b, i, l - 1, 'A', '.'); put(b, i, r + 1, 'A', '.');
    }
  }
};

/**
 * Where a person holds something on one `side` ('right' is theirs, on the left of the picture):
 * their hand, or on an outline, which has none, the bottom of its arm.
 */
function handOf(b, side) {
  const out = (j) => (side === 'right' ? j < b.mid : j > b.mid);
  const hand = b.hands.filter(([, j]) => out(j)).sort(([a], [z]) => z - a)[0];
  if (hand) return hand;
  const cols = range(0, b.width).filter((j) => out(j) && b.torso.some((i) => b.rows[i][j] === 'C'));
  if (!cols.length) return null;
  const j = side === 'right' ? Math.min(...cols) : Math.max(...cols);
  const i = b.torso.filter((t) => b.rows[t][j] === 'C').at(-1);
  return [i, j];
}

/** An apron over the front, or overalls' straps and bib: what both do to the top and the legs. */
function bib(b, add) {
  const { rows, torso } = b, legs = rows.map((r, i) => (r.includes('T') ? i : -1)).filter((i) => i >= 0);
  for (const [n, i] of [...torso, ...legs].entries()) {
    const [l, r] = span(rows[i].join(''), 'CT') ?? [0, -1];
    for (let j = l + 2; j <= r - 2; j++) {
      if (add === 'apron' && n >= 1) put(b, i, j, rows[i][j] === 'C' || rows[i][j] === 'T' ? 'A' : rows[i][j]);
      if (add === 'straps' && torso.includes(i)) {
        const k = torso.indexOf(i);
        if (k >= 3 || j === l + 2 || j === r - 2) put(b, i, j, rows[i][j] === 'C' ? 'T' : rows[i][j]);
      }
    }
  }
}

/** The room put round a person while they are dressed, taken off again where nothing went in it. */
const ROOM = 2;

const dressedRows = new Map();

/** A person's rows as they look in what they wear: the clothes added, and their hat on, over their own rows or `bare` ones as big. Kept once made. */
function personRows(name, wears = null, bare = PEOPLE[name].rows) {
  const key = `${name} ${wears}${bare === PEOPLE[name].rows ? '' : ` ${bare.join()}`}`;
  if (dressedRows.has(key)) return dressedRows.get(key);
  const outfit = outfitOn(name, wears);
  const own = bare, wide = own[0].length + 2 * ROOM;
  let rows = [...Array.from({ length: ROOM }, () => '.'.repeat(wide)), ...own.map((r) => '.'.repeat(ROOM) + r + '.'.repeat(ROOM))].map((r) => [...r]);
  const b = { ...bodyOf(rows), o: outfit };
  for (const part of PARTS) if (outfit?.add?.includes(part)) PART[part](b, outfit);
  // the room taken off again: as much as nothing went in, on each side and above
  const used = (j) => rows.some((r) => r[j] !== '.');
  let left = 0, right = 0, above = 0;
  while (left < ROOM && !used(left)) left++;
  while (right < ROOM && !used(wide - 1 - right)) right++;
  while (above < ROOM && rows[above].every((ch) => ch === '.')) above++;
  rows = rows.slice(above).map((r) => r.slice(left, wide - right));
  const hat = HATS[outfit?.hat];
  if (hat) {
    const top = rows.findIndex((r) => r.some((ch) => ch !== '.'));
    const cols = rows.slice(top, top + 3).flatMap((r) => r.map((ch, j) => (ch === '.' ? -1 : j)).filter((j) => j >= 0));
    const cx = (Math.min(...cols) + Math.max(...cols)) / 2, hw = hat[0].length;
    let hatLeft = Math.round(cx - (hw - 1) / 2), hatTop = top + 1 - (hat.length - 1);
    const padL = Math.max(0, -hatLeft), padR = Math.max(0, hatLeft + hw - rows[0].length), padT = Math.max(0, -hatTop);
    rows = [...Array.from({ length: padT }, () => Array(rows[0].length).fill('.')), ...rows].map((r) => [...Array(padL).fill('.'), ...r, ...Array(padR).fill('.')]);
    hatLeft += padL; hatTop += padT;
    hat.forEach((line, i) => [...line].forEach((ch, j) => { if (ch !== '.') rows[hatTop + i][hatLeft + j] = ch; }));
  }
  const done = rows.map((r) => r.join(''));
  dressedRows.set(key, done);
  return done;
}

/** Everyday tops, one chosen for each person by their name so they look the same in every scene. */
const TOPS = ['#55d6be', '#8e5bd6', '#d63a3a', '#1f4e9c', '#ff8c2a', '#3fa34d', '#ffcc4d', '#ff7eb6'];
/**
 * Everyday trousers and skirts, chosen the same way. Mid colours, that stand out from every built-in place: people have no
 * outline, and the dark ones these were (navy, blue, brown, purple) could not be told from the living room's wall, a bedroom's,
 * the night or the plain dark blue, so whoever stood there was a top over a pair of shoes (23 Dec 2026).
 */
const LEGS = ['#7a86a0', '#6b93c4', '#a34a5a', '#8a76b0'];

/**
 * The things, by name: each drawing's rows, any colours of its own, its group, and what it is.
 * A thing whose name is also an icon's is drawn from here on a stage: a bigger, finer house.
 */
const THINGS = {
  // ----- post and paperwork
  letter: {
    group: 'Post and paperwork', says: 'a letter in its envelope',
    rows: [
      'kkkkkkkkkkkkkk',
      'kwkwwwwwwwwkwk',
      'kwwkwwwwwwkwwk',
      'kwwwkwwwwkwwwk',
      'kwwwwkrrkwwwwk',
      'kwwwwwrrwwwwwk',
      'kwwwwwwwwwwwwk',
      'kwwwwwwwwwwwwk',
      'kwwwwwwwwwwwwk',
      'kkkkkkkkkkkkkk'
    ]
  },
  document: {
    group: 'Post and paperwork', says: 'a letter or a page, opened and read',
    rows: [
      'kkkkkkkkk...',
      'kwwwwwwwkk..',
      'kwbbbbwwkek.',
      'kwwwwwwwkeek',
      'kwwwwwwwkkkk',
      'kweeeeeeeewk',
      'kwwwwwwwwwwk',
      'kweeeeeeewwk',
      'kwwwwwwwwwwk',
      'kweeeeeeeewk',
      'kwwwwwwwwwwk',
      'kweeeeewwwwk',
      'kwwwwwwwwwwk',
      'kwwwwwwbbbwk',
      'kwwwwwwwwwwk',
      'kkkkkkkkkkkk'
    ]
  },
  bill: {
    group: 'Post and paperwork', says: 'a bill: a page with a total to pay',
    rows: [
      'kkkkkkkkkkkk',
      'kwwwwwwwwwwk',
      'kwrrrrrwwwwk',
      'kwwwwwwwwwwk',
      'kweeeewweewk',
      'kwwwwwwwwwwk',
      'kweeewwweewk',
      'kwwwwwwwwwwk',
      'kweeeewweewk',
      'kwkkkkkkkkwk',
      'kwwwwwwwwwwk',
      'kwwwwwrrrrwk',
      'kwwwwwrrrrwk',
      'kwwwwwwwwwwk',
      'kkkkkkkkkkkk'
    ]
  },
  parcel: {
    group: 'Post and paperwork', says: 'a parcel',
    rows: [
      '...kkkkkkkkkkkk',
      '..knnnnyynnnnnk',
      '.knnnnyynnnnnkk',
      'kkkkkkkkkkkkknk',
      'knnnnyynnnnnknk',
      'knnnnyynnnnnknk',
      'knnnnyynwwwnknk',
      'knnnnyynwwwnknk',
      'knnnnyynnnnnkk.',
      'kkkkkkkkkkkkk..'
    ],
    colours: { n: '#c8925a' }
  },
  postbox: {
    group: 'Post and paperwork', says: 'a red postbox',
    rows: [
      '...kkkkkk...',
      '..krrrrrrk..',
      '.krrrrrrrrk.',
      '.kRRRRRRRRk.',
      '.krkkkkkkrk.',
      '.krrrrrrrrk.',
      '.krryyyyrrk.',
      '.krrrrrrrrk.',
      '.krrrrrrrrk.',
      '.krrrrrrrrk.',
      '.krrrrrrrrk.',
      '.krrrrrrrrk.',
      '.krrrrrrrrk.',
      '.kRRRRRRRRk.',
      'kkkkkkkkkkkk',
      'kRRRRRRRRRRk',
      'kkkkkkkkkkkk'
    ]
  },
  form: {
    group: 'Post and paperwork', says: 'a form on a clipboard, to fill in',
    rows: [
      '....kkkk....',
      'kkkkeeeekkkk',
      'knwwkkkkwwnk',
      'knwwwwwwwwnk',
      'knwkwweeewnk',
      'knwwwwwwwwnk',
      'knwkwweeewnk',
      'knwwwwwwwwnk',
      'knwkwweeewnk',
      'knwwwwwwwwnk',
      'knwwwwwbbwnk',
      'knwwwwbwwwnk',
      'knnnnnnnnnnk',
      'kkkkkkkkkkkk'
    ],
    colours: { n: '#b07a45' }
  },
  passport: {
    group: 'Post and paperwork', says: 'a passport',
    rows: [
      'kkkkkkkkkkkk',
      'kmmmmmmmmmmk',
      'kmmyyyyyymmk',
      'kmmmmmmmmmmk',
      'kmmmyyyymmmk',
      'kmmyywyyymmk',
      'kmmywyyyymmk',
      'kmmyyyyyymmk',
      'kmmmyyyymmmk',
      'kmmmmmmmmmmk',
      'kmmyyyyyymmk',
      'kmmmmmmmmmmk',
      'kmmmmmmmmmmk',
      'kkkkkkkkkkkk'
    ],
    colours: { m: '#7a1f3d' }
  },
  // ----- money
  banknote: {
    group: 'Money', says: 'a banknote: cash',
    rows: [
      'kkkkkkkkkkkkkkkkkk',
      'kGggggggggggggggGk',
      'kggyyggGGGGggggggk',
      'kggyygGgyygGgggggk',
      'kgggggGyyyyGggyygk',
      'kgggggGgyygGggyygk',
      'kGgggggGGGGgggggGk',
      'kkkkkkkkkkkkkkkkkk'
    ]
  },
  wallet: {
    group: 'Money', says: 'a wallet or a purse',
    rows: [
      '..kkkkkkkkkkk.',
      '.kGGGGGGGGGGGk',
      'knnnnnnnnnnnnk',
      'knnnnnnnnnnnnk',
      'knnnnnnnnkkkkk',
      'knnnnnnnkyyyyk',
      'knnnnnnnkyyyyk',
      'knnnnnnnnkkkkk',
      'knnnnnnnnnnnnk',
      'kNNNNNNNNNNNNk',
      'kkkkkkkkkkkkkk'
    ],
    colours: { G: '#3fa34d' }
  },
  card: {
    group: 'Money', says: 'a bank card',
    rows: [
      'kkkkkkkkkkkkkkkk',
      'kbbbbbbbbbbbbbbk',
      'kkkkkkkkkkkkkkkk',
      'kkkkkkkkkkkkkkkk',
      'kbbbbbbbbbbbbbbk',
      'kbyyybbbbbbbbbbk',
      'kbyyybbbbbbbbbbk',
      'kbbbbbbbbbbbbbbk',
      'kbwwbwwbwwbwwbbk',
      'kbbbbbbbbbbbbbbk',
      'kkkkkkkkkkkkkkkk'
    ]
  },
  'piggy-bank': {
    group: 'Money', says: 'a piggy bank: savings',
    rows: [
      '......kkk.......',
      '....kkkkkkk.....',
      '..kkpppkkpppk...',
      '.kppppqqpppppk..',
      'kpppkpqqpppppkk.',
      'kqqqppppppppppkk',
      'kqkqpppppppppkpk',
      'kqqqpppppppppkpk',
      '.kppppppppppppk.',
      '..kpkkkkkkkkpk..',
      '..kpk......kpk..',
      '..kkk......kkk..'
    ],
    colours: { p: '#ff9fc4', q: '#e8709f' }
  },
  cashpoint: {
    group: 'Money', says: 'a cash machine in a wall',
    rows: [
      'kkkkkkkkkkkkkkkk',
      'keeeeeeeeeeeeeek',
      'kekkkkkkkkkkkkek',
      'kekttttttttttkek',
      'kektkkkttkkktkek',
      'kekttttttttttkek',
      'kekkkkkkkkkkkkek',
      'keeeeeeeeeeeeeek',
      'keewewewekkkkkek',
      'keeeeeeeeeeeeeek',
      'keeweweweeeeeeek',
      'keeeeeeeeeeeeeek',
      'keeekkkkkkkkeeek',
      'keeekGGGGGGkeeek',
      'keeeeeeeeeeeeeek',
      'kkkkkkkkkkkkkkkk',
      'kEEEEEEEEEEEEEEk',
      'kkkkkkkkkkkkkkkk'
    ],
    colours: { E: '#6f87a3', G: '#3fa34d' }
  },
  receipt: {
    group: 'Money', says: 'a receipt from a till',
    rows: [
      'kkkkkkkkkk',
      'kwwwwwwwwk',
      'kwkkkkkkwk',
      'kwwwwwwwwk',
      'kweeeweewk',
      'kwwwwwwwwk',
      'kweeeweewk',
      'kwwwwwwwwk',
      'kweeeweewk',
      'kwwwwwwwwk',
      'kwkkkwkkwk',
      'kwwwwwwwwk',
      'kwkwkkwkwk',
      '.k.k..k.k.'
    ]
  },
  // ----- energy and the home
  'gas-meter': {
    group: 'Energy and the home', says: 'a gas meter, with its numbers',
    rows: [
      'kkkkkkkkkkkkkk',
      'keeeeeeeeeeeek',
      'kekkkkkkkkkkek',
      'kekwkwkwkwkkek',
      'kekwkwkwkwkkek',
      'kekkkkkkkkkkek',
      'keeeeeeeeeeeek',
      'keeyyyyyyyyeek',
      'keeyyyyyyyyeek',
      'keeyyyyyyyyeek',
      'keeeeeeeeeeeek',
      'kkkkkkkkkkkkkk',
      '...kOOk..kOOk.',
      '...kOOk..kOOk.',
      '...kOOk..kOOk.'
    ],
    colours: { e: '#c9ced6', y: '#e8c64a', O: '#c98a12' }
  },
  'electric-meter': {
    group: 'Energy and the home', says: 'an electricity meter, with its numbers',
    rows: [
      'kkkkkkkkkkkk',
      'keeeeeeeeeek',
      'kekkkkkkkkek',
      'kekkwkwkwkek',
      'kekkwkwkwkek',
      'kekkkkkkkkek',
      'keeeeyyeeeek',
      'keeeyyeeeeek',
      'keeyyyyyeeek',
      'keeeeyyeeeek',
      'keeeyyeeeeek',
      'kkkkkkkkkkkk'
    ]
  },
  boiler: {
    group: 'Energy and the home', says: 'a boiler: heating and hot water',
    rows: [
      'kkkkkkkkkkkkkk',
      'kwwwwwwwwwwwwk',
      'kwkkkkkkwwwwwk',
      'kwkttttkwgwrwk',
      'kwkkkkkkwwwwwk',
      'kwwwwwwwwwwwwk',
      'kkkkkkkkkkkkkk',
      'kwwwkkkkkkwwwk',
      'kwwkkkkokkkwwk',
      'kwwkkkookkkwwk',
      'kwwkkkoyokkwwk',
      'kwwkkoyyokkwwk',
      'kwwwkkkkkkwwwk',
      'kwwwwwwwwwwwwk',
      'kkkkkkkkkkkkkk',
      '...kek..kek...',
      '...kek..kek...'
    ]
  },
  radiator: {
    group: 'Energy and the home', says: 'a radiator, warm',
    rows: [
      '.kkkkkkkkkkkkkkk.',
      'kwkwkwkwkwkwkwkwk',
      'kwkwkwkwkwkwkwkwk',
      'kwkwkwkwkwkwkwkwk',
      'kwkwkwkwkwkwkwkwk',
      'kwkwkwkwkwkwkwkwk',
      'kwkwkwkwkwkwkwkwk',
      'kwkwkwkwkwkwkwkwk',
      '.kkkkkkkkkkkkkkk.',
      '..kk.........kk..'
    ]
  },
  socket: {
    group: 'Energy and the home', says: 'a plug socket in the wall',
    rows: [
      'kkkkkkkkkk',
      'kwwwwwwwwk',
      'kwwwkkwwwk',
      'kwwwkkwwwk',
      'kwwwwwwwwk',
      'kwkkwwkkwk',
      'kwkkwwkkwk',
      'kwwwwwwwwk',
      'kkkkkkkkkk'
    ]
  },
  // ----- at home
  house: {
    group: 'At home', says: 'a house: home',
    rows: [
      '.................kkkkkk....',
      '..................keek.....',
      '.......kkkkkkkkkkkkeek.....',
      '......krrrrrrrrrrrkeek.....',
      '.....krrrrrrrrrrrrkeek.....',
      '....krrrrrrrrrrrrrkkkkk....',
      '...krrrrrrrrrrrrrrrrrrrk...',
      '..krrrrrrrrrrrrrrrrrrrrrk..',
      '.kRRRRRRRRRRRRRRRRRRRRRRRk.',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkk',
      '.kccccccccccccccccccccccck.',
      '.kckkkkkkccccccccckkkkkkck.',
      '.kckbbwbkccccccccckbbwbkck.',
      '.kckbwbbkccccccccckbwbbkck.',
      '.kckkkkkkccccccccckkkkkkck.',
      '.kccccccccckkkkkccccccccck.',
      '.kccccccccckrrrkccccccccck.',
      '.kccccccccckrrrkccccccccck.',
      '.kccccccccckrrykccccccccck.',
      '.kccccccccckrrrkccccccccck.',
      '.kccccccccckrrrkccccccccck.',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkk'
    ]
  },
  flats: {
    group: 'At home', says: 'a block of flats',
    rows: [
      'kkkkkkkkkkkkkkkkkkkk',
      'keeeeeeeeeeeeeeeeeek',
      'kekkkekkkeekkkekkkek',
      'kekbkekbkeekbkekbkek',
      'kekkkekkkeekkkekkkek',
      'keeeeeeeeeeeeeeeeeek',
      'kekkkekkkeekkkekkkek',
      'kekbkekykeekbkekbkek',
      'kekkkekkkeekkkekkkek',
      'keeeeeeeeeeeeeeeeeek',
      'kekkkekkkeekkkekkkek',
      'kekbkekbkeekbkekykek',
      'kekkkekkkeekkkekkkek',
      'keeeeeeeeeeeeeeeeeek',
      'kekkkeeeeeeeeeekkkek',
      'kekbkeekkkkkkeekbkek',
      'kekkkeekbbbbkeekkkek',
      'keeeeeekbbbbkeeeeeek',
      'keeeeeekbbbbkeeeeeek',
      'kkkkkkkkkkkkkkkkkkkk'
    ],
    colours: { e: '#b8a890' }
  },
  door: {
    group: 'At home', says: 'a front door',
    rows: [
      'kkkkkkkkkkkk',
      'kbbbbbbbbbbk',
      'kbkkkkkkkkbk',
      'kbkbbbbbbkbk',
      'kbkbbbbbbkbk',
      'kbkkkkkkkkbk',
      'kbbbbbbbbbbk',
      'kbbkkkkbbbbk',
      'kbbbbbbbyybk',
      'kbbbbbbbyybk',
      'kbbbbbbbbbbk',
      'kbkkkkkkkkbk',
      'kbkbbbbbbkbk',
      'kbkbbbbbbkbk',
      'kbkkkkkkkkbk',
      'kbbbbbbbbbbk',
      'kkkkkkkkkkkk'
    ],
    colours: { b: '#2f7d5a' }
  },
  sofa: {
    group: 'At home', says: 'a sofa',
    rows: [
      '...kkkkkkkkkkkkkkkk...',
      '..kppppppppppppppppk..',
      '..kppppppppppppppppk..',
      '..kppppppppppppppppk..',
      'kkkppppppppppppppppkkk',
      'kppkkkkkkkkkkkkkkkkppk',
      'kppkppppppkkppppppkppk',
      'kppkppppppkkppppppkppk',
      'kppkkkkkkkkkkkkkkkkppk',
      'kPPPPPPPPPPPPPPPPPPPPk',
      'kkkkkkkkkkkkkkkkkkkkkk',
      '.kk................kk.'
    ],
    colours: { p: '#c0504d', P: '#923a37' }
  },
  kettle: {
    group: 'At home', says: 'a kettle: a cup of tea',
    rows: [
      '..e..e............',
      '.e..e.............',
      '..e..e............',
      '.e..e...kkk.......',
      '..e...kkkkkkk.....',
      '.....krrrrrrrkkkk.',
      'kkk.krrrrrrrrrk..k',
      'krrkkrrrrwrrrrk..k',
      '.krrkrrrwwrrrrk..k',
      '..krrrrrrrrrrrk..k',
      '...krrrrrrrrrrkkkk',
      '...krrrrrrrrrrk...',
      '...kRRRRRRRRRRk...',
      '...kkkkkkkkkkkk...'
    ]
  },
  tv: {
    group: 'At home', says: 'a television',
    rows: [
      'kkkkkkkkkkkkkkkkkk',
      'kbbbbbbbbbbbbbbbbk',
      'kbBBBBBBBBBBBBBBbk',
      'kbBtttBBBBBBBBBBbk',
      'kbBttBBBBBBBBBBBbk',
      'kbBtBBBBBBBBBBBBbk',
      'kbBBBBBBBBBBBBBBbk',
      'kbBBBBBBBBBBBBBBbk',
      'kbBBBBBBBBBBBBBBbk',
      'kbbbbbbbbbbbbbbbbk',
      'kkkkkkkkkkkkkkkkkk',
      '.......kkkk.......',
      '.....kkkkkkkk.....'
    ],
    colours: { b: '#2b2b33', B: '#3a5f8a' }
  },
  desk: {
    group: 'At home', says: 'a desk or a table',
    rows: [
      'kkkkkkkkkkkkkkkkkkkkkkkk',
      'knnnnnnnnnnnnnnnnnnnnnnk',
      'kNNNNNNNNNNNNNNNNNNNNNNk',
      'kkkkkkkkkkkkkkkkkkkkkkkk',
      '.kNk................kNk.',
      '.kNk................kNk.',
      '.kNk................kNk.',
      '.kNk................kNk.',
      '.kNk................kNk.',
      '.kkk................kkk.'
    ]
  },
  // ----- computers and phones
  laptop: {
    group: 'Computers and phones', says: 'a laptop',
    rows: [
      '...kkkkkkkkkkkkkk...',
      '...keeeeeeeeeeeek...',
      '...kebbbbbbbbbbek...',
      '...kebwwwwbbbbbek...',
      '...kebbbbbbbbbbek...',
      '...kebwwwbbbbbbek...',
      '...kebbbbbbbbbbek...',
      '...kebbbbbbbbbbek...',
      '...keeeeeeeeeeeek...',
      'kkkkkkkkkkkkkkkkkkkk',
      'keeeeeeeeeeeeeeeeeek',
      'keeeeeeekkkkeeeeeeek',
      '.kkkkkkkkkkkkkkkkkk.'
    ]
  },
  phone: {
    group: 'Computers and phones', says: 'a mobile phone',
    rows: [
      'kkkkkkkkk',
      'kkkkekkkk',
      'kbbbbbbbk',
      'kbwwwwbbk',
      'kbbbbbbbk',
      'kbttttbbk',
      'kbbbbbbbk',
      'kbwwwbbbk',
      'kbbbbbbbk',
      'kbbbbbbbk',
      'kkkkkkkkk',
      'kkkwwwkkk',
      'kkkkkkkkk'
    ]
  },
  computer: {
    group: 'Computers and phones', says: 'a computer on a desk',
    rows: [
      'kkkkkkkkkkkkkkkkkk',
      'keeeeeeeeeeeeeeeek',
      'kebbbbbbbbbbbbbbek',
      'kebwwwwwwbbbbbbbek',
      'kebbbbbbbbbbbbbbek',
      'kebwwwwbbbbbbbbbek',
      'kebbbbbbbbbbbbbbek',
      'kebbbbbbbbbbbbbbek',
      'kebbbbbbbbbbbbbbek',
      'keeeeeeeeeeeeeeeek',
      'kkkkkkkkkkkkkkkkkk',
      '.......keek.......',
      '.......keek.......',
      '.....kkkkkkkk.....',
      '.....keeeeeek.....',
      '.....kkkkkkkk.....'
    ]
  },
  router: {
    group: 'Computers and phones', says: 'a broadband hub or router, its lights on',
    rows: [
      '..k..........k..',
      '..k..........k..',
      '..k..........k..',
      'kkkkkkkkkkkkkkkk',
      'kwwwwwwwwwwwwwwk',
      'kwwwwwwwwwwwwwwk',
      'kwbwgwgwgwwwwwwk',
      'kwwwwwwwwwwwwwwk',
      'kkkkkkkkkkkkkkkk',
      '.kk..........kk.'
    ]
  },
  server: {
    group: 'Computers and phones', says: 'a server: a computer somewhere else, such as the cloud',
    rows: [
      'kkkkkkkkkkkk',
      'kBBBBBBBBBBk',
      'kBggBeeeeeBk',
      'kBBBBBBBBBBk',
      'kkkkkkkkkkkk',
      'kBBBBBBBBBBk',
      'kBgyBeeeeeBk',
      'kBBBBBBBBBBk',
      'kkkkkkkkkkkk',
      'kBBBBBBBBBBk',
      'kBggBeeeeeBk',
      'kBBBBBBBBBBk',
      'kkkkkkkkkkkk',
      'kBBBBBBBBBBk',
      'kBgBBeeeeeBk',
      'kBBBBBBBBBBk',
      'kkkkkkkkkkkk',
      '.kk......kk.'
    ],
    colours: { B: '#2b3a52' }
  },
  printer: {
    group: 'Computers and phones', says: 'a printer',
    rows: [
      '....kkkkkkkk....',
      '....kwwwwwwk....',
      '....kwwwwwwk....',
      'kkkkkkkkkkkkkkkk',
      'keeeeeeeeeeeeeek',
      'keeeeeeeeeeegeek',
      'keeeeeeeeeeeeeek',
      'kkkkkkkkkkkkkkkk',
      'keeekwwwwwwkeeek',
      'keeekweeeewkeeek',
      'kkkkkwwwwwwkkkkk'
    ]
  },
  padlock: {
    group: 'Computers and phones', says: 'a padlock: locked, kept safe, a password',
    rows: [
      '...kkkkkk...',
      '..keeeeeek..',
      '..kekkkkek..',
      '..kek..kek..',
      '..kek..kek..',
      'kkkkkkkkkkkk',
      'kyyyyyyyyyyk',
      'kyyyykkyyyyk',
      'kyyyykkyyyyk',
      'kyyyykkyyyyk',
      'kyyyyyyyyyyk',
      'kOOOOOOOOOOk',
      'kkkkkkkkkkkk'
    ],
    colours: { O: '#c98a12' }
  },
  mast: {
    group: 'Computers and phones', says: 'a phone mast: the mobile signal',
    rows: [
      '..b....rr....b..',
      '.b..b..kk..b..b.',
      '.b..b..kk..b..b.',
      '..b...kkkk...b..',
      '......k..k......',
      '......kkkk......',
      '.....kk..kk.....',
      '.....k.ee.k.....',
      '.....k.ee.k.....',
      '....kke..ekk....',
      '....kkkkkkkk....',
      '....ke....ek....',
      '...kk.e..e.kk...',
      '...k...ee...k...',
      '...k..e..e..k...',
      '..kk.e....e.kk..',
      '..kkkkkkkkkkkk..',
      '..k..........k..',
      '.kk..........kk.',
      '.kk..........kk.',
      '.kkk........kkk.'
    ]
  },
  // ----- health
  pills: {
    group: 'Health', says: 'medicine in a bottle',
    rows: [
      '.kkkkkkkk.',
      '.kwwwwwwk.',
      '.kkkkkkkk.',
      'kooooooook',
      'kowwwwwwok',
      'kowrrrrwok',
      'kowwwwwwok',
      'kowrrrrwok',
      'kowwwwwwok',
      'kooooooook',
      'kooooooook',
      '.kkkkkkkk.'
    ]
  },
  ambulance: {
    group: 'Health', says: 'an ambulance',
    rows: [
      '...........kk..............',
      '.kkkkkkkkkkbbkkkkk.........',
      '.kwwwwwwwwwwwwwwwwkk.......',
      '.kwwwwwwwwwwwwwwwwkbk......',
      '.kwwwwwwggwwwwwwwwkbbk.....',
      '.kwwwwwggggwwwwwwwkbbbk....',
      '.kwwwwwwggwwwwwwwwkkkkkkk..',
      '.kwwwwwwwwwwwwwwwwwwwwwwk..',
      '.kyyyyyyyyyyyyyyyyyyyyyyyk.',
      '.kgggyyygggyyygggyyygggyyk.',
      '.kwwwwwwwwwwwwwwwwwwwwwwwk.',
      '.kwwkkkwwwwwwwwwwwkkkwwwwk.',
      '.kkkkekkkkkkkkkkkkkekkkkkk.',
      '...kkkkk.........kkkkk.....',
      '....kkk...........kkk......'
    ]
  },
  hospital: {
    group: 'Health', says: 'a hospital or a doctors’ surgery',
    rows: [
      '.........kkkkkkkk.........',
      '.........kbwbbwbk.........',
      '.........kbwwwwbk.........',
      '.........kbwbbwbk.........',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk',
      'kwwwwwwwwwwwwwwwwwwwwwwwwk',
      'kwwkkkwwkkkwwwwkkkwwkkkwwk',
      'kwwkbkwwkbkwwwwkbkwwkbkwwk',
      'kwwkkkwwkkkwwwwkkkwwkkkwwk',
      'kwwwwwwwwwwwwwwwwwwwwwwwwk',
      'kwwkkkwwkkkwwwwkkkwwkkkwwk',
      'kwwkbkwwkbkwwwwkbkwwkbkwwk',
      'kwwkkkwwkkkwwwwkkkwwkkkwwk',
      'kwwwwwwwwwwwwwwwwwwwwwwwwk',
      'kwwwwwwwwwkkkkkkwwwwwwwwwk',
      'kwwwwwwwwwkttttkwwwwwwwwwk',
      'kwwwwwwwwwkttttkwwwwwwwwwk',
      'kwwwwwwwwwkttttkwwwwwwwwwk',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk'
    ]
  },
  bed: {
    group: 'Health', says: 'a bed',
    rows: [
      'kk......................',
      'knk.....................',
      'knkkkkkkkkkkkkkkkkkkkkk.',
      'knkwwwkbbbbbbbbbbbbbbbbk',
      'knkwwwkbbbbbbbbbbbbbbbbk',
      'knkkkkkkkkkkkkkkkkkkkkkk',
      'knnnnnnnnnnnnnnnnnnnnnnk',
      'kkkkkkkkkkkkkkkkkkkkkkkk',
      'knk..................knk',
      'kkk..................kkk'
    ]
  },
  // ----- out and about
  bank: {
    group: 'Out and about', says: 'a bank',
    rows: [
      '...........kkkk...........',
      '.........kkcccckk.........',
      '.......kkcccccccckk.......',
      '.....kkcccccccccccckk.....',
      '...kkcccccccyycccccccckk..',
      '.kkcccccccccyycccccccccckk',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk',
      '.kccck.kccck..kccck.kccck.',
      '..kck...kck....kck...kck..',
      '..kck...kck....kck...kck..',
      '..kck...kck....kck...kck..',
      '..kck...kck....kck...kck..',
      '..kck...kck....kck...kck..',
      '..kck...kck....kck...kck..',
      '.kccck.kccck..kccck.kccck.',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk',
      'kcccccccccccccccccccccccck',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk'
    ]
  },
  shop: {
    group: 'Out and about', says: 'a shop',
    rows: [
      'kkkkkkkkkkkkkkkkkkkkkkkkkk',
      'kcccccccccccccccccccccccck',
      'kcckkkkkkkkkkkkkkkkkkkkcck',
      'kckbbbbbbbbbbbbbbbbbbbbkck',
      'kcckkkkkkkkkkkkkkkkkkkkcck',
      'krwrwrwrwrwrwrwrwrwrwrwrwk',
      'krwrwrwrwrwrwrwrwrwrwrwrwk',
      '.krwrwrwrwrwrwrwrwrwrwrwk.',
      'kcccccccccccccccccccccccck',
      'kckkkkkkkkkkcckkkkkkkkccck',
      'kck88888888kcckttttttkccck',
      'kck8yy8rr88kcckttttttkccck',
      'kck8yy8rr88kcckttttttkccck',
      'kck88888888kcckttttytkccck',
      'kckkkkkkkkkkcckttttttkccck',
      'kccccccccccccckttttttkccck',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk'
    ],
    colours: { 8: '#8fd3ff' }
  },
  school: {
    group: 'Out and about', says: 'a school',
    rows: [
      '............kkkkkkkk......',
      '............kbbbbbbk......',
      '............kbbbbbbk......',
      '............kbbbbbbk......',
      '............kkkkkkkk......',
      '............k.............',
      '............k.............',
      '..........kkkkkk..........',
      '........kkRRRRRRkk........',
      '......kkRRRkkkkRRRkk......',
      '....kkRRRRRk88kRRRRRkk....',
      '..kkRRRRRRRkkkkRRRRRRRkk..',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk',
      'krrrrrrrrrrrrrrrrrrrrrrrrk',
      'krkkkkrrkkkkrrkkkkrrkkkkrk',
      'krk88krrk88krrk88krrk88krk',
      'krkkkkrrkkkkrrkkkkrrkkkkrk',
      'krrrrrrrrrrkkkkrrrrrrrrrrk',
      'krkkkkrrrrrknnkrrrrrkkkkrk',
      'krk88krrrrrknnkrrrrrk88krk',
      'krkkkkrrrrrknnkrrrrrkkkkrk',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk'
    ],
    colours: { r: '#b5654a', R: '#7a3b2e', 8: '#8fd3ff' }
  },
  'town-hall': {
    group: 'Out and about', says: 'the council: a town hall',
    rows: [
      '...........kkkk...........',
      '..........kwwwwk..........',
      '.........kwwkwwwk.........',
      '.........kwwkwwwk.........',
      '.........kwwkkkwk.........',
      '.........kwwwwwwk.........',
      '..........kwwwwk..........',
      '.........kkkkkkkk.........',
      '.........keeeeeek.........',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk',
      'keeeeeeeeeeeeeeeeeeeeeeeek',
      'kekkkekkkekkkkkkekkkekkkek',
      'kek8kek8kekeeeekek8kek8kek',
      'kek8kek8kekeeeekek8kek8kek',
      'kekkkekkkekkkkkkekkkekkkek',
      'keeeeeeeeeknnnnkeeeeeeeeek',
      'kekkkekkkeknnnnkekkkekkkek',
      'kek8kek8keknnnnkek8kek8kek',
      'kekkkekkkeknnnnkekkkekkkek',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk'
    ],
    colours: { e: '#d8cfb8', 8: '#8fd3ff' }
  },
  van: {
    group: 'Out and about', says: 'a van: a delivery, or an engineer coming round',
    rows: [
      '.kkkkkkkkkkkkkkkkkk.......',
      '.kwwwwwwwwwwwwwwwwkkk.....',
      '.kwwwwwwwwwwwwwwwwk88k....',
      '.kwwwwwwwwwwwwwwwwk888k...',
      '.kwwwwwwwwwwwwwwwwk8888k..',
      '.kwwwwwwwwwwwwwwwwkkkkkkk.',
      '.kwwwwwwwwwwwwwwwwwwwwwwk.',
      '.kttttttttttttttttttttttyk',
      '.kwwwwwwwwwwwwwwwwwwwwwwwk',
      '.kkkkkkkkkkkkkkkkkkkkkkkkk',
      '...kkkkk..........kkkkk...',
      '...kkekk..........kkekk...',
      '....kkk............kkk....'
    ],
    colours: { 8: '#8fd3ff' }
  },
  // ----- time
  clock: {
    group: 'Time', says: 'a clock: a time, or waiting',
    rows: [
      '....kkkkkk....',
      '..kkwwwwwwkk..',
      '.kwwwwkwwwwwk.',
      '.kwwwwkwwwwwk.',
      'kwwwwwkwwwwwwk',
      'kwwwwwkwwwwwwk',
      'kwwwwwkkkkkwwk',
      'kwwwwwwwwwwwwk',
      'kwwwwwwwwwwwwk',
      '.kwwwwwwwwwwk.',
      '.kwwwwwwwwwwk.',
      '..kkwwwwwwkk..',
      '....kkkkkk....'
    ]
  },
  calendar: {
    group: 'Time', says: 'a calendar: a date',
    rows: [
      '..kk......kk..',
      'kkkkkkkkkkkkkk',
      'krrrrrrrrrrrrk',
      'krrrrrrrrrrrrk',
      'kkkkkkkkkkkkkk',
      'kwwwwwwwwwwwwk',
      'kweewweewweewk',
      'kwwwwwwwwwwwwk',
      'kweewweewwrrwk',
      'kwwwwwwwwwwwwk',
      'kweewweewwwwwk',
      'kwwwwwwwwwwwwk',
      'kkkkkkkkkkkkkk'
    ]
  },
  // ----- drawn after the first sheet, 26 Nov 2026
  car: {
    group: 'Out and about', says: 'a car',
    rows: [
      '........kkkkkkkkk.........',
      '.......k88888k8888k.......',
      '......k888888k88888k......',
      '.....k8888888k888888kk....',
      '.kkkkkkkkkkkkkkkkkkkkkkkk.',
      'kbbbbbbbbbbbkbbbbbbbbbbbbk',
      'kRbbbbbbbbbbkbbbbbbbbbbbyk',
      'kRbbbbbbbbbbkbbbbbbbbbbbbk',
      'kbbkkkkkbbbbbbbbbbbkkkkkbk',
      'kbkkeeekkbbbbbbbbbkkeeekkk',
      '.kkkeeekkkkkkkkkkkkkeeekk.',
      '..kkeeekk.........kkeeekk.',
      '...kkkkk...........kkkkk..'
    ],
    colours: { '8': '#8fd3ff' }
  },
  bus: {
    group: 'Out and about', says: 'a bus',
    rows: [
      '.kkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
      'krrrrrrrrrrrrrrrrrrrrrrkkkkkkk',
      'krrrrrrrrrrrrrrrrrrrrrrkyyyyyk',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
      'kr888kk888kk888kk888kk8888888k',
      'kr888kk888kk888kk888kk8888888k',
      'kr888kk888kk888kk888kk8888888k',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
      'krrrrrrrrrrrrrrrrrk88krrrrrrrk',
      'kwwwwwwwwwwwwwwwwwk88kwwwwwwwk',
      'krrrrkkkkkrrrrrrrrk88kkkkkkryk',
      'kRRRkkkkkkkRRRRRRRk88kkkkkkkRk',
      'kkkkkkeeekkkkkkkkkkkkkkeeekkkk',
      '....kkeeekk..........kkeeekk..',
      '....kkeeekk..........kkeeekk..',
      '.....kkkkk............kkkkk...'
    ],
    colours: { '8': '#8fd3ff' }
  },
  guitar: {
    group: 'Music and festivals', says: 'a guitar',
    rows: [
      '....kkkk....',
      '...kkNNkk...',
      '....kNNk....',
      '...kkNNkk...',
      '....kkkk....',
      '....kNNk....',
      '....kNNk....',
      '....kNNk....',
      '..kkkNNkkk..',
      '.koooNNoook.',
      '.koooNNoook.',
      '.kookkkkook.',
      '..kokkkkok..',
      '.kookkkkook.',
      'kooooooooook',
      'kooooooooook',
      'koookkkkoook',
      'kooooooooook',
      'kooooooooook',
      '.kooooooook.',
      '..kkkkkkkk..'
    ],
    colours: { o: '#d98a3a' }
  },
  drums: {
    group: 'Music and festivals', says: 'a drum kit',
    rows: [
      '..kkkkkkk........kkkkkkk..',
      '..kyyyyyk........kyyyyyk..',
      '..kkkkkkk........kkkkkkk..',
      '.....e..............e.....',
      '.....e...kkkkkkkk...e.....',
      '.....e...krwwwwrk...e.....',
      '.....e...krrrrrrk...e.....',
      '.kkkkkkk.kkkkkkkk.kkkkkkk.',
      '.kwwwwwkkkwwwwwwkkkwwwwwk.',
      '.krrrrrkkwwwwwwwwkkrrrrrk.',
      '.krrrrrkwwwwwwwwwwkrrrrrk.',
      '.krrrrrkwwwwkkwwwwkrrrrrk.',
      '.kkkkkkkwwwwkkwwwwkkkkkkk.',
      '..k...kkwwwwwwwwwwkk...k..',
      '..k...krkwwwwwwwwkrk...k..',
      '.kk...krrkwwwwwwkrrk...kk.',
      '......kkkkkkkkkkkkkk......'
    ]
  },
  keyboard: {
    group: 'Music and festivals', says: 'a keyboard: a piano you plug in',
    rows: [
      'kkkkkkkkkkkkkkkkkkkkkkkkkkk',
      'kBBBBBBBBBBBBBBBBBBBBBBBBBk',
      'kBgBrByBBBBBBBBBBBBkkkkkkBk',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkk',
      'kwwkwkwewkwkwkwewkwkwewkwkk',
      'kwwkwkwewkwkwkwewkwkwewkwkk',
      'kwwkwkwewkwkwkwewkwkwewkwkk',
      'kwwewewewewewewewewewewewek',
      'kwwewewewewewewewewewewewek',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkk',
      '...kk.................kk...',
      '...kk.................kk...',
      '..kkkk...............kkkk..'
    ],
    colours: { B: '#2b2b33' }
  },
  microphone: {
    group: 'Music and festivals', says: 'a microphone on a stand: singing, speaking',
    rows: [
      '..kkkkkk..',
      '.kehehehk.',
      'kehehehehk',
      'khehehehek',
      'kehehehehk',
      '.khehehek.',
      '..kkkkkk..',
      '..khhhhk..',
      '...khhk...',
      '...khhk...',
      '...khhk...',
      '...kkkk...',
      '....kk....',
      '....kk....',
      '....kk....',
      '....kk....',
      '....kk....',
      '...kkkk...',
      '.kkkkkkkk.',
      'kkk....kkk'
    ],
    colours: { h: '#5f6b7a' }
  },
  speaker: {
    group: 'Music and festivals', says: 'a loudspeaker: music, loud sound',
    rows: [
      'kkkkkkkkkkkk',
      'kBBBBBBBBBBk',
      'kBBBkkkkBBBk',
      'kBBkeeeekBBk',
      'kBBkekkekBBk',
      'kBBkeeeekBBk',
      'kBBBkkkkBBBk',
      'kBBBBBBBBBBk',
      'kBBkkkkkkBBk',
      'kBkeeeeeekBk',
      'kBkekkkkekBk',
      'kBkekeekekBk',
      'kBkekkkkekBk',
      'kBkeeeeeekBk',
      'kBBkkkkkkBBk',
      'kBBBBBBBBBBk',
      'kkkkkkkkkkkk'
    ],
    colours: { B: '#2b2b33' }
  },
  headphones: {
    group: 'Music and festivals', says: 'headphones: listening',
    rows: [
      '...kkkkkkkk...',
      '..kBBBBBBBBk..',
      '.kBkkkkkkkkBk.',
      '.kBk......kBk.',
      'kBk........kBk',
      'kBk........kBk',
      'kkkk......kkkk',
      'krrk......krrk',
      'krrk......krrk',
      'krrk......krrk',
      'kkkk......kkkk'
    ],
    colours: { B: '#2b2b33' }
  },
  tent: {
    group: 'Music and festivals', says: 'a tent: camping, a festival',
    rows: [
      '.........kk.........',
      '.........kk.........',
      '........kggk........',
      '.......kgggGk.......',
      '......kggggGGk......',
      '.....kgggggGGGk.....',
      '....kggggkkGGGGk....',
      '...kgggggkkGGGGGk...',
      '..kgggggkNNkGGGGGk..',
      '.kgggggkNNNNkGGGGGk.',
      'kgggggkNNNNNNkGGGGGk',
      'kkkkkkkkkkkkkkkkkkkk'
    ],
    colours: { N: '#3a2a1a' }
  },
  'festival-stage': {
    group: 'Music and festivals', says: 'a festival stage, with its lights',
    rows: [
      'kkkkkkkkkkkkkkkkkkkkkkkkkkkk',
      'kekekekekekekekekekekekekekk',
      'kBBrrBBkkkkBBrrBBkkkkBBrrBBk',
      'kBBBBBBkyykBBBBBBkttkBBBBBBk',
      'kBBBBBBBYYBBBBBBBBTTBBBBBBBk',
      'kBBBBBBBYYBBBBBBBBTTBBBBBBBk',
      'kkkkkBBYYYYBBBBBBTTTTBBkkkkk',
      'kkeekBBYYYYBBwwBBTTTTBBkeekk',
      'kkeekBYYYYYYBwwBTTTTTTBkeekk',
      'kkkkkBYYYYYYBeBBTTTTTTBkkkkk',
      'kkeekYYYYYYYYeBTTTTTTTTkeekk',
      'kkeekYYYYYYYYeBTTTTTTTTkeekk',
      'kkeekYYYYYYYeeeTTTTTTTTkeekk',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkkk',
      'kNNNNNNNNNNNNNNNNNNNNNNNNNNk',
      'kNNNNNNNNNNNNNNNNNNNNNNNNNNk',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkkk'
    ],
    colours: { B: '#2b2b33', N: '#5a3418', Y: '#fff0b8', P: '#f29a9a', T: '#a9ecde' }
  },
  wristband: {
    group: 'Music and festivals', says: 'a festival wristband: a ticket you wear',
    rows: [
      '....kkkkkkkk....',
      '..kkppppppppkk..',
      '.kppkkkkkkkkppk.',
      'kppk........kppk',
      'kppk........kppk',
      'kppkkkkkkkkkkppk',
      '.kpppppyypppppk.',
      '.kkppppyyppppkk.',
      '...kkkkkkkkkk...'
    ]
  },
  bunting: {
    group: 'Music and festivals', says: 'bunting: flags for a party or a festival',
    rows: [
      'kkkkkkkkkkkkkkkkkkkkkkkkkk',
      'krrrrkyyyykbbbbkggggkppppk',
      '.krrk.kyyk.kbbk.kggk.kppk.',
      '.krrk.kyyk.kbbk.kggk.kppk.',
      '..kk...kk...kk...kk...kk..'
    ]
  },
  ticket: {
    group: 'Music and festivals', says: 'a ticket: for a gig, a show, a match or a train',
    rows: [
      'kkkkkkkkkkkkkkkkk',
      'kyyyyyyyyyykyyyyk',
      'yykkkkkkkyyyyyyyy',
      'kyyyyyyyyyykyyyyk',
      'kykkkkkyyyyyyyyyk',
      'kyyyyyyyyyykyyyyk',
      'kkkkkkkkkkkkkkkkk'
    ]
  },
  plate: {
    group: 'Food and drink', says: 'a plate of food: a meal',
    rows: [
      '....kkkkkkkkk....',
      '..kkwwwwwwwwwkk..',
      '.kwwGGgwwnnnwwwk.',
      'kwwGgggwnnnnnyywk',
      'kwwwGgwwwnnnyyywk',
      '.kwwwwwwwwwwwwwk.',
      '..kkwwwwwwwwwkk..',
      '....kkkkkkkkk....'
    ]
  },
  mug: {
    group: 'Food and drink', says: 'a mug of tea or coffee',
    rows: [
      '...e..e.....',
      '..e..e......',
      '...e..e.....',
      'kkkkkkkkk...',
      'kwwwwwwwkkk.',
      'kwrrwwwwk.k.',
      'kwrrwwwwk.k.',
      'kwwwwwwwkkk.',
      'kwwwwwwwk...',
      '.kkkkkkk....'
    ]
  },
  pizza: {
    group: 'Food and drink', says: 'a pizza',
    rows: [
      '....kkkkkkkk....',
      '..kkyyyyyyyykk..',
      '.kyyrryyyyrryyk.',
      'kyyyrryyggyrryyk',
      'kyggyyyyggyyyyyk',
      'kyggyyrryyyyggyk',
      'kyyyyyrryyyyggyk',
      '.kyrryyyyyrryyk.',
      '..kkyyyyyyyykk..',
      '....kkkkkkkk....'
    ],
    colours: { y: '#f0c060' }
  },
  burger: {
    group: 'Food and drink', says: 'a burger',
    rows: [
      '...kkkkkkkk...',
      '.kkooooooookk.',
      'koowoooowooook',
      'kkkkkkkkkkkkkk',
      'kggggggggggggk',
      'kyyyyyyyyyyyyk',
      'kNNNNNNNNNNNNk',
      'kkkkkkkkkkkkkk',
      'kooooooooooook',
      '.kkkkkkkkkkkk.'
    ],
    colours: { o: '#d99a4a', N: '#6a3a1a' }
  },
  cake: {
    group: 'Food and drink', says: 'a birthday cake',
    rows: [
      '...y...y...y...',
      '...r...r...r...',
      '...r...r...r...',
      '.kkkkkkkkkkkkk.',
      'kwwwwwwwwwwwwwk',
      'kwpwwpwwwpwwpwk',
      'kpppppppppppppk',
      'kpppppppppppppk',
      'kwwwwwwwwwwwwwk',
      'kpppppppppppppk',
      'kkkkkkkkkkkkkkk',
      'eeeeeeeeeeeeeee'
    ],
    colours: { p: '#ff9fc4' }
  },
  'ice-cream': {
    group: 'Food and drink', says: 'an ice cream',
    rows: [
      '...kkkk...',
      '..kppppk..',
      '.kppppppk.',
      '.kwwwwwwk.',
      'kwwwwwwwwk',
      'kkkkkkkkkk',
      '.kyoyoyok.',
      '.koyoyoyk.',
      '..kyoyok..',
      '..koyoyk..',
      '...kyok...',
      '...kkkk...'
    ],
    colours: { p: '#ff9fc4', y: '#f0c060', o: '#c98a3a' }
  },
  fridge: {
    group: 'In the kitchen', says: 'a fridge',
    rows: [
      'kkkkkkkkkkkk',
      'kwwwwwwwwwwk',
      'kwwwwwwwwkwk',
      'kwwwwwwwwkwk',
      'kwwwwwwwwwwk',
      'kkkkkkkkkkkk',
      'kwwwwwwwwwwk',
      'kwwwwwwwwkwk',
      'kwwwwwwwwkwk',
      'kwwwwwwwwkwk',
      'kwwwwwwwwwwk',
      'kwwwwwwwwwwk',
      'kwwwwwwwwwwk',
      'kwwwwwwwwwwk',
      'kkkkkkkkkkkk',
      '.kk......kk.'
    ]
  },
  cooker: {
    group: 'In the kitchen', says: 'a cooker: an oven and hob',
    rows: [
      'kkkk.kkkkkk.kkkk',
      'kkkkkkkkkkkkkkkk',
      'keeeeeeeeeeeeeek',
      'kekkekkeekkekkek',
      'keeeeeeeeeeeeeek',
      'kkkkkkkkkkkkkkkk',
      'kwwwwwwwwwwwwwwk',
      'kwwkkkkkkkkkkwwk',
      'kwwwwwwwwwwwwwwk',
      'kwkkkkkkkkkkkkwk',
      'kwkBBBBBBBBBBkwk',
      'kwkBeeeeeeeeBkwk',
      'kwkBBooooooBBkwk',
      'kwkkkkkkkkkkkkwk',
      'kwwwwwwwwwwwwwwk',
      'kkkkkkkkkkkkkkkk'
    ],
    colours: { B: '#2b2b33' }
  },
  'washing-machine': {
    group: 'In the kitchen', says: 'a washing machine',
    rows: [
      'kkkkkkkkkkkkkk',
      'kwwwwwwwwwwwwk',
      'kwekeeewwgwrwk',
      'kwwwwwwwwwwwwk',
      'kkkkkkkkkkkkkk',
      'kwwwwkkkkwwwwk',
      'kwwwkeeeekwwwk',
      'kwwkebtbbekwwk',
      'kwwkettbbekwwk',
      'kwwkebbbbekwwk',
      'kwwkebbbbekwwk',
      'kwwwkeeeekwwwk',
      'kwwwwkkkkwwwwk',
      'kwwwwwwwwwwwwk',
      'kkkkkkkkkkkkkk'
    ]
  },
  briefcase: {
    group: 'Work and tools', says: 'a briefcase: work, an office job',
    rows: [
      '.....kkkkkk.....',
      '.....kk..kk.....',
      'kkkkkkkkkkkkkkkk',
      'knnnnnnnnnnnnnnk',
      'knnnnnnyynnnnnnk',
      'kNNNNNNyyNNNNNNk',
      'knnnnnnnnnnnnnnk',
      'knnnnnnnnnnnnnnk',
      'knnnnnnnnnnnnnnk',
      'kkkkkkkkkkkkkkkk'
    ]
  },
  toolbox: {
    group: 'Work and tools', says: 'a toolbox: repairs, a trade',
    rows: [
      '.....kkkkkk.....',
      '.....k....k.....',
      '..kkkkkkkkkkkk..',
      '.krrrrrrrrrrrrk.',
      'kkkkkkkkkkkkkkkk',
      'krrrrrrrrrrrrrrk',
      'krrrrrrkkrrrrrrk',
      'krrrrrrkkrrrrrrk',
      'kRRRRRRRRRRRRRRk',
      'kkkkkkkkkkkkkkkk'
    ]
  },
  spanner: {
    group: 'Work and tools', says: 'a spanner: fixing something',
    rows: [
      'kk....kk',
      'kek..kek',
      'keekkeek',
      '.keeeek.',
      '..keek..',
      '..keek..',
      '..keek..',
      '..keek..',
      '..keek..',
      '..keek..',
      '.keeeek.',
      'keekkeek',
      'kek..kek',
      'kk....kk'
    ]
  },
  ladder: {
    group: 'Work and tools', says: 'a ladder',
    rows: [
      'kk......kk',
      'kek....kek',
      'kekkkkkkek',
      'keeeeeeeek',
      'kekkkkkkek',
      'kek....kek',
      'kekkkkkkek',
      'keeeeeeeek',
      'kekkkkkkek',
      'kek....kek',
      'kekkkkkkek',
      'keeeeeeeek',
      'kekkkkkkek',
      'kek....kek',
      'kekkkkkkek',
      'keeeeeeeek',
      'kekkkkkkek',
      'kek....kek',
      'kek....kek',
      'kkk....kkk'
    ],
    colours: { e: '#c9ced6' }
  },
  suitcase: {
    group: 'Travel', says: 'a suitcase: a trip, a holiday',
    rows: [
      '.....kkkk.....',
      '.....k..k.....',
      '.kkkkkkkkkkkk.',
      'kbbbbbbbbbbbbk',
      'kbbkbbbbbbkbbk',
      'kbbkbbbbbbkbbk',
      'kbbkbbbbbbkbbk',
      'kbbkbbbbbbkbbk',
      'kbbkbbbbbbkbbk',
      'kbbbbbbbbbbbbk',
      '.kkkkkkkkkkkk.',
      '.kk........kk.'
    ],
    colours: { b: '#2f7d9a' }
  },
  bike: {
    group: 'Travel', says: 'a bike',
    rows: [
      '.....kkkk.....kkkk....',
      '......kk......k..k....',
      '......rk......r.......',
      '.......rrrrrrrrr......',
      '......rr....rr.r......',
      '...kkkkkr..rrkkkkkk...',
      '..kk.rrkkr.rkk..r.kk..',
      '.kk.rr..kkrrk...r..kk.',
      '.k..r....krrk...r...k.',
      '.k..rrrrrrkkk...k...k.',
      '.k.......kkrk.......k.',
      '.kk.....kk.kkk.....kk.',
      '..kk...kk....kk...kk..',
      '...kkkkk......kkkkk...'
    ]
  },
  train: {
    group: 'Travel', says: 'a train',
    rows: [
      '..kkkkkkkkkkkkkkkkkkkkkkk...',
      '.kgggggggggggggggggggggggk..',
      'kgk88kk88kk88kk88kk88kkkkkk.',
      'kgk88kk88kk88kk88kk88kk888k.',
      'kgkkkkkkkkkkkkkkkkkkkkk8888k',
      'kgggggggggggggggggggggkkkkkk',
      'kyyyyyyyyyyyyyyyyyyyyyyyyyyk',
      'kggggggggggggggggggggggggwwk',
      'kGGGGGGGGGGGGGGGGGGGGGGGGGGk',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkkk',
      '..kkkkkkkk........kkkkkkkk..',
      '..keekkeek........keekkeek..',
      '..keekkeek........keekkeek..',
      '...kk..kk..........kk..kk...'
    ],
    colours: { '8': '#8fd3ff' }
  },
  taxi: {
    group: 'Travel', says: 'a taxi',
    rows: [
      '...........kkkk...........',
      '...........kyyk...........',
      '........kkkkkkkkk.........',
      '.......k88888k8888k.......',
      '......k888888k88888k......',
      '.kkkkkkkkkkkkkkkkkkkkkkkk.',
      'kBBBBBBBBBBBkBBBBBBBBBBBBk',
      'kRBBBBBBBBBBkBBBBBBBBBBByk',
      'kBBkkkkkBBBBBBBBBBBkkkkkBk',
      'kBkkeeekkBBBBBBBBBkkeeekkk',
      '.kkkeeekkkkkkkkkkkkkeeekk.',
      '...kkkkk...........kkkkk..'
    ],
    colours: { '8': '#8fd3ff', B: '#2b2b33' }
  },
  plane: {
    group: 'Travel', says: 'an aeroplane: flying',
    rows: [
      '...kk.....................',
      '...kbk....................',
      '...kbbk...................',
      '...kbbbk..........kkk.....',
      '.kkkkkkkkkkkkkkkkkwwwkk...',
      'kwwwwwwwwwwwwwwwwwwwwwwkk.',
      'kwkbkbkbkbkbkbkbkbkbkk8wk.',
      'kwwwwwwwwwwwwwwwwwwwwwwwwk',
      '.kkkkkkkkkkkwwwwkkkkkkkkk.',
      '...........kwwwk..........',
      '..........kwwwk...........',
      '..........kkkk............'
    ],
    colours: { '8': '#8fd3ff' }
  },
  football: {
    group: 'Sport and play', says: 'a football',
    rows: [
      '....kkkkk....',
      '..kkwkkkwkk..',
      '.kwwwwkwwwwk.',
      '.kwwwwewwwwk.',
      'kkwwwkkkwwwkk',
      'kkkekkkkkekkk',
      'kkwwkkkkkwwkk',
      'kwwwwkkkwwwwk',
      'kwwwewwwewwwk',
      '.kwewwwwwewk.',
      '.kkkwwwwwkkk.',
      '..kkwwwwwkk..',
      '....kkkkk....'
    ]
  },
  'games-controller': {
    group: 'Sport and play', says: 'a games controller: video games',
    rows: [
      '..kkkkkkkkkkkkk..',
      '.kBBBBBBBBBBBBBk.',
      'kBBkBBBBBBBByBBBk',
      'kBkkkBBBBBBgBbBBk',
      'kBBkBBkBkBBBrBBBk',
      'kBBBBBBBBBBBBBBBk',
      'kBBBBkkkkkkkBBBBk',
      '.kBBk.......kBBk.',
      '..kk.........kk..'
    ],
    colours: { B: '#4a4f5a' }
  },
  goal: {
    group: 'Sport and play', says: 'a football goal and its net',
    rows: [
      'kkkkkkkkkkkkkkkkkkkkkk',
      'kwwwwwwwwwwwwwwwwwwwwk',
      'kwke...e...e...e...kwk',
      'kwk.e.e.e.e.e.e.e.ekwk',
      'kwk..e...e...e...e.kwk',
      'kwk.e.e.e.e.e.e.e.ekwk',
      'kwke...e...e...e...kwk',
      'kwk.e.e.e.e.e.e.e.ekwk',
      'kwk..e...e...e...e.kwk',
      'kwk.e.e.e.e.e.e.e.ekwk',
      'kwk................kwk',
      'kkk................kkk'
    ]
  },
  tree: {
    group: 'Nature and the garden', says: 'a tree',
    rows: [
      '......kkkkkk......',
      '....kkggggggkk....',
      '...kggggggGgggk...',
      '..kgggGggggggggk..',
      '.kggggggggggGgggk.',
      '.kgggggGggggggggk.',
      'kgggGgggggggGggggk',
      'kggggggggGggggggGk',
      '.kgggGggggggggggk.',
      '..kkgggggggGggkk..',
      '....kkkknnkkkk....',
      '.......knnk.......',
      '.......knnk.......',
      '.......knnk.......',
      '......knnnnk......',
      '.....kkkkkkkk.....'
    ]
  },
  flowers: {
    group: 'Nature and the garden', says: 'flowers',
    rows: [
      '..kk.....kk.....kk..',
      '.kyyk...krrk...kppk.',
      'kyooyk.kryyrk.kpyypk',
      '.kyyk...krrk...kppk.',
      '..kk.....kk.....kk..',
      '..GG.....GG.....GG..',
      '..GG.....GG.....GG..',
      'g.GG.g.g.GG.g.g.GG.g',
      'ggGGgg.ggGGgg.ggGGgg',
      '.gGGg...gGGg...gGGg.',
      '..GG.....GG.....GG..',
      '..GG.....GG.....GG..'
    ]
  },
  'plant-pot': {
    group: 'Nature and the garden', says: 'a plant in a pot',
    rows: [
      '...kk..kk...',
      '..kggkkggk..',
      '.kggggggggk.',
      '..kgggGggk..',
      '...kkggkk...',
      '....kggk....',
      'kkkkkkkkkkkk',
      'kooooooooook',
      '.koooooooook',
      '.kooooooook.',
      '..kooooook..',
      '..kkkkkkkk..'
    ],
    colours: { o: '#c8643a' }
  },
  umbrella: {
    group: 'Nature and the garden', says: 'an umbrella: rain',
    rows: [
      '.........kk.........',
      '......kkkkkkkk......',
      '....kkrrkwwkrrkk....',
      '...krrrrkwwkrrrrk...',
      '..krrrrkwwwwkrrrrk..',
      '.krrrrrkwwwwkrrrrrk.',
      '.krrrrkwwwwwwkrrrrk.',
      'krrrrrkwwwwwwkrrrrrk',
      'krrkkrkwwkkwwkrkkrrk',
      'kkk..kkkkkkkkkk..kkk',
      '.........kk.........',
      '.........kk.........',
      '.........kk.........',
      '.........kk.........',
      '.........kk.........',
      '.........kk.........',
      '.........kk..k......',
      '.........kk.kk......',
      '..........kkk.......'
    ]
  },
  backpack: {
    group: 'School', says: 'a school bag',
    rows: [
      '....kkkkk....',
      '...kk...kk...',
      '..kkkkkkkkk..',
      '.kbbbbbbbbbk.',
      'kbbbbbbbbbbbk',
      'kbbkkkkkkkbbk',
      'kbkbbbbbbbkbk',
      'kbkbbyybbbkbk',
      'kbkkkkkkkkkbk',
      'kbbbbbbbbbbbk',
      'kBBBBBBBBBBBk',
      '.kkkkkkkkkkk.'
    ]
  },
  books: {
    group: 'School', says: 'a pile of books: reading, learning',
    rows: [
      '..kkkkkkkkkkkkkk',
      '..kbbbbbbbbbbbbk',
      '..kbbwwwwwwwwwwk',
      '..kbbbbbbbbbbbbk',
      'kkkkkkkkkkkkkkkk',
      'krrrrrrrrrrrrk..',
      'krrwwwwwwwwwwk..',
      'krrrrrrrrrrrrk..',
      'kkkkkkkkkkkkkkkk',
      '.kgggggggggggggk',
      '.kggwwwwwwwwwwwk',
      '.kgggggggggggggk',
      '.kkkkkkkkkkkkkkk'
    ]
  },
  balloons: {
    group: 'Celebrations', says: 'balloons: a party',
    rows: [
      '..........kkk..........',
      '.........kyyyk.........',
      '..kkk...kywyyyk...kkk..',
      '.krrrk..kyyyyyk..kbbbk.',
      'krwrrrk.kyyyyyk.kbwbbbk',
      'krrrrrk..kyyyk..kbbbbbk',
      'krrrrrk...kkk...kbbbbbk',
      '.krrrk.....k.....kbbbk.',
      '..kkk......k......kkk..',
      '...k.......k.......k...',
      '....k......k......k....',
      '.....k.....k.....k.....',
      '......k....k....k......',
      '.......k...k...k.......',
      '........k..k..k........',
      '.........k.k.k.........',
      '..........kkk..........',
      '...........k...........'
    ]
  },
  // ----- pets: whole, facing right as the player's vehicles do; the icons of the same names are only the face
  cat: {
    group: 'Pets', says: 'a cat',
    colours: { O: '#d9701c', P: '#f29ac0' },
    rows: [
      '.........k......k.',
      '........kok....kok',
      '........kookkkkook',
      '........koooOOoook',
      '.kk.....kokooookok',
      'koOk....koowPPwook',
      'kook.....kowwwwok.',
      'kook...kkooooook..',
      'kOok..kooooowwok..',
      '.kookkooOooowwok..',
      '.kOookoOoooowwok..',
      '..koooooOooowwok..',
      '..kkoooooookowok..',
      '...koooooookowok..',
      '...koooooookwwkwk.',
      '...kkkkkkkkkkkkkk.'
    ]
  },
  dog: {
    group: 'Pets', says: 'a dog',
    colours: { n: '#a8662f', N: '#7a4a24' },
    rows: [
      '..........kkkkkk...',
      '.........kNNnnnnk..',
      '.kk.....kNNNnnnnnk.',
      'knnk....kNNNnnknnk.',
      '.knk....kNNNnnnnnkk',
      '.knkkkkkkkNknnnnnnk',
      '.knnnnnnnnnnnnkkrk.',
      '.knnnNNNnnnnnnk.k..',
      '.knnnNNnnnnnnnk....',
      '.knnnnnnnnnnnnk....',
      '.knnkNkkkkNknnk....',
      '.knnkNk..kNknnk....',
      '.knnkNk..kNknnk....',
      '.ksssksk.ksksssk...',
      '.kkkkkkk.kkkkkkk...'
    ]
  }
};

/** The things by what they are about, for the guides people and agents choose from. */
const THING_GROUPS = Object.entries(THINGS).reduce((groups, [name, thing]) => {
  (groups[thing.group] ??= []).push(name);
  return groups;
}, {});

/**
 * The things whose names say more than their pictures show, each with what it is, as the guides list them: a writer
 * that took "keyboard" for any keyboard showed the piano one in two things to try on typing, and an envelope for a
 * letter of the alphabet (21 Dec 2026). Any other kind is named plainly (service/mcp.mjs) or drawn (scripts/skill.mjs).
 */
const ONLY = Object.freeze({
  keyboard: "a piano's", letter: 'in its envelope', mast: 'a phone mast', printer: 'an office printer', plate: 'of food',
  card: 'a bank card', goal: 'a football goal', bill: 'to pay', speaker: 'a loudspeaker', socket: 'for a plug',
  server: 'a computer', bank: 'for money', bed: 'to sleep in'
});

return { PEOPLE, EYED, FACED, DRESS_LOOKS, usualLook, WEARS, outfitOn, personRows, TOPS, LEGS, THINGS, THING_GROUPS, ONLY };
})();

__m['palette.js'] = (() => {
// The sprite palette: the letters px.sprite() and the ready-made pictures draw with.
// Its own module so the pictures can check sprite letters without importing the kit. And how a sprite is thinned out.

/** Palette letters for px.sprite(). Any other character is used as a CSS colour. */
const PALETTE = {
  k: '#1a1a1a', s: '#f2c194', b: '#1f4e9c', B: '#163a75', y: '#ffcc4d', w: '#fdf6e3', r: '#d63a3a', R: '#a52222',
  n: '#7a4a24', N: '#5a3418', g: '#3fa34d', G: '#2a7a35', e: '#9fb3c8', o: '#ff8c2a', p: '#8e5bd6', t: '#55d6be',
  c: '#ebeac5', S: '#c68642', d: '#8d5524'
};

/** The thresholds of a 4x4 ordered dither, for px.dither() and thinned(). */
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

/** The rows of a sprite with some of its letters gone, in an ordered dither: `level` 0 leaves them all, 1 none. */
const thinned = (rows, level) => rows.map((row, j) => [...row].map((ch, i) => (BAYER[j % 4][i % 4] < level * 16 ? '.' : ch)).join(''));

return { PALETTE, BAYER, thinned };
})();

__m['camera.js'] = (() => {
// How close what is on a stage (stage.js) is seen: as near as all that happens in the scene lets it come, so that what the scene
// is about fills the picture, not the wall behind it. In the middle one of 4,555 scenes it took 187 of the picture's 320 pixels
// across and 97 of its 180 down (24 Dec 2026). The place behind stays whole and where it is, so a room never swells or shrinks
// from one scene to the next, and feet stay on its floor. Pure: it is told where things are, and draws nothing.

const W = 320, H = 180;

/** How many times as big what is on a stage may be drawn, the biggest first: a pixel of a drawing is then 6, 5.5, 5, 4.5, 4 or 3.5 of the picture's, and not 3. */
const CLOSER = [12, 11, 10, 9, 8, 7].map((n) => n / 6);
/** The least room there is, in picture pixels: at each side of what stands there and its names, over it and under it, and round what spreads out from it, such as the rings round a phone. */
const ROOM = { side: 12, over: 9, under: 2, spread: 4 };
/** How much of the picture's foot, at its right, names are kept out of: the player's key that fills the screen lies there (site.css) while a reel is paused. */
const KEY = 34;
/** How far up the place and all in it may be moved for the names under what stands there, so that they may be bigger. */
const LIFT = 8;
/** How much bigger than in the scene before it, in the same place, anything may be: whoever is in both does not double in size. */
const MORE = 0.5;
/** What is not closer at all. */
const WHOLE = { k: 1, x: 0, y: 0, lift: 0 };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
/** Whether all of a scene is seen, with its room, drawn as `shot` has it. */
const inside = ({ k, x, y }, { near, all, low = 0 }) => low * k + x <= W - KEY && near.x0 * k + x >= ROOM.side && near.x1 * k + x <= W - ROOM.side && near.y0 * k + y >= ROOM.over && near.y1 * k + y <= H - ROOM.under &&
  all.x0 * k + x >= ROOM.spread && all.x1 * k + x <= W - ROOM.spread && all.y0 * k + y >= ROOM.spread;

/** A scene drawn `k` times as big: in the middle across, and up from the ground it stands on, or with a little more air over it than under it where nothing in it stands. */
function drawnBy(k, { near, all, low = 0, ground }) {
  const x = Math.round(clamp(Math.min(W / 2 - ((near.x0 + near.x1) / 2) * k, W - KEY - low * k), ROOM.spread - all.x0 * k, W - ROOM.spread - all.x1 * k));
  if (ground === null) {
    const spare = H - ROOM.over - ROOM.under - (near.y1 - near.y0) * k;
    return { k, x, y: Math.round(Math.max(H - ROOM.under - Math.min(spare * 0.35, 19) - near.y1 * k, ROOM.spread - all.y0 * k)), lift: 0 };
  }
  const lift = Math.max(0, Math.ceil(ground + (near.y1 - ground) * k - (H - ROOM.under)));
  return { k, x, y: Math.round(ground - lift - ground * k), lift };
}

/**
 * How a scene is drawn in which what stands there, its names and what is said are in the box `near`, and everything that happens
 * is in the box `all` ({ x0, y0, x1, y1 }, picture pixels), its names no further across than `low`, and its feet on row `ground`,
 * or null where all of it is up in the air: { k, x, y, lift }, `k` times as big, then moved by x and y, and its place `lift` rows
 * up. As the scene `before` it in the same place was, if that is near enough, so whoever is in both is not a little bigger, or
 * further along, for nothing.
 */
function framed(scene, before = null) {
  const { near, ground } = scene;
  const own = CLOSER.filter((k) => !before || k <= before.k + MORE).map((k) => drawnBy(k, scene)).find((shot) => shot.lift <= LIFT && inside(shot, scene)) ?? WHOLE;
  if (!before || before.k === 1 || before.k > own.k || own.k - before.k >= 0.2) return own;
  const middle = ((near.x0 + near.x1) / 2) * before.k + before.x, stands = ground === null ? before.lift === 0 : Math.abs(ground * before.k + before.y + before.lift - ground) < 1;
  return stands && Math.abs(middle - W / 2) < 24 && inside(before, scene) ? before : drawnBy(before.k, scene);
}

/** Whether all that is in the box `near` would be in the picture, drawn as `shot` has it, with no room to spare. */
const seen = ({ k, x, y }, near) => near.x0 * k + x >= 0 && near.x1 * k + x <= W && near.y0 * k + y >= 0 && near.y1 * k + y <= H;

/** How long it takes to go from how one scene was drawn to how the next one is, in seconds. */
const GLIDES = 0.7;
/** Part of the way from one to the other at `t` seconds: slowly off, and slowly there. What is seen from both is seen all the way. */
function towards(from, to, t) {
  const u = clamp(t / GLIDES, 0, 1), way = u * u * (3 - 2 * u);
  return Object.fromEntries(Object.keys(to).map((key) => [key, from[key] + (to[key] - from[key]) * way]));
}

return { CLOSER, ROOM, WHOLE, framed, seen, GLIDES, towards };
})();

__m['calm.js'] = (() => {
// A place drawn quietly, so that what stands in it is seen first. The rule of cartoons: only what the
// story is about has an outline. A place full of small, sharp, bright bits (shelves of books, a tiled
// wall, a row of windows) was as loud as the things in front of it, and hard work above all for
// somebody easily pulled away by what they see. Pure: it works on a grid of colours, not on a canvas.

/**
 * How quiet, each 0 to 1. Every shape stays exactly where it was drawn and only its colour changes, so a library is still
 * shelves of books: shapes smoothed away by machine left blots.
 *   ink   how much of an outline goes: it takes the colour of what it goes round
 *   bits  how far a line or a small piece goes towards what is round it; a piece of `big` cells or more does not
 *   flat  how far everything goes towards the middle colour of its rows, and `low` how much further where things stand and are named
 *   pale  how much paler all of it is; a dark place less, so night stays night
 */
const CALM = { ink: 0.86, bits: 0.72, flat: 0.25, low: 0.12, pale: 0.12 };

/** A piece this big, in cells, is no detail; how far round a piece counts as round it, in cells; and how unlike its own a colour may be and still count half. */
const BIG = 140, REACH = 4, ALIKE = 60;
/** An outline is a line of a colour darker than this, of 255, and this much darker than the place it is in; and a dark piece smaller than so many cells is a knot in one, where a bigger one, such as a window at night, is a piece like any other. */
const DARK = { under: 60, by: 30 }, KNOT = 45;
/** The colour a pale place is paler towards. */
const PALEST = 244;
/** What stands in a place and has no outline (somebody's trousers) must not be lost in it: a place with more than this `share` of what is behind it this `near` it, of 255, is made paler, or a dark one darker, all of it alike, by the least of these that will do. */
const LOST = { near: 41, share: 0.3, by: [0, 0.07, 0.14, 0.21, 0.28, 0.35, 0.42] };

const light = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;
const mix = (a, b, k) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * k);
const parsed = (hex) => (hex.length === 4 ? [1, 2, 3].map((i) => parseInt(hex[i] + hex[i], 16)) : [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
const written = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/** Which cells are in a block of their own colour `n` by `n`: what is not is a line, or a speck. */
function inBlocks(cells, w, h, n) {
  const N = w * h, out = new Uint8Array(N), below = new Uint16Array(w);   // how far down each column there have been `n` of a colour along the row
  let run = 0;
  for (let p = N - 1; p >= 0; p--) {   // a block's top left corner, from the bottom up
    const x = p % w;
    run = x < w - 1 && cells[p + 1] === cells[p] ? run + 1 : 1;
    below[x] = run < n ? 0 : p + w < N && cells[p + w] === cells[p] ? below[x] + 1 : 1;
    if (below[x] >= n) out[p] = n;
  }
  // and the rest of the block, to the right of its corner and then under it
  for (let p = 0; p < N; p++) if (p % w && out[p - 1] > out[p]) out[p] = out[p] === n ? n : out[p - 1] - 1;
  const left = new Uint8Array(w);
  for (let p = 0; p < N; p++) { const x = p % w; left[x] = out[p] ? n : Math.max(0, left[x] - 1); out[p] = left[x] ? 1 : 0; }
  return out;
}

/** The connected pieces of one colour: which piece each cell is in, and each piece's cells, one after another in `order` from `starts`. */
function piecesOf(cells, w, h) {
  const of = new Int32Array(w * h).fill(-1), order = new Int32Array(w * h), starts = [0];
  let end = 0;
  for (let s = 0; s < w * h; s++) {
    if (of[s] >= 0) continue;
    const piece = starts.length - 1;
    let next = end;
    of[s] = piece; order[end++] = s;
    for (; next < end; next++) {
      const p = order[next], x = p % w;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < w * h && of[q] < 0 && cells[q] === cells[s]) { of[q] = piece; order[end++] = q; }
    }
    starts.push(end);
  }
  return { of, order, starts };
}

/**
 * The colours of a place drawn quietly: `grid` is { w, h, cells, colours }, each cell a number in `colours` (#rgb or #rrggbb).
 * `unit` is how many cells make one pixel of its drawing, things stand on its row `ground`, and `worn` are the colours people's legs
 * may be (LOST). The same kind of grid comes back.
 * Its colours are kept as one long list of numbers, three to a colour, as it is worked out while a reel plays.
 */
function calmed({ w, h, cells, colours }, { unit = 1, ground = h, worn = [], how = CALM } = {}) {
  const N = w * h, own = Float32Array.from(colours.flatMap(parsed)), lights = colours.map((_, c) => light(own.subarray(c * 3, c * 3 + 3)));
  const drawn = inBlocks(cells, w, h, 2 * unit), solid = inBlocks(cells, w, h, 3 * unit), ink = new Uint8Array(N);
  let middle = 0;
  for (let p = 0; p < N; p++) middle += lights[cells[p]] / N;
  const dark = lights.map((l) => l < Math.min(DARK.under, middle - DARK.by));
  const { of, order, starts } = piecesOf(cells, w, h), pieces = starts.length - 1;
  for (let i = 0; i < pieces; i++) {   // all of a dark piece that is mostly lines or small, the knots in it too; of any other, such as a blackboard, only its lines
    if (!dark[cells[order[starts[i]]]]) continue;
    const size = starts[i + 1] - starts[i];
    let solids = 0;
    for (let s = starts[i]; s < starts[i + 1]; s++) solids += solid[order[s]];
    const all = solids < size * 0.4 || size < KNOT * unit ** 2;
    for (let s = starts[i]; s < starts[i + 1]; s++) if (all || !drawn[order[s]]) ink[order[s]] = 1;
  }
  const isLine = new Uint8Array(pieces), quiet = new Float32Array(pieces * 3), sum = [0, 0, 0];

  // each piece goes towards what is round it, a line and a speck most, and most towards colours like its own; the big ones
  // first, so a line between two doors goes towards the doors as they now are
  for (let i = 0; i < pieces; i++) for (let j = 0; j < 3; j++) quiet[i * 3 + j] = own[cells[order[starts[i]]] * 3 + j];
  for (const i of Array.from({ length: pieces }, (_, n) => n).sort((a, b) => starts[b + 1] - starts[b] - starts[a + 1] + starts[a])) {
    const from = starts[i], size = starts[i + 1] - from, mine = cells[order[from]] * 3, r = own[mine], g = own[mine + 1], b = own[mine + 2];
    let blocks = 0, inked = 0, all = 0;
    for (let s = from; s < from + size; s++) { blocks += drawn[order[s]]; inked += ink[order[s]]; }
    isLine[i] = inked > size / 2 ? 1 : 0;
    const k = isLine[i] ? 0 : how.bits * (blocks < size * 0.3 ? 1 : Math.max(0, 1 - (size / unit ** 2 / BIG) ** 2)), reach = REACH * unit;
    sum.fill(0);
    if (k) {
      for (let s = from; s < from + size; s += Math.ceil(size / 24)) {   // a few of its cells are enough to tell
        const x = order[s] % w, y = (order[s] / w) | 0;
        for (let v = y - reach; v <= y + reach; v += unit) {
          if (v < 0 || v >= h) continue;
          for (let u = x - reach; u <= x + reach; u += unit) {
            const q = v * w + u, c = cells[q] * 3;
            if (u < 0 || u >= w || ink[q] || c === mine) continue;
            const counts = 1 / (1 + ((own[c] - r) ** 2 + (own[c + 1] - g) ** 2 + (own[c + 2] - b) ** 2) / ALIKE ** 2);
            const now = of[q] * 3;
            sum[0] += quiet[now] * counts; sum[1] += quiet[now + 1] * counts; sum[2] += quiet[now + 2] * counts; all += counts;
          }
        }
      }
    }
    if (all) for (let j = 0; j < 3; j++) quiet[i * 3 + j] = own[mine + j] + (sum[j] / all - own[mine + j]) * k;
  }

  // then everything closer together, by its rows so that a sky stays a sky, and paler
  const rows = new Float32Array(h * 3), whole = [0, 0, 0], near = new Float32Array(pieces * 3), low = new Float32Array(pieces);
  for (let y = 0; y < h; y++) {
    let n = 0;
    sum.fill(0);
    for (let p = y * w; p < y * w + w; p++) { const q = of[p] * 3; if (!isLine[of[p]]) { n++; sum[0] += quiet[q]; sum[1] += quiet[q + 1]; sum[2] += quiet[q + 2]; } }
    for (let j = 0; j < 3; j++) { rows[y * 3 + j] = n ? sum[j] / n : y ? rows[y * 3 - 3 + j] : own[cells[0] * 3 + j]; whole[j] += rows[y * 3 + j] / h; }
    const down = Math.max(0, Math.min(1, (y - ground + 26 * unit) / (8 * unit)));   // from over a person's head to the bottom
    for (let p = y * w; p < y * w + w; p++) { const q = of[p] * 3; near[q] += rows[y * 3]; near[q + 1] += rows[y * 3 + 1]; near[q + 2] += rows[y * 3 + 2]; low[of[p]] += down; }
  }
  const pale = how.pale * Math.min(1, 0.35 + middle / 200);
  for (let i = 0; i < pieces; i++) {
    const size = starts[i + 1] - starts[i], k = how.flat + (how.low * low[i]) / size;
    for (let j = 0; j < 3; j++) { const q = i * 3 + j, to = (near[q] / size) * 0.65 + whole[j] * 0.35, c = quiet[q] + (to - quiet[q]) * k; quiet[q] = c + (PALEST - c) * pale; }
  }

  // no nearer the colour of somebody's legs than can be helped, where legs are
  const behind = new Float32Array(pieces), legs = worn.map(parsed), top = Math.max(0, Math.round(ground - 8 * unit)), foot = Math.min(h, Math.round(ground));
  for (let p = top * w; p < foot * w; p++) behind[of[p]] += 1 / ((foot - top) * w);
  const lifted = (v, by) => (by < 0 ? v * (1 + by) : v + (PALEST - v) * by), lost = (by) => Math.max(0, ...legs.map((leg) => {
    let share = 0;
    for (let i = 0; i < pieces; i++) if (behind[i] && leg.reduce((n, v, j) => n + (v - lifted(quiet[i * 3 + j], by)) ** 2, 0) < LOST.near ** 2) share += behind[i];
    return share;
  }));
  const way = middle < 90 ? -1 : 1, by = [...LOST.by.map((k) => k * way), ...LOST.by.map((k) => -k * way)].find((one) => lost(one) <= LOST.share) ?? 0;
  if (by) for (let q = 0; q < quiet.length; q++) quiet[q] = lifted(quiet[q], by);

  // and last its outlines, each cell the colour of what it goes round
  const found = new Map(), out = new Int32Array(N), names = [];
  const numbered = (r, g, b) => {
    const key = (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
    if (!found.has(key)) { found.set(key, names.length); names.push(`#${key.toString(16).padStart(6, '0')}`); }
    return found.get(key);
  };
  const plain = Int32Array.from({ length: pieces }, (_, i) => numbered(quiet[i * 3], quiet[i * 3 + 1], quiet[i * 3 + 2]));
  for (let p = 0; p < N; p++) {
    out[p] = plain[of[p]];
    if (!ink[p]) continue;
    const x = p % w, y = (p / w) | 0, mine = of[p] * 3;
    let n = 0;
    sum.fill(0);
    for (let r = unit; r <= 4 * unit && !n; r += unit) {
      for (let v = Math.max(0, y - r); v <= Math.min(h - 1, y + r); v++) for (let u = Math.max(0, x - r); u <= Math.min(w - 1, x + r); u++) {
        const q = v * w + u, c = of[q] * 3;
        if (!ink[q]) { n++; sum[0] += quiet[c]; sum[1] += quiet[c + 1]; sum[2] += quiet[c + 2]; }
      }
    }
    if (n) out[p] = numbered(...sum.map((v, j) => quiet[mine + j] + (v / n - quiet[mine + j]) * how.ink));
  }
  return { w, h, cells: out, colours: names };
}

/**
 * Two grids of one size as the fewest plain boxes: [colour in the first, colour in the second, x, y, w, h], each
 * stretch of a row joined to the same one under it, as they are drawn every frame.
 */
function boxesOf(one, other) {
  const { w, h } = one, boxes = [];
  let open = new Map();
  for (let y = 0; y < h; y++) {
    const now = new Map();
    for (let x = 0; x < w;) {
      const p = y * w + x, a = one.cells[p], b = other.cells[p];
      let end = x + 1;
      while (end < w && one.cells[y * w + end] === a && other.cells[y * w + end] === b) end++;
      const key = `${x} ${end} ${a} ${b}`, over = open.get(key);
      if (over) over[5]++;
      else boxes.push([one.colours[a], other.colours[b], x, y, end - x, 1]);
      now.set(key, over ?? boxes.at(-1));
      x = end;
    }
    open = now;
  }
  return boxes;
}

/** Part of the way from colour `a` to colour `b` (both #rgb or #rrggbb): k = 0 gives a, k = 1 gives b. */
const between = (a, b, k) => written(mix(parsed(a), parsed(b), k));

return { CALM, calmed, boxesOf, between };
})();

__m['stage.js'] = (() => {
// The stage: a ready-made picture that shows something happening, not a sign for it. A place,
// a few things standing in it, and moves between them, each move landing on the words the
// narrator says: a letter flies from the bank to the house, a barrier rises, coins pile up.
// Plain data, like every other picture, so it is checked before it is played and nothing in
// it ever runs. Pure: no DOM. pictures.js draws it and checks it; pacing.mjs times its moves.
const { framed, GLIDES, seen, towards, WHOLE } = __m['camera.js'];
const { between, boxesOf, calmed } = __m['calm.js'];
const { ICONS } = __m['icons.js'];
const { EYED, FACED, LEGS, PEOPLE, personRows, THINGS, WEARS } = __m['library.js'];
const { PALETTE, thinned } = __m['palette.js'];

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const INK = '#1a1a1a', CREAM = '#ebeac5', LIGHT = '#fdf6e3', GOLD = '#ffcc4d', TEAL = '#55d6be';
const RED = '#d63a3a', GREEN = '#3fa34d', NAVY = '#13203a';

/** Where the ground is, in picture pixels: things stand on it, and their labels sit under it. */
const GROUND = 146;
/** Where a thing in the air has its feet. */
const AIR = 62;

/** The places a stage can be, and what each is like, for whoever chooses one. */
const PLACES = {
  home: 'Indoors at home: a wall, a window and a wooden floor.',
  office: 'An office: a big window over the town, and a carpet.',
  surgery: 'A doctors\u2019 surgery or a hospital: a pale wall with a green first aid sign, and a clean floor.',
  shop: 'Inside a shop: shelves of goods along the back.',
  school: 'A classroom: a blackboard and a wooden floor.',
  kitchen: 'A kitchen: tiles, cupboards and a worktop along the back.',
  bedroom: 'A bedroom at night: a window with the moon, and a rug.',
  cafe: 'A cafe: a counter, a menu board and a striped awning.',
  park: 'A park: trees, a path and a bench along the back.',
  festival: 'A festival field: tents, flags and a stage far off, at dusk.',
  station: 'A railway station: the platform edge, a clock and a train shelter.',
  outside: 'Outdoors by day: sky, sun and green hills.',
  street: 'A street by day: houses along the back and a pavement.',
  night: 'Outdoors at night: stars, a moon and dark hills.',
  sea: 'The seaside: sky, a strip of sand and the sea.',
  plain: 'A plain dark blue, for things that have no place.'
};

/**
 * A place a reel brings of its own, from the picture bank (docs/bank.md): a drawing as big as the
 * whole picture, at the one pixel size (three picture pixels to one of its own), drawn behind
 * the things. Its first column and row sit just off the picture's edge, so its row 49 starts on
 * the ground (GROUND) and its row 21 where a thing in the air has its feet (AIR).
 */
const PLACE_SIZE = { cols: 107, rows: 61, scale: 3, x: -1, y: -1 };

/** True for one of a reel's own drawings that is a place: as big as the whole picture (PLACE_SIZE), not a thing. */
const isPlaceDrawing = (d) => isPlain(d) && Array.isArray(d.rows) && d.rows.length === PLACE_SIZE.rows && d.rows.every((r) => typeof r === 'string' && r.length === PLACE_SIZE.cols);

/** The reel's own drawings that are things, by name: those that are places (isPlaceDrawing) left out. */
const thingsOf = (drawn) => Object.fromEntries(Object.entries(drawn).filter(([, d]) => !isPlaceDrawing(d)));

/** True for a place a stage can be: one of PLACES, or one of the reel's own drawings that is a place. */
const isPlaceName = (name, drawn = {}) => typeof name === 'string' && (Object.hasOwn(PLACES, name) || (Object.hasOwn(drawn, name) && isPlaceDrawing(drawn[name])));

/**
 * The library's and the bank's pictures of the moon and the sun: those that are it (`is`), and those that have it in
 * them (`shows`). A sky drawn here leaves its own out for a reel that brings one, so there are never two.
 */
const SKY = {
  moon: {
    is: ['moon', 'full-moon', 'gibbous-moon', 'half-moon', 'crescent-moon', 'lunar-eclipse'],
    shows: ['moon-behind-cloud', 'moon-phases', 'earth-and-moon', 'tides', 'night-sky', 'rainy-night', 'crescent-and-star']
  },
  sun: {
    is: ['sun', 'solar-eclipse', 'solar-flare', 'sunspot', 'sun-layers'],
    shows: ['sun-behind-cloud', 'sun-and-showers', 'sunbeams', 'sunrise', 'sunset', 'sun-path', 'heatwave', 'desert', 'water-cycle', 'day-and-night', 'blue-light-ray', 'red-light-ray', 'earth-orbiting-sun', 'solar-system']
  }
};

/** True if stage `p` brings a moon or a sun (`body`) of its own, or one of its things turns into it. */
const brings = (p, body) => [...p.things.map((th) => th.is), ...p.moves.filter((m) => m.do === 'change').map((m) => m.what)]
  .some((is) => SKY[body].is.includes(is) || SKY[body].shows.includes(is));

/**
 * What a reel's opening title is drawn over: its first stage that is set somewhere, just as that scene opens, or null if it has
 * none. What comes in later is left out, and what hangs in the sky, where the title's words are; its labels are not drawn
 * (`shade`, drawStage), but kept, as who somebody is goes by theirs. So the words lift and the story starts where it stood.
 * It `opens`: they come on one after another (ENTERS), its people breathe, and the place slips by behind them (GLIDE), as a first picture in which nothing moved for 4 to 6
 * seconds was taken for one that had stuck (10 reels of 12, 23 Dec 2026).
 */
function openingStage(scenes) {
  const pictures = scenes.map((s) => s.picture), said = pictures[(pictures[0]?.scene ?? 0) - 1];
  const stage = said?.type === 'stage' ? said : pictures.find((p) => p?.type === 'stage' && p.place !== 'plain');
  if (!stage) return null;
  const later = new Set(stage.moves.filter((m) => BRINGS.has(m.do)).map((m) => m.who));
  // a calendar's day is left off where the title, over it, does not name it: "Ends 17 January" stood over a 1
  const named = [pictures[0]?.text, pictures[0]?.sub].map(dayNamed), dated = (th) => (th.is === 'calendar' && dayNamed(th.label) && !named.includes(dayNamed(th.label)) ? { ...th, label: undefined } : th);
  const things = stage.things.filter((th) => !th.up && !later.has(th.id)).map(dated), there = (id) => things.some((th) => th.id === id);
  // what the scene puts on something, or joins, is so already: whoever wakes at 3am is in bed from the first, not stood beside it
  const stays = stage.moves.filter((m) => (m.do === 'put' && there(m.on) && (there(m.what) || !stage.things.some((th) => th.id === m.what))) || (m.do === 'join' && there(m.from) && there(m.to)));
  return { ...stage, things, moves: stays.map((m) => ({ ...m, at: -2 })), opens: true, arrives: true };
}

/** The spots a thing can stand in, left to right, and their middles. */
const SPOTS = { 'far-left': 36, left: 98, middle: 160, right: 222, 'far-right': 284 };
const SPOT_NAMES = Object.keys(SPOTS);
const SPOT_WIDTH = 62;
/** How far two things side by side may run into each other, in picture pixels, before it shows. */
const OVERLAP = 6;
/** And how far whatever eats may, with what it eats: its nose is in the grass, or on the mouse. */
const AT_TABLE = 20;

/**
 * How big a thing is drawn: picture pixels to one of its drawing's. One size of pixel throughout, and a big thing a little bigger. What fits
 * in a hand is small beside a person, where the service brings it on (service/swap.mjs); no writer is told of it (format.js).
 */
const SIZES = { small: 2, medium: 3, big: 4 };

/** The cast who come back in every reel: Reelie, the film reel who presents. The people are in the library (woman, man, ...). */
const CAST = ['reelie'];

/** What each move shows, and what it takes, for whoever writes a stage (and for the checks). */
const MOVES = {
  arrive: { says: 'a thing drops in: it is not there until now', needs: ['who'] },
  send: { says: 'something small flies from one thing to another: a letter, money, a message (again: true sends it again and again)', needs: ['what', 'from', 'to'] },
  flow: { says: 'a steady stream of dots from one thing to another: power, data or money moving all the time', needs: ['from', 'to'] },
  wave: { says: 'a sound wave from one thing to another: a voice, a call', needs: ['from', 'to'] },
  block: { says: 'a red barrier rises between two things: nothing passes, and anything sent between them bounces back', needs: ['from', 'to'] },
  pile: { says: 'coins pile up beside a thing, as many as count (1 to 10): what it costs, small or tall', needs: ['on', 'count'] },
  meter: { says: 'a bar over a thing fills to `to` (0 to 1): waiting, progress, how full', needs: ['on'] },
  count: { says: 'a number over a thing, `to`, with `before` (such as £) and `after` (such as " days")', needs: ['on', 'to'] },
  mark: { says: 'a badge pops up on a thing: tick, cross, question, warning, lock, clock, heart or star', needs: ['on', 'with'] },
  pulse: { says: 'rings spread out from a thing: it is ringing, working, switched on', needs: ['on'] },
  say: { says: 'a speech bubble over a thing, four words at most', needs: ['who', 'text'] },
  walk: { says: 'a thing walks to a free spot (or one whose thing has left)', needs: ['who', 'to'] },
  leave: { says: 'a thing fades away', needs: ['who'] },
  // what happens to a thing, or across the whole stage: the events
  fall: { says: 'many of `what` fall from the sky, or from `on` (a cloud, a tree), until the scene ends: rain, snow or confetti (what: rain, snow, confetti), leaves (leaf), money (banknote)', needs: ['what'] },
  rise: { says: 'puffs of steam or smoke rise from a thing until something else happens: a kettle boils, a chimney smokes, water evaporates; with `what`, that rises instead (bubble, music note)', needs: ['on'] },
  grow: { says: 'a thing grows up from nothing to its full size: a plant, a tree, a new building (it is not there until now)', needs: ['who'] },
  shrink: { says: 'a thing shrinks away to nothing: ice melting, a candle burning down, savings running out', needs: ['who'] },
  burst: { says: 'a thing bursts with a flash and a bang: a firework, a volcano erupting, an explosion; with `what`, it throws that out (water drops for a splash); again: true for one burst after another', needs: ['on'] },
  launch: { says: 'a thing lifts off and flies up out of the picture: a rocket on its fire and smoke, a plane taking off', needs: ['who'] },
  burn: { says: 'flames catch on a thing and burn until the scene ends: a house on fire, paper catching light, a campfire', needs: ['on'] },
  break: { says: 'a thing cracks and falls to pieces: a glass smashing, a window breaking, a screen cracking', needs: ['who'] },
  shake: { says: 'a thing shakes hard: an earthquake, a sneeze, a cough, a phone buzzing; again: true shakes it again and again', needs: ['who'] },
  crash: { says: 'a thing rushes into another with a bang, and both shake: a car crash, a collision, a tackle', needs: ['who', 'to'] },
  glow: { says: 'a thing lights up and shines until the scene ends: a bulb coming on, a lamp, a bright idea', needs: ['on'] },
  spin: { says: 'a thing turns round and round until something else happens: a wheel, a gear, a fan, the Earth', needs: ['who'] },
  beat: { says: 'a thing throbs, bigger and smaller, until something else happens: a heart beating', needs: ['who'] },
  cheer: { says: 'a thing jumps for joy, with stars over it, until something else happens: someone winning, a crowd cheering (leave out who and every person on the stage cheers)', needs: [] },
  // what one thing does to another, or becomes
  fight: { says: 'two things rush at each other, clash and spring back, again and again until the scene ends or one of them does something else (cheers, leaves): a battle, a war, a boxing match, two rivals', needs: ['who', 'to'] },
  change: { says: 'a thing turns into `what` where it stands, so `what` is not one of the things too: a caterpillar into a butterfly, a boy into a man (what: man), one rock into another; with `wears` for a person who becomes somebody else, and `label` for what it is called from then on', needs: ['who', 'what'] },
  eat: { says: '`who` eats `what` in bites, until it is gone: a person eating bread, a cow eating grass (what: a thing on the stage by its id, which goes to its mouth, or any food by name; again: true eats one after another)', needs: ['who', 'what'] },
  pour: { says: 'a thing is tipped up over another and a stream runs from it, filling it up or running down it: tea from a pot into a cup, a watering can over a plant (a tap just runs; a person pours from a jug); with `what` when it is not water, such as milk, tea or sand', needs: ['from', 'to'] },
  orbit: { says: 'a thing goes round and round another until the scene ends, behind it and then in front: the Moon round the Earth, an electron round a nucleus', needs: ['who', 'to'] },
  push: { says: 'a pipe already full of marbles runs from one thing to another, and pushing one in at this end drops one out at the other at once: a full pipe, a queue, the push in an electric wire. The pipe is there from the start, before the push; again: true pushes one after another, and a push each way, both again: true, rocks them to and fro', needs: ['from', 'to'] },
  put: { says: '`what` is put on another thing and stays there: a cloth on a stain, a plaster on a knee, a lid on a pan, somebody into bed (what: a thing or a person on the stage by its id, or any thing by name)', needs: ['what', 'on'] },
  join: { says: 'a lead, a rope or a pipe runs from one thing to another and stays: a battery wired to a bulb, a boat tied to a post (what: cable, leads, red-lead, black-lead, rope, chain, pipe or hose)', needs: ['from', 'to'] }
};
/** The moves that bring a thing in (it is not there before), and those that take it away (it is not there after). */
const BRINGS = new Set(['arrive', 'grow']);
const TAKES = new Set(['leave', 'shrink', 'launch']);
/** The id of the thing that is gone once move `m` is done: the one that leaves, or the one that is eaten. Undefined for a move that takes nothing away. */
const takenBy = (m) => (m.do === 'eat' ? m.what : TAKES.has(m.do) ? m.who : undefined);
/** Whether move `i` of `moves`, begun at their `times`, brings back a thing that has been on the stage and gone from it: the nurse who goes at noon and is back at six. */
const isBack = (moves, times, i) => BRINGS.has(moves[i].do) && moves.some((m, j) => takenBy(m) === moves[i].who && (times[j] < times[i] || (times[j] === times[i] && j < i)));
/** Whether what move `i` did to somebody went with them: by time `t` they have left and are back, and the goodbye over their head, or the fire under a rocket, is not (isBack). */
const wentWith = (moves, times, t, i) => { const id = moves[i].on ?? moves[i].who; return id !== undefined && moves.some((m, j) => m.who === id && times[j] <= t && (times[j] > times[i] || (times[j] === times[i] && j > i)) && isBack(moves, times, j)); };
/** The id of the thing that leaves its own spot free once move `m` is done, other than by a walk: one that is gone (takenBy), or put on another. */
const leftBy = (m) => (m.do === 'put' ? m.what : takenBy(m));
/** What falls as the weather does, drawn as the weather is rather than as a picture: rain, snow and confetti, by the names a reel may give them. */
const WEATHER = {
  rain: ['rain', 'raindrop', 'raindrops', 'rain-drop', 'rain-drops', 'water-drop', 'drop', 'droplet', 'drops'],
  snow: ['snow', 'snowflake', 'snowflakes', 'snow-flake', 'snow-flakes'],
  confetti: ['confetti']
};
/** The weather `name` falls as (rain, snow or confetti), however it is written, or null for anything else. */
const weatherOf = (name) => {
  const plain = typeof name === 'string' ? name.trim().toLowerCase().replace(/[\s_]+/g, '-') : '';
  return Object.keys(WEATHER).find((kind) => WEATHER[kind].includes(plain)) ?? null;
};
/**
 * What can be poured without a picture of it, by the words that name it, as [colour, the light on it,
 * its dark edge]: anything else pours in the colours of its own picture.
 */
const LIQUIDS = {
  water: { colours: ['#4aa3df', '#d6f1fd', '#1f4e9c'], words: ['water', 'rain', 'rainwater', 'ice', 'sea'] },
  milk: { colours: ['#fdf6e3', '#ffffff', '#8fa3b8'], words: ['milk', 'cream', 'yoghurt', 'salt', 'sugar', 'flour'] },
  tea: { colours: ['#b5651d', '#eebd86', '#5a3218'], words: ['tea', 'teapot', 'broth', 'stock', 'soup'] },
  coffee: { colours: ['#6b3e1c', '#c99a66', '#2e1a0c'], words: ['coffee', 'chocolate', 'cocoa', 'gravy', 'cola'] },
  juice: { colours: ['#ff9a2a', '#ffe08a', '#a8541a'], words: ['juice', 'squash', 'lemonade', 'smoothie'] },
  wine: { colours: ['#a3243f', '#f0a0a8', '#4a0d1e'], words: ['wine', 'blood', 'sauce', 'ketchup'] },
  oil: { colours: ['#f2c230', '#fff0a8', '#94640f'], words: ['oil', 'honey', 'syrup', 'petrol', 'fuel', 'beer', 'custard', 'batter'] },
  sand: { colours: ['#dcc48c', '#fbeec8', '#8a6c3c'], words: ['sand', 'grain', 'rice', 'gravel', 'soil'] },
  concrete: { colours: ['#9aa3ad', '#dfe5ea', '#4a525c'], words: ['concrete', 'cement', 'plaster', 'mortar'] },
  lava: { colours: ['#ff8c2a', '#ffe08a', '#a3241a'], words: ['lava', 'magma', 'molten'] }
};
/** The liquid `name` pours as, however it is written ("Lukewarm water", "orange-juice"), by its last word that names one, or null. */
const liquidOf = (name) => {
  if (typeof name !== 'string') return null;
  for (const word of name.toLowerCase().split(/[^a-z]+/).reverse()) for (const [kind, { words: named }] of Object.entries(LIQUIDS)) if (named.includes(word)) return kind;
  return null;
};
/** What a thing can be stained with, as [the patch, its rim]: what is poured (LIQUIDS), and mud, ink and mould. */
const STAINS = {
  ...Object.fromEntries(['wine', 'coffee', 'tea', 'juice', 'oil', 'milk', 'water'].map((name) => [name, [LIQUIDS[name].colours[0], LIQUIDS[name].colours[2]]])),
  blood: ['#b01e1e', '#4a0808'], mud: ['#7a5230', '#3a2410'], ink: ['#24306e', '#0c1230'], mould: ['#4f6b4a', '#1e2c20']
};
/** The stain `name` is, however it is written ("red wine", "muddy"), or null. */
const stainOf = (name) => {
  if (typeof name !== 'string') return null;
  const said = name.toLowerCase().split(/[^a-z]+/);
  return Object.keys(STAINS).find((kind) => said.includes(kind)) ?? (said.some((word) => ['mouldy', 'mold', 'mildew'].includes(word)) ? 'mould' : said.includes('muddy') || said.includes('dirt') ? 'mud' : said.includes('damp') || said.includes('wet') ? 'water' : null)
    ?? (Object.hasOwn(STAINS, liquidOf(name) ?? '') ? liquidOf(name) : null);
};
/**
 * What joins two things, by the words that name it: how thick it is, how far it hangs (0 for a pipe, which is stiff), and
 * the colours of each line of it, as [colour, the light on it]. Jump leads are two, red and black, and each may be shown
 * alone (`end`: the terminal it goes to, 0 the red one's and 1 the black one's): the black one goes on bare metal, where the
 * red one with it would be a short.
 */
const RED_LEAD = ['#d63a3a', '#ff9a8a'], BLACK_LEAD = ['#39414d', '#8b95a3'];
const LINES = {
  cable: { thick: 2, hangs: 1, colours: [['#5b6675', '#aab4c0']], words: ['cable', 'cables', 'wire', 'wires', 'cord', 'flex', 'lead', 'plug', 'charger'] },
  leads: { thick: 2, hangs: 1, colours: [RED_LEAD, BLACK_LEAD], words: ['leads', 'jumper', 'jump'] },
  'red-lead': { thick: 2, hangs: 1, colours: [RED_LEAD], end: 0, words: [] },
  'black-lead': { thick: 2, hangs: 1, colours: [BLACK_LEAD], end: 1, words: [] },
  rope: { thick: 2, hangs: 1, colours: [['#b98a4e', '#ecca92']], words: ['rope', 'string', 'thread', 'ribbon', 'line', 'tape', 'leash', 'cotton'] },
  chain: { thick: 2, hangs: 1, colours: [['#8b95a3', '#e6ebf0']], links: true, words: ['chain', 'chains', 'links'] },
  pipe: { thick: 5, hangs: 0, colours: [['#8b95a3', '#dfe5ea']], words: ['pipe', 'pipes', 'tube', 'pipeline', 'duct', 'drain'] },
  hose: { thick: 3, hangs: 1, colours: [['#3f9a4a', '#a6e08a']], words: ['hose', 'hosepipe', 'tubing'] }
};
/** The line (LINES) `name` is, however it is written ("jump leads", "fuel-pipe"), or a cable for anything else. */
const lineOf = (name) => {
  const said = String(name ?? '').toLowerCase().split(/[^a-z]+/), one = ['red', 'black'].filter((colour) => said.includes(colour));
  if (one.length === 1 && [...LINES.leads.words, ...LINES.cable.words, 'clip', 'clamp'].some((word) => said.includes(word))) return `${one[0]}-lead`;
  return ['leads', ...Object.keys(LINES)].find((kind) => LINES[kind].words.some((word) => said.includes(word))) ?? 'cable';
};
/** The badges a mark can be. */
const MARKS = ['tick', 'cross', 'question', 'warning', 'lock', 'clock', 'heart', 'star'];

/** The most things and moves a stage can have, the most words in a label and a bubble. */
const STAGE_MAX = { things: 6, moves: 6, label: 3, say: 4, coins: 10 };

/** How long after the one before a move comes, when nobody has said when (the service sets `at` from the voice). */
const EVERY = 1.6, FIRST = 0.8;

const words = (s) => String(s ?? '').trim().split(/\s+/).filter(Boolean).length;
const isText = (v) => typeof v === 'string' && v.trim() !== '';

/**
 * True for a name a thing can be: one of the cast, a person or a thing in the library, an icon,
 * or one of the reel's own drawings (`drawn`, the reel's "drawings" by name) that is not a place.
 */
const isThingName = (name, drawn = {}) => CAST.includes(name) || Object.hasOwn(PEOPLE, name) || Object.hasOwn(THINGS, name) || Object.hasOwn(ICONS, name) || (Object.hasOwn(drawn, name) && !isPlaceDrawing(drawn[name]));

/** How many letters must be added, dropped, changed or swapped with the next to make one word the other. */
function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/**
 * The name the stage knows that `name` was most likely meant to be ("Kettles", "piggy bank",
 * "kettel": kettle, piggy-bank), or null when none is close.
 */
function nearestThing(name, drawn = {}) {
  if (typeof name !== 'string') return null;
  const names = [...CAST, ...Object.keys(PEOPLE), ...Object.keys(THINGS), ...Object.keys(ICONS), ...Object.keys(thingsOf(drawn))];
  const plain = name.trim().toLowerCase().replace(/[\s_]+/g, '-');
  for (const tried of [plain, plain.replace(/e?s$/, ''), plain.replace(/s$/, '')]) if (names.includes(tried)) return tried;
  if (plain.length < 4) return null;
  let best = null, bestDistance = plain.length < 7 ? 2 : 3;
  for (const known of names) {
    if (Math.abs(plain.length - known.length) >= bestDistance) continue;   // two names are at least as far apart as one is longer
    const distance = editDistance(plain, known);
    if (distance < bestDistance) { best = known; bestDistance = distance; }
  }
  return best;
}

/**
 * The rows a thing is drawn from: the reel's own drawing of that name (`drawn`), or else the
 * library's, or the icon of that name. A reel that brings a drawing means it, so its own comes first.
 */
function drawingOf(name, drawn = {}) {
  if (Object.hasOwn(drawn, name)) return isPlaceDrawing(drawn[name]) ? null : drawn[name];
  return PEOPLE[name] ?? THINGS[name] ?? (Object.hasOwn(ICONS, name) ? { rows: ICONS[name] } : null);
}

/** What a thing on a stage is drawn from: a person dressed as they are, or the reel's own drawing, the library's, or an icon's. */
const drawingFor = (th, drawn) => (Object.hasOwn(PEOPLE, th.is) ? { rows: th.known?.you?.rows ?? personRows(th.is, th.wears ?? null, faceOf(th)) } : drawingOf(th.is, drawn));
/** The rows somebody's clothes are laid over: their own, but an outline has eyes and a mouth, or eyes alone beside a real person (`beside`), who has neither (samePeople in pictures.js). */
const faceOf = (th) => (!PEOPLE[th.is].outline || (th.grey && !th.beside) || th.known?.hushed ? PEOPLE[th.is].rows : th.beside ? EYED : FACED);

/** How wide a thing is drawn, in picture pixels: 0 for one that cannot be drawn. */
function thingWidth(th, drawn = {}) {
  const sc = SIZES[th.size] ?? SIZES.medium;
  if (CAST.includes(th.is)) return 14 * sc;
  const drawing = Array.isArray(th.rows) ? { rows: th.rows } : isThingName(th.is, drawn) ? drawingFor(th, drawn) : null;
  return drawing ? Math.max(0, ...drawing.rows.map((r) => String(r).length)) * sc : 0;
}

/**
 * The things on a stage that run into each other, as [left, right] pairs: things side by side
 * may be wide (a house, a bus), so long as they do not. Things in the air pass over those on
 * the ground; a thing with no spot is left out, for the checks to name. With the stage's `moves`,
 * a thing may stand closer to what it eats.
 */
function crowded(things, drawn = {}, moves = []) {
  const eats = (a, b) => Array.isArray(moves) && moves.some((m) => isPlain(m) && m.do === 'eat' && m.who === a.id && [b.id, b.is].includes(m.what));
  const placed = things.filter((th) => isPlain(th) && Object.hasOwn(SPOTS, th.spot))
    .map((th) => ({ layer: th.up ? 'air' : 'ground', x: SPOTS[th.spot], w: thingWidth(th, drawn), th }));
  const pairs = [];
  for (const a of placed) {
    for (const b of placed) {
      if (a.layer === b.layer && a.x < b.x && (a.w + b.w) / 2 > b.x - a.x + (eats(a.th, b.th) || eats(b.th, a.th) ? AT_TABLE : OVERLAP)) pairs.push([a.th, b.th]);
    }
  }
  return pairs;
}

/** The keys a thing and each move may have. */
const THING_KEYS = ['id', 'is', 'rows', 'colours', 'spot', 'up', 'size', 'label', 'flip', 'skin', 'hair', 'wears', 'stain'];

/** The most rows, and letters in a row, of a thing a reel draws itself. */
const OWN_MAX = { rows: 24, cols: 24 };

/**
 * A reel's own named drawings (its "drawings"): the most rows and letters in a row of one, which
 * is as big as the library's own are drawn, how many a reel may carry, and how many of those
 * may be places (PLACE_SIZE), which are far bigger.
 */
const DRAWN_MAX = { rows: 26, cols: 30, count: 24, places: 4 };

/** A name one of a reel's own drawings can have: as the library's are, small letters, numbers and dashes. */
const DRAWN_NAME = /^[a-z][a-z0-9-]{0,39}$/;

/** The figures on a calendar's leaf, nought to nine: three letters across and five down, a figure's rows one after another. */
const FIGURES = ['kkkk.kk.kk.kkkk', '.k.kk..k..k.kkk', 'kkk..kkkkk..kkk', 'kkk..k.kk..kkkk', 'k.kk.kkkk..k..k', 'kkkk..kkk..kkkk', 'kkkk..kkkk.kkkk', 'kkk..k..k..k..k', 'kkkk.kkkkk.kkkk', 'kkkk.kkkk..kkkk'];
const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const DAY_OF_MONTH = new RegExp(`(?:^|\\s)(\\d{1,2})(?:st|nd|rd|th)?\\s+${MONTH}\\b|\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?(?![\\w:.])`, 'gi');

/** The one day of the month a label names ("By 10 January", "Jan 5 2027"), or null: "28 days" and "April 2027" name none, "3 to 9 May" more than one, and "10 may come" is no date. */
function dayNamed(label) {
  const text = String(label ?? ''), days = [...text.matchAll(DAY_OF_MONTH)].filter(([said]) => !/\b(?:may|march)\b/.test(said)).map((m) => Number(m[1] ?? m[2])), counts = text.split(/\D+/).filter((n) => n.length === 1 || n.length === 2);
  return days.length === 1 && counts.length === 1 && days[0] >= 1 && days[0] <= 31 ? days[0] : null;
}

const CALENDARS = new Map();
/** The library's calendar open at day `day`: its number on the leaf, where every day's calendar had the same small squares. Made once, as it is asked for at every frame. */
function calendarAt(day) {
  if (CALENDARS.has(day)) return CALENDARS.get(day);
  const { rows, colours = null } = THINGS.calendar, figures = [...String(day)].map((d) => FIGURES[d]), wide = figures.length * 4 - 1, left = Math.ceil((rows[0].length - wide) / 2);
  const open = {
    colours,
    rows: rows.map((row, y) => {
      if (y < 5 || y === rows.length - 1) return row;   // its rings, its red top and its foot
      const line = y > 5 && y < 11 ? figures.map((f) => f.slice((y - 6) * 3, (y - 5) * 3)).join('.').replaceAll('.', 'w') : '';
      return `k${line.padStart(left - 1 + line.length, 'w').padEnd(row.length - 2, 'w')}k`;
    })
  };
  CALENDARS.set(day, open);
  return open;
}

const HOURS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'], PAST = { quarter: 15, half: 30, five: 5, ten: 10, twenty: 20, 'twenty five': 25, 'twenty-five': 25, 5: 5, 10: 10, 20: 20, 25: 25 };
const THEN = { fifteen: 15, thirty: 30, 'forty five': 45, 'forty-five': 45 }, WORDED = `(${HOURS.join('|')})`, HOUR = `(1[0-9]|2[0-3]|0?[0-9]|${HOURS.join('|')})`, ALONE = '(?:^|[^\\w\u00a3$\u20ac.,:])', BY = '\\b(?:at|by|from|until|till|before|after|opens|shuts|closes|starts|ends)';
/** The ways a time is said, each with its hour and its minutes in what it finds. */
const TIMES = [
  [`\\b(half|quarter|five|ten|twenty(?:[ -]five)?) (past|to) ${HOUR}\\b`, ([, some, way, next]) => [next, (way === 'to' ? -1 : 1) * PAST[some]]],
  [`${ALONE}(5|10|20|25) past ${HOUR}\\b`, ([, some, next]) => [next, PAST[some]]],
  [`${ALONE}(\\d{1,2}):([0-5]\\d)(?![\\d:])`, ([, h, m]) => [h, m]],
  [`${ALONE}(\\d{1,2})\\.([0-5]\\d) ?[ap]\\.?m\\b`, ([, h, m]) => [h, m]],
  [`${BY} (\\d{1,2})\\.([0-5]\\d)(?![\\d.%])`, ([, h, m]) => [h, m]],
  [`\\b${WORDED} (fifteen|thirty|forty[ -]five)\\b`, ([, h, m]) => [h, THEN[m]]],
  [`${ALONE}${HOUR}(?: ?[ap]\\.?m\\b| ?o'clock\\b| in the (?:morning|afternoon|evening)\\b| at night\\b)`, ([, h]) => [h, 0]],
  [`${BY} (?:${WORDED}|(1[0-2]|0?[0-9]))(?=[,;!?]|\\.?$| (?:today|tonight|tomorrow|sharp|every|each|daily|on)\\b)`, ([, said, h]) => [said ?? h, 0]],
  ['(?:\\b(?:12|twelve) )?\\b(?:noon|midday|midnight)\\b', () => [0, 0]]
].map(([says, read]) => [new RegExp(says), read]);
const LENGTH = '(?:seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|weeks?|months?|years?|miles?|pages?)', SURE = /[ap]\.?m\b|o'clock|noon|midday|midnight/;
/** With these where a time stood in a label (the comma), it was none: the first of a span ("nine till five"), and a length or a number of things with a word said between ("in two days, at seven"). */
const SPAN = new RegExp(`\\b${WORDED} ?(?:to |past |by |till |until |and |or |- ?),|, ?(?:to|till|until|and|or|by|-) ?${WORDED}\\b|\\b(?:${WORDED}|an?|half an|working) ${LENGTH}\\b`), SPAN_TOO = new RegExp(`\\b${WORDED} ?,`);
/** And these, where nothing but the number says it is one: how long something takes, odds, and how much more or less. "Last bus 23:10", "Wake up at 7" and "Second dose at 8pm" are times. */
const LENGTHS = new RegExp(`, ?(?:working )?${LENGTH}\\b|, (?:left|long|to go|remaining|per|shot|favourite)\\b|\\b(?:ratio|odds|scale|score|chance|aged?|timer)\\b|\\b(?:lasts?|takes?|taking|about|nearly|lost|(?:rest|wait|hold|cook|bake|boil|simmer|soak|walk|run|sleep|leave) (?:it |them )?for) ,$`);
const BY_SO_MUCH = /\b(?:up|down|cut|late|early|ahead|behind|slow|fast|rose|fell|grew|won|lost) ,/, AWAKE = /\b(?:gets?|wakes?|be|sits?|picks?(?: \w+)?) up ,/;
const FEW = /^\D*\b(?:[1-4]|one|two|three|four) (?:in the|at night)/;

/** The one time of day a label names ("7am", "At seven", "Quarter to nine", "19:30"), as minutes past twelve on the clock's face, or null: "4 hours" and "Up to a day" name none, "9am to 5pm" more than one. */
function timeNamed(label) {
  const text = String(label ?? '').toLowerCase().replace(/[\u2019\u2018]/g, "'").replace(/\s+/g, ' ').trim();
  for (const [says, read] of TIMES) {
    const found = says.exec(text);
    if (!found) continue;
    const rest = text.replace(found[0], ' , ').replace(/\b(?:each|every|same|next) (?:day|week|month)\b/g, ' ').replace(/\s+/g, ' ').trim(), [h, m] = read(found);
    if (/\d/.test(rest) || SPAN.test(rest) || TIMES.some(([another]) => another.test(rest))) return null;
    const by = found[0].trim().split(' ')[0];
    if (by !== 'at' && SPAN_TOO.test(rest)) return null;
    if (!SURE.test(found[0]) && (LENGTHS.test(rest) || (/^(?:by|from)$/.test(by) && BY_SO_MUCH.test(rest) && !AWAKE.test(rest)))) return null;
    if (by !== 'at' && !/\bat ,/.test(rest) && FEW.test(found[0])) return null;   // "One at night" is one tablet as likely
    if (by === 'from' && /\.\d/.test(found[0]) && !/\b(?:open|doors?|start)/.test(rest)) return null;   // "Tickets from 3.50"
    const at = (/^\d/.test(h) || h === 0 ? Number(h) : HOURS.indexOf(h)) * 60 + Number(m);
    return at < 24 * 60 ? (at + 720) % 720 : null;
  }
  return null;
}

const CLOCKS = new Map();
/** A clock's drawing with its hands at `at` minutes past twelve: every clock said three, over "At seven" too. The library's and the icon's, made once for each time. */
function clockAt({ rows, colours = null }, at) {
  const kept = `${rows.length} ${at}`;
  if (CLOCKS.has(kept)) return CLOCKS.get(kept);
  const faces = rows.map((row) => row.replace(/^(\.*k+)(.*?)(k+\.*)$/, (_, edge, face, far) => `${edge}${face.replace(/k/g, 'w')}${far}`).split(''));
  const y0 = Math.floor((rows.length - 1) / 2), x0 = Math.floor((rows[0].length - 1) / 2), long = y0 - 2;
  for (const [turn, far] of [[(at % 60) / 60, long], [at / 720, long - 0.6]]) {
    for (let r = 0; r <= far; r += 0.2) faces[Math.round(y0 - r * Math.cos(turn * 2 * Math.PI))][Math.round(x0 + r * Math.sin(turn * 2 * Math.PI))] = 'k';
  }
  CLOCKS.set(kept, { colours, rows: faces.map((row) => row.join('')) });
  return CLOCKS.get(kept);
}

/** What a thing on a stage is drawn from: the thing's own rows, or the reel's drawing of that name, the library's or an icon's; and a calendar with a date for its label shows that day, and a clock with a time for its label that time. */
const thingDrawing = (th, drawn) => {
  if (Array.isArray(th.rows)) return { rows: th.rows, colours: th.colours ?? null };
  const day = th.is === 'calendar' && !th.flip && !Object.hasOwn(drawn ?? {}, 'calendar') ? dayNamed(th.label) : null;
  if (day) return calendarAt(day);
  const at = th.is === 'clock' && !th.flip && !Object.hasOwn(drawn ?? {}, 'clock') ? timeNamed(th.label) : null;
  return at === null ? drawingFor(th, drawn) : clockAt(THINGS.clock, at);
};
const MOVE_KEYS = ['do', 'cue', 'at', 'who', 'what', 'from', 'to', 'on', 'count', 'with', 'text', 'before', 'after', 'again', 'wears', 'label'];

/**
 * Everything wrong with a stage picture, as messages for whoever wrote it, beyond its being an
 * object: [] when it can be played. `looks` checks a person's skin and hair (pictures.js), and
 * `drawn` is the reel's own drawings by name, which a thing may be and a move may send.
 */
function stageProblems(p, looks = () => [], drawn = {}) {
  const own = Object.keys(thingsOf(drawn)), places = Object.keys(drawn).filter((name) => isPlaceDrawing(drawn[name]));
  const problems = [];
  if (!isPlaceName(p.place, drawn)) problems.push(`picture.place must be one of: ${Object.keys(PLACES).join(', ')}${places.length ? `, or one of this reel's own places (${places.join(', ')})` : ''}`);
  if (!Array.isArray(p.things) || p.things.length < 1 || p.things.length > STAGE_MAX.things) {
    return [...problems, `picture.things must be a list of 1 to ${STAGE_MAX.things} things, such as [{ "id": "bank", "is": "bank", "spot": "left" }]`];
  }
  const ids = new Set(), taken = new Map();
  p.things.forEach((th, i) => {
    const where = `picture.things[${i}]`;
    if (!isPlain(th)) { problems.push(`${where} must be an object such as { "id": "bank", "is": "bank", "spot": "left" }`); return; }
    for (const key of Object.keys(th)) if (!THING_KEYS.includes(key)) problems.push(`${where}: a thing takes ${THING_KEYS.join(', ')}, not ${key}`);
    if (!isText(th.id)) problems.push(`${where} needs an id of its own, a short name the moves can use`);
    else if (ids.has(th.id)) problems.push(`${where}: "${th.id}" is the id of another thing too; give each thing an id of its own, for the moves to name it by`);
    ids.add(th.id);
    if (th.rows !== undefined || th.colours !== undefined) {
      problems.push(...ownProblems(th, where));
    } else if (isPlaceName(th.is, drawn) && !isThingName(th.is, drawn)) problems.push(`${where}: "${th.is}" is a place, not a thing to stand on a stage: make it the stage's place`);
    else if (!isThingName(th.is, drawn)) {
      const near = nearestThing(th.is, drawn);
      problems.push(`${where}: "${th.is.slice(0, 60)}" is not something the stage can draw${near ? ` (did you mean "${near}"?)` : ''}; it can draw ${CAST.join(', ')}, the people and things in the library, and the icons${own.length ? `, and this reel's own drawings (${own.join(', ')})` : ''}`);
    }
    if (!Object.hasOwn(SPOTS, th.spot)) { problems.push(`${where}.spot must be one of: ${SPOT_NAMES.join(', ')}`); return; }
    if (th.up !== undefined && typeof th.up !== 'boolean') problems.push(`${where}.up must be true or false`);
    if (th.flip !== undefined && typeof th.flip !== 'boolean') problems.push(`${where}.flip must be true or false`);
    if (th.rows !== undefined && th.is !== undefined) problems.push(`${where}: a thing is one from the library ("is") or drawn by the reel ("rows"), not both`);
    if (th.wears !== undefined && (!Object.hasOwn(PEOPLE, th.is) || !Object.hasOwn(WEARS, th.wears))) problems.push(`${where}.wears: only a person wears anything, and it is one of: ${Object.keys(WEARS).join(', ')}`);
    if (th.stain !== undefined && (!Object.hasOwn(STAINS, th.stain) || CAST.includes(th.is))) problems.push(`${where}.stain must be one of: ${Object.keys(STAINS).join(', ')}`);
    if (th.size !== undefined && !Object.hasOwn(SIZES, th.size)) problems.push(`${where}.size must be one of: ${Object.keys(SIZES).join(', ')}`);
    if (th.label !== undefined && (!isText(th.label) || words(th.label) > STAGE_MAX.label)) problems.push(`${where}.label must be ${STAGE_MAX.label} words at most`);
    problems.push(...looks(th, where));
    // two things in one spot stand on each other
    const key = `${th.up ? 'air' : 'ground'} ${th.spot}`;
    if (taken.has(key)) problems.push(`${where}: "${th.id}" stands where "${taken.get(key).id}" does; give it a spot of its own`);
    else taken.set(key, th);
  });
  for (const [a, b] of crowded([...taken.values()], drawn, p.moves)) {
    const aw = thingWidth(a, drawn), bw = thingWidth(b, drawn);
    problems.push(`picture.things: "${a.id}" and "${b.id}" are too wide to stand ${SPOTS[b.spot] - SPOTS[a.spot] === SPOT_WIDTH ? 'side by side' : 'so close'}; leave a spot between them${aw > SPOT_WIDTH || bw > SPOT_WIDTH ? ', as a wide thing such as a house or a bus needs' : ''}`);
  }
  if (!Array.isArray(p.moves) || p.moves.length < 1 || p.moves.length > STAGE_MAX.moves) {
    return [...problems, `picture.moves must be a list of 1 to ${STAGE_MAX.moves} moves, so the picture shows something happening`];
  }
  p.moves.forEach((m, i) => {
    const where = `picture.moves[${i}]`;
    if (!isPlain(m)) { problems.push(`${where} must be an object such as { "do": "send", "what": "letter", "from": "bank", "to": "home" }`); return; }
    const spec = MOVES[m.do];
    if (!spec) { problems.push(`${where}.do must be one of: ${Object.keys(MOVES).join(', ')}`); return; }
    for (const key of Object.keys(m)) if (!MOVE_KEYS.includes(key)) problems.push(`${where}: a move takes ${MOVE_KEYS.join(', ')}, not ${key}`);
    for (const key of spec.needs) if (m[key] === undefined) problems.push(`${where}: ${/^[aeiou]/.test(m.do) ? 'an' : 'a'} ${m.do} needs "${key}"`);
    for (const key of ['who', 'from', 'on']) if (m[key] !== undefined && !ids.has(m[key])) problems.push(`${where}.${key} must be the id of one of the things (${[...ids].join(', ')})`);
    if (m.to !== undefined) {
      if (m.do === 'walk') { if (!Object.hasOwn(SPOTS, m.to)) problems.push(`${where}.to must be a spot: ${SPOT_NAMES.join(', ')}`); }
      else if (m.do === 'meter') { if (typeof m.to !== 'number' || m.to < 0 || m.to > 1) problems.push(`${where}.to must be a number from 0 to 1`); }
      else if (m.do === 'count') { if (typeof m.to !== 'number' || !Number.isFinite(m.to) || m.to < 0 || m.to > 1e9) problems.push(`${where}.to must be a number`); }
      else if (!ids.has(m.to)) problems.push(`${where}.to must be the id of one of the things (${[...ids].join(', ')})`);
    }
    if (m.from !== undefined && m.from === m.to) problems.push(`${where}: a ${m.do} goes from one thing to another, not to itself`);
    if (m.do === 'cheer' && m.who === undefined && !p.things.some((th) => isPlain(th) && isSomeone(th))) problems.push(`${where}: a cheer with no "who" is everyone on the stage cheering, and nobody is on it: name the thing that cheers, or put people on the stage`);
    if (m.do === 'crash' && m.who !== undefined && m.who === m.to) problems.push(`${where}: a crash is one thing running into another, not into itself`);
    if (m.do === 'fight' && m.who !== undefined && m.who === m.to) problems.push(`${where}: a fight is between two things, not a thing and itself`);
    if (m.do === 'orbit' && m.who !== undefined && m.who === m.to) problems.push(`${where}: an orbit is one thing going round another, not round itself`);
    for (const key of ['wears', 'label']) if (m[key] !== undefined && m.do !== 'change') problems.push(`${where}.${key}: only a change takes ${key}, for what the thing turns into`);
    if (m.do === 'put' && m.what !== undefined && m.what === m.on) problems.push(`${where}: a thing is put on another, not on itself`);
    if (m.do === 'change') problems.push(...changeProblems(m, where, drawn));
    else if ((m.do === 'put' && ids.has(m.what)) || (m.do === 'join' && Object.hasOwn(LINES, m.what))) { /* a thing on the stage, or what joins two */ }
    else if (m.do === 'eat' && ids.has(m.what)) {
      if (m.what === m.who) problems.push(`${where}: "${m.who}" cannot eat itself; "what" is what it eats`);
      else if (p.things.some((th) => isPlain(th) && th.id === m.what && isSomeone(th))) problems.push(`${where}: "${m.what}" is somebody, and nobody is eaten; "what" is food, or an animal's prey`);
    } else if (m.what !== undefined && !(m.do === 'fall' && weatherOf(m.what)) && !(m.do === 'pour' && liquidOf(m.what)) && (typeof m.what !== 'string' || !drawingOf(m.what, drawn) || Object.hasOwn(PEOPLE, m.what))) problems.push(`${where}.what must be a thing in the library or an icon, such as letter or money${own.length ? `, or one of this reel's own drawings (${own.join(', ')})` : ''}`);
    if (m.with !== undefined && !MARKS.includes(m.with)) problems.push(`${where}.with must be one of: ${MARKS.join(', ')}`);
    if (m.count !== undefined && (!Number.isInteger(m.count) || m.count < 1 || m.count > STAGE_MAX.coins)) problems.push(`${where}.count must be a whole number from 1 to ${STAGE_MAX.coins}`);
    if (m.text !== undefined && (!isText(m.text) || words(m.text) > STAGE_MAX.say)) problems.push(`${where}.text must be ${STAGE_MAX.say} words at most`);
    for (const key of ['before', 'after']) if (m[key] !== undefined && (typeof m[key] !== 'string' || [...m[key]].length > 8)) problems.push(`${where}.${key} must be a few letters, such as "£" or " days"`);
    if (m.cue !== undefined && !isText(m.cue)) problems.push(`${where}.cue must be the words the narrator says as it happens`);
    if (m.at !== undefined && (typeof m.at !== 'number' || !Number.isFinite(m.at) || m.at < 0)) problems.push(`${where}.at must be a number of seconds`);
    if (m.again !== undefined && typeof m.again !== 'boolean') problems.push(`${where}.again must be true or false`);
  });
  problems.push(...walkProblems(p.moves, taken));
  return problems;
}

/** What is wrong with what a change turns its thing into: a person (dressed as `wears` says), or a thing as a stage's things are, and the label it has from then on. */
function changeProblems(m, where, drawn) {
  const problems = [], own = Object.keys(thingsOf(drawn)), person = Object.hasOwn(PEOPLE, m.what);
  if (m.what !== undefined && !person && (typeof m.what !== 'string' || !drawingOf(m.what, drawn))) problems.push(`${where}.what must be what it turns into: a person, a thing in the library or an icon${own.length ? `, or one of this reel's own drawings (${own.join(', ')})` : ''}`);
  if (m.wears !== undefined && (!person || !Object.hasOwn(WEARS, m.wears))) problems.push(`${where}.wears: only a person wears anything, and it is one of: ${Object.keys(WEARS).join(', ')}`);
  if (m.label !== undefined && (!isText(m.label) || words(m.label) > STAGE_MAX.label)) problems.push(`${where}.label must be ${STAGE_MAX.label} words at most`);
  return problems;
}

/**
 * Walks that end where another thing stands, so the two are drawn on top of each other and
 * their labels run together. `taken` is where each thing starts ("ground left" to the thing);
 * the moves are taken in order, a walk moving its thing and a leave freeing its spot.
 */
function walkProblems(moves, taken) {
  const at = new Map([...taken].map(([key, th]) => [th.id, key])), problems = [];
  moves.forEach((m, i) => {
    if (!isPlain(m)) return;
    const from = at.get(m.who);
    at.delete(leftBy(m));
    if (m.do !== 'walk' || !from || !Object.hasOwn(SPOTS, m.to)) return;
    const to = `${from.split(' ')[0]} ${m.to}`, there = [...at].find(([id, key]) => key === to && id !== m.who)?.[0];
    if (there) problems.push(`picture.moves[${i}]: "${m.who}" walks to ${m.to}, where "${there}" stands; walk it to a free spot, or have "${there}" leave first`);
    else at.set(m.who, to);
  });
  return problems;
}

/** What is wrong with a drawing a reel brings (a thing's own, or one of its named drawings): its rows and their letters, `max` at most. */
function ownProblems(th, where, max = OWN_MAX) {
  const rows = th.rows, own = isPlain(th.colours) ? Object.keys(th.colours) : [];
  if (!Array.isArray(rows) || !rows.length || rows.length > max.rows || !rows.every((r) => typeof r === 'string' && r.length > 0 && r.length <= max.cols)) {
    return [`${where}.rows must be 1 to ${max.rows} rows of 1 to ${max.cols} letters, such as ["..kk..", ".kyyk."]`];
  }
  const problems = [];
  if (new Set(rows.map((r) => r.length)).size > 1) problems.push(`${where}.rows must all be the same length, or the drawing breaks where one is not`);
  if (th.colours !== undefined && !(isPlain(th.colours) && Object.entries(th.colours).every(([k, c]) => [...k].length === 1 && k !== '.' && typeof c === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c)))) {
    problems.push(`${where}.colours must be letters and the colours they stand for, such as { "h": "#6b3e2e" }`);
  }
  const odd = rows.join('').split('').find((ch) => ch !== '.' && !Object.hasOwn(PALETTE, ch) && !own.includes(ch));
  if (odd) problems.push(`${where}.rows uses "${odd}", which is not a palette letter: add it to colours`);
  return problems;
}

/**
 * Everything wrong with a reel's own named drawings (its "drawings": { name: { rows, colours } }),
 * as messages for whoever wrote it: [] when every one can be drawn. A reel brings a drawing
 * for a thing the library does not have, once, and names it wherever a scene needs it.
 */
function drawingsProblems(drawn) {
  if (!isPlain(drawn)) return ['drawings must be drawings by name, such as { "bee": { "rows": ["..kk..", ".kyyk."] } }'];
  const names = Object.keys(drawn), problems = [], places = names.filter((name) => isPlaceDrawing(drawn[name]));
  if (names.length > DRAWN_MAX.count) problems.push(`drawings: a reel carries ${DRAWN_MAX.count} drawings at most, and this has ${names.length}`);
  if (places.length > DRAWN_MAX.places) problems.push(`drawings: a reel carries ${DRAWN_MAX.places} places at most, and this has ${places.length} (${places.join(', ')})`);
  for (const name of names) {
    const where = `drawings.${name}`, d = drawn[name];
    if (!DRAWN_NAME.test(name)) problems.push(`drawings: "${name}" cannot be a drawing's name; use small letters, numbers and dashes, such as "honey-jar"`);
    else if (CAST.includes(name) || Object.hasOwn(PEOPLE, name)) problems.push(`${where}: ${name} is one of the cast or the people, who are drawn as who they are; give the drawing a name of its own`);
    else if (!isPlain(d)) problems.push(`${where} must be { "rows": [...] }, with "colours" for any letters of its own`);
    else {
      for (const key of Object.keys(d)) if (key !== 'rows' && key !== 'colours') problems.push(`${where}: a drawing takes rows and colours, not ${key}`);
      if (isPlaceDrawing(d)) problems.push(...ownProblems(d, where, PLACE_SIZE), ...(d.rows.some((r) => r.includes('.')) ? [`${where}: a place is behind everything, so none of it is see-through: give every "." a colour`] : []));
      else problems.push(...ownProblems(d, where, DRAWN_MAX).map((problem) => problem.replace(/(rows must be 1 to \d+ rows of 1 to \d+ letters)/, `$1 (or, for a place, exactly ${PLACE_SIZE.rows} rows of ${PLACE_SIZE.cols})`)));
    }
  }
  return problems;
}

/** When each move starts: its own `at`, or one after another when nobody has said. */
function moveTimes(moves) {
  let last = FIRST - EVERY;
  return moves.map((m) => {
    last = typeof m.at === 'number' ? m.at : Math.round((last + EVERY) * 100) / 100;
    return last;
  });
}

/**
 * A reel's pictures, with what one stage left on something, or joined, already so when the next opens on it: whoever is in bed
 * is in bed still, and does not jump into it again at the start of every scene. Only a stage's first moves are asked, before
 * anything else happens in it (a cloth is put on afresh once water is poured), and only where something else moves after them.
 */
function stillSo(pictures) {
  return pictures.map((p, i) => {
    const was = pictures[i - 1];
    if (p?.type !== 'stage' || was?.type !== 'stage') return p;
    // the same thing in both: by what it is, and by its label too where that alone would not tell (somebody, or one of two cars)
    const kind = (stage, id) => {
      const th = stage.things.find((one) => one.id === id), alike = th && (isSomeone(th) || stage.things.filter((one) => one.is === th.is).length > 1);
      return th ? `${th.is} ${alike ? th.label ?? '' : ''}` : `${id} `;
    };
    const said = (stage, m) => (m.do === 'put' ? `put ${kind(stage, m.what)} on ${kind(stage, m.on)}` : m.do === 'join' ? `join ${[m.from, m.to].map((id) => kind(stage, id)).sort().join(' and ')} with ${m.what ?? ''}` : null);
    const left = new Set(was.moves.filter((m, j) => m.do === 'join' || (m.do === 'put' && !was.moves.some((o, k) => k > j && (o.who === m.what || o.who === m.on || o.what === m.what)))).map((m) => said(was, m)));
    const times = moveTimes(p.moves), other = p.moves.findIndex((m) => !left.has(said(p, m)));
    if (other < 0) return p;
    const so = p.moves.map((m, j) => left.has(said(p, m)) && times[j] <= Math.min(...times.filter((_, k) => !left.has(said(p, p.moves[k])))));
    return so.includes(true) ? { ...p, moves: p.moves.map((m, j) => ({ ...m, at: so[j] ? -2 : times[j] })) } : p;
  });
}

/** What takes a thing off the stage, or makes another of it, so it is not there still when the next scene opens. */
const NOT_LEFT = new Set(['leave', 'launch', 'shrink', 'break', 'burst', 'change']);
/** The ids of the things on stage `p` that stand where stage `was`, before it in the same place, left them. */
function standing(p, was) {
  const back = (i, id) => was.moves.some((m, j) => j > i && BRINGS.has(m.do) && m.who === id);
  const left = was.things.filter((th) => !was.moves.some((m, i) => (NOT_LEFT.has(m.do) && m.who === th.id && !(TAKES.has(m.do) && back(i, th.id))) || (m.do === 'eat' && [th.id, th.is].includes(m.what))))
    .map((th) => ({ ...th, spot: was.moves.findLast((m) => m.do === 'walk' && m.who === th.id)?.to ?? th.spot }));
  const same = (a, b) => a.spot === b.spot && (a.up === true) === (b.up === true) && (a.is === b.is || (isSomeone(a) && isSomeone(b))) && (a.id === b.id || (a.label !== undefined && a.label === b.label));
  return p.things.filter((th) => left.some((one) => same(th, one))).map((th) => th.id);
}

/**
 * A reel's pictures, each stage in another place than the picture before it marked as arriving there, so the place shows itself
 * first (SETTLES), and each in the same place told who and what `stands` there already, so only what is new drops in: whoever
 * was there a moment ago dropping from the sky again, scene after scene, is a lot to follow for nothing said. `opens` is the
 * stage the reel's title is drawn over (openingStage), if it has one.
 */
function arrivals(pictures, opens) {
  const stages = pictures.map((p, i) => (p?.type === 'stage' ? p : i === 0 ? opens : undefined));
  return pictures.map((p, i) => {
    if (p?.type !== 'stage') return p;
    if (stages[i - 1]?.place !== p.place) return { ...p, arrives: true };
    return { ...p, stands: standing(p, stages[i - 1]) };
  });
}

/**
 * A reel's pictures (arrivals), each stage told how far each thing that stands there already `was` stepped back (stepBack) as the
 * scene before it ended, so that a scene opens as the last one closed: a quiet thing snapping to its full colours at the change is
 * something to look at for nothing said. `ends` is how long each scene is seen, in seconds.
 */
function carriedOn(pictures, ends, drawn = {}) {
  const told = [];
  pictures.forEach((p, i) => {
    const before = told[i - 1];
    told.push(p);
    if (!p?.stands?.length || before?.type !== 'stage') return;
    const left = [...layout(ends[i - 1], before, moveTimes(before.moves), drawn).values()], was = {};
    for (const id of p.stands) {
      const { label } = p.things.find((th) => th.id === id), one = left.find((th) => th.id === id) ?? left.find((th) => label !== undefined && th.label === label);
      if (one?.back) was[id] = one.back / BACK.far;
    }
    if (Object.keys(was).length) told[i] = { ...p, was };
  });
  return told;
}

// ---------------------------------------------------------------------------------------
// The places

/** Each place as it is drawn: clear and calm (calm.js), as boxes, and its calm colours row by row. Worked out once a place. */
const placesDrawn = new WeakMap(), ownDrawn = new Map();

/** A place the reel brings (isPlaceDrawing), as a grid of colours. */
function gridOf(d) {
  const letters = [...new Set(d.rows.join(''))], at = Object.fromEntries(letters.map((ch, i) => [ch, i]));
  return { w: PLACE_SIZE.cols, h: PLACE_SIZE.rows, cells: Int32Array.from(d.rows.join(''), (ch) => at[ch]), colours: letters.map((ch) => String(d.colours?.[ch] || PALETTE[ch] || INK)) };
}

/** The colour in the middle of a calm place's, over the `tall` rows above its ground, where things stand. */
function toneOf({ w, cells, colours }, ground, tall) {
  const seen = new Float64Array(colours.length), sum = [0, 0, 0], from = Math.max(0, Math.round(ground - tall)) * w, to = Math.round(ground) * w;
  for (let p = from; p < to; p++) seen[cells[p]]++;
  colours.forEach((c, i) => [1, 3, 5].forEach((at, j) => { sum[j] += (parseInt(c.slice(at, at + 2), 16) * seen[i]) / (to - from); }));
  return `#${sum.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}
/** Place `kind` as it is drawn: { boxes, calm, scale, x, y, tone }, where a cell of its grid is `scale` picture pixels and its first is at x, y, and what steps back in it goes towards `tone`. */
function drawnPlace(px, kind, { moon = true, sun = true, drawn = {} } = {}) {
  const d = Object.hasOwn(drawn, kind) && isPlaceDrawing(drawn[kind]) ? drawn[kind] : null, cache = d ? placesDrawn : ownDrawn, key = d ?? `${kind} ${moon} ${sun}`;
  if (!cache.has(key)) {
    const { scale, x, y } = d ? PLACE_SIZE : { scale: 1, x: 0, y: 0 }, clear = d ? gridOf(d) : px.cells((own) => place(own, kind, { moon, sun }));
    const calm = calmed(clear, { unit: PLACE_SIZE.scale / scale, ground: (GROUND - y) / scale, worn: LEGS });
    cache.set(key, { boxes: boxesOf(clear, calm), calm, scale, x, y, tone: toneOf(calm, (GROUND - y) / scale, 60 / scale) });
  }
  return cache.get(key);
}

/**
 * How a place shows itself when a reel comes to it: clear at first, and then it settles back (calm.js), from when the first
 * thing is on, `after` seconds at the soonest, over `takes` seconds. In the scenes after it in the same place it is calm from the start.
 */
const SETTLES = { after: 0.5, takes: 0.9, steps: 12 };
/** How far place `p` is in is settled at time t: 0 it is clear, 1 it is calm. */
function settled(t, p, things) {
  if (!p.arrives) return 1;
  const on = Math.min(...[...things.values()].map((th) => th.from)), k = clamp01((t - Math.max(SETTLES.after, Number.isFinite(on) ? on : 0)) / SETTLES.takes);
  return Math.round(k * k * (3 - 2 * k) * SETTLES.steps) / SETTLES.steps;
}

/** Draws place `kind` behind the things, `calm` 0 to 1 of the way settled. Given a `strip` ([from, to] across the picture), only what reaches into that is drawn. What is at its foot goes on `under` that by so many rows. */
function drawPlace(px, kind, calm, { strip = [-Infinity, Infinity], under = 0, ...sky }) {
  const { boxes, scale, x: x0, y: y0, calm: { h: foot } } = drawnPlace(px, kind, sky), mixed = new Map();
  for (const [clear, quiet, x, y, w, h] of boxes) {
    const left = x0 + x * scale;
    if (left >= strip[1] || left + w * scale <= strip[0]) continue;
    let colour = quiet;
    if (calm < 1) { const both = clear + quiet; colour = mixed.get(both) ?? between(clear, quiet, calm); mixed.set(both, colour); }
    px.rect(colour, left, y0 + y * scale, w * scale, h * scale + (y + h === foot ? under : 0));
  }
}

/**
 * Draws one of PLACES as clear as it was drawn, for drawnPlace to quieten: nothing in it moves, as what moves is what is looked at.
 * `moon` or `sun` false leaves the sky's own out, for a reel that brings one (SKY).
 */
function place(px, kind, { moon, sun }) {
  const { W, H } = px, t = 0;
  if (kind === 'night') {
    px.sky('#0b1220', '#2f5d8a'); px.stars(t); if (moon) px.moon(284, 24);
    px.hills('#1f3b5e', GROUND + 4, 22, 0, 2);
    // grass in the dark, green so dark clothes and the hills behind stand apart from it
    px.rect('#1f3d2e', 0, GROUND, W, H - GROUND); px.rect('#2d5540', 0, GROUND, W, 2);
    for (let x = 6; x < W; x += 22) px.rect('#2d5540', x + ((x / 22) % 3) * 3, GROUND + 6 + ((x / 22) % 4) * 6, 3, 2);
  } else if (kind === 'sea') {
    px.sky('#4a90c2', '#a8d4ef'); px.clouds(t, 12, 4);
    px.rect('#2a80bc', 0, GROUND - 22, W, 22);
    for (let x = 0; x < W; x += 16) px.rect('#6ab4e0', x + Math.round(Math.sin(t * 2 + x / 20) * 2), GROUND - 18 + ((x / 16) % 3) * 5, 8, 2);
    // the sand, and where the sea runs up it: a band of wet sand and a line of foam that comes and goes
    px.rect('#e8c98a', 0, GROUND, W, H - GROUND); px.rect('#c9a66a', 0, GROUND - 3, W, 5);
    for (let x = 0; x < W; x += 2) {
      const reach = Math.round(1.5 + 1.5 * Math.sin(x / 9 + t * 1.5) + Math.sin(x / 23 - t));
      px.rect('#eef6f9', x, GROUND - 3 - reach, 2, 2);
    }
  } else if (kind === 'home') {
    px.rect('#4d3f63', 0, 0, W, GROUND); px.rect('#3a2f4a', 0, 0, W, 6);
    for (let x = 12; x < W; x += 24) px.rect('#58496f', x, 6, 2, GROUND - 26);
    px.rect('#3a2f4a', 0, GROUND - 20, W, 20); px.rect('#5e4d78', 0, GROUND - 21, W, 2);
    px.window(250, 8, 44, 26, '#8fd3ff'); px.rect('#b9e6ff', 252, 10, 18, 10); px.rect(INK, 271, 8, 2, 26); px.rect(INK, 250, 20, 44, 2);
    // curtains, a sill and a picture on the wall, so it reads as a room somebody lives in
    px.rect('#a33a4a', 240, 6, 8, 34); px.rect('#a33a4a', 296, 6, 8, 34); px.rect('#7a2a38', 240, 6, 64, 2); px.rect('#8a5a34', 246, 34, 52, 3);
    px.rect(INK, 28, 12, 34, 24); px.rect('#e8c98a', 30, 14, 30, 20); px.rect('#3fa34d', 31, 26, 28, 7); px.rect('#8fd3ff', 31, 15, 28, 11); px.circle(GOLD, 50, 20, 3);
    px.rect('#7a4a24', 0, GROUND, W, 3); px.rect('#5a3418', 0, GROUND + 3, W, H - GROUND - 3);
    for (let x = 0; x < W; x += 40) px.rect('#4a2a12', x, GROUND + 3, 1, H - GROUND - 3);
  } else if (kind === 'street') {
    px.sky('#4a90c2', '#a8d4ef'); px.clouds(t, 10, 4);
    // houses two storeys tall, taller than the people in front, each with a door onto the pavement
    const foot = GROUND - 22;
    for (const [x, w, top, c] of [[0, 70, 24, '#c49a86'], [70, 60, 10, '#d1ad8c'], [130, 76, 28, '#bf9282'], [206, 62, 14, '#cda489'], [268, 52, 22, '#c49a86']]) {
      px.rect('#6b5a55', x, top - 1, w, foot - top + 1); px.rect(c, x + 1, top, w - 2, foot - top);
      px.rect('#8a6f66', x, top - 3, w, 3);
      // the windows upstairs, kept above where a label up high is written
      for (const wy of top <= 12 ? [18, 38] : [38]) for (let wx = x + 9; wx < x + w - 12; wx += 18) { px.rect('#6b5a55', wx - 1, wy - 1, 10, 14); px.rect('#cfe6f2', wx, wy, 8, 12); }
      const door = x + Math.round(w / 2) - 7;
      px.rect('#6b5a55', door - 1, foot - 29, 16, 29); px.rect('#5a3418', door, foot - 28, 14, 28); px.rect(GOLD, door + 10, foot - 15, 2, 2);
      for (const wx of [x + 6, x + w - 18]) if (wx + 12 < door || wx > door + 15) { px.rect('#6b5a55', wx - 1, foot - 25, 14, 14); px.rect('#cfe6f2', wx, foot - 24, 12, 12); }
    }
    // the pavement, from the houses to the kerb, where people stand; the road beyond it
    px.rect('#a9a9a9', 0, foot, W, GROUND + 16 - foot); px.rect('#c4c4c4', 0, foot, W, 2);
    for (let x = 20; x < W; x += 40) px.rect('#999999', x, foot + 2, 1, GROUND + 14 - foot);
    px.rect('#8a8a8a', 0, GROUND + 16, W, 3); px.rect('#4a4a52', 0, GROUND + 19, W, H - GROUND - 19);
    for (let x = 8; x < W; x += 40) px.rect(LIGHT, x, H - 7, 20, 2);
  } else if (kind === 'office') {
    px.rect('#c9d3dc', 0, 0, W, GROUND); px.rect('#b4c0cb', 0, GROUND - 22, W, 22); px.rect('#9fadba', 0, GROUND - 23, W, 1);
    // a long window over the town, high on the wall
    px.rect(INK, 20, 8, 280, 46); px.rect('#8fd3ff', 21, 9, 278, 44);
    for (const [x, w, h] of [[24, 30, 26], [58, 22, 36], [84, 40, 20], [128, 26, 32], [158, 34, 24], [196, 24, 38], [224, 40, 22], [268, 28, 30]]) {
      px.rect('#6f87a3', x, 53 - h, w, h);
      for (let wy = 56 - h; wy < 50; wy += 6) for (let wx = x + 3; wx < x + w - 3; wx += 6) px.rect('#cfe6f2', wx, wy, 3, 3);
    }
    for (const x of [94, 160, 226]) px.rect(INK, x, 8, 2, 46);
    px.rect('#5d6f86', 0, GROUND, W, H - GROUND); px.rect('#4f5f74', 0, GROUND, W, 2);
  } else if (kind === 'surgery') {
    px.rect('#d7eee6', 0, 0, W, GROUND); px.rect('#bfe0d4', 0, GROUND - 26, W, 26); px.rect('#9fcbbb', 0, GROUND - 27, W, 1);
    // the first aid sign on the right of the wall, clear of anything up high in the middle: white on green, as a red cross on
    // white is the Red Cross's own, by law, and means nobody may attack whoever bears it
    px.rect(INK, 252, 12, 24, 24); px.rect('#2f9a4a', 253, 13, 22, 22); px.rect(LIGHT, 261, 16, 6, 16); px.rect(LIGHT, 256, 21, 16, 6);
    px.rect(INK, 22, 12, 46, 30); px.rect('#c8925a', 23, 13, 44, 28);
    for (const [x, y, c] of [[27, 16, LIGHT], [44, 17, '#ffe08a'], [30, 28, '#8fd3ff'], [48, 29, LIGHT]]) px.rect(c, x, y, 13, 9);
    px.rect('#e9ecef', 0, GROUND, W, H - GROUND); px.rect('#c9ced6', 0, GROUND, W, 2);
    for (let x = 0; x < W; x += 20) px.rect('#d5dae0', x, GROUND + 2, 1, H - GROUND - 2);
  } else if (kind === 'shop') {
    px.rect('#f1e2c6', 0, 0, W, GROUND);
    for (const x of [6, 310]) px.rect('#6a4426', x, 10, 4, GROUND - 30);
    for (const y of [16, 44]) {
      px.rect('#8a5a34', 6, y + 18, W - 12, 4); px.rect(INK, 6, y + 22, W - 12, 1);
      for (let x = 12, n = 0; x < W - 22; n++) {
        const c = ['#d63a3a', '#3fa34d', '#1f4e9c', '#ffcc4d', '#ff8c2a', '#8e5bd6'][(n * 5 + y) % 6], kind = (n * 7 + y / 4) % 3;
        if (kind === 0) {   // a tin, its label round its middle
          px.rect(INK, x, y + 8, 12, 10); px.rect(c, x + 1, y + 9, 10, 9); px.rect(LIGHT, x + 1, y + 12, 10, 3); x += 14;
        } else if (kind === 1) {   // a box, a panel on its front
          px.rect(INK, x, y + 2, 12, 16); px.rect(c, x + 1, y + 3, 10, 15); px.rect(LIGHT, x + 3, y + 6, 6, 6); x += 14;
        } else {   // a bottle, its neck and cap
          px.rect(INK, x + 2, y + 2, 4, 5); px.rect(c, x + 3, y + 3, 2, 3); px.rect(INK, x, y + 6, 8, 12); px.rect(c, x + 1, y + 7, 6, 11); px.rect(LIGHT, x + 2, y + 9, 2, 5); x += 10;
        }
      }
      for (let x = 20; x < W - 20; x += 36) px.rect(LIGHT, x, y + 19, 6, 2);   // price tags on the shelf's edge
    }
    px.rect('#e3cfa8', 0, GROUND - 20, W, 20); px.rect('#cdb68a', 0, GROUND - 21, W, 1);
    for (let x = 0; x < W; x += 16) for (let y = GROUND; y < H; y += 16) px.rect((x + y - GROUND) / 16 % 2 ? '#dde1e8' : '#f4f4ee', x, y, 16, 16);
  } else if (kind === 'school') {
    px.rect('#efe3c4', 0, 0, W, GROUND); px.rect('#d8c49a', 0, GROUND - 22, W, 22); px.rect('#bba57a', 0, GROUND - 23, W, 1);
    px.rect('#7a4a24', 70, 8, 180, 50); px.rect('#24533a', 74, 12, 172, 42);
    for (const [x, y, w] of [[84, 18, 40], [84, 26, 64], [84, 34, 30], [170, 20, 52], [176, 30, 36], [168, 40, 44]]) px.rect('#cfe3d6', x, y, w, 2);
    px.rect('#7a4a24', 64, 58, 192, 4);
    px.rect('#a36a3a', 0, GROUND, W, H - GROUND); px.rect('#8a5a34', 0, GROUND, W, 2);
    // floorboards, their ends staggered, so it reads as a floor and not a panelled wall
    for (let x = 0; x < W; x += 32) { px.rect('#8a5a34', x, GROUND + 2, 1, H - GROUND - 2); px.rect('#8a5a34', x, GROUND + 16 + ((x / 32) % 3) * 6, 32, 1); }
  } else if (kind === 'kitchen') {
    const top = GROUND - 38;   // the worktop, at a grown-up's hip
    px.rect('#f1ead8', 0, 0, W, GROUND);
    for (let y = 40; y < top - 1; y += 8) for (let x = (y / 8) % 2 ? 0 : 4; x < W; x += 8) px.rect('#e2d9c2', x, y, 7, Math.min(7, top - 1 - y));
    for (let x = 8; x < W - 8; x += 52) { px.rect(INK, x, 6, 46, 28); px.rect('#7fb3a0', x + 1, 7, 44, 26); px.rect('#6a9a88', x + 22, 7, 2, 26); px.rect(INK, x + 18, 18, 2, 4); px.rect(INK, x + 26, 18, 2, 4); }
    px.rect(INK, 0, top - 1, W, 1); px.rect('#c9ced6', 0, top, W, 4); px.rect('#9aa3ad', 0, top + 4, W, 1);
    px.rect('#7fb3a0', 0, top + 5, W, GROUND - top - 5); px.rect('#5e8f7d', 0, GROUND - 5, W, 5);
    for (let x = 0; x < W; x += 40) { px.rect(INK, x, top + 5, 1, GROUND - top - 10); px.rect(INK, x + 15, top + 10, 10, 2); }
    px.rect('#d8cfb8', 0, GROUND, W, H - GROUND);
    for (let x = 0; x < W; x += 16) for (let y = GROUND; y < H; y += 16) if ((x + y - GROUND) / 16 % 2) px.rect('#cbc1a6', x, y, 16, 16);
  } else if (kind === 'bedroom') {
    px.rect('#3c4a7a', 0, 0, W, GROUND); px.rect('#34406b', 0, GROUND - 20, W, 20);
    px.window(36, 10, 60, 46, '#13203a'); if (moon) { px.circle('#fdf6e3', 76, 26, 7); px.circle('#13203a', 79, 24, 6); }
    for (const [x, y] of [[46, 18], [58, 40], [88, 46], [50, 32]]) px.rect(LIGHT, x, y, 1, 1);
    px.rect(INK, 65, 10, 2, 46); px.rect(INK, 36, 32, 60, 2);
    px.rect(INK, 230, 12, 40, 30); px.rect('#ffcc4d', 231, 13, 38, 28); px.rect('#3fa34d', 236, 28, 28, 10); px.circle('#d63a3a', 250, 22, 4);
    px.rect('#5a3a6a', 0, GROUND, W, H - GROUND); px.rect('#7a4a8a', 60, GROUND + 6, 200, H - GROUND - 12);
    for (let x = 64; x < 256; x += 8) px.rect('#9a6aaa', x, H - 10, 4, 2);
  } else if (kind === 'cafe') {
    px.rect('#f3e6cf', 0, 0, W, GROUND);
    for (let x = 0; x < W; x += 20) { px.rect(x % 40 ? '#d63a3a' : LIGHT, x, 0, 20, 14); }
    px.rect(INK, 0, 14, W, 1);
    for (let x = 0; x < W; x += 20) px.rect(x % 40 ? '#d63a3a' : LIGHT, x + 4, 15, 12, 4);
    px.rect(INK, 200, 26, 96, 50); px.rect('#24333a', 201, 27, 94, 48);
    for (const [y, w] of [[34, 60], [44, 48], [54, 70], [64, 40]]) { px.rect('#e8e2d0', 208, y, w, 2); px.rect(GOLD, 284, y, 6, 2); }
    px.rect(INK, 20, 30, 40, 40); px.rect('#8fd3ff', 21, 31, 38, 38); px.rect(INK, 39, 30, 2, 40); px.rect(INK, 20, 49, 40, 2);
    px.rect('#8a5a34', 0, GROUND - 36, W, 36); px.rect('#a36a3a', 0, GROUND - 38, W, 3); px.rect(INK, 0, GROUND - 39, W, 1);
    for (let x = 12; x < W; x += 32) px.rect('#7a4c2a', x, GROUND - 32, 20, 26);
    px.rect('#b5654a', 0, GROUND, W, H - GROUND); px.rect(INK, 0, GROUND, W, 1);
    for (let x = 0; x < W; x += 20) px.rect('#9c5340', x, GROUND + 1, 1, H - GROUND - 1);
    for (let y = GROUND + 12; y < H; y += 12) px.rect('#9c5340', 0, y, W, 1);
  } else if (kind === 'park') {
    px.sky('#4a90c2', '#a8d4ef'); px.clouds(t, 12, 4);
    px.hills('#5ab45a', GROUND - 18, 14, 0, 3);
    for (const [x, r] of [[24, 18], [92, 14], [228, 20], [318, 15]]) { px.rect('#6a4a24', x - 2, GROUND - 40, 5, 26); px.circle(INK, x, GROUND - 46, r + 1); px.circle('#2a7a35', x, GROUND - 46, r); px.circle('#3fa34d', x - 3, GROUND - 49, r - 5); }
    px.rect('#3fa34d', 0, GROUND - 14, W, 14);
    px.rect(INK, 140, GROUND - 26, 44, 3); px.rect('#a36a3a', 141, GROUND - 25, 42, 1); px.rect(INK, 140, GROUND - 20, 44, 3); px.rect(INK, 143, GROUND - 17, 2, 6); px.rect(INK, 179, GROUND - 17, 2, 6);
    px.rect('#d8c49a', 0, GROUND, W, H - GROUND); px.rect('#c4ad7e', 0, GROUND, W, 2);
    px.rect('#2a7a35', 0, GROUND + 20, W, H - GROUND - 20);
  } else if (kind === 'festival') {
    px.sky('#2a2a5a', '#e0785a'); px.stars(t);
    // the main stage far off, its lights swinging
    px.rect(INK, 118, 52, 84, 46); px.rect('#2b2b33', 120, 54, 80, 42); px.rect('#13203a', 126, 62, 68, 34);
    // its deck and the scaffold under it, down to the field, so it stands on the ground and does not hang in the sky
    px.rect(INK, 112, 96, 96, 6); px.rect('#2b2b33', 114, 97, 92, 4);
    for (const x of [124, 188]) {
      px.rect(INK, x, 102, 8, GROUND - 118); px.rect('#4a4a58', x + 1, 102, 6, GROUND - 118);
      for (let y = 102; y < GROUND - 22; y += 8) { px.line(INK, x + 1, y, x + 6, y + 7); px.line(INK, x + 6, y, x + 1, y + 7); }
    }
    for (let i = 0; i < 3; i++) { const sx = 136 + i * 24, sw = Math.round(Math.sin(t * 1.6 + i) * 10); px.line(['#ffcc4d', '#55d6be', '#ff7eb6'][i], sx, 62, sx + sw, 94); }
    for (const [x, c] of [[20, '#d63a3a'], [60, '#8e5bd6'], [250, '#ffcc4d'], [290, '#3fa34d']]) {
      px.rect(INK, x - 14, GROUND - 30, 28, 1);
      for (let k = 0; k < 14; k++) px.rect(c, x - k, GROUND - 30 + k, 2 * k + 1, 1);
    }
    px.line(INK, 0, 36, W, 44);
    for (let x = 8; x < W; x += 18) { const y = 36 + Math.round(x * 8 / W); px.rect(['#d63a3a', '#ffcc4d', '#1f4e9c', '#3fa34d'][(x / 18 | 0) % 4], x, y + 1, 7, 5); }
    px.rect('#3a7a35', 0, GROUND - 16, W, 16); px.rect('#2a5a28', 0, GROUND, W, H - GROUND); px.rect('#4a8a40', 0, GROUND, W, 2);
  } else if (kind === 'station') {
    px.sky('#7a9ab8', '#c8d8e6');
    px.rect(INK, 0, 26, W, 3); px.rect('#24476b', 0, 22, W, 4);
    for (let x = 20; x < W; x += 70) px.rect('#24476b', x, 26, 4, GROUND - 26);
    px.rect(INK, 159, 29, 2, 6);   // the rod the clock hangs from
    px.circle(INK, 160, 46, 11); px.circle(LIGHT, 160, 46, 10); px.rect(INK, 159, 39, 2, 8); px.rect(INK, 159, 45, 6, 2); px.rect(INK, 159, 34, 2, 2);
    // the track at the back, then the platform's edge and its yellow line, and the platform people stand on, well back from it
    px.rect('#6a6458', 0, GROUND - 22, W, 12);
    for (let x = 0; x < W; x += 12) px.rect('#5a5448', x, GROUND - 17, 6, 3);
    px.rect('#8a8478', 0, GROUND - 19, W, 1); px.rect('#8a8478', 0, GROUND - 13, W, 1);
    px.rect(INK, 0, GROUND - 10, W, 1); px.rect('#e8e2d0', 0, GROUND - 9, W, 2); px.rect('#f2e12b', 0, GROUND - 7, W, 2);
    px.rect('#c8c2b0', 0, GROUND - 5, W, H - GROUND + 5);
    for (let x = 0; x < W; x += 24) px.rect('#b4ae9c', x, GROUND + 2, 1, H - GROUND - 2);
    px.rect('#b4ae9c', 0, GROUND + 16, W, 1);
  } else if (kind === 'plain') {
    px.rect(NAVY, 0, 0, W, H);
    for (let y = 4; y < H; y += 8) for (let x = 4; x < W; x += 8) px.rect('#1a2b47', x, y, 1, 1);
    // a floor a little lighter than the wall, its edge plain, so feet are seen to stand on something
    px.rect('#1d2c4a', 0, GROUND, W, H - GROUND); px.rect('#3a5f8f', 0, GROUND, W, 2);
  } else {
    px.sky('#4a90c2', '#a8d4ef'); px.clouds(t, 12, 4); if (sun) { px.circle(GOLD, 284, 26, 11); px.circle('#ffe08a', 282, 24, 5); }
    px.hills('#3fa34d', GROUND + 4, 18, 0, 3);
    px.rect('#2a7a35', 0, GROUND, W, H - GROUND); px.rect('#4cb55a', 0, GROUND, W, 2);
  }
}

// ---------------------------------------------------------------------------------------
// The cast

/** Reelie, the film reel who presents, standing with feet on `feet`. The same Reelie as the showreel's. */
function reelie(px, cx, feet, r, t, talking) {
  const cy = Math.round(feet - r - 1), step = 0;   // standing still
  for (const side of [-1, 1]) {
    const fx = Math.round(r * 0.45);
    px.rect(INK, cx + side * fx - 4, cy + r - 4 - step, 8, 6);
    px.rect('#46566e', cx + side * fx - 3, cy + r - 3 - step, 6, 3);
  }
  px.circle(INK, cx, cy, r);
  px.circle('#8094ab', cx, cy, r - 1);
  px.circle('#cfdbe7', cx - 1, cy - 1, r - 2);
  px.circle('#aebfd1', cx, cy, r - 3);
  for (let k = 0; k < 5; k++) {
    const a = t * 1.5 + (k * 2 * Math.PI) / 5 - Math.PI / 2;
    px.circle('#2b3a52', cx + Math.cos(a) * r * 0.67, cy + Math.sin(a) * r * 0.67, Math.max(1, Math.round(r * 0.15)));
  }
  const hub = Math.max(5, Math.round(r * 0.46)), e = Math.max(1, Math.round(hub / 6));
  px.circle(INK, cx, cy, hub + 1);
  px.circle(GOLD, cx, cy, hub);
  px.rect('#ffe08a', cx - Math.round(hub * 0.5), cy - hub + 1, Math.round(hub * 0.6), 1);
  const ex = Math.round(hub * 0.42), ey = Math.round(hub * 0.3), my = cy + Math.round(hub * 0.36), mw = Math.round(hub * 0.3);
  if ((t % 3.7) > 3.56) for (const x of [cx - ex, cx + ex]) px.rect(INK, x - e - Math.floor(e / 2), cy - ey + e, e * 3, e);
  else for (const x of [cx - ex, cx + ex]) px.rect(INK, x - Math.floor(e / 2), cy - ey, e, e * 2);
  if (talking && Math.floor(t * 8) % 2) { px.rect(INK, cx - mw, my - e, mw * 2 + 1, e * 3); px.rect(RED, cx - mw + e, my, mw * 2 + 1 - 2 * e, e); }
  else { px.rect(INK, cx - mw + e, my + e, mw * 2 + 1 - 2 * e, e); px.rect(INK, cx - mw, my, e, e); px.rect(INK, cx + mw, my, e, e); }
}

// ---------------------------------------------------------------------------------------
// Drawing a stage

/** A number from 0 to 1 that is always the same for the same `n`, for things scattered the same way every frame. */
const noise = (n) => { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const clamp01 = (k) => Math.max(0, Math.min(1, k));
const easeOut = (k) => 1 - (1 - k) ** 2;
/** A number for a thing's id, so what happens to it is scattered its own way. */
const seedOf = (id) => [...String(id)].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 9973, 7);

/** How long after the one before it each thing comes on, in seconds, in the picture a reel opens on. */
const ENTERS = 0.8;
/**
 * How the picture a reel opens on goes slowly by, as from a camera moved along: over so many seconds
 * what stands in it goes this far, in picture pixels, or as far as the picture's edge lets it, and the
 * place behind it, further off, `far` as much (all of `alone`, with nothing standing there).
 */
const GLIDE = { takes: 10, things: 36, far: 0.4, alone: 14 };
/**
 * Which way that is: -1 left, 1 right. The place is drawn over itself, so the strip it uncovers at one edge shows
 * that edge again: the way that shows least of a join (a bath's end would show twice), or else the way with the most room.
 */
function glideTo(kind, drawn, room) {
  const rows = Object.hasOwn(PLACES, kind) ? null : (kind?.rows ?? drawn?.[kind]?.rows), strip = 5;
  const join = (seen) => (rows ? rows.filter(seen).length : 0);
  const left = join((r) => r.at(-1) !== r.at(-strip)), right = join((r) => r[0] !== r[strip - 1]);
  return left === right ? (room.left >= room.right ? -1 : 1) : left < right ? -1 : 1;
}
/** How far along that picture is at time t, in picture pixels: its `place`, and the `things` in front. */
function gliding(t, kind, things, drawn) {
  const all = [...things.values()], room = { left: Math.min(...all.map((th) => th.x - th.w / 2)) - 2, right: 318 - Math.max(...all.map((th) => th.x + th.w / 2)) };
  const dir = glideTo(kind, drawn, room), far = all.length ? Math.max(0, Math.min(GLIDE.things, dir < 0 ? room.left : room.right)) : GLIDE.alone / GLIDE.far;
  const gone = dir * far * clamp01(t / GLIDE.takes);
  return { place: Math.round(gone * GLIDE.far), things: Math.round(gone) };
}
/** How long a person's breath takes, in and out, in seconds: slow, as it goes with any subject, a sad one too. */
const BREATH = 2.4;
/** A person's rows as they breathe out: head and shoulders a row lower, over the waist, and their feet where they were. */
function breathedOut(rows) {
  const waist = Math.round(rows.length * 0.55);
  return ['', ...rows.slice(0, waist), ...rows.slice(waist + 1)];
}

/** How long each event takes, in seconds. */
const LASTS = { grow: 1.6, shrink: 1.6, rumble: 0.6, climb: 1.6, crack: 0.5, shatter: 0.9, shake: 0.8, rush: 0.45, hit: 0.3, back: 0.6, tremble: 0.25, turn: 1.35 };
/** A round of a fight: they draw back, rush, clash and spring back, and stand a moment before the next. */
const ROUND = { draw: 0.28, rush: 0.2, clash: 0.24, spring: 0.34, stand: 0.2 };
const ROUND_LASTS = Object.values(ROUND).reduce((a, b) => a + b, 0);
/** A meal: the food comes to the mouth, then a bite every so often, then a moment before the next helping. */
const MEAL = { come: 0.8, first: 1, every: 0.6, bites: 4, rest: 0.8 };
const MEAL_LASTS = MEAL.first + MEAL.every * (MEAL.bites - 1);
/** A pour: the thing is lifted over the other, tips, runs, tips back and goes home. */
const POUR = { lift: 0.7, tip: 0.35, run: 3.4, back: 0.9 };
const RUNS_FROM = POUR.lift + POUR.tip * 0.7, RUNS_TO = POUR.lift + POUR.tip + POUR.run, POUR_LASTS = RUNS_TO + POUR.back;
/**
 * The moment of a move that says what it is, in seconds from its start, which is where it is held
 * while the picture is held still (px.still in kit.js: less motion asked for, or before Play). At the
 * end of its scene a fight may be between two blows, and a meal eaten.
 */
const HELD = { fight: ROUND.draw + ROUND.rush + 0.1, eat: MEAL.first + 0.42, pour: RUNS_FROM + POUR.run * 0.7, launch: LASTS.rumble + LASTS.climb * 0.5, burst: 0.32 };
/** The pixel size of the last thing on the stage once it has shrunk, as what falls has: it stays, small, as an empty place shows nothing for the rest of its line (lastLeft). */
const STAYS = 2;
/** The moves held at their moment, and what takes a thing away from one (heldStill). */
const DEEDS = ['fight', 'change', 'eat', 'pour', 'orbit'], OVER = ['walk', 'leave', 'shrink', 'launch', 'break', 'burst', 'crash', 'cheer'];
/** The moves that end a fight, or an orbit, for the thing that makes them: it does something else with itself from then on. */
const ENDS = { fight: ['walk', 'leave', 'shrink', 'launch', 'break', 'crash', 'fight', 'orbit', 'cheer', 'eat', 'pour'], orbit: ['walk', 'launch', 'break', 'crash', 'fight', 'orbit', 'pour'] };

/** Thing `th`, where a fight, a pour or an orbit has taken it (its pose's `goes`), for what is drawn on it. */
function whereItIs(th) {
  if (th?.pose?.laid) { const w = th.w * th.pose.k, h = th.h * th.pose.k; return { ...th, w, h, top: th.feet - h, cy: th.feet - h / 2 }; }
  const goes = th?.pose?.goes;
  if (!goes) return th;
  const x = th.x + goes.dx, cy = th.cy + goes.dy;
  if (!th.pose.middle) return { ...th, x, cy, top: th.top + goes.dy };
  const w = th.w * th.pose.k, h = th.h * th.pose.k;
  return { ...th, x, cy, w, h, top: cy - h / 2 };
}

/** Whether thing `th` is drawn the other way round: turned to its food, or as its stage has it, or its walk. */
const isFlipped = (th) => th.turned ?? th.flip === true;

/** The player's own vehicles, and everything of its own that goes somewhere front first, its cat and its dog too: each is drawn facing right. */
const DRIVEN = ['car', 'van', 'bus', 'taxi', 'ambulance', 'train', 'plane', 'bike'];
const GOES = new Set([...DRIVEN, 'cat', 'dog']);

/** Whether the reel brings the picture of thing `th` itself, which then faces left, as every animal and vehicle in the bank does. */
const isBrought = (th, drawn) => th.rows !== undefined || Object.hasOwn(drawn ?? {}, th.is);

/**
 * Whether thing `th` is drawn the other way round to face `other`: a picture the reel brings faces
 * left (isBrought), and the player's own (a car, a van) right. Nothing for a person, who faces us.
 */
const turnedTo = (th, other, drawn) => (isSomeone(th) || other.x === th.x ? undefined : isBrought(th, drawn) === other.x > th.x);

/** Whether a drawing is the same on both sides, as what faces us is, or is seen from above: it faces neither left nor right. */
function sameBothSides(rows) {
  const cols = Math.max(...rows.map((r) => r.length));
  let same = 0, all = 0;
  for (const r of rows) for (let i = 0; i < r.length; i++) if (r[i] !== '.' && r[i] !== ' ') { all++; if (r[cols - 1 - i] === r[i]) same++; }
  return same / all > 0.8;
}

/** What goes up on its own fire and smoke, by the words of its name; anything else that lifts off has neither (a cat that jumped had a rocket's flames under it, and so did two ducks, 23 Dec 2026). */
const ON_FIRE = ['rocket', 'rockets', 'missile', 'shuttle', 'spaceship', 'spacecraft', 'starship', 'soyuz', 'capsule', 'lander', 'booster', 'jet', 'firework', 'fireworks'];
/** And what leaves a little smoke behind it as it goes: whatever has an engine, and no bird. */
const HAS_ENGINE = [...ON_FIRE, ...DRIVEN, 'aeroplane', 'airplane', 'airliner', 'aircraft', 'biplane', 'seaplane', 'bomber', 'concorde', 'coach', 'lorry', 'truck', 'submarine'];
/**
 * How thing `th` lifts off: a wide one forward and then up, as a plane does; a tall one straight up on
 * its fire, or springing up and away the way it faces. `dir` is that way: 1 right, -1 left, 0 neither.
 */
function liftOff(th, drawn) {
  const wide = th.w > th.h * 1.3, fire = !wide && calledOneOf(th, ON_FIRE), upright = !wide && (fire || isSomeone(th) || sameBothSides(th.drawing.rows));
  return { wide, fire, dir: upright ? 0 : isBrought(th, drawn) === isFlipped(th) ? 1 : -1, rumble: fire ? LASTS.rumble : 0.2 };
}

/** Whether thing `th` is a person or one of the cast, who cheer when a cheer names nobody. */
const isSomeone = (th) => CAST.includes(th.is) || Object.hasOwn(PEOPLE, th.is);

/**
 * Stage `p` and its moves' times, as it is held still: whoever fights, changes, eats, pours or goes
 * round something and then does something else, or goes, is held at the first of them, as one
 * picture cannot show both. Not where somebody else has taken the place they left.
 */
function heldStill(p) {
  const times = moveTimes(p.moves), after = (i, j) => times[j] > times[i] || (times[j] === times[i] && j > i);
  const taken = (id) => { const th = p.things.find((one) => one.id === id); return !th || p.things.some((o) => o !== th && o.spot === th.spot && (o.up === true) === (th.up === true)) || p.moves.some((m) => m.do === 'walk' && m.who !== id && m.to === th.spot); };
  const keeps = p.moves.map((m, j) => {
    const who = m.who ?? m.on;
    return !OVER.includes(m.do) || who === undefined || taken(who) || !p.moves.some((d, i) => DEEDS.includes(d.do) && after(i, j) && [d.who, d.from, d.to].includes(who));
  });
  // and one that lifts off is held on its way up, unless somebody else has its place
  return { p: { ...p, moves: p.moves.flatMap((m, j) => (keeps[j] ? [m.do === 'launch' && taken(m.who) ? { ...m, over: true } : m] : [])) }, times: times.filter((_, j) => keeps[j]) };
}

/** When whatever move `i` has things `ids` doing is over: the next move (ENDS) in which one of them does something else, or never. */
function overAt(moves, times, i, ids) {
  const next = moves.map((m, j) => (times[j] > times[i] && ENDS[moves[i].do].includes(m.do) && [m.who, m.do === 'pour' ? m.from : null, m.do === 'fight' || m.do === 'crash' ? m.to : null].some((id) => ids.includes(id)) ? times[j] : Infinity));
  return Math.min(Infinity, ...next);
}

/** The thing on the stage that an eat's `what` is (by its id, or else by what it is), or null for food that is not on it. */
const eatenOf = (m, things) => (m.what !== m.who && things.get(m.what)) || [...things.values()].find((th) => th.id !== m.who && th.is === m.what) || null;

/** Seconds between one thing landing on a stage and the next, so there is one to look at at a time, and how long before the first move it is in that it lands. */
const LANDS = 0.35, IN_TIME = 0.55;
/** When each thing on stage `p` comes on, if no move brings it: those that stand there already from the first, and the rest one after another. */
function landings(p, times) {
  let n = 0;
  return p.things.map((th) => {
    if (p.stands?.includes(th.id)) return -1;
    if (p.moves.some((m, i) => BRINGS.has(m.do) && m.who === th.id && !isBack(p.moves, times, i))) return 0;
    const first = Math.min(Infinity, ...times.filter((_, i) => ['who', 'on', 'from', 'to', 'what'].some((key) => p.moves[i][key] === th.id)));
    return Math.max(0, Math.min(LANDS * n++, first - IN_TIME));
  });
}

/** What goes on and on once it has begun, by itself or `again`, and how long it does so at the least. Not a fire or the rain, which are there until they are put out or stop, nor what two things do to each other. */
const GOES_ON = new Set(['pulse', 'wave', 'flow', 'glow', 'rise', 'spin', 'beat', 'cheer']), AGAIN = new Set(['send', 'shake', 'burst', 'eat', 'push']), SEEN = 1.2;
/**
 * How many seconds after it began move `i`, one that goes on and on, rests: once something else happens, so what moves is what is
 * being spoken of. It finishes the round it is in, or stands as it is. Never, for the last of them and for any other move.
 */
function restsAt(p, times, i) {
  const m = p.moves[i];
  if (!GOES_ON.has(m.do) && !(m.again && AGAIN.has(m.do))) return Infinity;
  return Math.max(SEEN, Math.min(Infinity, ...times.filter((at) => at > times[i])) - times[i]);
}
/** How far what is not being spoken of steps back, 0 to 1; how long it takes to, in seconds; how long after the move it comes forward again, so slowly that nobody is made to look; and how close together moves are that are spoken of together. */
const BACK = { far: 0.45, takes: 0.4, lasts: 3, returns: 2.5, steps: 12, together: 1 };
/**
 * Sets how far each thing has stepped `back` at time t: its colours go towards the place's (px.toned), so whoever watches is led to
 * what is being spoken of, which is what the last moves to begin are about, and then it all comes forward again. It can be seen
 * all the while, and nothing steps back before the first move, nor once what was spoken of has gone. A thing the voice names
 * (withNames, said.js) comes forward as its name is said, or stays there if that was a moment before, and nothing else moves for it.
 */
function stepBack(t, p, times, things) {
  const turns = [];
  for (const i of p.moves.map((_, n) => n).filter((n) => times[n] >= 0 && t >= times[n]).sort((a, b) => times[a] - times[b])) {
    const last = turns.at(-1), about = ['who', 'on', 'from', 'to', 'what'].map((key) => p.moves[i][key]).filter((id) => things.has(id));
    if (things.has(broughtBy(i))) about.push(broughtBy(i));
    if (last && times[i] - last.ends < BACK.together) { last.about.push(about); last.ends = times[i]; } else turns.push({ at: times[i], ends: times[i], about: [about] });
  }
  // what is on something, or has something on it, is spoken of with it
  const spoken = (turn) => {
    if (!turn || turn.about.some((ids) => !ids.length)) return null;   // of nobody by name, so of all of them: rain, or a cheer
    const ids = new Set(turn.about.flat());
    for (const th of things.values()) if (th.put && (ids.has(th.id) || ids.has(th.put.on.id))) ids.add(th.id).add(th.put.on.id);
    return [...ids].some((id) => things.get(id).pose.shown && things.get(id).gone === Infinity) ? ids : null;
  };
  const [before, last] = [turns.at(-2), turns.at(-1)], now = spoken(last), was = spoken(before), k = last ? clamp01((t - last.at) / BACK.takes) : 0;
  const left = (turn, at) => 1 - clamp01((at - turn.ends - BACK.lasts) / BACK.returns);   // of how far that turn put them back
  // how far back a turn has a thing at a time: not at all once the voice has named it, since that turn or a moment before
  const forward = (id, since, at) => Math.max(0, ...(p.named ?? []).filter((n) => n.id === id && n.at >= since).map((n) => clamp01((at - n.at) / BACK.takes)));
  const away = (turn, ids, id, at) => (!ids || ids.has(id) ? 0 : left(turn, at) * (1 - forward(id, turn.at - BACK.together, at)));
  // and before anything happens, as far as the scene before left it, coming forward from the first
  const opened = (id, at) => (p.was?.[id] ?? 0) * (1 - clamp01(at / BACK.returns)) * (1 - forward(id, -Infinity, at));
  for (const th of things.values()) {
    const from = before ? away(before, was, th.id, last.at) : opened(th.id, last ? last.at : t), to = away(last, now, th.id, t);
    th.back = (Math.round((from + (to - from) * k) * BACK.steps) / BACK.steps) * BACK.far;
  }
}

/** How far into its round something that repeats `every` so many seconds is, `since` it began. The round it is in as it rests is its last. */
const inRound = (since, every, rests) => (since < Math.ceil(rests / every) * every ? since % every : Infinity);

/** Where the foot of a thing in the air is, drawn from `rows` at `sc`: AIR, or lower where it is too tall to be seen whole above that, as a flag of the Southern Cross lost its top star. */
function aloft(rows, sc) {
  const tall = rows ? (rows.length - Math.max(0, rows.findIndex((row) => /[^.]/.test(row)))) * sc : 0;
  return tall > AIR ? tall + 2 : AIR;
}

/**
 * Where every thing is at time t: its middle, its box, whether it is there yet, how far it has faded, and what is happening to it (its pose).
 * Held `still`, what is only plain part of the way through is held there (HELD).
 */
function layout(t, p, times, drawn, still = false) {
  const things = new Map(), opens = p.opens === true && !still, comes = landings(p, times), rests = p.moves.map((_, i) => (still ? Infinity : restsAt(p, times, i)));
  p.things.forEach((th, index) => {
    const sc = SIZES[th.size ?? 'medium'], cast = CAST.includes(th.is), drawing = cast ? null : thingDrawing(th, drawn), rows = drawing?.rows;
    const w = cast ? 14 * sc : Math.max(...rows.map((r) => r.length)) * sc, h = cast ? 15 * sc + 2 : rows.length * sc;
    things.set(th.id, { ...th, index, drawing, sc, w, h, x: SPOTS[th.spot], feet: th.up ? aloft(rows, sc) : GROUND, from: opens ? index * ENTERS : comes[index], breathes: opens && Object.hasOwn(PEOPLE, th.is), gone: Infinity, walking: false, events: [] });
    if (th.stain && drawing) things.get(th.id).drawing = stained(drawing, STAINS[th.stain], 1, isSomeone(th));
  });
  stepApart(things, p.moves);
  // a thing put on another by its name alone drops onto it, and is on the stage from then on
  p.moves.forEach((m, i) => {
    const on = m.do === 'put' && !things.has(m.what) ? things.get(m.on) : null, drawing = on && t >= times[i] ? drawingOf(m.what, drawn) : null;
    if (!drawing) return;
    const w = Math.max(...drawing.rows.map((r) => r.length)) * SIZES.medium, h = drawing.rows.length * SIZES.medium;
    things.set(broughtBy(i), { id: broughtBy(i), is: m.what, up: on.up, index: 0, drawing, sc: SIZES.medium, w, h, x: on.x, feet: on.feet, from: times[i], gone: Infinity, walking: false, events: [] });
  });
  p.moves.forEach((m, i) => {
    const at = times[i];
    if (m.do === 'put') {
      const put = things.get(m.what) ?? things.get(broughtBy(i)), on = things.get(m.on);
      if (put && on && put !== on && t >= at) { put.put = { on, at, x: put.x, feet: put.put?.rests ?? put.feet, drops: !things.has(m.what) }; put.x = on.x; }
      return;
    }
    if (m.do === 'cheer' && m.who === undefined) { for (const th of things.values()) if (isSomeone(th)) th.events.push({ do: 'cheer', at, rests: rests[i] }); return; }
    const th = things.get(m.who ?? m.on);
    if (!th) return;
    if (isBack(p.moves, times, i)) {
      // there until it goes, and again from when it is back, with nothing left on it of how it went: it was not seen at all, before or after (25 Dec 2026)
      if (t < at) return;
      if (th.put) th.x = th.put.x;   // at their own place, and not in the bed they were put to
      Object.assign(th, { gone: Infinity, events: [], walking: false });
      delete th.put;
      delete th.orbits;
    }
    if (m.do === 'arrive') th.from = at;
    if (m.do === 'leave') th.gone = Math.min(th.gone, at);
    if (m.do === 'walk' && t >= at) {
      delete th.put;   // up out of the chair, or the bed
      const k = Math.min(1, (t - at) / 1.6), to = SPOTS[m.to];
      th.walking = k < 1;
      th.way = [th.x, to];
      th.x = Math.round(th.x + (to - th.x) * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2));
      // on the way left, what has a front of its own turns to face it, and nothing else is turned round: a 2 from the bank
      // walked in back to front, and a sheep, which faces left already, walked backwards (reels-judged F7, 23 Dec 2026)
      if (to < th.x && th.walking) th.flip = !isBrought(th, drawn) && (th.flip === true || isSomeone(th) || GOES.has(th.is));
    }
    if (['grow', 'shrink', 'launch', 'break', 'shake', 'crash', 'spin', 'beat', 'cheer', 'burst'].includes(m.do)) th.events.push({ do: m.do, at, again: m.again === true, rests: rests[i], into: m.to, ...(m.over ? { over: true } : {}) });
    if (m.do === 'crash' && things.has(m.to)) things.get(m.to).events.push({ do: 'hit', at: at + LASTS.rush });
    if (m.do === 'fight' && things.has(m.to) && m.to !== m.who) {
      const until = overAt(p.moves, times, i, [m.who, m.to]);
      for (const [one, other] of [[th, m.to], [things.get(m.to), m.who]]) { one.events.push({ do: 'fight', at, until, into: other }); one.turned = turnedTo(one, things.get(other), drawn); }
    }
    if (m.do === 'orbit' && things.has(m.to) && m.to !== m.who) th.orbits = { at, until: overAt(p.moves, times, i, [m.who]), to: m.to };
    if (m.do === 'eat') {
      const food = eatenOf(m, things);
      th.events.push({ do: 'eat', at, again: m.again === true && !food, rests: rests[i] });
      food?.events.push({ do: 'eaten', at });
      if (food && t >= at) th.turned = turnedTo(th, food, drawn);
    }
  });
  const last = lastLeft(p, times, things);
  if (last) last.stays = true;
  // what has turned into something else is that from then on, or part of the way there
  p.moves.map((m, i) => ({ m, at: times[i] })).filter(({ m, at }) => m.do === 'change' && t >= at).sort((a, b) => a.at - b.at)
    .forEach(({ m, at }) => { const th = things.get(m.who); if (th) turnInto(th, m, still ? 1 : clamp01((t - at - LASTS.tremble) / LASTS.turn), t - at, things, drawn); });
  for (const th of things.values()) {
    th.x = Math.max(2 + th.w / 2, Math.min(320 - 2 - th.w / 2, th.x));   // never past the picture's edge
    th.top = th.feet - th.h;
    th.cy = th.top + th.h / 2;
    const grows = th.events.find((e) => e.do === 'grow');
    if (grows) th.grows = grows.at;
  }
  makeRoom(things);
  for (const th of things.values()) th.pose = pose(t, th, things, drawn, still);
  for (const th of things.values()) if (th.orbits) orbiting(t, th, things, still);
  for (const th of [...things.values()].filter((one) => one.put).sort((a, b) => a.put.at - b.put.at)) setDown(t, th, still);
  if (!still) stepBack(t, p, times, things);
  p.moves.forEach((m, i) => {
    if (m.do !== 'pour' || !things.has(m.from) || !things.has(m.to) || m.from === m.to) return;
    const from = things.get(m.from), began = t >= times[i];
    if (!began && from.turned !== undefined) return;
    const to = things.get(m.to), pours = pouring(from, to, began ? pouredFor(t, p, times, i, still) : 0, t >= to.from && to.pose.shown);
    from.turned = pours.flip ?? from.turned;   // its spout is towards what it pours into before it is lifted, and once it is put down
    if (!began) return;
    from.pours = pours;
    if (soaks(to) && pours.level > 0) { const [colour, , edge] = poured(m.what, from, drawn); to.drawing = to.stain ? washed(to.drawing, pours.level) : stained(to.drawing, [colour, edge], pours.level); }
    if (pours.pose) Object.assign(from.pose, pours.pose, { goes: { dx: pours.pose.dx, dy: pours.pose.dy } });
  });
  return things;
}

/** The last thing to go, where every one on the stage goes and this one shrinks: null where anything is left, or where the last walks off, flies off or is eaten. */
function lastLeft(p, times, things) {
  const goes = new Map();
  p.moves.forEach((m, i) => {
    const id = m.do === 'burst' && things.get(m.who)?.up && !m.again ? m.who : takenBy(m);
    if (things.has(id) && !(goes.get(id)?.at <= times[i])) goes.set(id, { at: times[i], by: m.do });
    if (isBack(p.moves, times, i)) goes.delete(m.who);
  });
  if (!goes.size || goes.size < things.size) return null;
  const [id, { by }] = [...goes].reduce((a, b) => (b[1].at >= a[1].at ? b : a));
  return by === 'shrink' ? things.get(id) : null;
}

/** How wide a thing may be drawn where `th` stands before it runs into another there, or off the picture, or `least` if that is more. */
function roomAt(th, things, least) {
  const beside = [...things.values()].filter((o) => o !== th && o.up === th.up && o.x !== th.x).map((o) => 2 * (Math.abs(o.x - th.x) - o.w / 2) + OVERLAP);
  return Math.max(least, Math.min(316, ...beside));
}

/** A drawing's rows with `cols` letters across, or as they are where they are no wider: for one that would run into what stands beside it. */
function narrowed(rows, cols) {
  const wide = Math.max(...rows.map((r) => r.length)), k = cols / wide;
  if (k >= 1) return rows;
  return Array.from({ length: Math.max(1, Math.round(rows.length * k)) }, (_, j) => Array.from({ length: Math.max(1, Math.floor(cols)) }, (__, i) => rows[Math.min(rows.length - 1, Math.floor((j + 0.5) / k))][Math.min(wide - 1, Math.floor((i + 0.5) / k))] ?? '.').join(''));
}

/**
 * Makes thing `th` what move `m` turns it into, `k` of the way there (0 to 1): what it is drawn
 * from, its box, which goes from the one size to the other, and its label. What it was is kept in
 * `was`, for the turning itself. A person who turns into a person keeps their own skin and hair,
 * and their label where the change gives no other; anything else loses a label it no longer is.
 */
function turnInto(th, m, k, since, things, drawn) {
  const was = { drawing: th.drawing, is: th.is, w: th.w, h: th.h, look: th.look ?? { ...th } }, someone = isSomeone(th);
  const next = { ...was.look, rows: undefined, colours: undefined, is: m.what, wears: m.wears, label: m.label, ...(m.grey ? { grey: true, beside: m.beside } : {}) };
  const drawing = thingDrawing(next, drawn), rows = narrowed(drawing.rows, roomAt(th, things, was.w) / th.sc);
  const w = Math.max(...rows.map((r) => r.length)) * th.sc, h = rows.length * th.sc, eased = k * k * (3 - 2 * k);
  Object.assign(th, { was: { ...was, k, since: k < 1 ? since : Infinity }, drawing: { rows, colours: drawing.colours ?? null }, is: m.what, rows: undefined, wears: m.wears, look: next, w: was.w + (w - was.w) * eased, h: was.h + (h - was.h) * eased });
  if (k >= 0.5) th.label = m.label ?? (someone && Object.hasOwn(PEOPLE, m.what) ? th.label : undefined);
}

/**
 * What is happening to thing `th` at time t, from its events: how far it is moved (dx, dy),
 * how big it is drawn (k, 1 as it is), how far it is turned (angle), how far it has broken
 * (broken, 0 to 1, or null), whether it is shaking, and whether it is seen at all, and its label.
 * Where a fight, a pour or an orbit takes it somewhere, `goes` is how far, for the badge, glow or steam on it to go too.
 */
function pose(t, th, things, drawn, still = false) {
  const out = { dx: 0, dy: 0, k: 1, angle: 0, broken: null, shaking: false, shown: true, labelled: true };
  const f = Math.floor(t * 30), jitter = (amp, salt = 0) => Math.round((noise(f * 7 + th.index * 13 + salt) * 2 - 1) * amp);
  for (const e of th.events) {
    const since = still && t >= e.at && t < (e.until ?? Infinity) && !e.over ? HELD[e.do] ?? t - e.at : t - e.at;
    if (e.do === 'grow') {
      if (since < 0) { out.shown = false; out.labelled = false; continue; }
      out.k *= easeOut(clamp01(since / LASTS.grow));
      if (since < LASTS.grow * 0.7) out.labelled = false;
    }
    if (since < 0) continue;
    if (e.do === 'shrink') {
      const k = clamp01(since / LASTS.shrink);
      out.k *= 1 - k * k * (th.stays ? 1 - STAYS / th.sc : 1);
      if (k >= 1 && !th.stays) { out.shown = false; out.labelled = false; }
    } else if (e.do === 'launch') {
      const { wide, dir, rumble } = liftOff(th, drawn), climb = since - rumble;
      if (climb < 0) { out.dx += jitter(1); continue; }
      out.labelled = false;
      out.flies = true;
      const k = climb / LASTS.climb;
      if (wide) {
        out.dx += Math.round(dir * k * k * 220);
        out.dy -= Math.round(Math.max(0, k - 0.25) ** 2 * 2.2 * (th.feet + 20));
      } else {
        out.dy -= Math.round(k * k * (th.feet + 30));
        out.dx += Math.round(dir * k * 90);
      }
      if (still && !e.over) { const most = 318 - th.w / 2 - th.x, least = 2 + th.w / 2 - th.x; out.dx = Math.round(Math.max(Math.min(least, 0), Math.min(Math.max(most, 0), out.dx))); }   // held on its way, it is all in the picture
      if (th.top + out.dy + th.h < 0 || th.x + out.dx + th.w / 2 < 0 || th.x + out.dx - th.w / 2 > 320) out.shown = false;
    } else if (e.do === 'break') {
      out.broken = clamp01(since / (LASTS.crack + LASTS.shatter));
      if (th.up && since > LASTS.crack) out.labelled = false;   // its pieces fall to the ground, and its label is not left in the sky
    } else if (e.do === 'shake' || e.do === 'hit') {
      const long = e.do === 'hit' ? 0.6 : LASTS.shake, now = e.again ? inRound(since, long * 2, e.rests) : since;
      if (now < long) { out.dx += jitter(3, 1); out.dy += jitter(1, 2); out.shaking = true; }
    } else if (e.do === 'crash') {
      const into = things.get(e.into);
      if (!into) continue;
      const dir = Math.sign(into.x - th.x) || 1, reach = into.x - dir * (into.w / 2 + th.w / 2 - 2) - th.x, { rush, hit, back } = LASTS;
      if (since < rush) out.dx += Math.round(reach * (since / rush) ** 2);
      else if (since < rush + hit) { out.dx += Math.round(reach); out.dy += jitter(1, 3); out.shaking = true; }
      else out.dx += Math.round(reach * (1 - easeOut(clamp01((since - rush - hit) / back))));
    } else if (e.do === 'burst') {
      if (th.up && !e.again && since >= 0.12) { out.shown = false; out.labelled = false; }   // a firework, a balloon: gone with a bang
    } else if (e.do === 'spin') {
      out.angle += Math.min(since / 1.4, Math.ceil(e.rests / 1.4)) * 2 * Math.PI;   // it comes to rest the right way up
    } else if (e.do === 'beat') {
      const c = inRound(since, 0.9, e.rests), bump = (at) => Math.max(0, 1 - Math.abs(c - at) / 0.11);
      out.k *= 1 + 0.16 * Math.max(bump(0.06), 0.7 * bump(0.3));
    } else if (e.do === 'cheer') {
      out.dy -= Math.round(Math.abs(Math.sin(since * Math.PI * 2.2 + th.index * 0.9)) * 10 * (1 - clamp01((since - e.rests) / 0.4)));
    } else if (e.do === 'fight') {
      const at = blow(th, things.get(e.into), since, e.until - e.at, things);
      if (!at) continue;
      const x = out.dx;
      // drawn back, and leaning, no further than the picture's edge
      const dx = at.dx + (at.clash ? jitter(2, 4) : 0), least = 2 + th.w / 2 - th.x, most = 318 - th.w / 2 - th.x;
      out.dx += Math.round(Math.max(Math.min(least, 0), Math.min(Math.max(most, 0), dx))); out.dy += at.dy;
      const left = th.x + out.dx - th.w / 2;
      out.lean = Math.round(Math.max(Math.min(0, -left / th.sc), Math.min(Math.max(0, (320 - left - th.w) / th.sc), at.lean)));
      out.goes = { dx: out.dx - x, dy: at.dy };
    } else if (e.do === 'eat') {
      // it dips to each bite, and a creature bites into what it eats, which stays where it is
      const now = e.again ? inRound(since, MEAL_LASTS + MEAL.rest, e.rests) : since, bite = (now - MEAL.first) / MEAL.every;
      if (bite > -0.5 && bite < MEAL.bites - 0.5) {
        const near = Math.max(0, 1 - Math.abs(bite - Math.round(bite)) / 0.3), far = isSomeone(th) ? 2 : 6, dip = { dx: Math.round(mouthOf(th).side * far * near), dy: Math.round((far / 2 + 1) * near) };
        out.dx += dip.dx; out.dy += dip.dy;
        if (!isSomeone(th)) out.dip = dip;
      }
    } else if (e.do === 'eaten') { out.shown = false; out.labelled = false; }
  }
  if (th.was && th.was.since < LASTS.tremble) out.dx += jitter(1, 5);
  return out;
}

/** Where two things whose near sides are at `a` and `b` meet: half way, or in the middle of the widest gap that `others`, standing between them, leave. */
function meeting(a, b, others) {
  const [from, to] = [Math.min(a, b), Math.max(a, b)], between = others.filter((o) => o.x > from && o.x < to).sort((one, two) => one.x - two.x);
  const edges = [from, ...between.flatMap((o) => [o.x - o.w / 2, o.x + o.w / 2]), to], gaps = [];
  for (let i = 0; i < edges.length; i += 2) gaps.push([edges[i], edges[i + 1]]);
  const [left, right] = gaps.reduce((best, gap) => (gap[1] - gap[0] > best[1] - best[0] ? gap : best));
  return (left + right) / 2;
}

/**
 * Where thing `th` is, `since` seconds into its fight with `other`, which goes on for `lasts`: how
 * far it is moved, how far it leans (in letters at its top, the way it faces its rival), how hard
 * it clashes (`clash`, 0 to 1, or null) and where they meet; null once the fight is over, which is
 * after the round it was in. They meet half way between them, each coming as far as the other, or clear of what stands there.
 */
function blow(th, other, since, lasts, things) {
  const rounds = Math.max(1, Math.ceil(lasts / ROUND_LASTS - 0.35)), now = since % ROUND_LASTS;
  if (!other || since >= rounds * ROUND_LASTS) return null;
  const dir = Math.sign(other.x - th.x) || (th.index < other.index ? 1 : -1), { draw, rush, clash, spring } = ROUND;
  const meet = meeting(th.x + (dir * th.w) / 2, other.x - (dir * other.w) / 2, [...things.values()].filter((o) => o !== th && o !== other && (o.up === th.up || o.up === other.up))), reach = meet - dir * (th.w / 2 + 2) - th.x, level = (th.feet + other.feet) / 2 - th.feet;
  const back = 9, at = { dx: 0, dy: 0, lean: 0, clash: null, meet: { x: meet, y: Math.max(th.top, other.top) + level * (th.top > other.top ? 1 : -1) + Math.min(th.h, other.h) * 0.36 } };
  if (now < draw) { const k = easeOut(now / draw); at.dx = -dir * back * k; at.lean = -dir * 2 * k; }
  else if (now < draw + rush) { const k = ((now - draw) / rush) ** 2; at.dx = -dir * back * (1 - k) + reach * k; at.dy = level * k; at.lean = dir * 3; }
  else if (now < draw + rush + clash) { at.dx = reach; at.dy = level; at.lean = dir; at.clash = (now - draw - rush) / clash; }
  else if (now < draw + rush + clash + spring) {
    // sprung back off each other, in a hop
    const k = (now - draw - rush - clash) / spring;
    at.dx = reach * (1 - easeOut(k)) - dir * 6 * Math.sin(k * Math.PI); at.dy = level * (1 - k) - Math.sin(k * Math.PI) * 9; at.lean = -dir * 3 * (1 - k);
  }
  return { ...at, dx: Math.round(at.dx), dy: Math.round(at.dy), lean: Math.round(at.lean) };
}

/**
 * Where a thing's mouth is and which side of it its food is held, as { x, y, side, face }: a
 * person's is where their face has one (`face`), a creature that faces us (the same on both
 * sides) has it in the middle, and any other is drawn from the side, as the bank's are, facing left unless it
 * is turned round, or right as the player's own cat is: its mouth is what is furthest forward of the top of it.
 */
function mouthOf(th) {
  const own = GOES.has(th.is) && th.drawing?.rows === THINGS[th.is]?.rows, flip = isFlipped(th), toMiddle = th.x > 200 ? -1 : 1;
  if (!th.drawing) return { x: th.x, y: th.feet - th.w / 2 + 3, side: toMiddle, face: false };
  const { sc } = th, { rows } = th.drawing, cols = Math.max(...rows.map((r) => r.length)), left = th.x - th.w / 2;
  const at = (i, j) => ({ x: left + (flip ? cols - 1 - i + 0.5 : i + 0.5) * sc, y: th.top + (j + 0.5) * sc });
  if (Object.hasOwn(PEOPLE, th.is)) {
    // as far up from the feet as it is on the person under what they wear, which may add rows over the head
    const bare = th.known?.you?.rows ?? PEOPLE[th.is].rows, lips = bare.findIndex((r) => r.includes('R')), under = bare.findIndex((r) => /SH+S/.test(r)), j = Math.max(0, rows.length - bare.length + (lips >= 0 ? lips : under >= 0 ? under + 1 : 5)), row = rows[j];   // under a moustache
    const open = row.indexOf('SRS'), skin = [...row].flatMap((ch, i) => (ch === 'S' ? [i] : [])), i = open >= 0 ? open + 1 : skin.length ? (skin[0] + skin.at(-1)) / 2 : (cols - 1) / 2;
    return { ...at(i, j), side: toMiddle, face: open >= 0 || (under >= 0 && row.includes('SSS')) };
  }
  const filled = (i, j) => rows[j]?.[i] !== undefined && rows[j][i] !== '.' && rows[j][i] !== ' ';
  if (sameBothSides(rows)) return { ...at((cols - 1) / 2, Math.round(rows.length * 0.55)), side: toMiddle, face: false };
  const inward = (i) => (own ? cols - 1 - i : i);   // how far it is from the end the thing faces
  const forward = rows.slice(0, Math.max(1, Math.ceil(rows.length * 0.7))).map((r, j) => [Array.from({ length: cols }, (_, i) => i).findIndex((i) => filled(inward(i), j)), j]).filter(([i]) => i >= 0);
  const first = Math.min(...forward.map(([i]) => i)), level = forward.filter(([i]) => i <= first + 1).map(([, j]) => j);
  return { ...at(inward(first), Math.round(level.reduce((a, b) => a + b, 0) / level.length)), side: flip === own ? -1 : 1, face: false };
}

/** How big a thing that goes round `centre` is drawn, 1 as it is: smaller than what it goes round. */
const orbitScale = (th, centre) => Math.max(0.45, Math.min(1, (0.62 * Math.max(centre.w, centre.h)) / Math.max(th.w, th.h)));

/** How much room is left between two things side by side that ran into each other, in picture pixels: one of a drawing's own. */
const APART = 3;

/**
 * Stands things side by side just clear of each other where they would run into one another (a brain over the end of a bath,
 * 24 Dec 2026), all scene long: as little as will do, shared between them, in the order they stand and inside the picture. What
 * eats keeps its nose in its food, what is put on something goes where that is, and a row too wide to have room stays as it was.
 */
function stepApart(things, moves) {
  const goes = new Set(moves.flatMap((m) => (m.do === 'put' ? [m.what] : m.do === 'orbit' ? [m.who] : [])));
  const meal = (a, b) => moves.some((m) => m.do === 'eat' && [[a, b], [b, a]].some(([one, other]) => m.who === one.id && [other.id, other.is].includes(m.what)));
  for (const up of [false, true]) {
    const row = [...things.values()].filter((th) => (th.up === true) === up && !goes.has(th.id)).sort((a, b) => a.x - b.x);
    // each one's place, less the room everything left of it needs: these may only rise, and where they would fall those share the middle
    let needs = 0;
    const groups = [];
    row.forEach((th, i) => {
      const before = row[i - 1], room = before ? (before.w + th.w) / 2 + APART : 0;
      needs += before && meal(before, th) ? Math.min(room, th.x - before.x) : room;
      groups.push({ sum: th.x - needs, of: [{ th, needs }] });
      while (groups.length > 1 && groups.at(-2).sum / groups.at(-2).of.length > groups.at(-1).sum / groups.at(-1).of.length) {
        const last = groups.pop();
        groups.at(-1).sum += last.sum;
        groups.at(-1).of.push(...last.of);
      }
    });
    const placed = groups.flatMap((g) => g.of.map(({ th, needs: n }) => ({ th, x: Math.round(g.sum / g.of.length + n) })));
    if (placed.every(({ th, x }) => x === th.x)) continue;
    // back in from the picture's edge, whatever is beside it moving on as far as it must
    const edge = (list, dir) => list.reduce((from, one, i) => {
      const { th } = one, at = i === 0 ? (dir > 0 ? 2 + th.w / 2 : 318 - th.w / 2) : from + dir * ((list[i - 1].th.w + th.w) / 2 + (meal(list[i - 1].th, th) ? -AT_TABLE : APART));
      one.x = dir > 0 ? Math.max(one.x, Math.ceil(at)) : Math.min(one.x, Math.floor(at));
      return one.x;
    }, 0);
    edge(placed, 1);
    edge([...placed].reverse(), -1);
    if (placed.every(({ th, x }) => x - th.w / 2 >= 1)) for (const { th, x } of placed) th.x = x;
  }
}

/** Stands what another thing goes round further in from the picture's edge, all scene long, so there is room to go round it, as far as what stands beside it lets it. */
function makeRoom(things) {
  for (const th of things.values()) {
    const centre = things.get(th.orbits?.to);
    if (!centre || centre.orbits || centre.walking) continue;
    const need = Math.min(160, centre.w / 2 + th.w * orbitScale(th, centre) + 8), to = Math.max(need, Math.min(320 - need, centre.x)), dir = Math.sign(to - centre.x);
    const free = [...things.values()].filter((o) => o !== centre && o.up === centre.up && (o.x - centre.x) * dir > 0).map((o) => Math.abs(o.x - centre.x) - (o.w + centre.w) / 2);
    centre.x += dir * Math.round(Math.max(0, Math.min(Math.abs(to - centre.x), ...free)));
  }
}

/** How long the label of a thing that sets off round another is up, in seconds, before it goes with it. */
const NAMED_FOR = 1.4;

/**
 * Moves `th` round what it orbits (its `orbits`), after everything else is placed: from its own
 * spot it joins a path as wide as it stands from the other thing, clear of it and inside the
 * picture, seen from a little above, so it goes across in front and back behind, a little smaller
 * there. What it goes round may be going round something else. Leaves the path in `th.orbits.path`.
 */
function orbiting(t, th, things, still, asked = new Set()) {
  const o = th.orbits, centre = things.get(o.to), since = t - o.at;
  if (since < 0 || o.path || asked.has(th.id)) return;
  if (centre.orbits) orbiting(t, centre, things, still, asked.add(th.id));
  const over = clamp01((t - o.until) / 0.3);
  if (over >= 1) return;
  const small = orbitScale(th, centre), half = (th.w * small) / 2;
  // room at the picture's edge for whatever goes round it in its turn
  const around = Math.max(0, ...[...things.values()].filter((o) => o !== th && o.orbits?.to === th.id).map(() => 0.62 * Math.max(th.w, th.h) * small + 8));
  const cx = centre.x + centre.pose.dx, cy = centre.cy + centre.pose.dy, clear = (centre.w * centre.pose.k) / 2 + half + 5, wide = centre.orbits?.path ? clear : Math.max(clear, Math.abs(centre.x - th.x));
  const [left, right] = [cx, 320 - cx].map((room) => Math.max(clear * 0.75, Math.min(wide, room - half - 3 - around))), tall = Math.max(10, Math.min(wide * 0.34, centre.h * 0.3 + 8));
  const starts = th.x >= centre.x ? 0 : Math.PI, lap = Math.max(3, Math.min(7, 3.4 * (wide / 62) ** 0.8));
  const angle = still ? (starts ? Math.PI - 0.75 : 0.75) : starts + (2 * Math.PI * since) / lap, cos = Math.cos(angle), sin = Math.sin(angle);
  const join = still ? 1 : easeOut(clamp01(since / 0.7)) * (1 - over), k = small * (0.88 + 0.12 * sin);
  o.path = { cx, cy, left, right, tall, shown: join };
  o.behind = sin < 0;
  const goes = { dx: Math.round((cx + cos * (cos > 0 ? right : left) - th.x) * join), dy: Math.round((cy + sin * tall - th.cy) * join) };
  th.pose.dx += goes.dx;
  th.pose.dy += goes.dy;
  th.pose.goes = goes;
  th.pose.k *= 1 + (k - 1) * join;
  if (!still && since > 0.4 && t > th.from + 0.5 + NAMED_FOR) th.pose.labelled = false;   // its label is not left behind in the empty sky, once it has been read
  th.pose.middle = true;
}

/** The jug a person pours from. */
const JUG = { rows: ['kkkkkkk....', 'kwwwwwwkkk.', '.kwwwwwk..k', '.kbbbbbk..k', '.kwwwwwk..k', '.kbbbbbkkk.', 'kwwwwwwwk..', 'kwwwwwwek..', 'kwwwwwwek..', 'kwwwwwwek..', '.kweeeek...', '..kkkkk....'] };
/**
 * Which rows of a vessel's drawing fill, as [the top one, the bottom one]: from a little under its
 * rim to its own bottom, which is a line of ink with more under it where it stands on a saucer or on feet.
 */
function insideOf(rows) {
  const body = bodyOf(rows), used = (r) => /[^. ]/.test(r), first = body.findIndex(used), last = body.findLastIndex(used);
  let bottom = last;
  for (let j = Math.ceil(first + (last - first) * 0.55); j < last; j++) if (/^[.k ]*k{3}[.k ]*$/.test(body[j])) { bottom = j; break; }
  return [Math.min(bottom, first + 2), bottom];
}
/** What runs where it is, without being tipped up, by the words of its name. */
const RUNS = ['tap', 'taps', 'faucet', 'hose', 'pipe', 'hosepipe', 'nozzle', 'shower', 'pump', 'spout', 'dispenser', 'gutter', 'cloud'];
/** What holds what is poured into it, by the words of its name: it is seen to fill. Anything else is wetted, and what runs off it gathers round it. */
const HOLDS = ['glass', 'cup', 'teacup', 'mug', 'bowl', 'bucket', 'pail', 'jug', 'pitcher', 'bath', 'bathtub', 'sink', 'basin', 'bottle', 'pan', 'saucepan', 'pot', 'kettle', 'teapot', 'cauldron', 'vase', 'tank', 'barrel', 'jar',
  'flask', 'beaker', 'tube', 'trough', 'tub', 'pool', 'container', 'box', 'carton', 'tin', 'vat', 'goblet', 'mould', 'dish', 'pint', 'battery', 'cistern', 'reservoir', 'dam', 'lake', 'sea', 'pond'];
/** Whether any word of what a thing is, or is called on its stage, is one of `named`. */
const calledOneOf = (th, named) => [th.is, th.id].some((name) => typeof name === 'string' && name.toLowerCase().split(/[^a-z]+/).some((word) => named.includes(word)));

/** A drawing's largest piece, worked out once: a kettle without the steam over it, a tap without its drip, which would hang in the air as it tipped. */
const bodies = new WeakMap();
function bodyOf(rows) {
  if (bodies.has(rows)) return bodies.get(rows);
  const piece = new Map(), sizes = [], key = (i, j) => j * 1000 + i, filled = (i, j) => rows[j]?.[i] !== undefined && rows[j][i] !== '.' && rows[j][i] !== ' ';
  rows.forEach((r, j) => [...r].forEach((_, i) => {
    if (!filled(i, j) || piece.has(key(i, j))) return;
    const n = sizes.push(0) - 1, next = [[i, j]];
    piece.set(key(i, j), n);
    while (next.length) {
      const [a, b] = next.pop();
      sizes[n]++;
      for (let y = b - 1; y <= b + 1; y++) for (let x = a - 1; x <= a + 1; x++) if (filled(x, y) && !piece.has(key(x, y))) { piece.set(key(x, y), n); next.push([x, y]); }
    }
  }));
  const largest = sizes.indexOf(Math.max(...sizes)), body = rows.map((r, j) => [...r].map((ch, i) => (piece.get(key(i, j)) === largest ? ch : '.')).join(''));
  bodies.set(rows, body);
  return body;
}

/** What has a long handle and no spout, by the words of its name: it is poured from the other side. */
const LONG_HANDLED = ['pan', 'saucepan', 'skillet', 'wok', 'ladle', 'spoon', 'scoop', 'dipper', 'shovel', 'spade'];

/**
 * Which side of a drawing its spout is on (-1 left, 1 right): the side away from its handle, which
 * is a hole seen through it (a jug, a teapot), or else the side that ends in something thin (a
 * watering can's rose), which on a pan (`handled`) is the handle. 0 for one with neither, such as a bottle.
 */
const spouts = new WeakMap();
function spoutOf(rows, handled = false) {
  if (spouts.has(rows)) return spouts.get(rows);
  const cols = Math.max(...rows.map((r) => r.length)), open = new Set(), next = [], empty = (i, j) => (rows[j]?.[i] ?? '.') === '.';
  const visit = (i, j) => { if (i < -1 || j < -1 || i > cols || j > rows.length || !empty(i, j) || open.has(j * 1000 + i)) return; open.add(j * 1000 + i); next.push([i, j]); };
  visit(-1, -1);
  while (next.length) { const [i, j] = next.pop(); visit(i - 1, j); visit(i + 1, j); visit(i, j - 1); visit(i, j + 1); }
  const holes = rows.flatMap((_, j) => Array.from({ length: cols }, (__, i) => i).filter((i) => empty(i, j) && !open.has(j * 1000 + i)));
  const at = holes.reduce((a, b) => a + b, 0) / holes.length - (cols - 1) / 2, ends = [0, 1].map((end) => rows.reduce((sum, r) => sum + [...r.padEnd(cols, '.')].filter((ch, i) => ch !== '.' && (end ? cols - 1 - i : i) < cols * 0.2).length, 0));
  const thin = Math.min(...ends) < Math.max(...ends) * 0.55 ? (ends[0] < ends[1] ? -1 : 1) : 0, side = holes.length > 1 && Math.abs(at) > cols * 0.2 && !handled ? -Math.sign(at) : handled ? -thin : thin;
  spouts.set(rows, side);
  return side;
}

/** How long pour `i` of stage `p` has run at time t: it is over as soon as anything is put on what it is poured over, which no stream runs on top of. */
function pouredFor(t, p, times, i, still) {
  const { to } = p.moves[i], over = Math.min(Infinity, ...p.moves.map((m, j) => (m.do === 'put' && m.on === to && times[j] > times[i] ? times[j] : Infinity)));
  if (still) return over < Infinity ? POUR_LASTS : HELD.pour;
  return t < over ? t - times[i] : Math.max(t - times[i], RUNS_TO + t - over);
}

/**
 * How thing `from` pours into (or over) `to`, `since` seconds after it began: its pose, or the jug
 * a person pours from; where the stream leaves it (`lip`) and lands (`falls`); and how far it has
 * got: whether it runs, and how full `to` is (`level`, 0 to 1). It is lifted over the other and
 * tipped towards it, drawn smaller where it would leave the picture, until its lip is over it; a
 * tap is not tipped, and what is too big to lift (a dam, a lorry) runs from its side where it stands.
 */
function pouring(from, to, since, seen = true) {
  const jug = isSomeone(from) || ['people', 'children'].includes(from.is) || !from.drawing, rows = jug ? JUG.rows : from.drawing.rows, body = bodyOf(rows), sc = jug ? 3 : from.sc;
  const cols = Math.max(...rows.map((r) => r.length)), high = rows.length, tx = to.x + to.pose.dx, top = to.top + to.pose.dy, holds = seen && Boolean(to.drawing) && calledOneOf(to, HOLDS);
  const spout = spoutOf(body, calledOneOf(from, LONG_HANDLED)), turned = !jug && isFlipped(from), dir = Math.sign(tx - from.x) || (spout ? spout * (turned ? -1 : 1) : 1);
  const runs = since >= RUNS_FROM && since < RUNS_TO, level = clamp01((since - RUNS_FROM - 0.3) / (POUR.run - 0.6));
  const [rim, floor] = holds ? insideOf(to.drawing.rows) : [0, 0], fills = holds ? floor - Math.round(level * (floor - rim)) : 0, surface = top + fills * to.sc;
  const grown = seen ? Math.min(1, to.pose.k) : 0;   // nothing to pour on until it has grown: it lands on the ground there, and then on as much as there is of it
  const falls = { x: tx, y: Math.round(holds ? surface : grown === 1 && soaks(to) ? top + to.h * 0.45 : grown < 1 ? to.feet - 3 - to.h * grown * 0.8 : top + Math.min(6, to.h * 0.2)) }, out = { since, runs, level, holds, whole: grown === 1, fills, floor, falls, jug: null, pose: null };
  if (!jug && !calledOneOf(from, RUNS) && (cols > 24 || high > 20 || from.size === 'big')) {
    const x = from.x + dir * (from.w / 2 - 3), y = from.top + from.h * 0.4;
    // a thing taller than where it runs from is wetted on its side
    if (y > falls.y - 6) { falls.x = tx - dir * to.w * 0.3; falls.y = Math.round(Math.max(falls.y, y + (to.feet - y) * 0.6)); }
    return { ...out, lip: Math.abs(tx - from.x) < 10 ? { x: from.x, y: from.feet - 4 } : { x, y } };
  }
  const flip = out.flip = spout && spout * (turned ? -1 : 1) !== dir ? !turned : turned, tips = jug || !calledOneOf(from, RUNS), lean = tips ? dir * (spout ? 0.62 : 1.05) : 0, ax = Math.floor(cols / 2), ay = Math.floor(high / 2);
  // where each letter of it is, tipped, from its middle: the lip is the one furthest forward (or, of a tap, lowest), and how far it reaches over that
  const cells = [], cos = Math.cos(lean), sin = Math.sin(lean);
  body.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.' && ch !== ' ') { const x = (flip ? r.length - 1 - i : i) + 0.5 - ax, y = j + 0.5 - ay; cells.push([cos * x - sin * y, sin * x + cos * y]); } }));
  const lip = cells.reduce((best, cell) => ((tips ? cell[0] * dir - best[0] * dir || best[1] - cell[1] : cell[1] - best[1] || cell[0] * dir - best[0] * dir) > 0 ? cell : best));
  // high enough that what hangs below its lip is clear of what it pours into
  const heights = cells.map(([, y]) => y), over = lip[1] - Math.min(...heights), under = Math.max(...heights) - lip[1];
  let gap = Math.max(Math.min(top, 26), top - 14 - Math.min(18, under * sc * 0.45)), k = Math.max(0.5, Math.min(1, (gap - 2) / ((over + 1) * sc)));
  if (from.up && from.label && gap + under * k * sc > from.feet) {
    // up in the air, and no lower than it is, or it would lie over its own label
    k = Math.max(0.5, Math.min(1, (from.feet - 2) / ((over + under + 1) * sc)));
    gap = from.feet - under * k * sc;
  }
  const lipAt = { x: tx - dir * 5, y: Math.max(8, gap) }, go = (x) => x * x * (3 - 2 * x);
  const home = go(clamp01((since - RUNS_TO - 0.25) / (POUR.back - 0.25))), lifted = go(clamp01(since / POUR.lift)) * (1 - home), tipped = clamp01((since - POUR.lift) / POUR.tip) * (1 - clamp01((since - RUNS_TO) / 0.3));
  // its middle, for its lip to be there
  const x = lipAt.x - lip[0] * k * sc, y = lipAt.y - lip[1] * k * sc;
  out.lip = lipAt;
  if (jug) {
    delete out.flip;
    const hand = { x: from.x + dir * (from.w / 2 + 4), y: from.top + from.h * 0.55 };
    if (since < POUR_LASTS) out.jug = { rows, x: Math.round(hand.x + (x - hand.x) * lifted), y: Math.round(hand.y + (y - hand.y) * lifted), k: k * clamp01(since / 0.2) * (1 - clamp01((home - 0.8) / 0.2)), angle: lean * tipped, ax, ay, flip };
    return out;
  }
  if (lifted === 0 && since > POUR.lift) return out;
  const cx = from.x - from.w / 2 + ax * sc, cy = from.top + ay * sc;
  out.pose = { dx: Math.round((x - cx) * lifted), dy: Math.round((y - cy) * lifted), k: 1 + (k - 1) * lifted, angle: lean * tipped, flip, middle: true, rows: body };
  return out;
}

/** A colour (#rrggbb) made lighter (`by` over 0) or darker, by that much of the way to white or black. */
const shaded = (colour, by) => `#${[1, 3, 5].map((i) => { const v = parseInt(colour.slice(i, i + 2), 16); return Math.round(by > 0 ? v + (255 - v) * by : v * (1 + by)).toString(16).padStart(2, '0'); }).join('')}`;

/** The colour there is most of in a drawing, its outline apart, as #rrggbb. */
function mainColour({ rows, colours }) {
  const seen = new Map();
  for (const ch of rows.join('')) if (ch !== '.' && ch !== ' ' && ch !== 'k') seen.set(ch, (seen.get(ch) ?? 0) + 1);
  const most = [...seen].sort((a, b) => b[1] - a[1])[0]?.[0], hex = String(colours?.[most] || PALETTE[most] || CREAM);
  return hex.length === 4 ? `#${[...hex.slice(1)].map((c) => c + c).join('')}` : hex;
}

/** What is poured, as [its colour, the light on it, its edge]: a liquid's (LIQUIDS), or else those of the picture of it; where nothing says, what thing `from` is named for (a milk carton), or water. */
function poured(what, from, drawn) {
  const liquid = liquidOf(what) ?? (what === undefined ? liquidOf(from.is) ?? 'water' : null), drawing = liquid ? null : drawingOf(what, drawn);
  if (!drawing) return LIQUIDS[liquid ?? 'water'].colours;
  const colour = mainColour(drawing);
  return [colour, shaded(colour, 0.5), shaded(colour, -0.5)];
}

/** Draws a pour (pouring) over thing `to`: how full it is, or how wet, then the stream, its splash, and the jug if a person pours. */
function drawPour(t, px, to, pour, [colour, light, edge]) {
  const { since, runs, level, holds, whole, fills, floor, falls, lip } = pour, left = Math.round(to.x - to.w / 2) + to.pose.dx, top = to.top + to.pose.dy, feet = to.feet + to.pose.dy;
  const done = since - RUNS_TO, head = clamp01((since - RUNS_FROM) / 0.25), tail = clamp01(done / 0.2);
  if (level > 0 && holds) {
    // inside it, up to the level: every letter of it but its outline, and the top of it lit
    const { rows } = to.drawing, { sc } = to, flip = isFlipped(to);
    for (let j = fills; j < floor; j++) for (let i = 0; i < rows[j].length; i++) {
      const ch = rows[j][flip ? rows[j].length - 1 - i : i];
      if (ch !== '.' && ch !== ' ' && ch !== 'k') px.rect(j === fills ? light : `${colour}d9`, left + i * sc, top + j * sc, sc, sc);
    }
  } else if (level > 0 && !to.up && !soaks(to)) {
    // what runs off it gathers round its feet, wider and wider
    const wide = Math.round((to.w / 2 + 14) * easeOut(level));
    for (const [c, x, y, w, h] of [[edge, wide, 3, 2 * wide, 1], [edge, wide + 2, -2, 2 * wide + 4, 5], [colour, wide, -2, 2 * wide, 4], [light, Math.round(wide * 0.7), -1, Math.round(wide * 0.5), 1]]) px.rect(c, Math.round(to.x) + to.pose.dx - x, feet + y, w, h);
  }
  if (!holds && whole && runs && to.drawing && !soaks(to)) {
    // and runs down it as it goes
    const { rows } = to.drawing, { sc } = to, cols = Math.round(to.w / sc);
    for (let n = 0; n < 7; n++) {
      const i = Math.floor(cols * (0.2 + 0.6 * noise(n * 7.7))), j = Math.floor((((since * 1.6 + noise(n * 3.1)) % 1)) * rows.length);
      for (let d = 0; d < 3; d++) if ((rows[j + d]?.[i] ?? '.') !== '.') px.rect(d === 2 ? light : colour, left + i * sc, top + (j + d) * sc, sc, sc);
    }
  }
  if (head > 0 && tail < 1) {
    // out of the lip and down, in an arc: its edge, then the stream, then the light running down it
    const many = Math.max(2, Math.ceil(Math.max(Math.abs(falls.x - lip.x), falls.y - lip.y))), at = (n) => { const k = n / many; return [Math.round(lip.x + (falls.x - lip.x) * Math.min(1, k * 1.5)), Math.round(lip.y + (falls.y - lip.y) * k ** 1.6)]; };
    const first = Math.floor(many * tail), last = Math.ceil(many * head);
    for (let n = first; n <= last; n++) { const [x, y] = at(n); px.rect(edge, x - 3, y - 1, 7, 3); }
    for (let n = first; n <= last; n++) { const [x, y] = at(n); px.rect(colour, x - 2, y - 1, 5, 3); }
    for (let n = first; n <= last; n++) { const [x, y] = at(n); if ((((n - t * 60) % 14) + 14) % 14 < 6) px.rect(light, x - 1, y, 2, 2); }
    if (head === 1) for (let n = 0; n < 6; n++) {
      // drops thrown out where it lands, low, or it would look like a fountain
      const life = (since * 2.6 + n / 6) % 1, side = n % 2 ? 1 : -1, x = falls.x + side * (4 + life * (8 + n * 1.5)), y = falls.y + 1 - Math.sin(life * Math.PI) * (2 + n * 0.5);
      px.rect(edge, Math.round(x) - 1, Math.round(y) - 1, 4, 4); px.rect(n % 3 ? colour : light, Math.round(x), Math.round(y), 2, 2);
    }
  }
  if (pour.jug) { const { rows, x, y, k, angle, ax, ay, flip } = pour.jug; warped(px, rows, x - ax * 3, y - ay * 3, 3, flip, null, k, angle, ax, ay); }
}

/**
 * Draws a meal's food, `rows`, at a mouth, `eaten` of the way through (0 to 1) from the side the
 * mouth is on (`side`, the way the food lies from it), which is `level` down it (0 its top, 1 its
 * foot): what is left of it, a round bite out of it there, with the bite's edge `pale`.
 */
function bitten(px, rows, colours, x, y, sc, k, side, eaten, level, pale) {
  const cols = Math.max(...rows.map((r) => r.length)), w = Math.max(1, Math.round(cols * k)), h = Math.max(1, Math.round(rows.length * k));
  const round = Math.max(4, h * 0.7), deep = Math.min(4, (1 - eaten) * w * 0.7);
  for (let j = 0; j < h; j++) {
    // the bite is round, as far up and down as a mouth is, and less has gone above and below it
    const v = (j + 0.5 - level * h) / round, edge = eaten > 0 ? eaten * w - deep * 0.5 + deep * Math.max(0, 1 - v * v) : 0;
    for (let i = 0; i < w; i++) {
      const near = side > 0 ? i : w - 1 - i, ch = rows[Math.min(rows.length - 1, Math.floor((j + 0.5) / k))][Math.min(cols - 1, Math.floor((i + 0.5) / k))] ?? '.';
      if (ch === '.' || ch === ' ' || near + 0.5 < edge + (ch === 'k' && eaten > 0 ? 1 : 0)) continue;   // nor is its outline left sticking out
      px.rect(eaten > 0 && near - 0.5 < edge && ch !== 'k' ? pale : colours?.[ch] || PALETTE[ch] || ch, x + i * sc, y + j * sc, sc, sc);
    }
  }
}

/** The crumbs of food of `colour`, three shades of it: of anything red, a crust's, so that nothing eaten bleeds. */
function crumbsOf(colour) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));
  return r > 90 && r > 1.6 * g && r > 1.6 * b ? ['#e8c98a', LIGHT, '#a8703a'] : [shaded(colour, 0.35), shaded(colour, 0.7), shaded(colour, -0.2)];
}

/** Draws thing `th` eating (an eat, `since` seconds in): the food coming to its mouth, from where it stands (`food`) or from the hand, and going in bites, with crumbs. */
function drawMeal(px, th, m, since, rests, food, drawn, look) {
  const now = m.again && !food ? inRound(since, MEAL_LASTS + MEAL.rest, rests) : since, drawing = food ? food.drawing : drawingOf(m.what, drawn);
  if (!drawing || now > MEAL_LASTS + 0.7) return;
  const { rows } = drawing, cols = Math.max(...rows.map((r) => r.length)), mouth = mouthOf(th), { side } = mouth;
  const mx = mouth.x + th.pose.dx - (th.pose.dip?.dx ?? 0), my = mouth.y + th.pose.dy - (th.pose.dip?.dy ?? 0);
  // no bigger than a good mouthful or four: as small things are drawn, two picture pixels to one of its own, once it is that small
  const small = Math.min(2, px.clamp(th.h * (isSomeone(th) ? 0.6 : 0.8), 26, 40) / Math.max(cols, rows.length * 0.9)), come = clamp01(now / MEAL.come), eased = come * come * (3 - 2 * come);
  const size = food ? food.sc + (small - food.sc) * eased : small * clamp01(now / 0.2), sc = size > 2 ? food.sc : 2, k = size / sc;
  if (k <= 0.05) return;
  const bites = Math.max(0, Math.min(MEAL.bites, Math.floor((now - MEAL.first) / MEAL.every) + 1)), w = Math.round(cols * k) * sc, h = Math.round(rows.length * k) * sc;
  // what is left of it is brought up to the mouth again before the next bite
  const last = MEAL.first + (bites - 1) * MEAL.every, up = bites ? bites - 1 + clamp01((now - last - 0.15) / 0.3) : 0, near = mx + side * (mouth.face ? 3 : th.drawing ? 1 : 6) - side * (up / MEAL.bites) * w;
  const above = Math.round(mouth.face ? px.clamp(h * 0.5, 3, 8) : h / 2), there = [near + (side > 0 ? 0 : -w), my - above + 1], here = food ? [food.x + food.pose.dx - w / 2, food.cy + food.pose.dy - h / 2] : [mx + side * 16 - w / 2, th.feet - th.h * 0.3 - h / 2];
  const x = Math.round(here[0] + (there[0] - here[0]) * eased), y = Math.round(here[1] + (there[1] - here[1]) * eased - Math.sin(come * Math.PI) * (food ? 14 : 0));
  const until = (MEAL.first + bites * MEAL.every - now) / MEAL.every;
  if (mouth.face && bites < MEAL.bites && come > 0.6 && until < 0.45) { px.rect(INK, Math.round(mx - 4), Math.round(my - 3), 9, 8); px.rect(RED, Math.round(mx - 2), Math.round(my), 5, 3); }   // it opens for the next bite
  if (bites < MEAL.bites) bitten(px, rows, drawing.colours ?? null, px.clamp(x, 1 - (side > 0 ? 0 : (bites / MEAL.bites) * w), 319 - w + (side > 0 ? (bites / MEAL.bites) * w : 0)), y, sc, k, side, bites / MEAL.bites, above / h, shaded(mainColour(drawing), 0.72));
  if (mouth.face && come > 0.8 && bites < MEAL.bites) {
    // held up to it: a forearm from the elbow, and a hand under the food
    const skin = look(th.look ?? th, th.index)?.S ?? PALETTE.S, left = w * (1 - bites / MEAL.bites), elbow = { x: th.x + th.pose.dx + side * (th.w / 2 - 4), y: th.top + th.pose.dy + th.h * 0.62 };
    const hand = { x: mx + side * px.clamp(left * 0.7, 9, th.w / 2 + 1), y: Math.min(elbow.y - 6, Math.max(my + 5, y + h - 1)) }, steps = Math.ceil(Math.hypot(hand.x - elbow.x, hand.y - elbow.y));
    for (const [c, r] of [[INK, 1], [skin, 0]]) {
      for (let n = 0; n <= steps; n++) px.rect(c, Math.round(elbow.x + ((hand.x - elbow.x) * n) / steps) - 1 - r, Math.round(elbow.y + ((hand.y - elbow.y) * n) / steps) - r, 3 + 2 * r, 3 + 2 * r);
      px.rect(c, Math.round(hand.x) - 3 - r, Math.round(hand.y) - 2 - r, 6 + 2 * r, 5 + 2 * r);
    }
  }
  if (!bites) return;
  const fell = now - last, crumbs = crumbsOf(mainColour(drawing));
  for (let n = 0; n < (mouth.face ? 4 : 6) && fell < 0.7; n++) {
    const cx = mx + side * (noise(n * 3.3 + bites) * 8 - 2) + side * (noise(n * 5.1) - 0.55) * 40 * fell, cy = my + 3 + n * 1.5 + (noise(n * 2.2) - 0.7) * 50 * fell + 110 * fell * fell;   // from the bite, down in front
    if (cy >= th.feet) continue;
    if (!mouth.face) px.rect(INK, Math.round(cx) - 1, Math.round(cy) - 1, 4, 4);   // not on a person, where they would look like stains on their clothes
    px.rect(crumbs[n % 3], Math.round(cx), Math.round(cy), 2, 2);
  }
}

/** Draws the clash of a fight at `at`, `k` of the way through it (0 to 1): a bang, and sparks flying off it both ways. */
function drawClash(px, { x, y }, k) {
  for (let n = 0; n < 12; n++) {
    const angle = (n / 12) * 2 * Math.PI + 0.2, far = 14 + k * (16 + noise(n * 4.7) * 16);
    for (const [c, r] of [[INK, 5], [n % 3 ? GOLD : LIGHT, 3]]) px.rect(c, Math.round(x + Math.cos(angle) * far - r / 2), Math.round(y + Math.sin(angle) * far - r / 2), r, r);
  }
  bang(px, Math.round(x), Math.round(y), Math.round(19 * (k < 0.25 ? 0.6 + k * 1.6 : 1 - (k - 0.25) * 0.4)));
}

/** The path of an orbit, a dotted line: the half behind what it goes round (`behind`), or the half in front, but for where the thing itself is. */
function drawPath(px, th, behind) {
  const { cx, cy, left, right, tall, shown } = th.orbits.path, x0 = th.x + th.pose.dx, y0 = th.cy + th.pose.dy, clear = (Math.max(th.w, th.h) * th.pose.k) / 2 + 3;
  const many = Math.max(8, Math.round((left + right) / 9));
  for (let n = 0; n <= many * shown; n++) {
    const angle = (behind ? Math.PI : 0) + ((n + 0.5) / (many + 1)) * Math.PI, cos = Math.cos(angle), x = Math.round(cx + cos * (cos > 0 ? right : left)), y = Math.round(cy + Math.sin(angle) * tall);
    if (Math.hypot(x - x0, y - y0) < clear) continue;
    px.rect(INK, x - 2, y - 2, 4, 4); px.rect(LIGHT, x - 1, y - 1, 2, 2);
  }
}

/** Draws thing `th` turning from what it `was`: from its feet up, letter by letter, its box growing or shrinking to the new one's, with a bright edge where it turns. */
function turning(px, th, x, y, flip, was, now) {
  const { sc } = th, { k } = th.was, w = Math.max(1, Math.round(th.w / sc)), h = Math.max(1, Math.round(th.h / sc));
  const sample = ({ rows, colours }, u, v) => {
    const cols = Math.max(...rows.map((r) => r.length)), i = Math.min(cols - 1, Math.floor(u * cols)), ch = rows[Math.min(rows.length - 1, Math.floor(v * rows.length))][flip ? cols - 1 - i : i];
    return ch === undefined || ch === '.' || ch === ' ' ? null : colours?.[ch] || PALETTE[ch] || ch;
  };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const past = k * 1.2 - ((1 - (j + 0.5) / h) * 0.7 + noise(i * 31.7 + j * 17.3) * 0.3), c = sample(past > 0 ? now : was, (i + 0.5) / w, (j + 0.5) / h);
    if (c) px.rect(past > 0 && past < 0.12 ? (noise(i * 7.1 + j) > 0.4 ? LIGHT : GOLD) : c, x + i * sc, y + j * sc, sc, sc);
  }
}

/** The sparkles that go round a thing as it turns into another, rising with it: those behind it (`behind`), or those in front. */
function drawSparkles(px, th, behind) {
  const { since } = th.was;
  if (since > LASTS.tremble + LASTS.turn + 0.3) return;
  const k = clamp01((since - 0.05) / (LASTS.tremble + LASTS.turn)), many = 14, wide = th.w / 2 + 8;
  for (let n = 0; n < many; n++) {
    const angle = since * 7 - n * 0.42, trail = n / many, up = k * (th.h + 14) - trail * 26;
    if (Math.sin(angle) < 0 !== behind || up < 0 || up > th.h + 12) continue;
    const x = Math.round(th.x + th.pose.dx + Math.cos(angle) * wide), y = Math.round(th.feet + th.pose.dy - up + Math.sin(angle) * 5), big = n < 5;
    if (big) { px.rect(INK, x - 3, y - 1, 7, 3); px.rect(INK, x - 1, y - 3, 3, 7); px.rect(n % 2 ? GOLD : LIGHT, x - 2, y, 5, 1); px.rect(n % 2 ? GOLD : LIGHT, x, y - 2, 1, 5); } else { px.rect(INK, x - 1, y - 1, 4, 4); px.rect(n % 2 ? LIGHT : GOLD, x, y, 2, 2); }
  }
}

/**
 * By a thing held still once it has turned, what it was, and an arrow from the one to the other: a
 * still of the new thing alone would not say it had been anything else. It stands beside it where
 * that spot is free, or else over it.
 */
function drawWas(px, th, look, things) {
  const { was } = th, rows = was.drawing?.rows ?? [], cols = Math.max(1, ...rows.map((r) => r.length)), others = [...things.values()].filter((o) => o !== th && o.up === th.up);
  // as big as it was where there is room for it, or else small, and beside it where that spot is free
  const as = (sc, k) => ({ sc, k, w: Math.round(cols * k) * sc, h: Math.round(rows.length * k) * sc }), small = as(2, Math.min(1, 26 / Math.max(cols, rows.length)));
  const beside = [as(th.sc, 1), small].flatMap((size) => [-1, 1].map((dir) => ({ ...size, dir, x: th.x + dir * (th.w / 2 + 25 + size.w / 2) })))
    .find(({ x, w }) => x - w / 2 > 0 && x + w / 2 < 320 && !others.some((o) => Math.abs(o.x - x) < (o.w + w) / 2 + 2));
  const { sc, k, w, h } = beside ?? small, x = beside ? beside.x : px.clamp(th.x, 4 + w / 2, 316 - w / 2);
  const y = beside ? (th.up ? th.cy : th.feet - h / 2) : Math.max(4 + h / 2, th.top - 22 - h / 2);
  if (rows.length) {
    const own = look(was.look, th.index), ax = Math.floor(cols / 2), ay = Math.floor(rows.length / 2);
    warped(px, rows, Math.round(x - (cols * sc) / 2), Math.round(y - (rows.length * sc) / 2), sc, isFlipped(th), own || was.drawing.colours ? { ...was.drawing.colours, ...own } : null, k, 0, ax, ay);
  }
  // the sparkles it turned in
  for (const [n, [a, b]] of [[-0.62, 0.12], [0.6, -0.08], [0.72, 0.55], [-0.35, -0.16], [0.2, -0.2]].entries()) {
    const sx = Math.round(px.clamp(th.x + a * (th.w + 6), 4, 315)), sy = Math.round(Math.max(4, th.top + b * th.h));
    px.rect(INK, sx - 3, sy - 1, 7, 3); px.rect(INK, sx - 1, sy - 3, 3, 7); px.rect(n % 2 ? GOLD : LIGHT, sx - 2, sy, 5, 1); px.rect(n % 2 ? GOLD : LIGHT, sx, sy - 2, 1, 5);
  }
  // the arrow, along to it or down to it
  const ax = Math.round(beside ? th.x + beside.dir * (th.w / 2 + 13) : x), ay = Math.round(beside ? (th.up ? y : th.feet - Math.max(12, Math.min(th.h, h) / 2)) : y + h / 2 + 10), dir = beside ? -beside.dir : 0;
  for (const [c, r] of [[INK, 1], [GOLD, 0]]) for (let n = -7; n <= 7; n++) {
    const half = n < 0 ? 1 : 7 - n, a = dir ? ax + dir * n : ax - half, b = dir ? ay - half : ay + n;
    px.rect(c, a - r, b - r, (dir ? 1 : 2 * half + 1) + 2 * r, (dir ? 2 * half + 1 : 1) + 2 * r);
  }
}

/**
 * Draws a drawing's rows made `k` times as big and turned by `angle` about the letter (ax, ay),
 * which stays where it is: each letter still `sc` pixels, so a thing growing or spinning keeps
 * the one pixel size, with fewer of them while it is small. (x, y) is where its top left would
 * be drawn as it is.
 */
function warped(px, rows, x, y, sc, flip, colours, k, angle, ax, ay) {
  if (k <= 0.02) return;
  const h = rows.length, w = Math.max(...rows.map((r) => r.length)), cos = Math.cos(angle), sin = Math.sin(angle);
  const reach = Math.ceil((angle ? Math.hypot(Math.max(ax, w - ax), Math.max(ay, h - ay)) : Math.max(ax, w - ax, ay, h - ay)) * k) + 1;
  for (let v = -reach; v < reach; v++) {
    for (let u = -reach; u < reach; u++) {
      const cx = u + 0.5, cy = v + 0.5, sx = (cos * cx + sin * cy) / k + ax, sy = (-sin * cx + cos * cy) / k + ay;
      const j = Math.floor(sy), i = Math.floor(sx);
      if (j < 0 || j >= h || i < 0 || i >= rows[j].length) continue;
      const ch = rows[j][flip ? rows[j].length - 1 - i : i];
      if (ch === '.' || ch === ' ') continue;
      px.rect(colours?.[ch] || PALETTE[ch] || ch, x + (ax + u) * sc, y + (ay + v) * sc, sc, sc);
    }
  }
}

/** A line of whole letters, `sc` pixels each, from letter (i0, j0) to (i1, j1) of a drawing at (x, y). */
function blockLine(px, c, x, y, sc, i0, j0, i1, j1) {
  const n = Math.max(Math.abs(i1 - i0), Math.abs(j1 - j0), 1);
  for (let s = 0; s <= n; s++) px.rect(c, x + Math.round(i0 + ((i1 - i0) * s) / n) * sc, y + Math.round(j0 + ((j1 - j0) * s) / n) * sc, sc, sc);
}

/**
 * Draws a thing breaking, `k` of the way (0 to 1): a crack runs down it and across, then it
 * falls apart along the crack, in four pieces that tumble to the ground and lie there.
 * `whole(dx, dy)` draws the thing as it is, moved; `colours` and `flip` are its own.
 */
function breaking(px, th, k, x, y, whole, colours, flip) {
  const { sc } = th, rows = th.drawing.rows, cols = Math.max(...rows.map((r) => r.length)), seed = seedOf(th.id);
  // where the crack runs, row by row, and the row it runs across
  const crack = [];
  let at = Math.floor(cols / 2);
  for (let j = 0; j < rows.length; j++) { at = Math.max(1, Math.min(cols - 2, at + Math.round(noise(seed + j) * 2 - 1))); crack.push(at); }
  const across = Math.max(1, Math.round(rows.length * 0.45)), all = LASTS.crack + LASTS.shatter;
  const cracking = clamp01((k * all) / LASTS.crack);
  if (cracking < 1) {
    whole(0, 0);
    const down = Math.round(rows.length * Math.min(1, cracking * 1.4));
    for (let j = 0; j < down; j++) if (rows[j][crack[j]] !== '.') px.rect(INK, x + crack[j] * sc, y + j * sc, sc, sc);
    if (cracking > 0.5) {
      const reach = Math.round((cols / 2) * (cracking - 0.5) * 2), mid = crack[across];
      blockLine(px, INK, x, y, sc, mid, across, Math.max(0, mid - reach), across + 1);
      blockLine(px, INK, x, y, sc, mid, across, Math.min(cols - 1, mid + reach), across - 1);
    }
    return;
  }
  const s = clamp01((k * all - LASTS.crack) / LASTS.shatter), ground = th.up ? GROUND : th.feet;
  for (const [side, upper] of [[-1, true], [1, true], [-1, false], [1, false]]) {
    // the piece: its own letters, and nothing else
    const piece = rows.map((r, j) => [...r].map((ch, i) => ((upper ? j < across : j >= across) && (side < 0 ? i < crack[j] : i > crack[j]) ? ch : '.')).join(''));
    const used = [];
    piece.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') used.push([i, j]); }));
    if (!used.length) continue;
    const i0 = Math.min(...used.map(([i]) => i)), i1 = Math.max(...used.map(([i]) => i)), j0 = Math.min(...used.map(([, j]) => j)), j1 = Math.max(...used.map(([, j]) => j));
    const ax = Math.round((i0 + i1) / 2), ay = Math.round((j0 + j1) / 2), turn = side * (upper ? 0.6 + noise(seed + 70 + side) * 0.7 : 0.15 + noise(seed + 80 + side) * 0.2) * easeOut(s);
    const half = ((Math.abs(Math.cos(turn)) * (j1 - j0 + 1) + Math.abs(Math.sin(turn)) * (i1 - i0 + 1)) * sc) / 2;
    const drop = (ground - half - (y + (ay + 0.5) * sc)) * s * s, spread = (flip ? -side : side) * (upper ? 10 + noise(seed + 50 + side) * 10 : 3 + noise(seed + 60 + side) * 4) * easeOut(s);
    // a flipped thing is drawn the other way round, so its pieces are too
    const ix = flip ? cols - 1 - ax : ax;
    warped(px, piece, Math.round(x + spread), Math.round(y + Math.max(0, drop)), sc, flip, colours, 1, flip ? -turn : turn, ix, ay);
  }
}

/** A puff of steam (or of dark smoke): a soft circle with a grey edge, `r` big, faded by `level` (0 to 1). */
function puff(px, x, y, r, level, dark = false) {
  if (level <= 0 || r < 1) return;
  px.circle(`rgba(${dark ? '40,40,46' : '110,120,132'},${(0.6 * level).toFixed(2)})`, x, y, r + 1);
  px.circle(`rgba(${dark ? '92,92,100' : '236,240,244'},${(0.92 * level).toFixed(2)})`, x, y, r);
}

/** A comic bang: a bright star with points, `r` big, at x, y. */
function bang(px, x, y, r) {
  if (r < 2) return;
  for (const [c, grow] of [[INK, 2], ['#ff8c2a', 1], [GOLD, 0]]) {
    for (let a = 0; a < 8; a++) {
      const ang = (a * Math.PI) / 4 + Math.PI / 8, long = a % 2 ? 0.75 : 1.1;
      for (let s = 0; s <= 4; s++) px.circle(c, x + Math.cos(ang) * r * long * (0.45 + s * 0.14), y + Math.sin(ang) * r * long * (0.45 + s * 0.14), Math.max(1, (1 - s / 5) * r * 0.28) + grow);
    }
    px.circle(c, x, y, r * 0.6 + grow);
  }
  px.circle(LIGHT, x, y, Math.max(1, r * 0.3));
}

/** Flames over a thing, `k` of the way caught (0 to 1): tongues from low on it to well over its top, flickering, with dark smoke and sparks rising off them. */
function flames(t, px, th, k, x, y) {
  const base = Math.round(y + th.h * 0.62), tall = (th.h * 0.75 + 16) * k, seed = seedOf(th.id), step = 7;
  const tongues = Math.max(2, Math.round((th.w - 4) / step));
  // the smoke first, so the flames burn in front of it
  for (let n = 0; n < 5 && k > 0.3; n++) {
    const life = (t * 0.45 + n / 5) % 1;
    puff(px, Math.round(whereItIs(th).x + (noise(seed + n * 7) - 0.5) * th.w * 0.6 + Math.sin(life * 4 + n) * 5), Math.round(base - tall - 4 - life * 40), Math.round(4 + life * 7), (1 - life) * k, true);
  }
  for (let n = 0; n < tongues; n++) {
    const cx = x + 2 + (n + 0.5) * ((th.w - 4) / tongues), flick = 0.7 + 0.3 * Math.sin(t * 9 + n * 2.3 + seed) * Math.cos(t * 6.1 + n);
    const top = Math.round(base - tall * flick * (0.55 + 0.45 * noise(seed + n)) * (n === 0 || n === tongues - 1 ? 0.7 : 1)), h = base - top;
    if (h < 3) continue;
    for (let yy = top; yy < base; yy += 3) {
      const frac = (yy - top) / h, wide = 5 * Math.sqrt(frac) + 1;
      px.rect(RED, Math.round(cx - wide), yy, Math.round(wide * 2), 3);
      if (frac > 0.25) px.rect('#ff8c2a', Math.round(cx - wide * 0.65), yy, Math.max(1, Math.round(wide * 1.3)), 3);
      if (frac > 0.55) px.rect(GOLD, Math.round(cx - wide * 0.3), yy, Math.max(1, Math.round(wide * 0.6)), 3);
    }
  }
  // sparks rising off it
  for (let n = 0; n < 6 && k > 0.5; n++) {
    const life = (t * 0.8 + noise(seed + n * 3)) % 1, sx = x + noise(seed + n * 5) * th.w + Math.sin(t * 3 + n) * 3, sy = base - tall - life * 30;
    px.rect(life < 0.6 ? GOLD : '#ff8c2a', Math.round(sx), Math.round(sy), 2, 2);
  }
}

/** How light a colour (#rgb or #rrggbb) is, as WCAG measures it, and how far apart two lightnesses are. */
function lightness(colour) {
  const hex = String(colour).replace('#', ''), full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
}
const apart = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/**
 * Whether a label `where` ('ground' or 'air') is written in ink with a light shadow on place `kind`, not in cream with an ink one:
 * where what lies behind it is pale (a clean floor, a sunny sky). The middle lightness of the rows a label is written on, right
 * across, decides it, once the place is calm: ink where it stands out at least twice as well as the label's light colour does.
 */
function paleBehind(px, kind, where, sky) {
  const place = drawnPlace(px, kind, sky);
  place.pale ??= Object.fromEntries([['ground', GROUND + 4, CREAM], ['air', AIR + 3, LIGHT]].map(([at, top, light]) => {
    const { w, cells, colours } = place.calm, row = (y) => Math.floor((y - place.y) / place.scale), lights = colours.map(lightness);
    const behind = Array.from(cells.subarray(row(top) * w, (row(top + 9) + 1) * w), (c) => lights[c]).sort((a, b) => a - b), mid = behind[behind.length >> 1];
    return [at, apart(mid, lightness(INK)) >= 2 * apart(mid, lightness(light))];
  }));
  return place.pale[where];
}

/** How well a label's letters must stand out from what is behind them, and how much of that may be worse. */
const READS = { [INK]: 7, light: 3.5, share: 0.12 };
/**
 * Whether letters of `colour` in box { x, y, w, h } on a stage are lost in part of place `kind`, as it is behind them where the stage is
 * drawn closer (`shot`): half on a pavement and half on the road under it, or on grass, which neither dark letters nor light ones stand out from well.
 */
function lostOn(px, kind, sky, shot, colour, { x, y, w, h }) {
  const place = drawnPlace(px, kind, sky), { w: cols, h: rows, cells, colours } = place.calm, lights = (place.lights ??= colours.map(lightness)), mine = lightness(colour), least = READS[colour] ?? READS.light;
  const cell = (v, by, from, most) => Math.max(0, Math.min(most - 1, Math.floor((v * shot.k + by - from) / place.scale)));
  const x0 = cell(x, shot.x, place.x, cols), x1 = cell(x + w, shot.x, place.x, cols), y0 = cell(y, shot.y + shot.lift, place.y, rows), y1 = cell(y + h, shot.y + shot.lift, place.y, rows);
  let lost = 0;
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (apart(lights[cells[j * cols + i]], mine) < least) lost++;
  return lost > (x1 - x0 + 1) * (y1 - y0 + 1) * READS.share;
}

/** The least gap between a label and the picture's edge. */
const LABEL_MARGIN = 3;

/** A thing's label: as big as fits between its neighbours, down to 10 pixels. */
function labelSize(px, label, room) {
  let size = 14;
  while (size > 10 && px.textW(label, size) > room) size -= 2;
  return size;
}

/** Whether a thing is the plain card that stands for what nobody has a picture of (STAND_IN, service/bank.mjs): white, all over, inside its line. */
const isBlankCard = (th) => th.drawing?.rows?.length === 12 && th.drawing.rows.slice(1, 9).every((row) => row === 'kwwwwwwwwwwwwk');

/** Whether the plain card `th` stands still and whole at `t`, so that its name is written on it (namedCard) and nothing under it. */
const isNamedCard = (t, th) => isBlankCard(th) && t >= th.from + 0.5 && t < th.gone && th.pose.labelled && th.pose.k === 1 && !th.pose.angle && th.pose.broken === null;

/** The plain card `th` with its name written on it, as wide as that needs in `room`: blank, with its name under it, it looked like a picture that had failed to load. */
function namedCard(px, th, room) {
  const name = th.label ?? String(th.is).replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()), most = Math.max(th.w, room) - 14;
  let size = 14, lines;
  do { lines = px.wrap(name, most, size); } while ((lines.length > 2 || lines.some((line) => px.textW(line, size) > most)) && (size -= 2) > 10);
  if (size < 12) { size = 10; lines = px.wrap(name, most, size); }
  const w = Math.max(th.w, ...lines.map((line) => px.textW(line, size) + 14)), h = Math.max(th.h, lines.length * size + 12);
  const x = Math.round(px.clamp(th.x + th.pose.dx, LABEL_MARGIN + w / 2, px.W - LABEL_MARGIN - w / 2)), y = Math.max(LABEL_MARGIN, th.top + th.h - h + th.pose.dy);   // one that flies between two things in the sky had its name cut off at the top
  // in the size of pixel it is drawn in, as everything beside it is
  const left = Math.round(x - w / 2), sc = th.sc;
  px.rect(INK, left + sc, y, w - 2 * sc, h);
  px.rect(INK, left, y + sc, w, h - 2 * sc);
  px.rect(LIGHT, left + sc, y + sc, w - 2 * sc, h - 2 * sc);
  lines.forEach((line, i) => px.text(line, x, y + Math.round((h - lines.length * size) / 2) + i * size + 1, size, INK, 'center'));
}

function drawThing(t, px, th, look, index) {
  if (t < th.from) return;
  const fade = th.gone === Infinity ? 0 : px.clamp((t - th.gone) / 0.6, 0, 1), pz = th.pose;
  if (fade >= 1 || !pz.shown || (pz.flies && px.measuring)) return;
  const drop = th.grows === undefined && !px.measuring ? Math.round(px.tween(t, th.from, 0.55, -th.feet - 8, 0, 'bounce')) : 0;
  const bob = th.walking ? -Math.abs(Math.round(Math.sin(t * 14) * 2)) : 0;
  const x = Math.round(th.x - th.w / 2) + pz.dx, y = th.top + drop + bob + pz.dy;
  // a shadow, so it stands on the ground: as wide as it is drawn, and none while it is up off it
  const shadow = Math.round((th.w - 8) * Math.min(1, pz.k));
  if (!th.up && drop === 0 && pz.dy > -6 && !pz.middle && !pz.laid && shadow > 0 && pz.broken === null && fade < 0.5) px.rect('rgba(0,0,0,0.25)', Math.round(th.x - shadow / 2) + pz.dx, th.feet - 1, shadow, 2);
  if (isNamedCard(t, th)) return;   // drawn with its name on it, with the labels
  if (th.is === 'reelie') {
    const r = Math.round(th.w / 2) - 1, at = Math.round(th.x) + pz.dx, feet = th.feet + drop + bob + pz.dy;
    if (pz.k === 1 && !fade) reelie(px, at, feet, r, t, true);
    else px.zoom(pz.k * (1 - fade), at, th.up ? feet - r : feet, () => reelie(px, at, feet, r, t, true));
  } else {
    // one that leaves goes a pixel at a time, with nothing painted over what is behind it
    const thin = (rows) => (fade && rows ? thinned(rows, fade) : rows), out = th.breathes && (t / BREATH + index * 0.37) % 1 > 0.5;
    const drawing = fade ? { ...th.drawing, rows: thin(th.drawing.rows) } : out ? { ...th.drawing, rows: breathedOut(th.drawing.rows) } : th.drawing, posed = thin(pz.rows) ?? drawing.rows, own = th.rows ? null : look(th.look ?? th, index), flip = pz.flip ?? isFlipped(th);
    const coloursOf = (d, looks) => (looks || d.colours ? { ...d.colours, ...looks } : null), colours = coloursOf(drawing, own);
    const whole = (dx, dy) => px.sprite(posed, x + dx, y + dy, th.sc, flip, colours);
    if (th.was && th.was.k < 1) {
      if (th.was.drawing) turning(px, th, x, y, flip, { rows: th.was.drawing.rows, colours: coloursOf(th.was.drawing, th.was.look.rows ? null : look(th.was.look, index)) }, { rows: drawing.rows, colours });
      else if (th.was.k < 0.5) reelie(px, Math.round(th.x) + pz.dx, y + th.h, Math.round(th.was.w / 2) - 1, t, false);
      else whole(0, 0);
    } else if (pz.broken !== null) breaking(px, th, pz.broken, x, y, whole, colours, flip);
    else if (th.stays && !pz.angle && Math.abs(pz.k - STAYS / th.sc) < 1e-6) {
      // shrunk, and staying: whole letters again, so it is as crisp as it was
      px.sprite(posed, x + Math.round((th.w * (1 - pz.k)) / 2), y + Math.round((th.h * (1 - pz.k)) / (th.up ? 2 : 1)), STAYS, flip, colours);
    } else if (pz.k !== 1 || pz.angle) {
      // grows and shrinks from its feet (or its middle, up in the air, or going round something); turns about its middle
      const cols = Math.round(th.w / th.sc), rows = Math.round(th.h / th.sc), round = pz.angle !== 0 || (th.up && !pz.laid) || pz.middle === true;
      warped(px, posed, x, y, th.sc, flip, colours, pz.k, pz.angle, Math.floor(cols / 2), round ? Math.floor(rows / 2) : rows);
    } else if (pz.lean) {
      // leaning into a fight, or back from one: each row of it a letter or two further over, the higher it is
      const rows = drawing.rows.length;
      drawing.rows.forEach((row, j) => px.sprite([row], x + Math.round(pz.lean * (1 - (j + 1) / rows)) * th.sc, y + j * th.sc, th.sc, flip, colours));
    } else whole(0, 0);
  }
}


/**
 * Many of `m.what` falling from the top of the picture, or from thing `from` (a cloud, a
 * tree), down to the ground, again and again until the scene ends, `since` seconds after the
 * move. Rain, snow and confetti are drawn as the weather is; anything else as its picture,
 * small, a heavy thing (taller than it is wide) falling fast and straight and a light one
 * drifting and turning.
 */
function falling(t, px, m, i, since, from, drawn) {
  const kind = weatherOf(m.what), drawing = kind ? null : drawingOf(m.what, drawn);
  if ((!kind && !drawing) || (px.measuring && !from)) return;
  const cols = drawing ? Math.max(...drawing.rows.map((r) => r.length)) : 1, rowsN = drawing ? drawing.rows.length : 1;
  const heavy = kind === 'rain' || (drawing && rowsN > cols * 1.15), speed = kind === 'rain' ? 230 : heavy ? 140 : kind === 'snow' ? 34 : 44;
  const many = Math.round((kind === 'rain' ? 42 : kind ? 34 : 11) * (from ? 0.4 : 1));
  const left = from ? from.x - from.w / 2 - 4 : 0, wide = from ? from.w + 8 : 320;
  const top = from ? Math.round(from.up ? from.top + from.h * 0.7 : from.top + from.h * 0.3) : -10, span = GROUND - top + 10;
  for (let n = 0; n < many; n++) {
    const start = noise(n * 3.7 + i) * (heavy ? 0.5 : 1.6), go = since - start;
    if (go < 0) continue;
    const fallen = go * speed * (0.85 + 0.3 * noise(n * 1.3)), round = Math.floor(fallen / span), y = top + (fallen % span);
    const lane = left + ((n + noise(n + i * 7 + round * 3)) / many) * wide;
    const x = lane + (kind === 'rain' ? (y - top) * 0.12 : heavy ? 0 : Math.sin(go * 2.2 + n) * 6);
    if (kind === 'rain') {
      if (y > GROUND - 3) { px.rect('#cfe6f2', Math.round(x) - 2, GROUND - 2, 5, 1); continue; }   // a splash where it lands
      px.rect('#2f6fa8', Math.round(x), Math.round(y), 3, 9); px.rect('#9fd4f5', Math.round(x) + 1, Math.round(y) + 1, 1, 7);
    } else if (kind === 'snow') {
      px.rect('#9fb3c8', Math.round(x) - 2, Math.round(y) - 1, 5, 3); px.rect('#9fb3c8', Math.round(x) - 1, Math.round(y) - 2, 3, 5);
      px.rect(LIGHT, Math.round(x) - 1, Math.round(y), 3, 1); px.rect(LIGHT, Math.round(x), Math.round(y) - 1, 1, 3);
    } else if (kind === 'confetti') {
      const turn = Math.floor(go * 9 + n) % 3;
      px.rect(['#ffcc4d', '#55d6be', '#d63a3a', '#8e5bd6', '#ff8c2a', '#3fa34d'][n % 6], Math.round(x), Math.round(y), [4, 2, 1][turn], [1, 2, 4][turn]);
    } else {
      // small: two picture pixels to one of its own, and no more than 8 of them across
      const k = Math.min(1, 8 / Math.max(cols, rowsN));
      warped(px, drawing.rows, Math.round(x - cols), Math.round(y - rowsN), 2, n % 2 === 1, drawing.colours ?? null, k, heavy ? 0 : Math.sin(go * 3 + n) * 0.6, Math.floor(cols / 2), Math.floor(rowsN / 2));
    }
  }
}

/** The least that steam, or whatever rises from a thing, may rise and still be seen to. */
const LEAST = 24;
/** How far up something that would go `far` over row `from` may go, `big` itself: all the way in the whole picture, and drawn closer no further than is seen. */
const roomOver = (px, from, far, big) => (px.measuring ? LEAST : px.top > 0 ? Math.max(LEAST, Math.min(far, from - px.top - big)) : far);

/** What goes on round a thing for as long as it is there. */
const AROUND = ['glow', 'rise', 'burn', 'fall'];
/**
 * Draws what happens to thing `th` behind it (`behind`, true) or over it: the moves `on` it
 * whose pictures are not the thing itself (a glow, flames, a burst, puffs rising), and the
 * marks of what it does (a launch's fire and smoke, a shake's lines, a cheer's stars).
 */
function drawEvents(t, px, p, times, things, behind, drawn, still) {
  p.moves.forEach((m, i) => {
    const at = times[i], since = still && t >= at && !m.over ? HELD[m.do] ?? t - at : t - at, rests = still ? Infinity : restsAt(p, times, i);
    if (since < 0 || wentWith(p.moves, times, t, i)) return;
    const th = things.get(m.on ?? m.who);
    // nothing goes on round a thing that has gone: a fire burnt on where a log had been (25 Dec 2026)
    if (th && AROUND.includes(m.do) && (t >= th.gone + 0.3 || (th.pose.shown === false && t >= th.from))) return;
    if (m.do === 'fall' && !behind) { if (th) falling(t, px, m, i, since, th, drawn); else px.unmoved(() => falling(t, px, m, i, since, null, drawn)); }
    if (m.do === 'cheer' && m.who === undefined) {
      if (!behind) for (const one of things.values()) if (isSomeone(one)) cheered(t, px, one, at, rests);
      return;
    }
    if (!th || t < th.from || (th.grows !== undefined && t < th.grows)) return;
    const x = Math.round(th.x - th.w / 2) + th.pose.dx, y = th.top + th.pose.dy;
    if (m.do === 'glow' && behind) {
      const k = clamp01(since / 0.3), on = whereItIs(th), r = Math.round(Math.max(on.w, on.h) * 0.62 + 6), cx = Math.round(on.x), cy = Math.round(on.cy);
      for (const [rr, a] of [[r + 10, 0.16], [r + 3, 0.2], [r - 5, 0.24]]) px.circle(`rgba(255,226,110,${(a * k).toFixed(2)})`, cx, cy, rr);
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4, from = r + 2, long = (6 + Math.round(2 * Math.sin(Math.min(t, at + rests) * 6 + a))) * k;
        for (let s = 0; s < long; s += 3) px.rect(GOLD, Math.round(cx + Math.cos(ang) * (from + s)) - 1, Math.round(cy + Math.sin(ang) * (from + s)) - 1, 3, 3);
      }
    }
    if (m.do === 'rise' && behind) {
      // a picture rises fewer at a time and further, so each is seen by itself
      const drawing = m.what === undefined ? null : drawingOf(m.what, drawn), seed = seedOf(th.id), many = drawing ? 4 : 7, sway = drawing ? 9 : 6, on = whereItIs(th);
      const up = roomOver(px, on.top, drawing ? 64 : 46, drawing ? 16 : 10);
      for (let n = 0; n < many; n++) {
        const life = (since * 0.55 + n / many) % 1, born = since - life / 0.55;
        if (born < 0 || born > rests) continue;
        const px0 = on.x + (noise(seed + n) - 0.5) * on.w * (drawing ? 0.7 : 0.4) + Math.sin(life * 5 + n) * sway, py0 = on.top + 2 - life * up;
        if (drawing) {
          // as small as what falls or bursts out: eight of its pixels at most, two to one, as a send's icon is
          const cols = Math.max(...drawing.rows.map((r) => r.length)), rowsN = drawing.rows.length, k = Math.min(1, 8 / Math.max(cols, rowsN));
          if (life < 0.85) warped(px, drawing.rows, Math.round(px0 - cols), Math.round(py0 - rowsN * 2), 2, false, drawing.colours ?? null, k, 0, Math.floor(cols / 2), rowsN);
        } else puff(px, Math.round(px0), Math.round(py0), Math.round(3 + life * 7), 1 - life);
      }
    }
    if (m.do === 'launch' && th.pose.flies && px.measuring) return;
    if (m.do === 'launch' && behind && th.pose.shown !== false) {
      const { wide, fire, dir, rumble } = liftOff(th, drawn), climbing = since > rumble, seed = seedOf(th.id);
      if (fire) {
        // smoke billowing out along the ground (not where it starts up in the sky), then a trail behind it
        if (!th.up) for (let n = 0; n < 8; n++) {
          const k = clamp01(since / 1.2), side = n % 2 ? 1 : -1, spread = (8 + n * 5) * k;
          puff(px, Math.round(th.x + side * spread), th.feet - 4 - (n % 3) * 3, Math.round(4 + 5 * k), clamp01(1 - (since - 2.2) / 1.6));
        }
        if (climbing) for (let n = 0; n < 6; n++) puff(px, Math.round(th.x + Math.sin(n * 2 + seed) * 3), Math.round(th.feet + th.pose.dy + n * 12), 4 + n, clamp01(1 - (since - 1.2 - n * 0.15) / 1.8));
      } else if (climbing && wide && calledOneOf(th, HAS_ENGINE)) for (let n = 0; n < 4; n++) puff(px, Math.round(x + (dir < 0 ? th.w + n * 6 : -n * 6)), Math.round(y + th.h * 0.6 + n * 2), 2 + n, clamp01(0.9 - n * 0.2));
    }
    if (behind) return;
    if (m.do === 'launch' && th.pose.shown !== false && liftOff(th, drawn).fire) {
      // its fire, under it
      const flick = 0.75 + 0.25 * Math.sin(t * 31), long = Math.round((since < LASTS.rumble ? 10 : 26) * flick), fx = Math.round(th.x) + th.pose.dx, fy = th.feet + th.pose.dy - 2;
      const half = Math.max(4, Math.round(th.w / 6));
      for (const [c, wide, k] of [[RED, half + 2, 1], ['#ff8c2a', half, 0.8], [GOLD, Math.max(2, half - 2), 0.55], [LIGHT, Math.max(1, half - 4), 0.3]]) {
        for (let yy = 0; yy < Math.round(long * k); yy += 3) { const w = Math.max(1, Math.round(wide * (1 - yy / (long * k + 1)))); px.rect(c, fx - w, fy + yy, w * 2, 3); }
      }
    }
    if (m.do === 'burn') flames(t, px, th, clamp01(since / 0.8), x, y);
    if (m.do === 'burst') bursting(px, m, th, since, rests, drawn);
    if (m.do === 'crash' && since >= LASTS.rush && since < LASTS.rush + 1.2) {
      const into = things.get(m.to);
      if (!into) return;
      const dir = Math.sign(into.x - th.x) || 1, k = (since - LASTS.rush) / 0.5, hx = Math.round(into.x - dir * (into.w / 2)), hy = Math.round(Math.max(th.top, into.top) + Math.min(th.h, into.h) * 0.45);
      if (k < 1.4) bang(px, hx, hy, Math.round(20 * (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 1.2)));
      // bits knocked off, flying up and falling to the ground
      for (let n = 0; n < 8; n++) {
        const tt = since - LASTS.rush, ang = -Math.PI / 2 + (noise(n * 5.3) - 0.5) * 2.4, v = 50 + noise(n * 2.9) * 50;
        const bx = hx + Math.cos(ang) * v * tt, by = Math.min(GROUND - 2, hy + Math.sin(ang) * v * tt + 160 * tt * tt);
        px.rect(INK, Math.round(bx) - 1, Math.round(by) - 1, 4, 4); px.rect(n % 2 ? '#c9ced6' : GOLD, Math.round(bx), Math.round(by), 2, 2);
      }
    }
    if ((m.do === 'shake' || m.do === 'crash') && th.pose.shaking && th.pose.shown) {
      // lines either side, as a thing shaking is drawn, as long as the thing is big
      const long = Math.round(Math.max(12, Math.min(26, th.h * 0.45)));
      for (const side of [-1, 1]) {
        for (const off of [4, 9]) {
          const h = off === 9 ? Math.round(long * 0.7) : long, lx = Math.round(th.x + th.pose.dx + side * (th.w / 2 + off)) - 1, ly = Math.round(th.cy - h / 2);
          px.rect(INK, lx - 1, ly - 1, 4, h + 2); px.rect(LIGHT, lx, ly, 2, h);
        }
      }
    }
    if (m.do === 'cheer') cheered(t, px, th, at, rests);
    if (m.do === 'spin' && th.pose.shown && since < Math.ceil(rests / 1.4) * 1.4) {
      // two curved arrows round it, going round with it, as a turning thing is drawn
      const r = Math.round(Math.max(th.w, th.h) / 2 + 6), cx = Math.round(th.x + th.pose.dx), cy = Math.round(th.cy + th.pose.dy), turn = th.pose.angle;
      for (const half of [0, Math.PI]) {
        for (let a = 0; a < 1.3; a += 0.12) { const ang = turn + half + a; px.rect(INK, Math.round(cx + Math.cos(ang) * r) - 2, Math.round(cy + Math.sin(ang) * r) - 2, 4, 4); }
        for (let a = 0; a < 1.3; a += 0.12) { const ang = turn + half + a; px.rect(LIGHT, Math.round(cx + Math.cos(ang) * r) - 1, Math.round(cy + Math.sin(ang) * r) - 1, 2, 2); }
        const tip = turn + half + 1.35, tx = Math.round(cx + Math.cos(tip) * r), ty = Math.round(cy + Math.sin(tip) * r);
        px.rect(INK, tx - 3, ty - 3, 7, 7); px.rect(LIGHT, tx - 2, ty - 2, 5, 5);
      }
    }
    if (m.do === 'beat' && th.pose.shown) {
      // short lines out from it on each beat, as a throbbing thing is drawn
      const c = inRound(since, 0.9, rests);
      if (c < 0.18 || (c > 0.26 && c < 0.4)) {
        const cx = Math.round(th.x), cy = Math.round(th.cy), r = Math.round(Math.max(th.w, th.h) / 2 + 5);
        for (const ang of [-2.6, -3.14, 2.6, -0.55, 0, 0.55]) {
          for (let d = 0; d < 8; d += 2) px.rect(INK, Math.round(cx + Math.cos(ang) * (r + d)) - 2, Math.round(cy + Math.sin(ang) * (r + d)) - 2, 4, 4);
          for (let d = 0; d < 8; d += 2) px.rect(LIGHT, Math.round(cx + Math.cos(ang) * (r + d)) - 1, Math.round(cy + Math.sin(ang) * (r + d)) - 1, 2, 2);
        }
      }
    }
  });
}

/** The name on the stage of a thing that move `i` puts there by its name alone. */
const broughtBy = (i) => `put ${i}`;
/** How long a thing takes to be put on another, in seconds. */
const HOP = 0.8;
/** What a thing is put on, by the words of its name: somebody lies in it, or sits on it; it goes in at the top; or it lies flat against it. */
const BEDS = ['bed', 'beds', 'cot', 'crib', 'mattress', 'bunk', 'stretcher', 'hammock'], SEATS = ['chair', 'armchair', 'sofa', 'couch', 'settee', 'bench', 'stool', 'toilet', 'wheelchair', 'throne', 'seat', 'pew'];
const INTO = ['bin', 'basket', 'bag', 'suitcase', 'wheelbarrow', 'trolley', 'pram', 'pushchair', 'box', 'bucket', 'pail', 'jug', 'bowl', 'cup', 'mug', 'glass', 'jar', 'pan', 'saucepan', 'pot', 'bath', 'bathtub', 'sink', 'basin', 'tub', 'vase', 'tank', 'barrel', 'pool', 'nest', 'boat', 'crate', 'skip'];
const FLAT = ['rug', 'carpet', 'mat', 'doormat', 'floor', 'lawn', 'grass', 'path', 'road', 'field', 'map', 'letter', 'document', 'paper', 'form', 'page', 'envelope', 'parcel', 'poster', 'wall', 'door', 'window', 'noticeboard', 'whiteboard', 'screen', 'stain', 'spill', 'puddle', 'patch', 'burn', 'wound', 'cut', 'graze', 'bruise',
  'knee', 'arm', 'leg', 'foot', 'hand', 'finger', 'thumb', 'skin', 'ear', 'head', 'forehead', 'neck', 'back', 'nose', 'ankle', 'wrist', 'shirt', 'dress', 'jumper', 'trousers', 'tie', 'coat', 'jacket', 'tablecloth'];
/** What is put flat against a thing, a lid that never goes in, and what goes on somebody's head, or over their face. */
const STICKS = ['plaster', 'bandage', 'dressing', 'sticker', 'label', 'stamp', 'poster', 'sign', 'notice', 'badge', 'patch', 'tape', 'cloth', 'towel', 'flannel', 'wipe', 'sponge', 'compress', 'blanket', 'padlock', 'lock', 'magnet', 'ticket', 'tag'];
const LIDS = ['lid', 'cover', 'cork', 'foil', 'film', 'clingfilm'], HATS = ['hat', 'cap', 'helmet', 'crown', 'wig', 'beanie', 'hood', 'headphones', 'headset', 'defenders'], FACE = ['goggles', 'glasses', 'mask', 'sunglasses', 'spectacles', 'blindfold', 'visor', 'respirator'];
/** What drinks up what is spilt on it, by the words of its name: it is stained, where anything else is run down and off. */
const SOAKS = ['rug', 'carpet', 'mat', 'sofa', 'couch', 'armchair', 'mattress', 'cushion', 'pillow', 'curtain', 'curtains', 'blanket', 'duvet', 'sheet', 'tablecloth', 'cloth', 'towel', 'shirt', 'blouse', 'dress', 'skirt', 'trousers', 'jeans', 'jumper', 'tie', 'coat', 'jacket', 'uniform', 'sock', 'socks'];
const soaks = (th) => Boolean(th.drawing) && !isSomeone(th) && calledOneOf(th, SOAKS);

/**
 * Where thing `th` comes to rest on thing `on`: the middle of it (x), its feet, how big it is drawn there (k), whether it is
 * `inside`, behind the rim, and its `drawing` there where that is another than it had: somebody in bed, or sat down.
 */
function restsOn(th, on) {
  const sc = th.sc, someone = isSomeone(th) && th.drawing, onSomeone = isSomeone(on), fits = (share) => Math.max(0.35, Math.min(1, (on.w * share) / th.w));
  if (someone && on.drawing && calledOneOf(on, BEDS)) { const lying = inBed(th.drawing, on.drawing); return { x: on.x, feet: on.top + (lying.deep + 1) * on.sc, k: 1, drawing: lying.drawing }; }
  if (someone && calledOneOf(on, SEATS)) return { x: on.x, feet: on.feet, k: 1, drawing: seated(th.drawing) };
  const flat = (at, share) => { const k = fits(share), h = th.h * k; return { x: on.x, feet: Math.round(Math.min(on.feet, on.top + on.h * at + h / 2)), k }; };
  if (onSomeone && calledOneOf(th, FACE)) return flat(0.27, 0.8);
  if (onSomeone && calledOneOf(th, HATS)) { const k = fits(0.95); return { x: on.x, feet: Math.round(on.top + on.h * 0.2), k }; }
  if (onSomeone) return flat(0.58, 0.7);
  if (!someone && !calledOneOf(th, LIDS) && calledOneOf(on, INTO)) { const k = fits(0.62); return { x: on.x, feet: Math.round(on.top + Math.min(th.h * k * 0.5, on.h * 0.6)), k, inside: true }; }
  if (!someone && (on.up || calledOneOf(on, FLAT) || calledOneOf(th, STICKS))) return flat(0.5, on.stain ? 0.42 : 0.62);   // with the stain it is on still seen round it
  const k = someone ? 1 : fits(0.85), feet = Math.round(on.top + Math.min(th.h * k * 0.3, on.h * 0.25) + sc);
  return feet - th.h * k < 2 && !someone ? flat(0.5, 0.62) : { x: on.x, feet: Math.max(feet, Math.min(on.feet, th.h * k + 2)), k };
}

/** Puts thing `th` where its `put` says at time t: over to it in a hop, and then on it, going where it goes and away with it. */
function setDown(t, th, still) {
  const { on, at, x, feet, drops } = th.put, k = still || drops ? 1 : clamp01((t - at) / HOP), go = k * k * (3 - 2 * k), rest = restsOn(th, on);
  if (k === 1 && rest.drawing) {
    th.drawing = rest.drawing;
    th.w = Math.max(...rest.drawing.rows.map((r) => r.length)) * th.sc; th.h = rest.drawing.rows.length * th.sc;
  }
  th.put.rests = rest.feet;
  th.put.inside = rest.inside === true && (k === 1 && (!drops || t - at > 0.3));
  th.x = Math.round(x + (rest.x - x) * go);
  th.feet = Math.round(feet + (rest.feet - feet) * go - Math.sin(k * Math.PI) * Math.max(0, Math.min(24, Math.min(feet, rest.feet) - th.h - 2)));
  th.top = th.feet - th.h;
  th.up = on.up; th.base = on.feet;
  th.gone = Math.min(th.gone, on.gone); th.from = Math.max(th.from, on.from);
  const card = isBlankCard(th);   // what nobody has a picture of is known by its name alone, wherever it is
  if (!card) th.pose.k *= 1 + (rest.k - 1) * go;
  th.cy = th.feet - (th.h * th.pose.k) / 2;
  th.pose.laid = true;
  if (k === 1) { th.pose.dx += on.pose.dx; th.pose.dy += on.pose.dy; }
  if (!on.pose.shown) th.pose.shown = false;
  if (card ? !on.pose.shown : k < 1 || on.label) th.pose.labelled = false;
}

/** The letters a drawing changed here has for the colours it is given: none a drawing's own. */
const OWN_INK = ['\uE000', '\uE001', '\uE002'];
const inBeds = new WeakMap(), sat = new WeakMap();

/** Somebody (`drawing`) in bed `bed`: their head on its pillow, which is its paler end, and its covers drawn up over them; and how `deep` the bed's top is, in rows from the bed's own. */
function inBed(drawing, bed) {
  if (!inBeds.has(bed.rows)) inBeds.set(bed.rows, new WeakMap());
  const known = inBeds.get(bed.rows);
  if (known.has(drawing.rows)) return known.get(drawing.rows);
  const cols = Math.max(...bed.rows.map((r) => r.length)), at = (i, j) => bed.rows[j]?.[i] ?? '.', drawn = (ch) => ch !== '.' && ch !== ' ' && ch !== 'k';
  const colour = (ch) => String(bed.colours?.[ch] || PALETTE[ch] || ch), mid = Math.floor(cols * 0.55), top = Math.max(0, bed.rows.findIndex((_, j) => drawn(at(mid, j))));
  const pale = (from, to) => { let sum = 0, n = 0; for (let j = top; j < top + 3; j++) for (let i = from; i < to; i++) if (drawn(at(i, j))) { sum += lightness(colour(at(i, j))); n++; } return n ? sum / n : 0; };
  const right = pale(Math.floor(cols * 0.75), cols - 1) > pale(1, Math.floor(cols * 0.25)) + 0.05, cover = colour(at(mid, top));
  // the head, turned onto its back: each row of it a column, the top of the head to the pillow's end
  const neck = Math.max(6, Math.round(drawing.rows.length * 0.38)), wide = Math.max(...drawing.rows.map((r) => r.length)), long = cols - 3;
  const canvas = Array.from({ length: wide }, () => Array(long).fill('.'));
  for (let j = 0; j < neck; j++) for (let i = 0; i < wide; i++) { const ch = drawing.rows[j][i] ?? '.'; if (ch !== ' ') canvas[wide - 1 - i][j] = ch; }
  while (canvas.length && canvas.at(-1).every((ch) => ch === '.')) canvas.pop();
  while (canvas.length && canvas[0].every((ch) => ch === '.')) canvas.shift();
  // and the covers over the rest of them: up over the shoulders, and lower to the feet
  const high = canvas.length;
  for (let i = neck - 1; i < long; i++) {
    const k = (i - neck + 1) / (long - neck), up = Math.round(high * (0.66 - 0.3 * k) * Math.min(1, (i - neck + 2.5) / 3) * Math.min(1, (long - i + 0.5) / 2.5));
    for (let j = high - up; j < high; j++) canvas[j][i] = j === high - up || i === long - 1 || i === neck - 1 ? 'k' : j === high - up + 1 ? OWN_INK[1] : OWN_INK[0];
  }
  const rows = canvas.map((r) => (right ? [...r].reverse() : r).join(''));
  const out = { deep: top, drawing: { rows, colours: { ...drawing.colours, [OWN_INK[0]]: cover, [OWN_INK[1]]: shaded(sixOf(cover), 0.3) } } };
  known.set(drawing.rows, out);
  return out;
}

/** Somebody sat down, from in front: as they are, less some of the length of their legs. */
function seated(drawing) {
  if (!sat.has(drawing.rows)) { const n = drawing.rows.length, from = Math.round(n * 0.76); sat.set(drawing.rows, { ...drawing, rows: drawing.rows.filter((_, j) => j < from || j >= from + Math.round(n * 0.14)) }); }
  return sat.get(drawing.rows);
}

/** A colour (#rgb or #rrggbb) as #rrggbb. */
const sixOf = (colour) => (colour.length === 4 ? `#${[...colour.slice(1)].map((c) => c + c).join('')}` : colour);
/** How far apart two colours are, 0 to 441. */
const farApart = (a, b) => Math.hypot(...[1, 3, 5].map((i) => parseInt(sixOf(a).slice(i, i + 2), 16) - parseInt(sixOf(b).slice(i, i + 2), 16)));

/** Whether a patch of colour `fill` would hardly show on a drawing, it being much the colour of the thing itself: wine on a red rug. */
const isLost = (drawing, fill) => farApart(mainColour(drawing), fill) < 130;
/** Whether stain `kind` (STAINS) would hardly show on `drawing`. */
const stainLost = (drawing, kind) => isLost(drawing, STAINS[kind][0]);
/**
 * What stage `p` has on thing `th` (one of its things) from the start or by its end, of STAINS: its own stain, or what is
 * poured on it, if it soaks that up. Null for none.
 */
const stainOn = (p, th) => {
  if (th.stain) return Object.hasOwn(STAINS, th.stain) ? th.stain : null;
  const poured = calledOneOf(th, SOAKS) && !isSomeone(th) ? p.moves.find((m) => m?.do === 'pour' && m.to === th.id) : null, kind = poured && (stainOf(poured.what) ?? stainOf(p.things.find((one) => one?.id === poured.from)?.is));
  return kind ?? null;
};

const stains = new WeakMap();
/**
 * A drawing with a stain on it, `[fill, rim]`, spread `level` of the way (0 to 1): a patch with an uneven edge in the middle
 * of it (on somebody, on their front) and a few drops by it, never over its outline. Where it is much the colour of the thing
 * itself, as wine is on a red rug, it is drawn in its darker one.
 */
function stained(drawing, [fill, rim], level, body = false) {
  const step = Math.ceil(level * 12), key = `${fill} ${step} ${body}`;
  if (!stains.has(drawing.rows)) stains.set(drawing.rows, new Map());
  const known = stains.get(drawing.rows);
  if (known.has(key)) return known.get(key);
  const { rows } = drawing, cols = Math.max(...rows.map((r) => r.length)), high = rows.length, size = Math.sqrt(step / 12), lost = isLost(drawing, fill);
  const cx = cols / 2 - 0.5, cy = high * (body ? 0.55 : 0.5) - 0.5, rx = cols * (body ? 0.24 : 0.3) * size, ry = high * (body ? 0.13 : 0.34) * size;
  const drops = body || step < 9 ? [] : [[-0.4, -0.2], [0.35, 0.26], [0.32, -0.34]].map(([x, y]) => [Math.round(cx + x * cols), Math.round(cy + y * high)]);
  const out = rows.map((r, j) => [...r].map((ch, i) => {
    if (ch === '.' || ch === ' ' || ch === 'k') return ch;
    if (drops.some(([x, y]) => (i === x || i === x + 1) && j === y)) return OWN_INK[0];
    const turn = Math.atan2(j - cy, i - cx), far = Math.hypot((i - cx) / rx, (j - cy) / ry) / (1 + 0.2 * Math.sin(turn * 3 + 1) + 0.12 * Math.sin(turn * 5 + 2));
    return far < 0.76 ? OWN_INK[0] : far < 1.02 ? OWN_INK[1] : ch;
  }).join(''));
  const made = { rows: out, colours: { ...drawing.colours, [OWN_INK[0]]: lost ? shaded(fill, -0.3) : fill, [OWN_INK[1]]: rim } };
  known.set(key, made);
  return made;
}

/** A stained drawing with something poured on it, `level` of the way through: the stain it had already, gone paler as it thins. */
function washed(drawing, level) {
  const { colours } = drawing, fade = (ch) => `#${[1, 3, 5].map((i) => { const [a, b] = [colours[ch], '#fdf6e3'].map((c) => parseInt(sixOf(c).slice(i, i + 2), 16)); return Math.round(a + (b - a) * 0.5 * level).toString(16).padStart(2, '0'); }).join('')}`;
  return colours?.[OWN_INK[0]] ? { ...drawing, colours: { ...colours, [OWN_INK[0]]: fade(OWN_INK[0]), [OWN_INK[1]]: fade(OWN_INK[1]) } } : drawing;
}

/** The join there is already between the two things that flow `m` goes between, for what flows to run along it. */
const joinOf = (moves, m, live) => moves.find((o, j) => o.do === 'join' && live(j) && [o.from, o.to].includes(m.from) && [o.from, o.to].includes(m.to));

/** What has its engine at the front, by the words of its name, where jump leads go. */
const BONNETS = ['car', 'taxi', 'van', 'truck', 'lorry', 'jeep', 'ambulance'];

/**
 * Where line `n` of `many` between two things is fixed to `th`, on the side the other is (`dir`): somebody's hand, the side of
 * it for a pipe, or else on top of it. A pair of leads goes one to each terminal of a battery, the red to the left as it is
 * drawn, and side by side under a car's bonnet, at the end it faces.
 */
function fixedTo(th, dir, n, many, stiff, drawn) {
  const x0 = th.x + th.pose.dx, top = th.feet - th.h + th.pose.dy;
  if (isSomeone(th)) return { x: Math.round(x0 + dir * th.w * 0.38), y: Math.round(top + th.h * (0.6 + n * 0.08)) };
  if (stiff) return { x: Math.round(x0 + dir * (th.w / 2 - 3)), y: Math.round(top + th.h * 0.72) };
  const { rows } = th.drawing, cols = Math.max(...rows.map((r) => r.length)), front = isBrought(th, drawn) === isFlipped(th) ? 1 : -1;
  const i = Math.round(cols / 2 + (many === 1 ? 0.28 * dir : calledOneOf(th, BONNETS) && !calledOneOf(th, ['battery']) ? 0.36 * front + (n ? 0.07 : -0.07) : n ? 0.17 : -0.17) * cols), seen = (j) => (rows[j]?.[isFlipped(th) ? cols - 1 - i : i] ?? '.') !== '.', first = rows.findIndex((_, j) => seen(j));
  return { x: Math.round(x0 - th.w / 2 + (i + 0.5) * th.sc), y: Math.round(top + (Math.max(0, first) + 1) * th.sc) };
}

/**
 * Draws the line (LINES) that joins `a` and `b`, `since` seconds after it began to run from the one to the other: behind
 * the things (`behind`), and then over the two it is fixed to, so that nothing between them is crossed out. What flows
 * between the two (`flows`, each with how far on it is, `now`) runs along it.
 */
function drawJoin(t, px, a, b, m, since, behind, flows, drawn) {
  const line = LINES[lineOf(m.what)], dir = Math.sign(b.x - a.x) || 1, reach = clamp01(since / 0.9), over = (x) => [a, b].some((th) => Math.abs(x - th.x - th.pose.dx) < th.w / 2);
  line.colours.forEach(([colour, light], n) => {
    const stiff = !line.hangs, end = line.end ?? n, ends = line.end === undefined ? line.colours.length : 2, p0 = fixedTo(a, dir, end, ends, stiff, drawn), p1 = fixedTo(b, -dir, end, ends, stiff, drawn);
    if (stiff && a.up === b.up) p0.y = p1.y = Math.max(p0.y, p1.y);   // a pipe runs level
    const span = Math.abs(p1.x - p0.x), middle = (p0.y + p1.y) / 2;
    const sag = line.hangs ? Math.max(6, Math.min((a.up && b.up ? AIR : GROUND) - 5 - end * 4, Math.max(p0.y, p1.y) + 8 + span * 0.12 - end * 7) - middle) : 0, steps = Math.max(2, Math.ceil(Math.hypot(span, p1.y - p0.y, sag) / 1.5));
    const at = (k) => [Math.round(p0.x + (p1.x - p0.x) * k), Math.round(p0.y + (p1.y - p0.y) * k + 4 * k * (1 - k) * sag)], points = Array.from({ length: Math.floor(steps * reach) + 1 }, (_, s) => at(s / steps)).filter(([x]) => behind || over(x)), w = line.thick;
    for (const [x, y] of points) px.rect(INK, x - Math.floor(w / 2) - 1, y - Math.floor(w / 2) - 1, w + 2, w + 2);
    points.forEach(([x, y], s) => px.rect(line.links && s % 6 < 2 ? INK : colour, x - Math.floor(w / 2), y - Math.floor(w / 2), w, w));
    points.forEach(([x, y], s) => { if (line.hangs ? s % 5 < 2 : true) px.rect(light, x - Math.floor(w / 2), y - Math.floor(w / 2), 1, 1); });
    if (n === 0 && reach === 1) {
      for (const flow of flows) for (let d = 0; d < 6; d++) {
        const k = ((flow.now * 0.45 + d / 6) % 1), [x, y] = at(flow.from === m.from ? k : 1 - k);
        if (behind || over(x)) { px.rect(INK, x - 3, y - 3, 6, 6); px.rect(TEAL, x - 2, y - 2, 4, 4); }
      }
    }
    // its ends: a clip, a plug or a knot
    if (!behind && line.hangs) for (const end of reach === 1 ? [p0, p1] : [p0]) { px.rect(INK, end.x - 4, end.y - 4, 8, 9); px.rect(colour, end.x - 3, end.y - 3, 6, 7); px.rect(light, end.x - 3, end.y - 3, 2, 2); }
  });
}

/** A pipe of marbles: how thick it is, how much of it each takes, how far short of somebody it stops, and how long a push takes and rests before the next, in seconds. */
const MARBLES = { thick: 21, each: 16, short: 15, takes: 0.4, rest: 1 };

/**
 * Draws the pipe that every push between two things goes along, full of marbles from the start of the scene. A push moves them all by
 * one at the same moment: one goes in at this end and one is out at the other. One is gold, so it is seen how little any one has gone.
 * Somebody at an end holds the marble that goes in, or has the one that came out; anything else has the pipe run into it.
 */
function drawMarbles(t, px, p, times, things, still) {
  const { thick, each, short, takes, rest } = MARBLES, drawnFor = new Set();
  for (const m of p.moves.filter((o) => o.do === 'push')) {
    const same = (o) => o.do === 'push' && [o.from, o.to].includes(m.from) && [o.from, o.to].includes(m.to), key = [m.from, m.to].sort().join(' ');
    const [a, b] = [things.get(m.from), things.get(m.to)].sort((c, d) => c.x - d.x);
    if (drawnFor.has(key)) continue;
    drawnFor.add(key);
    const x0 = Math.round(a.x + a.w / 2 + (isSomeone(a) ? short : -4)), x1 = Math.round(b.x - b.w / 2 - (isSomeone(b) ? short : -4)), y = GROUND - 34, mid = y + (thick - 1) / 2;
    const pushes = p.moves.map((o, j) => ({ ...o, at: times[j], way: things.get(o.from) === a ? 1 : -1, rests: restsAt(p, times, j) })).filter(same), begun = pushes.filter((o) => t >= o.at);
    const one = (x, level, colour, lit) => { px.circle(INK, x, level, 7); px.circle(lit && colour !== GOLD ? '#b8f2e4' : colour, x, level, 6); px.rect(LIGHT, Math.round(x) - 3, Math.round(level) - 3, 2, 2); };
    // how many marbles along every push so far has moved them; one each way, again and again, rocks them to and fro
    const rocking = [1, -1].every((way) => begun.some((o) => o.again && o.way === way)), last = begun.at(-1), every = takes + rest;
    let along = 0, moving = 0;
    if (rocking) along = 0.3 * (still ? 1 : Math.sin(Math.min(t - last.at, Math.ceil(last.rests / Math.PI * 8) * Math.PI / 8) * 8));
    else for (const o of begun) {
      const since = still ? takes : t - o.at, round = o.again ? Math.min(Math.floor(since / every), Math.ceil(o.rests / every) - 1) : 0, k = clamp01((since - round * every) / takes);
      along += o.way * (round + easeOut(k));
      if (k < 1) moving = o.way;
    }
    const shift = along * each, n = Math.floor((x1 - x0) / each), slack = (x1 - x0 - n * each) / 2, gold = Math.floor(n / 2);
    px.rect(INK, x0 - 1, y - 1, x1 - x0 + 2, thick + 2); px.rect('#1d2c47', x0, y, x1 - x0, thick);
    const part = ((shift % each) + each) % each, gone = Math.round((shift - part) / each);
    for (let k = -1; k <= n; k++) {
      const x = x0 + slack + each * (k + 0.5) + part;
      if (x >= x0 + 5 && x <= x1 - 5) one(x, mid, k - gone === gold ? GOLD : TEAL, moving);
    }
    px.rect('#b9d6f2', x0, y + 1, x1 - x0, 1);
    if (rocking) continue;
    // in the hand of whoever pushes, until it goes in; and of whoever is at the other end, once one has come out
    const first = pushes[0], [from, to] = first.way === 1 ? [a, b] : [b, a], [near, far] = first.way === 1 ? [x0, x1] : [x1, x0];
    if (isSomeone(from) && !(last && !moving && !last.again)) one(near - first.way * (moving ? 3 : 9), mid, TEAL, false);
    if (isSomeone(to) && begun.length) { const k = clamp01((still ? 1 : t - first.at) / takes); if (k > 0.4) one(far + first.way * Math.round(9 * k), mid + Math.round(3 * k), TEAL, k < 1); }
  }
}

/** The things in the order they are drawn, each over the one before: as they are listed, but one going round another just behind it or just in front, two that fight over what stands between them, and one tipped over another last. */
function inDepth(things) {
  const others = things.filter((th) => !th.orbits?.path && !th.pours?.pose), order = [...others.filter((th) => !th.pose.goes), ...others.filter((th) => th.pose.goes)];
  let round = things.filter((th) => th.orbits?.path);
  // what goes round something that goes round something else waits for that to have its place
  while (round.length) {
    const ready = round.filter((th) => order.some((o) => o.id === th.orbits.to));
    if (!ready.length) { order.push(...round); break; }
    for (const th of ready) { const at = order.findIndex((o) => o.id === th.orbits.to); order.splice(th.orbits.behind ? at : at + 1, 0, th); }
    round = round.filter((th) => !ready.includes(th));
  }
  const all = [...order, ...things.filter((th) => !th.orbits?.path && th.pours?.pose)];
  // what is put on something is over it, or, once it is in it, behind its rim
  for (const th of things.filter((one) => one.put).sort((a, b) => a.put.at - b.put.at)) {
    all.splice(all.indexOf(th), 1);
    all.splice(all.indexOf(th.put.on) + (th.put.inside ? 0 : 1), 0, th);
  }
  return all;
}

/**
 * Draws what one thing does to another (fight, eat, pour, orbit), or becomes (change), behind the
 * things (`behind`, true) or over them, as drawEvents does the events.
 */
function drawDeeds(t, px, p, times, things, behind, { look, drawn, still }) {
  p.moves.forEach((m, i) => {
    if (t < times[i]) return;
    const th = things.get(m.who ?? m.from), to = things.get(m.to), here = (one) => one && t >= one.from && t < one.gone + 0.3 && (one.pose.shown || one.events.some((e) => e.do === 'eaten'));
    if (!here(th)) return;
    if (m.do === 'orbit' && th.orbits?.at === times[i] && th.orbits.path && here(to)) drawPath(px, th, behind);
    if (m.do === 'join' && here(to) && m.from !== m.to) drawJoin(t, px, th, to, m, still ? 9 : t - times[i], behind, p.moves.map((o, j) => ({ ...o, now: still ? t : Math.min(t, times[j] + restsAt(p, times, j)), at: times[j] })).filter((o) => o.do === 'flow' && t >= o.at && [o.from, o.to].includes(m.from) && [o.from, o.to].includes(m.to)), drawn);
    if (m.do === 'change' && th.was) { if (still) { if (!behind && p.moves.findLastIndex((o) => o.do === 'change' && o.who === m.who) === i) drawWas(px, th, look, things); } else drawSparkles(px, th, behind); }
    if (behind) return;
    const since = still ? HELD[m.do] : t - times[i];
    if (m.do === 'fight' && here(to)) {
      const e = th.events.find((one) => one.do === 'fight' && one.at === times[i]), at = e && blow(th, to, t < e.until ? since : t - times[i], e.until - e.at, things);
      if (at && at.clash !== null) drawClash(px, at.meet, at.clash);
    }
    if (m.do === 'eat') drawMeal(px, th, m, since, still ? Infinity : restsAt(p, times, i), eatenOf(m, things), drawn, look);
    if (m.do === 'pour' && th.pours && to && t < to.gone + 0.3) drawPour(t, px, to, pouring(th, to, pouredFor(t, p, times, i, still), t >= to.from && to.pose.shown), poured(m.what, th, drawn));
  });
}

/** Fireworks' colours, a pair to a burst. */
const SPARKS = [['#ffcc4d', '#fdf6e3'], ['#ff7eb6', '#ffcc4d'], ['#55d6be', '#fdf6e3'], ['#d63a3a', '#ffcc4d'], ['#8e5bd6', '#ff7eb6']];
/** What a burst on the ground throws out that comes with dark smoke: a volcano's or a blast's, not a bottle's spray. */
const FIERY = ['fire', 'flame', 'lava', 'magma', 'rock', 'ash', 'spark', 'coal'];

/**
 * A burst on thing `th`, `since` seconds after the move: in the air, a firework's ring of
 * sparks (and the thing is gone, as a firework or a balloon is); on the ground, a flash at
 * its top and a fountain thrown up from it, with dark smoke, as a volcano erupts. With
 * `m.what`, what is thrown out is that picture, small.
 */
function bursting(px, m, th, since, rests, drawn) {
  const every = 2.2, now = m.again ? inRound(since, every, rests) : since, round = m.again ? Math.floor(since / every) : 0;
  if (now > 2.6) return;
  const air = th.up === true, cx = Math.round(th.x + th.pose.dx), cy = Math.round(air ? th.cy : th.top + 3);
  const drawing = m.what === undefined ? null : drawingOf(m.what, drawn), seed = seedOf(th.id) + round * 17;
  const cols = drawing ? Math.max(...drawing.rows.map((r) => r.length)) : 0, rowsN = drawing ? drawing.rows.length : 0, k = drawing ? Math.min(1, 8 / Math.max(cols, rowsN)) : 1;
  if (now < 0.4) bang(px, cx, cy, Math.round(Math.min(air ? 12 : 14, th.w / 2 + 4) * Math.min(1, now / 0.1) * (1 - Math.max(0, now - 0.2) / 0.25)));
  const many = drawing ? 10 : air ? 28 : 30, [c1, c2] = SPARKS[seed % SPARKS.length];
  for (let n = 0; n < many; n++) {
    const ang = air ? (n / many) * 2 * Math.PI + noise(seed + n) * 0.2 : -Math.PI / 2 + (noise(seed + n * 2.1) - 0.5) * 1.4;
    const v = air ? 150 + (n % 2) * 45 : 90 + noise(seed + n * 4.3) * 90, fall = air ? 18 : 150, life = air ? 1.5 : 1.1 + noise(seed + n) * 0.6;
    if (now > life) continue;
    // a firework's sparks fly out fast and hang; what a volcano throws flies up and falls back
    const out = (tt) => (air ? (1 - Math.exp(-3 * tt)) / 3 : tt), at = (tt) => [cx + Math.cos(ang) * v * out(tt), cy + Math.sin(ang) * v * out(tt) + fall * tt * tt];
    const [bx, by] = at(now);
    if (by > GROUND + 4) continue;
    if (drawing) { warped(px, drawing.rows, Math.round(bx - cols), Math.round(by - rowsN), 2, false, drawing.colours ?? null, k, 0, Math.floor(cols / 2), Math.floor(rowsN / 2)); continue; }
    if (air) {
      // a spark and its trail, flickering as it dies
      if (now > 0.9 && Math.floor(now * 20 + n) % 3 === 0) continue;
      for (const back of [0.16, 0.08]) { const [tx, ty] = at(Math.max(0, now - back)); px.rect(c2, Math.round(tx) - 1, Math.round(ty) - 1, 2, 2); }
      px.rect(n % 3 ? c1 : c2, Math.round(bx) - 2, Math.round(by) - 2, 4, 4);
    } else px.rect([RED, '#ff8c2a', GOLD, '#ff8c2a'][n % 4], Math.round(bx) - 1, Math.round(by) - 1, 4, 4);
  }
  // dark smoke rising after it, from the ground, where what bursts out is fire (a fizzy drink's spray has none)
  if (now > 0.25 && !air && (m.what === undefined || FIERY.includes(m.what))) for (let n = 0; n < 5; n++) {
    const up = (now - 0.25) * 16;
    puff(px, Math.round(cx + (n - 2) * 7 + Math.sin(now * 2 + n) * 2), Math.round(cy - up - (n % 2) * 5), Math.round(5 + (now - 0.25) * 5), clamp01(1 - (now - 0.25) / 2.2), true);
  }
}

/** A cheer's stars and confetti over thing `th`, from time `at`. */
function cheered(t, px, th, at, rests) {
  if (!th.pose.shown) return;
  px.confetti(t, at, Math.round(th.x), th.top - 6, 18);
  if (t - at > rests) return;
  const seed = seedOf(th.id);
  for (let n = 0; n < 3; n++) {
    const sx = Math.round(th.x + (n - 1) * (th.w / 2 + 2)), sy = Math.round(th.top + th.pose.dy - 8 - (n === 1 ? 6 : 0) + Math.sin(t * 5 + n + seed) * 2);
    if (Math.floor(t * 4 + n) % 3 !== 0) { px.rect(INK, sx - 3, sy - 1, 7, 3); px.rect(INK, sx - 1, sy - 3, 3, 7); px.rect(GOLD, sx - 2, sy, 5, 1); px.rect(GOLD, sx, sy - 2, 1, 5); }
  }
}

/**
 * Where a plate `w` by `h` (a meter, a count) goes for thing `th`: `rise` above its top, or,
 * where that is past the top of the picture (a thing up in the sky), beside it, on a side
 * inside the picture that no other of `things` is on, or else under its label: never over it.
 */
function plateAt(px, th, w, h, rise, things) {
  if (th.top - rise >= 2) return { x: px.clamp(Math.round(th.x - w / 2), 2, px.W - w - 2), y: th.top - rise };
  const y = Math.max(2, Math.round(th.cy - h / 2)), sides = [Math.round(th.x - th.w / 2 - 6 - w), Math.round(th.x + th.w / 2 + 6)];
  const clear = (x) => x >= 2 && x + w <= px.W - 2 && ![...things.values()].some((o) => o !== th && o.pose?.shown !== false &&
    o.x - o.w / 2 < x + w && o.x + o.w / 2 > x && o.top < y + h && o.feet > y);
  const side = sides.find(clear);
  if (side !== undefined) return { x: side, y };
  return { x: px.clamp(Math.round(th.x - w / 2), 2, px.W - w - 2), y: th.feet + 14 };
}

const MONEY = /[£$€¥₹₦₩₱]|pound|dollar|euro|rupee|naira|^\s*(rs|r|n|kr)\.?\s*$/i;
/** Whether a count may be a year, which has no comma: 1863, or 1066 AD, but not £1,863 or 1,912 kWh. */
const maybeYear = ({ before = '', to, after = '' }) => Number.isInteger(to) && to >= 1000 && to < 3000 && !MONEY.test(before) && /^\s*((ad|bc|bce|ce)\b.*)?$/i.test(after);
/**
 * The number a count shows: money to the penny (£14.50), and anything else as it was given (38.5 C).
 * Its thousands are marked as the words it is cued by mark them (£12,570, or 12.570 in German), as
 * the captions and labels beside it are, or else with a comma (£12570 was hard to read, 23 Dec 2026).
 */
function countSays(m) {
  const { before = '', to, after = '', cue = '' } = m, said = !Number.isInteger(to) && (MONEY.test(before) || MONEY.test(after)) ? to.toFixed(2) : String(to);
  const marked = (String(cue).match(/\d{1,3}([.,'\u2019\u00a0\u202f ]\d{3})+(?!\d)([.,]\d+)?/g) ?? []).find((number) => number.replace(/\D/g, '') === said.replace(/\D/g, ''));
  if (marked) return `${before}${to < 0 ? '-' : ''}${marked}${after}`;
  return before + (maybeYear(m) || !/^-?\d+(\.\d+)?$/.test(said) ? said : said.replace(/^-?\d+/, (whole) => whole.replace(/\B(?=(\d{3})+$)/g, ','))) + after;
}

/**
 * A small icon that flies from one thing to another; with a barrier between them, it bounces back off it. `held`, 0 to 1, is
 * where on its way it is held while the picture is held still: a letter that was sent was in none of those (25 Dec 2026).
 */
function flying(t, px, m, a, b, at, rests, wall, drawn, held = null) {
  const takes = 1.4, since = t - at, k0 = held ?? (m.again ? inRound(since, takes + 0.4, rests) : since) / takes;
  if (since < 0 || k0 < 0 || k0 > 1) return;
  let k = k0;
  if (wall) k = held !== null ? Math.min(0.3, k0) : k0 < 0.5 ? k0 : 1 - k0;   // to the barrier, and back
  const drawing = drawingOf(m.what, drawn), w = Math.max(...drawing.rows.map((r) => r.length)) * 2, h = drawing.rows.length * 2;
  // it arcs over them, less high between things up in the sky, so it stays in the picture and off their labels
  const arc = Math.max(0, Math.min(30, Math.min(a.cy, b.cy) - h / 2 - 2));
  const x = px.lerp(a.x, b.x, k), y = px.lerp(a.cy, b.cy, k) - Math.sin(k * Math.PI) * arc;
  // nobody has a picture of it: its name goes across, as it stands on a card that stays (a blank white square flew over, 25 Dec 2026)
  if (isBlankCard({ drawing })) namedCard(px, { is: m.what, label: m.label, x, top: y - h / 2, w, h, sc: 2, pose: { dx: 0, dy: 0 } }, SPOT_WIDTH);
  else px.sprite(drawing.rows, Math.round(x - w / 2), Math.round(y - h / 2), 2, false, drawing.colours ?? null);
}

/** How far over a thing the middle of a wave passes, in picture pixels, so that its tallest bar is clear of it. */
const WAVE_OVER = 9;
/** How close two things may stand, in picture pixels, before what goes from the one to the other has no room to be seen between them. */
const TOO_CLOSE = 8;

/**
 * The way over what stands between things `a` and `b`, as points a few pixels apart along it, for a wave or a stream between them,
 * which is drawn behind the things and was hidden by it (a wave from somebody to a brain, behind the bath, 24 Dec 2026). It
 * goes from `p0` to `p1`, over the top of each by `clear` pixels, and is null where half of the straight way or more can be
 * seen (past a thin microphone), and between the ground and the sky.
 */
function wayOver(a, b, p0, p1, things, t, clear) {
  if (a.up !== b.up) return null;
  const [left, right] = a.x < b.x ? [a, b] : [b, a], from = left.x + left.w / 2, to = right.x - right.w / 2;
  const between = [...things.values()].filter((th) => {
    if (th === a || th === b || t < th.from || t >= th.gone || !th.pose.shown || th.x <= left.x || th.x >= right.x) return false;
    const y = a.cy + (b.cy - a.cy) * ((th.x - a.x) / (b.x - a.x));
    return y > th.top - clear && y < th.feet + clear;
  });
  const hidden = between.reduce((sum, th) => sum + Math.max(0, Math.min(to, th.x + th.w / 2) - Math.max(from, th.x - th.w / 2)), 0);
  if (to - from >= TOO_CLOSE && hidden <= (to - from) / 2) return null;
  const at = (k, lift) => [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k - lift * Math.sqrt(Math.sin(Math.PI * k))];
  let lift = 10;
  for (let n = 1; n < 40; n++) {
    const k = n / 40, [x, y] = at(k, 0);
    for (const th of between) if (Math.abs(x - th.x) <= th.w / 2 + 3) lift = Math.max(lift, (y - th.top + clear) / Math.sqrt(Math.sin(Math.PI * k)));
  }
  lift = Math.min(lift, Math.max(0, (p0[1] + p1[1]) / 2 - clear));   // and never out of the top of the picture
  const points = [at(0, lift)];
  // four pixels apart across, or twice that where it climbs, so that nothing on it bunches up
  for (let n = 1; n <= 400; n++) { const next = at(n / 400, lift), last = points.at(-1); if (Math.abs(next[0] - last[0]) >= 4 || Math.abs(next[1] - last[1]) >= 8) points.push(next); }
  return points;
}

/** Stage `stage` at time t: what is on it, and the moves that are on. */
function staged(t, px, stage, drawn) {
  const still = px.still === true, { p, times } = still ? heldStill(stage) : { p: stage, times: moveTimes(stage.moves) }, things = layout(t, p, times, drawn, still);
  // a moon or a sun of the reel's own takes the sky's place, so there are never two
  return { still, p, times, things, sky: { moon: !brings(p, 'moon'), sun: !brings(p, 'sun'), drawn }, glide: p.opens && !still ? gliding(t, p.place, things, drawn) : null };
}

/** How far the dark behind a title's words goes on under them, in picture pixels. */
const SHADE_UNDER = 7;

/** How big all that stands under a title is drawn where any of it, as big as ever, would stand up behind the words: the biggest that keeps clear of them. */
const FURTHER = [5, 4, 3].map((n) => n / 6);
/** How far the tail of a y may hang over the top of a head, in picture pixels: nobody is made smaller for that. */
const TAIL = 4;

/**
 * How `things` are seen under a title's `words` (each { foot, x0, x1 }): as they are, unless one is so tall that the words lie across it. "A country?"
 * was printed over the map of the country, and three of the four who were shown the film could hardly read it (25 Dec 2026).
 */
function underWords(things, words, W) {
  const from = (k) => ({ ...WHOLE, k, x: (W / 2) * (1 - k), y: GROUND * (1 - k) });
  const clear = ({ k, x, y }) => things.every((th) => words.every(({ foot, x0, x1 }) => (th.feet - th.h) * k + y >= foot - TAIL || (th.x + th.w / 2) * k + x <= x0 || (th.x - th.w / 2) * k + x >= x1));
  return [WHOLE, ...FURTHER.map(from)].find(clear) ?? from(FURTHER.at(-1));
}

/**
 * Draws stage `p` at time t, with `look(thing, i)` giving a person's colours (personLook in
 * pictures.js) and `drawn` the reel's own drawings by name.
 * One with a `shade` has a title's words over it: that many rows from the top are dark, it has no labels, and what stands there keeps clear of the `words`.
 */
function drawStage(t, px, stage, look = () => null, drawn = {}) {
  const now = staged(t, px, stage, drawn), { still, p, things, sky, glide } = now, by = glide?.place ?? 0, shot = stage.shade && stage.words ? underWords([...things.values()], stage.words, px.W) : shotAt(t, px, stage, look, drawn, still);
  // moved along, it is drawn first where it was, for the strip that leaves bare at the edge
  const calm = still ? 1 : settled(t, p, things);
  const lift = Math.round(shot.lift);
  if (by) { drawPlace(px, p.place, calm, { ...sky, strip: by < 0 ? [px.W + by, px.W] : [0, by] }); px.shift(by, 0, () => drawPlace(px, p.place, calm, sky)); }
  else if (lift) px.view({ k: 1, x: 0, y: -lift }, () => drawPlace(px, p.place, calm, { ...sky, under: lift }));
  else drawPlace(px, p.place, calm, sky);
  const act = () => px.view(shot, () => drawActed(t, px, stage, now, look, drawn, stage.lasts ? shot : null));
  // whoever only reaches the dark is in front of it; where anything stands as high as the words, all of it that high is behind them
  const behind = stage.shade && [...things.values()].some((th) => th.top * shot.k + shot.y < stage.shade - SHADE_UNDER);
  if (behind) px.clip([[0, 0, px.W, stage.shade]], act);
  if (stage.shade) { px.rect('rgba(11, 18, 32, 0.8)', 0, 0, px.W, stage.shade); px.rect(GOLD, 0, stage.shade, px.W, 1); }
  if (behind) px.clip([[0, stage.shade + 1, px.W, px.H - stage.shade - 1]], act);
  else act();
}

/** How often a scene is looked at to tell how much of the picture it takes, in seconds. */
const LOOKS = 0.2;
const shots = new WeakMap();
/** How close all of stage `stage` is seen (framed, camera.js): worked out once, from everything that happens in the `lasts` seconds it is seen for, moving and held still. One that is not told how long it is seen has all the picture. */
function shotOf(px, stage, look, drawn) {
  if (!stage.lasts || stage.shade) return WHOLE;
  const wide = px.textW('Mm', 12), kept = shots.get(stage);   // how wide its words are is only known once the font has come
  if (kept?.wide === wide) return kept.shot;
  const flung = moveTimes(stage.moves).filter((_, i) => ['burst', 'crash'].includes(stage.moves[i].do));   // looked at more closely: bits fly
  const { near, all, low } = px.reach((own) => {
    Object.assign(own, { measuring: true, confetti() {} });
    for (own.still of [true, false]) for (let t = own.still ? stage.lasts : 0; t <= stage.lasts; t += flung.some((at) => t >= at && t < at + 2) ? LOOKS / 3 : LOOKS) drawActed(t, own, stage, staged(t, own, stage, drawn), look, drawn);
  }, GROUND + 3);
  const shot = near ? framed({ near, all, low, ground: stage.things.some((th) => !th.up) ? GROUND : null }, stage.after ? shotOf(px, stage.after, look, drawn) : null) : WHOLE;
  shots.set(stage, { wide, shot });
  return shot;
}
/** And at time t. Where the scene before is cut to this one in the same place (`glides`), it goes from how that was to how this is, with whoever is there still; what is new comes on as it will be. Where something would be over an edge on the way, it is how this is at once. */
function shotAt(t, px, stage, look, drawn, still) {
  const shot = shotOf(px, stage, look, drawn), kept = shots.get(stage);
  if (still || t >= GLIDES || !stage.glides || !kept) return shot;
  const was = shotOf(px, stage.after, look, drawn), from = stage.stands?.length ? was : { ...shot, y: shot.y + shot.lift - was.lift, lift: was.lift };
  kept.glides ??= [0, 1, 2, 3, 4, 5, 6].map((n) => n * GLIDES / 7).every((at) => {
    const { near } = px.reach((own) => { Object.assign(own, { measuring: true, still: false, confetti() {} }); drawActed(at, own, stage, staged(at, own, stage, drawn), look, drawn); });
    return !near || seen(towards(from, shot, at), near);
  });
  return kept.glides ? towards(from, shot, t) : shot;
}

/** What a bar does where its words say so: "its temperature falls", "goes down", "cut by half". But not "writes it down", "drops of water" or "falls asleep". */
const FALLS = /\b(?:(?:falls?|falling|fallen|fell)(?! (?:asleep|behind|in|into|on|over|under|term)\b)|drops?(?! (?:of|in|into)\b)|dropp(?:ed|ing)|(?:(?:go|goes|going|went|gone|come|comes|coming|came|brings?|bringing|brought|cuts?|cutting|turns?|turned|turning) (?:[\w']+ ){0,3}|(?:is|are) )down\b(?! to the\b)|cut (?:by|in|to)|lower(?:s|ed|ing)?|(?:reduc|decreas|declin|dwindl|halv)(?:e|es|ed|ing)|plummet(?:s|ed)?|drain(?:s|ed|ing)?|(?:runs?|ran|running) (?:out|low)|empt(?:ies|ied|ying)|shr[aiu]nks?|shrinking|loses?|losing|lost|s[aiu]nks?(?! in\b)|sinking|fades?|fading|(?:used|uses|using) up|wears? o(?:ff|ut)|nearly gone|cools?|cooled|cooling)\b/i;
/** And words that say it fills, or that it does not fall: "the rain falls and the barrel fills", "it does not go down". */
const NO_FALL = /\b(?:fill(?:s|ed|ing)?|ris(?:es?|ing)|charg(?:es?|ing)|grow(?:s|n|ing)?|climb(?:s|ed|ing)?|(?:go|goes|going|went|come|comes|coming|came) up|returns?|never|not|nobody|without|cool,? dark|(?:rain|snow|night) falls|eye drops)\b|n['\u2019]t\b/i;
/** A bar told to stop above half has more often filled that far than fallen that far ("eighty per cent is used up"), but for a cue that ends on the fall itself: "its temperature falls". */
const goesDown = ({ to = 1, cue = '' }) => to < 1 && FALLS.test(cue) && !NO_FALL.test(cue) && (to <= 0.5 || /\b(?:falls|falling|fell|fallen|drops|dropping|dropped|(?:goes|going|gone|went|comes|coming|came) down|cools|cooling)[.!?]?$/i.test(cue.trim()));
/** How full the bar of move `i` is as it begins: as the one before it on the same thing left it, all of it where its own words say that it falls or it ends with nothing, or not at all. It always filled up from nothing: "its temperature falls" was a bar going up. */
function fullBefore(moves, times, i) {
  const before = moves.filter((m, j) => m.do === 'meter' && m.on === moves[i].on && (times[j] < times[i] || (times[j] === times[i] && j < i))).at(-1);
  return before ? before.to ?? 1 : moves[i].to === 0 || goesDown(moves[i]) ? 1 : 0;
}

/** Draws all that is on stage `stage` at time t, in front of its place: what stands there, its labels, and what happens (`now`, from staged). */
function drawActed(t, px, stage, { still, p, times, things, sky, glide }, look, drawn, shot = null) {
  const live = (i) => t >= times[i], rests = p.moves.map((_, i) => (still ? Infinity : restsAt(p, times, i)));
  const blocked = (m) => p.moves.some((o, j) => o.do === 'block' && live(j) &&
    ((o.from === m.from && o.to === m.to) || (o.from === m.to && o.to === m.from)));

  // behind the things: streams and waves
  px.around(() => p.moves.forEach((m, i) => {
    if (!live(i) || wentWith(p.moves, times, t, i)) return;
    const a = things.get(m.from), b = things.get(m.to), on = whereItIs(things.get(m.on));
    if (m.do === 'pulse' && on && t >= on.from) {
      // rings that spread and fade, from just outside it, down as far as the ground it stands on: one no bigger than
      // the thing was hidden behind it, but for a bit under a brain (24 Dec 2026)
      for (const lag of [0, 0.5]) {
        const gone = (t - times[i]) * 0.8 + lag, k = gone % 1, r = Math.round(Math.max(on.w, on.h) / 2 + 3 + k * 14);
        if (k < 0.85 && (gone - k - lag) / 0.8 <= rests[i]) px.ring(GOLD, Math.round(on.x), Math.round(on.cy), r, 2, GROUND);
      }
    }
    // nor from or to one that has gone
    if (!a || !b || [a, b].some((one) => t >= one.gone + 0.3 || (one.pose.shown === false && t >= one.from))) return;
    const since = Math.min(t - times[i], rests[i]);   // at rest, it stands as it is
    if (m.do === 'flow' && !joinOf(p.moves, m, live)) {
      const over = wayOver(a, b, [a.x, a.top + 4], [b.x, b.top + 4], things, t, 6);
      for (let n = 0; n < 6; n++) {
        const k = (since * 0.45 + n / 6) % 1, [x, y] = over ? over[Math.round(k * (over.length - 1))] : [px.lerp(a.x, b.x, k), px.lerp(a.cy, b.cy, k)];
        px.rect(INK, x - 3, y - 3, 6, 6); px.rect(TEAL, x - 2, y - 2, 4, 4);
      }
    } else if (m.do === 'wave') {
      // a wave back the other way, an answer to one already there, runs a little lower so both are seen
      const back = p.moves.some((o, j) => j < i && o.do === 'wave' && o.from === m.to && o.to === m.from) ? 10 : 0;
      const dir = Math.sign(b.x - a.x) || 1, x0 = a.x + dir * (a.w / 2 + 4), x1 = b.x - dir * (b.w / 2 + 4);
      const reach = px.clamp((t - times[i]) / 1.0, 0, 1), span = (x1 - x0) * reach;
      const bar = (d, x, y) => { const h = 3 + Math.round(Math.abs(Math.sin((times[i] + since) * 7 + d * 0.3)) * 10); px.rect(back ? TEAL : GOLD, x, Math.round(y - h / 2), 2, h); };
      // over what is in its way, from the top of the one to the top of the other
      const over = wayOver(a, b, [a.x + (dir * a.w) / 4, a.top - WAVE_OVER], [b.x - (dir * b.w) / 4, b.top - WAVE_OVER], things, t, WAVE_OVER);
      if (over) over.slice(0, Math.ceil(over.length * reach)).forEach(([x, y], n) => bar(dir * n * 4, Math.round(x), y - back));
      else for (let d = 0; Math.abs(d) < Math.abs(span); d += dir * 4) bar(d, x0 + d, px.lerp(a.cy, b.cy, d / (x1 - x0 || 1)) + back);
    }
  }));

  drawMarbles(t, px, p, times, things, still);
  // behind the things: a glow, puffs rising, a launch's smoke
  px.around(() => drawEvents(t, px, p, times, things, true, drawn, still));
  drawDeeds(t, px, p, times, things, true, { look, drawn, still });
  const { tone } = drawnPlace(px, p.place, sky), cast = () => { for (const th of inDepth([...things.values()])) px.toned(tone, th.back ?? 0, () => drawThing(t, px, th, look, th.index)); };
  if (glide) px.shift(glide.things, 0, cast);
  else cast();
  // over the things, under the labels: what falls, flames, a burst, a bang, a shake's lines, a cheer's stars, a stream, a meal
  px.around(() => drawEvents(t, px, p, times, things, false, drawn, still));
  drawDeeds(t, px, p, times, things, false, { look, drawn, still });

  // the labels, each as big as fits between its neighbours and inside the picture
  const named = [...things.values()].filter((th) => (stage.shade ? false : th.label) && t >= th.from + 0.5 && t < th.gone && th.pose.labelled || isNamedCard(t, th));
  // one on its way past another goes without its label until it is clear of it: both had to shrink and break onto two
  // lines as they met, and a girl walking past a giraffe was named "Year Zoo 4" (24 Dec 2026)
  const level = (th) => th.base ?? th.feet, between = (x, [a, b]) => x > Math.min(a, b) && x < Math.max(a, b);
  const wide = (th) => (th.label ? px.textW(th.label, labelSize(px, th.label, SPOT_WIDTH * 2 - 6)) : th.w) + 6;
  const passes = (th) => th.walking && !isNamedCard(t, th) && named.some((o) => o !== th && level(o) === level(th) && between(o.x, th.way) && Math.abs(o.x - th.x) < Math.max(wide(o), wide(th)));
  const shown = named.filter((th) => !passes(th));
  for (const th of shown) {
    const near = shown.filter((o) => o !== th && o.put?.on !== th && th.put?.on !== o && (o.base ?? o.feet) === (th.base ?? th.feet)).map((o) => Math.abs(o.x - th.x));
    const edges = [2 * (th.x - LABEL_MARGIN), 2 * (px.W - th.x - LABEL_MARGIN)];
    const room = Math.min(SPOT_WIDTH * 2 - 6, ...near.map((d) => d - 6), ...edges);
    if (isNamedCard(t, th)) { if (glide) px.shift(glide.things, 0, () => namedCard(px, th, room)); else namedCard(px, th, room); continue; }
    const size = labelSize(px, th.label, room);
    // one too long even at the smallest size goes onto more lines, and a line that still does
    // not fit at either end moves in from the edge
    // the pixel font's letters stand a little shorter than its size, so lines a size apart do not touch
    const y = th.up ? (th.base ?? th.feet) + 3 : GROUND + 4, most = Math.max(1, Math.floor((px.H - y) / size));
    const lines = px.textW(th.label, size) > room ? px.wrap(th.label, room, size) : [th.label];
    if (lines.length > most) lines.splice(most - 1, Infinity, lines.slice(most - 1).join(' '));   // never below the picture
    lines.forEach((line, i) => {
      const half = px.textW(line, size) / 2, x = Math.round(px.clamp(th.x, LABEL_MARGIN + half, px.W - LABEL_MARGIN - half));
      const inkOn = paleBehind(px, p.place, th.up ? 'air' : 'ground', sky), light = th.up ? LIGHT : CREAM;
      if (shot && lostOn(px, p.place, sky, shot, inkOn ? INK : light, { x: x - half, y: y + i * size, w: half * 2, h: size - 2 })) px.ringed(line, x, y + i * size, size, light, 'center', INK);
      else px.text(line, x, y + i * size, size, inkOn ? INK : light, 'center', inkOn ? LIGHT : INK);
    });
  }

  // in front of the things: what flies, rises, piles up and is said
  p.moves.forEach((m, i) => {
    if (!live(i) || wentWith(p.moves, times, t, i)) return;
    const at = times[i], a = things.get(m.from), b = things.get(m.to), th = things.get(m.on ?? m.who);
    if (m.do === 'send' && a && b) {
      // held still, each is half way, in the widest gap there is between what stands there, and the last of those between the same two has it
      const pair = (o) => o.do === 'send' && ((o.from === m.from && o.to === m.to) || (o.from === m.to && o.to === m.from));
      if (still && p.moves.some((o, j) => j !== i && pair(o) && live(j) && (times[j] > at || (times[j] === at && j > i)))) return;
      const over = still && Math.abs(b.x - a.x) > 1 ? clamp01((meeting(a.x + (Math.sign(b.x - a.x) * a.w) / 2, b.x - (Math.sign(b.x - a.x) * b.w) / 2, [...things.values()].filter((o) => o !== a && o !== b && t >= o.from && t < o.gone && o.pose.shown)) - a.x) / (b.x - a.x)) : 0.5;
      flying(t, px, m, a, b, at, rests[i], blocked(m), drawn, still ? over : null);
    }
    if (m.do === 'block' && a && b) {
      const x = Math.round((a.x + b.x) / 2), h = Math.round(px.tween(t, at, 0.4, 0, 54, 'back')), top = GROUND - h;
      px.rect(INK, x - 5, top - 1, 10, h + 1); px.rect(RED, x - 4, top, 8, h);
      for (let y = top + 4; y < GROUND - 4; y += 10) px.rect(LIGHT, x - 4, y, 8, 3);
    }
    // nothing is shown on a thing that is not there: not come yet, gone, grown not yet, or shrunk, launched or burst away
    if (!th || t < th.from || t >= th.gone + 0.3 || th.pose.shown === false) return;
    if (m.do === 'pile') {
      // beside the thing, on whichever side has room
      const n = Math.min(m.count, Math.floor((t - at) / 0.3) + 1), x = th.x + th.w / 2 + 20 <= px.W ? Math.round(th.x + th.w / 2 + 4) : Math.round(th.x - th.w / 2 - 18);
      for (let c = 0; c < n; c++) { const y = th.feet - 5 - c * 5; px.rect(INK, x - 1, y - 1, 16, 6); px.rect(GOLD, x, y, 14, 4); px.rect('#c98a12', x, y + 3, 14, 1); }
    }
    if (m.do === 'meter') {
      const w = Math.max(44, th.w), { x, y } = plateAt(px, th, w, 7, 12, things);
      const k = px.tween(t, at, 2, fullBefore(p.moves, times, i), m.to ?? 1, 'linear');
      px.rect(INK, x - 1, y - 1, w + 2, 9); px.rect(LIGHT, x, y, w, 7); px.rect(GREEN, x, y, Math.round(w * k), 7);
    }
    // one number over a thing at a time: the next takes the last one's place
    if (m.do === 'count' && !p.moves.some((o, j) => o.do === 'count' && o.on === m.on && live(j) && (times[j] > at || (times[j] === at && j > i)))) {
      // whole from the first, never rolled up to: 50 numbers in reels were sums, dates, limits and doses, and one said last was
      // wrong while Peter said it, right for the last 0.7 seconds (reels-judged F6, 23 Dec 2026)
      const said = countSays(m), w = px.textW(said, 20) + 12, { x, y } = plateAt(px, th, w, 24, 28, things);
      px.zoom(px.tween(t, at, 0.3, 0.6, 1, 'back'), x + w / 2, y + 12, () => {
        px.window(x, y, w, 24, NAVY);
        px.text(said, x + w / 2, y + 2, 20, GOLD, 'center', INK);
      });
    }
    if (m.do === 'mark') {
      if (px.tween(t, at, 0.3, 0, 1, 'back') < 0.5) return;
      const on = whereItIs(th), cx = px.clamp(Math.round(on.x + on.w / 2 - 2), 13, px.W - 13), cy = Math.max(13, Math.round(on.top) + 2);   // inside the picture
      px.toned(tone, th.back ?? 0, () => { px.circle(INK, cx, cy, 11); px.circle(LIGHT, cx, cy, 10); px.sprite(ICONS[m.with], cx - 8, cy - 8, 1); });
    }
    if (m.do === 'say') {
      // a bubble lasts until the same thing says something else
      const next = p.moves.findIndex((o, j) => j > i && o.do === 'say' && o.who === m.who && live(j));
      if (next !== -1) return;
      const w = Math.min(140, px.textW(m.text, 12) + 10), x = px.clamp(Math.round(th.x - w / 2), 4, px.W - w - 4);
      px.bubble(m.text, x, Math.max(2, th.top - 28), 12, Math.round(th.x), LIGHT, '#202020', 130);
    }
  });
}

return { GROUND, AIR, PLACES, PLACE_SIZE, isPlaceDrawing, isPlaceName, SKY, openingStage, SPOTS, SIZES, CAST, MOVES, BRINGS, TAKES, takenBy, isBack, leftBy, WEATHER, weatherOf, LIQUIDS, liquidOf, STAINS, stainOf, LINES, lineOf, MARKS, STAGE_MAX, isThingName, nearestThing, drawingOf, thingWidth, crowded, OWN_MAX, DRAWN_MAX, dayNamed, timeNamed, clockAt, stageProblems, drawingsProblems, moveTimes, stillSo, arrivals, carriedOn, GOES, isSomeone, isBlankCard, stainLost, stainOn, countSays, SHADE_UNDER, drawStage, shotOf };
})();

__m['grave.js'] = (() => {
// Real people and grave subjects, by what the reel's writer says of them (`real` and `tone`, format.js) and by plain rules beneath it, in every reel however it was made. A person nobody has described gets a look chosen
// from their label, and a list ticks its lines off: right for a shopkeeper and for things to do, never for a real person or for the
// dead (24 Dec 2026). So a real person is a plain grey figure with their name, and what tells of people's deaths is told with still
// pictures on one dark backdrop, which only fade in. The words said are never touched.
const { ICONS } = __m['icons.js'];
const { PEOPLE } = __m['library.js'];
const { PALETTE } = __m['palette.js'];
const { countSays, drawingOf, isBlankCard } = __m['stage.js'];

/** How a reel is to be told, as its writer says: as any reel is, calmly (calmPicture) or with the quiet pictures alone (quietPicture). */
const TONES = ['plain', 'calm', 'grave'];
/** The most names a reel may give of the real people in it, and the most letters in one. */
const REAL_MAX = { count: 20, letters: 60 };

/** Reel `raw` with a `tone` or a `real` that is not one left out: a slip of its writer's in either is no reason to write a reel again. */
function tidySaid(raw) {
  if (raw === null || typeof raw !== 'object' || (raw.tone === undefined && raw.real === undefined)) return raw;
  const { tone, real, ...rest } = raw, names = (Array.isArray(real) ? real : []).filter((name) => typeof name === 'string' && name.trim() && name.length <= REAL_MAX.letters).slice(0, REAL_MAX.count);
  return { ...rest, ...(tone !== 'plain' && TONES.includes(tone) ? { tone } : {}), ...(Array.isArray(real) && (names.length || !real.length) ? { real: names } : {}) };
}

/** What a real person is drawn in: one plain grey, head to foot. */
const FIGURE = '#8f96a3';

const words = (text) => String(text ?? '').match(/[\p{L}][\p{L}\p{M}'\u2019-]*/gu) ?? [];
const plain = (word) => word.toLowerCase().replace(/['\u2019]s?$/, '');
/** What a scene says and shows in words: said, written under it, and its name. */
const wordsOf = (scene) => [scene?.say, scene?.caption, scene?.title].filter((text) => typeof text === 'string').join('. ');

// ---------- when it was ----------

/** Words for long ago; a year before Christ; and a king or queen by number. */
const LONG_AGO = /\b(?:medieval|middle ages|ancient|romans?|vikings?|tudors?|victorians?|pharaohs?|aztecs?|behead\w*|guillotin\w*|1?\d(?:st|nd|rd|th)[ -]centur(?:y|ies))\b/i, BEFORE_CHRIST = /\b\d+ ?(?:BC|BCE|AD)\b|\bAD ?\d/, REGNAL = /\b(?:Henry|Edward|Richard|Charles|James|George|Louis|William|Catherine|Philip|Rameses) (?:I|II|III|IV|V|VI|VII|VIII|IX|X|XIV|XVI)\b/;
/**
 * What says that a number is no year: money, part of a longer number, a helpline ("1300 555 018"), a time ("at 1400"), how much or how far, and how many, but where it says when ("In
 * 1864 children worked here"). "It killed 1500" was the year 1500, so an earthquake of this week was old history, and its film ticked and cheered (24 Dec 2026).
 */
const PART_BEFORE = /(?:[\u00a3$\u20ac] ?|\d[.,]|\d{3,} |\bat )$/, PART_AFTER = /^(?:[.,]\d|[ -]\d{3}(?!\d)|[\u00b0%]| ?(?:mph|km|kg|mg|ml|cm|mm|kwh|[mgl])\b| (?:square |cubic )?(?:miles?|metres?|meters?|kilometres?|kilometers?|feet|foot|yards|inches|tonnes?|tons?|kilos?|grams?|litres?|liters?|degrees|calories|watts|volts|pounds|dollars|euros|pence)\b| (?:a|an|per|each|every) (?:hour|day|week|month|year|person|night)\b)/i;
const WHEN = /\b(?:in|since|until|till|during) $/i;
const MANY_BEFORE = /\b(?:kill(?:s|ed|ing)?|drown(?:s|ed)?|claim(?:s|ed)?|injur(?:es|ed)|hurt|wound(?:s|ed)|carr(?:y|ies|ied|ying)|costs?|weigh(?:s|ed)?|holds?|more than|less than|fewer than|at least|at most|up to|over|nearly|almost|another|some|only|an extra) (?:(?:about|around|over|nearly|almost|some|up to|more than|at least|another) )?$/i;
const MANY_AFTER = /^ (?:people|men|women|children|soldiers|passengers|lives|of|died|dead|deaths|drowned|(?:were|are) (?:killed|dead|hurt|injured|wounded|missing)|years|months|weeks|days|hours|minutes|seconds|times|cars|homes|houses|containers|ships|words|pages|jobs|animals|species|others|more)\b/i;

/** Every year `text` says. */
const yearsIn = (text) => [...text.matchAll(/\b(?:1\d{3}|20[0-2]\d)(?=s?\b)/g)].filter(({ index }) => {
  const before = text.slice(Math.max(0, index - 40), index), after = text.slice(index + 4, index + 40);
  if (/^s\b/.test(after)) return !PART_BEFORE.test(before);
  return !PART_BEFORE.test(before) && !PART_AFTER.test(after) && (WHEN.test(before) || !(MANY_BEFORE.test(before) || MANY_AFTER.test(after)));
}).map(({ 0: said }) => Number(said));

// ---------- who is a real person ----------

/** Whether a thing by this name is somebody. */
const isSomebody = (name) => Object.hasOwn(PEOPLE, name) || ['people', 'children'].includes(name);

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
  bidder enemy critic critics astronomer rival rivals ally allies opponent ancestor ancestors follower followers
  shop bank school office court government council hospital knocker-upper knocker upper iceman milkman lamplighter town crier supplier referee umpire goalkeeper goalie striker defender batter bowler runner swimmer climber skater diver astronaut winner loser leader voter mp minister mayor president councillor clerk official inspector spokesman spokeswoman spokesperson historian expert researcher volunteer crowd sender receiver receives maker campaigner campaigners protester protesters marcher marchers supporter supporters emigrant emigrants immigrant immigrants landowner refugee refugees survivor survivors
  young old older younger tall short big small little strong tired sleepy asleep awake happy sad angry worried scared calm busy hungry thirsty full hot cold warm wet dry ill poorly sick well better fine safe rich poor new first second third last next right left near far early late fast slow still moving waiting watching listening looking talking reading working sleeping resting settled retired injured shouting guesser watcher
  the a an and or of in on at to for from with without by as is are was not no yes who what when where now then today tomorrow yesterday before after later soon ever never always one two three four five six seven eight nine ten both all any some every each more less most same`.split(/\s+/)
]);
/** More of the same, and more peoples, that may yet be somebody's name (Alaric the Goth, William Painter): a label with one of these alone in it names nobody, but whoever has it is never given a look by chance (`unsure`, in namesOf). */
const PERHAPS = new Set(`briton britons gaul gauls goth goths hun huns vandal vandals
  invader invaders raider raiders attacker attackers barbarian barbarians enemies army armies troops warriors settler settlers villager villagers townsfolk citizen citizens
  gunner gunners messenger rebel rebels mob tribe legion legionary centurion scribe priestess philosopher poet painter photographer spectator spectators juror jurors smuggler evacuee evacuees colonist colonists medic navigator stonemason nobles finder newcomer resident`.split(/\s+/));
/** Peoples of long ago, always said with a capital, and dressed as they were by us. */
const PEOPLES = new Set('viking vikings roman romans greek greeks egyptian egyptians victorian victorians tudor tudors norman normans saxon saxons celt celts aztec aztecs babylonian babylonians'.split(' '));
/** People of ours: made up, and drawn by us as they are. */
const OURS = new Set(['reelie', 'peter', 'imogen', 'count dracula', 'dracula', 'santa', 'father christmas', 'robin hood', 'sherlock holmes', 'cinderella']);

/** Names everybody knows by the one word. */
const FAMOUS = new Set(`cleopatra caesar gandhi napoleon jesus buddha muhammad mohammed moses confucius plato aristotle socrates archimedes boudicca nefertiti tutankhamun hannibal pocahontas shakespeare mozart beethoven bach michelangelo leonardo galileo newton darwin einstein picasso
  hitler stalin lenin mussolini churchill thatcher blair gorbachev putin trump biden obama clinton kennedy zelensky macron merkel modi starmer sunak farage mandela lincoln malala elvis madonna beyoncé beyonce rihanna adele drake eminem oprah zendaya bono sting banksy pelé pele maradona messi ronaldo ronaldinho neymar mbappé mbappe haaland beckham rooney`.split(/\s+/));
/** What goes before a name that everybody is told: never Mr, Miss or Dr, who may be anybody's teacher or doctor. */
const TITLES = new Set('king queen prince princess emperor empress pharaoh president sir lord lady saint pope chairman general admiral tsar'.split(' '));
/** Words that begin a sentence beside somebody's first name, and are no name themselves: "Dear Maya", "On Monday Maya". */
const BESIDE = new Set('mum mam mom mummy dad daddy nan nana nanna nanny gran granny grandma grandad granddad grandpa auntie aunty aunt uncle cousin dear hello hi hey congratulations thanks thank please meet ask tell help give let make send call mr mrs miss ms mx dr sister if but so and because while although since until how why which will can could should would does did has have had is was once this that these those there here it its he she they monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december christmas easter year class team school'.split(' '));
/** What makes two words with capitals an office or a firm, not somebody: Coal Board, British Gas. */
const OFFICES = /^(?:advice|air|airlines?|airways|agency|army|association|bank|board|broadband|centre|church|club|college|committee|company|corporation|council|court|credit|department|direct|energy|express|fund|gas|government|group|hospital|house|housing|insurance|limited|ltd|media|office|ombudsman|parking|party|pensions|police|power|practice|primary|rail|railway|revenue|school|service|services|society|solutions|street|support|surgery|team|telecom|trust|union|university|water)$/;
/** Somebody's own letter or paper, in which nobody is anybody the world knows: their doctor, their landlord, Mr Patel at the school. */
const LETTER = /\b(?:your|our|my) (?:\p{L}+ )?(?:letter|school|nursery|class|teacher|headteacher|landlord|landlady|tenancy|rent|doctor|gp|surgery|appointment|solicitor|employer|manager|payslip|contract|claim|lesson|trip)s?\b|\b(?:the|this) (?:letter|notice|email)\b|\bletter (?:says|from|is)\b/iu;
/** A film about somebody's own family, whatever year it says. */
const FAMILY = /\b(?:your|our|my) (?:\p{L}+ )?(?:nan\w*|nana|gran\w*|mum\w*|mom\w*|dad\w*|family|son|daughter|brother|sister|wife|husband|aunt\w*|uncle|cousin|twins?|children|kids?)\b/iu;

/** One or more names in a row: "Tom and Sarah Okafor". */
const NAMES = "((?:\\p{Lu}[\\p{L}\\p{M}'\u2019-]+(?:,? (?:and|&) | )?)+)";
/** Somebody's own family by name: "your sister Elsie". */
const KIN_TO = new RegExp(`\\b(?:[Yy]our|[Oo]ur) (?:\\p{Ll}+ )?(?:mum|mam|mom|mother|dad|father|nan|nana|nanna|gran|granny|grandma|grandmother|grandad|granddad|grandpa|grandfather|son|daughter|brother|sister|twin|wife|husband|aunt|auntie|uncle|cousin|friend|mate) ${NAMES}`, 'gu');
/** As a family says a name, "Nan Rose", but no Uncle Sam, nor Uncle Joe, who was Stalin; and whoever is wished a happy birthday, or Christmas. */
const KIN_CALLED = new RegExp(`\\b(?:Mum|Mam|Mom|Mummy|Dad|Daddy|Nan|Nana|Nanna|Gran|Granny|Grandma|Grandad|Granddad|Grandpa|Auntie|Aunty|Uncle(?! (?:Sam|Joe|Tom)\\b)) ${NAMES}`, 'gu');
const GREETED = new RegExp(`\\b(?:[Hh]appy (?:[\\p{L}\\p{N}]+ ){0,3}(?:[Bb]irthday|[Aa]nniversary|[Rr]etirement|[Cc]hristmas)|[Mm]erry [Cc]hristmas|[Cc]ongratulations),? (?:to )?(?!To You\\b)(?:dear )?${NAMES}`, 'gu');
/** What only a film made for somebody says to them. */
const TO_THEM = /\byou (?:\w+ ){0,2}(?:were born|grew up|met|married|worked|served|moved|retired|left school|came here)\b|\byour story\b|\b(?:film|reel) is (?:all )?(?:about|for) you\b|\b(?:from|love from) (?:all of us|us all|everyone|everybody|all the family)\b/i;
/**
 * Whose own film reel `raw`, whose words are `texts`, is: { names, gift }, the words of the names in it that are somebody's own, and whether it is a
 * present. A film that greets somebody is one only where it speaks to them, or greets a first name alone that is said with no other name beside
 * it and is somebody drawn in it; and never where it tells of a year before 1900 or names somebody everybody knows. "Happy birthday, Rosa Parks"
 * is no present (24 Dec 2026).
 */
function ownIn(raw, texts, paired) {
  const whole = texts.join('. '), called = (re) => [...whole.matchAll(re)].map(([, names]) => words(names).map(plain).filter((word) => word !== 'and' && !BESIDE.has(word))).filter((names) => names.length);
  const names = new Set(called(KIN_TO).flat().filter((word) => !FAMOUS.has(word)));
  if (yearsIn(whole).some((year) => year < 1900) || LONG_AGO.test(whole) || words(whole).some((word) => /^\p{Lu}/u.test(word) && FAMOUS.has(plain(word)))) return { names, gift: false };
  const kin = called(KIN_CALLED), greeted = called(GREETED), spoken = TO_THEM.test(whole);
  const people = new Set((raw?.scenes ?? []).flatMap((scene) => scene?.picture?.things ?? []).filter((thing) => isSomebody(thing?.is)).flatMap((thing) => words(thing.label).map(plain)));
  const alone = greeted.filter((one) => one.length === 1 && !paired.has(one[0]) && people.has(one[0])), mine = [...(spoken ? [...kin, ...greeted.filter((one) => kin.length || !one.some((word) => paired.has(word)))] : []), ...alone];
  for (const word of mine.flat()) names.add(word);
  return { names, gift: mine.length > 0 };
}

/** A year or two beside a name, which leave it the name it was: "Rosa Parks, 1955". */
const YEAR_BESIDE = /[,:]? \(?(?:1\d{3}|20\d\d)(?: ?[-\u2013] ?(?:1\d{3}|20\d\d))?\)?$/;
/** A crowd that is somebody's, or somewhere's, is nobody by name: "Rome's army", but "Henry's wife" is Catherine. Nor is it given a look by chance (`unsure`). */
const CROWD = /['\u2019]s? (?:army|armies|troops|soldiers|sailors|warriors|navy|forces|men|people|crew|enemies|allies|leaders|workers|farmers|citizens|followers|supporters|children|families|neighbours)$/i;
/** Somebody's own ("Your daughter", "Her twin") is nobody by name. */
/** "Nan Rose", in a film of somebody's own family. */
const KIN = /^(?:nan\w*|nana|gran\w*|mum\w*|mom\w*|dad\w*|aunt\w*|uncle|cousin|baby|little|young|old|great)\s/i;
const THEIRS = /^(?:your|my|our|his|her|their|another|other|some)\s/i;

/**
 * Whether a label on somebody in reel `raw` is a real person's name, or a country's or a firm's, as nobody can say what either looks like:
 * asked of a label. A word is a name where it starts with a capital, is no word for anybody at all (ANYBODY), and is nowhere in the reel
 * in small letters. A first name alone is somebody's own, and drawn as anybody is ("Maya has been picked for the gala"), unless the reel
 * also gives it with a surname or a title beside it, tells of a year before 2000, or it is one everybody knows (FAMOUS). Nobody in
 * somebody's own letter (LETTER) is, nor in a film made for them (ownIn).
 */
function namesOf(raw) {
  // (a word beside a name is read by its last 40 letters: no name is longer)
  const small = new Set((raw?.scenes ?? []).flatMap((scene) => words(wordsOf(scene))).filter((word) => /^\p{Ll}/u.test(word)).map(plain));
  // said as a name is, with its capital in the middle of a sentence: "so King led a boycott", but "the King" is only what he was
  const said = new Set((raw?.scenes ?? []).flatMap((scene) => [scene?.say, scene?.caption]).flatMap((text) => [...String(text ?? '').matchAll(/([\p{L}\p{M}'\u2019-]{1,40}),? (?=(\p{Lu}[\p{L}\p{M}'\u2019-]+))/gu)]).filter(([, before]) => !/^(?:the|a|an|old|new|our|your)$/i.test(before)).map(([, , name]) => plain(name)));
  // what somebody does is no name either: a sneezer sneezes, and a cheesemaker makes
  const does = (word) => /(?:maker|holder|keeper|worker|owner|seller|man|woman|men|women)s?$/.test(word) || [...small].some((one) => one.length > 3 && [`${one}r`, `${one}er`, `${one}rs`, `${one}ers`, `${one.replace(/e$/, '')}ing`].includes(word));
  const known = (word) => (!said.has(word) || PEOPLES.has(word)) && (ANYBODY.has(word) || small.has(word) || does(word) || [word.replace(/s$/, ''), word.replace(/es$/, ''), `${word}s`].some((one) => ANYBODY.has(one) || small.has(one)));
  /** Each word of `text` that stands beside another name or a title: Alexander Graham Bell, King Harold. */
  const pairs = (text) => [...text.matchAll(/(\p{Lu}[\p{L}\p{M}'\u2019-]{1,40}|\p{Lu}\.?) (?:(?:of|the|de|van|von|da|bin|al) )?(?=(\p{Lu}[\p{L}\p{M}'\u2019-]+))/gu)].map(([, one, two]) => [plain(one), plain(two)])
    .filter(([one, two]) => !OFFICES.test(two) && !BESIDE.has(one) && !BESIDE.has(two) && !known(two) && (TITLES.has(one) || !known(one))).flat();
  const texts = [raw?.title, ...(raw?.scenes ?? []).flatMap((scene) => [scene?.say, scene?.caption])].map((text) => String(text ?? '')), whole = texts.join('. ');
  const family = FAMILY.test(whole), full = new Set(texts.flatMap(pairs)), { names: own, gift } = ownIn(raw, texts, full), old = yearsIn(whole).some((year) => year < 2000), past = !gift && !family && (old || LONG_AGO.test(whole) || BEFORE_CHRIST.test(whole) || REGNAL.test(whole));
  const theirs = !old && LETTER.test(whole);
  // whoever wrote the reel says who in it the world knows, by the words that are their own: "King", never "Dr"
  const real = Array.isArray(raw?.real) ? new Set(raw.real.flatMap((name) => words(name).map(plain)).filter((word) => !BESIDE.has(word) && !TITLES.has(word) || raw.real.some((name) => plain(name) === word))) : null;
  // an empty list is its word that they are somebody's own, whenever they were born: then only a name the whole world knows is somebody real
  const theirOwn = real !== null && raw.real.length === 0;
  /** Whether a label is a name, where whatever `may` be nobody's is nobody's, or, without it, is taken for somebody's. */
  const isName = (label, may) => {
    const text = String(label ?? '').trim();
    if (!text || (may && CROWD.test(text))) return false;
    if (real && words(text).some((word) => /^\p{Lu}./u.test(word) && real.has(plain(word)))) return true;
    if (theirs || OURS.has(text.toLowerCase()) || THEIRS.test(text) || (family && KIN.test(text))) return false;
    const [first, ...rest] = words(text);
    // "Chilly crew" and "School office" only begin with a capital, as any label does
    if (rest.length && rest.every((word) => /^\p{Ll}/u.test(word)) && ANYBODY.has(plain(rest.at(-1))) && !said.has(plain(first))) return false;
    const all = words(text), names = all.filter((word) => /^\p{Lu}./u.test(word) && !known(plain(word)) && !(may && PERHAPS.has(plain(word))));
    if (own.size && names.every((word) => own.has(plain(word)))) return false;
    // whose reel's writer has said who is real leaves only a name said as one, with its capital in the middle of a sentence: "Israelis", "Rome", never "Townsperson"
    return names.length > 0 && ((past && !theirOwn && !/\d/.test(text.replace(YEAR_BESIDE, '')) && (raw?.tone === undefined || names.some((word) => said.has(plain(word))))) || names.some((word) => FAMOUS.has(plain(word)) || (!real && full.has(plain(word)))) || (!real && pairs(text).length > 0));
  };
  // what is grave is worked out from everybody who may be somebody (`maybe`)
  // whoever may be somebody real, and is not taken for them, is told apart from everybody else: they keep their clothes, and have nobody's face (samePeople)
  return Object.assign((label) => isName(label, true), { unsure: (label) => !isName(label, true) && isName(label, false), maybe: (label) => isName(label, false) });
}

/** An item of a row of small pictures (icons, flow, compare) as it is drawn: a real person's is the plain figure in grey, unless its skin and hair are both told. */
function greyItem(item, named) {
  return ['woman', 'man', 'girl', 'boy', 'baby', 'person'].includes(item?.icon) && (named.maybe ?? named)(item.label) && !(item.skin && item.hair) ? { icon: 'person', label: item.label, grey: true } : item;
}

// ---------- what is grave, and what is only calm ----------

/** Words that make a whole reel grave wherever they are said. */
const ALWAYS = /\b(?:genocid|holocaust|shoah|pogrom|ethnic cleansing|(?:concentration|death|extermination) camp|gas chamber|mass (?:murder|grave|shooting|killing)|lynch(?:ed|ing)|child abuse|sexual abuse|génocid|völkermord|genocidio|genocídio|olocausto)/i;
/** What is grave however long ago it was. */
const ATROCITY = /\b(?:enslav\w*|slavery|slaves?|esclav\w*|sklaver\w*|massacres?|massacred|atrocit\w*|war crimes?|terrorists?|terrorism|terror attacks?|famines?|starvation|starved|ku klux klan|auschwitz|hiroshima|nagasaki|aberfan|hillsborough|grenfell|chernobyl|9\/11|september 11|raped?|rapists?)\b/i;
/** What is grave unless its writer, who read the question, says it is calm: what to do when somebody dies, why we wear poppies. */
const SORROW = /\b(?:war dead|bereave\w*|grie(?:f|ving)|stillb(?:orn|irths?)|miscarr\w*)\b/i;
/** Somebody killed, and not only dying: grave even in a reel its writer says is calm. */
const KILLED = /\b(?:kill(?:s|ed|ing)?|shot|shoot(?:s|ing)?|murder\w*|assassinat\w*|execut(?:ed|ion)|hanged|stabbed|bombed|beaten|tortur\w*)\b/i;
const KIN_WORDS = '(?:mum|mom|dad|mother|father|gran\\w*|great-gran\\w*|nan|nana|baby|son|daughter|husband|wife|brother|sister|twin|uncle|aunt\\w*)';
/** Somebody's own, killed: "Your son was killed by a drunk driver" is of today where no year is said, whatever its writer says of the rest. */
const OWN_KILLED = new RegExp(`\\b(?:my|your|our) (?:\\w+ )?(?:${KIN_WORDS}|friend|partner|boyfriend|girlfriend|child|children|parents)\\b[^.!?]{0,40}\\b(?:killed|shot|stabbed|murdered|beaten to death)\\b`, 'i');
/** Somebody's own death, or somebody put to death. */
const DEATH = new RegExp([
  "\\b(?:murder\\w*|assassinat\\w*|behead\\w*|guillotin\\w*|hanged|tortur\\w*|funerals?|death toll|suicid\\w*|suizid\\w*|selbstmord\\w*)\\b",
  '\\b(?:took|take|taking|taken|ended|end|ending) (?:his|her|their|your|my) own (?:life|lives)\\b|\\bkill(?:s|ed|ing)? (?:himself|herself|themselves)\\b',
  '\\b(?:was|been|be|being) (?:\\w+ly )?(?:executed|killed|shot|stabbed|drowned|burned alive|buried alive)\\b',
  '\\b(?:he|she)\\b[^.!?]{0,80}\\bdied (?:in|on|at|aged|from|of)\\b',
  '\\bshot (?:him|her) dead\\b|\\b(?:stabbed|beaten|crushed|burned|burnt|trampled|frozen|froze) to death\\b|\\b(?:teenager|boy|girl|man|woman|child|baby|student|toddler)\\b[^.!?]{0,30}\\b(?:killed|stabbed|murdered|shot dead)\\b',
  '\\b(?:his|her|their) (?:own )?(?:death|execution|murder|killing)\\b',
  '\\b(?:on board|aboard|astronauts?|the crew)\\b[^.!?]{0,30}\\b(?:died|were killed|perished|drowned|lost their lives)\\b|\\b(?:lost (?:his|her|their) (?:life|lives)|passed away|slipped away (?:peacefully|quietly|just|in)|born still|(?:he|she) never recovered|(?:he|she|they|people) did(?: not|n.t) survive|heart stopped (?:suddenly|beating)|did(?: not|n.t) live to see|never seen alive|bod(?:y was|ies were) found)\\b',
  '\\b(?:he|she)\\b[^.!?]{0,20}\\b(?:never|did(?: not|n.t)) (?:come|came|get|got) home(?: again| that (?:day|night))?(?=[.!?,;]|$)',
  '\\b(?:my|your|our|his|her|their) (?:(?:old|poor|dear|family|pet) )?(?:pet|dog|puppy|cat|kitten|rabbit|hamster|guinea pig|pony|horse|goldfish|budgie|parrot)\\b[^.!?]{0,20}\\b(?:died|dying|passed away|put to sleep(?! (?:for|by|with|before)\\b))',
  `\\b(?:lost|losing) (?:(?:my|your|our|his|her|their|a) )?${KIN_WORDS}\\b(?!['\u2019-]| (?:teeth|tooth|weight|hair|fat|fluff|feathers|fur|bump)\\b)|\\bdid (?:my|your|our|his|her|their) ${KIN_WORDS} die\\b|\\b${KIN_WORDS} was dying(?! (?:to|for|of (?:boredom|embarrassment|shame|laughter))\\b)|\\b(?:he|she)(?: is| was|['\u2019]s) dead(?=[.,!?;:]|$| (?:and|now|when|before|by)\\b)|\\b${KIN_WORDS}(?: is|['\u2019]s) (?:dead(?=[.,!?;:]|$| (?:and|now|so|but)\\b)|dying(?! (?:her|his|their|my|your|the|it|to|for|of (?:boredom|embarrassment|shame|laughter))\\b))|\\b(?:was|were|been) found dead(?=[.,!?;:]|$| (?:in|at|on|by|near|after|this|last)\\b)`,
  '\\b(?:he|she|son|daughter|classmate|colleague|loved one|great-gran\\w*|wife|husband|mother|father|mum|dad|king|queen|baby|brother|sister|friend|gran|granny|grandma|grandmother|grandad|grandpa|grandfather|nan|nana|aunt|auntie|uncle|cousin|partner|twin|neighbour|teacher)\\s+(?:(?:later|soon|then|finally|sadly|also|both|had|has|was|were|been|and|\\w+ly)\\s+){0,3}(?:died|dead|dying|drowned|perished)\\b'
].join('|'), 'i');
/** A name before a death: "Mary Seacole died", never "The battery died" or "Phones died". */
const NAMED_DEATH = /(?:^|[^.!?\s]\s+)(?!(?:Mine|Yours|Ours|Theirs|It|This|That|One|Everything|Nothing)\s)\p{Lu}\p{L}+\s+(?:\p{Ll}+ly\s+)?(?:died|was (?:killed|shot|hanged|executed|murdered))\b|\b(?:shot|murdered|stabbed|assassinated) (?:President |King |Queen |Prince |Dr )?\p{Lu}\p{L}+|\bdid (?:the )?\p{Lu}[\p{L}'\u2019-]+ (?:\p{Lu}[\p{L}.]* )*die\b/u;
const NUMBERS = '(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|[a-z]+teen|(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:-[a-z]+)?|hundreds?|thousands?)';
/** What is sold under a name, whose end is nobody's: "My Toyota died". Anybody else called something is somebody ("My Nanna died"). */
const SOLD = /\b(?:[Mm]y|[Yy]our|[Oo]ur|[Tt]he) (?:(?:old|new) )?(?:Toyota|Ford|Nissan|Honda|Vauxhall|Volkswagen|VW|Audi|BMW|Mercedes|Renault|Peugeot|Citroen|Skoda|Seat|Fiat|Kia|Hyundai|Mazda|Volvo|Tesla|Mini|Fiesta|Corsa|Golf|Astra|iPhone|iPad|MacBook|Mac|Kindle|Xbox|PlayStation|Nintendo|Switch|Samsung|Galaxy|Pixel|Dell|Lenovo|Chromebook|Fitbit|Garmin|Apple Watch|Hoover|Dyson|Roomba|Alexa|Wi-?Fi)\w* (?=(?:\p{Ll}+ly )?died\b)/gu;
/** A reel named for something that happened: one line that tells how many died is what it is about. */
const EVENT = /^what happened\b(?! in (?:the )?\d)|\bday the music died\b|\b(?:disasters?|fires?|floods?|earthquakes?|tragedy|crash|explosion|bombing|attacks?|shooting|sinking|collapse|crush)\b/i;
/** Many people's deaths, as a number of them or as something that kills. */
const DEATHS = new RegExp([
  '\\b(?:black death|bubonic plague|great plague|titanic|lusitania|pompeii)\\b',
  "\\b(?:people|men|women|children|child|babies|soldiers|sailors|troops|passengers|crew|civilians|prisoners|patients|victims|workers|miners|villagers|pupils|lives|thousands|millions?|hundreds|dozens)\\b[^.!?]{0,60}\\b(?:died|die|killed|drowned|perished|dead|deaths?|lost their lives)\\b",
  '\\b(?:killed|killing|claimed|deaths? of)\\b[^.!?]{0,40}\\b(?:people|men|women|children|soldiers|civilians|passengers|lives|thousands|millions?|hundreds)\\b|\\bcosts?\\b[^.!?]{0,40}\\blives\\b',
  '\\b(?:covid\\S*|corona\\w*|flu|influenza|cholera|plague|smallpox|typh\\w+|tuberculosis|pandemic|epidemic|outbreak|disease|virus|war|battle|fire|famine|earthquake|floods?|tsunami|storm|hurricane|cyclone|avalanche|landslide|explosion|disaster|heatwave|measles|polio|malaria|aids|ebola|crash|sinking|bombing) (?:has |have |had )?(?:claimed|cost)\\b[^.!?]{0,40}\\b(?:people|men|women|children|soldiers|civilians|passengers|victims|thousands|millions?|hundreds|dozens|\\d[\\d,]{0,20})\\b(?!%)',
  '\\bkill(?:s|ed) (?:\\w+ ){0,3}(?:villagers|sailors|pupils|miners|workers|patients|prisoners|troops|babies)\\b',
  `\\b(?:people|men|women|children|fans|workers|crew|passengers|pupils|families|them|\\d{2,}|${NUMBERS})\\b[^.!?]{0,50}\\b(?:(?:never|not|didn't|n't) (?:make it|made it|come|came|get|got|go|went|returned?|reach(?:ed)?)\\b[^.!?]{0,20}(?:home|back|out|shore|returned?|again)|never (?:returned|came home))\\b|\\b(?:\\d{2,}|${NUMBERS}) (?:people |children )?were crushed(?=[.!?,;]|$| to death)`,
  `\\b(?:lives were lost|(?:${NUMBERS}|all|both|everyone|everybody)\\b[^.!?]{0,30}\\bwere (?:all |both )?(?:lost|killed))\\b|\\b(?:${NUMBERS}) (?:[a-z]+ ){0,3}(?:died|perished)\\b`,
  '\\bkill(?:s|ed|ing) (?:(?:about|around|over|nearly|almost|some|up to|more than|at least|another|an estimated) )?\\d[\\d,]{0,20}(?![\\d%]|[.,]\\d)(?: (?:million|thousand|hundred))?(?=[.!?,;]|$| (?:in(?! (?:every|each|an? hundred|a thousand)\\b)|on|and|that|when|here|there)\\b)',
  '\\bwere (?:\\w+ly |all |both )?(?:executed|killed|shot|stabbed|drowned|burned alive|buried alive)\\b',
  '\\bshot dead (?:\\w+[ -]){0,2}(?:\\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\\w+teen|\\w+ty(?:-\\w+)?|dozens|hundreds|of them)\\b',
  '\\b(?:\\d{2,}|\\d[\\d,]{0,20},\\d{3})(?: ?%| per cent| percent)? (?:[\\w\'-]+,? ){0,8}(?:died|die|killed|drowned|perished|dead|deaths?|lost their lives)\\b',
  '\\b(?:most|many|more|some|few|half|all) (?:of (?:them|us|those) |people [^.!?]{0,20})?died\\b'
].join('|'), 'i');
/** What asks for calm pictures without anybody's death being told. */
const SOMBRE = /\b(?:apartheid|nazis?|hitler|atom(?:ic)? bombs?|deported|deportations?|windrush scandal|jack the ripper|blitz|aids (?:crisis|epidemic)|cot deaths?|sudden infant death|(?:when|if|after|once|before) (?:some(?:one|body)|a (?:person|parent|relative|partner|friend|loved one)) (?:dies|died|has died)(?! (?:in|on) (?:the |a |your )?(?:game|level|round|board|film|story|play|show|episode|match|book|series)\b)|regist(?:er|ers|ered|ering|ration of) (?:a|the|their|his|her|your|my|(?:my|your|his|her|their) \w+['\u2019]s) death|death certificates?|(?:lost|lose|losing|loss of) (?:the|a|my|your|our|his|her|their) (?:baby|child|pregnancy)(?=[.,!?;:]|$| (?:and|at (?:birth|\w+ weeks|\w+ months)|before|after|last|when|but|is|hurts?|can|feels?)\b)|end(?:ing|ed)? (?:it all|(?:my|your|his|her|their) life)(?! (?:insurance|assurance|cover|policy|membership|sentence|in|as|with)\b)|overdos(?:e|es|ed|ing)(?! on (?:chocolate|sun\w*|sugar|cakes?|sweets|coffee|telly|tv|cheese|colou?r)\b)|samaritans|self[- ]harm\w*|suicidal|want(?:s|ed|ing)? to die|kill(?:ing)? (?:your|my|him|her)self|been (?:hurting|cutting) (?:your|my|him|her)self|(?:when|if|after|once|before) (?:my|your|our|his|her|their) (?:\w+ )?(?:mum|mom|dad|mother|father|parents?|husband|wife|partner|spouse|brother|sister|son|daughter|child|baby|gran\w*|nan|nana) (?:dies|die|has died)|(?:partner|husband|wife|boyfriend|girlfriend|dad|mum|father|mother|stepdad|stepmum) (?:hits|hit|beats|hurts|is hitting|is hurting) (?:me|you|him|her|them)(?! (?:at|in|to|on|by|every time)\b)|domestic (?:abuse|violence)|(?:dog|cat|pet|puppy|kitten|rabbit|horse|pony|hamster)\b[^.!?,]{0,12}\b(?:is|was|be|been|being|get|getting|have|having|had) (?:\w+ly )?(?:put down|put to sleep(?! (?:by|with|for)\b))|(?:have|having|had|put|putting) (?:my|your|our|his|her|their|the|a) (?:\w+ )?(?:dog|cat|pet|puppy|kitten|rabbit|horse|pony|hamster) (?:put )?(?:down(?! (?:on|in|for)\b)|to sleep(?! (?:by|with|for)\b))|no heartbeat|heartbeat (?:could not|cannot|couldn.t|was not) be found|(?:he|she) (?:hits|beats|hurts|is hitting|is hurting) me(?! (?:at|in|to|on|by|every time)\b)|(?:biopsy|scan|tests?|results?) (?:has |have |had )?(?:found|shows?|showed) (?:that you have |you have |signs of |it is |a )?(?:\w+ )?(?:cancer|tumour))\b/i;
/** Long ago by name, whatever year is said beside it; and the wars whose dead are not long ago yet. */
const HISTORY = /\b(?:titanic|lusitania|pompeii|black death|bubonic plague|great plague)\b/i, WARS = /\b(?:world wars?|somme|passchendaele|gallipoli|verdun|ypres|d-day|dunkirk)\b/i;
/** The ancient world, whose slaves are part of its history, as those of the Atlantic trade never are. */
const ANCIENT = /\b(?:ancient|romans?|rome|egypt\w*|pharaohs?|pyramids?|greeks?|sparta\w*|vikings?|aztecs?|babylon\w*|gladiators?)\b/i, SLAVES = /\b(?:enslav\w*|slavery|slaves?)\b/gi, TRADE = /\b(?:atlantic|transatlantic|plantations?|abolish\w*|abolition\w*)\b/i;
/** The first year still in somebody's memory, or their mother's. */
const REMEMBERED = 1930;
/** The same words said of nothing grave, taken out before anything is looked for. */
const HARMLESS = /\b(?:one touch[^.!?]{0,20} dead|pretend\w*[^.!?]{0,20} dead|dead and buried|claimed (?:by|back|for|that|as|on|benefits?|tax|credit|universal|\w+ benefit)|(?:you|i|we|he|she|they|people|families|customers|parents|employers|companies|firms|carers|workers|scammers|some|many|who|both|have|had) claimed|(?:dying|dyed) (?:(?:her|his|their|my|your|the) )?(?:own )?(?:hair|eyebrows|beard|roots|fringe|clothes|jeans|shirt|dress|fabric|wool|cloth|eggs?)|(?:oilseed|fields? of) rape|rape[ -]?(?:seeds?|oil|plants?|fields?|crops?|flowers?|honey)|(?:a|the|one|fair|loaded|biased|weighted|sided) die|(?:code|programs?|commands?|scripts?|lines?|functions?|instructions?|quer(?:y|ies)|trades?|orders?|plans?|loops?|wills|(?:the|a|his|her|their|your|my) will) (?:(?:in|inside|of|for|to|that|this|each|then|has|have|had|will|can|must|should|may|might|to|only|\w+ly) (?:the |a |your |this )?(?:loop |file |block |function |script |program |page )?){0,2}(?:be|is|are|was|were|been|being) (?:\w+ly )?executed|(?:videos?|films?|movies?|scenes?|adverts?|ads?|clips?|footage|episodes?|photos?|pictures?) (?:was|were|been|being) (?:\w+ly )?shot (?=on|in|at|with|by|over|from|using)|(?:batter(?:y|ies)|phones?|laptops?|computers?|tablets?|engines?|cars?|screens?|chargers?|boilers?|motors?|consoles?|routers?|signals?|cells?) (?:(?:is|are|was|were|has|have|had|just|then|also|soon|\w+ly) ){0,3}(?:dead|died|dies?|dying)|suicide (?:squeezes?|runs?|sprints?|doors?|pass(?:es)?|burns?)|(?:like|blue|bloody) murder|murder on |(?:away with|pretend) murder\w*|murder(?:ed|ing|s)? (?:a |an |the |that |this |my |your |our |his |her |their )?(?:songs?|chorus|tune|solo|notes?|classic|accent|dance|drink|pint|curry|sandwich|language|in minutes)|(?:after|since|until|before) (?:his|her|their) death|(?:after|since|until|before|when|once) (?:he|she|they) (?:had )?died|murder of crows|killer whales?|slave to|bath bombs?|slave names?|starved of (?:oxygen|light|sleep|water|air|cash|money|attention)|dead (?:sea|end|ends|skin|batter(?:y|ies)|heat|weight|leaves|leaf|cells?|wood|stars?|pixels?|links?)|death (?:valley|star|cap)|execut\w+ (?:an? |the |your )?(?:code|programs?|commands?|scripts?|files?|orders?|plan)|(?:fish|plants?|flowers?|roses?|trees?|seedlings|crops|grass|lawn|bees|wasps|ants|insects|flies|moths|butterflies|slugs|corals?|mammoths|dinosaurs) (?:(?:have|had|has|all|just|then|also|soon|\w+ly) ){0,2}(?:died|dies?|dead|dying|perished)|died (?:on stage|on (?:his|her|their|its|my|your) (?:feet|arse)|laughing|of (?:laughter|laughing|embarrassment|boredom|shame|curiosity)|down|out|away)|(?:kill|kills|killed|killing) (?:the |off |any |most |all )?(?:germs?|bacteria|bugs?|weeds?|mould|yeast|viruses|time|pain)|drown(?:ed|ing) (?:out|in))\b/gi;

/** The Prophet Muhammad, in any spelling, and what tells him from anybody else of that name (a boxer, a friend). */
const PROPHET = 'm[ou]hamm?[ae]d', FAITH = "prophet|islam\\w*|muslims?|allah|q[ou]r['\u2019]?an|koran|mecca|makkah|medina";

/** Whether reel `raw` tells of the Prophet Muhammad, whom nobody is to draw, not even as an outline: then there are no people in it at all, only words and things. */
function drawsNobody(raw) {
  const all = [raw?.title, ...(raw?.scenes ?? []).map(wordsOf)].join('. ');
  return new RegExp(`\\b${PROPHET}\\b(?! ali\\b)`, 'i').test(all) && new RegExp(`\\b(?:${FAITH})\\b`, 'i').test(all.replace(/\bm[ou]hamm?[ae]d ali\b[^.]*/gi, ' '));
}

/** A thing somebody was in or beside, which is not what died: "All four people in the car died". */
const WITHIN = /\b(in|on|inside|aboard|from|of|by|near|behind|with|without|using|under|beside|outside|at) (?:[\w'\u2019-]+ ){0,3}?(?:videos?|films?|movies?|photos?|pictures?|clips?|footage|phones?|laptops?|computers?|tablets?|engines?|cars?|cells?|batter(?:y|ies)|screens?)\b/gi;
/** What of a film was filmed, which nobody died of: "The first scenes of the film were shot in Leeds". */
const FILMED = /\b(?:scenes?|parts?|bits?|endings?|openings?|episodes?|shots?|most|half|all|rest|much|some) (?:of|in|from) (?:[\w'\u2019-]+ ){0,3}?(?:videos?|films?|movies?|adverts?|series|shows?|footage) (?:was|were|been|being) (?:\w+ly )?shot\b/gi;
const told = (text) => text.replace(FILMED, ' ').replace(WITHIN, '$1 it').replace(HARMLESS, ' ');
const THE = /\b(?:der|das|und|ist|nicht|ein|eine|het|een|niet|voor|je)\b/gi;
/** Whether `text` is German or Dutch, by two of its small words: "van der Berg" is one. */
const isTheirs = (text) => new Set((text.match(THE) ?? []).map((word) => word.toLowerCase())).size > 1;
/** A tale, or a game, where somebody who is dead is up again on the next page: "The dwarfs think she is dead". */
const TALE = /\b(?:snow white|sleeping beauty|dwar(?:fs|ves)|prince charming|fairy ?(?:tales?|godmother)|knock,? knock|only joking|once upon a time|juliet|zombies?|vampires?|final boss|boss (?:fight|battle)|respawns?|extra li(?:fe|ves)|hit points|health bar|minecraft|roblox|fortnite|mario|bowser|zelda|pok[eé]mon|(?:hit|stomp on|jump on|shoot|punch|bop) (?:him|her|it) (?:\w+ ){0,2}times|(?:this|next|each|every|last|first) level|level (?:up|\d+))\b/i;
/** A murder in a reel about crows, and what was shot in one about photographs and films, with nobody hurt in it: neither is anything grave. */
const CROWS = /\bcrows?\b/i, GAME = /\b(?:murder myster\w*|wink murder|whodunn?its?|cluedo|board games?|video games?|card games?|playground games?)\b/i, CAMERA = /\b(?:photo\w*|cameras?|film(?:s|ed|ing|makers?)?|lens(?:es)?|portraits?|movies?|cinema\w*|black and white|sunrise|sunset|close-ups?)\b/i, HURT = /\b(?:kill\w*|dead|died|dies|death|murder\w*|assassin\w*|wound\w*|guns?|gunman|bullets?|rifles?|police|soldiers?)\b/i;
function unharmed(all) {
  if (TALE.test(all)) return (text) => text.replace(/\b(he|she)(?: is| was|['\u2019]s) dead\b/gi, '$1');
  if (CROWS.test(all)) return (text) => text.replace(/\bmurders?\b/gi, ' ');
  if (GAME.test(all)) return (text) => text.replace(/\b(?:murder\w*|victims?|die|died|dead|killers?|killed)\b/gi, ' ');
  return CAMERA.test(all) && !HURT.test(all) ? (text) => text.replace(/\bshot\b/gi, ' ') : (text) => text;
}

/** Whether reel `raw` is the story of real people, not of slavery itself: some are on the stage in three scenes or more, one of them named as it opens. */
function isLife(raw) {
  const named = namesOf(raw).maybe, title = String(raw?.title ?? ''), opens = `${title} ${wordsOf(raw?.scenes?.[0])}`;
  const met = (raw?.scenes ?? []).map((scene) => (scene?.picture?.things ?? []).filter((th) => isSomebody(th?.is) && named(th.label)).map((th) => words(th.label).at(-1))).filter((all) => all.length);
  return title.search(SLAVES) < 0 && met.length > 2 && met.flat().some((name) => opens.includes(name));
}

/**
 * How each scene of reel `raw` is to be shown, in order: 'grave' (quiet pictures: quietPicture), 'calm' (its own pictures, with nothing ticked, crossed,
 * cheered or joked in them: calmPicture) or null (as it is). A death within living memory is grave and an atrocity always is; older history is calm, so that
 * Henry VIII, the Black Death and Nelson Mandela are the school questions they are. Both hold for the whole reel where its name, its first scene or two scenes tell of it.
 */
function moods(raw) {
  const heard = [String(raw?.title ?? ''), ...(raw?.scenes ?? []).map(wordsOf)].map(told).map((text, _, all) => (['german', 'dutch'].includes(raw?.language) || isTheirs(all.join(' ')) ? text.replace(/\bdie\b/gi, ' ') : text)), [name, ...scenes] = heard.map(unharmed(heard.join('. '))), all = [name, ...scenes].join('. ');
  if (drawsNobody(raw)) return (raw?.scenes ?? []).map((scene) => (nobodyIn(scene?.picture) ? 'calm' : 'grave'));   // its own places and things, with nobody there, or else its words alone
  if (ALWAYS.test(all)) return scenes.map(() => 'grave');
  const years = yearsIn(all), war = WARS.test(all), history = HISTORY.test(all),
    part = isLife(raw) || (ANCIENT.test(all) && !TRADE.test(all));   // slavery, where it is part of somebody's story, or of the ancient world's
  const longAgo = years.length ? years.filter((year) => year < REMEMBERED).length > years.length / 2 : LONG_AGO.test(all) || BEFORE_CHRIST.test(all) || REGNAL.test(all) || (ANCIENT.test(all) && !TRADE.test(all));
  /** What `text` tells of: 'grave', 'calm', 'deaths' (many people's, of today, and nothing more: grave only where the reel is about them), or null. */
  const tells = (text) => {
    if (ATROCITY.test(part ? text.replace(SLAVES, ' ') : text) || (SORROW.test(text) && raw?.tone !== 'calm')) return 'grave';
    const one = DEATH.test(text) || NAMED_DEATH.test(text.replace(SOLD, 'it '));
    if (!one && !DEATHS.test(text)) return SOMBRE.test(text) || ATROCITY.test(text) ? 'calm' : null;
    const here = yearsIn(text);
    // its writer says it is calm, which is older history: so it is, but where somebody was killed in a year still in living memory
    if (raw?.tone === 'calm' && !years.length && OWN_KILLED.test(text)) return 'grave';
    if (raw?.tone === 'calm') return KILLED.test(text) && (here.length ? here : years).some((year) => year >= REMEMBERED) ? (one ? 'grave' : 'deaths') : 'calm';
    const past = history || (!war && (here.length ? here.every((year) => year < REMEMBERED) : longAgo));
    return past ? 'calm' : one ? 'grave' : 'deaths';
  };
  if (raw?.tone === 'grave') return scenes.map(() => 'grave');
  const found = scenes.map(tells), named = tells(name), first = [named, found[0]], heavy = (mood) => mood === 'grave' || mood === 'deaths';
  // and where one scene is grave, nobody cheers in the others: Dr King's crowd threw confetti two scenes before he was shot
  const calm = raw?.tone === 'calm' || first.some(Boolean) || found.includes('grave') || found.filter(Boolean).length > 1;
  // one line alone makes its own scene quiet, and no more ("She died on stage at her first gig"), unless it opens a reel named for whoever died
  const theirs = heavy(found[0]) && String(raw?.title ?? '').split(/[^\p{L}'\u2019-]+/u).slice(1).some((word) => /^\p{Lu}./u.test(word) && scenes[0].includes(word));
  const event = EVENT.test(name) && !SOMBRE.test(name) && found.some(heavy);
  if (heavy(named) || theirs || event || found.filter(heavy).length > 1) {
    // its writer, who read the question, says it is not: calm, then, but where it is an atrocity after all
    const calmly = TONES.includes(raw?.tone) && ![name, ...scenes].some((text) => ATROCITY.test(part ? text.replace(SLAVES, ' ') : text));
    if (!calmly || (raw.tone === 'calm' && found.filter(heavy).length > scenes.length / 2)) return scenes.map(() => 'grave');   // mostly dark is dark throughout
  }
  // the dead of today are told of quietly wherever the reel is calm, and are only said in one about something else (road deaths, in why there are speed limits)
  return found.map((mood) => (mood === 'grave' || (mood === 'deaths' && calm && raw?.tone !== 'plain') ? 'grave' : mood || calm ? 'calm' : null));
}

/** Which scenes of reel `raw` are grave, in order. */
const graveScenes = (raw) => moods(raw).map((mood) => mood === 'grave');

// ---------- the calm pictures ----------

/** Marks that judge, which nothing in a calm scene has. */
const JUDGES = new Set(['tick', 'cross']);
/** Things that do erupt, where that is what happened. */
const ERUPTS = /volcano|geyser|mountain/;

/** Things that are of somebody, whoever they are of. */
const LIKENESS = /(?:^|-)(?:statue|bust|portrait|person|man|woman|prophet|angel|soldier|army|crowd|family)(?:-|$)/;
/** Picture `p` with nobody in it at all, nor what they do or is done to them, or null where nothing is left to show (drawsNobody). */
function nobodyIn(p) {
  if (!p || typeof p !== 'object') return null;
  const him = new RegExp(PROPHET, 'i'), someone = (name) => typeof name === 'string' && (name === 'reelie' || isSomebody(name) || LIKENESS.test(name) || him.test(name));
  const ofHim = (th) => th.rows !== undefined || someone(th.is) || him.test(th.label ?? '');   // what a reel draws for itself could be anybody
  if (p.type === 'stage' && Array.isArray(p.things)) {
    const things = p.things.filter((th) => !ofHim(th)), gone = new Set(p.things.filter(ofHim).map((th) => th.id));
    return things.length ? { ...p, things, moves: (p.moves ?? []).filter((m) => !['who', 'on', 'from', 'to', 'what'].some((key) => gone.has(m[key])) && !someone(m.what)) } : null;
  }
  if (Array.isArray(p.items) && p.items.some((item) => item?.icon)) { const items = p.items.filter((item) => !someone(item.icon)); return items.length ? { ...p, items } : null; }
  if (p.bad && p.good) return someone(p.bad.icon) || someone(p.good.icon) ? null : p;
  return p.type === 'sprite' || p.type === 'image' ? null : p;   // nobody can say who is in one of these
}

/** What tells somebody to get help, where which is right matters more than how quietly it is said: "Leave them alone" and "Call 999 now" stood side by side, with nothing to tell them apart (25 Dec 2026). */
const HELP = /(?:^|[^£$€\d.,])(?:999|112|111|911|9-1-1|988|116 ?123)(?=[.!?,;:)]|$| (?:now|if|for|or|and|straight|at|in|when|first|immediately|on|free|any)\b)|\b0[38]\d{2} ?\d{2,}|\b(?:(?:call|ring|phone) (?:for (?:help|an ambulance)|an ambulance|the police|samaritans|childline)|(?:call|ring|phone|text|dial) (?:or (?:call|ring|phone|text) )?(?:shout\b|\d\d)|samaritans|childline|helplines?)|(?:^|[.:!] )get (?:out|help)\b/i;
/** And what else somebody is told to do, in the first word of it: "Let them sleep it off" and "Stay with them" had lost what tells them apart as well. */
const ADVICE = /^(?:please |always |never |do not |don.t |just )?(?:stay|start|ring|call|phone|text|tell|ask|talk|speak|give|get|go|keep|save|check|use|put|push|press|lay|lie|sit|stand|hold|open|move|turn|leave|wait|let|listen|say|write|send|take|make|find|see|visit|read|report|stop|cover|cool|wash|wear|pull|help|show|praise|shout|offer|remember|delete|ignore|hide|share|apply|register|claim|pay|book|drink|eat|rest|sleep|carry|try|look|bring|plan|change|run|walk|grab|climb|crawl|shake|slap|tip|wake|begin|count|breathe|squeeze|copy|fill|sign|post|dial|block|do cpr|cpr)\b/i;
/** Whether what is said on `labels` tells somebody what to do, so that which is right has to be seen. */
const advises = (...labels) => labels.some((label) => HELP.test(label ?? '')) || (labels.length > 0 && labels.map((label) => String(label ?? '').trim()).every((label) => ADVICE.test(label) || plainly(label)));
/** Words for anybody at all, of whom nothing is ticked or crossed. */
const PERSONS = /\b(?:kings?|queens?|princ\w+|popes?|emperors?|lords?|nobles?|bishops?|priests?|slaves?|servants?|masters?|people|persons?|everyone|everybody|nobody|m[ae]n|wom[ae]n|child(?:ren)?|kids?|bab(?:y|ies)|boys?|girls?|famil(?:y|ies)|jews?|muslims?|christians?|catholics?|protestants?|witch(?:es)?|soldiers?|army|armies|rebels?|enem(?:y|ies)|allies|police|workers?|owners?|settlers?|natives?|refugees?|migrants?|immigrants?|poor|rich)\b/i;
/** A plain thing with an article or an amount before it, and nobody's name nor anybody in it: "10 tablets", "A photocopy". Of two of those, which is right is something to do, and says nothing of anybody. */
const plainly = (label) => /^(?:[Aa]n? |[Tt]he |[Nn]o |\d[\d,.]* ?|\p{Lu}[\p{Ll}-]+ )\p{Ll}[^\p{Lu}]*$/u.test(label) && !/\b(?:li(?:fe|ves)|dead|deaths?|died|killed|victims?|souls?)\b/i.test(label) && !PERSONS.test(label);
/** A choice that is somebody's own to make, where neither is wrong: "It is up to you". */
const CHOICE = /\b(?:up to (?:you|them)|(?:your|their) (?:own )?choice|you (?:can )?(?:choose|decide)|whichever|either (?:is|way|one))\b/i;
/** A heading that asks for the wrong answer, under which the right one says the opposite ("What not to do"); and one that says when, which goes with what to do whatever is in it: "If they are not breathing". */
const TURNED = /(?:^|[^\p{L}])(?:not|never|don.t|avoid|mistakes?|wrong|myths?|worst|risky|dangerous|bad|instead of|nicht|nie|falsch|fehler|pas|jamais|erreurs?|no|nunca|errores|non|mai|errori?|não|erros?|niet|nooit|fouten|peidiwch)(?=[^\p{L}]|$)/iu;
const TO_DO_WHEN = /^\s*(?:if|when|once|while|until|after|before|as soon as|in an emergency|wenn|si|quand|cuando|se|quando|als)\b/i;
/** Smiling faces, jokes and parties, which no calm scene has either; and what is said in a bubble only to raise a smile: "zzz" from a dog being put to sleep (24 Dec 2026). */
const JOLLY = new Set(['reelie', 'happy-face', 'laughing-face', 'smile', 'joke-glasses', 'clown-mask', 'red-nose', 'funny-hat', 'party-hat', 'party-popper', 'confetti', 'confetti-ball', 'balloon-dog']);
const FUNNY = /^\W*(?:z{2,}|(?:ha|hee|ho|he){2,}|(?:ha|hee|ho|he)(?:\W+(?:ha|hee|ho|he))+|lol)\b/i;

/** Picture `p` with nothing ticked or crossed, nobody cheering, no confetti, nothing jolly (Reelie, a smiling face) and nothing bursting but a volcano: for a calm scene. */
function calmPicture(p) {
  if (!p || typeof p !== 'object') return p;
  if (p.type === 'compare' && !CHOICE.test(p.heading ?? '') && advises(p.bad?.label, p.good?.label)) return p;
  if (p.type === 'list' || p.type === 'compare') return { ...p, calm: true };
  if (p.type !== 'stage' || !Array.isArray(p.things)) return p;
  // a smile that is one of two answers is what it says, beside the face that is the other: "Say it out loud" was taken from beside "Bottle it up" (25 Dec 2026)
  const face = (th) => /(?:^|-)(?:face|smile)$/.test(th.is ?? '') && String(th.label ?? '').trim(), answers = p.things.filter(face).length > 1;
  const jolly = (th) => JOLLY.has(th.is) && !(answers && face(th)), things = p.things.some((th) => !jolly(th)) ? p.things.filter((th) => !jolly(th)) : p.things, gone = new Set(p.things.filter((th) => !things.includes(th)).map((th) => th.id));
  const is = (id) => p.things.find((th) => th.id === id)?.is ?? '';
  const marked = new Set((p.moves ?? []).filter((m) => m.do === 'mark' && JUDGES.has(m.with)).map((m) => m.on)), help = advises(...p.things.filter((th) => marked.has(th.id)).map((th) => th.label)) || (answers && p.things.every((th) => !marked.has(th.id) || face(th))) || p.things.some((th) => HELP.test(th.label ?? ''));
  const stays = (m) => m.do !== 'cheer' && !(m.do === 'mark' && JUDGES.has(m.with) && !help) && !(m.do === 'burst' && !ERUPTS.test(is(m.on))) && !(m.do === 'fall' && m.what === 'confetti') && !(m.do === 'say' && FUNNY.test(m.text ?? ''))
    && !(m.do === 'pour' && isSomebody(is(m.to)))   // the fire hoses turned on Dr King's marchers were a watering can tipped over somebody's head
    && !['who', 'on', 'from', 'to', 'what'].some((key) => gone.has(m[key]));
  return { ...p, things, moves: (p.moves ?? []).filter(stays) };
}

// ---------- the quiet pictures ----------

const BACK = '#10141d', INKY = '#05070b', PALE = '#d9d6cc', SOFT = '#9aa1ad';
/**
 * The things a grave scene may have in it, by name: what stands still and says what happened, or remembers it, of every faith alike. Each was looked at by eye
 * in the dark: `ruins` are a Roman temple's, `box-of-belongings` is for leaving an office and `cross` is a wrong mark, so none of them is here.
 */
const QUIET = new Set(['candle', 'lantern', 'map', 'globe', 'railway-track', 'barbed-wire', 'gate', 'fence', 'wire-fence', 'prison', 'shackles', 'chain',
  'gravestone', 'grave-flower', 'war-grave', 'war-memorial', 'poppy', 'flower', 'wreath', 'ribbon', 'aids-ribbon', 'bell', 'statue',
  'letter', 'document', 'scroll', 'petition', 'book', 'diary', 'law-book', 'newspaper', 'photo', 'picture-frame', 'calendar', 'clock', 'scales-of-justice', 'courthouse',
  'suitcase', 'shoe', 'key', 'old-key', 'house', 'broken-house', 'rubble', 'tent', 'refugee-camp', 'hospital', 'parcel', 'school', 'potato-plant', 'olive-tree', 'olive-branch',
  'ocean-liner', 'ship', 'sailing-ship', 'boat', 'church', 'mosque', 'synagogue', 'hindu-temple', 'gurdwara', 'pagoda',
  'star-of-david', 'crescent-and-star', 'crucifix', 'bible', 'quran', 'torah-scroll', 'menorah', 'prayer-beads']);
const isQuiet = (name) => QUIET.has(name) || /^map-of-|-map$/.test(name ?? '');
/** How many of a scene's things a grave scene shows as pictures, and how many as their words alone. */
const shownIn = (scene) => { const things = (scene?.picture?.things ?? []).filter((th) => th?.is !== 'reelie'), pictures = things.filter((th) => isSomebody(th?.is) || isQuiet(th?.is)).length; return { pictures, words: things.length - pictures }; };
/**
 * Reel `after`, whose pictures somebody looked at and changed since it was `before` (the swapper, the critic), with each grave scene that lost by it as
 * it was: a suitcase became a refugee camp and a fence a barricade, which such a scene did not show, and words stood there alone. It
 * had happened in 43 of 86 dark trial cartoons (24 Dec 2026). The same reel where none lost.
 */
function stillKept(before, after) {
  if (after === before || !Array.isArray(after?.scenes)) return after;
  const grave = graveScenes(after), drawings = { ...(after.drawings ?? {}) };
  const scenes = after.scenes.map((scene, i) => {
    const was = before?.scenes?.[i];
    if (!grave[i] || was?.picture?.type !== 'stage' || scene.picture === was.picture) return scene;
    const [then, now] = [shownIn(was), shownIn(scene)];
    if (scene.picture?.type === 'stage' && now.pictures >= then.pictures && now.words <= then.words) return scene;
    const { place, things = [], moves = [] } = was.picture;   // and what is sent from one to another: without it the reel would not play at all
    for (const name of [place, ...things.map((thing) => thing?.is), ...moves.map((move) => move?.what)]) if (Object.hasOwn(before.drawings ?? {}, name)) drawings[name] = before.drawings[name];
    return { ...scene, picture: was.picture };
  });
  return scenes.every((scene, i) => scene === after.scenes[i]) ? after : { ...after, scenes, ...(Object.keys(drawings).length ? { drawings } : {}) };
}
const CHILD = new Set(['girl', 'boy', 'baby', 'children']);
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
/** How light a colour is, and how far one stands off the backdrop, from 1 (not at all) to 21, as the web's rules for contrast count it. */
const light = (hex) => { const [r, g, b] = channels(hex).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const offBack = (hex) => (Math.max(light(hex), light(BACK)) + 0.05) / (Math.min(light(hex), light(BACK)) + 0.05);
/** Colour `hex`, faded, and lightened towards a pale one of its own until it stands off the backdrop by `least`: a blue stays blue. */
const lifted = (hex, least) => { const pale = mixed(hex, '#ffffff', 0.7); let c = faded(hex); for (let i = 0; offBack(c) < least && i < 40; i++) c = mixed(c, pale, 0.08); return c; };
/** The colours of a drawing's `rows` in the dark, by letter: faded, and light enough to be seen: what most of it is drawn in the most, and its outline the least, though a church's cross is nothing else. The Star of David was slate on near black, and looked defaced (24 Dec 2026). */
function darkColours(rows, colourOf) {
  const count = {};
  for (const ch of rows.join('')) if (ch !== '.' && ch !== ' ') count[ch] = (count[ch] ?? 0) + 1;
  const outline = (ch) => light(colourOf(ch)) < 0.02, [main] = Object.keys(count).filter((ch) => !outline(ch)).sort((a, b) => count[b] - count[a]);
  return Object.fromEntries(Object.keys(count).map((ch) => [ch, lifted(colourOf(ch), outline(ch) ? 2 : ch === main ? 4.5 : 3)]));
}

/** Somebody said to have died, themselves: "he was shot", never "his brother was shot" or "he heard that people had died". */
const DIED = '(?:died|was (?:\\w+ly )?(?:shot|killed|murdered|assassinated|executed|hanged)|took (?:his|her) own life)\\b';
const HE_DIED = new RegExp(`\\b(?:he|she)\\b((?:(?!\\b(?:people|men|women|children|others?|(?:his|her|their|a) (?!own)|when|while|after|before|until|because|since|where|if|that|as)\\b)[^.!?]){0,80})\\b${DIED}`, 'gi');
/** Whether `says` tells that he or she died, and not somebody named there: "He was 15 when Diana died" stood under a candle beside him, who is alive (25 Dec 2026). */
const heDied = (says) => [...says.matchAll(HE_DIED)].some(([, between]) => !/(?:^|\s)(?!I\b)\p{Lu}[\p{L}'\u2019-]+\s*$/u.test(between));

/** Whose death scene `scene` of reel `raw` tells of, where it is plainly one real person's: the one name on somebody in it, or else the one named most, or null. */
function mourned(raw, scene) {
  const says = told(wordsOf(scene)), named = namesOf(raw).maybe, on = (one) => (one?.picture?.things ?? []).filter((th) => isSomebody(th?.is) && named(th.label)).map((th) => th.label.trim());
  const here = [...new Set(on(scene))], all = (raw?.scenes ?? []).flatMap(on), often = (label) => all.filter((one) => one === label).length;
  const who = here.length ? here[0] : all.sort((a, b) => often(b) - often(a))[0];
  if (here.length > 1 || !who) return null;
  return heDied(says) || new RegExp(`${words(who).at(-1)} (?:\\w+ly )?${DIED}`).test(says) ? who : null;
}

/** How the whole of a reel is told, for what stands round it (its wait, the end of its film): 'grave', 'calm' where nobody cheers in it, though one scene of it may be grave, or null for any other. */
function toldAs(raw) {
  return toldBy(moods(raw));
}

/** The same, of a reel whose moods (moods) are known. */
function toldBy(found) {
  return !found.length || !found.every(Boolean) ? null : found.every((mood) => mood === 'grave') ? 'grave' : 'calm';
}

/** The labels in a reel that name somebody real, for a picture of it that is drawn without its words (a reel's wait). */
function realIn(raw) {
  const named = namesOf(raw).maybe, labels = new Set();
  const look = (part) => { for (const [key, value] of Object.entries(part ?? {})) { if (value && typeof value === 'object') look(value); else if (key === 'label' && typeof value === 'string' && named(value)) labels.add(value); } };
  for (const scene of raw?.scenes ?? []) look(scene?.picture);
  return [...labels].filter((label) => label.length <= REAL_MAX.letters).slice(0, REAL_MAX.count);
}

/** What stands in a grave scene for `thing` ({ is, label }): somebody as a grey figure, a quiet thing as it is with its colours faded, anything else as its words alone, or null. */
function quietThing({ is, label }, drawn, people) {
  const name = typeof label === 'string' && label.trim() ? { label: label.trim() } : {};
  if (is === 'reelie') return null;   // who has no part in this
  if (!people && (isSomebody(is) || ['statue', 'candle'].includes(is))) return name.label ? name : null;
  if (isSomebody(is)) return { rows: PEOPLE.person.rows, colours: { F: FIGURE, C: FIGURE, T: FIGURE }, small: CHILD.has(is), ...name };
  if (is === 'candle') return { ...CANDLE, ...name };
  const drawing = isQuiet(is) ? drawingOf(is, drawn) ?? (Object.hasOwn(ICONS, is) ? { rows: ICONS[is] } : null) : null;
  if (!drawing?.rows || isBlankCard({ drawing })) return name.label ? name : null;   // a map nobody has drawn (Wales, for Aberfan) is its name, not an empty white square
  return { rows: drawing.rows, colours: darkColours(drawing.rows, (ch) => drawing.colours?.[ch] ?? PALETTE[ch] ?? PALE), ...name };
}

/** A number to ring and a sum, which have four figures together too: "Ring Childline free on 0800 1111" was shown as a large 1111 (25 Dec 2026). */
const NO_YEAR = /\b0\d{2,4}(?:[ -]?\d{3,4}){1,2}\b|[£€$] ?\d[\d,.]*/g;

/**
 * The quiet picture for a scene: what its own picture says in words (a title, a name on a list, a line of a table), or the still things and people from
 * it, each number over whoever it counts, or else the year it says and its name; without `people`, their names alone (drawsNobody). Where it tells of one real person's death in a reel of
 * something else (`who`: mourned), it is always them and a candle. { big, sub, lines, row, candle }, for quiet() to draw.
 */
function quietPicture(scene, drawn = {}, people = true, who = null) {
  if (who && people) return { row: [quietThing({ is: 'person', label: who }, drawn, people), { ...CANDLE }] };
  const p = scene?.picture ?? {}, text = (value) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);
  const year = wordsOf(scene).replace(NO_YEAR, ' ').match(/\b1\d{3}\b|\b20[0-2]\d\b/)?.[0], name = text(scene?.title) ?? text(scene?.caption) ?? '';
  if (p.type === 'title') return { big: text(p.text) ?? name, sub: text(p.sub), candle: people && !HELP.test(`${p.text ?? ''}. ${p.sub ?? ''}`) };   // a candle is for the dead: it stood under "Ring 116 123"
  if (p.type === 'big') return { big: text(p.text) ?? name, sub: text(p.sub) };
  // what to do, by itself, and when to do it: "Stay with them" stood over its own heading, "What not to do" (25 Dec 2026)
  if (p.type === 'compare' && (HELP.test(p.good?.label ?? '') || (!CHOICE.test(`${p.heading ?? ''}. ${wordsOf(scene)}`) && advises(p.bad?.label, p.good?.label)))) return { big: text(p.good.label), sub: TURNED.test(p.heading ?? '') && !TO_DO_WHEN.test(p.heading) ? undefined : text(p.heading) };
  if (p.type === 'list' && Array.isArray(p.items)) return { heading: text(p.heading), lines: p.items.map((item, i) => (p.numbered && !/^\d+[.)]/.test(item) ? `${i + 1}. ${item}` : String(item))) };
  if (p.type === 'table' && Array.isArray(p.rows)) return { heading: text(p.heading), lines: p.rows.map((row) => row.map((cell, i) => (i && row.length > 2 && text(p.columns?.[i]) ? `${p.columns[i].trim()}: ${cell}` : cell)).join('  -  ')) };
  // how many, where the stage counts them, each over its own thing: Sharpeville's 69. A number by itself was taken for whoever stood next to it (25 Dec 2026)
  const counts = new Map(p.type === 'stage' ? (p.moves ?? []).filter((m) => m.do === 'count' && ['number', 'string'].includes(typeof m.to)).map((m) => [m.on, typeof m.to === 'number' ? countSays({ ...m, cue: `${m.cue ?? ''} ${wordsOf(scene)}` }) : `${m.before ?? ''}${m.to}${m.after ?? ''}`]) : []);
  // and of a choice about help, never what is crossed out, as nothing here is
  const marks = p.type === 'stage' ? (p.moves ?? []).filter((m) => m.do === 'mark' && JUDGES.has(m.with)) : [], named999 = (label) => HELP.test(label ?? '');
  const wrong = p.type === 'stage' && (p.things.some((th) => named999(th.label)) || (!CHOICE.test(wordsOf(scene)) && advises(...p.things.filter((th) => marks.some((m) => m.on === th.id)).map((th) => th.label))));
  // "No aspirin" is right as it is, with a cross on it
  const crossed = new Set(wrong ? marks.filter((m) => m.with === 'cross' && !/^(?:no|not|never|don.t|do not)\b/i.test(p.things.find((th) => th.id === m.on)?.label ?? '')).map((m) => m.on) : []);
  const things = p.type === 'stage' ? p.things.filter((th) => !crossed.has(th.id)) : Array.isArray(p.items) ? p.items.map((item) => ({ is: item?.icon, label: item?.label })) : [p.bad, p.good].filter(Boolean).map((side) => ({ is: side.icon, label: side.label }));
  const made = (things ?? []).map((thing) => {
    const shown = quietThing(thing, drawn, people), count = counts.get(thing.id);
    return count === undefined ? shown && { ...shown, somebody: isSomebody(thing.is) } : { ...shown, count, somebody: isSomebody(thing.is) };
  }).filter(Boolean);
  const all = made.filter((one) => one.rows || one.label || !made.some((other) => other.label));   // a number of what is not named or drawn would be taken for the next one's
  // two grey figures with one name beside somebody else's, or one with none beside those who have theirs, tell nothing; and where nobody and nothing has a name, a figure alone says nothing
  const names = new Set(all.filter((one) => one.somebody && one.label).map((one) => one.label));
  const again = (one, n) => !one.count && (one.somebody ? names.size > 1 : !one.rows) && all.some((other, m) => other.label === one.label && (other.somebody || !one.somebody) && (other.count || m < n));
  const named = all.filter((one, n) => (one.label || one.count) && !again(one, n));
  if (named.length) {
    const nameless = all.filter((one) => !one.label && !one.count && (!one.somebody || !names.size)), first = [...named.filter((one) => named999(one.label)), ...named.filter((one) => one.count), ...named.filter((one) => !one.count && one.somebody), ...named.filter((one) => !one.count && !one.somebody), ...nameless];
    const shown = [...new Set(first)].slice(0, Math.max(3, Math.min(4, named.length)));
    return { row: all.filter((one) => shown.includes(one)).map(({ somebody: _, ...one }) => one) };
  }
  return year ? { big: year, sub: name === year ? text(scene?.caption) : name } : { big: name, candle: people && !HELP.test(name) };
}

const clamp01 = (k) => Math.max(0, Math.min(1, k));

/** Draws quiet picture `q` at `t`: each part fades slowly in, one after another, and then nothing moves. */
function quiet(t, px, q) {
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
    const slot = W / q.row.length, counted = q.row.map((one) => one.count).filter(Boolean);
    let much = 32;   // every number the same size, or 1,200 stands larger than 70,000
    while (much > 12 && counted.some((one) => px.textW(one, much) > slot - 8)) much -= 2;
    const room = q.row.some((one) => one.count) ? 86 : 104;   // everybody in it the same size, with a number over them or not
    q.row.forEach((thing, i) => {
      const cx = slot * (i + 0.5);
      const wide = thing.rows?.[0].length, tall = thing.rows?.length, fits = thing.rows && Math.max(1, Math.min(4, Math.floor((slot - 14) / wide), Math.floor(room / tall)) - (thing.small ? 1 : 0));
      if (thing.count) {   // how many died is said large, over whoever they were
        px.text(thing.count, cx, (thing.rows ? 124 - tall * fits : 74) - much, much, ink(PALE, i), 'center');
        if (!thing.rows && !thing.label) return;
      }
      if (!thing.rows) {   // its words alone, where a thing would stand
        let s = !thing.count && /^[\d,.]+\+?$/.test(thing.label) && !/^(?:1\d|20)\d\d$/.test(thing.label) ? 44 : 20;   // how many died is said large, a year is not
        while (s > 12 && (px.wrap(thing.label, slot - 14, s).length > 3 || thing.label.split(/\s+/).some((word) => px.textW(word, s) > slot - 10))) s -= 2;
        const lines = px.wrap(thing.label, slot - 14, s);
        lines.forEach((line, n) => px.text(line, cx, (thing.count ? 76 : 84 - Math.round((lines.length * (s + 2)) / 2)) + n * (s + 2), s, ink(PALE, i), 'center'));
        return;
      }
      put(thing, cx, 128, fits, i);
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

return { TONES, REAL_MAX, tidySaid, FIGURE, yearsIn, namesOf, greyItem, drawsNobody, moods, graveScenes, nobodyIn, calmPicture, QUIET, stillKept, offBack, mourned, toldAs, toldBy, realIn, quietPicture, quiet };
})();

__m['drawn.js'] = (() => {
// A drawn answer: a scene as one big picture that fills the frame and changes from moment to moment while its line is read
// (answers/, docs/scenes.md "Drawn answers"). Plain data, never code: a grid as big as a place of the bank's (PLACE_SIZE in
// stage.js), three picture pixels to a cell, its colours, and a run of moments, each only what is different from the one before.
const { PALETTE } = __m['palette.js'];

const DRAWN = { cols: 107, rows: 61, cell: 3, off: -1, colours: 88, moments: 200, labels: 200, letters: 20 };

const CELLS = DRAWN.cols * DRAWN.rows, INK = PALETTE.k, LIGHT = '#fffdf2';

/**
 * A colour's letter, by its place in the picture's `colours`: every sign on a keyboard that is no digit (a digit says how
 * many), no quote or backslash (JSON writes those as two) and no "~" (a run of cells left as they were).
 */
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+,-./:;<=>?@[]^_`{|}\u00a1\u00a2\u00a3\u00a4\u00a5\u00a6\u00a7\u00a9';
const SAME = '~';

/**
 * A moment as text: runs of cells, left to right and top to bottom, each its colour's letter and how many (none for one), or
 * "~" and how many are as they were. What is left at the end is as it was. `cells` and `before` hold places in `colours`.
 */
function written(cells, before = null) {
  let out = '';
  for (let i = 0; i < cells.length;) {
    const same = before !== null && before[i] === cells[i];
    let n = 1;
    while (i + n < cells.length && (same ? before[i + n] === cells[i + n] : cells[i + n] === cells[i] && !(before !== null && before[i + n] === cells[i + n]))) n++;
    i += n;
    if (same && i >= cells.length) break;
    out += (same ? SAME : LETTERS[cells[i - 1]]) + (n > 1 ? n : '');
  }
  return out;
}

/** The cells of a moment written(), over those `before` it. Throws where it is not one. */
function read(text, before, colours) {
  const cells = before ? before.slice() : new Uint8Array(CELLS), run = /(\D)(\d*)/gy;
  let at = 0;
  while (run.lastIndex < text.length) {
    const found = run.exec(text);
    if (!found) throw new Error('a moment starts with a colour, not a number');
    const n = found[2] ? Number(found[2]) : 1, colour = LETTERS.indexOf(found[1]);
    if (at + n > CELLS) throw new Error('a moment has more cells than there are');
    if (found[1] === SAME ? !before : colour < 0 || colour >= colours) throw new Error(`a moment uses "${found[1]}", which is no colour of it`);
    if (found[1] !== SAME) cells.fill(colour, at, at + n);
    at += n;
  }
  if (!before && at !== CELLS) throw new Error(`the first moment has ${at} cells, not ${CELLS}`);
  return cells;
}

const isShare = (v) => typeof v === 'number' && v >= 0 && v <= 1;

/** Everything wrong with a drawn picture beyond its fields' being there. */
function drawnProblems(p) {
  if (p.colours.length < 1 || p.colours.length > DRAWN.colours || p.colours.some((c) => !/^#[0-9a-f]{6}$/i.test(c))) return [`picture.colours must be 1 to ${DRAWN.colours} colours, such as "#336699"`];
  if (p.moments.length < 1 || p.moments.length > DRAWN.moments) return [`picture.moments must be 1 to ${DRAWN.moments} moments`];
  const labels = (p.labels ?? []).findIndex((l) => l === null || typeof l !== 'object' || typeof l.text !== 'string' || !l.text.trim() || [...l.text].length > DRAWN.letters
    || !(l.x >= 0 && l.x < DRAWN.cols && l.y >= 0 && l.y < DRAWN.rows) || !isShare(l.from ?? 0) || !isShare(l.to ?? 1) || Object.keys(l).some((k) => !['text', 'x', 'y', 'from', 'to'].includes(k)));
  if (labels >= 0) return [`picture.labels[${labels}] must be { text, x, y, from, to }: a few words, the cell they stand over, and the share of the line they are there for`];
  if ((p.labels ?? []).length > DRAWN.labels) return [`picture.labels must be ${DRAWN.labels} at most`];
  try { cellsOf(p); } catch (err) { return [`picture.moments: ${err.message}`]; }
  return [];
}

const drawings = new WeakMap();
/** Every moment of a drawn picture as its cells, worked out once. */
function cellsOf(p) {
  if (!drawings.has(p)) {
    const all = [];
    for (const text of p.moments) all.push(text === '' && all.length ? all.at(-1) : read(text, all.at(-1) ?? null, p.colours.length));
    drawings.set(p, all);
  }
  return drawings.get(p);
}

/** How long a line is taken to last where nobody has said (pacePicture in service/pacing.mjs says, once it is read). */
const USUAL = 6;

/**
 * A drawn answer `t` seconds into its scene: its moments go by evenly while the line is read, and the last stays. Held still
 * (less motion asked for, or before Play), it is the last, which shows the whole of it.
 */
function drawn(t, px, p) {
  const all = cellsOf(p), share = px.still ? 1 : Math.min(1, Math.max(0, t / (p.seconds > 0 ? p.seconds : USUAL))), cells = all[Math.round(share * (all.length - 1))];
  const { cols, cell, off } = DRAWN;
  px.grid(cells, cols, p.colours, off, off, cell);
  const pale = palesOf(p);
  (p.labels ?? []).forEach((l, i) => { if (share >= (l.from ?? 0) && share <= (l.to ?? 1)) label(px, l.text, l.x * cell + 1, l.y * cell, pale[i]); });
}

/** How bright a colour looks, 0 to 1, as the rules for reading on a screen have it. */
const brightness = (c) => [[1, 0.2126], [3, 0.7152], [5, 0.0722]].reduce((sum, [at, part]) => { const v = parseInt(c.slice(at, at + 2), 16) / 255; return sum + part * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0);

const pales = new WeakMap();
/**
 * Which labels of a drawn picture stand on something so pale, such as a cream card, that white letters stand out from it less than 1.6 to 1 (30 Dec 2026): those are dark. Each is
 * asked once, of all the moments it is there for, so that a word never changes colour while it is read.
 */
function palesOf(p) {
  if (!pales.has(p)) {
    const all = cellsOf(p), last = all.length - 1, { cols, rows } = DRAWN, bright = p.colours.map((c) => brightness(c) > 0.6);
    pales.set(p, (p.labels ?? []).map((l) => {
      const half = [...l.text].length * 1.25, left = Math.max(0, Math.round(l.x - half)), right = Math.min(cols - 1, Math.round(l.x + half)), top = Math.max(0, l.y - 2), foot = Math.min(rows - 1, l.y + 2);
      let on = 0, of = 0;
      for (let m = Math.min(last, Math.ceil((l.from ?? 0) * last)); m <= Math.max(Math.floor((l.to ?? 1) * last), Math.ceil((l.from ?? 0) * last)) && m <= last; m++) {
        for (let y = Math.round(top); y <= foot; y++) for (let x = left; x <= right; x++) { on += bright[all[m][y * cols + x]]; of++; }
      }
      return on > of * 0.75;
    }));
  }
  return pales.get(p);
}

/** As big as a label can be and still go beside what it names: 23 pixels on a phone's screen. */
const LABEL = 20;

/** A word in the reel's own letters, edged all round so it reads over anything, its middle at x, y: white with a dark edge, or on something `pale` dark with a light one. */
function label(px, text, x, y, pale = false) {
  const top = y - LABEL / 2, ink = pale ? INK : LIGHT, edge = pale ? LIGHT : INK;
  for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 2]]) px.text(text, x + i, top + j, LABEL, edge, 'center');
  px.text(text, x, top, LABEL, ink, 'center');
}

return { DRAWN, LETTERS, written, drawnProblems, drawn, palesOf };
})();

__m['demos.js'] = (() => {
// Ready-made pictures for what words alone lose people at, each of them the thing itself and not a
// sign for it: a short way beside a long one, gone at the same speed (`ways`); waves added to one
// another until a pattern stands up out of them (`waves`); a crowd pushed through a tight place
// (`squeeze`); and one thing or the other, tossed over and over (`tosses`). All are worked out from t alone, so they pause, and stand finished when held still (px.still).

const INK = '#1a1a1a', NIGHT = '#0b1220', LIGHT = '#fdf6e3', GOLD = '#ffcc4d', TEAL = '#55d6be', RED = '#d63a3a';
const BLUE = '#5aa9e6', DARK = '#1b2740', BAND = '#13203a', ROOM = '#29456b', EDGE = '#2a3d5e', STREAK = '#2f4468', HOT = ['#8a98a8', '#b0483a', '#e8642c', '#ffb03a', '#ffe9a0'], PLATE = '#9fb3c8', MUTED = '#5b6d8f';

const clamp01 = (k) => Math.max(0, Math.min(1, k));

/** Shrinks `size` (in steps of 2) until `str` fits in `maxW`. */
function fit(px, str, size, maxW, min = 10) {
  while (size > min && px.textW(str, size) > maxW) size -= 2;
  return size;
}

/** How many times `every` one of these pictures goes on for, so that whoever times it to a voice (service/pacing.mjs) can have it done as the line is. */
const stepsOf = (p) => (p.type === 'tosses' ? 3 : p.type === 'ways' ? (leaves(p.ways[0].go) ? 3 : turnsOf(p)) : p.type === 'waves' ? (p.bars || p.taps ? 3 : p.level ? Math.min(LEVEL_MAX, p.waves.length) * 0.7 + 1 : p.loud ? 4 : addedAt(p.waves.length - 1, p.waves.length) + 1) : 3);

/** How many straight trips up and down a picture of ways has time for: a zigzag's trip is as long as two of them. */
const turnsOf = ({ ways }) => (ways.length === 2 ? 4 : ways[0].go === 'zigzag' ? 2 : 1);

/** How each way goes, for the checks and for whoever writes one. */
const GOES = {
  bounce: 'up and down on the spot',
  zigzag: 'up and down while going along, so each trip is twice as far',
  away: 'off and away from what is standing still (on)',
  chase: 'off and away from what is going after it (on), just as fast'
};
/** Whether something goes off and away from what it is on, and not up and down. */
const leaves = (go) => go === 'away' || go === 'chase';
/** How much further along than up a zigzag goes: enough that its track is twice as long as straight up and down (the square root of 3, by Pythagoras). */
const STEEP = Math.sqrt(3);

/** Where what goes `go` is once it has gone `far` along its track, from where it began, and how many times it has been up and down: `gap` is how high it goes. */
function alongWay(go, far, gap) {
  const zigzag = go === 'zigzag', rise = zigzag ? far / 2 : far, k = (rise / gap) % 2;
  return { x: zigzag ? rise * STEEP : 0, y: (k < 1 ? k : 2 - k) * gap, trips: Math.floor(rise / gap / 2 + 1e-6) };
}

/**
 * One or two ways that something goes at the same speed, each leaving its track behind it, so that a longer way is seen to take
 * longer: up and down on the spot (`bounce`), or while going along too (`zigzag`), carried by whatever it is `on`. With `count`,
 * how many times each has been up and down; with `between`, a thing such as an atom in place of the mirrors it goes up and down between; with `beat`, a thing such as a heart that beats each time (`beats` times, if not once).
 * Or off and away from something (`away`), and from something that is going after it too (`chase`): both leave at the one speed. `every` is how many seconds one trip straight up and down takes.
 */
function ways(t, px, p, drawn, drawingOf) {
  const { W, H } = px, top = p.heading ? 28 : 0, high = Math.floor((H - top) / p.ways.length), two = p.ways.length === 2;
  const start = p.start ?? 0.8, every = p.every ?? 1.7, turns = turnsOf(p);
  // nothing that goes along goes off the picture, so all of them stop there; one up and down on the spot, by itself, never stops
  const now = px.still ? turns : px.clamp((t - start) / every, 0, two || p.ways[0].go === 'zigzag' ? turns : Infinity), off = leaves(p.ways[0].go);
  const side = two || p.count || p.beat ? 92 : 0, beats = p.beats ?? 1, away = px.still ? 0.6 : Math.max(0, (t - start) / every) * 0.7, gap = two ? 23 : p.ways[0].go === 'zigzag' ? 52 : 60, sc = two ? 2 : 4, plate = two ? 22 : 44;
  px.rect(NIGHT, 0, 0, W, H);
  p.ways.forEach((way, n) => {
    const y0 = top + n * high, zigzag = way.go === 'zigzag', far = now * 2 * gap, along = zigzag ? turns * gap * STEEP : 0;
    const x0 = Math.round(side + (W - side - along) / 2), foot = Math.round(y0 + high / 2 + gap / 2 + (two ? 6 : 8));
    px.rect(n % 2 ? NIGHT : BAND, 0, y0, W, high);
    if (n) px.rect(EDGE, 0, y0, W, 1);
    // what is going along has the sky go by behind it
    if (zigzag || way.go === 'chase') for (let i = 0; i < 12; i++) { const span = W - side + 10, x = (((i * 83 - (off ? away * 220 : now * 78)) % span) + span) % span; px.rect(STREAK, side + x - 8, y0 + 6 + ((i * 29) % (high - 12)), 8, 1); }
    const here = alongWay(way.go, far, gap), bx = Math.round(x0 + here.x), by = Math.round(foot - 7 - here.y), carrier = way.on ? drawingOf(way.on, drawn) : null;
    if (off) {
      // a flash leaves it, and another once that has gone: how far off it is only depends on the clock, whoever it leaves
      const from = side + 68, cy = Math.round(y0 + high / 2), k = away % 1, to = Math.round(from + k * (W - from - 8)), of = carrier ? Math.max(carrier.rows.length, ...carrier.rows.map((row) => row.length)) : 0, s = Math.max(1, Math.floor(62 / of));
      if (carrier) px.sprite(carrier.rows, Math.round(side + 34 - (Math.max(...carrier.rows.map((row) => row.length)) * s) / 2), Math.round(cy - (carrier.rows.length * s) / 2) + (way.go === 'chase' && !px.still ? Math.floor(t * 12) % 2 : 0), s, false, carrier.colours ?? null);
      if (away) { for (let x = from; x < to; x += 5) px.rect(GOLD, x, cy - 1, 2, 2); px.circle(GOLD, to, cy, 5); px.circle(LIGHT, to, cy, 3); }
    } else {
      if (carrier) px.sprite(carrier.rows, Math.round(bx - (Math.max(...carrier.rows.map((r) => r.length)) * sc) / 2), Math.round(foot - 7 - gap / 2 - (carrier.rows.length * sc) / 2), sc, false, carrier.colours ?? null);
      // its track, a dot every few pixels: all of a long way, and of up and down on the spot the trip it is on
      for (let d = zigzag ? 0 : far - (far % (2 * gap)); d < far; d += 5) { const was = alongWay(way.go, d, gap); px.rect(GOLD, Math.round(x0 + was.x) - 1, Math.round(foot - 7 - was.y) - 1, 2, 2); }
      const end = p.between ? drawingOf(p.between, drawn) : null;
      if (end) { const of = Math.max(end.rows.length, ...end.rows.map((row) => row.length)), s = Math.max(1, Math.floor((two ? 16 : 30) / of)); for (const y of [foot + 2, foot - gap - 16]) px.sprite(end.rows, Math.round(bx - (Math.max(...end.rows.map((row) => row.length)) * s) / 2), Math.round(y - (end.rows.length * s) / 2), s, false, end.colours ?? null); } else for (const y of [foot, foot - gap - 18]) { px.rect(INK, bx - plate / 2 - 1, y - 1, plate + 2, 6); px.rect(PLATE, bx - plate / 2, y, plate, 4); px.rect(LIGHT, bx - plate / 2, y, plate, 1); }
      px.circle(GOLD, bx, by, 5); px.circle(LIGHT, bx, by, 3);
    }
    if (side) {
      px.rect(n % 2 ? NIGHT : BAND, 0, y0 + 1, side - 1, high - 1); px.rect(EDGE, side - 1, y0, 1, high);
      const lines = way.label ? px.wrap(way.label, side - 12, 14) : [], tall = lines.length * 15 + (p.beat && p.count && beats > 1 && !two ? 74 : p.count || p.beat ? 38 : 0), y = Math.round(y0 + (high - tall) / 2);
      lines.forEach((line, i) => px.text(line, side / 2, y + i * 15, 14, LIGHT, 'center', INK));
      // a heart by itself, or beside the count; or, where it beats more than once a trip, over it, with a count of its own
      const at = y + lines.length * 15 + 5, trip = 2 * gap * (zigzag ? 2 : 1), tell = (n, x, top) => { px.window(x - 17, top, 34, 28, GOLD); px.text(String(n), x, top + 2, 24, INK, 'center'); };
      const beater = p.beat ? drawingOf(p.beat, drawn) : null, apart = beater && p.count && beats > 1 && !two, [bx0, cx] = beater && p.count ? [side / 2 - 22, side / 2 + 21] : [side / 2, side / 2];
      if (beater) {
        const of = Math.max(beater.rows.length, ...beater.rows.map((row) => row.length)), s = Math.max(1, Math.floor(32 / of)), y1 = at + 14, beaten = Math.floor((far / trip) * beats + 1e-6);
        px.sprite(beater.rows, Math.round(bx0 - (of * s) / 2), Math.round(y1 - (beater.rows.length * s) / 2), s, false, beater.colours ?? null);
        const since = ((far - (beaten * trip) / beats) / (2 * gap)) * every;
        if (beaten && since < 0.35 && !px.still) for (const [dx, dy] of [[-20, -11], [16, -11], [-22, 6], [18, 6]]) px.rect(LIGHT, bx0 + dx, y1 + dy, 4, 2);
        if (apart) { tell(beaten, cx, at); px.circle(GOLD, bx0, y1 + 36, 6); px.circle(LIGHT, bx0, y1 + 36, 4); }
      }
      if (p.count) tell(here.trips, cx, apart ? at + 36 : at);
    } else if (way.label) px.sign(way.label, W / 2, y0 + 8, fit(px, way.label, 14, W - 30));
  });
  if (p.heading) px.sign(p.heading, W / 2, 6, fit(px, p.heading, 16, W - 30), GOLD);
}

/** The most waves a picture of them has, how many come one at a time before the rest pour in, and how long the rest take between them, in steps. */
const WAVES_MAX = 40;
const LEVEL_MAX = 5;
const ONE_BY_ONE = 3, REST_TAKE = 3.5;
/** When wave `i` of `n` is added, in steps from the first. */
const addedAt = (i, n) => (i < ONE_BY_ONE ? i : ONE_BY_ONE - 1 + ((i - ONE_BY_ONE + 1) * REST_TAKE) / Math.max(1, n - ONE_BY_ONE));

/** How high one wave is at `x`, a number along the bottom: `wave` times up and down across the whole of it, or where it is said to `stretch`, longer and longer as the numbers grow. Below nought it is upside down. */
const heightAt = (wave, x, { stretch = false, from = 0, to = 1 }) => (stretch ? -Math.cos(wave * Math.log(x)) : Math.sign(wave) * Math.sin((2 * Math.PI * Math.abs(wave) * (x - from)) / (to - from)));

/** The first waves of a picture added together at `x`, each counting as much as `share` says (one still coming in counts for less). */
const addedUp = (p, x, share = () => 1) => p.waves.reduce((sum, wave, i) => { const k = share(i); return k ? sum + k * heightAt(wave, x, p) : sum; }, 0);

/** The numbers whose windows are lit: those where the waves, added together, stand at least half as high as they do anywhere. */
function litBy(p, share) {
  const { from, to } = p, near = (n) => Math.max(...[-0.2, -0.1, 0, 0.1, 0.2].map((d) => addedUp(p, n + d, share))), numbers = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const high = numbers.map(near), most = Math.max(...high);
  return numbers.filter((_, i) => most > 0.01 && high[i] >= most / 2);
}

/** The first waves of a picture side by side, each as many times up and down as it is quicker than the first, and a dot that lands on the top of each: all on one line, drawn once a few have landed. */
function tops(t, px, p, start, every) {
  const { W, H } = px, n = Math.min(LEVEL_MAX, p.waves.length), top = p.heading ? 34 : 14, level = top + 34, foot = H - 14, tall = (foot - level) / 2, mid = level + tall, each = Math.floor((W - 16) / n), x0 = Math.round((W - each * n) / 2);
  const landed = (i) => (px.still ? 9 : t - start - i * every * 0.7), known = px.still ? 1 : clamp01((landed(Math.min(3, n - 1)) - 0.4) / 0.8);
  p.waves.slice(0, n).forEach((wave, i) => {
    const k = px.still ? 1 : clamp01((landed(i) + 0.45) / 0.35), turns = Math.abs(wave / p.waves[0]), inner = each - 10;
    px.rect(BAND, x0 + i * each + 2, level - 14, each - 4, foot - level + 24); px.rect(EDGE, x0 + i * each + 2, mid, each - 4, 1);
    if (k) for (let x = 0; x < inner; x++) {
      const h = Math.round(Math.sin((x / inner) * turns * 2 * Math.PI) * tall * k);
      px.rect(h > 0 ? '#2f7f78' : STREAK, x0 + i * each + 5 + x, h > 0 ? mid - h : mid + 1, 1, Math.abs(h)); px.rect(TEAL, x0 + i * each + 5 + x, mid - h, 1, 2);
    }
  });
  if (known) { px.rect('#3b3420', W / 2 - (W / 2) * known, level - 4, W * known, 8); for (let x = 0; x < W; x += 6) if (Math.abs(x - W / 2) < (W / 2) * known) px.rect(GOLD, x, level - 1, 3, 2); }
  for (let i = 0; i < n; i++) {
    const since = landed(i); if (since < 0) continue;
    const k = Math.min(1, since / 0.35), x = Math.round(x0 + i * each + 5 + (each - 10) / Math.abs(p.waves[i] / p.waves[0]) / 4), y = Math.round(level - (1 - k * k) * (level + 8));
    px.circle(INK, x, y, 6); px.circle(GOLD, x, y, 5); px.rect(LIGHT, x - 3, y - 3, 2, 2);
  }
  if (p.heading) px.sign(p.heading, W / 2, 6, fit(px, p.heading, 16, W - 30), GOLD);
}

/** A tap at each number of a row that is `lit`, heard one after the next along it: a mark goes along the row, and each tap it comes to rings out and leaves its shape behind, as a sound is drawn. */
function taps(t, px, p, start, every) {
  const { W, H } = px, foot = H - 34, wide = W - 20, each = wide / (p.to - p.from + 1), mid = Math.round((foot + (p.heading ? 30 : 6)) / 2), tall = foot - mid - 8, at = px.still ? wide : clamp01((t - start) / (every * 3)) * wide;
  const middle = (k) => 10 + (k - p.from + 0.5) * each;
  px.rect(BAND, 0, mid - tall - 4, W, tall * 2 + 8);
  for (let i = 0; i < wide; i++) {
    // each tap is loud at once and dies away, up and down as it goes
    const x = 10 + i, since = Math.min(...p.lit.map(middle).filter((m) => m <= x).map((m) => x - m), 99), h = i > at ? 0 : Math.round(tall * Math.exp(-since / 5));
    px.rect(h > 1 ? GOLD : EDGE, x, mid - h, 1, Math.max(1, h * 2));
  }
  for (let k = p.from; k <= p.to; k++) {
    const x = Math.round(10 + (k - p.from) * each) + 1, w = Math.floor(each) - 2, on = p.lit.includes(k) && middle(k) - 10 <= at, just = on && !px.still && at < wide && at - (middle(k) - 10) < 9;
    px.rect(INK, x, foot + 3 - (just ? 2 : 0), w, 27); px.rect(on ? GOLD : DARK, x + 1, foot + 4 - (just ? 2 : 0), w - 2, 25);
    px.text(String(k), x + w / 2, foot + 8 - (just ? 2 : 0), fit(px, String(k), 16, w - 2, 8), on ? INK : MUTED, 'center');
  }
  if (at < wide && at > 0) px.rect(LIGHT, Math.round(10 + at), mid - tall - 4, 2, tall * 2 + 8);
  if (p.heading) px.sign(p.heading, W / 2, 6, fit(px, p.heading, 16, W - 30), GOLD);
}

/** The bars of a stereo: one for each of the first few waves, the wave itself under it, jumping about as they do to music; or with `level` they settle, all at one height, and with `loud` one of those grows until it is over all the rest. */
const BARS_MAX = 8, SEGMENTS = 12;
function bars(t, px, p, start, every) {
  const { W, H } = px, n = Math.min(BARS_MAX, p.waves.length), top = p.heading ? 34 : 12, foot = H - 40, each = Math.floor((W - 16) / n), x0 = Math.round((W - each * n) / 2), step = Math.floor((foot - top) / SEGMENTS), even = 7;
  const ease = (from, take) => (px.still ? 1 : clamp01((t - start - from * every) / (take * every))), flat = p.loud ? 1 : p.level ? ease(1, 0.5) : 0, up = p.loud ? ease(1, 1.5) : 0, which = Math.round((n - 1) / 3), now = px.still ? 2.3 : t;
  for (let i = 0; i < n; i++) {
    const jump = 2 + 9 * Math.abs(Math.sin(now * (1.7 + i * 0.31) + i * 1.9) * Math.cos(now * 0.9 + i * 2.3)), settled = p.loud && i === which ? even + (SEGMENTS - even) * up : p.loud ? even - 3 * up : even;
    const high = Math.round(jump * (1 - flat) + settled * flat), x = x0 + i * each + 4, w = each - 8, over = p.loud && i === which && up > 0.1;
    px.rect(BAND, x - 1, top, w + 2, foot - top);
    for (let k = 0; k < SEGMENTS; k++) px.rect(k >= high ? DARK : over ? RED : flat === 1 ? GOLD : k > 8 ? RED : k > 5 ? GOLD : TEAL, x, foot - (k + 1) * step + 2, w, step - 2);
    // the wave the bar is for, each quicker than the last, joined up where it is steep
    for (let j = 0, was = null; j < w; j++) { const y = Math.round(foot + 19 - Math.sin((j / w) * (1 + i * 0.6) * 2 * Math.PI) * 8), from = was === null ? y : Math.min(was, y); px.rect(LIGHT, x + j, from, 1, Math.max(2, Math.abs(y - (was ?? y)))); was = y; }
  }
  if (flat === 1 && !p.loud) for (let x = 0; x < W; x += 6) px.rect(LIGHT, x, foot - even * step - 1, 3, 2);
  if (p.heading) px.sign(p.heading, W / 2, 6, fit(px, p.heading, 16, W - 30), GOLD);
}

/**
 * Waves added to one another, one on top of the last: the newest by itself above, and under it all of them together, in which a
 * pattern stands up that is in none of them alone (or, where one is another upside down, nothing is left). With `from` and `to`,
 * a row of numbered windows under them, each lit while the waves together stand high over it (or the ones named in `lit`, all along: what the waves are set against, and one wave by itself is then drawn over them from left to right). With `loud`, all of them are there
 * already, a dot on the top of each in a row above, and one grows taller than the row until it drowns out the rest. `level` is only
 * their tops: the first few side by side, and a dot landing on each, all of them on one straight line. `bars` shows how tall each is as a stereo does. `taps`, with no waves at all, is a tap at each number that is `lit`.
 */
function waves(t, px, p) {
  if (p.taps) { px.rect(NIGHT, 0, 0, px.W, px.H); taps(t, px, p, p.start ?? 0.6, p.every ?? 1.4); return; }
  const { W, H } = px, { every = 0.8, start = 0.6 } = p, n = p.waves.length, alone = n === 1, numbered = p.from !== undefined;
  // the first is there from the start, unless it is the only one
  const louder = p.loud ? 1 + (2 * n - 1) * (px.still ? 1 : clamp01((t - start - every) / (every * 2)) ** 2) : 1;
  // one wave set against numbers is drawn along them, not grown up out of the floor
  const along = alone && p.lit && !px.still ? clamp01((t - start) / every) : 1;
  const share = (i) => (alone && p.lit ? 1 : p.loud ? (i === 0 ? louder : 1) : px.still || (i === 0 && !alone) ? 1 : clamp01((t - start - addedAt(i, n) * every) / Math.min(0.5, every * 0.8)));
  const here = p.waves.filter((_, i) => share(i) > 0).length, top = p.heading ? 30 : 6, foot = numbered ? H - 34 : H - 8;
  const span = numbered ? p : { ...p, from: 0, to: 1 }, edge = numbered ? 0.5 : 0, left = 10, wide = W - 20;
  const xAt = (i) => span.from - edge + (i / wide) * (span.to - span.from + 2 * edge), all = { ...p, from: span.from, to: span.to };
  px.rect(NIGHT, 0, 0, W, H);
  if (p.bars) { bars(t, px, p, start, every); return; }
  if (p.level) { tops(t, px, p, start, every); return; }
  // one wave as a line two dots thick, joined up where it is steep
  const line = (f, y0, high, colour, until = wide) => { let was = null; for (let i = 0; i < until; i++) { const y = Math.round(y0 - f(xAt(i)) * high), d = was === null ? 0 : y - was; px.rect(colour, left + i, d > 0 ? was + 1 : y, 1, Math.max(2, Math.abs(d) + 1)); was = y; } };
  const split = alone ? top : top + Math.round((foot - top) * 0.34);
  const said = `${here} wave${here === 1 ? '' : 's'}`, w = px.textW(`${n} waves`, 16) + 12;
  if (!alone) {
    px.rect(BAND, 0, top, W, split - top - 4);
    if (p.loud) {
      // each is as high as it is loud: all of them level, but for one, a third of the way along
      const level = split - 20, risen = Math.round(((louder - 1) / (2 * n - 1)) ** 0.5 * (level - top - 7)), apart = (W - 30) / Math.max(1, n - 1), which = Math.round((n - 1) / 3), dot = (x, y, c) => { px.circle(INK, x, y, 5); px.circle(c, x, y, 4); px.rect(LIGHT, x - 2, y - 2, 2, 2); };
      px.rect('#3b3420', 0, level - 4, W, 8); for (let x = 0; x < W; x += 6) px.rect(GOLD, x, level - 1, 3, 2);
      for (let i = 0; i < n; i++) if (i !== which) { const x = Math.round(15 + i * apart); px.rect('#2f7f78', x - 1, level, 3, split - 4 - level); dot(x, level, GOLD); }
      const x = Math.round(15 + which * apart); px.rect(risen > 3 ? RED : '#2f7f78', x - 1, level - risen, 3, split - 4 - level + risen);
      dot(x, level - risen, risen > 3 ? RED : GOLD);
    } else {
      if (here) line((x) => heightAt(p.waves[here - 1], x, all), (top + split - 4) / 2, (split - top - 4) / 2 - 5, TEAL, wide - w - 2);
      px.window(W - w - 6, top + 3, w, 20, GOLD); px.text(said, W - w / 2 - 6, top + 4, 16, INK, 'center');
    }
  }
  const highest = Math.max(0.6, ...Array.from({ length: wide }, (_, i) => Math.abs(addedUp(all, xAt(i), share)))), floor = Math.round(split + (foot - split) * 0.62), tall = floor - split - 5;
  px.rect(EDGE, 0, floor, W, 1);
  if (here) for (let i = 0; i < wide * along; i++) {
    // under the middle there is less room, so what is below it is drawn less deep
    const sum = addedUp(all, xAt(i), share) / highest, h = Math.round(sum * (sum > 0 ? tall : foot - floor - 2));
    if (h > 0) { px.rect('#6b5320', left + i, floor - h, 1, h); px.rect(GOLD, left + i, floor - h, 1, 3); } else px.rect(STREAK, left + i, floor + 1, 1, -h);
  }
  if (numbered) {
    const each = wide / (p.to - p.from + 1), lit = p.lit ?? (here ? litBy(all, share) : []);
    for (let k = p.from; k <= p.to; k++) {
      const x = Math.round(left + (k - p.from) * each) + 1, w = Math.floor(each) - 2, on = lit.includes(k);
      px.rect(INK, x, foot + 3, w, 27); px.rect(on ? GOLD : DARK, x + 1, foot + 4, w - 2, 25);
      px.text(String(k), x + w / 2, foot + 8, fit(px, String(k), 16, w - 2, 8), on ? INK : MUTED, 'center');
    }
  }
  if (p.heading) px.sign(p.heading, W / 2, 6, fit(px, p.heading, 16, W - 30), GOLD);
}

/** The most tosses a line can hold, and the most that are drawn as tiles, each with room for its number. */
const TOSSES_MAX = 600, TILES_MAX = 24;
/** How many tiles stand in a row. */
const TILES = 12;
/** How far ahead a fair coin's heads or tails can get in `n` tosses, nineteen times out of twenty: twice the square root of them. */
const roomAfter = (n) => 2 * Math.sqrt(n);

/**
 * Draws one thing or the other, over and over: heads or tails, up or down. A few of them are tiles, blue ones standing up and red ones
 * hanging down, each with its number (`from`); with `steps`, each stands where the last one left off, so they are the start of the line
 * that many of them make. Many are a line that goes a step up or a step down for each, so it shows how far one gets
 * ahead of the other; two lines share a scale, so they can be told from one another by nothing but how they wander. With `room`, the
 * part a fair coin's line nearly always keeps to is shaded behind them, widening as it goes, so a line that is not chance breaks out.
 */
function tosses(t, px, p) {
  const { W, H } = px, { every = 1.4, start = 0.6 } = p, n = Math.max(...p.tosses.map((s) => s.length)), top = p.heading ? 28 : 6;
  const shown = px.still ? n : Math.floor(clamp01((t - start) / (every * 3)) * n + 1e-6);
  px.rect(NIGHT, 0, 0, W, H);
  if (p.from !== undefined) {
    const side = p.steps ? n : Math.min(TILES, n), each = Math.min(46, Math.floor((W - 16) / side)), rows = Math.ceil(n / side), tall = (H - top - 6) / rows;
    const walk = [0]; for (const way of p.tosses[0]) walk.push(walk.at(-1) + (way === 'u' ? 1 : -1));
    // with steps, each tile stands at the height it has come to, so one that goes up is above the one before it, whichever way that went
    const h = Math.min(30, Math.round(each * 1.1)), high = Math.max(...walk), range = high - Math.min(...walk), step = Math.min(30, Math.floor((H - top - 8 - h) / range)), begun = Math.round(top + (H - top - step * range) / 2) + step * high;
    // the middle first, so it goes behind the tiles and never through a number
    if (p.steps) for (let x = 8; x < W - 8; x += 6) px.rect(MUTED, x, begun, 3, 1);
    else for (let r = 0; r < rows; r++) px.rect(EDGE, 8, Math.round(top + tall * (r + 0.5)), W - 16, 1);
    [...p.tosses[0]].slice(0, shown).forEach((way, i) => {
      const x = Math.round(W / 2 - (side * each) / 2 + (i % side) * each), mid = Math.round(top + tall * (Math.floor(i / side) + 0.5)), up = way === 'u', y = p.steps ? begun - step * walk[i + 1] - Math.round(h / 2) : up ? mid - h : mid + 2;
      const str = String(p.from + i);
      px.rect(INK, x + 1, y, each - 2, h); px.rect(up ? BLUE : RED, x + 2, y + 1, each - 4, h - 2); px.rect(up ? '#9fd0f5' : '#e87a72', x + 2, y + 1, each - 4, 2);
      const size = fit(px, str, 16, each - 5, 8); px.text(str, x + each / 2, y + Math.round((h - size) / 2), size, up ? INK : LIGHT, 'center');
    });
  } else {
    const walks = p.tosses.map((s) => { let at = 0; return [...s].map((way) => (at += way === 'u' ? 1 : -1)); }), far = Math.max(4, p.room ? roomAfter(n) : 0, ...walks.flat().map(Math.abs)), each = (H - top) / walks.length;
    walks.forEach((walk, k) => {
      const y0 = Math.round(top + each * k), named = p.labels?.[k], room = named ? 18 : 6, mid = Math.round(y0 + room + (each - room - 6) / 2), scale = (each - room - 10) / 2 / far, y = (v) => Math.round(mid - v * scale);
      px.rect(BAND, 0, y0 + 2, W, Math.round(each) - 4);
      if (p.room) for (let x = 0; x < W - 20; x++) { const up = y(roomAfter(((x + 1) / (W - 20)) * n)); px.rect(ROOM, 10 + x, up, 1, 2 * (mid - up) + 1); }
      for (let x = 10; x < W - 10; x += 6) px.rect(p.room ? MUTED : EDGE, x, mid, 3, 1);
      // each step joins on to the one before it, so the line has no gaps however steep it is, and is the colour of the way it goes, as a tile is
      let last = mid, tint = p.tosses[k][0] === 'u' ? BLUE : RED;
      for (let x = 0; x < W - 20; x++) {
        const i = Math.floor((x / (W - 20)) * n);
        if (i >= Math.min(shown, walk.length)) break;
        const now = y(walk[i]), from = Math.min(now, last), to = Math.max(now, last);
        if (now !== last) tint = now < last ? BLUE : RED;
        for (let v = from; v <= to; v++) px.rect(tint, 9 + x, v - 1, 3, 3);
        last = now;
        if (!px.still && shown < n && Math.floor(((x + 1) / (W - 20)) * n) >= shown) px.circle(LIGHT, 10 + x, now, 3);
      }
      if (named) px.text(named, 10, y0 + 5, fit(px, named, 16, W - 24), LIGHT);
    });
  }
  if (p.heading) px.sign(p.heading, W / 2, 5, fit(px, p.heading, 16, W - 30), GOLD);
}

/** What is wrong with a picture of tosses, beyond its fields. */
function tossesShape(p) {
  if (p.from !== undefined && (p.tosses.length > 1 || p.tosses[0].length > TILES_MAX)) return [`picture.from numbers the tosses one by one, so it needs a single run of ${TILES_MAX} at most`];
  if (p.steps && p.from === undefined) return ['picture.steps is for numbered tiles, so it needs picture.from; a line goes up and down in steps already'];
  if (p.from !== undefined && p.room) return ['picture.room is shaded behind a line, so it cannot go with picture.from, which draws tiles'];
  if (p.labels && p.labels.length !== p.tosses.length) return ['picture.labels needs a name for each run in picture.tosses'];
  return [];
}

/** The pipe of a squeeze: how far from the middle its walls are at `x`, wide at both ends and tight in the middle, in picture pixels. */
const wallAt = (x) => { const k = clamp01((Math.abs(x - 160) - 44) / 34); return 9 + 19 * k * k * (3 - 2 * k); };
/** Where along the pipe each step of the way is: as much goes through the tight part as through the wide, so it goes faster there, in single file. */
const ALONG = [-20];
while (ALONG.at(-1) < 340) ALONG.push(ALONG.at(-1) + 14 / wallAt(ALONG.at(-1)));

/**
 * A crowd of balls pushed through a tight place: three abreast where there is room, and one at a time, bumping along the walls, where there
 * is not. With `hot`, the walls there heat up as they are bumped, until they glow; with `back`, they are pushed, then pulled back, over
 * and over, with an arrow lit for each: they get nowhere, and bump the walls all the same.
 */
function squeeze(t, px, p) {
  const { W, H } = px, { every = 1.6, start = 0.6 } = p, cy = p.label ? 82 : 92, now = px.still ? every * 3 : t, warm = p.hot ? (px.still ? 1 : clamp01((t - start) / (every * 2))) : 0;
  const heat = HOT[Math.min(HOT.length - 1, Math.floor(warm * HOT.length))], tight = (x) => Math.abs(x - 160) < 58;
  const swing = Math.sin(now * 3.6), gone = p.back ? 11 * swing : now * 34, step = 8.4;
  px.rect(NIGHT, 0, 0, W, H);
  if (warm > 0.3) for (const [r, colour] of [[70, '#1d1a26'], [58, '#33222a'], [46, '#553026']]) if (warm > (90 - r) / 45 - 0.2) for (let y = -Math.round(r * 0.62); y <= r * 0.62; y++) { const half = Math.round(r * 1.35 * Math.sqrt(1 - (y / (r * 0.62)) ** 2)); px.rect(colour, 160 - half, cy + y, half * 2, 1); }
  // the inside of the pipe, and its walls, made of bits that shake more the hotter they are
  for (let x = 0; x < W; x++) { const h = Math.round(wallAt(x)); px.rect(BAND, x, cy - h, 1, h * 2); }
  for (let i = 0; i < W / 8; i++) for (const side of [-1, 1]) {
    const x = i * 8, hot = p.hot && tight(x + 4), shake = hot && !px.still ? Math.round((px.rand(i * 3 + side + Math.floor(t * 14) * 17) - 0.5) * 4 * warm) : 0;
    const y = Math.round(cy + side * (wallAt(x + 4) + 5)) + shake;
    px.rect(INK, x, y - 4, 8, 9); px.rect(hot ? heat : PLATE, x + 1, y - 3, 6, 7); px.rect(LIGHT, x + 1, y - 3, 2, 2);
  }
  // each ball, in turn from one of three lanes
  const n = Math.ceil(ALONG.length / step), into = Math.floor(gone / step), part = gone - into * step;
  for (let k = -3; k <= n; k++) {
    const u = k * step + part, x = ALONG[Math.max(0, Math.min(ALONG.length - 1, Math.round(u)))], which = k - into, lane = ((which % 3) + 3) % 3 - 1, room = Math.max(0, wallAt(x) - 9);
    const bump = tight(x) ? Math.round(Math.sin(x * 0.55 + which) * 2.4) : 0, y = Math.round(cy + (lane * room * 17) / 19 + bump);
    if (x < -8 || x > W + 8) continue;
    px.circle(INK, x, y, 6); px.circle(which === Math.round(n / 2) ? GOLD : TEAL, x, y, 5); px.rect(LIGHT, Math.round(x) - 3, y - 3, 2, 2);
    // a spark where it bumps
    if (p.hot && tight(x) && Math.abs(bump) === 2 && !px.still && px.rand(which + Math.floor(t * 9)) > 0.55) px.rect(LIGHT, Math.round(x) + 2, cy + Math.sign(bump) * 9, 2, 2);
  }
  if (p.back) for (const way of [-1, 1]) {
    // which way they are being moved just now
    const on = !px.still && Math.cos(now * 3.6) * way > 0, x = 160 + way * 34, c = on || px.still ? GOLD : EDGE;
    px.rect(c, Math.min(x, x + way * 22), 21, 23, 6); for (let i = 0; i < 9; i++) px.rect(c, x + way * (22 + i), 24 - (8 - i), 1, 1 + (8 - i) * 2);
  }
  if (p.label) px.sign(p.label, W / 2, H - 42, fit(px, p.label, 16, W - 30));
  if (p.heading) px.sign(p.heading, W / 2, 6, fit(px, p.heading, 16, W - 30), GOLD);
}

return { stepsOf, GOES, leaves, alongWay, ways, WAVES_MAX, addedAt, addedUp, litBy, waves, TOSSES_MAX, roomAfter, tosses, tossesShape, wallAt, squeeze };
})();

__m['pictures.js'] = (() => {
// Ready-made pictures: a scene can say picture: { type: 'list', items: [...] } instead of
// writing draw(t, px). Each one animates in time with the scene. Data only, so a script or
// an AI agent can write a whole reel without a line of drawing code.
const { bustOf } = __m['busts.js'];
const { FIGURE } = __m['grave.js'];
const { ICON_SIZE, ICONS } = __m['icons.js'];
const { PALETTE } = __m['palette.js'];
const { outfitOn, PEOPLE, THINGS, TOPS, LEGS, usualLook, WEARS } = __m['library.js'];
const { clockAt, drawingOf, drawStage, SHADE_UNDER, stageProblems, timeNamed } = __m['stage.js'];
const { drawn: drawnAnswer, drawnProblems, DRAWN } = __m['drawn.js'];
const { GOES, leaves, squeeze, tosses, TOSSES_MAX, tossesShape, waves, WAVES_MAX, ways } = __m['demos.js'];

const SLATE = '#3d4a66', INK = '#1a1a1a', NIGHT = '#0b1220', NAVY = '#13203a', CREAM = '#ebeac5', LIGHT = '#fdf6e3', GOLD = '#ffcc4d';
const TEAL = '#55d6be', BLUE = '#24476b', GREY = '#9fb3c8', PINK = '#ff7eb6', MUTED = '#6f87a3';

/** Shrinks `size` (in steps of 2) until `str` fits in `maxW`. */
function fit(px, str, size, maxW, min = 10) {
  while (size > min && px.textW(str, size) > maxW) size -= 2;
  return size;
}

/** `str` on one line at `size` where that fits `maxW`, or on as many as it takes: at the smallest words are drawn, a long label ran on over the one beside it (24 Dec 2026). */
const inLines = (px, str, size, maxW) => (px.textW(str, size) > maxW ? px.wrap(str, maxW, size) : [str]);

/**
 * A line of a terminal, or of code, as the rows it is shown on, none wider than `maxW` at `size`: broken after a space where it
 * can be, and anywhere where it cannot, as a long address. Its spaces are kept, and the spaces at its front are at the front of
 * every row. Past the edge of the picture, the end of an error, which says what went wrong, was never seen (24 Dec 2026).
 */
function inRows(px, line, size, maxW) {
  const rows = [], front = /^\s*/.exec(line)[0], lead = px.textW(front, size) < maxW / 2 ? front : '';
  let left = line;
  while (px.textW(left, size) > maxW) {
    let n = left.length - 1;
    while (n > lead.length + 1 && px.textW(left.slice(0, n), size) > maxW) n--;
    const space = left.slice(0, n).trimEnd().lastIndexOf(' ') + 1;
    if (space > lead.length) n = space;
    rows.push(left.slice(0, n));
    left = lead + left.slice(n);
  }
  return [...rows, left];
}

/** A panel with its corners knocked off, the way pixel art rounds things. */
function roundBox(px, x, y, w, h, fill, edge = INK) {
  px.rect(edge, x + 1, y, w - 2, h);
  px.rect(edge, x, y + 1, w, h - 2);
  px.rect(fill, x + 1, y + 1, w - 2, h - 2);
}

/** The three coloured dots on a window's title bar. */
function dots(px, x, y) {
  ['#d63a3a', GOLD, '#3fa34d'].forEach((c, i) => px.rect(c, x + i * 6, y, 4, 4));
}

/** A window with a title bar; returns the inside: { x, y, w, h }. */
function frame(px, x, y, w, h, title, body) {
  px.window(x, y, w, h, body);
  px.rect(BLUE, x + 1, y + 1, w - 2, 12);
  dots(px, x + 5, y + 5);
  if (title) px.text(title, x + w / 2, y + 1, 12, CREAM, 'center');
  return { x: x + 1, y: y + 13, w: w - 2, h: h - 14 };
}

/** Wrapped text, centred on cx, typed out line by line from `start`. */
function typedBlock(px, str, cx, y, t, start, size, col, maxW, cps = 28) {
  let budget = Math.floor((t - start) * cps);
  px.wrap(str, maxW, size).forEach((line, i) => {
    const shown = line.slice(0, Math.max(0, budget));
    budget -= line.length;
    if (shown) px.text(shown, Math.round(cx - px.textW(line, size) / 2), y + i * (size + 3), size, col);
  });
}

const memos = new WeakMap();

/** Works something out once per picture (layouts need the font, so they wait for the first frame). */
function memo(p, key, fn) {
  if (!memos.has(p)) memos.set(p, {});
  const m = memos.get(p);
  if (!(key in m)) m[key] = fn();
  return m[key];
}

/** The biggest of `sizes` at which every line fits `maxW` and `rowsFor(size)` rows fit. */
function fitLines(px, lines, sizes, maxW, rowsFor, rowsNeeded) {
  return sizes.find((s) => rowsFor(s) >= rowsNeeded && lines.every((l) => px.textW(l, s) <= maxW)) ?? sizes.at(-1);
}

/** Where a title picture's words come to rest: its title's top (high up over a place, clear of who stands there), its size, and its second line's rows. */
const titleAt = (px, p) => ({ y: p.over ? 14 : p.sub ? 44 : 64, size: fit(px, p.text, 36, px.W - 36), subRows: p.sub ? px.wrap(p.sub, px.W - 60, 14).length : 0 });

/**
 * How far down a title picture its words end, at rest, in picture pixels: the foot of its last
 * line's letters (as tall as its size, so the foot of a y, not of an a). The site's player
 * stands its big Play under them (site/js/player.js, site.css), as where they end depends on
 * the title's length and its second line's.
 */
function titleFoot(px, p) {
  const { y, size, subRows } = titleAt(px, p);
  return subRows ? y + size + 8 + (subRows - 1) * 17 + 14 : y + 2 + size;
}

/** Where a title picture's words are, at rest: how far down its title comes and then its second line, and how far across each goes. */
function wordsOver(px, p) {
  const { y, size, subRows } = titleAt(px, p), box = (foot, wide) => ({ foot, x0: (px.W - wide) / 2, x1: (px.W + wide) / 2 });
  return [box(y + size, px.textW(p.text, size)), ...(subRows ? [box(titleFoot(px, p), Math.max(...px.wrap(p.sub, px.W - 60, 14).map((line) => px.textW(line, 14))))] : [])];
}

/**
 * A title. The one a reel opens on is drawn `over` its own first place (openingOf, reel.js), so
 * the reel, and its link's picture, show what it is about: 1,857 of 1,966 opened on these same dark hills, a bike shop's
 * offer among them (strangers I3, 23 Dec 2026). Any other title, and a reel set nowhere, has the hills.
 */
function title(t, px, p, drawn = {}) {
  const { W } = px;
  if (p.over) {
    stage(t, px, { ...p.over, shade: titleFoot(px, p) + SHADE_UNDER, words: wordsOver(px, p) }, drawn);
  } else {
    px.sky(NIGHT, '#2f5d8a');
    px.stars(t);
    px.moon(278, 28);
    px.hills('#1f3b5e', 152, 26, t * 3, 2);
    px.hills('#142a45', 170, 14, t * 8, 5);
  }
  const { y, size } = titleAt(px, p);
  nameOver(t, px, p.text, { y, size });
  if (p.sub) typedBlock(px, p.sub, W / 2, y + size + 8, t, 1.3, 14, LIGHT, W - 60);
}

/**
 * A reel's name in big gold letters, dropping in to `y`, where it is `size` big (titleAt). Over a picture with nothing dark put behind
 * them (`bare`) they have a dark line all round, not on one side only: a pale sky is as light as gold.
 */
function nameOver(t, px, name, { y: rest, size }, bare = false) {
  const { W } = px, y = Math.round(px.tween(t, 0.15, 1, -50, rest, 'bounce'));
  px.text(name, W / 2, y + 2, size, INK, 'center');
  if (bare) px.ringed(name, W / 2, y, size, GOLD, 'center', INK);
  else px.text(name, W / 2, y, size, GOLD, 'center', '#7a4a24');
}

const TICK = ['.........g', '........gg', 'g......gg.', 'gg....gg..', '.gg..gg...', '..gggg....', '...gg.....'];

/** A navy backdrop with a faint grid of dots, for pictures that set things out on it. */
function dotted(px) {
  const { W, H } = px;
  px.rect(NAVY, 0, 0, W, H);
  for (let y = 4; y < H; y += 8) for (let x = 4; x < W; x += 8) px.rect('#1a2b47', x, y, 1, 1);
}

/**
 * An item of a list that reports a thing was not done ("Tests not run", "Nothing sent", "Not live yet"): it has a plain dash in
 * its box, not a tick, which says the opposite. Two such were ticked green in a reel an agent made of its own work, and five of
 * eight fresh readers stopped at it (23 Dec 2026). Never advice, which is most of what lists hold and is ticked as anything
 * else to do is ("Never share your PIN", "Do not change medicines", "No nuts", "Copies, not originals"): so it goes by a few words
 * for work done, after a "not" that has something before it, and not by the "not" alone.
 */
const DONE = 'run|done|tested|tried|checked|built|finished|started|made|written|sent|signed|merged|fixed|released|deployed|reviewed|measured|confirmed|proven|answered|paid|found';
const NOT = `\\s(?:not|never)(?: yet)? (?:been )?(?:${DONE})[.]?$`;   // no look-behind here: an older iPhone cannot read a file with one (test/hygiene.test.js)
/** What went wrong, said with no "not": "Your claim was refused" had a green tick (25 Dec 2026). */
const BAD = '^(?:your|the|this|an?) (?:[a-z]+ ){1,3}(?:was|were|is|are|has been|have been) (?:refused|rejected|declined|denied|suspended|cut off)[.]?$|^(?:[a-z]+ )?(?:claim|card|payment|application|appeal|loan|visa) (?:refused|rejected|declined|denied|suspended)[.]?$|^(?:[a-z]+ ){0,2}(?:claim|benefits?|pension|wages|universal credit) (?:(?:was|were|has been|have been) )?stopped[.]?$';
/** And what is a trouble in its name alone, in a list of such ("We can help with: unpaid bills, debt letters"): a tick on one and a dash on the next says the one is good, so none has a tick. */
const TROUBLE = /^(?:missed|overdue|unpaid|late|failed|bounced) (?:payments?|fees?|bills?|rent|deadlines?|appointments?|deliver(?:y|ies)|charges?|instalments?|tax|direct debits?)[.]?$/i;
const NOT_DONE = new RegExp(`${BAD}|^(?!(?:do|does|please|must|should)${NOT}).*${NOT}|^nothing (?:${DONE})(?: yet)?[.]?$|\\bnot\\b.* yet[.]?$`, 'i');

/**
 * When each of picture `p`'s `n` items arrives, in seconds into the scene: at its own of `times`, as the narrator names it
 * (service/pacing.mjs), or one `every` so often. And which of them is the newest at `t`, lit until the next, or for a second and a beat.
 */
function arrivals(p, n, t, usual) {
  const every = p.every ?? usual, start = p.start ?? 0.6, at = p.times ?? Array.from({ length: n }, (_, i) => start + i * every);
  const latest = at.findLastIndex((from) => t >= from);
  return { at, lit: latest >= 0 && t < at[latest] + every + 1 ? latest : -1 };
}

function list(t, px, p) {
  const { W, H } = px;
  dotted(px);
  const top = p.heading ? 36 : 10, room = H - top - 8;
  if (p.heading) px.sign(p.heading, W / 2, 9, fit(px, p.heading, 16, W - 40), GOLD);
  const n = p.items.length, rowH = Math.min(30, Math.floor(room / n));
  const size = Math.max(10, Math.min(20, rowH - 8) & ~1);
  const first = top + Math.floor((room - rowH * n) / 2);   // the list sits in the middle of the space left
  const { at: times, lit } = arrivals(p, n, t, 1.4), dots = p.calm || p.items.some((item) => TROUBLE.test(String(item).trim()));
  p.items.forEach((item, i) => {
    const at = times[i];
    if (t < at) return;
    const x = 26 + Math.round(px.tween(t, at, 0.35, -70, 0, 'out'));
    const y = first + i * rowH + Math.floor((rowH - 13) / 2);
    if (p.numbered) {
      px.circle(GOLD, x + 6, y + 6, 7);
      px.text(String(i + 1), x + 6, y, 12, INK, 'center');
    } else if (dots) {   // nothing to tick off in what is told quietly (calmPicture, grave.js), nor in a list of troubles
      px.circle(GOLD, x + 6, y + 6, 2);
    } else {
      px.window(x, y, 13, 13, LIGHT);
      if (t >= at + 0.3) { if (NOT_DONE.test(item)) px.rect(INK, x + 3, y + 6, 7, 2); else px.sprite(TICK, x + 2, y + 3); }
    }
    const s = fit(px, item, size, W - 56), lines = inLines(px, item, s, W - 56), most = Math.max(1, Math.floor(rowH / s));
    if (lines.length > most) lines.splice(most - 1, Infinity, lines.slice(most - 1).join(' '));   // never into the row under it
    lines.forEach((line, n) => px.text(line, x + 20, y + 7 - Math.round(s * 0.55 + ((lines.length - 1) * s) / 2) + n * s, s, i === lit ? GOLD : CREAM, 'left', INK));
  });
}

const CMD_CPS = 16;

/** When each terminal line starts and finishes: commands (lines starting "$ ") type, output appears. */
function terminalPlan(lines) {
  let at = 0.6;
  return lines.map((line) => {
    const cmd = line.startsWith('$ ');
    const text = cmd ? line.slice(2) : line;
    const start = at, end = cmd ? start + text.length / CMD_CPS : start;
    at = cmd ? end + 0.45 : start + 0.18;
    return { text, cmd, start, end };
  });
}

function terminal(t, px, p) {
  const { W, H } = px;
  px.rect(NIGHT, 0, 0, W, H);
  const box = frame(px, 14, 10, W - 28, H - 20, p.title ?? 'terminal', '#0d1117');
  const size = memo(p, 'size', () => fitLines(px, p.lines.map((l) => '  ' + l), [16, 14, 12], box.w - 16, (s) => Math.floor((box.h - 8) / (s + 1)), p.lines.length + 1));
  const plan = memo(p, 'plan', () => terminalPlan(p.lines).flatMap((l) => {
    const rows = inRows(px, l.text, size, box.w - 15 - px.textW('  ', size));   // a pixel more than was asked of its size, as each width is rounded up
    // a command on two rows is typed along the first and then the second
    let at = l.start;
    return rows.map((text, i) => { const start = at, end = l.cmd ? start + text.length / CMD_CPS : l.end; at = end; return { ...l, text, start, end, more: i > 0 }; });
  }));
  const rowH = size + 1, rows = Math.floor((box.h - 8) / rowH), indent = Math.round(size * 0.75), caret = Math.round(size * 0.75);
  const done = plan.length && t >= plan.at(-1).end + 0.4;
  const shown = plan.filter((l) => t >= l.start);
  const visible = shown.slice(-(done ? rows - 1 : rows));
  visible.forEach((l, i) => {
    const y = box.y + 5 + i * rowH;
    if (!l.cmd) { px.text(l.text, box.x + 6, y, size, GREY); return; }
    if (!l.more) px.text('$', box.x + 6, y, size, TEAL);
    const typing = t < l.end;
    const text = typing ? px.typed(l.text, t, l.start, CMD_CPS) : l.text;
    px.text(text, box.x + 6 + indent, y, size, LIGHT);
    if (typing) px.rect(LIGHT, box.x + 7 + indent + px.textW(text, size), y + 2, Math.round(size / 3), caret);
  });
  if (done) {
    const y = box.y + 5 + visible.length * rowH;
    px.text('$', box.x + 6, y, size, TEAL);
    if (px.blink(t, 1)) px.rect(LIGHT, box.x + 7 + indent, y + 2, Math.round(size / 3), caret);
  }
}

const KEYWORDS = new Set(['export', 'default', 'import', 'from', 'const', 'let', 'var', 'function', 'return', 'if', 'else',
  'for', 'while', 'new', 'true', 'false', 'null', 'undefined', 'async', 'await', 'class', 'this', 'of', 'in']);

/** Splits a line of code into [text, colour] pieces, for simple highlighting. */
function highlight(line) {
  const out = [];
  const re = /(\/\/.*$|#.*$)|('(?:[^'\\]|\\.)*'?|"(?:[^"\\]|\\.)*"?|`(?:[^`\\]|\\.)*`?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|(\s+)|([\s\S])/g;
  let m;
  while ((m = re.exec(line))) {
    let c = CREAM;
    if (m[1]) c = MUTED;
    else if (m[2]) c = GOLD;
    else if (m[3]) c = TEAL;
    else if (m[4]) c = KEYWORDS.has(m[4]) ? PINK : /^\s*:/.test(line.slice(re.lastIndex)) ? '#8fd3ff' : CREAM;
    else if (m[6]) c = GREY;
    out.push([m[0], c]);
  }
  return out;
}

const CODE_CPS = 40;

function code(t, px, p) {
  const { W, H } = px;
  px.rect(NIGHT, 0, 0, W, H);
  const box = frame(px, 14, 10, W - 28, H - 20, p.title ?? 'reel.js', '#101a2c');
  const gutter = 22;
  const size = memo(p, 'size', () => fitLines(px, p.lines, [14, 12, 10], box.w - gutter - 12, (s) => Math.floor((box.h - 6) / s), p.lines.length));
  // each line as the rows it is on, the first with its number
  const { lines, numbers } = memo(p, 'rows', () => { const rows = p.lines.map((line) => inRows(px, line, size, box.w - gutter - 12)); return { lines: rows.flat(), numbers: rows.flatMap((of, i) => of.map((_, n) => (n ? null : i + 1))) }; });
  const rowH = size, rows = Math.floor((box.h - 6) / rowH);
  px.rect('#0c1424', box.x, box.y, gutter, box.h);
  let budget = Math.floor((t - 0.5) * CODE_CPS), started = 0;
  const shown = lines.map((line) => {
    if (budget >= 0) started++;
    const part = line.slice(0, Math.max(0, budget));
    budget -= line.length + 4;   // a beat at the end of each line
    return part;
  });
  const first = Math.max(0, started - rows);
  for (let i = first; i < Math.min(started, first + rows); i++) {
    const y = box.y + 4 + (i - first) * rowH;
    if (numbers[i]) px.text(String(numbers[i]), box.x + gutter - 4, y, Math.min(size, 12), MUTED, 'right');
    let x = box.x + gutter + 6;
    for (const [piece, c] of highlight(shown[i])) { px.text(piece, x, y, size, c); x += px.textW(piece, size); }
    if (shown[i].length < lines[i].length && i === started - 1) px.rect(LIGHT, x + 1, y + 2, Math.round(size / 3), Math.round(size * 0.75));
  }
}

/** Lays out a chat once: each message's side, lines and bubble size. */
function chatLayout(px, p) {
  const first = p.messages[0].from;
  let y = 0, last = null;
  return p.messages.map((m) => {
    const lines = px.wrap(m.text, 112, 12).flatMap((line) => inRows(px, line, 12, 164));
    const w = Math.max(...lines.map((l) => px.textW(l, 12))) + 10, h = lines.length * 12 + 5;
    const named = m.from !== last;
    if (named) y += last === null ? 0 : 4;
    const top = y + (named ? 11 : 0);
    y = top + h + 4;
    last = m.from;
    return { ...m, lines, w, h, named, top, bottom: y, mine: m.from !== first };
  });
}

const layouts = new WeakMap();

function chat(t, px, p) {
  const { H } = px;
  px.sky(NAVY, BLUE);
  const x = 66, y = 6, w = 188, h = H - 12;
  roundBox(px, x, y, w, h, '#f4f1de');
  px.rect(TEAL, x + 1, y + 1, w - 2, 15);
  px.rect(INK, x + 1, y + 16, w - 2, 1);
  px.text(p.title ?? p.messages[0].from, x + w / 2, y + 2, 14, INK, 'center');
  if (!layouts.has(p)) layouts.set(p, chatLayout(px, p));
  const msgs = layouts.get(p), every = p.every ?? 1.8, start = p.start ?? 0.8;
  const view = { x: x + 2, y: y + 19, w: w - 4, h: h - 22 };
  const shownCount = msgs.filter((_, i) => t >= start + i * every).length;
  const next = msgs[shownCount];
  const typing = next && t >= start + shownCount * every - 0.8;
  const bottom = (shownCount ? msgs[shownCount - 1].bottom : 0) + (typing ? 20 : 0);
  const scroll = Math.max(0, bottom - view.h + 4);
  px.clip([[view.x, view.y, view.w, view.h]], () => {
    msgs.slice(0, shownCount).forEach((m) => {
      const top = view.y + 2 + m.top - scroll;
      const bx = m.mine ? view.x + view.w - m.w - 6 : view.x + 6;
      if (m.named) px.text(m.from, m.mine ? bx + m.w : bx, top - 11, 10, MUTED, m.mine ? 'right' : 'left');
      roundBox(px, bx, top, m.w, m.h, m.mine ? TEAL : '#ffffff');
      m.lines.forEach((l, i) => px.text(l, bx + 5, top + 2 + i * 12, 12, INK));
    });
    if (typing) {
      const top = view.y + 2 + (shownCount ? msgs[shownCount - 1].bottom : 0) + 4 - scroll;
      const bx = next.mine ? view.x + view.w - 32 : view.x + 6;
      roundBox(px, bx, top, 26, 12, next.mine ? TEAL : '#ffffff');
      for (let k = 0; k < 3; k++) px.rect(MUTED, bx + 6 + k * 6, top + 5 - (Math.floor(t * 6) % 3 === k ? 1 : 0), 3, 3);
    }
  });
}

/** One big word or number on a paper card, punched in, a gold line drawn under it, and a line of words beneath. */
function big(t, px, p) {
  const { W, H } = px;
  dotted(px);
  const lay = memo(p, 'big', () => {
    const sub = p.sub ? px.wrap(p.sub, W - 76, 16) : [];
    const size = fit(px, p.text, sub.length > 1 ? 48 : 60, W - 76), wordW = px.textW(p.text, size);
    const w = Math.min(W - 24, Math.max(190, wordW + 64, ...sub.map((line) => px.textW(line, 16) + 44)));
    const h = 22 + size + 12 + (sub.length ? 8 + sub.length * 19 : 0) + 14;
    return { size, wordW, sub, w, h };
  });
  const { size, wordW, sub, w, h } = lay, x = Math.round((W - w) / 2), y = Math.round((H - h) / 2), cy = y + 22;
  px.rect(NIGHT, x + 3, y + 3, w, h);
  px.window(x, y, w, h, LIGHT);
  // the line under the word is drawn from the left once the word has landed, and then stays
  const lineW = Math.round(px.tween(t, 0.6, 0.4, 0, wordW + 12, 'out'));
  if (lineW > 0) px.rect(GOLD, Math.round(W / 2 - wordW / 2 - 6), cy + size + 3, lineW, 5);
  const k = px.tween(t, 0.1, 0.6, 0, 1, 'back');
  if (k > 0.05) px.zoom(k, W / 2, cy + size / 2, () => px.text(p.text, W / 2, cy, size, INK, 'center'));
  if (sub.length) typedBlock(px, p.sub, W / 2, cy + size + 20, t, 0.9, 16, '#2b3550', W - 76);
}

function image(t, px, p) {
  const { W, H } = px;
  px.rect(NIGHT, 0, 0, W, H);
  const k = 1 + Math.min(t, 30) * 0.004;   // a slow push in
  px.zoom(k, W / 2, H / 2, () => px.image(p.name, 16, 12, W - 32, H - 24));
}

/** A chunky arrow pointing right, `len` pixels long, centred on `y`, with an ink shadow. */
function arrow(px, x, y, len, c = GOLD) {
  const head = Math.min(6, len);
  for (const [dx, col] of [[1, INK], [0, c]]) {
    if (len > head) px.rect(col, x + dx, y - 2 + dx, len - head, 4);
    for (let i = 0; i < head; i++) px.rect(col, x + len - head + i + dx, y - (head - i) + dx, 1, 2 * (head - i));
  }
}

/** The icons that are one person, whom an item can give a skin and a hair colour. */
const PERSON_ICONS = ['woman', 'man', 'girl', 'boy', 'baby'];
/** The skins and hair colours a person icon can have. */
const SKINS = { light: PALETTE.s, medium: PALETTE.S, deep: PALETTE.d };
const HAIRS = { black: '#2a1d14', brown: PALETTE.n, blonde: PALETTE.y, ginger: '#c2452d', grey: '#c3c9d0' };
/** The hair a person is given, by skin, when an item does not say. */
const HAIR_FOR = { light: ['brown', 'blonde', 'black', 'ginger'], medium: ['black', 'brown'], deep: ['black'] };

function hash(str) {
  let h = 7;
  for (const ch of str) h = (Math.imul(h, 31) + ch.codePointAt(0)) >>> 0;
  return h;
}

/**
 * The colours a person icon is drawn in, for px.sprite: the skin and hair its item says, or,
 * where it says nothing, a look of its own chosen from its label (or its place, unlabelled).
 * So nobody is drawn one colour by default, and the same person looks the same in every scene.
 * Null for an icon that is not one person.
 */
function personLook(item, i = 0) {
  if (item.grey) return { t: FIGURE };   // a real person (greyItem, grave.js)
  if (!PERSON_ICONS.includes(item.icon)) return null;
  const h = hash((item.label ?? `${item.icon} ${i}`).trim().toLowerCase());
  const skin = item.skin ?? Object.keys(SKINS)[h % 3], hairs = HAIR_FOR[skin];
  return { s: SKINS[skin], n: HAIRS[item.hair ?? hairs[Math.floor(h / 3) % hairs.length]] };
}

/** What an item's picture is drawn from: an icon, a thing in the library, or one of the reel's own drawings (`drawn`), as the bank's wellies are where a row names them. A clock over a time shows that time. */
const itemDrawing = (item, drawn) => {
  if (!Object.hasOwn(ICONS, item.icon)) return drawingOf(item.icon, drawn);
  const at = item.icon === 'clock' ? timeNamed(item.label) : null, icon = { rows: ICONS[item.icon] };
  return at === null ? icon : clockAt(icon, at);
};
const wideOf = ({ rows }) => Math.max(...rows.map((row) => row.length));
/** How light a colour is, 0 to 255. */
const lightness = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.length === 4 ? hex[(i + 1) / 2].repeat(2) : hex.slice(i, i + 2), 16)); return 0.3 * r + 0.59 * g + 0.11 * b; };
/** Whether a drawing would be lost on a card's dark blue, most of it being as dark: a pair of sunglasses was. It is given a light edge there. */
function lostInTheDark({ rows, colours = {} }) {
  const cells = rows.flatMap((row) => [...row]).map((c) => colours[c] ?? PALETTE[c]).filter(Boolean);
  return cells.filter((c) => lightness(c) < 70).length > 0.7 * cells.length;
}
/** `rows` in one letter, for its edge. */
const shapeOf = (rows) => rows.map((row) => row.replace(/[^. ]/g, 'w'));

/**
 * Icons in a row, arriving one by one with their labels; `arrows` joins each to the next. A drawing of the reel's own is not the
 * size of an icon, so where there is one they are all drawn as big as leaves each its room, in one size of pixel, and stand on one line.
 */
function iconRow(t, px, p, arrows, drawn) {
  const { W, H } = px;
  dotted(px);
  const top = p.heading ? 34 : 8;
  if (p.heading) px.sign(p.heading, W / 2, 9, fit(px, p.heading, 16, W - 40), GOLD);
  const n = p.items.length, slot = W / n;
  const usual = n <= 2 ? 5 : n === 3 ? 4 : 3, looks = memo(p, 'looks', () => p.items.map((item) => itemDrawing(item, drawn)));
  const sc = memo(p, 'scale', () => {
    if (p.items.every((item) => Object.hasOwn(ICONS, item.icon))) return usual;
    const most = Math.max(72, ICON_SIZE * usual + 8), wides = looks.map(wideOf);
    // each clear of the edge and of the one before it, `apart` being an arrow and the room at its two ends where there is one
    const fits = (sc, apart) => looks.every(({ rows }, i) => rows.length * sc <= most && wides[i] * sc <= slot - (i > 0 && i < n - 1 ? 0 : 6) && (!i || ((wides[i - 1] + wides[i]) / 2) * sc + apart <= slot));
    return [5, 4, 3].find((sc) => sc <= usual && fits(sc, arrows ? 20 : 6)) ?? (fits(2, arrows ? 14 : 6) ? 2 : 1);
  });
  const dark = memo(p, 'dark', () => looks.map((look, i) => !Object.hasOwn(ICONS, p.items[i].icon) && lostInTheDark(look)));
  const wide = looks.map((look) => wideOf(look) * sc), size = Math.max(...looks.map((look) => look.rows.length)) * sc;
  const labelled = p.items.some((it) => it.label);
  // on two lines before it is made smaller: four long names side by side were drawn at 10, which is 10 pixels on a phone, over a caption of 19 (24 Dec 2026)
  const labelSize = memo(p, 'labelSize', () => [16, 14, 12].find((size) => p.items.every((it) => !it.label || (px.wrap(it.label, slot - 10, size).length <= 2 && it.label.split(/\s+/).every((word) => px.textW(word, size) <= slot - 10)))) ?? 10);
  const labels = memo(p, 'labels', () => p.items.map((it) => (it.label ? inLines(px, it.label, labelSize, slot - 10) : [])));
  const y0 = top + Math.round((H - top - 6 - size - (labelled ? 8 + labelSize * Math.max(...labels.map((lines) => lines.length)) : 0)) / 2);
  const { at: times, lit } = arrivals(p, p.items.length, t, 1.4);
  p.items.forEach((item, i) => {
    const at = times[i], cx = Math.round(slot * (i + 0.5));
    if (arrows && i > 0 && t >= at - 0.4) {
      const from = Math.round(cx - slot + wide[i - 1] / 2 + 5), to = Math.round(cx - wide[i] / 2 - 5);
      const len = Math.round((to - from) * px.clamp((t - at + 0.4) / 0.3, 0, 1));
      if (len > 0) arrow(px, from, y0 + size / 2, len);
    }
    if (t < at) return;
    const drop = Math.round(px.tween(t, at, 0.6, -size - y0, 0, 'bounce'));
    const { rows, colours } = looks[i];
    const x = Math.round(cx - wide[i] / 2), y = y0 + size - rows.length * sc + drop + (t > at + 0.6 ? px.bob(t + i, 2, 1) : 0);
    if (dark[i]) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) px.sprite(shapeOf(rows), x + dx, y + dy, sc);
    px.sprite(rows, x, y, sc, false, personLook(item, i) ?? colours);
    labels[i].forEach((line, n) => px.text(line, cx, y0 + size + 8 + n * labelSize, labelSize, i === lit ? GOLD : CREAM, 'center', INK));
  });
}

function icons(t, px, p, drawn) { iconRow(t, px, p, false, drawn); }
function flow(t, px, p, drawn) { iconRow(t, px, p, true, drawn); }

/** Two cards side by side: the one to avoid, with a cross, then the one to choose, with a tick. */
function compare(t, px, p, drawn) {
  const { W, H } = px;
  dotted(px);
  const top = p.heading ? 34 : 12;
  if (p.heading) px.sign(p.heading, W / 2, 9, fit(px, p.heading, 16, W - 40), GOLD);
  const w = 128, h = H - top - 10, { at: times } = arrivals(p, 2, t, 2);
  const labelSize = memo(p, 'labelSize', () => Math.min(fit(px, p.bad.label, 16, w - 12), fit(px, p.good.label, 16, w - 12)));
  [[p.bad, 'cross', p.calm ? SLATE : '#d63a3a', 0], [p.good, 'tick', p.calm ? SLATE : '#3fa34d', 1]].forEach(([side, mark, colour, i]) => {
    const at = times[i];
    if (t < at) return;
    const x = i ? W - 22 - w : 22, y = top + Math.round(px.tween(t, at, 0.5, H, 0, 'back'));
    px.rect('#0b1220', x + 3, y + 3, w, h);
    px.window(x, y, w, h, LIGHT);
    px.rect(colour, x + 1, y + 1, w - 2, 20);
    px.rect(INK, x + 1, y + 21, w - 2, 1);
    if (!p.calm) {   // neither is the right one, where it is told quietly (calmPicture, grave.js)
      px.window(x + w / 2 - 10, y + 2, 20, 18, LIGHT);
      px.sprite(ICONS[mark], x + w / 2 - 8, y + 3, 1);
    }
    const { rows, colours } = itemDrawing(side, drawn), sc = Math.max(1, Math.min(4, Math.floor((ICON_SIZE * 4 + 4) / rows.length), Math.floor((w - 16) / wideOf({ rows })))), size = rows.length * sc;
    const lines = inLines(px, side.label, labelSize, w - 12), room = h - 22 - (labelSize * lines.length + 10);
    const iy = y + 22 + Math.max(2, Math.round((room - size) / 2));
    px.sprite(rows, Math.round(x + w / 2 - (wideOf({ rows }) * sc) / 2), iy + (t > at + 0.5 ? px.bob(t + i * 2, 2, 1) : 0), sc, false, personLook(side, i) ?? colours);
    lines.forEach((line, n) => px.text(line, x + w / 2, y + h - labelSize * (lines.length - n) - 8, labelSize, INK, 'center'));
  });
}

/** What is wrong with the moments given to a picture's items: one for each. */
function timesShape(p) {
  const n = (p.items ?? p.rows ?? [p.bad, p.good]).length;
  return p.times && p.times.length !== n ? [`picture.times has ${p.times.length} moments for ${n} things: give one for each`] : [];
}

/** The most rows and columns a table picture can have, the fewest columns, and the most letters in a cell and across a row. */
const TABLE_MAX = { rows: 5, cols: 4, minCols: 2, cell: 24, across: 56 };

/**
 * A small table on a paper card: a row of headings if it has one, then rows that arrive
 * one by one, the newest lit. The first column is read from the left, as names are; the
 * rest sit in the middle of their columns, as times and amounts do.
 */
function table(t, px, p) {
  const { W, H } = px;
  dotted(px);
  const top = p.heading ? 34 : 10, room = H - top - 10, widest = W - 24;
  if (p.heading) px.sign(p.heading, W / 2, 9, fit(px, p.heading, 16, W - 40), GOLD);
  const lines = [...(p.columns ? [p.columns] : []), ...p.rows], cols = p.rows[0].length, head = p.columns ? 1 : 0;
  const lay = memo(p, 'table', () => {
    const rowH = Math.min(26, Math.floor(room / lines.length));
    const widths = (size) => Array.from({ length: cols }, (_, c) => Math.max(...lines.map((line) => px.textW(line[c], size))) + 14);
    const total = (size) => widths(size).reduce((a, b) => a + b, 0);
    const size = [16, 14, 12, 10].find((sz) => sz + 6 <= rowH && total(sz) <= widest) ?? 10;
    const natural = widths(size), sum = total(size);
    // a table of little words is opened out, so it does not look lost; one too wide for the picture is squeezed to fit
    const want = sum > widest ? widest : Math.max(sum, Math.min(widest, 232));
    const colW = natural.map((w) => Math.floor(w * want / sum));
    return { rowH, size, colW, width: colW.reduce((a, b) => a + b, 0) };
  });
  const { rowH, size, colW, width } = lay, height = rowH * lines.length;
  const x0 = Math.round((W - width) / 2), y0 = top + Math.floor((room - height) / 2);
  const { at: times, lit: newest } = arrivals(p, p.rows.length, t, 1.4);
  px.rect(NIGHT, x0 + 2, y0 + 2, width + 2, height + 2);
  px.window(x0 - 1, y0 - 1, width + 2, height + 2, LIGHT);
  lines.forEach((line, r) => {
    const y = y0 + r * rowH, i = r - head, at = times[i];
    const heading = r < head, here = heading || t >= at, lit = !heading && i === newest;
    px.rect(heading ? BLUE : lit ? GOLD : i % 2 ? '#f1e7cb' : LIGHT, x0, y, width, rowH);
    if (r) px.rect(heading || r === head ? INK : '#cfc3a0', x0, y, width, 1);
    if (!here) return;
    const slide = heading ? 0 : Math.round(px.tween(t, at, 0.3, -8, 0, 'out'));
    let x = x0;
    line.forEach((cell, c) => {
      const s = fit(px, cell, size, colW[c] - 8, 8), ty = y + Math.round((rowH - s) / 2) - 1;
      if (c) px.text(cell, x + Math.round(colW[c] / 2) + slide, ty, s, heading ? CREAM : INK, 'center');
      else px.text(cell, x + 7 + slide, ty, s, heading ? CREAM : INK, 'left');
      x += colW[c];
    });
  });
  let x = x0;
  for (let c = 0; c < cols - 1; c++) { x += colW[c]; px.rect('#cfc3a0', x, y0 + head * rowH + 1, 1, height - head * rowH - 1); }
}

/** What is wrong with a table's rows and columns, beyond their being lists of text. */
function tableShape(p) {
  if (timesShape(p).length) return timesShape(p);
  const cols = p.rows[0].length;
  if (p.rows.some((row) => row.length !== cols)) return ['picture.rows must all have the same number of cells'];
  if (p.columns && p.columns.length !== cols) return [`picture.columns has ${p.columns.length} headings for rows of ${cols} cells: give one for each column`];
  const lines = [...(p.columns ? [p.columns] : []), ...p.rows];
  const across = Array.from({ length: cols }, (_, c) => Math.max(...lines.map((line) => [...line[c]].length))).reduce((a, b) => a + b, 0);
  if (across > TABLE_MAX.across) return [`picture: this table is too wide to read: the longest cell of each column comes to ${across} letters, and ${TABLE_MAX.across} fit. Shorten the cells, or use fewer columns`];
  return [];
}

/** What is wrong with a picture of waves, beyond its fields: a row of numbers with one end, or too long to read, or waves stretched along no numbers. */
const wavesShape = (p) => {
  if (p.taps ? p.waves || !p.lit || p.from === undefined : !p.waves) return [p.taps ? 'picture.taps is a tap at each number of a row, so it needs "from", "to" and "lit", and no "waves"' : 'picture.waves is needed for a waves picture, unless it has "taps"'];
  if ((p.from === undefined) !== (p.to === undefined)) return ['picture.from and picture.to go together: the first and last number of the row under the waves'];
  if (p.from === undefined) return p.stretch || p.lit ? [`picture.${p.stretch ? 'stretch is' : 'lit is'} along a row of numbers, so it needs "from" and "to"`] : [];
  if (p.lit?.some((n) => n < p.from || n > p.to)) return ['picture.lit names numbers of the row, so each must be between picture.from and picture.to'];
  return p.to - p.from < 1 || p.to - p.from > 19 || (p.stretch && p.from < 1) ? ['picture.from and picture.to must be 2 to 20 numbers apart, the smaller first' + (p.stretch ? ', from 1 or more' : '')] : [];
};

/** What is wrong with what carries something along in a picture of ways, or beats in time with it: a name nothing has a drawing for. */
const waysShape = (p, drawn) => [
  ...(p.ways.some(({ go }) => leaves(go)) && (p.ways.some(({ go }) => !leaves(go)) || p.count || p.beat || p.between) ? ['picture.ways: away and chase go together, and nothing counts or beats in time with them, as with bounce and zigzag'] : []),
  ...(p.beats !== undefined && (!p.beat || p.beats < 1 || p.beats > 4) ? ['picture.beats is how many times picture.beat beats each time up and down: 1 to 4'] : []),
  ...[...p.ways.map(({ on }, i) => [`picture.ways[${i}].on`, on]), ['picture.beat', p.beat], ['picture.between', p.between]].filter(([, name]) => name !== undefined && !drawingOf(name, drawn))
    .map(([where, name]) => `${where}: "${name}" is not something that can be drawn: it is a thing in the library, an icon or one of the reel's own drawings`)
];

/** Pixel art of the reel's own, from rows of palette letters, scaled to fill the picture. */
function sprite(t, px, p) {
  const { W, H } = px;
  px.sky(NAVY, BLUE);
  px.stars(t);
  const cols = Math.max(...p.rows.map((r) => r.length)), rows = p.rows.length;
  const room = H - (p.label ? 44 : 20);
  const sc = Math.max(1, Math.min(12, Math.floor((W - 32) / cols), Math.floor(room / rows)));
  const x = Math.round((W - cols * sc) / 2), y = Math.round(10 + (room - rows * sc) / 2);
  const drop = Math.round(px.tween(t, 0.2, 0.7, -y - rows * sc, 0, 'bounce'));
  px.sprite(p.rows, x, y + drop + (t > 0.9 ? px.bob(t, 2, 2) : 0), sc, false, p.colours ?? null);
  if (p.label && t >= 0.9) px.sign(p.label, W / 2, H - 30, fit(px, p.label, 16, W - 40), GOLD);
}

/** What a person's look is chosen from when nothing else is known of them: their label, or their id. */
const ownName = (th) => String(th.label ?? th.id ?? th.is).trim().toLowerCase();

const lettersOf = (text) => String(text ?? '').toLowerCase().replace(/[^\p{L}]/gu, '');
/** Grown-ups, who are as big as the outline of anybody at all: nothing on a stage moves when it is one of them instead. */
const GROWN = new Set(Object.keys(PEOPLE).filter((name) => !PEOPLE[name].outline && PEOPLE[name].rows.length === PEOPLE.person.rows.length));
/** The words a line calls a woman and a man by. */
const CALLED = { woman: /\b(she|her|hers|herself)\b/i, man: /\b(he|him|his|himself)\b/i };
/** The words of a label that say which somebody is, whatever the line says of anybody else: "Your dad" was a woman where "the nurse will ring when she can" (25 Dec 2026). */
const LABELLED = {
  woman: /\b(?:mums?|mummy|mam|mother|wife|widow|daughter|sister|niece|aunt(?:ie|y)?|gran(?:ny|dma|dmother|ddaughter)?|nan(?:a|na|ny)?|girl(?:friend)?|lady|woman|bride|queen|princess|nun|mrs|miss|ms)\b/i,
  man: /\b(?:dads?|daddy|father|husband|widower|son|brother|nephew|uncle|grand(?:ad|dad|pa|father|son)|boy(?:friend)?|lad|man|groom|bridegroom|king|prince|monk|mr)\b/i
};
/** What `label` calls somebody, without whose they are: "teacher", of "Your son's teacher". */
const ownWord = (label) => String(label ?? '').replace(/^.*['\u2019]s?\s+(?=\S)/u, '');
/** The labels of a child: "Your child", "Pupil", "Sam, aged 7", but no "Child benefit officer". */
const A_CHILD = /\b(?:child|kid|toddler|little one|girl|boy|pupil|school(?:child|girl|boy|kid))(?=$|[,.!?(]| (?:in|with|at|on|after|before|aged?|asleep|awake|feels|gets|has|is|who)\b)|\baged? (?:[2-9]|1[0-2])\b(?! (?:months?|weeks?))/i;
/** Which of LABELLED `label` is, or null; "Your son's teacher" is no son. */
const labelledAs = (label) => { const own = ownWord(label), [is, more] = Object.keys(LABELLED).filter((kind) => LABELLED[kind].test(own)); return is && !more ? is : null; };
/** What a letter to somebody is about that tells which they are: "You", in a gown for a smear test, was drawn as a man (25 Dec 2026). Never where it is about somebody of theirs. */
const ABOUT = { woman: /\b(?:cervical|cervix|smear tests?|mammograms?|breast (?:screening|clinic)|pregnant|pregnancy|maternity|antenatal|postnatal|midwi(?:fe|ves)|womb|ovar(?:y|ies|ian)|menopaus\w+|gynaecolog\w+|endometriosis)\b/i, man: /\b(?:prostate|testic\w+|vasectomy)\b/i };
const OF_THEIRS = /\b(?:your|my|his|her|their) (?:wife|partner|husband|girlfriend|boyfriend|mum|dad|mother|father|daughter|son|sister|brother|friend)\b/i;
function aboutWhom(says) { const all = says.join(' '), [is, more] = Object.keys(ABOUT).filter((kind) => ABOUT[kind].test(all)); return is && !more && !OF_THEIRS.test(all) ? is : null; }
/** Ids that say only that somebody is there, so two scenes may use one for two people: a kind of person, or a crowd (and `a`, `b` or `p1`, which have one letter). */
const ANYBODY = new Set([...Object.keys(PEOPLE), 'people', 'somebody', 'someone', 'crowd', 'group'].map(lettersOf));
const tellsWho = (id) => lettersOf(id).length > 1 && !ANYBODY.has(lettersOf(id));

/** The words of a label that start with a capital, as a name's do, in small letters. */
const namesIn = (label) => new Set((String(label ?? '').match(/\p{Lu}[\p{L}'-]*/gu) ?? []).map((word) => word.toLowerCase()));

/** Whether labels `a` and `b` name two people who share the name their id is: Anne Boleyn and Anne of Cleves, both `anne`. */
function namesake(id, a, b) {
  const shared = lettersOf(id), [x, y] = [namesIn(a), namesIn(b)];
  return x.has(shared) && y.has(shared) && [...x].some((word) => !y.has(word)) && [...y].some((word) => !x.has(word));
}

/** The label of whoever is watching: You, or You as they are in one scene ("You, asleep"), but nothing of theirs ("Your nose"). */
const IS_YOU = /^you(?![\p{L}'\u2019])/iu;

/** The top anybody is seen in, by who they are (their hash), and the one You are all over where nobody has said how you look. */
const topFor = (h) => TOPS[Math.floor(h / 7) % TOPS.length], YOURS = topFor(hash('you'));
/** The head of somebody beside a real person: no skin's colour, and lighter than the real one's (FIGURE). */
const UNKNOWN = '#aab0bb';

/** A label without whose they are, or a "the", at its front ("your daughter" is `daughter`), or as it is with none. */
const bare = (label) => label?.replace(/^(your|my|our|his|her|their|the)\s+(?=\S)/, '');

/** Whoever is told as coming to do harm. */
const FOES = /\b(?:invaders?|raiders?|attackers?|enem(?:y|ies)|barbarians?|(?:visi|ostro)goths?|goths|vandals|huns|(?:goth|vandal|hun) (?:warriors?|soldiers?|kings?|chiefs?|leaders?|riders?|fighters?|horsem[ae]n|army|warlords?))\b/i;
/** One of them alone, in a film that tells of them as a people (TRIBES), though not a girl of today who likes black, in one that says where the word is from. */
const TRIBESMAN = /\b(?:goth|vandal|hun)\b(?![- ](?:girl|boy|teen|kid|friend|sister|brother|daughter|son|mum|mom|dad|fan|singer|band|style|look)s?\b)/i;
/** What a film of the Goths, the Vandals or the Huns says, and one of today's goths, or of vandals at a bus stop, does not: their name as a people's, inside a sentence, Rome, or a year of theirs. */
const TRIBES = /\bHuns\b|\p{Ll},? (?:Goths?|Vandals?)\b|\bRom(?:e|ans?)\b|\b[Ii]n (?:AD )?[3-5]\d\d\b/u;

/**
 * A reel's pictures (one a scene, or undefined) with each person on its stages known for who
 * they are all through: the same label, or the same id where it tells who (tellsWho), is the
 * same person, whatever else a scene calls them. They keep the look they were first seen in,
 * with any skin and hair a scene says, and are not an outline in one scene and a woman
 * in another. A label changes with what is said, and a look chosen from it alone gave "Your son"
 * another face and another shirt when he was "Feels better" (23 December 2026). "Your daughter" and "Daughter",
 * as a crowded scene shortens it, are one too, but not "Your mum" and "His mum". Clothes a scene
 * says (`wears`) are that scene's own. Two people stood in one scene are never made to look alike.
 *
 * Whoever is dressed for a job is somebody, with a face, skin and hair of their own: an outline is all one colour, so a
 * nurse's uniform gave a nurse a blue head with no eyes (24 Dec 2026). They are a woman or a man as their label says ("Your dad"), or as `says` has them, what is said
 * in each scene ("she", "his"; for whoever is watching, what it is about: a smear test), or else as often the one as the other, by who they are, and the same all through the reel.
 * A child is a girl or a boy: "Your child", in a school uniform, was a grown man in one (25 Dec 2026).
 *
 * The person called You, in any scene, or known as `you`, is whoever is watching, in every scene, its words and whatever is under them there aside. Where they have said how they look, `you` draws them, dressed as a scene has them:
 * you(wears) gives { rows, colours }, all through the reel, but never You as a baby or a child, long ago. Where they have not, they are anybody, as above (24 Dec 2026: of 215
 * such people in the 93 reels kept ready, 115 were an outline with no face and 99 a woman nobody had asked for).
 *
 * A real person, by the name on them (`named`, namesOf in grave.js), is a plain grey figure all through, in whatever else they were to wear:
 * nobody who has a face of their own is given one by chance. Nor is anybody with them, but whoever is watching: they are dressed as they are
 * told to be, over a plain head with eyes (`beside`), as who they were is part of what happened. Grey all over, as they were, a film about the
 * Romans that named one emperor was seven scenes of blank people (26 Dec 2026). They are so still in a film told quietly from end to end
 * (`quietly`), as of a war or of somebody who has died, but not where one line of it is. Only where both somebody's skin and their hair are told are they drawn so.
 * Whoever attacks somebody has that plain head too, whoever else is there (FOES): a skin picked by chance made every invader of one film black.
 * So has whoever may be somebody real (`named.unsure`: Henry VIII's children, or a Painter who may have been William), and whoever is with them.
 * In a film told quietly throughout, an outline has no face (`known.hushed`): a red mouth was the brightest thing in a film about grief.
 */
function samePeople(pictures, says = [], you = null, named = () => false, quietly = false) {
  const byLabel = new Map(), byId = new Map(), about = aboutWhom(says);
  // a film told quietly is as it always was: whoever may be somebody real is taken for them
  const isReal = (label) => (quietly && named.maybe ? named.maybe : named)(label);
  const tribes = says.some((say) => TRIBES.test(say ?? '')), isFoe = (label) => !quietly && (FOES.test(label ?? '') || (tribes && TRIBESMAN.test(label ?? ''))), isUnsure = (label) => !quietly && Boolean(named.unsure?.(label));
  const cast = pictures.map((p, i) => {
    if (p?.type !== 'stage') return [];
    const labels = p.things.map((th) => (Object.hasOwn(PEOPLE, th.is) ? th.label?.trim().toLowerCase() : undefined));
    const here = new Set(labels.map((label) => byLabel.get(label)));   // whoever is here by their label is them, before anybody is by their id
    return p.things.map((th, j) => {
      if (!Object.hasOwn(PEOPLE, th.is)) return null;
      const label = labels[j], first = tellsWho(th.id) ? byId.get(th.id) : undefined;
      const short = bare(label), whose = short === label ? [...byLabel.keys()].filter((one) => one !== label && bare(one) === label) : [short];
      const same = whose.length === 1 ? byLabel.get(whose[0]) : undefined;
      let who = byLabel.get(label) ?? (same && !here.has(same) ? same : undefined) ?? (first && !here.has(first.who) && !namesake(th.id, first.label, th.label) ? first.who : undefined);
      who ??= { as: ownName(th), kinds: new Set(), called: new Set(), named: Boolean(label) || tellsWho(th.id) };
      here.add(who);
      if (label && !byLabel.has(label)) byLabel.set(label, who);
      if (!byId.has(th.id)) byId.set(th.id, { who, label: th.label });
      if (isReal(th.label)) who.real = true;
      if (isFoe(th.label)) who.foe = true;
      if (isUnsure(th.label)) who.unsure = true;
      who.skin ??= th.skin;
      who.hair ??= th.hair;
      if (th.wears && WEARS[th.wears]) who.dressed = true;
      if (A_CHILD.test(ownWord(th.label)) || (th.wears === 'school-uniform' && PEOPLE[th.is].outline)) who.child = true;
      who.usual ??= usualLook(th) ?? undefined;
      if (lettersOf(th.id) === 'you' || IS_YOU.test(th.label?.trim() ?? '')) who.you = true;
      who.told ??= labelledAs(th.label) ?? undefined;
      for (const [kind, said] of Object.entries(CALLED)) if (said.test(says[i] ?? '')) who.called.add(kind);
      if (!PEOPLE[th.is].outline) who.kinds.add(th.is);
      return who;
    });
  });
  // and where one real person is, so is everybody but whoever is watching: who the others were is part of what happened
  // (whoever may be somebody real counts too: the King with Henry VIII's children is Henry)
  const real = cast.some((all) => all.some((who) => who?.real || who?.unsure)), grey = (who) => Boolean(who) && (real || who.foe) && !who.you && !(who.skin && who.hair);
  /** A move that turns somebody into a real person, or a real person into somebody else (older, crowned), has them the plain grey figure too, unless their own look is told (Cassius Clay, as he becomes Muhammad Ali). */
  const turned = (p, i) => (move) => {
    if (move.do !== 'change' || !Object.hasOwn(PEOPLE, move.what)) return move;
    const at = p.things.findIndex((th) => th.id === move.who);
    const who = cast[i][at];
    if (!grey(who) && (!(isReal(move.label) || isUnsure(move.label) || isFoe(move.label)) || (who?.skin && who.hair))) return move;
    return { ...move, what: 'person', ...(quietly || who?.real || isReal(move.label) ? { wears: undefined } : { beside: true }), grey: true };
  };
  return pictures.map((p, i) => (p?.type !== 'stage' ? p : {
    ...p,
    ...(Array.isArray(p.moves) ? { moves: p.moves.map(turned(p, i)) } : {}),
    things: p.things.map((th, j) => {
      const who = cast[i][j];
      if (!who) return th;
      if (grey(who)) {
        const bust = bustOf(th.label);
        if (bust) return { ...th, ...bust, is: undefined, wears: undefined, skin: undefined, hair: undefined };
        return { ...th, is: 'person', ...(quietly || who.real ? { wears: undefined } : { beside: true }), skin: undefined, hair: undefined, grey: true, ...(GROWN.has(th.is) || PEOPLE[th.is].outline ? {} : { size: 'small' }), known: { as: who.as } };
      }
      const [kind] = who.kinds, outline = PEOPLE[th.is].outline === true, [called] = who.called;
      const seenAs = who.told ?? (who.you || /^(?:the )?patient$/i.test(who.as) ? about : who.called.size === 1 ? called : null);   // what a line says of "she" is of somebody else than whoever is watching
      const adult = seenAs ?? (hash(`${who.as} at work`) % 2 ? 'woman' : 'man'), somebody = !who.child ? adult : adult === 'woman' ? 'girl' : 'boy';
      const seen = outline && who.named && who.kinds.size === 1 && (GROWN.has(kind) || (who.dressed && ['girl', 'boy'].includes(kind))) ? kind : outline && who.dressed ? somebody : th.is;
      return { ...th, is: seen, known: { as: who.as, ...(quietly ? { hushed: true } : {}), skin: who.skin, hair: who.hair, ...(who.usual ? { usual: who.usual } : {}), ...(you && who.you && (outline || GROWN.has(th.is)) ? { you: you(th.wears ?? null) } : {}) } };
    })
  }));
}

/**
 * The colours a person on a stage is drawn in: the skin and hair the reel says, or a look of
 * their own chosen from what they are known by (`known`, from samePeople), or else their label (or
 * their id), so the same person looks the same in every scene and nobody is one colour by
 * default; an older person has grey hair unless told. Whoever is watching is as they said (`known.you`). Their
 * top and trousers say what they wear, or are their own everyday ones. Null for a thing that is
 * not a person.
 */
function stageLook(th) {
  const person = PEOPLE[th.is];
  if (!person) return null;
  if (th.grey && !th.beside) return { C: FIGURE, F: FIGURE, T: FIGURE };
  if (th.known?.you) return th.known.you.colours;
  const h = hash(th.known?.as ?? ownName(th)), wears = outfitOn(th.is, th.wears);
  const own = topFor(h), top = wears?.C ?? (person.outline && !th.known?.hushed && own === YOURS && !IS_YOU.test(th.known?.as ?? ownName(th)) ? TOPS[(TOPS.indexOf(own) + 1) % TOPS.length] : own), accents = { ...(wears?.A ? { A: wears.A } : {}), ...(wears?.Z ? { Z: wears.Z } : {}) };
  // an outline is one colour all over, its head (F) and legs too, unless what it wears says otherwise; never the one You are, or Citizens Advice is you over again
  if (person.outline) return { C: top, F: th.beside ? UNKNOWN : top, T: wears?.T ?? top, ...accents };
  const clothes = { C: top, T: wears?.T ?? LEGS[Math.floor(h / 61) % LEGS.length], U: wears?.U ?? INK, ...accents };
  const usual = th.known?.usual ?? usualLook(th), skins = usual?.skins ?? Object.keys(SKINS);
  const told = th.skin ?? th.known?.skin, skin = told ?? skins[h % skins.length], hairs = person.older ? ['grey'] : !told && usual ? usual.hairs : HAIR_FOR[skin];
  return { S: SKINS[skin], H: HAIRS[th.hair ?? (person.older ? undefined : th.known?.hair) ?? hairs[Math.floor(h / 3) % hairs.length]], ...clothes };
}

/** A place, a few things standing in it, and moves between them (stage.js). `drawn` is the reel's own drawings by name. */
/** What carries something along in a picture of ways is drawn from: a person with their clothes on, or whatever drawingOf has. */
function dressedOf(name, drawn = {}) {
  const drawing = drawingOf(name, drawn);
  if (!drawing || Object.hasOwn(drawn, name)) return drawing;
  const colours = Object.hasOwn(PEOPLE, name) ? stageLook({ is: name }) : personLook({ icon: name });
  return colours ? { ...drawing, colours: { ...drawing.colours, ...colours } } : drawing;
}

function stage(t, px, p, drawn) { drawStage(t, px, p, (th, i) => (PEOPLE[th.is] ? stageLook(th) : Object.hasOwn(drawn, th.is) ? null : personLook({ icon: th.is, label: th.label ?? th.id }, i)), drawn); }

/** A drawn answer (drawn.js), with the reel's name over the top of it where it opens the reel, as a title picture has it. */
function wholePicture(t, px, p) {
  drawnAnswer(t, px, p);
  if (p.title) nameOver(t, px, p.title, titleAt(px, { text: p.title, over: true }), true);
}

/** What is wrong with a stage beyond its fields' being there: stage.js checks it, and a person's skin and hair are checked here. */
function stageCheck(p, drawn) {
  return stageProblems(p, (th, where) => {
    const wrong = [];
    for (const key of ['skin', 'hair']) {
      if (th[key] === undefined) continue;
      const people = Object.keys(PEOPLE).filter((name) => !PEOPLE[name].outline);
      if (!people.includes(th.is)) wrong.push(`${where}.${key}: only a ${people.join(', ')} takes ${key}`);
      else if (!Object.hasOwn(LOOKS[key], th[key])) wrong.push(`${where}.${key} must be one of: ${Object.keys(LOOKS[key]).join(', ')}`);
    }
    return wrong;
  }, drawn);
}

/**
 * Every ready-made picture: its fields (a trailing ? marks optional ones), how it draws, and
 * any check beyond its fields. Kinds: text, list (of text), messages ([{ from, text }]), number,
 * flag (true or false), image (a name from images), objects (a list the picture's own check looks into), items (1 to 4 { icon, label? }), item
 * ({ icon, label }), rows (sprite rows of palette letters), colours ({ letter: '#rrggbb' }), and a drawn answer's tones, moments and marks (drawn.js).
 */
const PICTURES = {
  title: { fields: { text: 'text', sub: 'text?', scene: 'whole?' }, draw: title },
  list: { fields: { items: 'list', heading: 'text?', numbered: 'flag?', every: 'number?', start: 'number?', times: 'times?' }, draw: list, check: timesShape },
  terminal: { fields: { lines: 'list', title: 'text?' }, draw: terminal },
  code: { fields: { lines: 'list', title: 'text?' }, draw: code },
  chat: { fields: { messages: 'messages', title: 'text?', every: 'number?', start: 'number?' }, draw: chat },
  big: { fields: { text: 'text', sub: 'text?' }, draw: big },
  image: { fields: { name: 'image' }, draw: image },
  icons: { fields: { items: 'items', heading: 'text?', every: 'number?', start: 'number?', times: 'times?' }, draw: icons, check: timesShape },
  flow: { fields: { items: 'items', heading: 'text?', every: 'number?', start: 'number?', times: 'times?' }, draw: flow, check: timesShape },
  compare: { fields: { bad: 'item', good: 'item', heading: 'text?', every: 'number?', start: 'number?', times: 'times?' }, draw: compare, check: timesShape },
  table: { fields: { rows: 'cells', columns: 'heads?', heading: 'text?', every: 'number?', start: 'number?', times: 'times?' }, draw: table, check: tableShape },
  ways: { fields: { ways: 'ways', heading: 'text?', count: 'flag?', between: 'text?', beat: 'text?', beats: 'whole?', every: 'number?', start: 'number?' }, draw: (t, px, p, drawn) => ways(t, px, p, drawn, dressedOf), check: waysShape },
  waves: { fields: { waves: 'waves?', taps: 'flag?', bars: 'flag?', level: 'flag?', loud: 'flag?', stretch: 'flag?', from: 'whole?', to: 'whole?', lit: 'wholes?', heading: 'text?', every: 'number?', start: 'number?' }, draw: waves, check: wavesShape },
  squeeze: { fields: { label: 'text?', hot: 'flag?', back: 'flag?', heading: 'text?', every: 'number?', start: 'number?' }, draw: squeeze },
  tosses: { fields: { tosses: 'tosses', from: 'whole?', steps: 'flag?', room: 'flag?', labels: 'list?', heading: 'text?', every: 'number?', start: 'number?' }, draw: tosses, check: tossesShape },
  sprite: { fields: { rows: 'rows', colours: 'colours?', label: 'text?' }, draw: sprite, check: spriteLetters },
  stage: { fields: { place: 'text', things: 'objects', moves: 'objects' }, draw: stage, check: stageCheck },
  drawn: { fields: { colours: 'tones', moments: 'moments', labels: 'marks?', title: 'text?', seconds: 'number?' }, draw: wholePicture, check: drawnProblems }
};

/** The names a picture can use for an icon. */
const ICON_NAMES = Object.keys(ICONS);

/** The most rows, and letters in a row, a sprite picture can have. */
const SPRITE_MAX = { rows: 40, cols: 64 };

/** Any letter in a sprite's rows that is neither see-through, a palette letter, nor one of its colours. */
function spriteLetters(p) {
  const own = p.colours && typeof p.colours === 'object' ? Object.keys(p.colours) : [];
  for (const [i, row] of (Array.isArray(p.rows) ? p.rows : []).entries()) {
    const odd = typeof row === 'string' && [...row].find((ch) => ch !== '.' && ch !== ' ' && !(ch in PALETTE) && !own.includes(ch));
    if (odd) return [`picture.rows[${i}] uses "${odd}", which is not a palette letter: add it to colours, such as { "${odd}": "#336699" }`];
  }
  return [];
}

const LOOKS = { skin: SKINS, hair: HAIRS };
const isIconItem = (v, labelled, drawn = {}) => v !== null && typeof v === 'object' && !Array.isArray(v) && (ICON_NAMES.includes(v.icon) || (typeof v.icon === 'string' && (Object.hasOwn(THINGS, v.icon) || Object.hasOwn(drawn, v.icon)) && drawingOf(v.icon, drawn) !== null)) &&
  (labelled ? isText(v.label) : v.label === undefined || isText(v.label)) &&
  Object.entries(v).every(([k, x]) => k === 'icon' || k === 'label' || (k in LOOKS && PERSON_ICONS.includes(v.icon) && Object.hasOwn(LOOKS[k], x)));
const iconHelp = `icons: ${Object.keys(ICONS).join(', ')}. A ${PERSON_ICONS.join(', ')} can also take skin (${Object.keys(SKINS).join(', ')}) and hair (${Object.keys(HAIRS).join(', ')})`;

const isText = (v) => typeof v === 'string' && v.trim() !== '';
/** One row of a table: a few short cells of text. */
const isCells = (v) => Array.isArray(v) && v.length >= TABLE_MAX.minCols && v.length <= TABLE_MAX.cols && v.every((cell) => isText(cell) && [...cell].length <= TABLE_MAX.cell);
const KINDS = {
  text: [isText, 'must be text'],
  list: [(v) => Array.isArray(v) && v.length > 0 && v.every((s) => typeof s === 'string'), 'must be a list of text, for example ["One", "Two"]'],
  messages: [(v) => Array.isArray(v) && v.length > 0 && v.every((m) => m && isText(m.from) && isText(m.text)), 'must be a list of { from: "Name", text: "Hello" }'],
  number: [(v) => typeof v === 'number' && Number.isFinite(v) && v >= 0, 'must be a number of seconds'],
  times: [(v) => Array.isArray(v) && v.length > 0 && v.every((s, i) => typeof s === 'number' && Number.isFinite(s) && s >= (v[i - 1] ?? 0)), 'must be a list of seconds, none before the one it follows, such as [0.6, 2.1]'],
  flag: [(v) => typeof v === 'boolean', 'must be true or false'],
  items: [(v, drawn) => Array.isArray(v) && v.length >= 1 && v.length <= 4 && v.every((it) => isIconItem(it, false, drawn)),
    `must be a list of 1 to 4 { icon, label }, such as [{ "icon": "house", "label": "Home" }], with ${iconHelp}`],
  item: [(v, drawn) => isIconItem(v, true, drawn), `must be { icon, label }, such as { "icon": "phone", "label": "Ring us" }, with ${iconHelp}`],
  rows: [(v) => Array.isArray(v) && v.length >= 1 && v.length <= SPRITE_MAX.rows && v.every((r) => typeof r === 'string' && r.length <= SPRITE_MAX.cols) && v.some((r) => r.length),
    `must be a list of rows of palette letters, such as ["..yy..", ".yyyy."], up to ${SPRITE_MAX.rows} rows of up to ${SPRITE_MAX.cols} letters`],
  cells: [(v) => Array.isArray(v) && v.length >= 1 && v.length <= TABLE_MAX.rows && v.every((row) => isCells(row)),
    `must be 1 to ${TABLE_MAX.rows} rows, each a list of ${TABLE_MAX.minCols} to ${TABLE_MAX.cols} short cells of text, such as [["High Street", "9:05"], ["Station", "9:20"]]`],
  heads: [(v) => isCells(v), `must be a list of ${TABLE_MAX.minCols} to ${TABLE_MAX.cols} short headings, one for each column, such as ["Stop", "Time"]`],
  ways: [(v) => Array.isArray(v) && [1, 2].includes(v.length) && v.every((way) => way !== null && typeof way === 'object' && Object.hasOwn(GOES, way.go) && (way.label === undefined || isText(way.label)) && (way.on === undefined || isText(way.on)) && Object.keys(way).every((k) => ['go', 'label', 'on'].includes(k))),
    `must be one or two { go, label, on }, such as [{ "go": "bounce", "label": "At home" }, { "go": "zigzag", "label": "On the train", "on": "train" }], where go is ${Object.keys(GOES).join(' or ')}`],
  waves: [(v) => Array.isArray(v) && v.length >= 1 && v.length <= WAVES_MAX && v.every((n) => typeof n === 'number' && Number.isFinite(n) && n !== 0 && Math.abs(n) <= 120), `must be a list of 1 to ${WAVES_MAX} numbers, each how many times that wave goes up and down, such as [4, 5]; one below nought is upside down`],
  wholes: [(v) => Array.isArray(v) && v.length >= 1 && v.length <= 20 && v.every((n) => Number.isInteger(n) && n >= 0 && n <= 999), 'must be a list of whole numbers, such as [5, 7, 11]'],
  tosses: [(v) => Array.isArray(v) && (v.length === 1 || v.length === 2) && v.every((s) => typeof s === 'string' && s.length <= TOSSES_MAX && /^[ud]+$/.test(s)), `must be a list of 1 or 2 runs of u (up, blue) and d (down, red), ${TOSSES_MAX} letters each at most, such as ["udduud"]`],
  tones: [(v) => Array.isArray(v) && v.every((c) => typeof c === 'string'), 'must be a list of colours, such as ["#13203a", "#ffcc4d"]'],
  moments: [(v) => Array.isArray(v) && v.length >= 1 && v.every((m) => typeof m === 'string'), `must be a list of 1 to ${DRAWN.moments} moments, each the cells that change in it, as text`],
  marks: [(v) => Array.isArray(v), 'must be a list of { text, x, y }'],
  whole: [(v) => Number.isInteger(v) && v >= 0 && v <= 999, 'must be a whole number'],
  objects: [(v) => Array.isArray(v), 'must be a list'],   // how many is the picture's own check, which says why
  colours: [(v) => v !== null && typeof v === 'object' && !Array.isArray(v) &&
    Object.entries(v).every(([k, c]) => [...k].length === 1 && k !== '.' && k !== ' ' && typeof c === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c)),
    'must be letters and the colours they stand for, such as { "h": "#6b3e2e" }']
};

/**
 * Everything wrong with a scene's `picture`, as a list of messages (empty when it is fine).
 * `imageNames` are the reel's images, and `drawn` its own drawings by name (a stage may use them, and so may a row of icons or a compare).
 */
function pictureProblems(picture, imageNames = [], drawn = {}) {
  const types = Object.keys(PICTURES);
  if (!picture || typeof picture !== 'object' || Array.isArray(picture)) return [`picture must be an object such as { type: 'title', text: 'Hello' }`];
  const spec = PICTURES[picture.type];
  if (!spec) return [`picture.type must be one of: ${types.join(', ')}`];
  const problems = [];
  const fields = Object.keys(spec.fields);
  for (const key of Object.keys(picture)) {
    if (key !== 'type' && !fields.includes(key)) problems.push(`picture: a ${picture.type} picture takes ${fields.join(', ')}, not ${key}`);
  }
  for (const [key, want] of Object.entries(spec.fields)) {
    const optional = want.endsWith('?'), kind = want.replace('?', ''), value = picture[key];
    if (value === undefined) { if (!optional) problems.push(`picture.${key} is needed for a ${picture.type} picture`); continue; }
    if (kind === 'image') {
      if (!imageNames.includes(value)) problems.push(`picture.${key} must name one of the reel's images${imageNames.length ? ` (${imageNames.join(', ')})` : ', and this reel has none'}`);
      continue;
    }
    const [ok, says] = KINDS[kind];
    if (!ok(value, drawn)) problems.push(`picture.${key} ${says}`);
  }
  if (spec.check && !problems.length) problems.push(...spec.check(picture, drawn));
  return problems;
}

/** Draws ready-made picture `spec` at time `t` with pixel kit `px`; `drawn` is the reel's own drawings by name. */
function drawPicture(spec, t, px, drawn = {}) {
  const kind = PICTURES[spec?.type];
  if (!kind) throw new Error(`there is no ready-made picture called "${spec?.type}"`);
  kind.draw(t, px, spec, drawn);
}

const BARS = [CREAM, GOLD, TEAL, '#3fa34d', '#8e5bd6', '#d63a3a', BLUE];

/** The player's test card, shown when a reel will not load: colour bars, a rolling band of static and NO SIGNAL. */
function noSignal(t, px) {
  const { W, H } = px, bw = W / BARS.length, frame = Math.floor(t * 12);
  BARS.forEach((c, i) => {
    const x = Math.round(i * bw), w = Math.round((i + 1) * bw) - x;
    px.rect(c, x, 0, w, 122);
    px.rect(i % 2 ? NIGHT : BARS[BARS.length - 1 - i], x, 122, w, 14);
  });
  px.rect(NIGHT, 0, 136, W, H - 136);
  for (let i = 0; i < 4; i++) px.rect(['#05080f', NAVY, '#1a2b47', MUTED][i], 24 + i * 22, 146, 22, 24);
  const band = Math.round((t * 40) % (H + 16)) - 16;
  px.dither(LIGHT, 0, band, W, 16, 0.25);
  for (let i = 0; i < 160; i++) {
    const x = Math.floor(px.rand(frame * 997 + i) * W), y = Math.floor(px.rand(frame * 991 + i + 0.5) * H);
    px.rect(i % 3 ? LIGHT : INK, x, y, 1 + (i % 2), 1);
  }
  px.sign('NO SIGNAL', W / 2, 44, 24, NIGHT, GOLD);
  px.sign('Have you tried turning it off and on again?', W / 2, 82, 12, NIGHT, CREAM);
}

return { titleFoot, highlight, PERSON_ICONS, SKINS, HAIRS, personLook, TABLE_MAX, samePeople, stageLook, PICTURES, ICON_NAMES, SPRITE_MAX, pictureProblems, drawPicture, noSignal };
})();

__m['figures.js'] = (() => {
// How a figure is said aloud. "3,215" is five letters on the page and forty in the voice, so a line that is timed by its
// letters (said.js) had every picture after a figure come in early. Pure: no clock.

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen',
  'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const BIG = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']];

const underHundred = (n) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${ONES[n % 10]}` : ''}`);

/** A whole number in words, as it is said in Britain: 3215 is "three thousand two hundred and fifteen". */
function inWords(n) {
  if (n < 100) return underHundred(n);
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${underHundred(n % 100)}` : ''}`;
  const [size, name] = BIG.find(([least]) => n >= least), rest = n % size;
  return `${inWords(Math.floor(n / size))} ${name}${rest ? `${rest < 100 ? ' and' : ''} ${inWords(rest)}` : ''}`;
}

/** A year in words: 1961 is "nineteen sixty-one", 2005 "two thousand and five" and 2027 "twenty twenty-seven". */
function yearInWords(n) {
  const [first, last] = [Math.floor(n / 100), n % 100];
  if (first === 20 && last < 10) return inWords(n);
  return `${underHundred(first)} ${last === 0 ? 'hundred' : last < 10 ? `oh ${ONES[last]}` : underHundred(last)}`;
}

/** Digits said one by one, as those of a phone number are: 0 is "oh". */
const digitByDigit = (digits) => [...digits].map((d) => (d === '0' ? 'oh' : ONES[d])).join(' ');

/** `figures` as they are said: "3,215", "1961", "8.45", "0800" or "7". What is too long to be a number is said digit by digit. */
function figuresSaid(figures) {
  const [whole, ...parts] = figures.replace(/,/g, '').split(/[.:]/);
  if (whole.length > 15 || (whole.length > 1 && whole.startsWith('0'))) return [whole, ...parts].map(digitByDigit).join(' ');
  const n = Number(whole), start = /^1[1-9]\d\d$|^20\d\d$/.test(figures) ? yearInWords(n) : inWords(n);
  return [start, ...parts.map((part) => (part.length === 2 && !part.startsWith('0') ? underHundred(Number(part)) : digitByDigit(part)))].join(' ');
}

return { inWords, figuresSaid };
})();

__m['timing.js'] = (() => {
// How long things take. Pure functions, shared by the player and the tests.

/** Pause after a scene's narration ends, before the next scene starts. */
const GAP_MS = 1200;

/** Speaking rate used to guess how long a line takes when no recording exists. */
const WORDS_PER_SECOND = 2.5;

/** No scene is shorter than this, even one with very few words. */
const MIN_SCENE_MS = 4000;

/** Counts the words in a line of narration. */
function countWords(text) {
  const trimmed = String(text ?? '').trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/** A guess at how long `text` takes to say aloud, in milliseconds. */
function estimateSpeechMs(text) {
  return Math.max(MIN_SCENE_MS, Math.round((countWords(text) / WORDS_PER_SECOND) * 1000));
}

/**
 * How long a scene's narration lasts: the recorded clip's length when there is one,
 * otherwise a guess from the number of words. Never shorter than MIN_SCENE_MS.
 */
function narrationMs(scene, clip) {
  if (clip && Number.isFinite(clip.seconds) && clip.seconds > 0) {
    return Math.max(MIN_SCENE_MS, Math.round(clip.seconds * 1000));
  }
  return estimateSpeechMs(scene.say);
}

/**
 * The longest we wait for the browser's own voice to say it has finished. Some browsers
 * never fire the end event, so the player moves on after this rather than stalling.
 */
function speechWatchdogMs(text) {
  return estimateSpeechMs(text) * 2 + 5000;
}

/**
 * Lays the scenes end to end: where each one starts on the reel's clock and how long it
 * lasts, its narration plus the pause after it. `durations` are narration lengths in ms.
 * Returns { starts, spans, total }, all in milliseconds.
 */
function timeline(durations, gapMs = GAP_MS) {
  const starts = [], spans = [];
  let at = 0;
  for (const d of durations) {
    starts.push(at);
    const span = Math.max(0, Number(d) || 0) + gapMs;
    spans.push(span);
    at += span;
  }
  return { starts, spans, total: at };
}

/** Which scene is playing `ms` into the reel, and how far into it: { index, offset }. */
function locate(line, ms) {
  const { starts, total } = line;
  if (!starts.length) return { index: 0, offset: 0 };
  const at = Math.max(0, Math.min(total, Number(ms) || 0));
  let index = starts.length - 1;
  while (index > 0 && starts[index] > at) index--;
  return { index, offset: at - starts[index] };
}

/** A time for people: 83000 becomes "1:23". */
function clockTime(ms) {
  const s = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Typewriter captions finish typing at this share of the narration, so the words lead the voice. */
const TYPE_SHARE = 0.7;

/** ...but never type slower than this many characters a second. */
const TYPE_MIN_CPS = 12;

/** How many characters of `text` a typewriter caption shows `elapsedMs` into narration lasting `narrationMs`. */
function typedLength(text, elapsedMs, narrationMs) {
  const len = String(text ?? '').length;
  if (!len) return 0;
  const typingMs = Math.min(narrationMs * TYPE_SHARE, (len / TYPE_MIN_CPS) * 1000);
  if (!(typingMs > 0)) return len;
  return Math.max(0, Math.min(len, Math.ceil((len * elapsedMs) / typingMs)));
}

return { GAP_MS, WORDS_PER_SECOND, MIN_SCENE_MS, countWords, estimateSpeechMs, narrationMs, speechWatchdogMs, timeline, locate, clockTime, TYPE_SHARE, TYPE_MIN_CPS, typedLength };
})();

__m['said.js'] = (() => {
// Where in a line of narration each word is said, worked out from the words themselves: the service times a reel's
// pictures by it (service/pacing.mjs), and the player knows by it when the voice names a thing on a stage. Pure: no clock.
const { figuresSaid } = __m['figures.js'];
const { isSomeone } = __m['stage.js'];
const { GAP_MS, MIN_SCENE_MS } = __m['timing.js'];

/** The silence at the start of a recording, and at its end. */
const CLIP_LEAD = 0.12, CLIP_TAIL = 0.3;
/** An item lands this long before its word is said: the eye is there when the ear arrives. */
const LEAD = 0.25;

/** Words too common to tell where in a line a label is spoken. */
const SMALL_WORDS = new Set(('a an and are as at be but by can do for from get go has have how if in into is it its just no not of ' +
  'off on one or our out so than that the their them then there they this to too up was we what when who will with you your').split(' '));

const NUMBER_WORDS = { 0: 'zero', 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten',
  11: 'eleven', 12: 'twelve', 13: 'thirteen', 14: 'fourteen', 15: 'fifteen', 16: 'sixteen', 17: 'seventeen', 18: 'eighteen', 19: 'nineteen',
  20: 'twenty', 30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety' };

/**
 * A number as it is compared: the word it starts with when it is said (30 is "thirty", 75
 * "seventy", 142 "one"), or its digits for one too big to guess, which find the same digits in a line.
 */
function numberWord(digits) {
  const n = Number(digits);
  if (n >= 1000) return digits;   // "two thousand", or "twenty twenty-six": it depends what it is
  return NUMBER_WORDS[n >= 100 ? Math.floor(n / 100) : n > 20 ? n - (n % 10) : n];
}

/**
 * A word as it is compared: lower case, and without the endings that differ between a label
 * and speech; and a number, "1,863" or "30th", as numberWord has it, so "30" finds "thirty".
 */
function plain(word) {
  const number = /^\d[\d,]*/.exec(word);
  if (number) return numberWord(number[0].replace(/,/g, ''));
  const w = word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w;
}

/** The words of a label that tell where in a line it is said: its numbers as they are spoken, and its words that are not small ones. */
function tellingWords(label) {
  const words = String(label).split(/\s+/).map((word) => {
    const number = /^\D*(\d[\d,]*)/.exec(word);
    if (number) return numberWord(number[1].replace(/,/g, ''));
    const w = plain(word);
    return w.length > 2 && !SMALL_WORDS.has(w) ? w : null;
  });
  return [...new Set(words.filter(Boolean))];
}

/**
 * The words of a line of narration as they are written, each with the share of the line (0 to 1) said before it.
 * A letter takes one beat, the gap between words a little, and a comma or a full stop a
 * pause, which is close to how a steady narrator spends the time. A figure takes the beats of the words it is said in, and
 * the point in "8.45" is no full stop: counted as five letters, "3,215" had every picture after it in early (24 Dec 2026).
 * `beats` is what the word itself takes, and `pause` what is rested after it.
 */
function wordsOf(say) {
  const words = [];
  let beats = 0;
  // letters of any alphabet: a word with an accent in it is one word, and so is a number with commas in it
  for (const { index, 1: sign, 2: word, 3: after } of String(say ?? '').matchAll(/([£$€]?)((?:\p{N}{1,3}(?:,\p{N}{3})+(?!\p{N})|\d+)(?:[.:]\d+)*[\p{L}\p{N}]*|[\p{L}\p{N}'’]+)([^\p{L}\p{N}'’£$€]*)/gu)) {
    const own = word.replace(/^\d[\d,.:]*/, figuresSaid).length + (sign ? ' pounds'.length : 0) + (after.startsWith('%') ? ' per cent'.length : 0) + 0.6;
    const pause = /[.!?]/.test(after) ? 7 : /[,;:]|\s-\s/.test(after) ? 3.5 : 0;
    words.push({ word, at: beats, from: index, beats: own, pause });
    beats += own + pause;
  }
  return words.map((w) => ({ ...w, at: beats ? w.at / beats : 0 }));
}

/**
 * When each word of `say` (wordsOf) is said in its recording, in seconds, from `marks`, the times its narrator gave with it: a list
 * of { start, end, start_time, end_time }, in letters and thousandths. A mark that holds several words, "0800 111 999", is
 * shared out by its letters. Null where they do not cover the line, so that nothing is timed by half of them.
 */
function wordTimes(say, marks) {
  const sound = (Array.isArray(marks) ? marks : []).filter((m) => [m?.start, m?.end, m?.start_time, m?.end_time].every(Number.isFinite) && m.end > m.start && m.end_time >= m.start_time);
  const times = wordsOf(say).map(({ from }) => {
    const mark = sound.find((m) => m.start <= from && from < m.end);
    return mark ? Math.round(mark.start_time + ((from - mark.start) / (mark.end - mark.start)) * (mark.end_time - mark.start_time)) / 1000 : null;
  });
  return times.length && times.every((t, i) => t !== null && t >= (times[i - 1] ?? 0)) ? times.map((t) => Math.round(t * 100) / 100) : null;
}

/** The words of a line of narration as they are compared (plain), each with the share of the line said before it. */
const spokenWords = (say) => wordsOf(say).map(({ word, at }) => ({ word: plain(word), at }));

/**
 * Which word of a line each label is said at (its place in wordsOf), or null for one the
 * narrator never names: where as many of its telling words together as can be found are
 * said, and where that leaves a choice, the earliest. A picture's items are said in the order
 * they arrive, so their places run forwards through the line. A stage's moves (`inOrder`
 * false) are each where their own words are, and the order they are listed in only settles
 * a choice between places as good as each other. A cue that stands in the line word for word is said there and nowhere else.
 */
function placesSaid(labels, say, inOrder) {
  const words = spokenWords(say);
  // a word that several labels share ("Red numbers", "Black numbers") tells less about where each one is said
  const wanted = labels.map(tellingWords), shared = new Map();
  for (const word of wanted.flat()) shared.set(word, (shared.get(word) ?? 0) + 1);
  // for each label, every place it could be: [index of the word, how much of the label is said there]
  const places = wanted.map((mine, n) => {
    const found = [], whole = inOrder ? [] : spokenWords(labels[n]).map(({ word }) => word);
    // a move's cue is words of the line itself, so it is where they stand together, small ones and all: "in one go" was found nowhere
    // for being small words, and "get into your property" a second and a half late, on "property" (24 Dec 2026)
    if (whole.length) words.forEach((_, i) => { if (whole.every((word, k) => words[i + k]?.word === word)) found.push([i, 1]); });
    if (found.length) return found;
    words.forEach(({ word }, i) => {
      if (!mine.includes(word)) return;
      const near = new Set(words.slice(i, i + mine.length + 2).map((w) => w.word));
      found.push([i, mine.filter((w) => near.has(w)).reduce((sum, w) => sum + 1 / shared.get(w), 0)]);
    });
    return found;
  });
  // the best way through: each state is the last word used, with its score, how many labels are
  // placed at or before the one before them, how early it is, and the places chosen
  const better = (a, b) => (a.score !== b.score ? a.score > b.score : a.back !== b.back ? a.back < b.back : a.early < b.early);
  let ways = [{ last: -1, score: 0, back: 0, early: 0, picks: [] }];
  for (const found of places) {
    const next = new Map();
    const keep = (way) => {
      const held = next.get(way.last);
      if (!held || better(way, held)) next.set(way.last, way);
    };
    for (const way of ways) {
      keep({ ...way, picks: [...way.picks, null] });
      for (const [i, weight] of found) {
        if (inOrder && i <= way.last) continue;
        keep({ last: i, score: way.score + weight, back: way.back + (i > way.last ? 0 : 1), early: way.early + i, picks: [...way.picks, i] });
      }
    }
    ways = [...next.values()];
  }
  const best = ways.reduce((a, b) => (better(b, a) ? b : a));
  return best.picks;
}

/** Where in a line each label is said (placesSaid), as the share of it (0 to 1) said before. */
const sharesSaid = (labels, say, inOrder) => { const words = wordsOf(say); return placesSaid(labels, say, inOrder).map((i) => (i === null ? null : words[i].at)); };

/**
 * When each label is said (placesSaid), in seconds into a line lasting `seconds`, or null for one the narrator never names: to the
 * hundredth where the recording came with when each word is said (`said`, wordTimes), and worked out from the words where not.
 */
function spokenAt(labels, say, seconds, { inOrder = true, said = null } = {}) {
  const words = wordsOf(say), speech = Math.max(0, seconds - CLIP_LEAD - CLIP_TAIL), known = said?.length === words.length;
  return placesSaid(labels, say, inOrder).map((i) => (i === null ? null : known ? said[i] : CLIP_LEAD + words[i].at * speech));
}

/** Whether `one` is the same word as `other`, or that and one more of them: a house and houses, a firefly and fireflies. */
const manyOf = (one, other) => [`${one}s`, `${one}es`, one.replace(/y$/, 'ies')].includes(other);
const sameWord = (a, b) => plain(a) === plain(b) || manyOf(a, b) || manyOf(b, a);
/** The words that name a thing called `name`, as they are written: not the small ones, nor what is too short to tell. */
const namesIn = (name) => (String(name ?? '').toLowerCase().match(/[\p{L}\p{N}'’]+/gu) ?? []).filter((w) => w.length > 2 && !SMALL_WORDS.has(w));

/** How long a steady narrator takes over a letter, in seconds, for a line none of whose moves tells how fast it is read. */
const LETTER = 0.062;
/** The share of a line a move's cue must come after to tell how fast the line is read. */
const TELLS = 0.15;

/** How many seconds the words of `say` take, read over picture `p`: how fast they are read is taken from a stage's moves, each of which starts as its cue is said. */
function speechOf(p, say) {
  const moves = p?.type === 'stage' ? p.moves : [], cues = sharesSaid(moves.map((m) => m.cue ?? ''), say, false);
  const speeches = moves.map((m, i) => (cues[i] >= TELLS && m.at > 0 ? (m.at + LEAD - CLIP_LEAD) / cues[i] : null)).filter((s) => s !== null).sort((a, b) => a - b);
  return speeches[speeches.length >> 1] ?? say.length * LETTER;
}

/** About how many seconds a scene is seen for, until the next one: its line `say` read over picture `p`, and the pause after it. */
const seenFor = (p, say) => Math.max(MIN_SCENE_MS / 1000, CLIP_LEAD + speechOf(p, say) + CLIP_TAIL) + GAP_MS / 1000;

/**
 * Stage `p` with when the voice names each thing on it while it says `say`: [{ id, at }], in seconds, a moment before the word
 * as a move is. By its label or what it is; somebody by their label alone; and by what a move turns it into. A word that two
 * things on the stage share names neither ("outer pane", "inner pane").
 */
function withNames(p, say) {
  if (p?.type !== 'stage' || !say) return p;
  const names = p.things.map((th) => [th.label, isSomeone(th) ? null : th.is, ...p.moves.filter((m) => m.do === 'change' && m.who === th.id).map((m) => m.what)].flatMap(namesIn));
  const speech = speechOf(p, say);
  const named = wordsOf(say).flatMap(({ word, at }) => {
    const whose = p.things.filter((_, i) => names[i].some((name) => sameWord(name, word.toLowerCase())));
    return whose.length === 1 ? [{ id: whose[0].id, at: Math.max(0, CLIP_LEAD + at * speech - LEAD) }] : [];
  });
  return named.length ? { ...p, named } : p;
}

return { LEAD, wordsOf, wordTimes, spokenWords, spokenAt, seenFor, withNames };
})();

__m['transitions.js'] = (() => {
// Transitions: how one picture gives way to the next. Pure geometry on the grid of
// logical pixels, so the tests can check any frame without a canvas. px.transition() in
// kit.js does the drawing, both for the player between scenes and for a scene that wants
// one inside its own picture.

/** Every transition, by name. 'cut', the default, switches at once. */
const TRANSITIONS = ['cut', 'fade', 'dissolve', 'wipe', 'slide', 'blinds', 'iris', 'flash', 'star'];

const LENGTH_MS = { cut: 0, fade: 900, dissolve: 800, wipe: 700, slide: 700, blinds: 700, iris: 1100, flash: 500, star: 1000 };

/** How long a transition takes, in ms. */
function transitionMs(kind) {
  return LENGTH_MS[kind] ?? 0;
}

const clamp01 = (k) => Math.max(0, Math.min(1, k));
const easeIn = (k) => k * k * k;
const easeOut = (k) => 1 - (1 - k) ** 3;
const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
// a fixed scatter in [0, 1) for each block, the same on every frame
const scatter = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };

/**
 * Frame `p` (0 to 1) of a transition inside `box` ({ x, y, w, h }). Returns:
 *   newAt  [dx, dy]  where to draw the incoming picture (clipped to the box)
 *   oldAt  [dx, dy]  where to draw the outgoing picture
 *   old    [[x, y, w, h], ...]  where the outgoing picture shows, over the incoming one
 *   cover  null, { colour, rects } painted solid, or { colour, level }: an ordered dither
 *          over the whole box, from 0 (none) to 1 (solid)
 */
function transitionFrame(kind, p, box) {
  p = clamp01(p);
  const { x, y, w, h } = box;
  const frame = { newAt: [0, 0], oldAt: [0, 0], old: [], cover: null };
  const whole = [[x, y, w, h]];
  switch (kind) {
    case 'fade':     // dithers down to black, then back up into the new picture
    case 'flash': {  // the same, through a white flash
      if (p < 0.5) frame.old = whole;
      frame.cover = { colour: kind === 'fade' ? '#000000' : '#fdf6e3', level: p < 0.5 ? p * 2 : (1 - p) * 2 };
      break;
    }
    case 'dissolve': {   // the old picture crumbles away in blocks
      const s = Math.max(4, Math.round(w / 40));
      for (let j = 0; j * s < h; j++) {
        for (let i = 0; i * s < w; i++) {
          if (scatter(i, j) >= p) frame.old.push([x + i * s, y + j * s, Math.min(s, w - i * s), Math.min(s, h - j * s)]);
        }
      }
      break;
    }
    case 'wipe': {   // left to right, behind a zigzag edge
      const band = Math.max(3, Math.round(h / 30));
      const edge = x - 2 * band + easeInOut(p) * (w + 2 * band);
      for (let j = 0; j * band < h; j++) {
        const tooth = j % 4 < 2 ? j % 4 : 4 - (j % 4);   // 0, 1, 2, 1, 0, ...
        const from = Math.max(x, Math.round(edge + tooth * band));
        if (from < x + w) frame.old.push([from, y + j * band, x + w - from, Math.min(band, h - j * band)]);
      }
      break;
    }
    case 'slide': {   // the new picture pushes the old one off to the left
      const shift = Math.round(easeInOut(p) * w);
      frame.newAt = [w - shift, 0];
      frame.oldAt = [-shift, 0];
      if (shift < w) frame.old = [[x, y, w - shift, h]];
      break;
    }
    case 'blinds': {   // slats close over the old picture
      const s = Math.max(4, Math.round(h / 12));
      const left = Math.round(s * (1 - easeInOut(p)));
      if (left > 0) for (let j = 0; j * s < h; j++) frame.old.push([x, y + j * s, w, Math.min(left, h - j * s)]);
      break;
    }
    case 'iris': {   // a closing circle, like the end of an old cartoon, then opening on the new picture
      const R = Math.hypot(w, h) / 2 + 1;
      let r = 0;
      if (p < 0.45) { frame.old = whole; r = R * (1 - easeIn(p / 0.45)); }
      else if (p > 0.55) r = R * easeOut((p - 0.55) / 0.45);
      frame.cover = { colour: '#000000', rects: outside(box, (row) => circleSpan(x + w / 2, y + h / 2, r, row)) };
      break;
    }
    case 'star': {   // the new picture bursts out of a spinning star. You know what you did.
      const outer = (Math.hypot(w, h) / 2) * 2.5 * easeIn(p), turn = p * 2.4;
      const points = [];
      for (let k = 0; k < 10; k++) {
        const a = turn - Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? outer * 0.45 : outer;
        points.push([x + w / 2 + Math.cos(a) * r, y + h / 2 + Math.sin(a) * r]);
      }
      frame.old = outside(box, (row) => polygonSpans(points, row));
      break;
    }
    default:   // 'cut'
      break;
  }
  return frame;
}

/** Where the horizontal line through the middle of pixel row `row` crosses a circle: [[from, to]] or []. */
function circleSpan(cx, cy, r, row) {
  const dy = row + 0.5 - cy;
  if (Math.abs(dy) >= r) return [];
  const half = Math.sqrt(r * r - dy * dy);
  return [[cx - half, cx + half]];
}

/** The parts of pixel row `row` inside a polygon, as [[from, to], ...] (even-odd rule). */
function polygonSpans(points, row) {
  const yy = row + 0.5, xs = [];
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i], [x2, y2] = points[(i + 1) % points.length];
    if ((y1 <= yy) !== (y2 <= yy)) xs.push(x1 + ((yy - y1) / (y2 - y1)) * (x2 - x1));
  }
  xs.sort((a, b) => a - b);
  const spans = [];
  for (let i = 0; i + 1 < xs.length; i += 2) spans.push([xs[i], xs[i + 1]]);
  return spans;
}

/** One-pixel-high rects covering each row of `box` outside the spans `inside(row)` returns. */
function outside(box, inside) {
  const rects = [];
  const right = box.x + box.w;
  for (let row = box.y; row < box.y + box.h; row++) {
    let at = box.x;
    for (const [from, to] of inside(row)) {
      const a = Math.max(box.x, Math.min(right, Math.round(from))), b = Math.max(box.x, Math.min(right, Math.round(to)));
      if (a > at) rects.push([at, row, a - at, 1]);
      at = Math.max(at, b);
    }
    if (at < right) rects.push([at, row, right - at, 1]);
  }
  return rects;
}

return { TRANSITIONS, transitionMs, transitionFrame };
})();

__m['words.js'] = (() => {
// The player's own words, in each language a reel can be in: what its buttons say and what
// it says before Play is pressed, and (APP_WORDS) what the player in a chat says while a reel
// is being recorded. A reel's own words are written in its language by whoever made it; these
// are the few around it. Data only. English is what everything falls back to. The other
// languages were written without anyone who speaks them reading them over.

/**
 * The words of the player itself. The Sound key says what a press does: soundOff while the sound is on, soundOn while it
 * is off ("Sound: on" was read as a state by some and as a button by others, flow round of 16 Dec 2026).
 */
const WORDS = {
  english: {
    play: 'Play', pause: 'Pause', replay: 'Replay', again: 'Play again', back: 'Back', next: 'Next',
    soundOff: 'Turn sound off', soundOn: 'Turn sound on', press: 'Press Play', scene: 'Scene {n} of {of}',
    pictures: 'Pictures for: {title}', dot: 'Scene {n}: {title}', position: 'Position in the reel', where: '{at} of {total}, scene {n}: {title}',
    intro: 'Sound will start. Use Next and Back any time.',
    quiet: 'The sound is off. Turn it on to have it read aloud. Use Next and Back any time.',
    still: 'This line is still being recorded. It plays in a moment.',
    offline: 'Waiting for the internet.',
    device: "Read in this device's own voice. For our storyteller's warm recorded voice, add Pixel Reel to Claude: {link}"
  },
  french: {
    play: 'Lire', pause: 'Pause', replay: 'Revoir', again: 'Revoir', back: 'Retour', next: 'Suivant',
    soundOff: 'Couper le son', soundOn: 'Activer le son', press: 'Appuyez sur Lire', scene: 'Scène {n} sur {of}',
    pictures: 'Images pour : {title}', dot: 'Scène {n} : {title}', position: 'Position dans le reel', where: '{at} sur {total}, scène {n} : {title}',
    intro: 'Le son va démarrer. Utilisez Suivant et Retour à tout moment.',
    quiet: "Le son est coupé. Activez-le pour l'entendre à voix haute. Utilisez Suivant et Retour à tout moment.",
    still: "Cette phrase est encore en cours d'enregistrement. Elle arrive dans un instant.",
    offline: "En attente d'internet.",
    device: 'Lu avec la voix de cet appareil. Pour la voix enregistrée de notre conteur, ajoutez Pixel Reel à Claude : {link}'
  },
  german: {
    play: 'Start', pause: 'Pause', replay: 'Nochmal', again: 'Nochmal', back: 'Zurück', next: 'Weiter',
    soundOff: 'Ton ausschalten', soundOn: 'Ton einschalten', press: 'Start drücken', scene: 'Szene {n} von {of}',
    pictures: 'Bilder zu: {title}', dot: 'Szene {n}: {title}', position: 'Position im Reel', where: '{at} von {total}, Szene {n}: {title}',
    intro: 'Der Ton startet gleich. Weiter und Zurück gehen jederzeit.',
    quiet: 'Der Ton ist aus. Schalten Sie ihn ein, dann wird vorgelesen. Weiter und Zurück gehen jederzeit.',
    still: 'Dieser Satz wird noch aufgenommen. Er kommt gleich.',
    offline: 'Warte auf das Internet.',
    device: 'Mit der Stimme dieses Geräts vorgelesen. Für die aufgenommene Stimme unseres Erzählers fügen Sie Pixel Reel zu Claude hinzu: {link}'
  },
  spanish: {
    play: 'Reproducir', pause: 'Pausa', replay: 'Repetir', again: 'Repetir', back: 'Atrás', next: 'Siguiente',
    soundOff: 'Silenciar', soundOn: 'Activar sonido', press: 'Pulsa Reproducir', scene: 'Escena {n} de {of}',
    pictures: 'Imágenes de: {title}', dot: 'Escena {n}: {title}', position: 'Posición en el reel', where: '{at} de {total}, escena {n}: {title}',
    intro: 'El sonido va a empezar. Usa Siguiente y Atrás cuando quieras.',
    quiet: 'El sonido está apagado. Actívalo para oírlo en voz alta. Usa Siguiente y Atrás cuando quieras.',
    still: 'Esta frase todavía se está grabando. Llega en un momento.',
    offline: 'Esperando a internet.',
    device: 'Leído con la voz de este dispositivo. Para la voz grabada de nuestro narrador, añade Pixel Reel a Claude: {link}'
  },
  italian: {
    play: 'Riproduci', pause: 'Pausa', replay: 'Rivedi', again: 'Rivedi', back: 'Indietro', next: 'Avanti',
    soundOff: 'Disattiva audio', soundOn: 'Attiva audio', press: 'Premi Riproduci', scene: 'Scena {n} di {of}',
    pictures: 'Immagini per: {title}', dot: 'Scena {n}: {title}', position: 'Posizione nel reel', where: '{at} di {total}, scena {n}: {title}',
    intro: "L'audio sta per partire. Usa Avanti e Indietro quando vuoi.",
    quiet: "L'audio è spento. Attivalo per sentirlo ad alta voce. Usa Avanti e Indietro quando vuoi.",
    still: 'Questa frase è ancora in registrazione. Arriva tra un attimo.',
    offline: 'In attesa di internet.',
    device: 'Letto con la voce di questo dispositivo. Per la voce registrata del nostro narratore, aggiungi Pixel Reel a Claude: {link}'
  },
  portuguese: {
    play: 'Iniciar', pause: 'Pausa', replay: 'Rever', again: 'Rever', back: 'Voltar', next: 'Seguinte',
    soundOff: 'Desativar som', soundOn: 'Ativar som', press: 'Toque em Iniciar', scene: 'Cena {n} de {of}',
    pictures: 'Imagens de: {title}', dot: 'Cena {n}: {title}', position: 'Posição no reel', where: '{at} de {total}, cena {n}: {title}',
    intro: 'O som vai começar. Use Seguinte e Voltar quando quiser.',
    quiet: 'O som está desligado. Ative-o para ouvir em voz alta. Use Seguinte e Voltar quando quiser.',
    still: 'Esta frase ainda não foi gravada. Chega num instante.',
    offline: 'À espera da internet.',
    device: 'Lido com a voz deste aparelho. Para a voz gravada do nosso narrador, adicione o Pixel Reel ao Claude: {link}'
  },
  dutch: {
    play: 'Afspelen', pause: 'Pauze', replay: 'Opnieuw', again: 'Opnieuw', back: 'Terug', next: 'Volgende',
    soundOff: 'Geluid uitzetten', soundOn: 'Geluid aanzetten', press: 'Druk op Afspelen', scene: 'Scène {n} van {of}',
    pictures: 'Beelden bij: {title}', dot: 'Scène {n}: {title}', position: 'Positie in de reel', where: '{at} van {total}, scène {n}: {title}',
    intro: 'Het geluid gaat beginnen. Gebruik Volgende en Terug wanneer je wilt.',
    quiet: 'Het geluid staat uit. Zet het aan om het te laten voorlezen. Gebruik Volgende en Terug wanneer je wilt.',
    still: 'Deze zin wordt nog opgenomen. Hij komt zo.',
    offline: 'Wachten op internet.',
    device: 'Voorgelezen met de stem van dit apparaat. Voor de opgenomen stem van onze verteller voegt u Pixel Reel toe aan Claude: {link}'
  }
};

/**
 * What the player in a chat says while a reel is being recorded, or cannot be shown. It says what is being done, the voice
 * added to the reel, and names nobody: "Peter has read 2 of 6 lines" named a reader nobody had met (15 Dec 2026), and a
 * storyteller reading was a real person reading their text to a fresh marker, where "Adding the voice" was the reel
 * getting its voice (16 Dec 2026), as on a reel's own page (waitingFor in site/js/reels.js).
 */
const APP_WORDS = {
  english: {
    recording: 'Adding the voice', soon: 'The reel plays here as soon as it is ready.',
    read: 'Voice: {done} of {of} lines. The reel plays here in a moment.',
    turn: 'Waiting its turn', turnWords: 'Another reel is being recorded first. Yours plays here as soon as it is ready.',
    open: 'Open it in its own page', failed: 'This reel could not be made',
    gone: 'No reel here', goneWords: 'It has been deleted.'
  },
  french: {
    recording: 'Ajout de la voix', soon: "Le reel se lance ici dès qu'il est prêt.",
    read: 'Voix : {done} lignes sur {of}. Le reel se lance ici dans un instant.',
    turn: 'En attente', turnWords: "Un autre reel est enregistré d'abord. Le vôtre se lance ici dès qu'il est prêt.",
    open: "L'ouvrir dans sa propre page", failed: "Ce reel n'a pas pu être créé",
    gone: 'Pas de reel ici', goneWords: 'Il a été supprimé.'
  },
  german: {
    recording: 'Die Stimme kommt dazu', soon: 'Das Reel spielt hier, sobald es fertig ist.',
    read: 'Stimme: {done} von {of} Zeilen. Das Reel spielt hier gleich.',
    turn: 'Wartet, bis es an der Reihe ist', turnWords: 'Zuerst wird ein anderes Reel aufgenommen. Ihres spielt hier, sobald es fertig ist.',
    open: 'Auf eigener Seite öffnen', failed: 'Dieses Reel konnte nicht erstellt werden',
    gone: 'Hier ist kein Reel', goneWords: 'Es wurde gelöscht.'
  },
  spanish: {
    recording: 'Añadiendo la voz', soon: 'El reel se reproduce aquí en cuanto esté listo.',
    read: 'Voz: {done} de {of} líneas. El reel se reproduce aquí en un momento.',
    turn: 'Esperando su turno', turnWords: 'Primero se está grabando otro reel. El tuyo se reproduce aquí en cuanto esté listo.',
    open: 'Abrirlo en su propia página', failed: 'No se pudo crear este reel',
    gone: 'Aquí no hay ningún reel', goneWords: 'Se ha borrado.'
  },
  italian: {
    recording: 'Aggiunta della voce', soon: 'Il reel parte qui appena è pronto.',
    read: 'Voce: {done} di {of} righe. Il reel parte qui tra un attimo.',
    turn: 'In attesa del suo turno', turnWords: 'Prima viene registrato un altro reel. Il tuo parte qui appena è pronto.',
    open: 'Aprilo nella sua pagina', failed: 'Non è stato possibile creare questo reel',
    gone: "Qui non c'è nessun reel", goneWords: 'È stato eliminato.'
  },
  portuguese: {
    recording: 'A juntar a voz', soon: 'O reel começa aqui assim que estiver pronto.',
    read: 'Voz: {done} de {of} linhas. O reel começa aqui num instante.',
    turn: 'À espera da sua vez', turnWords: 'Outro reel é gravado primeiro. O seu começa aqui assim que estiver pronto.',
    open: 'Abrir na sua própria página', failed: 'Não foi possível criar este reel',
    gone: 'Não há nenhum reel aqui', goneWords: 'Foi apagado.'
  },
  dutch: {
    recording: 'De stem komt erbij', soon: 'De reel speelt hier af zodra hij klaar is.',
    read: 'Stem: {done} van {of} regels. De reel speelt hier zo af.',
    turn: 'Wacht op zijn beurt', turnWords: 'Eerst wordt een andere reel opgenomen. De jouwe speelt hier af zodra hij klaar is.',
    open: 'Openen op een eigen pagina', failed: 'Deze reel kon niet worden gemaakt',
    gone: 'Hier is geen reel', goneWords: 'Hij is verwijderd.'
  }
};

/** Each language's code, as a page's lang attribute and a browser's voices name it. */
const LANG_CODES = { english: 'en', french: 'fr', german: 'de', spanish: 'es', italian: 'it', portuguese: 'pt', dutch: 'nl' };

/**
 * A language as a reel names it (spanish), from that name or its code in any case (es, es-ES,
 * Spanish): Claude writes the code as often as the name, and being sent back for it costs a
 * round for nothing. Anything else is given back as it was, for the check to turn away.
 */
function languageNamed(value) {
  if (typeof value !== 'string') return value;
  const said = value.trim().toLowerCase();
  if (Object.hasOwn(LANG_CODES, said)) return said;
  return Object.keys(LANG_CODES).find((name) => LANG_CODES[name] === said.split(/[-_]/)[0]) ?? value;
}

/** The player's words in `language` (as a reel names it: french), or in English for one it has none for. */
function wordsFor(language) {
  return WORDS[language] ?? WORDS.english;
}

/** `words` with each {name} in it replaced by that name's value. */
function filled(words, values) {
  return words.replace(/\{(\w+)\}/g, (all, name) => (name in values ? String(values[name]) : all));
}

return { WORDS, APP_WORDS, LANG_CODES, languageNamed, wordsFor, filled };
})();

__m['reel.js'] = (() => {
// Checks a reel (the object a reel.js file exports) and fills in its defaults.
// Pure: no DOM, so the same checks run in the browser, in the tools and in the tests.
const { REAL_MAX, TONES, calmPicture, drawsNobody, greyItem, moods, mourned, namesOf, nobodyIn, quiet, quietPicture, toldBy } = __m['grave.js'];
const { drawPicture, pictureProblems, samePeople } = __m['pictures.js'];
const { seenFor, withNames } = __m['said.js'];
const { arrivals, carriedOn, drawingsProblems, openingStage, stillSo } = __m['stage.js'];
const { TRANSITIONS } = __m['transitions.js'];
const { LANG_CODES, languageNamed } = __m['words.js'];

/** A reel name doubles as its folder name under reels/, so keep it URL- and file-safe. */
const REEL_NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;

class ReelError extends Error {
  constructor(problems) {
    super('This reel has problems:\n- ' + problems.join('\n- '));
    this.name = 'ReelError';
    this.problems = problems;
  }
}

/** How captions appear: all at once, or typed out as the narrator speaks. */
const CAPTION_STYLES = ['plain', 'typewriter'];

/** The languages a reel can say it is written in: the ones the player has its own words for (words.js). */
const LANGUAGES = Object.keys(LANG_CODES);

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const oneOf = (list) => list.map((v) => `'${v}'`).join(', ');

/**
 * Returns a clean copy of `raw`:
 *   { title, intro, note, transition, captions, language, images: { name: url },
 *     scenes: [{ title, caption, say, draw, transition, captions }] }
 * `raw.drawings` are drawings of the reel's own by name ({ bee: { rows, colours } }), for its
 * stages to use where the library has none: each scene's draw has them to hand.
 * `base` is put in front of relative image paths (the reel's folder, for example
 * "reels/my-reel/"). `you`, if whoever is watching has said how they look, draws the person a stage calls
 * You as them (samePeople, pictures.js). Throws a ReelError listing every problem found, not just the first.
 */
function normalizeReel(raw, { base = '', you = null, as = null } = {}) {
  const problems = [];
  if (!raw || typeof raw !== 'object') throw new ReelError(['the reel file must export an object (export default { ... })']);

  if (!isText(raw.title)) problems.push('title: give the reel a title');
  for (const key of ['intro', 'note']) {
    if (raw[key] !== undefined && typeof raw[key] !== 'string') problems.push(`${key}: must be text`);
  }
  const transition = raw.transition ?? 'cut', captions = raw.captions ?? 'plain';
  if (!TRANSITIONS.includes(transition)) problems.push(`transition: must be one of ${oneOf(TRANSITIONS)}`);
  if (!CAPTION_STYLES.includes(captions)) problems.push(`captions: must be one of ${oneOf(CAPTION_STYLES)}`);
  const language = languageNamed(raw.language);   // French, fr or fr-FR are french
  if (language !== undefined && !LANGUAGES.includes(language)) problems.push(`language: must be one of ${oneOf(LANGUAGES)}; leave it out for any other language`);
  if (raw.tone !== undefined && !TONES.includes(raw.tone)) problems.push(`tone: must be one of ${oneOf(TONES)}`);
  if (raw.real !== undefined && !(Array.isArray(raw.real) && raw.real.length <= REAL_MAX.count && raw.real.every((name) => isText(name) && name.length <= REAL_MAX.letters))) problems.push(`real: must be a list of up to ${REAL_MAX.count} names, such as ["Rosa Parks"]`);

  const images = {};
  if (raw.images !== undefined) {
    if (!raw.images || typeof raw.images !== 'object' || Array.isArray(raw.images)) {
      problems.push('images: must be an object of { name: "path/to/picture.png" }');
    } else {
      for (const [name, src] of Object.entries(raw.images)) {
        if (!isText(src)) { problems.push(`images.${name}: must be a path to a picture`); continue; }
        images[name] = /^([a-z][a-z0-9+.-]*:|\/)/i.test(src) ? src : base + src;
      }
    }
  }

  // the reel's own drawings: a stage may name only those that can be drawn
  const drawn = {};
  if (raw.drawings !== undefined) {
    const wrong = drawingsProblems(raw.drawings);
    problems.push(...wrong);
    if (!wrong.length) Object.assign(drawn, raw.drawings);
  }

  const scenes = [], shown = [];   // each scene's picture as it is drawn, once the whole reel is known to be right
  if (!Array.isArray(raw.scenes) || raw.scenes.length === 0) {
    problems.push('scenes: give the reel at least one scene');
  } else {
    raw.scenes.forEach((s, i) => {
      const where = `scene ${i + 1}`;
      if (!s || typeof s !== 'object') { problems.push(`${where}: must be an object`); return; }
      if (!isText(s.title)) problems.push(`${where}: needs a title`);
      if (!isText(s.caption)) problems.push(`${where}: needs a caption`);
      if (s.say !== undefined && !isText(s.say)) problems.push(`${where}: say must be text (or leave it out to read the caption)`);
      if (s.draw !== undefined && typeof s.draw !== 'function') problems.push(`${where}: draw must be a function draw(t, px)`);
      if (s.transition !== undefined && !TRANSITIONS.includes(s.transition)) problems.push(`${where}: transition must be one of ${oneOf(TRANSITIONS)}`);
      if (s.captions !== undefined && !CAPTION_STYLES.includes(s.captions)) problems.push(`${where}: captions must be one of ${oneOf(CAPTION_STYLES)}`);
      let draw = typeof s.draw === 'function' ? s.draw : defaultDraw;
      if (s.picture !== undefined) {
        const wrong = s.draw !== undefined ? ['give it draw or picture, not both'] : pictureProblems(s.picture, Object.keys(images), drawn);
        for (const p of wrong) problems.push(`${where}: ${p}`);
        if (!wrong.length) draw = (t, px) => drawPicture(shown[i], t, px, drawn);
      }
      scenes.push({
        title: s.title,
        caption: s.caption,
        say: isText(s.say) ? s.say.trim() : String(s.caption ?? '').trim(),
        draw,
        transition: s.transition ?? transition,
        captions: s.captions ?? captions
      });
    });
  }

  if (problems.length) throw new ReelError(problems);
  // what tells of people's deaths is told with quiet pictures, which come and go in a slow fade (grave.js); a scene drawn by hand is left as it is
  const all = as ?? moods(raw), mood = all.map((is, i) => (raw.scenes[i].draw === undefined ? is : null)), grave = mood.map((is) => is === 'grave'), whole = grave.every(Boolean);
  grave.forEach((is, i) => {
    if (!is) return;
    const q = quietPicture(raw.scenes[i], drawn, !drawsNobody(raw), whole ? null : mourned(raw, raw.scenes[i]));
    Object.assign(scenes[i], { draw: (t, px) => quiet(t, px, q), transition: 'fade', captions: 'plain' });
  });
  const opening = openingOf(raw, all), over = opening?.type === 'title' ? opening.over : null, told = toldBy(all);
  // the place the title is drawn over is a scene like any other to the one after it: whoever is in bed in it is in bed still
  const [first, ...rest] = samePeople(picturesOf(raw, mood), raw.scenes.map((s) => s.say ?? s.caption), you, namesOf(raw), all.every(Boolean));
  const pictures = arrivals([first, ...stillSo([over ?? first, ...rest]).slice(1)], over ?? undefined).map((p, i) => withNames(p, scenes[i].say));
  const ends = pictures.map((p, i) => seenFor(p, scenes[i].say));
  // and each stage told how long it is seen, which stage it follows in the same place, and whether it is cut to from there, so how close that was is seen to become how close this is (stage.js)
  for (const [i, p] of carriedOn(pictures, ends, drawn).entries()) {
    const after = p?.type === 'stage' && !p.arrives ? shown[i - 1]?.type === 'stage' ? shown[i - 1] : over : null;
    shown.push(p?.type === 'stage' ? { ...p, lasts: ends[i], ...(after ? { after, glides: scenes[i].transition === 'cut' } : {}) } : p);
  }
  if (over) scenes[0].draw = (t, px) => drawPicture(opening, t, px, drawn);
  return {
    title: raw.title.trim(),
    intro: raw.intro ?? INTRO,
    note: raw.note ?? '',
    transition,
    captions,
    images,
    scenes,
    ...(language ? { language } : {}),   // only a reel that says: the player then speaks it too
    ...(told ? { told } : {}),   // told quietly, for what comes after it (the end of its film)
    // the kind of picture it opens on, so the big Play button can keep off a title's words
    opens: opening || grave[0] ? 'title' : raw.scenes[0].picture?.type ?? (typeof raw.scenes[0].draw === 'function' ? 'drawing' : 'card')
  };
}

/** Each scene's picture as it and its people are to be drawn, by its mood (moods in grave.js), but for the grave ones, which have quiet pictures of their own: nobody real has a look by chance. */
function picturesOf(raw, mood) {
  const named = namesOf(raw), nobody = drawsNobody(raw);
  return raw.scenes.map(({ picture }, i) => {
    if (mood[i] === 'grave') return undefined;
    const p = mood[i] ? calmPicture(nobody ? nobodyIn(picture) : picture) : picture;
    if (!p || typeof p !== 'object') return p;
    if (Array.isArray(p.items) && p.items.some((item) => item?.icon)) return { ...p, items: p.items.map((item) => greyItem(item, named)) };
    return p.bad && p.good ? { ...p, bad: greyItem(p.bad, named), good: greyItem(p.good, named) } : p;
  });
}

/**
 * The title a reel (one with nothing wrong with it) opens on, with the place it is drawn over if it has one (openingStage, stage.js),
 * or null if it opens on something else. A drawn answer with a title on it (drawn.js) is `over` its own picture.
 */
function openingOf(raw, mood = moods(raw)) {
  if (mood[0] === 'grave') return null;   // it opens on a quiet picture (grave.js)
  const picture = raw.scenes[0]?.picture;
  if (picture?.type === 'drawn' && picture.title) return { ...picture, text: picture.title, over: true };
  if (picture?.type !== 'title') return null;
  // everybody in it as they are all through the reel: whoever is dressed for a job has a face from the first (samePeople)
  const seen = samePeople(picturesOf(raw, mood), raw.scenes.map((s) => s.say ?? s.caption), null, namesOf(raw), mood.every(Boolean));
  const over = openingStage(raw.scenes.map((s, i) => ({ ...s, picture: seen[i] })));
  return over ? { ...picture, over } : picture;
}

/** What a reel says before Play is pressed, unless it says its own. */
const INTRO = 'Sound will start. Use Next and Back any time.';

/** What the player says instead while the sound is off, as on a page with no recordings: it must not promise sound. */
const QUIET_INTRO = 'The sound is off. Turn it on to have it read aloud. Use Next and Back any time.';

/** A plain title card, for scenes that do not draw their own picture. */
function defaultDraw(t, px, scene) {
  px.rect('#13203a', 0, 0, px.W, px.H);
  px.sign(scene ? scene.title.toUpperCase() : '', px.W / 2, px.H / 2 - 10, 16);
}

/**
 * Turns an audio manifest (written by npm run voices) into a lookup from a
 * scene's narration text to its clip. Clips are matched by their words, not their
 * position, so reordering scenes keeps their recordings, and a scene whose words have
 * changed since the last render has no clip (the browser's own voice reads it instead).
 */
function clipLookup(manifest, base = '') {
  const byText = new Map();
  for (const c of manifest?.clips ?? []) {
    if (c && isText(c.text) && isText(c.file)) byText.set(c.text.trim(), { url: base + c.file, seconds: Number(c.seconds) || 0, ...(Array.isArray(c.said) ? { said: c.said } : {}) });
  }
  return (scene) => byText.get(scene.say) ?? null;
}

return { REEL_NAME, ReelError, CAPTION_STYLES, LANGUAGES, normalizeReel, openingOf, INTRO, QUIET_INTRO, defaultDraw, clipLookup };
})();

__m['format.js'] = (() => {
// A reel as plain data: the reel.json format. It is the reel.js format without the code, so
// a reel can be written by a tool, an AI agent or a web service and played safely, since
// nothing in it ever runs. Every picture comes from the ready-made ones (pictures.js).
// Pure: no DOM, so the same checks run in the browser, in the tools and in the tests.
const { HAIRS, ICON_NAMES, PERSON_ICONS, personLook, PICTURES, SKINS, SPRITE_MAX, TABLE_MAX } = __m['pictures.js'];
const { PALETTE } = __m['palette.js'];
const { PEOPLE, THINGS, WEARS } = __m['library.js'];
const { CAST, DRAWN_MAX, LINES, LIQUIDS, MARKS, MOVES, OWN_MAX, PLACE_SIZE, PLACES, SIZES, SPOTS, STAGE_MAX, STAINS, WEATHER } = __m['stage.js'];
const { GOES, TOSSES_MAX, WAVES_MAX } = __m['demos.js'];
const { DRAWN: ANSWER } = __m['drawn.js'];
const { REAL_MAX, TONES } = __m['grave.js'];
const { CAPTION_STYLES, LANGUAGES, normalizeReel, ReelError } = __m['reel.js'];
const { TRANSITIONS } = __m['transitions.js'];

/** The format a reel.json names in its "format" field. A new number means a change old readers cannot play. */
const REEL_FORMAT = 'pixelreel/1';

const REEL_KEYS = ['format', 'title', 'intro', 'note', 'transition', 'captions', 'language', 'tone', 'real', 'images', 'drawings', 'scenes'];
const SCENE_KEYS = ['title', 'caption', 'say', 'picture', 'transition', 'captions'];

/** What each ready-made picture shows, for people and agents choosing one. */
const PICTURE_NOTES = {
  title: 'A big title dropping in over a night sky, with a line typed underneath, over the first scene with a place of its own, or over the one whose number scene gives.',
  list: 'Items arriving one by one with a tick, or a number, every few seconds.',
  terminal: 'A terminal window. Lines starting with "$ " type out; the rest is output.',
  code: 'An editor that types out the code, with simple highlighting.',
  chat: 'Messages arriving with a typing indicator. The first sender sits on the left.',
  big: 'One big word or number on a paper card, punched in, with a line underneath: for the one number or word the reel turns on. Once in a reel is plenty.',
  image: "One of the reel's own images, named in images, slowly pushing in.",
  icons: 'One to four everyday icons dropping in one by one, each with a label underneath.',
  flow: 'One to four icons joined by arrows, arriving in turn: how one thing leads to the next.',
  compare: 'Two cards side by side: the one to avoid, with a cross, then the one to choose, with a tick.',
  table: 'A small table for things set out in rows and columns (a timetable, a bill, prices, dates): rows arrive one by one, the newest lit.',
  ways: 'Something going at one speed, leaving its track behind: straight up and down, or on a slant because what carries it (on) is moving too. Two side by side show that the longer way takes longer, with count as the times each has been up and down, and beat a thing that beats in time with it, such as a heart (beats times for each, if not once). Or away from something, and from something that chases it: both leave at one speed.',
  waves: 'Waves added to one another, one after the next: the newest above, and all of them together below, in which a pattern stands up that is in none of them alone (two notes, a beat, or [6, -6], where the second is upside down, for silence). With level, the first few stand side by side, a dot on the top of each, all on one line; with loud, one grows taller than the rest and drowns them out.',
  squeeze: 'A crowd of balls pushed through a tight place, three abreast and then one at a time, bumping the walls: a narrow pipe, a thin wire, two lanes into one. With hot, it heats up there until it glows; with back, they are pushed and pulled back, over and over, and get nowhere. label says what the tight place is.',
  tosses: 'One thing or the other, over and over: heads or tails, odd or even, a win or a loss. With from, up to 24 of them are tiles with a number on each, blue ones up and red ones down; with steps too, each stands where the last one left off, a step up or a step down, so they are seen to become the line. Without, up to 600 are a line that goes up a step or down a step for each, so it shows how far one gets ahead; two of them, with labels, set one against another, such as a real coin and something that only looks like one. With room, the part a fair coin nearly always keeps to is shaded behind each line, so one that is not chance is seen to break out of it.',
  sprite: 'Pixel art of your own from rows of palette letters, scaled up to fill the picture, with an optional label.',
  stage: 'Something happening: a place, a few things standing in it, and moves between them (a letter flies, a barrier rises, coins pile up), each as the narrator says it.',
  drawn: 'One big picture that fills the frame and changes from moment to moment as its line is read, every cell of it given. Made by a program that draws, not written by hand.'
};

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Every place in `value` that holds code (a function), as paths such as "scenes[2].draw". */
function codePaths(value, path = '', found = []) {
  if (typeof value === 'function') found.push(path);
  else if (Array.isArray(value)) value.forEach((v, i) => codePaths(v, `${path}[${i}]`, found));
  else if (isPlainObject(value)) for (const [key, v] of Object.entries(value)) codePaths(v, path ? `${path}.${key}` : key, found);
  return found;
}

/**
 * Everything that makes `raw` not a reel.json in its own right, beyond the checks every reel
 * gets: the format it names, fields it does not know, and code. Empty when it is fine.
 */
function dataProblems(raw) {
  const problems = [];
  if (raw.format === undefined) problems.push(`format: say which format this is, "format": "${REEL_FORMAT}"`);
  else if (raw.format !== REEL_FORMAT) problems.push(`format: this player reads "${REEL_FORMAT}", not ${JSON.stringify(raw.format)}`);
  for (const key of Object.keys(raw)) {
    if (!REEL_KEYS.includes(key)) problems.push(`${key}: a reel has ${REEL_KEYS.join(', ')}, not ${key}`);
  }
  if (Array.isArray(raw.scenes)) {
    raw.scenes.forEach((s, i) => {
      if (!isPlainObject(s)) return;
      for (const key of Object.keys(s)) {
        if (key === 'draw') problems.push(`scene ${i + 1}: draw is code, which a reel.json cannot hold; give the scene a picture instead`);
        else if (!SCENE_KEYS.includes(key)) problems.push(`scene ${i + 1}: a scene has ${SCENE_KEYS.join(', ')}, not ${key}`);
      }
    });
  }
  for (const path of codePaths(raw)) {
    if (!/^scenes\[\d+\]\.draw$/.test(path)) problems.push(`${path}: a reel.json holds data only, not code`);
  }
  return problems;
}

/**
 * Each compare in a reel.json (already parsed) whose two cards show the same picture, as plain sentences: "Two folders"
 * beside "One folder", one sheet of paper on both, compares nothing (programmers F9, 23 Dec 2026). Two of one person icon
 * differ where their skin or hair does. Not part of the format, so a reel made with one plays: it is for whoever writes a
 * reel or looks it over, who can still change it.
 */
function sameTwice(raw) {
  return (Array.isArray(raw?.scenes) ? raw.scenes : []).flatMap((scene, i) => {
    const { type, bad, good } = scene?.picture ?? {};
    if (type !== 'compare' || !bad?.icon || bad.icon !== good?.icon) return [];
    if (JSON.stringify(personLook(bad, 0)) !== JSON.stringify(personLook(good, 1))) return [];
    const table = JSON.stringify({ type: 'table', columns: ['Not this', 'This'], rows: [[bad.label, good.label]] });
    return [`scene ${i + 1}: both cards of the compare show the same picture (${bad.icon}), so it compares nothing. Give each card an icon that pictures its own label. Where there is no such icon, do not make another stand for it: use a stage with what each side has on it, or a table with a heading for each side in the reel's own language ("Before" and "After" only where one became the other; ${TABLE_MAX.cell} letters at most in each), such as ${table}`];
  });
}

/**
 * Checks a reel.json (already parsed) and returns it ready to play, exactly as normalizeReel
 * does for a reel.js, with whoever is watching drawn as `you` has them, and each scene told as `as` says (moods in grave.js), where that is known. Throws a ReelError listing every problem found, not just the first.
 */
function reelFromData(raw, { base = '', you = null, as = null } = {}) {
  if (!isPlainObject(raw)) {
    throw new ReelError([`a reel.json must be one object, such as { "format": "${REEL_FORMAT}", "title": "Tea", "scenes": [ ... ] }`]);
  }
  const problems = dataProblems(raw);
  // Only the fields a reel.json may have go on to the usual checks, so nothing is said twice.
  const scenes = Array.isArray(raw.scenes)
    ? raw.scenes.map((s) => (isPlainObject(s) ? Object.fromEntries(SCENE_KEYS.filter((k) => k in s).map((k) => [k, s[k]])) : s))
    : raw.scenes;
  try {
    const reel = normalizeReel({ ...raw, scenes }, { base, you, as });
    if (!problems.length) return reel;
  } catch (err) {
    if (!(err instanceof ReelError)) throw err;
    problems.push(...err.problems);
  }
  throw new ReelError(problems);
}

/** Reads the text of a reel.json and checks it. Throws a ReelError if it is not JSON or not a reel. */
function parseReelJson(text, options) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch (err) {
    throw new ReelError([`this is not valid JSON: ${err.message}`]);
  }
  return reelFromData(raw, options);
}

const TEXT = { type: 'string', pattern: '\\S' };
/** How a person icon looks; only woman, man, girl, boy and baby take them (reelFromData checks). */
const LOOK_SCHEMAS = {
  skin: { enum: Object.keys(SKINS), description: `For a ${PERSON_ICONS.join(', ')}: their skin. Leave it out when you do not know, and they get a look of their own.` },
  hair: { enum: Object.keys(HAIRS), description: `For a ${PERSON_ICONS.join(', ')}: their hair. Leave it out when you do not know.` }
};
const KIND_SCHEMAS = {
  text: TEXT,
  list: { type: 'array', minItems: 1, items: { type: 'string' } },
  messages: {
    type: 'array',
    minItems: 1,
    items: { type: 'object', additionalProperties: false, required: ['from', 'text'], properties: { from: TEXT, text: TEXT } }
  },
  number: { type: 'number', minimum: 0, description: 'Seconds.' },
  times: { type: 'array', minItems: 1, items: { type: 'number', minimum: 0 }, description: 'When each one arrives, in seconds into the scene, instead of one every so often; set from the voice when it is recorded.' },
  flag: { type: 'boolean' },
  image: { type: 'string', description: "The name of one of the reel's images." },
  item: {
    type: 'object',
    additionalProperties: false,
    required: ['icon', 'label'],
    properties: { icon: { enum: ICON_NAMES }, label: TEXT, ...LOOK_SCHEMAS }
  },
  items: {
    type: 'array',
    minItems: 1,
    maxItems: 4,
    items: { type: 'object', additionalProperties: false, required: ['icon'], properties: { icon: { enum: ICON_NAMES }, label: TEXT, ...LOOK_SCHEMAS } }
  },
  cells: {
    type: 'array',
    minItems: 1,
    maxItems: TABLE_MAX.rows,
    items: { type: 'array', minItems: TABLE_MAX.minCols, maxItems: TABLE_MAX.cols, items: { ...TEXT, maxLength: TABLE_MAX.cell } },
    description: 'The rows of the table, each a list of short cells, every row with the same number: a word or two, a time, an amount. Such as [["High Street", "9:05"], ["Station", "9:20"]].'
  },
  ways: {
    type: 'array',
    minItems: 1,
    maxItems: 2,
    items: {
      type: 'object',
      additionalProperties: false,
      required: ['go'],
      properties: {
        go: { enum: Object.keys(GOES), description: `${Object.entries(GOES).map(([name, says]) => `${name}: ${says}`).join('. ')}.` },
        label: { ...TEXT, description: 'A few words: where it is, or what it is.' },
        on: { type: 'string', description: 'What carries it along, such as a train: a thing in the library, an icon, or one of the reel\'s own drawings.' }
      }
    }
  },
  waves: { type: 'array', minItems: 1, maxItems: WAVES_MAX, items: { type: 'number', minimum: -120, maximum: 120 }, description: 'How many times each wave goes up and down across the picture, such as [4, 5]; one below nought is upside down.' },
  tosses: { type: 'array', minItems: 1, maxItems: 2, items: { type: 'string', pattern: `^[ud]{1,${TOSSES_MAX}}$` }, description: 'Each run of tosses as letters, u for up and blue, d for down and red, such as ["udduud"]. They must be the real ones, worked out, never made up to look right.' },
  tones: { type: 'array', minItems: 1, maxItems: ANSWER.colours, items: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$' }, description: 'The colours it is drawn in, each known in its moments by its place here.' },
  moments: { type: 'array', minItems: 1, maxItems: ANSWER.moments, items: { type: 'string' }, description: `The picture at each moment, evenly over its line: ${ANSWER.cols} by ${ANSWER.rows} cells for the first, and for each after it what has changed. src/drawn.js says how they are written.` },
  marks: {
    type: 'array',
    maxItems: ANSWER.labels,
    description: 'The words that name what is in it, each beside the thing it names.',
    items: {
      type: 'object',
      additionalProperties: false,
      required: ['text', 'x', 'y'],
      properties: {
        text: { ...TEXT, maxLength: ANSWER.letters },
        x: { type: 'number', minimum: 0, exclusiveMaximum: ANSWER.cols, description: 'The cell its middle is over, from the left.' },
        y: { type: 'number', minimum: 0, exclusiveMaximum: ANSWER.rows, description: 'And from the top.' },
        from: { type: 'number', minimum: 0, maximum: 1, description: 'How far through the line it comes: 0 is the start, 1 the end.' },
        to: { type: 'number', minimum: 0, maximum: 1, description: 'And how far through it goes.' }
      }
    }
  },
  whole: { type: 'integer', minimum: 0, maximum: 999 },
  wholes: { type: 'array', minItems: 1, maxItems: 20, items: { type: 'integer', minimum: 0, maximum: 999 }, description: 'The numbers of the row whose windows are lit all along, for a wave to be set against, such as [5, 7, 11].' },
  heads: {
    type: 'array',
    minItems: TABLE_MAX.minCols,
    maxItems: TABLE_MAX.cols,
    items: { ...TEXT, maxLength: TABLE_MAX.cell },
    description: 'A heading for each column, such as ["Stop", "Time"].'
  },
  rows: {
    type: 'array',
    minItems: 1,
    maxItems: SPRITE_MAX.rows,
    items: { type: 'string', maxLength: SPRITE_MAX.cols },
    description: `Rows of pixels, one letter each: ${Object.keys(PALETTE).join(' ')} from the palette, a letter of your own from colours, or "." for see-through. Every row the same length.`
  },
  colours: {
    type: 'object',
    propertyNames: { pattern: '^[^. ]$' },
    additionalProperties: { type: 'string', pattern: '^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$' },
    description: 'Letters of your own for the rows, and the colours they stand for, such as { "h": "#6b3e2e" }.'
  }
};

/** The name of one of the reel's own drawings, as a schema: what a thing may be, or a move send, besides what the player has built in. */
const DRAWN = { type: 'string', pattern: '^[a-z][a-z0-9-]{0,39}$', description: 'The name of one of the reel\'s own drawings (its "drawings").' };

/** The fields of a stage picture, as a schema: stage.js is the final word. */
const STAGE_SCHEMAS = {
  place: { anyOf: [{ enum: Object.keys(PLACES) }, DRAWN], description: `${Object.entries(PLACES).map(([name, says]) => `${name}: ${says}`).join(' ')} Or one of the reel's own drawings that is a place (${PLACE_SIZE.cols} by ${PLACE_SIZE.rows}).` },
  things: {
    type: 'array',
    minItems: 1,
    maxItems: STAGE_MAX.things,
    description: 'What stands on the stage, each in a spot of its own.',
    items: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'spot'],
      properties: {
        id: { ...TEXT, description: 'A short name of its own, for the moves to use.' },
        rows: { type: 'array', minItems: 1, maxItems: OWN_MAX.rows, items: { type: 'string', maxLength: OWN_MAX.cols }, description: `Instead of "is", for a thing the library does not have: your own drawing, rows of palette letters (as a sprite's), up to ${OWN_MAX.cols} by ${OWN_MAX.rows}, every row the same length.` },
        colours: KIND_SCHEMAS.colours,
        is: { anyOf: [{ enum: [...new Set([...CAST, ...Object.keys(PEOPLE), ...Object.keys(THINGS), ...ICON_NAMES])] }, DRAWN], description: `What it is: ${CAST.join(', ')} (the cast), a person, a thing in the library, an icon, or one of the reel's own drawings.` },
        spot: { enum: Object.keys(SPOTS), description: 'Where it stands, left to right.' },
        up: { type: 'boolean', description: 'True to have it in the air (a cloud, the sun, a plane), not on the ground.' },
        size: { enum: Object.keys(SIZES).filter((size) => size !== 'small'), description: 'medium unless said; a big thing needs the spots either side of it clear.' },
        label: { ...TEXT, description: `${STAGE_MAX.label} words at most.` },
        flip: { type: 'boolean', description: 'True to face it the other way.' },
        stain: { enum: Object.keys(STAINS), description: 'What it is stained with, from the start: a patch of it is drawn on the thing.' },
        wears: { enum: Object.keys(WEARS), description: `For a person: what they wear, which says what they do (${Object.entries(WEARS).filter(([, w]) => w).map(([name, w]) => `${name}: ${w.says}`).join('; ')}).` },
        skin: { ...LOOK_SCHEMAS.skin, description: 'For a person: their skin. Leave it out when you do not know, and they get a look of their own.' },
        hair: { ...LOOK_SCHEMAS.hair, description: 'For a person: their hair. Leave it out when you do not know.' }
      }
    }
  },
  moves: {
    type: 'array',
    minItems: 1,
    maxItems: STAGE_MAX.moves,
    description: 'What happens, in the order it happens.',
    items: {
      type: 'object',
      additionalProperties: false,
      required: ['do'],
      properties: {
        do: { enum: Object.keys(MOVES), description: Object.entries(MOVES).map(([name, m]) => `${name}: ${m.says} (takes ${m.needs.join(', ')})`).join('. ') },
        cue: { ...TEXT, description: 'The words the narrator says as it happens, so it happens then.' },
        at: { type: 'number', minimum: 0, description: 'Seconds into the scene; set from the voice when it is recorded.' },
        who: { type: 'string', description: 'The id of the thing that does it: arrives, says, walks, leaves, grows, breaks, shakes, cheers, fights, eats, changes and so on.' },
        on: { type: 'string', description: 'The id of the thing it happens on.' },
        from: { type: 'string', description: 'The id of the thing it starts from.' },
        to: { type: ['string', 'number'], description: 'The id of the thing it goes to; a spot for walk; a number for count, or 0 to 1 for meter.' },
        what: { anyOf: [{ enum: [...new Set([...Object.keys(THINGS), ...ICON_NAMES, ...Object.keys(WEATHER), ...Object.keys(LINES)])] }, DRAWN], description: `The thing that is sent, falls, rises, bursts out, is eaten or is put on another, or that a change turns its thing into: a thing in the library, an icon, or one of the reel's own drawings; or, for fall, rain, snow or confetti; for pour, ${Object.keys(LIQUIDS).join(', ')}; for eat, the id of a thing on the stage; for change, a person.` },
        wears: { enum: Object.keys(WEARS), description: 'For a change into a person: what they wear from then on, as a thing\'s "wears".' },
        label: { ...TEXT, description: `For a change: what the thing is called from then on, ${STAGE_MAX.label} words at most.` },
        count: { type: 'integer', minimum: 1, maximum: STAGE_MAX.coins, description: 'How many coins.' },
        with: { enum: MARKS, description: 'The badge.' },
        text: { ...TEXT, description: `What is said, ${STAGE_MAX.say} words at most.` },
        before: { type: 'string', description: 'Before a counted number, such as £.' },
        after: { type: 'string', description: 'After a counted number, such as " days".' },
        again: { type: 'boolean', description: 'True to do it again and again: send, shake, burst, eat or push.' }
      }
    }
  }
};

/**
 * The reel.json format as a JSON Schema (draft 2020-12), built from the ready-made pictures,
 * so it can never drift from what the player draws. Tools can hand it to an AI agent as the
 * shape to write. A few rules are beyond a schema (an image picture must name one of the
 * reel's images, a sprite's letters must be in the palette or its colours, a table's
 * rows must be as long as each other and not too wide to read, and a thing on a stage must
 * be built in or one of the reel's own drawings), so reelFromData stays the final word.
 */
function reelSchema() {
  const pictures = Object.entries(PICTURES).map(([type, { fields }]) => {
    const properties = { type: { const: type } }, required = ['type'];
    for (const [key, want] of Object.entries(fields)) {
      properties[key] = type === 'stage' ? STAGE_SCHEMAS[key] : KIND_SCHEMAS[want.replace('?', '')];
      if (!want.endsWith('?')) required.push(key);
    }
    return { title: type, description: PICTURE_NOTES[type], type: 'object', additionalProperties: false, required, properties };
  });
  // a copy of its own each time: whoever asks may change theirs (the connector does, service/mcp.mjs) without changing anyone else's
  return structuredClone({
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: 'pixelreel reel',
    description: 'A narrated pixel-art explainer: a list of scenes, each with a title, a caption, words to say and a ready-made picture.',
    type: 'object',
    additionalProperties: false,
    required: ['format', 'title', 'scenes'],
    properties: {
      format: { const: REEL_FORMAT },
      title: { ...TEXT, description: "The reel's name, shown above the player." },
      intro: { type: 'string', description: 'Shown before anyone presses Play.' },
      note: { type: 'string', description: 'Small print under the player.' },
      transition: { enum: TRANSITIONS, default: 'cut', description: 'How every scene enters, unless it says otherwise.' },
      captions: { enum: CAPTION_STYLES, default: 'plain', description: 'Captions all at once, or typed out as the narrator speaks.' },
      language: { enum: LANGUAGES, default: 'english', description: "The language the reel's words are written in. The player's own buttons and words are then in it too, and a browser reads it aloud in a voice of that language." },
      tone: {
        enum: TONES, default: 'plain',
        description: 'How it is to be told. "grave" for a genocide, slavery, a massacre, a famine, terror, a disaster or a death that people living now remember or may be grieving: still, quiet pictures only. "calm" for older deaths and wrongs, for a life with a great wrong in it that is remembered for what they did all the same, for a war or a quarrel between peoples that is still going on, and for what to do when somebody has died: its own pictures, with nothing ticked, cheered or joked in them. Leave it out for anything else.'
      },
      real: {
        type: 'array', maxItems: REAL_MAX.count, items: { type: 'string', minLength: 1, maxLength: REAL_MAX.letters },
        description: 'The labels in it that name somebody the world knows, who really lives or lived ("Rosa Parks", "King"). They are plain grey figures, unless they are given both their skin and their hair. Never anybody in somebody\'s own letter, family or work, and nobody made up: an empty list where the reel is about people like that and nobody else.'
      },
      images: {
        type: 'object',
        description: 'Pictures the scenes can show, as name: path or URL.',
        additionalProperties: { type: 'string', minLength: 1 }
      },
      drawings: {
        type: 'object',
        description: `Drawings of the reel's own, by name, for things the library does not have: a thing on a stage is one by naming it in "is", and a move sends one by naming it in "what". Draw each once here, and use it in every scene that needs it. A drawing exactly ${PLACE_SIZE.cols} by ${PLACE_SIZE.rows}, with nothing see-through, is a place instead: a stage is in it by naming it in "place" (${DRAWN_MAX.places} at most).`,
        maxProperties: DRAWN_MAX.count,
        propertyNames: { pattern: DRAWN.pattern },
        additionalProperties: {
          type: 'object',
          additionalProperties: false,
          required: ['rows'],
          properties: {
            rows: {
              anyOf: [
                { type: 'array', minItems: 1, maxItems: DRAWN_MAX.rows, items: { type: 'string', minLength: 1, maxLength: DRAWN_MAX.cols } },
                { type: 'array', minItems: PLACE_SIZE.rows, maxItems: PLACE_SIZE.rows, items: { type: 'string', minLength: PLACE_SIZE.cols, maxLength: PLACE_SIZE.cols, pattern: '^[^.]*$' } }
              ],
              description: `Rows of palette letters (as a sprite's), up to ${DRAWN_MAX.cols} by ${DRAWN_MAX.rows}, every row the same length, outlined in k; or for a place, exactly ${PLACE_SIZE.cols} by ${PLACE_SIZE.rows}, none of it see-through.`
            },
            colours: KIND_SCHEMAS.colours
          }
        }
      },
      scenes: { type: 'array', minItems: 1, items: { $ref: '#/$defs/scene' } }
    },
    $defs: {
      scene: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'caption'],
        properties: {
          title: { ...TEXT, description: 'The heading over the caption.' },
          caption: { ...TEXT, description: 'The words on screen. Short sentences read best.' },
          say: { ...TEXT, description: 'What the narrator says. Leave it out to read the caption aloud.' },
          picture: { $ref: '#/$defs/picture' },
          transition: { enum: TRANSITIONS, description: "How this scene enters, overriding the reel's." },
          captions: { enum: CAPTION_STYLES, description: "Overrides the reel's caption style." }
        }
      },
      picture: { description: 'A ready-made picture. Leave it out for a plain title card.', oneOf: pictures }
    }
  });
}

return { REEL_FORMAT, PICTURE_NOTES, sameTwice, reelFromData, parseReelJson, reelSchema };
})();

const { parseReelJson, sameTwice } = __m['format.js'];
const { clockTime, narrationMs, timeline } = __m['timing.js'];
const [input, output] = process.argv.slice(2);
if (!input) {
  console.error('Usage: node make-page.mjs reel.json [page.html]');
  process.exit(2);
}
/** Stops with plain words, not a stack trace, when a file cannot be read or written. */
const stop = (words) => { console.error(words); process.exit(1); };
let text;
try {
  text = readFileSync(input, 'utf8');
} catch (err) {
  stop(err.code === 'ENOENT' ? 'There is no file at ' + input + '. Write the reel there first, or give its path.' : 'Could not read ' + input + ': ' + err.message);
}
let reel;
try {
  reel = parseReelJson(text);
} catch (err) {
  if (!err.problems) throw err;
  stop('This reel has problems. Fix them all, then run this again:\n- ' + err.problems.join('\n- '));
}
// such a page would play, but whoever wrote the reel is here to mend it
const slips = sameTwice(JSON.parse(text));
if (slips.length) stop('This reel has problems. Fix them all, then run this again:\n- ' + slips.join('\n- '));
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const reelJson = JSON.stringify(JSON.parse(text)).replace(/</g, '\\u003c');
const template = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'template.html'), 'utf8');
const page = template
  .replace(/<title>[^<]*<\/title>/, () => '<title>' + escapeHtml(reel.title) + ' - pixelreel</title>')
  .replace('PIXELREEL_REEL_HERE', () => reelJson);
const out = output || basename(input).replace(/\.json$/i, '') + '.html';
try {
  writeFileSync(out, page);
} catch (err) {
  stop(err.code === 'ENOENT' ? 'There is no folder for ' + out + '. Make the folder first, or write the page somewhere that is there.' : 'Could not write ' + out + ': ' + err.message);
}
const length = timeline(reel.scenes.map((s) => narrationMs(s, null))).total;
console.log('Wrote ' + out + ': "' + reel.title + '", ' + reel.scenes.length + (reel.scenes.length === 1 ? ' scene' : ' scenes') + ', about ' + clockTime(length) + '.');

