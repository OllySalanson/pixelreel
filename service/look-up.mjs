// The one line a film of somebody's own letter has beside a number or a web address of that letter's: look it up yourself first, and see that it matches (29 Dec 2026).
// Most letters are what they say, and their number helps, so it stays on the screen as it was. But a letter can be a fake, and then so is its number, and nobody
// can tell from the letter. The terms have always said to use a number you found yourself (site/pages/terms.md); a film now says it where it counts.
// The service puts the line in, in the same words each time, and never the writer: asked for it, a writer may leave it out, say it twice, or make a warning of it, and a
// genuine letter must never sound like a trick. Hence "for any letter". It costs no call, and what the writer and both looks of the fact check are told is as it was.
import { countryOf } from '../site/js/place.js';
import { countWords } from '../src/timing.js';
import { LIMITS, runsTooLong } from './limits.mjs';
import { callsItAScam } from './slips.mjs';

const SHORT = ['Our tip for any letter: look it up first, and see that it matches.', 'Our tip for any letter: look it up first.'], SAID_SHORT = ['A tip from Pixel Reel, for any letter: look it up yourself first, and see that it matches.', 'Pixel Reel\'s tip for any letter: look it up yourself first.'], THEIRS = 'their own website', GOV = 'GOV.UK';
/**
 * What is said, and what the screen has, by what the letter gave: a number to ring, or only a web or an email address. SHORT and SAID_SHORT are where there is no room for the rest. It is Pixel Reel's own tip and says so: told
 * plainly, seven of ten made-up readers took it for the letter's, and trusted the letter the more, a faked one too, as "a crook would hardly tell me to look their number up" (29 Dec 2026).
 * Two others were tried, twelve readers each. "If it doesn't match, use the one you found" had half of them wonder whether the whole letter was a fake. "Use the number there", with nothing to compare, had ten ask why the letter's was on the screen at all.
 */
const SAYS = {
  number: (where) => (where === GOV ? { say: 'A tip from Pixel Reel, for any letter: look them up on GOV.UK yourself first, and see that the number matches the one on your letter.', caption: 'Our tip for any letter: look them up on GOV.UK first, and see that it matches.' }
    : { say: 'A tip from Pixel Reel, for any letter: search for their own website yourself first, and see that the number matches the one on your letter.', caption: 'Our tip for any letter: search for their own website first, and see that it matches.' }),
  address: (where) => (where === GOV ? { say: 'A tip from Pixel Reel, for any letter: look them up on GOV.UK yourself first, and see that the address matches the one on your letter.', caption: 'Our tip for any letter: look them up on GOV.UK first, and see that it matches.' }
    : { say: 'A tip from Pixel Reel, for any letter: search for their own website yourself first, and see that the address matches the one on your letter.', caption: 'Our tip for any letter: search for their own website first, and see that it matches.' })
};
/** Who is found on GOV.UK: an office of the government, a council (it has them all), a court, and a pension's, whose number it finds. "On their own website or GOV.UK" had five of eight ask why a gas firm, or a hospital, would be there. */
const ON_GOV = /\b(?:council|hmrc|hm revenue|tax office|dwp|department for work|universal credit|jobcentre|benefits? office|dvla|driver and vehicle|home office|passport office|state pension|pensions?|county court|magistrates)\b/i;
const ALL = [...SHORT, ...SAID_SHORT, ...[THEIRS, GOV].flatMap((where) => Object.values(SAYS).flatMap((says) => Object.values(says(where))))];

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, SITE = /(?<![\w@.-])(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})(?![\w@-])/gi;
/** A number to ring, as it is written here (01632 960123, 0300 200 3300, +44 20 7946 0000) or in America (555-010-1234): never a short one everybody knows, such as 999 or 111. */
const RING = /(?<![\d£$€.,/-])(?:\+\d[\d ()-]{8,16}\d|\(?0\d[\d ()-]{7,12}\d|(?:1[-. ])?\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4})(?![\d%])/g;
/** What stands before a long number that is nobody's to ring. */
const NOT_RUNG = /\b(?:ref(?:erence)?|account|policy|customer|case|claim|invoice|order|sort code)\b[^.;,]{0,14}$/i;
/** Who alone may have an address that ends so, whatever a letter says: there is nothing to look up. "gov.uk.pay-now.com" ends in .com. */
const OFFICIAL = /(?:^|\.)(?:gov\.uk|nhs\.uk|police\.uk|parliament\.uk|gov|mil)$/i;
/** Where somebody may be ill or in danger: nothing is put between them and the number. */
const URGENT = /\b(?:999|112|a&e|worse|worsens?|bleed\w*|breath\w*|chest|pains?|painful|fever|temperature|faint\w*|swell\w*|swollen|vomit\w*|sick|unwell|infect\w*|waters (?:break|broke|go)|contractions?|baby|overdose|suicid\w*|smell(?:s|ing)? (?:of )?gas|gas leak|smoke|fire|power cut|electric shock)\b/i;

/** What of a letter's own `caption` shows for somebody to use: 'number', 'address', or null where there is nothing, or nothing that anybody could have made up. */
export function givesOut(caption) {
  const words = String(caption ?? '');
  if ([...words.matchAll(RING)].some((m) => !NOT_RUNG.test(words.slice(0, m.index)))) return 'number';
  const hosts = [...words.matchAll(EMAIL)].map((m) => m[0].split('@')[1]).concat([...words.replace(EMAIL, ' ').matchAll(SITE)].map((m) => m[1]));
  return hosts.some((host) => !OFFICIAL.test(host)) ? 'address' : null;
}

const without = (words) => (typeof words === 'string' ? ALL.reduce((so, line) => so.replace(line, ''), words).trim() : words);
/** Reel `raw` as its writer wrote it, with the line out of it: what the fact check is given, as the letter does not say it. */
export const withoutLookUp = (raw) => ({ ...raw, scenes: raw.scenes.map((scene) => ({ ...scene, ...(typeof scene.say === 'string' ? { say: without(scene.say) } : {}), ...(typeof scene.caption === 'string' ? { caption: without(scene.caption) } : {}) })) });

/** `more` after `words`, which end as a sentence does. */
const after = (words, more) => `${/[.!?:]$/.test(words) ? words : `${words}.`} ${more}`;

/**
 * Reel `raw`, of a letter somebody was sent, with the line said and shown once: in the first scene that shows a number or an address of the letter's, in fewer words where there is little room (the first is mostly the one to pay on), or the next with room for it.
 * It never takes a scene, or the reel, past what one may be (LIMITS): checked with the line in, the writer was sent its reel back for a length it never wrote, and a second was paid for (29 Dec 2026). With no room anywhere there is no line.
 * As it was where none does, where only an official address is shown, where the number is for somebody ill or in danger, or where the film says the letter is a trick, as then nobody is to ring at all.
 * Only in English, as nobody has read it in another language. `place` is where whoever asked is: GOV.UK is named in the UK alone, or where nobody knows.
 */
export function withLookUp(raw, { language = null, place = null } = {}) {
  if (!Array.isArray(raw?.scenes) || (language && language !== 'english') || raw.scenes.some((scene) => typeof scene?.caption !== 'string')) return raw;
  const bare = withoutLookUp(raw);
  if (bare.scenes.some(({ title = '', caption, say = '' }) => [title, caption, say].some((words) => callsItAScam(words, '')))) return bare;
  const first = bare.scenes[0], where = (!place || countryOf(place) === 'GB') && ON_GOV.test(`${bare.title ?? ''} ${first.title ?? ''} ${first.caption} ${first.say ?? ''}`) ? GOV : THEIRS;   // whose letter it is, is said first
  const those = bare.scenes.map(({ title = '', caption, say = '' }, i) => ({ i, kind: URGENT.test(`${title} ${caption} ${say}`) ? null : givesOut(caption) })).filter(({ kind }) => kind);
  for (const { i, kind } of those) {
    const scene = bare.scenes[i], words = SAYS[kind](where), caption = [words.caption, ...SHORT].map((each) => after(scene.caption, each)).find((each) => each.length <= LIMITS.captionChars);
    for (const line of caption ? [words.say, ...SAID_SHORT] : []) {
      const say = after(scene.say ?? scene.caption, line), scenes = bare.scenes.map((each, k) => (k === i ? { ...scene, caption, say } : each));
      if (countWords(say) <= LIMITS.sayWords && !runsTooLong(scenes)) return { ...bare, scenes };
    }
  }
  return bare;
}

/** What a fact check mended (`words`, a scene at a time: mendsOf in facts.mjs) of reel `raw` with the line out of it, as it goes into `raw` itself: the line stands once still, by the number, wherever that is now. */
export function mendsWithLookUp(raw, words, withWords, where) {
  const bare = withoutLookUp(raw), now = withLookUp(withWords(bare, words), where);
  return now.scenes.flatMap((scene, i) => {
    const one = words.find((each) => each.scene === i + 1), changed = ['say', 'caption'].filter((key) => scene[key] !== raw.scenes[i][key]);
    if (!one && !changed.length) return [];
    const { say, caption, ...rest } = one ?? { scene: i + 1 };
    return [{ ...rest, ...Object.fromEntries(['say', 'caption'].filter((key) => changed.includes(key) || (key === 'say' ? say : caption) !== undefined).map((key) => [key, scene[key]])) }];
  });
}
