import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sitePage } from '../service/site.mjs';
import { describe, it, mock } from 'node:test';
import { DOCX_TYPE, GivenError, HOUR_SAYS, NOTE_MAX, NOTES_MAX, NOTHING_SAYS, PAUSED_SAYS, TEXT_MAX } from '../site/js/given.js';
import { claimWanted, keepWords, SIGN_IN_KEEP_MS, tabWord, WALL_ASKED, WANTED, wordsAt } from '../site/js/unsent.js';
import { INSTEAD_LINK } from '../site/js/watch.js';
import { ASIDE_SAYS, peekOf, riseOf, standsOver, FINISH_MOST, QUIET_MOST, sentFile, ABOUT_HINT, ASKED_MAX, askedFor, cameBack, canMake, cannotRead, cutShort, failedSays, outdated, KEPT_SAYS, READY_TITLE, FILE_SAYS, fitIn, FILES_SAY, grownTo, keptAs, linkCameIn, linkLook, linkName, loneLink, MORE_MS, moreAbout, MOST_LINES, noteRequest, notesOf, othersFirst, ONE_FILE_SAYS, PAUSED_HREF, pausedLink, READY_LINK, readyHref, readNotes, rememberPassed, rememberTried, sayWithReady, sentFirst, settleAsked, speechHere, startsNote, makesReel, goesOn, askedHere, stopAsked, clearOfKeyboard, KEYBOARD_LEAST, takesKeys, tidyNote, writeNotes, writtenIn, dropWanted, keepWanted, takeWanted, broughtOn, keepShort, NOTHING_HEARD, heardWords, piecesAreFinal } from '../site/js/notes.js';
import { MORE_SAYS } from '../site/js/given.js';
import { FORGOTTEN } from '../site/js/unsent.js';
import { urgentOf } from '../site/js/urgent.js';
import { printed } from './printed.js';
import { holdsWords, onPage, settle } from './small-page.js';

globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });   // Node has none, and the box asks it whether to glide or jump


/** Waits for `there`, `most` ms at the longest: a fixed 20 ms was not enough on a busy computer, nor two seconds on a very busy one (24 Dec 2026). */
const until = async (there, most = 30_000) => { for (const end = Date.now() + most; !there() && Date.now() < end;) await new Promise((done) => { setTimeout(done, 5); }); };

/** A stand-in for the browser's own storage. */
const storage = () => {
  const kept = new Map();
  return { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k), kept };
};

describe('the box', () => {
  it('keeps what is in each reel\'s box apart on the device, and forgets it when there is nothing', () => {
    const s = storage();
    assert.deepEqual(readNotes(s, 'a'), []);
    assert.equal(writeNotes(s, 'a', ['why red?', 'and Mars']), true);
    assert.deepEqual(readNotes(s, 'a'), ['why red?', 'and Mars']);
    assert.deepEqual(readNotes(s, 'b'), []);
    writeNotes(s, 'a', []);
    assert.equal(s.kept.size, 0);
  });

  it('takes what was in the home page\'s box out of it once its reel is asked for, and puts it back if it is not made', () => {
    const s = storage();
    writeNotes(s, 'make', ['council tax bands']);
    sentFirst(s, 'r1', ['council tax bands']);
    assert.deepEqual(readNotes(s, 'make'), [], 'the next reel made there is not about this one too');
    settleAsked(s, 'r1', true);
    assert.equal(s.kept.size, 0, 'made: nothing is left behind');
    // asked for, and not made: back they come, before anything written since, and only once
    writeNotes(s, 'make', ['why do cats purr?']);
    sentFirst(s, 'r2', ['why do cats purr?']);
    writeNotes(s, 'make', ['and dogs?']);
    settleAsked(s, 'r2', false);
    assert.deepEqual(readNotes(s, 'make'), ['why do cats purr?', 'and dogs?']);
    settleAsked(s, 'r2', false);
    assert.deepEqual(readNotes(s, 'make'), ['why do cats purr?', 'and dogs?']);
    // a reel not asked for on the home page, or a browser that keeps nothing, changes nothing
    settleAsked(s, 'someone-elses', false);
    assert.deepEqual(readNotes(s, 'make'), ['why do cats purr?', 'and dogs?']);
    // a reel made from something else (a suggestion, or something shared from a phone): the notes it was not made from stay
    writeNotes(s, 'make', ['my own question', 'https://example.com/shared']);
    sentFirst(s, 'r4', ['https://example.com/shared'], ['my own question']);
    assert.deepEqual(readNotes(s, 'make'), ['my own question'], 'only what was sent leaves the page');
    settleAsked(s, 'r4', false);
    assert.deepEqual(readNotes(s, 'make'), ['https://example.com/shared', 'my own question'], 'and comes back beside it if it is not made');
    const refuses = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); }, removeItem: () => { throw new Error('no'); } };
    sentFirst(refuses, 'r3', ['x']);
    settleAsked(refuses, 'r3', false);
    settleAsked(null, 'r3', true);
    assert.deepEqual(cameBack(refuses), []);
    assert.deepEqual(cameBack(null), []);
  });

  it('keeps what was asked in the box beside a reel until its own is made, and puts it back in that box if it is not', async () => {
    // a question of 600 letters asked beside a reel was thrown away as it was asked for: its reel could not be made, and it had to be written again from memory (24 Dec 2026)
    const { askedBeside, sentBeside, stoppedSays } = await import('../site/js/notes.js');
    const s = storage(), asked = ['https://nowhere.invalid/page', 'Does this say the same about my microwave?'];
    writeNotes(s, 'the-first', asked);
    sentBeside(s, 'r1', asked, 'the-first');
    assert.deepEqual([readNotes(s, 'the-first'), askedHere(s, 'r1'), askedBeside(s, 'r1')], [[], true, 'the-first'], 'out of the box, and Stop is there for it');
    assert.deepEqual(settleAsked(s, 'r1', false), asked);
    assert.deepEqual([readNotes(s, 'the-first'), readNotes(s, 'make'), cameBack(s)], [asked, [], []], 'back beside the reel it is about, and nothing in the home page\'s box');
    assert.equal(askedBeside(s, 'r1'), null);
    writeNotes(s, 'the-first', []);
    sentBeside(s, 'r2', ['and in winter?'], 'the-first', ['left in it']);
    stopAsked(s, 'r2', { back: true, left: 1 });
    assert.deepEqual(readNotes(s, 'the-first'), ['and in winter?', 'left in it']);
    assert.match(stoppedSays(s), /^Stopped\. You still have 1/, 'which that box says, once');
    writeNotes(s, 'the-first', []);
    sentBeside(s, 'r3', ['and in spring?'], 'the-first');
    settleAsked(s, 'r3', true);
    assert.equal(s.kept.size, 0, 'made: nothing is left behind');
  });

  // usability test N1, 12 Dec 2026, Maureen: Enter for a new line made a reel of half a sentence, with nothing to call it off
  it('puts what a reel stopped while it was written was asked with back in the home page\'s box, saying nothing of it there', async () => {
    const s = storage();
    writeNotes(s, 'make', ['A letter from my energy company says:']);
    sentFirst(s, 'r1', ['A letter from my energy company says:']);
    assert.equal(askedHere(s, 'r1'), true, 'Stop can put it back');
    assert.equal(askedHere(s, 'someone-elses'), false, 'nothing to put back: no Stop');
    stopAsked(s, 'r1');
    assert.deepEqual(readNotes(s, 'make'), ['A letter from my energy company says:'], 'back in the box, to go on writing');
    assert.deepEqual(cameBack(s), [], 'Stop was pressed: the box does not say it could not be made');
    // but whether it counted is, once, which nobody could know (24 Dec 2026)
    const { stoppedSays } = await import('../site/js/notes.js'), tab = storage(), after = (stopped) => { stopAsked(tab, 'r1', stopped); return stoppedSays(tab); };
    assert.deepEqual([{ back: true, left: 2 }, { back: true, left: 1 }, { back: true }, { back: false, most: 3, left: 1 }, { back: false, most: 3, left: 0 }, null].map(after), [
      'Stopped. You still have 2\u00a0reels left.', 'Stopped. You still have 1\u00a0reel left.', 'Stopped. It did not use up one of your reels.',
      'Stopped. That one counted, as you have stopped 3 already today. You have 1\u00a0reel left.', 'Stopped. That one counted, as you have stopped 3 already today. You have no\u00a0reels left.', ''
    ]);
    assert.equal(stoppedSays(tab), '');
    assert.equal(stoppedSays(null), '');
    assert.equal(askedHere(s, 'r1'), false);
    assert.equal(askedHere(null, 'r1'), false);
    assert.equal(askedHere({ getItem: () => { throw new Error('no'); } }, 'r1'), false);
  });

  it('tells the home page\'s box, once, what came back to it from a reel that could not be made', () => {
    const s = storage();
    assert.deepEqual(cameBack(s), [], 'nothing came back');
    sentFirst(s, 'r1', ['https://nowhere.invalid/letter', 'what does it say?']);
    settleAsked(s, 'r1', true);
    assert.deepEqual(cameBack(s), [], 'a reel that was made brings nothing back');
    sentFirst(s, 'r2', ['https://nowhere.invalid/letter', 'what does it say?']);
    settleAsked(s, 'r2', false);
    assert.deepEqual(cameBack(s), ['https://nowhere.invalid/letter', 'what does it say?'], 'so the box can say the link did not work');
    assert.deepEqual(cameBack(s), [], 'and only once: a reload says nothing of it again');
    assert.deepEqual(readNotes(s, 'make'), ['https://nowhere.invalid/letter', 'what does it say?'], 'what is in the box is the box\'s to change');
    s.setItem('pixelreel-unmade', '{"not": "a list"}');
    assert.deepEqual(cameBack(s), []);
  });

  it('says what a reel was asked for while it is written, in the tab that asked, in a few words on one line', () => {
    const s = storage();
    sentFirst(s, 'r1', ['How does a plane \t stay up? ', 'and a glider?']);
    assert.equal(askedFor(s, 'r1'), 'How does a plane stay up?', 'the first note, on one line');
    const long = 'Explain this letter from the council about my council tax band changing next April please';
    sentFirst(s, 'r2', [' ', long]);
    const said = askedFor(s, 'r2');
    assert.equal(said, 'Explain this letter from the council about my council tax…', 'cut at a word, and said to be cut');
    assert.ok(said.length <= ASKED_MAX + 1);
    // a link by its page and its site, never its address, whose tracking codes went over the reel ("it comes out all weird")
    sentFirst(s, 'r3', ['https://www.gov.uk/government/publications/check-if-you-need-to-pay-tax-on-savings-interest/guidance-notes?utm_source=tiktok&fbclid=IwAR3', 'what does it mean for me']);
    assert.equal(askedFor(s, 'r3'), 'Check if you need to pay tax on savings interest, on gov.uk');
    sentFirst(s, 'r8', [`https://example.com/${'a'.repeat(80)}`]);
    assert.equal(askedFor(s, 'r8'), `${'A'}${'a'.repeat(ASKED_MAX - 1)}…`, 'a page with no spaces in its name is cut where it must be');
    assert.match(readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8'), /\n\.reel-title \{[^}]*overflow-wrap: anywhere;/, 'and breaks anywhere in the player, rather than widen it');
    // nor for writing pasted in, a letter say, whose first words are its greeting and its account number (round 150, Lee):
    // of more than one line, or longer than a request may be, as it is sent (given.js)
    sentFirst(s, 'r5', ['Dear Customer,\n\nAccount number: 4471 2290 18\nYour annual energy statement']);
    assert.equal(askedFor(s, 'r5'), '', 'a letter of many lines');
    sentFirst(s, 'r6', [`My bill went up. ${'It says the standing charge changed. '.repeat(20)}`]);
    assert.equal(askedFor(s, 'r6'), '', 'writing longer than a request may be');
    sentFirst(s, 'r7', [`Why did my bill go up?${' '.repeat(5)}`]);
    assert.equal(askedFor(s, 'r7'), 'Why did my bill go up?', 'a question that ends with spaces is still a question');
    // nothing to say: a photo or a PDF alone, a reel asked for elsewhere, once its page knows how it went, or a browser that keeps nothing
    sentFirst(s, 'r4', []);
    assert.equal(askedFor(s, 'r4'), '');
    assert.equal(askedFor(s, 'someone-elses'), '');
    settleAsked(s, 'r1', true);
    assert.equal(askedFor(s, 'r1'), '');
    assert.equal(askedFor({ getItem: () => '{spoilt' }, 'r1'), '');
    assert.equal(askedFor({ getItem: () => { throw new Error('no'); } }, 'r1'), '');
    assert.equal(askedFor(null, 'r1'), '');
    // the reel's page shows it in place of "Your reel" until Claude names the reel, and not over a name Claude has given
    const watch = readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8');
    assert.match(watch, /const asked = heading\.textContent === WRITING_TITLE \? askedFor\(tabStorage\(\), id\) : '';\n {2}if \(asked\) \{\n {4}heading\.textContent = asked;\n {4}name\.textContent = MAKING;[^\n]*\n {2}\}\n {2}name\.removeAttribute\('data-naming'\);[^\n]*\n {2}if \(asked \|\| stage\) tab\(\);/, 'and under the picture, that it is being made: what was asked is written across the picture');
    assert.match(watch, /if \(!title \|\| \(asked && title === WRITING_TITLE\)\) return;\n {4}for \(const send of sends\) [^\n]*\n {4}if \(title === named\) return;\n {4}named = heading\.textContent = name\.textContent = title;/, 'and its own name, though it is the same, goes with what is sent (test/mended.test.js)');
  });

  it('offers the reels that are ready under the remakes on a full day, as the box does, so neither is a dead end', () => {
    // as the page does it, with a stand-in for the page
    const doc = { createElement: (tag) => ({ tag }) };
    const says = { replaceChildren(...parts) { this.parts = parts; } };
    sayWithReady(says, 'That is all the new reels for today.', doc);
    assert.deepEqual(says.parts, ['That is all the new reels for today. ', { tag: 'a', className: 'mynotes-ready', textContent: 'Watch one that is ready', href: '/#ready' }]);
    // no reel can be made just now (the Claude API turned the service away): the way to the ready ones says so where it leads
    sayWithReady(says, PAUSED_SAYS, doc, PAUSED_HREF);
    assert.deepEqual(says.parts, ['Sorry, Pixel Reel cannot make new reels just now. ', { tag: 'a', className: 'mynotes-ready', textContent: 'Watch one that is ready', href: '/#paused' }]);
    // the service says a full day with `full` (429 { error: FULL_SAYS, full: true }), the visitor's hour used up with `hour`
    // too (429 { error: 'No more reels just now. ...', full: true, hour: true }), and no reel for now with `paused` (503
    // { error: PAUSED_SAYS, full: true, paused: true }): the remakes under a reel take it as the box does
    const watch = readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8');
    // (and `signup`, where the front door asks somebody to make a free account first, and `account`, whose own reels are all made: door.mjs)
    assert.match(watch, /if \(!res\.ok \|\| !answer\.watch\) throw Object\.assign\(new Error\(refusalSays\(answer, '[^']+'\)\), \{ full: answer\.full === true, hour: answer\.hour === true, paused: answer\.paused === true, busy: answer\.busy === true, robot: answer\.robot === true, account: answer\.account === true, signUp: answer\.signup === true \}\);\n\s+\(moment\.away \|\| 'away' in holder\.dataset \? awayMine : rememberMine\)\(mine, answer\);/);
    assert.match(watch, /\n\s+if \(err\.full\) sayWithReady\(remakeSays, err\.message, document, readyHref\(err\)\);\n\s+else sayIn\(remakeSays, /);
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(notes, /if \(!trying\) \{\n\s+if \(line\) sayWithReady\(says, line, document, readyHref\(\{ paused: none, hour, busy: crowded, robot \}\)\);/);
    // with the things to try that are kept for the visitor's place, to offer only those (offerOnly)
    // (and `robot`, where the robot check could not be passed or the network blocks it, for the count of why: throughDoor)
    // (and `account`, where it is an account's own allowance that is used up, and more may be paid for: till.js)
    assert.match(notes, /\{ full: answer\.full === true, hour: answer\.hour === true, paused: answer\.paused === true, busy: answer\.busy === true, robot: answer\.robot === true, signUp: answer\.signup === true, account: answer\.account === true, ready: answer\.ready \}/);
    assert.match(notes, /if \(err\.full\) offerReady\(err\.message, err\);/);
    // and the home page's box, come to by any of the ways, says the line that fits
    // (a full day with when new reels come back on this device's clock: backSays)
    assert.match(notes, /const READY_SAYS = \{ '#ready': \(now\) => `\$\{FULL_SAYS\} \$\{backSays\(dayEnds\(now\), \{ now \}\)\}`, '#paused': \(\) => PAUSED_SAYS, '#hour': \(\) => HOUR_SAYS, '#busy': \(\) => BUSY_SAYS, '#check': \(\) => '' \};/);
  });

  it('sends a visitor whose hour is used up to the reels that are ready with the hour\'s words, not the full day\'s', () => {
    // beside a reel, "Try again in 60 minutes" led to a box saying "That is all the new reels for today." (15 Dec 2026)
    assert.deepEqual([readyHref(), readyHref({ hour: true }), readyHref({ paused: true }), readyHref({ paused: true, hour: true })], ['/#ready', '/#hour', '/#paused', '/#paused']);
    // the robot check that did not pass (403, made { full: true, robot: true } by throughDoor): "That is all the new reels for today" was untrue (24 Dec 2026)
    assert.equal(readyHref(Object.assign(new Error('That did not work. Try again.'), { full: true, robot: true, hour: false, paused: false, busy: false })), '/#check');
    // too much waiting to be made (503 { error, full: true, busy: true }) leads to a box that says to try again soon, not that the day's are all made (launch crowd, 18 Dec 2026)
    assert.equal(readyHref(Object.assign(new Error('Pixel Reel is busy recording other reels.'), { full: true, busy: true })), '/#busy');
    // as the box beside a reel and the remakes under it take it: the error made of the service's answer
    assert.equal(readyHref(Object.assign(new Error(HOUR_SAYS), { full: true, hour: true, paused: false })), '/#hour');
    assert.equal(HOUR_SAYS, 'No more reels just now.');
    // the service begins the hour's line with the same words, so the home page says what the reel's page said, and no more
    const server = readFileSync(new URL('../service/server.mjs', import.meta.url), 'utf8');
    assert.match(server, /\{ error: `\$\{HOUR_SAYS\} \$\{refused\}`, full: true, hour: true \}/);
  });

  it('leads back to the words kept from the page of a reel that could not be made because none can be just now', () => {
    // "Try something else" put the same words back in the box, to fail again: every time, while the account had no credit (15 Dec 2026)
    const watch = readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8');
    assert.match(watch, /const retry = document\.getElementById\('watch-retry'\);\n\s+if \(play\.paused\) Object\.assign\(retry, \{ textContent: pausedLink\(back\.length > 0\), href: PAUSED_HREF \}\);\n\s+if \(beside && back\.length\) Object\.assign\(retry, \{ textContent: pausedLink\(true\), href: besideBox \}\);[^\n]*\n\s+if \(play\.paused && typeof play\.instead === 'string' && play\.instead\.trim\(\)\) playInstead\(retry, play\.instead\.trim\(\)\);\n\s+retry\.hidden = false;/);
    // not to the reels that are ready: a reel about cats offered for a school letter was marked a poor next step (flow round 1216d, Rosa)
    assert.equal(pausedLink(true), 'Back to my words', 'where the words wait, in the home page\'s box');
    assert.equal(pausedLink(false), 'Back to the start', 'as the page that was not found says');
    assert.doesNotMatch(watch, /READY_LINK/);
    assert.equal(READY_LINK, 'Watch one that is ready');
    assert.equal(PAUSED_HREF, '/#paused');
    // and where the service names the one kept ready nearest to what was asked (Saved.nearest), it says which, and a press
    // plays it then and there, as a thing to try does; if that cannot be had, the press goes to the home page as before
    // (flow round, 16 Dec 2026: Tia went back to the home page, to things to try about nothing she asked)
    const instead = watch.slice(watch.indexOf('const playInstead = '), watch.indexOf('// The tab says how the making goes'));
    const given = watch.slice(watch.indexOf('async function givenReady(question'), watch.indexOf('// At the end of a reel somebody was sent'));   // as a tap on a question at a sent reel's end is
    assert.match(instead, /textContent: INSTEAD_LINK \}\), words\);/);
    assert.match(instead, /className: 'retry-name', textContent: question/);
    assert.equal(INSTEAD_LINK, 'Watch this one instead', 'another than the one asked for, named under it');
    assert.match(given, /asked = JSON\.stringify\(readyRequest\(question, deviceStorage\(\)\)\)[\s\S]{0,250}?body: asked, signal \}\)[^\n]*, kept: true, asked, still, wanted: /);
    assert.match(given, /askToPlay\(sessionStorage, answer\.id\)[^\n]*\n\s+return answer;/);
    assert.match(instead, /location\.assign\(\(await givenReady\(question\)\)\.watch\);/);
    assert.match(instead, /\} catch \{\n\s+location\.assign\(PAUSED_HREF\);/);
  });

  // flow round of 16 Dec 2026: Tia, Mark and Aisha each met "Sorry, this reel could not be made. Pixel Reel cannot make new
  // reels just now." and took their question as gone; Aisha's shop link was, and the box then left Make it gold to fail again
  it('says sorry once, and that the words wait for later, when no reel can be made for anyone just now, with Make it not gold', () => {
    // the page of the reel: one sorry, from the line itself, and the words kept when they went back to the box
    assert.equal(PAUSED_SAYS, 'Sorry, Pixel Reel cannot make new reels just now.');
    assert.equal(KEPT_SAYS, 'Your words are kept for later.');
    assert.equal(failedSays(PAUSED_SAYS, { paused: true, kept: true }), 'Sorry, Pixel Reel cannot make new reels just now. Your words are kept for later.');
    assert.equal(failedSays(PAUSED_SAYS, { paused: true }), 'Sorry, Pixel Reel cannot make new reels just now.');
    // anything else, and a reel that failed before the line said sorry itself, as before
    assert.equal(failedSays('Claude could not write that reel. Try again, or try other words.', { kept: true }), 'Sorry, this reel could not be made. Claude could not write that reel. Try again, or try other words.');
    assert.equal(failedSays('Pixel Reel cannot make new reels just now.', { paused: true, kept: true }), 'Sorry, this reel could not be made. Pixel Reel cannot make new reels just now.');
    assert.equal(failedSays(undefined), 'Sorry, this reel could not be made.');
    assert.equal(failedSays('The voice could not be recorded. Try again in a while.', { givenBack: true }), 'Sorry, this reel could not be made. The voice could not be recorded. Try again in a while. It did not use up one of your reels.');
    const refused = 'Claude would not write a reel about that. Try something else.';
    assert.equal(failedSays(refused, { givenBack: true, wont: 'back' }), `Sorry, this reel could not be made. ${refused} It did not use up one of your reels, but another like it today would.`);
    assert.equal(failedSays(refused, { wont: 'kept' }), `Sorry, this reel could not be made. ${refused} It used up one of your reels, as we only give back one like it a day.`);
    assert.equal(failedSays(refused, { wont: 'back' }), `Sorry, this reel could not be made. ${refused}`, 'nothing while its account cannot be reached to give it back');
    assert.equal(failedSays(PAUSED_SAYS, { paused: true, kept: true, givenBack: true }), 'Sorry, Pixel Reel cannot make new reels just now. Your words are kept for later.', 'said once, in as few words as can be');
    const watch = readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8');
    assert.match(watch, /const back = settled \? settleAsked\(tabStorage\(\), id, play\.state === 'ready', \{ paused: play\.paused === true, fine: play\.unread !== true \}\) : \[\];/);
    assert.match(watch, /failedSays\(play\.error, \{ paused: play\.paused === true, kept: back\.length > 0, givenBack: play\.givenBack === true, wont: play\.wont \}\)/);
    // the box: the line says the words wait, only when there are some of the visitor's own, and Make it is not gold for them,
    // but is for a thing to try picked over them, which still plays; what the things to try are called does not say "now"
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(notes, /if \(none\) \{\n\s+paused = true;\n\s+if \(\(link \|\| box\.value\.trim\(\)\) && !unkept\(\)\) line = `\$\{line\} \$\{KEPT_SAYS\}`;/);
    assert.equal(READY_TITLE, 'Ready to watch');
  });

  // flow round of 16 Dec 2026, marked again: all three markers still had Mark type and Aisha paste for nothing first
  it('says no reel can be made as the box comes, before anything is written in it, without moving the page', () => {
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    // asked of the service (GET /try, which says { paused, error } and costs nothing) wherever the box makes reels
    // (and, with that, the things to try kept for the visitor's place, as the box offers only those: offerOnly)
    assert.match(notes, /if \(panel\.closest\('\[data-here\]'\)\?\.dataset\.here === 'on'\) \{\n\s+fetch\('\/try', \{ cache: 'no-store', headers: placeHeaders\(\) \}\)\.then\(\(res\) => \(res\.ok \? res\.json\(\) : null\)\)\n\s+\.then\(\(now\) => \{ if \(now\?\.paused && !busy\) offerReady\(now\.error \|\| PAUSED_SAYS, \{ paused: true, still: true, ready: now\.ready \}\); \}\)\n\s+\.catch\(/);
    // said as the page comes, it does not take the page down to the things to try, as an offer after a press does
    assert.match(notes, /settle\(\);\n\s+if \(still\) return; {3}\/\/ said as the page came/);
  });

  // flow round 1216f: back from a reel that could not be made (no credit), Mia's phone stopped part way through the line over
  // the box, cut in half under the bar, with "Free" right under the sorry and the reels that are ready pushed under the foot
  it('gives the reels that are ready the promises\' room while the box can make nothing, and shows them from the box\'s top', () => {
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    const offer = notes.slice(notes.indexOf('function offerReady('), notes.indexOf('function offerMore('));
    // nothing can be made from the box at all (no credit, the day's or the hour's reels all made), but a link that did not
    // work leaves words that still make one, so its promises stay
    assert.match(offer, /\{ paused: none = false, hour = false, busy: crowded = false, robot = false, still = false, open = false, ready = null \} = \{\}/);
    assert.match(offer, /panel\.toggleAttribute\('data-closed', !open\);\n\s+if \(!trying\) \{[\s\S]+offering = true;\n[^\n]*turned = ''[^\n]*\n\s+offerOnly\(ready\);/);
    assert.match(notes, /offerReady\(LINK_SAYS, \{ open: true \}\);/);
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.match(css, /\n\.mynotes\[data-closed\] > \.promises \{ display: none; \}/);
    // brought into sight with the box's top just under the bar, only where they are not in sight already: only as far as
    // they needed ('nearest') stopped the page anywhere, a line of words cut in two
    // (and the line that says why before either: 24 Dec 2026, under a photo on a small phone it was left past the foot of the screen)
    // so is what it says of a photo as it goes in: on a phone 320 wide none of it was on the screen, nor on one 390 wide that it was blurred
    assert.match(notes, /\n {8}list\.querySelector\('\.is-file'\)\?\.scrollIntoView\(\{ block: 'nearest' \}\);\n {8}sightOf\(\);/);
    assert.match(offer, /if \(trying\.hidden\) sightOf\(\);[^\n]*\n\s+else if \(long\) sightOf\('start'\);\n\s+else if \(trying\.getBoundingClientRect\(\)\.bottom > innerHeight\) panel\.scrollIntoView\(\{ block: 'start', behavior: calm\(\) \? 'auto' : 'smooth' \}\);/);
    assert.doesNotMatch(offer, /trying\.scrollIntoView/);
    assert.match(css, /\n\.mynotes, \.mynotes-says \{ scroll-margin-top: calc\(var\(--bar, 6rem - var\(--u\)\) \+ var\(--u\) - 6rem \+ 0\.75rem\); \}/);
    // where the bar goes up with the page (a phone on its side), as the parts of the page a link leads to have
    assert.match(css, /\n {2}section\[id\] \{ scroll-margin-top: 0; \}\n {2}\.mynotes, \.mynotes-says \{ scroll-margin-top: 0; \}/);
    assert.match(readFileSync(new URL('../site/css/house.css', import.meta.url), 'utf8'), /\n@media \(orientation: landscape\) and \(max-height: 500px\) \{ \.house-board \{ scroll-margin-top: 0; \} \}/, 'and the board in How it works, in its own file, as that one has the last word');
  });

  it('puts a link back in the home page\'s box as it was, saying nothing of it, when no reel could be made for anyone', () => {
    const s = storage();
    writeNotes(s, 'make', ['https://petalandstem.example/subscriptions', 'what do I tell customers']);
    sentFirst(s, 'r1', ['https://petalandstem.example/subscriptions', 'what do I tell customers']);
    assert.deepEqual(settleAsked(s, 'r1', false, { paused: true }), ['https://petalandstem.example/subscriptions', 'what do I tell customers']);
    assert.deepEqual(readNotes(s, 'make'), ['https://petalandstem.example/subscriptions', 'what do I tell customers']);
    assert.deepEqual(cameBack(s), [], 'the link was not at fault: the box says nothing of it, and keeps it');
    // settled already (the page loaded again), or made: nothing goes back
    assert.deepEqual(settleAsked(s, 'r1', false, { paused: true }), []);
    sentFirst(s, 'r2', ['tides']);
    assert.deepEqual(settleAsked(s, 'r2', true), []);
    // nor is it at fault where the voice failed, or anything else but the page itself (25 Dec 2026)
    sentFirst(s, 'r0', ['https://petalandstem.example/']);
    assert.deepEqual([settleAsked(s, 'r0', false, { fine: true }), cameBack(s), readNotes(s, 'make')[0]], [['https://petalandstem.example/'], [], 'https://petalandstem.example/']);
    // a page that would not open is said once, as before
    sentFirst(s, 'r3', ['https://petalandstem.example/']);
    assert.deepEqual(settleAsked(s, 'r3', false), ['https://petalandstem.example/']);
    assert.deepEqual(cameBack(s), ['https://petalandstem.example/']);
  });

  it('has Make it in the box from the start beside a reel still being made, as beside one made', () => {
    // out of sight until the last line was read, it left a box with no way to send what was in it: five strangers of five asked where it was (25 Dec 2026)
    assert.match(readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8'), /make\.disabled = busy;/);
    assert.doesNotMatch(readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8'), /\.mynotes-make \{[^}]*visibility/);
    const reel = (state) => sitePage('reel', 'https://reels.example', { values: { reelid: 'abc', reelstate: state, reeltitle: 'Tea', here: 'on' } });
    for (const state of ['writing', 'ready']) assert.match(reel(state), new RegExp(`<div class="wrap watch-in" id="watch" data-watch="abc" data-state="${state}"[^>]*>[\\s\\S]*<button class="btn btn-gold mynotes-make" id="mynotes-make" type="submit"`));
    assert.doesNotMatch(readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8'), /dataset\.state =(?!=)/);   // it is read, never set
    // the home page has no reel to wait for
    assert.doesNotMatch(sitePage('home', 'https://reels.example', { values: { here: 'on' } }), /id="watch"/);
  });

  it('copes with a browser that keeps nothing, or with what it kept being spoilt', () => {
    const refuses = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); }, removeItem: () => {} };
    assert.deepEqual(readNotes(refuses, 'a'), []);
    assert.equal(writeNotes(refuses, 'a', ['x']), false);
    assert.deepEqual(readNotes(null, 'a'), []);
    const s = storage();
    s.setItem('pixelreel-notes:a', '{oops');
    assert.deepEqual(readNotes(s, 'a'), []);
    s.setItem('pixelreel-notes:a', JSON.stringify({ at: Date.now(), words: ['ok', 7, '  ', ...Array(NOTES_MAX).fill('more')] }));
    assert.deepEqual(readNotes(s, 'a'), ['ok', ...Array(NOTES_MAX - 1).fill('more')]);
  });

  it('sends what is written beside a reel on one line, no longer than it may be there', () => {
    assert.equal(tidyNote('  why\n is it   red? '), 'why is it red?');
    assert.equal(tidyNote('x'.repeat(NOTE_MAX + 9)).length, NOTE_MAX);
    assert.equal(tidyNote(undefined), '');
    // in the box on the home page it may be a pasted transcript: its lines are kept, and it may be as long as a piece of writing
    assert.equal(tidyNote('  Monday:\r\n\r\n\r\n\r\nwe   agreed. ', { first: true }), 'Monday:\n\nwe agreed.');
    assert.equal(tidyNote('x'.repeat(TEXT_MAX + 9), { first: true }).length, TEXT_MAX);
  });

  it('shows a link as its site and its page, never its address in full', () => {
    // a long link "comes out all weird", over eight lines of letters and slashes
    assert.deepEqual(linkLook('https://www.gov.uk/government/publications/check-if-you-need-to-pay-tax-on-savings-interest/guidance-notes?utm_source=tiktok&utm_medium=paid&fbclid=IwAR3xyz123'),
      { site: 'gov.uk', page: 'check if you need to pay tax on savings interest' }, 'the part that says most, its tracking codes left out');
    assert.deepEqual(linkLook('https://www.theguardian.com/money/2024/dec/10/energy-price-cap-rise-january'), { site: 'theguardian.com', page: 'energy price cap rise january' });
    assert.deepEqual(linkLook('https://blog.example.com/2024/05/how-to-bake-bread.html#step-2'), { site: 'blog.example.com', page: 'how to bake bread' }, 'without the kind of file it is');
    assert.deepEqual(linkLook('https://en.wikipedia.org/wiki/Leap_year'), { site: 'en.wikipedia.org', page: 'Leap year' });
    assert.deepEqual(linkLook('https://example.com/caf%C3%A9-menu'), { site: 'example.com', page: 'café menu' }, 'its letters as they are meant');
    assert.deepEqual(linkLook('https://www.bbc.co.uk/news/articles/c4g0z1y2x3'), { site: 'bbc.co.uk', page: '' }, 'not an id, nor what kind of page it is');
    assert.deepEqual(linkLook('www.example.com'), { site: 'example.com', page: '' });
    assert.deepEqual(linkLook('https://'), { site: 'https://', page: '' }, 'and what is no address as it came');
    assert.equal(linkName('https://en.wikipedia.org/wiki/leap_year'), 'Leap year, on en.wikipedia.org');
    assert.equal(linkName('https://www.example.com/'), 'example.com');
  });

  it('takes a link alone, or copied with its headline, as a link, but never a video\'s', () => {
    assert.equal(loneLink(' https://www.gov.uk/tax-codes '), 'https://www.gov.uk/tax-codes');
    assert.equal(loneLink('Council Tax: how it works\nhttps://www.gov.uk/council-tax'), 'https://www.gov.uk/council-tax');
    assert.equal(loneLink('why is https://example.com slow?'), null, 'words with a link in them are words');
    assert.equal(loneLink('https://youtu.be/abc'), null, 'a video stays in the line, where it is said to be one');
    for (const refused of ['https://www.bbc.co.uk/news/1', 'https://vimeo.com/1', 'https://example.com/report.pdf', 'The news\nhttps://www.bbc.co.uk/news/1']) {
      assert.equal(loneLink(refused), null, `${refused}: in the line, where it is said why it cannot be read`);
      assert.match(cannotRead(refused), /does not let Pixel Reel read it|cannot watch a video|link to a PDF/, refused);
    }
    assert.equal(cannotRead('what does the bbc say about https://www.bbc.co.uk/news/1'), null, 'words with a link in them are words, and never read');
    assert.equal(cannotRead('https://www.gov.uk/tax-codes'), null);
    assert.equal(loneLink(''), null);
    assert.equal(loneLink(undefined), null);
  });

  it('takes a link put whole into an empty line without a paste (a keyboard\'s clipboard key) as a link, as a pasted one', () => {
    const long = 'https://www.gov.uk/guidance/check-if-youre-eligible-for-making-tax-digital-for-income-tax?utm_source=newsletter&utm_medium=email';
    const lone = linkCameIn('', long);
    assert.equal(lone, long, 'the link line');
    assert.deepEqual(notesOf({ link: lone, words: '' }), [long], 'and an empty text line');
    assert.equal(linkCameIn(' \n', `Making Tax Digital\n${long}`), long, 'copied with its headline too');
    assert.equal(linkCameIn('https://www.gov.u', 'https://www.gov.uk'), null, 'typed a letter at a time, it stays words');
    assert.equal(linkCameIn('about ', `about ${long}`), null, 'put after words, it is words');
    assert.equal(linkCameIn('', long, { held: true }), null, 'a link already held keeps the line for words');
    assert.equal(linkCameIn('', 'https://youtu.be/abc'), null, 'a video stays in the line');
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(notes, /addEventListener\('beforeinput', \(e\) => \{\n {4}wasIn = box\.value;/, 'what the line held is taken before each change, where the browser says');
    assert.match(notes, /const lone = linkCameIn\(wasIn, box\.value, \{ held: Boolean\(link\) \}\);\s*if \(lone\) \{[^}]*box\.value = '';[^}]*put\(all\);\s*\}\s*wasIn = box\.value;\s*\}\);\s*box\.addEventListener\('input', \(\) => \{\n {4}typedIn\(\);/, 'and every input shows such a link as the link line, before the line is measured, and takes what the line holds after it');
  });

  it('keeps a link first and the words after it, and puts them back where they were', () => {
    assert.deepEqual(notesOf({ link: 'https://example.com/a', words: '  and what  it means ' }), ['https://example.com/a', 'and what it means']);
    assert.deepEqual(notesOf({ words: 'tea' }), ['tea']);
    assert.deepEqual(notesOf({ link: 'https://example.com/a', words: ' ' }), ['https://example.com/a']);
    assert.deepEqual(notesOf(), []);
    assert.deepEqual(notesOf({ words: 'Monday:\n\nwe agreed' }, { first: true }), ['Monday:\n\nwe agreed'], 'on the home page with its lines');
    assert.deepEqual(keptAs(['https://example.com/a', 'and what it means']), { link: 'https://example.com/a', words: 'and what it means' });
    assert.deepEqual(keptAs(['why red?']), { link: null, words: 'why red?' });
    assert.deepEqual(keptAs([]), { link: null, words: '' });
    // several notes kept by the box it took the place of (My notes) come back as the words in the line
    assert.deepEqual(keptAs(['why red?', 'and Mars']), { link: null, words: 'why red? and Mars' });
    assert.deepEqual(keptAs(['why red?', 'and Mars'], { first: true }), { link: null, words: 'why red?\nand Mars' });
    assert.deepEqual(keptAs(['https://youtu.be/abc']), { link: null, words: 'https://youtu.be/abc' }, 'a video\'s link in the line, to be said');
  });

  it('says under a photo or a PDF what happens to it, as the privacy page does', () => {
    // at the moment someone wary hands over a letter with their account on it (round P10 on a phone, Lee)
    assert.deepEqual(FILE_SAYS, ['An AI reads it to write your reel.', 'Pixel Reel does not keep it.']);
    // as the page is sent where the service makes reels, and where another writer may have the file (writersSaid): "an AI" is true of both
    const privacy = (other) => sitePage('privacy', 'https://pixelreel.pro', { values: { here: 'on' }, other }).replace(/\s+/g, ' ');
    for (const other of [null, 'meta/muse-ember-1.1']) {
      assert.match(privacy(other), /runs Claude, the AI that writes and checks reels\./);
      assert.match(privacy(other), /A photo, a PDF, a Word file, a recording of you speaking and a page you link to are never kept\./);
    }
    // under its name, each sentence whole, and read before its X
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(notes, /const \[reads, keeps\] = clipped\.photos > 1 && kind === 'picture' \? FILES_SAY : FILE_SAYS;\n {4}told\.append\(el\('span', 'whole', reads\), ' ', el\('span', 'whole', keeps\)\);/);
    assert.deepEqual(FILES_SAY, ['An AI reads them for your reel.', 'Pixel Reel does not keep them.'], 'of several photos');
    assert.match(notes, /item\.append\(clipped\.thumb \?\? paper\.content\.firstElementChild\.cloneNode\(true\), words, told, \.\.\.\(fileKindOf\(clipped\.type\) === 'picture' \? \[penKey\(rubOut, clipped\.black\)\] : \[\]\), remove\);/, 'and on a photo, or a PDF drawn as one, the black pen');
    // where the things to try were, which give way to it, so nothing over it moves; the whole width of its box, under its name
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.match(css, /\n\.mynotes-note\.is-file > \.mynotes-file-says \{ grid-row: 2; grid-column: 1 \/ -1;[^}]*white-space: normal;[^}]*text-wrap: balance; color: var\(--box-soft\); \}/);   // mist at night, the ink's soft one on the morning
    assert.match(css, /@container \(max-width: 16rem\) \{[^}]*\}\n {2}\.mynotes-note\.is-file > p \{ grid-row: 2; grid-column: 1 \/ -1; \}\n {2}\.mynotes-note\.is-file > \.mynotes-file-says \{ grid-row: 3; \}/);
  });

  it('says so when a second document takes the place of the first', () => {
    // overnight round 5, someone who makes a reel of every letter and bill: a letter's second page, photographed after its
    // first, left the list saying Photo as before, and the reel was made from the second page alone, without a word
    assert.equal(ONE_FILE_SAYS, 'One document for a reel, or up to 4 photos. This one took the place of the first.');
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(notes, /const second = Boolean\(clipped\) && photos < 2;\n(?: {6}\/\/[^\n]*\n)* {6}const shut = [^\n]*\n {6}const told = blurred\.length \? [^\n]* : left\.length \? leftOutSays\(left\) : second \? ONE_FILE_SAYS : '';\n {6}const given = \{ file: held\.file,/, 'whether one was already there, asked before it is replaced');
    assert.match(notes, /\n {6}draw\(\);\n(?: {6}\/\/[^\n]*\n)* {6}if \(!taken\) \{\n {8}const now = \[told \|\| addedSays\(/, 'said once the new one is in the list');
    assert.match(notes, /async function clip\(file, \{ andMake = false, more = \[\], left = \[\], words = '', over = null \} = \{\}\) \{[^\n]*\n {4}says\.textContent = '';/, 'and gone with the next one given');
  });

  it('can make a reel from a link, from a photo or a PDF alone, or from words in the line', () => {
    assert.ok(!canMake());
    assert.ok(!canMake({ link: false, clipped: false, words: false }));
    assert.ok(canMake({ link: true }));
    assert.ok(canMake({ clipped: true }));
    assert.ok(canMake({ words: true }));
  });

  it('says the line is for a question about it beside a reel, and on the home page once a link, a photo or a PDF is given', () => {
    assert.equal(ABOUT_HINT, 'A question about it');
    const hint = (page) => /<textarea class="mynotes-box"[^>]* placeholder="([^"]+)"/.exec(page)[1];
    assert.equal(hint(sitePage('home', 'https://reels.example')), 'A question, a letter, a link');
    assert.equal(hint(sitePage('reel', 'https://reels.example', { values: { reelid: 'abcdefghijklmnopqrstuv', reeltitle: 'Tea' }, title: 'Tea - Pixel Reel', path: '/r/abcdefghijklmnopqrstuv' })), ABOUT_HINT);
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(notes, /let hint = box\.placeholder;[^\n]*\n(?: {2}\/\/[^\n]*\n)* {2}const hintNow = \(\) => \(listening && !finishing \? LISTENING_HINT : link \|\| clipped \? ABOUT_HINT : hint\);\n(?: {2}let [^\n]*\n)? {2}function draw\(\) \{\n(?:[^\n]*\n){1,2} {4}box\.placeholder = hintNow\(\);/);
  });

  it('sends the notes for the next reel after this one, or for a first, with the photo or PDF clipped to them', () => {
    assert.deepEqual(noteRequest('abc', ['why red?']), { next: 'abc', notes: ['why red?'] });
    assert.deepEqual(noteRequest('abc', ['why red?'], { data: 'JVBERi0=' }), { next: 'abc', notes: ['why red?'], file: { data: 'JVBERi0=' } });
    assert.deepEqual(noteRequest('abc', [], { data: 'JVBERi0=' }), { next: 'abc', notes: [], file: { data: 'JVBERi0=' } }, 'a photo alone is enough');
    // a first reel, from the home page: read by whoever was chosen on this device, in the language chosen last
    const s = storage();
    assert.deepEqual(noteRequest('make', ['tea'], { first: true, storage: s }), { notes: ['tea'] });
    s.setItem('pixelreel-language', 'french');
    assert.deepEqual(noteRequest('make', ['le thé'], { first: true, storage: s, data: '/9j/' }), { notes: ['le thé'], file: { data: '/9j/' }, language: 'french' });
    s.setItem('pixelreel-language', 'english');
    assert.deepEqual(noteRequest('make', ['tea'], { first: true, storage: s }), { notes: ['tea'] });
    assert.deepEqual(noteRequest('make', ['tea'], { first: true }), { notes: ['tea'] }, 'with nowhere to keep a choice');
  });

  it('sends no drawing with the notes, and keeps none on the device: every reel is drawn the one way', () => {
    // Drawing: Low, Medium, High, under the box beside a reel, is gone (16 Dec 2026; DRAW in service/drawer.mjs)
    assert.deepEqual(noteRequest('abc', ['why red?'], { effort: 'low' }), { next: 'abc', notes: ['why red?'] });
    assert.deepEqual(noteRequest('make', ['tea'], { first: true, storage: storage(), effort: 'high' }), { notes: ['tea'] });
    const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
    for (const path of ['../site/js/notes.js', '../site/js/boot.js', '../site/js/watch.js', '../site/js/given.js']) {
      assert.doesNotMatch(read(path), /effort|EFFORT|pixelreel-draw|dataset\.draw|mynotes-draw/, path);
    }
    assert.match(read('../site/js/notes.js'), /: noteRequest\(id, notes, \{ first, storage, data \}\);\n[\s\S]{0,1500}?\n\s+const \{ res, answer \} = await throughDoor\(\(headers, \{ signal, moved \}\) => send\(\{ method: 'POST', headers: \{ 'content-type': 'application\/json', \.\.\.placeHeaders\(\), \.\.\.owned, \.\.\.headers \}, body, signal \}, moved\), \{ check, kept: Boolean\(picked\(\)\), asked, away, wanted, still: /);
  });

  it('brings the reel\'s key with a question about it, so that its writer may be told what was typed for it, and none with a first reel', () => {
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(notes, /\n {6}const owned = asked\.next \? keyHeaders\(asked\.next\) : \{\};/, 'of the reel it follows, which on the home page is not the box\'s own');
  });

  it('hears what is said through the browser\'s own speech recognition, but not in Brave, where it never works', () => {
    function Speech() {}
    assert.equal(speechHere({ webkitSpeechRecognition: Speech, navigator: {} }), Speech);
    assert.equal(speechHere({ SpeechRecognition: Speech, navigator: {} }), Speech);
    assert.equal(speechHere({ webkitSpeechRecognition: Speech, navigator: { brave: {} } }), null);
    assert.equal(speechHere({ SpeechRecognition: Speech, navigator: { userAgent: 'Mozilla/5.0 (X11; Linux x86_64; rv:162.0) Gecko/20100101 Firefox/162.0' } }), null, 'Firefox\'s own must be downloaded first, and says nothing till it is');
    assert.equal(speechHere({ webkitSpeechRecognition: Speech, navigator: { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36' } }), Speech);
    assert.equal(speechHere({ navigator: {} }), null);
  });

  it('finds everything it looks for on a reel\'s page and the home page', () => {
    const page = sitePage('reel', 'https://reels.example', { values: { reelid: 'abcdefghijklmnopqrstuv', reeltitle: 'Tea' } });
    const make = sitePage('home', 'https://reels.example');
    const lookedIn = (script) => [...readFileSync(new URL(`../site/js/${script}`, import.meta.url), 'utf8').matchAll(/getElementById\('([a-z-]+)'\)/g)].map(([, id]) => id);
    // the place for the robot check is there only where the front door is on (door.mjs)
    const door = ['mynotes-check', 'account'], on = { sitekey: '1x00000000000000000000AA', ways: ['google'], signUp: true };
    const doorPage = sitePage('reel', 'https://reels.example', { door: on, values: { here: 'on', reelid: 'abcdefghijklmnopqrstuv', reeltitle: 'Tea' } });
    const doorMake = sitePage('home', 'https://reels.example', { door: on, values: { here: 'on' } });
    for (const id of lookedIn('watch.js')) assert.ok((door.includes(id) ? doorPage : page).includes(` id="${id}"`), `watch.js: the page has nothing called ${id}`);
    // the panel is the same on both pages (notesHtml in service/site.mjs); only the way to Claude, and the things to try while it is empty (and their arrow round), are the home page's own
    const own = ['make-elsewhere', 'mynotes-try', 'mynotes-try-title', 'mynotes-turn', 'mynotes-try-says', 'mynotes-more', 'mynotes-more-on', 'mynotes-big', 'mynotes-hint'];   // and Ask more about, as beside a reel it asks more already, and the big words in its line
    // what a reel was asked is beside it only while it is made (waitSide)
    const making = sitePage('reel', 'https://reels.example', { values: { here: 'on', reelid: 'abcdefghijklmnopqrstuv', reeltitle: 'Tea', reelstate: 'writing' } });
    for (const id of lookedIn('notes.js')) {
      if (id === 'mynotes-wait') { assert.ok(making.includes(` id="${id}"`) && !page.includes(` id="${id}"`) && !make.includes(` id="${id}"`), 'only while a reel is made'); continue; }
      if (id === 'watch') { assert.ok(page.includes(' id="watch"') && !make.includes(' id="watch"'), 'the reel it is beside'); continue; }
      assert.ok((door.includes(id) ? doorMake : make).includes(` id="${id}"`), `notes.js: the home page has nothing called ${id}`);
      if (!own.includes(id)) assert.ok((door.includes(id) ? doorPage : page).includes(` id="${id}"`), `notes.js: a reel's page has nothing called ${id}`);
      if (door.includes(id)) assert.ok(!make.includes(` id="${id}"`) && !page.includes(` id="${id}"`), `${id} only where the front door is on`);
    }
    assert.match(page, /<aside class="mynotes" id="mynotes" aria-labelledby="mynotes-title" hidden>/, 'hidden until the script wakes it');
    assert.match(page, new RegExp(`maxlength="${NOTE_MAX}"`));
  });
});

describe('the things to try on the home page that a reel has been made of', () => {
  const offered = ['Why do cats knead blankets?', 'How does a plane stay up?', 'Why is the sea salty?'];
  const store = (kept) => { const items = new Map(kept === undefined ? [] : [['pixelreel-tried', kept]]); return { items, getItem: (k) => items.get(k) ?? null, setItem: (k, v) => items.set(k, String(v)) }; };
  const tried = (storage) => JSON.parse(storage.items.get('pixelreel-tried') ?? 'null');

  it('are kept, oldest first, and only the site\'s own words: nothing a visitor wrote', () => {
    const storage = store();
    rememberTried(storage, ['How does a plane stay up?', 'my own question about my landlord'], offered);
    assert.deepEqual(tried(storage), ['How does a plane stay up?']);
    rememberTried(storage, ['Why do cats knead blankets?'], offered);
    rememberTried(storage, ['How does a plane stay up?'], offered);
    assert.deepEqual(tried(storage), ['Why do cats knead blankets?', 'How does a plane stay up?'], 'made again, it is the newest');
  });

  it('keep nothing when none of them was made, drop what is no longer offered, and mend what is not a list', () => {
    const none = store();
    rememberTried(none, ['my own question'], offered);
    assert.equal(none.items.size, 0);
    const old = store(JSON.stringify(['Why is a thing no longer offered?', 'Why is the sea salty?', 7]));
    rememberTried(old, ['How does a plane stay up?'], offered);
    assert.deepEqual(tried(old), ['Why is the sea salty?', 'How does a plane stay up?']);
    for (const broken of ['not json', '{"a":1}']) {
      const storage = store(broken);
      rememberTried(storage, ['Why is the sea salty?'], offered);
      assert.deepEqual(tried(storage), ['Why is the sea salty?'], broken);
    }
    assert.doesNotThrow(() => rememberTried(null, ['Why is the sea salty?'], offered), 'and a browser that keeps nothing just offers the same next time');
  });

  it('are noted once a reel is begun from them, on the home page', () => {
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(notes, /rememberMine\(mineStorage\(\), answer\);\n\s+if \(trying\) rememberTried\(storage, notes, \[\.\.\.trying\.querySelectorAll\('button\[data-try-note]'\)\]\.map\(asks\)\);/);
  });
});

describe('the arrow round beside Try one', () => {
  const eight = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  /** Presses it `times` over with `seen` of the list on the screen, as site.css shows the first ones; gives back what each press showed. */
  const press = (seen, times) => {
    let order = eight;
    const showed = [order.slice(0, seen).join('')];
    for (let i = 0; i < times; i++) {
      order = othersFirst(order, order.slice(0, seen));
      showed.push(order.slice(0, seen).join(''));
    }
    return { showed, order };
  };

  it('shows the next four on a wider screen, and the first four again after them, never the same four twice in a row', () => {
    assert.deepEqual(press(4, 3).showed, ['abcd', 'efgh', 'abcd', 'efgh']);
  });

  it('goes on at the next visit from where it was left: those it has put away are kept, oldest first, and boot.js puts them last', () => {
    const items = new Map(), storage = { getItem: (k) => items.get(k) ?? null, setItem: (k, v) => items.set(k, v) };
    const passed = () => JSON.parse(items.get('pixelreel-passed'));
    rememberPassed(storage, ['a', 'b'], eight);
    rememberPassed(storage, ['c', 'd', 'never offered'], eight);
    assert.deepEqual(passed(), ['a', 'b', 'c', 'd']);
    rememberPassed(storage, ['a', 'b'], eight);
    assert.deepEqual(passed(), ['c', 'd', 'a', 'b'], 'come round again, they are the newest');
    assert.equal(items.has('pixelreel-tried'), false, 'apart from those a reel was made of');
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(notes, /rememberPassed\(storage, wordsIn\(shown\(\)\), wordsIn\(items\)\);[^\n]*\n\s+list\.append\(\.\.\.othersFirst\(items, shown\(\)\)\);/, 'before they give way to the next');
  });

  it('goes through all eight two at a time on a phone', () => {
    const { showed, order } = press(2, 4);
    assert.deepEqual(showed, ['ab', 'cd', 'ef', 'gh', 'ab']);
    assert.deepEqual(order, eight, 'and keeps every one of them');
  });

  it('keeps the order of those it puts last, and moves nothing when every one is on the screen', () => {
    assert.deepEqual(othersFirst(['g', 'a', 'h', 'b', 'c'], ['g', 'h']), ['a', 'b', 'c', 'g', 'h']);
    assert.deepEqual(othersFirst(['a', 'b'], ['a', 'b']), ['a', 'b']);
  });
});

describe('words pasted into the line that do not fit', () => {
  it('says only the start went in, and on a reel where the whole of it can go', () => {
    assert.equal(cutShort(), `Here it can be ${NOTE_MAX} letters, so only the start of that went in. To make a reel of all of it, paste it in the box on the home page.`);
    assert.equal(cutShort(true), 'That is more than 60,000 letters, so only the start of it went in.');
    // said only while what it is said of is there: it stood under a short question typed in its place
    for (const first of [true, false]) {
      const most = first ? 60_000 : NOTE_MAX, said = cutShort(first);
      assert.ok(!outdated(said, { words: 'x'.repeat(most), link: null, first }) && !outdated(said, { words: 'x'.repeat(most - 9), link: null, first }), 'a word or two taken out, it is still only the start');
      assert.ok(outdated(said, { words: '', link: null, first }) && outdated(said, { words: 'Why is the sea salty?', link: null, first }));
    }
    assert.ok(outdated('Link removed.', { words: '', link: 'https://shopa.example/rota' }) && !outdated('Link removed.', { words: 'Is it mine?', link: null }));
    assert.ok(!outdated('Photo added. More pages? Add them too.', { words: '', link: 'https://shopa.example/rota' }), 'and nothing else that is said');
  });
});

describe('the button that makes the reel, above a phone\'s keyboard', () => {
  // overnight round 8, a teenager in a hurry on a phone: the keyboard lay over the button that makes the reel; a chat
  // keeps its send key above the keyboard
  const phone = { viewTop: 0, viewHeight: 367, head: 64 };   // 667 tall, 300 of it keyboard
  it('says how far the page goes up to show it, and no further', () => {
    assert.equal(clearOfKeyboard({ ...phone, boxTop: 322, makeBottom: 498 }), 139, 'its foot, and a little air, above the keyboard');
    assert.equal(clearOfKeyboard({ ...phone, boxTop: 176, makeBottom: 352 }), 0, 'in sight already: nothing moves');
    assert.equal(clearOfKeyboard({ ...phone, boxTop: 176, makeBottom: 359 }), 0, 'touching the air above the keyboard is in sight');
    assert.equal(clearOfKeyboard({ ...phone, boxTop: 176, makeBottom: 360 }), 1);
  });
  it('never sends the line being written in under the top bar', () => {
    assert.equal(clearOfKeyboard({ ...phone, boxTop: 120, makeBottom: 700 }), 48, 'as far as the line allows, with the same air under the bar');
    assert.equal(clearOfKeyboard({ ...phone, boxTop: 70, makeBottom: 700 }), 0, 'the line is at the bar already');
    assert.equal(clearOfKeyboard({ ...phone, head: 0, viewTop: 40, boxTop: 300, makeBottom: 500 }), 101, 'a view the browser has moved down the page counts from where it is');
    assert.equal(clearOfKeyboard(), 0);
  });
  it('is asked for only while the line has the keyboard: when a phone\'s keyboard comes, and when the line grows, on a computer too', () => {
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.ok(KEYBOARD_LEAST >= 100 && KEYBOARD_LEAST <= 200, 'more than a browser\'s own bar, less than any keyboard');
    assert.match(notes, /if \(!view \|\| document\.activeElement !== box\) return;/);
    assert.match(notes, /if \(!grew && view\.height > innerHeight - KEYBOARD_LEAST\) return;/, 'the view growing smaller moves the page only for a keyboard');
    assert.match(notes, /if \(getComputedStyle\(make\)\.visibility === 'hidden'\) return;/, 'not for a button kept out of sight');
    assert.match(notes, /if \(by\) scrollBy\(\{ top: by, behavior: calm\(\) \? 'auto' : 'smooth' \}\);/, 'at once where less motion is asked for');
    assert.match(notes, /view\?\.addEventListener\('resize', \(\) => makeInSight\(\)\);/);
    assert.match(notes, /const grown = \(\) => \{ if \(box\.offsetHeight > tall\) makeInSight\(\{ grew: true \}\); tall = box\.offsetHeight; \};/);
    assert.match(notes, /box\.addEventListener\('input', grown\);/);
    assert.ok(notes.indexOf('    grow();\n    if (box.selectionEnd') < notes.indexOf("box.addEventListener('input', grown);"), 'asked after the line has grown');
    // a paragraph pasted anywhere on the page (Ctrl and V on a laptop) is put in the line by the page, with no input to hear
    const put = notes.slice(notes.indexOf('  function put('), notes.indexOf('  // A phone\'s keyboard lies over'));
    assert.ok(put.indexOf('grow();') < put.indexOf('grown();'), 'put in by the page, the line is measured, then the button kept in sight');
  });
  it('stands who to ring on the keyboard\'s edge while a danger is typed, as far as its number', () => {
    // two phones with their own keyboards, 24 Dec 2026: "my kitchen is on fire" was told nothing that showed on the smaller, as the button ended at 293 and the card began at 340 with 257 to see
    const small = { top: 340, foot: 257, line: 72 }, big = { top: 370, foot: 471, line: 72 };
    assert.equal(peekOf([102.4], 185), 111, 'three lines that end in "call 999", and a little air');
    assert.equal(riseOf({ ...small, peek: 111 }), 194, 'its number is whole above the keyboard');
    assert.equal(340 - 194 + 111, 257);
    assert.equal(riseOf({ ...big, peek: 111 }), 10, 'only as far as it must on a bigger one');
    assert.equal(riseOf({ ...big, top: 340, peek: 111 }), 0, 'and not at all where it shows already');
    assert.equal(peekOf([44, 96], 185), 104, 'Childline too, under "In danger now? Call 999"');
    assert.equal(peekOf([49, 120], 185), 128, 'on the smaller phone too');
    assert.equal(peekOf([44, 140], 185), 52, 'but not so that nothing is left of what they are writing');
    assert.equal(riseOf({ top: 300, foot: 130, peek: 80, line: 72 }), 250, 'on its side, with room for little else, the number still shows');
    assert.equal(riseOf({ top: 900, foot: 257, peek: 111, line: 700 }), 0, 'never over anything but the box it answers: a box further down the page keeps it');
    assert.equal(riseOf({ ...small, peek: peekOf([], 185) }), 0, 'nobody to ring');
    assert.equal(riseOf(), 0);
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(notes, /if \(told !== before\) \{ raise\(\); if \(told\) makeInSight\(\{ grew: true \}\); \}/, 'as soon as it is said, and not again with each letter');
    assert.match(notes, /if \(!urgent \|\| Date\.now\(\) < heldUntil\) return;/, 'a press on it holds it still');
    // the keyboard put away first, 999 has gone home and the gold button is under the finger: their reel was made (24 Dec 2026, a real phone)
    assert.equal(standsOver({ top: 146, bottom: 400 }, { top: 208, bottom: 256 }), true);
    assert.equal(standsOver({ top: 342, bottom: 777 }, { top: 271, bottom: 326 }), false, 'on a bigger phone it stands under the button, which goes on working');
    assert.match(notes, /if \(e\.detail && Date\.now\(\) - leftKey < JUST_LEFT_MS\)/, 'a finger\'s press, never Enter\'s');
  });
  it('keeps the button in sight on a computer when a pasted paragraph grows the line past the foot of the screen', () => {
    // flow round of 16 Dec 2026, Aisha: a shop's paragraph pasted in at 1366 by 650 left Make it at 643 to 687
    const laptop = { viewTop: 0, viewHeight: 650, head: 72 };
    assert.equal(clearOfKeyboard({ ...laptop, boxTop: 411, makeBottom: 687 }), 45, 'its foot, and a little air, above the foot of the screen');
    assert.equal(clearOfKeyboard({ ...laptop, boxTop: 404, makeBottom: 600 }), 0, 'in sight already, as at 1280 by 800: nothing moves');
  });
});

describe('typing and pasting anywhere on the page', () => {
  // overnight round 1, a first visit on a laptop: the page opens with the keyboard nowhere, and a question typed
  // straight away, or a copied link pasted, went nowhere without a word
  it('takes a letter, a figure or a mark as the start of what is written, and leaves the browser its own keys', () => {
    for (const key of ['w', 'W', '7', '?', 'é', '😀']) assert.equal(startsNote({ key }), true, key);
    for (const key of [' ', 'Enter', 'Tab', 'Escape', 'ArrowDown', 'F5', 'Backspace', 'Shift', '']) assert.equal(startsNote({ key }), false, key);
    assert.equal(startsNote({ key: 'v', ctrlKey: true }), false, 'Ctrl and V is a paste');
    assert.equal(startsNote({ key: 'l', metaKey: true }), false);
    assert.equal(startsNote({ key: 'd', altKey: true }), false);
    assert.equal(startsNote({ key: 'a', isComposing: true }), false, 'a letter still being put together');
    assert.equal(startsNote(), false);
  });

  // overnight round 7, someone who explains everything: a question typed, then a reach for the mouse to press the button,
  // dozens of times a day. In every chat box Enter sends what is written: in the box it makes the reel ("type a topic
  // and hit enter"), and anywhere else on the page Ctrl and Enter does, as Enter alone is the browser's
  it('takes Enter in the box as Make it, and Ctrl and Enter, or a Mac\'s Command and Enter, anywhere on the page', () => {
    assert.equal(makesReel({ key: 'Enter' }, { inBox: true }), true);
    assert.equal(makesReel({ key: 'Enter', ctrlKey: true }, { inBox: true }), true);
    assert.equal(makesReel({ key: 'Enter', shiftKey: true }, { inBox: true }), false, 'a new line');
    assert.equal(makesReel({ key: 'Enter', altKey: true }, { inBox: true }), false);
    assert.equal(makesReel({ key: 'Enter', isComposing: true }, { inBox: true }), false, 'a letter still being put together');
    assert.equal(makesReel({ key: 'Enter', repeat: true }, { inBox: true }), false, 'a key held down asks once');
    assert.equal(makesReel({ key: 'Enter', ctrlKey: true }), true);
    assert.equal(makesReel({ key: 'Enter', metaKey: true }), true);
    assert.equal(makesReel({ key: 'Enter' }), false, 'Enter alone elsewhere presses what has the keyboard');
    assert.equal(makesReel({ key: 'Enter', ctrlKey: true, shiftKey: true }), false);
    assert.equal(makesReel({ key: 'Enter', ctrlKey: true, altKey: true }), false);
    assert.equal(makesReel({ key: 'm', ctrlKey: true }), false);
    assert.equal(makesReel(), false);
  });

  // usability test N1, 12 Dec 2026, Maureen: "A letter from my energy company says:" and Enter, for a new line as in an email
  it('takes Enter after a colon or a comma as a new line, as what is written is not finished, and Ctrl and Enter still as Make it', () => {
    assert.equal(goesOn({ key: 'Enter' }, 'A letter from my energy company says:'), true);
    assert.equal(goesOn({ key: 'Enter' }, 'Dear Maureen,'), true);
    assert.equal(goesOn({ key: 'Enter' }, 'It says: '), true, 'a space after it');
    assert.equal(goesOn({ key: 'Enter' }, 'It says:\n'), true, 'a blank line after it, as before a letter pasted in');
    assert.equal(goesOn({ key: 'Enter' }, 'why is the sky blue?'), false, 'finished: Enter makes the reel');
    assert.equal(goesOn({ key: 'Enter' }, 'it says: pay by Friday'), false);
    assert.equal(goesOn({ key: 'Enter' }, ''), false);
    assert.equal(goesOn({ key: 'Enter', ctrlKey: true }, 'It says:'), false, 'Ctrl and Enter makes it whatever is written');
    assert.equal(goesOn({ key: 'Enter', metaKey: true }, 'It says:'), false);
  });

  it('presses Make it for it, from the line or the page, so what is in the box goes', () => {
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(notes, /box\.addEventListener\('keydown', \(e\) => \{\n {4}if \(e\.key !== 'Enter' \|\| e\.shiftKey \|\| e\.altKey \|\| e\.isComposing\) return;\n {4}if \(goesOn\(e, box\.value\.slice\(0, box\.selectionStart\)\)\) return;.*\n {4}e\.preventDefault\(\);\n {4}if \(!makesReel\(e, \{ inBox: true \}\)\) return;.*\n {4}pressWithKeys\(\);/, 'Enter starts a new line in the box only after a colon or a comma');
    assert.match(notes, /if \(e\.defaultPrevented \|\| !makesReel\(e\) \|\| !usable\(\) \|\| make\.disabled \|\| !followable \|\| takesKeys\(e\.target\)\) return;\n {4}e\.preventDefault\(\);\n {4}pressWithKeys\(\);/, 'the button itself is pressed');
    const site = readFileSync(new URL('../service/site.mjs', import.meta.url), 'utf8');
    assert.match(site, /id="mynotes-make" type="submit" disabled>/, 'and a screen reader reads out its name alone, not three ways to press it each time (24 Dec 2026)');
    assert.match(site, /enterkeyhint="send"/, 'and a phone\'s keyboard calls its Enter key send');
  });

  it('leaves alone whatever takes the keyboard itself: somewhere to write, a player, a panel over the page', () => {
    const inside = (found) => ({ closest: (selector) => { assert.match(selector, /textarea.*\.reel.*dialog/); return found ? {} : null; } });
    assert.equal(takesKeys(inside(true)), true);
    assert.equal(takesKeys(inside(false)), false, 'the page itself, a button, a link');
    assert.equal(takesKeys(null), false);
    assert.equal(takesKeys({}), false, 'the page as a whole, which has no closest');
  });

  it('writes what was pasted where the caret is, in place of what was chosen, as far as the line holds', () => {
    assert.deepEqual(writtenIn('', 'https://www.gov.uk/tax-codes'), { value: 'https://www.gov.uk/tax-codes', caret: 28, cut: false });
    assert.deepEqual(writtenIn('why is  blue', 'the sky', { start: 7, end: 7 }), { value: 'why is the sky blue', caret: 14, cut: false });
    assert.deepEqual(writtenIn('why is it blue', 'the sky', { start: 7, end: 9 }), { value: 'why is the sky blue', caret: 14, cut: false });
    assert.deepEqual(writtenIn('abc', 'defgh', { most: 5 }), { value: 'abcde', caret: 5, cut: true }, 'only what fits, and it says so');
    assert.deepEqual(writtenIn('abcde', 'f', { most: 5 }), { value: 'abcde', caret: 5, cut: true });
    assert.deepEqual(writtenIn('abcde', 'xy', { start: 0, end: 5, most: 5 }), { value: 'xy', caret: 2, cut: false }, 'what is chosen makes room');
    assert.equal(writtenIn('', 'x'.repeat(NOTE_MAX + 1)).value.length, NOTE_MAX);
  });

  it('is wired to the whole page, typing on the home page only', () => {
    const js = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(js, /if \(panel\.hasAttribute\('data-first'\)\) \{\s+document\.addEventListener\('keydown'/, 'the home page\'s box, not a first reel\'s beside a reel someone was sent');
    assert.match(js, /document\.addEventListener\('paste'/);
  });
});

describe('the line to write in, as it fills', () => {
  // round 113, Maureen: it grew to 240 pixels, six lines and a part in the biggest letters, and her question of seven sat
  // scrolled the part, its first line cut by the box's top edge
  const usual = { lineHeight: '26.1px', paddingTop: '0px', paddingBottom: '4px', borderTopWidth: '8px', borderBottomWidth: '4px' };
  const biggest = { lineHeight: '33.93px', paddingTop: '0px', paddingBottom: '5.2px', borderTopWidth: '11px', borderBottomWidth: '6px' };
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

  it('is as tall as its words and its border, up to its most, so nothing in it scrolls', () => {
    near(grownTo(135, usual), 135 + 12, 'five lines, rounded up a part of a pixel');
    near(grownTo(134, usual), 5 * 26.1 + 4 + 12, 'and rounded down');
    near(grownTo(243, biggest), 243 + 17, 'Maureen\'s question in OpenDyslexic, its last line reaching 3 pixels under it, into its padding');
    near(grownTo(250, biggest), 250 + 17, 'or, in letters that reach further, past it');
  });

  it('grown to its most is whole lines, with what the last one reaches under it, so at its end it shows them whole', () => {
    assert.equal(MOST_LINES, 8);
    near(grownTo(630, usual), 8 * 26.1 + 4 + 12, 'twenty-four lines, rounded down a part of a pixel');
    const tall = 36 * 33.93 + 5.2, shown = grownTo(tall, biggest) - 17;
    near(shown, 8 * 33.93 + 5.2);
    near((tall - shown) / 33.93, 28, 'scrolled to its end, a whole number of lines above it');
  });

  it('is as tall as it comes where it cannot be told the height of a line', () => {
    assert.equal(grownTo(90, { ...usual, lineHeight: 'normal' }), 102);
  });

  it('keeps its room above and below its words out of what scrolls, unseen in high contrast too, and is at its end as it is written', () => {
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.match(css, /\n\.mynotes-box \{[^}]* padding: 0 0\.7rem 0\.25rem;[^}]* border: solid transparent; border-width: 0\.55rem 0 0\.3rem;/,
      'as much room over its words and under them as it had, 0.55rem');
    assert.match(css, /\n {2}\.mynotes-box \{ border-color: Canvas; \}/);
    const js = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(js, /const tall = grownTo\(box\.scrollHeight, getComputedStyle\(box\)\);\n {4}scrolls = box\.scrollHeight > tall;\n {4}box\.style\.height = `\$\{scrolls \? tall : Math\.max\(room, tall\)\}px`;/, 'words that scroll are in whole lines, never in a room that is not');
    assert.match(js, /box\.addEventListener\('input', \(\) => \{\n {4}typedIn\(\);\n {4}if \(box\.selectionEnd === box\.value\.length\) box\.scrollTop = box\.scrollHeight;/);
  });
});

describe('the big words, which are the line itself', () => {
  const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');

  it('gives way to what is typed, as large as they were, then smaller while it still stands in their room', () => {
    // the home page's line holds "Ask anything." as large as a page's name, and what may go in it, in 123 pixels on a laptop (24 Dec 2026)
    const words = (letters, wide = 700) => (fit) => Math.ceil(letters * 34 * fit / wide) * 71 * fit;
    assert.equal(fitIn(123, words(18)), 1, 'Why do cats purr?');
    assert.equal(fitIn(123, words(60)), 0.64, 'a question of two lines, in the same room');
    assert.equal(fitIn(123, words(400)), null, 'a letter: an ordinary line, which grows as any other does');
    const asked = [];
    fitIn(100, (fit) => { asked.push(fit); return 50; });
    assert.deepEqual(asked, [1], 'and it is not measured again once it fits');
    // never under the letters an ordinary line has, which are as large as the reader chose: a question came at 16 pixels to somebody with the biggest, whose own are 23
    const own = 23.4, big = 32;
    assert.equal(fitIn(286, (fit) => (big * fit < own ? Infinity : words(200)(fit))), null, 'it goes in an ordinary line instead');
    const js = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(js, /return parseFloat\(at\.fontSize\) < own \? Infinity : box\.scrollHeight \+ edges;/);
  });

  it('are not over the line as well, but where they cannot be in it: no scripts, no reels made here, or somebody signed in', () => {
    const block = /\n:root\[data-scripts\]:not\(\[data-account="in"\]\) #make\[data-here="on"\] \{\n([\s\S]*?)\n\}/.exec(css)[1];
    assert.match(block, /& #hero-title \{ position: absolute; width: 1px; height: 1px;[^}]*clip-path: inset\(50%\);/, 'still there for a screen reader');
    assert.match(css, /\n\.mynotes-hint, \.mynotes-get, \.mynotes-voice\.in-row \{ display: none; \}/, 'and out of sight everywhere else');
    assert.match(block, /& \.mynotes-box:not\(:placeholder-shown\) \+ \.mynotes-hint, & > \.mynotes\.is-listening \.mynotes-hint \{ visibility: hidden; \}/, 'gone as soon as there is a word in it');
    assert.match(block, /&:not\(\[data-feeding\]\) \.mynotes-list:not\(:empty\) ~ \.mynotes-hint \{ display: none; \}/, 'and with a photo in the box, which left an empty white space under it that said nothing');
    assert.match(block, /& \.mynotes-hint \{[^}]*align-self: start;[^}]*pointer-events: none;/, 'as tall as its own words, or a long question left a gap under it, and a press on it is a press on the line');
  });

  it('are what the line is called, for a screen reader and for somebody who says what to press, with what may go in it', () => {
    const home = sitePage('home', 'https://reels.example');
    assert.match(home, /<textarea class="mynotes-box"[^>]* aria-labelledby="mynotes-say"[^>]* aria-describedby="mynotes-hint"><\/textarea>\s*<p class="mynotes-hint" id="mynotes-big"><span class="mynotes-big" id="mynotes-say" aria-hidden="true">Ask anything\.<\/span><span id="mynotes-hint">Type it, paste a link, or attach a photo or file\.<\/span><\/p>/);
  });

  it('has what it costs straight under the box, before the things to try, where the wary look for it', () => {
    const block = /\n:root\[data-scripts\]:not\(\[data-account="in"\]\) #make\[data-here="on"\] \{\n([\s\S]*?)\n\}/.exec(css)[1];
    assert.match(block, /& \.promises \{ order: 1;/);
    assert.match(block, /& \.mynotes-try \{ order: 2;/);
    const phone = css.split('@container hero not (min-width: 34rem) {')[1].split('\n}')[0];
    assert.match(css, /\n\.urgent:not\(\[hidden\]\) ~ \.promises \{ display: none; \}/, 'but never under Call 999');
    assert.match(css, /\n:root\[data-scripts\]:not\(\[data-place\]\) \[data-costs\] \{ visibility: hidden; \}/, 'nor in another country\'s money for as long as the page does not know whose to say');
    assert.match(phone, /& \.mynotes-get \{ display: block; order: 0;/, 'on a phone, under what you get back: what it is, then what it costs');
    assert.doesNotMatch(phone, /& \.promises \{/);
  });

  it('lets "a short cartoon" take two lines where it is wider than a phone in one', () => {
    const whole = css.indexOf(':is(.hero-lead, .mynotes-get) > mark {'), split = css.indexOf('@container hero not (min-width: 19.5rem) { .mynotes-get > mark { white-space: normal; } }');
    assert.ok(whole > 0 && split > whole, 'after the rule that keeps it in one, which wins otherwise: its end was off the side of the page in OpenDyslexic at its biggest');
  });

  it('keeps the space before the yellow words where Chrome translates the page', () => {
    // Chrome's Translate drops the space before the yellow words, so "en" lay against them. The space is after the word before: on the yellow it
    // pushed the comma behind it on to a line of its own on a phone (24 Dec 2026)
    assert.match(css, /\nhtml:is\(\.translated-ltr, \.translated-rtl\) :is\(\.hero-lead, \.mynotes-get\) > font:has\(\+ mark\) \{ margin-inline-end: 0\.25em; \}/);
    assert.doesNotMatch(css, /translated-[^{]*> mark \{/);
  });

  it('leaves the words under the box on plain sky, as the card they were in has gone', () => {
    // the sky keeps its dots, stars and clouds clear of what is marked (scenery.js): Free to try stood on its dots at 1280 x 800
    const home = sitePage('home', 'https://reels.example');
    assert.match(home, /<p class="mynotes-get" data-quiet>/);
    assert.match(home, /<ul class="promises" aria-label="Good to know" data-quiet>/);
    assert.match(home, /<div class="mynotes-try-head" data-quiet>/);
  });

  it('are not said again under Call 999, that it comes back as a cartoon', () => {
    assert.match(css, /\n {4}& :is\(\.urgent:not\(\[hidden\]\) ~ \.mynotes-get, \.mynotes\[data-closed\] > \.mynotes-get\) \{ display: none; \}/);
    const home = sitePage('home', 'https://reels.example');
    assert.ok(home.indexOf('id="mynotes-urgent"') < home.indexOf('class="mynotes-get"'));
  });
});

describe('asking more about the reel just made, in the box on the home page', () => {
  const now = Date.parse('2026-12-11T10:00:00Z'), id = 'a'.repeat(22), other = 'b'.repeat(22);

  // flow round of 16 Dec 2026: back on the home page straight after a reel, a question about it made a new reel that knew
  // nothing of the one before, where the box beside the reel would have carried it on
  // two readers of the code, 25 Dec 2026: the tick undid itself at every press, on a page left open past the ten minutes
  it('ticks for the reel it offers, though its ten minutes ran out as it stood there, and has gone once the page is come back to', () => {
    const js = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(js, /offered = about;\n\s+moreTick\.checked = Boolean\(more\);[^\n]*\n\s+moreSet\.hidden = !about;/);
    assert.match(js, /more = on \? moreAbout\(readMine\(mineStorage\(\)\)\) \?\? offered : null;/);
    assert.match(js, /addEventListener\('visibilitychange', \(\) => \{ if \(document\.visibilityState === 'visible' && !more\) offerMore\(\); \}\);/);
  });

  it('stops listening as a thing to try is pressed, and has no X on a link that has gone already', () => {
    const js = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(js, /if \(busy \|\| trying\.hidden\) return;[^\n]*\n\s+handOver\(\);[^\n]*\n\s+const again = picked\(\) === one;/, 'or silence, heard after it, took it out of the box again');
    assert.match(js, /querySelectorAll\?\.\('\.is-link \.mynotes-x'\) \?\? \[\]\) key\.disabled = busy;/);
  });

  it('is offered for ten minutes after it was watched here, once it is made', () => {
    const watched = [{ id, title: 'Why the sky is blue', name: '', key: 'k', made: now - 120_000, seen: now - 60_000 }, { id: other, title: 'Older', name: '', key: 'k', made: now - 300_000, seen: now - 30_000 }];
    assert.equal(MORE_MS, 10 * 60 * 1000);
    assert.equal(moreAbout(watched, now), watched[0], 'the newest made here');
    assert.equal(moreAbout([{ ...watched[0], seen: now - MORE_MS }], now), null, 'not watched in the last ten minutes');
    assert.equal(moreAbout([{ ...watched[0], seen: 0 }], now), null, 'nor ever watched here');
    assert.equal(moreAbout([{ ...watched[0], title: 'Your reel' }], now), null, 'nor still being written');
    assert.equal(moreAbout([{ ...watched[0], key: '' }], now), null, 'nor somebody else\'s, which has a box of its own');
    assert.equal(moreAbout([], now), null);
  });

  // a film about somebody's own trouble was named over the box, in it and under it to whoever opened Pixel Reel next (24 Dec 2026)
  it('never says what the reel is called, to whoever uses the device next', () => {
    const js = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.equal(MORE_SAYS, 'Ask more about your last reel');
    assert.doesNotMatch(js, /mynotes-more-name|make-newest|newestMade/);
    assert.deepEqual(js.match(/calledMine\([^)]*\)/g), ['calledMine(newest)'], 'read only to see that it has a name');
  });
});

describe('a link in the line that cannot be read (a video, a site that turns the reader away, a PDF)', () => {
  it('is said to be one as it is put there, with Make it not gold for it, and the words go once it is not', () => {
    // round 155, Priya: said only once the button was pressed, and left gold over the link it had just turned away
    const js = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(js, /const refused = words && !clipped && cannotRead\(box\.value\);[^\n]*\n {4}if \(refused\) \{ if \(saidIn\(says\) !== refused\) \{ sayIn\(says, refused\); sayAside\(\); \} \} else if \(UNREAD_SAYS\.includes\(saidIn\(says\)\) \|\| \(saidIn\(says\) === NOTHING_SAYS && \(link \|\| clipped \|\| saysSomething\(box\.value\)\)\)\) \{ says\.textContent = ''; sayAside\(\); \}/);
    assert.match(js, /make\.setAttribute\('aria-disabled', String\(\(!canMake\(\{ link: Boolean\(link\), clipped: Boolean\(clipped\), words: words && !refused && saysSomething\(box\.value\) \}\) && !filmHere\(\)\) \|\| \(paused && !\(trying && picked\(\)\)\) \|\| lacksFile\(\)\)\);/);
    assert.equal(canMake({ link: true, words: false }), true, 'a link given before it still makes a reel');
    assert.match(js, /const refused = clipped \? null : cannotRead\(box\.value\);\n {4}if \(refused\) \{ tell\(refused\); box\.select\(\); return; \}/, 'and pressed, it makes nothing');
    assert.match(js, /if \(cannotRead\(note\) \|\| !saysSomething\(note\)\) \{ holdShared\(all\); lookNow\(\); sayAside\(\); sightOf\(\); return; \}/, 'and shared from a phone, it waits in the line to be said');
  });
});

describe('words typed before the page\'s scripts arrive', () => {
  // phones and looks bug hunt, 12 Dec 2026 (F2): on a slow phone's first visit the box shows some seconds before its
  // scripts; what was typed into it then was wiped when they arrived, as what was kept last time (nothing) was put back.
  it('are still in the box when it wakes, and Make it is ready for them', async () => {
    const { startNotes } = await import('../site/js/notes.js');
    const parts = {}, said = {};
    const part = (id) => ({
      id, value: '', placeholder: '', textContent: '', className: '', hidden: false, disabled: false, title: '', dataset: {}, style: {}, scrollTop: 0, scrollHeight: 40, offsetHeight: 40,
      classList: { add() {}, remove() {}, toggle() {} }, setAttribute(name, value) { said[`${id}:${name}`] = value; }, hasAttribute: () => false, closest: () => null, querySelectorAll: () => [], getClientRects: () => [],
      replaceChildren() {}, append() {}, focus() {}, select() {}, scrollIntoView() {}, addEventListener() {}
    });
    for (const id of ['mynotes', 'mynotes-list', 'mynotes-add', 'mynotes-box', 'mynotes-mic', 'mynotes-make', 'mynotes-says', 'mynotes-file', 'mynotes-files']) parts[id] = part(id);
    parts['mynotes-box'].value = 'Why do cats purr?';
    const was = ['document', 'getComputedStyle', 'addEventListener', 'MutationObserver', 'localStorage'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    Object.defineProperty(globalThis, 'localStorage', { value: storage(), configurable: true, writable: true });
    Object.assign(globalThis, {
      document: { getElementById: (id) => parts[id] ?? null, querySelectorAll: () => [], createElement: (tag) => part(tag), documentElement: { dataset: {} }, addEventListener() {} },
      getComputedStyle: () => ({ visibility: 'visible' }),
      addEventListener() {},
      MutationObserver: class { observe() {} }
    });
    try {
      const notes = startNotes('make', { first: true });
      notes.ready();
      assert.equal(parts['mynotes-box'].value, 'Why do cats purr?', 'the words typed are still there');
      assert.equal(said['mynotes-make:aria-disabled'], 'false', 'and Make it is ready to make a reel of them');
    } finally {
      for (const [name, had] of was) {
        if (had) Object.defineProperty(globalThis, name, had);
        else delete globalThis[name];
      }
    }
  });
});

describe('a photo or a document changed on the device after it went in the box', () => {
  // real life test, 24 Dec 2026: a letter put right in Word before Make it was pressed was answered "The requested file could not be
  // read, typically due to permission problems", at every press, as the browser had kept only where the file was
  const refuses = { size: 15, arrayBuffer: async () => { throw new DOMException('A browser\'s own words about it.', 'NotReadableError'); } };
  const own = new File(['as it was added'], 'letter.docx');

  it('is said to have changed or moved, once, and the next press takes the copy kept as it was added', async () => {
    for (const [type, called] of [['application/pdf', 'PDF'], [DOCX_TYPE, 'document'], ['image/jpeg', 'photo']]) {
      const clip = { file: own, from: refuses, whole: true, type };
      await assert.rejects(sentFile(clip), (err) => err instanceof GivenError && err.message === `Your ${called} has changed or moved since you added it. Add it again, or press the gold button to use it as it was.`);
      assert.equal(await sentFile(clip), own);
    }
  });

  it('is sent as it is now where the browser reads it so, as Firefox does, and as it was where it came with the page', async () => {
    const now = await sentFile({ file: own, from: new File(['put right in Word'], 'letter.docx'), whole: true, name: 'letter.docx', type: DOCX_TYPE });
    assert.deepEqual([await now.text(), now.name, now.type], ['put right in Word', 'letter.docx', DOCX_TYPE]);
    assert.equal(await sentFile({ file: own, type: DOCX_TYPE }), own);
  });

  it('is sent as the smaller copy where it is a big photo nobody has touched, and said to have changed where it is cropped', async () => {
    const small = new File(['smaller'], 'cat.jpg'), big = new File(['a big photo as it is'], 'cat.jpg');
    assert.equal(await sentFile({ file: small, from: big, whole: false, type: 'image/jpeg' }), small);
    const cropped = { size: big.size, arrayBuffer: () => new File(['cropped'], 'cat.jpg').arrayBuffer() }, clip = { file: small, from: cropped, whole: false, type: 'image/jpeg' };
    await assert.rejects(sentFile(clip), /Your photo has changed or moved/);
    assert.equal(await sentFile(clip), small);
  });
});

describe('the box with the front door on, on a phone\'s signal', () => {
  /**
   * Just enough of the home page for its box to wake in, in Node, with the front door on: its box holds `words` as its
   * scripts arrive, Cloudflare's script is loaded (`cloudflare`) or refused as it is asked for, as with no signal, and the
   * browser is `online` or not, and the page `loaded` or still loading. `fetch` answers the page's asks. `executed`
   * counts the robot checks started.
   */
  function doorHome({ words = '', cloudflare = true, online = true, loaded = true, fetch = async () => { throw new TypeError('Failed to fetch'); } } = {}) {
    const parts = {}, heard = {};
    const part = (id) => ({
      id, value: '', placeholder: '', textContent: '', className: '', hidden: false, disabled: false, title: '', dataset: {}, style: {}, scrollTop: 0, scrollHeight: 40, offsetHeight: 40,
      classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, toggleAttribute() {}, hasAttribute: () => false, closest: () => null, querySelectorAll: () => [], getClientRects: () => [], getBoundingClientRect: () => ({ top: 0, bottom: 0, height: 0 }), ...holdsWords, append() {}, remove() {}, focus() { globalThis.document.activeElement = this; }, select() {}, scrollIntoView() {}, showModal() {}, close() {},
      addEventListener(type, fn) { (heard[`${id}:${type}`] ??= []).push(fn); }
    });
    for (const id of ['mynotes', 'mynotes-list', 'mynotes-add', 'mynotes-box', 'mynotes-mic', 'mynotes-make', 'mynotes-says', 'mynotes-file', 'mynotes-files', 'mynotes-check', 'account']) parts[id] = part(id);
    for (const id of ['mynotes-paper', 'mynotes-cross', 'mynotes-link']) parts[id] = { ...part(id), content: { firstElementChild: { cloneNode: () => part('drawn') } } };
    parts['mynotes-box'].value = words;
    let executed = 0, settings = null;
    const was = ['document', 'getComputedStyle', 'addEventListener', 'MutationObserver', 'localStorage', 'sessionStorage', 'fetch', 'turnstile', 'navigator', 'location'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    const set = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    set('localStorage', storage());
    set('sessionStorage', globalThis.sessionStorage ?? storage());
    set('document', {
      getElementById: (id) => parts[id] ?? (id.startsWith('account') ? (parts[id] = part(id)) : null), querySelector: () => null, querySelectorAll: () => [], createElement: (tag) => part(tag),
      documentElement: { dataset: { door: '1x00000000000000000000AA' } }, addEventListener() {}, readyState: loaded ? 'complete' : 'interactive', body: parts.mynotes, activeElement: null,
      head: { append: () => setTimeout(() => { for (const fn of heard['script:error'] ?? []) fn(); }, 1) }   // Cloudflare's script, refused
    });
    set('getComputedStyle', () => ({ visibility: 'visible' }));
    set('addEventListener', (type, fn) => { (heard[`window:${type}`] ??= []).push(fn); });
    set('MutationObserver', class { observe() {} });
    set('fetch', fetch);
    set('location', { hash: '', pathname: '/', search: '' });
    set('navigator', { onLine: online, languages: ['en-GB'] });
    set('turnstile', cloudflare ? { render: (container, given) => { settings = given; return 1; }, reset() {}, execute() { executed += 1; settings.callback('token'); } } : undefined);
    const put = () => { for (const [name, had] of was) { if (had) Object.defineProperty(globalThis, name, had); else delete globalThis[name]; } };
    const press = async () => { for (const fn of heard['mynotes-add:submit']) await fn({ preventDefault() {} }); };
    return { parts, heard, put, press, executed: () => executed };
  }

  // Its big gold key stands under a film asking "Why is wombat poo square?", and with nothing in the line a press of it did nothing anybody could see (30 Dec 2026)
  it('plays the film beside it where Watch the answer is pressed with nothing typed, and says what to do where there is none in sight', async () => {
    const { startNotes } = await import('../site/js/notes.js'), { NOTHING_SAYS } = await import('../site/js/given.js');
    for (const [name, { words = '', film = 300, ring = false, enter = false, said = '', early = false }, plays, says] of [
      ['a press', {}, 1, ''],
      ['a press where the film is not shown', { film: 0 }, 0, NOTHING_SAYS],
      ['a press beside who to ring', { ring: true }, 0, NOTHING_SAYS],
      ['Enter in the line', { enter: true }, 0, NOTHING_SAYS],
      ['a press under why a photo was taken out', { said: 'Your photo was taken out, and not sent.' }, 0, 'Your photo was taken out, and not sent.'],
      ['one kept from before the page was awake, and what they wrote taken out since', { early: true }, 0, NOTHING_SAYS],
      ['only marks in it', { words: '???' }, 0, NOTHING_SAYS]
    ]) {
      const page = doorHome({ words }), make = page.parts['mynotes-make'];
      let played = 0, cursor = 0, off = null;
      globalThis.document.querySelector = (what) => (what === '#first-film .ff-press' ? { offsetWidth: film, click: () => { played += 1; } } : null);
      globalThis.document.documentElement.hasAttribute = (what) => what === 'data-ring' && ring;
      Object.assign(page.parts['mynotes-box'], { focus: () => { cursor += 1; }, select() {} });
      let sent = null;
      make.click = () => { sent = page.press(); };
      try {
        make.setAttribute = (what, on) => { if (what === 'aria-disabled') off = on; };
        if (early) make.pixelreelPressed = () => { delete make.pixelreelPressed; };
        startNotes('make', { first: true }).ready();
        if (!words && !said) assert.equal(off, String(!film || ring), `${name}: a screen reader says it is unavailable only where it does nothing`);
        if (said) page.parts['mynotes-says'].textContent = said;
        if (enter) for (const fn of page.heard['mynotes-box:keydown']) fn({ key: 'Enter', preventDefault() {}, target: page.parts['mynotes-box'] });
        else if (early) await new Promise((done) => { setTimeout(done, 0); });   // onepress.js presses it
        else make.click();
        assert.equal(played, plays, `${name}: in the press itself, or a phone would keep it silent`);
        await sent;
        assert.equal(played, plays, name);
        assert.equal(page.parts['mynotes-says'].textContent, says, name);
        if (says === NOTHING_SAYS && !words) assert.equal(cursor, 1, `${name}: and the cursor is in the line`);
        if (plays) assert.equal(cursor, 0, `${name}: no keyboard over the film`);
      } finally { page.put(); }
    }
  });

  // beside 10,000 letters a key took 266 milliseconds on a fast computer, and 430 on a slow phone, all of it the line measuring itself again (24 Dec 2026)
  it('is not measured at every key beside something long, once it shows no more of it, and is again as it gets short', async () => {
    const { startNotes } = await import('../site/js/notes.js'), page = doorHome({ words: 'Dear Mr Shah, your tenancy ends in March. '.repeat(250) }), box = page.parts['mynotes-box'];
    let looks = 0;
    Object.defineProperty(box, 'scrollHeight', { get() { looks += 1; return Math.ceil(this.value.length / 100) * 24; } });
    globalThis.getComputedStyle = () => ({ visibility: 'visible', fontSize: '20px', lineHeight: '24px', paddingTop: '0', paddingBottom: '0', borderTopWidth: '0', borderBottomWidth: '0' });
    const type = (words) => { box.value = words; box.selectionEnd = 0; looks = 0; for (const fn of page.heard['mynotes-box:input']) fn({}); return looks; };
    try {
      startNotes('make', { first: true }).ready();
      const long = box.value;
      assert.equal(box.style.height, `${8 * 24}px`);
      assert.equal(type(`${long}m`), 0);
      assert.equal(type(`${long}my dad hits me`), 0);
      assert.ok(type('a short line') > 0, 'most of it taken out again: it is as tall as what is left');
      assert.equal(box.style.height, '24px');
      assert.ok(type(long) > 0, 'and pasted in again, it is measured once');
      assert.equal(box.style.height, `${8 * 24}px`);
    } finally { page.put(); }
  });

  // signed in on a laptop it is stretched to the height of the pictures beside it: measured so, an empty one was as tall as they let it be, and a round number of lines, which at 1366 pixels
  // was 9 more than there was room for (24 Dec 2026)
  it('is measured by its words, not by the room it is stretched to fill', async () => {
    const { startNotes } = await import('../site/js/notes.js'), page = doorHome({ words: 'How do bees make honey?' }), box = page.parts['mynotes-box'];
    Object.defineProperty(box, 'scrollHeight', { get() { return this.style.flex === 'none' ? 24 : 255; } });
    globalThis.getComputedStyle = () => ({ visibility: 'visible', fontSize: '20px', lineHeight: '24px', paddingTop: '0', paddingBottom: '0', borderTopWidth: '0', borderBottomWidth: '0' });
    try {
      startNotes('make', { first: true }).ready();
      assert.deepEqual([box.style.height, box.style.flex], ['24px', ''], 'and it is stretched again after');
    } finally { page.put(); }
  });

  // real life test, 24 Dec 2026: Cloudflare wanted a tick, under the foot of a small phone's screen, and the box said only "One moment."
  it('says to tick the box while the robot check wants a tick, and brings it into sight, then goes on as before', async () => {
    const { startNotes } = await import('../site/js/notes.js'), { TICK_SAYS } = await import('../site/js/door.js');
    const tick = () => new Promise((done) => { setTimeout(done, 0); });
    let settings = null, sent = 0, seen = 0;
    const page = doorHome({ words: 'How do bees make honey?', fetch: async (path) => { if (path === '/try') sent += 1; return new Promise(() => {}); } });
    globalThis.turnstile = { render: (container, given) => { settings = given; return 1; }, reset() {}, execute() { settings['before-interactive-callback'](); } };
    page.parts['mynotes-check'].scrollIntoView = () => { seen += 1; };
    try {
      startNotes('make', { first: true }).ready();
      await tick();
      const said = page.parts['mynotes-says'];
      assert.deepEqual([said.textContent.includes(TICK_SAYS), seen], [false, 0], 'nothing moves before the press');
      page.press();
      await until(() => said.textContent === TICK_SAYS);
      assert.equal(said.textContent, TICK_SAYS);
      assert.deepEqual([seen, sent], [1, 0]);
      settings['after-interactive-callback'](); settings.callback('ticked');
      await until(() => sent);
      assert.deepEqual([said.textContent, sent], ['One moment.', 1]);
    } finally {
      page.put();
    }
  });

  /** The home page as its box is pressed and answered: the reels asked for (`sent`, what each was made from), where the page went, and how often it began again. */
  const answered = (words) => {
    const sent = [], went = [];
    let again = 0;
    const page = doorHome({ words, fetch: async (path, { body } = {}) => { if (path !== '/try' || !body) return new Response('{}'); sent.push(JSON.parse(body)); return new Response(JSON.stringify({ id: 'r'.repeat(22), key: 'k', watch: `/r/${'r'.repeat(22)}`, title: 'Your reel' })); } });
    Object.assign(globalThis.location, { assign: (to) => went.push(to), reload: () => { again += 1; } });
    return { ...page, sent, went, again: () => again, tell: (type, e = {}) => { for (const fn of page.heard[`window:${type}`] ?? []) fn(e); } };
  };

  /** What sends a photo, so that the box can say how much of it has gone (sendWatched): answered as every other ask here is. Gives what puts back the one there was. */
  const sendsPhotos = () => {
    const had = Object.getOwnPropertyDescriptor(globalThis, 'XMLHttpRequest');
    Object.defineProperty(globalThis, 'XMLHttpRequest', { configurable: true, value: class {
      upload = {};
      open(method, url) { this.url = url; }
      setRequestHeader() {}
      getResponseHeader() { return 'application/json'; }
      abort() {}
      async send(body) { const answer = await fetch(this.url, { method: 'POST', body }); Object.assign(this, { status: answer.status, responseText: await answer.text() }); this.onload(); }
    } });
    return () => { if (had) Object.defineProperty(globalThis, 'XMLHttpRequest', had); else delete globalThis.XMLHttpRequest; };
  };

  // two readers of the code, 25 Dec 2026: the page of a reel that could not be made puts the words back for the box, and the browser's own Back showed the box as it had been left, empty
  it('begins again when the browser\'s Back brings it as it was left, and its words have come back since', async () => {
    const { settleAsked, startNotes, readNotes } = await import('../site/js/notes.js'), words = 'What do I say to a school that will not answer my letters?', id = 'r'.repeat(22);
    for (const [made, paused, kept, again] of [[false, true, [words], 1], [false, false, [words], 1], [true, false, [], 0]]) {
      const page = answered(words);
      try {
        startNotes('make', { first: true }).ready();
        await page.press();
        await until(() => page.went.length);
        page.tell('pagehide');
        settleAsked(globalThis.sessionStorage, id, made, { paused });
        page.tell('pageshow', { persisted: true });
        assert.deepEqual([readNotes(globalThis.sessionStorage, 'make'), page.again()], [kept, again]);
      } finally { page.put(); globalThis.sessionStorage?.clear?.(); }
    }
  });

  // a reader of those mends, the same night: what they typed or gave since is theirs, and Back leaves it as it was
  it('and only then: not for the same question asked again, nor over a photo given since, and says that a photo sent with no words was not kept', async () => {
    const { addedSays, droppedFile, settleAsked, startNotes, readNotes } = await import('../site/js/notes.js'), words = 'What does this letter mean?', id = 'r'.repeat(22);
    const jpg = () => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]), new Uint8Array(2_000)], 'letter.jpg', { type: 'image/jpeg' });
    for (const made of [true, false, 'typed']) {
      const page = answered(words);
      try {
        const notes = startNotes('make', { first: true });
        notes.ready();
        await page.press();
        await until(() => page.went.length);
        page.tell('pagehide');
        if (made === true) settleAsked(globalThis.sessionStorage, id, true);
        page.tell('pageshow', { persisted: true });   // back here, with its reel made, or still being written
        await notes.file(jpg());
        assert.equal(page.parts['mynotes-says'].textContent, addedSays('picture', 'letter.jpg'));
        if (made === 'typed') { page.parts['mynotes-box'].value = 'And in Welsh?'; for (const fn of page.heard['mynotes-box:input']) fn({}); }
        if (made === true) { page.parts['mynotes-box'].value = words; for (const fn of page.heard['mynotes-box:input']) fn({}); }
        if (made !== true) settleAsked(globalThis.sessionStorage, id, false);
        page.tell('pageshow', { persisted: true });
        assert.deepEqual([page.again(), page.parts['mynotes-box'].value, readNotes(globalThis.sessionStorage, 'make')], made === 'typed' ? [0, `${words}\nAnd in Welsh?`, [words, 'And in Welsh?']] : [0, words, [words]], String(made));
        await new Promise((done) => { setTimeout(done, 100); });   // for the door, which asks who is signed in as its page opens
      } finally { page.put(); globalThis.sessionStorage?.clear?.(); }
    }
    const page = answered(''), put = sendsPhotos();
    try {
      const notes = startNotes('make', { first: true });
      notes.ready();
      await notes.file(jpg());
      await page.press();
      await until(() => page.went.length);
      page.tell('pagehide');
      settleAsked(globalThis.sessionStorage, id, false);
      page.tell('pageshow', { persisted: true });
      assert.deepEqual([page.again(), droppedFile(globalThis.sessionStorage, 'make')], [1, 'picture'], 'it begins again, and says so there');
      await new Promise((done) => { setTimeout(done, 100); });
    } finally { put(); page.put(); globalThis.sessionStorage?.clear?.(); }
  });

  it('says that a photo did not come back with the words that were about it, and spends no reel on them alone', async () => {
    const { askedHere, droppedFile, droppedSays, settleAsked, sentBeside, sentFirst, startNotes, stopAsked } = await import('../site/js/notes.js'), words = 'what does this want from me?';
    const stopped = [(tab) => { sentBeside(tab, 'r1', [words], 'the-first', [], 'picture'); stopAsked(tab, 'r1', { back: true, left: 4 }); return 'the-first'; }, `Stopped. You still have 4\u00a0reels left. ${droppedSays('picture')}`];
    const failed = [(tab) => { sentFirst(tab, 'r1', [words], [], 'picture'); settleAsked(tab, 'r1', false); return 'make'; }, droppedSays('picture')];
    for (const [back, line] of [stopped, failed]) {
      const page = answered('');
      try {
        const at = back(globalThis.sessionStorage);
        startNotes(at, { first: at === 'make' }).ready();
        assert.deepEqual([page.parts['mynotes-box'].value, page.parts['mynotes-says'].textContent], [words, line]);
        await page.press();
        assert.deepEqual([page.sent, page.parts['mynotes-says'].textContent], [[], droppedSays('picture')], 'the first press only says so');
        await page.press();
        await until(() => page.sent.length);
        assert.equal(page.sent.length, 1, 'and the next is theirs');
      } finally { page.put(); globalThis.sessionStorage?.clear?.(); }
    }
    const tab = storage();
    sentFirst(tab, 'r2', [words], [], 'picture');
    settleAsked(tab, 'r2', true);
    assert.deepEqual([...tab.kept.keys()], [], 'made, nothing is kept of it');
    // a photo with no words had no Stop under its wait at all: there was nothing to put back
    sentFirst(tab, 'r3', [], [], 'picture');
    assert.equal(askedHere(tab, 'r3'), true);
    stopAsked(tab, 'r3', { back: true, left: 4 });
    assert.deepEqual([askedHere(tab, 'r3'), droppedFile(tab, 'make')], [false, 'picture']);
  });

  it('makes nothing without a photo that could not be read, where Make it was pressed while it was looked at', async () => {
    const { startNotes } = await import('../site/js/notes.js'), page = answered('What must I do?'), said = page.parts['mynotes-says'];
    try {
      const notes = startNotes('make', { first: true });
      notes.ready();
      const looked = notes.file({ name: 'letter.jpg', type: 'image/jpeg', size: 15, arrayBuffer: () => new Promise((_, no) => { setTimeout(() => no(new Error('gone')), 20); }) });
      await page.press();
      await looked;
      assert.deepEqual([page.sent, page.went], [[], []]);
      assert.notEqual(said.textContent, '');
      await page.press();
      await until(() => page.went.length);
      assert.equal(page.sent.length, 1, 'the next press is theirs');
    } finally { page.put(); }
  });

  it('never says that words are kept for later where they are not: with who to ring over them they are in no box and on no device', async () => {
    const { KEPT_SAYS, PAUSED_SAYS, readNotes, startNotes } = await import('../site/js/notes.js');
    for (const [words, kept] of [['my uncle keeps coming into my room at night', false], ['How do bees make honey?', true]]) {
      const page = doorHome({ words, fetch: async () => new Response(JSON.stringify({ error: PAUSED_SAYS, full: true, paused: true }), { status: 503 }) }), said = page.parts['mynotes-says'];
      page.parts['mynotes-urgent'] = Object.assign(globalThis.document.createElement('p'), { hidden: true, ownerDocument: { ...globalThis.document, documentElement: { ...globalThis.document.documentElement, toggleAttribute() {} } } });
      try {
        startNotes('make', { first: true }).ready();
        await page.press();
        await until(() => said.textContent.startsWith('Sorry'));
        assert.deepEqual([said.textContent.includes(KEPT_SAYS), readNotes(globalThis.sessionStorage, 'make').length > 0], [kept, kept], words);
      } finally { page.put(); globalThis.sessionStorage?.clear?.(); }
    }
  });

  // real life test, 24 Dec 2026: with a photo or a long letter in the box, the line under it was under the foot of the screen at 11
  // presses of 36, so Make it seemed to do nothing; and a browser's own words about a file were shown as they came
  it('brings into sight why Make it could not be done, and never says it in a browser\'s own words', async () => {
    const { FAILED_SAYS, startNotes } = await import('../site/js/notes.js'), { unreached } = await import('../site/js/mine.js');
    const refusal = { status: 503, body: { error: 'Pixel Reel is busy. Try again in a minute.', busy: true } };
    for (const [online, fetch, line] of [
      [false, async () => { throw new TypeError('Failed to fetch'); }, unreached(false)],
      [true, async () => new Response(JSON.stringify(refusal.body), { status: refusal.status }), refusal.body.error],
      [true, async () => new Response('<h1>Bad gateway</h1>', { status: 502 }), FAILED_SAYS],
      [true, async () => { throw new DOMException('The operation is insecure.', 'SecurityError'); }, FAILED_SAYS]
    ]) {
      const page = doorHome({ words: 'How do bees make honey?', online, fetch }), said = page.parts['mynotes-says'], seen = [];
      said.scrollIntoView = (how) => seen.push([how.block, said.textContent]);
      try {
        startNotes('make', { first: true }).ready();
        await page.press();
        await until(() => seen.length);
        assert.deepEqual(seen, [['nearest', line]]);
      } finally {
        page.put();
      }
    }
  });

  // phones hunt F7, 18 Dec 2026: typed on a slow phone before the page's scripts ran, no input came, and Cloudflare's
  // script was fetched only at the press, which waited 14 s on it
  it('starts the check as the box wakes with words already in it, once the page has loaded, and not for an empty one', async () => {
    const { startNotes } = await import('../site/js/notes.js');
    const tick = () => new Promise((done) => { setTimeout(done, 0); });
    for (const [words, starts] of [['How do bees make honey?', 1], ['', 0], ['   ', 0]]) {
      for (const loaded of [true, false]) {
        const page = doorHome({ words, loaded });
        try {
          startNotes('make', { first: true }).ready();
          await tick();
          if (!loaded) {
            assert.equal(page.executed(), 0, 'not while the page is still loading, which Cloudflare\'s script would hold back');
            for (const fn of page.heard['window:load']) fn();
            await tick();
          }
          assert.equal(page.executed(), starts, JSON.stringify(words));
          for (const fn of page.heard['mynotes-make:focus'] ?? []) fn();
          await tick();
          assert.equal(page.executed(), 1, 'and as Make it is come near, once');
        } finally {
          page.put();
        }
      }
    }
  });

  // phones hunt F4, 18 Dec 2026: a scanned letter of 5 MB on a phone's signal took a minute or more to send, and all that
  // while the box said only "One moment.", with no way to stop it
  it('says how much of a file has gone as it is sent, and its X stops it', async () => {
    const { startNotes } = await import('../site/js/notes.js');
    const page = doorHome();
    const requests = [];
    const had = Object.getOwnPropertyDescriptor(globalThis, 'XMLHttpRequest');
    Object.defineProperty(globalThis, 'XMLHttpRequest', {
      configurable: true, writable: true,
      value: class {
        constructor() { this.upload = {}; this.headers = {}; requests.push(this); }
        open(method, url) { Object.assign(this, { method, url }); }
        setRequestHeader(name, value) { this.headers[name] = value; }
        send(body) { this.body = body; }
        abort() { this.aborted = true; this.onabort(); }
      }
    });
    try {
      const notes = startNotes('make', { first: true });
      notes.ready();
      const letter = new File([new TextEncoder().encode('%PDF-1.4\n'), new Uint8Array(1_200_000)], 'letter.pdf', { type: 'application/pdf' });
      await notes.file(letter, { andMake: true });
      const says = () => page.parts['mynotes-says'].textContent;
      for (let i = 0; i < 20 && !requests.length; i += 1) await new Promise((done) => { setTimeout(done, 5); });
      const [request] = requests;
      assert.equal(request.url, '/try');
      assert.equal(request.headers['x-reel-check'], 'token', 'with its robot check');
      assert.equal(JSON.parse(request.body).file.data.length, Math.ceil(letter.size / 3) * 4, 'the whole file');
      assert.equal(says(), 'Sending your PDF: 0%', 'the file named as it starts, not only "One moment."');
      request.upload.onprogress({ lengthComputable: true, loaded: 650_000, total: 1_600_000 });
      assert.equal(says(), 'Sending your PDF: 40%');
      assert.equal(page.parts['mynotes-make'].disabled, true, 'and Make it waits');
      for (const press of page.heard['button:click']) press();   // its X
      await new Promise((done) => { setTimeout(done, 0); });
      assert.equal(request.aborted, true, 'the sending is stopped');
      assert.equal(says(), 'PDF removed.');
      assert.equal(page.parts['mynotes-make'].disabled, false, 'and Make it is back for the next');
    } finally {
      if (had) Object.defineProperty(globalThis, 'XMLHttpRequest', had); else delete globalThis.XMLHttpRequest;
      page.put();
    }
  });

  it('says in the box beside a reel whether a stopped one counted', async () => {
    const { startNotes, stopAsked: stopIt, sentBeside } = await import('../site/js/notes.js'), page = doorHome();
    try {
      sentBeside(sessionStorage, 'the-next', ['and in winter?'], 'the-first');
      stopIt(sessionStorage, 'the-next', { back: true, left: 1 });
      startNotes('the-first', {}).ready();
      assert.deepEqual([page.parts['mynotes-box'].value, page.parts['mynotes-says'].textContent], ['and in winter?', 'Stopped. You still have 1\u00a0reel left.']);
    } finally {
      page.put();
    }
  });

  // access hunt F5, 18 Dec 2026: a letter chosen with the paperclip showed as a chip and said nothing, so a screen reader
  // user could not tell whether it went in, though its X said "Document removed."
  it('says a photo or document has gone in, by its name, and a second one that it took the place of the first', async () => {
    const { startNotes, addedSays } = await import('../site/js/notes.js');
    assert.equal(addedSays('picture', 'IMG_0412.jpg'), 'Photo added. More pages? Add them too.', 'a photo as its chip names it, and that its other side may go with it');
    assert.equal(addedSays('picture', 'IMG_0412.jpg', 2), '2 photos added, read together as pages 1 and 2.');
    assert.equal(addedSays('picture', '', 4), '4 photos added, read together as pages 1 to 4.');
    assert.equal(addedSays('pdf', ''), 'PDF added.');
    assert.equal(addedSays('docx', ''), 'Document added.');
    const page = doorHome();
    try {
      const notes = startNotes('make', { first: true });
      notes.ready();
      const pdf = (name) => new File([new TextEncoder().encode('%PDF-1.4\n'), new Uint8Array(2_000)], name, { type: 'application/pdf' });
      await notes.file(pdf('letter.pdf'));
      assert.equal(page.parts['mynotes-says'].textContent, 'letter.pdf added.');
      await notes.file(pdf('page-two.pdf'));
      assert.equal(page.parts['mynotes-says'].textContent, ONE_FILE_SAYS);
    } finally {
      page.put();
    }
  });

  // odd-data hunt F4, 18 Dec 2026: a letter's two pages, photographed as two photos and dropped on the box together, said
  // "Photo added." and the second page was dropped without a word, so the reel explained half a letter. Since 24 Dec 2026
  // they go in together, up to four, one under the other
  // two readers of the code, 25 Dec 2026: joined to the next one already, it came back, and Make it sent it
  it('leaves out a photo taken out while the next was still being looked at', async () => {
    const { startNotes, addedSays } = await import('../site/js/notes.js'), page = doorHome(), { document } = globalThis, make = document.createElement, had = Object.getOwnPropertyDescriptor(globalThis, 'createImageBitmap');
    const drawn = [], jpg = (name) => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]), new Uint8Array(2_000)], name, { type: 'image/jpeg' });
    let out = null;
    Object.defineProperty(globalThis, 'createImageBitmap', { configurable: true, value: async (file) => ({ name: file.name, width: 1500, height: 2000, close() {} }) });
    document.createElement = (tag) => {
      if (tag !== 'canvas') return make.call(document, tag);
      const on = [], canvas = Object.assign(make.call(document, 'div'), { getContext: () => ({ fillRect() {}, drawImage: (picture) => on.push(picture.name), getImageData: () => { throw new Error('none here'); } }), toBlob: (done) => { drawn.push(on); if (on.length >= 2) { const press = out; out = null; press?.(); } done(new Blob([new Uint8Array(3)], { type: 'image/jpeg' })); } });
      return canvas;
    };
    try {
      const notes = startNotes('make', { first: true });
      notes.ready();
      await notes.file(jpg('wrong.jpg'));
      out = page.heard['button:click'].at(-1);   // its X
      await notes.file(jpg('right.jpg'));
      assert.deepEqual([out, drawn.filter((on) => on.length === 2)], [null, [['wrong.jpg', 'right.jpg']]], 'taken out as the two were put together');
      assert.equal(page.parts['mynotes-says'].textContent, addedSays('picture', 'right.jpg'));
      out = page.heard['button:click'].at(-1);
      await notes.file(jpg('more.jpg'));
      assert.deepEqual(drawn.filter((on) => on.length === 2).at(-1), ['right.jpg', 'more.jpg'], 'and the one after goes with that one alone');
      // a reader of the mend, the same night: a fifth photo, with the four before it taken out, was lost ("That could not be read"), and so was one there had been no room for
      await notes.file(jpg('three.jpg'), { more: [jpg('four.jpg')] });
      out = page.heard['button:click'].at(-1);
      await notes.file(jpg('five.jpg'));
      assert.deepEqual([out, page.parts['mynotes-says'].textContent], [null, addedSays('picture', 'five.jpg')], 'a fifth goes in alone, once there is room');
      await notes.file(jpg('six.jpg'), { more: [jpg('seven.jpg')] });
      out = page.heard['button:click'].at(-1);
      await notes.file(jpg('eight.jpg'), { more: [jpg('nine.jpg')] });
      assert.deepEqual([out, drawn.filter((on) => on.length >= 2).at(-1).length, drawn.filter((on) => on.length === 2).at(-1)], [null, 2, ['eight.jpg', 'nine.jpg']], 'and so does one there was no room for beside the three');
    } finally {
      document.createElement = make;
      if (had) Object.defineProperty(globalThis, 'createImageBitmap', had); else delete globalThis.createImageBitmap;
      page.put();
    }
  });

  it('puts photos given together, or one after another, into one long picture, up to four, and names any left out', async () => {
    const { startNotes, leftOutSays } = await import('../site/js/notes.js');
    assert.equal(leftOutSays(['page 5.jpg']), 'One document for a reel, or up to 4 photos. "page 5.jpg" was not added.');
    assert.equal(leftOutSays(['b.pdf', 'c.pdf', 'd.pdf']), 'One document for a reel, or up to 4 photos. The other 3 were not added.');
    assert.equal(leftOutSays(['']), 'One document for a reel, or up to 4 photos. The other was not added.', 'one with no name');
    const page = doorHome(), section = { heard: {}, addEventListener(type, fn) { (this.heard[type] ??= []).push(fn); } };
    page.parts.mynotes.closest = (what) => (what.split(', ').includes('section') ? section : null);
    // a browser's pictures: each 1500 by 2000, and what is drawn of them, and how big the picture they are drawn on is
    const drawn = [], canvases = [], { document } = globalThis, make = document.createElement, had = Object.getOwnPropertyDescriptor(globalThis, 'createImageBitmap');
    Object.defineProperty(globalThis, 'createImageBitmap', { configurable: true, value: async (file) => ({ name: file.name, width: 1500, height: 2000, close() {} }) });
    document.createElement = (tag) => {
      if (tag !== 'canvas') return make.call(document, tag);
      const on = [], canvas = Object.assign(make.call(document, 'div'), { getContext: () => ({ fillRect() {}, drawImage: (picture, ...at) => on.push([picture.name, ...at]) }), toBlob: (done) => { canvases.push([canvas.width, canvas.height]); drawn.push(...on); done(new File([new Uint8Array(3_000)], 'joined.jpg', { type: 'image/jpeg' })); }, setAttribute() {} });
      return canvas;
    };
    const says = () => page.parts['mynotes-says'].textContent, settled = () => new Promise((done) => { setTimeout(done, 30); });
    try {
      const notes = startNotes('make', { first: true });
      notes.ready();
      const jpg = (name) => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]), new Uint8Array(2_000)], name, { type: 'image/jpeg' });
      const pdf = (name) => new File([new TextEncoder().encode('%PDF-1.4\n'), new Uint8Array(2_000)], name, { type: 'application/pdf' });
      const transfer = (files) => ({ files, getData: () => '' });
      let prevented = 0;
      const drop = async (...files) => { drawn.length = canvases.length = 0; for (const fn of section.heard.drop) fn({ dataTransfer: transfer(files), preventDefault() { prevented += 1; } }); await settled(); };
      await drop(jpg('front.jpg'), jpg('back.jpg'));
      assert.equal(prevented, 1);
      assert.equal(says(), '2 photos added, read together as pages 1 and 2.');
      assert.deepEqual(canvases, [[1400, 3732]], 'one picture, as wide as a long one is kept');
      assert.deepEqual(drawn, [['front.jpg', 0, 0, 1400, 1866], ['back.jpg', 0, 1866, 1400, 1866]], 'one under the other, in the order given');
      // another, on its own, goes after them, from the photos themselves and not from the picture made of the first two
      await drop(jpg('page 3.jpg'));
      assert.equal(says(), '3 photos added, read together as pages 1 to 3.');
      assert.deepEqual(drawn.map(([name]) => name), ['front.jpg', 'back.jpg', 'page 3.jpg']);
      // two more, with room for one: the other is named
      await drop(jpg('page 4.jpg'), jpg('page 5.jpg'));
      assert.equal(says(), leftOutSays(['page 5.jpg']));
      assert.deepEqual(drawn.map(([name]) => name), ['front.jpg', 'back.jpg', 'page 3.jpg', 'page 4.jpg']);
      // with four in there is no room: nothing changes, and it is named
      await drop(jpg('page 6.jpg'));
      assert.equal(says(), leftOutSays(['page 6.jpg']));
      assert.deepEqual(drawn.map(([name]) => name), ['front.jpg', 'back.jpg', 'page 3.jpg', 'page 4.jpg']);
      // a document takes the place of them all, and is not put together with a photo
      await drop(pdf('letter.pdf'));
      assert.equal(says(), ONE_FILE_SAYS);
      await drop(jpg('alone.jpg'));
      assert.equal(says(), ONE_FILE_SAYS);
      assert.deepEqual(canvases, [], 'nothing put together');
      // pasted into the line, the same
      for (const fn of page.heard['mynotes-box:paste']) fn({ clipboardData: transfer([jpg('one.jpg'), jpg('two.jpg')]), preventDefault() {} });
      await settled();
      assert.equal(says(), '3 photos added, read together as pages 1 to 3.');
      // and chosen with the paperclip, as most are: one, then two at once, of which one has room
      await drop(pdf('letter.pdf'));
      const choose = async (...files) => { page.parts['mynotes-files'].files = files; for (const fn of page.heard['mynotes-files:change']) fn(); await settled(); };
      await choose(jpg('front.jpg'), jpg('back.jpg'));
      assert.equal(says(), '2 photos added, read together as pages 1 and 2.');
      await choose(jpg('page 3.jpg'));
      assert.equal(says(), '3 photos added, read together as pages 1 to 3.');
      // words pasted into the line are the browser's to put in, but for a number that stood raised where it was copied, which came as 106 (24 Dec 2026)
      const box = page.parts['mynotes-box'], paste = (html, plain) => {
        let stopped = false;
        for (const fn of page.heard['mynotes-box:paste']) fn({ clipboardData: { files: [], getData: (kind) => ({ 'text/html': html, 'text/plain': plain }[kind] ?? '') }, preventDefault() { stopped = true; } });
        return stopped;
      };
      box.value = 'What is ';
      box.selectionStart = box.selectionEnd = 8;
      assert.equal(paste('<b>106</b> people', '106 people'), false);
      assert.equal(box.value, 'What is ', 'left to the browser');
      assert.equal(paste('10<sup>6</sup> people', '106 people'), true);
      assert.equal(box.value, 'What is 10\u2076 people');
      // and what was crossed out there, which came as if it stood (25 Dec 2026)
      box.value = 'Take ';
      box.selectionStart = box.selectionEnd = 5;
      assert.equal(paste('<s>500 mg</s> 250 mg', '500 mg 250 mg'), true);
      assert.equal(box.value, 'Take (crossed out: 500 mg) 250 mg');
    } finally {
      document.createElement = make;
      if (had) Object.defineProperty(globalThis, 'createImageBitmap', had); else delete globalThis.createImageBitmap;
      page.put();
    }
  });

  /** The box on the home page with nothing in it: `give(type, words, files)` pastes or drops, `holds()` is the link and the line, and `sent()` what a press asks a reel of. */
  async function emptyBox() {
    const { startNotes } = await import('../site/js/notes.js'), asked = [];
    const page = doorHome({ fetch: async (url, init) => { if (init?.method === 'POST') asked.push(JSON.parse(init.body)); throw new TypeError('Failed to fetch'); } });
    const section = { heard: {}, addEventListener(type, fn) { (this.heard[type] ??= []).push(fn); } }, list = page.parts['mynotes-list'], box = page.parts['mynotes-box'];
    page.parts.mynotes.closest = (what) => (what.split(', ').includes('section') ? section : null);
    page.parts['mynotes-link'].content.firstElementChild.cloneNode = () => ({});
    let items = [];
    list.replaceChildren = (...now) => { items = now; };
    const notes = startNotes('make', { first: true });
    notes.ready();
    const give = async (type, words, files = []) => {
      const held = { files, getData: (kind) => (kind === 'text/plain' ? words : '') };
      let taken = false;
      for (const fn of type === 'paste' ? page.heard['mynotes-box:paste'] : section.heard.drop) fn({ clipboardData: held, dataTransfer: held, preventDefault() { taken = true; } });
      if (type === 'paste' && !taken) box.value += words;   // as the browser puts it in
      await new Promise((done) => { setTimeout(done, 20); });
    };
    const sent = async () => { await page.press(); await until(() => asked.length); return asked.at(-1).notes; };
    return { ...page, box, notes, give, sent, links: () => items.filter((item) => item.className.includes('is-link')).map((item) => item.title), says: () => page.parts['mynotes-says'].textContent };
  }

  it('keeps a question pasted with a link under it, and what was copied with a link', async () => {
    // "Is this a scam?" went without a word, and the reel was of the link alone (24 Dec 2026)
    for (const [words, link, line] of [
      ['Is this a scam? They want \u00a340 by Friday.\nhttps://shopa.example/parcel', 'https://shopa.example/parcel', 'Is this a scam? They want \u00a340 by Friday.'],
      ['https://shopa.example/parcel\r\n\r\nWhat do they want from me', 'https://shopa.example/parcel', 'What do they want from me'],
      ['Council Tax: how it works\nhttps://www.gov.uk/council-tax', 'https://www.gov.uk/council-tax', 'Council Tax: how it works'],
      ['https://www.gov.uk/council-tax', 'https://www.gov.uk/council-tax', '']
    ]) for (const type of ['paste', 'drop']) {
      const page = await emptyBox();
      try {
        await page.give(type, words);
        assert.deepEqual([page.links(), page.box.value], [[link], line], `${type}: ${words}`);
        assert.deepEqual(await page.sent(), [link, line].filter(Boolean));
      } finally {
        page.put();
      }
    }
  });

  it('puts a file of writing, and one link dropped after another, under what is there and not into it', async () => {
    // "What do they want me to pay?Dear Mrs Okafor", and two links as one address that is nowhere (24 Dec 2026)
    const page = await emptyBox();
    try {
      page.box.value = 'What do they want me to pay? ';
      page.box.selectionStart = page.box.selectionEnd = 6;   // wherever they left the caret
      await page.notes.file(new File(['Dear Mrs Okafor, your account is \u00a340 behind.'], 'letter.txt', { type: 'text/plain' }));
      assert.equal(page.box.value, 'What do they want me to pay?\nDear Mrs Okafor, your account is \u00a340 behind.');
      page.box.value = '';
      for (const link of ['https://example.com/one', 'https://example.org/two', 'https://example.net/three']) await page.give('drop', link);
      assert.deepEqual([page.links(), page.box.value], [['https://example.com/one'], 'https://example.org/two\nhttps://example.net/three']);
    } finally {
      page.put();
    }
  });

  it('says that a link is not opened with a photo or a document beside it, whichever came first', async () => {
    const { unopenedSays } = await import('../site/js/notes.js');
    assert.equal(unopenedSays('picture'), 'With a photo here, the link is not opened. Make a reel of each.');
    const pdf = () => new File([new TextEncoder().encode('%PDF-1.4\n'), new Uint8Array(2_000)], 'letter.pdf', { type: 'application/pdf' }), shut = unopenedSays('pdf');
    const page = await emptyBox();
    try {
      await page.notes.file(pdf());
      assert.equal(page.says(), 'letter.pdf added.', 'by itself, nothing is said of a link');
      await page.give('paste', 'https://shopa.example/refund');
      assert.equal(page.links().length, 1);
      assert.equal(page.says(), shut, 'in place of what was said of the file');
      page.parts['mynotes-says'].textContent = 'That is all the new reels for today.';
      for (const fn of page.heard['mynotes-box:input']) fn({});
      assert.equal(page.says(), 'That is all the new reels for today.', 'and never in place of anything else, as more is typed');
    } finally {
      page.put();
    }
    const other = await emptyBox();
    try {
      await other.give('paste', 'https://shopa.example/refund');
      assert.equal(other.says(), '');
      await other.notes.file(pdf());
      assert.equal(other.says(), `letter.pdf added. ${shut}`);
    } finally {
      other.put();
    }
  });

  it('names the file being sent, and how much of it has gone in tens, or not where the browser cannot tell', async () => {
    const { sendingSays } = await import('../site/js/notes.js');
    assert.equal(sendingSays('pdf', 0.99), 'Sending your PDF: 90%');
    assert.equal(sendingSays('picture', 0.25), 'Sending your photo: 20%');
    assert.equal(sendingSays('docx', null), 'Sending your document.');
  });

  // phones hunt F5, 18 Dec 2026: pressed with no signal before Cloudflare's script had loaded, the box said "That did not
  // work. Try again in a minute."
  it('says Make it pressed with no signal is for want of a signal, before the robot check has loaded', async () => {
    const { startNotes } = await import('../site/js/notes.js');
    const page = doorHome({ words: 'How do bees make honey?', cloudflare: false, online: false });
    try {
      startNotes('make', { first: true }).ready();
      await page.press();
      await until(() => page.parts['mynotes-says'].textContent !== 'One moment.');
      assert.equal(page.parts['mynotes-says'].textContent, 'You are not online. Check your internet, then try again.');
      assert.equal(page.parts['mynotes-box'].value, 'How do bees make honey?', 'and the words stay for a press once it is back');
    } finally {
      page.put();
    }
  });

  // access hunt F2, 18 Dec 2026: Make it is off while it asks, so the page itself had the keyboard after a refusal, and a
  // screen reader could be taken back to the top of the page
  it('puts the keyboard back on Make it after it is turned away, where it had let go of it', async () => {
    const { startNotes } = await import('../site/js/notes.js');
    const page = doorHome({ words: 'How do bees make honey?', online: false });
    try {
      startNotes('make', { first: true }).ready();
      globalThis.document.activeElement = globalThis.document.body;   // where a pressed button that goes off leaves it
      await page.press();
      await until(() => globalThis.document.activeElement === page.parts['mynotes-make']);
      assert.equal(globalThis.document.activeElement, page.parts['mynotes-make']);
    } finally {
      page.put();
    }
  });

  // tabs hunt F7, 18 Dec 2026: sent to /#ready once, the address kept it, and the page said "That is all the new reels for
  // today" again whenever it was opened again (a bookmark, history, tabs reopened the next day)
  it('says why it was sent to the reels that are ready once, with the line that fits, and takes the way to it out of the address', async () => {
    const { startMaking } = await import('../site/js/notes.js');
    for (const [hash, line] of [['#ready', /^That is all the new reels for today\. More from /], ['#hour', /^No more reels just now\./], ['#busy', /^Pixel Reel is busy\./], ['#check', /^$/], ['#paused', /^Sorry, Pixel Reel cannot make new reels just now\./], ['#make', /^$/], ['', /^$/]]) {
      const page = doorHome();
      const addresses = [];
      try {
        Object.assign(page.parts.mynotes, { hasAttribute: (name) => name === 'data-first', closest: (what) => (what === '[data-here]' ? { dataset: { here: 'on' } } : null) });
        page.parts['mynotes-says'].replaceChildren = function said(...parts) { this.textContent = parts.map((part) => (typeof part === 'string' ? part : part.textContent)).join(''); };
        globalThis.document.querySelector = () => null;
        Object.assign(globalThis.location, { hash, search: '?from=x' });
        Object.defineProperty(globalThis, 'history', { value: { replaceState: (state, title, to) => { addresses.push(to); } }, configurable: true, writable: true });
        startMaking();
        assert.match(page.parts['mynotes-says'].textContent, line, hash);
        assert.deepEqual(addresses, hash && hash !== '#make' ? ['/?from=x#make'] : [], `${hash}: the box's own place, and nothing more`);
      } finally {
        delete globalThis.history;
        page.put();
      }
    }
  });

  it('opens a reel whose own link is put in the box, and asks for nothing to be made', async () => {
    const { MADE_SAYS, startNotes } = await import('../site/js/notes.js'), reel = '/r/abcdefghijklmnopqrstuv';
    for (const words of [`https://reels.example${reel}`, `reels.example${reel}`, `www.reels.example${reel}`, `Look at this https://reels.example${reel}`]) {
      const asked = [], opened = [], page = doorHome({ words, fetch: async (url, init) => { if (init?.method === 'POST') asked.push(url); throw new TypeError('Failed to fetch'); } });
      try {
        page.parts['mynotes-says'].replaceChildren = function said(...parts) { holdsWords.replaceChildren.call(this, ...parts); this.textContent = this.wrote = parts.map((part) => (typeof part === 'string' ? part : part.href ? `[${part.textContent} ${part.href}]` : part.textContent)).join(''); };
        Object.assign(globalThis.location, { host: 'reels.example', assign: (to) => opened.push(to) });
        startNotes('make', { first: true }).ready();
        assert.equal(page.parts['mynotes-says'].textContent, `${MADE_SAYS} [Watch it ${reel}]`, 'said before a press');
        await page.press();
        assert.deepEqual([opened, asked], [[reel], []], words);
        for (const fn of page.heard['window:pagehide'] ?? []) fn();
        assert.equal(page.parts['mynotes-box'].value, '', 'and it is not in the box for the next one');
        assert.equal(page.parts['mynotes-says'].textContent, '');
      } finally {
        page.put();
      }
    }
  });

  it('plays the question pressed on the wall of them, once, and only where it is kept ready', async () => {
    const { startMaking } = await import('../site/js/notes.js');
    const words = 'Why does popcorn pop?';
    for (const ready of [true, false]) {
      const asked = [], page = doorHome({ fetch: async (url, init) => { if (init?.method === 'POST') asked.push(JSON.parse(init.body)); else if (url === '/try?ready') return Response.json({ ready: ready ? [words] : [] }); throw new TypeError('Failed to fetch'); } });
      try {
        Object.assign(page.parts.mynotes, { hasAttribute: (name) => name === 'data-first', closest: (what) => (what === '[data-here]' ? { dataset: { here: 'on' } } : null) });
        globalThis.document.querySelector = () => null;
        page.parts['mynotes-make'].click = () => page.press();
        keepWords(globalThis.sessionStorage, WALL_ASKED, [words, 'why-does-popcorn-pop']);
        const root = globalThis.document.documentElement;
        root.dataset.curtain = 'wall';   // as boot.js has it
        startMaking();
        assert.equal(page.parts['mynotes-box'].value, words, 'it is in the box at once');
        assert.deepEqual(wordsAt(globalThis.sessionStorage, WALL_ASKED), [], 'and gone from the tab, so the page opened again plays nothing');
        for (let n = 0; ready && !asked.length && n < 300; n++) await new Promise((done) => { setTimeout(done, 10); });
        if (!ready) await new Promise((done) => { setTimeout(done, 40); });
        assert.deepEqual(asked.map((body) => body.notes), ready ? [[words]] : [], ready ? 'played' : 'one that would be made anew waits for a press');
        for (let n = 0; root.dataset.curtain && n < 100; n++) await new Promise((done) => { setTimeout(done, 10); });
        assert.equal(root.dataset.curtain, undefined, 'and the page is in sight again where the reel does not come');
      } finally {
        page.put();
      }
    }
  });

  it('has the keyboard as somebody with a mouse is sent to it from another page, and not on a phone or as the page is only opened', async () => {
    const { startMaking } = await import('../site/js/notes.js');
    for (const [hash, hover, takes] of [['#make', true, 1], ['#make', false, 0], ['', true, 0], ['#ready', true, 0]]) {
      const page = doorHome(), was = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia');
      let focused = 0;
      try {
        Object.assign(page.parts.mynotes, { hasAttribute: (name) => name === 'data-first', closest: (what) => (what === '[data-here]' ? { dataset: { here: 'on' } } : null), scrollIntoView() {} });
        page.parts['mynotes-box'].focus = () => { focused += 1; };
        globalThis.document.querySelector = () => null;
        Object.assign(globalThis.location, { hash });
        globalThis.innerHeight = 800;
        Object.defineProperty(globalThis, 'matchMedia', { value: (what) => ({ matches: what === '(hover: hover)' && hover, addEventListener() {} }), configurable: true, writable: true });
        startMaking();
        assert.equal(focused, takes, `${hash}, ${hover ? 'a mouse' : 'a finger'}`);
      } finally {
        delete globalThis.innerHeight;
        if (was) Object.defineProperty(globalThis, 'matchMedia', was); else delete globalThis.matchMedia;
        page.put();
      }
    }
  });

  // free-to-paying F7, 23 Dec 2026: where the browser button is asked to sign in, it opens the box with its page in it
  it('puts the page the browser button hands over in the box, for a press, and takes it out of the address', async () => {
    const { handedOver, startMaking } = await import('../site/js/notes.js');
    const tea = 'https://example.com/tea?cup=1&sugar=2';
    for (const [hash, kept, sent] of [
      [`#make=${encodeURIComponent(tea)}`, [], [tea]],
      [`#make=${encodeURIComponent(tea)}`, ['https://example.com/last-week'], [tea]],
      [`#make=${encodeURIComponent(tea)}`, ['Say it simply'], [tea, 'Say it simply']],
      ['#make=buy%20our%20tea', ['How do bees make honey?'], ['How do bees make honey?']]
    ]) {
      const asked = [], addresses = [];
      const page = doorHome({ fetch: async (url, init) => { if (init?.method === 'POST') asked.push(JSON.parse(init.body)); throw new TypeError('Failed to fetch'); } });
      try {
        Object.assign(page.parts.mynotes, { hasAttribute: (name) => name === 'data-first', closest: (what) => (what === '[data-here]' ? { dataset: { here: 'on' } } : null) });
        globalThis.document.querySelector = () => null;
        writeNotes(globalThis.sessionStorage, 'make', kept);
        Object.assign(globalThis.location, { hash });
        Object.defineProperty(globalThis, 'history', { value: { replaceState: (state, title, to) => { addresses.push(to); } }, configurable: true, writable: true });
        startMaking();
        await new Promise((done) => { setTimeout(done, 5); });
        assert.deepEqual(asked, [], 'nothing is made until Make it is pressed');
        assert.deepEqual(addresses, sent[0] === tea ? ['/#make'] : [], 'opened again, it is not put back');
        await page.press();
        for (let n = 0; !asked.length && n < 300; n++) await new Promise((done) => { setTimeout(done, 10); });   // until it is asked for: 20 ms was not always enough on a busy machine
        assert.deepEqual(asked.map((body) => body.notes), [sent], `${hash} over ${kept}`);
      } finally {
        delete globalThis.history;
        page.put();
      }
    }
    assert.equal(handedOver('#make'), null);
    assert.equal(handedOver('#make=javascript%3Aalert(1)'), null, 'a link, and nothing else');
  });

  // walked 23 Dec 2026: they paid because they wanted one more, and came back to an empty box: their question was still beside the reel
  it('has the question they were told no to beside a reel, once they have paid for more, and makes nothing until Make it', async () => {
    const { startNotes } = await import('../site/js/notes.js');
    const REEL = 'abcdefghijklmnopqrstuv', ASKED = 'Can a boat have the same name as mine?';
    const refuses = async () => Response.json({ error: 'That is all your new reels for this month.', account: true, full: true }, { status: 429 });
    for (const [hash, there] of [['#paid=yes', ASKED], ['', '']]) {
      const asked = [], kept = storage();
      const beside = doorHome({ fetch: refuses });
      try {
        globalThis.sessionStorage = kept;
        writeNotes(kept, REEL, [ASKED]);
        startNotes(REEL).ready();
        await beside.press();
        for (let i = 0; i < 40 && !kept.getItem('pixelreel-short'); i += 1) await new Promise((done) => { setTimeout(done, 5); });   // the refusal comes back
        assert.deepEqual([readNotes(kept, REEL), JSON.parse(kept.getItem('pixelreel-short'))?.id], [[ASKED], REEL], 'left beside the reel as they go');
      } finally {
        beside.put();
      }
      const home = doorHome({ fetch: async (url, init) => { if (init?.method === 'POST') asked.push(url); throw new TypeError('Failed to fetch'); } });
      try {
        globalThis.sessionStorage = kept;
        globalThis.location.hash = hash;
        startNotes('make', { first: true }).ready();
        await new Promise((done) => { setTimeout(done, 5); });
        assert.equal(home.parts['mynotes-box'].value, there, hash || 'come back to without paying, it is still beside the reel');
        assert.deepEqual(asked, [], 'nothing is made until Make it is pressed');
      } finally {
        home.put();
      }
    }
  });

  it('sells nothing, and says that nothing is kept that is not, under who to ring', async () => {
    // "i want to die" had "Get more now" under it, on the way to the plans; and words that are kept nowhere were said to be kept for later (25 Dec 2026)
    const { startNotes } = await import('../site/js/notes.js');
    const USED = { error: 'That is all your new reels for this month.', account: true, full: true }, PAUSED = { error: PAUSED_SAYS, full: true, paused: true };
    for (const [words, answer, says, sells] of [
      ['How do bees make honey?', USED, USED.error, ['/plans']], ['i want to die', USED, USED.error, []], ['my husband hits me', USED, USED.error, []],
      ['How do bees make honey?', PAUSED, `${PAUSED_SAYS} ${KEPT_SAYS}`, []], ['i want to die', PAUSED, PAUSED_SAYS, []], ['my husband hits me', PAUSED, PAUSED_SAYS, []]
    ]) {
      const page = doorHome({ words, fetch: async (_url, init) => { if (init?.method === 'POST') return Response.json(answer, { status: 429 }); throw new TypeError('Failed to fetch'); } }), line = page.parts['mynotes-says'], put = [];
      try {
        const urgent = Object.assign(globalThis.document.createElement('p'), { hidden: true, replaceChildren() {} });
        page.parts['mynotes-urgent'] = Object.assign(urgent, { ownerDocument: { ...globalThis.document, documentElement: { ...globalThis.document.documentElement, toggleAttribute() {} } } });
        page.parts.account.dataset.till = '';
        const saying = (...what) => put.push(...what);
        Object.assign(line, { append: saying, replaceChildren: (...what) => { put.length = 0; put.push(...what); } });
        startNotes('make', { first: true }).ready();
        for (let i = 0; i < 3 && !put.length && !line.textContent.startsWith('Sorry') && !line.textContent.startsWith('That is'); i += 1) {
          await page.press();
          for (let n = 0; n < 40; n += 1) await new Promise((done) => { setTimeout(done, 2); });
        }
        const said = [line.textContent, ...put].map((one) => (typeof one === 'string' ? one : one.textContent)).join('');
        assert.ok(said.includes(says) && said.includes(KEPT_SAYS) === says.includes(KEPT_SAYS), `${words}: ${said}`);
        assert.deepEqual([urgent.hidden, put.filter((one) => one.href === '/plans').map((one) => one.href)], [words.startsWith('How'), sells], words);
      } finally { page.put(); }
    }
  });

  // fresh eyes 10, 23 Dec 2026: back from signing in, the box was empty and said "One moment.", as if the question had been lost
  it('shows the question sent until its reel\'s page is here, for nobody to type over, and has none of it to come back to', async () => {
    const { startNotes } = await import('../site/js/notes.js');
    const ASKED = 'Why do bees dance?', went = [];
    const page = doorHome({ words: ASKED, fetch: async (url, init) => { if (init?.method === 'POST') return Response.json({ id: 'abcdefghijklmnopqrstuv', watch: '/r/abcdefghijklmnopqrstuv' }); throw new TypeError('Failed to fetch'); } });
    try {
      Object.assign(globalThis.location, { assign: (to) => went.push(to) });
      const box = page.parts['mynotes-box'];
      startNotes('make', { first: true }).ready();
      await page.press();
      for (let i = 0; i < 40 && !went.length; i += 1) await new Promise((done) => { setTimeout(done, 5); });
      assert.deepEqual(went, ['/r/abcdefghijklmnopqrstuv']);
      assert.deepEqual([box.value, box.readOnly, page.parts['mynotes-make'].disabled], [ASKED, true, true], 'still in sight, and not to be sent twice');
      assert.deepEqual(readNotes(globalThis.localStorage, 'make'), [], 'though it is kept there no longer');
      for (const fn of page.heard['window:pagehide']) fn();
      assert.deepEqual([box.value, box.readOnly], ['', false], 'come back to with Back, the box is ready for the next');
    } finally {
      page.put();
    }
  });

  // tabs hunt F8, 18 Dec 2026: a phone reloaded the tab, and the box came back with "what is in this picture" in it, no
  // photo, and nothing said, ready to make a reel about a photo that was not there
  it('says a photo or document given before the tab reloaded was not kept, once, as its words were', async () => {
    const { startNotes, droppedSays } = await import('../site/js/notes.js');
    assert.equal(droppedSays('picture'), 'Your photo was not kept. Add it again.');
    assert.equal(droppedSays('pdf'), 'Your PDF was not kept. Add it again.');
    assert.equal(droppedSays('docx'), 'Your document was not kept. Add it again.');
    const tab = storage();   // this tab's own (sessionStorage), which a reload keeps
    const had = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
    Object.defineProperty(globalThis, 'sessionStorage', { value: tab, configurable: true, writable: true });
    const open = (words) => {
      const page = doorHome({ words });
      const notes = startNotes('make', { first: true });
      notes.ready();
      return { page, notes };
    };
    let page = null, notes;
    try {
      ({ page, notes } = open('what is in this picture'));
      assert.equal(page.parts['mynotes-says'].textContent, '', 'nothing given, nothing said');
      const photo = new File([Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0])], 'IMG_0412.jpg', { type: 'image/jpeg' });
      Object.defineProperty(globalThis, 'createImageBitmap', { value: async () => ({ width: 40, height: 30, close() {} }), configurable: true, writable: true });
      await notes.file(photo);
      assert.equal(page.parts['mynotes-says'].textContent, 'Photo added. More pages? Add them too.');
      page.put();
      ({ page, notes } = open('what is in this picture'));   // reloaded: the words come back, the photo cannot
      assert.equal(page.parts['mynotes-says'].textContent, 'Your photo was not kept. Add it again.');
      page.put();
      ({ page, notes } = open('what is in this picture'));   // and again: it was said
      assert.equal(page.parts['mynotes-says'].textContent, '');
      const pdf = new File([new TextEncoder().encode('%PDF-1.4\n'), new Uint8Array(2_000)], 'letter.pdf', { type: 'application/pdf' });
      await notes.file(pdf);
      for (const press of page.heard['button:click']) press();   // its X
      page.put();
      ({ page } = open('what is in this picture'));
      assert.equal(page.parts['mynotes-says'].textContent, '', 'one taken out with its X is not missed');
      page.put();
      page = null;
    } finally {
      delete globalThis.createImageBitmap;
      if (had) Object.defineProperty(globalThis, 'sessionStorage', had); else delete globalThis.sessionStorage;
      page?.put();
    }
  });

  // a text message shared from a phone lost all its words to the link on its last line, and a reel was used up on the link (24 Dec 2026)
  it('sends all of what a phone shared, the words over a link on a line of its own too', async () => {
    const { startNotes } = await import('../site/js/notes.js'), link = 'https://example.org/x1', page = doorHome(), had = Object.getOwnPropertyDescriptor(globalThis, 'fetch'), sent = [];
    globalThis.fetch = async (at, init) => { if (init?.method === 'POST' && String(at) === '/try') sent.push(JSON.parse(init.body).notes); throw new Error('no reel is made here'); };
    try {
      const notes = startNotes('make', { first: true });
      notes.ready();
      const shared = [[link, [link]], [`Fracture clinic, Tue 4 Feb, 9:30am.\nTo change it go to:\n${link}`, [link, 'Fracture clinic, Tue 4 Feb, 9:30am.\nTo change it go to:']], [`Your operation is on 4 February. Our notice is at ${link}`, [`Your operation is on 4 February. Our notice is at ${link}`]]];
      for (const [words] of shared) {
        const before = sent.length;
        notes.add(words, { andMake: true });
        for (let i = 0; i < 40 && sent.length === before; i += 1) await new Promise((done) => { setTimeout(done, 5); });
        await new Promise((done) => { setTimeout(done, 5); });
      }
      assert.deepEqual(sent, shared.map(([, all]) => all));
    } finally {
      Object.defineProperty(globalThis, 'fetch', had);
      page.put();
    }
  });

  // what was written with a photo shared from a phone was thrown away, and a reel made of the photo alone (24 Dec 2026)
  it('sends the words a phone shared with a photo beside it, and has them in the box with one that waits there', async () => {
    const { startNotes } = await import('../site/js/notes.js'), words = 'What does the second page mean? Is it for my mum?', pdf = () => new File([new TextEncoder().encode('%PDF-1.4\n a letter')], 'letter.pdf', { type: 'application/pdf' });
    const page = doorHome(), had = Object.getOwnPropertyDescriptor(globalThis, 'XMLHttpRequest'), sent = [], box = page.parts['mynotes-box'];
    Object.defineProperty(globalThis, 'XMLHttpRequest', { configurable: true, writable: true, value: class { constructor() { this.upload = {}; } open() { /* nowhere */ } setRequestHeader() { /* none needed */ } send(body) { sent.push(JSON.parse(body)); setTimeout(() => this.onerror?.(new Error('no signal')), 0); } abort() { this.onabort?.(); } } });
    const share = async (given) => {
      const before = sent.length;
      await notes.file(pdf(), { ...given, andMake: true });
      for (let i = 0; i < 40 && sent.length === before; i += 1) await new Promise((done) => { setTimeout(done, 5); });
      await new Promise((done) => { setTimeout(done, 10); });
      return sent.at(-1);
    };
    const notes = startNotes('make', { first: true });
    try {
      notes.ready();
      const one = await share({ words });
      assert.deepEqual([one.notes, Boolean(one.file?.data)], [[words], true]);
      assert.equal(box.value, words, 'and they are in the box when it could not be sent, with the letter');
      box.value = 'My own question';
      assert.deepEqual((await share({ words })).notes, [words], 'a reel of its own still, with nothing of what was in the box');
      assert.equal(box.value, words, 'its own words wait with it, as a shared letter does');
      assert.deepEqual((await share({})).notes ?? [], [], 'and none where none came');
      assert.equal(box.value, '');
      assert.match(JSON.stringify(readNotes(globalThis.sessionStorage, 'make:under')), /My own question/, 'and what was typed is kept to one side, not lost');
    } finally {
      if (had) Object.defineProperty(globalThis, 'XMLHttpRequest', had); else delete globalThis.XMLHttpRequest;
      page.put();
    }
  });

  // a photo of a council tax letter too blurred to read: reels said the wrong day and the wrong amount as plain facts (24 Dec 2026)
  it('says a photo is too blurred to be sure of, before a reel is spent on it, and makes none of one shared from a phone', async () => {
    const { blurredSays, startNotes } = await import('../site/js/notes.js'), wrongly = 'A date or an amount may be read wrongly. Add a clearer one if you can.';
    assert.equal(blurredSays(1, [1]), `Photo added, but it is blurred. ${wrongly}`);
    assert.equal(blurredSays(2, [2]), `2 photos added, but page 2 is blurred. ${wrongly}`);
    assert.equal(blurredSays(4, [1, 3, 4]), `4 photos added, but pages 1, 3 and 4 are blurred. ${wrongly}`);
    const page = doorHome(), clear = printed(), soft = printed({ blur: 5 }), { document } = globalThis, make = document.createElement, had = Object.getOwnPropertyDescriptor(globalThis, 'createImageBitmap');
    Object.defineProperty(globalThis, 'createImageBitmap', { configurable: true, value: async (file) => ({ name: file.name, width: 1100, height: 1500, close() {} }) });
    document.createElement = (tag) => {
      if (tag !== 'canvas') return make.call(document, tag);
      let shown = null;
      const canvas = Object.assign(make.call(document, 'div'), { getContext: () => ({ fillRect() {}, drawImage: (picture) => { shown = picture; }, getImageData: () => (/soft/.test(shown.name) ? soft : clear) }), toBlob: (done) => done(new File([new Uint8Array(3_000)], 'joined.jpg', { type: 'image/jpeg' })), setAttribute() {} });
      return canvas;
    };
    const says = () => page.parts['mynotes-says'].textContent, jpg = (name) => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]), new Uint8Array(2_000)], name, { type: 'image/jpeg' });
    try {
      const notes = startNotes('make', { first: true });
      notes.ready();
      await notes.file(jpg('soft.jpg'), { andMake: true });
      assert.equal(says(), blurredSays(1, [1]), 'said, and no reel begun');
      assert.equal(page.parts['mynotes-make'].disabled, false, 'though they may still make it');
      await notes.file(jpg('clear.jpg'));
      assert.equal(says(), '2 photos added, read together as pages 1 and 2.', 'a clearer one beside it, and nothing said of the first again');
      await notes.file(jpg('soft too.jpg'), { more: [jpg('clear.jpg')], left: ['page 5.jpg'] });
      assert.equal(says(), `${blurredSays(4, [3])} One document for a reel, or up to 4 photos. "page 5.jpg" was not added.`);
    } finally {
      document.createElement = make;
      if (had) Object.defineProperty(globalThis, 'createImageBitmap', had); else delete globalThis.createImageBitmap;
      page.put();
    }
  });

  // six pages of a letter shared from a phone, and four went in; a long one lost its last line, "Reply by Friday". Both were made into a reel at once, and nobody was told (24 Dec 2026)
  it('makes nothing yet of what a phone shared where not all of it went in, and says so with the rest in the box, ready to make', async () => {
    const { cutShort, leftOutSays, startNotes } = await import('../site/js/notes.js'), asked = [];
    for (const had of ['', 'My own question']) {
      const page = doorHome({ fetch: (to) => { if (String(to) === '/try') asked.push(to); return /reader/.test(to) ? Promise.resolve({ ok: false }) : new Promise(() => {}); } }), { document } = globalThis, make = document.createElement, was = Object.getOwnPropertyDescriptor(globalThis, 'createImageBitmap');   // the pen has no reader here, and leaves the photos as they are
      const XHR = Object.getOwnPropertyDescriptor(globalThis, 'XMLHttpRequest'), clear = printed(), jpg = (name) => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]), new Uint8Array(2_000)], name, { type: 'image/jpeg' });
      Object.defineProperty(globalThis, 'XMLHttpRequest', { configurable: true, writable: true, value: class { constructor() { this.upload = {}; asked.push('sent'); } open() { /* nowhere */ } setRequestHeader() { /* none needed */ } send() { /* never answered */ } } });
      Object.defineProperty(globalThis, 'createImageBitmap', { configurable: true, value: async (file) => ({ name: file.name, width: 1100, height: 1500, close() {} }) });
      document.createElement = (tag) => (tag !== 'canvas' ? make.call(document, tag) : Object.assign(make.call(document, 'div'), { getContext: () => ({ fillRect() {}, drawImage() {}, getImageData: () => clear }), toBlob: (done) => done(new File([new Uint8Array(500)], 'joined.jpg', { type: 'image/jpeg' })) }));
      const says = () => page.parts['mynotes-says'].textContent, box = page.parts['mynotes-box'], wait = () => new Promise((done) => { setTimeout(done, 40); });
      try {
        const notes = startNotes('make', { first: true });
        notes.ready();
        box.value = had;
        await notes.file(jpg('page 1.jpg'), { more: [2, 3, 4, 5, 6].map((n) => jpg(`page ${n}.jpg`)), words: 'What must I do?', andMake: true });
        await wait();
        assert.deepEqual([asked, says().startsWith(leftOutSays(['page 5.jpg', 'page 6.jpg'])), box.value, page.parts['mynotes-make'].disabled], [[], true, 'What must I do?', false]);
        assert.equal(/My own question/.test(JSON.stringify(readNotes(globalThis.sessionStorage, 'make:under'))), Boolean(had), 'what was there waits to one side');
        const letter = `${'Dear tenant, this is about your rent and your heating. '.repeat(1300)}Reply by Friday.`;
        notes.add(letter, { andMake: true });
        await wait();
        assert.deepEqual([asked, says().startsWith(cutShort(true)), page.parts['mynotes-make'].disabled], [[], true, false]);
        assert.ok(box.value.length > 50_000 && letter.startsWith(box.value.slice(0, 200)), 'with as much of it as goes in');
        notes.add('Dear tenant, reply by Friday.', { andMake: true });   // all of a shorter one goes in, and is made at once as ever
        await wait();
        assert.deepEqual([asked.length, box.value], [1, 'Dear tenant, reply by Friday.']);
      } finally {
        asked.length = 0;
        document.createElement = make;
        for (const [name, old] of [['createImageBitmap', was], ['XMLHttpRequest', XHR]]) if (old) Object.defineProperty(globalThis, name, old); else delete globalThis[name];
        page.put();
      }
    }
  });

  // the words of a message shared from a phone were in no box and on no device until its reel was refused, and gone if the page was (24 Dec 2026)
  it('puts what a phone shared in the box and keeps it there, as typed words are, from before it is asked for, with their own words to one side', async () => {
    const { startNotes, readNotes } = await import('../site/js/notes.js'), letter = 'Dear Mr Hill, your operation is on 4 February.\nDo not eat after midnight.';
    for (const had of ['', 'My own question']) {
      let asked = null;
      const page = doorHome({ fetch: (to) => { if (String(to) === '/try') asked = { box: page.parts['mynotes-box'].value, kept: readNotes(globalThis.sessionStorage, 'make'), under: readNotes(globalThis.sessionStorage, 'make:under') }; return new Promise(() => { /* never answered: the page is dropped */ }); } });
      try {
        const notes = startNotes('make', { first: true });
        notes.ready();
        page.parts['mynotes-box'].value = had;
        notes.add(letter, { andMake: true });
        for (let i = 0; i < 40 && !asked; i += 1) await new Promise((done) => { setTimeout(done, 5); });
        assert.deepEqual(asked, { box: letter, kept: [letter], under: had ? [had] : [] }, 'and nothing of theirs is lost');
      } finally { page.put(); }
    }
  });

  it('keeps how many photos are in the box through a sign-in, and takes no more than there is room for after it', async () => {
    const { fileBack, keepFileAway, leftOutSays, startNotes } = await import('../site/js/notes.js');
    const jpg = (name) => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]), new Uint8Array(2_000)], name, { type: 'image/jpeg' });
    const tab = storage(), had = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
    assert.equal(await keepFileAway(tab, 'one', { file: jpg('letter.jpg'), type: 'image/jpeg', name: 'letter.jpg' }), true);
    assert.equal('photos' in fileBack(tab, 'one'), false, 'one photo is one photo');
    await keepFileAway(tab, 'make', { file: jpg('page 1.jpg'), type: 'image/jpeg', name: 'page 1.jpg', photos: 4 });
    Object.defineProperty(globalThis, 'sessionStorage', { value: tab, configurable: true, writable: true });
    const page = doorHome();
    try {
      const notes = startNotes('make', { first: true });
      notes.ready();
      assert.equal(page.parts['mynotes-says'].textContent, '4 photos added, read together as pages 1 to 4.');
      await notes.file(jpg('page 5.jpg'));
      assert.equal(page.parts['mynotes-says'].textContent, leftOutSays(['page 5.jpg']), 'the four stay as they were');
    } finally {
      page.put();
      if (had) Object.defineProperty(globalThis, 'sessionStorage', had); else delete globalThis.sessionStorage;
    }
  });

  // free-to-paying F11, 23 Dec 2026: somebody with a photo of a letter in the box pressed Continue with Google, which leaves the
  // page, and came back to their words without it, Make it lit, and one of their five reels spent on a question with no letter
  it('has the photo still in the box after a sign-in with Google, and makes nothing at the first press where it is gone', async () => {
    const { droppedSays, startNotes } = await import('../site/js/notes.js');
    const tab = storage(), asked = [], sent = [], went = [], were = ['sessionStorage', 'createImageBitmap', 'XMLHttpRequest'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    const set = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    set('sessionStorage', tab);
    set('createImageBitmap', async () => ({ width: 40, height: 30, close() {} }));
    set('XMLHttpRequest', class { constructor() { this.upload = {}; } open() {} setRequestHeader() {} abort() {} send(body) { sent.push(body); this.onerror?.(); } });
    const open = (words) => {
      const page = doorHome({ words, fetch: async (url, given) => { if (url === '/try' && given?.method === 'POST') asked.push(given.body); throw new TypeError('Failed to fetch'); } });
      Object.assign(globalThis.location, { assign: (to) => went.push(to) });
      const notes = startNotes('make', { first: true });
      notes.ready();
      return { page, notes, says: () => page.parts['mynotes-says'].textContent };
    };
    const google = async (page, more = {}) => {
      let held = false;
      for (const fn of page.heard['account-google:click']) await fn({ currentTarget: { href: '/account/google?back=%2F%23make' }, preventDefault() { held = true; }, ...more });
      return held;
    };
    const words = 'what does this letter want me to do', letter = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, ...Array.from({ length: 70_000 }, (_, i) => i % 256)]);
    let now = null;
    const press = async () => {   // and what it sends has come back refused, however busy the machine
      await now.page.press();
      for (let i = 0; i < 200 && (i < 4 || /^(One moment|Sending)/.test(now.says())); i++) await new Promise((then) => { setTimeout(then, 10); });
    };
    try {
      now = open(words);
      assert.equal(await google(now.page), false, 'with nothing clipped on, the link is left to itself');
      await now.notes.file(new File([letter], 'IMG_0412.jpg', { type: 'image/jpeg' }));
      assert.equal(await google(now.page, { ctrlKey: true }), false, 'as is one opened in another tab');
      assert.deepEqual(went, []);
      assert.equal(await google(now.page), true);
      assert.deepEqual(went, ['/account/google?back=%2F%23make'], 'gone to Google once the photo is kept');
      now.page.put();

      now = open(words);   // back from Google
      assert.equal(now.says(), 'Photo added. More pages? Add them too.');
      assert.equal(tab.getItem('pixelreel-file-away:make'), null, 'and kept nowhere once it is back in the box');
      await press();
      assert.deepEqual([sent.length, asked.length], [1, 0], 'and it goes with the words');
      assert.deepEqual(Buffer.from(JSON.parse(sent[0]).file.data, 'base64'), Buffer.from(letter), 'the same photo, every byte of it');
      now.page.put();

      now = open(words);   // and where the tab was only reloaded, the photo is gone
      assert.equal(now.says(), droppedSays('picture'));
      now.page.parts['mynotes-says'].textContent = '';
      await press();
      assert.deepEqual([sent.length, asked.length, now.says()], [1, 0, droppedSays('picture')], 'the first press spends nothing, and says why');
      await press();
      assert.deepEqual([sent.length, asked.length], [1, 1], 'the next is theirs to make');
    } finally {
      now?.page.put();
      for (const [name, had] of were) { if (had) Object.defineProperty(globalThis, name, had); else delete globalThis[name]; }
    }
  });

  // a father typed how to tell his daughter he had lost his job and signed out, and it was in the box when she sat down (24 Dec 2026)
  for (const [who, theirs] of [['signs out in another tab', false], ['signs in there over whoever was', true]]) {
    it(`empties the box as somebody ${who}`, async () => {
      const { startNotes } = await import('../site/js/notes.js'), page = doorHome();
      try {
        keepWords(globalThis.sessionStorage, 'pixelreel-notes:make', ['How do I tell my daughter that I have lost my job'], { now: Date.now() - 5000, theirs });
        startNotes('make', { first: true }).ready();
        assert.equal(page.parts['mynotes-box'].value, 'How do I tell my daughter that I have lost my job');
        const said = `${Date.now()}${theirs ? ' theirs 0' : ''}`, hear = () => { for (const fn of page.heard['window:storage']) fn({ key: FORGOTTEN, newValue: said }); };
        hear();
        assert.notEqual(page.parts['mynotes-box'].value, '', 'nothing has been let go of yet');
        globalThis.localStorage.setItem(FORGOTTEN, said);
        hear();
        assert.deepEqual([page.parts['mynotes-box'].value, readNotes(globalThis.sessionStorage, 'make')], ['', []]);
      } finally { page.put(); }
    });
  }

  it('leaves a question in it that was typed before signing in over somebody else', async () => {
    const { startNotes } = await import('../site/js/notes.js'), page = doorHome();
    try {
      writeNotes(globalThis.sessionStorage, 'make', ['Why do cats purr?']);
      startNotes('make', { first: true }).ready();
      globalThis.localStorage.setItem(FORGOTTEN, '1 theirs 0');
      for (const fn of page.heard['window:storage']) fn({ key: FORGOTTEN, newValue: '1 theirs 0' });
      assert.equal(page.parts['mynotes-box'].value, 'Why do cats purr?');
    } finally { page.put(); }
  });

  it('makes the reel they pressed Make it for in the tab their email\'s link opens, whose box is empty, and says there what it is making', async () => {
    const { keepWanted, startNotes } = await import('../site/js/notes.js'), asked = [];
    const page = doorHome({ fetch: async (url, init) => { if (init?.method === 'POST' && url === '/try') asked.push(JSON.parse(init.body).notes); throw new TypeError('Failed to fetch'); } });
    try {
      const own = storage();   // the tab they pressed it in
      keepWanted(globalThis.localStorage, 'make', { notes: ['Why do cats purr?'], own });
      startNotes('make', { first: true }).ready();
      const signedIn = async (here) => { for (const fn of page.heard['window:pixelreel-account']) fn({ detail: { signedIn: true, here } }); await new Promise((done) => { setTimeout(done, 20); }); };
      page.parts['mynotes-add'].requestSubmit = () => page.press();
      page.parts.mynotes.getAttribute = () => null;
      await signedIn(false);
      assert.deepEqual([asked, page.parts['mynotes-box'].value], [[], ''], 'another tab that hears of it does nothing');
      claimWanted(tabWord(own), globalThis.localStorage);   // by the link, which has that tab's word (door.js)
      await signedIn(true);
      await until(() => asked.length);   // a busy computer is longer than a moment over it
      assert.deepEqual([asked, page.parts['mynotes-box'].value], [[['Why do cats purr?']], 'Why do cats purr?']);
    } finally { page.put(); }
  });

  // the box had just said that no page is opened beside a photo, and refused the photo for the link's sake
  it('takes a photo with a link beside it that nobody could read, and keeps what was shared with a photo that will not open', async () => {
    const { cannotRead, startNotes } = await import('../site/js/notes.js'), words = 'https://www.facebook.com/groups/1/posts/2', page = answered(words), put = sendsPhotos();
    try {
      const notes = startNotes('make', { first: true });
      notes.ready();
      await page.press();
      assert.deepEqual([page.sent, page.parts['mynotes-says'].textContent], [[], cannotRead(words)], 'by itself it is refused, for nothing');
      await notes.file(new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]), new Uint8Array(2_000)], 'letter.jpg', { type: 'image/jpeg' }));
      await page.press();
      await until(() => page.went.length);
      assert.deepEqual(page.sent.map(({ notes: said, file }) => [said, Boolean(file)]), [[[words], true]]);
      await new Promise((done) => { setTimeout(done, 100); });   // for the door, which asks who is signed in as its page opens
    } finally { put(); page.put(); }
    const again = answered('');
    try {
      const notes = startNotes('make', { first: true });
      notes.ready();
      await notes.file({ name: 'letter.jpg', type: 'image/jpeg', size: 15, arrayBuffer: async () => { throw new Error('gone'); } }, { andMake: true, words: 'Is this letter real? Mum got it today.' });
      assert.deepEqual([again.sent, again.parts['mynotes-box'].value], [[], 'Is this letter real? Mum got it today.']);
      assert.notEqual(again.parts['mynotes-says'].textContent, '');
      await new Promise((done) => { setTimeout(done, 100); });
    } finally { again.put(); globalThis.sessionStorage?.clear?.(); }
  });

  it('keeps nothing of somebody\'s own trouble while who to ring stands over it, and is empty for whoever presses Back', async () => {
    // on the family's tablet it was all there for whoever opened Pixel Reel next (24 Dec 2026)
    const { startNotes } = await import('../site/js/notes.js'), page = doorHome();
    try {
      const urgent = Object.assign(globalThis.document.createElement('p'), { hidden: true });   // over the box, for who to ring
      page.parts['mynotes-urgent'] = Object.assign(urgent, { ownerDocument: { ...globalThis.document, documentElement: { ...globalThis.document.documentElement, toggleAttribute() {} } } });
      startNotes('make', { first: true }).ready();
      const box = page.parts['mynotes-box'], type = async (words) => { box.value = words; for (const fn of page.heard['mynotes-box:input']) fn({}); await new Promise((done) => { setTimeout(done, 1700); }); };
      const leave = () => { for (const fn of page.heard['window:pagehide'] ?? []) fn({ persisted: true }); };
      await type('How do trams work');
      leave();
      assert.deepEqual([box.value, readNotes(globalThis.sessionStorage, 'make')], ['How do trams work', ['How do trams work']], 'an ordinary question is there as it was left');
      await type('my uncle keeps coming into my room');
      assert.equal(page.parts['mynotes-urgent'].hidden, false);
      assert.equal(globalThis.sessionStorage.getItem('pixelreel-notes:make'), null);
      leave();
      assert.deepEqual([box.value, page.parts['mynotes-urgent'].hidden], ['', true]);
    } finally { page.put(); }
  });

  it('has who to ring over the empty box of whoever stopped a reel that had it, for that page alone, and never a word of theirs', async () => {
    // a child pressed Stop and was left on the front page with an empty box and nobody to ring (24 Dec 2026)
    const { startNotes, stoppedRing } = await import('../site/js/notes.js'), { noteUrgent, urgentOf } = await import('../site/js/urgent.js'), tab = storage();
    for (const [ring, kept] of [['own-child', 'own-child'], ['harm', 'harm'], ['sign', 'sign'], [null, null], ['own-nothing', null], ['unsure', null]]) {
      stopAsked(tab, 'r1', { back: true }, ring);
      assert.deepEqual([stoppedRing(tab), stoppedRing(tab)], [kept, null], `${ring}: once`);
    }
    noteUrgent(tab, 'r1', 'own-child');
    stopAsked(tab, 'r1');
    assert.equal(urgentOf(tab, 'r1'), null, 'and the tab keeps nothing more of it');
    const page = doorHome();
    try {
      const urgent = Object.assign(globalThis.document.createElement('p'), { hidden: true });
      page.parts['mynotes-urgent'] = Object.assign(urgent, { ownerDocument: { ...globalThis.document, documentElement: { ...globalThis.document.documentElement, toggleAttribute() {} } } });
      stopAsked(globalThis.sessionStorage, 'r1', { back: true }, 'own-child');
      startNotes('make', { first: true }).ready();
      const box = page.parts['mynotes-box'], shows = () => [urgent.hidden, urgent.dataset.kind];
      assert.deepEqual([box.value, ...shows()], ['', false, 'own-child']);
      box.value = 'How do trams work';
      for (const fn of page.heard['mynotes-box:input']) fn({});
      await new Promise((done) => { setTimeout(done, 1700); });
      assert.deepEqual(shows(), [false, 'own-child'], 'and stays, whatever is typed next');
      for (const fn of page.heard['window:pagehide'] ?? []) fn({ persisted: true });
      assert.deepEqual([box.value, urgent.hidden], ['', true], 'but is not there for whoever presses Back');
    } finally { page.put(); }
    assert.match(readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8'), /stopAsked\(tabStorage\(\), id, stopped, own999 \? urgent : moment\.trouble && !moment\.quietly \? `own-\$\{moment\.trouble\}` : moment\.danger\);/);
  });

  it('has the helpline of the country chosen in the bar, as soon as it is chosen', async () => {
    // Scotland was chosen with who to ring over the box, and England's helpline stood there still (25 Dec 2026)
    const { startNotes } = await import('../site/js/notes.js'), page = doorHome();
    try {
      const doc = { ...globalThis.document, documentElement: { ...globalThis.document.documentElement, toggleAttribute() {} } }, make = () => ({ ...globalThis.document.createElement('p'), children: [], ownerDocument: doc, append(...parts) { this.children.push(...parts); }, replaceChildren(...parts) { this.children = parts; } });
      doc.createElement = make;
      const urgent = page.parts['mynotes-urgent'] = Object.assign(make(), { hidden: true });
      const wordsOf = (el) => (typeof el === 'string' ? el : `${el.textContent ?? ''}${(el.children ?? []).map(wordsOf).join('')}`), choose = (place) => { globalThis.localStorage.setItem('pixelreel-place', place); for (const fn of page.heard['window:place'] ?? []) fn({}); };
      choose('GB-ENG');
      stopAsked(globalThis.sessionStorage, 'r1', { back: true }, 'own-home');
      startNotes('make', { first: true }).ready();
      assert.match(wordsOf(urgent), /0808 2000 247/);
      choose('GB-SCT');
      assert.match(wordsOf(urgent), /0800 027 1234/);
      assert.doesNotMatch(wordsOf(urgent), /0808 2000 247/);
    } finally { page.put(); }
  });

  it('has one calm line over a school\'s letter that promises nobody is left out, and the numbers as soon as somebody speaks', async () => {
    // "In danger now? Call 999" stood over a letter about a trip to the zoo (24 Dec 2026)
    const { startNotes } = await import('../site/js/notes.js'), page = doorHome(), rings = [];
    try {
      page.parts['mynotes-urgent'] = Object.assign(globalThis.document.createElement('p'), { hidden: true, ownerDocument: { ...globalThis.document, documentElement: { ...globalThis.document.documentElement, toggleAttribute: (_, on) => rings.push(on) } } });
      startNotes('make', { first: true }).ready();
      const box = page.parts['mynotes-box'], over = page.parts['mynotes-urgent'], letter = 'The trip costs £9. No pupil will be left out if their parents cannot pay.';
      const type = async (words) => { box.value = words; for (const fn of page.heard['mynotes-box:input']) fn({}); await new Promise((done) => { setTimeout(done, 1700); }); return [over.hidden, over.dataset.kind, rings.at(-1), globalThis.sessionStorage.getItem('pixelreel-notes:make')]; };
      assert.deepEqual(await type(letter), [false, 'own-maybe', false, null], 'one line, and the words are kept nowhere yet');
      assert.deepEqual(await type(`${letter} Sam hides at break.`), [false, 'own-child', true, null]);
      assert.deepEqual(await type(letter), [false, 'own-maybe', false, null], 'and back');
      assert.deepEqual((await type('How do trams work')).slice(0, 3), [true, undefined, false]);
      // and the page of its reel is told, by its kind alone: it has not all of a long letter
      globalThis.fetch = async (path, asked) => (path === '/try' && asked?.body ? Response.json({ id: 'aaaaaaaaaaaa', key: 'k', watch: '/r/aaaaaaaaaaaa' }) : Response.json({ ready: [] }));
      globalThis.location.assign = () => {};
      box.value = letter;
      await page.press();
      for (let i = 0; i < 150 && !urgentOf(globalThis.sessionStorage, 'aaaaaaaaaaaa'); i += 1) await new Promise((done) => { setTimeout(done, 20); });
      assert.equal(urgentOf(globalThis.sessionStorage, 'aaaaaaaaaaaa'), 'own-promised', page.parts['mynotes-says'].textContent);
    } finally { page.put(); }
  });

  it('reads a long page for who to ring a little at a time, and reads nothing twice as Make it is pressed', async () => {
    // read all at once, 60,000 letters of a diary left a phone deaf for seconds, as they stopped typing and again as they pressed (25 Dec 2026)
    const { startNotes } = await import('../site/js/notes.js'), page = doorHome(), { setTimeout: later } = globalThis, { normalize } = String.prototype;
    const WHO = ['my mum', 'he', 'she', 'my boss', 'our neighbour', 'my nan'], DID = ['forgot', 'bought', 'found', 'fixed', 'paid for'], WHAT = ['the car', 'dinner', 'the bus', 'some bread', 'the keys', 'a coat', 'a cake'];
    const chat = Array.from({ length: 800 }, (_, i) => `Me: ${WHO[i % 6]} ${DID[i % 5]} ${WHAT[i % 7]} at ${1 + (i % 12)} and I was tired${i % 11 ? '' : ' again'}`), hurt = [...chat.slice(0, 700), 'my dad hits me', ...chat.slice(700)].join('\n');
    let turns = 0, lines = 0;
    try {
      const over = page.parts['mynotes-urgent'] = Object.assign(globalThis.document.createElement('p'), { hidden: true, ownerDocument: { ...globalThis.document, documentElement: { ...globalThis.document.documentElement, toggleAttribute() {} } } });
      startNotes('make', { first: true }).ready();
      const box = page.parts['mynotes-box'];
      globalThis.setTimeout = (does, ms, ...rest) => { if (ms === 0) turns += 1; return later(does, ms, ...rest); };
      String.prototype.normalize = function (...how) { lines += 1; return normalize.apply(this, how); };   // each line is made plain first (urgent.js)
      const type = (words) => { box.value = words; turns = lines = 0; for (const fn of page.heard['mynotes-box:input']) fn({}); };
      const until = async (so) => { for (let i = 0; i < 1500 && !so(); i += 1) await new Promise((done) => { later(done, 10); }); return so(); };
      type(hurt);
      assert.ok(await until(() => !over.hidden), 'who to ring is there for a line in the middle of it');
      assert.equal(over.dataset.kind, 'own-child');
      assert.ok(turns >= 2, `the page had ${turns} turns of its own meanwhile`);
      assert.ok(lines > 200, `${lines} lines made plain`);
      globalThis.fetch = async (path, asked) => (path === '/try' && asked?.body ? Response.json({ id: 'bbbbbbbbbbbb', key: 'k', watch: '/r/bbbbbbbbbbbb' }) : Response.json({ ready: [] }));
      globalThis.location.assign = () => {};
      lines = 0;
      await page.press();
      assert.ok(await until(() => urgentOf(globalThis.sessionStorage, 'bbbbbbbbbbbb')), 'its reel\'s page is told');
      assert.ok(lines < 60, `${lines} lines made plain again`);
    } finally {
      globalThis.setTimeout = later;
      String.prototype.normalize = normalize;
      page.put();
    }
  });

  it('has read all of a long page before the service is asked, where Make it is pressed the moment it is pasted, and is alive meanwhile', async () => {
    const { startNotes } = await import('../site/js/notes.js'), page = doorHome(), { setTimeout: later } = globalThis, order = [];
    try {
      const over = page.parts['mynotes-urgent'] = Object.assign(globalThis.document.createElement('p'), { hidden: true, ownerDocument: { ...globalThis.document, documentElement: { ...globalThis.document.documentElement, toggleAttribute() {} } } });
      startNotes('make', { first: true }).ready();
      const box = page.parts['mynotes-box'];
      box.value = `${Array.from({ length: 900 }, (_, i) => `Me: she fixed ${i} cars and I was tired`).join('\n')}\nmy dad hits me`;
      for (const fn of page.heard['mynotes-box:input']) fn({});
      globalThis.setTimeout = (does, ms, ...rest) => { if (ms === 0) order.push(page.parts['mynotes-says'].textContent); return later(does, ms, ...rest); };
      globalThis.fetch = async (path, asked) => { if (path === '/try' && asked?.body) { order.push(`asked, ${over.dataset.kind}`); return Response.json({ id: 'cccccccccccc', key: 'k', watch: '/r/cccccccccccc' }); } return Response.json({ ready: [] }); };
      globalThis.location.assign = () => {};
      await page.press();
      for (let i = 0; i < 1500 && !urgentOf(globalThis.sessionStorage, 'cccccccccccc'); i += 1) await new Promise((done) => { later(done, 10); });
      assert.equal(urgentOf(globalThis.sessionStorage, 'cccccccccccc'), 'own-child', 'its reel\'s page is told');
      const asked = order.findIndex((one) => one.startsWith('asked'));
      assert.equal(order[asked], 'asked, own-child', 'who to ring is there first');
      assert.ok(asked >= 3 && order.slice(1, 3).every((said) => said === 'One moment.'), JSON.stringify(order.slice(0, 6)));
    } finally {
      globalThis.setTimeout = later;
      page.put();
    }
  });

  /** A home page whose box has a long chat in it, with a line of somebody's own trouble at its foot, told of as typed: { page, over, box, words, turns(), until }. */
  const longBox = async () => {
    const { startNotes } = await import('../site/js/notes.js'), page = doorHome(), words = `${Array.from({ length: 1500 }, (_, i) => `Me: she fixed ${i} cars and I was tired`).join('\n')}\nmy dad hits me`;
    const over = page.parts['mynotes-urgent'] = Object.assign(globalThis.document.createElement('p'), { hidden: true, ownerDocument: { ...globalThis.document, documentElement: { ...globalThis.document.documentElement, toggleAttribute() {} } } });
    const notes = startNotes('make', { first: true }), box = page.parts['mynotes-box'], until = async (so) => { for (let i = 0; i < 1500 && !so(); i += 1) await new Promise((done) => { setTimeout(done, 10); }); return so(); };
    notes.ready();
    globalThis.location.assign = () => {};
    return { page, notes, over, box, words, until, type: () => { box.value = words; for (const fn of page.heard['mynotes-box:input']) fn({}); } };
  };

  it('lets nobody type over a long page while it is read as Make it is pressed, so what is read is what is sent', async () => {
    // cleared as it said "One moment.", the page was sent and the empty box was listened to: nobody was told who to ring (a second reader, 25 Dec 2026)
    const { page, over, box, words, until, type } = await longBox(), { setTimeout: later } = globalThis, shut = [];
    try {
      type();
      globalThis.setTimeout = (does, ms, ...rest) => { if (ms === 0) later(() => shut.push(box.readOnly), 0); return later(does, ms, ...rest); };
      let sent = null;
      globalThis.fetch = async (path, asked) => { if (path === '/try' && asked?.body) { sent = [box.readOnly, over.dataset.kind, asked.body.includes(JSON.stringify(words).slice(1, -1).slice(-200))]; return Response.json({ id: 'dddddddddddd', key: 'k', watch: '/r/dddddddddddd' }); } return Response.json({ ready: [] }); };
      await page.press();
      assert.ok(await until(() => sent));
      assert.equal(shut[0], true, 'nobody types in it as it is read');
      assert.deepEqual(sent.slice(0, 2), [false, 'own-child'], 'nor is it shut a moment longer');
    } finally { globalThis.setTimeout = later; page.put(); }
  });

  it('reads the rest of a long page at once where the page is put away as it is read, and asks for its reel', async () => {
    // a page out of sight has about one turn a second: pressed, and the phone put down, the reel was asked for a minute later or never (a second reader, 25 Dec 2026)
    const { page, over, box, until, type } = await longBox(), { setTimeout: later } = globalThis, away = [];
    try {
      const { addEventListener: hears } = globalThis.document;
      globalThis.document.addEventListener = (what, does, ...how) => { if (what === 'visibilitychange') away.push(does); else hears?.(what, does, ...how); };
      type();
      globalThis.setTimeout = (does, ms, ...rest) => (ms === 0 ? later(() => {}, 0) : later(does, ms, ...rest));   // no turn comes by itself
      let sent = null;
      globalThis.fetch = async (path, asked) => { if (path === '/try' && asked?.body) { sent = [over.dataset.kind, box.readOnly]; return Response.json({ id: 'eeeeeeeeeeee', key: 'k', watch: '/r/eeeeeeeeeeee' }); } return Response.json({ ready: [] }); };
      const pressed = page.press();
      assert.ok(await until(() => away.length));
      assert.equal(sent, null);
      globalThis.document.hidden = true;
      globalThis.setTimeout = later;
      for (const does of [...away]) does();
      await pressed;
      assert.ok(await until(() => sent));
      assert.deepEqual([sent, away.length], [['own-child', false], 1], 'told once, however many turns it took');
    } finally { globalThis.setTimeout = later; page.put(); }
  });

  it('keeps nothing of a long page left before it was read to its end, where it shows who to ring', async () => {
    const { page, box, words, type } = await longBox();
    try {
      type();
      assert.deepEqual(readNotes(globalThis.sessionStorage, 'make'), [words], 'kept as it is typed');
      for (const fn of page.heard['window:pagehide'] ?? []) fn({ persisted: true });
      assert.deepEqual([readNotes(globalThis.sessionStorage, 'make'), box.value], [[], '']);
    } finally { page.put(); }
  });

  it('makes no reel of a photo or a PDF whose X is pressed while the long page beside it is read', async () => {
    const { page, notes, until, type } = await longBox(), had = Object.getOwnPropertyDescriptor(globalThis, 'XMLHttpRequest');
    let asked = 0;
    Object.defineProperty(globalThis, 'XMLHttpRequest', { configurable: true, writable: true, value: class { constructor() { this.upload = {}; asked += 1; } open() {} setRequestHeader() {} send() {} abort() { this.onabort?.(); } } });
    try {
      await notes.file(new File([new TextEncoder().encode('%PDF-1.4\n'), new Uint8Array(12_000)], 'letter.pdf', { type: 'application/pdf' }), {});
      type();
      const says = page.parts['mynotes-says'], pressed = page.press();
      assert.ok(await until(() => says.textContent === 'One moment.'));
      for (const press of page.heard['button:click']) press();   // its X
      await pressed;
      assert.ok(await until(() => !page.parts['mynotes-make'].disabled), 'and Make it is there again');
      assert.deepEqual([asked, says.textContent], [0, 'PDF removed.']);
    } finally {
      if (had) Object.defineProperty(globalThis, 'XMLHttpRequest', had); else delete globalThis.XMLHttpRequest;
      page.put();
    }
  });

  it('looks once at a page a keyboard puts in line by line, and not at every line of it', async () => {
    // a phone's own clipboard key: one change before, of all of it, and then two for each line. A thousand lines were looked at two thousand times, and held a slow phone for 23 seconds (25 Dec 2026)
    const { startNotes } = await import('../site/js/notes.js'), page = doorHome();
    try {
      startNotes('make', { first: true }).ready();
      const box = page.parts['mynotes-box'], beat = () => new Promise((done) => { setTimeout(done, 5); });
      let looks = 0, stopped = false;
      Object.defineProperty(box, 'scrollHeight', { get() { looks += 1; return 24; } });
      globalThis.getComputedStyle = () => ({ visibility: 'visible', fontSize: '20px', lineHeight: '24px', paddingTop: '0', paddingBottom: '0', borderTopWidth: '0', borderBottomWidth: '0' });
      const tell = (type, more = {}) => { stopped = false; for (const fn of page.heard[`mynotes-box:${type}`] ?? []) { if (!stopped) fn({ ...more, stopImmediatePropagation() { stopped = true; }, preventDefault() {} }); } };
      box.dispatchEvent = (e) => { tell(e.type); return true; };
      const byKeyboard = (words) => { tell('beforeinput', { inputType: 'insertText', data: words }); for (const line of words.split('\n')) { box.value += box.value ? `\n${line}` : line; tell('input', { inputType: 'insertText', data: line }); } };
      tell('beforeinput', { inputType: 'insertText', data: 'H' });
      box.value = 'H';
      tell('input', { inputType: 'insertText', data: 'H' });
      const one = looks;
      assert.ok(one > 0, 'a letter typed is looked at as it comes');
      box.value = '';
      looks = 0;
      const words = Array.from({ length: 300 }, (_, i) => `Me: my mum bought ${i} cakes`).join('\n');
      byKeyboard(words);
      assert.equal(looks, 0);
      await beat();
      assert.ok(looks > 0 && looks <= one * 2, `${looks} looks, where one letter takes ${one}`);
      assert.deepEqual([box.value, readNotes(globalThis.sessionStorage, 'make')], [words, [words]], 'and all of it is there and kept');
      // and where the browser lets it be, it is put in at once, as a paste is: over what is marked, and no more than there is room for
      let put = null, kept = false;
      Object.assign(box, { maxLength: 60, value: 'Is this true: that?', selectionStart: 14, selectionEnd: 18, setRangeText(said, from, to) { put = said; this.value = this.value.slice(0, from) + said + this.value.slice(to); } });
      for (const fn of page.heard['mynotes-box:beforeinput']) fn({ inputType: 'insertText', data: 'one line\nand another'.repeat(9), cancelable: true, preventDefault() { kept = true; } });
      assert.deepEqual([kept, put.length, box.value.length, box.value.slice(0, 23), box.value.at(-1)], [true, 45, 60, 'Is this true: one line\n', '?']);
      assert.deepEqual(readNotes(globalThis.sessionStorage, 'make'), [box.value], 'told of at once');
      box.value = words;
      looks = 0;
      tell('beforeinput', { inputType: 'insertText', data: '!' });
      box.value += '!';
      tell('input', { inputType: 'insertText', data: '!' });
      assert.deepEqual(readNotes(globalThis.sessionStorage, 'make'), [`${words}!`], 'and the next letter is looked at as it comes again');
    } finally { page.put(); }
  });

  it('lets go of a long page it is reading as soon as something else is in the box', async () => {
    const { startNotes } = await import('../site/js/notes.js'), page = doorHome();
    const long = `${Array.from({ length: 900 }, (_, i) => `Me: my mum bought ${i} cakes and I was tired`).join('\n')}\nmy dad hits me`;
    try {
      const over = page.parts['mynotes-urgent'] = Object.assign(globalThis.document.createElement('p'), { hidden: true, ownerDocument: { ...globalThis.document, documentElement: { ...globalThis.document.documentElement, toggleAttribute() {} } } });
      startNotes('make', { first: true }).ready();
      const type = (words) => { page.parts['mynotes-box'].value = words; for (const fn of page.heard['mynotes-box:input']) fn({}); };
      type(long);
      await new Promise((done) => { setTimeout(done, 905); });
      type('How do trams work');
      await new Promise((done) => { setTimeout(done, 1700); });
      assert.deepEqual([over.hidden, over.dataset.kind], [true, undefined], 'who to ring is never over the question after');
    } finally { page.put(); }
  });

  it('keeps nothing typed under a reel that is on no list, whatever the words are, till its maker puts it on one', async () => {
    // what a child typed under such a reel was there for whoever opened it next from the history (24 Dec 2026)
    const { startNotes } = await import('../site/js/notes.js'), page = doorHome();
    try {
      const film = { dataset: { away: '' } };
      globalThis.document.querySelector = (what) => (what === '.watch-in' ? film : null);
      startNotes('make', { first: true }).ready();
      const box = page.parts['mynotes-box'], type = async (words) => { box.value = words; for (const fn of page.heard['mynotes-box:input']) fn({}); await new Promise((done) => { setTimeout(done, 1700); }); };
      const leave = () => { for (const fn of page.heard['window:pagehide'] ?? []) fn({ persisted: true }); };
      await type('is it every week');
      assert.equal(globalThis.sessionStorage.getItem('pixelreel-notes:make'), null);
      leave();
      assert.equal(box.value, '', 'and it is empty for whoever presses Back');
      delete film.dataset.away;   // Keep it was pressed
      await type('and why are they curved');
      leave();
      assert.deepEqual([box.value, readNotes(globalThis.sessionStorage, 'make')], ['and why are they curved', ['and why are they curved']]);
    } finally { page.put(); }
  });
});

describe('Make it, with nothing in the box yet', () => {
  // flow round 1216f: drawn off, in the box's tint with a grey edge, every visitor and marker asked if it was broken.
  // Flow round 1216g: it waits for words, and the home page's line is lit, chosen over an outlined gold Make it
  it('waits for words, not off, until something is given, and gold still means it can make a reel', async () => {
    const { startNotes } = await import('../site/js/notes.js');
    const parts = {}, said = {}, classes = {}, heard = {};
    const part = (id) => ({
      id, value: '', placeholder: '', textContent: '', className: '', hidden: false, disabled: false, title: '', dataset: {}, style: {}, scrollTop: 0, scrollHeight: 40, offsetHeight: 40,
      classList: { toggle(name, on) { classes[`${id}:${name}`] = on; } }, setAttribute(name, value) { said[`${id}:${name}`] = value; }, hasAttribute: () => false, closest: () => null, querySelectorAll: () => [], getClientRects: () => [],
      replaceChildren() {}, append() {}, focus() {}, select() {}, scrollIntoView() {}, addEventListener(type, fn) { (heard[`${id}:${type}`] ??= []).push(fn); }
    });
    for (const id of ['mynotes', 'mynotes-list', 'mynotes-add', 'mynotes-box', 'mynotes-mic', 'mynotes-make', 'mynotes-says', 'mynotes-file', 'mynotes-files']) parts[id] = part(id);
    const was = ['document', 'getComputedStyle', 'addEventListener', 'MutationObserver', 'localStorage'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    Object.defineProperty(globalThis, 'localStorage', { value: storage(), configurable: true, writable: true });
    Object.assign(globalThis, {
      document: { getElementById: (id) => parts[id] ?? null, querySelectorAll: () => [], createElement: (tag) => part(tag), documentElement: { dataset: {} }, addEventListener() {} },
      getComputedStyle: () => ({ visibility: 'visible' }),
      addEventListener() {},
      MutationObserver: class { observe() {} }
    });
    const type = (words) => { parts['mynotes-box'].value = words; for (const fn of heard['mynotes-box:input']) fn({}); };
    try {
      startNotes('make', { first: true }).ready();
      assert.equal(classes['mynotes-make:is-empty'], true, 'empty, Make it waits for words');
      assert.equal(said['mynotes-make:aria-disabled'], 'true', 'though it cannot make a reel yet, and says so');
      type('Why do cats purr?');
      assert.equal(classes['mynotes-make:is-empty'], false, 'with words in, it no longer waits');
      assert.equal(said['mynotes-make:aria-disabled'], 'false', 'and is gold, ready to make a reel of them');
      type('https://www.youtube.com/watch?v=abc');
      assert.equal(classes['mynotes-make:is-empty'], false, 'a link that cannot be read is not waiting for words');
      assert.equal(said['mynotes-make:aria-disabled'], 'true', 'and is off: no reel can be made of it');
      type('   ');
      assert.equal(classes['mynotes-make:is-empty'], true, 'spaces alone are nothing given');
    } finally {
      for (const [name, had] of was) {
        if (had) Object.defineProperty(globalThis, name, had);
        else delete globalThis[name];
      }
    }
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.match(css, /\n\.mynotes-make\.is-empty:not\(:disabled\) \{ --bg: #fffcf2; --lip: #c9c4a3; --fg: #141b2d; --edge: #141b2d; \}/, 'a cream key framed in ink, not the box\'s grey');
    assert.match(css, /\n\.mynotes\[data-first\]:not\(\.is-listening\) \.mynotes-add:has\(\.mynotes-make\.is-empty:not\(:disabled\)\):not\(:focus-within\):not\(:root\[data-account="in"\] \*\) \{[^}]*var\(--gold\)/, 'and the home page\'s line lit in gold until it is pressed into: then the keyboard\'s blue alone, never two frames');
    assert.match(css, /\n\.mynotes\[data-first\] \.mynotes-add \{ margin: var\(--u\) calc\(var\(--u\) \* 3\) calc\(var\(--u\) \* 2\); \}/, 'with room for its gold kept, lit or not, so nothing moves, and the gold\'s edge the column\'s');
  });
});

describe('Ready to watch', () => {
  /**
   * Just enough of the home page for its box and its things to try (`words`) to wake in, in Node. A screen shows the first
   * four of those still in the list, as site.css does; each part keeps what is said to it. `asked` has each fetch.
   */
  function homePage(words) {
    const parts = {}, asked = [], heard = {};
    const part = (id) => ({
      id, value: '', placeholder: '', textContent: '', className: '', hidden: false, disabled: false, title: '', dataset: {}, style: {}, scrollTop: 0, scrollHeight: 40, offsetHeight: 40,
      classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, toggleAttribute() {}, hasAttribute: () => false, closest: () => null, querySelectorAll: () => [], getClientRects: () => [],
      replaceChildren() {}, append() {}, focus() {}, select() {}, scrollIntoView() {}, addEventListener(type, fn) { (heard[`${id}:${type}`] ??= []).push(fn); }
    });
    for (const id of ['mynotes', 'mynotes-list', 'mynotes-add', 'mynotes-box', 'mynotes-mic', 'mynotes-make', 'mynotes-says', 'mynotes-file', 'mynotes-files', 'mynotes-try', 'mynotes-try-title', 'mynotes-turn']) parts[id] = part(id);
    const items = words.map((text) => ({ text, there: true }));
    const shown = () => items.filter((li) => li.there).slice(0, 4);
    const buttons = items.map((li) => ({
      ...part('try'), dataset: { tryNote: li.text }, textContent: `${li.text} en`, get isConnected() { return li.there; },
      closest: (what) => (what === 'li' ? { remove() { li.there = false; } } : null),
      getClientRects: () => (li.there ? [{}] : []), seen: () => shown().includes(li)
    }));
    parts['mynotes-try'].querySelectorAll = () => buttons;
    const was = ['document', 'getComputedStyle', 'addEventListener', 'MutationObserver', 'localStorage', 'fetch'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    Object.defineProperty(globalThis, 'localStorage', { value: storage(), configurable: true, writable: true });
    Object.assign(globalThis, {
      document: { getElementById: (id) => parts[id] ?? null, querySelectorAll: () => [], createElement: (tag) => part(tag), documentElement: { dataset: {} }, addEventListener() {}, readyState: 'complete' },
      getComputedStyle: (one) => ({ visibility: one.seen?.() === false ? 'hidden' : 'visible' }),
      addEventListener() {},
      MutationObserver: class { observe() {} },
      fetch: async (url, options = {}) => { asked.push({ url, headers: options.headers ?? {} }); return { ok: true, json: async () => ({ paused: false, ready: [words[3]] }) }; }
    });
    const put = () => { for (const [name, had] of was) { if (had) Object.defineProperty(globalThis, name, had); else delete globalThis[name]; } };
    const offered = () => items.filter((li) => li.there).map((li) => li.text);
    const press = (at) => { for (const run of heard['try:click'].slice(at, at + 1)) run({ detail: 1, preventDefault() {} }); };
    return { parts, asked, offered, press, put };
  }
  const SIX = ['Why do cats knead blankets?', 'Why do songs get stuck in your head?', 'How does noise-cancelling work?', 'How does a plane stay up?', 'Why is the sea salty?', 'How do bees make honey?'];

  // bug hunt, 18 Dec 2026: with 7 of the 128 kept, all were offered, and a press of "songs" was refused again in the same words
  it('offers only the things to try the service says are kept for the visitor\'s place', async () => {
    const { startNotes } = await import('../site/js/notes.js');
    const page = homePage(SIX);
    try {
      const notes = startNotes('make', { first: true });
      notes.ready();
      page.asked.length = 0;
      notes.offer('That is all your new reels for this month.', { still: true, ready: [SIX[0], SIX[3], SIX[4], SIX[5], 'Why is yawning catching?'] });
      assert.deepEqual(page.offered(), [SIX[0], SIX[3], SIX[4], SIX[5]], 'the songs and noise-cancelling, which are not kept, go');
      assert.equal(page.parts['mynotes-try-title'].textContent, 'Ready to watch');
      assert.equal(page.parts['mynotes-try'].hidden, false);
      assert.equal(page.parts['mynotes-turn'].hidden, true, 'four, all on the screen: the arrow round has no others to bring up');
      assert.deepEqual(page.asked, [], 'told them, the service is not asked');
    } finally {
      page.put();
    }
  });

  it('goes, leaving the line alone, where none of them is kept', async () => {
    const { startNotes } = await import('../site/js/notes.js');
    const page = homePage(SIX);
    try {
      const notes = startNotes('make', { first: true });
      notes.ready();
      notes.offer('That is all the new reels for today.', { still: true, ready: [] });
      assert.deepEqual(page.offered(), []);
      assert.equal(page.parts['mynotes-try'].hidden, true);
      assert.equal(page.parts['mynotes-says'].textContent, 'That is all the new reels for today.');
    } finally {
      page.put();
    }
  });

  it('asks the service which are kept, for the visitor\'s place, where it was sent from a page with none', async () => {
    const { startNotes } = await import('../site/js/notes.js');
    const page = homePage(SIX);
    try {
      const notes = startNotes('make', { first: true });
      notes.ready();
      page.asked.length = 0;
      notes.offer('That is all the new reels for today.', { still: true });
      assert.deepEqual(page.offered(), SIX, 'all, until it says');
      assert.equal(page.asked.length, 1);
      assert.equal(page.asked[0].url, '/try?ready');
      assert.ok(page.asked[0].headers['x-reel-place'], 'with where the visitor is, as the reel would be asked for');
      await new Promise((done) => { setTimeout(done, 0); });
      assert.deepEqual(page.offered(), [SIX[3]], 'then only what it said');
      notes.offer('That is all the new reels for today.', { still: true });
      assert.equal(page.asked.length, 1, 'asked once');
    } finally {
      page.put();
    }
  });

  it('asks again at the next press where the service was too busy to say which are kept', async () => {
    // its refusal was kept as "none are", so until the page was loaded again each question pressed was only put in the box (25 Dec 2026)
    const { startNotes } = await import('../site/js/notes.js');
    const page = homePage(SIX), answers = globalThis.fetch, make = page.parts['mynotes-make'], settled = () => new Promise((done) => { setTimeout(done, 20); });
    let busy = true, played = 0;
    globalThis.fetch = async (url, options) => { const answer = await answers(url, options); return busy ? Response.json({ error: 'Too busy.' }, { status: 503 }) : answer; };
    make.click = () => { played++; };
    try {
      startNotes('make', { first: true }).ready();
      page.press(0);
      await settled();
      assert.deepEqual([page.parts['mynotes-box'].value, played], [SIX[0], 0], 'in the box, to be made');
      busy = false;
      page.press(3);
      await settled();
      assert.deepEqual([page.parts['mynotes-box'].value, played], [SIX[3], 1], 'and the next is asked about, and plays');
    } finally {
      globalThis.fetch = answers;
      page.put();
    }
  });

  // found by reading, 25 Dec 2026: the ask was kept for good, so where a line died half way every thing to try pressed after it was only put in the box, and none played
  it('plays one pressed after a line died before the service had said which are kept', async () => {
    const { startNotes } = await import('../site/js/notes.js');
    const page = homePage(SIX), answers = globalThis.fetch, { setTimeout: later, clearTimeout: never } = globalThis;
    const make = page.parts['mynotes-make'], asks = () => page.asked.filter(({ url }) => url === '/try?ready').length;
    const settled = async () => { for (let i = 0; i < 4; i++) await new Promise((done) => { setImmediate(done); }); };
    // a clock of its own, moved on by hand: node's loses count at a timer with no time named, as a press sets
    let now = 0, timers = [], dead = true, played = 0;
    const pass = async (ms) => {
      const until = now + ms;
      for (let next; (next = timers.filter(({ at }) => at <= until).sort((one, other) => one.at - other.at)[0]);) {
        timers = timers.filter((one) => one !== next);
        now = next.at;
        next.run();
        await settled();
      }
      now = until;
      await settled();
    };
    const press = (at) => { page.press(at); return pass(1); };
    Object.assign(globalThis, {
      setTimeout: (run, ms = 0) => { const one = { run, at: now + ms }; timers.push(one); return one; },
      clearTimeout: (one) => { timers = timers.filter((other) => other !== one); },
      fetch: (url, options = {}) => {
        const answer = answers(url, options);
        return dead ? new Promise((_, no) => { options.signal?.addEventListener('abort', () => no(Object.assign(new Error('stopped'), { name: 'AbortError' }))); }) : answer;
      }
    });
    make.click = () => { played++; };
    try {
      startNotes('make', { first: true }).ready();
      page.asked.length = 0;
      await press(0);
      dead = false;
      await pass(19_000);
      await press(2);
      assert.deepEqual([asks(), played], [1, 0], 'it may only be slow, so it is waited for');
      await pass(1_000);
      await press(3);
      assert.deepEqual([asks(), page.parts['mynotes-box'].value, played], [2, SIX[3], 1], 'then asked again, and the one pressed plays');
    } finally {
      Object.assign(globalThis, { setTimeout: later, clearTimeout: never });
      page.put();
    }
  });
});

describe('the box beside a reel still being made', () => {
  /** Just enough of a reel's page for the box (notesHtml) to wake in, in Node: each part keeps what is said to it. */
  function page() {
    const heard = new Map();
    const part = (id, more = {}) => ({
      id, value: '', placeholder: '', textContent: '', className: '', hidden: false, disabled: false, title: '', dataset: {}, style: {}, scrollTop: 0, scrollHeight: 40, offsetHeight: 40,
      classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, toggleAttribute() {}, hasAttribute: () => false, closest: () => null, querySelectorAll: () => [], getClientRects: () => [],
      ...holdsWords, append() {}, focus() {}, select() {}, scrollIntoView() {},
      addEventListener(type, run) {   // every listener, as a page keeps them, run in turn
        const key = `${id}:${type}`, had = heard.get(key);
        heard.set(key, had ? (event) => { had(event); run(event); } : run);
      },
      ...more
    });
    const parts = Object.fromEntries(['mynotes', 'mynotes-list', 'mynotes-add', 'mynotes-box', 'mynotes-mic', 'mynotes-make', 'mynotes-says', 'mynotes-file', 'mynotes-files'].map((id) => [id, part(id)]));
    parts['mynotes-make'].click = () => { parts['mynotes-make'].pressed = !parts['mynotes-make'].disabled; };   // a disabled button does nothing when pressed
    const document = {
      getElementById: (id) => parts[id] ?? null,
      querySelectorAll: () => [],
      createElement: (tag) => part(tag),
      documentElement: { dataset: {} },
      addEventListener(type, run) { heard.set(`document:${type}`, run); }
    };
    return { parts, heard, document };
  }

  const enter = () => { let stopped = false; return { key: 'Enter', preventDefault() { stopped = true; }, get stopped() { return stopped; } }; };

  it('says what a reel was asked beside it while it is made: from this tab, or as the home page kept it, and never a letter pasted in', async () => {
    const { askedFor, keepSaid, SAID_MAX, saidFor, sentFirst } = await import('../site/js/notes.js');
    const kept = () => { const has = new Map(); return { getItem: (key) => has.get(key) ?? null, setItem: (key, value) => has.set(key, value), removeItem: (key) => has.delete(key) }; };
    const tab = kept(), long = 'Why is the sky blue in the day but red when the sun goes down, and what colour is it on Mars?';
    keepSaid(tab, 'r2', [long]);   // the next reel, asked beside another, which the home page's box never held
    assert.equal(saidFor(tab, 'r2'), long, 'the whole question');
    assert.equal(saidFor(tab, 'r3'), '', 'not another reel\'s');
    sentFirst(tab, 'r3', [long]);
    assert.equal(saidFor(tab, 'r3'), long, 'as the home page\'s box kept it');
    assert.ok(askedFor(tab, 'r3').length < long.length, 'where its name is cut to the room a name has');
    keepSaid(tab, 'r4', [`${'why '.repeat(60)}?`]);
    assert.ok(saidFor(tab, 'r4').length <= SAID_MAX + 1, 'cut at a word when it is very long');
    keepSaid(tab, 'r5', ['Dear Customer,\nAccount number 1234']);
    assert.equal(saidFor(tab, 'r5'), '', 'a letter is not a question');
    keepSaid(tab, 'r6', ['https://www.gov.uk/check-if-you-need-tax-return']);
    assert.equal(saidFor(tab, 'r6'), 'Check if you need tax return, on gov.uk', 'a link by its page, never its address');
    assert.equal(saidFor(null, 'r1'), '', 'a browser that keeps nothing');
    // and it is that which is written across its picture (paintMaking), in letters anybody near could read: so never a letter's words there either
    assert.match(readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8'), /paintMaking\(px, \{[^\n]*words: said \|\| heading\.textContent, things: moment\.plays \? things : \[\],/);
  });

  it('puts the question in the panel beside a reel being made, which is called by it until the reel plays', async () => {
    const { waitSide } = await import('../site/js/notes.js');
    const was = Object.getOwnPropertyDescriptor(globalThis, 'document');
    const panel = { setAttribute(name, value) { this[name] = value; } }, title = { id: 'mynotes-wait-title', textContent: 'On its way' }, asked = { textContent: '', hidden: true };
    const side = { dataset: {}, querySelector: (one) => (one === '.mynotes-title' ? title : asked), closest: () => panel };
    globalThis.document = { getElementById: (id) => (id === 'mynotes-wait' ? side : null) };
    try {
      waitSide('', true);
      assert.deepEqual([title.textContent, asked.hidden, panel['aria-labelledby'], side.dataset.said], ['On its way', true, 'mynotes-wait-title', ''], 'a photo alone, say: nothing to repeat');
      waitSide('Why is the sky blue?', true);
      assert.deepEqual([title.textContent, asked.textContent, asked.hidden], ['You asked', 'Why is the sky blue?', false]);
      waitSide('Why is the sky blue?', false);
      assert.equal(panel['aria-labelledby'], 'mynotes-title', 'the box is the panel\'s own again');
      globalThis.document = { getElementById: () => null };
      waitSide('Why is the sky blue?', true);   // a page of a reel already made has no such part
    } finally {
      if (was) Object.defineProperty(globalThis, 'document', was);
      else delete globalThis.document;
    }
  });

  // whole-jobs bug hunt, 12 Dec 2026 (Sam): Enter in Ask more about it while the reel was still being made did nothing, and nothing was said.
  // 29 Dec 2026: it said to press again in a moment, and a few seconds on the line was gone and nothing was made: whoever had looked away never knew
  it('keeps the press when Make it is pressed before the reel can be followed, and makes the next as it can, unless its words have changed', async () => {
    const { startNotes, WAIT_SAYS } = await import('../site/js/notes.js');
    const { parts, heard, document } = page();
    const was = ['document', 'getComputedStyle', 'addEventListener', 'MutationObserver'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    Object.assign(globalThis, {
      document,
      getComputedStyle: () => ({ visibility: 'visible' }),
      addEventListener() {},
      MutationObserver: class { observe() {} }
    });
    try {
      let made = 0;
      parts['mynotes-add'].requestSubmit = () => { made++; };
      const notes = startNotes('r1');
      const box = parts['mynotes-box'], says = parts['mynotes-says'], make = parts['mynotes-make'];
      const submitted = async () => { heard.get('mynotes-add:submit')({ preventDefault() {} }); await new Promise((ok) => { setTimeout(ok, 0); }); };
      await submitted();
      assert.equal(says.textContent, '', 'with nothing written, nothing is next');
      box.value = 'make it shorter please';
      const press = enter();
      heard.get('mynotes-box:keydown')(press);
      assert.equal(press.stopped, true, 'no new line in the box');
      assert.equal(make.pressed, true, 'Enter is Make it');
      assert.equal(make.disabled, false);
      await submitted();
      assert.equal(says.textContent, WAIT_SAYS);
      assert.equal(box.value, 'make it shorter please', 'the words stay in the box');
      box.value = 'make it longer please';
      heard.get('mynotes-box:input')({});
      assert.equal(says.textContent, '', 'other words are not what it was pressed for, so none starts by itself');
      notes.ready();
      assert.equal(made, 0);
      make.pressed = undefined;
      heard.get('mynotes-box:keydown')(enter());
      assert.equal(make.pressed, true, 'and Enter presses Make it');
      // and with the words as they were
      const other = page(), said = other.parts['mynotes-says'];
      globalThis.document = other.document;
      other.parts['mynotes-add'].requestSubmit = () => { made++; };
      const again = startNotes('r2');
      other.parts['mynotes-box'].value = 'and on Mars?';
      other.heard.get('mynotes-add:submit')({ preventDefault() {} });
      await new Promise((ok) => { setTimeout(ok, 0); });
      assert.equal(said.textContent, WAIT_SAYS);
      again.ready();
      assert.equal(said.textContent, '', 'once it can be followed, the line has said what it had to');
      assert.equal(made, 1, 'and the next one starts by itself, once');
      again.ready();
      assert.equal(made, 1);
    } finally {
      for (const [name, had] of was) {
        if (had) Object.defineProperty(globalThis, name, had);
        else delete globalThis[name];
      }
    }
  });

  it('asks whoever must sign in for the next one at once, not once the reel is made', async () => {
    const { signsInFirst } = await import('../site/js/notes.js');
    assert.equal(signsInFirst({ last: 'yes', account: 'out' }), true);
    for (const page of [{ last: 'yes', account: 'in' }, { account: 'out' }, { last: 'yes' }, {}]) assert.equal(signsInFirst(page), false, JSON.stringify(page));
  });

  // 29 Dec 2026: "Yours is next. It starts by itself in a moment.", and then that all their new reels are made
  it('tells whoever is signed in with none left so at once', async () => {
    const { noneLeft } = await import('../site/js/notes.js');
    assert.equal(noneLeft({ left: 'none', account: 'in' }), true);
    for (const page of [{ left: 'none', account: 'out' }, { account: 'in' }, {}]) assert.equal(noneLeft(page), false, JSON.stringify(page));
    const code = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8'), early = code.slice(code.indexOf('  function tooEarly('), code.indexOf("  form.addEventListener('submit'"));
    assert.ok(early.indexOf('noneLeft(') > 0 && early.indexOf('noneLeft(') < early.indexOf('tell(WAIT_SAYS)'), 'before it says that theirs is next');
  });

  // 23 Dec 2026: at the end of a reel they were sent, Make your own now left Make it under the foot of every iPhone tried, as
  // the browser brought only the line into sight
  it('given the keyboard, comes up whole, with Make it and the promises, where they are not all on the screen', async () => {
    const { startNotes } = await import('../site/js/notes.js');
    const { parts, document } = page();
    const names = ['document', 'getComputedStyle', 'addEventListener', 'MutationObserver', 'innerHeight', 'matchMedia'];
    const was = names.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    let bar = 64, top = 0;   // where the bar ends and the box begins, from the top of the screen
    const at = (from, to) => () => ({ top: top + from, bottom: top + to });
    const moved = [];
    Object.assign(parts.mynotes, { getBoundingClientRect: at(0, 260), querySelector: () => ({ getBoundingClientRect: at(200, 240) }), scrollIntoView: (how) => moved.push(how) });
    parts['mynotes-make'].getBoundingClientRect = at(120, 170);
    parts['mynotes-box'].focus = (how) => moved.push(how);
    document.querySelector = () => ({ getBoundingClientRect: () => ({ bottom: bar }) });
    document.documentElement.dataset.motion = 'off';
    Object.assign(globalThis, { document, getComputedStyle: () => ({ visibility: 'visible' }), addEventListener() {}, MutationObserver: class { observe() {} }, innerHeight: 664, matchMedia: () => ({ matches: false, addEventListener() {} }) });
    try {
      const notes = startNotes('r1'), kept = { preventScroll: true }, up = { block: 'start', behavior: 'instant' };
      const pressed = (from) => { top = from; moved.length = 0; notes.focus(); return [...moved]; };
      assert.deepEqual(pressed(560), [kept, up], 'Make it under the foot of an iPhone 13, 664 tall');
      assert.deepEqual(pressed(430), [kept, up], 'Make it on the screen, the promises under it not');
      assert.deepEqual(pressed(-300), [kept, up], 'gone up past the top');
      assert.deepEqual(pressed(40), [kept, up], 'its name under the bar');
      // 29 Dec 2026: a smooth one stopped half way in Safari's engine, as Make a reel joined the bar, and left the box 2,000 pixels further down with the cursor in it
      document.documentElement.dataset.motion = 'on';
      assert.deepEqual(pressed(2600), [kept, up], 'at once for whoever has asked for no less movement too, so that nothing can stop it on its way');
      document.documentElement.dataset.motion = 'off';
      assert.deepEqual(pressed(136), [kept], 'all in sight, as beside a reel on a laptop: nothing moves');
      bar = -200;
      assert.deepEqual(pressed(-20), [kept, up], 'on a phone on its side the bar has gone up, and the box after it');
    } finally {
      for (const [name, had] of was) {
        if (had) Object.defineProperty(globalThis, name, had);
        else delete globalThis[name];
      }
    }
  });
});

describe('putting right a word the microphone heard wrong', () => {
  // 12 Dec 2026: Speak heard "Hearthstone" as "half flow"; the box was pressed into to put it right, and as it was
  // typed in, the words still being heard wrote over the box and took the cursor to the end. Pressing into the box, or
  // typing in it, now stops the microphone, keeping what is in the box, and nothing heard after writes over it.
  /** The box's page in Node, every listener kept (a part may have several for one kind of event), and a stand-in for the browser's speech recognition. */
  function page() {
    const ears = [], speech = [];
    const part = (id) => {
      const classes = new Set();
      return {
        id, value: '', placeholder: '', textContent: '', className: '', hidden: false, disabled: false, title: '', dataset: {}, style: {}, scrollTop: 0, scrollHeight: 40, offsetHeight: 40,
        attributes: {}, selectionStart: 0, selectionEnd: 0,
        classList: { add: (name) => classes.add(name), remove: (name) => classes.delete(name), toggle: (name, on) => (on ?? !classes.has(name) ? classes.add(name) : classes.delete(name)), contains: (name) => classes.has(name) },
        setAttribute(name, value) { this.attributes[name] = String(value); }, getAttribute(name) { return this.attributes[name] ?? null; }, hasAttribute: () => false,
        closest: () => null, querySelectorAll: () => [], getClientRects: () => [],
        ...holdsWords, append() {}, focus() {}, select() {}, scrollIntoView() {}, click() {},
        addEventListener(type, run) { ears.push({ id, type, run }); }
      };
    };
    const parts = Object.fromEntries(['mynotes', 'mynotes-list', 'mynotes-add', 'mynotes-box', 'mynotes-mic', 'mynotes-make', 'mynotes-says', 'mynotes-file', 'mynotes-files'].map((id) => [id, part(id)]));
    const fire = (id, type, event = {}) => { for (const ear of ears) if (ear.id === id && ear.type === type) ear.run({ preventDefault() {}, ...event }); };
    parts['mynotes-make'].click = () => fire('mynotes-add', 'submit');   // as a button in a form does
    class Speech {
      constructor() { speech.push(this); this.on = false; }
      start() { this.on = true; }
      stop() { this.on = false; if (!Speech.stuck) queueMicrotask(() => this.onend?.()); }   // as a browser says it has stopped, a moment later
      abort() { this.on = false; }
      hears(words) { this.onresult?.({ results: [[{ transcript: words }]] }); }
    }
    const scope = {
      document: { getElementById: (id) => parts[id] ?? null, querySelectorAll: () => [], createElement: (tag) => part(tag), documentElement: { dataset: {} }, addEventListener() {} },
      getComputedStyle: () => ({ visibility: 'visible' }),
      addEventListener() {},
      MutationObserver: class { observe() {} },
      webkitSpeechRecognition: Speech
    };
    return { parts, fire, speech, scope };
  }

  async function withPage(run) {
    const { startNotes } = await import('../site/js/notes.js');
    const made = page();
    const was = Object.keys(made.scope).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    Object.assign(globalThis, made.scope);
    try {
      startNotes('r1').ready();
      await run(made);
    } finally {
      made.fire('mynotes-box', 'pointerdown');   // whatever still listens stops, and nothing of it waits for a page that has gone
      for (const [name, had] of was) {
        if (had) Object.defineProperty(globalThis, name, had);
        else delete globalThis[name];
      }
    }
  }

  const misheard = 'what are the best half flow builds of 2026', putRight = 'what are the best hearthstone builds of 2026';

  for (const [how, press] of [
    ['pressed into with a mouse or a finger', (fire) => fire('mynotes-box', 'pointerdown')],
    ['typed in, where it had the keyboard already', (fire) => fire('mynotes-box', 'keydown', { key: 'h' })],
    ['pasted or dropped into', (fire) => fire('mynotes-box', 'beforeinput', { inputType: 'insertFromPaste' })]
  ]) {
    it(`stops the microphone when the box is ${how}, and what is heard after does not write over it`, () => withPage(({ parts, fire, speech }) => {
      const box = parts['mynotes-box'], mic = parts['mynotes-mic'];
      fire('mynotes-mic', 'click');
      const [heard] = speech;
      assert.equal(heard?.on, true, 'Speak is listening');
      heard.hears(misheard);
      assert.equal(box.value, misheard, 'the words land in the box as they are heard');
      assert.equal(mic.getAttribute('aria-pressed'), 'true');

      press(fire);
      assert.equal(heard.on, false, 'the microphone stops by itself');
      assert.equal(mic.getAttribute('aria-pressed'), 'false', 'and the red button shows it has stopped');
      assert.equal(mic.classList.contains('on'), false);
      assert.equal(mic.title, 'Speak');
      assert.equal(box.value, misheard, 'everything heard so far is kept');

      box.value = putRight;   // the person puts the word right, the cursor where they put it
      box.selectionStart = box.selectionEnd = 29;
      heard.hears(misheard);   // a last result the recogniser sends as it stops
      assert.equal(box.value, putRight, 'what they wrote stays');
      assert.equal(box.selectionStart, 29, 'and so does the cursor');
    }));
  }

  // Chrome 124 on Android 15, 24 Dec 2026: pressed, and thought about, it stopped after five seconds and said nothing, so the whole question was said to nobody
  it('goes on listening where the browser stops by itself before a word is said, for half a minute from the press', () => withPage(({ parts, fire, speech }) => {
    mock.timers.enable({ apis: ['setTimeout', 'Date'] });
    try {
      fire('mynotes-mic', 'click');
      for (const go of [1, 2]) {
        mock.timers.tick(5200);
        speech.at(-1).onerror?.({ error: 'no-speech' });   // a computer says why, a phone does not
        speech.at(-1).onend();
        assert.deepEqual([speech.length, speech.at(-1).on, parts['mynotes-mic'].title, parts['mynotes-says'].textContent], [go + 1, true, 'Done', '']);
      }
      speech.at(-1).hears('why does my boiler keep losing pressure');
      speech.at(-1).onend();
      assert.deepEqual([speech.length, parts['mynotes-mic'].title, parts['mynotes-box'].value, parts['mynotes-says'].textContent], [3, 'Speak', 'why does my boiler keep losing pressure', ''], 'it stops at the end of what was said, as that phone does');
      // and nobody says a word, that press or the next: it is not left on
      parts['mynotes-box'].value = '';
      fire('mynotes-mic', 'click');
      for (let spent = 0; spent < QUIET_MOST; spent += 5000) { mock.timers.tick(5000); speech.at(-1).onend(); }
      assert.equal(parts['mynotes-mic'].title, 'Speak');
      assert.match(parts['mynotes-says'].textContent, /heard/);
    } finally {
      mock.timers.reset();
    }
  }));

  it('says nothing was heard where the browser will not go on, or Done is pressed first, and never asks for ever', () => withPage(async ({ parts, fire, speech }) => {
    mock.timers.enable({ apis: ['setTimeout', 'Date'] });
    try {
      const said = () => [parts['mynotes-mic'].title, parts['mynotes-says'].textContent];
      fire('mynotes-mic', 'click');
      speech[0].onend();   // over as soon as it began
      assert.deepEqual([speech.length, ...said()], [1, 'Speak', NOTHING_HEARD]);
      fire('mynotes-mic', 'click');
      assert.equal(parts['mynotes-says'].textContent, '', 'gone as it listens again');
      mock.timers.tick(5200);
      speech[1].onend();
      speech[2].onerror({ error: 'not-allowed' });   // no go without a press: the microphone is not off, so that is not what is said
      speech[2].onend();
      assert.deepEqual([speech.length, ...said()], [3, 'Speak', NOTHING_HEARD]);
      fire('mynotes-mic', 'click');
      fire('mynotes-mic', 'click');
      await Promise.resolve();
      assert.deepEqual(said(), ['Speak', NOTHING_HEARD]);
      fire('mynotes-mic', 'click');
      speech.at(-1).onerror({ error: 'not-allowed' });
      speech.at(-1).onend();
      assert.deepEqual(said(), ['Speak', 'The microphone is switched off for this page. Type it instead.']);
    } finally {
      mock.timers.reset();
    }
  }));

  it('writes a sentence once where a phone hands over each half-heard piece as the last word', () => {
    const results = (...pieces) => pieces.map((transcript) => [{ transcript }]);
    assert.equal(heardWords(results('my', 'my uncle', 'my uncle keeps', 'My uncle keeps coming', 'my uncle keeps coming into my room', 'my uncle keeps coming into my room')), 'my uncle keeps coming into my room');
    assert.equal(heardWords(results('why is the sky blue', ' and why is grass green')), 'why is the sky blue and why is grass green', 'as a computer hands them over');
    assert.equal(heardWords(results('I am a', ' ambulance driver')), 'I am a ambulance driver', 'a word that only begins with another is not that word');
    // and as it changes its mind: no confidence of their own, though each is marked final
    const phone = (...pieces) => pieces.map(([transcript, confidence]) => Object.assign([{ transcript, confidence }], { isFinal: true }));
    assert.equal(heardWords(phone(['how do I tell', 0], ['how do I tell my door', 0], ['how do I tell my daughter', 0], ['How do I tell my daughter', 0.92])), 'How do I tell my daughter');
    assert.equal(heardWords(phone(['how do I tell my door', 0], ['how do I tell my daughter', 0])), 'how do I tell my daughter', 'while it listens still');
    assert.equal(heardWords(phone(['why is the sky blue', 0.9], [' and why is grass green', 0.8])), 'why is the sky blue and why is grass green');
    assert.equal(heardWords([]), '');
    const chrome = (version, on = 'Linux; Android 10; K') => `Mozilla/5.0 (${on}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version}.0.0.0 Mobile Safari/537.36`;
    assert.deepEqual([124, 156, 157, 160].map((version) => piecesAreFinal(chrome(version))), [true, true, false, false]);
    assert.deepEqual([chrome(124, 'Windows NT 10.0; Win64; x64'), 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 Version/26.1 Mobile/15E148 Safari/604.1', ''].map(piecesAreFinal), [false, false, false]);
  });

  // Firefox's own, not yet downloaded, says nothing at all once started (162, 24 Dec 2026): the box said "Listening" for ever
  it('says so too where Make it was pressed over that silence, and there is nothing to make', () => withPage(async ({ parts, fire, speech }) => {
    fire('mynotes-mic', 'click');
    fire('mynotes-add', 'submit');
    for (let i = 0; i < 20; i += 1) await Promise.resolve();
    speech[0].onend();
    assert.equal(parts['mynotes-says'].textContent, NOTHING_HEARD);
  }));

  it('gives up on a browser that never says it has begun, nor why not, and says so', () => withPage(({ parts, fire, speech }) => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      fire('mynotes-mic', 'click');
      const [heard] = speech;
      heard.stop = () => {};
      mock.timers.tick(QUIET_MOST);
      assert.equal(parts['mynotes-mic'].title, 'One moment');
      mock.timers.tick(FINISH_MOST);
      assert.deepEqual([parts['mynotes-mic'].title, parts['mynotes-says'].textContent, heard.on], ['Speak', 'That could not be heard. Type it instead.', false]);
    } finally {
      mock.timers.reset();
    }
  }));

  it('still makes the reel from the last words heard when Enter is pressed while it listens', () => withPage(async ({ parts, fire, speech }) => {
    fire('mynotes-mic', 'click');
    const [heard] = speech;
    heard.hears(misheard);
    // answered here, and waited for: sent a moment later, on a busy machine it was the next test's page that was asked
    const had = Object.getOwnPropertyDescriptor(globalThis, 'fetch');
    try {
      const sent = new Promise((ok) => { globalThis.fetch = async (at, init) => { ok(JSON.parse(init.body)); throw new Error('no reel is made here'); }; });
      fire('mynotes-box', 'keydown', { key: 'Enter' });
      assert.deepEqual((await sent).notes, [misheard]);
      await new Promise((done) => setImmediate(done));
    } finally {
      if (had) Object.defineProperty(globalThis, 'fetch', had);
    }
    assert.equal(parts['mynotes-box'].value, misheard);
    assert.equal(heard.on, false, 'Enter is not taken as putting a word right: it asks for the reel, after the last words');
  }));

  it('says a line of only marks ("???") has nothing to explain, at once, and sends nothing', () => withPage(async ({ parts, fire }) => {
    // time hunt F4, 18 Dec 2026: sent, "???" cost two paid writers' calls and one of the visitor's reels, to be told there was nothing to explain
    const sent = [], had = Object.getOwnPropertyDescriptor(globalThis, 'fetch');
    globalThis.fetch = async (...asked) => { sent.push(asked); throw new Error('nothing should be sent'); };
    try {
      parts['mynotes-box'].value = '???!!...';
      fire('mynotes-box', 'input');
      assert.equal(parts['mynotes-make'].getAttribute('aria-disabled'), 'true', 'Make it is not gold for it');
      fire('mynotes-add', 'submit');
      await new Promise((done) => setImmediate(done));
      assert.equal(parts['mynotes-says'].textContent, NOTHING_SAYS);
      assert.deepEqual(sent, []);
      parts['mynotes-box'].value = '🌋🔥❓';
      fire('mynotes-box', 'input');
      assert.equal(parts['mynotes-says'].textContent, '', 'an emoji is something to explain: a volcano');
      assert.equal(parts['mynotes-make'].getAttribute('aria-disabled'), 'false');
    } finally {
      if (had) Object.defineProperty(globalThis, 'fetch', had);
    }
  }));

  it('quiets a reel that is talking as Speak is pressed, before the microphone hears any of it', () => withPage(async ({ fire, speech }) => {
    // a question asked beside a reel that is still playing: the reel's own words were written into the box with it, or instead of it
    const { addTalker } = await import('../site/js/player.js'), quieted = [];
    addTalker({ pause: () => quieted.push(speech.length) });
    fire('mynotes-mic', 'click');
    assert.equal(speech[0]?.on, true);
    assert.deepEqual(quieted, [0], 'quieted once, and with no microphone open yet');
  }));

  it('stops listening as something on the page starts to talk, and keeps what was said', () => withPage(async ({ parts, fire, speech }) => {
    const { hush } = await import('../site/js/player.js');
    fire('mynotes-mic', 'click');
    const [heard] = speech;
    heard.hears('why do cats purr');
    hush();   // Play pressed on the reel beside the box, or Read this page to me
    assert.equal(heard.on, false, 'the microphone does not hear the reel');
    await new Promise((done) => setImmediate(done));
    assert.equal(parts['mynotes-mic'].getAttribute('aria-pressed'), 'false');
    assert.equal(parts['mynotes-box'].value, 'why do cats purr');
  }));

  it('says so and stops when more is said than the box holds, instead of listening on and writing none of it', () => withPage(({ parts, fire, speech }) => {
    fire('mynotes-mic', 'click');
    const [heard] = speech, long = 'and another thing '.repeat(40).trim();
    heard.hears(long.slice(0, NOTE_MAX));
    assert.equal(heard.on, true, 'the last letter there is room for is still heard');
    assert.equal(parts['mynotes-says'].textContent, '');
    heard.hears(long);
    assert.equal(parts['mynotes-box'].value, long.slice(0, NOTE_MAX));
    assert.equal(heard.on, false, 'nothing is listened to that cannot be written down');
    assert.equal(parts['mynotes-mic'].getAttribute('aria-pressed'), 'false');
    assert.match(parts['mynotes-says'].textContent, /^The box is full, at 600 letters\./);
  }));

  it('goes on listening when only Tab or Shift is pressed in the box', () => withPage(({ fire, speech }) => {
    fire('mynotes-mic', 'click');
    const [heard] = speech;
    for (const key of ['Tab', 'Shift', 'Control', 'Alt', 'Meta']) fire('mynotes-box', 'keydown', { key });
    assert.equal(heard.on, true);
  }));

  it('stops listening as Done is pressed, and never stays finishing where a browser does not say it has stopped', () => withPage(async ({ parts, fire, speech }) => {
    const { FINISH_MOST } = await import('../site/js/notes.js');
    const mic = parts['mynotes-mic'];
    fire('mynotes-mic', 'click');
    speech[0].hears(misheard);
    fire('mynotes-mic', 'click');
    assert.equal(mic.classList.contains('on'), false, 'no longer red, as it is pressed');
    assert.equal(mic.title, 'One moment');
    await new Promise((done) => setImmediate(done));
    assert.equal(mic.title, 'Speak', 'once the browser says it has stopped');
    assert.equal(mic.disabled, false);
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      speech[0].constructor.stuck = true;
      fire('mynotes-mic', 'click');
      fire('mynotes-mic', 'click');
      assert.equal(mic.title, 'One moment');
      mock.timers.tick(FINISH_MOST);
      assert.equal(mic.title, 'Speak', 'given up on, keeping what is in the line');
      assert.equal(mic.disabled, false);
      assert.equal(parts['mynotes-box'].value, misheard);
    } finally {
      speech[0].constructor.stuck = false;
      mock.timers.reset();
    }
  }));});

describe('the microphone in Brave, where the service hears what is said', () => {
  // 16 Dec 2026, in Brave: "the record audio button's a bit laggy... it might confuse people". Pressed, the key
  // was drawn off (faded) until the microphone opened; the first words came seconds later, as the service loaded its
  // model only then; and pressed to stop, it was faded again, with Make it, while everything said was sent again.
  async function inBrave(run, { refuse = false, still = false } = {}) {
    const { startNotes, LISTENING_HINT } = await import('../site/js/notes.js');
    const ears = [], posted = [], tracks = [], answers = [];
    let open, worklet;
    const part = (id) => {
      const classes = new Set();
      return {
        id, value: '', placeholder: 'A question, a letter, a link', textContent: '', className: '', hidden: false, disabled: false, title: '', dataset: {}, style: {}, scrollTop: 0, scrollHeight: 40, offsetHeight: 40,
        attributes: {}, selectionStart: 0, selectionEnd: 0,
        classList: { add: (name) => classes.add(name), remove: (name) => classes.delete(name), toggle: (name, on) => (on ?? !classes.has(name) ? classes.add(name) : classes.delete(name)), contains: (name) => classes.has(name) },
        setAttribute(name, value) { this.attributes[name] = String(value); }, getAttribute(name) { return this.attributes[name] ?? null; }, hasAttribute: () => false,
        closest: (what) => (what === '[data-mic]' ? { dataset: { mic: 'on' } } : null), querySelectorAll: () => [], getClientRects: () => [],
        ...holdsWords, append() {}, focus() {}, select() {}, scrollIntoView() {}, click() {},
        addEventListener(type, run) { ears.push({ id, type, run }); }
      };
    };
    const parts = Object.fromEntries(['mynotes', 'mynotes-list', 'mynotes-add', 'mynotes-box', 'mynotes-mic', 'mynotes-make', 'mynotes-says', 'mynotes-file', 'mynotes-files'].map((id) => [id, part(id)]));
    const fire = (id, type, event = {}) => { for (const ear of ears) if (ear.id === id && ear.type === type) ear.run({ preventDefault() {}, ...event }); };
    const scope = {
      document: { ...part('document'), getElementById: (id) => parts[id] ?? null, querySelectorAll: () => [], createElement: (tag) => part(tag), documentElement: { dataset: {} } },
      getComputedStyle: () => ({ visibility: 'visible' }),
      addEventListener() {},
      MutationObserver: class { observe() {} },
      navigator: {
        brave: {}, language: 'en-GB',
        // the microphone opens only when the test says, as a browser asking first would have it
        mediaDevices: { getUserMedia: () => new Promise((ok, fail) => { open = () => (refuse ? fail(Object.assign(new Error('no'), { name: 'NotAllowedError' })) : ok({ getTracks: () => [{ stop() { tracks.push('stopped'); } }] })); }) }
      },
      AudioContext: class { constructor() { this.sampleRate = 48000; this.state = still ? 'suspended' : 'running';   // still: with nothing to play sound through, Firefox never begins
        this.audioWorklet = { addModule: async () => {} }; } resume() { return Promise.resolve(); } close() { return Promise.resolve(); } createMediaStreamSource() { return { connect() {} }; } },
      AudioWorkletNode: class { constructor() { this.port = {}; worklet = this; } },
      // a piece said is answered when the test says, as the service does a second or so later
      fetch: (url, init) => {
        posted.push({ url, bytes: init.body.byteLength });
        if (!init.body.byteLength) return Promise.resolve({ ok: true, status: 204 });
        return new Promise((ok) => answers.push((text) => ok(text === null ? { ok: false, status: 503 } : { ok: true, status: 200, json: async () => ({ text }) })));   // null: too busy
      }
    };
    const was = Object.keys(scope).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    for (const [name, value] of Object.entries(scope)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    try {
      startNotes('r1').ready();
      const says = (seconds) => worklet.port.onmessage({ data: Float32Array.from({ length: seconds * 48000 }, (_, i) => (i % 2 ? 0.3 : -0.3)) });
      await run({ parts, fire, posted, tracks, answers, says, open: () => { open(); return new Promise((done) => setTimeout(done, 5)); }, LISTENING_HINT });
    } finally {
      for (const [name, had] of was) {
        if (had) Object.defineProperty(globalThis, name, had);
        else delete globalThis[name];
      }
    }
  }

  it('has the service make ready to hear as the page opens, not when the first words are sent', () => inBrave(({ posted }) => {
    assert.deepEqual(posted, [{ url: '/hear', bytes: 0 }]);
  }));

  it('listens from the press itself, saying so in the line, while the browser opens the microphone', () => inBrave(async ({ parts, fire, open, LISTENING_HINT }) => {
    const mic = parts['mynotes-mic'], box = parts['mynotes-box'];
    fire('mynotes-mic', 'click');
    assert.equal(mic.classList.contains('on'), true, 'white on red at once');
    assert.equal(mic.getAttribute('aria-pressed'), 'true');
    assert.equal(mic.disabled, false, 'never drawn off, which looked as if the press had switched it off');
    assert.equal(mic.title, 'Done');
    assert.equal(box.placeholder, LISTENING_HINT, 'where the words will be written');
    assert.equal(parts.mynotes.classList.contains('is-listening'), true);
    await open();
    fire('mynotes-mic', 'click');
    await new Promise((done) => setTimeout(done, 5));
    assert.equal(mic.classList.contains('on'), false);
    assert.equal(mic.disabled, false, 'stopped at once: nothing more was said to write down');
    assert.equal(mic.title, 'Speak');
    assert.equal(box.placeholder, 'A question, a letter, a link', 'and the line says again what it is for');
  }));

  // real life test, 24 Dec 2026: somebody asked about a tomato plant, went to the door and then to another tab, and everything
  // said in the kitchen went on being sent to be written down
  it('stops when the page is left for another tab, keeping what was said until then', () => inBrave(async ({ parts, fire, open, tracks, says, answers }) => {
    fire('mynotes-mic', 'click');
    await open();
    says(1.2);
    await until(() => answers.length);
    fire('document', 'visibilitychange');
    assert.deepEqual([tracks.length, parts['mynotes-mic'].title], [0, 'Done'], 'not as it comes back into sight');
    globalThis.document.hidden = true;
    fire('document', 'visibilitychange');
    assert.equal(tracks.length, 1, 'the microphone itself is off');
    answers[0]('why is my tomato plant yellow');
    await until(() => parts['mynotes-mic'].title === 'Speak');
    assert.deepEqual([parts['mynotes-box'].value, parts['mynotes-mic'].title], ['why is my tomato plant yellow', 'Speak']);
  }));

  it('stops after half a minute with nothing new said, and not before', () => inBrave(async ({ parts, fire, open, tracks, says, answers }) => {
    const { QUIET_MOST } = await import('../site/js/notes.js'), turn = () => new Promise((done) => { setImmediate(done); });
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      fire('mynotes-mic', 'click');
      open();
      for (let i = 0; i < 20; i++) await turn();
      mock.timers.tick(QUIET_MOST - 1000);
      says(1.2);
      while (!answers.length) await turn();
      answers[0]('why is my tomato plant yellow');
      for (let i = 0; i < 20; i++) await turn();
      mock.timers.tick(QUIET_MOST - 1000);
      assert.equal(tracks.length, 0, 'it had half a minute more from the last words');
      mock.timers.tick(1000);
      for (let i = 0; i < 20; i++) await turn();
      assert.deepEqual([tracks.length, parts['mynotes-mic'].title, parts['mynotes-box'].value], [1, 'Speak', 'why is my tomato plant yellow']);
    } finally {
      mock.timers.reset();
    }
  }));

  it('says that nothing was heard where nothing at all was said in half a minute', () => inBrave(async ({ parts, fire, open, tracks }) => {
    const turn = () => new Promise((done) => { setImmediate(done); });
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      fire('mynotes-mic', 'click');
      open();
      for (let i = 0; i < 20; i++) await turn();
      mock.timers.tick(QUIET_MOST);
      for (let i = 0; i < 20; i++) await turn();
      assert.deepEqual([tracks.length, parts['mynotes-mic'].title, parts['mynotes-says'].textContent], [1, 'Speak', 'Nothing was heard. Press the microphone to try again.']);
    } finally {
      mock.timers.reset();
    }
  }));

  // Firefox, on a computer with nothing to play sound through (24 Dec 2026): it lets the page have the microphone, and never begins
  it('says it could not be heard where the browser never begins, and lets the microphone go', () => inBrave(async ({ parts, fire, open, tracks }) => {
    const turn = () => new Promise((done) => { setImmediate(done); }), { RUNS_WITHIN } = await import('../site/js/hearing.js');
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      fire('mynotes-mic', 'click');
      open();
      for (let spent = 0; spent <= RUNS_WITHIN; spent += 50) { await turn(); mock.timers.tick(50); }
      for (let i = 0; i < 20; i++) await turn();
      assert.deepEqual([tracks.length, parts['mynotes-mic'].title, parts['mynotes-says'].textContent], [1, 'Speak', 'That could not be heard. Type it instead.']);
    } finally {
      mock.timers.reset();
    }
  }, { still: true }));

  it('tells whoever is still talking, as soon as no more can be heard, and keeps what was', () => inBrave(async ({ parts, fire, open, tracks, says, answers }) => {
    const { LOST_SAYS } = await import('../site/js/notes.js');
    fire('mynotes-mic', 'click');
    await open();
    says(1.2);
    await until(() => answers.length === 1);
    answers[0]('why is my tomato plant');
    says(1);
    for (let i = 1; i < 4; i++) { await until(() => answers.length > i); answers[i](null); }
    await until(() => tracks.length);
    assert.deepEqual([parts['mynotes-box'].value, parts['mynotes-says'].textContent, parts['mynotes-mic'].title, tracks.length], ['why is my tomato plant', LOST_SAYS, 'Speak', 1]);
  }));

  it('makes no reel of half a question where Make it was pressed and the end of it could not be heard', () => inBrave(async ({ parts, fire, open, says, answers }) => {
    const { LOST_SAYS } = await import('../site/js/notes.js');
    for (const heard of [false, true]) {
      let pressed = 0;
      const from = answers.length;
      parts['mynotes-make'].click = () => { pressed += 1; };
      parts['mynotes-box'].value = '';
      fire('mynotes-mic', 'click');
      await open();
      says(1.2);
      await until(() => answers.length > from);
      answers[from]('how do I tell my mum');
      says(1);
      fire('mynotes-add', 'submit');
      if (heard) { await until(() => answers.length > from + 1); answers[from + 1]('how do I tell my mum I am moving out'); } else for (let i = from + 1; i < from + 4; i++) { await until(() => answers.length > i); answers[i](null); }
      await until(() => parts['mynotes-mic'].title === 'Speak');
      assert.deepEqual([parts['mynotes-box'].value, parts['mynotes-says'].textContent, pressed], heard ? ['how do I tell my mum I am moving out', '', 1] : ['how do I tell my mum', LOST_SAYS, 0]);
    }
  }));

  // two readers of the code, 25 Dec 2026: on a slow line the last of it was given up on after 8 seconds, and what was in the box by then was made into a reel
  it('nor where the end of it is only slow to come', () => inBrave(async ({ parts, fire, open, says, answers }) => {
    const { LOST_SAYS } = await import('../site/js/notes.js');
    let pressed = 0;
    parts['mynotes-make'].click = () => { pressed += 1; };
    fire('mynotes-mic', 'click');
    await open();
    says(1.2);
    await until(() => answers.length);
    answers[0]('how do I tell my mum');
    await until(() => parts['mynotes-box'].value);
    says(1);
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      fire('mynotes-add', 'submit');
      for (let i = 0; i < 50; i += 1) await Promise.resolve();
      mock.timers.tick(FINISH_MOST);
    } finally { mock.timers.reset(); }
    assert.deepEqual([parts['mynotes-box'].value, parts['mynotes-says'].textContent, parts['mynotes-mic'].title, pressed], ['how do I tell my mum', LOST_SAYS, 'Speak', 0]);
  }));

  it('says nothing was heard where Make it was pressed over silence, and there is nothing to make', () => inBrave(async ({ parts, fire, open }) => {
    fire('mynotes-mic', 'click');
    await open();
    fire('mynotes-add', 'submit');
    await until(() => parts['mynotes-mic'].title === 'Speak');
    assert.equal(parts['mynotes-says'].textContent, NOTHING_HEARD);
  }));

  it('stops at once when pressed again before the microphone opened, and closes it as it opens', () => inBrave(async ({ parts, fire, open, tracks }) => {
    const mic = parts['mynotes-mic'];
    fire('mynotes-mic', 'click');
    fire('mynotes-mic', 'click');
    assert.equal(mic.getAttribute('aria-pressed'), 'false');
    assert.equal(mic.title, 'Speak');
    await open();
    assert.deepEqual(tracks, ['stopped'], 'nothing is recorded');
    assert.equal(mic.getAttribute('aria-pressed'), 'false');
  }));

  it('says the microphone is switched off when the browser was told no, and is ready to be pressed again', () => inBrave(async ({ parts, fire, open }) => {
    const mic = parts['mynotes-mic'];
    fire('mynotes-mic', 'click');
    assert.equal(mic.getAttribute('aria-pressed'), 'true');
    await open();
    assert.equal(mic.getAttribute('aria-pressed'), 'false');
    assert.equal(mic.disabled, false);
    assert.equal(parts['mynotes-says'].textContent, 'The microphone is switched off for this page. Type it instead.');
  }, { refuse: true }));

  it('stops listening as Done is pressed, Make it still ready and the key not drawn off, while the last words are written down', () => inBrave(async ({ parts, fire, open, says, answers }) => {
    const mic = parts['mynotes-mic'], make = parts['mynotes-make'], box = parts['mynotes-box'];
    const tick = () => new Promise((done) => setTimeout(done, 150));
    fire('mynotes-mic', 'click');
    await open();
    says(1);
    await tick();
    assert.equal(answers.length, 1, 'the first piece is on its way within a second of the first words');
    says(1);   // still talking as Done is pressed
    fire('mynotes-mic', 'click');
    assert.equal(mic.classList.contains('on'), false, 'no longer red');
    assert.equal(mic.getAttribute('aria-pressed'), 'false');
    assert.equal(mic.title, 'One moment');
    assert.equal(mic.classList.contains('is-finishing'), true, 'drawn as it is, not faded (site.css)');
    assert.equal(make.disabled, false, 'Make it can be pressed, and makes the reel once the last words are in');
    answers[0]('why is');
    await tick();
    assert.equal(box.value, 'why is');
    answers[1]('why is the sky blue');
    await tick();
    assert.equal(box.value, 'why is the sky blue');
    assert.equal(mic.title, 'Speak');
    assert.equal(mic.disabled, false);
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.match(css, /\.mynotes-key\.mynotes-mic\.is-finishing:disabled \{ opacity: 1; \}/);
  }));
});

describe('Make it, pressed beside a reel by somebody whose new reels are all made', () => {
  const REEL = 'abcdefghijklmnopqrstuv', ASKED = ['Can a boat have the same name as mine?'];
  const short = (now = 1000) => { const kept = storage(); writeNotes(kept, REEL, ASKED); keepShort(kept, REEL, now); return kept; };

  it('has their question in the box they come back to from paying, once, and not left beside the reel as well', () => {
    const kept = short();
    assert.deepEqual(broughtOn(kept, 'make', 2000), { id: REEL, notes: ASKED });
    assert.deepEqual([readNotes(kept, 'make'), readNotes(kept, REEL)], [ASKED, []]);
    assert.equal(broughtOn(kept, 'make', 2000), null, 'once');
  });

  it('leaves what is in that box already, and brings nothing from longer ago', () => {
    const own = short();
    writeNotes(own, 'make', ['My own words']);
    assert.equal(broughtOn(own, 'make', 2000), null);
    assert.deepEqual([readNotes(own, 'make'), readNotes(own, REEL)], [['My own words'], ASKED]);
    assert.equal(broughtOn(short(), 'make', 1001 + SIGN_IN_KEEP_MS), null);
    assert.equal(broughtOn(storage(), 'make'), null, 'nor from nowhere');
  });

  // a reader of the code, 25 Dec 2026: asked from the home page's own box with "Ask more about your last reel" ticked, the words were there after paying and the tick was not
  it('knows which reel it was more about, where it was asked in that very box', () => {
    const own = storage();
    writeNotes(own, 'make', ASKED);
    keepShort(own, 'make', 1000, REEL);
    assert.deepEqual([broughtOn(own, 'make', 2000), readNotes(own, 'make')], [{ id: REEL, notes: ASKED }, ASKED]);
    keepShort(own, 'make', 1000);
    assert.equal(broughtOn(own, 'make', 2000), null, 'nor of any other question');
    keepShort(own, 'make', 1000, REEL);
    writeNotes(own, 'make', ['Why is the sea salty?']);
    assert.equal(broughtOn(own, 'make', 2000), null, 'typed since, and never asked');
  });
});

describe('Make it, pressed by somebody who must sign in first', () => {
  const notes = ['why is the sky blue'];
  // they press Make it in one tab, and sign in there, or by the link of an email asked for there, in a tab of its own
  const pressed = (how = {}) => { const kept = storage(), own = storage(); keepWanted(kept, 'make', { notes, own, now: 1000, ...how }); return { kept, own }; };
  const byLink = ({ kept, own }) => { const opened = storage(); claimWanted(tabWord(own), kept, opened); return opened; };

  it('has their reel made once they are in, once, in the box they pressed it in', () => {
    const { kept, own } = pressed();
    assert.equal(takeWanted(kept, 'make', { notes, own, here: true, now: 2000 }), null, 'not before');
    claimWanted(null, kept, own);
    assert.equal(takeWanted(kept, 'abcdefghijklmnopqrstuv', { notes, own, here: true, now: 2000 }), null, 'not in another box');
    assert.deepEqual(takeWanted(kept, 'make', { notes, own, here: true, now: 2000 }), { notes });
    assert.equal(takeWanted(kept, 'make', { notes, own, here: true, now: 2000 }), null, 'nor again');
  });

  // 24 Dec 2026: what one had typed on the family's computer, and left, was made into a reel for the next to sign in there, and opened in front of them
  it('is thrown away as anybody else signs in on the same computer, whether its own tab is open still or not', () => {
    const { kept, own } = pressed(), theirs = storage();
    claimWanted(null, kept, theirs);
    assert.equal(kept.getItem(WANTED), null);
    assert.equal(takeWanted(kept, 'make', { notes: [], own: theirs, here: true, now: 2000 }), null);
    assert.equal(takeWanted(kept, 'make', { notes, own, now: 2000 }), null, 'nor made in the tab it was left in, for whoever is in now');
    const again = pressed();
    claimWanted('another', again.kept, theirs);
    assert.equal(again.kept.getItem(WANTED), null, 'by the link of an email asked for somewhere else too');
    const unclaimed = pressed();
    assert.equal(takeWanted(unclaimed.kept, 'make', { notes: [], own: theirs, here: true, now: 2000 }), null, 'and never without a word said for it');
  });

  // real life F6, 24 Dec 2026: with the front page open in another tab, that one heard first that they were in, and took it with nothing in its box
  it('leaves it to the tab they pressed it in, whatever other tab hears first that they are in', () => {
    const { kept, own } = pressed();
    claimWanted(null, kept, own);
    for (const other of [{ notes: [] }, { notes }, { notes: ['something else'] }, { notes, own: storage() }]) assert.equal(takeWanted(kept, 'make', { own: null, ...other, now: 2000 }), null, JSON.stringify(other));
    assert.deepEqual(takeWanted(kept, 'make', { notes, own, here: false, now: 2000 }), { notes });
  });

  it('gives it to the tab the email\'s link opened, whose box is empty, with what it was pressed for; and not to one with other words', () => {
    // what is typed is kept only in its own tab, so this is how the one the link opens has it (24 Dec 2026)
    const { kept, own } = pressed(), opened = byLink({ kept, own });
    assert.equal(takeWanted(kept, 'make', { notes: ['something else'], own: opened, here: true, now: 2000 }), null);
    assert.deepEqual(takeWanted(kept, 'make', { notes: [], own: opened, here: true, now: 2000 }), { notes });
    assert.equal(takeWanted(kept, 'make', { notes, own, now: 2000 }), null, 'nor again, in the tab that waited for the number too');
    keepWanted(kept, 'make', { notes, own, now: 1000 });
    byLink({ kept, own });
    assert.deepEqual(takeWanted(kept, 'make', { notes, own: storage(), here: true, now: 2000 }), { notes }, 'nor lost where they had typed it there again');
  });

  it('goes by the same email for whatever they ask in that tab next', () => {
    const { kept, own } = pressed(), word = tabWord(own);
    keepWanted(kept, 'make', { notes: ['why is the sea salty'], own, now: 1500 });
    const opened = storage();
    claimWanted(word, kept, opened);
    assert.deepEqual(takeWanted(kept, 'make', { notes: [], own: opened, here: true, now: 2000 }), { notes: ['why is the sea salty'] });
  });

  it('is pressed again in a browser that keeps nothing for a tab, where nobody could say whose it is', () => {
    const { kept } = pressed();
    assert.equal(keepWanted(kept, 'make', { notes, own: null, now: 1000 }), false, 'and the panel says nothing of it');
    assert.equal(kept.getItem(WANTED), null);
    claimWanted(null, kept, null);
    assert.equal(takeWanted(kept, 'make', { notes, here: true, now: 2000 }), null);
  });

  it('leaves it to the tab that has the photo, where one was clipped on', () => {
    const { kept, own } = pressed({ file: true }), opened = byLink({ kept, own });
    assert.equal(takeWanted(kept, 'make', { notes, own: opened, here: true, now: 2000 }), null, 'the tab the email\'s link opened has no photo in it');
    assert.deepEqual(takeWanted(kept, 'make', { file: true, notes, own, now: 2000 }), { notes });
  });

  it('makes nothing they thought better of, or asked for too long ago', () => {
    const { kept, own } = pressed();
    dropWanted(kept);
    claimWanted(null, kept, own);
    assert.equal(takeWanted(kept, 'make', { notes, own, here: true, now: 2000 }), null);
    keepWanted(kept, 'make', { notes, own, now: 1000 });
    claimWanted(null, kept, own);
    assert.equal(takeWanted(kept, 'make', { notes, own, here: true, now: 1001 + SIGN_IN_KEEP_MS }), null);
    assert.equal(kept.getItem(WANTED), null, 'and it is let go');
    assert.equal(takeWanted(null, 'make'), null, 'a browser that keeps nothing: they press it again');
    assert.doesNotThrow(() => { assert.equal(keepWanted(null, 'make', { own: storage() }), false); dropWanted(null); });
    assert.equal(keepWanted(kept, 'make', { notes, own, now: 1000 }), true);
  });
});

describe('something shared from a phone over other words in the box', () => {
  const LETTER = 'Dear Mr Hill, your knee operation is on 4 February at 8am.', OLD = 'how do trams work', HURT = 'Dear Sam, you told us this. My dad hits me';
  /** Opens the home page in the tab `session`, whose `/try` answers `answer`, and runs `work` on it. */
  const open = (session, answer, work) => onPage(sitePage('home', 'https://reels.example', { values: { here: 'on' } }), { session, answer: async (path, body) => (path === '/try' && body ? answer(body) : Response.json({ ready: [] })) }, async (page) => {
    const were = ['MutationObserver', 'getComputedStyle'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    Object.defineProperty(globalThis, 'MutationObserver', { value: class { observe() {} disconnect() {} }, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'getComputedStyle', { value: () => ({ visibility: 'visible', getPropertyValue: () => '' }), configurable: true, writable: true });
    try {
      const { startNotes } = await import('../site/js/notes.js'), notes = startNotes('make', { first: true }), box = page.$('mynotes-box');
      notes.ready();
      const says = page.$('mynotes-says'), done = async (doing) => {   // until it says why there is no reel, or goes to its page: on a busy machine a wait by the clock was not enough
        const went = page.went.length;
        says.textContent = '';
        await doing();
        for (let i = 0; i < 200 && page.went.length === went && (!says.textContent || /^(?:One moment|Sending)/.test(says.textContent)); i += 1) await settle();
        await settle();
      };
      const key = (at) => at.nodes.flatMap((one) => (one.nodes ? [one, ...key(one)] : [])), back = () => key(says).find((one) => one.textContent === ASIDE_SAYS.back && one.tag === 'button');
      await work({ ...page, box, says, back, notes, type: async (words) => { box.value = words; await box.tell('input'); }, share: (words) => done(() => notes.add(words, { andMake: true })), file: (one) => done(() => notes.file(one, { andMake: true })), press: () => done(() => page.$('mynotes-add').tell('submit')) });
    } finally {
      for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
    }
  });
  const lost = () => { throw new TypeError('Failed to fetch'); }, sent = [], made = ({ notes }) => { sent.push(notes); return Response.json({ id: 'aaaaaaaaaaaa', key: 'k', watch: '/r/aaaaaaaaaaaa' }); };

  // a reader of the code, 25 Dec 2026: put in after them with no space, "how do trams workhttps://youtu.be/..." was nobody's address, and nothing said so
  it('is a link that cannot be read, and is said to be one, with what was there put aside for it', async () => {
    await open({}, made, async ({ box, says, type, share, back, notes, $ }) => {
      const link = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
      await type(OLD);
      await share(link);
      assert.equal(box.value, link);
      assert.ok(cannotRead(link) && says.textContent.includes(cannotRead(link)), says.textContent);
      assert.equal($('mynotes-make').getAttribute('aria-disabled'), 'true');
      await type('');   // the link deleted by hand, and not by the key that puts back what was there
      assert.ok(back(), 'which is still offered: it went with what was said of the link, and their question was gone');
      await type(link);
      await notes.file(new File([new TextEncoder().encode('%PDF-1.4\n'), new Uint8Array(2_000)], 'bill.pdf', { type: 'application/pdf' }));
      assert.ok(back(), 'and whatever else is given meanwhile');
      await back().tell('click');
      assert.equal(box.value, OLD);
      assert.equal(says.textContent.includes(cannotRead(link)), false);
    });
    assert.deepEqual(sent, [], 'and no reel is made of it');
  });

  // it was in no box and on no device: told that the internet had gone, they had the old words before them, and no letter
  it('is in the box where its reel could not be begun, and what was there comes back once it is', async () => {
    const tab = {};
    await open(tab, lost, async ({ box, type, share }) => {
      await type(OLD);
      await share(LETTER);
      assert.equal(box.value, LETTER, 'the letter is there to press Make it on');
    });
    await open(tab, made, async ({ box, press, went, tell }) => {
      assert.equal(box.value, LETTER, 'and still is where the phone let go of the page');
      await press();
      assert.deepEqual([sent.pop(), went], [[LETTER], ['/r/aaaaaaaaaaaa']], 'a reel of the letter alone');
      tell('pagehide');
      assert.equal(box.value, OLD);
    });
    await settle(950);   // as long as the page that is gone would have taken to look at its box again
    await open(tab, made, async ({ box }) => { assert.equal(box.value, OLD, 'their own words, as they were'); });
  });

  // "what do I have to do about this?" was typed, and then the photo of the letter shared: it was kept, and nothing on the page said so
  it('says that what was there is kept, and one press has it back: in place of the letter, or beside a photo or a PDF', async () => {
    const had = Object.getOwnPropertyDescriptor(globalThis, 'XMLHttpRequest'), bodies = [], ASKED = 'what do I have to do about this?';
    Object.defineProperty(globalThis, 'XMLHttpRequest', { configurable: true, writable: true, value: class { constructor() { this.upload = {}; } open() {} setRequestHeader() {} abort() {} send(body) { bodies.push(JSON.parse(body)); this.onerror(); } } });
    try {
      await open({}, lost, async ({ box, says, back, type, share }) => {
        await share(LETTER);
        assert.equal(back(), undefined, 'nothing was there');
        await type(OLD);
        await share(LETTER);
        assert.ok(says.textContent.includes(`${ASIDE_SAYS.kept} ${ASIDE_SAYS.back}`), says.textContent);
        await back().tell('click');
        assert.equal(box.value, OLD);
        await back().tell('click');
        assert.equal(box.value, LETTER, 'the two change places, so neither is lost');
      });
      await open({}, lost, async ({ box, back, type, file, press }) => {
        await type(ASKED);
        await file(new File([new TextEncoder().encode('%PDF-1.4\n')], 'knee.pdf', { type: 'application/pdf' }));
        assert.equal(box.value, '');
        bodies.length = 0;
        await back().tell('click');
        assert.deepEqual([box.value, back()], [ASKED, undefined]);
        await press();
        assert.deepEqual([Boolean(bodies[0].file?.data), bodies[0].notes], [true, [ASKED]], 'one reel, of the PDF and their question about it');
      });
    } finally {
      if (had) Object.defineProperty(globalThis, 'XMLHttpRequest', had); else delete globalThis.XMLHttpRequest;
    }
  });

  it('is left out of the box once its reel is begun, as it was, and one shared over another keeps the first words', async () => {
    const tab = {};
    await open(tab, made, async ({ box, type, share, tell }) => {
      await type(OLD);
      await share(LETTER);
      assert.deepEqual(sent.pop(), [LETTER]);
      tell('pagehide');
      assert.equal(box.value, OLD);
    });
    await open(tab, lost, async ({ share }) => { await share(LETTER); await share('What is a tram stop?'); });
    await open(tab, made, async ({ box, press, tell }) => {
      assert.equal(box.value, 'What is a tram stop?');
      await press();
      tell('pagehide');
      assert.deepEqual(box.value.split('\n'), [LETTER, OLD], 'nothing of theirs is gone');
    });
  });

  it('is so for a photo or a PDF too, whose words nobody typed', async () => {
    const tab = {}, had = Object.getOwnPropertyDescriptor(globalThis, 'XMLHttpRequest'), bodies = [];
    Object.defineProperty(globalThis, 'XMLHttpRequest', { configurable: true, writable: true, value: class { constructor() { this.upload = {}; } open() {} setRequestHeader() {} abort() {} send(body) { bodies.push(JSON.parse(body)); this.onerror(); } } });
    try {
      await open(tab, lost, async ({ box, type, file, press }) => {
        await type(OLD);
        await file(new File([new TextEncoder().encode('%PDF-1.4\n')], 'knee.pdf', { type: 'application/pdf' }));
        assert.equal(box.value, '');
        await press();
        assert.deepEqual(bodies.map(({ notes }) => notes ?? []), [[], []], 'the PDF alone, and pressed again it is still alone');
      });
      await open(tab, lost, async ({ box }) => { assert.equal(box.value, OLD, 'with the file gone from the tab, their words are in the box'); });
      const told = {};
      await open(told, lost, async ({ $, box, type, file }) => {
        await type('my dad hits me');
        await file(new File([new TextEncoder().encode('%PDF-1.4\n')], 'knee.pdf', { type: 'application/pdf' }));
        assert.deepEqual([box.value, $('mynotes-urgent').hidden], ['', true]);
      });
      assert.doesNotMatch(JSON.stringify(told), /my dad/, 'words that show who to ring are kept nowhere, to one side too');
    } finally { if (had) Object.defineProperty(globalThis, 'XMLHttpRequest', had); else delete globalThis.XMLHttpRequest; }
  });

  // what was in the box was listened to, and not what was shared: a knee's reel was kept off their list for what somebody else had typed
  it('is what is listened to for who to ring, and not what was in the box', async () => {
    for (const [there, given, rings] of [[OLD, HURT, true], ['my dad hits me', LETTER, false]]) {
      await open({}, lost, async ({ $, type, share }) => {
        await type(there);
        await share(given);
        assert.equal(!$('mynotes-urgent').hidden, rings, given);
      });
      const tab = {};
      await open(tab, made, async ({ type, share, tell, box }) => { await type(there); await share(given); tell('pagehide'); assert.equal(box.value, rings ? OLD : '', 'and none that shows who to ring is there to come back to'); });
      assert.doesNotMatch(JSON.stringify(tab['pixelreel-notes:make'] ?? '') + JSON.stringify(tab['pixelreel-notes:make:under'] ?? ''), /my dad/i);
    }
  });
});
