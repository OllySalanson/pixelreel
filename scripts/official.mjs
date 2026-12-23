#!/usr/bin/env node
// Opens every official page a reel's page can send somebody to, and every page a number to ring was read on
// (service/official.mjs), and says which have gone, have moved, or no longer show their number:
//   npm run official
// It changes nothing and costs nothing. Run it before changing the list, and now and then besides: pages move. Some sites
// turn a script away (MoneyHelper does): those are listed too, to be opened by hand in a browser. Ends in an error where one
// has gone or lost its number, and where one has moved, so that the list is given its new address.
import { everyAddress, SEEN } from '../service/official.mjs';

const AT_ONCE = 4, PATIENCE_MS = 20_000;
const digits = (words) => words.replace(/\D/g, '');

/** What came of opening one: 'stands', 'refused' (to a script), 'moved', 'no number' or 'gone', and what to say of it. */
async function look({ url, numbers }) {
  let res;
  try {
    res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; official page check)', accept: 'text/html' }, signal: AbortSignal.timeout(PATIENCE_MS) });
  } catch (err) {
    return { was: 'gone', says: err.name === 'TimeoutError' ? 'did not answer' : (err.cause?.code ?? err.message) };
  }
  if (res.status === 403 || res.status === 429) return { was: 'refused', says: `answered ${res.status} to a script` };
  if (!res.ok) return { was: 'gone', says: `answered ${res.status}` };
  // a page says a number with spaces, or none, and in a link to ring it: its digits, as they stand together, are what is looked for
  const page = (await res.text()).replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/&nbsp;|&#160;/g, ' '), all = page.match(/\+?\d[\d ()-]*/g)?.map(digits) ?? [];
  const lost = numbers.filter((number) => !all.some((said) => said.includes(digits(number))));
  if (lost.length) return { was: 'no number', says: `no longer shows ${lost.join(' or ')}` };
  const plain = (address) => address.replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/$/, '');
  return plain(res.url) === plain(url) ? { was: 'stands' } : { was: 'moved', says: `is now ${res.url}` };
}

const every = everyAddress(), came = [];
await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (every.length) { const one = every.shift(); came.push({ ...one, ...(await look(one)) }); } }));
const of = (was) => came.filter((one) => one.was === was);
for (const { url, says } of [...of('gone'), ...of('no number'), ...of('moved')]) console.log(`MEND ${url} ${says}`);
for (const { url, numbers, says } of of('refused')) console.log(`open by hand: ${url} ${says}${numbers.length ? `; it should show ${numbers.join(' and ')}` : ''}`);
console.log(`${of('stands').length} of ${came.length} pages stand, and show the numbers read on them (last read ${SEEN})`);
if (of('gone').length + of('no number').length + of('moved').length) process.exitCode = 1;
