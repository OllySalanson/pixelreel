// What makes a reel here, as the service's settings say: the critic, the picture bank, the look that
// puts wrong pictures right, the matcher and the picker, the drawer (off unless asked for), the writer and the fact check. The service makes them here (main.mjs), and so does the command that
// makes the reels kept ready on a Claude Code login (scripts/ready.mjs): so the two make reels
// alike from the same settings, and a reel the command makes has the print the service looks
// for (printOf in saved.mjs).
import { bankOnceAsked, keptBank, meanings, readTwoMeanings } from './bank.mjs';
import { PICTURE_MODES } from './mcp.mjs';
import { limitSet, SearchAllowance } from './limits.mjs';
import { createRefresh, REFRESH_HOURS } from './refresh.mjs';
import { DAY } from './tally.mjs';

/**
 * The reel makers, from `env` (the settings: process.env, or the live service's own, for
 * scripts/ready.mjs): { pictures, critic, bank, swapper, matcher, picker, drawer, writer, refresh, facts, searchesPerDay, ready }. Each of the
 * nine is null where it is off, or could not be made, which `log` is told (no credential for
 * the Claude API, most likely). `ready()` does ahead what the first reel would wait for (the bank read, and the hints' lookup), for whoever has a moment. `store` is where the pictures drawn here are kept (keptBank).
 * `client(stage)`, if given, is what the critic, the swapper, the matcher, the picker, the drawer, the writer and the fact check each ask Claude
 * through ('critic', 'swapper', 'matcher', 'picker', 'drawer', 'writer', 'facts'); otherwise each asks the Claude API with the
 * service's key. `fetch` is what another writer asks OpenRouter with (otherWriter). `spend(cents, { reel })` is told what each
 * call of the critic, the swapper, the drawer, the matcher, the picker and the fact check cost, for the front door's money (money.mjs);
 * the writer's is told where each reel is written (writeReel in server.mjs). `tally` (tally.mjs), if given, keeps each one's
 * day's count, and the searches', where a restart cannot forget them.
 */
export async function reelMakers(env, { store, log = () => {}, client = null, fetch = globalThis.fetch, spend = () => {}, tally = null }) {
  const asks = (stage) => (client ? { client: client(stage) } : {});
  const counter = (name) => tally?.counter(name, DAY) ?? null;   // each day's count, kept where a restart cannot forget it (tally.mjs)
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
  const banked = pictures === 'stage' ? bankOnceAsked() : null;   // the bank's own pictures, and those drawn here as they are read (keptBank)
  const bank = banked ? keptBank(store, banked, { log }) : null;
  let critic = null;
  if (pictures === 'stage' && env.PIXELREEL_CRITIC !== '0') {
    try {
      const { createCritic } = await import('./critic.mjs');
      // a stage the critic moves to one of the bank's places is handed that place, as the writer's are, and a thing
      // it swaps for one of the right kind the bank's picture of it, or a plain card (the wrong kind is never kept)
      const filled = async (raw) => (await bank.fill(raw, { chosen: true })).raw;
      const perDay = limitSet(env, 'PIXELREEL_CRITIC_PER_DAY', 100, log);
      // its free checks look a label up in the bank's own pictures (`banked`), whose find answers at once: the kept bank's is a promise, which
      // was read as a picture with no name, so that nearly every look failed before it began, unsaid (21 to 23 Dec 2026)
      critic = createCritic({ ...asks('critic'), spend, counter: counter('critic'), model: env.PIXELREEL_CRITIC_MODEL || undefined, perDay, filled, bank: banked, log });
      log(`the critic looks at every reel's pictures, at most ${perDay} a day`);
    } catch (err) {
      log(`the critic stays off: ${err.message}`);   // no credential for the Claude API, most likely
    }
  }
  // A picture that shows something else than the words mean, where there is one that shows it, is put right
  // before the critic looks (swap.mjs): a trophy labelled "IBF belt" is the bank's belt. It needs a credential for the
  // Claude API; PIXELREEL_SWAP=0 turns it off, and PIXELREEL_SWAP_PER_DAY (default 1000) bounds what it costs.
  let swapper = null;
  if (bank && env.PIXELREEL_SWAP !== '0') {
    try {
      const { createSwapper } = await import('./swap.mjs');
      const { chooserNames } = await import('./hints.mjs'), { picturesThere } = await import('./picker.mjs');
      const perDay = limitSet(env, 'PIXELREEL_SWAP_PER_DAY', 1000, log);
      // every picture's name and what it shows, worked out again only as the bank grows
      let size = -1, all = [], shows = new Map();
      const there = () => {
        const things = bank.things();
        if (things.length !== size) { size = things.length; all = chooserNames(things); shows = new Map(picturesThere(things).map(({ name, says }) => [name, says])); }
        return { all, shows };
      };
      swapper = createSwapper({ ...asks('swapper'), spend, counter: counter('swapper'), model: env.PIXELREEL_SWAP_MODEL || undefined, perDay, names: () => there().all, says: (name) => there().shows.get(name) ?? name.replace(/-/g, ' '), senses: (name) => bank.senses(name).map(({ is }) => is), meanings: (raw) => meanings(raw, bank), front: (name) => bank.front(name), filled: async (raw) => (await bank.fill(raw, { chosen: true })).raw, log });
      log(`a picture that shows something else than its reel means is put right where there is one that shows it, at most ${perDay} reels a day`);
    } catch (err) {
      log(`wrong pictures are left to the critic: ${err.message}`);   // no credential for the Claude API, most likely
    }
  }
  // Nothing is drawn while a visitor waits (16 Dec 2026). A thing the bank lacks that is a
  // picture there is under another name ("flying bee" is the bee) is that picture, and one a
  // picture there is is fair enough to stand in for ("wyvern" as the dragon) is that picture
  // under its own label, as Claude says (match.mjs), shown what Claude Haiku picked from every
  // picture there is (picker.mjs); any other keeps its plain card. Each goes on the list of
  // pictures wanted (wanted.mjs), drawn only when a maintainer says so. Both need a credential for the
  // Claude API; PIXELREEL_MATCH=0 and PIXELREEL_PICK=0 turn them off, and
  // PIXELREEL_MATCH_PER_DAY and PIXELREEL_PICK_PER_DAY (default 1000 each) bound what they cost.
  // PIXELREEL_DRAW=1 draws a thing the bank lacks while Peter records instead, as before
  // (drawer.mjs), with no stand-ins: PIXELREEL_DRAW_PER_DAY (default 200) bounds what it costs.
  let drawer = null;
  if (bank && env.PIXELREEL_DRAW === '1') {
    try {
      const { createDrawer } = await import('./drawer.mjs');
      const perDay = limitSet(env, 'PIXELREEL_DRAW_PER_DAY', 200, log);
      // what the bank's lists say of a thing (what it is, and the words that name it) tells the drawer what to draw, and whether it was known
      drawer = createDrawer({ ...asks('drawer'), spend, counter: counter('drawer'), model: env.PIXELREEL_DRAW_MODEL || undefined, perDay, listed: bank.named, log });
      log(`a picture the bank lacks is drawn while Peter records, at most ${perDay} a day (PIXELREEL_DRAW=1)`);
    } catch (err) {
      log(`nothing is drawn here: ${err.message}`);   // no credential for the Claude API, most likely
    }
  }
  let matcher = null;
  if (bank && env.PIXELREEL_MATCH !== '0') {
    try {
      const { createMatcher } = await import('./match.mjs');
      const perDay = limitSet(env, 'PIXELREEL_MATCH_PER_DAY', 1000, log);
      matcher = createMatcher({ ...asks('matcher'), spend, counter: counter('matcher'), model: env.PIXELREEL_MATCH_MODEL || undefined, perDay, log });
      log(`a thing the bank lacks is first matched to a picture there is, at most ${perDay} reels a day`);
    } catch (err) {
      log(`nothing the bank lacks is matched to a picture there is: ${err.message}`);   // no credential for the Claude API, most likely
    }
  }
  let picker = null;
  if (matcher && !drawer && env.PIXELREEL_PICK !== '0') {
    try {
      const { createPicker, picturesThere } = await import('./picker.mjs');
      const perDay = limitSet(env, 'PIXELREEL_PICK_PER_DAY', 1000, log);
      picker = createPicker({ ...asks('picker'), spend, counter: counter('picker'), model: env.PIXELREEL_PICK_MODEL || undefined, pictures: () => picturesThere(bank.things()), perDay, log });
      log(`a thing the bank lacks may stand as a picture there is that is fair enough, at most ${perDay} reels a day; nothing is drawn while a visitor waits`);
    } catch (err) {
      log(`nothing the bank lacks stands as a picture there is unless it is the same thing: ${err.message}`);   // no credential for the Claude API, most likely
    }
  }
  // Make it right here: off unless asked for, because each reel it writes is paid for
  let writer = null, refresh = null, hints = null;
  // each search is paid for (about a cent), so everyone's together are capped in a day; 0 turns searching off
  const searchesPerDay = limitSet(env, 'PIXELREEL_SEARCHES_PER_DAY', 100, log);
  if (env.PIXELREEL_TRY === '1') {
    try {
      const { createWriter, eitherWriter } = await import('./writer.mjs'), { ownName } = await import('./pages.mjs');
      const searches = searchesPerDay ? new SearchAllowance({ perDay: searchesPerDay, counter: counter('searches') }) : null;
      hints = banked ? await writerHints(env, { bank: banked, asks, spend, counter, log }) : null;
      writer = createWriter({ ...asks('writer'), own: ownName(env.PIXELREEL_URL), model: env.PIXELREEL_TRY_MODEL || undefined, effort: env.PIXELREEL_TRY_EFFORT || undefined, pictures, draws: Boolean(drawer), log, searches, hints, onKept: (told) => refresh?.used(told) });
      const claude = writer;
      // PIXELREEL_WRITER=openrouter:<model> has another writer, through OpenRouter, write what it may, and Claude the rest
      // and whatever it gives up (eitherWriter): only with PIXELREEL_OPENROUTER_KEY. Unset (or "claude"), Claude writes all.
      const other = await otherWriter(env, { createWriter, pictures, draws: Boolean(drawer), log, fetch, searches, hints });
      // PIXELREEL_FIRST=claude turns that round: Claude writes first, and the other what Claude gives up, a reel gone wrong
      const first = env.PIXELREEL_FIRST || null;
      if (first && first !== 'claude') log(`PIXELREEL_FIRST: "${first}" is not claude, so it does nothing`);
      if (first === 'claude') log(other ? `Claude writes first (PIXELREEL_FIRST), told words kept to hand for an hour: ${other.looks ? 'what it needs to know about now is looked up here for it, ' : ''}and ${other.made.model} writes whatever Claude cannot, all of it while the Claude API turns the service away` : 'PIXELREEL_FIRST does nothing: Claude writes every reel already');
      if (other) writer = eitherWriter({ other, claude, first: first === 'claude' ? first : null, log });
      // Claude's words, kept for an hour after each reel, are read again before that hour is out while the site is in use anyway
      // (refresh.mjs), for PIXELREEL_REFRESH_HOURS after a reel (default 4; 0 turns it off)
      const hours = limitSet(env, 'PIXELREEL_REFRESH_HOURS', REFRESH_HOURS, log);
      if (other && first === 'claude' && hours) {
        refresh = createRefresh({ ...asks('writer'), words: claude.standing(), model: claude.made.model, effort: claude.made.effort, hours, tally, spend, log });
        log(`what Claude is told is kept to hand for ${hours} hour${hours === 1 ? '' : 's'} after a reel, while the site is in use`);
      }
    } catch (err) {
      log(`Make it right here stays off: ${err.message}`);   // no credential for the Claude API, most likely
    }
  }
  // The fact check reads every reel that writer writes before it is kept for anybody else, and puts right what is not so
  // (facts.mjs): Claude Haiku questions the lines, and Claude Sonnet has the last word. It needs
  // a credential for the Claude API; PIXELREEL_FACTS=0 turns it off, and PIXELREEL_FACTS_PER_DAY (default 1000) bounds what
  // it costs, about 1 US cent a reel. A reel it could not check is never kept for anybody else.
  let facts = null;
  if (writer && env.PIXELREEL_FACTS !== '0') {
    try {
      const { createFactCheck } = await import('./facts.mjs');
      const perDay = limitSet(env, 'PIXELREEL_FACTS_PER_DAY', 1000, log);
      facts = createFactCheck({ ...asks('facts'), perDay, spend, counter: counter('facts'), log });
      log(`the facts of every reel the website writes are checked, at most ${perDay} a day, and none unchecked is kept for anybody else`);
    } catch (err) {
      log(`no reel's facts are checked: ${err.message}`);   // no credential for the Claude API, most likely
    }
  }
  // A line changed by whoever made the reel (Reels.change) is read for harm before anybody hears it (line.mjs), and says what
  // else the scene shows must change with it. It needs a credential for the Claude API; PIXELREEL_LINES=0 turns it off, and with
  // it the changing of lines, and PIXELREEL_LINES_PER_DAY (default 2000) bounds what it costs.
  let lines = null;
  if (writer && env.PIXELREEL_LINES !== '0') {
    try {
      const { createLineCheck } = await import('./line.mjs');
      const perDay = limitSet(env, 'PIXELREEL_LINES_PER_DAY', 2000, log);
      lines = createLineCheck({ ...asks('line'), perDay, spend, counter: counter('lines'), model: env.PIXELREEL_LINES_MODEL || undefined, log });
      log(`whoever makes a reel may change a line of it, at most ${perDay} a day for everybody`);
    } catch (err) {
      log(`no line of a reel can be changed: ${err.message}`);   // no credential for the Claude API, most likely
    }
  }
  const ready = async () => {
    await bank?.ready();
    hints?.ready();
  };
  return { pictures, critic, bank, swapper, matcher, picker, drawer, writer, refresh, facts, lines, searchesPerDay, ready };
}

/**
 * The bank's pictures that fit a reel, named to whoever writes it (hints.mjs), as `env` says, or null where
 * PIXELREEL_HINTS=0 turns them off: Claude Haiku's choice, at most PIXELREEL_HINTS_PER_DAY (default 1000) reels a
 * day, about a twentieth of a US cent a reel, waited for at most PIXELREEL_HINTS_WAIT_MS (CHOOSE_WAIT_MS, a second),
 * then the bank's own lookup on the visitor's words, free and in a few milliseconds. PIXELREEL_HINTS=lookup is the
 * lookup alone, as is any service without a credential for the Claude API. `bank` is createBank's, whose find
 * answers at once (keptBank's waits on the store): the lookup knows its pictures as it is first asked, or hints.ready() is, so
 * one drawn here since is found by name, as ever, but never named.
 */
export async function writerHints(env, { bank, asks = () => ({}), spend = () => {}, counter = () => null, log = () => {} }) {
  if (env.PIXELREEL_HINTS === '0') { log('the writer is told no pictures the bank has that fit its reel (PIXELREEL_HINTS=0)'); return null; }
  if (env.PIXELREEL_HINTS && env.PIXELREEL_HINTS !== 'lookup') log(`PIXELREEL_HINTS: "${env.PIXELREEL_HINTS}" is not 0 or lookup; Claude Haiku and the bank's own lookup choose the pictures that fit a reel`);
  const { chooserNames, createChooser, createHints, createLookUp } = await import('./hints.mjs');
  // put together the first time it is asked, or once nobody is waiting (hints.ready): every picture's words are half a second's work, which held up a service that was waking
  let made = null;
  const looker = () => (made ??= createLookUp(bank.things(), { find: (wanted) => bank.find(wanted), senses: (wanted) => bank.senses(wanted), twoMeanings: readTwoMeanings() }));
  const lookUp = Object.assign((...asked) => looker()(...asked), { oneMeaning: (words) => looker().oneMeaning(words) });
  let choose = null;
  if (env.PIXELREEL_HINTS !== 'lookup') {
    try {
      const perDay = limitSet(env, 'PIXELREEL_HINTS_PER_DAY', 1000, log);
      let names = null, size = -1;
      // the same names, to the byte, while the bank is the same, so that they are kept to hand
      const there = () => { if (bank.size !== size) { size = bank.size; names = chooserNames(bank.things()); } return names; };
      choose = createChooser({ ...asks('hints'), spend, counter: counter('hints'), model: env.PIXELREEL_HINTS_MODEL || undefined, names: there, perDay, log });
      log(`Claude Haiku chooses the pictures the bank has that fit a reel, for its writer, at most ${perDay} reels a day; the bank's own lookup adds to them`);
    } catch (err) {
      log(`only the bank's own lookup chooses the pictures that fit a reel: ${err.message}`);   // no credential for the Claude API, most likely
    }
  } else log('the bank\'s own lookup alone chooses the pictures that fit a reel (PIXELREEL_HINTS=lookup)');
  // how long a writer waits for Claude Haiku, which its visitor waits too: the command that makes the reels kept ready, which nobody waits for, waits longer (scripts/ready.mjs)
  const wait = Number(env.PIXELREEL_HINTS_WAIT_MS) || undefined;
  const hints = createHints({ lookUp, choose, wait }), { ahead } = hints;
  // begun ahead only once the pictures are read: reading them holds everybody up, and whoever asks first after the service woke is answered before that, not after it.
  // Their writer may then be told about twelve pictures that fit and not fifteen, where Claude Haiku is slow (measured 25 Dec 2026)
  return Object.assign(hints, { ready: () => { looker(); }, ahead: (source) => (made ? ahead(source) : undefined) });
}

/**
 * The writer PIXELREEL_WRITER names besides Claude (openrouter:<model>), asked through OpenRouter with the key
 * PIXELREEL_OPENROUTER_KEY (openrouter.mjs), at the effort PIXELREEL_WRITER_EFFORT (low unless said), giving Claude any
 * reel it files under a topic PIXELREEL_CLAUDE_TOPICS names (TOPICS in daybook.mjs, with commas), or null where it
 * names none, or it cannot be made: `log` is told which, never the key. `searches` is the day's web searches, the same
 * ones Claude's come out of (SearchAllowance), or none where nothing may be searched; `hints` the pictures Claude is told
 * fit a reel (writerHints), the same for a reel it hands over, which are not chosen again.
 */
export async function otherWriter(env, { createWriter, pictures, draws = false, log, fetch, searches = null, hints = null }) {
  const { openRouterClient, writerModel } = await import('./openrouter.mjs');
  let model;
  try {
    model = writerModel(env.PIXELREEL_WRITER);
  } catch (err) {
    log(`Claude writes every reel: ${err.message}`);
    return null;
  }
  if (!model) return null;
  if (!env.PIXELREEL_OPENROUTER_KEY) { log(`Claude writes every reel: PIXELREEL_WRITER names ${model}, but PIXELREEL_OPENROUTER_KEY is not set`); return null; }
  const client = openRouterClient({ key: env.PIXELREEL_OPENROUTER_KEY, fetch });
  log(`${model} writes what it may of the website's reels, through OpenRouter, only on hosts that keep nothing as a matter of course (openrouter.mjs); Claude writes the rest, and any it gives up (PIXELREEL_WRITER)`);
  // PIXELREEL_CLAUDE_TOPICS (such as "health") names topics Claude writes instead: what the other files under one it gives up
  const { TOPICS } = await import('./daybook.mjs');
  const leaves = (env.PIXELREEL_CLAUDE_TOPICS ?? '').split(',').map((topic) => topic.trim().toLowerCase()).filter(Boolean);
  for (const topic of leaves) if (!TOPICS.includes(topic)) log(`PIXELREEL_CLAUDE_TOPICS: "${topic}" is not one of ${TOPICS.join(', ')}`);
  if (leaves.length) log(`Claude writes every reel about ${leaves.join(', ')} (PIXELREEL_CLAUDE_TOPICS)`);
  // PIXELREEL_LINKS=claude gives every link back to Claude, which opens the page itself; otherwise the service reads it for the other writer (pages.mjs)
  const links = env.PIXELREEL_LINKS !== 'claude';
  if (links) log(`links are read here for ${model} (pages.mjs), and by Claude where that cannot be done (PIXELREEL_LINKS=claude gives them all to Claude)`);
  else log('Claude reads and writes every link (PIXELREEL_LINKS=claude)');
  const pages = await import('./pages.mjs'), own = pages.ownName(env.PIXELREEL_URL), readHere = (address, options) => pages.readPage(address, { ...options, own }), readPage = links ? readHere : undefined;
  // PIXELREEL_NOW=claude gives every question about today or lately back to Claude, which searches for itself; otherwise it is looked up here for the other writer (lookup.mjs)
  const latest = Boolean(searches) && env.PIXELREEL_NOW !== 'claude';
  if (latest) log(`a question about now is looked up here for ${model} (lookup.mjs), within the day's web searches, and by Claude where that cannot be done (PIXELREEL_NOW=claude gives them all to Claude)`);
  else log(`Claude writes every question about now (${searches ? 'PIXELREEL_NOW=claude' : 'no web searches'})`);
  const lookUp = latest ? (await import('./lookup.mjs')).createLookup({ key: env.PIXELREEL_OPENROUTER_KEY, model, fetch, readPage: readHere, log }) : null;
  // PIXELREEL_FILES=claude gives every file back to Claude; otherwise the other writer has photos as they are, and the words of a document, a PDF's read here (pdf.mjs)
  const files = env.PIXELREEL_FILES !== 'claude';
  if (files) log(`photos and documents go to ${model}, a PDF as its words, read here (pdf.mjs), and to Claude where that cannot be done (PIXELREEL_FILES=claude gives them all to Claude)`);
  else log('Claude reads and writes every photo and document (PIXELREEL_FILES=claude)');
  const { readPdf } = files ? await import('./pdf.mjs') : {};
  return createWriter({ client, model, effort: env.PIXELREEL_WRITER_EFFORT || undefined, pictures, draws, log, handsOver: true, leaves: leaves.filter((topic) => TOPICS.includes(topic)), readPage, readPdf, searches, lookUp, hints });
}
