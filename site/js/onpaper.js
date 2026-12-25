// What a printed sheet of a reel says of its facts, and who to ring (`paper` in play.json, paperOf in service/official.mjs). Paper goes to others: it says what somebody sent the
// reel is told on its page, by the same rules (Moment), and nothing that only whoever made it is told.
import { OFFICIAL_SAYS, officialName, ringHref, ringParts, rungAlready, UNCHECKED_SAYS } from './official.js';
import { ANYWHERE } from './place.js';
import { Moment } from './quiet.js';
import { troubleWords } from './trouble-lines.js';
import { emergencyNumber, urgentWords } from './urgent.js';

/** Words and numbers, as urgentWords and troubleWords give them, in one line to be read off paper. */
const plain = (parts) => (parts ?? []).map((part) => (typeof part === 'string' ? part : part.says)).join('').trim();
const stopped = (words) => (/[.?!]$/.test(words) ? words : `${words}.`);

/** Who to ring about the danger or the trouble that the reel tells of (`sent`), as the card over a friend's player has it: { words, rung }, `rung` the numbers in it. A line's hours are left out, as they change. */
function cardOf(sent, place) {
  if (sent.danger) return { words: stopped(plain(urgentWords(sent.danger, place).first)), rung: [] };
  if (!sent.trouble) return { words: '', rung: [] };
  const { first, lines, then } = troubleWords(sent.trouble, place), who = lines.map(({ who: name, ring, find, others }) => [`${name}: ${ring ?? find}.`, ...(others ? [others.asks, ...others.lines.map((one) => `${one.who}: ${one.ring}.`)] : [])].join(' '));
  return { words: [plain(first), ...who, then?.some((part) => part.ring) ? plain(then) : ''].filter(Boolean).join(' '), rung: lines.filter(({ ring }) => ring).map(({ ring }) => ringHref(ring)) };
}

/**
 * The lines under a printed reel's name, each { words, name } with the class it has: that nobody has checked its facts, who to ring, and the official page with its address written out, as a link on
 * paper cannot be pressed. `raw` is the reel as play.json gives it, and `playful` whether it is one of the site's own. Where the card for a danger is there, "Nobody has checked this reel yet" is not, as on the page: people with a pain in the chest doubted the 999 over it.
 */
export function paperLines(paper, raw = null, place = ANYWHERE, playful = false) {
  if (!paper) return [];
  const sent = new Moment({ playful });
  sent.hear({ moment: paper.moment, reel: raw, quietly: paper.quietly });
  const { words, rung } = cardOf(sent, place), all = sent.ringsAll, { first, rings, then } = !all && paper.says && !rungAlready(paper, rung, emergencyNumber(place)) ? ringParts(paper.says) : { first: '', rings: [], then: '' };
  const help = [first, ...rings.map(({ ring, why }) => stopped(`${ring} ${why}`.trim())), then].filter(Boolean).join(' ');
  return [
    ...(paper.unchecked && !all ? [{ words: UNCHECKED_SAYS, name: 'sheet-unchecked' }] : []),   // on the line that says where it came from (site.css), so that seven scenes are still one sheet
    ...[help, words].filter(Boolean).map((line) => ({ words: line, name: 'sheet-ring' })),
    ...(paper.page ? [{ words: `${OFFICIAL_SAYS} ${officialName(paper.page)}. ${paper.page.url}`, name: 'sheet-page' }] : [])
  ];
}
