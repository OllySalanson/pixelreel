// What a printed sheet of a reel says of its facts, and who to ring (`paper` in play.json, paperOf in service/official.mjs). Paper goes to others: it says what somebody sent the
// reel is told on its page, by the same rules (Moment), and nothing that only whoever made it is told.
import { OFFICIAL_SAYS, officialName, ringHref, ringParts, rungAlready, UNCHECKED_SAYS } from './official.js';
import { ANYWHERE } from './place.js';
import { Moment } from './quiet.js';
import { troubleOnPaper, troubleWords } from './trouble-lines.js';
import { emergencyNumber, urgentWords } from './urgent.js';

/** Words and numbers, as urgentWords and troubleWords give them, in one line to be read off paper. */
const plain = (parts) => (parts ?? []).map((part) => (typeof part === 'string' ? part : part.says)).join('').trim();
const stopped = (words) => (/[.?!]$/.test(words) ? words : `${words}.`);

/** One line of it: "NSPCC, for an adult worried about a child: 0808 800 5000 (10am to 4pm on weekdays)." An address has no stop after it, as somebody types what they see. */
const lineOf = ({ who, ring, find, when, night }) => (find ? `${who}: ${find}` : `${who}: ${ring}${when ? ` (${when})` : ''}${night ? `, or ${night.ring} ${night.when}` : ''}.`);

/**
 * Who to ring about the danger or the trouble that the reel tells of (`sent`), as the card over a friend's player has it: { words, rung }, `rung` the numbers in it. Whether a line is shut now is left
 * out, and its usual hours said. A gas leak's sheet had 999 and not the gas line, which is said after it (25 Dec 2026).
 */
function cardOf(sent, place) {
  if (sent.danger) { const { first, then } = urgentWords(sent.danger, place); return { words: [first, then].map(plain).filter(Boolean).map(stopped).join(' '), rung: [] }; }
  if (!sent.trouble) return { words: '', rung: [] };
  const { first, then } = troubleWords(sent.trouble, place), lines = troubleOnPaper(sent.trouble, place), others = lines.flatMap((line) => line.others?.lines ?? []);
  const who = lines.map((line) => [lineOf(line), ...(line.others ? [line.others.asks, ...line.others.lines.map(lineOf)] : [])].join(' '));
  // what to do in danger, where that is said last, but not the kind words that stand there for the rest: the sheet has room for who to ring
  return { words: [plain(first), ...who, then?.length > 1 ? plain(then) : ''].filter(Boolean).join(' '), rung: [...lines, ...others].filter(({ ring }) => ring).map(({ ring }) => ringHref(ring)) };
}

/**
 * The lines under a printed reel's name, each { words, name } with the class it has: that nobody has checked its facts, who to ring, and the official page with its address written out, as a link on
 * paper cannot be pressed. `raw` is the reel as play.json gives it, and `playful` whether it is one of the site's own. Where the card for a danger is there, "Nobody has checked this reel yet" is not, as on the page: people with a pain in the chest doubted the 999 over it.
 */
export function paperLines(paper, raw = null, place = ANYWHERE, playful = false) {
  if (!paper && !raw) return [];
  const { moment, quietly, says, unchecked, page } = paper ?? {}, sent = new Moment({ playful });   // with nothing said of its facts, what the reel itself tells of is said all the same: it names Childline, and its sheet had nobody
  sent.hear({ moment, reel: raw, quietly });
  const { words, rung } = cardOf(sent, place), all = sent.ringsAll, { first, rings, then } = !all && says && !rungAlready(paper, rung, emergencyNumber(place)) ? ringParts(says) : { first: '', rings: [], then: '' };
  const help = [first, ...rings.map(({ ring, why }) => stopped(`${ring} ${why}`.trim())), then].filter(Boolean).join(' ');
  return [
    ...(unchecked && !all ? [{ words: UNCHECKED_SAYS, name: 'sheet-unchecked' }] : []),   // on the line that says where it came from (site.css), so that seven scenes are still one sheet
    ...[help, words].filter(Boolean).map((line) => ({ words: line, name: 'sheet-ring' })),
    ...(page ? [{ words: `${OFFICIAL_SAYS} ${officialName(page)}. ${page.url}`, name: 'sheet-page' }] : [])
  ];
}
