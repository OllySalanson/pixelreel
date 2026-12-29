// What a search shows of the site's own pages, and what it can read there without playing anything: the words people type for each of its reels,
// a line that answers them, and the facts a search engine asks for in its own form (schema.org, as JSON). Only what is on the page is ever said here.
// Google shows no questions and answers from a page's markup any more (since 7 May 2026) and takes its question page only where visitors may answer, so
// neither is here: a cartoon is said to be a video, and the front page says what the site is called.

/**
 * Each of the site's own reels as people search for it: `search`, their words, where its own title is in ours, and `says`, what it answers, under them.
 * The words are from what Google and Bing offered for each on 26 Dec 2026 ("offside rule explained", "how fast do electrons move in a wire", "pension statement
 * explained"). `since` is the day it first could be watched.
 */
export const SEARCHED = {
  'pixel-reel': { since: '2026-11-22', says: 'Give it a question or a letter, and it comes back as a short cartoon, read aloud to you. This one explains itself.' },
  'gas-meter': { since: '2026-11-22', says: 'Find the meter, write the numbers down from left to right, and stop at a red one or a dot. A short cartoon, read aloud.' },
  'pension-letter': { since: '2026-11-22', search: 'Your pension statement explained, in plain words', says: 'What is in the pot, what went in, and what you might get. Usually there is nothing to do, unless your letter gives a date to reply by. A short cartoon, read aloud.' },
  volcano: { since: '2026-11-22', search: 'How does a volcano work?', says: 'Deep down it is so hot that rock melts. Gas pushes the melted rock up, harder and harder, until it bursts out of the top. A short cartoon, read aloud.' },
  'cup-of-tea': { since: '2026-11-22', says: 'Fresh water, properly boiling, the bag in first, three whole minutes, and the milk last. A short cartoon, read aloud. No arguments.' },
  'offside-rule': { since: '2026-11-22', search: 'The offside rule explained', says: 'It is where you are when the ball is played, not where you are when you get it. A short cartoon, read aloud, for anybody who has to explain it.' },
  'blue-sky': { since: '2026-11-22', search: 'Why is the sky blue?', says: 'Sunlight is every colour at once. Air bounces the blue about far more than the red, so blue comes at you from all over the sky. A short cartoon, read aloud.' },
  'electric-wire': { since: '2026-12-24', search: 'How fast do electrons move in a wire?', says: 'Slower than a snail. The light comes on at once because the wire is full of them already, like a pipe full of marbles. A short cartoon, read aloud.' },
  'time-slows-down': { since: '2026-12-24', search: 'The twin paradox explained', says: 'One twin flies off in a very fast rocket, and comes home younger than her sister. Why time slows when you go fast, in a short cartoon, read aloud.' },
  'the-big-bang': { since: '2026-12-24', says: 'Right where you are sitting, and everywhere else there is. Space swells like dough full of raisins, and nothing flew out of one spot. A short cartoon, read aloud.' },
  'how-chatgpt-talks': { since: '2026-12-24', search: 'How does ChatGPT work?', says: 'It guesses the next word, then the next, from practice on a huge amount of writing. So it can be wrong, and sound just as certain. A short cartoon, read aloud.' },
  'dark-matter': { since: '2026-12-24', says: 'Something nobody can see holds the stars in their galaxies. It does not shine, and light goes right through it. A short cartoon, read aloud.' },
  'butterfly-tornado': { since: '2026-12-24', says: 'Not by itself. Why the weather a month from now is anybody\'s guess. A short cartoon, read aloud.' },
  'bigger-infinities': { since: '2026-12-24', search: 'Are some infinities bigger than others?', says: 'Yes, and a hotel that never ends can show you: a coach with no back to it fits in, and one crowd in scarves never can. A short cartoon, read aloud.' },
  'what-bitcoin-is': { since: '2026-12-24', search: 'What is Bitcoin and how does it work?', says: 'There is no coin. There is a notebook of who has paid who, kept by thousands of computers, and bitcoins are lines in it. A short cartoon, read aloud.' },
  'dracula-letter': { since: '2026-12-24', says: 'He drove over the Dartford Crossing and forgot to pay. What his long, cross letter says, and what he can do about it. A short cartoon, read aloud.' },
  'explain-a-github-repo': { since: '2026-12-29', search: 'Explain a GitHub repo as a video', says: 'Paste its link, and get a cartoon of what the project is and what it\'s for, from its README. This one is Excalidraw\'s. A short cartoon, read aloud.' },
  'square-poo': { since: '2026-12-29', says: 'A wombat\'s gut is stiff in some parts and stretchy in others, so its squeezes give it corners. A short cartoon, read aloud.' }
};

/** The day the answers' own pages began (lasting.mjs). */
export const ANSWERS_SINCE = '2026-12-24';

/** `facts` as a page's head has them: JSON that no browser runs, with nothing in it that could end the tag it is in. Nothing where there are none. */
export const toldHtml = (facts) => (facts ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...facts }).replace(/</g, '\\u003c')}</script>\n` : '');

/** What the site is called, for the front page: a search showed its address where a site's name goes. */
export function siteFacts(baseUrl) {
  const home = `${baseUrl}/`, who = { '@type': 'Organization', '@id': `${home}#who`, name: 'Pixel Reel', url: home, logo: `${baseUrl}/site/art/touch-icon.png` };
  return { '@graph': [{ '@type': 'WebSite', '@id': `${home}#site`, name: 'Pixel Reel', alternateName: new URL(baseUrl).host, url: home, inLanguage: 'en-GB', publisher: { '@id': who['@id'] } }, who] };
}

/** `seconds` as schema.org writes a length: 64 is PT1M4S. */
const isoLength = (seconds) => `PT${seconds >= 60 ? `${Math.floor(seconds / 60)}M` : ''}${seconds % 60 || seconds < 60 ? `${seconds % 60}S` : ''}`;

/**
 * The cartoon on page `/watch/<name>`: called `title`, answering in `says`, its `scenes` said in full, first there to watch on `since`, and how long it is, where that
 * is known. It has no file of its own to hand out, and is played at `embed`, its own player.
 */
export function cartoonFacts(baseUrl, { name, title, says, since, scenes, seconds = null }) {
  const at = `${baseUrl}/watch/${name}`;
  return {
    '@type': 'VideoObject', '@id': `${at}#cartoon`, name: title, description: says, thumbnailUrl: [`${at}/card.png`], uploadDate: `${since}T09:00:00+00:00`,
    ...(seconds ? { duration: isoLength(seconds) } : {}), embedUrl: `${at}/embed`, url: at, inLanguage: 'en-GB', isAccessibleForFree: true, transcript: scenes.map(({ say }) => say).join(' '),
    publisher: { '@type': 'Organization', '@id': `${baseUrl}/#who`, name: 'Pixel Reel', url: `${baseUrl}/` }
  };
}
