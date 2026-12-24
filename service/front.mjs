// The home page's first screen for somebody signed in (site/pages/home.html), where the front door is on: the box asks what to
// make next, with how many new reels are left beside Make it (notesHtml, site.mjs), and beside it their newest reel, or four ways
// to begin where they have made none here yet; and once their new reels are all made, when more come, and some to watch. All of it
// is on the page of everybody the front door is on for, and site.css shows it by data-account, data-newest and data-left on <html>,
// which boot.js sets before the page is drawn, so nothing jumps. With the front door off, none of it is there.
// What is not so of everybody says `hidden data-styled`: hidden by the page itself, and site.css's to show. A page whose styles were
// lost on the way told somebody who had paid for nothing "Paid. Thank you. Your receipt is on its way" (24 Dec 2026).
// `picture` is spriteSvg of an everyday icon (site.mjs), which this may not ask for itself, as site.mjs asks for this.

/**
 * The big words: `out`, the home page's own, for everybody else. When more reels come is said by door.js (showLeft), and boot.js; and
 * straight after paying (`till`), once, that it is paid is the first thing on the page (`data-paying`, boot.js).
 */
export const frontTitleHtml = (out, { till = false } = {}) => `<span class="for-out">${out}</span><span class="for-in" hidden data-styled>What shall we make?</span><span class="for-used" data-refilled hidden data-styled></span>${till ? '<span class="for-paid" hidden data-styled>Paid. Thank you.</span>' : ''}`;

/**
 * Straight under those words after paying, once: the two leaves off a calendar that they paid under, what was taken today and what is
 * taken next (startThanks, till.js), with room kept for them (`data-leaves`), then how long today's reels last, how to stop, and that a
 * receipt is coming (`paid` in letters.mjs). Said small and last, under the box, nobody could say what they had bought (23 Dec 2026);
 * said in a sentence, none of eight could say when they pay again (24 Dec 2026).
 */
export const justPaidHtml = () => `<div class="just-paid" id="just-paid" data-leaves hidden data-styled>
      <div class="just-paid-what" id="just-paid-has" data-quiet role="status"></div>
      <p data-quiet><span id="just-paid-next"></span> Stop any time in <a href="/you">your account</a>. Your receipt is on its way by email.</p>
    </div>`;

/**
 * Four ways to begin, each a small moving picture (a scene of reels/starters): its words, and what the box then asks for. A press
 * only puts that in the box's empty line, and the keyboard with it (notes.js): nothing a visitor picks makes a reel by itself.
 */
export const STARTERS = [
  ['A letter I got', 'Paste the letter, or add a photo of it'],
  ['Homework', 'What is it about?'],
  ['Something for work', 'Paste it, or add the document'],
  ["Something I've always wondered", 'What have you always wondered?']
];

const cardHtml = (attributes, reel, scene, words) => `
      <li><button class="starter" type="button" ${attributes}><canvas class="shot" data-reel="${reel}" data-scene="${scene}" data-loop width="960" height="540" aria-hidden="true"></canvas><span>${words}</span></button></li>`;

/**
 * What stands beside the box: the newest reel made on this device (startNext, mine.js, puts it in), one card with its two
 * keys, Watch and Send, or the ways to begin. With no
 * new reels left, in the box's place, a way to more where there is a till (`till`), before that reel, or `watch` ({ name, scene,
 * title }) to play where none was made here.
 */
export const frontSideHtml = (watch, { till = false, picture }) => `<div class="used-now" hidden data-styled>
      <p data-used data-quiet></p>${till ? `
      <a class="btn btn-gold btn-big" href="/plans">Get more now</a>` : ''}
    </div>
    <div class="next-reel" id="next-reel" hidden data-styled>
      <div id="next-poster"></div>
      <div class="next-keys">
        <button class="btn btn-paper" type="button" id="next-watch">Watch</button>
        <button class="btn btn-paper" type="button" id="next-send" data-send="" data-path="" data-says="#next-says" disabled>${picture('letter')}<span>Send</span></button>
      </div>
      <p class="next-says" id="next-says" role="status" data-quiet></p>
    </div>
    <ul class="starters front-start" role="list" aria-label="Start with">${STARTERS.map(([words, asks], i) => cardHtml(`data-starter="${asks}"`, 'starters', i + 1, words)).join('')}
    </ul>
    <ul class="starters front-watch" role="list" aria-label="Watch one">${watch.map(({ name, scene, title }) => cardHtml(`data-reel="${name}"`, name, scene, title)).join('')}
    </ul>`;

/** Over a reel's page as it opens, once, where its question was made straight after signing in (JOINED, door.js): in the place of what a pixel reel is. */
export const justJoinedHtml = ({ picture }) => `<p class="watch-joined" data-quiet hidden data-styled>${picture('tick')}<span>You're in.</span></p>`;
