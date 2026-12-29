#!/usr/bin/env node
// Says which of the UK's figures a writer is told (service/uk-figures.mjs) have run out, or do in the next 14 days, and where to read the new ones:
//   npm run figures                 as of today
//   npm run figures -- 2027-03-20   as of another day
// It opens no page and changes nothing: npm run rules reads the pages. Ends in an error where there is one to read again.
import { dayIn } from '../service/today.mjs';
import { FIGURES, figuresDue } from '../service/uk-figures.mjs';

const day = process.argv[2] ?? dayIn();
if (!/^\d{4}-\d\d-\d\d$/.test(day) || Number.isNaN(Date.parse(day))) throw new Error(`Not a day: ${day}. Write it as 2027-03-20.`);
const due = figuresDue(day), next = FIGURES.map(({ until }) => until).filter((until) => until >= day).sort()[0];
for (const line of due) console.log(line);
console.log(`${FIGURES.length - due.length} of ${FIGURES.length} UK figures need nothing on ${day}${next ? `; the next last day is ${next}` : ''}`);
if (due.length) process.exitCode = 1;
