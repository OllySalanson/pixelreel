// Make it right here: what the service needs to take a visitor's request for a reel, whether
// or not it has been given a writer to write one (service/writer.mjs, which needs the Claude
// API and so is only loaded when the feature is switched on). A visitor gives one thing to
// explain: a link or a few words, some writing, a PDF, a Word document or a picture.
import { ABOUT_MAX, apartFromLinks, CHAIN_MAX, EMPTY_FILE_SAYS, fewWords, fileKind, isLink, linkSays, linksSay, LINK_MAX, NOTE_MAX, NOTES_MAX, noteFits, NOTHING_SAYS, PDF_MAX, PICTURE_MAX, saysSomething, TEXT_MAX } from '../site/js/given.js';
import { ANYWHERE, guessPlace, isPlace } from '../site/js/place.js';
import { DocxError, PICTURE_HERE, wordsOfDocx } from './docx.mjs';
import { LIMITS } from './limits.mjs';

export { ABOUT_MAX, CHAIN_MAX, NOTE_MAX, NOTES_MAX, PDF_MAX, PICTURE_MAX, TEXT_MAX };

/** The most words a request to /try may carry as JSON: the longest writing, in the widest letters, quoted. */
export const MAX_WORDS_BODY = TEXT_MAX * 4 + 1024;

/** The most a request to /try may carry as JSON: those words, and with them the biggest file, written as base64. */
export const MAX_JSON_BODY = MAX_WORDS_BODY + Math.ceil(PDF_MAX / 3) * 4;

/** Why no reel was made, said without its writer's own words, which may say again what was asked: to whoever did not ask (whyNot in reels.mjs). */
export const WONT_SAYS = 'Claude could not make a reel about that. Try something else.';

/** What a visitor is told where nothing that came back was a reel. */
export const BLANK_SAYS = 'Claude did not write a reel that time. Try again.';

/**
 * Something the visitor can be told, in plain words: their request cannot be made into a
 * reel. `free` says Claude was never paid to look at it, so it should not count as one of
 * the visitor's goes. `paused` says the Claude API turned the service itself away (no credit
 * left, a key refused): no reel can be made for anyone until that is put right (Pause, limits.mjs).
 * `final` says no other writer could do better, so none is asked (writeChecked in writer.mjs).
 */
export class TryError extends Error {
  /**
   * `free`: it never reached a paid writer, so it is none of the visitor's goes. `ours`: a paid writer was asked, but it failed
   * through Pixel Reel's own doing, not the visitor's (today's web searches used up), so it is given back to the visitor as `free`
   * is, but the day's limit keeps it, as what it cost was paid. `unread`: a page they gave would not open, or had nothing in it, so
   * they have no reel: it is not one of the reels they may make (door.mjs), but their hour and the day keep it, as trying it was
   * paid for. `paused`: the box is paused for everyone. `final`: no other writer is to try it. `wont`: its writer read what was asked, and
   * would not, or could not, make a reel of it: its answer, not a slip. `blank`: what its writer sent was no reel at all, or broke off before its end, or nothing could be made of the photo or paper they gave, so it is not one of
   * theirs either, but their hour and the day keep it as they keep `unread`. `again`: its website would not open it just now, so the same link may do better later.
   */
  constructor(message, { free = false, ours = false, unread = false, paused = false, final = false, wont = false, blank = false, again = false } = {}) {
    super(message);
    this.free = free;
    this.ours = ours;
    this.unread = unread;
    this.blank = blank;
    this.again = again;
    this.paused = paused;
    this.final = final;
    this.wont = wont;
  }
}

/** Everything a keyboard cannot type and a page should not hold: control characters, but for `keep`. */
const plain = (words, keep = '') => [...words].filter((ch) => keep.includes(ch) || (ch >= ' ' && ch !== '\u007f')).join('');

/**
 * True for words `length` letters long before they are tidied, far longer than `most`, which no tidying could bring within it and which are
 * turned away before anything is done with them: they are tidied while every other visitor waits, and a request may
 * carry about 14 MB (MAX_JSON_BODY), which took over a second to tidy (18 Dec 2026). The page sends them tidied already.
 */
const farTooLong = (length, most) => length > most * 4;

/** Each line's spaces and tabs at its end taken off, in time that grows only with its length, as no pattern that looks along a run of spaces from each one would. */
const endsTrimmed = (words) => words.split('\n').map((line) => {
  let end = line.length;
  while (end && (line[end - 1] === ' ' || line[end - 1] === '\t')) end--;
  return line.slice(0, end);
}).join('\n');

/** What is said of writing that is too much for one reel, and of a Word document, which is taken as writing is. */
const TOO_MUCH = 'That is too much for one reel. Give it less: a few pages at most.';

const BARE = /^(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.){1,4}(?:com|org|uk|ie|scot|wales|cymru|london|gov|edu|eu|info)(?:\/\S*)?$/i, NO_SITE = /^(?:co|org|gov|ac|nhs|ltd|me|sch)\.uk$/i;
/**
 * Names that are words to everybody, and to whoever writes a reel: "booking.com" typed alone asks what it is, and most of these turn a reader of pages away, which would leave no reel
 * at all (25 Dec 2026). Any other name is opened, as "mybakery.co.uk" taken for words had a bakery made up for it: add only what the whole country knows.
 */
const KNOWN = new Set(('airbnb aldi apple argos asda asos autotrader boots booking change chatgpt currys deliveroo disneyplus dropbox duolingo ebay etsy expedia fortnite google gofundme gumtree ikea '
  + 'johnlewis just-eat justgiving klarna lidl microsoft minecraft moneysavingexpert monzo netflix openai paypal rightmove roblox sainsburys screwfix shein skyscanner snapchat spotify temu tesco '
  + 'thetrainline ticketmaster tripadvisor trustpilot uber ubereats vinted whatsapp wikipedia zoopla').split(' '));
const known = (note) => KNOWN.has(/^(?:www\.)?([a-z\d-]+)\.(?:com|co\.uk|org)\/?$/i.exec(note)?.[1].toLowerCase());
/** A line that asks for something: beside "Come to our sale on Saturday, free cake", an address is a part of what is said. */
const ASKS = /\?["'\u201d\u2019)]*$|^\W*(?:what|who|how|why|when|where|which|is|are|can|does|do|please|explain|summari[sz]e|tell|show|read|make|turn)\b/i;
/** A note that is a website's address and nothing else, typed as people say it ("mybakery.co.uk"), with the "https://" that makes it a link; but "amazon.com", which nobody here can read, and "booking.com" are the names of things to explain. */
const addressed = (said) => {
  const note = said.replace(/[.,]$/, '');
  return !BARE.test(note) || NO_SITE.test(note) || known(note) || /^(?:(?:www|m)\.)?youtube\.com\/?$/i.test(note) || (!/\/./.test(note) && linkSays(`https://${note}`)) ? said : `https://${note}`;
};
/** The notes a note is (apartFromLinks), with such an address on a line beside what is asked of it too. */
const withAddress = (note) => {
  const lines = note.split('\n').map((line) => line.trim()), one = lines.some((line) => ASKS.test(line)) || lines.every((line) => BARE.test(line));
  return [note, ...(one ? [lines.map(addressed).join('\n')] : [])].map(apartFromLinks).find((apart) => apart.length > 1) ?? [addressed(note)];
};

/** What the visitor asked for, tidied to one line, or a TryError saying why it will not do. */
export function tidyAbout(about) {
  if (typeof about !== 'string') throw new TryError(NOTHING_SAYS);
  if (farTooLong(about.length, ABOUT_MAX)) throw new TryError(`Keep it to a link, or a few words: ${ABOUT_MAX} letters at most.`);
  // control characters would let a request break out of the line it is quoted on
  const words = addressed(plain(about).replace(/\s+/g, ' ').trim());
  if (!saysSomething(words)) throw new TryError(NOTHING_SAYS);
  if (words.length > ABOUT_MAX) throw new TryError(`Keep it to a link, or a few words: ${ABOUT_MAX} letters at most.`);
  // every web address in a few words is read: a video, a site that turns Claude away or a PDF is said now, and costs nothing
  const refused = linksSay(words);
  if (refused) throw new TryError(refused);
  return words;
}

/** Writing the visitor pasted or dropped in, tidied but with its lines kept, or a TryError saying why it will not do. */
export function tidyText(text) {
  if (typeof text !== 'string') throw new TryError(NOTHING_SAYS);
  if (farTooLong(text.length, TEXT_MAX)) throw new TryError(TOO_MUCH);
  // a long run of spaces with no line end after it once took the square of its length here (60,000 took 2.4 s): endsTrimmed
  const words = endsTrimmed(plain(text.replace(/\r\n?/g, '\n'), '\n\t')).replace(/\n{3,}/g, '\n\n').trim();
  if (!saysSomething(words)) throw new TryError(NOTHING_SAYS);
  if (words.length > TEXT_MAX) throw new TryError(TOO_MUCH);
  return words;
}

/**
 * Throws a TryError for the first note that is a link Pixel Reel cannot read (linkSays in site/js/given.js), or that has one among a
 * few words, as every link there is read too (linksIn in service/writer.mjs); one in a piece of writing is never read.
 */
function refuseLinks(notes) {
  const refused = notes.map((note) => (fewWords(note) ? linksSay(note) : linkSays(note))).find(Boolean);
  if (refused) throw new TryError(refused);
}

/**
 * What someone gave in the box beside a reel (a link, their words), tidied, each to one line, or a TryError
 * saying why they will not do: at least one, at most NOTES_MAX, none longer than it may be (noteFits).
 * With `orNone` there may be none: a file was given with them, and is enough by itself.
 */
export function tidyNotes(notes, { orNone = false } = {}) {
  if (orNone && notes === undefined) return [];
  if (!Array.isArray(notes)) throw new TryError(NOTHING_SAYS);
  if (notes.length > NOTES_MAX) throw new TryError(`That is too many notes for one reel: ${NOTES_MAX} at most.`);
  if (notes.some((note) => typeof note === 'string' && farTooLong(note.length, LINK_MAX))) throw new TryError(`A note can be ${NOTE_MAX} letters at most.`);
  const tidied = notes.map((note) => (typeof note === 'string' ? addressed(plain(note).replace(/\s+/g, ' ').trim()) : ''));
  if (!tidied.every(noteFits)) throw new TryError(`A note can be ${NOTE_MAX} letters at most.`);
  // a note of only marks ("???") says nothing, and is left out: with nothing else, it is turned away for free (saysSomething)
  const kept = tidied.filter(saysSomething);
  if (!kept.length && !orNone) throw new TryError(NOTHING_SAYS);
  if (!orNone) refuseLinks(kept);   // as for a link given by itself: said now, it costs nothing. Beside a photo or a document no page is opened, and the box says so
  return kept;
}

/**
 * The notes someone left in the box on the home page for their first reel, tidied, each with its lines kept, or a TryError saying why they will not
 * do: there is no reel before it, so a note may be a link, a question, or a long piece of
 * writing such as a meeting's transcript, so long as all of them together are no more than
 * one piece of writing may be (TEXT_MAX). With `orNone` there may be none: a file was given
 * with them, and is enough by itself.
 */
export function tidyFirstNotes(notes, { orNone = false } = {}) {
  if (orNone && notes === undefined) return [];
  if (!Array.isArray(notes)) throw new TryError(NOTHING_SAYS);
  if (notes.length > NOTES_MAX) throw new TryError(`That is too many notes for one reel: ${NOTES_MAX} at most.`);
  if (farTooLong(notes.reduce((sum, note) => sum + (typeof note === 'string' ? note.length : 0), 0), TEXT_MAX)) throw new TryError(TOO_MUCH);
  const kept = notes.filter((note) => typeof note === 'string' && saysSomething(note)).flatMap((note) => withAddress(tidyText(note)));
  if (!kept.length && !orNone) throw new TryError(NOTHING_SAYS);
  if (!orNone) refuseLinks(kept);   // as beside a reel
  // the link beside them, one as in the box, is not of the writing, and has a length of its own: the box cut a long text to fit, and was then told it was too much (24 Dec 2026)
  const beside = kept.findIndex((note) => isLink(note) && note.length <= LINK_MAX);
  if (kept.filter((_, i) => i !== beside).join('\n').length > TEXT_MAX) throw new TryError(TOO_MUCH);
  return kept;
}

/**
 * The ways a reel can be asked for again, once it has been watched, and what Claude is told
 * for each: the rest of "Write it again, ...".
 */
export const AGAIN = {
  simpler: 'in simpler words: shorter sentences, everyday words, and one small idea a scene. Leave out, or explain, any word a ten-year-old might not know. It may have a scene or two more, if that keeps each one simple.',
  shorter: 'much shorter: about half as long, with only the three or four scenes that matter most.'
};

/**
 * The same of a letter somebody was sent, or of any careful paper (carefulOf, writer.mjs): whoever watches acts on the reel in place of reading it. "Only the three or four scenes that matter most"
 * could leave out the day to pay by, or that who has paid already can ignore it, and nothing looked for what had gone (25 Dec 2026).
 */
const THEY_ACT = 'It is of a letter or a paper, and whoever watches acts on the reel in place of reading it.';
export const AGAIN_PAPER = {
  simpler: `${AGAIN.simpler} ${THEY_ACT} So every day, sum, way out, right and help in it stays, and everything they must not do, with every limit and dose, and whatever would send them to 999, 111 or a hospital, in simpler words, each as sure as it is there, with its "if", "may", "only" or "they say".`,
  shorter: `shorter, with nothing gone that they would be hurt by not knowing. ${THEY_ACT} What it is and who it is from stay, in the fewest words that say it, and so do all of these that the reel has: whatever would send them to 999, 111 or a hospital, which stays first where it is first; everything they must not do, and every limit and dose; every day they must act by; every sum they may have to pay, and whether it is owed or only asked for; every way out of it, and who can ignore it; every right to question it or say no, and by when; every help it offers, and who to ask; what they must bring, send or turn up to; and what happens if they do nothing. Each stays as sure as it is there, with its "if", "may", "only" or "they say", and a number or an address they need stays in a caption. All the rest goes: what is said twice, what a word means where a plainer word will do, how things came about, and every scene with none of these in it. Two or three of these may share a scene. A little too long is better than one of them lost.`
};

/** What a reel made again is called for how it was made (againTitle): the word added to its name. */
const AGAIN_WORDS = { simpler: 'Simpler', shorter: 'Shorter' };

/**
 * The name of a reel made again `how` from one called `title`, so that it and the reel it was made
 * from are told apart in the list of a visitor's reels (usability test, 12 Dec 2026: two "Why leap
 * years?" cards, and which was the easy one?): "Why leap years? Simpler", "Tea: Shorter". A reel that
 * was itself made again (`remade`) has its word taken off first, so one made simpler and then shorter
 * is "Tea: Simpler and shorter", and one made simpler twice still "Tea: Simpler". A long name gives way
 * at a word, so that the whole is no longer than a name may be: Make a simpler one under a reel whose name
 * was over 71 letters failed every time, as Claude cannot put right a name it did not write (24 Dec 2026).
 */
export function againTitle(title, how, { remade = false } = {}) {
  let base = String(title).trim();
  const said = new Set([how]);
  const added = remade ? base.match(/(?::? )(Simpler|Shorter)(?: and (simpler|shorter))?$/) : null;
  if (added) {
    base = base.slice(0, added.index);
    for (const word of added.slice(1)) if (word) said.add(word.toLowerCase());
  }
  const words = Object.keys(AGAIN_WORDS).filter((one) => said.has(one)).map((one, i) => (i ? one : AGAIN_WORDS[one]));
  const ends = words.join(' and '), joined = (name) => `${name}${/[?!.]$/.test(name) ? ' ' : ': '}${ends}`;
  if (joined(base).length <= LIMITS.titleChars) return joined(base);
  return joined(`${base.slice(0, LIMITS.titleChars - ends.length - '... '.length).replace(/\s+\S*$/, '').replace(/[\s,;:.-]+$/, '')}...`);
}

const UNREADABLE_FILE = 'Pixel Reel can read a PDF, a Word document, a photo, or plain writing. Save that as a PDF, then give it again.';

/** What is said of a Word document that cannot be read (locked or broken), or that has no words in it (pictures alone). */
const UNREADABLE_WORD = 'That Word document could not be read. Save it as a PDF, then give it again.';
const WORDLESS_WORD = 'That Word document has no words in it to read. Save it as a PDF, then give it again.';
/** And of one that is a picture with a line or two beside it: the reel was of the line, and said nothing of the letter in the picture (24 Dec 2026). */
const PICTURED_WORD = 'That Word document is mostly a picture, and we cannot read a picture in one. Save it as a PDF, then give it again.';
/** The fewest words a Word document with a big picture in it has beside it to be made a reel of, as a PDF has (WORDS_LEAST in pdf.mjs). */
const BESIDE_PICTURE_LEAST = 20;

/**
 * A file the visitor gave, from its own bytes, which must begin as a PDF ({ kind: 'pdf', data })
 * or a picture ({ kind: 'picture', type, data }) does, whatever it is called, or be a Word
 * document ({ kind: 'docx', text }: its words, read here, as plain writing is: wordsOfDocx), or
 * a TryError saying why it will not do. `data` is base64, as the Claude API takes it.
 */
export function fileOf(bytes) {
  if (!bytes.length) throw new TryError(EMPTY_FILE_SAYS);
  const kind = fileKind(bytes);
  if (!kind) return docxOf(bytes);
  if (kind === 'application/pdf') {
    if (bytes.length > PDF_MAX) throw new TryError('That file is too big. Give it a shorter one, or only the pages that matter.');
    return { kind: 'pdf', data: bytes.toString('base64') };
  }
  if (bytes.length > PICTURE_MAX) throw new TryError('That picture is too big. Try a smaller one, or a screenshot.');
  return { kind: 'picture', type: kind, data: bytes.toString('base64') };
}

/** A Word document's words ({ kind: 'docx', text }), tidied as pasted writing is and held to the same length, or a TryError. */
function docxOf(bytes) {
  if (bytes.length > PDF_MAX) throw new TryError('That file is too big. Give it a shorter one, or only the pages that matter.');
  let words;
  try {
    words = wordsOfDocx(bytes, { most: TEXT_MAX * 2 });
  } catch (err) {
    if (!(err instanceof DocxError)) throw err;
    throw new TryError(err.why === 'big' ? TOO_MUCH : UNREADABLE_WORD);
  }
  if (words === null) throw new TryError(UNREADABLE_FILE);
  if (words.includes(PICTURE_HERE) && (words.replaceAll(PICTURE_HERE, '').match(/[\p{L}\p{N}]+/gu) ?? []).length < BESIDE_PICTURE_LEAST) throw new TryError(PICTURED_WORD);
  if (!words.trim()) throw new TryError(WORDLESS_WORD);
  return { kind: 'docx', text: tidyText(words) };
}

/**
 * A file given by itself, with nothing asked of it: a Word document is its words, as if they had been pasted (kind 'text'),
 * marked `word` so that the reel's end says it is from a document (fromOf in writer.mjs).
 */
const alone = (file) => (file.kind === 'docx' ? { kind: 'text', text: file.text, word: true } : file);

/** A TryError if the notes and the Word document given with them are, together, more than one piece of writing may be. */
function together(notes, file) {
  if (file?.kind === 'docx' && [...notes, file.text].join('\n').length > TEXT_MAX) throw new TryError(TOO_MUCH);
}

/** What a file the visitor gave is called, to Claude, and in the notes kept with its reel: a PDF and a Word document are both a document. */
export const called = (file) => (file.kind === 'picture' ? 'picture' : 'document');

/** A file that came inside JSON, as { data } (its bytes in base64), with notes beside it: see fileOf. */
function fileIn(file) {
  if (file?.data === '') throw new TryError(EMPTY_FILE_SAYS);
  if (typeof file?.data !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(file.data)) throw new TryError(UNREADABLE_FILE);
  return fileOf(Buffer.from(file.data, 'base64'));
}

/**
 * What a request to /try asks to have explained, from its body, or a TryError saying why it
 * will not do. JSON brings { about } (a link or a few words: { kind: 'words', about }),
 * { text } (writing: { kind: 'text', text }), { again, how } (a reel made earlier, to be
 * written again simpler or shorter: { kind: 'again', id, how }) or { next, notes } (the notes
 * left on a reel, for the next reel to answer: { kind: 'follow', id, notes }), or { notes }
 * alone (the notes left in the box on the home page, for a first reel: { kind: 'notes', notes }); anything else
 * is a file's own bytes (fileOf: { kind: 'pdf', data } or { kind: 'picture', type, data }, or
 * a Word document's words as writing: { kind: 'text', text }).
 * Notes may come with one file, a PDF, a Word document or a picture clipped to them: { file: { data } }, its
 * bytes in base64. It goes with them as `file` (as fileOf gives it), and then there need be
 * no notes at all; a file with no notes and no reel before it is the file alone. A Word
 * document and the notes with it are, together, no longer than one piece of writing may be.
 * An `effort` (how much drawing, Low, Medium or High, which a page or a button from before there
 * was one way may still send) is never read: every reel is drawn the one way (DRAW in drawer.mjs).
 */
export function sourceOf(type, bytes) {
  if (/^application\/json\b/i.test(type ?? '')) {
    let body;
    try { body = JSON.parse(bytes.toString('utf8')); } catch { body = null; }
    const file = body?.file === undefined ? null : fileIn(body.file), withFile = file ? { file } : {};
    if (body?.next !== undefined) {
      // the next reel, made from the notes left on this one (the service finds the chain of reels before it, in service/server.mjs)
      if (typeof body.next !== 'string' || !/^[A-Za-z0-9_-]{22}$/.test(body.next)) throw new TryError('That reel cannot be followed.');
      const notes = tidyNotes(body.notes, { orNone: Boolean(file) });
      together(notes, file);
      return { kind: 'follow', id: body.next, notes, ...withFile, ...(body.narrator ? { narrator: body.narrator } : {}) };
    }
    if (body?.notes !== undefined || file) {
      // a first reel, from the notes left in the box on the home page: there is no reel before it
      const notes = tidyFirstNotes(body.notes, { orNone: Boolean(file) });
      together(notes, file);
      if (!notes.length) return { ...alone(file), language: body.language, narrator: body.narrator };   // the file alone, as if its own bytes had been sent
      return { kind: 'notes', notes, ...withFile, language: body.language, narrator: body.narrator };
    }
    if (body?.again !== undefined) {
      // a reel to write again: which one, and how (the service finds the reel itself, in service/server.mjs)
      if (typeof body.again !== 'string' || !/^[A-Za-z0-9_-]{22}$/.test(body.again) || !Object.hasOwn(AGAIN, body.how)) throw new TryError('That reel cannot be made again.');
      return { kind: 'again', id: body.again, how: body.how };
    }
    // `language` and `narrator` are what was asked for, as they came: the service knows which it offers (languageOf, narratorOf)
    if (typeof body?.text === 'string') return { kind: 'text', text: tidyText(body.text), language: body.language, narrator: body.narrator };
    return { kind: 'words', about: tidyAbout(body?.about), language: body?.language, narrator: body?.narrator };
  }
  return alone(fileOf(bytes));
}

/**
 * How far Claude has got with a reel, from as much of its reply as has arrived: { title,
 * scenes }. `title` is the reel's own (null until it is written whole), and `scenes` is how
 * many scenes are written so far: one for each caption that is finished, since every scene
 * has one, and nothing else in a reel is called a caption. `tone` and `real` are what it says of
 * itself (src/grave.js), where it does so before its scenes, as every one of 61 did (24 Dec 2026).
 */
export function writtenSoFar(text) {
  const quoted = '"((?:[^"\\\\]|\\\\.)*)"';
  // only a title that comes before the scenes is the reel's: a scene has one too, and so have some pictures
  const [top] = text.split(/"scenes"\s*:/), named = new RegExp(`"title"\\s*:\\s*${quoted}`).exec(top), tone = /"tone"\s*:\s*"(grave|calm)"/.exec(top)?.[1];
  let title = null, real = null;
  try {
    real = JSON.parse(/"real"\s*:\s*(\[[^\][{}]*\])/.exec(top)?.[1] ?? 'null');
  } catch {
    // names that do not read: the reel's rules know most of them
  }
  try {
    if (named) title = String(JSON.parse(`"${named[1]}"`)).replace(/\s+/g, ' ').trim().slice(0, 80) || null;
  } catch {
    // an escape Claude has only half written: the title is not there yet
  }
  return { title, scenes: (text.match(new RegExp(`"caption"\\s*:\\s*${quoted}`, 'g')) ?? []).length, done: scenesSoFar(text), ...(tone ? { tone } : {}), ...(real?.length ? { real } : {}) };
}

/**
 * The scenes of a reel Claude is still writing that are written whole, from as much of its
 * reply as has arrived: each one read as it is, once its closing brace has come, for the
 * reel's page to draw their pictures while it waits. A scene that will not read is left out.
 */
export function scenesSoFar(text) {
  const start = /"scenes"\s*:\s*\[/.exec(text);
  if (!start) return [];
  const done = [];
  let depth = 0, from = -1, quoted = false, escaped = false;
  for (let i = start.index + start[0].length; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === '{' || c === '[') {
      if (depth === 0 && c === '{') from = i;
      depth++;
    } else if (c === '}' || c === ']') {
      if (depth === 0) break;   // the end of the scenes
      depth--;
      if (depth === 0 && from >= 0) {
        try {
          const scene = JSON.parse(text.slice(from, i + 1));
          if (scene && typeof scene === 'object' && !Array.isArray(scene)) done.push(scene);
        } catch {
          // not a scene that reads: the page does without its picture
        }
        from = -1;
      }
    }
  }
  return done;
}

/** What each language Peter can read is called by the people who speak it, for the box's choice of language. */
export const OWN_NAMES = { english: 'English', french: 'Français', german: 'Deutsch', spanish: 'Español', italian: 'Italiano', portuguese: 'Português', dutch: 'Nederlands' };

/**
 * The language a visitor asked for their reel in, as the recorder knows it: null for
 * English, or for none asked for. `offered` are the languages besides English that Peter
 * can read here; anything else is a TryError.
 */
export function languageOf(asked, offered = []) {
  if (asked === undefined || asked === null || asked === '' || asked === 'english') return null;
  if (typeof asked !== 'string' || !offered.includes(asked)) throw new TryError('Our storyteller cannot read that language here. Choose another.');
  return asked;
}


/** True if `zone` is a time zone this machine knows by that name (Europe/London, Asia/Calcutta). */
export function isZone(zone) {
  if (typeof zone !== 'string' || zone.length > 64 || !/^[A-Za-z][A-Za-z0-9_+\-/]*$/.test(zone)) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Where a request for a reel says its visitor is, from its headers: { place, zone }. `place` is the country (GB, US) or
 * the UK's nation (GB-SCT) the page sent as chosen or guessed (x-reel-place, place.js), or null for Anywhere, or, where
 * it sent none, guessed here as the page would guess it: from the browser's time zone (x-reel-zone), then the languages
 * it asks for (Accept-Language), which is all the browser's toolbar button gives (it promises to send the page's address
 * and nothing else: extension/store/listing.md). Null where nothing says. A page of the website always sends one, and
 * one that does not is asked to reload before anything is guessed (handleTry in server.mjs). `zone` is that time zone, for the day it is
 * there, or null. Nothing is looked up anywhere: it costs nothing.
 */
export function whereOf(headers = {}) {
  const asked = headers['x-reel-place'], zone = isZone(headers['x-reel-zone']) ? headers['x-reel-zone'] : null;
  if (asked === ANYWHERE) return { place: null, zone };
  if (isPlace(asked)) return { place: asked, zone };
  const languages = String(headers['accept-language'] ?? '').split(',').map((tag) => tag.split(';')[0].trim()).filter(Boolean).slice(0, 8);
  return { place: guessPlace({ zone, languages }), zone };
}

// "It came with their logo and everything. Is it a scam?" tells of a logo and asks for none: beside `with` and `like` it is asked for only where it is theirs, or attached,
// or where something is to be made with it; and somebody else's only where that is what is asked to be done, "Add their logo at the end" (25 Dec 2026)
const LOGO = /\b(?:use|put|add|include|show|insert|place|feature|want|(?:would|['\u2019]d)\s+like|end\s+(?:it\s+)?(?:on|with))\b[^.?!\n]{0,40}?\b(?:(?:my|our|this)\s+(?:[\w'&-]+\s+){0,3}|the\s+(?:attached\s+)?)logos?\b|\b(?:with|like)\b[^.?!\n]{0,40}?\b(?:my|our)\s+(?:[\w'&-]+\s+){0,3}logos?\b|\b(?:my|our)\s+(?:[\w'&-]+\s+){0,3}logos?\s+(?:at|in|on)\b|\bwith\s+(?:the|an?|their)\s+attached\s+logos?\b|\b(?:make|do|finish|end)\s+(?:it|this|one|a\s+(?:reel|video|cartoon))\b[^.?!\n]{0,30}?\bwith\s+(?:the|their)\s+(?:[\w'&-]+\s+)?logos?\b|(?:^|[.!?,\n]\s*|\b(?:please|then|(?:can|could|would)\s+you)\s+)(?:use|put|add|include|show|insert|place)\s+(?:their|his|her|its)\s+(?:[\w'&-]+\s+){0,3}logos?\b/i;
const ASKS_ABOUT = /^\W*(?:why|how|what|who|when|where|which|is|are|was|does|do|did|should)\b|\bhow\s+to\b/i;

/** "Logo at the end please", set apart from what was asked; and a title that only sounds as if it asks, "What our cafe sells with our logo". */
const LOGO_THERE = /^\W*(?:and\s+|with\s+)?(?:an?\s+|the\s+)?logos?\s+at\s+the\s+(?:end|start|beginning|top|bottom)\b/i;
const TITLED = /^\W*(?:what|how|why|who|where|when)\s+(?:my|our|we|you)\b.*\bwith\s+(?:my|our|the)\s+(?:[\w'&-]+\s+){0,3}logos?(?:\s+(?:at|on|in)\s+(?:it|the\s+\w+))?[\s,]*(?:please\b)?[\s.!?)]*$/i;

/**
 * Whether a sentence of what was typed asks for a logo in the reel. Of one that asks something, only what is set apart from the question can: "What our cafe
 * sells, with our logo" was taken to ask about a logo, and nobody was told that it was left out (24 Dec 2026). Never where the question is about one.
 */
function wantsLogo(words) {
  if (!ASKS_ABOUT.test(words)) return LOGO.test(words) || LOGO_THERE.test(words);
  const parts = words.split(/[,;:(]|\s[-\u2013\u2014]\s/), at = parts.findIndex((part) => /\blogos?\b/i.test(part));
  return at > 0 ? !ASKS_ABOUT.test(parts[at]) && (LOGO.test(parts[at]) || LOGO_THERE.test(parts[at])) : TITLED.test(words);
}

/**
 * What the notes of `source` ask for that no reel can do yet, for its page to say to whoever made it: 'logo', their own logo in it,
 * or null. A picture is read and never shown, so a shop's reel came back with no logo and no word of it, and its owner pressed again,
 * spending another of their reels (free-to-paying F8, 23 Dec 2026). Never of what is said about a logo ("why is the logo an apple"), nor of writing pasted in.
 */
export function cannotDo(source) {
  const asked = (source.notes ?? []).filter((note) => fewWords(note)).flatMap((note) => note.split(/(?<=[.?!])\s+|\n/));
  return asked.some(wantsLogo) ? 'logo' : null;
}

/** True if what a visitor gave is one note and nothing else, to be read in English: all that a kept reel can answer (saved.mjs). */
export const oneQuestion = (source) => source.kind === 'notes' && source.notes.length === 1 && !source.file && !source.language;

/**
 * Who a visitor asked to have read their reel, by first name: 'peter' for Peter, or null for
 * nobody asked for, and for a narrator who no longer reads here (a choice kept on their
 * device from before), so the usual narrator reads (Reels.reader). `offered` are the
 * narrators besides Peter that read here; anything that is not a first name is a TryError.
 */
export function narratorOf(asked, offered = []) {
  if (asked === undefined || asked === null || asked === '') return null;
  if (typeof asked !== 'string' || !/^[a-z]{1,16}$/.test(asked)) throw new TryError('That narrator does not read here. Choose another.');
  return asked === 'peter' || offered.includes(asked) ? asked : null;
}

/**
 * Everything in `text` that is written between a pair of braces at the top level, in order:
 * each a candidate for a JSON object. A brace inside a quoted string does not count.
 */
export function bracedIn(text) {
  const found = [];
  let depth = 0, from = -1, quoted = false, escaped = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') quoted = false;
    } else if (ch === '"' && depth > 0) quoted = true;
    else if (ch === '{') { if (depth++ === 0) from = i; }
    else if (ch === '}' && depth > 0 && --depth === 0) found.push(text.slice(from, i + 1));
  }
  return found;
}

/**
 * The reel in Claude's reply (or its { cannot }), which may come wrapped in a code fence or
 * a few stray words, or more than once: Claude sometimes writes a reel and then writes it
 * again, better, in the same reply, and the last one is the one it means.
 */
export function replyJson(text) {
  const objects = [];
  for (const braced of bracedIn(text)) {
    try { objects.push(JSON.parse(braced)); } catch { /* not JSON: some words in braces */ }
  }
  const reel = objects.findLast((object) => Array.isArray(object?.scenes) || typeof object?.cannot === 'string') ?? objects.at(-1);
  if (reel === undefined) throw new TryError(BLANK_SAYS, { blank: true });
  return reel;
}
