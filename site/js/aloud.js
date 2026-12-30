// Press words to hear them: a choice in Easier reading. With it on, a press on any heading,
// paragraph or line of the site reads it aloud, in the device's own voice (the reels keep
// Peter's), and a press on a question reads the question and its answer. A second press,
// or anything else that starts to talk, stops it. Sound still only ever starts on a press.
// A page can also have a button, "Read this page to me", that reads the whole of it from
// top to bottom whether or not that choice is on.
// Only startAloud touches the page, so Node can test the rest.
import { screenKeeper } from './awake.js';
import { calm } from './calm.js';
import { sentencesOf } from './follow.js';
import { rateOf } from './pace.js';
import { addTalker, hush } from './player.js';
import { speechWatchdogMs } from '../../src/timing.js';

/** What can be pressed to be read: the nearest of these round the press. */
export const READABLE = 'h1, h2, h3, p, li, summary, dt, dd, figcaption, legend';
/** What is never read on a press: things that do something of their own when pressed, the players, and what is not for reading. */
export const NOT_READ = 'a, button, input, textarea, select, label, canvas, .reel, [aria-hidden="true"]';

const BLOCKS = new Set(['H1', 'H2', 'H3', 'P', 'LI', 'DIV', 'SUMMARY', 'DT', 'DD', 'FIGCAPTION', 'LEGEND', 'UL', 'OL', 'DETAILS']);
// what has no words to see, and what does something when pressed: a button's words are what it does, not something to read out with the words round it
// (nor is a set of choices, which is read without the one that opens it)
const UNSEEN = new Set(['SCRIPT', 'STYLE', 'SVG', 'CANVAS', 'NOSCRIPT', 'BUTTON', 'LABEL', 'INPUT', 'SELECT', 'TEXTAREA', 'FIELDSET']);

/**
 * The words of a part of the page as they are read aloud: what someone looking at it can
 * see, in order, with a full stop after a heading or a line that has none, so that the
 * voice stops there for breath. With them, where each letter came from: `at[i]` is the
 * text node and the place in it of letter i, or null for one that was put in (that full
 * stop), and for the name of a picture that has one: the page said "Press to the right of the address", and not what. Takes a node of the page, or anything shaped like one.
 */
export function placedWords(node) {
  // what this phone is not shown is not read either: "Open Safari" and "Chrome", one of them out of sight, was read as "Open SafariChrome" (25 Dec 2026)
  const unseen = (part) => typeof getComputedStyle === 'function' && getComputedStyle(part).display === 'none';
  const letters = [], at = [];
  const put = (letter, from) => { letters.push(letter); at.push(from); };
  const untrail = () => { while (letters.at(-1) === ' ') { letters.pop(); at.pop(); } };
  const walk = (part) => {
    if (part.nodeType === 3) {
      for (let i = 0; i < part.data.length; i++) {
        const from = { node: part, offset: i };
        if (!/\s/.test(part.data[i])) put(part.data[i], from);
        else if (letters.length && letters.at(-1) !== ' ') put(' ', from);   // any run of space is one space, and none leads
      }
      return;
    }
    if (part.nodeType !== 1) return;
    const tag = String(part.tagName).toUpperCase(), named = part.getAttribute?.('role') === 'img' && part.getAttribute('aria-label');
    if (named) { for (const letter of `${letters.length && letters.at(-1) !== ' ' ? ' ' : ''}${named} `) put(letter, null); return; }
    if (UNSEEN.has(tag) || part.hidden || part.getAttribute?.('aria-hidden') === 'true' || part.classList?.contains('sr-only') || unseen(part)) return;
    for (const child of part.childNodes ?? []) walk(child);
    if (!BLOCKS.has(tag) || !letters.length) return;
    untrail();
    if (!/[.!?:;,]/.test(letters.at(-1))) put('.', null);
    put(' ', null);
  };
  walk(node);
  untrail();
  return { words: letters.join(''), at };
}

/** The words of a part of the page as they are read aloud (see placedWords). */
export const wordsOf = (node) => placedWords(node).words;

/**
 * Where each sentence of some words begins and ends among their letters, as [from, to)
 * pairs: the sentences as they are said one by one, with the blank ones left out.
 */
export function sentenceSpans(words) {
  const spans = [];
  let from = 0;
  for (const sentence of sentencesOf(words)) {
    const lead = sentence.length - sentence.trimStart().length, body = sentence.trim().length;
    if (body) spans.push([from + lead, from + lead + body]);
    from += sentence.length;
  }
  return spans;
}

/** Whether what opens (`details`) holds more questions, and no answer of its own: each of those is read with its own, by itself (besidesHtml in service/site.mjs). */
const isKind = (details) => Boolean(details.querySelector?.('details'));

/**
 * What a press on `target` reads, or null for a press that is not on words: the nearest
 * heading, paragraph or line round it (`block`) and its `words`. For a question, the block
 * is the question with its answer: both are read by the press that opens it, and the press
 * that closes it has no words. A question whose answer stands under it, always there, is marked (data-read-together), and pressed
 * is read with it too: "Who sees my letter?" was said, and nothing after (25 Dec 2026).
 */
export function pressed(target) {
  if (!target?.closest || target.closest(NOT_READ)) return null;
  const block = target.closest('summary') ?? target.closest(READABLE);   // the question whole, whatever its words stand in: a heading, on a letter's page
  if (!block || block.closest(NOT_READ)) return null;
  const details = block.matches('summary') ? block.parentElement : null, all = (details && isKind(details) ? block : details) ?? (block.matches('h2') ? block.closest('[data-read-together]') : null) ?? block;
  return { block: all, words: details?.open ? '' : wordsOf(all) };
}

/**
 * A whole page as the parts it is read in, top to bottom: each heading, paragraph and line
 * that can be seen, and each question with its answer, open or not. `scope` is the page's
 * main part. What a press would not read (buttons, players, things out of sight) is left out.
 */
export function partsOf(scope) {
  const parts = [];
  for (const block of scope.querySelectorAll(READABLE)) {
    const question = block.matches('summary');
    const shut = question && block.parentElement.parentElement?.closest('details');   // one of a few of a kind is read though they are shut away, as an answer is
    if (block.closest(NOT_READ) || block.closest('[hidden]:not([data-styled])') || (shut || block).offsetParent === null) continue;   // not for reading, or not on show
    if (!question && (block.closest('details') || block.querySelector(READABLE))) continue;   // read with its question, or part by part
    const part = question && !isKind(block.parentElement) ? block.parentElement : block, words = wordsOf(part);
    if (words) parts.push({ words, about: part });
  }
  return parts;
}

/** The voice for a language among the device's voices: that language exactly, else the same tongue, else the device's choice. */
export function voiceFor(voices, lang) {
  const base = lang.split('-')[0].toLowerCase();
  return voices.find((v) => v.lang?.replace('_', '-').toLowerCase() === lang.toLowerCase())
    ?? voices.find((v) => v.lang?.toLowerCase().startsWith(base))
    ?? null;
}

/**
 * Reads words aloud with the browser's voice, one thing at a time. `say(words, about)`
 * starts, and calls `onChange(about)` then, and `onChange(null)` when it is
 * stopped, or `onChange(null, true)` when all of it has been said; `about` is what it is reading now, and `sentences` how many it is holding.
 * `sayAll(parts)` reads several things one after another, each with its `words` and what
 * it is `about`, from sentence `from` of the first of them, and calls `onChange` as it comes to each, and `onSentence(about, n)` as
 * it begins sentence n of one (then `onSentence(null, -1)` at the end). The words go a sentence at a
 * time, since some browsers cut a long speech short, and all of them are handed over at
 * once, in the press that asked: a browser may refuse a voice that starts later. `repace()` is for when `rate()` may have changed.
 * `speech` is speechSynthesis, `Utterance` SpeechSynthesisUtterance, `rate()` the pace chosen, and `lang()` the language of the page as
 * it is pressed: a browser that translates the page changes it, and an English voice read out the Spanish (24 Dec 2026).
 */
export function createAloud({ speech, Utterance, lang = () => 'en-GB', rate = () => 1, onChange = () => {}, onSentence = () => {}, timer = { set: (fn, ms) => setTimeout(fn, ms), clear: (id) => clearTimeout(id) } }) {
  let turn = 0, about = null, watchdog = null;
  let saying = [];   // kept until they are said: a browser may throw away what nothing holds on to, and never say it has finished
  let going = null;   // what it is saying: every line of it, which it has come to, the language, and the pace they were given at
  const over = (mine, said = false) => {
    if (mine !== turn || about === null) return;
    timer.clear(watchdog);
    about = null;
    saying = [];
    onSentence(null, -1);
    onChange(null, said);
  };
  // Told to stop only when it is talking, or has more to say. A precaution: a browser may
  // lose the next thing it is given if it is told to stop just before it (not checked here).
  const hushVoice = () => { if (speech.speaking !== false || speech.pending) speech.cancel(); };
  const stop = () => {
    if (about === null) return;
    const mine = turn;
    hushVoice();
    over(mine);
  };
  /** Hands the voice every one of `lines` from number `from` on, at the pace chosen now. */
  const handOver = (lines, from, spoken) => {
    const mine = ++turn, pace = rate(), voice = voiceFor(speech.getVoices?.() ?? [], spoken);
    hushVoice();   // anything else the browser's voice was saying
    going = { lines, at: from, spoken, pace };
    saying = lines.slice(from).map(({ sentence, what, nth, first }, i, left) => {
      const u = new Utterance(sentence);
      if (voice) u.voice = voice;
      u.lang = voice?.lang ?? spoken;
      u.rate = 0.95 * pace;
      // as the voice comes to the next part, that is what it is reading; and it says which sentence of it
      u.onstart = () => {
        if (mine !== turn || about === null) return;
        going.at = from + i;
        if (first && i > 0) { about = what; onChange(what); }
        onSentence(what, nth);
      };
      u.onerror = () => over(mine);   // a voice that fails says no more
      if (i === left.length - 1) u.onend = () => over(mine, true);
      speech.speak(u);
      return u;
    });
    // some browsers never say that the voice has finished: never leave it marked for ever
    if (watchdog !== null) timer.clear(watchdog);
    watchdog = timer.set(() => over(mine, going.at === lines.length - 1), speechWatchdogMs(lines.slice(from).map((line) => line.sentence).join(' ')) / pace);
  };
  const sayAll = (parts, spoken = lang(), from = 0) => {
    stop();
    // each sentence, what it is part of, and whether it is the first of that part
    const lines = parts.flatMap(({ words, about: what }) => sentencesOf(words).map((sentence) => sentence.trim()).filter(Boolean).map((sentence, nth) => ({ sentence, what, nth, first: nth === 0 })));
    if (!lines.length) return;
    about = lines[0].what;
    onChange(about);
    handOver(lines, Math.min(from, lines.length - 1), spoken);
  };
  // A pace chosen while it reads is taken up at once, as a player takes it up. A voice handed its words keeps the rate it was
  // given with them, so the sentence it is in is said again from its start, and the rest of them after it, at the new one.
  const repace = () => { if (about !== null && rate() !== going.pace) handOver(going.lines, going.at, going.spoken); };
  const say = (words, what, spoken) => sayAll([{ words, about: what }], spoken);
  return { say, sayAll, stop, repace, get about() { return about; }, get sentences() { return saying.length; } };
}

export function startAloud() {
  const root = document.documentElement, speech = window.speechSynthesis, Utterance = window.SpeechSynthesisUtterance;
  if (!speech || !Utterance) return;   // a browser with no voice: the choice stays out of sight (boot.js and site.css)
  speech.getVoices();   // some browsers only start fetching their voices when first asked
  const on = () => root.dataset.aloud === 'on';
  // "Read this page to me": the buttons that read the whole page, and whether one of them is
  const readers = [...document.querySelectorAll('button[data-read-page]')], awake = screenKeeper();   // and the screen stays on for it, as it does for a reel
  // leads: it brings what it reads into sight, until they move the page themselves; rests: the part and the sentence it had come to when it was stopped, and `left` how far down the page was
  let wholePage = false, leads = false, first = null, rests = null, left = 0;
  // The key that stops it stays in sight at the foot of the screen. The one that began it is the last thing on a page, which goes to its top as the voice
  // begins: whoever scrolled down to stop it was taken back up at each new part, every two or three seconds (25 Dec 2026). Stopped, the same key goes on from
  // that very sentence, and goes once they have gone a screen on by themselves; the page's own key always begins at the top
  const halt = readers.length ? document.body.appendChild(Object.assign(document.createElement('button'), { type: 'button', className: 'btn btn-paper stop-reading', textContent: 'Stop reading', hidden: true })) : null;
  const label = () => {
    awake.keep(wholePage);
    for (const button of readers) button.classList.toggle('is-reading', wholePage);   // out of sight, its room kept: one key stops it, not two
    if (!halt) return;
    const held = document.activeElement;
    halt.textContent = wholePage ? 'Stop reading' : 'Go on reading';
    halt.hidden = !wholePage && !rests;
    // where a phone gives the keyboard to nothing that is tapped, a screen reader stood on a key that had gone
    if (wholePage ? readers.includes(held) || held === document.body : halt.hidden && held === halt) (wholePage ? halt : readers[0]).focus({ preventScroll: true });
  };
  const barFoot = () => Math.max(0, document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0);
  // The sentence being said is marked in the words themselves, as a reel marks it in its
  // captions, where the browser can mark a run of words without the page being changed.
  const marks = window.CSS?.highlights && window.Highlight ? window.CSS.highlights : null;
  let placed = null;   // the part being read: where its letters are, and where its sentences begin and end
  const mark = (block, nth) => {
    if (!(block instanceof Element)) { marks?.delete('aloud'); placed = null; return; }
    if (wholePage) rests = block === first && !nth ? null : { block, nth };
    const follows = wholePage && leads && nth > 0;   // a paragraph longer than the screen: its next sentence is brought up as the voice comes to it
    if (!marks && !follows) return;
    if (placed?.block !== block) {
      const { words, at } = placedWords(block);
      placed = { block, at, spans: sentenceSpans(words) };
    }
    const letters = placed.spans[nth] ? placed.at.slice(...placed.spans[nth]).filter(Boolean) : [];
    if (!letters.length) { marks?.delete('aloud'); return; }
    const range = document.createRange();
    range.setStart(letters[0].node, letters[0].offset);
    range.setEnd(letters.at(-1).node, letters.at(-1).offset + 1);
    marks?.set('aloud', new window.Highlight(range));
    if (!follows || block.matches('details:not([open])')) return;   // a shut question's answer is said, and is nowhere on the page to be gone to
    const { top, bottom } = range.getBoundingClientRect(), bar = barFoot();
    if (bottom > top && top < bar || bottom > halt.getBoundingClientRect().top) scrollBy({ top: top - bar - (innerHeight - bar) / 4, behavior: calm() ? 'auto' : 'smooth' });
  };
  const aloud = createAloud({
    speech, Utterance, lang: () => root.lang || 'en-GB', rate: () => rateOf(root.dataset.pace), onSentence: mark,
    onChange: (block, said) => {
      for (const was of document.querySelectorAll('.is-aloud')) was.classList.remove('is-aloud');
      if (block === null && wholePage) { [wholePage, left] = [false, scrollY]; if (said) rests = null; label(); }
      if (!(block instanceof Element)) return;
      block.classList.add('is-aloud');
      // reading the whole page, it keeps what it is reading in sight
      if (!wholePage) return;
      const room = innerHeight - barFoot() - 2 * halt.offsetHeight;
      if (leads) block.scrollIntoView({ block: block.offsetHeight > room ? 'start' : 'center', behavior: calm() ? 'auto' : 'smooth' });   // one longer than that by its beginning
    }
  });
  const begins = (at = null) => {
    const parts = partsOf(document.querySelector('main')), from = parts.findIndex(({ about }) => about === at?.block);
    if (!parts.length) return;
    hush();   // any reel that is talking
    [wholePage, leads, first, rests] = [true, true, parts[0].about, null];
    label();
    aloud.sayAll(parts.slice(Math.max(0, from)), undefined, from < 0 ? 0 : at.nth);   // from where it was stopped, for a knock at the door: the privacy page is 14 minutes long
  };
  for (const button of readers) button.addEventListener('click', () => begins());
  halt?.addEventListener('click', () => { if (wholePage) aloud.stop(); else begins(rests); });
  // the page moved by its reader, and not what is in a panel over it: Slower, chosen there, left the voice reading on out of sight
  const moved = () => { if (!document.querySelector('dialog[open]')) leads = false; };
  for (const by of ['wheel', 'touchmove']) addEventListener(by, moved, { passive: true });
  addEventListener('pointerdown', ({ clientX }) => { if (clientX >= root.clientWidth) moved(); });   // its scroll bar
  document.getElementById('comfort')?.addEventListener('close', () => { leads = true; });   // that panel's key may be at the page's foot: shut, the page goes back to the voice
  addEventListener('scroll', () => { if (rests && !wholePage && Math.abs(scrollY - left) > innerHeight) { rests = null; label(); } }, { passive: true });
  addEventListener('keydown', ({ key }) => {
    if (/^(?:Arrow(?:Up|Down)|Page(?:Up|Down)|Home|End)$/.test(key)) moved();
    if (key === 'Escape' && wholePage && !document.querySelector('dialog[open]')) aloud.stop();
  });
  addTalker({ pause: aloud.stop });   // a reel that starts to play stops it
  addEventListener('reelplay', () => { if (rests) { rests = null; label(); } });   // with no key left lying over the reel
  document.addEventListener('click', (e) => {
    if (!on() || String(getSelection?.() ?? '')) return;   // someone selecting words is not asking to hear them
    const found = pressed(e.target);
    if (!found) return;
    if (aloud.about === found.block || !found.words) { aloud.stop(); return; }   // pressed again, or a question closed: stop
    hush();   // any reel that is talking
    if (wholePage) { [wholePage, left] = [false, scrollY]; label(); }   // a press on some words takes over from the whole page, which can be gone on with after them
    aloud.say(found.words, found.block);
    found.block.closest('dialog')?.addEventListener('close', aloud.stop, { once: true });   // a panel shut is read no more
  });
  // Choosing it, in Easier reading or with a button on the page, says so aloud, so it is plain
  // at once that it works; switching it off stops it. (A choice is always a press.) Any other choice stops nothing: with this
  // one off, as it is for most, bigger letters or Slower chosen while the page was being read stopped it dead (24 Dec 2026)
  let was = on();
  addEventListener('comfort', ({ detail }) => {
    const now = on();
    if (now && !was) {
      if (detail !== 'elsewhere') { hush(); aloud.say('On. Press a heading or a sentence to hear it.', 'the choice', 'en-GB'); }   // chosen in another tab, that one says so: this one talked too, over it, and stopped the reel playing here (25 Dec 2026)
    } else if (was && !now) aloud.stop(); else aloud.repace();
    was = now;
  });
  addEventListener('pagehide', () => speech.cancel());   // a voice left talking carries on into the next page
}
