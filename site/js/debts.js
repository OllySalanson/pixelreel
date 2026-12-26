// Whether money that is owed is in what somebody typed, or in the letter they put with it. "I cant pay this im scared", over a bailiff's letter, had Samaritans, Childline and the domestic abuse line, and
// nobody who helps with a debt (25 Dec 2026). Asked only once who to ring is shown already: it adds a line, and never takes one away.
import { tidied } from './urgent.js';

const PAY = '(?:pay|afford)', THEM = '(?:this|it|that|them|these|to|the|my|our|any|both|all)';
const OWED = new RegExp(` (?:(?:cant|cannot|can not|couldnt|could not|wont be able to|unable to|not able to|struggling to|how (?:do|can|will|am) i(?: going to| gonna| meant to)?|havent got the money to|no money to) ${PAY}(?! (?:attention|my respects|to (?!pay )))(?: (?:for|off|back))?(?: ${THEM})?|(?:havent|not) paid (?:my|our|the)|cant (?:make|keep up with) (?:(?:my|our|the|this) )?(?:[a-z]+ )?(?:bills?|payments?)|behind (?:with|on) council tax|drowning in bills|in debt|debts?|arrears|bail+iffs?|baliff?s?|enforcement (?:agents?|officers?|notice)|sheriff officers?|ccjs?|county court (?:judge?ment|claim)|default notice|final (?:demand|notice|reminder)|(?:bill|bills|payment|payments|account|rent|loan) (?:is |are |now )?(?:overdue|unpaid)|(?:overdue|unpaid) (?:bills?|payments?|account|rent|balance)|missed (?:a |an |your |my |the )?(?:[a-z]+ )?(?:payments?|instal?ments?)|outstanding (?:balance|amount|sum|payments?)|repossess(?:ed|ion)?|debt collectors?|payday loans?|loan sharks?|i owe|we owe|you owe|they say i owe|money owed|amount owed|behind (?:with|on) (?:my|our|the) (?:[a-z]+ )?(?:bills?|rent|payments?|mortgage|loan|tax|gas|electric))(?= )`);

/** A child who is frightened for their parents has Childline first, as before: a line about bills is none that they can ring. */
const MY_PARENTS = / my (?:mum|mam|mom|mummy|dad|daddy|parents?|mums|dads|stepdad|stepmum) /;

/**
 * Somewhere to live, which is what whoever may lose it asks about first, whatever they owe. In whatever words they say that they are put out of it: "throw me and my kids out", "put out by bailiffs", "until friday to get out"
 * and "where will we go" had the debt line first, which was shut for the holidays (26 Dec 2026). But not "where do i go for help", nor "get out of paying".
 */
const A_HOME = / (?:rent(?:ed|ing|s)?|tenan(?:t|ts|cy)|landlords?|landlady|evict[a-z]*|homeless|repossess[a-z]*|possession|notice to quit|mortgage|nowhere|shelter|section 21|council house|(?:the|my|our) locks?|chang(?:e|es|ed|ing) (?:all )?(?:the |my |our )?locks?|roof over|vacate|on the streets?|sleep(?:ing)? (?:in|on|rough|outside)|(?:somewhere|anywhere|where|place) to (?:sleep|stay|live|go)|(?:lose|losing|lost|out of|take|taking|taken) (?:my|our|the) (?:home|house|flat|room)|(?:have|has|had|got|told|want|wants) (?:me |us )?to (?:leave|go|(?:be|get|move) out)|remov(?:e|ing) (?:me|us)|(?:me|us|kicked|thrown|chucked|move|moving) out|(?:throw|put|putt|kick|chuck|turf|boot|forc|force|drag|lock|get|gett)(?:s|ing)? (?:me|us|my|our|him|her|them)(?: [a-z]+){1,4} out(?! of (?:debt|this|pocket|paying|trouble|work|business))|(?:be|being|been|are|were|get|getting|got) (?:put|turned|turfed|booted|forced|locked|dragged) out(?! of (?:pocket|work|business))|(?:until|till|by|before|have|has|got|gave (?:me|us)|given)(?: [a-z0-9]+){1,4} to (?:leave|vacate|pack|(?:be|get|move) out(?! of (?:debt|this|paying|trouble)))|(?:throw|put|putt|kick|chuck|turf|boot|forc|force)(?:s|ing)? out (?:me|us|my|our|him|her|them)|(?:me|us|my family|our family|(?:to|must) be) gone|(?:mak|forc)(?:e|es|ing) (?:me|us) (?:to )?(?:leave|go|homeless|move)|(?:stay(?:ing)?|liv(?:e|ing)|remain) (?:in|at|on) (?:the|my|our|this|her|his|their)|remov(?:e|es|ed|ing) (?:from|by)|(?:be|being|been|get|getting) removed|remov(?:e|es|ing) (?:(?:the|my|our|his|her|their|whole|entire) )*(?:famil(?:y|ies)|kids?|children|child|baby|son|daughter|boys?|girls?|mum|mam|mom|dad|nan|gran|parents?|partner|wife|husband|brother|sister|tenants?|people|everyone|everybody)|pack(?:ed|ing)? (?:up|(?:our|my|the) (?:things|stuff|bags|belongings))|where (?:will|do|can|should|am|are|would|could|shall) (?:i|we)(?: (?:going|meant|supposed|gonna|now)(?: to)?)? (?:sleep|live|stay|go(?! (?:for|with|about|from|to (?!live|sleep|stay))))) /;

/** Their home by name is that too, unless it is only where the bailiffs come ("to my house", "at home"): so whatever is said of it that nobody thought of has the council first, as ever. No look-behind, which older iPhones cannot read. */
const ITS = '(?:the|my|our|this|her|his|their|your|a)', NAMES_IT = '(?:house|home|flat|property|premises|bungalow|maisonette|bedsit|room)';
const THEIR_HOME = new RegExp(` (?!(?:${ITS}|to|at|in|into|inside|outside|round|around|near|past|enter(?:ing)?|visit(?:ed|ing)?|search(?:ed|ing)?|come|came|coming|go|going|went|get|got|getting|was|am|im|are|be|being|not|stay|stayed) )[a-z0-9]+ (?:${ITS} )?(?:own )?${NAMES_IT} |^ (?:${ITS} )?(?:own )?${NAMES_IT} `);
const speaksOfAHome = (said) => A_HOME.test(said) || THEIR_HOME.test(said);

/** What a debt is called, and what is taken for one. */
const A_DEBT = / (?:debts?|ow(?:e|es|ed|ing)|(?:re)?pay(?:ing|ments?)?|paid|(?:council |road |car )?tax|fines?|parking|pcns?|catalogues?|credit|finance|licen[cs]e|loans?|bills?|arrears|overdrafts?|overdue|ccjs?|final (?:demand|notice|reminder)|default notice|what (?:can|will|do|could) (?:they|(?:a |the )?(?:bailiffs?|enforcement (?:agents?|officers?)|sheriff officers?)) take|(?:tak(?:e|es|en|ing)|took|seiz(?:e|es|ed|ing)|clamp(?:s|ed|ing)?|tow(?:s|ed|ing)?|sell|remov(?:e|es|ed|ing)|(?:come|came|coming|back|here) (?:for|about))(?: [a-z]+){0,3} (?:cars?|vans?|motorbike|bikes?|tv|telly|goods|things|stuff|belongings|possessions|furniture|sofa|laptop|phone|tools|washing machine)) /;
/** That they are coming, or came, and no more: every word is one of these, once where they come and "i was out" are taken off. */
const WHERE_THEY_COME = / (?:(?:to|at|round|in|into|inside|outside|through) (?:(?:the|my|our) )?(?:front )?(?:house|home|flat|door)|(?:if|when|while|because) (?:i am|im|i was) out)(?= )/g;
const COMING = new Set(('a about again agents am an and any are at back bailiff bailiffs be booked by called been bin came can cant card chasing come comes comin coming do dont enforcement earlier frightened from got had has have help here how i if im in is isnt it just keep kept knocked knocking knocks know '
  + 'left let letter me morning my next no not now of officer officers on or outside please pls put rang round said say saying says scared send sent sheriff should sleep so soon someone terrified that the their them there they theyll theyre think this to today turned turning tomorrow tonight up visit visits was way week were what when will with worried '
  + 'monday tuesday wednesday thursday friday saturday sunday').split(' '));
const isAllTheySay = (said) => said.replace(WHERE_THEY_COME, '').trim().split(/ +/).every((word) => COMING.has(word));

/**
 * Whether a debt is all they speak of. Whatever else is said has the council first, as ever: there is no list of all the ways to say that a home is lost ("theyll take us off the land", "we have till the
 * end of the month"), and the line about a debt is shut at night and over the holidays, when whoever is put out of doors needs somebody most (26 Dec 2026).
 */
const isOnlyADebt = (said) => !speaksOfAHome(said) && (A_DEBT.test(said) || isAllTheySay(said));

/** What goes with the kind of card somebody has who owes money (`also` in trouble-lines.js): 'bailiffs' where the debt is all they say, so that who helps with one is first, else 'debt'. */
export const DEBTS = ['debt', 'bailiffs'];
export const debtBeside = (kind, words) => (!owes(words) ? null : kind === 'street' && isOnlyADebt(` ${tidied(words).trim()} `) ? 'bailiffs' : 'debt');

/** Whether `words` say, or the letter in them says, that whoever typed them owes money. */
export function owes(words) {
  if (typeof words !== 'string' || words.length > 40000) return false;
  const said = ` ${tidied(words).trim()} `;
  return OWED.test(said) && !MY_PARENTS.test(said);
}
