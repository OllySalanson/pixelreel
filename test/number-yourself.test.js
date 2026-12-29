// A letter, a text or an email can be a fake, and then the number, the link and the address in it are the faker's. So no film and no page of ours sends anybody to
// the ones it gives: they find it for themselves, on GOV.UK or the company's own page (29 Dec 2026; the terms have always said so).
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { it } from 'node:test';

const THING = '(?:letter|bill|text|email|e-mail|message|reminder|notice|envelope|statement|invoice|fine)';
const ITS = new RegExp(`\\b(?:number|link|address|website|web page|email|details|qr code)s?\\b(?: (?:that(?:['’]?s| is| was)?|which is|given|printed|shown|written))?(?: (?:at|in|on|from) the (?:top|bottom|back|foot|end) of| (?:on|in|from)) (?:the|your|their|that|this|a|any|his|her) (?:\\p{L}+ )?${THING}\\b`, 'giu');
/** What warns somebody off it, in its own part of the sentence. */
const WARNED = /\b(?:not|never|no|instead of|rather than)\b|n['’]t\b/i;
/** Each time `words` sends somebody to what the letter itself gives. */
const sentTo = (words) => String(words).split(/(?<=[.!?:])\s+/).flatMap((line) => [...line.matchAll(ITS)].filter((m) => !WARNED.test(line.slice(0, m.index + m[0].length).split(/[,;]/).at(-1))).map(() => line));
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
function* said(x) { if (typeof x === 'string') yield x; else if (x && typeof x === 'object') for (const y of Object.values(x)) yield* said(y); }

it('tells sending somebody to the number on a letter from warning them off it', () => {
  for (const bad of ['Ring the number on the letter.', 'So he rang the number on the letter.', 'If you can\'t come, ring the number on your letter.', 'Use the link in the text.', 'Call the number at the top of your bill.', 'Reply to the address on that email.', 'Ring the number printed on the letter.']) assert.equal(sentTo(bad).length, 1, bad);
  for (const good of ['Find their number on GOV.UK, not on the letter.', 'Don\'t use the one on the letter, in case it\'s a fake.', 'Don\'t reply, and don\'t use any phone number in that email.', 'To check yours, don\'t use a link in a text or an email.', 'You can paste in a link, or a whole letter.', 'Use a number you found yourself, not one in the letter: it could be a trick.', 'Ring HMRC, on the number GOV.UK gives and not the one on the letter.']) assert.deepEqual(sentTo(good), [], good);
});

it('no film of ours sends anybody to the number, link or address on a letter, a text or an email', () => {
  const films = readdirSync(new URL('../reels/', import.meta.url)).filter((name) => existsSync(new URL(`../reels/${name}/reel.json`, import.meta.url)));
  assert.ok(films.length > 50);
  const wrong = films.flatMap((name) => { const { title, scenes } = JSON.parse(read(`reels/${name}/reel.json`)); return [...said([title, scenes])].flatMap(sentTo).map((line) => `${name}: ${line}`); });
  for (const file of ['answers/index.json', 'service/lasting.json']) wrong.push(...[...said(JSON.parse(read(file)))].flatMap(sentTo).map((line) => `${file}: ${line}`));
  assert.deepEqual(wrong, []);
});

it('nor does any page', () => {
  const pages = readdirSync(new URL('../site/pages/', import.meta.url)).map((name) => `site/pages/${name}`).concat('service/letter-pages.mjs', 'service/found.mjs', 'service/chat.mjs', 'service/daft.mjs');
  assert.deepEqual(pages.flatMap((file) => sentTo(read(file).replace(/<[^>]+>/g, ' ')).map((line) => `${file}: ${line.trim().slice(0, 200)}`)), []);
});
