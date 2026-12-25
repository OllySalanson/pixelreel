// A reel that plays while it is still being made can change under whoever watches it: the fact check puts right what a
// scene says before it is recorded, or after (service/facts.mjs), the words follow on its picture, and the picture check
// gives it another. A scene's recording is found by its words (clipLookup in reel.js), so a player handed the new recordings
// and not the new words found none for that scene, and read what had been wrong in the device's own voice, in the middle of
// a reel in another (23 December 2026). So its words, its picture and its recording are taken together, here.
import { reelFromData } from './format.js';

/**
 * Line `say` as it is said to somebody who has heard it as it was before it was put right. Of sixteen fresh readers of a council letter's reel, the four told nothing went away sure they had
 * 14 days to pay, where it was 28; four told in small words under the player had it right and doubted it; four told out loud had it right and were the surest (25 Dec 2026). The service has it read as a line of its own (reels.mjs), and
 * a player finds its recording by these words (clipLookup), so a reel with none simply goes on.
 */
export const putRight = (say) => `One thing I told you was wrong. ${say}`;
/** And one that was right as far as it went, with what had been left out of it now in: "You owe £58.73, and it has to arrive by 8 June". */
export const leftOut = (say) => `One thing I left out. ${say}`;
/** Which of the two `clips` (a Map by the words said) has for line `say`, to say it again to somebody who heard it as it was, or null. */
export const againSays = (clips, say) => [putRight(say), leftOut(say)].find((words) => clips.has(words)) ?? null;
/** And that recording, or null. */
export const againIn = (clips, say) => clips.get(againSays(clips, say)) ?? null;

/** The scenes of reel `raw` (play.json's `reel`) as a player has them, or null where it cannot be read or has not the `count` scenes it began with. `read` is how that player reads a reel. */
export function scenesOf(raw, count, read = reelFromData) {
  try {
    const { scenes } = read(raw);
    return scenes.length === count ? scenes : null;
  } catch {
    return null;
  }
}

/**
 * Puts each of `now` (scenesOf, or null for none) in the place of the scene it is of in `scenes`, which a player and its
 * narrator read as they go. Those in `held` (by number, from 0) stay as they are: one being said, or paused in, is said out
 * as it began. The one on the screen with nothing of it said yet (`shown`) is taken only where its words are others now, so
 * that no picture changes before somebody's eyes for less. True if what a scene says, or is called, is different now.
 */
export function takeScenes(scenes, now, { held = [], shown = null } = {}) {
  let other = false;
  (now ?? []).forEach((scene, i) => {
    const was = scenes[i], same = ['say', 'caption', 'title'].every((part) => was[part] === scene[part]);
    if (held.includes(i) || (i === shown && same)) return;
    scenes[i] = scene;
    if (!same) other = true;
  });
  return other;
}

/** The scene `player` is in the middle of, by number, for takeScenes to hold: null where nothing of it has been said yet, or it waits for a recording (`narrator`). */
export const saidNow = (player, narrator) => (
  (player.playing ? !['waiting', 'missing'].includes(narrator.lastSource) : player.ended || player.held) ? player.index : null);
