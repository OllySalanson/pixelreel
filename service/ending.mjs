// The ending of a member's own: their name, their web address and their logo, in place of "Made with Pixel Reel" at the end
// of their reels, where the plan they pay for gives it (`own` in PIXELREEL_PLANS, till.mjs). They give it once, in the account
// panel (site/js/ownend.js), and it is kept by itself beside their account (`endings/<account>`), which it goes with. Each reel
// they begin takes a copy (Reels.begin), so one changed or taken off later changes no reel made before.
//
// A logo is a stranger's file. The page makes it a small PNG before it is sent, and it is opened here only if its own first
// bytes say it is one, and no bigger; then it is drawn afresh, so that nothing hidden in it is kept, and looked at once
// (fit.mjs), so that nothing unfit to show is ever at the end of a reel.
import { ENDING_MOST, ENDING_SAYS, EndingError, lightOf, nameOf, webOf } from '../site/js/ending.js';
import { sizeOf } from './picture.mjs';

/** The most a logo may weigh, as it is sent and as it is kept: the database keeps up to 1 MB a record, and a picture is a third bigger written as letters. */
export const LOGO_BYTES = 700_000;

/** The most a press of Save may weigh: a logo, written as letters, and the two lines. */
export const ENDING_BYTES = 1_000_000;

/**
 * A logo as it is kept, from `given` (a PNG, written in base64): { logo, light }, `logo` drawn afresh as a PNG, in base64, and
 * `light` whether it is mostly white with nothing behind it, so made for the dark. Throws an EndingError.
 */
export async function logoOf(given) {
  const bytes = typeof given === 'string' && given.length <= ENDING_BYTES ? Buffer.from(given, 'base64') : Buffer.alloc(0);
  const size = bytes.length && bytes.length <= LOGO_BYTES && bytes[0] === 0x89 ? sizeOf(bytes) : null;
  if (!size || size.width < 1 || size.height < 1 || size.width > ENDING_MOST.width || size.height > ENDING_MOST.height) throw new EndingError(ENDING_SAYS.logo);
  try {
    const { createCanvas, loadImage } = await import('@napi-rs/canvas');
    const canvas = createCanvas(size.width, size.height), g = canvas.getContext('2d');
    g.drawImage(await loadImage(bytes), 0, 0);
    const light = lightOf(g.getImageData(0, 0, size.width, size.height).data), logo = canvas.toBuffer('image/png');
    if (light === null || logo.length > LOGO_BYTES) throw new EndingError(ENDING_SAYS.logo);   // nothing in it to see, or too much to keep
    return { logo: logo.toString('base64'), light };
  } catch (err) {
    throw err instanceof EndingError ? err : new EndingError(ENDING_SAYS.logo, { cause: err });
  }
}

/** Whether there is anything in `ending` (Endings.of). */
const someOf = ({ name, web, logo }) => Boolean(name || web || logo);

/** The endings members gave, in the front door's database (db.mjs). */
export class Endings {
  /** `fit` looks at a logo as it is added, and says whether it is fit to show (createFitLook); with none, no logo is taken. */
  constructor({ db, fit = null, log = () => {} }) {
    Object.assign(this, { db, fit, log });
  }

  /** Account `id`'s ending, as the account panel shows it: { name, web, logo (base64) or null, light }. */
  async of(id) {
    const { name = null, web = null, logo = null, light = false } = (await this.db.get(`endings/${id}`))?.data ?? {};
    return { name, web, logo, light };
  }

  /** Whether anything of account `id`'s is kept: its plan may have ended since, and it is still theirs to see and to take off (Door.#ending). */
  async kept(id) {
    return someOf(await this.of(id));
  }

  /**
   * Has account `id`'s ending be what `given` says: { name, web, logo }, `logo` a new one, null for none, or left out to keep
   * the one there is. Gives it as it then is. Throws an EndingError with words for whoever gave it.
   */
  async set(id, given) {
    const name = nameOf(given.name), web = webOf(given.web), fresh = given.logo ? await this.#looked(await logoOf(given.logo), id) : null;
    for (let tries = 0; tries < 5; tries++) {
      const found = await this.db.get(`endings/${id}`), kept = found?.data ?? {};
      const { logo, light } = given.logo === undefined ? { logo: kept.logo ?? null, light: kept.light ?? false } : fresh ?? { logo: null, light: false };
      const next = { name, web, logo, light };
      if (found ? await this.db.put(`endings/${id}`, next, { version: found.version }) : await this.db.create(`endings/${id}`, next)) return next;
    }
    throw new Error('the ending kept changing while it was written');
  }

  /** `fresh`, the logo account `id` gives, once it has been looked at. Throws an EndingError for one that is not fit to show, or that could not be looked at. */
  async #looked(fresh, id) {
    let fit;
    try {
      if (!this.fit) throw new Error('nothing here can look at one');
      fit = await this.fit(fresh, id);
    } catch (err) {
      this.log(`logo: not taken, as it could not be looked at: ${err.message}`);
      // the day's looks are used up, which a minute does not mend: it said so till midnight (24 Dec 2026)
      throw err instanceof EndingError ? err : new EndingError(ENDING_SAYS.unseen, { cause: err });
    }
    if (!fit) throw new EndingError(ENDING_SAYS.unfit);
    return fresh;
  }

  /** Forgets account `id`'s ending, as it closes, or as they take it off with no plan for it any longer. */
  forget(id) {
    return this.db.remove(`endings/${id}`);
  }
}

/**
 * What a reel is given of `ending` (Endings.of), for Reels.begin: { name, web, light, ours, logo }, only what there is of it,
 * and its logo as bytes. With `alone`, Pixel Reel's own name is nowhere on it: {} for an ending with nothing in it, whose video
 * just ends. Not alone, "Made with Pixel Reel" is small under it, and one with nothing in it is null: ours, as every reel's is.
 */
export function endFor({ name, web, logo, light }, { alone = true } = {}) {
  if (!someOf({ name, web, logo }) && !alone) return null;
  return { ...(name ? { name } : {}), ...(web ? { web } : {}), ...(logo ? { logo: Buffer.from(logo, 'base64'), ...(light ? { light: true } : {}) } : {}), ...(alone ? {} : { ours: true }) };
}

/**
 * What a reel's page says of a logo that was asked for (`cannot`, as cannotDo in try.mjs gives it) where its maker's plan gives them an
 * ending of their own (`own`, as Door.ownOf gives it): nothing where their logo is at its end, 'addlogo' where they have not chosen one yet,
 * and as it was for everybody else.
 */
export const cannotOf = (cannot, own) => (cannot === 'logo' && own?.end ? (own.end.logo ? null : 'addlogo') : cannot);
