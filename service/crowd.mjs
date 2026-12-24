// The crowd on the credits page (site/pages/credits.html, site/js/crowd.js): every narrator, drawn as somebody who does not exist, and says so. A press
// has them say hello in their own voice, and a bubble says whose voice that is. Eight made-up readers all asked for that (24 Dec 2026): "None of these
// people exist" stands over Peter, who learnt to talk from a real Peter.
import { personRows } from '../src/library.js';
import { stageLook } from '../src/pictures.js';
import { NARRATORS as READERS } from './reels.mjs';

/** Who each is dressed as (WEARS in src/library.js), and their skin and hair. Nobody is dressed as where their voice comes from. */
export const DRESSED = {
  imogen: ['spacesuit', 'light', 'brown'], hugh: ['banana-costume', 'light', 'brown'], benjamin: ['judge', 'deep', 'black'], beatrice: ['beekeeper', 'light', 'ginger'], edmund: ['penguin-costume', 'light', 'blonde'], wren: ['ballet', 'medium', 'black'],
  peter: ['magician', 'light', 'grey'], stuart: ['christmas-tree-costume', 'light', 'brown'], anna: ['postie', 'medium', 'brown'], vera: ['park-ranger', 'light', 'grey'], charles: ['wizard', 'deep', 'black'], paul: ['ice-cream-costume', 'light', 'ginger'],
  harper: ['welder', 'deep', 'black'], dominic: ['hot-dog-costume', 'medium', 'black'], lexi: ['sheriff', 'light', 'blonde'], wyatt: ['unicorn-costume', 'light', 'brown'], claudette: ['boxer', 'deep', 'grey'],
  catriona: ['pirate', 'light', 'ginger'], hamish: ['avocado-costume', 'light', 'ginger'], senga: ['detective', 'light', 'brown'], linda: ['racing-suit', 'light', 'blonde'], kim: ['dinosaur-costume', 'medium', 'black'],
  mihika: ['firefighter', 'medium', 'black'], rohit: ['snooker-player', 'medium', 'black'], elijah: ['sunflower-costume', 'deep', 'black'], isabelle: ['blacksmith', 'light', 'brown'], augustin: ['bee-costume', 'light', 'black'],
  katharina: ['rock-star', 'light', 'blonde'], benedikt: ['pizza-costume', 'light', 'brown'], ines: ['lumberjack', 'medium', 'black'], unai: ['mermaid', 'light', 'black'], gabi: ['referee', 'medium', 'brown'], fidel: ['snowman-costume', 'medium', 'black'],
  rosanna: ['explorer', 'light', 'black'], salvatore: ['lobster-costume', 'light', 'brown'], leticia: ['superhero', 'deep', 'black'], thiago: ['graduate', 'medium', 'black'], madalena: ['crossing-patrol', 'medium', 'brown'], gaspar: ['cactus-costume', 'light', 'brown'],
  merel: ['town-crier', 'light', 'blonde'], wout: ['tiger-costume', 'light', 'brown'], iga: ['armour', 'light', 'blonde'], kajetan: ['cupcake-costume', 'light', 'blonde'], ebba: ['chef', 'light', 'blonde'], arvid: ['toadstool-costume', 'light', 'ginger'],
  vasilisa: ['skeleton', 'light', 'brown'], vladimir: ['bunny-costume', 'light', 'grey'], aseel: ['doctor-coat', 'medium', 'black'], ismail: ['popcorn-costume', 'medium', 'black'], zeynep: ['conductor', 'medium', 'brown'], mustafa: ['cone-costume', 'medium', 'black'],
  tsumugi: ['viking', 'light', 'black'], saku: ['fried-egg-costume', 'light', 'black'], yunseul: ['dj', 'light', 'black'], doyun: ['tree-costume', 'light', 'black'], thoa: ['chimney-sweep', 'medium', 'black'], trinh: ['shark-costume', 'medium', 'black'],
  mayumi: ['clown', 'medium', 'black'], bayani: ['owl-costume', 'medium', 'black']
};

/** Whose voice it is, by where it comes from (`from` in NARRATORS, site.mjs) and, for a recording somebody gave away, who they are. */
const WHOSE = {
  speechify: () => 'A computer voice, made by Speechify.',
  'voice-zero': (name) => `A computer voice. It learnt to talk from ${{ peter: 'Peter Yearsley', stuart: 'Stuart Bell' }[name]}, who is real.`,
  vctk: () => 'A computer voice. It learnt to talk from somebody real, in Edinburgh. We are not told who.'
};

let drawn = null;
/** One of them, drawn, each at the same size, and kept once drawn: they are the same on every page. */
function drawnAll(narrators, svg) {
  drawn ??= Object.fromEntries(Object.entries(DRESSED).map(([name, [wears, skin, hair]]) => {
    const { who } = narrators[name];
    return [name, svg(personRows(who, wears), { colours: stageLook({ is: who, wears, skin, hair }), scale: 3 })];
  }));
  return drawn;
}

/**
 * Everybody, mixed up, as a key each, and a place for whoever is looking. `narrators` are all of them (NARRATORS in site.mjs), `offered` those a
 * reel can be read by here, who can be asked to, and `svg` draws one (spriteSvg). One key is a stop for Tab, and the arrows go round the rest.
 */
export function crowdHtml(narrators, offered, svg) {
  const names = Object.keys(DRESSED), pictures = drawnAll(narrators, svg);
  const mixed = names.map((name, i) => [(i * 23) % names.length, name]).sort(([a], [b]) => a - b).map(([, name]) => name);
  return `${mixed.map((name, i) => {
    const { manner, hello, from } = narrators[name], called = name[0].toUpperCase() + name.slice(1), kind = [READERS[name]?.accent ?? 'British', manner].filter(Boolean).join(', ');
    return `<li><button class="nobody" type="button" data-hello="${hello}" data-who="${called}" data-kind="${kind}" data-whose="${WHOSE[from](name)}"${offered.includes(name) ? ` data-reads="${name}"` : ''} aria-label="${called}. ${kind}. ${WHOSE[from](name)}"${i ? ' tabindex="-1"' : ''}>${pictures[name]}</button></li>`;
  }).join('')}<li><button class="nobody is-you" type="button" data-who="You" aria-label="You. The only one here who exists." tabindex="-1"><span>You</span></button></li>`;
}
