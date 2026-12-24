// How a figure is said aloud. "3,215" is five letters on the page and forty in the voice, so a line that is timed by its
// letters (said.js) had every picture after a figure come in early. Pure: no clock.

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen',
  'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const BIG = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']];

const underHundred = (n) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${ONES[n % 10]}` : ''}`);

/** A whole number in words, as it is said in Britain: 3215 is "three thousand two hundred and fifteen". */
export function inWords(n) {
  if (n < 100) return underHundred(n);
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${underHundred(n % 100)}` : ''}`;
  const [size, name] = BIG.find(([least]) => n >= least), rest = n % size;
  return `${inWords(Math.floor(n / size))} ${name}${rest ? `${rest < 100 ? ' and' : ''} ${inWords(rest)}` : ''}`;
}

/** A year in words: 1961 is "nineteen sixty-one", 2005 "two thousand and five" and 2027 "twenty twenty-seven". */
function yearInWords(n) {
  const [first, last] = [Math.floor(n / 100), n % 100];
  if (first === 20 && last < 10) return inWords(n);
  return `${underHundred(first)} ${last === 0 ? 'hundred' : last < 10 ? `oh ${ONES[last]}` : underHundred(last)}`;
}

/** Digits said one by one, as those of a phone number are: 0 is "oh". */
const digitByDigit = (digits) => [...digits].map((d) => (d === '0' ? 'oh' : ONES[d])).join(' ');

/** `figures` as they are said: "3,215", "1961", "8.45", "0800" or "7". What is too long to be a number is said digit by digit. */
export function figuresSaid(figures) {
  const [whole, ...parts] = figures.replace(/,/g, '').split(/[.:]/);
  if (whole.length > 15 || (whole.length > 1 && whole.startsWith('0'))) return [whole, ...parts].map(digitByDigit).join(' ');
  const n = Number(whole), start = /^1[1-9]\d\d$|^20\d\d$/.test(figures) ? yearInWords(n) : inWords(n);
  return [start, ...parts.map((part) => (part.length === 2 && !part.startsWith('0') ? underHundred(Number(part)) : digitByDigit(part)))].join(' ');
}
