// What makes a reel here, as the service's settings say: the critic, the picture bank, the
// matcher, the drawer and the writer. The service makes them here (main.mjs), and so does the command that
// makes the reels kept ready on Olly's Claude login (scripts/ready.mjs): so the two make reels
// alike from the same settings, and a reel the command makes has the print the service looks
// for (printOf in saved.mjs).
import { createBank, keptBank, placesFilled } from './bank.mjs';
import { PICTURE_MODES } from './mcp.mjs';
import { SearchAllowance } from './limits.mjs';

/**
 * The reel makers, from `env` (the settings: process.env, or the live service's own, for
 * scripts/ready.mjs): { pictures, critic, bank, matcher, drawer, writer, searchesPerDay }. Each of the
 * five is null where it is off, or could not be made, which `log` is told (no credential for
 * the Claude API, most likely). `store` is where the pictures drawn here are kept (keptBank).
 * `client(stage)`, if given, is what the critic, the matcher, the drawer and the writer each ask Claude
 * through ('critic', 'matcher', 'drawer', 'writer'); otherwise each asks the Claude API with the
 * service's key.
 */
export async function reelMakers(env, { store, log = () => {}, client = null }) {
  const asks = (stage) => (client ? { client: client(stage) } : {});
  // PIXELREEL_PICTURES=cards switches the pictures back to the cards alone, exactly as before the
  // stage: what Claude is told and what is taken. Reels already made with a stage still play.
  const pictures = env.PIXELREEL_PICTURES === 'cards' ? 'cards' : 'stage';
  if (env.PIXELREEL_PICTURES && !PICTURE_MODES.includes(env.PIXELREEL_PICTURES)) log(`PIXELREEL_PICTURES: "${env.PIXELREEL_PICTURES}" is not one of ${PICTURE_MODES.join(', ')}; using the stage`);
  if (pictures === 'cards') log('the pictures are the cards alone, as before the stage (PIXELREEL_PICTURES=cards)');
  // The critic looks at every reel's pictures while Peter records, and mends what is wrong
  // (service/critic.mjs). It needs a credential for the Claude API and the stage switched on;
  // PIXELREEL_CRITIC=0 turns it off, and PIXELREEL_CRITIC_PER_DAY (default 100) bounds what it costs.
  // The picture bank hands every reel the pictures its stages name that the player lacks (bank.mjs):
  // the ones in bank/, and the ones drawn here, which are kept in the store beside the reels.
  // It asks the store which pictures are kept once the service answers: every reel that needs it waits for that, nobody else.
  const bank = pictures === 'stage' ? keptBank(store, createBank(), { log }) : null;
  let critic = null;
  if (pictures === 'stage' && env.PIXELREEL_CRITIC !== '0') {
    try {
      const { createCritic } = await import('./critic.mjs');
      // a stage the critic moves to one of the bank's places is handed that place, as the writer's are
      const placed = (raw) => placesFilled(raw, bank).raw;
      critic = createCritic({ ...asks('critic'), model: env.PIXELREEL_CRITIC_MODEL || undefined, perDay: Number(env.PIXELREEL_CRITIC_PER_DAY) || 100, placed, log });
      log(`the critic looks at every reel's pictures, at most ${Number(env.PIXELREEL_CRITIC_PER_DAY) || 100} a day`);
    } catch (err) {
      log(`the critic stays off: ${err.message}`);   // no credential for the Claude API, most likely
    }
  }
  // A thing the bank lacks that is a picture there is under another name ("flying bee" is the
  // bee) is that picture, as Claude says (match.mjs), so it is not drawn. It needs a
  // credential for the Claude API; PIXELREEL_MATCH=0 turns it off, and PIXELREEL_MATCH_PER_DAY
  // (default 1000) bounds what it costs.
  let matcher = null;
  if (bank && env.PIXELREEL_MATCH !== '0') {
    try {
      const { createMatcher } = await import('./match.mjs');
      const perDay = Number(env.PIXELREEL_MATCH_PER_DAY) || 1000;
      matcher = createMatcher({ ...asks('matcher'), model: env.PIXELREEL_MATCH_MODEL || undefined, perDay, log });
      log(`a thing the bank lacks is first matched to a picture of the same thing, at most ${perDay} reels a day`);
    } catch (err) {
      log(`nothing the bank lacks is matched to a picture there is: ${err.message}`);   // no credential for the Claude API, most likely
    }
  }
  // A thing the bank lacks is drawn while Peter records (drawer.mjs). It needs a credential for the
  // Claude API; PIXELREEL_DRAW=0 turns it off, so a missing thing keeps its plain card, and
  // PIXELREEL_DRAW_PER_DAY (default 200) bounds what it costs.
  let drawer = null;
  if (bank && env.PIXELREEL_DRAW !== '0') {
    try {
      const { createDrawer } = await import('./drawer.mjs');
      const perDay = Number(env.PIXELREEL_DRAW_PER_DAY) || 200;
      // what the bank's lists say of a thing (what it is, and the words that name it) tells the drawer what to draw, and whether it was known
      drawer = createDrawer({ ...asks('drawer'), model: env.PIXELREEL_DRAW_MODEL || undefined, perDay, listed: bank.named, log });
      log(`a picture the bank lacks is drawn while Peter records, at most ${perDay} a day`);
    } catch (err) {
      log(`nothing is drawn here: ${err.message}`);   // no credential for the Claude API, most likely
    }
  }
  // Make it right here: off unless asked for, because each reel it writes is paid for
  let writer = null;
  // each search is paid for (about a cent), so everyone's together are capped in a day; 0 turns searching off
  const searchesPerDay = /^\d+$/.test(env.PIXELREEL_SEARCHES_PER_DAY ?? '') ? Number(env.PIXELREEL_SEARCHES_PER_DAY) : 100;
  if (env.PIXELREEL_TRY === '1') {
    try {
      const { createWriter } = await import('./writer.mjs');
      const searches = searchesPerDay ? new SearchAllowance({ perDay: searchesPerDay }) : null;
      writer = createWriter({ ...asks('writer'), model: env.PIXELREEL_TRY_MODEL || undefined, effort: env.PIXELREEL_TRY_EFFORT || undefined, pictures, log, searches });
    } catch (err) {
      log(`Make it right here stays off: ${err.message}`);   // no credential for the Claude API, most likely
    }
  }
  return { pictures, critic, bank, matcher, drawer, writer, searchesPerDay };
}
