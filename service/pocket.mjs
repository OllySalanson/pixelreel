// The home screen drawn on the app page (/app): the apps everybody has, what each one sends you, and a gap among them where
// Pixel Reel would go (24 Dec 2026). site/js/pocket.js has them send it, one after another; the colour behind each is its place's
// in site/css/pocket.css.
import { SPRITES } from '../site/js/sprites.js';
import { readShelf } from './shelf.mjs';

/** Each app: the bank's picture on it (none for Pixel Reel's own), its name, and what it sends. In the order they are on the phone, three to a row. */
export const APPS = [
  ['storm-cloud', 'Weather', 'Rain.'], [null, 'Pixel Reel', 'Room for a little one? I never send these.'], ['bank-book', 'Bank', 'Best not look.'],
  ['dumbbell', 'Gym', 'You last opened this on 2 January.'], ['alarm-clock', 'Alarm', 'Five more minutes?'], ['salad', 'Diet', 'Starts Monday.'],
  ['shoe', 'Steps', '41 today. Mostly to the fridge.'], ['croissant', 'French', 'You left off at "bonjour".'], ['torch', 'Torch', 'On since Tuesday.'],
  ['sticky-note', 'Notes', '"Milk."'], ['film-camera', 'Photos', '9,214. Mostly of the cat.'], ['compass', 'Compass', 'North is that way.']
];

/** The app whose words are up as the page opens. */
export const FIRST = APPS.findIndex(([, name]) => name === 'Gym');

const escape = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
let html = null;   // the same on every page, and its pictures come from a big folder: made once

/** The apps, each a button. One Tab reaches the gap, and the arrow keys go round the rest (pocket.js). `svg` draws rows of pixel letters (spriteSvg, site.mjs). */
export function homeScreen(svg) {
  if (!html) {
    const pictures = Object.assign({}, ...readShelf().groups.map((group) => group.pictures));
    html = APPS.map(([picture, name, sends]) => {
      const { rows, colours } = picture ? pictures[picture] : SPRITES.reelie;
      return `<li${picture ? '' : ' class="home-gap"'}><button class="home-app" type="button"${picture ? ' tabindex="-1"' : ''} data-sends="${escape(sends)}"><span class="home-tile">${svg(rows, { colours, scale: 2 })}</span><span class="home-name">${name}</span></button></li>`;
    }).join('');
  }
  return html;
}
