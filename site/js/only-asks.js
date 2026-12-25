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

/**
 * A thing or a pet, where nobody is hurt: "my laptop wont wake up from sleep", "my dog ate a battery", "my phone fell in the river" and "how do i teach my child to dial 999" had "Happening now? 999" (25 Dec 2026).
 * Whole lines too, so "my son wont wake up", "my dog bit my son and it wont stop bleeding" and "my phone fell in the river and he went in after it" ring as they did. A line of these must hold no word that may be
 * somebody: a boy called Teddy or Mac, a girl called Alexa or Cat (A_NAME), "my little mouse", a trainer, the hen of a hen party; nor "he" of a thing, nor clothes or a toy in the water, which may be all there is to see of a child.
 */
const TO_IT = '(?: (?:help|what (?:do|can|should) i do|any (?:ideas|tips|advice)|how (?:do|can) i (?:fix|mend|stop|save|dry|wake|get) it(?: (?:up|out|back|working))?|will it (?:be (?:ok|okay|all right|alright)|(?:still )?work)|is it (?:broken|normal|ruined)|why))?';
/** And of one in the water: never how to get it out, as somebody may go in after it; nor one in the bath, where it may be on charge. */
const WHAT_NOW = '(?: (?:help|any (?:ideas|tips|advice)|how (?:do|can) i (?:fix|mend|dry) it(?: out)?|will it (?:be (?:ok|okay|all right|alright)|(?:still )?work)|is it (?:broken|ruined)|why))?';
const TO_A_PET = '(?: (?:help|what (?:do|can|should) i do|any (?:ideas|tips|advice)|how (?:do|can) i (?:stop|help|wake) (?:it|him|her)(?: up)?|will (?:it|he|she) (?:be (?:ok|okay|all right|alright)|die)|is (?:it|that) (?:ok|okay|bad|normal|poisonous|serious)|(?:do i|should i) (?:ring|call|need) (?:a|the) vet|why))?';
const SCREEN = '(?:(?:work|new|old|kids|gaming|second|windows|hp|dell|lenovo|acer|asus|samsung|android|apple) )*(?:laptop|computer|pc|desktop|macbook(?: air| pro)?|imac|ipad|iphone|phone|mobile|kindle|fire stick|tv|telly|television|monitor|xbox|playstation|ps[345]|nintendo switch|steam deck|chromebook|printer|apple watch|smart ?watch|fitbit|garmin(?: watch)?|router|gopro|controller|keyboard)';
const SLEEPS = '(?: (?:from|after|out of|in) (?:sleep(?:ing)?|rest|hibernat(?:ion|ing|e)|standby|(?:the|an) update)(?: mode)?)?(?: (?:when|if|after|even when) i (?:move|touch|press|open|tap|click|raise|plug in) (?:the |a |any |its |my )?(?:mouse|keys?|keyboard|lid|(?:power |home |side |top )?button|screen|wrist|space ?bar|touchpad|charger)| with (?:the )?(?:keyboard|mouse))?(?: windows 1[01])?(?: black screen)?';
const PET = '(?:(?:old|new|neighbours|sisters|mums|friends) )*(?:dog|puppy|cat|kitten|rabbit|hamster|guinea pig|gerbil|tortoise|parrot|budgie|ferret|horse|pony|goldfish|labrador|spaniel|staffie|cockapoo|greyhound|whippet|collie|dachshund)s?';
const EATS = '(?:ate|eaten|eating|swallowed|licked|licking|chewed|chewing|drank|drunk|got hold of|got into)', BITS = '(?:(?:a|an|some|my|the|his|her|one|two|half|all|of|whole|bit|piece|pack|packet|bar|box|tiny|small|big|little|aa|aaa|button|dark|milk) )*(?:batter(?:y|ies)|magnets?|chocolate|easter eggs?|raisins?|grapes?|sultanas?|christmas (?:cake|pudding)|mince pies?|onions?|garlic|macadamia nuts?|avocado|lilies|(?:a|some|the) (?:lily|ivy)|daffodils?|tulips?|poinsettia|mushrooms?|acorns?|conkers?|slug pellets?|rat poison|bleach|antifreeze|paint|glue|detergent|washing tablets?|dishwasher tablets?|chewing gum|xylitol|tinsel|string|elastic bands?|hair ?bands?|socks?|toys?|lego|stones?|bones?|corn cob|plastic|foil|tissue|paracetamol|ibuprofen|tablets?|pills?|medicine|vitamins?)';
const A_PART = '(?:claw|paw|nail|ear|nose|leg|tail|tongue|mouth|tooth|gum|beak)';
const PET_ILL = `(?:(?:wont|cant|doesnt|isnt|not) (?:wake|waking)(?: up)?|(?:wont|doesnt) stop (?:bleeding|shaking|wheezing|coughing|choking|being sick|vomiting)(?: from (?:his|her|its|the|a) ${A_PART})?|(?:is |keeps |has started )(?:wheezing|choking|shaking|limping|bleeding)|(?:is having|having|had|has had|just had) an? (?:fit|seizure|stroke|heart attack))`;
const LOSES = '(?:(?:car|house|door|wedding|engagement|new|work|reading) )*(?:phone|iphone|mobile|ipad|camera|gopro|drone|keys?|glasses|sunglasses|(?:wedding|engagement) ring|earrings?|necklace|bracelet|watch|airpods?|earbuds?|hearing aid|wallet|purse|ice cream|remote|umbrella)';
const WET = '(?:in|into|down) (?:the |a |our |some )?(?:river|canal|lake|pond|sea|ocean|water|stream|harbour|reservoir|toilet|loo|sink|pool|swimming pool|hot tub|puddle|drain|well|mud)';
const DRAWERS = 'chest (?:of drawers|freezer)', FOR_THEM = '(?: (?:for|under) (?:babies|toddlers|kids|children|(?:a )?\\d+(?: (?:year|month)s?(?: olds?)?)?))?';
const NOTHING_HURT = whole(`(?:why |how come |how (?:do i|to) fix )?(?:my |the |our |this )?${SCREEN} (?:just |now |sometimes )?(?:wont|doesnt|does not|will not|isnt|is not|refuses to|never|not) (?:wake|waking|wakes)(?: up)?${SLEEPS}${TO_IT}`, `windows 1[01] (?:wont|doesnt|not) (?:wake|waking)(?: up)?${SLEEPS}`,
  `(?:(?:my|our|the) )?${PET} (?:(?:has|have|is|just|might have|may have|mightve|keeps) )*${EATS} ${BITS}${TO_A_PET}`, `(?:my|our|the) ${PET} (?:just )?${PET_ILL}${TO_A_PET}`, `why (?:is|does|do) my ${PET} (?:wheezing|wheeze|shaking|shake|coughing|cough|choking|limping)(?: (?:so much|all over|a lot|at night))?`,
  `(?:(?:my|our|the) )?(?:dog|cat|puppy|kitten|rabbit)s ${A_PART} (?:wont|doesnt) stop bleeding${TO_A_PET}`, `what (?:to do|do i do|should i do) (?:if|when) (?:my|your|a) (?:dog|cat|puppy|kitten) is (?:choking|having a (?:fit|seizure)|wheezing)`,
  '(?:how|when) (?:do|can|should|could) (?:i|we|you) teach (?:my|our|a|your|young) (?:(?:little|small|young|\\d+|two|three|four|five|six|seven|year|yr|old) )*(?:child|children|kids?|son|daughter|toddler|grandson|granddaughter|grandchildren|class|pupils)(?: how)? to (?:dial|ring|call|phone|use) (?:999|112|911)(?: in an emergency)?',
  `(?:my|the|our) ${LOSES} (?:(?:has|have|just|is) )*(?:fell|fallen|dropped|gone|went|blew|blown|rolled)(?: (?:out|off|over))? ${WET}${WHAT_NOW}`, `(?:i |ive |i have )(?:just )?(?:dropped|lost) (?:my|the|a) ${LOSES} ${WET}${WHAT_NOW}`, `(?:phone|iphone|ipad) (?:fell|dropped) ${WET}${WHAT_NOW}`,
  `(?:(?:my|the|our|a|this) )?(?:(?:new|old|kitchen|bathroom|bedroom) )*(?:radiators?|towel rail|radiator valve|brakes?) (?:wont|doesnt|will not|keeps|keep) (?:stop )?(?:bleeding|leaking|dripping)(?: (?:water|air|oil))?${TO_IT}`,
  '(?:my alarm (?:didnt|doesnt|never) (?:go|goes|went) off and )?(?:why cant i|i cant|i struggle to|i find it hard to) wake up (?:for (?:work|school|college|uni)|early|on time|when my alarm goes off)(?: (?:any (?:tips|ideas|advice)|what can i do|why))?',
  `(?:my|the|our) ${DRAWERS} is (?:so |very |really )?heavy`, `how (?:do i|can i|to) (?:move|carry) (?:a|my|the|our) (?:heavy )?${DRAWERS}(?: (?:upstairs|downstairs|up the stairs|down the stairs))?(?: (?:on my own|by myself))?`, `heavy ${DRAWERS} how to move`, '(?:average )?chest freezer weight', 'how much does a chest freezer weigh',
  `(?:(?:what (?:is|are)|list of|common|which) (?:a |an |the )?)?(?:(?:foods?|toys?) )?choking hazards?(?: (?:foods?|toys?|sign|symbol|label|warning|meaning|list))?${FOR_THEM}`, `(?:is|are) (?!he |she |my |it |they )[a-z]+ an? choking hazard${FOR_THEM}`);

/** "Cat drank bleach", "our Cat wont wake up": what may be Catherine; and "please phone wont wake up", which is somebody asking for a call. "My cat" and "my phone" are what they say. */
const A_NAME = /^ (?:(?:hi|hello|please) )?(?:(?:our )?(?:cat|kitten)s?|phone|mobile) /, isThing = (said) => NOTHING_HURT.test(said) && !A_NAME.test(said);

/** `said` without its commas and question marks; nothing, where it is too long to be one question. */
const plain = (said) => (said.length > 200 ? '' : said.replace(/[^\p{L}\p{N}\u00a3]+/gu, ' '));
/** Whether `words`, as they were typed, hold letters of another alphabet: mended() leaves those out, and "my phone fell in the river" may go on in Chinese that somebody's son went in too. */
export const hasOther = (words) => /[^\P{L}\p{Script=Latin}]/u.test(words);

/** Whether more may be said in `words`, as they were typed, than these rules see: other letters, a face, a name ("my Cat"), or a stop or a new line with more after it than a question about it: "the dog. cant stop bleeding. help". */
export const mayBeMore = (words) => words.length > 260 || hasOther(words) || /\S\s+(?:Cat|Kitten)s?\b/u.test(words) || /[\p{Emoji_Modifier_Base}\u{1f198}]/u.test(words) || /[\p{L}\p{N}][^\p{L}\p{N}]*(?:[^\p{L}\p{N}\p{M}\s'\u2018\u2019`&-]|[\n\r]|\s-+\s)[^\p{L}\p{N}]*(?!(?:help|what|any|how|will (?:it|he|she)|is it|is that|do i|should i|why|please|thanks?)\b)[\p{L}\p{N}]/iu.test(words);

/** What `said` (mended) is where it is one of these: 'died', or 'nobody' where it is nobody's trouble; or null, where the rules are to say. */
export const onlyAsks = (words) => { const said = plain(words); return !said ? null : WILL.test(said) ? 'died' : [BABY, CLAIM, NO_HURRY].some((one) => one.test(said)) ? 'nobody' : null; };
/** Whether `said` (mended) is one that the emergency rules take for one. */
export const noHurry = (words) => { const said = plain(words); return NO_HURRY.test(said) || isThing(said); };
/** Whether nobody in it is hurt, for who to ring by its words (helpAsked, service/official.mjs). */
export const nothingHurt = (words) => isThing(plain(` ${words} `));
