// The email about something new, to whoever asked for one: npm run news -- <file> [--to <address>] [--send <how many>]
// (docs/service.md, "The emails an account is sent"). The file is a few words of Markdown:
//
//   # Reels now have music
//
//   Pick a tune, or none at all.
//
//   [Hear one](https://pixelreel.pro/how)
//
// Its name is what the email is known by, so nobody is sent it twice, and one begun may be gone on with the next day. Alone, it
// sends nothing: it shows the email, and says how many would get it. --to sends it to that one address, to look at, whoever's
// that is. --send sends it to everybody who ticked New things, and must say how many that is, as it was just told: a day's
// room for these is 60 (MailBudget). It asks the live service what it runs with, by gcloud, and shows nobody's address.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Accounts, emailOf, MailBudget, signInSender } from '../service/accounts.mjs';
import { Numbers } from '../service/numbers.mjs';
import { FirestoreDb } from '../service/db.mjs';
import { mailsOf } from '../service/door.mjs';
import { createLetters, Post } from '../service/letters.mjs';
import { settingsOf } from './deploy.mjs';

const PROJECT = 'pixelreel-515501', REGION = 'europe-west1';

/** What the email says, from the words of its file: { title, lines, button }. Throws an Error that says what is wrong with them. */
export function newsOf(words, baseUrl) {
  const parts = String(words).replace(/<!--[\s\S]*?-->/g, '').split(/\n\s*\n/).map((part) => part.trim().replace(/\s*\n\s*/g, ' ')).filter(Boolean);
  const title = /^# (.+)$/.exec(parts.shift() ?? '')?.[1], [, says, to] = /^\[([^\]]+)\]\((\S+)\)$/.exec(parts.pop() ?? '') ?? [];
  if (!title) throw new Error('it must begin with its title: # Reels now have music');
  if (!says) throw new Error('it must end with its button: [Hear one](https://pixelreel.pro/how)');
  if (!to.startsWith(`${baseUrl}/`)) throw new Error(`its button must lead to ${baseUrl}, not to ${to}`);
  if (title.length > 60) throw new Error(`its title is ${title.length} letters long, and a phone shows about 40: keep it to 60`);
  if (!parts.length || parts.length > 4 || parts.join(' ').length > 400) throw new Error('between its title and its button it must have 1 to 4 short lines, 400 letters at most');
  if (/\u2014/.test(words)) throw new Error('it has an em dash: use a plain one');
  return { title, lines: parts, button: { words: says, to } };
}

/** The live service's side, read with gcloud: { baseUrl, secret, from, replyTo, key, perDay, db }. Its secrets are read here and kept only in memory. */
export function liveSide({ gcloud = (args) => execFileSync('gcloud', [...args, `--project=${PROJECT}`], { encoding: 'utf8', cwd: tmpdir(), stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024 }) } = {}) {
  const { env } = settingsOf(JSON.parse(gcloud(['run', 'services', 'describe', 'pixelreel', `--region=${REGION}`, '--format=json'])));
  if (env.PIXELREEL_DOOR !== '1') throw new Error('accounts are switched off on the live service, so nobody can have asked for it');
  const secret = (name) => {
    const [, kept] = /^secret ([^:]+):/.exec(env[name] ?? '') ?? [];
    if (!kept) throw new Error(`the live service has no secret for ${name}`);
    return gcloud(['secrets', 'versions', 'access', 'latest', `--secret=${kept}`]).replace(/\r/g, '').trim();
  };
  const { PIXELREEL_URL: baseUrl, PIXELREEL_SIGN_IN_FROM: from, PIXELREEL_SELLER_EMAIL: replyTo = null, PIXELREEL_FIRESTORE_PROJECT: project, PIXELREEL_MAILS_A_DAY: mails } = env;
  if (!baseUrl || !from || !project) throw new Error('the live service does not say its address, whom its emails are from, or where its accounts are');
  // good for an hour, and asked for once: gcloud takes seconds to give one, which each request to the database would wait for
  const token = gcloud(['auth', 'print-access-token']).trim();
  return { baseUrl, from, replyTo, secret: secret('PIXELREEL_DOOR_SECRET'), key: secret('PIXELREEL_RESEND_KEY'), perDay: mailsOf(mails), db: new FirestoreDb({ project, token: async () => token, timeout: 60_000 }) };
}

/** Runs it with `argv`: the code to end with. `side`, `mail` and `gap` are for a test to stand in for the live service, Resend and the wait between two emails. */
export async function main(argv, { side = liveSide, mail = null, gap, out = console.log } = {}) {
  const file = argv.find((arg, i) => !arg.startsWith('--') && !['--to', '--send'].includes(argv[i - 1])), given = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] ?? '' : null);
  const stop = (why) => { out(why); return 1; };
  const name = file && basename(file).replace(/\.[^.]*$/, ''), only = given('--to'), send = given('--send');
  if (!file) return stop('npm run news -- <file> [--to <address>] [--send <how many>]');
  if (!/^[a-z0-9-]{3,60}$/.test(name)) return stop(`"${name}" is what the email will be known by: name its file in small letters, numbers and dashes`);
  try {
    const { baseUrl, from, replyTo, secret, key, perDay, db } = await side(), news = newsOf(readFileSync(file, 'utf8'), baseUrl);
    const accounts = new Accounts({ db }), letters = createLetters({ baseUrl });
    const numbers = new Numbers({ db, log: out }), owner = { mailed: (kind, became) => numbers.mailed(kind, became) };   // counted for the owner's page, as those the service sends are
    const post = new Post({ letters, accounts, mail: mail ?? signInSender({ key, from, replyTo }), budget: new MailBudget({ db, perDay, log: out }), secret, owner, log: out });
    if (only !== null) {
      return (await post.trial(emailOf(only).to, news)) ? (out('Sent, to that address alone.'), 0) : 1;
    }
    const wanting = (await accounts.wanting(name)).length;
    if (send === null) {
      const { subject, text, html } = letters.news({ ...news, stops: 'nobody' }), page = join(tmpdir(), `pixelreel-news-${name}.html`);
      writeFileSync(page, html);
      out(`Subject: ${subject}\n\n${text}\nTo look at it: ${page}\n\nNothing is sent. ${wanting} asked for new things and ${wanting === 1 ? 'has' : 'have'} not had this one.${wanting ? ` To send it: npm run news -- ${file} --send ${wanting}` : ''}`);
      return 0;
    }
    if (send !== String(wanting)) return stop(`Nothing is sent. ${wanting} would get it, not ${send || 'nobody'}: --send ${wanting}`);
    const { sent, left } = await post.news(name, news, { gap });
    out(`${sent} sent.${left ? ` ${left} are still to have it: run it again tomorrow, with --send ${left}.` : ' That is everybody who asked.'}`);
    return left ? 1 : 0;
  } catch (err) {
    return stop(`Nothing more is sent: ${err.message}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
