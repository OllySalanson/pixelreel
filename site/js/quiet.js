// Whose moment a reel is, on its page. Nothing plays, not the faces to choose from, the bow, or the cast that answers back, but on
// one of the site's own questions; and who to ring stands first where it is somebody's own trouble. A child who typed "my uncle keeps coming
// into my room" was asked which of thirty-six faces was them, and at the end the uncle took a bow (24 Dec 2026).
//
// Three things say which it is, the soonest first: the plain rules, on this page, before anything is drawn (trouble.js); Claude, about a
// second after it was asked for (`moment` in play.json: service/moment.mjs); and what the reel itself says, once it is made.
// Any of them may say trouble, and then who to ring stays and nothing plays, whatever another says.
import { toldAs, toldBy } from '../../src/grave.js';
import { sad } from './gentle.js';
import { skyWords } from './making.js';
import { FINE } from './mine.js';
import { filmDanger, filmLine } from './danger.js';
import { goesAway, KINDS, ownWords, personal, plainlyIn, reelTrouble } from './trouble.js';
import { DEBTS } from './debts.js';

/** How long a question may be, for its words to say how its reel will be told. */
const QUESTION_MOST = 300;
/** What may turn out to be about the dead, by its words alone: something that has been, or a name ("what happened at dunblane", "Who was Anne Frank?"). */
const MAY_BE_GRAVE = /\b(?:was|were|did|had|happened)\b/i, NAMES = /\S\s+(?!I\b)\p{Lu}/u;

/** How long Claude is waited for before a question that may be somebody's own has the calm line over it. */
export const MAYBE_MS = 2500;

/** The kinds that are somebody hurt at home, and have a line for just that: said first, with those for anybody hurt at home under it. */
const OF_ITS_OWN = ['marry', 'cut', 'stalked'];
/** The cards that are not all there is to ring (ringsAll). */
const LEAVES = ['talk', 'low', 'street', 'food'];

/**
 * What is known, and what follows from it. `said` is what was asked, on the page of whoever asked it; `own` whether all of it is their own words, and no letter's (the page says so of what it has no room to show: ownHere, notes.js); `rule` the kind of trouble its words
 * plainly are, or null; `promised` whether that is owed only to an office's promise in it (promiseOnly, trouble.js), when Claude says whose trouble it is; `urgent` whether the page says to call 999, by its words or, once Claude has read them, by its word; `playful` whether it is one of the site's own questions. Then hear() is
 * told each answer of the service's (play.json), and late() that none came in time. `also` is who hurts them, where wanting to die goes first (alsoIn), or one of DEBTS where they owe money too (goesUnder, in trouble.js).
 */
export class Moment {
  constructor({ said = '', rule = null, urgent = false, playful = false, promised = false, also = null } = {}) {
    Object.assign(this, { said, own: Boolean(said) && ownWords(said) === said, urgent, playful, rule, promised: Boolean(promised && rule), trouble: rule, hurts: also, also: rule === 'die' || DEBTS.includes(also) ? also : null, heard: null, fine: false, given: null, danger: null, waited: false, rung: false, drawn: false });
    // how the reel is told, 'grave', 'calm' or 'plain' (toldAs, src/grave.js): by what was asked, then by its scenes as they come, then by all of it
    this.told = said && said.length <= QUESTION_MOST ? toldAs({ title: said, scenes: [{}] }) : null;
  }

  /** Takes what the service says of it. True where that changed anything. */
  hear(play) {
    const was = this.mark();
    if (play?.moment) this.heard = play.moment;
    if (play?.reel) this.told = toldAs(play.reel) ?? 'plain';
    else if (play?.pictures?.scenes?.length) Object.assign(this, { drawn: true, told: toldBy(play.pictures.scenes.map((scene) => scene?.tone)) ?? 'plain' });
    else if (['grave', 'calm'].includes(play?.tone) && !this.drawn) this.told = play.tone;   // as its writer says, before there is a scene to go by
    if (play?.playful === true) this.playful = true;
    if (play?.fine === true) this.fine = true;   // a letter, a photo or a page that Claude has read and found ordinary (play.json, service/server.mjs)
    if (play) this.given = play.given ?? (play.quietly ? 'something' : '');   // what it was made from, where not from a question alone: null till the service has said
    // a danger now that the rules did not hear, by what was typed: 999 first, as where they do. Never in place of somebody's own trouble whose lines say 999 first too; but those for a home, food or
    // a death have none in them, and "sleeping in the car and my wife has gone really quiet" had only the line for rent (25 Dec 2026). Nor is what was typed beside a photo any less than what is typed
    // alone: "my son ate this mushroom" had only "In danger now?", as that is what a photographed letter has with nothing typed (`typedDanger`)
    if (this.heard === 'danger' && !this.urgent && (this.promised || [null, 'talk', 'street', 'food', 'died'].includes(this.trouble))) {
      if (this.given === '' ? this.said || this.own : play?.typedDanger === true || (this.given === 'writing' && this.own)) Object.assign(this, { urgent: true, danger: 'danger', promised: false, trouble: null, also: null });
      else this.danger = play?.reel ? filmLine(play.reel) : this.danger ?? 'told';   // from a thing or a place, by its film: who to ring, and nobody to talk to
    }
    // Claude's kind and its lines come first once it has named one, and then the rules' where theirs is another: a parent whose son was scared
    // of somebody was given only the line for a frightened wife. Nobody loses a line by it, and wanting to die is never second
    if (this.promised && KINDS.includes(play?.moment)) Object.assign(this, { promised: false, rule: null });   // it is somebody's own, and stands over the reel as any other does
    if (this.promised && FINE.includes(this.heard)) Object.assign(this, { promised: false, rule: null, trouble: null });   // or an ordinary letter
    if (KINDS.includes(play?.moment)) {
      const ours = this.rule === 'die' || (this.rule === 'child' && ['cared', 'food', 'street'].includes(play.moment)) || (OF_ITS_OWN.includes(this.rule) && (play.moment === 'home' ? !this.said || plainlyIn(this.said) === this.rule : play.moment === 'child' && this.rule !== 'stalked' && plainlyIn(this.said) === this.rule));   // a child Claude hears goes before them where they are not said in so many words; "the lady who looks after me pinches me" is a child in care, and "my dad hits me", over an eviction, a child still: Childline first
      const [first, then] = ours ? [this.rule, play.moment] : [play.moment, this.rule];
      Object.assign(this, { trouble: first, also: then && then !== first && then !== 'talk' ? then : first === 'die' || DEBTS.includes(this.hurts) ? this.hurts : null });
    } else if (play?.moment === 'worry' && this.trouble === 'talk') this.trouble = 'low';   // a pet hurt on the road is no business of the domestic abuse line
    // a reel from before anybody was asked, or that Claude could not be asked about: by what it says itself
    else if (play?.reel && !this.playful && !this.heard && reelTrouble(play.reel) && !filmDanger(play.reel)) this.trouble ??= 'talk';   // of a gas leak nobody is told to talk about it
    return this.mark() !== was;
  }

  late() { this.waited = true; }

  /** Whether anything is known yet. */
  get known() { return Boolean(this.trouble || this.playful || this.heard); }
  /**
   * Whether all of the page is about it, the wait's picture and the end too (quieten in watch.js). Not where only the rules said so and
   * Claude has clearly said that it is not: "my sister is dying her hair pink" keeps its who to ring, quietly, and ends as a plain reel does.
   */
  get cares() { return Boolean(this.trouble) && !this.quietly && !(this.trouble === this.rule && FINE.includes(this.heard)); }
  /** Whether who to ring is only offered, under the reel: over the reel of a letter about an eviction it would stand in the way of what the letter says, which is what they came for (goesAway). Nor over a school's letter for a promise in it, until Claude has said that it is somebody's own trouble (`promised`). */
  get quietly() { return Boolean(this.trouble) && !this.urgent && (this.promised || (Boolean(this.given) && ![this.trouble, this.also].some((kind) => goesAway(kind, true)))); }
  /**
   * Whether what stands over the reel is all there is to ring, so that the service's own line ("Ask a pharmacist") goes from beside it. The gentlest cards, and those for a
   * roof and food, leave it there: "You can ring just to talk" stood in the place of "Ring your midwife now", over "my baby hasnt kicked today" (25 Dec 2026).
   */
  get ringsAll() { return Boolean(this.urgent || this.danger || (this.trouble && !this.quietly && !LEAVES.includes(this.trouble))); }
  /**
   * What its wait shows: 'nobody', the night sky alone, over somebody's own trouble; 'grave', that and what was asked, over the dead; 'alone', its pictures as
   * they are made, with nobody beside them; or 'reelie', beside them. Reelie comes only once it is known that nothing in it is told quietly: a big smile stood
   * winking beside "To death camps" (24 Dec 2026), and one that is there and then taken away is no better.
   */
  get waits() {
    if (this.cares || this.rung) return 'nobody';
    if (this.told === 'grave') return 'grave';
    if (this.told === 'calm' || this.trouble || this.urgent || this.danger || this.unsure) return 'alone';
    if (this.told === 'plain' || this.playful) return 'reelie';
    return this.said && FINE.includes(this.heard) && !sad(this.said) && !MAY_BE_GRAVE.test(this.said) && !NAMES.test(this.said) ? 'reelie' : 'alone';
  }
  /** Whether it is a moment to play: not once the page has said who to ring (`rung`), to somebody who typed their own trouble beside one of the site's own reels. */
  get plays() { return this.playful && !this.trouble && !this.urgent && !this.rung; }
  /** Whether its reel may start by itself, aloud, as its page is come back to: only one known to be nobody's own trouble, nor a danger. Whoever picks up the phone may be the person it is about. */
  get returns() { return !this.trouble && !this.danger && !this.urgent && !this.rung && (this.playful || this.fine || FINE.includes(this.heard)); }
  /** And one to ask "Which one is you?" over: never over what sounds sad, though it is nobody's own. */
  get asksWho() { return this.plays && Boolean(this.said) && !sad(this.said); }
  /**
   * Whether its reel goes on no list (goesAway): the rules, or Claude, have said that it is somebody's own trouble, or may be. Not while nobody has said
   * yet, though the calm line stands over it by then (unsure); nor, till the service has said what it was made from, for what a letter may be about.
   */
  get away() { return this.urgent || [this.promised ? null : this.trouble, this.also, this.heard].some((kind) => goesAway(kind, this.given !== '')); }
  /**
   * Whether it may be somebody's own trouble, and nobody can say: the calm line stands over it. Where Claude is unsure, or says it is a worry, whatever the
   * words are; and where it has not answered, by the words: not "can you read this for me", typed beside a photo, nor what a letter pasted in says of `you`.
   */
  get unsure() {
    if (this.trouble || this.urgent || this.danger || this.playful) return false;
    // said to whoever asked alone, so it holds without the words too: its page opened again, or a simpler one made of it, has none, and the way to somebody to ring had gone (25 Dec 2026)
    if (this.heard) return !FINE.includes(this.heard) && (Boolean(this.said) || this.given === '');
    return Boolean(this.said) && this.waited && ['', 'writing', null].includes(this.given) && personal(ownWords(this.said));
  }
  /**
   * Whether one small line under the reel leads to who to ring: under any but one of the site's own questions, and under one of those too that may mean whoever asked, or somebody at home.
   * And under any made from a photo or a paper, with nothing typed beside it, whatever Claude says of its film: a parent's letter from an eating disorder clinic was only a worry to it.
   */
  get lined() { return !this.urgent && (personal(this.said) || (Boolean(this.said || this.given || this.unsure) && (Boolean(this.heard) || this.waited) && !this.playful)); }

  /** Whether that line goes before Send it where Send it is not there yet: for all but a typed question about nobody, that Claude has said is an ordinary one. */
  get ringsFirst() { return Boolean(this.trouble) || this.given !== '' || !FINE.includes(this.heard) || personal(this.said); }

  /**
   * Whether its end may say the name: "That is your pixel reel.", so whoever asked can tell somebody else what it was; 19 of 48 readers could, where none
   * could before (24 Dec 2026). Only of a question known to be ordinary, never of a letter or the dead, and never where the page said who to ring.
   */
  get named() { return this.told === 'grave' ? false : this.playful ? !this.trouble && !this.urgent : this.given === '' && FINE.includes(this.heard) && !this.trouble && !this.urgent; }

  mark() { return [this.trouble, this.danger, this.also, this.playful, this.heard, this.given].join(); }
}

/** The picture over a reel about somebody's own trouble while it is made, the night sky, held still, and nobody in it; over one about the dead, with what was asked in the middle of it (`words`). */
export function paintQuiet(px, words = '') {
  px.sky('#0b1220', '#24476b');
  px.stars(3);
  if (!words) return;
  const { size, lines } = skyWords(px, words), step = size - 1, top = Math.round((px.H - lines.length * step) / 2);
  lines.forEach((line, i) => px.text(line, px.W / 2, top + i * step, size, '#ebeac5', 'center'));
}
