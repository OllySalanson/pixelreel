// The home screen drawn on the app page (/app): the apps everybody has, what each one sends you, and its last words when it is
// thrown out to make room for Pixel Reel (25 Dec 2026). site/js/pocket.js has them send it, one after another, and go; the colour
// behind each is its place's in site/css/pocket.css.

/** Each app: the bank's picture on it, its name, what it sends, and its last words. In the order they are on the phone, three to a row. */
export const APPS = [
  ['storm-cloud', 'Weather', 'Rain.', 'It will rain without me, you know.'], ['chess-knight', 'Chess', 'Your mum is waiting. It is your go.', 'Let us call it a draw.'], ['bank-book', 'Bank', 'Best not look.', 'You will miss me on payday.'],
  ['dumbbell', 'Gym', 'You last opened this on 2 January.', 'We hardly met.'], ['alarm-clock', 'Alarm', 'Five more minutes?', 'Sleep well. Too well.'], ['salad', 'Diet', 'Starts Monday.', 'And it was nearly Monday.'],
  ['shoe', 'Steps', '41 today. Mostly to the fridge.', 'Forty-two. That was me, leaving.'], ['croissant', 'French', 'You left off at "bonjour".', 'Au revoir. That means goodbye.'], ['torch', 'Torch', 'On since Tuesday.', 'Lights out, then.'],
  ['sticky-note', 'Notes', '"Milk."', 'You never did get the milk.'], ['film-camera', 'Photos', '9,214. Mostly of the cat.', 'The cat will hear about this.'], ['compass', 'Compass', 'North is that way.', 'I can find my own way out.']
];

/** The app whose words are up as the page opens. */
export const FIRST = APPS.findIndex(([, name]) => name === 'Gym');

const escape = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
let html = null;   // the same on every page: made once

/** The apps, each a button. One Tab reaches the first to speak, and the arrow keys go round the rest (pocket.js). `svg` draws rows of pixel letters, and `banked` finds one of the bank's pictures (spriteSvg and banked, site.mjs). */
export function homeScreen(svg, banked) {
  if (!html) {
    html = APPS.map(([picture, name, sends, last], i) => {
      const { rows, colours } = banked(picture);
      return `<li><button class="home-app" type="button"${i === FIRST ? '' : ' tabindex="-1"'} data-sends="${escape(sends)}" data-last="${escape(last)}"><span class="home-tile">${svg(rows, { colours, scale: 2 })}</span><span class="home-name">${name}</span></button></li>`;
    }).join('');
  }
  return html;
}
