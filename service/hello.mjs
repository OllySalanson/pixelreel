// What people write to hello@ the site's own name, passed on to the inbox of whoever looks after it (docs/service.md, "Email to
// hello@"; docs/deploy.md says how to switch it on). Email to the site arrives at Resend, which tells this service of each one
// (`email.received`), signed. That carries only who and what for, so the email itself is fetched from Resend and sent on whole:
// its words, its files, and a reply that goes to whoever wrote. So is a reply to the address the site's own emails are from. Where it goes on to is a secret: it is in no page, no log and
// no error. Nor is who wrote, or a word of what they said.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { readBody } from './body.mjs';
import { asItIs } from './keep-awake.mjs';
import { DayCap, EachDay } from './limits.mjs';

const RESEND = 'https://api.resend.com';

/** The path Resend is given to tell of an email (its webhook). */
export const HELLO_PATH = '/hello/resend';

/** The most that may be passed on in a UTC day, from everybody and from one address. Resend's free day is 100 emails, those that arrive counted too, and signing in needs them. */
export const HELLO_MOST = { day: 20, each: 5 };

/** The most the files of one email may weigh together, in bytes: Resend sends 40 MB at most, written as letters, which are a third more. */
export const FILES_MOST = 25_000_000;

/** What is put on each email passed on, so that one which finds its way back here goes round no more. */
const ROUND = 'x-passed-on-by';

/** How long Resend is kept waiting for an answer, in ms: past it, it is asked to tell again, and by then the email has gone. */
const ANSWER_MS = 10_000;
/** How long each thing asked of Resend may take, in ms, and each file. */
const ASK_MS = 8000, FILE_MS = 30_000;
/** How old a signed message may be, in seconds, as Svix has it, who sign them for Resend. */
const SIGNED_FOR = 300;

/**
 * What passing on needs, from `env`: { key, hook, to, address }, or null where nothing is set. `address` is hello@ the site's own name
 * (`baseUrl`). Throws where only some of it is set, naming what is missing and never what is there.
 */
export function helloSettings(env, baseUrl) {
  const names = ['PIXELREEL_HELLO_KEY', 'PIXELREEL_HELLO_HOOK', 'PIXELREEL_HELLO_TO'];
  const missing = names.filter((name) => !env[name]);
  if (missing.length === names.length) return null;
  if (missing.length) throw new Error(`${missing.join(' and ')} ${missing.length === 1 ? 'is' : 'are'} not set`);
  const [key, hook, to] = names.map((name) => env[name].trim());
  if (!addressIn(to)) throw new Error('PIXELREEL_HELLO_TO is not an email address');
  if (Buffer.from(hook.replace(/^whsec_/, ''), 'base64').length < 16) throw new Error('PIXELREEL_HELLO_HOOK is not a signing secret (whsec_...)');
  const address = `hello@${new URL(baseUrl).hostname}`;
  if (addressIn(to) === address) throw new Error('PIXELREEL_HELLO_TO is the address that is passed on: it would go round for ever');
  return { key, hook, to, address };
}

/** Whether `body` is what Resend sent, by the signature in `headers`, made with `hook`, and lately. */
export function isSigned(headers, body, hook, now = Date.now()) {
  const id = headers['svix-id'], at = headers['svix-timestamp'];
  if (typeof id !== 'string' || !/^\d{1,12}$/.test(at ?? '') || Math.abs(now / 1000 - Number(at)) > SIGNED_FOR) return false;
  const want = createHmac('sha256', Buffer.from(hook.replace(/^whsec_/, ''), 'base64')).update(`${id}.${at}.${body}`).digest();
  return String(headers['svix-signature'] ?? '').split(' ').some((part) => {
    const [version, said = ''] = part.split(',');
    const given = Buffer.from(said, 'base64');
    return version === 'v1' && given.length === want.length && timingSafeEqual(given, want);
  });
}

/** The bare address in `said` ("Jo Bloggs <jo@shop.example>"), in small letters, or null. */
export function addressIn(said) {
  const bare = (/<([^<>]*)>\s*$/.exec(String(said ?? '').slice(0, 1000))?.[1] ?? String(said ?? '')).trim().toLowerCase();
  return bare.length <= 254 && /^[^\s@<>",;:\\]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(bare) ? bare : null;
}

const listOf = (one) => (Array.isArray(one) ? one : one ? [one] : []);
const oneLine = (words, most) => String(words ?? '').replace(/[\p{Cc}\s]+/gu, ' ').trim().slice(0, most);
const escaped = (words) => words.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sizeSays = (bytes) => `${Math.max(1, Math.round(bytes / 1_000_000))} MB`;

/**
 * The address emails are passed on from, at the site's own name as `address` is. Never hello@ itself: whoever they go to may have hello@ set up in
 * Gmail to answer as, and Gmail is said to take no notice of who a reply is for where an email comes from one of its own reader's addresses.
 */
const sender = (address) => `passed-on${address.slice(address.indexOf('@'))}`;

/**
 * Whether an email with `headers` is an answer a mail program sent by itself, as for somebody away: RFC 3834's own word for one, or Outlook's, which
 * is that of every email a program sends, so only as an answer to another. Each uses two of the day's emails, and nobody is asking anything.
 */
export function isAutomatic(headers) {
  const said = Object.fromEntries(Object.entries(headers ?? {}).map(([name, words]) => [name.toLowerCase(), String(words).trim().toLowerCase()]));
  return /^auto-replied\b/.test(said['auto-submitted'] ?? '') || (/^auto-generated\b/.test(said['auto-submitted'] ?? '') && Boolean(said['in-reply-to']));
}

/** Who wrote, as an inbox shows them, though the email now comes from the site: "Jo Bloggs (jo@shop.example)". */
function nameOf(from, address) {
  const said = /^\s*"?([^"<]*?)"?\s*</.exec(String(from ?? '').slice(0, 500))?.[1] ?? '';
  const name = said.includes('=?') ? '' : oneLine(said.replace(/[<>"\\]/g, ''), 80);   // one still written in code is left out
  return name && name.toLowerCase() !== address ? `${name} (${address})` : address;
}

/**
 * The email to send on: `mail` as Resend keeps it, with `files` ({ filename, content (base64), content_type, content_id }) and `left`, those too
 * big to send ({ filename, size }), from `address` to `to`. `last` is how many they have sent today, where no more
 * will be passed on. A reply goes to whoever wrote, and keeps to the same thread for them.
 */
export function passedOn(mail, { address, to, files = [], left = [], last = 0 }) {
  const head = mail.headers ?? {}, from = addressIn(mail.from) ?? addressIn(head.from) ?? 'somebody with no address';
  const back = listOf(mail.reply_to).map(addressIn).filter((one) => one && one !== address);
  const notes = [
    mail.authentication?.dmarc === 'fail' ? 'Take care: this may not be from who it says it is.' : null,
    ...left.map(({ filename, size }) => `Too big to pass on: ${oneLine(filename, 120) || 'a file'} (${sizeSays(size)}). It is at Resend, under Emails, Receiving.`),
    last ? `That is ${last} from them today. Any more will be at Resend, under Emails, Receiving.` : null
  ].filter(Boolean);
  const html = typeof mail.html === 'string' && mail.html.trim() ? mail.html : null, text = typeof mail.text === 'string' ? mail.text : '';
  const body = html?.slice(0, 100_000).search(/<body\b/i) ?? -1, under = body < 0 ? 0 : html.indexOf('>', body) + 1;   // where its first tag that shows ends
  const above = notes.map((note) => `<p><strong>${escaped(note)}</strong></p>`).join('');
  const thread = [head.references, mail.message_id ?? head['message-id']].map((one) => oneLine(one, 2000)).filter(Boolean).join(' ').slice(-2000);
  return {
    from: `"${nameOf(head.from ?? mail.from, from)}" <${sender(address)}>`, to: [to],
    ...(back.length ? { reply_to: back.slice(0, 5) } : from.includes('@') ? { reply_to: [from] } : {}),
    subject: oneLine(mail.subject, 900) || '(no subject)',
    ...(html ? { html: under > 0 ? `${html.slice(0, under)}${above}${html.slice(under)}` : `${above}${html}` } : {}),
    text: [...notes, text.trim() ? text : html ? '' : '(There were no words in this email.)'].filter(Boolean).join('\n\n'),
    headers: { [ROUND]: address, ...(thread ? { References: thread } : {}) },
    ...(files.length ? { attachments: files } : {})
  };
}

/**
 * Passes on what is written to `address`, or to `replies`, the address the site's own emails are from, as a reply to one goes there from a mail
 * program that takes no notice of where it is to go, and to those sent before 24 Dec 2026, which did not say: { path, handle(req, res), settled() }, `handle` for a POST to HELLO_PATH. It answers 200 once
 * the email has gone, or was never to go; anything else has Resend tell of it again, for a day. An email is sent on once however
 * often it is told of. `counters` gives each count a place that outlasts a restart (tally.mjs), and `counted` is told of each email Resend
 * counts, for the day's budget, and `during` of each being passed on, so that the service stays awake until it has gone (keep-awake.mjs).
 */
export function createHello({ key, hook, to, address, replies = null, most = HELLO_MOST, counters = () => null, counted = async () => {}, fetch = globalThis.fetch, now = () => Date.now(), answerMs = ANSWER_MS, during = asItIs, log = () => {} }) {
  const day = new DayCap({ perDay: most.day, counter: counters('hello'), now }), each = new EachDay({ perDay: most.each, counter: counters('hello-each'), now });
  const under = new Map();   // each email told of, by its id at Resend, and what is coming of it: told of again, it is not begun again
  const site = address.slice(address.indexOf('@'));
  const letIn = new Set();     // those let in by the two counts: one that could not be sent and is tried again is not counted again
  const tellCount = () => counted().catch(() => {});   // the day's budget out of reach stops no email

  /** Asks Resend for `path`, or sends it `body`. What it throws says the status and no more, as an answer may repeat an address. */
  async function ask(path, body = null, id = null) {
    let res;
    try {
      res = await fetch(`${RESEND}${path}`, {
        method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(body ? FILE_MS : ASK_MS),
        headers: { authorization: `Bearer ${key}`, ...(body ? { 'content-type': 'application/json', 'idempotency-key': `hello-${id}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {})
      });
    } catch (err) {
      throw new Error(err?.name === 'TimeoutError' ? 'Resend did not answer in time' : 'Resend could not be reached', { cause: err });
    }
    if (res.ok) return res.json();
    // it has had one of this key already, in other words (how many somebody has sent today may be said in one try and not the next): it has gone
    if (body && res.status === 409 && (await res.json().catch(() => null))?.name === 'invalid_idempotent_request') return null;
    throw new Error(`Resend answered ${res.status}`);
  }

  /** The files of the email `id`: { files, left }, the smallest first until there is no room, so that one great one keeps no other out. */
  async function filesOf(id) {
    const all = listOf((await ask(`/emails/receiving/${id}/attachments?limit=100`)).data).sort((a, b) => (a.size ?? 0) - (b.size ?? 0));
    const files = [], left = [];
    let room = FILES_MOST;
    for (const one of all) {
      if (!(one.size <= room)) { left.push(one); continue; }
      let bytes;
      try {
        if (!String(one.download_url).startsWith('https://')) throw new Error('no address');
        const res = await fetch(one.download_url, { signal: AbortSignal.timeout(FILE_MS) });
        if (!res.ok) throw new Error(String(res.status));
        bytes = Buffer.from(await res.arrayBuffer());
      } catch (err) {
        throw new Error('a file could not be fetched from Resend', { cause: err });
      }
      if (bytes.length > room) { left.push({ ...one, size: bytes.length }); continue; }
      room -= bytes.length;
      files.push({ filename: oneLine(one.filename, 200) || 'file', content: bytes.toString('base64'), ...(one.content_type ? { content_type: one.content_type } : {}), ...(one.content_id ? { content_id: one.content_id.replace(/^<|>$/g, '') } : {}) });
    }
    return { files, left };
  }

  /** Passes on the email `about` tells of, or says in the log why not. */
  async function pass(about) {
    const id = about.email_id, no = (why) => log(`hello: an email was not passed on: ${why}`);
    await tellCount();
    const for_ = listOf(about.received_for).length ? listOf(about.received_for) : [...listOf(about.to), ...listOf(about.cc), ...listOf(about.bcc)];
    if (!for_.some((one) => [address, replies].includes(addressIn(one) ?? ''))) return no('it was for another address');
    const from = addressIn(about.from);
    if (from?.endsWith(site)) return no('it says it is from this site, so it would go round');
    const mail = await ask(`/emails/receiving/${id}?html_format=cid`);
    if (Object.keys(mail.headers ?? {}).some((name) => name.toLowerCase() === ROUND)) return no('it has been passed on once already');
    if (isAutomatic(mail.headers)) return no('a mail program answered by itself, as for somebody away');
    const who = from ?? 'nobody';
    if (!letIn.has(id) && !each.take(who)) return no(`${most.each} from the same address today already`);
    if (!letIn.has(id) && !day.take()) {
      // said once a day, so that a flood is known of and is not itself passed on
      await ask('/emails', { from: `Pixel Reel <${sender(address)}>`, to: [to], subject: `More than ${most.day} emails to ${address} today`, text: `${most.day} have been passed on to you today, and no more will be until tomorrow. The rest are at Resend, under Emails, Receiving: https://resend.com/emails/receiving` }, `full-${new Date(now()).toISOString().slice(0, 10)}`);
      return no(`${most.day} passed on today already`);
    }
    letIn.add(id);
    const { files, left } = listOf(mail.attachments).length ? await filesOf(id) : { files: [], left: [] };
    await ask('/emails', passedOn(mail, { address, to, files, left, last: each.room(who) ? 0 : most.each }), id);
    letIn.delete(id);
    await tellCount();
    log(`hello: an email was passed on${files.length ? `, with ${files.length} file${files.length === 1 ? '' : 's'}` : ''}${left.length ? `, ${left.length} too big to send` : ''}`);
  }

  function begin(about) {
    const id = about.email_id;
    if (!under.has(id)) {
      if (under.size > 500) under.delete(under.keys().next().value);
      under.set(id, during('an email being passed on', pass(about).then(() => true, (err) => {
        under.delete(id);   // told of again, it is tried again
        log(`hello: an email could not be passed on yet: ${err.message}`);
        return false;
      })));
    }
    return under.get(id);
  }

  return {
    path: HELLO_PATH,
    settled: () => Promise.all(under.values()),
    async handle(req, res) {
      const say = (status, words) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(words)); };
      const body = await readBody(req, 256 * 1024);
      if (body === null || !isSigned(req.headers, body, hook, now())) { say(400, { error: 'That is not signed.' }); return; }
      let event;
      try { event = JSON.parse(body); } catch { event = null; }
      if (event?.type !== 'email.received' || !/^[\w-]{1,100}$/.test(event.data?.email_id ?? '')) { say(200, { ok: true }); return; }   // signed, and nothing to do with it
      let late;
      const done = await Promise.race([begin(event.data), new Promise((ok) => { late = setTimeout(ok, answerMs, false); })]);
      clearTimeout(late);
      say(done ? 200 : 503, { ok: done });
    }
  };
}
