// What a reel says of a rule: as it is today, and only of the places it is so in. The website's writer said banks charge
// overdraft fees, banned in April 2020, in three reels out of three, and "in England and Wales, prison is possible" of council tax, which Wales
// ended in April 2019 (23 Dec 2026). Told only to ask whether a rule still stands, whoever has the last word on the facts caught
// the council tax line 2 times in 7: what it remembered was the old rule too. So those a reel got wrong are written down here, for
// both writers, Claude in a chat (formatGuide) and the fact check (facts.mjs).
import { countryOf } from '../site/js/place.js';
import { dayIn } from './today.mjs';
import { FIGURES } from './uk-figures.mjs';

/** The rules reels have told as they once were: what is `so`, and the `page` it is from. Add one only from the page of whoever makes the rule or of its law, and take it out if it changes. */
export const RULES_NOW = [
  { so: 'using an overdraft in the UK costs interest, never a daily, monthly or other fixed fee, which ended in April 2020 (a payment the bank refuses may still cost a fee)', page: 'https://www.fca.org.uk/news/press-releases/fca-confirms-biggest-shake-up-overdraft-market', shows: 'calling an end to fixed daily or monthly charges' },
  { so: 'prison for not paying council tax is possible in England only: Wales ended it in April 2019, and Scotland does not have it', page: 'https://www.legislation.gov.uk/wsi/2019/220/made/data.html', shows: 'after “a billing authority” insert “in England”' }
];

const KNOWN = `These are often told the old way: ${RULES_NOW.map(({ so }) => so).join('; ')}.`;
const PARTS = 'England, Wales, Scotland and Northern Ireland each make their own law on councils, homes, health and schools';

/** How a reel tells a rule: part of what makes a good one, wherever the stage is told of (formatGuide). */
export const STILL_SO = `Tell a rule, a right, a punishment, a fee or a limit as it is today, never as it once was, and only of the places it is so in: ${PARTS}, so say "the UK" or "England and Wales" only where you are sure of each. Leave out one you are not sure still stands. ${KNOWN}`;

/** What the quick look at a reel's facts asks of each, as one of the things it looks hardest at. */
export const RULE_ASKED = `a rule, a right, a punishment, a fee or a limit: is it still so on the day the question was asked, or was it ended or changed since, and is it so in every part of the place the line names? ${PARTS}: of a line that says "the UK", "Britain" or "England and Wales", ask it of each part by itself. ${KNOWN}`;

/** What whoever has the last word is told of them. A line may know a newer rule than its reader does: "from your first day in a job", of paternity leave, was made 26 weeks (warnings.mjs has the rest of that day). */
export const RULE_JUDGED = `A rule, a right, a punishment, a fee or a limit has to be so on the day the question was asked, and in every part of the place the line names: ${PARTS}. One that has been banned or ended is not so, and one said of "the UK", "Britain" or "England and Wales" is not so where one of them has ended it: name the part it is true of instead. ${KNOWN} But what you remember may itself be the old rule: where the line gives a newer one than you know, leave it.`;

/** When every rule here was last read on its page. */
export const RULES_SEEN = '2026-12-29';

/**
 * Rules that changed lately, or that a reel left out, and that few questions touch: told only of a question or a reel that does (`about`, any
 * word of its subject, wide, as one that does not fit does no harm), in the request, so no other reel pays for them, and none kept ready
 * (saved.mjs) is made again for one. Told that a line may know a newer rule than its reader, the fact check still made six months to go to a
 * tribunal three again, twelve weeks after they became six, and took smoked salmon off what to cook first in pregnancy (23 Dec 2026). Add one
 * only once a reel, or the check, was seen to get it wrong: `so` with its dates, not "now", as it is said for years, and `shows`, words its page must still have (npm run rules).
 */
export const RULES_WHEN = [
  { id: 'lost job', about: /\b(jobs?|sack(ed|ing)?|redundan\w*|lay(ing)? off|laid off|let(ting)? (me|him|her|us) go|dismiss\w*|fired|unemploy\w*|out of work|benefits?|dole|jsa|jobseekers?)\b/,
    so: 'Losing a job in Great Britain: besides Universal Credit there is New Style Jobseeker\'s Allowance, for somebody who was an employee and paid National Insurance over the last two to three years. Their savings, and a partner\'s, do not count against it. It lasts up to 182 days, and may be had with Universal Credit or instead of it. Name both to anybody who asks what they can get.',
    page: 'https://www.gov.uk/jobseekers-allowance/eligibility', shows: 'your partner’s savings will not affect your claim' },
  { id: 'pregnancy food', about: /\b(pregnan\w*|pregers|preggers|preggo|expecting|trimester|(baby|my|her) bump|mum to be|(weeks?|wks?|months?|mths?) (gone|preg\w*))\b/,
    so: 'Food in pregnancy: the NHS list of what to be careful with has cold-smoked and cured fish, such as smoked salmon, and cold cured meats, such as salami, chorizo and prosciutto: each is safe only once cooked until steaming hot. Name both wherever you say what to avoid.',
    page: 'https://www.nhs.uk/pregnancy/keeping-well/foods-to-avoid/', shows: 'cold-smoked and cured fish, like smoked salmon' },
  { id: 'savings', about: /^(?=.*\b(banks?|building societ\w*|savings?|money|cash|deposits?|credit unions?|isas?)\b).*\b(safe\w*|bust|fail\w*|collaps\w*|crash\w*|go(es|ing)? under|protect\w*|cover(ed)?|guarantee\w*|lose|loose|fscs)\b/,
    so: 'Savings in a UK bank, building society or credit union that fails: the FSCS protects up to £120,000 for each person with each firm. It was £85,000 until 30 November 2025.',
    page: 'https://www.fscs.org.uk/what-we-cover/banks-building-societies-credit-unions/', shows: '£120,000' },
  { id: 'fraud', about: /\b(scam\w*|fraud\w*|con(ned| ?man| ?men| artists?)|phish\w*|hack\w*|ripped off|tricked|duped|action fraud|(card|bank) details|redelivery|safe account|crypto|blocked me|(sent|paid|pay|gave|give|transfer\w*|lost|put|moved|charged|took)\b.{0,60}(£ ?\d|\b(\d+ ?(quid|pounds?|grand)|money|savings|deposit|vouchers?|gift cards?)\b)|(money|quid|pounds|savings|account|site|website|seller|bloke)\b.{0,30}\b(gone|taken|stolen|missing|vanished|dis+ap+eared|emptied)\b)|£ ?\d\w* .{0,20}\b(gone|taken|stolen|missing)\b/,
    so: 'Reporting fraud or an online scam: in England and Wales it is to Report Fraud, on 0300 123 2040 or online, the service that replaced Action Fraud in 2025; in Scotland, to Police Scotland, on 101. Never send anybody to Action Fraud.',
    page: 'https://www.gov.uk/report-suspicious-emails-websites-phishing', shows: 'Contact Report Fraud' },
  { id: 'unfair dismissal', about: /\b(sack\w*|dismiss\w*|fired|firing|get rid of|let(ting)? (me|him|her|us|people|staff) go|redundan\w*|unfair\w*|jobs?|worked|working (here|there|for|at)|at work|workplace|boss|employ\w*|probation)\b/,
    so: 'Unfair dismissal in Great Britain: most employees are protected only once they have worked there for 2 years, where the job ends before 1 January 2027, and for 6 months where it ends on or after that day. Some reasons, such as pregnancy, are unfair from the first day.',
    page: 'https://www.acas.org.uk/dismissals/law-changes', shows: 'an \'effective date of termination\' of 1 January 2027 or later' },
  { id: 'tribunal', about: /\b(tribunals?|acas|unfair\w*|discriminat\w*|(old|ex|former) (boss|employer|work)|(sue|suing|claim against|take) (\w+ ){0,3}(boss|employer|work))\b/,
    so: 'Time to claim at an employment tribunal in Great Britain: 6 months less a day for a problem that happened on or after 1 October 2026; before that, 3 months less a day for most claims. Acas must be told first, inside that time.',
    page: 'https://www.acas.org.uk/employment-tribunal-time-limits', shows: 'If your problem happened before 1 October 2026' },
  { id: 'paternity', about: /\bpaternity\b|^(?=.*\b(dad|father|partner|husband|wife|girlfriend|boyfriend)s?\b)(?=.*\b(baby|birth|born|pregnan\w*)\b).*\b(time|days?|weeks?) off\b/,
    so: 'Paternity in Great Britain: an employee may take Paternity Leave from the first day of a job. Statutory Paternity Pay is not from the first day: it needs at least 26 weeks with that employer by the 15th week before the baby is due, and earnings over a set amount.',
    page: 'https://www.gov.uk/paternity-pay-leave/eligibility', shows: 'You’re eligible for Paternity Leave from the first day of employment' }
];

const plain = (words) => String(words ?? '').toLowerCase().replace(/['\u2018\u2019`]/g, '').replace(/[^\p{L}\p{N}£]+/gu, ' ').trim();

/**
 * Those of RULES_WHEN, and of the UK's figures (uk-figures.mjs), that `words`, a question or a reel's, touch: none for a `place` outside the UK, as each is a
 * rule of the UK. A figure whose last day has passed `at` this time is none of them, so a question about it goes back to being looked up by itself.
 */
export function rulesFor(words, place = null, at = Date.now()) {
  if (place && countryOf(place) !== 'GB') return [];
  const said = plain(words), day = dayIn(at);
  return [...RULES_WHEN, ...FIGURES.filter(({ until }) => day <= until)].filter(({ about }) => about.test(said));
}

/** What both looks at a reel's facts are told of them, after its question, or "" where `words` touch none: each remembers the old rule, and would mend a right line back to it. */
export function rulesJudged(words, place = null, at = Date.now()) {
  const rules = rulesFor(words, place, at).map(({ so }) => `- ${so}`);
  return rules.length ? `These rules are so on the day it was asked, read on their official pages, and may be newer than what you learnt:\n${rules.join('\n')}\nA line that agrees with one is right: never question it, nor mend it to what you remember. A line that goes against one is wrong. No line is wrong for leaving one out.` : '';
}

/**
 * What the writer of a reel is told of them, as part of its request, or "" for a question in `words` that touches none. A figure is told only of a question
 * known to be asked in the UK, as one from nobody knows where is answered for anyone in any country; and with it, leave to write at once.
 */
export function rulesLine(words, place = null, at = Date.now()) {
  const told = rulesFor(words, place, at).filter((rule) => place || !FIGURES.includes(rule)), rules = told.map(({ so }) => `- ${so}`);
  const enough = told.some((rule) => FIGURES.includes(rule)) ? ' Where they give all that the answer needs of what changes, nothing is to be looked up: write the reel.' : '';
  return rules.length ? `These are so now, read on their official pages, and may be newer than what you learnt. Where the answer needs one, say it as it is here, only as much of it as answers what was asked; leave out any that does not belong, and never say that you were told it.${enough}\n${rules.join('\n')}` : '';
}
