// Whose moment a reel is, on its page. Nothing plays, not the faces to choose from, the bow, or the cast that answers back, until it is
// known to be an ordinary question; and who to ring stands first where it is somebody's own trouble. A child who typed "my uncle keeps coming
// into my room" was asked which of thirty-six faces was them, and at the end the uncle took a bow (24 Dec 2026).
//
// Three things say which it is, the soonest first: the plain rules, on this page, before anything is drawn (trouble.js); Claude, about a
// second after it was asked for (`moment` and `playful` in play.json: service/moment.mjs); and what the reel itself says, once it is made.
// Any of them may say trouble, and then who to ring stays and nothing plays, whatever another says. Only Claude's clear word, or a question of
// the site's own, says ordinary.
import { sad } from './gentle.js';
import { KINDS, personal, reelTrouble } from './trouble.js';

/** Claude's word for a question that is nobody's trouble (ORDINARY in service/moment.mjs). */
const ORDINARY = 'ordinary';
/** How long Claude is waited for before a question that may be somebody's own has the calm line over it. */
export const MAYBE_MS = 2500;

/**
 * What is known, and what follows from it. `said` is what was asked, on the page of whoever asked it; `rule` the kind of trouble its words
 * plainly are, or null; `urgent` whether the page says to call 999; `playful` whether it is one of the site's own questions. Then hear() is
 * told each answer of the service's (play.json), and late() that none came in time.
 */
export class Moment {
  constructor({ said = '', rule = null, urgent = false, playful = false } = {}) {
    Object.assign(this, { said, urgent, playful, rule, trouble: rule, heard: null, waited: false });
  }

  /** Takes what the service says of it. True where that changed anything. */
  hear(play) {
    const was = this.mark();
    if (play?.moment) this.heard = play.moment;
    if (play?.playful === true) this.playful = true;
    // Claude's kind, where the rules could only say that somebody may want to talk
    if (KINDS.includes(play?.moment)) this.trouble = this.trouble && this.trouble !== 'talk' ? this.trouble : play.moment;
    // a reel from before anybody was asked, or that Claude could not be asked about: by what it says itself
    else if (play?.reel && !this.playful && !this.heard && reelTrouble(play.reel)) this.trouble ??= 'talk';
    return this.mark() !== was;
  }

  late() { this.waited = true; }

  /** Whether anything is known yet. */
  get known() { return Boolean(this.trouble || this.playful || this.heard); }
  /**
   * Whether all of the page is about it, the wait's picture and the end too (quieten in watch.js). Not where only the rules said so and
   * Claude has clearly said that it is not: "my sister is dying her hair pink" keeps its who to ring, quietly, and ends as a plain reel does.
   */
  get cares() { return Boolean(this.trouble) && !(this.trouble === this.rule && this.heard === ORDINARY); }
  /** Whether it is a moment to play. */
  get plays() { return this.playful && !this.trouble && !this.urgent; }
  /** And one to ask "Which one is you?" over: never over what sounds sad, though it is nobody's own. */
  get asksWho() { return this.plays && Boolean(this.said) && !sad(this.said); }
  /** Whether it may be somebody's own trouble, and nobody can say: the calm line stands over it. */
  get unsure() { return !this.trouble && !this.urgent && !this.playful && Boolean(this.said) && (this.heard ? this.heard !== ORDINARY : this.waited) && personal(this.said); }

  mark() { return [this.trouble, this.playful, this.heard].join(); }
}

/** The picture over a reel about somebody's own trouble while it is made: the night sky, held still, and nobody in it. */
export function paintQuiet(px) {
  px.sky('#0b1220', '#24476b');
  px.stars(3);
}
