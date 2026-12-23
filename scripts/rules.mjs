#!/usr/bin/env node
// Opens the official page of every rule a writer or the fact check is told (service/rules.mjs), and says which has gone or no longer says it:
//   npm run rules
// It changes nothing and costs nothing. Run it now and then, and before changing the list: a rule told after it has
// changed again is worse than none. Ends in an error where a page has gone, or no longer has the words its rule was read from.
import { RULES_NOW, RULES_SEEN, RULES_WHEN } from '../service/rules.mjs';

const RULES = [...RULES_NOW, ...RULES_WHEN];
const PATIENCE_MS = 20_000;
const plain = (words) => words.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&(nbsp|#160|#xa0);/gi, ' ').replace(/&(rsquo|lsquo|apos|#39|#x27|#8217|#8216);/gi, "'").replace(/&pound;|&#163;/gi, '£').replace(/&[lr]dquo;|[\u201c\u201d]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').toLowerCase();

const read = (page) => fetch(page, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; official page check)', accept: 'text/html,application/xhtml+xml,*/*;q=0.5' }, signal: AbortSignal.timeout(PATIENCE_MS) });

const came = await Promise.all(RULES.map(async ({ id = 'told to every reel', page, shows }) => {
  try {
    const res = await read(page).catch(() => read(page));   // one slow answer is no page gone
    if (!res.ok) return `MEND ${id}: ${page} answered ${res.status}`;
    return plain(await res.text()).includes(plain(shows)) ? null : `MEND ${id}: ${page} no longer says "${shows}"`;
  } catch (err) {
    return `MEND ${id}: ${page} ${err.name === 'TimeoutError' ? 'did not answer' : err.cause?.code ?? err.message}`;
  }
}));
const wrong = came.filter(Boolean);
for (const line of wrong) console.log(line);
console.log(`${RULES.length - wrong.length} of ${RULES.length} pages still say the rule told from them (last read ${RULES_SEEN})`);
if (wrong.length) process.exitCode = 1;
