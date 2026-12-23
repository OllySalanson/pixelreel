// What a reel says of a rule: as it is today, and only of the places it is so in. The website's writer said banks charge
// overdraft fees, banned in April 2020, in three reels out of three, and "in England and Wales, prison is possible" of council tax, which Wales
// ended in April 2019 (23 Dec 2026). Told only to ask whether a rule still stands, whoever has the last word on the facts caught
// the council tax line 2 times in 7: what it remembered was the old rule too. So those a reel got wrong are written down here, for
// both writers, Claude in a chat (formatGuide) and the fact check (facts.mjs).

/** The rules reels have told as they once were: what is `so`, and the `page` it is from. Add one only from the page of whoever makes the rule or of its law, and take it out if it changes. */
export const RULES_NOW = [
  { so: 'using an overdraft in the UK costs interest, never a daily, monthly or other fixed fee, which ended in April 2020 (a payment the bank refuses may still cost a fee)', page: 'https://www.fca.org.uk/news/press-releases/fca-confirms-biggest-shake-up-overdraft-market' },
  { so: 'prison for not paying council tax is possible in England only: Wales ended it in April 2019, and Scotland does not have it', page: 'https://www.legislation.gov.uk/wsi/2019/220/made/data.html' }
];

const KNOWN = `These are often told the old way: ${RULES_NOW.map(({ so }) => so).join('; ')}.`;
const PARTS = 'England, Wales, Scotland and Northern Ireland each make their own law on councils, homes, health and schools';

/** How a reel tells a rule: part of what makes a good one, wherever the stage is told of (formatGuide). */
export const STILL_SO = `Tell a rule, a right, a punishment, a fee or a limit as it is today, never as it once was, and only of the places it is so in: ${PARTS}, so say "the UK" or "England and Wales" only where you are sure of each. Leave out one you are not sure still stands. ${KNOWN}`;

/** What the quick look at a reel's facts asks of each, as one of the things it looks hardest at. */
export const RULE_ASKED = `a rule, a right, a punishment, a fee or a limit: is it still so on the day the question was asked, or was it ended or changed since, and is it so in every part of the place the line names? ${PARTS}: of a line that says "the UK", "Britain" or "England and Wales", ask it of each part by itself. ${KNOWN}`;

/** What whoever has the last word is told of them. A line may know a newer rule than its reader does: "from your first day in a job", of paternity leave, was made 26 weeks (warnings.mjs has the rest of that day). */
export const RULE_JUDGED = `A rule, a right, a punishment, a fee or a limit has to be so on the day the question was asked, and in every part of the place the line names: ${PARTS}. One that has been banned or ended is not so, and one said of "the UK", "Britain" or "England and Wales" is not so where one of them has ended it: name the part it is true of instead. ${KNOWN} But what you remember may itself be the old rule: where the line gives a newer one than you know, leave it.`;
