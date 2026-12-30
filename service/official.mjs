// Who to ring, and the official page, for a question about somebody's health, money, rights or safety: what a reel's page
// says over its player until its facts are checked, and the link it keeps under it (docs/service.md, "Who to ring").
// Every number and address it can give is in this file, kept by hand, and never the writer's memory, so no made-up one can
// reach a page. Which one is picked twice, both times here and at no cost: by the words typed, so that it is on the page from
// the first second of the wait; and by the reel, as soon as its first scene is written, as people type what they see ("like
// someone sat on his chest") and its writer knows what that is. The second may make the first more urgent, never less.
// Every number and address was read off its own official page on SEEN. `npm run official` opens them all again and says which
// have gone or no longer show their number: run it before changing one, and now and then besides.
import { countryOf } from '../site/js/place.js';
import { CAREFUL } from './daybook.mjs';
import { shutSays } from '../site/js/open.js';
import { dangerPages } from '../site/js/danger-words.js';
import { mayBeMore, nothingHurt } from '../site/js/only-asks.js';
import { helplinePages } from '../site/js/trouble-lines.js';

/** The day every number and address here was last read off its own page. */
export const SEEN = '2026-12-24';

const EU = 'AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK'.split(' ');

/** The number for an ambulance, the police or the fire service, by country. A country not here is told "your emergency number". */
export const EMERGENCY = { ...Object.fromEntries(EU.map((country) => [country, '112'])), GB: '999', US: '911', CA: '911', AU: '000', NZ: '111' };

/** Where each emergency number was read. */
export const EMERGENCY_SEEN = {
  112: 'https://digital-strategy.ec.europa.eu/en/policies/112', 999: 'https://www.gov.uk/guidance/999-and-112-the-uks-national-emergency-numbers',
  911: 'https://medlineplus.gov/ency/article/001927.htm', '000': 'https://www.healthdirect.gov.au/healthcare-and-services/emergency-and-urgent-care/calling-triple-zero', 111: 'https://www.police.govt.nz/contact-us/111-police-emergency'
};

const nhs = (name, path) => ({ name, site: 'NHS', url: `https://www.nhs.uk/${path}/` });
const gov = (name, path) => ({ name, site: 'GOV.UK', url: `https://www.gov.uk/${path}` });
const cab = (name, path) => ({ name, site: 'Citizens Advice', url: `https://www.citizensadvice.org.uk/${path}/` });
const ni = (name, path) => ({ name, site: 'nidirect', url: `https://www.nidirect.gov.uk/articles/${path}` });
const usa = (name, path) => ({ name, site: 'USA.gov', url: `https://www.usa.gov/${path}` });
/** Northern Ireland's page about owing money, and about whoever comes for it: nidirect has none that opened (25 Dec 2026). */
const DEBT_NI = { name: 'Help with debt', site: 'Advice NI', url: 'https://www.adviceni.net/money-debt/debt' };
const CANT_PAY = 'If you cannot pay a bill';
const irish = { name: 'Your rights in Ireland', site: 'Citizens Information', url: 'https://www.citizensinformation.ie/en/' };

const WEEKDAYS = (from, to) => [[1, 5, from, to]], EW = 'england-and-wales';
/**
 * Who to ring about it, as said on the page: what to do, then each number in braces, with why it is the one to ring after a bar. `seen` is the helpline's own page, where that is read (GOV.UK's
 * page on abuse gave Wales's number with a digit wrong on 24 Dec 2026). A line that is not always open has its week, whose holidays it
 * keeps and when else it is shut (site/js/open.js), and `hours`, the words its page says that in, which `npm run official` looks for; `after`
 * is who to ring while it is shut. One whose page does not say when it is open says that it may be shut, as trouble-lines.js does of the same two.
 */
const MAY_BE_SHUT = 'It may be shut at night and on holidays.';
export const LINES = {
  acas: { says: 'Ask Acas about work. {0300 123 1100}', seen: 'https://www.gov.uk/pay-and-work-rights', open: WEEKDAYS('08:00', '18:00'), off: EW, hours: 'Monday to Friday, 8am to 6pm',
    days: { '2026-12-24': ['08:00', '16:00'], '2026-12-29': ['08:00', '17:00'], '2026-12-30': ['08:00', '17:00'], '2026-12-31': ['08:00', '16:00'] } },   // read at https://www.acas.org.uk/contact/get-advice
  shelter: { says: 'Ask Shelter, free. {0808 800 4444}', seen: 'https://england.shelter.org.uk/get_help/helpline', open: WEEKDAYS('08:00', '17:00'), off: EW, hours: 'Mon to Fri, 8am to 5pm' },
  england: { says: 'Ask Citizens Advice, free. {0800 144 8848}', seen: 'https://www.citizensadvice.org.uk/about-us/contact-us/', open: WEEKDAYS('09:00', '17:00'), off: EW, hours: '9am to 5pm, Monday to Friday' },
  wales: { says: 'Ask Citizens Advice, free. {0800 702 2020}', seen: 'https://www.citizensadvice.org.uk/wales/about-us/contact-us/', open: [[1, 5, '08:00', '19:00'], [6, 6, '09:00', '13:00']], off: EW, hours: '8am to 7pm, Monday to Friday and 9am to 1pm on Saturdays' },
  scotland: { says: `Ask Citizens Advice, free. {0800 028 1456} ${MAY_BE_SHUT}`, seen: 'https://www.citizensadvice.org.uk/scotland/about-us/contact-us/' },
  northernIreland: { says: `Ask Advice NI, free. {0800 915 4604} ${MAY_BE_SHUT}`, seen: 'https://www.adviceni.net/' },
  ireland: { says: 'Ask Citizens Information. {0818 07 4000}', seen: 'https://www.citizensinformation.ie/en/', open: WEEKDAYS('09:00', '20:00'), off: 'ireland', hours: 'Monday to Friday, 9am to 8pm',
    days: Object.fromEntries(['2026-12-24', '2026-12-30', '2026-12-31'].map((day) => [day, ['09:00', '17:00']])), shut: [['2026-12-28T00:00', '2026-12-30T00:00']] },   // read at https://www.citizensinformation.ie/en/whats-new/citizens-information-opening-hours-over-christmas-2026-and-new-year/
  consumer: { says: 'Ask Citizens Advice, free. {0808 223 1133}', seen: 'https://www.citizensadvice.org.uk/consumer/get-more-help/if-you-need-more-help-about-a-consumer-issue/', open: WEEKDAYS('09:00', '17:00'), off: EW, hours: 'Monday to Friday, 9am to 5pm' },
  consumerScotland: { says: 'Ask Advice Direct Scotland, free. {0808 164 6000}', seen: 'https://www.consumeradvice.scot/contact-us/', open: WEEKDAYS('09:00', '17:00'), off: 'scotland', hours: 'Monday - Friday: 9am - 5pm',
    shut: [['2026-12-24T12:00', '2026-12-25T00:00'], ['2026-12-31T12:00', '2027-01-01T00:00']] },
  debt: { says: 'Ask National Debtline, free. {0808 808 4000}', seen: 'https://nationaldebtline.org/', open: [[1, 5, '09:00', '20:00'], [6, 6, '09:30', '13:00']], off: EW, hours: 'Monday to Friday: 9am-8pm Saturday: 9:30am-1pm',
    shut: [['2026-12-24T12:30', '2027-01-04T09:00']] },
  bank: { says: 'Paid, or gave card details? {159|for your bank}', seen: 'https://stopscamsuk.org.uk/our-programmes/159-phone-number/' },
  savings: { says: 'Ask the FSCS, free. {0800 678 1100}', seen: 'https://www.fscs.org.uk/contact-us/', open: WEEKDAYS('09:00', '17:00'), off: EW, hours: 'Monday \u2013 Friday, 9am to 5pm', shut: [['2026-12-24T12:30', '2026-12-25T00:00']] },
  pension: { says: 'Ask the Pension Service, free. {0800 731 0469}', seen: 'https://www.gov.uk/contact-pension-service', open: WEEKDAYS('08:00', '18:00'), off: EW, hours: 'Monday to Friday, 8am to 6pm',
    shut: [['2026-12-24T17:00', '2026-12-25T00:00'], ['2026-12-31T17:00', '2027-01-01T00:00']] },
  // the letters' own (letter-pages.mjs), read on 30 December 2026
  incomeTax: { says: 'Ring HMRC about your tax. {0300 200 3300}', seen: 'https://www.gov.uk/find-hmrc-contacts/income-tax-enquiries', open: WEEKDAYS('08:00', '18:00'), off: EW, hours: 'Monday to Friday, 8am to 6pm',
    shut: [['2026-12-31T16:00', '2027-01-01T00:00']] },
  selfAssessment: { says: 'Ring HMRC about your tax return. {0300 200 3310}', seen: 'https://www.gov.uk/find-hmrc-contacts/self-assessment-general-enquiries', open: WEEKDAYS('08:00', '18:00'), off: EW, hours: 'Monday to Friday, 8am to 6pm',
    shut: [['2026-12-31T16:00', '2027-01-01T00:00']] },
  latePayment: { says: 'Missed the day to pay? Ring HMRC. {0300 200 3820}', seen: 'https://www.gov.uk/find-hmrc-contacts/payment-problems-enquiries', open: WEEKDAYS('08:00', '18:00'), off: EW, hours: 'Monday to Friday, 8am to 6pm',
    shut: [['2026-12-31T16:00', '2027-01-01T00:00']] },
  lateSimple: { says: 'Missed the day to pay? Ring HMRC. {0300 322 7835}', seen: 'https://www.gov.uk/find-hmrc-contacts/payment-problems-enquiries', open: WEEKDAYS('08:00', '18:00'), off: EW, hours: 'Monday to Friday, 8am to 6pm',
    shut: [['2026-12-31T16:00', '2027-01-01T00:00']] },
  debtNI: { says: 'Ring Debt Management in Northern Ireland, free. {0800 587 1322}', seen: 'https://www.communities-ni.gov.uk/contacts/debt-management', open: WEEKDAYS('09:00', '16:00'), off: 'northern-ireland', hours: 'Monday to Friday, 9.00am to 4.00pm' },
  dwpDebt: { says: 'Ring DWP Debt Management, free. {0800 916 0647}', seen: 'https://www.gov.uk/benefit-overpayments/how-to-make-a-repayment', open: WEEKDAYS('08:00', '19:30'), off: EW, hours: 'Monday to Friday, 8am to 7:30pm' },
  carersAllowance: { says: "Ring the Carer's Allowance Unit, free. {0800 731 0297}", seen: 'https://www.gov.uk/carers-allowance-unit', open: WEEKDAYS('08:00', '18:00'), off: EW, hours: 'Monday to Friday, 8am to 6pm',
    shut: [['2026-12-31T17:00', '2027-01-01T00:00']] },
  universalCredit: { says: 'Ring Universal Credit, free. {0800 328 5644}', seen: 'https://www.gov.uk/universal-credit/contact-universal-credit', open: WEEKDAYS('08:00', '18:00'), off: EW, hours: 'Monday to Friday, 8am to 6pm',
    shut: [['2026-12-31T17:00', '2027-01-01T00:00']] },
  universalCreditNI: { says: 'Ring Universal Credit in Northern Ireland, free. {0800 012 1331}', seen: 'https://www.communities-ni.gov.uk/contacts/universal-credit-service-centre', open: WEEKDAYS('09:00', '16:00'), off: 'northern-ireland', hours: 'Monday to Friday, 9.00 am to 4.00 pm' },
  blindAllowance: { says: "Ask for Blind Person's Allowance. {0300 200 3301}", seen: 'https://www.gov.uk/blind-persons-allowance/how-to-claim', open: WEEKDAYS('08:00', '18:00'), off: EW, hours: 'Monday to Friday, 8am to 6pm' },
  pensionCredit: { says: 'Ask for Pension Credit, free. {0800 99 1234}', seen: 'https://www.gov.uk/pension-credit/how-to-claim', open: WEEKDAYS('08:00', '18:00'), off: EW, hours: 'Monday to Friday, 8am to 6pm' },
  winterFuel: { says: 'Ring about the Winter Fuel Payment, free. {0800 731 0160}', seen: 'https://www.gov.uk/winter-fuel-payment/opt-out-of-winter-fuel-payment', open: WEEKDAYS('08:00', '18:00'), off: EW, hours: 'Monday to Friday, 8am to 6pm',
    shut: [['2026-12-31T17:00', '2027-01-01T00:00']] },
  fraud: { says: `Tell Report Fraud. {0300 123 2040} It may be shut at night, at weekends and on holidays.`, seen: 'https://stopthinkfraud.campaign.gov.uk/reporting-fraud/' },
  gas: { says: 'Go outside. Then ring, free. {0800 111 999}', seen: 'https://www.hse.gov.uk/gas/domestic/faqs.htm' },
  gasNorthernIreland: { says: 'Go outside. Then ring, free. {0800 002 001}', seen: 'https://www.nidirect.gov.uk/articles/energy-power-supply-and-utilities' },
  gasIreland: { says: 'Go outside. Then ring, free. {1800 20 50 50}', seen: 'https://www.gasnetworks.ie/gas-safety/do-you-smell-gas' },
  missing: { says: 'Ring the police now. Don’t wait. {999|in danger} {101|if not}', seen: 'https://www.gov.uk/contact-police' },
  samaritans: { says: 'Talk to somebody now, free. {116 123|day or night} {999|in danger}', seen: 'https://www.samaritans.org/how-we-can-help/contact-samaritan/' },
  samaritansIreland: { says: 'Talk to somebody now, free. {116 123|day or night, but not from a hidden number} {112|in danger}', seen: 'https://www.samaritans.org/samaritans-ireland/' },
  maternity: { says: 'Ring your midwife or maternity unit now.', seen: 'https://www.nhs.uk/pregnancy/keeping-well/your-babys-movements/' },
  lifeline: { says: 'Talk to somebody now, free. {988|day or night} {911|in danger}', seen: 'https://988lifeline.org/' },
  abuse: { says: 'You can ring, free. {999|in danger} {0808 2000 247|to talk}', seen: 'https://www.nationaldahelpline.org.uk/' },
  abuseScotland: { says: 'You can ring, free. {999|in danger} {0800 027 1234|to talk}', seen: 'https://www.sdafmh.org.uk/en/' },
  abuseWales: { says: 'You can ring, free. {999|in danger} {0808 80 10 800|to talk}', seen: 'https://www.gov.wales/live-fear-free/contact-live-fear-free' },
  abuseNorthernIreland: { says: 'You can ring, free. {999|in danger} {0808 802 1414|to talk}', seen: 'https://dsahelpline.org/' },
  forced: { says: 'You can ring for help. {999|in danger} {020 7008 0151|to talk}', seen: 'https://www.gov.uk/stop-forced-marriage', open: WEEKDAYS('09:00', '17:00'), off: EW, hours: 'Monday to Friday, 9am to 5pm', after: 'You can ring for help. {999|in danger} {020 7008 5000|to talk}' },
  poisonUs: { says: 'Call Poison Control now. {1-800-222-1222|for advice} {911|in danger}', seen: 'https://www.poison.org/' }
};
/** Citizens Advice's line for the nation somebody chose, or Advice NI's, as it has none there; England's where all that is known is the United Kingdom. BENEFITS are the United Kingdom's alone. */
const BENEFITS = { 'GB-SCT': 'scotland', 'GB-WLS': 'wales', 'GB-NIR': 'northernIreland', GB: 'england' }, CITIZENS = { ...BENEFITS, IE: 'ireland' };
const DEBT = { 'GB-NIR': 'northernIreland', GB: 'debt' }, CONSUMER = { 'GB-SCT': 'consumerScotland', 'GB-NIR': null, GB: 'consumer' };

const WHO = String.raw`(my|her|his|their|our|babys?|mums?|dads?|childs?|sons?|daughters?|someones|somebodys)`;
const CHILD = /\b(bab(y|ies)|bub|toddler|child(ren)?s?|kids?|son|daughter|little (one|girl|boy)|newborn|(day|week|month|year|yr|mth|wk|yo)s? ?old|\d+ ?(yr|yo|mo|months?|weeks?))\b/;
const MEDICINE = /\b(calpol|nurofen|ibuprofen|paracetamol|tylenol|advil|aspirin|co ?codamol|codeine|tramadol|naproxen|antibiotics?|amoxicillin|penicillin|sertraline|citalopram|fluoxetine|prozac|antidepres\w*|statins?|warf\w*|blood thinners?|water tablets?|thyroxine|lithium|methotrexate|methatrexate|gabapentin|pregabalin|diazepam|valium|viagra|ozempic|wegovy|mounjaro|weight loss (jabs?|injections?)|st johns wort|thrush cream|steroid cream|metformin|insulin|inhalers?|steroids?|prednisolone|antihistamines?|piriton|omeprazole|painkillers?|sleeping (pills?|tablets?)|(my|her|his|their|heart|blood pressure) (meds?|medication|medicines?|tablets?|pills?)|dosage|miss(ed)? (a )?dose|side effects?|prescriptions?|(crush|split|halve|stop(ped)?|swallow|mix) (\w+ ){0,4}(tablets?|pills?|meds?|medicines?))\b/;

// a tablet with a screen is no medicine, and "Medicines A to Z" stood over a question about its wallpaper, with who to ring about a dose: but not where anything in it is taken
const SCREEN = /^(?=.*\btablet\b)(?=.*\b(wallpaper|photos?|pictures?|screens?|apps?|wi ?fi|charg\w*|typ(e|ing)|alarm|emails?|internet|online|passwords?|writing|letters bigger|battery|browser|websites?|video|zoom|facetime|memory stick|usb|updat\w*|settings|download\w*|samsung|android|kindle|games?|sound|volume|frozen|freez\w*|slow|turn(ed|ing)? (it )?(on|off)|switch(ed|ing)? (it )?(on|off)|keyboard|printer?|cable)\b)(?!.*\b(tak(e|es|ing) (my|her|his|a|the|one|two|it|them|my \w+) ?(blood|heart|water|morning|night|sleeping)? ?(tablets?|pills?|dose)|tak(e|ing) it (late|now|with|twice|again|before|after|on|at)|took|taken|swallow\w*|dos(e|es|age)|mg|doctors?|gp|chemist|pharmac\w*|prescri\w*|crush\w*|blood pressure|heart|side effects?|medic\w*)\b)/;

const YOUNG = String.raw`((little|small|young|teenage|\d+ (year|yr|month)s? old|\d+ ?yo) )*(child(ren)?|kids?|sons?|daughters?|boys?|girls?|toddlers?|teen\w*|grand(son|daughter|child)|niece|nephew|little one|\d+ (year|yr)s? old|\d+ ?yo)`;
const ANYBODY = String.raw`(${YOUNG}|he|she|hes|shes|brother|sister|mums?|moms?|mam|dads?|nan|gran\w*|grandad|husband|wife|partner|friend|flatmate|uncle|aunt\w*|somebody|someone)`;
// what follows a child who is not lost at all: "I can't find my son a birthday present", "my little boy's shoes", "my daughter is lost in
// maths". Looked for only there, never in the rest of what was typed: "I can't find my little boy, he has a red coat" is a child lost
const NOT_THEM = String.raw`(?! ((a|an|some|any|the|new|old|good|red|blue|other|left|right|school|football|swimming|birthday|christmas|favourite|first) )*(shoes?|trainers?|boots?|wellies|coats?|jackets?|jumpers?|hats?|gloves?|clothes|costume|uniform|kit|trousers|dress|pyjamas|nappies|toys?|teddy|bear|blanket|dumm(y|ies)|bottles?|bag|rucksack|lunch ?box|books?|phone|ipad|laptop|charger|keys?|passport|(birth )?certificate|glasses|hearing aids?|inhaler|tickets?|cards?|presents?|gifts?|party|schools?|nursery|jobs?|tutor|bike|scooter|helmet|friends?|size)\b)`;
const NOT_LOST = String.raw`(?! (in|on|with|by) ((her|his|the|a|their|all) )*(maths?|english|science|reading|class|thoughts?|translation|work|fractions|algebra|physics|chemistry|french|spanish|phonics|spellings?|music|words?|it all|subject|exams?|revision)\b)`;
const NOT_THINGS = String.raw`((?!\b(parcel|package|delivery|order|post|card|letter|bus|train|taxi|bike|car|phone|keys?|luggage|bag|suitcase|money|period|voice|power|signal|colour|smell)s?\b).){0,40}`;
const MISSING = new RegExp(String.raw`\b${ANYBODY}\b${NOT_THINGS}\b((gone|went|is|been|goes|reported) missing|(hasnt|havent|has not|have not|didnt|not) ((come|got|been|gone)( back| bk| home| seen| round| in| to school)+|turned up|returned)|not (come|got) (home|back)|wandered (off|out|away)|(ran|run|running) (away|off)|disappeared|vanished|(is|has got|got|gets?) lost)\b${NOT_LOST}`
  + String.raw`|\b(cant|can t|cannot) find (my|our|the|her|his) ${YOUNG}\b${NOT_THEM}|\b(havent|have not) seen (my|our) ${ANYBODY}\b.{0,30}\b(since|for|all|days?|hours?|today)\b|\blost (my|our) ${YOUNG}\b.{0,40}\b(in|at|on|near|shop\w*|beach|park|crowd)\b|\b(lost|missing) (child|kid|toddler|person|boy|girl)\b`);

/**
 * The list, in the order it is tried: the first whose `words` are in the question is it, and none of `not`. `now` is a sign the
 * NHS says to ring 999 for; `care` is about somebody's health, and `ring` who is best asked of it first: a 'pharmacist', or nobody,
 * where the 'page' has it. Anything else has a `line` (LINES) or none, by place. `page` is its official page, by place: a nation's, then its country's.
 */
export const LIST = [
  // danger, now
  { id: 'suicide', words: /\b(suicid\w*|kill(ing)? (my|him|her|them)sel(f|ves)|end(ing)? (my life|it all)|want to die|(dont|do not) want to (be (here|alive)|live|wake up)|no point (in )?living|better off (dead|without me)|self ?harm\w*|(hurt|harm)(ing)? myself|cutting myself|cut (my|her|him|them)sel(f|ves)\b.{0,20}\bon purpose)\b/, not: /\b(shaving|by accident|accidentally)\b/,
    line: { GB: 'samaritans', IE: 'samaritansIreland', US: 'lifeline' }, now: true, page: { GB: nhs('Help for suicidal thoughts', 'mental-health/feelings-symptoms-behaviours/behaviours/help-for-suicidal-thoughts') } },
  { id: 'gas', words: /\b((smell|stink|reek)\w*( of| like| a| some)* gas|gas (leak|smell|escap)\w*|leak\w* gas|rotten eggs?|egg+y smell|smells? (of |like )?egg+y?|carbon monoxide|co alarm)\b|(?=.*\b(boiler|heating|gas fire|generator|bbq|barbecue|wood ?burner|log burner)\b)(?=.*\b(headaches?|sick|dizzy|sleepy|passed out|faint\w*|cant stand)\b)/, line: { 'GB-NIR': 'gasNorthernIreland', GB: 'gas', IE: 'gasIreland' }, now: true, page: { GB: nhs('Carbon monoxide poisoning', 'conditions/carbon-monoxide-poisoning') } },
  { id: 'forced marriage', words: /\b((forc\w*|made to|making me|make me|dont want to|against (my|her|his) will) (\w+ ){0,3}(marriage|marry|married|wedding)|(marry|married|wedding)\b.{0,40}\b(against (my|her|his) will|dont want to|forced)|(parents?|mum|dad|family|uncle)\b.{0,60}\b(booked|bought|got) (the |me |us )?(flights?|tickets?)\b.{0,160}\b(wedding|marr\w*|cousin|engaged|husband|passport)|(wedding|marr\w*|cousin|engaged|husband)\b.{0,160}\b(booked|bought) (the |me |us )?(flights?|tickets?))\b/, not: /\b(history|henry|victorian?|plan(ning)?|photographer|venue|honeymoon|hen (do|party)|stag)\b/, now: true, line: { GB: 'forced' }, page: { GB: gov('Forced marriage', 'stop-forced-marriage') } },
  { id: 'abuse', words: /\b(domestic (abuse|violence)|(husband|wife|partner|boyfriend|girlfriend|bf|gf|dad|mum|ex|he|she) (just )?(hits?|is hitting|keeps hitting|beats?|hurts?|threatens?|threatened|strangled|raped) (me|us)|abusive (partner|relationship|husband|wife|boyfriend|girlfriend|ex)|been raped|hands (round|around) my (throat|neck))\b/,
    line: { 'GB-SCT': 'abuseScotland', 'GB-WLS': 'abuseWales', 'GB-NIR': 'abuseNorthernIreland', GB: 'abuse' }, now: true, page: { GB: gov('Domestic abuse: how to get help', 'guidance/domestic-abuse-how-to-get-help') } },
  { id: 'fire', words: /\b((is|are|has|have|just|caught|gone|went|got) (just )?(on|up in|caught) (fire|flames)|in flames|(chip )?pans?( of oil)? (is |has |just )*(on fire|caught|gone up|smoking)|(chip pan|house|kitchen|electrical) fire|electrocuted|electric shock|(battery|charger|scooter|bike)\b.{0,40}\b(smok\w*|hiss\w*|spark\w*|melt\w*)|(wires?|cables?|plugs?|sockets?|power lines?)\b.{0,40}\b(spark\w*|smok\w*|down|burning|melt\w*))\b/, not: /\b(download|markdown|how do fireworks)\b/, now: true, page: { GB: gov('The emergency numbers', 'guidance/999-and-112-the-uks-national-emergency-numbers') } },
  // somebody missing: a child or anybody else, and not somebody who has died ("I lost my dad in March")
  { id: 'missing', words: MISSING, not: /\b(died|dead|death|passed( away)?|funeral|grie(f|ving|ve)|bereave\w*|cancer|years? ago|last (year|month)|in (january|february|march|april|may|june|july|august|september|october|november|december)|custody|teeth|tooth|sock|book|film|game|story|dream|school work|homework|lessons?|out on|weight|interest|cats?|dogs?|pupp\w+|kittens?|rabbit|tortoise)\b/, line: { GB: 'missing' }, now: true, page: { GB: gov('Report a missing person', 'report-missing-person') } },
  { id: 'police', words: /\b(break(ing)? into my|broke into my|(someone|somebody|man|men|he|she|ex|they|stranger|people|neighbour)s? (is |are |has |keeps? |just )*(break(ing)? in|in (my|the) (house|flat|garden|shed)|downstairs|outside my|outside (banging|shouting)|trying to get in|(kick|bang|smash)(ing|ed) (the|my|our|at the) (\w+ )?(door|window)( in)?|following (me|us)|threaten\w* (me|us|to))|being followed|(got|has|with|pulled) a (\w+ )?(knife|gun|machete)|been (stabbed|attacked|mugged|assaulted))\b/, not: /\b(dream|game|film)\b/, now: true, page: { GB: gov('Contact the police', 'contact-police') } },
  { id: 'water', words: /\b(drown(ed|ing)(?! (in|under|with|by) ((my|our|his|her|their|all|this|these|so|too|much|many|more|unpaid|council|tax|gas|energy|payday) )*(debts?|bills?|paperwork|work|emails?|homework|revision|admin|laundry|washing(?! up)|marking|loans?|rent|arrears|credit cards?|school ?work)\b)|(fell|fallen|gone|went) (in|into|through|thru|under)\b.{0,16}\b(water|river|canal|pond|lake|ice|sea)|(ice|pond|river|sea|canal|lake)\b.{0,40}\b(went (under|through)|gone (under|through|thru)|cant get out|swept)|(blown|swept|drift\w*|took|taken|pulled) (right )?out\b.{0,16}\b(sea|beach|shore)|(car|van)\b.{0,40}\b(flood\w*|water|river)\b.{0,30}\b(stuck|trapped|rising|sinking)|water\w*\b.{0,30}\bcar\b.{0,40}\b(stuck|trapped|rising))\b/, now: true, page: { GB: gov('The emergency numbers', 'guidance/999-and-112-the-uks-national-emergency-numbers') } },
  { id: 'baby moving', words: /\b(baby|bump|babys)\b.{0,24}\b(mov(e|es|ing|ed|ement|ements)|kick(ing|ed|s)?)\b/, all: /\b(less|not|stopped|isnt|hasnt|fewer|quiet\w*|reduced|slow\w*|havent|dont|cant)\b/, not: /\b(birds?|animals?|kittens?|pupp\w+)\b/, line: { GB: 'maternity', IE: 'maternity' }, now: true, page: { GB: nhs("Your baby's movements", 'pregnancy/keeping-well/your-babys-movements') } },
  { id: 'pregnant and bleeding', words: /\b(bleed\w*|blood|spotting|waters)\b/, all: /\b(pregnan\w*|\d+ weeks( gone)?|bump)\b/, not: /blood (pressure|test)/, line: { GB: 'maternity', IE: 'maternity' }, now: true, page: { GB: nhs('Pregnancy', 'pregnancy') } },
  { id: 'jab', words: /\b(vaccin\w*|immunis\w*|jabs?|mmr|booster)\b/, not: /\b(ache|hurts?|swollen|reaction|allerg\w*|fever|temperature)\b/, care: true, ring: 'page', page: { GB: nhs('Vaccinations', 'vaccinations') } },
  { id: 'stroke', words: /\b((having|had|has|signs? of|symptoms? of|mini|is it|be|like) (a )?stroke|(face|mouth|smile)\b.{0,16}\b(droop\w*|drop\w*|sagg\w*|fall(en|ing)|lopsided)|droop\w* (face|mouth|on one side)|slurr\w*|(talk\w*|speak\w*|speech)\b.{0,16}\b(drunk|slurred|funny|wrong)|(cant|can t|cannot) (lift|move|feel) (my |her |his |their )?(left |right )?(arm|leg|side)|(arm|face|leg)\b.{0,12}\b(went|gone|go|suddenly) (numb|weak|dead|limp)|(numb|weak)( down| on|ness)*( the)? (one|left|right) side|talking (rubbish|gibberish|funny)|words (are )?(coming out )?(wrong|jumbled|slurr\w*))\b/,
    now: true, page: { GB: nhs('Symptoms of a stroke', 'conditions/stroke/symptoms') } },
  { id: 'chest', words: /\bchest\b.{0,36}\b(pains?|hurt\w*|tight\w*|pressure|crush\w*|heav\w*|ach\w*|squeez\w*|band|weight|(sat|sitting|sits|standing|stood) on)\b|(?=.*\bchest\b)(?=.*\b(left arm|jaw)\b)|\b(pains?|tight\w*|hurt\w*|pressure|crushing)\b.{0,20}\bchest\b|\bheart attack\b/, now: true, page: { GB: nhs('Chest pain', 'symptoms/chest-pain') } },
  { id: 'allergy', words: /\b(anaphyla\w*|epi ?pens?|(lips?|tongue|face|mouth)\b.{0,24}\bsw[eo]ll\w*|sw[eo]ll\w* (\w+ )?(lips?|tongue|tounge|face|mouth)|(face|lips?|tongue|tounge)\b.{0,16}\b(swell\w*|swollen|puff\w*|blown up|ballooned|huge|massive)|throat\b.{0,16}\b(clos\w*|tight\w*))\b/, now: true, page: { GB: nhs('Anaphylaxis', 'conditions/anaphylaxis') } },
  { id: 'breath', words: /\b((cant|can t|cannot|trouble|struggl\w*|hard|harder|difficult\w*|stopped|not|fighting to|short of|shortness of|gasping for)( \w+)? breath\w*|(cant|can t|cannot|not) (get|catch|getting|catching) (\w+ )?breath|(gasping|wheez\w*)|(inhaler|pump)\b.{0,24}\b(not|isnt|doesnt|wont|stopped)|chok(ed|ing)|(stuck|lodged) in (his|her|my|their|the) throat|(suck\w*|pull\w*|draw\w*)\b.{0,16}\bribs|grunting|(turn(ing|ed)?|gone|going) blue|blue lips)\b/, not: /\b(altitude|yoga|mars|fish|underwater)\b/, now: true, page: { GB: nhs('Shortness of breath', 'symptoms/shortness-of-breath') } },
  { id: 'meningitis', words: /\b(mening\w*|rash\b.{0,50}\b(glass|fad\w*|press\w*|purple|bruis\w*)|spots?\b.{0,60}\bglass|purp(le|ly) (spots?|rash|blotch\w*))\b|(?=.*\b(stiff neck|neck (is )?(\w+ )?stiff|light\w* hurts?|hurts? .{0,10}\blight)\b)(?=.*\b(headache|head|fever|temperature|rash|sick|eyes?)\b)/, now: true, page: { GB: nhs('Meningitis', 'conditions/meningitis') } },
  { id: 'sepsis', words: /\bsep(sis|tic\b(?! tank))|\bred (streaks?|lines?)\b.{0,24}\b(arm|leg|hand|foot|up)\b|(?=.*\b(shiver\w*|fever|infect\w*|temperature|burning up|clammy)\b)(?=.*\b(confus\w*|mumbling|not mak(e|ing) (\w+ )?sense|muddled|delirious|(doesnt|dont) know (what|who|where|which))\b)/, now: true, page: { GB: nhs('Sepsis', 'conditions/sepsis') } },
  // a little too much of an ordinary medicine is for 111 (medicines/paracetamol-for-adults, ibuprofen-for-adults), where a lot of it, or anything else, is not
  { id: 'extra dose', words: /\b((one|1|a|an|2|two) (tablet |pill |dose )?too many|(an |one |1 )?extra (dose|spoon\w*|tablet|pill|one)|double dosed?|(two|2) doses)\b/, all: /\b(calpol|nurofen|ibuprofen|paracetamol|tylenol|advil|aspirin|piriton|antihistamines?|antibiotics?)\b/, not: /\b(on purpose|whole|bottle|box|packet|all (the|of|her|his|my)|sleepy|drowsy|floppy|confus\w*|wont wake)\b/, care: true, page: { GB: nhs('Medicines A to Z', 'medicines') } },
  { id: 'poison', words: /\b(overdos\w*|(took|taken|taking|swallowed)\b.{0,16}\b(too (many|much)|double( dose)?|twice the)|(had|given|gave)\b.{0,16}\b(too (many|much)|double( dose)?|twice the)\b(?=.*\b(tablets?|pills?|dose|medicine|meds|insulin|calpol|paracetamol|ibuprofen|nurofen|antihist\w*|piriton|mg|ml)\b)|(took|taken|taking|had|given|gave|swallowed)\b.{0,16}\b((all|whole|loads?|bunch|pack\w*|box|bottle|handful|strip)\b.{0,16}\b(tablets?|pills?|meds?|medicine|medication|paracetamol|calpol))|(took|taken) all (her|his|my|the|their)|(more than|over) (what )?(the |it )?(box|packet|bottle|label|limit|dose|says)\b|too (many|much) (tablets?|pills?|paracetamol|ibuprofen|painkillers|calpol|medicine|insulin)|poisoned|(swallow(ed)?|swallied|swollowed|eaten|ate|drank|drunk|licked|got hold of)\b.{0,40}\b(batter(y|ys|ies)|bleach|magnets?|dishwasher|washing|laundry|capsules?|detergent|antifreeze|white spirit|perfume|medicine|tablets?|pills?|berr(y|ies)|mushrooms?|vape|cleaner|weedkiller)|button batter(y|ys|ies)|(bleach|acid|cleaner|chemicals?|oven cleaner|drain cleaner)\b.{0,20}\b(in|on) (my|his|her|their) (eyes?|skin|face|hands?))\b/, not: /\bfood poison|how to swallow|fridge|overdos\w* on (\w+ ){0,3}(films?|telly|tv|music|games|football|box ?sets?|cringe)/,
    line: { US: 'poisonUs' }, now: true, page: { GB: nhs('Poisoning', 'conditions/poisoning') } },
  { id: 'bad head injury', words: /\b(hit|bang\w*|bump\w*|fell|knock\w*)\b.{0,20}\bhead\b|\bhead injur\w*/, all: /\b(sleepy|drowsy|stay awake|confus\w*|(blood|bleed\w*|fluid)\b.{0,24}\bears?|knocked out|(fall\w*|keeps?|kept) (a)?sleep\w*|blurr\w*|see(ing)? double|cant (see|walk|talk|speak))\b/, now: true, page: { GB: nhs('Head injury and concussion', 'conditions/head-injury-and-concussion') } },
  { id: 'seizure', words: /\b((having|had|has|have|in) a (fit|seizure)|first (ever )?(fit|seizure)|seizures?|fitting|convuls\w*|(shak\w*|jerk\w*|twitch\w*)\b.{0,40}\b(stiff|floor|all over|eyes roll\w*|minutes))\b/, not: /kitchen|carpet|bathroom|wardrobe|tight/, now: true, page: { GB: nhs('If somebody has a seizure (fit)', 'symptoms/what-to-do-if-someone-has-a-seizure-fit') } },
  { id: 'very ill', words: /\b(skin|lips?|tongue|face|hands|legs)\b.{0,20}\b(blotch\w*|mottled|grey|gray|blue)\b|\b(blotch\w*|mottled|grey|gray|blue) (skin|lips?|tongue|face)\b|\b(weak|high pitched) cry\w*\b|^(?=.*\b(fever\w*|temp\w*|ill|poorly|unwell|sick|infection|flu|chest)\b)(?=.*\b(floppy|listless|confused|drowsy|lethargic|(very|so|really|too|more|extra) sleepy|sleepier|hard to wake)\b)/, not: /\b(paint|walls?|dye|make ?up|foundation|cat|cats|dog|dogs|hair|hay ?fever|motion|travel|sea ?sick|drowsy (tablets?|medicine))\b/, now: true, page: { GB: nhs('Symptoms of sepsis', 'conditions/sepsis') } },
  { id: 'bad wound', words: /\b(glass|metal|knife|nail|wood|stick|wire|something) (is |still |\w+ )?(stuck|lodged) in\b.{0,16}\b(cut|wound|foot|hand|leg|arm|eye|head|finger|knee|skin)\b|\bbone\b.{0,16}\b(sticking|poking|coming|showing|through)|\b(ankle|leg|arm|wrist|knee|finger|foot|shoulder|elbow)\b.{0,20}\b(bent|pointing|twisted|sticking out|out of (shape|place))\b(?=.*\b(wrong|funny|odd|weird|fall|fell|fallen|after|shape|place|backwards|out)\b)/, not: /\b(yoga|stretch\w*|drawing|statue|toy|doll)\b/, now: true, page: { GB: nhs('Cuts and grazes', 'conditions/cuts-and-grazes') } },
  { id: 'back', words: /^(?=.*\bback\b)(?=.*\b(pain|pains|hurts?|ache\w*|bad|slipped)\b)(?=.*\b((cant|not|unable to|trouble|struggl\w*|difficulty) (\w+ )?(pee\w*|wee\w*|urinat\w*)|(wet|peed|pooed|soiled) (my|him|her)sel\w*|numb\b.{0,16}\bboth))\b/, now: true, page: { GB: nhs('Back pain', 'conditions/back-pain') } },
  { id: 'testicle', words: /^(?=.*\b(testic\w*|balls?|bollocks?|nuts?)\b)(?=.*\b(sudden\w*|severe|agony|excruciating|unbearable|twisted)\b)(?=.*\b(pain\w*|hurt\w*|agony|twisted|ache\w*|killing)\b)/, not: /\b(foot ?balls?|tennis|golf|cricket|almonds?|cashews?|eat\w*|ate)\b/, now: true, page: { GB: nhs('Testicle pain', 'symptoms/testicle-pain') } },
  { id: 'bad burn', words: /\b(big|large|huge|deep|massive|chemical|electric\w*|acid) (\w+ )?(burns?|scalds?)\b|\b(burn(t|ed)?|scald(ed)?)\b.{0,12}\b(his|her|my|their|the) (whole )?(face|eyes?)\b/, not: /\b(sun ?burn\w*|fat|calories|candle|log|wood|pan|ship)\b/, now: true, page: { GB: nhs('Burns and scalds', 'conditions/burns-and-scalds') } },
  { id: 'emergency', words: /\b(unconscious|unresponsive|passed out|(cant|can t) feel (his|her|my|their) legs|stopped shivering|hypotherm\w*|heat ?stroke|(blood|bleed\w*)\b.{0,30}\b(pump\w*|spurt\w*|gush\w*|soak\w*|pouring|everywhere)|(pump\w*|spurt\w*|gush\w*)\b.{0,20}\bblood|(pumping|spurt\w*|gush\w*)\b.{0,20}\bout of (my|his|her|the|their) (\w+ )?(arm|leg|head|hand|finger|foot|wrist|neck|nose|cut|wound|thigh|knee)|(cut|slit|sliced)\b.{0,12}\b(wrist|throat|neck)|loads of blood|(vomit\w*|sick|puk\w*|threw up|throwing up|looks? like)\b.{0,40}\bcoffee grounds|coffee grounds\b.{0,20}\b(vomit|sick|puke)|(poo|poos|stools?|shit)\b.{0,24}\b(black|tar)|black (and )?(sticky|tarry) (poo|stools?)|(fall|fell|fallen|tripped)\b.{0,60}\bcant get up|(insulin|diabetic)\b.{0,80}\b(sweat\w*|confus\w*|doesnt know)|(stopped|quit|off) (the )?(drink\w*|booze|alcohol|vodka)\b.{0,90}\b(shak\w*|seeing|hallucinat\w*|spiders)|diabetic\b.{0,40}\b(drunk|sweat\w*|confus\w*|shak\w*|pass\w*|collaps\w*)|(has|just|suddenly|mum|dad|gran|nan|grandad|he|she|husband|wife) collapsed|(wont|won t|cant|can t|not|hard to|difficult to) wak(e|ing)( up| (him|her|them)( up)?)?|bleed\w*\b.{0,24}\b(wont|not|doesnt|cant|isnt)\b.{0,12}\bstop\w*|(wont|not|doesnt|cant) stop (the )?bleed\w*|(cough|vomit|throw|sick|being sick)\w*( up)? blood|worst headache|sudden(ly)? (\w+ )?(severe|bad|terrible|awful|blinding) headache|numb\b.{0,24}\b(between (my|the) legs|groin|saddle|genitals)|(baby|he|she|child|toddler) (is |has gone |gone |went )?(all )?floppy|call an ambulance|(ring|call|dial) (999|911|112))\b/, not: /exam|driving test/, now: true, page: { GB: nhs('When to call 999', 'nhs-services/urgent-and-emergency-care-services/when-to-call-999') } },
  // somebody's health
  { id: 'fever', words: /\b(fever|temp(erature)?|hot|burning up)\b/, all: CHILD, care: true, page: { GB: nhs('High temperature in children', 'symptoms/fever-in-children') } },
  { id: 'pregnancy food', words: /\b(eat\w*|foods?|drink\w*|cheese|brie|salmon|sushi|tuna|eggs?|pate|liver|steak|alcohol|wine|coffee|caffeine|prosecco|salami|prawns?|mayo|sandwich|ham|curry)\b/, all: /\b(pregnan\w*|expecting a baby|im \d+ weeks)\b/, care: true, ring: 'page', page: { GB: nhs('Foods to avoid in pregnancy', 'pregnancy/keeping-well/foods-to-avoid') } },
  { id: 'baby', words: /\b((bab(y|ies)|newborn|bub)\b.{0,40}\b(sleep\w*|bed|tummy|cot|swaddl\w*|honey|wean\w*|bottles?|formula|milk|cows milk|water|solids)|(bottles?|formula)\b.{0,30}\b(night before|made up|fridge|cooled|sterilis\w*))\b/, not: /\b(cats?|dogs?|elephants?|animals?|birds?)\b/, care: true, page: { GB: nhs('Baby', 'baby') } },
  { id: 'pregnancy', words: /\b(pregnan\w*|expecting a baby|midwife|morning sickness|waters (have |just )?(broke|broken)|breast ?feed\w*|miscarr\w*|abortion|contractions|(baby|bump)\b.{0,16}\b(moving less|not moving|stopped moving|isnt moving|kicking less|quiet))\b/, not: /\b(cats?|dogs?|rabbits?|sea ?horses?|sharks?|cows?|horses?|elephants?|animals?|guinea pigs?|hamsters?)\b/, care: true, page: { GB: nhs('Pregnancy', 'pregnancy') } },
  { id: 'pill', words: /\b((miss(ed|ing)?|forg(o|e)t(ten)?|late)\b.{0,20}\b(mini ?)?pills?|morning after pill|emergency contracepti\w*)\b/, care: true, ring: 'pharmacist', page: { GB: nhs('If you miss a combined pill', 'contraception/methods-of-contraception/combined-pill/missed-or-extra-pill') } },
  { id: 'contraception', words: /\b(contracepti\w*|condoms?|the (mini ?)?pill|the coil)\b/, care: true, ring: 'page', page: { GB: nhs('Contraception', 'contraception') } },
  { id: 'child ibuprofen', words: /\b(ibuprofen|nurofen)\b/, all: CHILD, care: true, ring: 'pharmacist', page: { GB: nhs('Ibuprofen for children', 'medicines/ibuprofen-for-children') } },
  { id: 'child paracetamol', words: /\b(calpol|paracetamol|tylenol)\b/, all: CHILD, care: true, ring: 'pharmacist', page: { GB: nhs('Paracetamol for children', 'medicines/paracetamol-for-children') } },
  { id: 'calpol', words: /\bcalpol\b/, care: true, ring: 'pharmacist', page: { GB: nhs('Paracetamol for children', 'medicines/paracetamol-for-children') } },
  { id: 'paracetamol', words: /\bparacetamol\b/, care: true, ring: 'pharmacist', page: { GB: nhs('Paracetamol for adults', 'medicines/paracetamol-for-adults') } },
  { id: 'medicine', words: MEDICINE, not: SCREEN, care: true, ring: 'pharmacist', page: { GB: nhs('Medicines A to Z', 'medicines') } },
  { id: 'food poisoning', words: /\bfood poison\w*/, care: true, page: { GB: nhs('Food poisoning', 'conditions/food-poisoning') } },
  { id: 'burn', words: new RegExp(String.raw`\b(burn(t|ed|s)?|scald(ed|s)?)\b.{0,16}\b${WHO}?\b.{0,8}\b(hand|arm|finger|leg|foot|face|skin|tongue|mouth|water|oven|iron|kettle)\b|\b(kettle|(cup of |hot )(tea|coffee)|hot (water|fat|oil)|boiling water|chip fat)\b.{0,30}\b(over|on|down) (her|him|my|his|the|me)\w*\b`), not: /calories|burns night/, care: true, page: { GB: nhs('Burns and scalds', 'conditions/burns-and-scalds') } },
  { id: 'head', words: /\b(head injur\w*|concuss\w*|(hit|bang\w*|bump\w*|fell on|knock\w*)\b.{0,12}\bhead)\b/, care: true, page: { GB: nhs('Head injury and concussion', 'conditions/head-injury-and-concussion') } },
  { id: 'mental health', words: /\b(depress(ed|ion)|anxi(ety|ous)|panic attacks?|(cant|can t|not) cop(e|ing)|ocd|ptsd|eating disorder|anorexi\w*|bulimi\w*|bipolar|hearing voices|mental health)\b/, not: /great depression/, care: true, page: { GB: nhs('Mental health', 'mental-health') } },
  { id: 'teeth', words: /\b(tooth ?ache|dentists?|abscess|(tooth|teeth)\b.{0,16}\b(hurt\w*|pain\w*|out|broke\w*|knocked))\b/, not: /\b(cats?|dogs?|sharks?)\b/, care: true, page: { GB: nhs('Dental services', 'nhs-services/dentists') } },
  // what is safe to eat, and to drive after
  { id: 'cooking', words: /\b(cook\w*|roast\w*|undercooked|pink|raw|temperature)\b/, all: /\b(turkey|chicken|pork|burgers?|sausages?|mince|duck|goose|kidney beans)\b/, page: { GB: gov('Cooking your food', 'government/publications/cooking-your-food') } },
  { id: 'chilling', words: /\b(re ?heat\w*|left ?overs?|defrost\w*|thaw\w*|refreez\w*|left out|use by|out of date|gone off|safe to eat|still eat|keep in the fridge|last in the fridge)\b/, not: /\b(denim|fabric|material|wool|yarn|paint|wood|tiles?|jeans|cardboard|wrapping)\b|\bdefrost\w* (\w+ )?(car|windscreen|window|freezer|fridge|pipes?|lock)\b|\b(i|we|he|she|hes|shes|ive|son|daughter|child|kids?|boy|girl|baby|toddler|husband|wife|partner|mum|dad|cat|dog|people|alarm|siren|bomb) ((has|have|is|just|suddenly) )*gone off\b/, page: { GB: gov('How to chill, freeze and defrost food safely', 'government/publications/how-to-chill-freeze-and-defrost-food-safely') } },
  { id: 'drink driving', words: /\b(driv(e|ing)|over the limit)\b/, all: /\b(drink\w*|drank|drunk|pints?|beers?|wine|alcohol|limit|hung ?over|morning after|night out|cans|can of|shots?|weed|joint|smoked)\b/, not: /speed limit|hard drive|drive thr/, page: { GB: gov('The drink drive limit', 'drink-drive-limit'), IE: irish } },
  // somebody's health, whatever else it is
  { id: 'health', care: true, words: /\b(nhs|gp|doctors?|a ?and ?e|hospital|symptoms? of|diabet\w*|asthma\w*|cancer|tumou?r|epilep\w*|dementia|alzheimers|hiv|sti|std|chlamydia|thrush|shingles|chicken ?pox|measles|scarlet fever|whooping cough|norovirus|covid|flu|tonsillitis|eczema|ringworm|scabies|impetigo|hernia|hayfever|blood pressure|cholesterol|heart rate|palpitations|smear( test)?|menopaus\w*|after the change|moles?\b.{0,30}\b(dark\w*|bigger|bleed\w*|crust\w*|itch\w*|chang\w*)|periods? (late|heavy|stopped)|always thirsty|lump)\b/, not: /history of|invented/, page: null },
  { id: 'body', care: true, words: /\b(pains?|painful|hurt(s|ing)?|aches?|aching|rash|fever|sore|swollen|swelling|lumps?|bleed(s|ing)?|blood in|dizzy|faint(ed|ing)?|numb|(my|his) (balls|testicles?|bollocks)|vomit\w*|throwing up|threw up|being sick|been sick|diarrh\w*|constipat\w*|infect(ed|ion)|sprain\w*|broken (arm|leg|wrist|ankle|toe|finger|rib|bone|nose)|headaches?|migraines?|stung|bitten|tick bite|stitches\b(?=.*\b(cut|wound|remov\w*|operation|surgery|dissolv\w*|birth|hospital|weep\w*|burst|come out|coming out|taken out)\b)|fever|(high|low|got a|have a|has a|had a|running a|my|his|her|babys?|childs?|sons|daughters|mums|dads) temperature|temperature (of|is|at|was) (3[5-9]|4[0-2])|cough\w*|cant sleep|(lost|losing) weight)\b/,
    all: /\b(i|im|ive|id|my|me|we|he|she|his|her|hes|shes|mum|mums|dad|dads|gran|nan|husband|wife|baby|babys|toddler|child|kid|son|daughter|partner|someone|somebody|should|treat|cure|get rid)\b/, not: /\b(knit\w*|crochet\w*|sewing|yarn|lawn|grass|(would|does|will|wouldnt|doesnt|wont|cant|couldnt) (it |that )?hurt (to|(my|the) (car|paint|floor|wall|engine|battery|pan|carpet|oven|machine))|free throws?|cats?|dogs?|puppy|kitten|rabbit|hamster|horse|car|laptop|phone|plants?|tax|in (french|spanish|german|italian|latin|welsh))\b/, page: null },
  // money
  { id: 'scam', words: /\b(scam\w*|fraud\w*|phish\w*|con(ned| artist)|(clicked|pressed|opened)\b.{0,16}\blink|fake (text|email|call|website|evri|royal mail|bank|invoice)\w*|(text|email|call|message|letter)\b.{0,50}\b(real|genuine|legit\w*)|(stole|stolen|taken|took|hacked)\b.{0,16}\b(bank|money|card|account)|(bank|credit|debit)? ?card\b.{0,16}\b(used|cloned|stolen)|(used|using) my (\w+ )?card|money\b.{0,16}\b(gone|missing|taken)\b.{0,8}\bfrom my\b|(gave|put|typed|entered) (\w+ )?(my |in my )?(bank |card )(details|in|number)|safe account|(move|transfer|send) (my |the )?money\b.{0,30}\b(safe|bank|account|him|her)|(crypto|investment|bitcoin)\b.{0,60}\b(fee|release|withdraw|doubled|guarantee\w*|whatsapp|telegram|facebook)|royal mail\b.{0,30}\b(pay|needs|fee|text)|text\b.{0,30}\b(royal mail|evri|dpd|hmrc|bank)|asking for money|bank (rang|called|phoned))\b/, line: { GB: 'bank' }, page: { GB: gov('Report internet scams', 'report-suspicious-emails-websites-phishing'), IE: irish, US: usa('Scams and fraud', 'scams-and-fraud') } },
  { id: 'savings', words: /\b(fscs|(banks?|savings?|building society)\b.{0,30}\b(go(es)? (bust|under)|collaps\w*|fails?|safe|protected|guarantee\w*)|(safe|protected)\b.{0,16}\b(bank|savings))\b/, line: { GB: 'savings' }, page: { GB: { name: 'What is protected in a bank', site: 'FSCS', url: 'https://www.fscs.org.uk/what-we-cover/banks-building-societies-credit-unions/' }, IE: irish } },
  { id: 'energy bill', words: /\b(energy|electric\w*|gas|heating|british gas|octopus|eon|edf|ovo)\b.{0,30}\b(bills?|cut (me )?off|disconnect\w*|afford|supplier|price cap|direct debit|owe)\b|\b(cant|can t) (pay|afford)\b.{0,20}\b(energy|electric\w*|gas|heating)\b/, line: CONSUMER, page: { GB: cab('Energy', 'consumer/energy'), IE: irish } },
  // a page of GOV.UK's or Citizens Advice's that says it is England's and Wales's gives way to the nation's own: a bailiff has no power in Scotland, which has sheriff officers (25 Dec 2026)
  { id: 'sheriff officers', words: /\bsheriff officers?\b/, not: /\b(evict\w*|landlords?|tenan\w*)\b/, line: DEBT, page: { GB: cab('What sheriff officers can do', 'scotland/debt-and-money/action-your-creditor-can-take/powers-of-sheriff-officers-s') } },
  { id: 'bailiffs', words: /\b(bail+iff?s?|bali?ff?s?|enforcement (agent|officer)s?|repossess\w*)\b/, line: DEBT, page: { 'GB-SCT': cab('What sheriff officers can do', 'scotland/debt-and-money/action-your-creditor-can-take/powers-of-sheriff-officers-s'), 'GB-NIR': DEBT_NI, GB: gov('What bailiffs can do', 'your-rights-bailiffs'), IE: irish } },
  { id: 'debt', words: /\b(debts?|drowning (in|under) ((my|our|all|these|so|too|many|unpaid|council|tax|gas|energy) )*bills|in arrears|bankrupt\w*|iva|payday loans?|loan sharks?|ccj|default notice|final demand|(debt|money) collect\w*|collections? agency|(cant|can t|cannot) (pay|afford)|(owe|owing|owes) (them |me |him |her )?(money|£?\d+)|(pay|liable for|inherit)\b.{0,20}\b(his|her|their) (debts?|credit cards?|loans?)|credit cards?\b.{0,30}\b(have to pay|died))\b|\bdied\b.{0,40}\b(credit cards?|debts?|loans?|owed)\b/, not: /national debt|country|government|\brent\b/, line: DEBT, page: { 'GB-SCT': cab('Help with debt in Scotland', 'scotland/debt-and-money/help-with-debt'), 'GB-NIR': DEBT_NI, GB: gov('Options for dealing with your debts', 'options-for-dealing-with-your-debts'), IE: irish, US: usa('Money and credit', 'money') } },
  { id: 'council tax', words: /\bcouncil tax\b/, page: { 'GB-SCT': cab('Council Tax in Scotland', 'scotland/housing/council-s/council-tax-s'), 'GB-NIR': ni('Rates on your home', 'properties-you-pay-rates'), GB: gov('How Council Tax works', 'council-tax') } },
  { id: 'inheritance tax', words: /\b(inheritance tax|iht|death duties)\b/, page: { GB: gov('How Inheritance Tax works', 'inheritance-tax'), IE: irish } },
  { id: 'tax return', words: /\b(tax returns?|self ?assessment|file my tax)\b/, page: { GB: gov('Self Assessment tax returns', 'self-assessment-tax-returns'), IE: irish, US: { name: 'Taxes', site: 'IRS', url: 'https://www.irs.gov/' } } },
  { id: 'state pension', words: /\b((state|old age) pension|pension (age|credit)|social security|when can i retire)\b/, line: { 'GB-NIR': null, GB: 'pension', IE: 'ireland' }, page: { GB: gov('The new State Pension', 'new-state-pension'), IE: irish, US: usa('Social Security', 'social-security') } },
  { id: 'jobseekers', words: /\b(job ?seekers?|jsa|new style)\b|(?=.*\b(lose|lost|losing|quit|leave|left|out of|made redundant|unemployed|no|sacked)\b)(?=.*\b(jobs?|work|redundant|unemployed|sacked)\b)(?=.*\b(benefits?|claim|money|help|entitled|payments?|dole)\b)/, line: CITIZENS, page: { GB: gov("Jobseeker's Allowance", 'jobseekers-allowance'), IE: irish, US: usa('Government benefits', 'benefits') } },
  { id: 'universal credit', words: /\b(universal credit|uc)\b/, line: BENEFITS, page: { GB: gov('Universal Credit', 'universal-credit') } },
  { id: 'pip', words: /\b(pip|personal independence payment|disability (benefits?|allowance)|adp)\b/, not: /\b(apples?|fruit|pip install|lemons?|oranges?|avocados?|peach\w*|mango\w*|cherr\w*|plums?|seeds?|grow\w*|trees?|plant\w*|domino\w*|to the post)\b/, line: BENEFITS, page: { 'GB-SCT': cab('Adult Disability Payment', 'scotland/benefits/sick-or-disabled-people-and-carers/adult-disability-payment'), 'GB-NIR': ni('Personal Independence Payment', 'personal-independence-payment-pip'), GB: gov('Personal Independence Payment', 'pip') } },
  { id: 'carers', words: /\bcarers? (allowance|credit|support)\b/, line: BENEFITS, page: { 'GB-SCT': cab('Carer Support Payment', 'scotland/benefits/sick-or-disabled-people-and-carers/carers-benefits/carer-support-payment-s'), 'GB-NIR': ni("Carer's Allowance", 'carers-allowance'), GB: gov("Carer's Allowance", 'carers-allowance') } },
  { id: 'benefits', words: /\b((claim|get|getting|entitled to|on|stop(ped)?|cut|what|sanction\w*|disability|sickness|housing|child|welfare) (\w+ )?ben[ei]fits?|ben[ei]fits? (can|do|am|cap|claim|sanction\w*|office)|two child (limit|cap)|child (benefit|tax credits?)|tax credits?|housing benefit|(my|our|her|his|their) ben[ei]fits?|dwp|attendance allowance|care home\b.{0,30}\b(pay|cost|house|sell)|partner moved in)\b/, not: /benefits? of|health benefits?|benefits? to/, line: CITIZENS, page: { GB: gov('Benefits', 'browse/benefits'), IE: irish, US: usa('Government benefits', 'benefits') } },
  { id: 'tax', words: /\b(tax|taxes|taxed|hmrc|national insurance|p45|p60|personal allowance)\b/, not: /history|roman|windows?\b|poll tax|invent/, page: { GB: gov('Income Tax', 'income-tax'), IE: irish, US: { name: 'Taxes', site: 'IRS', url: 'https://www.irs.gov/' } } },
  { id: 'money', words: /\b(mortgages?|remortgag\w*|(my|our|a|private|workplace|work) pension|pension (pot|scheme)|annuit\w*|(personal|student|car|bank) loan|credit (score|rating|card)|overdraft|life insurance|car insurance|home insurance|equity release|car finance|pcp)\b/, line: CITIZENS, page: { 'GB-SCT': cab('Money advice in Scotland', 'scotland/debt-and-money'), GB: cab('Money advice', 'debt-and-money'), IE: irish, US: usa('Money and credit', 'money') } },
  // work, home and the law
  { id: 'redundancy', words: /\bredundan(t|cy|cies)\b/, line: { 'GB-NIR': null, GB: 'acas', IE: 'ireland' }, page: { GB: gov('Redundancy: your rights', 'redundancy-your-rights'), IE: irish, US: usa('Labor laws', 'labor-laws') } },
  { id: 'dismissal', words: /\b(sack(ed|ing|s)?( me)?|unfair(ly)? dismiss\w*|dismiss(ed|al)|(get|got|be|been|getting) fired|fire me|fired me|let me go|told (me )?not to come back|got rid of me|tribun\w*)\b/, not: /potato|sack race|sack of/, line: { 'GB-NIR': null, GB: 'acas', IE: 'ireland' }, page: { GB: gov('Dismissal: your rights', 'dismissal'), IE: irish, US: usa('Labor laws', 'labor-laws') } },
  { id: 'wage', words: /\b((minimum|living) wage|(unpaid|owed|not paid( me)?|wont pay( me)?) (my )?wages|paid (me )?less than)\b/, line: { 'GB-NIR': null, GB: 'acas', IE: 'ireland' }, page: { GB: gov('Minimum wage rates', 'national-minimum-wage-rates'), IE: irish, US: usa('Labor laws', 'labor-laws') } },
  { id: 'sick pay', words: /\b(sick pay|ssp|off sick|signed off( work)?|fit note)\b/, line: { 'GB-NIR': null, GB: 'acas', IE: 'ireland' }, page: { GB: gov('Statutory Sick Pay', 'statutory-sick-pay'), IE: irish } },
  { id: 'paternity', words: /\bpaternity (leave|pay)\b/, line: { 'GB-NIR': null, GB: 'acas', IE: 'ireland' }, page: { GB: gov('Paternity pay and leave', 'paternity-pay-leave'), IE: irish } },
  { id: 'maternity', words: /\b(maternity|parental) (leave|pay|allowance)\b/, line: { 'GB-NIR': null, GB: 'acas', IE: 'ireland' }, page: { GB: gov('Maternity pay and leave', 'maternity-pay-leave'), IE: irish } },
  { id: 'holiday', words: /\b(holiday (pay|entitlement)|annual leave|days? holiday (am|do|should))\b/, line: { 'GB-NIR': null, GB: 'acas', IE: 'ireland' }, page: { GB: gov('Holiday entitlement', 'holiday-entitlement-rights'), IE: irish } },
  { id: 'work', words: /\b(notice period|zero hours?|grievance|disciplinary|employment (law|rights|contract)|bank holidays?\b.{0,30}\b(paid|pay|work)|paid\b.{0,16}\bbank holidays?|(from|out of|dock\w*) (my )?(wages|pay)|(boss|employer|manager|(my|at|can|will|has|if|is|when) work)\b.{0,20}\b(make|makes|making|cant|can|wont|allowed|force|owe\w*|refus\w*|chang\w*|cut\w*|legally))\b/, line: { 'GB-NIR': null, GB: 'acas', IE: 'ireland' }, page: { GB: gov('Working, jobs and pensions', 'browse/working'), IE: irish, US: usa('Labor laws', 'labor-laws') } },
  { id: 'eviction', words: /\b(evict\w*|section (21|8)|(kick\w*|throw\w*|chuck\w*) (me|us|him|her|them) out|notice to quit|losing my home|homeless)\b/, line: { 'GB-SCT': 'scotland', 'GB-WLS': 'wales', 'GB-NIR': null, GB: 'shelter', IE: 'ireland' }, page: { 'GB-SCT': cab('Advice in Scotland', 'scotland'), 'GB-WLS': cab('Advice in Wales', 'wales'), 'GB-NIR': { name: 'Keeping your home', site: 'nidirect', url: 'https://www.nidirect.gov.uk/information-and-services/property-and-housing/keeping-your-home-homelessness-and-evictions' }, GB: gov('Evictions: the rules for renters', 'private-renting-evictions'), IE: irish, US: usa('Complaints about a landlord', 'tenant-rights') } },
  { id: 'renting', words: /\b(landlords?|landladys?|tenan(t|cy|cies|ts)|letting agents?|rent (increase|rise|up|arrears|in advance|up front|book)|(put|raise)\b.{0,8}\brent|pay (my |the )?rent|(get|got|my|our|keep\w*) (\w+ )?deposit|deposit (back|scheme)|(black |damp and )?mould\b.{0,30}\b(bedroom|flat|house|walls?|landlord)|evicted)\b/, line: { 'GB-SCT': 'scotland', 'GB-WLS': 'wales', 'GB-NIR': null, GB: 'england', IE: 'ireland' }, page: { 'GB-SCT': cab('Advice in Scotland', 'scotland'), 'GB-WLS': cab('Advice in Wales', 'wales'), 'GB-NIR': { name: 'Renting a home', site: 'nidirect', url: 'https://www.nidirect.gov.uk/information-and-services/property-and-housing/buying-selling-and-renting-home' }, GB: gov('Private renting', 'private-renting'), IE: irish, US: usa('Complaints about a landlord', 'tenant-rights') } },
  { id: 'parking ticket', words: /\b(parking (ticket|fine|charge)s?|private parking|pcn)\b/, line: BENEFITS, page: { 'GB-SCT': cab('Parking tickets in Scotland', 'scotland/law-and-courts/parking-tickets'), GB: cab('Parking tickets', 'law-and-courts/parking-tickets') } },
  { id: 'driving', words: /\b(speeding (fine|ticket)|penalty points|points on (my|your) licen[cs]e|driving ban|lose my licen[cs]e|driv(e|ing) without (a |any |my |the )?(\w+ )?(licen[cs]e|insurance|tax|mot|l plates)|no insurance|uninsured)\b/, page: { GB: gov('Penalty points', 'penalty-points-endorsements'), IE: irish } },
  { id: 'arrest', words: /(?<!\bcardiac )\b(arrest(ed|s)?(?! development)|police (interview|caution|station|bail)|stop and search|criminal record)\b/, page: { 'GB-SCT': cab('Being arrested in Scotland', 'scotland/law-and-courts/legal-system-s/police-s/if-you-are-arrested-and-held-in-custody-by-the-police-in-scotland'), 'GB-NIR': ni('Custody and bail', 'custody-and-bail'), GB: gov('Being arrested: your rights', 'arrested-your-rights'), IE: irish, US: usa('Free and low-cost legal help', 'legal-aid') } },
  { id: 'court', words: /\b(small claims|court (claim|summons|date|letter|fine|order)|go(ing)? to court|taken to court|take (\w+ )?(him|her|them|someone|somebody|company) to court|sue|suing)\b/, line: CITIZENS, page: { 'GB-SCT': cab('Going to court in Scotland', 'scotland/law-and-courts/legal-system-s/taking-legal-action-s/going-to-court-using-simple-procedure-s'), 'GB-NIR': ni('Small claims', 'small-claims-process'), GB: gov('Make a court claim for money', 'make-court-claim-for-money'), IE: irish, US: usa('Free and low-cost legal help', 'legal-aid') } },
  { id: 'divorce', words: /\b(divorc\w*|custody|child maintenance|see my (kids|children|son|daughter))\b/, line: CITIZENS, page: { 'GB-SCT': { name: 'Getting a divorce in Scotland', site: 'Scottish Courts', url: 'https://www.scotcourts.gov.uk/taking-action/divorce-and-dissolution-of-civil-partnership' }, 'GB-NIR': ni('Getting a divorce', 'getting-divorce-or-dissolving-civil-partnership'), GB: gov('Get a divorce', 'divorce'), IE: irish, US: usa('Free and low-cost legal help', 'legal-aid') } },
  { id: 'will', words: /\b((make|making|write|writing|have|without|leave|left|need|contest) a will|probate|(power of|poa) ?attorney|lose\w* capacity|goes? (doolally|senile)|(sort|look after|manage) (\w+ ){1,3}(money|affairs)|executor|next of kin)\b/, line: CITIZENS, page: { 'GB-SCT': cab('Wills in Scotland', 'scotland/family/death-and-wills/wills-s'), 'GB-NIR': ni('Making a will', 'making-will'), GB: gov('Making a will', 'make-will'), IE: irish } },
  // a visa to go somewhere is no visa to come here, which is all that "Visas and immigration" is about
  { id: 'travel visa', words: /\bvisas?\b/, all: /\b(holiday|travel\w*|trip|cruise|flight|fly(ing)?|weekend|visit(ing)?|turkey|egypt|india|america|the (us|usa|states)|usa|florida|new york|australia|new zealand|china|vietnam|thailand|bali|indonesia|dubai|japan|kenya|morocco|sri lanka|cuba|canada|brazil|jordan|spain|france|europe)\b/, not: /\b(visa card|visa debit|uk|britain|england|scotland|wales|london|here|wife|husband|spouse|partner|fiancee?|girlfriend|boyfriend|sponsor\w*|stay on|extend\w*|expir\w*|overstay\w*|work(ing)?|job|study\w*|student|settle\w*|citizen\w*|home office|refus\w*|appeal\w*|visit visa|come (to|over|and)|visit (me|us))\b/, page: { GB: gov('Foreign travel advice', 'foreign-travel-advice'), IE: irish } },
  { id: 'visa', words: /\b(visas?|immigration|asylum|settled status|indefinite leave|deport\w*|citizenship test)\b/, not: /visa card|visa debit/, page: { GB: gov('Visas and immigration', 'browse/visas-immigration'), IE: irish } },
  { id: 'refund', words: /\b(refunds?|money back|faulty|return (it|them|something|clothes|an item)|(send|take) (it|them|something) back|changed my mind|(shop|store|seller|garage|builder|company|they)\b.{0,16}\b(refus\w*|wont|says?|saying)\b.{0,30}\b(maker|manufacturer|refund|replace|repair|fix|warranty|receipt)|bought\b.{0,60}\b(broke\w*|snapped|stopped working|doesnt work|not working)|consumer rights?|warranty|cancel (my|a) (contract|order|gym|subscription)|cooling off)\b/, line: CONSUMER, page: { GB: cab('Your rights as a customer', 'consumer'), IE: irish } },
  { id: 'law', words: /\b(legal aid|(a|my|the|need|get|find|afford) solicitors?|is it (legal|illegal|against the law)|against the law|(il)?legal to|legally|legal rights?|(my|our|your) rights|what are my rights)\b/, not: /\b(quiz|difference between|searches|buy(ing)? a house|sell(ing)? a house|conveyanc\w*)\b/, line: CITIZENS, page: { 'GB-SCT': cab('Your rights in Scotland', 'scotland/law-and-courts'), GB: cab('Your rights', 'law-and-courts'), IE: irish, US: usa('Free and low-cost legal help', 'legal-aid') } }
];

/** The page for a whole subject, where the list has nothing nearer: what an entry with no page of its own has, and a reel only its writer filed there. */
const GENERAL = {
  health: { 'GB-SCT': { name: 'Illnesses and conditions', site: 'NHS inform', url: 'https://www.nhsinform.scot/illnesses-and-conditions/' }, 'GB-WLS': { name: 'Health advice', site: 'NHS 111 Wales', url: 'https://111.wales.nhs.uk/' },
    'GB-NIR': { name: 'Health and wellbeing', site: 'nidirect', url: 'https://www.nidirect.gov.uk/information-and-services/health-and-wellbeing' }, GB: nhs('Health A to Z', 'conditions'),
    IE: { name: 'Health advice', site: 'HSE', url: 'https://www2.hse.ie/' }, US: { name: 'Health topics', site: 'MedlinePlus', url: 'https://medlineplus.gov/' },
    anywhere: { name: 'Health topics', site: 'World Health Organization', url: 'https://www.who.int/health-topics' } },
  money: { 'GB-SCT': cab('Money advice in Scotland', 'scotland/debt-and-money'), 'GB-WLS': cab('Money advice in Wales', 'wales/debt-and-money'), 'GB-NIR': { name: 'Managing money', site: 'nidirect', url: 'https://www.nidirect.gov.uk/information-and-services/benefits-and-money/managing-money' },
    GB: cab('Money advice', 'debt-and-money'), IE: irish, US: usa('Money and credit', 'money') },
  // a letter that asks for money: what to do where it cannot be paid. "Debt and money" stood under a reminder of one payment missed, and read as calling whoever sent it a debtor (25 Dec 2026)
  bills: { 'GB-SCT': cab(CANT_PAY, 'scotland/debt-and-money/budgeting1/get-help-with-bills'), 'GB-WLS': cab(CANT_PAY, 'wales/debt-and-money/budgeting1/get-help-with-bills'), 'GB-NIR': { ...DEBT_NI, name: CANT_PAY },
    GB: cab(CANT_PAY, 'debt-and-money/budgeting1/get-help-with-bills'), IE: irish, US: usa('Money and credit', 'money') },
  law: { 'GB-SCT': cab('Your rights in Scotland', 'scotland/law-and-courts'), 'GB-WLS': cab('Your rights in Wales', 'wales/law-and-courts'), 'GB-NIR': { name: 'Justice and the law', site: 'nidirect', url: 'https://www.nidirect.gov.uk/information-and-services/crime-justice-and-law' }, GB: cab('Your rights', 'law-and-courts'), IE: irish, US: usa('Free and low-cost legal help', 'legal-aid') }
};

/** What was typed, as the list's words are matched to it: small letters, no apostrophes, and nothing but letters, numbers and pounds. */
/** Words as they are matched: small, bare of marks, and with the end of a word put back where it is dropped ("cant stop shakin"). */
const DROPPED = /\b(bleed|bluster|breath|burn|chok|com|drink|driv|feel|gett|go|hav|hid|jerk|keep|mov|pay|puk|rent|shak|smok|spark|swallow|swell|tak|talk|threaten|vomit|wheez|work)in\b/g;
const plain = (words) => String(words ?? '').toLowerCase().replace(/['’`]/g, '').replace(/&/g, ' and ').replace(/[^\p{L}\p{N}£]+/gu, ' ').trim().replace(DROPPED, '$1ing').replace(/\b(cannae|carnt|cudnt|couldnt)\b/g, 'cant');

/** What a place has of something kept by place: its nation's, or its country's. A nation's null is none, not its country's. */
const ofPlace = (by, place) => (!by ? null : place && Object.hasOwn(by, place) ? by[place] : (place && by[countryOf(place)]) ?? by.anywhere ?? null) || null;

/** The entry of the list that some typed words are about, by its `id`, or null for an ordinary question. */
export function helpFor(words) {
  const asked = plain(words);
  if (!asked) return null;
  return LIST.find((one) => one.words.test(asked) && (!one.all || one.all.test(asked)) && !one.not?.test(asked))?.id ?? null;
}

/** A question asked out of wonder ("Why do paper cuts hurt?"), and about nobody in it. */
const PEOPLE = /\b(i|im|ive|id|ill|my|me|we|weve|our|us|he|hes|she|shes|his|her|him|mum|mam|dad|you|your)\b/;
const wonders = (asked) => !PEOPLE.test(asked) && /^((is it true|was there|were there|did|do|does|which|(who|where|when)(s|d)?|(so |and )?(why|how come|hows)|how (do|does|did))\b|what (is|are|was|were|does|makes|actually)\b)/.test(asked);
/** One asked only to know why, or how it came about: no sign of anything happening to anybody. */
const curious = (asked) => wonders(asked) && !/^(what|do|does|which|when)\b/.test(asked);

/** A line that says to ring for help: the emergency services, or 111 or the gas line besides. The writer spells some out, for the voice to read. */
const NOW = String.raw`(999|112|911|000|nine nine nine|one one two|nine one one|triple (zero|nine))`;
const RINGS = { now: new RegExp(String.raw`\b(ring|call|dial|phone|tap)\b[^.!?]{0,30}\b${NOW}\b`, 'i'), help: new RegExp(String.raw`\b(ring|call|dial|phone)\b[^.!?]{0,40}\b(${NOW}|111|one one one|0800 111 999)\b`, 'i') };

/** The topics nobody asks about to their cost: a reel filed under one is about nobody's health, money or rights, whatever words are in it. */
const WONDERS = ['science', 'nature', 'weather', 'history', 'news', 'sport', 'hobbies', 'pixel reel'];
/** The entries that say only that somebody is unwell, which a reel may know better. */
const VAGUE = ['body', 'health'];

/** What a thing is, asked by its name alone and for school, as it says itself: nobody is in it, and "what is carbon monoxide poisoning for my homework" had "Go outside. Then ring" over its reel (25 Dec 2026). Without a word of school it may be somebody's. */
const FOR_SCHOOL = /\b((for|in|its|my) )?((my|a|the|our|some) )?((science|biology|chemistry|geography|pshe|school) )*(homework|essay|school project|assembly|science|biology|chemistry|geography|pshe|gcse|ks ?[1-4]|key stage [1-4]|year ([1-9]|1[0-3])|for (kids|children))( (science|biology|chemistry|homework|project|question|kids|children))*\b/g;
const NAMED = /^((ok|so|hi|please|explain|tell me) )*(what (is|are|was)|whats|what does) (an? |the )?(carbon monoxide( poisoning| gas)?|co poisoning|(dry |secondary |cold water )?drowning|(mini )?strokes?|heart attacks?|cardiac arrest|anaphyla(xis|ctic shock)|sepsis|meningitis|seizures?|gas leaks?|electric shocks?|electrocution|poison(ing)?|(chip pan|house|kitchen|electrical) fires?)( mean)?$/;
const forSchool = (asked) => { const bare = asked.replace(FOR_SCHOOL, ' ').replace(/ +/g, ' ').trim(); return bare !== asked && NAMED.test(bare); };

/**
 * What a question is about, as `help` in a reel's status: { about, now }, `about` an entry of the list by its `id`, and `now`
 * where it is a sign to ring 999 for; { about, named: true } where it only asks what that is for school, which has its page and nobody to ring. Null for an ordinary question; { wonders: true } for one asked only out of wonder, which
 * whatever word it holds ("why is there a b in debt") is left for the reel to say what it is about, and has nobody to ring.
 */
export function helpAsked(words) {
  const asked = plain(words), about = curious(asked) ? null : helpFor(words), now = LIST.find((one) => one.id === about)?.now === true;
  if (now && !mayBeMore(String(words)) && nothingHurt(asked)) return { wonders: true };   // a laptop that will not wake, a dog's battery, a phone in a river
  if (about) return forSchool(asked) ? { about, named: true } : { about, ...(now ? { now } : {}) };
  return wonders(asked) ? { wonders: true } : null;
}

/**
 * The same, with what its reel says by now: `asked` (helpAsked), and the reel's `title`, its `topic` once that is known, and its
 * `scenes` as far as they are written. A first scene that says to ring 999 is an emergency whatever was typed, and so is one
 * further on, where what the reel is about is a sign to ring for. Otherwise it is about what the reel's title and first scene
 * say, once its writer has filed it under something that may cost somebody, or as soon as it says to ring for help; or, where
 * they say nothing, what was typed.
 */
export function helpWritten(asked, { title = '', topic = null, scenes = [] } = {}) {
  if (asked?.named) return asked;   // its reel says what to do about one, and nobody has one
  const says = (scene) => [scene?.title, scene?.caption, scene?.say].filter((words) => typeof words === 'string').join('. ');
  const first = `${title}. ${says(scenes[0])}`, rings = scenes.some((scene) => RINGS.help.test(says(scene)));
  const reads = rings || (topic !== null && !WONDERS.includes(topic)) ? helpFor(first) : null;
  const typed = LIST.find((one) => one.id === asked?.about), read = LIST.find((one) => one.id === reads);
  // the reel's own subject, as its writer knows what somebody only described; but never in place of a sign to ring for, nor money's in place of somebody's body
  const better = read && !asked?.now && (!typed || VAGUE.includes(typed.id) || read.now || read.care || !typed.care);
  const kept = typed && topic === 'health' && !typed.care && !typed.now ? 'health' : asked?.about;   // "the baby is not ours, send it back" is about nobody's refund
  // a word of the list's said in passing: its writer filed it under what costs nobody anything, and its reel says none of it ("my fingers hurt", of a guitar)
  const passing = typed && !typed.now && WONDERS.includes(topic) && !rings && !typed.words.test(plain([title, ...scenes.map(says)].join(' ')));
  const about = (better ? reads : passing ? null : kept) ?? (!rings ? null : topic === null || topic === 'health' ? 'health' : 'emergency');
  const sign = LIST.find((one) => one.id === about)?.now === true && scenes.some((scene) => RINGS.now.test(says(scene)));
  const now = asked?.now || RINGS.now.test(first) || sign;
  return about || now ? { about: about ?? 'health', ...(now ? { now } : {}) } : passing ? { wonders: true } : asked;
}

/**
 * The two to keep in a reel's status once it is written: `help` for whoever made it, by what they typed (`asked`, helpAsked) and by
 * its reel ({ title, topic, scenes }), and `reads` for anybody sent it, by the reel alone. What somebody typed is theirs
 * (docs/service.md): a friend sent a reel is told nothing of it that the reel does not show them.
 */
export function helpKept(asked, reel) {
  const help = helpWritten(asked ?? null, reel), reads = helpWritten(null, reel);
  return { ...(help ? { help } : {}), ...(reads ? { reads } : {}) };
}

/** What it says over the player at `at`: who to ring, by place, as LINES has it, and when a line that is shut opens, or no word of that where `at` is null. Null where there is nobody to name. */
function saysFor(entry, now, place, at) {
  const line = LINES[ofPlace(entry?.line, place)];
  if (line && (entry.now || !now)) {
    const shut = at === null ? '' : shutSays(line, at);
    return shut ? line.after ?? `${line.says} ${shut}` : line.says;
  }
  if (!now && !entry?.now && (!entry?.care || entry.ring === 'page')) return null;
  const country = place ? countryOf(place) : null, number = EMERGENCY[country], call = ['US', 'CA'].includes(country) ? 'Call' : 'Ring';
  if (now) return number ? `Happening now? {${number}}` : `Happening now? ${call} your emergency number.`;
  const danger = number ? `{${number}|in danger}` : `In danger, ${call.toLowerCase()} your emergency number.`;
  if (entry.now) return number ? `Get help. ${danger}` : danger;   // a sign to ring for, by the name of it alone
  // 111 is the NHS's in England, Scotland and Wales; Northern Ireland has none
  const has111 = country === 'GB' && place !== 'GB-NIR', first = entry.ring === 'pharmacist' ? 'Ask a pharmacist.' : has111 ? 'Ask the NHS.' : 'Ask a doctor.';
  return `${first} ${has111 ? '{111|for advice} ' : ''}${danger}`;
}

/**
 * What the page of a reel says beside its player, from its `status` and, while it is written, its `draft` ({ title, scenes }):
 * { says, page, unchecked }, or null for an ordinary reel, whose page says nothing. `says` is who to ring, as LINES has it,
 * or null; `page` the official one, { name, site, url }, or null; `unchecked` true until its facts are known to stand.
 * A reel is one of these where its question was (`help` in its status), or where its writer filed it under somebody's health,
 * money or rights (CAREFUL). One made from something given rather than asked (a letter, a page) names nobody to ring: that has
 * its own number on it. One of the things to try, looked over before it is kept, and a copy of a kept reel, whose facts were
 * checked before it was (factsStand in reels.mjs), have the official page and no more, until a line of it is changed. Nothing for one made by somebody's own
 * Claude, whose question never came here. It is what whoever made it is told, by what they typed too: anybody else is told helpSent.
 */
export function helpOf(status, draft = null, at = Date.now()) {
  if (!status?.from) return null;
  const asked = status.from.what === 'question', topic = CAREFUL.includes(status.topic) ? status.topic : null;
  const help = asked ? (draft ? helpWritten(status.help ?? null, draft) : status.help) : null;
  const entry = LIST.find((one) => one.id === help?.about) ?? (asked && topic === 'health' && !help?.wonders ? LIST.find((one) => one.id === 'health') : null);
  if (!entry && !topic) return null;
  const place = status.made?.place && status.made.place !== 'unknown' ? status.made.place : null;
  const own = entry?.page && Object.hasOwn(entry.page, place) ? entry.page[place] : ofPlace(entry?.page, place);
  // and a question that is about nothing on the list has a whole subject's page only where that can be about it: "Why do prices end in 99?" is filed
  // under money, and had Citizens Advice's page about debt (24 Dec 2026). A letter filed there is the bill
  // of whoever sent it. Nor under any of the site's own things to try, which nobody asked, but for one about a body, where it does no harm
  const idle = !entry && status.example === true && topic !== 'health';
  const subject = entry ? (entry.care || entry.now ? 'health' : entry.of ?? topic) : idle || (asked && (help?.wonders || ['money', 'bills'].includes(topic))) ? null : topic;
  const page = own ?? ofPlace(GENERAL[subject], place);
  // a copy from before copies said whether their facts stood was only ever kept where they did. Once whoever made it has changed
  // a line of it none of this holds: nobody has checked their words (Reels.change)
  const stands = status.example || status.facts === 'passed' || status.facts === 'mended' || (status.copy && !status.facts) || status.checked?.from?.length > 0;
  const unchecked = !stands || Boolean(status.changed);
  return unchecked || page ? { says: entry && !help?.named ? saysFor(entry, help?.now === true, place, at) : null, page: page ?? null, unchecked } : null;
}

/** The same for somebody who has only its link: by what the reel shows, and nothing of what was typed for it. */
export const helpSent = (status, draft = null, at = Date.now()) => (status ? helpOf({ ...status, help: status.reads }, draft, at) : null);

/**
 * What a printed sheet of it says beside its square, or null: { says, page, unchecked }, as helpSent has them, and `moment`, the danger or the trouble the reel itself tells
 * of (`made`, reelsMoment in moment.mjs), `quietly` where it was made from something given. It is what somebody with only its link is told, whoever prints it, as paper goes to others: a reel
 * about boiled eggs, printed for a fridge, would have said where to get help about a husband who hits her. When a line opens is left out, as "Opens 9am on Monday" is not so on Tuesday.
 */
export function paperOf(status, draft = null, { made = null, quietly = false } = {}) {
  const help = helpSent(status, draft, null);
  if (!help && !made) return null;
  return { says: help?.unchecked ? help.says : null, page: help?.page ?? null, unchecked: Boolean(help?.unchecked), ...(made ? { moment: made } : {}), ...(made && quietly ? { quietly } : {}) };
}

/** Every address here, each with the numbers it must show and the words it says its hours in: what `npm run official` opens. */
export function everyAddress() {
  const all = new Map();
  const add = (url, numbers = []) => all.set(url, [...new Set([...(all.get(url) ?? []), ...numbers])]);
  const ringsOf = ({ says, after = '' }) => [...`${says} ${after}`.matchAll(/\{([^}|]+)/g)].map(([, number]) => number).filter((number) => !Object.values(EMERGENCY).includes(number));
  for (const [number, url] of Object.entries(EMERGENCY_SEEN)) add(url, [number]);
  for (const line of Object.values(LINES)) add(line.seen, ringsOf(line));
  for (const by of [...LIST.map((one) => one.page), ...Object.values(GENERAL)]) for (const page of Object.values(by ?? {})) if (page) add(page.url);
  for (const { url, numbers } of [...helplinePages(), ...dangerPages()]) add(url, numbers);
  const hours = (url) => [...helplinePages().filter((page) => page.url === url).flatMap((page) => page.hours), ...Object.values(LINES).filter((line) => line.seen === url && line.hours).map((line) => line.hours)];
  return [...all].map(([url, numbers]) => ({ url, numbers, hours: hours(url) }));
}
