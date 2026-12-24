// The letter's own words beside each scene: which sentence of a paper somebody was sent says the sum, the day, the time or the number a scene says. By plain rules, so it costs
// nothing, holds no reel up, and can never make a sentence up: what is shown is cut out of the paper as it stands, and only where a figure of the scene's is in it.

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const MONTH = `(${MONTHS.join('|')}|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)`;
const monthOf = (word) => MONTHS.findIndex((one) => one.startsWith(word.toLowerCase().slice(0, 3))) + 1;
const SMALL = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one'];
const count = (word) => (/^\d/.test(word) ? Number(word) : SMALL.indexOf(word.toLowerCase()));
const NUMBER = `(\\d{1,3}|${SMALL.slice(1).join('|')})`;

/** Each kind of figure: how it is written, and what it comes to, so that "£1,200.00" and "1200 pounds", or "31st March" and "31/3/2027", are the same. */
const KINDS = [
  [/£ ?(\d[\d,]*)(?:\.(\d\d))?(?! ?(?:million|billion|m\b|bn\b))/g, (m) => `£${Number(m[1].replaceAll(',', '')) * 100 + Number(m[2] ?? 0)}`],
  [/\b(\d[\d,]*)(?:\.(\d\d))? pounds?\b/gi, (m) => `£${Number(m[1].replaceAll(',', '')) * 100 + Number(m[2] ?? 0)}`],
  [/\b(\d{1,2})p\b/g, (m) => `£${Number(m[1])}`],
  [new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ${MONTH}\\b(?:,? \\d{4})?`, 'gi'), (m) => `day ${monthOf(m[2])}-${Number(m[1])}`],
  [new RegExp(`\\b${MONTH} (\\d{1,2})(?:st|nd|rd|th)?\\b(?!:)(?:,? \\d{4})?`, 'gi'), (m) => `day ${monthOf(m[1])}-${Number(m[2])}`],
  [/\b(\d{1,2})[/.](\d{1,2})[/.](?:\d{4}|\d{2})\b/g, (m) => (Number(m[2]) <= 12 ? `day ${Number(m[2])}-${Number(m[1])}` : null)],
  [/\b(\d{1,2})(?:[.:](\d\d))? ?([ap])\.?m\b\.?/gi, (m) => `time ${(Number(m[1]) % 12) + (/p/i.test(m[3]) ? 12 : 0)}:${m[2] ?? '00'}`],
  [/\b([01]?\d|2[0-3]):([0-5]\d)\b(?! ?[ap]\.?m)/gi, (m) => `time ${Number(m[1])}:${m[2]}`],
  [/\b(noon|midday|midnight)\b/gi, (m) => `time ${/midnight/i.test(m[1]) ? 0 : 12}:00`],
  [new RegExp(`\\b${NUMBER}[ -](?:(working|calendar)[ -])?(day|week|month|year)s?\\b`, 'gi'), (m) => (count(m[1]) > 1 || /^\d/.test(m[1]) ? `for ${m[3].toLowerCase() === 'week' ? `${count(m[1]) * 7} day` : `${count(m[1])} ${m[3].toLowerCase()}`}${/working/i.test(m[2] ?? '') ? ' working' : ''}` : null)],
  [/\b(\d{1,2}(?:\.\d)?|\d{1,2}½) (?:basic |contracted )?hours?\b/gi, (m) => `for ${m[1].replace('½', '.5')} hour`],
  [/\b(\d+(?:\.\d+)?) ?(?:%|per ?cent\b)/gi, (m) => `% ${Number(m[1])}`],
  [/(?<![\d£])0\d(?:[ -]?\d){8,9}\b/g, (m) => `ring ${m[0].replace(/\D/g, '')}`],
  [/\b(?:1[01][0159]|999|111|116 ?123)\b/g, (m) => `ring ${m[0].replace(/\D/g, '')}`]
];

/** The figures in `words`: [{ is, at, said }], `is` what it comes to, `at` where it stands and `said` as it is written. */
export function figuresIn(words) {
  const text = String(words ?? ''), found = [];
  for (const [how, is] of KINDS) for (const m of text.matchAll(how)) {
    const what = is(m);
    if (what && !found.some((one) => m.index < one.at + one.said.length && m.index + m[0].length > one.at)) found.push({ is: what, at: m.index, said: m[0].trim() });
  }
  return found.sort((a, b) => a.at - b.at);
}

/** A paper cut into what it says, a line of a table or a sentence at a time, each as it stands but for its spaces. A line broken by the width of the page is joined to the next. */
export function sentencesOf(paper) {
  const blocks = String(paper ?? '').replace(/\r\n?/g, '\n').split(/\n\s*\n/).flatMap((block) => {
    const lines = block.split('\n').map((line) => line.trim()).filter(Boolean);
    // a list, a table or an address: short lines that do not run on; else a paragraph whose lines do
    return lines.reduce((all, line) => { const last = all.at(-1); if (last && last.length > 55 && !/[.!?:]$/.test(last)) all[all.length - 1] = `${last} ${line}`; else all.push(line); return all; }, []);
  });
  return blocks.flatMap((block) => block.replace(/\s+/g, ' ').split(/(?<=[a-z\d)%"'’][.!?]["'’”)]?) (?=["'‘“(]?[A-Z£\d•-])/).map((one) => one.replace(/^[•*\-–] ?/, '').trim()).filter(Boolean));
}

/** True for a letter, by how it begins or ends: a message, a notice or a contract is not "your letter". */
export const isLetter = (paper) => /^\s*(?:dear|to whom it may concern)\b|\b(?:yours|sincerely|faithfully|kind regards|best wishes)\s*,?\s*$|\byours (?:sincerely|faithfully|truly)\b|\bour ref(?:erence)?\b/im.test(String(paper ?? ''));

/** The most words of the paper that stand beside a scene: enough for a sentence, few enough to read as a scene goes by. */
export const WORDS_MOST = 20;
/** `said`, a long sentence, cut down to the words round its `figures`, and shown to be cut. */
function cut(said, figures) {
  const words = said.split(' ');
  if (words.length <= WORDS_MOST) return said;
  const at = (index) => said.slice(0, index).split(' ').length - 1;
  const first = at(figures[0].at), wanted = figures.filter((one) => at(one.at) - first < WORDS_MOST - 8), last = at(wanted.at(-1).at + wanted.at(-1).said.length);
  const start = Math.max(0, first - Math.max(6, Math.floor((WORDS_MOST - (last - first)) * 0.6))), to = Math.min(words.length, start + WORDS_MOST);
  let from = start;
  if (to - from < WORDS_MOST) from = Math.max(0, to - WORDS_MOST);
  const clause = words.slice(from, first).findLastIndex((word) => /[,;:]$/.test(word));   // from where a clause begins, if one does
  if (from && clause >= 0 && first - (from + clause + 1) >= 2) from += clause + 1;
  return `${from ? '... ' : ''}${words.slice(from, to).join(' ')}${to < words.length ? ' ...' : ''}`;
}

const PLAIN = new Set('the a an and or of to in on at by for from with is are was were be been it its this that you your they their we our us i as if not no will can must may have has had do does so up out all any than then there here'.split(' '));
const DAYS = new Set([...MONTHS, 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']);
/** What `words` are about: each that means something, cut to its first five letters, so that "signed" is "signing"; but for those of a figure, as every "30 days" has "days" in it. */
const meant = (words) => new Set(figuresIn(words).reduceRight((all, { at, said }) => `${all.slice(0, at)} ${all.slice(at + said.length)}`, String(words)).toLowerCase().match(/[a-z]{3,}/g)?.filter((word) => !PLAIN.has(word) && !DAYS.has(word)).map((word) => word.slice(0, 5)) ?? []);
/** How much a figure says for itself: a sum, a number to ring or a day is seldom said of two things, "14 days" often is. */
const WEIGHT = { '£': 3, r: 3, d: 3, t: 2, '%': 2, f: 1 };

/**
 * For each of `scenes`, what `paper` itself says of its figures: { said, marks }, `said` cut out of the paper and `marks` the figures of it that the scene says too, or null where the scene says
 * none that the paper has. The caption's figures count for three times the line's, as they are what is on the screen.
 */
export function quotesFor(scenes, paper) {
  const all = sentencesOf(paper).map((said) => ({ said, figures: figuresIn(said), words: meant(said) }));
  const said = new Map();   // in how many of its sentences each figure is
  for (const { figures } of all) for (const is of new Set(figures.map((one) => one.is))) said.set(is, (said.get(is) ?? 0) + 1);
  return scenes.map(({ title = '', caption = '', say = '' }) => {
    const shown = new Set(figuresIn(`${title}. ${caption}`).map((one) => one.is)), heard = new Set(figuresIn(say || '').map((one) => one.is)), words = meant(`${title} ${caption} ${say}`);
    let best = null;
    for (const one of all) {
      const shared = one.figures.filter(({ is }) => shown.has(is) || heard.has(is)), different = new Set(shared.map(({ is }) => is));
      if (!different.size) continue;
      const alike = [...one.words].filter((word) => words.has(word)).length;
      // a day, a time or a length is often said of two things in one letter: it must be of the same thing, or a line of a list, or be said only once. So must any figure that is only heard
      const sure = shared.some(({ is }) => shown.has(is) && '£r%'.includes(is[0])) || (shared.some(({ is }) => shown.has(is)) ? alike > 0 || different.size > 1 || (one.said.split(' ').length < 8 && !/[.!?]$/.test(one.said)) || shared.some(({ is }) => shown.has(is) && said.get(is) === 1) : alike > 1);
      if (!sure) continue;
      const worth = [...different].reduce((sum, is) => sum + WEIGHT[is[0]] * (shown.has(is) ? 3 : 1), 0) + Math.min(4, alike) + (one.said.split(' ').length < 5 ? -1 : 0);
      if (!best || worth > best.worth) best = { ...one, shared, worth };
    }
    if (!best) return null;
    const quoted = cut(best.said, best.shared);
    return { said: quoted, marks: [...new Set(best.shared.map((one) => one.said.replace(/[.,;:]+$/, '')))].filter((mark) => quoted.includes(mark)) };
  });
}
