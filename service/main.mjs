#!/usr/bin/env node
// Runs the Pixel Reel service: npm run service
// PORT (default 8787) is where it listens; PIXELREEL_URL is the address people reach it at
// (default http://localhost:PORT), used in the links it gives; PIXELREEL_DATA is the folder
// it keeps reels in (default .service-data), unless PIXELREEL_S3_BUCKET names a bucket to keep
// them in instead (with PIXELREEL_S3_ENDPOINT, _REGION, _KEY_ID and _SECRET; see
// docs/deploy.md). PIXELREEL_TRUST_PROXY=1 behind a proxy that sets X-Forwarded-For (or how
// many proxies, if more than one); PIXELREEL_REELS_PER_HOUR (each caller, default 10),
// PIXELREEL_REELS_EACH_PER_DAY (each caller, default 30), PIXELREEL_REELS_PER_DAY (everyone,
// default 300) and PIXELREEL_VIDEOS_PER_HOUR (default 10) set
// the rate limits, and PIXELREEL_CLAUDE_PER_HOUR (default 60) what everyone using Claude may
// make between them, as they all call from the few addresses in PIXELREEL_CLAUDE_ADDRESSES
// (default Anthropic's published ones).
// PIXELREEL_LISTED=1 lets search engines list the website (never the reels); without it every
// page asks them not to (listing is a choice for whoever runs it). Unless NODE_ENV is
// production (as it is in the image), browsers check for a newer copy of the site's files
// every time, so a change shows on the next reload. PIXELREEL_TRY=1 switches on Make it
// right here, where the service has Claude write a reel for a visitor (it needs a credential
// for the Claude API, such as ANTHROPIC_API_KEY, and costs money a reel: docs/service.md);
// PIXELREEL_TRY_MODEL (default claude-sonnet-5-5), PIXELREEL_TRY_EFFORT, PIXELREEL_TRIES_PER_HOUR
// (each visitor, default 5) and PIXELREEL_TRIES_PER_DAY (everyone, default 30, or as many as PIXELREEL_STOP allows) set which model,
// how hard it thinks, and how many. PIXELREEL_CAMPAIGN_DAYS (2026-12-20, or 2026-12-20..2026-12-22,
// several with commas; UTC days) and PIXELREEL_CAMPAIGN_TRIES_PER_DAY raise the day's number on
// days with an advert running; with neither set, every day is PIXELREEL_TRIES_PER_DAY's.
// A question about now (today's scores, the news) is looked up with Claude's web search, at most
// two searches a reel and PIXELREEL_SEARCHES_PER_DAY (everyone, default 100; 0 for none) a day; where PIXELREEL_WRITER
// names another writer, it is looked up for that one instead (lookup.mjs), unless PIXELREEL_NOW=claude.
// PIXELREEL_FIRST=claude has Claude write before that one, not after it (docs/service.md, "Claude first").
// Recording needs Pocket TTS set up (scripts/setup-voices.sh) and ffmpeg; videos need
// @napi-rs/canvas. The voice is loaded once, when the service starts, and kept ready
// (service/voice.mjs); PIXELREEL_WARM_VOICE=0 loads it afresh for each reel instead.
// PIXELREEL_LANGUAGES (such as french,spanish) lets reels be made in other languages Peter can read.
// PIXELREEL_NARRATORS (such as anna,stuart) lets someone ask for a narrator other than Peter.
// PIXELREEL_SPEECHIFY_KEY (Speechify's API key) has Imogen read every reel, with Speechify's other
// voices to choose from in place of PIXELREEL_NARRATORS', and Peter when Speechify cannot.
// PIXELREEL_PICTURES=cards puts the pictures back to the cards alone, as before the stage.
// PIXELREEL_VIDEO_NAME=0 leaves "Made with Pixel Reel" and the address off the end of each reel's MP4.
// PIXELREEL_ANALYTICS (a Google Analytics measurement ID, G-...) counts the website's visits there.
// PIXELREEL_EXTENSIONS lists the IDs of the Pixel Reel buttons for browsers (extension/, comma-separated)
// that may ask Make it right here for a reel about the page they are on (docs/extension.md).
// PIXELREEL_BOTTLE_KEY is the owner's own key to Message in a Bottle's note button (the link
// #bottle=<key>), and PIXELREEL_BOTTLE_READER the admin key, which adds sites and people and
// reads the notes (the message-in-a-bottle package's README). It sends email through Resend
// when PIXELREEL_RESEND_KEY and PIXELREEL_BOTTLE_MAIL_FROM (an address on the account's
// sending domain) are both set; otherwise each email is kept in its outbox and none is sent.
// PIXELREEL_BOTTLE_REPLY_TO is the owner's own address: replies to its emails go there, and so does word of new notes.
// PIXELREEL_RESEND_WEBHOOK_SECRET is the signing secret of the Resend webhook that says when
// an email bounced (docs/deploy.md).
// PIXELREEL_HELLO_KEY, PIXELREEL_HELLO_HOOK and PIXELREEL_HELLO_TO have what is written to hello@ passed on (docs/service.md, "Email to hello@").
// PIXELREEL_DOOR=1 switches on the front door (docs/service.md, "The front door"; its settings in door.mjs, doorSettings).
// PIXELREEL_TILL=1 switches on the till behind it (docs/service.md, "The till"; its settings in till.mjs, tillSettings).
// PIXELREEL_KEEP_AWAKE=1 is for a host that stops the processor between requests (docs/deploy.md, "Paid for only while it works").
// Every limit above is counted in the store under counts/ (tally.mjs), so a restart keeps the day's counts.
import { join } from 'node:path';
import { resend } from 'message-in-a-bottle/mail';
import { MailBudget, signInSender } from './accounts.mjs';
import { FirestoreDb, MemoryDb, metadataToken } from './db.mjs';
import { addressIn, createHello, HELLO_MOST, helloSettings } from './hello.mjs';
import { createMailed } from './mailed.mjs';
import { Door, doorSettings } from './door.mjs';
import { Handover } from './handover.mjs';
import { Hearing } from './hear.mjs';
import { calmed } from './calm.mjs';
import { KeepAwake } from './keep-awake.mjs';
import { leaving } from './leaving.mjs';
import { netUnder } from './net-under.mjs';
import { loadLibraries } from './libraries.mjs';
import { campaignDays, CLAUDE_ADDRESSES, EachDay, KEPT_PER_HOUR, limitSet, LOOKS_PER_DAY, LOOKS_PER_HOUR, RateLimit, REELS_EACH_PER_DAY, REFUSED_CHECKS, Sent, SENT_PER_DAY, triesPerDay, UNHEARD_PER_HOUR } from './limits.mjs';
import { DAY, Tally } from './tally.mjs';
import { reelMakers } from './makers.mjs';
import { practise } from './practise.mjs';
import { HANDOVER_MS, NARRATORS, recordWith, Reels, SPEECHIFY_NARRATORS, videosAtOnce, videoWith } from './reels.mjs';
import { createService } from './server.mjs';
import { Money, moneySaid } from './money.mjs';
import { isPlayful } from './next.mjs';
import { oneFree } from './one-free.mjs';
import { Owner } from './owner.mjs';
import { INDEXNOW_KEY, measurementOf } from './site.mjs';
import { DiskStore, S3Store } from './store.mjs';
import { Till, tillSettings } from './till.mjs';
import { POCKET_LANGUAGES } from '../scripts/voices.mjs';
import { WarmVoice } from './voice.mjs';
import { COMPANIES } from './ways.mjs';

const port = Number(process.env.PORT) || 8787;
const baseUrl = process.env.PIXELREEL_URL || `http://localhost:${port}`;
const data = process.env.PIXELREEL_DATA || join(process.cwd(), '.service-data');
let reels = null;   // once they are woken, below: they know whose words are said nowhere (Reels.hushed)
const log = (line) => console.log(`${new Date().toISOString()} ${reels?.hushed(line) ?? line}`);
netUnder(process, log);

// Where the host stops the processor between requests (docs/deploy.md, "Paid for only while it works"), what is still going on once
// everybody has been answered keeps a request open to itself until it is done (keep-awake.mjs): off, and nothing here, unless PIXELREEL_KEEP_AWAKE=1
const keepAwake = new KeepAwake({ url: baseUrl, on: process.env.PIXELREEL_KEEP_AWAKE === '1', log }), { during } = keepAwake;
if (keepAwake.on) log('it keeps itself awake while it has work, and lets the processor stop once it has none');
// and what is heavy of it leaves one processor free, as such a host turns visitors away while they are all busy (one-free.mjs)
const before = keepAwake.on ? oneFree() : [];
if (before.length) log(`its videos, its own voice and its ears keep to one processor: ${before.at(-1)}`);
const shelf = process.env.PIXELREEL_S3_BUCKET ? S3Store.fromEnv(process.env) : new DiskStore(data);
const store = keepAwake.over('something being kept', shelf);
// Every cap's count is kept in the store, so a restart goes on where the last copy left off (tally.mjs): read while the rest
// starts, and waited for (at most a few seconds) before the service answers.
// It has the store bare, and says itself what must be waited for: it looks at the counts once a minute, and each look at the other
// was a request held open for a second, all day, with nobody on the site (24 Dec 2026).
const tally = new Tally({ store: shelf, during, alone: () => keepAwake.alone, log });
const tallied = tally.load();
// The voice is loaded soon after the service wakes (below), and kept: by the time Claude has written
// a reel's scenes, Peter is ready to read them. PIXELREEL_WARM_VOICE=0 loads it for each reel instead.
// Another language's model is loaded the first time a reel is in it, and kept for the next:
// PIXELREEL_KEEP_LANGUAGES says how many are held at once (2 unless told; each is about 220 MB to hold).
const voice = process.env.PIXELREEL_WARM_VOICE === '0' ? null : new WarmVoice({ log, before, keep: Number(process.env.PIXELREEL_KEEP_LANGUAGES) || 2 });
// Peter reads English. PIXELREEL_LANGUAGES names the other languages he may read here (french, german,
// spanish, italian, portuguese, dutch): only ones whose voice models are to hand (docs/deploy.md).
const asked = (process.env.PIXELREEL_LANGUAGES ?? '').split(',').map((l) => l.trim().toLowerCase()).filter(Boolean);
const languages = asked.filter((l) => l !== 'english' && POCKET_LANGUAGES.includes(l));
for (const l of asked) if (l !== 'english' && !languages.includes(l)) log(`PIXELREEL_LANGUAGES: Peter does not read "${l}"; he reads ${POCKET_LANGUAGES.join(', ')}`);
if (languages.length) log(`Peter also reads ${languages.join(', ')} here`);
// Peter narrates. PIXELREEL_NARRATORS names others who may be asked for here (anna, vera, stuart, charles,
// paul): only ones whose voices are to hand (docs/deploy.md).
// With a key for Speechify, Imogen reads instead, and Speechify's other voices are the choice (docs/service.md, "Speechify's voices").
const speechify = Boolean(process.env.PIXELREEL_SPEECHIFY_KEY);
const pocketVoices = Object.keys(NARRATORS).filter((n) => NARRATORS[n].engine === 'pocket');
const wanted = speechify ? [] : (process.env.PIXELREEL_NARRATORS ?? '').split(',').map((n) => n.trim().toLowerCase()).filter(Boolean);
const narrators = speechify ? SPEECHIFY_NARRATORS : wanted.filter((n) => pocketVoices.includes(n));
for (const n of wanted) if (n !== 'peter' && !pocketVoices.includes(n)) log(`PIXELREEL_NARRATORS: there is no narrator "${n}"; there are ${pocketVoices.join(', ')}`);
if (speechify) log(`Speechify's Imogen reads every reel unless someone chooses ${narrators.slice(1).join(', ')} or Peter; Peter reads any Speechify cannot${process.env.PIXELREEL_NARRATORS ? ' (PIXELREEL_NARRATORS is not used with Speechify)' : ''}`);
else if (narrators.length) log(`${narrators.join(', ')} can narrate here too`);
const usual = speechify ? 'imogen' : 'peter';
// What makes a reel: the critic, the picture bank, the matcher and the picker, the drawer (off unless asked for) and the writer, as the settings say (makers.mjs), made
// there for the command that makes the reels kept ready too (scripts/ready.mjs), so both make reels alike
// The front door (door.mjs, docs/service.md "The front door"): off unless PIXELREEL_DOOR=1, and then only if all it needs is
// set; else it says what is missing, and the site is as it was. With it come the day's money (money.mjs), which every call
// that is paid for is counted against, and the database its accounts and sums are kept in (db.mjs).
let doorSet = null;
try {
  doorSet = doorSettings(process.env, log);
} catch (err) {
  log(`the front door stays off: ${err.message}`);
}
const doorDb = doorSet ? keepAwake.over('something being counted', doorSet.db.memory ? new MemoryDb() : new FirestoreDb({ project: doorSet.db.project, token: metadataToken() })) : null;
const replyTo = process.env.PIXELREEL_BOTTLE_REPLY_TO ?? '';
let tellOwner = async () => {};   // the alarm and the stop, emailed to the owner once email is set up (below)
const money = doorSet && (doorSet.stop !== null || doorSet.pot !== null)
  ? new Money({ stop: doorSet.stop, pot: doorSet.pot, db: doorDb, log, tell: (subject, words) => tellOwner(subject, words) })
  : null;
const spend = money ? (cents, about) => money.spend(cents, about) : () => {};
// The page of whoever owns the site, and what it tells them on their phone (owner.mjs, docs/service.md "The owner's page"): off unless
// PIXELREEL_OWNER is the address of their account
let owner = null;
if (process.env.PIXELREEL_OWNER && doorSet) {
  try {
    owner = new Owner({ email: process.env.PIXELREEL_OWNER, db: doorDb, store, baseUrl, during, tally, mailsADay: doorSet.mails, log });
    tellOwner = (subject, words) => owner.trouble(subject, words);
    log('the owner has a page of their own, and is told what happens');
  } catch {
    log('the owner has no page: PIXELREEL_OWNER is not an email address');
  }
} else if (process.env.PIXELREEL_OWNER) log('the owner has no page: the front door is off (PIXELREEL_DOOR)');
const { pictures, critic, bank, swapper, matcher, picker, drawer, writer, refresh, facts, lines, searchesPerDay, ready: makersReady } = await reelMakers(process.env, { store, log, spend, tally });
// what kind of moment it is for whoever asked, said by Claude Haiku before anything plays (moment.mjs): off, or used up, nothing does
let momentOf = null;
if (process.env.PIXELREEL_TRY === '1' && process.env.ANTHROPIC_API_KEY) {
  const { createMoment } = await import('./moment.mjs');
  momentOf = createMoment({ spend, counter: tally.counter('moment', DAY), log });
}
reels = new Reels({ momentOf, store, during, log, languages, narrators, usual, pictures, critic, facts, lines, bank, swapper, matcher, picker, drawer, playful: isPlayful, spend, ended: (id) => money?.end(id), booked: (entry) => { owner?.reel(entry); }, failed: (why, status) => { owner?.lost(why, status); }, voiced: () => { owner?.went('voice'); }, atOnce: { video: videosAtOnce() }, record: recordWith(voice ? (...job) => voice.speak(...job) : null), video: videoWith({ named: process.env.PIXELREEL_VIDEO_NAME !== '0', before }) });
const whoCanRead = reels.voiceRest();   // whether only Peter can just now

const setting = (name, usual) => limitSet(process.env, name, usual, log);   // 0 is none
// everyone using Claude calls from a few addresses of Anthropic's, so they share one, bigger, allowance
const ranges = process.env.PIXELREEL_CLAUDE_ADDRESSES === undefined ? CLAUDE_ADDRESSES : process.env.PIXELREEL_CLAUDE_ADDRESSES.split(',').map((r) => r.trim()).filter(Boolean);
const shared = { ranges, perHour: setting('PIXELREEL_CLAUDE_PER_HOUR', 60) };
// Campaign days, when an advert sends many at once: Make it right here may make another number of reels on those days
// (docs/service.md, "Campaign days"). Set wrongly, it is said here and every day keeps PIXELREEL_TRIES_PER_DAY's number.
let campaign = null;
try {
  campaign = campaignDays(process.env.PIXELREEL_CAMPAIGN_DAYS, process.env.PIXELREEL_CAMPAIGN_TRIES_PER_DAY);
} catch (err) {
  log(`no campaign days: ${err.message}`);
}
// 0 is how the owner stops new reels in a hurry, which a campaign may be the reason for: none on its days either
const triesADay = setting('PIXELREEL_TRIES_PER_DAY', triesPerDay(money?.stop ?? null));
if (!triesADay && campaign) {
  log('no campaign days: PIXELREEL_TRIES_PER_DAY is 0, so no new reel is made on any day');
  campaign = null;
}
const limits = {
  reels: new RateLimit({ perHour: setting('PIXELREEL_REELS_PER_HOUR', 10), perDay: setting('PIXELREEL_REELS_PER_DAY', 300), eachDay: setting('PIXELREEL_REELS_EACH_PER_DAY', REELS_EACH_PER_DAY), shared, tally, name: 'reels' }),
  looks: new RateLimit({ perHour: LOOKS_PER_HOUR, perDay: LOOKS_PER_DAY, shared, tally, name: 'looks' }),
  videos: new RateLimit({ perHour: setting('PIXELREEL_VIDEOS_PER_HOUR', 10), perDay: setting('PIXELREEL_REELS_PER_DAY', 300), shared, tally, name: 'videos' }),
  // the day's tries are counted in the front door's database too, where it is on: the day's record every copy shares (claim)
  tries: new RateLimit({ perHour: setting('PIXELREEL_TRIES_PER_HOUR', 5), perDay: triesADay, campaign, tally, name: 'tries', db: doorDb, log }),
  // reels given from one kept ready, which cost nothing and are not the tries' (saved.mjs): only so a script cannot fill the store with copies
  kept: new RateLimit({ perHour: KEPT_PER_HOUR, perDay: Infinity, tally, name: 'kept' }),
  unheard: new RateLimit({ perHour: UNHEARD_PER_HOUR, perDay: 2000, tally, name: 'unheard' }),
  // lines changed by whoever made the reel: each is checked and read aloud, about a fifth of a US cent together as a rule (Reels.change)
  lines: new RateLimit({ perHour: setting('PIXELREEL_LINES_PER_HOUR', 60), perDay: setting('PIXELREEL_LINES_PER_DAY', 2000), tally, name: 'lines' }),
  // checks of meaning for a visitor turned away, who may still be given a reel kept for a question that means the same (server.mjs)
  refusedChecks: new EachDay({ perDay: REFUSED_CHECKS, counter: tally.counter('refused-checks', DAY) }),
  // pieces of a note said aloud, a few seconds each: about half an hour of speaking an hour, for each visitor
  hearing: new RateLimit({ perHour: 1200, perDay: 20000, tally, name: 'hearing' }),
  // what is sent, in GiB, which Google charges for: to one connection, and its owner is told, once a day for each, where one has had all its share or everybody together far more than a day's
  sent: new Sent({ perDay: setting('PIXELREEL_SENT_PER_DAY', SENT_PER_DAY), ranges, tally, log, tell: ({ many }) => (many
    ? owner?.trouble('Far more is being sent than on an ordinary day', `${many} GiB has been sent since midnight, about ten times an ordinary day. It may be a busy day, or a script asking for the same films over and over.`)
    : owner?.trouble('One internet connection is asked to come back tomorrow', 'It has been sent as much today as thousands of visits. It is most likely a script. If visitors say that they are turned away, everybody may seem to come from one address: see PIXELREEL_TRUST_PROXY.')) })
};

// Make it right here: off unless asked for, because each reel it writes is paid for
if (writer && !(limits.tries.perDay && limits.tries.perHour)) log(`Make it right here makes no new reels: ${limits.tries.perDay ? 'PIXELREEL_TRIES_PER_HOUR' : 'PIXELREEL_TRIES_PER_DAY'} is 0. The reels kept ready still play`);
else if (writer) log(`Make it right here is on: ${Number.isFinite(limits.tries.perDay) ? `at most ${limits.tries.perDay} reels a day` : 'as many reels a day as its safety stop allows'}${campaign ? ` (${campaign.perDay} on ${campaign.days}, campaign days)` : ''}, ${limits.tries.perHour} an hour for each visitor, ${searchesPerDay ? `and ${searchesPerDay} web searches a day` : 'and no web searches'}`);

// The box's microphone where the browser cannot hear (Brave, Firefox): a Whisper model on this
// machine writes it down, loaded the first time someone speaks. Only where there are notes to
// write it into (Make it right here), and only with PIXELREEL_HEAR=1, as it needs faster-whisper
// and its model (about 150 MB; the image has them). PIXELREEL_HEAR_MODEL chooses another.
const hearing = writer && process.env.PIXELREEL_HEAR === '1'
  ? new Hearing({ model: process.env.PIXELREEL_HEAR_MODEL || undefined, threads: Number(process.env.THREADS) || 2, before, log })
  : null;
if (hearing) log(`The box can hear in every browser, with ${hearing.model}`);
// other sites whose pages may use /hear too (a Message in a Bottle service of their own's sites), comma-separated origins
const hearFor = (process.env.PIXELREEL_HEAR_FOR ?? '').split(',').map((o) => o.trim()).filter(Boolean);

const bottle = { key: process.env.PIXELREEL_BOTTLE_KEY ?? '', reader: process.env.PIXELREEL_BOTTLE_READER ?? '', replyTo, notify: replyTo, hook: process.env.PIXELREEL_RESEND_WEBHOOK_SECRET ?? '' };
const resendKey = process.env.PIXELREEL_RESEND_KEY ?? '', mailFrom = process.env.PIXELREEL_BOTTLE_MAIL_FROM ?? '';
if (resendKey && mailFrom) bottle.mail = keepAwake.over('an email being sent', resend({ key: resendKey, from: mailFrom, log }));
else if (resendKey || mailFrom) log(`Message in a Bottle sends no email: ${resendKey ? 'PIXELREEL_BOTTLE_MAIL_FROM' : 'PIXELREEL_RESEND_KEY'} is not set, so each one is kept in its outbox`);
if (bottle.key || bottle.reader) log(`Message in a Bottle is on${bottle.reader ? '' : ', but only the owner can read the notes: PIXELREEL_BOTTLE_READER is not set'}, ${bottle.mail ? 'sending email through Resend' : 'keeping its emails in the outbox'}`);
// where the front door is on, every email counts against Resend's free day (MailBudget), and sign-in links come first: the
// rest may use 60 of the 100, so at least 40 are always left for people signing in
const mailBudget = doorSet ? new MailBudget({ db: doorDb, perDay: doorSet.mails, near: (many, more) => owner?.mails(many, more), log }) : null;
// what needs the owner (the day's money nearly spent, a plan paid for twice) is about money, and goes on as those emails do: it was one of the
// rest, and so said nothing on the busy days it is for (24 Dec 2026)
const ownerMail = mailBudget && bottle.mail ? mailBudget.wrap(bottle.mail, 'money') : bottle.mail;
if (mailBudget && bottle.mail) bottle.mail = mailBudget.wrap(bottle.mail, 'other');
if (ownerMail && replyTo && !owner) tellOwner = (subject, text) => during('the owner being told', ownerMail({ to: replyTo, subject, text }));
// The day's summary for the admin (service/daybook.mjs): a page at /day for whoever holds the admin
// key, and, where email is set up, an email each evening after 21:00 UTC, once a day. The service
// may be asleep then (it sleeps when nobody uses it), so POST /day/send does the same for a schedule. Where the owner has a page
// of their own, that says what is told once a day, and this is part of it (owner.mjs): never two.
if (bottle.mail && replyTo && !owner) {
  const evening = async () => {
    if (new Date().getUTCHours() < 21) return;
    const { dayOf, sendSummary } = await import('./daybook.mjs');
    await sendSummary(store, dayOf(Date.now()), { mail: bottle.mail, to: replyTo }).catch((err) => log(`the day's summary could not be sent: ${err.message}`));
  };
  const look = () => during('the day\'s summary', evening());
  setInterval(look, 15 * 60_000).unref();
  if (keepAwake.on) look();   // its clock stops between requests, so a visit of an evening that starts the service has it sent too
}
// counting visits with Google Analytics: never from a checkout unless asked, so that working on the site is not counted
const counting = measurementOf(process.env.PIXELREEL_ANALYTICS ?? '');
if (process.env.PIXELREEL_ANALYTICS && !counting) log(`PIXELREEL_ANALYTICS: "${process.env.PIXELREEL_ANALYTICS}" is not a Google Analytics measurement ID (G-...); visits are not counted`);
else if (counting) log(`visits are counted with Google Analytics (${counting})`);
// the Pixel Reel buttons for browsers that may ask for a reel: each an extension's ID, 32 letters from a to p
const extensions = (process.env.PIXELREEL_EXTENSIONS ?? '').split(',').map((id) => id.trim()).filter(Boolean);
for (const id of extensions.filter((each) => !/^[a-p]{32}$/.test(each))) log(`PIXELREEL_EXTENSIONS: "${id}" is not an extension's ID (32 letters from a to p); it is ignored`);
if (extensions.length && writer) log(`the Pixel Reel button may ask for reels from ${extensions.length === 1 ? 'one browser extension' : `${extensions.length} browser extensions`}`);
// where typed questions are kept, one with none kept for its words may be given the reel kept for a question that means the
// same: Claude Haiku says which, if any, for about two hundredths of a cent a check, at most 1,000 checks a day (alike.mjs)
let judge = null;
if (writer && process.env.PIXELREEL_READY === '1') {
  const { createJudge } = await import('./alike.mjs');
  judge = createJudge({ spend, counter: tally.counter('alike', DAY), log });
}
// whether what people write to hello@ is passed on (hello.mjs, below), where all three of its settings are there: else it is not, and the log says what is missing
let helloSet = null;
try { helloSet = helloSettings(process.env, baseUrl); } catch (err) { log(`what is written to hello@ is not passed on: ${err.message}`); }
let door = null;
if (doorSet && writer) {
  // the till (till.mjs, docs/service.md "The till"): off unless PIXELREEL_TILL=1, and then only if all it needs is set; else it
  // says what is missing, and nothing is sold
  let tillSet = null;
  try {
    tillSet = tillSettings(process.env, doorSet);
  } catch (err) {
    log(`the till stays off: ${err.message}`);
  }
  // the emails of accounts: through Resend from PIXELREEL_SIGN_IN_FROM, each given up on after ten seconds (signInSender); from a
  // checkout without it, written in the log. A reply goes to the address they give for questions: nobody reads the one they are
  // from, and who answered "Changed your mind? Email us and you get it all back" was not heard, nor told so (24 Dec 2026)
  const signInMail = resendKey && doorSet.mailFrom
    ? signInSender({ key: resendKey, from: doorSet.mailFrom, replyTo: tillSet?.seller.email ?? helloSet?.address ?? null })
    : /^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(baseUrl)
      ? async (message) => { log(`door: the sign-in email to ${message.to} (no email is set up here):\n${message.text}`); return { id: 'log' }; }
      : async () => { throw Object.assign(new Error('no email is set up for signing in: PIXELREEL_RESEND_KEY and PIXELREEL_SIGN_IN_FROM'), { unsent: true }); };
  const till = tillSet && ((accounts, post) => new Till({ settings: tillSet, db: doorDb, accounts, baseUrl, post, tell: (subject, words) => tellOwner(subject, words), during, log }));
  // a member's logo is looked at as it is added (fit.mjs); where nothing can look, for want of a credential for the Claude API, none is taken
  let fit = null;
  if (tillSet?.plans.some((plan) => plan.own)) {
    try {
      fit = (await import('./fit.mjs')).createFitLook({ model: process.env.PIXELREEL_CRITIC_MODEL || undefined, spend, counter: tally.counter('logos', DAY), log });
    } catch (err) {
      log(`no logo is taken: ${err.message}`);
    }
  }
  door = new Door({ settings: doorSet, db: doorDb, money, reels, baseUrl, mail: keepAwake.over('an email being sent', signInMail), budget: mailBudget, till, fit, owner, during, tally, log });
  if (tillSet) log(`the till is on: ${tillSet.plans.filter((plan) => plan.sale).map((plan) => `${plan.name}, ${plan.reels} reels a month`).join('; ')}; sold in ${Object.keys(tillSet.places).join(', ')}`);
  const allowance = (one) => (one ? `${one.most} a ${one.period}` : 'no limit of its own');
  log(`the front door is on: a robot check on every new reel, ${[...[...door.ways.keys()].map((way) => COMPANIES[way]), 'email'].join(', ')} sign-in${resendKey && doorSet.mailFrom ? '' : ' (no email is set up: links are written in the log, or refused)'}; without an account ${allowance(doorSet.without)}${doorSet.without ? `, ${doorSet.perConnection} a connection a day` : ''}; a free account ${allowance(doorSet.plans.free)}; ${money ? `money: ${doorSet.pot !== null ? `a free pot of ${moneySaid(doorSet.pot)} a day` : 'no free pot'}, ${doorSet.stop !== null ? `a safety stop at ${moneySaid(doorSet.stop)} a day` : 'no safety stop'}` : 'no money limits'}`);
} else if (doorSet) {
  log('the front door stays off: Make it right here is off (PIXELREEL_TRY)');
}
// What people write to hello@, or in reply to an email of ours, is passed on to whoever looks after the site (hello.mjs).
const hello = helloSet && createHello({ ...helloSet, replies: addressIn(doorSet?.mailFrom), counters: (name) => tally.counter(name, DAY), counted: async () => { await mailBudget?.arrived(); }, during, log });
if (hello) log(`what is written to ${helloSet.address} is passed on, at most ${HELLO_MOST.day} a day`);
// What became of each email sent, as Resend tells of it (mailed.mjs), for the owner's numbers
let mailed = null;
if (process.env.PIXELREEL_MAILED_HOOK && owner) {
  try {
    mailed = createMailed({ hook: process.env.PIXELREEL_MAILED_HOOK.trim(), tell: (kind, became, to, held) => {
      owner.mailed(kind, became, to);
      if (held || became === 'here') door?.signIns.became(to, held).catch((err) => log(`door: what became of an email could not be kept: ${err.message}`));
    } });
    log('what becomes of each email sent is counted');
  } catch (err) {
    log(`what becomes of the emails sent is not counted: ${err.message}`);
  }
}
// a reel being written as a release stops this copy goes to the next one, signed with the store's secret, which every copy has (handover.mjs)
const handover = process.env.PIXELREEL_S3_SECRET ? new Handover({ secret: process.env.PIXELREEL_S3_SECRET, url: baseUrl }) : null;
const server = createService({ reels, baseUrl, log, limits, writer, refresh, hello, mailed, door, handover, keepAwake, money: door ? money : null, kept: { typed: process.env.PIXELREEL_READY === '1', judge }, hearing, hearFor, bottle, counting, extensions: extensions.filter((id) => /^[a-p]{32}$/.test(id)), trustProxy: Number(process.env.PIXELREEL_TRUST_PROXY) || 0, listed: process.env.PIXELREEL_LISTED === '1', searchKey: INDEXNOW_KEY.test(process.env.PIXELREEL_INDEXNOW ?? '') ? process.env.PIXELREEL_INDEXNOW : null, fresh: process.env.NODE_ENV !== 'production' });
// It answers as soon as it can: the service sleeps when nobody uses it, so the visitor who wakes it is waiting.
// What it does on waking that can wait (the voice, the picture bank, the look over what is kept) begins once they have their page and all it asks for (calm.mjs).
await tallied;
await Promise.race([whoCanRead, new Promise((ok) => { setTimeout(ok, 1000).unref(); })]);   // the first page says who reads; asked for long since, so seldom waited for
const answering = performance.now();
server.listen(port, () => {
  log(`Pixel Reel is at ${baseUrl}: connector ${baseUrl}/mcp, reels kept in ${store}; answering ${(performance.now() / 1000).toFixed(1)} seconds after starting`);
  keepAwake.start();
});
const calm = calmed(server);
during('its libraries loading', calm.then(loadLibraries)).catch((err) => log(`a library could not be loaded ahead: ${err.message}`));
if (writer) during('its rules being practised', calm.then(() => practise({ languages, narrators }))).catch((err) => log(`its rules could not be practised: ${err.message}`));
if (bank) {
  during('its pictures loading', calm.then(makersReady)).then(() => {
    const drawn = bank.size - bank.committed.size;
    log(`the picture bank has ${bank.size} pictures${drawn > 0 ? `, ${drawn} of them drawn here and kept` : ''}`);
  }).catch((err) => log(`its pictures could not all be loaded ahead: ${err.stack ?? err}`));
}
const askAgain = () => during('Speechify being asked whether it has letters again', calm.then(() => reels.askAgain()));
askAgain();
setInterval(askAgain, 60 * 60_000).unref();   // a copy that visitors keep awake for days asks too: once told no, not for another day (ASKS_AGAIN_MS)
if (voice) during('the voice loading', calm.then(() => voice.start())).catch((err) => log(`the voice could not be loaded ahead: ${err.stack ?? err}`));
// what the copy before left, counted, so the log shows when a restart or a deploy really did cut something short
const jobs = (n) => `${n} job${n === 1 ? '' : 's'}`;
const cutShort = (r) => {
  if (!r.queued && !r.failed) return 'it cut nothing short';
  const lost = r.failed ? `${r.failed} reel${r.failed === 1 ? '' : 's'} being written could not be picked up and failed` : '';
  return r.queued ? `picked up ${jobs(r.queued)} it cut short${lost ? `; ${lost}` : ''}` : lost;
};
log(`awake: ${((performance.now() - answering) / 1000).toFixed(1)} seconds after answering; what the copy before left is picked up ${HANDOVER_MS / 1000} seconds on, once it has gone`);

// The things to try under the box on the home page are kept ready so that a press plays at once (saved.mjs). The service
// never makes them itself, as each would be paid for with the website's Claude key: they are made on a Claude Code login
// with `npm run ready -- make` (scripts/ready.mjs), and a kept one is handed out wherever there is one. At each start, where
// they are kept (PIXELREEL_READY=1, which the image has), the log says which were made by the reel maker as it was, and
// saved reels that are faulty are taken away, and no others (Saved.review, older.mjs).
if (writer && process.env.PIXELREEL_READY === '1') during('what is kept being looked at', calm.then(() => server.review()).then(() => server.calmed())).catch((err) => log(`what is kept could not be looked at: ${err.stack ?? err}`));

// A deploy wakes this copy before the one it replaces is told to stop, and that one goes on writing and recording until it
// has (ten seconds on Cloud Run): what it leaves, a reel written as it stopped but not recorded, or one cut short, is picked
// up once it has gone (Reels.wake). Picked up at once, a reel it was writing failed under it, and one it was recording was
// recorded twice (bug hunt, 18 Dec 2026).
during('what the copy before left', reels.wake()).then((again) => { if (again) log(`after the copy before stopped: ${cutShort(again)}`); },
  (err) => log(`after the copy before stopped, what it left could not be picked up: ${err.stack ?? err}`));

// how it goes, at a release: told to by the host, or finding that another copy has its place (leaving.mjs)
const { stop, replaced, restored } = leaving({ reels, server, keepAwake, handover, tally, log, exit: () => { voice?.stop(); hearing?.stop(); process.exit(0); } });
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
Object.assign(keepAwake, { replaced, restored });
