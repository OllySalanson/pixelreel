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
      ['Why is my pay short this month?', 'M1, W1 or X after your code may be why. Usually your tax goes by the whole tax year so far, so weeks with little or no pay bring it down. With one of those after it, each payday is taxed as if you were paid that much all year, and the weeks before do not count. So you may have paid too much. If you did, you get it back, usually in your pay, once HMRC has your details and has put your code right.'],
      ['1257L M1, 1257L W1 or 1257L X', 'An emergency code. Some payslips say NONCUM for it. Each payday is taxed by itself, without looking at the rest of the year. Started a new job? Give it the P45 from your old one. No P45? Ask your old job for it. The new code can take up to 35 days from when you start. Still wrong after that? Check it on GOV.UK, and put your details right there. If it came with a State Pension or a benefit from work, such as a company car, it can last until the tax year ends in April.'],
      ['Two jobs, or a job and a pension: do both get it?', 'Usually not. You have one £12,570 for the year, not one for each. As a rule it goes on one of them, and the other has a code such as BR. Is 1257L on both? You may be paying too little now, and have to pay it later: check them on GOV.UK. A State Pension has no code of its own. The tax on it is usually taken from your job or your other pension, so the number in that code is smaller.'],
      ['S1257L or C1257L', 'The same, at Scotland\'s rates (S) or Wales\'s (C).'],
      ['A smaller number, such as 1100L', 'Something has been taken off your £12,570 first, such as the cost of medical insurance from work. 1100L means £11,000.'],
      ['BR', 'All the pay from this job or pension is taxed at the basic rate, 20%. It is often a second job. Only one job? Check it.'],
      ['0T', 'Your £12,570 is used up somewhere else, or a new job does not have the details it needs yet.'],
      ['K at the front', 'You have more to be taxed on, such as tax owed from before or a company car, than your £12,570 covers.']
    ],
    from: [['GOV.UK, on what your tax code means', `${GOV}/tax-codes/what-your-tax-code-means`], ['on tax and pensions', `${GOV}/tax-on-pension/how-your-tax-is-paid`], ['on emergency tax codes', `${GOV}/tax-codes/emergency-tax-codes`], ['on tax you paid too much of', `${GOV}/tax-codes/if-youve-paid-too-much-or-too-little-tax`], ['where you check yours', `${GOV}/check-income-tax-current-year`]]
  },
  'what-is-a-p800-letter': {
    since: '2026-12-29', on: '2026-12-29',
    says: 'It is HMRC\'s sum of your tax for a year that is over: you paid too much, or too little. How a refund comes, and what happens if you owe.',
    over: 'What else people ask',
    more: [
      ['Is my letter real?', 'HMRC does send a letter called a P800. GOV.UK says what is in one: the tax you needed to pay, the tax you did pay, whether you owe any or are due some back, and what happens next. To check yours, do not use a link in a text or an email. Go to GOV.UK yourself, and sign in to your tax account, or ring HMRC on the number GOV.UK gives.'],
      ['When do they come?', 'Between June and the end of November, GOV.UK says, about the tax year that ended in April. Did yours come at another time? Ask HMRC if it is real before you do what it says.'],
      ['Who does not get one?', 'Anybody who does a tax return every year. Theirs is put right there.'],
      ['I am owed money, but it does not say how I get it. What do I do?', 'Go to GOV.UK yourself, and look for "If your tax calculation letter (P800) says you\'re due a refund". You can ask for it there with the number on your P800 and your National Insurance number. Or ask in your personal tax account or the HMRC app, if you have a UK bank account. Or ring HMRC, on the number GOV.UK gives.'],
      ['How long does a cheque take?', 'If the letter says you will get one, it comes within 14 days of the date on the letter. If you ask HMRC for one, within six weeks.'],
      ['I owe tax. Do I do anything, or does it just happen?', 'If your letter is a P800, mostly it just happens, as long as you owe less than £3,000 and have a job or a pension that tax is taken from. HMRC changes your tax code, and takes it a bit at a time, usually over 12 months from the April after. Owe £600? That is about £50 a month. If it cannot take it that way, it writes to tell you how to pay. Think the sum is wrong? Tell HMRC which numbers are wrong, and what they should be. Any other tax bill? Follow that letter, and pay by the date on it.'],
      ['What if I owe £3,000 or more?', 'You may get a different letter, called a Simple Assessment. You can get one for less, too, such as for tax on your State Pension. It says how to pay and by when. If its numbers look wrong, tell HMRC within 60 days of the date on it, and still pay on time unless HMRC says you can wait.']
    ],
    from: [['GOV.UK, on paying too much or too little tax', `${GOV}/tax-overpayments-and-underpayments`], ['on getting it back', `${GOV}/tax-overpayments-and-underpayments/if-youre-due-a-refund`], ['on owing tax', `${GOV}/tax-overpayments-and-underpayments/if-you-owe-tax`], ['on a Simple Assessment', `${GOV}/understand-simple-assessment`], ['on whether a letter from HMRC is real', `${GOV}/guidance/check-if-a-letter-youve-received-from-hmrc-is-genuine`], ['on texts that pretend to be HMRC', `${GOV}/guidance/identify-hmrc-related-scam-phone-calls-emails-and-text-messages`]]
  },
  'why-does-dwp-say-i-owe-money': {
    since: '2026-12-29', on: '2026-12-29',
    says: 'Usually it thinks you were paid too much benefit. It can be wrong. What to look for in the letter, how to ask them to look again, and what to do if you cannot pay.',
    over: 'What else people ask',
    more: [
      ['Is my letter real?', 'It can be, even from a firm you do not know. DWP passes some of these debts to debt collectors, and GOV.UK has a list of the ones it uses. Not sure? Ring DWP on the number GOV.UK gives, not the one on the letter.'],
      ['Which number do I ring?', 'GOV.UK gives them. It is right, and you want to talk about paying? DWP Debt Management. It is wrong? The office that first told you: with Carer\'s Allowance, that is the Carer\'s Allowance Unit. Is the letter from a debt collector on GOV.UK\'s list? Sort out the paying with that firm.'],
      ['What if it was their mistake?', 'With Universal Credit, and new style JSA or ESA, DWP can still ask for the money back. With most other benefits you should not have to repay its own mistake, if you told it everything it needed to know, so ask it to look again. Paid twice for the same days? It can ask for that back. You told them, and it is Universal Credit? That alone does not cancel it. But still ask them to look again if the amount or the dates look wrong.'],
      ['How much will they take each month, and when does it start?', 'On Universal Credit, normally no more than 15% of your standard allowance: that is the basic part, before anything for children or rent. The sum is worked out each month, so look at your statement, under "What we take off". On another benefit, that benefit goes down until it is paid back. It can start about a month after the date on the decision letter: ask DWP Debt Management for your day. On no benefit now? You agree with DWP what you pay each month. Do not leave the letter: if it hears nothing, it can take the money from your pay. If it is too much to live on, say so, and ask for less.'],
      ['What if I write, and it is late?', 'A letter has to reach them within the month. After a month, say why you are late. After 13 months it is usually too late.'],
      ['What if they still say no?', 'You can appeal to a tribunal, which does not belong to DWP. It is free, and you usually have one month from their answer. Citizens Advice can help you, for free.'],
      ['Do I still pay while they look again?', 'With Universal Credit, and new style JSA or ESA, yes. With other benefits, DWP\'s own rules say it should stop, if you asked in time. If it goes on, ask it to stop.'],
      ['Why was I paid too much Carer\'s Allowance?', 'It is often about pay. Now you can earn up to £204 a week and still get it. That is after tax, National Insurance and some costs. It was less before, so use the one for the dates in your letter: £196 from April 2025, £151 from April 2024, £139 from April 2023. Earn a little more than that in a week, and you may get none of it for that week. Half of what you pay into a pension can come off, and some of what you pay for care while you work. So check that those were counted.'],
      ['Is DWP looking at it again?', 'If it is about Carer\'s Allowance, and your pay went up and down, it may be. DWP is looking again at some of those debts, from between 10 April 2015 and 2 September 2025. Yours may be made smaller, or cancelled, and you may get back what you have paid. You need not ask for that: DWP will get in touch. What you pay now does not stop while you wait for that. Think it is wrong? Still ask within the month: then it should.'],
      ['What else could it be for?', 'An old Social Fund loan, or an advance you were paid. Pension Credit? Money somebody left you counts as savings. Add it to your other savings and investments, and your partner\'s. £10,000 or less in all makes no difference. More than that can bring it down, so tell the Pension Service. Tax credits? If they look wrong, ask HMRC. Housing Benefit? Ask your council.'],
      ['Is it the same all over the UK?', 'For a letter from DWP, yes in England, Scotland and Wales. Live in Northern Ireland? You appeal in a different way. Social Security Scotland, and the Department for Communities in Northern Ireland, have their own ways and their own dates too. Follow the ones in their letter.'],
      ['What if I have other debts too?', 'A debt charity will look at all of them with you, for free. GOV.UK has a list of them.']
    ],
    from: [['GOV.UK, on being paid too much benefit', `${GOV}/benefit-overpayments`], ['on asking them to look again', `${GOV}/mandatory-reconsideration`], ['on appeals', `${GOV}/appeal-benefit-decision`], ['on paying it back, and whom to ring', `${GOV}/benefit-overpayments/how-to-make-a-repayment`], ['on who can get Carer\'s Allowance', `${GOV}/carers-allowance/eligibility`], ['on what you could earn in the years before', `${GOV}/government/publications/benefit-and-pension-rates-2025-to-2026/benefit-and-pension-rates-2025-to-2026`], ['on what is taken from Universal Credit', `${GOV}/guidance/find-out-about-money-taken-off-your-universal-credit-payment`], ['on savings and Pension Credit', `${GOV}/pension-credit/eligibility`], ['and which of those debts are looked at again', `${GOV}/government/news/unpaid-carers-impacted-by-unclear-guidance-to-have-debts-cancelled`], ['on tax credits', `${GOV}/tax-credits-overpayments`], ['on Housing Benefit', `${GOV}/housing-benefit`], ['on free help with debt', `${GOV}/debt-advice`], ['on when DWP stops collecting', `${GOV}/government/publications/benefit-overpayment-recovery-staff-guide/benefit-overpayment-recovery-guide`], ['on how DWP collects debts', `${GOV}/government/publications/dwp-debt-management-performance-data/dwp-debt-management-customer-service-standards`], ['Carers UK, on paying while they look again at those', 'https://www.carersuk.org/help-and-advice/financial-support/carers-allowance/support-with-overpayments-carers-allowance/'], ['and National Debtline, on older benefits paid by mistake', 'https://nationaldebtline.org/get-information/guides/dwp-legacy-benefit-overpayments-ew/']]
  },
  'what-is-a-simple-assessment-letter': {
    since: '2026-12-29', on: '2026-12-29',
    says: 'It is a bill from HMRC for tax you still owe, with the sum already done. Why you got one, how to tell it is real, how to check it, and when to pay.',
    over: 'What else people ask',
    more: [
      ['I cannot see it in a tax account. Is it a fake?', 'It can still be real. No account yet? You can make one: look for "personal tax account" on GOV.UK. Tax from before 6 April 2024 does not show there. Or ring HMRC, on the number GOV.UK gives and not the one on the letter. GOV.UK has a page on checking a letter from HMRC, too, though it does not list every one.'],
      ['When do I have to pay?', 'Go by the day in your letter. For the tax year that ended in April 2026, a letter you got before 31 October 2026 has to be paid by 31 January 2027. One you got on or after 31 October 2026, for that year or an older one, has to be paid within three months of the date on it.'],
      ['How do I pay it safely?', 'Go to GOV.UK yourself, and look for "Pay your Simple Assessment tax bill". You can pay online, by bank transfer or by cheque. Online counts on the day you do it, at weekends too. A cheque or a transfer has to reach HMRC by the day in your letter, and some transfers take three working days, so leave time. You need the payment reference in your letter. It has 14 letters and numbers, and starts with an X. With another one, your money can go to a different bill.'],
      ['Why have I got a second one?', 'Look at the tax year on each. The same year? HMRC has heard something new, such as interest from your bank, or put a mistake right. The new letter is for the whole year, with what the first one asked for in it. Paid the first? Pay only what is left, or ask for the rest back if you paid too much. Not paid it? Pay the new one, not both. Different years? Then they are two bills.'],
      ['Why does it say I got more pension than I did?', 'With the State Pension, HMRC counts what you were due for the tax year, not what reached your bank in it. If yours began on or after 6 April 2010, and you had it all year, that is one week at the old rate and 51 weeks at the rate it went up to in the April that tax year began. Another benefit, paid every four weeks? Multiply one payment from that year by 13, not 12. Does it still not match, or is it another pension? Tell HMRC, within 60 days of the date on the letter.'],
      ['I gave my husband, wife or civil partner some of my allowance. Why does it not show?', 'The letter shows the usual allowance even so. Take £1,260 off it to get the one HMRC used. If it was given to you, look for £252 taken off your tax.'],
      ['What if I tell HMRC and it says no?', 'You get a letter that says why. You then have 30 days from the date on that one to appeal, and it tells you how.'],
      ['I do a tax return already. Why have I got one?', 'Ring HMRC, and ask it to take the Simple Assessment back. Until it says it has, the day in the letter still counts. Still send your tax return.'],
      ['What if I cannot pay?', 'Tell HMRC before the day comes, if you can. It may let you pay in monthly parts, with interest. It will ask what you earn and what you spend, and expect you to use savings and other things you own, but it does not count your pension pot as savings. Do not leave it: HMRC can collect it in other ways, such as out of your wages or your pension payments, or go to court.'],
      ['What is a PA302?', 'It is HMRC\'s own name for a Simple Assessment letter.']
    ],
    from: [['GOV.UK, on a Simple Assessment', `${GOV}/understand-simple-assessment`], ['on how and when to pay one', `${GOV}/simple-assessment`], ['on whether a letter from HMRC is real', `${GOV}/guidance/check-if-a-letter-youve-received-from-hmrc-is-genuine`], ['HMRC, on the letters it was to send in 2026', `${GOV}/government/news/hmrc-urges-customers-not-to-ignore-simple-assessment-letters`], ['on how your State Pension is taxed', `${GOV}/guidance/how-your-state-pension-is-taxed`], ['on not being able to pay', `${GOV}/difficulties-paying-hmrc`], ['and TaxAid, on getting one when you do a tax return', 'https://taxaid.org.uk/tax-information/self-assessment-tax-return/simple-assessment']]
  },
  'why-is-my-universal-credit-being-reviewed': {
    since: '2026-12-29', on: '2026-12-29',
    says: 'DWP is checking you get the right amount. It can happen to anybody on Universal Credit. What it asks for, whether your money stops, and what to do if you are stuck.',
    over: 'What else people ask',
    more: [
      ['Which bank statements, and how many?', 'Look at the message in your journal. If it does not say, ask your claim review agent there. Universal Credit looks at nearly all the money you have, in savings accounts and shared ones too, and at your partner\'s if you live together. Tell them about all of it, and let them say what counts.'],
      ['How do I send them?', 'Online, in your Universal Credit account. Not sure how, or what kind of file? Ask your claim review agent in your journal, or go to your jobcentre: they can show you. Want to post them? Ask the agent first. That is only for people who cannot use the internet, who have needs that make it very hard, or who have tried everything else.'],
      ['Somebody lent me money. Does it count?', 'It can. Money in your account counts as yours while it is there, and what you owe is not taken off it. But it is what you have in all that matters, with your partner\'s if you live together. Less than £6,000? It does not change your Universal Credit. More? You may get less, and with more than £16,000 you usually cannot get it. Tell your claim review agent what the money was, and who it came from.'],
      ['Can I cross out what is private?', 'No. The claim review agent has to see them with nothing changed. Worried about something on one? Ask your claim review agent, or Citizens Advice, which is free.'],
      ['Did my bank tell them something?', 'It could have. DWP can now make banks say when an account that Universal Credit is paid into looks as if it may not fit the rules, for example because of how much money is in it. It can say what accounts you have, shared ones too, and when they were used abroad. In that check it is not allowed to send your full statements, or say how you spend your money. People at DWP decide, not your bank. That is in England, Scotland and Wales.'],
      ['How long does it take?', 'GOV.UK does not say. Ask your claim review agent in your journal. Papers sent by post can take them ten working days to read.'],
      ['Something has changed and I never said. What now?', 'Report it in your account now, and do not wait for the phone call. The longer it is left, the more you may have to pay back, and there can be a penalty, or court. Worried? Citizens Advice can help you, for free.'],
      ['My money has stopped. What do I do?', 'Look in your journal for why, and at your to-do list. Papers missing? Send them, and tell your claim review agent. Missed the phone call? Say why, and ask if you can have another. Whatever it was for, if you think it is wrong, ask them to look again within one month of the date of the decision. Do not wait to hear about the papers or the call first. Citizens Advice can help you, for free.'],
      ['What if I am late, or they still say no?', 'After a month you can still ask them to look again if you have a good reason for being late, such as being in hospital. If they look again and still say no, you can appeal to a tribunal, usually within one month of the date on that answer.'],
      ['Is the message real?', 'Sign in to your Universal Credit account yourself, not from a link in a text. If it is real, it is in your journal there. No account online? DWP may ring, write or text. Not sure it is them? Ring Universal Credit yourself, on the number GOV.UK gives.'],
      ['Is it the same in Northern Ireland?', 'Nearly. They ask everybody for proof of who they are, and elsewhere you may be asked for it too. You have one month there as well to ask them to look again, but being late is let off only in exceptional circumstances. For free help, ask Advice NI.']
    ],
    from: [['GOV.UK, on Universal Credit reviews', `${GOV}/universal-credit-reviews`], ['on asking them to look again', `${GOV}/mandatory-reconsideration`], ['on appeals', `${GOV}/appeal-benefit-decision`], ['on telling them what has changed', `${GOV}/universal-credit/changes-of-circumstances`], ['on what money counts', `${GOV}/guidance/universal-credit-money-savings-and-investments`], ['on what banks tell DWP', `${GOV}/guidance/how-dwp-checks-benefit-eligibility-using-the-eligibility-verification-measure`], ['DWP, on what its own staff are told', 'https://data.parliament.uk/DepositedPapers/Files/DEP2024-0673/187_Universal_Credit_Claim_Review.pdf'], ['Turn2us, on being picked for one', 'https://www.turn2us.org.uk/get-support/information-for-your-situation/managing-your-universal-credit-claim/automated-claimant-reviews'], ['nidirect, on Northern Ireland', 'https://www.nidirect.gov.uk/articles/if-your-universal-credit-claim-reviewed'], ['and on disagreeing there, and who can help', 'https://www.nidirect.gov.uk/articles/who-contact-if-you-disagree-universal-credits-decision']]
  },
  'why-does-hmrc-want-a-payment-on-account': {
    since: '2026-12-29', on: '2026-12-29',
    says: 'It is part of your next tax bill, paid early, and not a fine. Why the first one makes your bill half as big again, how to make it smaller, and who does not pay it.',
    over: 'What else people ask',
    more: [
      ['When do I pay them?', 'By midnight on 31 January, and by midnight on 31 July. In 2027 both are at a weekend. By card or a Faster Payment from your bank, you can still pay on the day. Any other way, it has to reach HMRC by the Friday before: 29 January, and 30 July. A first Direct Debit takes five working days, so start sooner.'],
      ['What if I cannot pay it all?', 'Tell HMRC before the day if you can, and pay what you can. You may be able to pay the rest in monthly parts: look for "If you cannot pay your tax bill on time" on GOV.UK. It asks what you earn and spend, and expects you to use savings first. It can say no. There is interest until it is paid. In December 2026 that is 8% a year: about £7 a month on each £1,000.'],
      ['Does it happen every year?', 'Yes, while your bill is £1,000 or more, and no more than 80% of your tax is already taken some other way, from your wages, say. Each January you pay what is left of last year\'s bill, if anything, and the first half towards the next one.'],
      ['Which years does the £4,500 pay for?', 'Say it is due on 31 January 2027. £3,000 of it is for the tax year that ended in April 2026, and £1,500 is towards the one that ends in April 2027. The other £1,500 is due by 31 July 2027.'],
      ['How do I ask for smaller ones?', 'Sign in to your online tax account, look at your latest return, and choose "Reduce payments on account". Or post form SA303. Say what you expect to owe, and why. You can bring them down to nothing if you expect to owe nothing. An honest guess that turns out wrong costs you only the interest, but a careless or made-up one can bring a penalty. Already paid? You can still ask, and get back what was too much.'],
      ['How long do I have to ask?', 'For the two that were due in 2026, before 31 January 2027. For the ones due in January and July 2027, before 31 January 2028. Until you ask, all of it is still due on its day.'],
      ['What if I pay late?', 'You pay interest from the day it was due. On a payment on account, that is all at first. Whatever is still not paid of it goes into the bill for that year, on the next 31 January. The bill for a year that is over has penalties too: 5% of what is still unpaid after 30 days, and again after six months and twelve. Do you use Making Tax Digital? If you had to join in April 2026, all this still goes for the bill due on 31 January 2027. If you joined by choice, the penalties may be different, and may come sooner: look at GOV.UK\'s page for volunteers.'],
      ['What does it not cover?', 'Capital gains tax and student loan. You pay nothing early towards those: they are due in January, with the rest of your bill. But have you sold a home in the UK, and is there tax on it? You have to report it and pay within 60 days of the day the sale went through. If you do not live in the UK, report it even if there is no tax.'],
      ['Mine says "transferred to digital". What is that?', 'It has been moved to your Making Tax Digital account. Look at both accounts. If both say something is due, pay both.'],
      ['Can I spread it out?', 'If you are up to date, you can pay towards your next bill every week or every month: GOV.UK calls it a Budget Payment Plan. Anything it does not cover is still due on the day.']
    ],
    from: [['GOV.UK, on payments on account', `${GOV}/understand-self-assessment-bill/payments-on-account`], ['on your tax bill, and "transferred to digital"', `${GOV}/understand-self-assessment-bill`], ['on asking for smaller ones', `${GOV}/guidance/claim-to-reduce-payments-on-account`], ['on paying late', `${GOV}/self-assessment-tax-returns/penalties`], ['on what interest it charges', `${GOV}/government/publications/rates-and-allowances-hmrc-interest-rates-for-late-and-early-payments/rates-and-allowances-hmrc-interest-rates`], ['and with Making Tax Digital', `${GOV}/guidance/penalties-for-making-tax-digital-for-income-tax`], ['and for volunteers', `${GOV}/guidance/penalties-for-income-tax-self-assessment-volunteers`], ['on selling a home', `${GOV}/report-and-pay-your-capital-gains-tax`], ['on how long each way to pay takes', `${GOV}/pay-self-assessment-tax-bill`], ['on paying a bit at a time', `${GOV}/pay-self-assessment-tax-bill/pay-weekly-monthly`], ['on not being able to pay', `${GOV}/difficulties-paying-hmrc/pay-in-instalments`], ['and HMRC\'s own manual', `${GOV}/hmrc-internal-manuals/self-assessment-legal-framework/salf303`]]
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
