#!/usr/bin/env node
// Opens every official page a reel's page can send somebody to, and every page a number to ring was read on
// (service/official.mjs), and says which have gone, have moved, or no longer show their number or their opening hours; and whether the
// bank holidays those lines are shut on (site/js/open.js) are still GOV.UK's:
//   npm run official
// It changes nothing and costs nothing. Run it before changing the list, and now and then besides: pages move. Some sites
// turn a script away (MoneyHelper does): those are listed too, to be opened by hand in a browser. Ends in an error where one
// has gone or lost its number, and where one has moved, so that the list is given its new address.
import { everyAddress, SEEN } from '../service/official.mjs';
import { HOLIDAYS, HOLIDAYS_AT } from '../site/js/open.js';
import { readPage } from './page-read.mjs';

const AT_ONCE = 4;
const digits = (words) => words.replace(/\D/g, '');

/** What came of opening one: 'stands', 'refused' (to a script), 'moved', 'no number', 'other hours' or 'gone', and what to say of it. */
async function look({ url, numbers, hours }) {
  let res;
  try {
    const read = () => readPage(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; official page check)', accept: 'text/html' } });
    res = await read().catch(read);   // one slow answer is no page gone
  } catch (err) {
    return { was: 'gone', says: err.name === 'TimeoutError' ? 'did not answer' : (err.cause?.code ?? err.message) };
  }
  if (res.status === 403 || res.status === 429) return { was: 'refused', says: `answered ${res.status} to a script` };
  if (!res.ok) return { was: 'gone', says: `answered ${res.status}` };
  // a page says a number with spaces, dots or none, and in a link to ring it: its digits, as they stand together, are what is looked for
  const page = res.words.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/&nbsp;|&#160;/g, ' '), all = page.match(/\+?\d[\d ().-]*/g)?.map(digits) ?? [];
  const home = (number) => digits(number).replace(/^\+?44/, '');   // a number of ours as it is rung from abroad is the same one, whichever way its page says it
  const lost = numbers.filter((number) => !all.some((said) => said.includes(number.startsWith('+44') ? home(number) : digits(number))));
  if (lost.length) return { was: 'no number', says: `no longer shows ${lost.join(' or ')}` };
  const words = page.replace(/<[^>]*>/g, ' ').replace(/&ndash;|&#8211;/g, '\u2013').replace(/&amp;/g, '&').replace(/\s+/g, ' '), other = hours.filter((said) => !words.includes(said));
  if (other.length) return { was: 'other hours', says: `no longer says it is open "${other.join('" or "')}"` };
  const plain = (address) => address.replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/$/, '');
  return plain(res.url) === plain(url) ? { was: 'stands' } : { was: 'moved', says: `is now ${res.url}` };
}

const every = everyAddress(), came = [];
await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (every.length) { const one = every.shift(); came.push({ ...one, ...(await look(one)) }); } }));
const of = (was) => came.filter((one) => one.was === was);
for (const { url, says } of [...of('gone'), ...of('no number'), ...of('other hours'), ...of('moved')]) console.log(`MEND ${url} ${says}`);
for (const { url, numbers, says } of of('refused')) console.log(`open by hand: ${url} ${says}${numbers.length ? `; it should show ${numbers.join(' and ')}` : ''}`);
console.log(`${of('stands').length} of ${came.length} pages stand, and show the numbers read on them (last read ${SEEN})`);
// one GOV.UK has no more, or has besides, up to the last kept here: this list stops being enough a few months before that
let days = 0;
try {
  const now = JSON.parse((await readPage(HOLIDAYS_AT)).words), today = new Date().toISOString().slice(0, 10), soon = new Date(Date.now() + 120 * 24 * 3600_000).toISOString().slice(0, 10);
  for (const [nation, { events }] of Object.entries(now)) {
    const kept = HOLIDAYS[nation];
    if (!kept) continue;
    const theirs = events.map(({ date }) => date).filter((date) => date >= today && date <= kept.at(-1)), wrong = [...theirs.filter((date) => !kept.includes(date)), ...kept.filter((date) => date >= today && !theirs.includes(date))];
    if (kept.at(-1) < soon) wrong.push(`and none after ${kept.at(-1)}`);
    if (wrong.length) console.log(`MEND the bank holidays of ${nation}: ${wrong.join(', ')}`);
    days += wrong.length;
  }
} catch (err) {
  console.log(`the bank holidays could not be read: ${err.message}`);
}
if (of('gone').length + of('no number').length + of('other hours').length + of('moved').length + days) process.exitCode = 1;
