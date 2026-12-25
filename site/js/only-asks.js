// A few ordinary questions that the rules in trouble.js take for somebody's trouble, known whole: every word of the line, from its first to its last, is in the pattern, and with one word more it is heard as
// before. "What is my due date if my last period was 3 November" was answered "We are so sorry", with who to ring about a baby who has died (25 Dec 2026). Never a part of a line: each time a rule was made to
// let one off by a part, it lost a cry. Every line is as mended() leaves it: small letters, no marks.
const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)', DAY = '(?:the )?\\d{1,2}(?:st|nd|rd|th)?(?: of)?';
const WHEN = `(?:(?:on |about |around )?(?:${DAY} ${MONTH}|${MONTH} ${DAY})(?: 20\\d\\d)?|(?:on )?\\d{1,2} \\d{1,2} (?:20)?\\d\\d|(?:\\d+|two|three|four|five|six|seven|eight) weeks ago)`;
const PERSON = '(?:mum|dad|nan|grandad|husband|wife|partner|uncle|aunt|auntie|brother|sister|son|daughter|friend|neighbour|mother in law|father in law)', THEM = '(?:he|she|they|i|we)', AGO = '(?:last (?:year|month|week)|(?:\\d+|a few|two|three|four|five) (?:years|months|weeks) ago|recently)';
const ILL = '(?:(?:(?:breast|bowel|lung|skin|prostate|terminal) )?cancer|dementia|alzheimers|parkinsons|ms|multiple sclerosis|copd|arthritis|diabetes|epilepsy|asthma|fibromyalgia|heart failure|autism|(?:a|had a) (?:mild |bad )?(?:stroke|heart attack|bad back|bad knee|new hip)|motor neurone disease)';
const BENEFIT = '(?:pip|dla|esa|attendance allowance|carers allowance|universal credit|pension credit|personal independence payment|disability living allowance|disability benefits?|benefits|a blue badge|blue badge)';
const GET = `(?:get|claim|have|apply for|qualify for|ask for)(?: any)?`;
const LEFT = '(?:(?:his|her|their|a|the) (?:house|flat|car|savings|money)|some money|(?:\\d+|£\\d+)(?: pounds| quid)?)', TAX = '(?:do|will|would) i (?:have to |need to )?pay (?:any |inheritance )?tax(?: on (?:it|that))?|is there (?:any )?(?:inheritance )?tax (?:to pay )?on (?:it|that)|do i need (?:a solicitor|probate)|how long does probate take';
const whole = (...all) => new RegExp(`^ (?:(?:hi|hello|please) )?(?:${all.join('|')})(?: (?:please|thanks|thank you))? $`);
/** A baby that is on its way, or well. */
const BABY = whole(`(?:what|when)(?:s| is) (?:my|the|our) (?:babys? )?due date(?: calculator| if my last period (?:was|started) ${WHEN})?`, `(?:my last period (?:was|started) ${WHEN} )(?:what|when)(?:s| is) (?:my|the) due date`, `(?:how (?:do|can) i (?:work out|calculate|find out)|calculate|work out) my (?:babys? )?due date`, 'due date calculator', 'pregnancy due date calculator',
  `can i (?:fly|travel|work) (?:after|past|before) my due date`, 'what happens if i go (?:past|over) my due date', '(?:when|what week) can you hear (?:a|the|the babys) heartbeat', 'my baby (?:has )?passed (?:his|her) (?:newborn )?hearing test',
  '(?:when is )?my library book(?:s)? due date');
/** Somebody ill, and what they may claim. */
const CLAIM = whole(`(?:my|our) ${PERSON} (?:has|had|has got|got|has had) ${ILL}(?: and ${ILL})?(?: ${AGO})?(?: and)?(?: (?:he|she) (?:cant work|cant walk far|is retired|is \\d\\d|needs care|lives alone))?(?: so)? (?:can|could|will|would|should) ${THEM} ${GET} ${BENEFIT}(?: for (?:it|him|her|this))?`,
  `can (?:my|our) ${PERSON} ${GET} ${BENEFIT} (?:if|as|because|when|now) (?:he|she) (?:has|had|has got|has had) ${ILL}`, `is (?:my|our) ${PERSON} (?:entitled to|eligible for) ${BENEFIT} (?:if|as|because) (?:he|she) (?:has|had|has got|has had) ${ILL}`);
/** A will, by whoever pays the tax on it: somebody has died all the same, so they have who to ring about that. */
const WILL = whole(`my ${PERSON} (?:has )?(?:died|passed away)(?: ${AGO})? and (?:has )?left me ${LEFT}(?: in (?:his|her|their) will)?(?: and)? (?:${TAX})`, `my ${PERSON} left me ${LEFT} in (?:his|her|their) will(?: and)? (?:${TAX})`);

/** What shouted 999: a baby that is used to the breast, and who is hard to wake every morning; never one who will not wake now. */
const NO_HURRY = whole('(?:how do i get )?(?:my|our) (?:exclusively )?breastfed (?:baby|son|daughter)(?: (?:to|wont|doesnt|refuses to))? take (?:a|the) bottle(?: (?:what can i do|what do i do|any tips))?',
  '(?:why )?(?:cant )?my (?:teenage |teenager )?(?:son|daughter|teenager)(?: (?:cant|wont|never|struggles to|doesnt))? wake up in the mornings');

/** `said` without its commas and question marks; nothing, where it is too long to be one question. */
const plain = (said) => (said.length > 200 ? '' : said.replace(/[^a-z0-9\u00a3]+/gi, ' '));

/** What `said` (mended) is where it is one of these: 'died', or 'nobody' where it is nobody's trouble; or null, where the rules are to say. */
export const onlyAsks = (words) => { const said = plain(words); return !said ? null : WILL.test(said) ? 'died' : [BABY, CLAIM, NO_HURRY].some((one) => one.test(said)) ? 'nobody' : null; };
/** Whether `said` (mended) is one that the emergency rules take for one. */
export const noHurry = (words) => NO_HURRY.test(plain(words));
