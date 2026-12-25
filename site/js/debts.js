// Whether money that is owed is in what somebody typed, or in the letter they put with it. "I cant pay this im scared", over a bailiff's letter, had Samaritans, Childline and the domestic abuse line, and
// nobody who helps with a debt (25 Dec 2026). Asked only once who to ring is shown already: it adds a line, and never takes one away.
import { tidied } from './urgent.js';

const PAY = '(?:pay|afford)', THEM = '(?:this|it|that|them|these|to|the|my|our|any|both|all)';
const OWED = new RegExp(` (?:(?:cant|cannot|can not|couldnt|could not|wont be able to|unable to|not able to|struggling to|how (?:do|can|will|am) i(?: going to| gonna| meant to)?|havent got the money to|no money to) ${PAY}(?! (?:attention|my respects|to (?!pay )))(?: (?:for|off|back))?(?: ${THEM})?|(?:havent|not) paid (?:my|our|the)|cant (?:make|keep up with) (?:(?:my|our|the|this) )?(?:[a-z]+ )?(?:bills?|payments?)|behind (?:with|on) council tax|drowning in bills|in debt|debts?|arrears|bail+iffs?|baliff?s?|enforcement (?:agents?|officers?|notice)|sheriff officers?|ccjs?|county court (?:judge?ment|claim)|default notice|final (?:demand|notice|reminder)|(?:bill|bills|payment|payments|account|rent|loan) (?:is |are |now )?(?:overdue|unpaid)|(?:overdue|unpaid) (?:bills?|payments?|account|rent|balance)|missed (?:a |an |your |my |the )?(?:[a-z]+ )?(?:payments?|instal?ments?)|outstanding (?:balance|amount|sum|payments?)|repossess(?:ed|ion)?|debt collectors?|payday loans?|loan sharks?|i owe|we owe|you owe|they say i owe|money owed|amount owed|behind (?:with|on) (?:my|our|the) (?:[a-z]+ )?(?:bills?|rent|payments?|mortgage|loan|tax|gas|electric))(?= )`);

/** A child who is frightened for their parents has Childline first, as before: a line about bills is none that they can ring. */
const MY_PARENTS = / my (?:mum|mam|mom|mummy|dad|daddy|parents?|mums|dads|stepdad|stepmum) /;

/** Somewhere to live, which is what whoever may lose it asks about first, whatever they owe. */
const A_HOME = / (?:rent|tenan(?:t|ts|cy)|landlords?|landlady|evict[a-z]*|homeless|repossess[a-z]*|possession|notice to quit|mortgage|nowhere|shelter|section 21|council house|the locks|on the streets?|sleep(?:ing)? (?:in|on|rough|outside)|(?:somewhere|anywhere|where|place) to (?:sleep|stay|live|go)|(?:lose|losing|lost|out of|take|taking|taken) (?:my|our|the) (?:home|house|flat|room)|(?:have|has|had|got|told|want|wants) (?:me |us )?to (?:leave|go|(?:be|get|move) out)|remov(?:e|ing) (?:me|us)|(?:me|us|kicked|thrown|chucked|move|moving) out) /;

/** What goes with the kind of card somebody has who owes money (`also` in trouble-lines.js): 'bailiffs' where the debt is all they say, so that who helps with one is first, else 'debt'. */
export const DEBTS = ['debt', 'bailiffs'];
export const debtBeside = (kind, words) => (!owes(words) ? null : kind === 'street' && !A_HOME.test(` ${tidied(words).trim()} `) ? 'bailiffs' : 'debt');

/** Whether `words` say, or the letter in them says, that whoever typed them owes money. */
export function owes(words) {
  if (typeof words !== 'string' || words.length > 40000) return false;
  const said = ` ${tidied(words).trim()} `;
  return OWED.test(said) && !MY_PARENTS.test(said);
}
