// One question a day, over the wall of them on the front page and the examples page: three stand in a line-up, one of them did it, and a press on any says who. On the
// examples page yesterday's is beside it, answered, and tomorrow's, still in the dark: what the wall lacked was a reason to come back to it (25 Dec 2026). Everybody has the same one on the
// same day, from midnight in London, so that two people can talk of it.
import { drawingOf } from '../src/stage.js';
import { saidOf } from '../site/js/guess.js';
import { aFewOf } from './bank.mjs';
import { lineUpOf } from './guess.mjs';
import { lastingAt } from './lasting.mjs';
import { spriteSvg } from './site.mjs';
import { filmOf } from './tries.mjs';
import { WALL } from './wall.mjs';

const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The questions, a day each, round and round. Every one has a line-up (guess.mjs) and a page of its own (lasting.mjs) whose first line has the word that says who did
 * it, which test/today.test.js holds them to. No two days running are about the same sort of thing. Not the popcorn, which stands first on the wall under this; nor why
 * you walk in and forget why, whose page says only that it is one idea, where this says who did it.
 */
export const DAYS = [
  'Why do cables tangle themselves?', 'Why is the sea salty?', 'How do the holes get into Swiss cheese?', 'Why do zebras have stripes?', "Why don't satellites fall down?", 'Why do onions make you cry?',
  'How does a heavy ship float?', 'How does a compass know where north is?', 'How does Wi-Fi get through walls?', 'Why do cut apples go brown?', 'Why do wheels spin backwards in films?', 'How do touchscreens feel your finger?',
  'How do bees make honey?', 'Why do traffic jams come from nowhere?', 'How does noise-cancelling work?', 'Why does chilli feel hot?', 'How does a toilet flush with no power?', 'Why do stars twinkle?', "How does a phone know it's your face?",
  'How does non-stick stick to the pan?', 'Why do flamingos stand on one leg?', "Why don't microwaves heat the plate?", "Why can't you tickle yourself?", 'Why do kettles go quiet before they boil?', 'How does a plane stay up?', 'How does a video call cross the ocean?',
  'Why do old books smell so good?', 'Why does the Tower of Pisa lean?', 'Why does turning it off and on again work?', 'Why does mint taste cold?', 'What does a candle flame actually burn?', 'Why do bananas ripen everything near them?', 'What actually is the cloud?',
  'Why can you hear the sea in a shell?', 'How does a fridge keep cold?', 'How does a whole song fit in a phone?', 'What actually is a hiccup?', 'Why do boomerangs come back?', 'How does a key know its own lock?', 'How does a phone charge with no wire?',
  'Why do eggs go hard when you boil them?', 'How do vending machines know a coin?', 'How do they get the caffeine out of coffee?', 'Why do you jolt awake as you fall asleep?', 'Why is a banknote worth anything?', 'Why does cling film cling?', 'Why does toothpaste ruin orange juice?'
];

const DAY_MS = 86_400_000, FIRST = Date.UTC(2026, 11, 26) / DAY_MS;

/** The day it is in London, as "2026-12-26". */
export const dayIn = (now = Date.now()) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Europe/London' }).format(now);

/** Which question `day` has, or the one `on` days after it. */
export const askedOn = (day, on = 0) => DAYS[(((Date.parse(day) / DAY_MS - FIRST + on) % DAYS.length) + DAYS.length) % DAYS.length];

/**
 * A question ready to press in the box itself on a phone, another each day, for whoever has none of their own: five readers of five there named the empty box as what would send them
 * away (30 Dec 2026). Each is one to smile at or to want, and never a worry, nor its picture (the hiccup's has a doctor in it, and the mint's a thermometer); has a page of its own, so a press plays a reel made long ago, at once, and uses nothing up; and is short,
 * to stand beside its picture in two lines. No two days running are of the same sort of thing.
 */
export const IDEAS = [
  'Why does popcorn pop?', "Why can't you tickle yourself?", 'Why does shaken cola explode?', 'Why do zebras have stripes?', 'Why do cables tangle themselves?', 'How do you open a stuck jar?', 'Why do boomerangs come back?',
  'Why do onions make you cry?', 'How do fireflies glow?', 'Why do old books smell so good?', 'Why does chilli feel hot?', 'How do bees make honey?', 'Why does cling film cling?', 'Why do flamingos stand on one leg?'
];
/** How long a question may be, in letters, and stand on a line of its own under "Or try:". A longer one begins beside those words, so that every day's is as tall. */
const IDEA_SHORT = 23;

/** The one `day` has: never the day's own question (askedOn), which stands just under the box there. */
export function ideaOn(day) {
  const at = ((Date.parse(day) / DAY_MS - FIRST) % IDEAS.length + IDEAS.length) % IDEAS.length;
  return IDEAS[at] === askedOn(day) ? IDEAS[(at + IDEAS.length / 2) % IDEAS.length] : IDEAS[at];
}

/** It, as it stands under "Ask anything." (notesHtml, site.mjs): a way to its page, which plays as it opens (startIdea, today.js). */
export function ideaHtml({ day = dayIn() } = {}) {
  const words = ideaOn(day), { name } = filmOf(words);
  return `<a class="mynotes-idea${words.length > IDEA_SHORT ? ' is-longer' : ''}" href="${lastingAt(words)}" data-still="${name}"><img src="/site/art/film-${name}.png" width="107" height="61" alt="" loading="lazy"><span><small>Or try:</small> <b>${escapeHtml(words)}</b></span></a>`;
}

/** What is asked of somebody, until they have pressed one. */
const ASKS = 'Have a guess: which one?';

/**
 * And over the same question under the box on a phone, until one is pressed: that it is a guess, which is what a press is, and that there is a reason to come again (said only after the
 * press, three of four readers asked for it first). And what is on the way to hear why, and on whoever did it.
 */
const GUESSES_FIRST = 'Today\'s guess. A new one every day.';
const PLAY = { rows: ['KK.....', 'KKKK...', 'KKKKKK.', 'KKKKKKK', 'KKKKKKK', 'KKKKKK.', 'KKKK...', 'KK.....'], colours: { K: '#141b2d' } };
const TICK = { rows: ['.......G', '......GG', 'G....GG.', 'GG..GG..', '.GGGG...', '..GG....'], colours: { G: '#1f7a3d' } };

/** What nobody can see yet: its shape, all in the dark. */
const SHADE = '#060a13';

/** Yesterday's question, today's and tomorrow's: the three over the wall, which has the rest under them (examples.mjs). */
export const threeOf = (day) => [-1, 0, 1].map((n) => askedOn(day, n));

/**
 * Today's question again, small, among the things to try under the box on a phone (notesHtml, site.mjs): over the wall it is three screens down there, and nobody new came to it. It stands in
 * the place of the two questions under the letter until the arrow round is pressed, and the one over the wall is out of the way meanwhile (oneOfTwo, today.js).
 */
export function firstGuessHtml({ day = dayIn(), lasts = null, bank = aFewOf() } = {}) {
  const now = askedOn(day), up = lineUpOf(now, bank), seconds = lasts?.get(now), it = up.it.replace(/, .*(?=\.$)/, '');   // who did it, and not why: that is what is watched
  const longest = [GUESSES_FIRST, ...up.of.map((_, i) => `${saidOf(up, i)} ${it}`)].sort((a, b) => b.length - a.length)[0], pixels = ({ rows, colours = {} }, scale = 3) => spriteSvg(rows, { colours, scale });
  const three = up.of.map(({ is, label }, i) => `<button class="first-who" type="button" data-says="${escapeHtml(saidOf(up, i))}"${i === up.did ? ' data-did' : ''}>${pixels(drawingOf(is, up.drawings))}<span>${escapeHtml(label)}</span>${i === up.did ? pixels(TICK) : ''}</button>`).join('');
  return `<div class="first-guess" data-day="${day}">
      <div class="first-now" data-gives>
        <p class="first-says" data-room="${escapeHtml(longest)}"><span id="first-says" role="status">${escapeHtml(GUESSES_FIRST)}</span></p>
        <h2 class="first-asks" id="first-asks">${escapeHtml(now)}</h2>
        <div class="first-three" role="group" aria-labelledby="first-asks">${three}<a class="first-why" href="${lastingAt(now)}" aria-describedby="first-says" data-still="${filmOf(now).name}" data-it="${escapeHtml(it)}" hidden>${pixels(PLAY, 5)}<span>Watch why${seconds > 0 ? ` <small>${seconds} seconds</small>` : ''}</span></a></div>
      </div>
    </div>`;
}

/**
 * Today's question for {{today}}, with yesterday's and tomorrow's; or `alone`, on the front page, where the three of them were crammed and tomorrow's took for a picture that
 * had not come (five of eight readers, 25 Dec 2026). `lasts` is how many seconds each question's reel is, where that is known, and `bank` where its pictures are found.
 */
export function todayHtml({ day = dayIn(), lasts = null, bank = aFewOf(), alone = false } = {}) {
  const [was, now, next] = threeOf(day), up = lineUpOf(now, bank), before = lineUpOf(was, bank);
  const picture = (guess, name) => { const { rows, colours = {} } = drawingOf(name, guess.drawings); return spriteSvg(rows, { colours, scale: 4 }); };
  const dark = (guess) => { const { rows } = drawingOf(guess.about, guess.drawings); return spriteSvg(rows, { colours: Object.fromEntries([...new Set(rows.join(''))].map((ch) => [ch, SHADE])), scale: 4 }); };
  const long = (words) => { const seconds = lasts?.get(words); return seconds > 0 ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : ''; };
  const film = (words) => `data-asked="${escapeHtml(words)}" data-still="${filmOf(words).name}" data-film="${WALL.findIndex((one) => one.words === words)}"`;
  const room = [ASKS, ...up.of.map((_, i) => `${saidOf(up, i)} ${up.it}`)].sort((a, b) => b.length - a.length)[0];
  const three = up.of.map(({ is, label }, i) => `<button class="today-who" type="button" data-says="${escapeHtml(saidOf(up, i))}"${i === up.did ? ' data-did' : ''}>${picture(up, is)}<span>${escapeHtml(label)}</span></button>`).join('');
  return `<ul class="asked-wall today" data-day="${day}">
    <li class="today-now">
      <div class="today-board">
        <span class="today-about">${picture(up, up.about)}</span>
        <div><p class="today-when">Today's question${alone ? ' <span>A new one every day.</span>' : ''}</p><h2 id="today-asks">${escapeHtml(now)}</h2><p class="today-says" data-room="${escapeHtml(room)}"><span id="today-says" role="status">${ASKS}</span></p></div>
      </div>
      <div class="today-three" role="group" aria-labelledby="today-asks">${three}<a class="btn btn-gold asked-why" href="${lastingAt(now)}" aria-describedby="today-says" ${film(now)} data-it="${escapeHtml(up.it)}">Watch why${long(now) ? ` <span class="today-long">${long(now)}</span>` : ''}</a></div>
    </li>${alone ? '' : `
    <li class="today-was"><a class="asked-one" href="${lastingAt(was)}" ${film(was)}><img src="/site/art/film-${filmOf(was).name}.png" width="107" height="61" alt=""><span><b class="today-when">Yesterday</b> ${escapeHtml(was)} <em>${escapeHtml(before.it)}</em></span></a></li>
    <li class="today-next"><div class="asked-one"><div class="today-dark">${dark(lineUpOf(next, bank))}<b aria-hidden="true">?</b></div><span><b class="today-when">Tomorrow</b> <span data-comes>Come back for this one.</span></span></div></li>`}
  </ul>`;
}
