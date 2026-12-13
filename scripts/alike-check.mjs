#!/usr/bin/env node
// Puts the pairs in test/fixtures/alike-pairs.json to the real Claude, as the service would
// (service/alike.mjs): every question asked before is kept, the free step picks the few most
// like each typed one, and Claude Haiku says which of those, if any, asks the same. It says
// which pairs went wrong and what the checks cost (about a fiftieth of a cent each, so a cent
// or so a run). Run it after any change to JUDGE or the model:
//   ANTHROPIC_API_KEY=... node scripts/alike-check.mjs
import { readFile } from 'node:fs/promises';
import { createJudge, likely, wordsOf } from '../service/alike.mjs';
import { tidy } from '../service/saved.mjs';

const pairs = JSON.parse(await readFile(new URL('../test/fixtures/alike-pairs.json', import.meta.url), 'utf8'));
const kept = [...new Set([...pairs.same, ...pairs.different].map(([before]) => tidy(before)))].map((question) => ({ question, words: wordsOf(question) }));
const judge = createJudge({ log: () => {} });
let wrong = 0, checks = 0, cents = 0;
for (const [want, list] of [['same', pairs.same], ['different', pairs.different]]) {
  for (const [before, typed] of list) {
    const few = likely(wordsOf(typed), kept.filter((one) => one.question !== tidy(typed)));
    let got = 'different', note = 'not close enough to ask';
    if (few.length) {
      const judged = await judge(typed, few.map((one) => one.question));
      if (!judged) { console.log(`?  ${typed}: the check could not be made`); wrong += 1; continue; }
      checks += 1;
      cents += judged.cents;
      const chosen = few[judged.same]?.question ?? null;
      got = chosen === tidy(before) ? 'same' : 'different';
      note = chosen ? `said the same as "${chosen}"` : `none of ${few.length} the same`;
      if (chosen && chosen !== tidy(before)) got = 'wrong one';
    }
    const right = got === want;
    if (!right) wrong += 1;
    console.log(`${right ? 'ok' : 'NO'} ${want.padEnd(9)} "${typed}" | "${before}": ${note}`);
  }
}
console.log(`\n${wrong ? `${wrong} wrong` : 'all right'}, ${checks} checks, ${cents.toFixed(4)} cents in all, ${checks ? (cents / checks).toFixed(4) : 0} a check`);
process.exitCode = wrong ? 1 : 0;
