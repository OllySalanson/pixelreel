// The pages of letters people search for in the words that are on them ("what does tax code 1257L mean"), at /watch/<name>: its answer in a sentence and who says so, the cartoon, every word of it under
// its picture, what else it may say, and the box to put your own in. They are laid out as an answer's page is (lasting.mjs), but all of one is here, its voice too (reels/<name>).
//
// Every line on one, said or written, was held to the pages it names on the day it says, by somebody who did not write it. Money and dates change, each April above all: hold each to
// them again then, change `on`, and only then the words (docs/service.md, "Letters people search for").
import { readFileSync } from 'node:fs';
import { lengthOf } from './reels.mjs';
import { stillOf } from './still.mjs';

const GOV = 'https://www.gov.uk';
/** Each letter: `says`, what a search shows under its name; `over` and `more`, what else it may say, each [heading, words]; `from`, the pages it was held to, the first the one its answer is from; `on`, the day it was; `since`, the day its page began. */
const PAGES = {
  'what-does-tax-code-1257l-mean': {
    since: '2026-12-29', on: '2026-12-29',
    says: 'It means you can have £12,570 a year before you pay any income tax. What the number and the L are, and what M1, W1 or X after it means.',
    over: 'Not quite what yours says?',
    more: [
      ['1257L M1, 1257L W1 or 1257L X', 'An emergency code. Some payslips say NONCUM for it. Each payday is taxed by itself, without looking at the rest of the year. Started a new job? Give it the P45 from your old one. No P45? Ask your old job for it. The new code can take up to 35 days from when you start. Still wrong after that? Check it on GOV.UK, and put your details right there. If it came with a State Pension or a benefit from work, such as a company car, it can last until the tax year ends in April.'],
      ['S1257L or C1257L', 'The same, at Scotland\'s rates (S) or Wales\'s (C).'],
      ['A smaller number, such as 1100L', 'Something has been taken off your £12,570 first, such as the cost of medical insurance from work. 1100L means £11,000.'],
      ['BR', 'All the pay from this job or pension is taxed at the basic rate, 20%. It is often a second job. Only one job? Check it.'],
      ['0T', 'Your £12,570 is used up somewhere else, or a new job does not have the details it needs yet.'],
      ['K at the front', 'You have more to be taxed on, such as tax owed from before or a company car, than your £12,570 covers.']
    ],
    from: [['GOV.UK, on what your tax code means', `${GOV}/tax-codes/what-your-tax-code-means`], ['on emergency tax codes', `${GOV}/tax-codes/emergency-tax-codes`], ['where you check yours', `${GOV}/check-income-tax-current-year`]]
  },
  'what-is-a-p800-letter': {
    since: '2026-12-29', on: '2026-12-29',
    says: 'It is HMRC\'s sum of your tax for a year that is over: you paid too much, or too little. How a refund comes, and what happens if you owe.',
    over: 'What else people ask',
    more: [
      ['When do they come?', 'Between June and the end of November, about the tax year that ended in April.'],
      ['Who does not get one?', 'Anybody who does a tax return every year. Theirs is put right there.'],
      ['How long does a cheque take?', 'If the letter says you will get one, it comes within 14 days of the date on the letter. If you ask HMRC for one, within six weeks.'],
      ['What if I owe £3,000 or more?', 'You may get a different letter, called a Simple Assessment. You can get one for less, too, such as for tax on your State Pension. It says how to pay and by when. If its numbers look wrong, tell HMRC within 60 days of the date on it, and still pay on time unless HMRC says you can wait.'],
      ['Is my letter real?', 'GOV.UK has a list of many of the letters HMRC sends, and what each one says. The P800 is on it. One that is not on it can still be real: the page says how to check.']
    ],
    from: [['GOV.UK, on paying too much or too little tax', `${GOV}/tax-overpayments-and-underpayments`], ['on a Simple Assessment', `${GOV}/understand-simple-assessment`], ['on whether a letter from HMRC is real', `${GOV}/guidance/check-if-a-letter-youve-received-from-hmrc-is-genuine`], ['on texts that pretend to be HMRC', `${GOV}/guidance/identify-hmrc-related-scam-phone-calls-emails-and-text-messages`]]
  },
  'why-does-dwp-say-i-owe-money': {
    since: '2026-12-29', on: '2026-12-29',
    says: 'Usually it thinks you were paid too much benefit. It can be wrong. What to look for in the letter, how to ask them to look again, and what to do if you cannot pay.',
    over: 'What else people ask',
    more: [
      ['What if it was their mistake?', 'With Universal Credit, and new style JSA or ESA, DWP can still ask for the money back. With most other benefits you should not have to repay its own mistake, if you told it everything it needed to know, so ask it to look again. Paid twice for the same days? It can ask for that back.'],
      ['What if I write, and it is late?', 'A letter has to reach them within the month. After a month, say why you are late. After 13 months it is usually too late.'],
      ['What if they still say no?', 'You can appeal to a tribunal, which does not belong to DWP. It is free, and you usually have one month from their answer. Citizens Advice can help you, for free.'],
      ['Do I still pay while they look again?', 'With Universal Credit, and new style JSA or ESA, yes. With other benefits, DWP\'s own rules say it should stop, if you asked in time. If it goes on, ask it to stop.'],
      ['Is it about Carer\'s Allowance?', 'Did your pay go up and down? DWP is looking again at some of those debts, from between 10 April 2015 and 2 September 2025. Yours may be made smaller, or cancelled, and you may get back what you have paid. You need not ask for that: DWP will get in touch. What you pay now does not stop while you wait for that. Think it is wrong? Still ask within the month: then it should.'],
      ['Is my letter real?', 'It can be, even from a firm you do not know. DWP passes some of these debts to debt collectors, and GOV.UK has a list of the ones it uses. Not sure? Ring DWP on the number GOV.UK gives, not the one on the letter.'],
      ['What else could it be for?', 'An old Social Fund loan, or an advance you were paid. Tax credits? If they look wrong, ask HMRC. Housing Benefit? Ask your council.'],
      ['Is it the same all over the UK?', 'For a letter from DWP, yes in England, Scotland and Wales. Live in Northern Ireland? You appeal in a different way. Social Security Scotland, and the Department for Communities in Northern Ireland, have their own ways and their own dates too. Follow the ones in their letter.'],
      ['What if I have other debts too?', 'A debt charity will look at all of them with you, for free. GOV.UK has a list of them.']
    ],
    from: [['GOV.UK, on being paid too much benefit', `${GOV}/benefit-overpayments`], ['on asking them to look again', `${GOV}/mandatory-reconsideration`], ['on appeals', `${GOV}/appeal-benefit-decision`], ['on Carer\'s Allowance', `${GOV}/carers-allowance`], ['and which of those debts are looked at again', `${GOV}/government/news/unpaid-carers-impacted-by-unclear-guidance-to-have-debts-cancelled`], ['on tax credits', `${GOV}/tax-credits-overpayments`], ['on Housing Benefit', `${GOV}/housing-benefit`], ['on free help with debt', `${GOV}/debt-advice`], ['on when DWP stops collecting', `${GOV}/government/publications/benefit-overpayment-recovery-staff-guide/benefit-overpayment-recovery-guide`], ['on how DWP collects debts', `${GOV}/government/publications/dwp-debt-management-performance-data/dwp-debt-management-customer-service-standards`], ['Carers UK, on paying while they look again at those', 'https://www.carersuk.org/help-and-advice/financial-support/carers-allowance/support-with-overpayments-carers-allowance/'], ['and National Debtline, on older benefits paid by mistake', 'https://nationaldebtline.org/get-information/guides/dwp-legacy-benefit-overpayments-ew/']]
  }
};

/** The letters with a page of their own, by the name in its address. */
export const LETTERS = Object.keys(PAGES);

const read = (name, file) => JSON.parse(readFileSync(new URL(`../reels/${name}/${file}`, import.meta.url), 'utf8'));

/** Every letter read so far, by its name: its files are part of the build, and a drawing is a lot to read for each visitor. */
const known = new Map();
/** Letter `name`'s page: { question, scenes, reel, seconds, says, since, on, over, more, from }, `reel` as it is played and `seconds` how long, its pauses too, or null where there is none of that name. */
export function letterOf(name) {
  if (!Object.hasOwn(PAGES, name)) return null;
  if (!known.has(name)) {
    const reel = read(name, 'reel.json'), { from, ...page } = PAGES[name];
    known.set(name, { ...page, from: from.map(([said, url]) => ({ name: said, url })), question: reel.title, scenes: reel.scenes, reel, seconds: lengthOf(reel, read(name, 'audio/manifest.json')) });
  }
  return known.get(name);
}

/** How many pixels each cell of a drawing is in a still of it: as an answer's (lasting.mjs), 856 by 488. */
const STILL = 8;
/** The still of scene `n` (from 1) of letter `name`, as a PNG, or null where it has no such scene. */
export function letterStill(name, n) {
  const picture = letterOf(name)?.scenes[n - 1]?.picture;
  return picture?.type === 'drawn' ? stillOf(picture, STILL) : null;
}
