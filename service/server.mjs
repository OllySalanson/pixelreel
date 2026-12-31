// The Pixel Reel service over HTTP: the MCP connector at /mcp, the website, and for each reel
// a page to watch it (/r/<id>), its recordings and its MP4. Nothing here is specific to one host; it
// needs a folder (or store) for the reels, and the address people reach it at.
import { handleDaybook, SEARCH_CENTS } from './daybook.mjs';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { ReelError } from '../src/reel.js';
import { LANG_CODES } from '../src/words.js';
import { createBottle } from 'message-in-a-bottle';
import { HANDOVER_PATH } from './handover.mjs';
import { HEAR_MAX_BYTES, HearError } from './hear.mjs';
import { asItIs } from './keep-awake.mjs';
import { addressOf, daftFrom, sentenceOf } from '../site/js/daft-list.js';
import { BROKEN_PDF_SAYS, BUSY_SAYS, dayEnds, fewWords, FULL_SAYS, HOUR_SAYS, isLink, languageFor, LONG_PDF_SAYS, PAUSED_SAYS, reelLinkIn, RELOAD_SAYS } from '../site/js/given.js';
import { connector } from './libraries.mjs';
import { connectionOf, dayFullSays, Pause } from './limits.mjs';
import { nearerHome } from '../site/js/nearer.js';
import { LineError, NOT_NOW } from './line.mjs';
import { HOLD, voiceHold, websiteHold } from './money.mjs';
import { unpacedPicture } from './pacing.mjs';
import { lengthSaid } from '../site/js/reels.js';
import { clockTime } from '../src/timing.js';
import { WRITING_TITLE } from '../site/js/mine.js';   // what a reel is called while Claude writes it: the same on the page of your reels
import { readBody, readBytes } from './body.mjs';
import { createMcpServer } from './mcp.mjs';
import { deviceName } from '../site/js/app.js';
import { LASTING, lastingOf, lastingReel, lastingStill } from './lasting.mjs';
import { LETTERS, letterStill } from './letter-pages.mjs';
import { BusyError, FILM_KINDS, FILMS, isId, languageName, lengthOf, LOGO, RESTARTED_SAYS, UPRIGHT_SIZE, VIDEO_SIZE, whyNot } from './reels.mjs';
import { wordsGiven } from './hints.mjs';
import { gravest, isFine, makersMoment, mayName, mayOffer, ORDINARY, putsAway, reelsMoment, rulesHear, tellsOfThem, typedDanger, wasGiven } from './moment.mjs';
import { goesAway, KINDS, personal, troubleIn } from '../site/js/trouble.js';
import { printOf, Saved } from './saved.mjs';
import { addressMeant, addToClaudeLink, appManifest, checkedHtml, EMBED_POLICY, embedPage, helpHtml, lastingPage, LINK_SAYS, linkSaysOf, officialHtml, reelPictureAlt, pagesAt, robotsTxt, sitemapXml, sitePage, sitePolicy, tillFile, TRY_KEPT, TRY_MORE, TRY_ONE, WATCH, watchPage } from './site.mjs';
import { askedOn, dayIn, firstGuessHtml, ideaHtml, ideaOn, threeOf, todayHtml } from './today.mjs';
import { PRESS_PACK, pressPack } from './press.mjs';
import { DAFT_FIRST, daftReel } from './daft.mjs';
import { GROUP_NAME, readShelf, shelfFile } from './shelf.mjs';
import { sendBytes, sendReader, sendSqueezed, sendStatic, sendTagged, squeezed, squeezedNow, tagOf } from './static.mjs';
import { backchatFor } from './backchat.mjs';
import { guessFor, starsFor } from './guess.mjs';
import { isOurOwn, isOurs, isPlayful, nextQuestions } from './next.mjs';
import { untilTold } from './notes-told.mjs';
import { againTitle, called, cannotDo, CHAIN_MAX, languageOf, MAX_JSON_BODY, narratorOf, oneQuestion, OWN_NAMES, PDF_MAX, sourceOf, TryError, whereOf } from './try.mjs';
import { filmOf } from './tries.mjs';
import { wishIn } from './wishes.mjs';
import { cannotOf } from './ending.mjs';
import { readableSource } from './picture.mjs';
import { askedWith, carefulOf, fromOf, writeChecked } from './writer.mjs';
import { helpOf, helpSent, paperOf } from './official.mjs';
import { isMadeClip } from '../scripts/voices.mjs';
import { dayGone } from './facts.mjs';

/** The most a request to /mcp may carry. A long reel is a few kilobytes. */
export const MAX_BODY = 256 * 1024;

const AUDIO_FILE = /^[A-Za-z0-9_-]{1,64}\.mp3$/;

const SAFE = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' };

/**
 * Where the service is at an https address, every answer tells the browser to come back over https only, for a year, to
 * this address and any under it (Strict-Transport-Security): a first visit typed without https:// is redirected, and after
 * it nobody on the same network can keep a visitor on plain http. Never on this machine's plain http.
 */
const HSTS = 'max-age=31536000; includeSubDomains';

/** What is not a page, so is answered under whatever name it is asked for: a file, and what a machine asks (the connector, a health check). */
const NOT_A_PAGE = /\.[a-z0-9]+$|^\/(?:mcp|try|health|version|\.well-known)(?:\/|$)/i;

/**
 * Where a page asked for under the site's other names is: at `baseUrl`, the same page with all that came after its `?`, or null for
 * one asked for where it should be. Those names are its own with `www.` before it, as many people type every address, and with
 * a full stop after it (which Google takes off before the service hears it, so the page looks too: boot.js). Shown there, a page looked right and nothing on it worked: a press of Make it was refused with "Ask from the Pixel Reel
 * website.", and so was signing in, as only the site's own address may ask (24 Dec 2026). Any other name the service answers to, as
 * its host's own for it, is left alone, and so is all that is not somebody opening a page: a POST, a file, and what a page already open asks for.
 */
export function properHome(req, baseUrl) {
  const mode = req.headers['sec-fetch-mode'];
  if (!['GET', 'HEAD'].includes(req.method) || (mode && mode !== 'navigate')) return null;
  const home = new URL(baseUrl), asked = String(req.headers.host ?? '').toLowerCase().replace(/:\d+$/, ''), name = asked.replace(/\.$/, '');
  if (asked === home.hostname || ![home.hostname, `www.${home.hostname}`].includes(name)) return null;
  if (NOT_A_PAGE.test(new URL(req.url.replace(/^[/\\]+/, '/'), 'http://localhost').pathname)) return null;
  return `${home.origin}${req.url.startsWith('/') ? req.url : '/'}`;
}

/** A reel is for whoever has its link, so search engines are asked to stay out of them all. */
const UNLISTED = { 'x-robots-tag': 'noindex, nofollow' };

const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A small page that needs nothing else, for when something has gone wrong with the service itself. */
export function notice(heading, words) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(heading)} - Pixel Reel</title>
<style>
body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0b1220; color: #f8f7dd; font: 20px/1.55 Verdana, Tahoma, sans-serif; }
main { max-width: 34em; margin: 16px; padding: 22px 26px; background: #13203a; border: 4px solid #ebeac5; border-radius: 4px; }
h1 { margin: 0 0 8px; font-size: 26px; color: #ffcc4d; }
p { margin: 0; }
</style>
</head>
<body>
<main>
  <h1>${escapeHtml(heading)}</h1>
  <p>${escapeHtml(words)}</p>
</main>
</body>
</html>
`;
}

const sendPage = (res, status, html, extra = {}) => res.writeHead(status, { ...SAFE, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...extra }).end(html);

const rpcError = (res, status, code, message) => res.writeHead(status, { ...SAFE, 'content-type': 'application/json' })
  .end(JSON.stringify({ jsonrpc: '2.0', error: { code, message }, id: null }));

/**
 * Who is asking: the connecting address, or behind `hops` trusted proxies, the address the
 * outermost of them saw. Each proxy adds the address it was called from to the end of
 * X-Forwarded-For, so that is the `hops`th from the end; anything before it came from the
 * caller, who can write whatever they like there.
 */
export function callerOf(req, hops) {
  const chain = hops > 0 ? String(req.headers['x-forwarded-for'] ?? '').split(',').map((a) => a.trim()).filter(Boolean) : [];
  return chain.at(-hops) ?? chain[0] ?? req.socket.remoteAddress ?? 'unknown';
}

/** The most requests the connector takes in one, as a list: Claude sends one. */
const ASKS_AT_ONCE = 5;

async function handleMcp(req, res, context) {
  const { reels, baseUrl, log, limits, trustProxy, money } = context;
  // the connector's address opened in a browser (it is shown large on /claude, to copy into Claude): the page that says what to do with it
  if (req.method === 'GET' && /\btext\/html\b/.test(String(req.headers.accept ?? ''))) {
    res.writeHead(302, { ...SAFE, location: '/claude', 'cache-control': 'no-store' }).end();
    return;
  }
  if (req.method !== 'POST') { res.setHeader('allow', 'POST'); rpcError(res, 405, -32000, 'Send MCP requests with POST.'); return; }
  if (trustProxy) {
    // How many addresses arrive says whether PIXELREEL_TRUST_PROXY is right, without logging any of them. A
    // caller can only add to the list, so the fewest ever seen is how many the proxies in front add themselves.
    const seen = String(req.headers['x-forwarded-for'] ?? '').split(',').filter((a) => a.trim()).length;
    if (seen < context.fewestForwarded) {
      context.fewestForwarded = seen;
      log(seen === trustProxy ? `callers: X-Forwarded-For came with ${seen} address${seen === 1 ? '' : 'es'}, as PIXELREEL_TRUST_PROXY=${trustProxy} expects`
        : `callers: X-Forwarded-For came with ${seen} address${seen === 1 ? '' : 'es'}, but PIXELREEL_TRUST_PROXY is ${trustProxy}. If ${seen || 'no'} prox${seen === 1 ? 'y is' : 'ies are'} in front, set it to ${seen}, or callers are told apart wrongly`);
    }
  }
  const raw = await readBody(req, MAX_BODY);
  if (raw === null) { rpcError(res, 413, -32600, `A request may carry at most ${MAX_BODY / 1024} KB.`); return; }
  let body;
  try { body = JSON.parse(raw); } catch { rpcError(res, 400, -32700, 'The request is not valid JSON.'); return; }
  if (Array.isArray(body) && body.length > ASKS_AT_ONCE) { rpcError(res, 400, -32600, `Send at most ${ASKS_AT_ONCE} requests at once.`); return; }
  if (Array.isArray(body)) body = body.filter((one) => one?.method !== 'notifications/cancelled');   // each request here is answered in the one answer, so there is never one to call off
  const server = createMcpServer({ reels, baseUrl, limits, money, till: Boolean(context.door?.till), client: callerOf(req, trustProxy), log, reads: (name) => readsRest(name, context) });
  const transport = new (connector().StreamableHTTPServerTransport)({ sessionIdGenerator: undefined, enableJsonResponse: true });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, body);
  } catch (err) {
    log(`mcp: ${err.stack ?? err}`);
    if (!res.headersSent) rpcError(res, 500, -32603, 'Something went wrong. Try again in a while.');
  } finally {
    // once it has answered, and never as whoever asked hangs up: closed then, its answer was never over, and the processor was held for it, and paid for, for twenty minutes (keep-awake.mjs)
    await transport.close();
    await server.close();
  }
}

async function handleReel(req, res, id, rest, context) {
  const { reels, baseUrl } = context;
  const status = await reels.status(id);
  let noted = null;
  const notes = () => (noted ??= reels.notesOf(id));   // what it was asked with, asked of the store once
  if (rest === 'embed') {
    // the reel on another website, in that website's frame (Put it on my website): the one page any website may frame
    // (EMBED_POLICY). One deleted says so there, in its place, rather than leaving a hole in that website's page
    const page = embedPage(baseUrl, { id, title: status?.title ?? 'A pixel reel', ours: Boolean(status) && await isOurOwn(reels, id, status, notes), lang: status && status.language !== 'english' ? LANG_CODES[status.language] ?? null : null, end: status?.end ?? null });
    sendSqueezed(req, res, status ? 200 : 404, squeezedNow(req, page), { ...SAFE, ...UNLISTED, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': EMBED_POLICY });
    return;
  }
  if (!status) {
    if (rest === 'play.json') { res.writeHead(404, { ...SAFE, ...UNLISTED, 'content-type': 'application/json', 'access-control-allow-origin': '*' }).end('{"state":"gone"}'); return; }
    sendSitePage(req, res, 404, 'reel-gone', context, UNLISTED);
    return;
  }
  if (rest === '') {
    // The site's own page with its player, which asks for play.json and waits with the
    // watcher while the voice is still being recorded. It holds none of its words.
    const help = helpSent(status, reels.draftOf(id));   // its maker's page asks with their key (play.json), and has said it by then from what /try answered
    // Outside its page a reel somebody typed is only "Pixel Reel": its tab, and the browser's history (isOurOwn). A link to it that somebody sends
    // is drawn with its name and its picture in the message where nothing says that it is anybody's trouble (mayName), and else as Pixel Reel's own
    const ours = await isOurOwn(reels, id, status, notes), named = ours || await nameable(reels, status, notes);
    const page = sitePage('reel', baseUrl, {
      values: { reelid: id, reelstate: escapeHtml(status.state ?? ''), reelplayful: (await isPlayful(reels, id, status, notes) ? ' data-playful' : '') + (ours ? ' data-ours' : '') + (named ? ' data-named' : '') + (ownPaper(status) ? ' data-own-paper' : ''), ownpaper: ownPaper(status), reeltitle: escapeHtml(status.title), reellong: status.seconds ? lengthSaid(status.seconds * 1000) : null, reellongest: status.seconds && status.longest ? { name: status.longest, time: `${clockTime(status.seconds * 1000)} / ${clockTime(status.seconds * 1000)}`, says: status.state === 'ready' ? await reels.longestSaid(id, status) : null } : null, reelwho: whoSaid(reels, status) ?? '', reellang: LANG_CODES[status.language] && status.language !== 'english' ? ` lang="${LANG_CODES[status.language]}"` : '', here: context.writer ? 'on' : 'off', mic: context.hearing ? 'on' : 'off', reelchecked: checkedHtml(status.checked), reelhelp: helpHtml(help), reelofficial: officialHtml(help) }, title: ours ? `${status.title} - Pixel Reel` : 'Pixel Reel', shared: named ? `${status.title} - Pixel Reel` : 'Pixel Reel', path: `/r/${id}`, counting: context.counting, door: context.door?.page ?? null,
      // a visitor made it here, so somebody with no key to it was sent it (came.js). Whoever made one in Claude has none either, and the owner's own are not counted
      theirs: ['website', 'browser button'].includes(status.made?.way) && !status.made.ours,
      end: status.end ?? null,
      image: named ? `${baseUrl}/r/${id}/card.png${asChanged(status)}` : `${baseUrl}/site/art/reel-card.png`, ...(named ? { imagealt: reelPictureAlt(status.title), description: LINK_SAYS } : { description: linkSaysOf(status.state === 'ready' ? status.seconds : null) }),
      // and its MP4 once it is made, for an app that plays a video in a link's preview; never before, as an app keeps the
      // preview it first draws, and one drawn from a video still being made would point at nothing
      // The wide one where there is one, as it sits beside words there, and else the upright one, which a reel made on a phone has
      ...(named && FILM_KINDS.some((kind) => status[kind] === 'ready') ? { video: status.video === 'ready' ? { url: filmAt(baseUrl, status, 'video'), ...VIDEO_SIZE } : { url: filmAt(baseUrl, status, 'upright'), ...UPRIGHT_SIZE } } : {})
    });
    sendSqueezed(req, res, 200, squeezedNow(req, page), { ...SAFE, ...UNLISTED, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': sitePolicy(context.counting, context.door?.page ?? null), ...(context.door?.renewal(req) ?? {}), 'cache-control': 'no-store' });
    return;
  }
  if (rest === 'play.json') {
    // what a player needs: the reel's own page asks for it, and so does the player inside a
    // chat, from another origin (the chat's frame)
    const play = { state: status.state, title: status.title, watch: `${baseUrl}/r/${id}` };
    const clipAt = clipsOf(baseUrl, id);
    // of one that is ready, all it needs of the store, asked for together: whoever pressed Play waited for thirteen asks, one after another (24 Dec 2026)
    const watched = status.state === 'ready' ? reels.watched(id, status) : null;
    watched?.catch(() => {});   // said where it is waited for, below
    if (watched) notes();
    // A reel's link lets anybody watch it, and nobody hear what was typed to make it, nor of the reel it was made from: what says
    // anything of either is given only to an ask that brings the key its maker was given, as their page does (real-life F34 and F35, 24 Dec 2026)
    const before = status.follows ?? status.again ?? null;
    const mine = (before || status.cannot || status.help || status.changed || reels.isUncounted(status) || reels.momentOf || reels.letters.has(id) || reels.moment(status).asked || ['writing', 'failed'].includes(status.state)) && await reels.owns(id, req.headers['x-reel-key']);
    // `paused`: no reel could be made for anyone just then (Pause, limits.mjs), so its page offers the reels that are ready
    // `givenBack`: it did not count as one of its maker's, which their page says; `wont`: Claude would not write it, and that was their one of those today to go back ('back'), or not ('kept'); `unread`: the page it was given would not open
    if (status.state === 'failed') Object.assign(play, { error: whyNot(status, mine) }, status.paused ? { paused: true } : {}, mine && status.givenBack ? { givenBack: true } : {}, mine && status.wont ? { wont: status.wont } : {}, mine && status.unread ? { unread: true } : {});
    // and the reel kept ready nearest to what it was asked with, for its page to play at once instead (saved.mjs)
    if (mine && status.state === 'failed' && status.paused && mayOffer(await notes(), reels.moment(status).asked)) {
      const instead = await context.saved?.nearest((await notes()).join(' '), { place: whereOf(req.headers).place });
      if (instead) play.instead = instead;
    }
    const who = whoSaid(reels, status);
    if (who) play.narrator = who;
    if (status.stoodFor) play.stoodFor = languageName(status.stoodFor);   // and whose voice could not be had, so that Peter reads it instead
    if (status.language) play.language = status.language;   // the language it is in, when it is not English: the player's own words follow it
    // once it is written, what it is about (one of TOPICS in daybook.mjs), how many scenes, and the drawings it was missing, for counting (site/js/count.js): never its words
    // a reel that looked something up on the web: the day, and the pages it took its facts from, for its page to say (watch.js)
    if (status.checked) play.checked = status.checked;
    if (status.changed) play.changed = status.changed;   // how many times whoever made it has changed a line of it
    // and one about somebody's health, money, rights or safety: who to ring, the official page, and whether its facts are checked yet
    const help = (mine ? helpOf : helpSent)(status, reels.draftOf(id));
    if (help) play.help = help;
    // whether it is a moment to play (moment.mjs): said only where it clearly is, so that a page told nothing is quiet. What kind of
    // trouble it is, by what was typed, is said to nobody but its maker; by what the reel says itself, to anybody watching it
    if (status.state === 'ready') reels.judgeLate(status);   // one from before anybody was asked: its page asks again while it plays
    const moment = reels.moment(status), said = mine ? makersMoment(moment, status) : reelsMoment(moment.made);
    if (await isPlayful(reels, id, status, notes)) play.playful = true;
    if (await isOurOwn(reels, id, status, notes) || await nameable(reels, status, notes)) play.named = true;   // what Send it may say of it, as the link's own picture does (sendit.js)
    if (said && ((mine && moment.asked) || !isFine(said))) play.moment = said;
    // and that it was what they typed beside a photo or a link that was danger now, and not the thing they gave (quiet.js): not the words in a link's own address, where nothing else was typed
    if (mine && typedDanger(moment, status, await notes())) play.typedDanger = true;
    const paper = onPaper(reels, id, status);
    if (paper) play.paper = paper;
    // of a letter or a photo less is somebody's own trouble, and who to ring about an eviction is offered under it (goesAway, site/js/trouble.js)
    if (mine && wasGiven(status)) play.given = status.from.what;
    else if (wasGiven(status) && KINDS.includes(said) && !goesAway(said, true)) play.quietly = true;
    // and that nobody has said yet, to its maker: their device does not list it by name until somebody has (freshTitles, site/js/mine.js)
    if (mine && !play.playful && isUnsaid(reels, status, moment)) {
      play.unsaid = true;
      const fine = reels.fineSoFar(id);
      if (fine) play.fineSoFar = fine;   // but for its first scenes, which somebody has: how many the page it is being made on may show (feed.js)
    }
    // or that it is known, and goes on their list: one that was taken off before it was known to be ordinary comes back (freshTitles)
    else if (mine && reels.momentOf && status.state === 'ready' && !await putsAway(await notes(), moment, status)) play.listed = true;
    // and of a letter, a photo or a page, that Claude has read what the reel says and it is an ordinary one, from whichever state it is known in: it may start by itself as its page is
    // come back to (Moment.returns, site/js/quiet.js). `listed` says less: a hospital's letter that is only a worry is on their list, and read itself out as the phone was unlocked
    if (mine && wasGiven(status) && isFine(moment.made) && isFine(said) && !await putsAway(await notes(), moment, status)) play.fine = true;
    if (mine && reels.isUncounted(status)) play.notCounted = true;   // it is not counted, so its page asks afresh how many are left (watch.js)
    if (mine && status.cannot) play.cannot = status.cannot;   // what it was asked for that no reel can do (cannotDo in try.mjs, wishIn in wishes.mjs), for whoever made it
    // and none of it while Claude is still being asked what kind of moment its film is, nor what it is about where it is somebody's own trouble, which goes in no count, or a letter's nobody could say it of (25 Dec 2026)
    const unread = reels.landing.has(id) || reels.judging.has(`${id} made`), untold = reels.private.has(id) || Boolean(reels.momentOf && wasGiven(status) && !moment.made);
    if (status.state !== 'writing' && status.state !== 'failed' && !unread) play.about = untold ? { topic: 'other', scenes: status.scenes ?? null, missing: [] } : { topic: status.topic ?? null, scenes: status.scenes ?? null, missing: status.missing ?? [] };
    // once it is written, for its end to say: what it taught, as the website's writer put it, and what it was made from (endOf, site/js/reels.js)
    if (status.state !== 'writing' && status.state !== 'failed') Object.assign(play, status.taught ? { taught: status.taught } : {}, status.from ? { from: status.from } : {});
    // and whether that line may stand by itself, big, on a letter somebody was sent (letterend.js): judged alone against it (endJudged, facts.mjs), no line of the reel changed since and no day in it gone. Whoever made it has it
    // for a bill or a hospital's day too, which is only a `worry`, as nothing in it plays, and never where there is somebody to ring; whoever was sent it, only where its link may show its name
    if (play.taught && status.stands && !status.changed && status.cries !== 'away' && !dayGone(status.taught, Date.parse(status.created) || Date.now()) && (mine ? play.listed && [said, moment.made].every((one) => isFine(one) || one === 'worry') : play.named)) play.stands = true;
    // while the voice is being recorded: how many lines are done, of how many
    if (status.state === 'recording' && status.lines) Object.assign(play, { recorded: status.recorded, lines: status.lines });
    // and what there is to play already: a player may start before the last line is recorded, once `playable` says it would stay behind the recorder
    const early = status.state === 'recording' ? await reels.early(id) : null;
    if (early) Object.assign(play, { reel: early.reel, clips: early.clips.map(clipAt), guesses: early.guesses, playable: early.playable });
    if (early?.drawing) play.drawing = early.drawing;   // it could be played but for the pictures still being drawn for it: how many
    // or not yet for its voice: in how many seconds it could be, as the recorder's pace says, or before its first line, as the last few reels' took
    const soon = early ? early.readyIn : status.state === 'recording' ? reels.firstLineIn(status) : null;
    if (soon) play.readyIn = soon;
    // while it is written, how many scenes so far, and its name once it has one; while it waits its turn, how many jobs are before it
    if (status.state === 'writing' || status.state === 'queued') Object.assign(play, reels.progress(id));
    // and for the reel's own page, which says which it has drawn (?seen=, the mark of the pictures it has, or nothing): the
    // pictures of its scenes, as far as they are known, to draw while it waits; only their mark if it has them already
    const seen = new URL(req.url, baseUrl).searchParams.get('seen');
    const pictures = seen === null ? null : await reels.sketches(id, status.state, { mine });
    if (pictures) play.pictures = pictures.mark === seen ? { mark: pictures.mark } : pictures;
    // a reel made from the notes left on another, or made again from another: the one before it, while it is there to go back to
    const first = mine && before ? await reels.status(before) : null;
    if (first) play.follows = { id: first.id, title: first.title, watch: `${baseUrl}/r/${first.id}` };
    if (status.state === 'ready') {
      const { raw, reel, manifest } = await watched;
      play.reel = reel;
      play.clips = (manifest?.clips ?? []).map(clipAt);
      if (mine && status.changed) play.were = await reels.linesWere(id, raw);   // what its changed lines said before, for whoever changed them to put back (line.js)
      if (status.end?.logo) play.logo = `${baseUrl}/r/${id}/${LOGO}`;   // on its page, for whoever keeps the reel offline (kept.js)
      // where its MP4 is, and the one for a phone held upright, or how each is getting on, for the page waiting to share it (Send it): 'none' (not asked for),
      // 'queued', 'making', with how much is drawn, or 'failed'
      for (const kind of FILM_KINDS) {
        if (status[kind] === 'ready') play[kind] = filmAt(baseUrl, status, kind);
        else Object.assign(play, { [`${kind}State`]: status[kind] ?? 'none' }, status[kind] === 'making' ? { [FILMS[kind].part]: status[FILMS[kind].part] ?? 0 } : {});
      }
    }
    // and, to whoever made it of a letter they were sent, where the letter says what each scene does (Reels.letter): shown beside it (slip.js)
    const slips = mine && play.reel ? reels.slipsOf(id, play.reel.scenes) : null;
    if (slips) play.slips = slips;
    if (slips && status.state === 'ready') reels.letter(id, null, { handed: true });
    // and for whoever was sent one of the site's own questions, three that might have done it, to guess before it plays (guess.mjs)
    const guess = play.playful && play.reel && !status.language ? guessFor((await notes()).join('\n'), play.reel, reels.bank?.committed) : null;
    if (guess) play.guess = guess;
    const cast = watched ? (await watched).cast : play.reel ? await reels.cast(id, status) : null;   // who is in it, where its pictures are drawn answers and do not say
    if (cast) play.cast = cast;
    sendSqueezed(req, res, 200, squeezedNow(req, JSON.stringify(play)), { ...SAFE, ...UNLISTED, 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*' });
    return;
  }
  if (rest === 'next.json') {
    // what to offer whoever was sent it at its end: questions whose reels are ready where they are (next.mjs). Asked for by
    // its page as it is played (watch.js), so opening a link waits for none of it. Nothing where there is nothing to offer, nor on a reel not
    // known to be an ordinary one: "Your turn. Why does popcorn pop?" stood at the end of a frightened child's (24 Dec 2026)
    await reels.judged.get(id);   // one being asked about since its page opened
    const next = await isPlayful(reels, id, await reels.status(id) ?? status) ? await nextFor(context, id, status, whereOf(req.headers).place) : [];
    sendJson(res, 200, { next, stars: starsFor(next.flatMap(({ questions }) => questions), reels.bank?.committed) }, UNLISTED);
    return;
  }
  if (rest === 'cast.json') {
    // what everybody in it says for themselves at its end, pressed (backchat.mjs), asked for by its maker's page as it is played. Nothing where
    // a joke has no place, nor on one that says who to ring
    const about = helpSent(status, reels.draftOf(id)) || !await isPlayful(reels, id, status) ? null : await aboutReel(context, id, status);
    const [ready, manifest] = about ? await Promise.all([context.saved?.offered(whereOf(req.headers).place), reels.manifest(id)]) : [];
    sendJson(res, 200, { says: about ? backchatFor(about.reel, { id, about, ready: ready ?? [], seconds: secondsOf(about.reel, manifest) }) : {} }, UNLISTED);
    return;
  }
  if (rest === 'card.png') {
    // the reel's own picture, for a link sent in a message; the same card as every reel's if it cannot be drawn
    const png = await reels.card(id);
    if (!png) { res.writeHead(302, { ...SAFE, ...UNLISTED, location: '/site/art/reel-card.png', 'cache-control': 'no-store' }).end(); return; }
    sendBytes(req, res, png, { ...SAFE, ...UNLISTED, 'content-type': 'image/png', 'cache-control': 'private, max-age=3600' });
    return;
  }
  if (rest === LOGO && status.end?.logo) {
    // the logo its maker has at its end (ending.mjs), for its page
    const png = await reels.file(id, LOGO, status);
    if (png) { sendBytes(req, res, png, { ...SAFE, ...UNLISTED, 'content-type': 'image/png', 'cache-control': 'private, max-age=3600' }); return; }
  }
  const audio = /^audio\/(.+)$/.exec(rest);
  // its own, or the copy's it was handed out from (Reels.file)
  const name = audio && AUDIO_FILE.test(audio[1]) ? `audio/${audio[1]}` : FILM_KINDS.map((kind) => FILMS[kind].file).find((file) => file === rest) ?? null;
  const bytes = name && (await reels.file(id, name, status));
  if (!bytes) { sendSitePage(req, res, 404, 'not-found', context, UNLISTED); return; }
  sendBytes(req, res, bytes, { ...SAFE, ...UNLISTED, 'content-type': name.endsWith('.mp4') ? 'video/mp4' : 'audio/mpeg', 'cache-control': 'private, max-age=3600' });
}

/**
 * After the address of what says every line of a reel (its video, its picture for a link): a new one each time a line of it is changed, as a
 * browser, or an app that drew a link's preview, keeps what it had at the old one, which says the old line.
 */
const asChanged = (status) => (status.changed ? `?changed=${status.changed}` : '');
/** Where film `kind` (FILMS) of the reel of `status` is. */
const filmAt = (baseUrl, status, kind) => `${baseUrl}/r/${status.id}/${FILMS[kind].file}${asChanged(status)}`;

/** How a page is given a recording of reel `id`: { text, file, seconds }, `file` its whole address. */
const clipsOf = (baseUrl, id) => (c) => ({ text: c.text, file: `${baseUrl}/r/${id}/audio/${c.file}`, seconds: c.seconds });

const sendJson = (res, status, value, extra = {}) => res.writeHead(status, { ...SAFE, 'content-type': 'application/json', 'cache-control': 'no-store', ...extra }).end(JSON.stringify(value));

/** What to offer at the end of reel `id`, for somebody in `place` (nextQuestions): nothing in a language the ready reels are not in, nor where none are kept. */
async function nextFor({ reels, saved }, id, status, place) {
  const [about, ready] = await Promise.all([saved ? aboutReel({ reels }, id, status) : null, saved?.offered(place)]);
  return about ? nextQuestions({ ...about, id }, ready ?? []) : [];
}

/** What a reel in English is about, once it is written (it can be watched before its last line is recorded), for whoever chooses what goes at its end (next.mjs, backchat.mjs), with the reel itself; null for any other. */
async function aboutReel({ reels }, id, status) {
  if (!['recording', 'ready'].includes(status.state) || (status.language && status.language !== 'english')) return null;
  const [asked, reel] = await Promise.all([reels.notesOf(id), reels.written(id)]);   // as written: a drawn answer has nobody in it
  const captions = (reel?.scenes ?? []).map((scene) => scene.caption ?? '').join('\n');
  return { asked: asked.join('\n'), title: status.title, captions, topic: status.topic ?? null, careful: status.careful === true, reel };
}

/** How many seconds each scene of `reel` is said for, as its recordings (`manifest`) have it: NaN for one still to be recorded. */
function secondsOf(reel, manifest) {
  const took = new Map((manifest?.clips ?? []).map((clip) => [clip.text, clip.seconds]));
  return (reel?.scenes ?? []).map((scene) => took.get(scene.say) ?? NaN);
}

/**
 * The notes kept with a reel that was made from them, for the reels after it to be told
 * (Reels.chain). A file clipped to them is never kept, so the notes say that there was one.
 */
const keptNotes = (source) => [...source.notes, ...(source.file ? [`(with a ${called(source.file)} they gave)`] : [])];


/** Why somebody who asked for a reel was turned away with `status` and `body`, for the owner's numbers (FAILED, numbers.mjs): null where it is their own allowance or hour that is used up. */
const whyAway = (status, body) => (status === 403 ? 'robot' : body.busy ? 'busy' : body.full && !body.account && !body.hour ? 'full' : null);
/**
 * Make it right here: a visitor with no Claude of their own gives one thing to explain (a
 * link or a few words, some writing, a PDF or a picture: sourceOf in service/try.mjs). They
 * are given a reel's page to go to straight away, and the service's writer has Claude write
 * the reel while they wait there (writeReel). Only there when the service was given a
 * writer (service/writer.mjs), since every reel made this way costs money; and counted more
 * strictly than the connector.
 */
async function handleTry(req, res, context) {
  const { writer, baseUrl } = context;
  if (!writer) { sendSitePage(req, res, 404, 'not-found', context); return; }
  // The Pixel Reel button in a browser's toolbar (extension/) asks from its own address, which
  // no web page can claim: only the buttons in `extensions` may, and the browser lets them read the answer.
  const button = context.extensions.has(req.headers.origin) ? { 'access-control-allow-origin': req.headers.origin, vary: 'origin' } : null;
  if (req.method === 'OPTIONS' && button) {
    res.writeHead(204, { ...SAFE, ...button, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '600' }).end();
    return;
  }
  for (const [name, value] of Object.entries(button ?? {})) res.setHeader(name, value);
  // Read, it says whether a reel can be asked for now: not while the Claude API turns the service itself away (Pause), so
  // the box says so as it comes, before anything is written in it (notes.js). Nothing else is said, and nothing is counted.
  // Asked with ?ready, it says too which of the things to try are kept for the visitor's place (Saved.offered), for the box
  // to offer only those (offerReady in notes.js), where it was sent from a page with none of its own (readyHref).
  // Asked with ?pressed, it says what became of a press nobody heard back from: its reel, as the lost answer had it, or {} (lookIn in site/js/door.js).
  if (req.method === 'GET') {
    if (new URL(req.url, baseUrl).searchParams.has('pressed')) {
      const press = pressIn(req), begun = press ? await inTurn(context.presses, press, async () => {
        const found = await context.reels.pressed(press), told = await begunBy(req, context, found);
        return told && { ...told, answer: { ...told.answer, ...await tellable(context.reels, found) } };
      }) : null;
      sendJson(res, 200, begun?.answer ?? {}, begun?.headers);
      return;
    }
    const paused = context.pause.held() || context.limits?.tries.off() === true, asked = new URL(req.url, baseUrl).searchParams.has('ready') || paused;
    const ready = asked && context.saved ? await context.saved.offered(whereOf(req.headers).place) : null;
    res.writeHead(200, { ...SAFE, 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify({ paused, ...(paused ? { error: PAUSED_SAYS } : {}), ...(ready ? { ready } : {}) }));
    return;
  }
  if (req.method !== 'POST') { res.setHeader('allow', 'GET, POST'); sendJson(res, 405, { error: 'Ask with POST.' }); return; }
  // Only the website's own page may ask, so no other site can spend this service's money. A
  // browser says where a request comes from; anything that does not say is turned away too.
  const elsewhere = !button && (req.headers.origin !== new URL(baseUrl).origin ||
    (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin'));
  if (elsewhere) { sendJson(res, 403, { error: 'Ask from the Pixel Reel website.' }); return; }
  const type = req.headers['content-type'], words = /^application\/json\b/i.test(type ?? '');
  const tooBig = () => {
    // the rest of what is being sent is not wanted: once the answer has gone the line is cut, not read to its end
    res.setHeader('connection', 'close');
    res.once('finish', () => req.socket.destroy());
    sendJson(res, 413, { error: words ? 'That is too much for one reel. Give it less: a few pages at most.' : 'That file is too big. Give it a shorter one, or only the pages that matter.' });
  };
  const most = words ? MAX_JSON_BODY : PDF_MAX;   // words may have a file clipped to them (sourceOf)
  if (Number(req.headers['content-length']) > most) { tooBig(); return; }
  const bytes = await readBytes(req, most);
  if (!bytes) { tooBig(); return; }
  let source;
  try {
    source = sourceOf(type, bytes);
  } catch (err) {
    if (!(err instanceof TryError)) throw err;
    sendJson(res, 400, { error: err.message });
    return;
  }
  // A link to a reel that is there already is answered with that reel: nothing is made, checked or counted. The box opens it
  // itself (openThere in site/js/notes.js), so this is for the toolbar button pressed on a reel's own page, and older pages.
  const there = source.file ? null : reelLinkIn(source.notes?.join('\n') ?? source.about, new URL(baseUrl).host);
  if (there?.startsWith('/r/')) { sendJson(res, 200, { watch: there }); return; }
  // The website's own page always says where its visitor is (x-reel-place, placeHeaders in site/js/place.js; "anywhere"
  // for Anywhere). One that says nothing runs scripts from before Your country: a tab left open across that deploy, or one
  // a browser kept. Guessed from its browser, as for the toolbar button (whereOf), the reel answered for the UK although
  // the visitor had chosen Spain in the bar (16 Dec 2026), so such a page is asked to reload, which sends the choice.
  if (!button && req.headers['x-reel-place'] === undefined) { sendJson(res, 409, { error: RELOAD_SAYS }); return; }
  const press = pressIn(req);
  await inTurn(context.presses, press, () => letIn(req, res, context, { source, button, press }));
}

/** The word a page makes up for one press of Make it (pressOf in site/js/door.js): long enough that nobody can guess another's. */
const PRESS_WORD = /^[0-9a-f]{48}$/;
const pressIn = ({ headers }) => (PRESS_WORD.test(headers['x-reel-press'] ?? '') ? headers['x-reel-press'] : null);

/** Whether reel `status` was made from what somebody typed or said, and not from a photo or a paper alone, of whom only the reel itself can say what kind of moment it is. */
const wasTyped = (status) => Boolean(status.from) && !['picture', 'document'].includes(status.from.what);

/**
 * Whether reel `status` may be named where anybody might see it, in a message or its picture, and may end on its film for whoever was sent it (nobodys, watch.js), as nothing says that it is
 * anybody's trouble: neither Claude (mayName), nor the plain rules, which hear what he calls ordinary, in what it was asked for with or in the reel it was made from (`cries`, Reels.begin). Its maker's page had who
 * to ring over it, and its link its name (25 Dec 2026). Of a letter an eviction in it is no secret; a question's own `notes` are read again, as one from before `cries` was kept has none, and where they cannot be
 * read nobody knows, so it is not named.
 */
async function nameable(reels, status, notes) {
  if (!mayName(reels.moment(status), { typed: wasTyped(status) }) || status.cries === 'away') return false;
  if (status.from?.what !== 'question') return true;
  if (status.cries) return false;
  const words = await notes(), asked = words.length || !status.again ? words : await reels.notesOf(status.again);
  return Boolean(asked.length || status.again) && !await rulesHear(asked);
}

/** Whether all that was given for it was typed, or pasted, and so read (`asked` in Reels.moment), and nothing else says what it is about. */
const allTyped = (status) => ['question', 'writing'].includes(status.from?.what);

/** Whether a reel was made of somebody's own papers: a photo, a file or words pasted in, never a question or a web page. Put it on my website is then in Send it's panel alone (site.css). */
const ownPaper = (status) => ['writing', 'picture', 'document'].includes(status.from?.what);

/** For the answer to whoever has just asked for the reel of `status`: who to ring about it, if anybody, for its page to say from its first moment. */
const helpTold = (status) => { const help = helpOf(status); return help ? { help } : {}; };

/** The answer for a reel begun before, by the press it came from (Reels.pressed): { answer, headers }, or null where none was. */
async function begunBy(req, { door }, asPressed, button = null) {
  if (!asPressed?.status) return null;
  const { id, key, status } = asPressed, { headers, told } = door && !button ? await door.again(req, id) : {};
  return { answer: { id, watch: `/r/${id}`, title: status.title, key, ...helpTold(status), ...told }, headers };
}

/**
 * Whether reel `id`, found for a press nobody heard back from, may be said to whoever opens the site there next: { away } for one that goes on no list, { unsaid } where
 * nobody has said yet what kind of moment it is, or {}. The page knows only what its own rules hear, and "I am scared to go home tonight" is heard by Claude (25 Dec 2026).
 */
async function tellable(reels, { id, status }) {
  const moment = reels.moment(status);
  if (await putsAway(await reels.notesOf(id), moment, status)) return { away: true };
  if (!isUnsaid(reels, status, moment)) return {};
  if (status.state === 'ready') reels.judgeLate(status);   // Claude was away as it was made: asked now
  return { unsaid: true };
}

/** Whether nobody has said yet what kind of moment reel `status` is, and somebody will. Of a photo, a paper or a page only the reel itself can say, whatever was typed beside it. */
function isUnsaid(reels, status, moment) {
  const said = makersMoment(moment, status);
  return Boolean(reels.momentOf) && (!said || isFine(said)) && !(allTyped(status) ? moment.asked : moment.made);
}

/** Does `work`, after whatever is being done for the same `word` now (`turns` holds them), so that one press sent twice at once is never begun twice. */
async function inTurn(turns, word, work) {
  if (!word) return work();
  const before = turns.get(word), mine = (async () => { await before?.catch(() => {}); return work(); })();
  turns.set(word, mine);
  try { return await mine; } finally { if (turns.get(word) === mine) turns.delete(word); }
}

/**
 * handleTry, once it is known what is asked for (`source`, sourceOf in service/try.mjs) and by whom: `button`, the headers for the
 * browser button, or null for the website's own page; and `press`, the word of the press it came from, or null.
 */
async function letIn(req, res, context, given) {
  // however it ends, nobody is left waiting for a reel that was never begun: a fault between the two left everybody who asked the same waiting for good (25 Dec 2026)
  const mine = { led: null };
  try { await makeFor(req, res, context, given, mine); } finally { mine.led?.(null); }
}

/** letIn, with `mine.led` what says that the reel is begun, or is not (Saved.lead), once it is known as being written. */
async function makeFor(req, res, context, { source, button, press }, mine) {
  const { reels, writer, limits, trustProxy } = context;
  // Asked before, its answer lost on the way (a lift, a tunnel, a page loaded again, another tab): the reel begun then is the one
  // they are given, with its key, before any robot check, and nothing is counted. Each press again had made another, and counted it:
  // of ten reels paid for eight were left after one was seen (24 Dec 2026).
  const asPressed = press ? await reels.pressed(press) : null, before = await begunBy(req, context, asPressed, button);
  if (before) { sendJson(res, 200, before.answer, before.headers); return; }
  let wish;
  try {
    // the language and the narrator asked for come in the JSON, or beside a file; a reel written again keeps its own
    source.language = languageOf(source.language ?? req.headers['x-reel-language'], reels.languages);
    source.narrator = narratorOf(source.narrator ?? req.headers['x-reel-narrator'], reels.narrators);   // who reads it, chosen on the home page, or null
    // what is typed of the reel itself, "in French please" or "read by Hugh", comes before what is kept on this device or its browser says (wishes.mjs)
    wish = wishIn(source, { languages: reels.languages, narrators: reels.narrators });
    if (wish.language) source.language = languageOf(wish.language, reels.languages);
    if (wish.narrator) source.narrator = wish.narrator;

    // a first reel from the box on the home page, where there is no choice of language to make: the one the browser says its reader prefers, if Peter reads it here.
    // Nobody chose it (`guessed`), so while only English can be written (Claude is away, or the box is paused) it is let go: the reel that is
    // ready, or one in English, rather than none (23 Dec 2026: every phone set to Spanish or German was told to ask in English, and had).
    if (source.kind === 'notes' && !source.language && !wish.language && !writer.away?.() && !context.pause.held()) {
      const preferred = String(req.headers['accept-language'] ?? '').split(',').map((tag) => tag.split(';')[0].trim()).filter(Boolean);
      source.language = languageOf(languageFor(preferred, reels.languages), reels.languages);
      if (source.language) source.guessed = true;
    }
    if (wish.perhaps && source.language !== wish.perhaps) wish.cannot = wish.perhaps;   // its page says how to have it in that
  } catch (err) {
    if (!(err instanceof TryError)) throw err;
    context.owner?.lost('given');
    sendJson(res, 400, { error: err.message });
    return;
  }
  // what it is made from, for its end to say: a reel made again is from what the first was
  let from = null, sameMaker = false;   // `sameMaker`: whoever asks holds the key of the reel this one follows, or is made again from (Reels.begin)
  if (source.kind === 'again') {
    // A reel to write again, simpler or shorter: Claude is given the reel itself, as it was
    // written (what it was made from was never kept), without the timings its recording gave it.
    const first = await reels.status(source.id), reel = first?.state === 'ready' ? await reels.written(source.id) : null;
    if (!reel) { sendJson(res, 404, { error: 'That reel has gone, so it cannot be made again.' }); return; }
    from = first.from ?? null;
    sameMaker = await reels.owns(source.id, req.headers['x-reel-key']);   // for what its page says of what was typed (helpOf in official.mjs); its writer is told none of it
    source = {
      kind: 'reel', how: source.how, reel: unpaced(reel), again: source.id,
      // one made from something the visitor gave is held to what the first said, as that is all there is of it now (facts.mjs)
      ...((from && from.what !== 'question') || first.checked ? { held: true } : {}),
      // a careful paper's is Claude's, as the first was (carefulOf)
      ...(first.careful === true ? { careful: true } : {}),
      // and one of a letter somebody was sent loses nothing they would be hurt by (AGAIN_PAPER)
      ...(first.sent === true ? { sent: true } : {}),
      // named for what it is, beside the one it was made from (Your reels): "Why leap years? Simpler"
      title: againTitle(reel.title ?? first.title, source.how, { remade: Boolean(first.again) }),
      // it stays in the language it is in, and with whoever read it
      language: reels.languages.includes(first.language) ? first.language : null, narrator: reels.narrators.includes(first.narrator) ? first.narrator : 'peter'
    };
  }
  if (source.kind === 'follow') {
    // The next reel, from the notes left on this one: Claude is told the whole chain that led
    // here (each reel's script, and the notes each was made from), so it answers them in context.
    // What was typed for it, and the reels before it, go with it only where whoever asks holds its key: anybody with its link may ask.
    const first = await reels.status(source.id);
    sameMaker = await reels.owns(source.id, req.headers['x-reel-key']);
    const chain = first?.state === 'ready' ? await reels.chain(source.id, CHAIN_MAX, { mine: sameMaker }) : [];
    if (!chain.length) { sendJson(res, 404, { error: 'That reel has gone, so it cannot be followed.' }); return; }
    source = {
      kind: 'next', follows: source.id, chain, notes: source.notes, ...(source.file ? { file: source.file } : {}),
      // what follows a careful paper's is Claude's, as that was (carefulOf): a reel that follows one is careful too, so the whole chain is
      ...(first.careful === true ? { careful: true } : {}),
      // it carries on in the language it is in, and with whoever read it, unless it is asked for from the home page's box, which says who reads (notes.js)
      language: wish.language ? source.language : reels.languages.includes(first.language) ? first.language : null, narrator: source.narrator ?? (reels.narrators.includes(first.narrator) ? first.narrator : 'peter')
    };
  }
  if (source.kind !== 'reel') from = fromOf(source);
  // where the visitor is, as their page says or as is guessed from their browser, for the reel to answer for (whenAndWhere
  // in writer.mjs): every kind of reel, one made again or following another too, is for whoever asks for it now
  source.where = whereOf(req.headers);
  if (req.headers['x-reel-count'] === 'off') source.uncounted = true;   // placeHeaders, place.js
  // nobody chosen, it is read by a voice from nearer their home, where there is one, as the page says (voice.js)
  const chosen = Boolean(source.narrator);
  source.narrator ??= nearerHome(source.where.place, reels.narrators);
  // and where it is made from, kept with it and in the day book (madeOf in daybook.mjs): the way it was asked for, and that place
  const made = { way: button ? 'browser button' : 'website', place: source.where.place, ours: context.owner?.asks(req, context.door), phone: deviceName({ userAgent: String(req.headers['user-agent'] ?? '') }) === 'phone' };
  const caller = callerOf(req, trustProxy);
  // One of the things to try, or a question somebody typed before that is nobody's own, in English:
  // a reel of it is kept (saved.mjs), and the visitor is given one of their own from it here and now. Nothing is
  // written, drawn or recorded, so it plays at once, and costs nothing: it counts towards neither the visitor's hour
  // nor the day's, and is given when either is used up, which is what the box offers then (FULL_SAYS). The hour is
  // for reels Claude writes: five free ones locked a curious visitor out of every reel for an hour (bug hunt, 12 Dec 2026).
  // Each is a copy in the store, so they have their own much higher hour (limits.kept, KEPT_PER_HOUR). Kept in another
  // voice than theirs, it is read afresh once, for the cost of the reading, and kept in that voice too (Saved.hand).
  // Here it is only one kept for its own words, or for words already found to mean the same: asking Claude Haiku whether
  // a kept question means the same costs money, so that waits until the visitor is let in to have one written, or is turned
  // away, when a few a day are allowed (below: keptInstead).
  let matched = 0;
  const keepable = oneQuestion(source) && !wish.cannot && context.saved;   // a kept one could not say what was not done
  // what a member's plan gives every reel of theirs, a kept one too: read before the others waiting, and an ending of their own
  const own = context.door && !button ? await context.door.ownOf(req) : null;
  // whether what a kept reel costs (its meaning checked, or its reading in another voice) is the free pot's: it is for
  // somebody without an account, as the browser button's are (door.mjs). Only a signed cookie is looked up.
  const theirs = keepable && context.door && !button ? await context.door.who(req).catch(() => null) : null, free = Boolean(keepable && context.door && !theirs);
  // the copies' hour is counted for an account where there is one, as the hour of written ones is, and not for its connection: a
  // member at a big school had it used up by what everybody else there watched (24 Dec 2026)
  const copies = theirs ? `account ${theirs.id}` : caller;
  const giveKept = async (judge) => {
    const tooMany = limits?.kept?.check(copies, { daily: false });
    if (tooMany) return { tooMany };
    const took = limits?.kept?.count(copies, { daily: false });
    const kept = await context.saved.give(source.notes[0], { place: source.where.place, made, narrator: reels.reader(source.narrator), chosen, judge, free, own, as: asPressed, onCheck: (cents) => { matched += cents; } });
    if (!kept) limits?.kept?.undo(took, { daily: false });   // none is kept: it is written, and counted, as anything else is
    return { kept };
  };
  const sendKept = (kept) => sendJson(res, 200, { id: kept.id, watch: `/r/${kept.id}`, title: kept.title, key: kept.key });
  // A refusal that offers the reels that are ready instead (`full`, notes.js) names them (`ready`): the things to try kept
  // for the visitor's place, which play at once whatever they may not have (Saved.offered). Offered kept or not, most were
  // refused again in the same words (bug hunt, 18 Dec 2026).
  const withReady = async (body) => {
    const ready = body?.full && context.saved ? await context.saved.offered(source.where.place) : null;
    return ready ? { ...body, ready } : body;
  };
  if (keepable) {
    const { tooMany, kept } = await giveKept(false);
    // that hour is of copies alone: a question with none kept is written, and counted, as at any other time
    if (tooMany && await context.saved.found(source.notes[0], source.where.place).catch(() => null)) { sendJson(res, 429, { error: `${HOUR_SAYS} ${tooMany}` }); return; }
    if (kept) { sendKept(kept); askedMoment(context, source, { free, kept: true })(kept.id); return; }
  }
  // None kept, a question that would be is written once however many ask it at once (Saved.lead): one being written for it
  // here, in their voice, is joined, and the visitor given a reel of their own beside it, which plays its reading as it
  // comes. As a kept one, it costs nothing, so it counts towards neither their hour nor the day's (but the kept reels' own
  // hour), and is given when either is used up. Thirty people typing a question from a post in the same half minute once
  // each paid for a reel, and used up the day's thirty (launch crowd, 18 Dec 2026).
  const joins = keepable && context.saved.joinable(source.notes[0]) ? [source.notes[0], source.where.place, reels.reader(source.narrator)] : null;
  for (let lead; joins && (lead = context.saved.leading(...joins));) {
    const leader = await lead.id;
    if (leader && ['writing', 'queued', 'recording', 'ready'].includes((await reels.status(leader))?.state)) {
      const tooMany = limits?.kept?.hit(copies, { daily: false });
      if (tooMany) { sendJson(res, 429, { error: `${HOUR_SAYS} ${tooMany}` }); return; }
      const beside = await reels.begin(WRITING_TITLE, { owned: true, from, made, language: source.language, narrator: source.narrator, notes: keptNotes(source), beside: leader, own });
      askedMoment(context, source, { free, kept: true })(beside.id);
      sendJson(res, 200, { id: beside.id, watch: `/r/${beside.id}`, title: beside.title, key: beside.key, ...helpTold(beside) });
      const job = context.during('a reel being written', writeBeside(context, beside.id, leader, joins).finally(() => context.writing.delete(job)));
      context.writing.set(job, cutBeside(context, beside.id, leader, joins));
      return;
    }
    if (context.saved.leading(...joins) === lead) break;   // that one has failed or gone since: this one is written in its place
  }
  // None: this one is to be written, and is known as being written from now, before anything more is waited for (the robot
  // check, a check of meaning), so that a press a moment after this one joins it. Turned away, or given one kept, it is not.
  const led = mine.led = joins ? context.saved.lead(...joins) : null;
  // Turned away as their allowance, the free pot or the day is used up (`full`, `signup`), but not for no credit (`paused`) nor
  // a robot check, somebody whose words have no reel kept may still be given one kept for a question that means the same: just
  // then the one reel that helps, and free. Claude Haiku is asked as for somebody let in, but at most REFUSED_CHECKS times a
  // connection a day (limits.refusedChecks): "can you tell me why the sky is blue" was told the day was over, with "why is the
  // sky blue" kept (bug hunt, 18 Dec 2026). Every check had been put behind the door, so one person could not use up the
  // judge's day (18 Dec 2026); ten a connection cannot either.
  const keptInstead = async (body) => {
    if (!keepable || !limits?.refusedChecks || body?.paused || !(body?.full || body?.signup)) return false;
    const { kept } = await giveKept(() => limits.refusedChecks.take(caller));
    if (!kept) return false;
    led?.(null);
    sendKept(kept);
    return true;
  };
  const away = async (status, body) => {
    if (await keptInstead(body)) return;
    if (!made.ours) context.owner?.lost(whyAway(status, body));
    led?.(null);
    sendJson(res, status, await withReady(body));
  };
  // the Claude API turned the service itself away a moment ago (no credit left): said at once, asking Claude nothing, with
  // the reels that are ready offered instead (notes.js), never a reel's page that can only fail (Pause, limits.mjs)
  // the same where the owner has stopped new reels (PIXELREEL_TRIES_PER_DAY=0): they were promised at midnight, when there were still none
  if (context.pause.held() || limits?.tries.off()) { await away(503, { error: PAUSED_SAYS, full: true, paused: true }); return; }
  // The front door, where it is on (door.mjs): the robot check, then the visitor's allowance (an account's, or for nobody in
  // particular the device's and the connection's), the free pot and the day's safety stop. Turned away, somebody without an
  // account is asked to make one (`signup`); an account's reels used up, or the stop reached, are said as a full day is.
  // A signed-in visitor's hour is their account's, not their connection's, so a school's shared address is no one's limit; and
  // a paying member's plan is their only number (`hourly`): with 95 of a month's 100 left, one was told "No more reels just now"
  // after five in an hour (free to paying F1, 23 Dec 2026).
  let admitted = null;
  if (context.door) {
    // it holds the most it is likely to cost, by what it is made from (websiteHold): a reel made again is written from the reel
    const asked = await context.door.admit(req, { caller, button: Boolean(button), hold: websiteHold(source.kind === 'reel' ? null : from, { careful: source.careful === true }), quiet: asPressed && await putsAway(wordsGiven(source), {}, { from }) ? asPressed.id : null });
    if (asked.refused) { await away(asked.refused.status, asked.refused.body); return; }
    admitted = asked.admitted;
  }
  const counted = admitted?.counted ?? caller;
  // and the day's count every copy shares, where there is one (claim): this copy's own reaches the others only every minute.
  // `tried` is this reel's own count, which is what is given back if it is (RateLimit.undo), never the visitor's newest
  // Somebody without an account, let in at the door, has their device's allowance, their connection's day and the free pot, and no hour of their connection's too:
  // with five an hour, a class of thirty got five reels (24 Dec 2026). The browser's button, which has no robot check, keeps it, and 0 still stops them all.
  // One that may show who to ring, let in with none left (Door.admit), is held to that hour no more than the rest of their class is.
  const hourly = !admitted?.member && !((admitted?.device || admitted?.quietBy) && limits?.tries.perHour > 0);
  let refused = limits?.tries.check(counted, { hourly });
  const tried = limits && !refused ? limits.tries.count(counted) : null;
  if (tried && !(await limits.tries.claim(tried))) {
    limits.tries.undo(tried);
    refused = dayFullSays(limits.tries.now());
  }
  if (refused) {
    context.door?.release(admitted);
    // said in one line, and `full` has the box offer the reels that are ready instead (notes.js): a full day in its own
    // words, the visitor's used-up hour (`hour`) as the limit says it
    // nobody is given any (PIXELREEL_TRIES_PER_HOUR=0): stopped, as a day's number of 0 is
    if (limits.tries.perHour <= 0) { await away(503, { error: PAUSED_SAYS, full: true, paused: true }); return; }
    // the visitor's hour is not used up, so it is the day's
    const day = !limits.tries.check(counted, { daily: false, hourly });
    // a full day says when new reels come back (`back`, dayEnds), which the page says on the visitor's own clock (refusalSays)
    await away(429, day ? { error: FULL_SAYS, full: true, back: dayEnds(limits.tries.now()) } : { error: `${HOUR_SAYS} ${refused}`, full: true, hour: true });
    return;
  }
  // Let in, past the robot check and with their hour allowing it: none kept for its words, one may be for a question that
  // means the same, which Claude Haiku is asked (alike.mjs). Given one, nothing is written, so nothing they were let in for is
  // counted; none, what checking cost is counted with the reel made instead.
  // The pictures that fit it are begun now, for its writer (hints.mjs), so that choosing them takes its time while this is
  // decided; and stopped if it is not written after all, so that nothing more is paid for them.
  const notWritten = writer.ahead?.(source);
  const moment = askedMoment(context, source, { free: admitted ? !admitted.account : free });   // and what kind of moment it is for them, before anything plays (moment.mjs)
  if (keepable) {
    const { kept } = await giveKept(true);
    if (kept) {
      notWritten?.();
      led?.(null);
      limits?.tries.undo(tried);
      context.door?.release(admitted);
      sendKept(kept);
      moment(kept.id);
      return;
    }
  }
  let begun;
  try {
    // a long picture (a phone's scroll capture of a bill) is cut into pieces a writer can read, once it has been let in (picture.mjs)
    source = await readableSource(source, { log: context.log });
    await writer.fits?.(source);   // too long to read is said here and now, while what was given is still in front of them
    begun = await reels.begin(source.kind === 'reel' ? source.title : WRITING_TITLE, {   // one made again has its name from the first, while it waits too
      as: asPressed, owned: true, own, from, made, counted: admitted ? context.door.countedOf(admitted) : null, notCounted: Boolean(admitted?.quiet), language: source.language, narrator: source.narrator, cannot: cannotOf(cannotDo(source), own) ?? wish.cannot ?? null, ...(source.kind === 'next' ? { follows: source.follows, sameMaker, notes: keptNotes(source) } : source.kind === 'notes' ? { notes: keptNotes(source) } : source.kind === 'reel' ? { again: source.again, sameMaker } : {})
    });
  } catch (err) {
    notWritten?.();
    led?.(null);
    limits?.tries.undo(tried);   // nothing has reached Claude yet
    context.door?.release(admitted);
    if (!(err instanceof TryError || err instanceof BusyError)) {
      if (asPressed) await reels.fail(asPressed.id, RESTARTED_SAYS).catch(() => {});   // half begun, nobody is writing it: the same press must not be given it
      throw err;
    }
    if (!made.ours) context.owner?.lost(err.paused ? 'full' : err instanceof BusyError ? 'busy' : 'given');
    if (err.paused) { pauseFor(context); sendJson(res, 503, await withReady({ error: err.message, full: true, paused: true })); return; }
    // too much waiting to be recorded is said as a full day is, with the reels that are ready offered instead, which still
    // play at once: a bare "try again in a few minutes" was a dead end at the busiest moment (launch crowd, 18 Dec 2026)
    if (err instanceof BusyError) { sendJson(res, 503, await withReady({ error: err.message, full: true, busy: true })); return; }
    sendJson(res, 422, { error: err.message });
    return;
  }
  // The visitor goes to the reel's own page at once, and waits there with something to
  // watch. Claude writes the scenes after this request has been answered.
  // `key` is theirs alone, to delete the reel with: the page keeps it on their device, with the list of their reels.
  led?.(begun.id);
  moment(begun.id);
  sendJson(res, 200, { id: begun.id, watch: `/r/${begun.id}`, title: begun.title, key: begun.key, ...helpTold(begun), ...(admitted ? context.door.told(admitted) : {}) }, admitted ? context.door.begun(admitted, begun.id) : {});
  // but one that shows who to ring, on no list, nor counted: `known` once that is settled
  if (admitted) context.during('a reel listed with its account', admitted.known = moment.away(begun.id).then(async (away) => {
    if (away) return context.door.unlisted(admitted, begun.id);
    return (await reels.status(begun.id)) ? context.door.listed(admitted, begun) : null;   // stopped before anybody had said what it is: "Your reel" stood on their account, and led nowhere (25 Dec 2026)
  }));
  const job = context.during('a reel being written', writeReel(context, begun.id, source, tried, matched, admitted).finally(() => context.writing.delete(job)));
  context.writing.set(job, cutOff(context, begun.id, { source, matched, joins, admitted }, tried));
}

/** Whether a note only asks on about what the reel before it told: it asks something, says nothing of whoever types it, and no rule hears anything in it. */
const onlyAsksOn = (note) => /^(?:(?:and|so|but|ok|okay|then) )*(?:who|what(?! if)|when|where|why|how|which|did|does|do|is|are|was|were|can|could|would|will|has|have)\b/i.test(note) && !/\b(?:i|i['\u2019]?m|i['\u2019]?ve|my|me|we|us|our)\b/i.test(note) && !troubleIn(note);

/**
 * Has Claude say what kind of moment it is for whoever asked for a reel of `source` (moment.mjs), begun now, as they are let in; and what
 * it gives back notes the answer of the reel it turns out to be for. A photo or a PDF has no words here: its reel's own say, once it is
 * written (Reels.write). A reel made again has the moment of the one it is made from (Reels.begin). `shows(id)`, beside it, is whether the
 * page of that reel shows who to ring.
 */
function askedMoment({ reels, saved, during }, source, { free = false, kept = false } = {}) {
  const given = wordsGiven(source, { most: Infinity }), words = reels.momentOf && source.kind !== 'reel' ? given : '';   // all of it, as somebody's own line may be at its foot
  // one of the site's own questions, word for word, is known to be no trouble of anybody's: most presses are of one, and each took two askings of Claude's day (judgeLate)
  // the reels before it say what a short note is about, and hide a cry in one: "he counts what i eat", under a reel asked for with a question, was taken for a question too, and only a line with none is asked
  // for what it may hint at (mayHint, moment.mjs). So it is asked about by itself as well, and the graver answer stands (25 Dec 2026)
  // but not a question that is about the reel before it, and says nothing of whoever types it: "how did he die", under one of Elvis, was somebody's own loss by itself (onlyAsksOn)
  const alone = words && source.kind === 'next' && given.includes('?') ? source.notes.filter((one) => typeof one === 'string' && !isLink(one)).join('\n').trim() : '', asksAlone = alone && !alone.includes('?') && personal(alone) && !onlyAsksOn(alone);
  const ask = () => Promise.all([reels.momentOf(words, { free }), ...(asksAlone ? [reels.momentOf(alone, { free }).catch(() => null)] : [])]).then(([all, its]) => (!all && isFine(its) ? null : gravest([all, its])));
  const said = !words ? Promise.resolve(null) : isOurs(words) ? Promise.resolve(ORDINARY) : kept ? saved.heardOnce(words, ask) : ask();   // one with a kept reel is pressed by many, and is somebody's own trouble or not whoever presses it
  const note = (id) => (words ? during('what kind of moment a reel is', reels.askOnce(id, 'asked', async () => { const moment = await said; if (moment) await reels.tellMoment(id, 'asked', moment); })) : null);
  // and whether it goes on no list: one made again as the reel it was made from does, and a copy as the reel it is of
  const away = async (id) => { if (await putsAway(given, {}, await reels.status(id))) return true; const asked = await said.catch(() => null), status = await reels.status(id) ?? { id }; return putsAway([], { ...reels.moment(status), ...(asked ? { asked } : {}) }, status); };   // the rules have read them, and heard nothing
  return Object.assign(note, { away });
}

/**
 * What is done with reel `id` if the service stops before it is written (server.finish): `given` is what the copy that takes over needs to
 * write it (takeOver); where none does, its visitor is told, and has their go (`tried`) back.
 */
const cutOff = ({ limits, door, reels }, id, { source, matched, joins, admitted }, tried) => ({
  id, admitted,
  get given() { return { source, matched, joins, asked: reels.moments.get(id)?.asked, admitted: admitted && { account: admitted.account, member: admitted.member, taken: admitted.taken, period: admitted.period, quiet: admitted.quiet, counted: admitted.counted } }; },
  async fail() {
    limits?.tries.undo(tried, { daily: false });
    const back = admitted && await door.giveBack(admitted, id);
    await reels.fail(id, RESTARTED_SAYS, { givenBack: Boolean(back) });
  }
});

/** The same of reel `id`, begun beside reel `leader`, or whichever it has been begun beside since (writeBeside). */
const cutBeside = ({ reels }, id, leader, joins) => ({
  id,
  get given() { return { beside: reels.beside.get(id) ?? leader, joins, asked: reels.moments.get(id)?.asked }; },
  fail: () => reels.fail(id, RESTARTED_SAYS)
});

/**
 * POST /handed-over: a reel the copy before was writing as a release stopped it (handover.mjs), written here from the start, under the same id, so
 * the page waiting on it goes on waiting, and is told nothing. It was let in, and counted, by that copy. Only a copy of this service
 * can sign for one; to anybody else there is nothing here.
 */
async function takeOver(req, res, context) {
  const { reels, writer, handover, money, saved, log } = context;
  if (context.stopping) { req.resume(); res.writeHead(503, SAFE).end(); return; }   // stopping too: asked again, the next copy answers
  const given = await handover.take(req);
  if (given?.left) {   // written, and to be read aloud or filmed (leaving.mjs); a copy of 24 December 2026 sends each by itself
    res.writeHead(200, SAFE).end();   // each has its mark, so that one not begun here yet is not lost if this copy goes too
    // its own, where the traffic is sent back to it as it asks, is let go of here first (Reels.takeBack); of any other there is nothing to let go of
    for (const id of (Array.isArray(given.left) ? given.left : [given.id]).filter(isId)) {
      if (await reels.takeBack(id).catch((err) => { log(`${id} could not be taken over: ${err.stack ?? err}`); return false; })) log(`${id}: taken over from a copy that has been replaced`);
    }
    return;
  }
  if (!given || !isId(given.id) || !writer) { res.writeHead(404, SAFE).end(); return; }
  const { id, source = null, matched = 0, admitted = null, joins = null, beside = null, asked = null } = given;   // a copy from before 25 December 2026 says nothing of `asked`
  const status = await reels.takeOn(id, { beside, asked, reader: reels.reader(source?.narrator ?? null, source?.language ?? null) });
  res.writeHead(200, SAFE).end();
  if (!status) return;   // deleted since, or in hand here already: the asking copy did not hear the first answer
  log(`try: ${id} taken over from the copy that is stopping${beside ? '' : ', and written from the start'}`);
  if (beside) {
    const job = context.during('a reel being written', writeBeside(context, id, beside, joins).finally(() => context.writing.delete(job)));
    context.writing.set(job, cutBeside(context, id, beside, joins));
    return;
  }
  if (admitted?.quiet) reels.uncounted.add(id);
  if (joins && saved && !saved.leading(...joins)) saved.lead(...joins)(id);   // whoever asks the same now is given it too
  if (admitted && money) {
    // what it may cost is held again here, as the other copy lets its own go; written all the same if it cannot be, as it was let in
    const held = await money.hold(websiteHold(source.kind === 'reel' ? null : status.from ?? null, { careful: source.careful === true }), { free: !admitted.account }).catch(() => null);
    if (held?.ticket) money.bind(held.ticket, id);
  }
  const job = context.during('a reel being written', writeReel(context, id, source, null, matched, admitted).finally(() => context.writing.delete(job)));
  context.writing.set(job, cutOff(context, id, { source, matched, joins, admitted }, null));
}

/**
 * POST /hear: a few seconds of something said aloud (mono 16-bit samples at 16,000 a second,
 * as site/js/hearing.js records them), written down: { text }; with nothing in it, the model
 * is made ready to hear, for a page that will record (204). For browsers whose own speech
 * recognition does not work (Brave, Firefox): the box on a reel's page, and Message in a
 * Bottle's Speak on any site it is on (`welcome` says which sites those are). Only where the
 * service was given a Hearing, and each caller only so often.
 */
async function handleHear(req, res, { hearing, limits, trustProxy, baseUrl, during, log }, welcome) {
  if (!hearing) { sendJson(res, 404, { error: 'Nothing here hears.' }); return; }
  const origin = req.headers.origin, own = origin === new URL(baseUrl).origin;
  // a page of one of Message in a Bottle's sites may ask from its own address
  const cors = !own && origin && (await welcome(origin)) ? { 'access-control-allow-origin': origin, vary: 'origin' } : null;
  if (req.method === 'OPTIONS' && cors) {
    res.writeHead(204, { ...SAFE, ...cors, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '600' }).end();
    return;
  }
  for (const [name, value] of Object.entries(cors ?? {})) res.setHeader(name, value);
  if (req.method !== 'POST') { res.setHeader('allow', 'POST'); sendJson(res, 405, { error: 'Ask with POST.' }); return; }
  const sameSite = own && (!req.headers['sec-fetch-site'] || req.headers['sec-fetch-site'] === 'same-origin');
  if (!sameSite && !cors) { sendJson(res, 403, { error: 'Ask from the Pixel Reel website.' }); return; }
  if (Number(req.headers['content-length']) > HEAR_MAX_BYTES) { res.setHeader('connection', 'close'); sendJson(res, 413, { error: 'Too long.' }); return; }
  const pcm = await readBytes(req, HEAR_MAX_BYTES);
  if (!pcm) { res.setHeader('connection', 'close'); sendJson(res, 413, { error: 'Too long.' }); return; }
  if (pcm.length % 2) { sendJson(res, 400, { error: 'Not sound.' }); return; }
  const caller = callerOf(req, trustProxy);
  if (limits?.hearing?.hit(caller)) { sendJson(res, 429, { error: 'busy' }); return; }
  if (!pcm.length) { during('the box getting ready to hear', hearing.warm?.()); res.writeHead(204, SAFE).end(); return; }
  try {
    sendJson(res, 200, { text: await hearing.hear(pcm) });
  } catch (err) {
    if (!(err instanceof HearError)) throw err;
    if (err.message !== 'busy') log(`hear: ${err.message}`);
    sendJson(res, 503, { error: 'busy' });
  }
}

/**
 * A reel as it was written: before its recording timed its pictures (paceReel in
 * service/pacing.mjs: the timings are the recording's, not the reel's), and without the
 * pictures the service handed it (Reels.pictured): its stages name them, and whoever writes
 * it again names them too, and draws none.
 */
const unpaced = ({ drawings: _handed, ...reel }) => ({
  ...reel,
  scenes: reel.scenes.map((scene) => (scene.picture ? { ...scene, picture: unpacedPicture(scene.picture) } : scene))
});

/**
 * DELETE /r/<id>: whoever made a reel on the website deletes it, with its recordings and
 * video, at once. They say who they are with the key they were given when it was begun
 * (x-reel-key), which nobody else has: having a reel's link is enough to watch it, never to
 * delete it. Only the website's own page may ask.
 */
async function handleForget(req, res, id, { reels, door, writing, baseUrl, log }) {
  if (req.headers.origin !== new URL(baseUrl).origin) { sendJson(res, 403, { error: 'Ask from the Pixel Reel website.' }); return; }
  if (!(await reels.status(id))) { sendJson(res, 404, { error: 'That reel has gone already.' }); return; }
  if (!(await reels.owns(id, req.headers['x-reel-key']))) { sendJson(res, 403, { error: 'Only whoever made a reel can delete it.' }); return; }
  // stopped before it was written (Stop, on its page): it is given back (Door.stopped), once, whatever its writer still says of it. Any press
  // marks it, so that its writer leaves that to them, and the one press that deletes it gives it back: of two at once the first had marked it,
  // the second deleted it, each left it to the other, and nobody was given it back (24 Dec 2026)
  const status = await reels.status(id), admitted = [...writing.values()].find((one) => one.id === id)?.admitted;
  // written a moment ago, with not a line of it read yet, it is as good as not: its page asks every second or two, and has Stop on it until it hears (25 Dec 2026)
  const unread = ['writing', 'queued'].includes(status?.state) || (status?.state === 'recording' && !status.recorded);
  const stopped = unread && (!admitted?.back || admitted.stopping) ? status.counted : null;
  if (stopped && admitted) Object.assign(admitted, { taken: null, connection: null, back: true, stopping: true });
  const counted = (await reels.remove(id)) ? stopped : null;
  log(`${id}: deleted by whoever made it${counted ? ', before it was written' : ''}`);
  const { headers = {}, told = {} } = (await door?.stopped(req, id, counted, { notCounted: reels.isUncounted(status) || Boolean(status?.givenBack) })) ?? {};
  door?.over(id);
  sendJson(res, 200, { deleted: true, ...told }, headers);
}

/** The most a line sent to be changed may weigh, with the line it was: far more than a scene has room to say, in any alphabet. */
const LINE_MAX_BYTES = 16 * 1024;

/** What reel `id`'s printed sheet says of its facts and who to ring (paperOf), or null, also for one deleted on another device as a line of it was changed: never by what was typed, even for whoever typed it. */
function onPaper(reels, id, status) {
  if (!status) return null;
  const made = reelsMoment(reels.moment(status).made);
  return paperOf(status, reels.draftOf(id), { made, quietly: Boolean(made) && wasGiven(status) && KINDS.includes(made) && !goesAway(made, true) });
}

/**
 * One line of a reel changed by whoever made it (Reels.change): `{ scene, say, was }`, scenes from 1, with the reel's key. Answers with the
 * reel and its recordings as play.json gives them, or { error } in words for the page. Its words are read for harm and it is read aloud
 * again, both paid for, so what it may cost is held against the day's safety stop where there is one (money.mjs).
 */
async function handleLine(req, res, id, { reels, baseUrl, limits, money, trustProxy, log }) {
  if (req.headers.origin !== new URL(baseUrl).origin) { req.resume(); sendJson(res, 403, { error: 'Ask from the Pixel Reel website.' }); return; }
  const text = await readBody(req, LINE_MAX_BYTES);
  if (text === null) { sendJson(res, 413, { error: 'That is too much for one line. Make it shorter.' }); return; }
  let asked = null;
  try { asked = JSON.parse(text); } catch { /* not an answer from the page */ }
  if (!asked || typeof asked.say !== 'string' || !Number.isInteger(asked.scene)) { sendJson(res, 400, { error: 'That did not come through. Try again.' }); return; }
  if (!(await reels.status(id))) { sendJson(res, 404, { error: 'This reel has gone.' }); return; }
  if (!(await reels.owns(id, req.headers['x-reel-key']))) { sendJson(res, 403, { error: 'Only whoever made a reel can change it.' }); return; }
  const refused = limits?.lines?.hit(callerOf(req, trustProxy));
  if (refused) { sendJson(res, 429, { error: `No more changes for now. ${refused}` }); return; }
  const held = money ? await money.hold(voiceHold([{ say: asked.say }])) : null;
  if (held?.refused) { sendJson(res, 503, { error: NOT_NOW }); return; }
  try {
    const { clips, ...now } = await reels.change(id, asked);
    sendJson(res, 200, { ...now, clips: clips.map(clipsOf(baseUrl, id)), paper: onPaper(reels, id, await reels.status(id)) });   // the sheet they print next says that nobody has checked their words
  } catch (err) {
    if (!(err instanceof LineError)) throw err;
    log(`${id}: scene ${asked.scene} was not changed: ${err.kind ?? err.message}`);
    sendJson(res, err.status, { error: err.message, ...(err.kind ? { kind: err.kind } : {}) });
  } finally {
    if (held) money.end(held.ticket);
  }
}

/** What a reel's page says became of a line with no recording to play (src/narrator.js), as the log has it: `how` it went. */
const UNHEARD = { found: 'had no recording to play until it was asked for again', unsaid: 'went unsaid, with its words on the screen: its recording could not be had', device: 'was read in the device\'s own voice' };

/**
 * POST /r/<id>/unheard: the page playing a reel had no recording of one of its lines to play. One line of the log, `unheard: <id> scene 5 of 6 ...`,
 * so that whoever runs the service hears of it before somebody watching has to say so (23 December 2026). The reel's id, the
 * scene's number and how it went, never a word of it, nor who was watching. A chat's page says it from an origin of its own, so any may, a
 * few times an hour each; nothing is answered.
 */
async function handleUnheard(req, res, id, { reels, limits, trustProxy, log }) {
  const text = await readBody(req, 200);
  let said = null;
  try { said = JSON.parse(text); } catch { /* not from a page of ours */ }
  if (Object.hasOwn(UNHEARD, said?.how ?? '') && Number.isInteger(said.scene) && said.scene > 0 && !limits?.unheard?.hit(callerOf(req, trustProxy))) {
    const scenes = (await reels.status(id))?.scenes;
    if (scenes >= said.scene) log(`unheard: ${id} scene ${said.scene} of ${scenes} ${UNHEARD[said.how]}`);
  }
  res.writeHead(204, SAFE).end();
}

/**
 * POST /r/<id>/video, or /r/<id>/upright (`kind`): the reel's page asks for its MP4, or the one for a phone held upright, to share as a file (site/js/video.js). Every reel's is made once
 * its voice is and nobody waits for anything else: asked for, it goes before every one that nobody has (requestVideo). For a
 * reel made before that, or one whose video could not be made, it is made once, and counted against the caller as a video
 * asked for through Claude is. Only the website's own page may ask. With ?ahead nobody waits for it yet: a phone's page asks as its reel begins, for it
 * to be there at the end, and it is made after everything somebody is waiting for.
 * Answers { videoState }, or { video } if it is made (or { uprightState } and { upright }).
 */
async function handleVideo(req, res, id, kind, { reels, baseUrl, limits, trustProxy }) {
  if (req.headers.origin !== new URL(baseUrl).origin) { sendJson(res, 403, { error: 'Ask from the Pixel Reel website.' }); return; }
  const before = await reels.status(id);
  if (!before) { sendJson(res, 404, { error: 'That reel has gone.' }); return; }
  if (before.state !== 'ready') { sendJson(res, 409, { error: 'The reel is not made yet.' }); return; }
  if (['none', 'failed', undefined].includes(before[kind])) {
    const refused = limits?.videos.hit(callerOf(req, trustProxy));
    if (refused) { sendJson(res, 429, { error: `No more videos for now. ${refused}` }); return; }
  }
  const status = await reels.requestVideo(id, kind, { waiting: !new URL(req.url, baseUrl).searchParams.has('ahead') });
  sendJson(res, 200, status[kind] === 'ready' ? { [kind]: filmAt(baseUrl, status, kind) } : { [`${kind}State`]: status[kind] });
}

/** What a reel is called on its page until Claude has given it a title. */
export { WRITING_TITLE };

/** Pauses Make it right here (Pause, limits.mjs), saying so to its owner, and in the log once a pause, not for every reel turned away in it. */
function pauseFor({ pause, log, owner = null }) {
  if (!pause.hold()) return;
  owner?.stopped();
  log(`try: no new reels for ${Math.round(pause.ms / 60000)} minutes: the Claude API turned the service itself away; the box says so and offers the reels that are ready`);
}

/**
 * Has the writer make a reel of `question` to be kept ready (Saved.build): written as a
 * visitor's is, from the one note, with the most drawing there is. The reel's id once it is
 * written, or has failed to be; null if too much is waiting. It is nobody's: it has no key, is
 * on nobody's list, and waits its turn behind every visitor's reel.
 */
async function makeKept(context, question) {
  let begun;
  try {
    begun = await context.reels.begin(WRITING_TITLE, { notes: [question], quiet: true, made: { way: 'examples' } });
  } catch (err) {
    if (!(err instanceof BusyError)) throw err;
    return null;
  }
  await writeReel({ ...context, limits: null, saved: null }, begun.id, { kind: 'notes', notes: [question], language: null, narrator: null }, null);
  return begun.id;
}

/** Who the service's own better reels are counted as among the visitors (makeBetter): one more of them, held to a visitor's hour. */
const KEEPER = 'the saved reels';

/**
 * Has the writer make a reel of `question` to take the place of a saved one that is weak (Saved.improve): as makeKept()
 * does, but asked from `place`, read by `narrator`, and one of the day's reels, as it is paid for like a visitor's
 * (`allow` is asked last, and counts it). { id, fit, reach }, `fit` if its writer says it may be shared, as a visitor's must be
 * (Saved.later), and `reach` how far, as it says. Null if none can be made now: the day's are all made, too much is waiting, or no reel can be made at all.
 */
async function makeBetter(context, question, { place, narrator, allow }) {
  const { reels, limits, pause, money } = context;
  if (pause.held() || limits?.tries.check(KEEPER) || !(await allow()) || limits?.tries.check(KEEPER)) return null;
  const tried = limits?.tries.count(KEEPER) ?? null;
  if (tried && !(await limits.tries.claim(tried))) { limits.tries.undo(tried); return null; }
  // held against the day's safety stop, where the front door is on (money.mjs): past it, none is made today
  const held = money ? await money.hold(HOLD.question) : null;
  if (held?.refused) { limits?.tries.undo(tried); return null; }
  let begun;
  try {
    begun = await reels.begin(WRITING_TITLE, { notes: [question], quiet: true, made: { way: 'saved', place }, narrator });
  } catch (err) {
    limits?.tries.undo(tried);
    if (held) money.end(held.ticket);
    if (!(err instanceof BusyError)) throw err;
    return null;
  }
  if (held) money.bind(held.ticket, begun.id);
  let fit = false, reach = null;
  const saved = { later: (_question, _id, said) => { fit = said.general; reach = said.reach; } };   // whether it may be shared is all that is wanted: Saved.improve keeps it
  await writeReel({ ...context, saved }, begun.id, { kind: 'notes', notes: [question], language: null, narrator, where: { place, zone: null } }, tried);
  return { id: begun.id, fit, reach };
}

/** The print of the reel maker a service with `writer` and `reels` has (printOf in saved.mjs): what its writer, drawer, critic, swapper, matcher, picker and fact check each say decides their work. */
export const makerPrint = (writer, reels) => printOf(writer?.made ?? null, reels.drawer?.made ?? null, reels.critic?.made ?? null, reels.matcher?.made ?? null, ...(reels.picker ? [reels.picker.made] : []), ...(reels.facts ? [reels.facts.made] : []), ...(reels.swapper ? [reels.swapper.made] : []));

/**
 * The things to try under the box on the home page (TRY_ONE and TRY_MORE), and those not offered there (TRY_KEPT), kept ready for a
 * service with `reels` and `writer`, under the print of its reel maker (Saved, saved.mjs). With
 * `make` they can be made, by `writer` with the most drawing there is: only
 * `npm run ready -- make` asks for that, on a Claude Code login (scripts/ready.mjs). The service
 * itself never does (createService), as each would be paid for with the website's Claude key.
 * `options` go to Saved as they are.
 */
export function keptReady({ reels, writer, log = () => {}, make = false, ...options }) {
  const made = make ? { make: (question) => makeKept({ reels, writer, log, limits: null, saved: null, pause: new Pause() }, question) } : {};
  return new Saved({ reels, examples: [...TRY_ONE, ...TRY_MORE, ...TRY_KEPT], print: makerPrint(writer, reels), log, ...options, ...made });
}

/**
 * What was wrong with a reel Claude wrote, for the log: which fields failed which checks, each
 * cut to its first clause and the first few in full. Anything quoted (an id, a thing's name, a
 * value Claude chose, perhaps from the visitor's words) is left out, and so are drawings' names.
 */
export function problemsInShort(problems, most = 6) {
  const short = problems.slice(0, most).map((problem) => {
    const named = String(problem).replace(/"[^"]*"/g, '"…"').replace(/\bdrawings\.[^\s:.]+/g, 'drawings.…').split('; ')[0];
    return named.length > 100 ? `${named.slice(0, 99)}…` : named;
  });
  return short.join(' | ') + (problems.length > most ? ` | and ${problems.length - most} more` : '');
}

/**
 * Has the writer write the scenes of reel `id` from what the visitor gave, and starts
 * recording them, any pictures nobody has drawn while it is (Reels.pictured); or gives up on
 * the reel, saying why in words for whoever is waiting on its page. `tried` is what the day's
 * limit counted for it (RateLimit.count), given back where it fails through no doing of its
 * visitor's. `matched` is what checking for a reel kept for a question that meant the same
 * cost, in cents, for the day book. A reel in a language only guessed from the visitor's browser (`source.guessed`), which finds
 * Claude away, is written in English by the other writer instead. Never throws.
 */
async function writeReel(context, id, source, tried, matched = 0, admitted = null) {
  const { reels, writer, limits, log, saved = null, door = null, money = null } = context;
  door?.under(admitted, id);
  // a reel made again keeps the name the service gave it (againTitle), whatever Claude calls it
  const named = source.kind === 'reel' ? (reel) => ({ ...reel, title: source.title }) : (reel) => reel;
  const onProgress = (so) => reels.note(id, source.kind === 'reel' ? { ...so, title: source.title } : so);   // for the reel's page to show while it waits
  // the web searches it made, for the day book, and whether it is about the day it was made: one that looked up the latest,
  // or could not because the day's searches were used up, is never kept for the next to ask, whatever Claude says of it
  let searches = 0, dated = false, chosen = null;   // `chosen`: whether Claude chose the pictures its writer was told of (hints.mjs)
  // what a search cost is counted once: Claude's at a cent each, as its reply's cost leaves them out; those looked up here are in the cost told already (`billed`)
  const onSearch = (searched) => { searches += searched.searches; dated ||= searched.searches > 0 || searched.spent; if (!searched.billed) money?.spend(searched.searches * SEARCH_CENTS, { reel: id }); };
  // whoever reads it, the usual narrator unless another was chosen (Reels.reader): Claude is told who, so the narrator never says they are someone else
  const reader = (reels.voiceRests !== true && reels.reader?.(source.narrator ?? null, source.language ?? null)) || 'peter';   // Peter, while nobody else is asked (once they are again, whoever may read: told of Imogen a writer never says Peter, but told of him it may have her say she is he)
  const told = { ...source, narrator: reader === 'peter' ? null : reader };
  // a Word document's words are to hand; a PDF's once they are read for whoever writes it
  const heardIn = (words, how) => context.during('what a document says of whoever sent it', reels.hearPaper(id, words, { ...how, free: Boolean(admitted && !admitted.account) })), paper = source.file?.text ?? (source.word ? source.text : null);
  if (paper) heardIn(paper);
  // the words of what was given, for what a letter somebody was sent says beside each scene (Reels.letter): a PDF's once it is read, and what was typed only where
  // it is something pasted in, with no paper beside it: what somebody asks of their letter is not what it says
  const letter = [paper ?? (source.kind === 'text' ? source.text : null), ...(source.file || source.word ? [] : (source.notes ?? []).filter((note) => !fewWords(note)))].filter(Boolean);
  try {
    // written, and put right once if it must be; where another writer writes first, Claude writes what it gives up (writer.mjs)
    const written = await writeChecked(writer, told, {
      named, onProgress, onSearch, onCost: (cents) => money?.spend(cents, { reel: id }),   // what writing it cost, for the front door's money (money.mjs)
      check: (reel, by, given) => reels.write(id, reel, { letter: given?.sent ? letter.join('\n\n') : null, language: source.language, narrator: source.narrator, searches, matched, writer: by, asked: askedWith(source), place: source.where?.place, given, chosen, careful: (topic) => carefulOf(given?.own ? { ...source, own: true } : source, { by, topic }) }),
      onChosen: (so) => { chosen = so; },
      onPaper: (words) => { letter.push(words); return heardIn(words, { unread: true }); },
      onPicked: (names) => reels.pick(id, names),   // its page shows the first of them until there is a scene to draw
      onThin: (lacks) => log(`try: ${id} sent back to go deeper: ${problemsInShort(lacks, 1)}`),
      onPadded: (padded) => log(`try: ${id} sent back for time it wastes, or a day it tells wrong: ${problemsInShort(padded)}`),
      onAgain: (problems) => log(`try: ${id} written again: ${problemsInShort(problems)}`),   // which checks the writer keeps failing, so what it is told can be mended
      onHandOver: ({ model, why, to }) => {
        log(`try: ${id} handed from ${model} to ${to}: ${why}`);
        reels.unnote?.(id);   // what its page showed of the first writer's scenes is gone: the next starts again
      }
    });
    // what was typed may be ordinary, and the reel be about somebody being hurt: then it comes off its account's list too, and so off every device
    // that has it from there, and is not counted. Its own page takes it off the device it is open on, and one that was shut never heard (24 Dec 2026)
    if (written && admitted) {
      const known = Promise.resolve(admitted.known).catch(() => {}).then(() => reels.judgedOnce(id)).then(async (moment) => (await putsAway(wordsGiven(source), moment, written) ? door.unlisted(admitted, id) : null));
      context.during('a reel taken off its account\'s list', known);
      door?.written(admitted, { id, ...source.where, counted: !source.uncounted, known: known.catch(() => {}) });
    }
    // one typed question that is nobody's own, by the rule and by Claude's word: its reel is kept for the next to ask it (saved.mjs)
    if (written && oneQuestion(source)) saved?.later(source.notes[0], id, { general: written.general === true && !dated && !tellsOfThem(reels.moment?.(written)?.asked), reach: written.reach ?? null, place: source.where?.place ?? null });
    else saved?.unlead?.(id);   // deleted while it was written: anybody who asks it now has it written for them (Saved.lead)
  } catch (err) {
    if (err?.away && source.guessed) {
      log(`try: ${id} is written in English, as Claude is away and nobody chose ${source.language}`);
      return writeReel(context, id, { ...source, language: null, guessed: undefined }, tried, matched, admitted);
    }
    if (reels.handed?.has(id)) return;   // another copy is writing it now
    saved?.unlead?.(id);
    if (err instanceof TryError && err.free) limits?.tries.undo(tried);   // what never reached Claude is not one of the visitor's goes
    // Claude wrote it wrongly twice, or could not answer a question about now as today's web searches were used up (time hunt F3,
    // 18 Dec 2026): that was not the visitor's doing, so their hour is given back. The day keeps it, as the calls were paid for,
    // so the day's limit still caps what this can cost (bug hunt F3, 12 Dec 2026).
    const ours = err instanceof ReelError || (err instanceof TryError && err.ours);
    if (ours) limits?.tries.undo(tried, { daily: false });
    if (err instanceof ReelError) log(`try: ${id} written wrongly twice: ${problemsInShort(err.problems)}`);
    if (err instanceof TryError && err.ours) log(`try: ${id} could not be written with today's web searches used up, so it is given back`);
    // and either way, it is not one of their allowance's reels (door.mjs): what it cost stays counted in the day's money. Nor is a link
    // whose page would not open, or had nothing in it: a stranger's one free reel went on one, and they were asked to sign in (23 Dec 2026).
    // Their hour keeps that, so that nobody can have links tried all day.
    // So is one lost to a fault of the service's own (the store failing as it was kept, say), whose hour is kept too.
    // And only so many of those a day (Door.mayGoBack).
    // One Claude would not write is given back too, once a day to a visitor (Door.refused): it was somebody's one free reel, and their page never said it had gone (29 Dec 2026).
    const paidFor = err instanceof ReelError || (err instanceof TryError && !err.free && (err.ours || err.unread || err.blank)), full = Boolean(paidFor && door && admitted && !door.mayGoBack(admitted));
    const wont = err instanceof TryError && err.wont && !(err.free || err.unread || err.ours || err.blank) ? door?.refused(admitted, id) ?? null : null;
    const theirs = full || (err instanceof TryError && !(err.free || err.unread || err.ours || err.blank || wont === 'back')), givenBack = !theirs && await door?.giveBack(admitted, id);
    const known = err instanceof TryError || err instanceof ReelError;
    if (!known) log(`try: ${id} could not be written: ${err.stack ?? err}`);
    const why = err instanceof TryError ? err.message : err instanceof ReelError ? 'Claude could not write that reel. Try again, or try other words.' : 'Something went wrong. Try again in a while.';
    const paused = err instanceof TryError && err.paused;
    if (paused) pauseFor(context);
    else if (err?.away) context.owner?.stopped({ some: true });
    // `unread`: asked again, the link would do no better, as its page would not open, or its writer would make nothing of it. One turned away for anything of ours stays in the box
    // its page offers the reels that are ready, not the box again, when no reel can be made just now (watch.js)
    // a link that would not open, and a paper or a picture nobody could: no fault of ours, nor of whoever writes. One that may open later (`again`) may be the page reader itself, down for everybody
    const given = err instanceof TryError && !err.ours && !err.wont && Boolean((err.unread && !err.again) || (err.final && !err.away) || [BROKEN_PDF_SAYS, LONG_PDF_SAYS].includes(err.message));
    await reels.fail(id, why, { paused, given, wont, givenBack: Boolean(admitted && givenBack), unread: err instanceof TryError && !(err.ours || err.again) && Boolean(err.unread || err.wont), plain: !(err instanceof TryError && err.wont) }).catch((failure) => log(`try: ${id} could not be marked as failed: ${failure.stack ?? failure}`));
  }
}

/**
 * Gives reel `id`, begun beside reel `leader` being written for the same typed question (`joins`: the question, the place and
 * the reader, Saved.lead), that one's scenes and reading once they are written (Saved.besides). Where leader is never
 * written, it joins another written for the question since, or fails as leader did, or with BESIDE_SAYS where leader was
 * deleted: it was let in without the robot check or the visitor's allowance, as it cost nothing, so it is not written
 * itself, and a press of Make it again goes through them. Never throws.
 */
async function writeBeside({ reels, saved, log }, id, leader, joins) {
  try {
    for (;;) {
      const how = await saved.besides(id, leader);
      if (how === 'written' || how === 'gone') return;
      const lead = saved.leading(...joins), next = lead ? await lead.id : null;
      if (next && next !== leader && ['writing', 'queued', 'recording', 'ready'].includes((await reels.status(next))?.state)) {
        reels.beside.set(id, next);
        leader = next;
        continue;
      }
      await reels.fail(id, how.failed ?? BESIDE_SAYS, { paused: how.paused === true, plain: how.failed ? how.plain === true : true });
      return;
    }
  } catch (err) {
    log(`try: ${id} could not be given the reel it was begun beside: ${err.stack ?? err}`);
    await reels.fail(id, BESIDE_SAYS).catch(() => {});
  }
}

/** What the page of a reel begun beside another says where that one was deleted before it was written (writeBeside). */
const BESIDE_SAYS = 'That reel could not be made. Make it again.';

/**
 * The languages a reel can be asked for in, as the choices of the make-one box: English and
 * each of `languages` (those besides English that Peter can read here), each called what the
 * people who speak it call it. Nothing at all where English is the only one.
 */
export const languageChoices = (languages = []) => (languages.length ? ['english', ...languages].map((language) =>
  `<label><input type="radio" name="language" value="${language}"${language === 'english' ? ' checked' : ''}><span lang="${LANG_CODES[language] ?? 'en'}">${escapeHtml(OWN_NAMES[language] ?? languageName(language))}</span></label>`).join('\n          ') : '');

/** Who reads the reel of `status`, as its page says it, where that is not Peter, or null: nobody is promised of one that waits while only he can (Reels.voiceRests). */
const whoSaid = (reels, { narrator, state }) => (narrator && !(reels.voiceRests === true && ['writing', 'queued'].includes(state)) ? languageName(narrator) : null);

/** One of the site's own pages as HTML, for the service as it is set up, with any `values` and facts (`own`) of this one asking. "watch/<reel>" is the page of one of the site's own reels. */
const pageHtml = (name, { baseUrl, listed, writer, hearing, reels, counting, door }, values = {}, own = {}) => (name.startsWith('watch/') && [...LASTING, ...LETTERS].includes(name.slice(6))
  ? lastingPage(name.slice(6), baseUrl, { listed, here: Boolean(writer), mic: Boolean(hearing), counting, door: door?.page ?? null, ...values })
  : name.startsWith('watch/') ? watchPage(name.slice(6), baseUrl, { listed, here: Boolean(writer), mic: Boolean(hearing), counting, door: door?.page ?? null })
  // mic: whether the service hears, for the box on the home page in a browser that cannot (Brave, Firefox)
  : sitePage(name, baseUrl, { listed, counting, door: door?.page ?? null, other: writer?.made?.other?.model ?? null, looks: Boolean(writer?.looksUp), narrators: reels.narrators ?? [], usual: reels.usual ?? 'peter', rests: reels.voiceEmpty === true, tongues: reels.languages ?? [], values: { here: writer ? 'on' : 'off', mic: hearing ? 'on' : 'off', languages: languageChoices(reels.languages ?? []), ...values }, ...own }));

/** How long the wall waits to be told how long each reel on it is, in ms, where this copy has never read it (Saved.lengths). Told later, it says so to the next. The front page waits for nothing. */
const LENGTHS_MS = 1000;
async function lengthsSoon({ saved }, most) {
  let late;
  try { return await Promise.race([saved?.lengths(), new Promise((go) => { late = setTimeout(go, most, null); })]) ?? null; } catch { return null; } finally { clearTimeout(late); }
}

/**
 * One of the site's own pages, which loads only the site's own files. Each is put together
 * once and kept, compressed (unless `fresh`, when it is made again each time, for working on
 * the site), and a browser that already has it is told so. A browser checks with the service
 * every time, as it does for the site's scripts and styles (service/static.mjs), so a page is
 * never one version and its scripts another.
 */
function sendSitePage(req, res, status, name, context, extra = {}, { cartoon = null, lasts = null } = {}) {
  const { baseUrl, fresh, pages, counting, door } = context;
  // Every browser takes a page squeezed; a script trying addresses often does not, and was sent all 75 KB of a page nobody reads: it is told in a few words
  if (status === 404 && !/\b(?:br|gzip)\b/.test(String(req.headers['accept-encoding'] ?? ''))) {
    const gone = name === 'reel-gone';
    sendPage(res, 404, notice(gone ? 'No reel here' : 'There is no page here', `The address may not be quite right, or ${gone ? 'the reel' : 'the page'} may have gone. Everything starts at ${baseUrl}`), { ...extra, vary: 'accept-encoding' });
    return;
  }
  // a link to one of the picture bank's cartoons says it, and shows it, wherever it is sent (daft.mjs); there are millions, so none is kept
  const own = cartoon ? { title: sentenceOf(cartoon), description: 'Somebody made this in the picture bank. Press any line to change it.', image: `${baseUrl}/bank/cartoon/${addressOf(cartoon)}.png`, imagealt: sentenceOf(cartoon), link: `${baseUrl}/bank?cartoon=${addressOf(cartoon)}` } : {};
  // the wall says how long each of its reels is, so it is made again where one of them has changed
  // and it has a question for the day (today.mjs), so it is made again each midnight too
  // and those that say who reads are made again as only Peter can, and as the rest can once more (Reels.voiceEmpty)
  const day = name === 'examples' || name === 'home' ? dayIn() : '', said = (lasts ? JSON.stringify([...lasts]) : '') + day + (context.reels.voiceEmpty === true ? ' only Peter' : '');
  let page = fresh || cartoon ? null : pages.get(name);
  if (!page || (page.said ?? '') !== said) {
    const html = pageHtml(name, context, cartoon ? { cartoon } : lasts || day ? { lasts, ...(day ? { today: todayHtml({ day, lasts, alone: name === 'home' }), besides: name === 'home' ? [askedOn(day), ideaOn(day)] : threeOf(day), ...(name === 'home' ? { guess: firstGuessHtml({ day, lasts }), idea: ideaHtml({ day }) } : {}) } : {}) } : {}, own);
    page = cartoon ? squeezedNow(req, html) : squeezed(html);
    page.tag = tagOf(page.bytes);
    page.said = said;
    if (!fresh && !cartoon) pages.set(name, page);
  }
  const keep = status !== 200 ? 'no-store' : 'no-cache', only = name === 'owner' ? { 'cache-control': 'private, no-store' } : {};   // the owner's own, kept on no device
  // a signed-in visitor's cookie is renewed by the visit (Door.renewal), kept by nobody but their browser
  const headers = { ...SAFE, ...extra, 'content-type': 'text/html; charset=utf-8', 'cache-control': keep, 'content-security-policy': sitePolicy(counting, door?.page ?? null), etag: page.tag, ...(door?.renewal(req) ?? {}), ...only };
  if (status === 200 && req.headers['if-none-match'] === page.tag) { res.writeHead(304, headers).end(); return; }
  sendSqueezed(req, res, status, page, headers);
}

/**
 * What a player needs to play one of the site's own reels, as play.json gives it for a made
 * reel: the player inside a chat asks for it when Claude has looked one up (get_reel), from
 * the chat's frame, so any origin may read it.
 */
function sendExamplePlay(req, res, name, { baseUrl, door }) {
  // the copy that says what it costs, where there is a till, as the reel's own page plays (tillFile): the same words everywhere
  const at = (file) => (door?.till ? tillFile(`/reels/${name}/${file}`) : `/reels/${name}/${file}`);
  const read = (file) => JSON.parse(readFileSync(new URL(`..${at(file)}`, import.meta.url), 'utf8'));
  const reel = read('reel.json'), clips = (read('audio/manifest.json').clips ?? []).map((c) => ({ text: c.text, file: `${baseUrl}${at(`audio/${c.file}`)}`, seconds: c.seconds }));
  const play = { state: 'ready', title: reel.title, watch: `${baseUrl}/watch/${name}`, reel, clips };
  sendTagged(req, res, squeezedNow(req, JSON.stringify(play)), { ...SAFE, ...UNLISTED, 'content-type': 'application/json', 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' });
}

/** One of the site's own reels in another website's frame (/watch/<name>/embed), as a made one is: the press page gives a writer its lines. */
function sendExampleEmbed(req, res, name, { baseUrl }, { title } = JSON.parse(readFileSync(new URL(`../reels/${name}/reel.json`, import.meta.url), 'utf8'))) {
  const page = embedPage(baseUrl, { id: name, title, ours: true, at: `/watch/${name}` });
  sendSqueezed(req, res, 200, squeezedNow(req, page), { ...SAFE, ...UNLISTED, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'content-security-policy': EMBED_POLICY });
}

/** Everything the press page gives away, in one file (press.mjs): put together from the page as it is served, once, and kept with the pages. */
function sendPressPack(req, res, context) {
  const { fresh, baseUrl } = context;
  if (fresh || !context.pressPack) context.pressPack = pressPack(pageHtml('press', context), baseUrl);
  sendBytes(req, res, context.pressPack, { ...SAFE, ...UNLISTED, 'content-type': 'application/zip', 'content-disposition': 'attachment; filename="pixel-reel-press-pack.zip"', 'cache-control': fresh ? 'no-cache' : 'public, max-age=3600' });
}

/**
 * The picture a message shows for the page of one of the site's own reels
 * (/watch/<name>/card.png): drawn once, the way a made reel's is, and the site's own card if
 * it cannot be.
 */
/** What stands on the picture of a link to one of the site's own reels (`things`, drawCard), where nothing in it says what it is about: somebody in a red shirt was the offside rule. */
const WATCH_THINGS = { 'offside-rule': ['football'], 'time-slows-down': ['stopwatch', 'twin-ship'] };

async function sendWatchCard(req, res, name, { reels, cards, fresh, log, door }, { given = null, ...how } = {}) {
  if (fresh || !cards.has(name)) {
    try {
      const [raw, manifest] = given ?? ['reel.json', 'audio/manifest.json'].map((file) => JSON.parse(readFileSync(new URL(`..${door?.till ? tillFile(`/reels/${name}/${file}`) : `/reels/${name}/${file}`}`, import.meta.url), 'utf8')));   // the copy its page plays, or its picture says how long another one is
      cards.set(name, Buffer.from(await reels.picture(raw, { seconds: manifest ? lengthOf(raw, manifest) : null, bank: reels.bank?.committed, ...how })));
    } catch (err) {
      log(`${name}: its picture could not be drawn: ${err.stack ?? err}`);
      cards.set(name, null);
    }
  }
  const png = cards.get(name);
  if (!png) { res.writeHead(302, { ...SAFE, location: '/site/art/share.png', 'cache-control': 'no-store' }).end(); return; }
  sendBytes(req, res, png, { ...SAFE, 'content-type': 'image/png', 'cache-control': fresh ? 'no-cache' : 'public, max-age=3600' });
}

/** How long where a lasting page's voice is kept is remembered, in ms: a line put right, or read in another voice, is a new one. And one with a line still to be read, which somebody may be waiting for. */
const VOICE_KNOWN_MS = { whole: 10 * 60_000, part: 500 };

/** The question of lasting page `name` and its lines, as Saved.voiceOf, voiceSoFar and readRest are given them. */
const linesOf = (name) => { const { question, scenes } = lastingOf(name); return [question, scenes.map(({ say }) => say)]; };

/** The voice of lasting page `name` (Saved.voiceOf), or where nobody has read all of it what there is so far (voiceSoFar), or null: asked of the store once in a while. */
async function lastingVoice(name, { saved, voices, log }) {
  const known = voices.get(name);
  if (known && Date.now() - known.at < VOICE_KNOWN_MS[known.voice.whole ? 'whole' : 'part']) return known.voice;
  const look = async () => { const read = await saved.voiceOf(...linesOf(name)); return read ? { ...read, whole: true } : saved.voiceSoFar(...linesOf(name)); };
  const voice = await look().catch((err) => { log(`${name}: its voice could not be looked for: ${err.message}`); return null; });
  if (voice) voices.set(name, { at: Date.now(), voice });
  return voice;
}

/** How long a page whose last lines were begun on as it was looked up is not begun on again, in ms: each beginning is paid for, and one that failed would fail again. */
const BEGUN_MS = 10 * 60_000;

/** Has the lines of lasting page `name` that nobody has read read, as Claude looks it up to play it in a chat: as Play does on its page (handleLastingVoice). Never throws. */
async function readsRest(name, context) {
  try {
    if (!context.saved || Date.now() - (context.begun.get(name) ?? -Infinity) < BEGUN_MS || (await lastingVoice(name, context))?.whole) return;
    if (await context.saved.readRest(...linesOf(name), { free: Boolean(context.door) })) context.begun.set(name, Date.now());
    context.voices.delete(name);   // what is known of it is from before
  } catch (err) { context.log(`${name}: its last lines could not be read: ${err.message}`); }
}

/**
 * POST /watch/<name>/voice: Play was pressed on lasting page `name`, and some of its lines have never been read aloud. They are read (Saved.readRest), and the
 * page plays as they come, from the list of its recordings: it asked for its question on the home page before, and somebody who had come from a
 * search was on another page a moment after Play (24 Dec 2026). Answers { reading }, or why not, which the page need not say: it shows the words of a
 * line it cannot have. Only the website's own page may ask, and as often as for the reels kept ready, as this is one: it needs no robot check, as no
 * page is read twice.
 */
async function handleLastingVoice(req, res, name, { baseUrl, saved, limits, trustProxy, door }) {
  if (req.headers.origin !== new URL(baseUrl).origin) { sendJson(res, 403, { error: 'Ask from the Pixel Reel website.' }); return; }
  const tooMany = limits?.kept?.hit(callerOf(req, trustProxy), { daily: false });
  if (tooMany) { sendJson(res, 429, { error: `${HOUR_SAYS} ${tooMany}` }); return; }
  const free = Boolean(door) && !(await door.who(req).catch(() => null)), reading = await saved.readRest(...linesOf(name), { free });
  sendJson(res, reading ? 202 : 503, reading ? { reading } : { error: BUSY_SAYS });
}

/** The still of scene `n` of the page of answer or letter `name`, drawn once by `draw` (lastingStill, letterStill). False where there is no such scene, and nothing is sent. */
function sendStill(req, res, name, n, draw, { stills, fresh }) {
  const at = `${name}/${n}`;
  if (!stills.has(at)) stills.set(at, draw(name, Number(n)));
  const png = stills.get(at);
  if (png) sendBytes(req, res, png, { ...SAFE, 'content-type': 'image/png', 'cache-control': fresh ? 'no-cache' : 'public, max-age=3600' });
  return Boolean(png);
}

/**
 * Lasting page `name` (lasting.mjs) and all it asks for: at /watch/<name>, the page, its picture for a link (card.png), each scene's (1.png), its player for another website's frame (embed) and what a chat plays (play.json); at
 * /reels/<name>, what a player asks for of any of the site's own reels: its reel.json, and its voice, which is the store's.
 */
async function sendLasting(req, res, [under, name, file = ''], context) {
  const still = under === 'watch' && /^([1-9]\d?)\.png$/.exec(file), sound = under === 'reels' && /^audio\/(.+)$/.exec(file);
  const keep = context.fresh ? 'no-cache' : 'public, max-age=3600', json = (body) => sendTagged(req, res, body, { ...SAFE, 'content-type': 'application/json', 'cache-control': 'no-cache' });
  if (under === 'watch' && !file) { sendSitePage(req, res, 200, `watch/${name}`, context, {}, { lasts: await lengthsSoon(context, 0) }); return; }   // whoever comes from a search waits for nothing: "A short cartoon" until it is known
  if (still && sendStill(req, res, name, still[1], lastingStill, context)) return;
  if (under === 'watch' && file === 'embed') { sendExampleEmbed(req, res, name, context, { title: lastingOf(name).question }); return; }
  const voice = file ? await lastingVoice(name, context) : null, manifest = voice && { clips: voice.clips };
  if (under === 'watch' && file === 'card.png') { await sendWatchCard(req, res, name, context, { given: [lastingReel(name, manifest), manifest], still: filmOf(lastingOf(name).question)?.scene ?? 0 }); return; }   // its still on the wall
  if (under === 'watch' && file === 'play.json') {   // for the player inside a chat (sendExamplePlay)
    const clips = (voice?.clips ?? []).map(({ text, file, seconds }) => ({ text, file: `${context.baseUrl}/reels/${name}/audio/${file}`, seconds }));
    // lines nobody had read are being read, since Claude looked it up (readsRest): the player waits for them, where it passed over them in silence
    const now = voice?.id && !voice.whole ? { state: 'recording', playable: true } : { state: 'ready' };
    sendSqueezed(req, res, 200, squeezedNow(req, JSON.stringify({ ...now, title: lastingOf(name).question, watch: `${context.baseUrl}/watch/${name}`, reel: lastingReel(name, manifest), clips })), { ...SAFE, ...UNLISTED, 'content-type': 'application/json', 'cache-control': 'no-cache', 'access-control-allow-origin': '*' });
    return;
  }
  if (under === 'reels' && file === 'reel.json') {
    // squeezed once for each voice, as it is a tenth of a second's work
    const at = [voice?.at, ...(voice?.clips ?? []).map(({ file }) => file)].join(' ');
    if (context.lastings.get(name)?.at !== at) context.lastings.set(name, { at, body: squeezed(JSON.stringify(lastingReel(name, manifest))) });
    json(context.lastings.get(name).body);
    return;
  }
  if (sound?.[1] === 'manifest.json') { json(squeezed(JSON.stringify({ clips: [], ...manifest, ...(voice?.whole ? {} : { more: true }) }))); return; }   // `more`: not all of it has been read
  const bytes = !sound || !voice ? null : voice.clips.some((clip) => clip.file === sound[1]) ? await context.saved.soundOf(voice, sound[1]) : isMadeClip(sound[1]) ? await context.saved.soundBefore(lastingOf(name).question, sound[1]) : null;
  if (!bytes) { sendSitePage(req, res, 404, 'not-found', context); return; }
  sendBytes(req, res, bytes, { ...SAFE, 'content-type': 'audio/mpeg', 'cache-control': keep });
}

/**
 * The picture bank's page (/bank) asks for the bank in three goes (service/shelf.mjs): /bank/names.json, every group and
 * picture's name, at once, /bank/words.json, the words that find each picture, once a visitor goes to search, and
 * /bank/<group>.json, a group's pictures, as the page comes to that group. Read from the bank's files once and kept,
 * compressed, as the bank changes only with the service (unless `fresh`, for working on it).
 */
function sendShelf(req, res, name, context) {
  const { fresh } = context;
  if (fresh || !context.shelf) context.shelf = { bank: readShelf(), answers: new Map() };
  const { bank, answers } = context.shelf;
  if (!answers.has(name)) {
    // only what there is is kept, so asking for a group nobody has keeps nothing for it
    const value = shelfFile(bank, name);
    if (value) answers.set(name, squeezed(JSON.stringify(value)));
  }
  const answer = answers.get(name);
  if (!answer) { res.writeHead(404, { ...SAFE, ...UNLISTED, 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify({ error: 'the bank has no such group' })); return; }
  sendTagged(req, res, answer, { ...SAFE, ...UNLISTED, 'content-type': 'application/json; charset=utf-8', 'cache-control': fresh ? 'no-cache' : 'public, max-age=300' });
}

/** How many cards of the picture bank's cartoons are drawn in a minute at most, and how many are kept: there are millions of cartoons, and each card is drawn on the service's one thread. */
const DAFT_CARDS = { aMinute: 40, kept: 200 };

/** The picture a message shows for a link to one of the picture bank's cartoons (/bank/cartoon/<who>.<does>.<what>.<where>.png), or the first cartoon's while too many are asked for, and the site's own where even that has not been drawn, or for one that is not on the lists. */
async function sendDaftCard(req, res, daft, context) {
  context.daft ??= { cards: new Map(), minute: 0, drawn: 0 };
  context.shelf ??= { bank: readShelf(), answers: new Map() };
  const { cards } = context.daft, minute = Math.floor(Date.now() / 60_000);
  if (context.daft.minute !== minute) Object.assign(context.daft, { minute, drawn: 0 });
  const said = daft ? addressOf(daft) : '';
  if (said && !cards.has(said) && context.daft.drawn < DAFT_CARDS.aMinute) {
    context.daft.drawn++;
    try { cards.set(said, Buffer.from(await context.reels.picture(daftReel(daft, context.shelf.bank), { whole: true }))); } catch (err) { context.log(`the picture bank's cartoon ${said} could not be drawn: ${err.stack ?? err}`); }
    if (cards.size > DAFT_CARDS.kept) cards.delete(cards.keys().next().value);   // the oldest
  }
  const png = cards.get(said);
  if (!png) { res.writeHead(302, { ...SAFE, location: said && said !== addressOf(DAFT_FIRST) ? `/bank/cartoon/${addressOf(DAFT_FIRST)}.png` : '/site/art/share.png', 'cache-control': 'no-store' }).end(); return; }
  sendBytes(req, res, png, { ...SAFE, 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' });
}

/** Which commit this copy was made from: deployed.json, written into the folder by scripts/deploy.mjs, so a live check can see what is served (docs/deploy.md, "Deploying main"). */
const DEPLOYED = (() => {
  try { const { commit } = JSON.parse(readFileSync(new URL('../deployed.json', import.meta.url), 'utf8')); return { commit: typeof commit === 'string' ? commit : null }; } catch { return { commit: null }; }
})();

/**
 * The service as an HTTP server (not yet listening). `baseUrl` is the address people reach it
 * at; `limits` ({ reels, videos }, RateLimits) cap what each caller asks for; `trustProxy`
 * (how many proxies are in front, or true for one) takes the caller's address from the
 * X-Forwarded-For they set;
 * `listed` lets search engines list the website (never the reels), for once it is open to all;
 * `searchKey` is shown at /<key>.txt, so that search engines know who tells them of a changed page (scripts/tell-search.mjs);
 * `fresh` has browsers check for a newer copy of the site's files every time, for working on it;
 * `writer` (see service/writer.mjs) switches on Make it right here, which costs money a reel;
 * `hearing` (a Hearing, service/hear.mjs) writes down notes said aloud, at POST /hear, for
 * browsers that cannot do it themselves; `hearFor` lists the addresses (origins) of other sites
 * whose pages may ask it too, such as those of a Message in a Bottle service of their own;
 * the server's written() resolves once every reel begun that way is written or given up on.
 * `bottle` ({ key, reader, mail, replyTo, notify, hook }, see its README) is Message in a Bottle: the note
 * button for the people on each site's list, this one's and other sites', with this site's
 * /review page where they sign in; `key` is the owner's own, and `reader` the admin key.
 * `counting` (a Google Analytics measurement ID) has every page of the site count its visits (site/js/count.js).
 * `extensions` are the IDs of the Pixel Reel buttons for browsers (extension/, docs/extension.md) that may ask
 * Make it right here for a reel about the page they are on, as the website's own pages may.
 * `pause` (a Pause, limits.mjs) is held while the Claude API turns the service itself away, for a test to set its clock.
 * `door` (a Door, door.mjs) is the front door, where it is switched on: the robot check, accounts and allowances in front
 * of every new reel the website pays for; `money` (a Money, money.mjs) counts what is spent against the day's safety stop,
 * the connector's reels too. Neither is there unless PIXELREEL_DOOR=1 (main.mjs), and then the site is as it was. A door
 * with an `owner` (owner.mjs) has a page of theirs that nobody else can open, and tells them what happens.
 * `hello` (createHello, hello.mjs) passes on what is written to hello@, where it is switched on, and `mailed` (createMailed, mailed.mjs) hears what became of each email.
 * `keepAwake` (keep-awake.mjs) keeps the service awake while it has work nobody waits for, where its processor stops between requests.
 * `refresh` (createRefresh, refresh.mjs) may have what Claude is told read again as anything at all is asked for; nobody waits for it.
 */
export function createService({ reels, baseUrl, log = () => {}, limits = null, trustProxy = false, listed = false, searchKey = null, fresh = false, writer = null, hearing = null, hearFor = [], bottle = {}, counting = null, extensions = [], kept = {}, pause = new Pause(), door = null, money = null, hello = null, mailed = null, handover = null, refresh = null, keepAwake = null }) {
  const during = keepAwake?.during ?? asItIs;
  const context = {
    reels, baseUrl: baseUrl.replace(/\/$/, ''), log, limits, listed, fresh, writer, hearing, counting, pause, door: writer ? door : null, money, handover, during, stopping: false, answering: new Set(), presses: new Map(), begun: new Map(), pages: new Map(), cards: new Map(), stills: new Map(), voices: new Map(), lastings: new Map(), writing: new Map(),
    extensions: new Set(extensions.map((id) => `chrome-extension://${id}`)),
    owner: (writer && door?.owner) || null,
    trustProxy: trustProxy === true ? 1 : Math.max(0, Math.floor(Number(trustProxy)) || 0), fewestForwarded: Infinity
  };
  if (context.door) {
    context.door.hello = Boolean(hello);
    context.door.paused = () => pause.held();
    context.door.tries = limits?.tries ?? null;
    reels.giveBack = (counted, id) => context.door.giveBack(counted, id);   // of a reel that cannot be heard (Reels.unheard)
    reels.saidLate = async (id) => {
      const status = await reels.status(id);
      if (!status?.counted) return;
      const away = await putsAway(await reels.notesOf(id), reels.moment(status), status);
      if (away) await context.door.unlisted(status.counted, id);
      if (away || status.momentMade) await reels.update(id, { counted: undefined });   // said once, either way
    };
    reels.settled = (id) => context.door.over(id);
  }
  // The things to try in the box on the home page, each kept ready so that a press plays at once (saved.mjs), under the
  // print of what decides a reel (what the writer, the drawer, the critic and the matcher say of themselves). The service never makes
  // them: `npm run ready -- make` does, on a Claude Code login (keptReady). `kept` is for typed questions, and a test to hurry it.
  // A weak typed one from before has a better one made behind it, one of the day's as a visitor's is (makeBetter).
  context.saved = writer ? keptReady({ reels, writer, log, again: (question, how) => makeBetter(context, question, how), money, during, ...kept, make: false }) : null;
  // Message in a Bottle: kept with the reels, under bottles/, which no page or listing of the reels ever reaches
  const keeper = { id: 'olly', name: 'Olly' };
  const bottles = createBottle({
    home: { id: 'pixelreel', name: 'Pixel Reel' }, owner: keeper, review: '/review', from: 'Olly',
    // Speak where the browser cannot hear (Brave, Firefox): the button sends it to /hear, as the box does
    ...(hearing ? { hear: '/hear' } : {}),
    ...bottle, store: untilTold(context.owner?.watching(reels.store, keeper.id) ?? reels.store, during, { ...bottle, log }), origins: [context.baseUrl], caller: (req) => connectionOf(callerOf(req, context.trustProxy)), log
  });
  // pages of other sites that may use /hear (each an origin, such as https://agency.example)
  const others = new Set(hearFor.map((address) => new URL(address).origin));
  const secure = context.baseUrl.startsWith('https:');
  const answer = async (req, res) => {
    try {
      if (secure) res.setHeader('strict-transport-security', HSTS);
      const home = properHome(req, context.baseUrl);
      if (home) { res.writeHead(301, { ...SAFE, location: home, vary: 'sec-fetch-mode', 'cache-control': 'public, max-age=86400' }).end(); return; }
      // a link joined up with one slash too many ("pixelreel.pro//how") was read as another site's address: "//" was an error, and a reel sent that way was not there (24 Dec 2026)
      if (/^[/\\]{2}/.test(req.url)) { res.writeHead(302, { ...SAFE, ...UNLISTED, location: req.url.replace(/^[/\\]+/, '/'), 'cache-control': 'no-store' }).end(); return; }
      const path = new URL(req.url, 'http://localhost').pathname;
      // whether it is up: said before anything else, and it sets nothing going, as each thing below that is still going after an answer is a request held open, and paid for (keep-awake.mjs)
      if (path === '/health') { res.writeHead(200, { ...SAFE, 'content-type': 'text/plain' }).end('ok'); return; }
      if (!context.stopping) during('what Claude is told being read again', refresh?.look());
      if (!context.stopping) { context.owner?.look(); context.door?.post.look(); context.door?.till?.look(); }
      if (path === '/mcp') { await handleMcp(req, res, context); return; }
      if (await handleDaybook(req, res, { store: reels.store, reader: bottle.reader ?? '', mail: bottle.mail ?? null, to: bottle.notify ?? bottle.replyTo ?? '' })) return;
      if (await bottles.handle(req, res)) return;
      // an answer here leaves a reel to be written, so it waits, where the processor stops between requests, for one to be held open (keep-awake.mjs)
      if (path === '/try' && req.method === 'POST') {
        // for one asked for as it stops (server.finish): over once it has its answer, or has gone. The second of two sent down one line that is then shut has no close of its own
        const answered = new Promise((ok) => {
          const { socket } = req, over = () => { res.off('close', over); socket.off('close', over); ok(); };
          res.once('close', over);
          socket.once('close', over);
        }).then(() => context.answering.delete(answered));
        context.answering.add(answered);
        await during('a reel asked for', handleTry(req, res, context));
        return;
      }
      if (path === '/try') { await handleTry(req, res, context); return; }
      if (context.door && (await context.door.handle(req, res, path, { caller: callerOf(req, context.trustProxy) }))) return;
      if (context.owner && (await context.owner.handle(req, res, path, { door: context.door, json: sendJson, caller: callerOf(req, context.trustProxy), page: () => sendSitePage(req, res, 200, 'owner', { ...context, counting: null }) }))) return;
      if (path === HANDOVER_PATH && context.handover && req.method === 'POST') { await during('a reel handed over', takeOver(req, res, context)); return; }
      if (path === '/hear') { await handleHear(req, res, context, async (origin) => others.has(origin) || bottles.sites.allowed(origin)); return; }
      if (hello && path === hello.path && req.method === 'POST') { await hello.handle(req, res); return; }
      if (mailed && path === mailed.path && req.method === 'POST') { await mailed.handle(req, res); return; }
      if (path === '/version') {
        // and how many of the things to try are kept ready, made by the reel maker as it is now, and its print (saved.mjs):
        // npm run ready makes them for that print (scripts/ready.mjs)
        const kept = context.saved ? { kept: await context.saved.state() } : {};
        res.writeHead(200, { ...SAFE, 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify({ ...DEPLOYED, ...kept }));
        return;
      }
      // a short address to say, type on a phone or print: straight to Claude's own box for adding a connector, with Pixel Reel filled in
      if (path === '/add') { res.writeHead(302, { ...SAFE, ...UNLISTED, location: addToClaudeLink(context.baseUrl), 'cache-control': 'no-store' }).end(); return; }
      const reading = req.method === 'GET' || req.method === 'HEAD';
      const page = reading && pagesAt(context.door?.page ?? null)[path];
      // the wall of questions plays reels made here: with none made, the examples are the posters on the home page
      if (page === 'examples' && !context.writer) { res.writeHead(302, { ...SAFE, location: '/#examples', 'cache-control': 'no-store' }).end(); return; }
      const lasts = page === 'examples' || (page === 'home' && context.writer) ? await lengthsSoon(context, page === 'home' ? 0 : LENGTHS_MS) : null;
      if (page) { sendSitePage(req, res, 200, page, context, {}, { lasts, cartoon: page === 'bank' ? daftFrom(new URL(req.url, 'http://localhost').searchParams.get('cartoon')) : null }); return; }
      const shelf = /^\/bank\/([a-z0-9-]+)\.json$/.exec(path);
      if (reading && shelf && GROUP_NAME.test(shelf[1])) { sendShelf(req, res, shelf[1], context); return; }
      if (reading && path === PRESS_PACK) { sendPressPack(req, res, context); return; }
      const cartoon = reading && /^\/bank\/cartoon\/([a-z0-9.-]{1,160})\.png$/.exec(path);
      if (cartoon) { await sendDaftCard(req, res, daftFrom(cartoon[1]), context); return; }
      const lasting = reading && context.saved ? /^\/(watch|reels)\/([a-z0-9-]+)(?:\/(.+))?$/.exec(path) : null;
      const pressed = req.method === 'POST' && context.saved ? /^\/watch\/([a-z0-9-]+)\/voice$/.exec(path) : null;
      if (pressed && LASTING.includes(pressed[1])) { req.resume(); await handleLastingVoice(req, res, pressed[1], context); return; }
      if (lasting && LASTING.includes(lasting[2])) { await sendLasting(req, res, lasting.slice(1), context); return; }
      const drawn = reading ? /^\/watch\/([a-z0-9-]+)\/([1-9]\d?)\.png$/.exec(path) : null;
      if (drawn && LETTERS.includes(drawn[1]) && sendStill(req, res, drawn[1], drawn[2], letterStill, context)) return;
      const watch = /^\/watch\/([a-z0-9-]+)(\/card\.png|\/play\.json|\/embed)?$/.exec(path);
      if (reading && watch && [...WATCH, ...LETTERS].includes(watch[1])) {
        if (watch[2] === '/card.png') await sendWatchCard(req, res, watch[1], context, { things: WATCH_THINGS[watch[1]] ?? null, still: LETTERS.includes(watch[1]) ? 0 : null });   // a letter's own first picture: the bank's for "code" is a computer program
        else if (watch[2] === '/embed') sendExampleEmbed(req, res, watch[1], context);
        else if (watch[2]) sendExamplePlay(req, res, watch[1], context);
        else sendSitePage(req, res, 200, `watch/${watch[1]}`, context);
        return;
      }
      if (reading && path === '/robots.txt') {
        res.writeHead(200, { ...SAFE, 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' }).end(robotsTxt(context.baseUrl, listed));
        return;
      }
      if (reading && listed && searchKey && path === `/${searchKey}.txt`) {
        res.writeHead(200, { ...SAFE, 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' }).end(searchKey);
        return;
      }
      if (reading && path === '/sitemap.xml' && listed) {
        res.writeHead(200, { ...SAFE, 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' }).end(sitemapXml(context.baseUrl, context.door?.page ?? null, { lasting: Boolean(context.saved) }));
        return;
      }
      // What a phone is told about Pixel Reel as an app is a file like any other, except where
      // the service can write a reel itself: there it also says a file may be shared to it.
      if (reading && path === '/site/art/site.webmanifest' && context.writer) {
        sendSqueezed(req, res, 200, squeezed(`${JSON.stringify(appManifest({ files: true }), null, 2)}\n`),
          { ...SAFE, 'content-type': 'application/manifest+json', 'cache-control': fresh ? 'no-cache' : 'public, max-age=86400' });
        return;
      }
      // Something shared to Pixel Reel from a phone is taken by the page's own service worker
      // (site/js/sw.js), on the phone. It reaches here only if that was not there to take it:
      // nothing of it is read or kept, and the page with the make-one box is brought up.
      if (path === '/share') {
        req.resume();
        res.writeHead(303, { ...SAFE, location: '/#make', 'cache-control': 'no-store' }).end();
        return;
      }
      // the make page was its own page until the box came back to the home page (11 Dec 2026): a link to it, kept
      // or printed, goes to the box, with what it asked for ("?shared", from a service worker that still sends it there)
      if (path === '/make') {
        res.writeHead(301, { ...SAFE, location: `/${new URL(req.url, 'http://localhost').search}#make`, 'cache-control': 'public, max-age=86400' }).end();
        return;
      }
      if (reading && sendStatic(req, res, context.door?.till ? tillFile(path) : path, SAFE, fresh)) return;
      if (reading && await sendReader(req, res, path, SAFE)) return;
      // An address that is nearly right goes to the one that was meant: a link is often copied
      // with the full stop after it, or typed with a capital, or with a slash on the end.
      const meant = reading ? addressMeant(path, isId, context.door?.page ?? null) : null;
      if (meant) {
        res.writeHead(302, { ...SAFE, ...UNLISTED, location: meant + new URL(req.url, 'http://localhost').search, 'cache-control': 'no-store' }).end();
        return;
      }
      const reel = /^\/r\/([^/]+)(?:\/(.*))?$/.exec(path);
      if (reel && isId(reel[1]) && reading) { await handleReel(req, res, reel[1], reel[2] ?? '', context); return; }
      if (reel && isId(reel[1]) && !reel[2] && req.method === 'DELETE') { await handleForget(req, res, reel[1], context); return; }
      if (reel && isId(reel[1]) && reel[2] === 'line' && req.method === 'POST') { await handleLine(req, res, reel[1], context); return; }
      if (reel && isId(reel[1]) && reel[2] === 'unheard' && req.method === 'POST') { await handleUnheard(req, res, reel[1], context); return; }
      if (reel && isId(reel[1]) && FILM_KINDS.includes(reel[2]) && req.method === 'POST') { req.resume(); await handleVideo(req, res, reel[1], reel[2], context); return; }
      // anything else that was meant for a reel is told so: its link is not quite right
      if (reading && /^\/r(?:\/|$)/i.test(path)) { sendSitePage(req, res, 404, 'reel-gone', context, UNLISTED); return; }
      sendSitePage(req, res, 404, 'not-found', context);
    } catch (err) {
      log(`${req.method} ${req.url}: ${err.stack ?? err}`);
      if (!res.headersSent) sendPage(res, 500, notice('Something went wrong', 'Try again in a while.'));
    }
  };
  // what is sent to each connection is counted, and one that has had many times what a whole school would is asked to come back tomorrow (Sent, limits.mjs)
  const counted = async (req, res) => {
    const { sent } = context.limits ?? {}, { socket } = req;
    if (!sent) { await answer(req, res); return; }
    const caller = callerOf(req, context.trustProxy), before = socket.bytesWritten, path = URL.parse(req.url.replace(/^[/\\]+/, '/'), 'http://localhost')?.pathname ?? '/';
    res.once('close', () => sent.sent(caller, path, socket.bytesWritten - before));
    // a few hundred letters each, and wanted most just then: whether it is up, which version it is, who is signed in and what they have paid for
    if (/^\/(?:health|version|account(?!\/(?:delete|end|reels)\b))(?:\/|$)/.test(path) || sent.room(caller, path)) { await answer(req, res); return; }
    req.resume();
    if (req.method !== 'GET' && req.method !== 'HEAD') { sendJson(res, 429, { error: 'So much of Pixel Reel has been sent to this internet connection today that nothing more can be done here until tomorrow.' }, { 'retry-after': '3600' }); return; }   // the box shows what it is told
    sendPage(res, 429, notice('Come back tomorrow', 'So much of Pixel Reel has been sent to this internet connection today that this is not sent again until tomorrow.'), { 'retry-after': '3600' });
  };
  const server = createServer(keepAwake ? (req, res) => keepAwake.answer(req, res, counted) : counted);
  /** Resolves once every reel that Make it right here has begun is written, or given up on. */
  server.written = async () => { while (context.writing.size) await Promise.all(context.writing.keys()); };
  /**
   * As the service stops, or is replaced (leaving.mjs): waits at most `answers` ms for the answers to those just asked for, and at most `ms` in all for the reels being written, then hands those that are not to the copy
   * that takes over, for at most `handing` ms (handover.mjs). Cloud Run's new copy is awake before the old one is told to stop,
   * and leaves these to it until it has gone (Reels.wake). One that nobody takes is failed, as no other copy can pick up a
   * reel part written, and its visitor has their go back. Resolves with how many it failed.
   */
  server.finish = async (ms, handing = 0, answers = ms) => {
    context.stopping = true;
    const within = async (what, most) => {
      let timer;
      await Promise.race([what, new Promise((ok) => { timer = setTimeout(ok, most); })]);
      clearTimeout(timer);
    };
    // whoever has just asked for one first: counted already, and cut off here, their page asks again, and one reel was counted twice (25 Dec 2026)
    const began = Date.now();
    await within(Promise.all(context.answering), answers);
    await within(server.written(), ms - (Date.now() - began));
    const until = Date.now() + handing;
    /** True if reel `one`, being written by `job`, is not lost: it was written after all, or another copy has it. */
    const handOver = async (one, job) => {
      if (!context.handover) return false;
      if (!reels.handOn(one.id)) { await within(job, until - Date.now()); return !context.writing.has(job); }
      if (!(await context.handover.give({ id: one.id, ...one.given }, until))) { reels.handOn(one.id, true); return false; }
      context.money?.end(one.id);   // the other holds what it may cost now
      return true;
    };
    const kept = await Promise.all([...context.writing].filter(([, one]) => !reels.handed.has(one.id)).map(async ([job, one]) => {
      if (await handOver(one, job).catch((err) => { reels.handOn(one.id, true); log(`stopping: ${one.id} could not be handed over: ${err.stack ?? err}`); return false; })) return reels.handed.has(one.id) ? 'handed' : 'written';
      await one.fail().catch((err) => log(`stopping: a reel being written could not be marked as failed: ${err.stack ?? err}`));
      return 'failed';
    }));
    const handed = kept.filter((how) => how === 'handed').length;
    if (handed) log(`stopping: ${handed} reel${handed === 1 ? '' : 's'} still being written handed to the copy that takes over`);
    return kept.filter((how) => how === 'failed').length;
  };
  /** It is not stopping after all (leaving.mjs). */
  server.goOn = () => { context.stopping = false; };
  /** Resolves once every typed question's reel that is to be kept is kept, or not (Saved.later). */
  server.kept = async () => { await server.written(); await context.saved?.settled(); };
  /**
   * What the service does at each start where the things to try are kept (Saved.review): it says which were made by the reel
   * maker as it was, and makes none of them. Resolves with those, none where the service has no writer.
   */
  server.review = () => context.saved?.review() ?? Promise.resolve([]);
  server.evened = () => context.saved?.evened() ?? Promise.resolve(0);
  server.saved = context.saved;
  return server;
}
