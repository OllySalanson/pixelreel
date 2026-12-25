// Where a letter says it: which of its sentences stands beside a scene (service/slips.mjs), that nothing of a letter is kept, and how the page keeps the
// lines and shows them (site/js/slip.js).
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { Reels } from '../service/reels.mjs';
import { pageLines } from '../service/pdf.mjs';
import { figuresIn, isLetter, quotesFor, sentencesOf, WHOLE_MOST, WORDS_MOST } from '../service/slips.mjs';
import { DiskStore } from '../service/store.mjs';
import { MINE } from '../site/js/mine.js';
import { keepSlips, keptSlips, slipParts, slipPlace, slipsOf } from '../site/js/slip.js';
import { dropOldWords, forgetWords, TAB_WORDS_AT, WORDS_KEEP_MS } from '../site/js/unsent.js';
import { watching } from './watched.js';

const LETTER = `Dear Ms Ashdown,

Our reference: PEN/4471902

We have not received your Self Assessment tax return for the year ended 5 April 2025. It was due by 31 January 2026, so we have charged you a penalty of £100.

If you do not send it by 30 April 2026 we will charge you a further £10 for each day it is late, up to 90 days.

You can pay online, in our app or by calling 0800 496 0142. Our lines are open 8am to 6pm, Monday to Friday.

If you think we are wrong you can appeal. You must do this within 30 days of the date of this letter.

Yours sincerely,
The Penalties Team`;
const scene = (caption, say = '', title = '') => ({ title, caption, say });
const saysOf = (...scenes) => quotesFor(scenes, LETTER);

describe('the letter beside its scenes', () => {
  it('knows a figure however it is written', () => {
    const is = (words) => figuresIn(words).map((one) => one.is);
    assert.deepEqual(is('£1,200.00'), is('1200 pounds'));
    assert.deepEqual(is('by 31st March 2027'), is('on 31/3/2027'));
    assert.deepEqual(is('March 31'), is('31 March'));
    assert.deepEqual(is('at 5pm'), is('at 17:00'));
    assert.deepEqual(is('ring 0800 496 0142'), is('ring 08004960142'));
    assert.deepEqual(is('within two weeks'), is('within 14 days'));
    assert.deepEqual(is('Room 101 is up the stairs and I have one cat').filter((one) => !one.startsWith('ring')), []);
  });

  it('shows the sentence that says a scene\'s sum, day or number, cut out of the letter as it stands, with the figure marked', () => {
    const [sum, day, ring] = saysOf(scene('HMRC has charged you £100.'), scene('Send it by 30 April.'), scene('Pay on 0800 496 0142.'));
    assert.deepEqual(sum, { said: 'It was due by 31 January 2026, so we have charged you a penalty of £100.', marks: ['£100'] });
    assert.match(day.said, /^If you do not send it by 30 April 2026 we will charge you/);
    assert.deepEqual(day.marks, ['30 April 2026']);
    assert.deepEqual(ring.marks, ['0800 496 0142']);
    const plain = LETTER.replace(/\s+/g, ' ');
    for (const { said, marks } of [sum, day, ring]) {
      assert.ok(plain.includes(said), said);
      for (const mark of marks) assert.ok(said.includes(mark));
    }
  });

  it('shows nothing where the letter does not say it, and never the wrong thing for a length of time', () => {
    assert.deepEqual(saysOf(scene('This letter is from the tax office.')), [null], 'no figure, no slip');
    assert.deepEqual(saysOf(scene('You owe £250.')), [null], 'a sum that is not in the letter is not dressed up as if it were');
    assert.deepEqual(saysOf(scene('Ring Citizens Advice on 0800 144 8848.')), [null], 'nor a number that is ours');
    const [appeal] = saysOf(scene('Appeal within 30 days.', 'You can appeal within 30 days if you think they are wrong.'));
    assert.match(appeal.said, /within 30 days of the date of this letter/);
    assert.deepEqual(quotesFor([scene('Wait 30 days for a kettle.')], `${LETTER}\n\nWe keep calls for 30 days.`), [null], 'said of two things and about neither');
  });

  it('calls a letter a letter, and a message or a notice what it is', () => {
    for (const one of [LETTER, 'Dear parent,\nTrip on Friday.', 'Please pay.\n\nYours faithfully,\nThe council', 'Our ref: 12/9\nYou owe £3']) assert.equal(isLetter(one), true, one);
    assert.equal(isLetter('Please pay.\n  Kind regards , \nAnn'), true);
    for (const one of ['hi its dave from the flat, rent is £400 and its due friday, dont be late', 'POOL RULES\nNo running. £5 fine.', '1. The Tenant shall pay £900 a month.', '']) assert.equal(isLetter(one), false, one);
  });

  it('cuts a letter into its sentences and its lines', () => {
    const all = sentencesOf('Total to pay: £40\nPay by: 3 May\n\nThis is a long line of a letter that a page has broken in two just as\nit was printed. Then another. Mrs. Jones will call.');
    assert.deepEqual(all.slice(0, 3), ['Total to pay: £40', 'Pay by: 3 May', 'This is a long line of a letter that a page has broken in two just as it was printed.']);
  });
});

// shown as what "Your letter says", a line was cut to the words round its figure, and lost the "do not" it began with (24 Dec 2026)
describe('a line of the letter that is cut', () => {
  const quote = (paper, caption) => quotesFor([scene(caption)], `Dear Sam,\n\n${paper}\n\nYours sincerely,`)[0]?.said ?? null;

  // cut to the words round its figures, rent still owed was shown as "you still owe £845.00 in rent ... has been paid." (found on 25 Dec 2026)
  it('is never one with a sum, a day or a word that turns it round: that is whole, however long', () => {
    for (const [paper, caption] of [
      ['You do not have to pay any of the charges that are listed on the back of this letter, including the late payment fee of £45.', 'A £45 late fee'],
      ['If you have not told us by then why you cannot pay, and have not rung us, we will go to court and £85.00 of costs will be added to what you owe.', '£85 of costs'],
      ['You must pay £120 by 14 January, and if you do we will close the case and write to you to confirm it, unless you are getting Universal Credit, in which case you owe nothing.', '£120 by 14 January'],
      ['Your rent of £640.00 for the flat at 14 Mill Lane for the month of December, which we wrote to you about on two occasions in the last few weeks, should have been paid by Friday.', 'Rent of £640'],
      ['Our records show that you still owe £845.00 in rent for the flat at 14 Mill Lane for the months of October and November, although the service charge for the same period has been paid.', 'You owe £845'],
      ['Although the service charge for the flat at 14 Mill Lane has been paid in full for the months of October and November this year, the rent for the same two months is still owed and comes to £845.00.', 'You owe £845'],
      ['The penalty charge of £130 for parking in the bay outside the library on the morning of 3 November still stands and must be paid within 28 days, but the other one we sent you has been cancelled.', 'A £130 penalty'],
      ['Your claim for Personal Independence Payment which we received on 12 March and which you asked us to look at again in your letter to our Leeds office has been refused.', 'They had it on 12 March'],
      ['Ring our Northfold office on 01273 000000 at any time in the day or night, whoever you are and wherever you live in the county, unless you have had a letter from the court.', 'Ring 01273 000000']
    ]) for (const wide of [Infinity, 72, 40]) {   // and however narrow the page it was read from
      const lines = [''];
      for (const word of paper.split(' ')) if (lines.at(-1) && `${lines.at(-1)} ${word}`.length > wide) lines.push(word); else lines.push(`${lines.pop()} ${word}`.trim());
      assert.equal(quote(lines.join('\n'), caption), paper, `${wide} wide`);
    }
    const long = 'You must pay £120 by 14 January, and if you do we will close the case and write to you to confirm it at once, unless you are getting Universal Credit or a pension of less than £240 a week, in which case you owe nothing and need not ring us on 01273 000000 before 3 March.';
    for (const { said } of figuresIn(long)) assert.equal(quote(long, `About ${said}`), long, said);
    assert.equal(quote(`You must pay £120 ${'and this and that '.repeat(WHOLE_MOST / 4)}by Friday.`, 'Pay £120'), null, 'a page read as one sentence is none');
  });

  it('is one with nothing in it but a number to ring, which ends in its dots, and nothing is ever put back after them', () => {
    const got = quote('Ring our Northfold office on 01273 000000 at any time in the day or night, whoever you are and wherever you live in the county, and one of our team will talk it over with you.', 'Ring 01273 000000');
    assert.equal(got, 'Ring our Northfold office on 01273 000000 at any time in the day or night, whoever you are and wherever ...');
    assert.equal(got.split(' ').length, WORDS_MOST + 1);
  });

  it('is whole where a dot ends no sentence, or a narrow page breaks it', () => {
    assert.equal(quote('You should not take out more than approx. £50 a week.', '£50 a week'), 'You should not take out more than approx. £50 a week.');
    assert.equal(quote('Please ring Mrs. Patel on 01273 000000.', 'Ring 01273 000000'), 'Please ring Mrs. Patel on 01273 000000.');
    assert.equal(quote('You do not have to\npay the £45 fee this\ntime.', 'The £45 fee'), 'You do not have to pay the £45 fee this time.');
    assert.equal(quote('Is it No. 7? No. You owe £45.', 'You owe £45'), 'You owe £45.');
  });

  it('stands under the lead of its list where that turns it round, and by itself where it does not', () => {
    const list = 'You do not need to:\n- pay the £45 fee\n- ring us on 01273 000000\n\nYour rent is still £620 a month.';
    assert.equal(quote(list, 'The £45 fee'), 'You do not need to: pay the £45 fee');
    assert.equal(quote(list, 'Ring 01273 000000'), 'You do not need to: ... ring us on 01273 000000');
    assert.equal(quote(list, 'Rent is £620'), 'Your rent is still £620 a month.', 'and nothing after the list does');
    assert.equal(quote('To pay, you can:\n- send £45 by post', 'Pay £45'), 'send £45 by post');
    assert.equal(quote('Unless we hear from you, we may\n\n1. add a fee of £45', 'A £45 fee'), 'Unless we hear from you, we may 1. add a fee of £45');
  });

  it('goes with what its list is called, so what is paid is never shown as if it were owed', () => {
    const list = (paid, owed) => `${paid}\nJanuary £75\nFebruary £75\n${owed}\nMarch £80\nTotal to pay £80`;
    for (const [paid, owed] of [['Already paid:', 'Still to pay:'], ['Already paid', 'Still to pay']]) {
      const lead = (called) => (called.endsWith(':') ? called : `${called} ...`);
      assert.equal(quote(list(paid, owed), 'January: £75'), `${lead(paid)} January £75`);
      assert.equal(quote(list(paid, owed), 'February: £75'), `${paid} ... February £75`, 'and of two alike, the month it says');
      assert.equal(quote(list(paid, owed), 'March: £80'), `${lead(owed)} March £80`);
      assert.equal(quote(list(paid, owed).replace('March £80\n', ''), 'Total: £80'), 'Total to pay £80', 'which says itself what it is');
    }
    assert.equal(quote('Already paid:\n- January £75\n- February £75', 'February £75'), 'Already paid: ... February £75');
    assert.equal(quote('Already paid:\nJanuary £75\n\nYour rent is £620 a month.', 'Rent is £620'), 'Your rent is £620 a month.');
    assert.equal(quote('Please note:\nYour rent is now £640 a month.', 'Rent is £640'), 'Your rent is now £640 a month.', 'a sentence says all it says by itself');
  });

  it('is never called paid because a list of what was paid stood over it', () => {
    // "This month", between them, is no sum and has no full stop: March's £80 was shown as "Already paid: ... March £80" (a tester, 25 Dec 2026)
    for (const paid of ['Already paid:', 'Already paid']) for (const between of ['This month', 'Next payments', 'New bill', 'Please pay', 'Your next bill is in', 'Coming up']) {
      const letter = `${paid}\nJanuary £75\nFebruary £75\n${between}\nMarch £80\nApril £80`;
      assert.doesNotMatch(quote(letter, 'You must pay £80 for March'), /already paid/i, `${paid} / ${between}`);
      assert.doesNotMatch(quote(letter, 'You must pay £80 for April'), /already paid/i, `${paid} / ${between}`);
      assert.match(quote(letter, 'You paid £75 in January'), /^Already paid:? (?:\.\.\. )?January £75$/, 'and what was paid still is');
    }
    for (const next of ['Next payment £400', 'Balance left £400', 'Rent for March £400']) assert.equal(quote(`Already paid:\nJanuary £75\nFebruary £75\n${next}`, 'You must pay £400'), next, 'nor a sum with a name of its own, straight after them');
    assert.equal(quote('Already paid:\nMonday 5 January £75\n£50 on 1 July', 'You paid £50 on 1 July'), 'Already paid: ... £50 on 1 July', 'a day and a sum, however it is put');
  });

  it('is read down the letter, not across into what stands beside it', () => {
    // "Your new 9:00 to 17:00 monthly payment is £132.50 from 3 May, which Your account number we will take by ..." was shown as what a letter with a panel at its side says (24 Dec 2026)
    const at = (words, x, y, high = 11) => ({ text: words, x, y, wide: words.length * high * 0.47, high, level: true });
    const letter = ['We have changed your Council Tax band from', '1 April. You do not have to pay the late fee of', '£45 that we told you about in our last letter,', 'and we are sorry for the mistake. Your new', 'monthly payment is £132.50 from 3 May, which', 'we will take by Direct Debit.'];
    const panel = ['Contact us', 'Phone 01273 000000', 'Monday to Friday', '9:00 to 17:00', 'Your account number', '4471 2290'];
    for (const apart of [14, 11.5]) {   // its lines level with the letter's, and set closer than them
      const paper = pageLines({ width: 595, items: [...letter.map((words, i) => at(words, 50, 200 + i * 14)), ...panel.map((words, i) => at(words, 400, 200 + i * apart, 9))] });
      assert.equal(quote(paper, 'No £45 late fee'), 'You do not have to pay the late fee of £45 that we told you about in our last letter, and we are sorry for the mistake.');
      assert.equal(quote(paper, '£132.50 a month from 3 May'), 'Your new monthly payment is £132.50 from 3 May, which we will take by Direct Debit.');
      assert.equal(quote(paper, 'Ring 01273 000000'), 'Phone 01273 000000');
    }
    // a table is read across, what it is for beside what it comes to, and a long row of it does not run on into the next
    const table = 'Less 25% single person discount, 1 November 2026 to 31 March 2027        £201.05\nless payments received, thank you                                        £1,555.20\nleft to pay                                                              £187.75';
    assert.equal(quote(table, 'Left to pay £187.75'), 'left to pay £187.75');
    assert.equal(quote(table, '£1,555.20 received'), 'less payments received, thank you £1,555.20');
    const word = 'What it is for | Amount\nBand C charge, 1 April 2026 to 31 March 2027, for your home | £1,944.00\nLess payments received, thank you | £1,555.20\nLeft to pay | £187.75';
    assert.equal(quote(word, 'Left to pay £187.75'), 'Left to pay £187.75');
    assert.equal(quote(word, 'A £1,944 charge'), 'Band C charge, 1 April 2026 to 31 March 2027, for your home £1,944.00');
  });

  it('is found in a letter in euros or dollars, and in Welsh and the languages a reel may be in', () => {
    const is = (words) => figuresIn(words).map((one) => [one.is, one.said]);
    for (const [words, what, how = words] of [['€45', '€4500'], ['45,00 €', '€4500'], ['1 234,50 €', '€123450'], ['€1,234', '€123400'], ['$45.99', '$4599'], ['45 euros', '€4500'], ['30 dollars', '$3000'], ['£1,200.00,', '£120000', '£1,200.00']])
      assert.deepEqual(is(words), [[what, how]]);
    // a sum is read whole or not at all: "£45 million" was £4
    for (const words of ['£45 million', '£1.5 million', '€2bn', '£45k', '$45m']) assert.deepEqual(is(words), [], words);
    for (const [paper, caption, turned] of [
      ['Vous ne devez pas payer les frais qui figurent au dos de cette lettre, y compris les frais de retard de 45 €.', '45 € de frais', 'ne devez pas'],
      ['Sie müssen die Gebühren, die auf der Rückseite dieses Schreibens aufgeführt sind, nicht bezahlen, einschließlich der gesamten Mahngebühr von 45,00 €.', 'Mahngebühr €45', 'nicht'],
      ["Does dim rhaid i chi dalu unrhyw un o'r taliadau a restrir ar gefn y llythyr hwn, gan gynnwys y ffi hwyr o £45.", 'Ffi o £45', 'dim rhaid']
    ]) assert.ok(quote(paper, caption)?.includes(turned), `${paper}: ${quote(paper, caption)}`);
  });

  it('is found in a paper of any kind without holding up everybody else', () => {
    const most = 60_000, fill = (words) => words.repeat(Math.ceil(most / words.length)).slice(0, most);
    for (const paper of [...['£45 ', '1,', '£45 not a ', 'Mr. A ', 'to\n', 'not:\n- £45\n', 'a. A', '\n', '\n\t'].map(fill), `yours${fill(' ')}.`]) {
      const from = performance.now();
      quotesFor([scene('Pay £45')], paper);
      isLetter(paper);
      assert.ok(performance.now() - from < 2500, JSON.stringify(paper.slice(0, 12)));   // a fifteenth of a second here; ten, for a bank's list of payments
    }
  });
});

describe('nothing of a letter is kept', () => {
  const reel = [scene('HMRC has charged you £100.'), scene('It is about your tax return.')];
  const at = mkdtempSync(join(tmpdir(), 'pixelreel-slips-'));
  const made = () => new Reels({ store: new DiskStore(at), record: async () => {}, video: async () => {}, picture: async () => null });

  it('holds it while its reel is made and for a minute after it is handed over, and never in the store', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const reels = made();
    reels.letter('one', LETTER);
    assert.match(reels.slipsOf('one', reel)[0].said, /penalty of £100/);
    assert.equal(reels.slipsOf('one', reel)[0].letter, true);
    assert.equal(reels.slipsOf('one', reel)[1], null);
    assert.equal(reels.slipsOf('another', reel), null);
    assert.deepEqual(existsSync(at) ? readdirSync(at) : [], [], 'nothing is written down');
    reels.letter('one', null, { handed: true });
    t.mock.timers.tick(30_000);
    reels.letter('one', null, { handed: true });   // asked again, it is not held any longer for it
    assert.ok(reels.slipsOf('one', reel));
    t.mock.timers.tick(30_000);
    assert.equal(reels.slipsOf('one', reel), null);
    reels.letter('two', LETTER);
    t.mock.timers.tick(30 * 60_000);
    assert.equal(reels.letters.size, 0, 'nor longer than half an hour where nobody comes back for it');
  });

  it('says nothing beside somebody\'s own trouble, nor where nothing was given, nor of a scene that says something else by now', () => {
    const reels = made();
    reels.letter('none', '');
    assert.equal(reels.letters.size, 0);
    reels.letter('one', LETTER);
    assert.deepEqual(reels.slipsOf('one', [scene('It is about your tax return.')]), [null], 'it says so, and a page that had one takes it away');
    assert.ok(reels.slipsOf('one', reel));
    reels.private.add('one');
    assert.equal(reels.slipsOf('one', reel), null);
  });
});

describe('the slip on the page', () => {
  const slip = { said: 'It was due by 31 January 2026, so we have charged you a penalty of £100.', marks: ['£100', '31 January 2026', 'not there'] };
  const tabOf = () => { const kept = new Map(); return { get length() { return kept.size; }, key: (i) => [...kept.keys()][i] ?? null, getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)), removeItem: (key) => kept.delete(key) }; };

  it('marks each figure where it stands, and leaves every other letter as it was', () => {
    const parts = slipParts(slip);
    assert.equal(parts.map((one) => one.text).join(''), slip.said);
    assert.deepEqual(parts.filter((one) => one.marked).map((one) => one.text), ['31 January 2026', '£100']);
    assert.deepEqual(slipParts({ said: 'As it is.' }), [{ text: 'As it is.', marked: false }]);
  });

  it('takes only what is a slip, and keeps it in this tab alone, until its words are let go of', () => {
    for (const none of [undefined, null, [], [null, null], 'x', [{ said: 3 }]]) assert.equal(slipsOf(none), null);
    assert.deepEqual(slipsOf([null, { said: 'One.', marks: ['One', 4, ''] }, { said: ' ' }]), [null, { said: 'One.', marks: ['One'] }, null]);
    const tab = tabOf(), device = tabOf();
    keepSlips(tab, 'one', [null, slip]);
    assert.deepEqual(keptSlips(tab, 'one'), [null, slip]);
    assert.equal(keptSlips(tab, 'two'), null);
    assert.ok(tab.key(0).startsWith(TAB_WORDS_AT.slip));
    dropOldWords(tab, Date.now(), device);
    assert.ok(keptSlips(tab, 'one'));
    dropOldWords(tab, Date.now() + WORDS_KEEP_MS, device);
    assert.equal(tab.length, 0, 'gone in a day, as the privacy page says');
    keepSlips(tab, 'one', [slip]);
    forgetWords(device, { tab });
    assert.equal(keptSlips(tab, 'one'), null);
    assert.equal([...Array(device.length)].some((nothing, i) => device.getItem(device.key(i)).includes('penalty')), false);
  });

  it('stands beside the words: in the box where it is beside the player, else under them', () => {
    assert.equal(slipPlace({ wide: true, short: false, box: true }), 'box');
    for (const at of [{ wide: false, short: false, box: true }, { wide: true, short: true, box: true }, { wide: true, short: false, box: false }]) assert.equal(slipPlace(at), 'words');
  });

  it('is woken for whoever made the reel alone, and is plain words in the scenes under it', () => {
    const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
    assert.match(read('site/js/watch.js'), /const slips = own\?\.key \? startSlips\(\{ player, id \}\) : null;/);
    assert.match(read('site/js/sheet.js'), /slipElement\(slip, 'sheet-slip'\)/);
    assert.match(read('site/css/site.css'), /\n@media print \{(?:(?!\n\}).|\n(?!\}))*\n {2}\.sheet-slip \{ display: none; \}/, 'and is not on the paper, which others see');
    assert.match(read('site/js/slip.js'), /holder\.setAttribute\('aria-hidden', 'true'\);/);
  });

  // the page of somebody's own reel, its real script and its real player (watched.js)
  const id = 'abcdefghijklmnopqrstuv', FIRST = [scene('You owe £100.', 'They want a hundred pounds.', 'The penalty'), scene('It was late.', 'Your tax return was late.', 'Why')].map((one) => ({ ...one, picture: { type: 'big', text: 'HI' } }));
  const play = (state, more) => ({ state, title: 'Tax', reel: { format: 'pixelreel/1', title: 'Tax', scenes: FIRST }, clips: [], ...(state === 'recording' ? { playable: true, lines: 2, recorded: 2, guesses: [] } : {}), ...more });
  const shown = (page) => page.root.querySelectorAll('.slip.on').map((one) => one.textContent);
  const mine = { kept: { [MINE]: JSON.stringify([{ id, key: 'k'.repeat(32), title: 'Tax', made: 1 }]) } };

  it('is beside its scene as that is said, and not beside one that has none; and goes when the line is put another way', async () => {
    let now = play('recording', { slips: [{ ...slip, letter: true }, null] });
    await watching({ id, answer: () => now, ...mine }, async ({ page, pass }) => {
      page.start();
      await pass(500);
      assert.deepEqual(shown(page), [`Your letter says ${slip.said}`]);
      page.player.goTo(1);
      await pass(100);
      assert.deepEqual(shown(page), []);
      page.player.goTo(0);
      now = play('ready', { slips: [{ said: 'Pay £100 now.', marks: ['£100'] }, null] });
      await pass(6000);
      page.player.goTo(0);
      await pass(100);
      assert.deepEqual(shown(page), ['What it says Pay £100 now.'], 'put right as its facts were checked');
      page.root.dispatchEvent(new CustomEvent('reelline', { detail: { at: 0 } }));
      assert.deepEqual(shown(page), []);
    });
  });

  it('goes down with its own line as that grows by a row, though a longer line of the reel keeps the room as it was', () => {
    const all = [];
    class Sized { constructor(work) { Object.assign(this, { work, on: new Set() }); all.push(this); } observe(part) { this.on.add(part); } disconnect() { this.on.clear(); } }
    return watching({ id, answer: () => play('ready', { slips: [slip, { ...slip }] }), ...mine, browser: { ResizeObserver: Sized } }, async ({ page, pass }) => {
      page.start();
      await pass(500);
      const [before, first, second] = page.lines, holder = page.root.querySelector('.slips');
      assert.equal(page.words.children[0], before);
      Object.assign(before, { offsetHeight: 30 });   // what the box says before Play, which is no scene's
      Object.assign(first, { offsetHeight: 60 });
      Object.assign(second, { offsetHeight: 90 });
      for (const one of all) if (one.on.has(first)) one.work();
      assert.deepEqual([...holder.children].slice(0, 2).map((one) => one.style['--said']), ['60px', '90px']);
    });
  });

  it('is never laid over the words it stands under: the two share a row that lines its parts up by their first line of text, and neither may', () => {
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.match(css, /\n\.reel-cap \{[^}]*align-items: baseline;/);
    assert.match(css, /\n\.has-slips > \.reel-cap > \.reel-words \{ grid-row: 2; align-self: start; \}/);
    assert.match(css, /\n\.slips\[data-at="words"\] \{ grid-area: 2 \/ 1 \/ 3 \/ -1; align-self: start;/);
  });

  it('leaves the keys in sight on a phone, whatever room its tallest scene takes', () => {
    // on an iPhone Pause and Turn sound off were under the foot of the first screen, beneath an empty stretch (24 Dec 2026)
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    const rule = /\n@media \(max-width: 61\.99rem\) and \(min-height: 37\.5rem\) \{\n([^\n]*) \.watch:has\(\.has-slips\.keys-clear\) \{\n([\s\S]*?)\n {2}\}/.exec(css);
    assert.match(rule?.[1] ?? '', /:not\(\[data-size="2"\], \[data-size="3"\]/, 'not in letters so big that two rows of keys would lie over the paper');
    assert.match(rule[2], /& \.has-slips\.keys-clear:not\(\.is-full, \.is-changing, \.is-sorry\) > \.reel-keys \{ position: sticky; bottom: 0; background: var\(--navy\); \}/);
    assert.match(rule[2], /overflow: clip;/, 'or they stay in sight of .watch, which hides what is past its edge, and not of the screen');
  });

  it('and never over a scene\'s words or its paper, whatever stands over the reel and however long the letter\'s line is', () => {
    const all = [], long = { ...slip, said: Array.from({ length: WHOLE_MOST }, (_, i) => `word${i}`).join(' ') };
    class Sized { constructor(work) { Object.assign(this, { work, on: new Set() }); all.push(this); } observe(part) { this.on.add(part); } disconnect() { this.on.clear(); } }
    return watching({ id, answer: () => play('ready', { slips: [slip, long] }), ...mine, browser: { ResizeObserver: Sized, innerWidth: 390, innerHeight: 664, scrollY: 0 } }, async ({ page, pass }) => {
      page.start();
      await pass(500);
      const papers = [...page.root.querySelector('.slips').children], keys = page.root.querySelector('.reel-keys'), whole = page.root.closest('.watch-in');
      assert.ok(all.some((one) => one.on.has(whole)), 'told as a line comes over the picture, which moves all of it down');
      Object.assign(keys, { offsetHeight: 64 });
      let over = 0, up = 0;   // what stands over the picture, and how far down the page somebody is
      const at = (bottom) => () => ({ top: 0, height: bottom ? 40 : 0, bottom: bottom ? bottom + over - up : 0 });
      page.lines.forEach((line) => { line.getBoundingClientRect = at(460); });
      const clear = (screen, papersEnd) => {
        Object.assign(globalThis, { innerWidth: screen[0], innerHeight: screen[1], scrollY: up });
        papers.forEach((paper, i) => { paper.getBoundingClientRect = at(papersEnd[i]); });
        for (const one of all) if (one.on.has(whole)) one.work();
        return page.root.classList.contains('keys-clear');
      };
      assert.equal(clear([390, 664], [500, 560]), true);
      over = 60;   // the official page's line
      assert.equal(clear([390, 664], [500, 560]), false, 'the longest of them, whichever is up now');
      assert.equal(clear([390, 664], [500, 520]), true);
      [over, up] = [0, 300];
      assert.equal(clear([390, 664], [500, 560]), true, 'the same from further down the page');
      assert.equal(clear([390, 664], [500, 595]), false);
      up = 0;
      assert.equal(clear([390, 745], [500, 600]), false, 'nor as a phone puts its own bars away: they come back');
      assert.equal(clear([412, 745], [500, 600]), true, 'a phone turned, or another');
      for (const screen of [[360, 640], [375, 667], [390, 664], [393, 659]]) assert.equal(clear(screen, [500, screen[1] - 40]), false);
      assert.equal(clear([390, 664], [0, 0]), true, 'and by its words where it has no paper');
      page.lines.forEach((line) => { line.getBoundingClientRect = at(0); });
      assert.equal(clear([390, 664], [0, 0]), false, 'where nothing is drawn nothing is known');
    });
  });

  it('leaves the page of a reel with none as it was', () => watching({ id, answer: () => play('ready'), ...mine }, async ({ page, pass }) => {
    page.start();
    await pass(500);
    assert.equal(page.root.querySelectorAll('.slips').length, 0);
    assert.equal(page.player.index, 0);
  }));
});
