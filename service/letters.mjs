// The emails an account is sent, and when. The words are createLetters: the number to sign in with, a welcome, a month's reels
// all made, something new for whoever asked (scripts/news.mjs), and, for whoever pays, that they paid, that their card did not, every six months that it goes on, and that their plan stopped or ended;
// and what the site's owner asked to be told by email (owner.mjs). Each is
// { subject, text, html, headers }: a few words, one button, the site's own look, and the same said in plain text. Nothing in them says whether they
// were opened. Every one but those to sign in and about money has a way to stop them all in one press. Post sends them: what
// is sent holds up nobody, and one that cannot go is a line in the log, but for one about money, which waits until it can.
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { hourSays, periodEnds, zoneHere } from '../site/js/given.js';
import { asItIs } from './keep-awake.mjs';
import { backTogether, daySays, REMIND_SAYS, WHO_AT, WHO_SAYS } from '../site/js/till.js';

const escape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FONT = "font-family:Lexend,Verdana,Tahoma,sans-serif;";
const kept = (day) => String(day).replace(/ /g, '\u00a0');   // a date never breaks over two lines
const reels = (n) => `${n} new reel${n === 1 ? '' : 's'}`;
/**
 * What is behind the words. A mailbox that darkens emails by itself turns dark words white, and what is behind them dark only where that is light
 * enough: 205 of 255, by the rule in Chromium, which a mail program on Android may show emails with. The site's own gold and sky are just under it,
 * so "Change card" was white on yellow, and "Stop these emails" white on pale blue (24 Dec 2026). These are a shade lighter than the site's.
 */
export const BEHIND = { sky: '#a8dcf8', card: '#fffcf2', gold: '#ffd057' };
/** Words for Outlook on Windows alone, which lays an email out as Word does: it knows no greatest width, nor a link's own room round its words, and takes another font for one it has not. */
const forWord = (html) => `<!--[if mso]>${html}<![endif]-->`;

/**
 * The picture at the top of an email, by its name (scripts/email-art.mjs draws them), and what it says to whoever does not see it. The same one
 * in everybody's, so that fetching it says nothing of who did. With their words covered, people told five emails apart 12 times in 20
 * while all looked alike, and 20 in 20 with these (24 Dec 2026).
 */
export const EMAIL_PICTURES = {
  signin: 'A door at night, and its key.', welcome: 'Your seat at the pictures.', used: 'A film reel, all wound out.', news: 'A present in the light.', paid: 'A gold ticket on a red carpet.',
  remind: 'A calendar, with one day marked.', failed: 'A card that a card machine will not take.', asks: 'A bank, with a question.', stopped: 'A curtain, half drawn.', again: 'A curtain, open again.', ended: 'A curtain that has come down.'
};

/**
 * One email. `picture` names what stands at its top, `title` is the big words, `mark` the part of them on gold, `number` one to type, `lines` a line each, the first of them in heavy letters where it is the `lead`, `button`
 * { words, to }, `facts` the plain facts under it, each { name, says } and perhaps a `link` { words, to } to end it, under the words `factsOf`, `after` what is said last, quieter, and `why` why they were sent it, with `who`, where the terms say who sells, the way there. `stops`, on every one but those to
 * sign in and about money, says whose emails its Stop these emails stops (stopsOf), which their mail program may offer too. `tag` is its kind
 * (LETTERS, numbers.mjs), which Resend is told, and its button's address says (`?mail=`), so that how many are pressed can be counted (site/js/came.js).
 */
function letter(baseUrl, { subject, before, picture = '', title, mark = '', number = '', lines = [], lead = false, button = null, factsOf = '', facts = [], after = [], why, who = false, stops = null, tag = null }) {
  if (button && tag && tag !== 'signin') { const to = new URL(button.to); to.searchParams.set('mail', tag); button = { ...button, to: to.href }; }
  const stop = stops && `${baseUrl}/stop#${stops}`, from = who && `${baseUrl}${WHO_AT}`;
  const p = (words, more = '') => `<p style="margin:0 0 14px;${FONT}font-size:18px;line-height:1.5;color:#141b2d;${more}">${words}</p>`;
  const html = `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${escape(subject)}</title>${forWord('<style>*{font-family:Verdana,sans-serif !important}</style>')}</head>
<body style="margin:0;padding:0;background:${BEHIND.sky};">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escape(before)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BEHIND.sky};"><tr><td align="center" style="padding:28px 14px 36px;">
${forWord('<table role="presentation" align="center" width="520" cellpadding="0" cellspacing="0"><tr><td>')}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
<tr><td style="padding:0 4px 16px;"><a href="${baseUrl}/" style="${FONT}font-size:22px;font-weight:800;color:#141b2d;text-decoration:none;"><img src="${baseUrl}/site/art/icon-128.png" width="44" height="44" alt="" style="vertical-align:middle;border:0;margin-right:10px;">Pixel Reel</a></td></tr>
${picture ? `<tr><td style="background:#141b2d;border:4px solid #141b2d;border-bottom:0;font-size:0;line-height:0;"><img src="${baseUrl}/site/art/email-${picture}.png" width="512" alt="${EMAIL_PICTURES[picture]}" style="display:block;width:100%;height:auto;border:0;${FONT}font-size:16px;line-height:2.5;text-align:center;color:#fffcf2;"></td></tr>
` : ''}<tr><td style="background:${BEHIND.card};border:4px solid #141b2d;padding:${picture ? 22 : 26}px 24px 14px;">
<h1 style="margin:0 0 18px;${FONT}font-size:27px;line-height:1.25;font-weight:800;color:#141b2d;">${escape(title)}${mark ? ` <span style="display:inline-block;background:${BEHIND.gold};padding:0 8px;">${escape(mark)}</span>` : ''}</h1>
${number ? `<p style="margin:0 0 16px;${FONT}font-size:40px;line-height:1.2;font-weight:800;letter-spacing:8px;color:#141b2d;">${escape(number)}</p>\n` : ''}${lines.map((line, i) => p(escape(line), lead && !i ? 'font-weight:700;' : '')).join('\n')}
${button ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 22px;"><tr><td style="background:${BEHIND.gold};border:4px solid #141b2d;border-bottom-width:8px;mso-padding-alt:13px 24px;"><a href="${escape(button.to)}" style="display:inline-block;padding:13px 24px;${FONT}font-size:19px;font-weight:700;color:#141b2d;text-decoration:none;">${escape(button.words)}</a></td></tr></table>` : ''}
${facts.length ? `<h2 style="margin:0 0 10px;padding:18px 0 0;border-top:4px solid #141b2d;${FONT}font-size:20px;line-height:1.3;font-weight:800;color:#141b2d;">${escape(factsOf)}</h2>\n${facts.map(({ name, says, link }) => p(`<strong>${escape(name)}</strong><br>${escape(says)}${link ? ` <a href="${escape(link.to)}" style="color:#141b2d;">${escape(link.words)}</a>.` : ''}`, 'margin-bottom:12px;font-size:16px;')).join('\n')}\n` : ''}${after.map((line) => p(escape(line), 'font-size:16px;color:#454f68;')).join('\n')}</td></tr>
<tr><td style="padding:18px 4px 0;"><p style="margin:0;${FONT}font-size:15px;line-height:1.6;color:#141b2d;">${escape(why)}${from ? ` <a href="${escape(from)}" style="color:#141b2d;">${WHO_SAYS}</a>.` : ''}${stop ? ` <a href="${escape(stop)}" style="color:#141b2d;">Stop these emails</a>.` : ''}</p></td></tr>
</table>${forWord('</td></tr></table>')}</td></tr></table></body></html>
`;
  const text = [`${title}${mark ? ` ${mark}` : ''}`, number, ...lines, button ? `${button.words}:\n${button.to}` : '', factsOf, ...facts.map(({ name, says, link }) => `${name}${name.endsWith('?') ? '' : ':'} ${says}${link ? ` ${link.words}: ${link.to}` : ''}`), ...after, `${why}${from ? `\n${WHO_SAYS}: ${from}` : ''}${stop ? `\nStop these emails: ${stop}` : ''}`, `Pixel Reel\n${baseUrl}`].filter(Boolean).join('\n\n');
  // a mail program's own Unsubscribe presses the same, by the standard it goes by (RFC 8058)
  const headers = stops ? { 'List-Unsubscribe': `<${baseUrl}/account/stop?who=${stops}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : null;
  return { subject, text: `${text}\n`, html, ...(headers ? { headers } : {}), ...(tag ? { tag } : {}) };
}

/** A day as the pages say it, in the time zone kept with what they pay, or, with none, the UK's. */
const dayOf = (at, zone) => daySays(at, zone ?? 'Europe/London');
/** Until when, to its hour, as an email is kept and read on the day itself: "10:13 am on 5 February", where the page says the hour once it is near (untilWhen, given.js). */
function untilOf(at, zone) {
  const hour = hourSays(at, zoneHere(zone) ?? 'Europe/London');
  return hour === 'midnight' ? `the end of ${kept(dayOf(at - 60_000, zone))}` : `${kept(hour)} on ${kept(dayOf(at, zone))}`;
}
/** The last day of what lasts until `at`: the day before, for midnight, as untilOf says it. */
const lastDay = (at, zone) => dayOf(hourSays(at, zoneHere(zone) ?? 'Europe/London') === 'midnight' ? at - 60_000 : at, zone);
const every = (allowance) => `every ${allowance.period === 'day' ? 'day' : 'month'}`;


/** The emails, from the website at `baseUrl`. `free` is a free account's allowance ({ most, period }, or null for no limit), `seller` who sells (null with no till), and `who` whether the terms say whose name and address that is. */
export function createLetters({ baseUrl, free = null, seller = null, who = false }) {
  const make = `${baseUrl}/#make`, account = `${baseUrl}/you`, joined = 'You have a Pixel Reel account.';
  const sold = seller ? ` Sold by ${seller.name}. Questions? ${seller.email}` : '', pays = `You pay for Pixel Reel by the month.${sold}`, paid = `You paid for Pixel Reel by the month.${sold}`;   // the second once nothing more is taken
  const from = (card) => (card ? ` from your card ending ${card}` : '');
  const afterwards = free ? `Then you have ${free.most} free reel${free.most === 1 ? '' : 's'} ${every(free)}.` : 'Then your account is free again.';
  /**
   * Every fact of a plan as it is bought, together and in writing, which the law wants with whoever buys as soon as can be (Digital Markets, Competition and Consumers Act 2024, section 257 and schedule 23, part 2): what it is, its
   * price, how it goes on and is stopped, when they are reminded, their 14 days, and who to write to. The seller's address is in the terms, and no email says it (whoSells, site.mjs).
   */
  const planFacts = ({ plan, taken, price, count, next, first, own, refund, too, on, zone }) => [
    { name: 'What you have', says: `${plan}: ${reels(count)} every month, each a short film made from your question or your letter, to watch in a web browser.${own ? ' They can end with your own name and logo.' : ''} Unused reels do not carry over.` },
    { name: 'Price', says: `${price} a month, with any tax in it. There is nothing more to pay us. We took ${taken}${on ? ` on ${kept(dayOf(on, zone))}` : ''}, and take ${price} on ${kept(dayOf(next, zone))}.` },
    { name: 'How long', says: `It goes on every month until you stop. Stop before ${kept(dayOf(next, zone))} and ${taken} is all you pay${first ? '' : ' for it'}.` },
    { name: 'To stop', says: `Open your account at ${new URL(account).host}/you and press Stop paying, before ${untilOf(next, zone)} if you do not want to pay again. You keep the month you paid for.` },
    { name: 'Reminders', says: REMIND_SAYS },
    { name: 'Changed your mind?', says: `Reply to this email by ${kept(dayOf(refund, zone))} and you get ${backTogether(`your ${taken}`, dayOf(refund, zone), too.refund ? { sum: too.back, day: dayOf(too.refund, zone) } : null)}. Your plan then ends at once. That is 14 days, however many reels you make in them.` },
    { name: 'Something wrong?', says: `Reply to this email${seller ? `, or write to ${seller.email}` : ''}. In the UK, the law says that what you pay for must be as described, fit for purpose and of satisfactory quality. If it is not, you can have it put right, or some or all of your money back.` },
    ...(seller ? [{ name: 'Who you buy from', says: `${seller.name}.${who ? ' Their address is in' : ''}`, ...(who ? { link: { words: 'our terms', to: `${baseUrl}${WHO_AT}` } } : {}) }] : [])
  ];
  return {
    /** The number to sign in with, and the link that does the same. */
    signIn: ({ number, link }) => letter(baseUrl, {
      subject: `${number} is your Pixel Reel number`, before: 'Type it on the page you came from.', picture: 'signin', title: 'Your number', number,
      lines: ['Type it on the page you came from.'], button: { words: 'Or sign in here', to: link },
      after: ['It works once, for 30 minutes.'], why: 'Did you not ask for this? Then do nothing. Nobody can sign in without it.', tag: 'signin'
    }),
    /** Once, as somebody joins. */
    welcome: ({ stops }) => letter(baseUrl, {
      // most who join have made one already, and have another being made as they do, so nothing here says "first", or how many are left (25 Dec 2026)
      subject: `You're in. ${free ? `${free.most} free reel${free.most === 1 ? '' : 's'} ${every(free)}` : 'Ask it anything'}`, before: 'Ask a question, or give it a letter.', picture: 'welcome', title: "You're in.", ...(free ? { mark: `${free.most} free reel${free.most === 1 ? '' : 's'} ${every(free)}.` } : {}),
      lines: ['Ask a question, or give it a letter you do not want to read.'], button: { words: 'Make a reel', to: make }, why: joined, stops, tag: 'welcome'
    }),
    /** A month's reels all made: `most` of them, when more come (`back`), whether they are free (`paying` false), and the cheapest plan with more (`plan`, { reels, price }, or null for none). Each day here and below is said in `zone`. */
    used: ({ most, more = most, back, zone = null, paying = false, plan = null, stops }) => letter(baseUrl, {
      subject: `You have made your ${most} for this month`, before: `${more} more come on ${dayOf(back, zone)}.`, picture: 'used', title: `All ${most} made.`,
      lines: [`${more} more come on ${kept(dayOf(back, zone))}${paying ? '' : ', free'}.`, ...(plan ? [`Want more now? ${plan.reels} for\u00a0${plan.price} a month.`] : [])],
      button: plan ? { words: 'See the plans', to: `${baseUrl}/plans` } : { words: 'See your reels', to: `${baseUrl}/yours` }, why: joined, stops, tag: 'used'
    }),
    /** Something new, to whoever ticked New things: `title`, a few `lines` and one `button`. */
    news: ({ title, lines, button, stops }) => letter(baseUrl, { subject: title, before: lines[0], picture: 'news', title, lines, button, why: 'You asked for emails about new things.', stops, tag: 'news' }),
    /**
     * Money taken: `taken` now, for `plan` of `count` reels a month, and `price` again on `next`. Where they pressed Pay for it, with until when they may have it back (`refund`), and so with every fact of the plan
     * together, to keep (planFacts).
     */
    paid: ({ plan, taken, price, count, next, first = true, own = false, refund = null, too = {}, on = null, zone = null }) => letter(baseUrl, {
      subject: `Thank you. You paid ${taken}`, before: `${plan}: ${reels(count)} a month.`, picture: 'paid', title: 'Thank you.', mark: `${taken} paid.`,
      lines: [`${plan}: ${reels(count)} a month.`, ...(next ? [`The next ${price} is on ${kept(dayOf(next, zone))}.`] : []), ...(own ? ['Your reels can end with your own name and logo. Add them in your account.'] : [])], button: { words: 'Make a reel', to: make },
      ...(refund && next ? { factsOf: 'Your plan, all together', facts: planFacts({ plan, taken, price, count, next, first, own, refund, too, on, zone }), why: 'You pay for Pixel Reel by the month.' } : { after: ['Stop any time, in one press, in your account.'], why: pays, who }), tag: 'money'
    }),
    /** A card that did not pay for the next month, whose payer has `left` of the last one's reels to make until `holds`, and `count` once it pays; or a bank that `asks` first whether it is them, when there is no card to change.
     * It says which `card` that was (its last four numbers), and that they can go there themselves: with neither, nobody of eight took it for real, nor any that began with
     * "Your bank wants to check it is you", as tricks do (24 Dec 2026). */
    failed: ({ plan, price, left, holds = null, count, asks = false, card = null, zone = null }) => letter(baseUrl, {
      ...(asks ? { subject: `Your ${price} for Pixel Reel has not gone through`, before: 'Say yes to your bank to keep your plan.', picture: 'asks', title: `Your ${price} has not gone through.` } : { subject: 'Your card did not pay', before: 'Change it to keep your plan.', picture: 'failed', title: 'Your card did not pay.' }),
      lines: [asks ? `Your bank wants to check it is you before we take ${price} for ${plan}${from(card)}.` : `We could not take ${price} for ${plan}${from(card)}.`, left ? `You can still make ${reels(left)}${holds ? ` until ${untilOf(holds, zone)}` : ''}, unless you stop.` : `${asks ? 'Say yes' : 'Change it'}, and you have ${count} more to make.`],
      button: { words: asks ? 'Go to the check' : 'Change card', to: account },
      after: [`Or go to ${new URL(baseUrl).host} yourself, and open Your account.`, 'If you do nothing, your plan ends and you go back to free.'], why: pays, who, tag: 'money'
    }),
    /**
     * Every six months, a week or two before a payment they could still stop (Till.look): `price` for `plan` on `next`, what the one before it was (`last`) and, where this is `dearer`, by how much, and when the one after is (`then`).
     * What it must say, and that all of it comes before anything else, is the law's (Digital Markets, Competition and Consumers Act 2024, section 259 and schedule 23, part 3).
     */
    remind: ({ plan, price, next, then, last = null, dearer = null, zone = null }) => letter(baseUrl, {
      subject: `A reminder: ${price} on ${dayOf(next, zone)}, unless you stop`, before: 'Your plan goes on until you stop it.', picture: 'remind', title: 'A reminder:', mark: `${price} on ${kept(dayOf(next, zone))}.`,
      lines: [
        `Your plan, ${plan}, goes on. We take ${price} on ${kept(dayOf(next, zone))}, unless you stop first.${last === price ? ' It is the same as last time.' : last ? ` Last time it was ${last}${dearer ? `, so this is ${dearer} more` : ''}.` : ''}`,
        `Then it is ${price} a month until you stop. The next is on ${kept(dayOf(then, zone))}. Stop before that, and this ${price} is the last.`,
        `To stop, open your account and press Stop paying, before ${untilOf(next, zone)}.`
      ],
      button: { words: 'Your account', to: account }, after: [`Or go to ${new URL(baseUrl).host}/you yourself. To go on, do nothing.`], why: pays, who, tag: 'money'
    }),
    /** Stopped, by them: what they paid for is theirs `until` then, or, where it was over already (null), nothing is, from the day it ended (`on`). That day is in the big words, as the law asks (section 261): it was in the small words under them. And until when they may have what they paid back (`refund`, and `back`, the sum), if they still may. */
    stopped: ({ until, on = null, refund = null, back = 'money', zone = null }) => letter(baseUrl, {
      subject: 'You have stopped paying', before: until ? `Your plan ends on ${lastDay(until, zone)}.` : 'Nothing more will be taken.', picture: 'stopped', title: 'You have stopped.', mark: until ? `Your plan ends on ${kept(lastDay(until, zone))}.` : on ? `Your plan ended on ${kept(dayOf(on, zone))}.` : '',
      lines: ['Nothing more will be taken.', until ? `You keep what you paid for until ${untilOf(until, zone)}. ${afterwards}` : afterwards.replace(/^Then you/, 'You').replace(/^Then your/, 'Your')], button: { words: 'Your account', to: account },
      after: [...(refund ? [`Want your ${back} back? Reply to this email by ${kept(dayOf(refund, zone))} and you get it. Your plan then ends at once.`] : []), 'Changed your mind? Start again there, any time.'], why: paid, who, tag: 'money'
    }),
    /** Ended before the month they paid for was, as when they asked for that money back (docs/deploy.md): nothing came to say that it was done, and their account had gone back to free without a word (25 Dec 2026). */
    returned: ({ on = null, zone = null }) => letter(baseUrl, {
      subject: 'Your plan has ended', before: 'Nothing more will be taken.', picture: 'ended', ...(on ? { title: 'Your plan ended', mark: `on ${kept(dayOf(on, zone))}.` } : { title: 'Your plan has ended.' }),
      lines: ['Nothing more will be taken.', afterwards.replace(/^Then you/, 'You').replace(/^Then your/, 'Your')], button: { words: 'Your account', to: account },
      after: ['If you asked for your money back, it goes to the card you paid with. Banks can take two weeks.', 'Every reel you made is still yours.'], why: paid, who, tag: 'money'
    }),
    /** Started again, by them, before what they paid for was over: nothing is taken as they do, `price` is on `next`, for `count` more reels. Whoever stops is told so by email, and one who started again has that one to go by, which says that nothing more is taken (24 Dec 2026). */
    again: ({ price, count, next, zone = null }) => letter(baseUrl, {
      subject: 'You have started paying again', before: `The next ${price} is on ${dayOf(next, zone)}.`, picture: 'again', title: 'You have started again.',
      lines: [`Nothing is taken today. The next ${price} is on ${kept(dayOf(next, zone))}, for ${count} more reel${count === 1 ? '' : 's'}.`], button: { words: 'Your account', to: account },
      after: ['Stop any time, in one press, in your account.'], why: pays, who, tag: 'money'
    }),
    /** Deleted, by somebody who paid: that it has ended, as they can look no more, and until when they may have what they paid back (`refund`, and `back`, the sum), if they still may. */
    closed: ({ on = null, refund = null, back = 'money', zone = null }) => letter(baseUrl, {
      subject: 'Your account is deleted', before: 'Nothing more will be taken.', picture: 'ended', title: 'Your account is deleted.', mark: on ? `Your plan ended on ${kept(dayOf(on, zone))}.` : '',
      lines: ['Nothing more will be taken.', ...(refund ? [`Want your ${back} back? Reply to this email by ${kept(dayOf(refund, zone))} and you get it.`] : []), 'Any reels you left up still play at their own links.'],
      after: ['This is the last email we send you.'], why: paid, who, tag: 'money'
    }),
    /** What the site's owner asked to be told (owner.mjs): `title`, and a few `lines`. */
    owner: ({ title, lines, numbers = false }) => letter(baseUrl, { subject: title, before: lines[0] ?? '', title, lines, lead: numbers, button: numbers ? { words: 'All your numbers', to: `${baseUrl}/owner` } : { words: 'Your alerts', to: `${baseUrl}/owner#alerts` }, why: 'You are told this because Pixel Reel is yours. Choose what you are told on that page.' }),
    /** Ended, as the card never paid. */
    ended: ({ plan, price }) => letter(baseUrl, {
      subject: 'Your plan has ended', before: 'Nothing more will be taken.', picture: 'ended', title: 'Your plan has ended.',
      lines: [`Your card did not pay ${price} for ${plan}, so nothing more will be taken.`, afterwards.replace(/^Then you/, 'You').replace(/^Then your/, 'Your')], button: { words: 'See the plans', to: `${baseUrl}/plans` },
      after: ['Every reel you made is still yours.'], why: paid, who, tag: 'money'
    })
  };
}

/** What an email carries to say whose emails it stops: account `id`, signed with `secret`, so that nobody can stop anybody else's. It never runs out. */
export const stopsOf = (secret, id) => `${id}.${createHmac('sha256', secret).update(`stop ${id}`).digest('base64url').slice(0, 22)}`;

/** The account stopsOf() signed, or null for anything else. */
export function stopsWho(secret, words) {
  const id = /^([A-Za-z0-9_-]{32})\.[A-Za-z0-9_-]{22}$/.exec(String(words ?? ''))?.[1];
  return id && timingSafeEqual(Buffer.from(stopsOf(secret, id)), Buffer.from(words)) ? id : null;
}

/** The emails that must arrive, late if not at once, by what each is called in the log. */
const SURELY = { paid: 'that a plan was paid', failed: 'that a plan was not paid for', stopped: 'that a plan was stopped', again: 'that a plan was started again', remind: 'that a plan goes on', ended: 'that a plan was ended', returned: 'that a plan was ended early', owner: 'what the owner asked to be told' };

/** Whether one that waited is still so of `account`: nobody is told to change a card that has paid since, nor that they have stopped once they have started again. A payment stays paid. */
const STILL = {
  paid: () => true, failed: ({ pay }) => pay?.state === 'late', stopped: ({ pay }) => !['on', 'late'].includes(pay?.state), again: ({ pay }) => pay?.state === 'on', remind: ({ pay }, { next }) => pay?.state === 'on' && pay.until === next, ended: ({ pay }) => !['on', 'late', 'ends'].includes(pay?.state),
  returned: ({ pay }) => !['on', 'late', 'ends'].includes(pay?.state)
};

/** Those of which only the last is still so. */
const TURNS = ['stopped', 'again', 'returned'];

/** How long one waits before it is tried again, and how long it is kept: after two weeks it is news to nobody. */
const AGAIN_MS = 10 * 60_000, KEEP_MS = 14 * 86_400_000;

/**
 * Sends them, by `mail(message)`, each held to `budget` (MailBudget) by how much it matters. `accounts` says who wants which,
 * `letters` what they say, and `plan(account, most, place)` the cheapest plan with more than `most` reels (Till.more). `owner` (Owner, owner.mjs), where there is one,
 * is told of a new account and of what became of a payment, as these are where each is known. Each of its own calls is over when the email has gone, or cannot, and none ever throws.
 *
 * One about money that cannot go, as the day's emails have gone or Resend would not take it, is kept in the database (waiting/<id>: { at, account,
 * once, which, given, held }, and never an address) and sent as soon as it can be (look): on a busy day whoever paid, stopped or had a card refused was told nothing,
 * then or later (24 Dec 2026). So is one to the owner about something that needs them (`account` null).
 */
export class Post {
  constructor({ letters, accounts, mail, budget, secret, plan = () => null, owner = null, during = asItIs, now = () => Date.now(), log = () => {} }) {
    Object.assign(this, { letters, accounts, mail, budget, secret, plan, tells: owner, during, now, log });
    this.next = 0;      // when what waits is looked at again
    this.toldOf = '';   // the day the owner was last told that some wait
  }

  /** Sends `message` to `to` as `kind` of the day's (MailBudget), named `what` in the log: whether it went. Nobody waits for it, so the service stays awake until it has (`during`, keep-awake.mjs). */
  #send(...email) {
    return this.during('an email being sent', this.#sent(...email));
  }

  async #sent(to, message, kind, what) {
    let taken = null;
    try {
      taken = await this.budget.take(kind);
      if (!taken) { this.log(`post: ${what} was not sent: there is no room for it in today's emails`); return false; }
      await this.mail({ to, ...message });
      this.tells?.mailed(message.tag, 'sent', to);
      return true;
    } catch (err) {
      if (taken) await this.budget.refused(taken, err).catch(() => {});
      this.log(`post: ${what} could not be sent: ${err.message}`);
      return false;
    }
  }

  /**
   * Somebody new, `account`: told once what they have. One opened again after it was closed (`again`) is not; nor is an address a company only
   * said was theirs (`unchecked`), as anybody's may be typed there, until they have proved it (`proved`, Accounts.prove).
   */
  async welcome(account) {
    if (account.again || !(account.new || account.proved)) return false;
    if (account.new) this.tells?.joined(account);
    if (account.unchecked) return false;
    return this.#send(account.email, this.letters.welcome({ stops: stopsOf(this.secret, account.id) }), 'welcome', 'a welcome');
  }

  /** A reel of account `id`'s is made, asked for from `place`, in time zone `zone`: where it was the last its `allowance` had (Door.allowanceOf), they are told when more come, once a month at most, and never where they said no. */
  used(id, allowance, place = null, zone = null) {
    return this.during('an email being sent', this.#used(id, allowance, place, zone));
  }

  async #used(id, allowance, place, zone) {
    try {
      // where the next month's payment is late or on its way, nobody can say when more come, and an email about the card has gone
      if (!allowance?.most || allowance.period === 'day' || (allowance.period === 'paid' && allowance.until <= this.now()) || !(await this.accounts.usedUp(id, allowance))) return false;
      const account = await this.accounts.find(id), paying = allowance.period === 'paid';
      const back = paying ? allowance.until : periodEnds(allowance.period, this.now());
      return this.#send(account.email, this.letters.used({ most: allowance.most, more: allowance.then, back, zone: allowance.zone ?? zone, paying, plan: this.plan(account, allowance.most, place), stops: stopsOf(this.secret, id) }), 'other', 'that a month\'s reels are all made');
    } catch (err) {
      this.log(`post: whether a month's reels are all made could not be told: ${err.message}`);
      return false;
    }
  }

  /**
   * Something new (`given`, what letters.news says), called `name`, to everybody who asked for that and has not had it, one every `gap` ms:
   * { sent, left }. It stops after three in a row that did not go, as a day's room for them runs out, or Resend is down.
   */
  async news(name, given, { gap = 600 } = {}) {
    const all = await this.accounts.wanting(name);
    let sent = 0, missed = 0;
    for (const { id, email } of all) {
      if (await this.#send(email, this.letters.news({ ...given, stops: stopsOf(this.secret, id) }), 'other', 'something new')) {
        await this.accounts.hasHad(id, name);
        sent++;
        missed = 0;
      } else if (++missed === 3) break;
      await new Promise((done) => { setTimeout(done, gap); });
    }
    return { sent, left: all.length - sent };
  }

  /** The same to `to` alone, to look at, and counted as nothing. */
  trial(to, given) {
    return this.#send(to, { ...this.letters.news({ ...given, stops: 'nobody' }), tag: null }, 'other', 'a trial of something new');
  }

  /** To the site's owner, at `to`: what they asked to be told (`given`, what letters.owner says). What needs them (`now`) goes on while most emails have stopped, as it may be of that, and waits once all have; and the same said twice in a day, as by two copies of the service, goes once, but where it is of something else that happened (`once`, its own): a second card refused the same day was told in the first one's very words, and never came. */
  owner(to, given, { now = false, once = '' } = {}) {
    return now ? this.#surely({ to, which: 'owner', given }, once) : this.#send(to, { ...this.letters.owner(given), once }, 'other', 'what the owner asked to be told');
  }

  /** Whoever pays had stopped, and started again (Till.keep): told when the next is taken (`given`, letters.again), and counted for the owner, who is not told of it. */
  kept(account, given) {
    this.tells?.kept(account);
    return this.#pays(account, 'again', given);
  }

  /** Whoever pays is told that it goes on, before a payment they can still stop (`given`, letters.remind; Till.look). Nothing has happened, so the owner is not told. */
  remind(account, given) {
    return this.#pays(account, 'remind', given);
  }

  /** About money, to whoever pays: `which` is paid, failed, stopped, returned or ended, and `given` what it says. One that cannot go now goes later. */
  money(account, which, given) {
    this.tells?.paid(account, which, given);
    return this.#pays(account, which, given);
  }

  #pays(account, which, given) {
    const one = { to: account.email, account: account.id, which, given: { zone: account.pay?.zone ?? null, on: this.now(), ...given } };   // `on`, the day it is so
    return TURNS.includes(which) ? this.during('an email being sent', this.#overtake(account.id).then(() => this.#surely(one))) : this.#surely(one);
  }

  /** Lets go of what still waits to say that account `id` has stopped, or started again: they have done the other since, and are told of that. */
  async #overtake(id) {
    try {
      const { db } = this.accounts;
      for (const { id: one, data } of await db.having('waiting', 'at', ['account', 'which'])) if (data.account === id && TURNS.includes(data.which)) await db.remove(`waiting/${one}`);
    } catch (err) { this.log(`post: whether an email waits could not be read: ${err.message}`); }
  }

  /** To somebody who paid, whose `account` is closed now: its address is in no list any more, so this is not kept to go later, and the page says the same (closedSays, site/js/till.js). */
  closed(account, given) {
    return this.#send(account.email, this.letters.closed({ zone: account.pay?.zone, on: this.now(), ...given }), 'money', 'that a plan ended with its account');
  }

  /**
   * Sends one of the emails that must arrive, or keeps it to go later. `once` is this one's own, whatever it says, and goes with it however often it is tried: somebody who stopped, started again and stopped again within
   * a day was never told of the last, as it said the very words of the first, and Resend sends the same email only once a day (25 Dec 2026).
   */
  #surely(one, once = randomUUID()) {
    return this.during('an email being sent', this.#sent(one.to, { ...this.letters[one.which](one.given), once }, 'money', SURELY[one.which]).then((went) => went || this.#keep({ ...one, once })));
  }

  async #keep({ account = null, once, which, given: { card: _card, ...given } }) {   // a card's numbers are kept nowhere: one that goes later does without
    try {
      const now = this.now();
      await this.accounts.db.create(`waiting/${randomUUID()}`, { at: now, account, once, which, given, held: now + AGAIN_MS });
      this.log(`post: ${SURELY[which]} waits, and goes as soon as it can`);
      const day = new Date(now).toISOString().slice(0, 10);
      if (account && this.toldOf !== day && !(await this.budget.room('money'))) {
        this.toldOf = day;
        this.tells?.trouble('Emails about money wait', 'All of today\'s emails have gone, so whoever pays, stops or has a card refused is told tomorrow. It is time for the bigger email plan.');
      }
    } catch (err) {
      this.log(`post: ${SURELY[which]} could not be kept to go later: ${err.message}`);
    }
    return false;
  }

  /** Sends what waits, once it can go: asked with each request, as the service's clock may stop between them, and nearly always there is nothing. */
  look() {
    if (this.now() < this.next) return undefined;
    this.next = this.now() + AGAIN_MS;
    return this.during('an email that waited being sent', this.#late().catch((err) => this.log(`post: whether an email waits could not be read: ${err.message}`)));
  }

  /** Account `id`, or the one it has gone into since (stopMails, accounts.mjs), or null for one that is closed. */
  async #payer(id) {
    return await this.accounts.find(id) ?? this.accounts.find((await this.accounts.db.get(`accounts/${id}`))?.data.to);
  }

  async #late() {
    const { db } = this.accounts, all = await db.having('waiting', 'at');
    if (!all.length || !(await this.budget.room('money'))) return;
    for (const { id } of all.sort((a, b) => a.data.at - b.data.at)) {
      const doc = `waiting/${id}`, found = await db.get(doc), now = this.now();
      // one copy of the service sends each: whichever marks it first
      if (!found || found.data.held > now || !(await db.put(doc, { ...found.data, held: now + AGAIN_MS }, { version: found.version }))) continue;
      const { at, account, once, which, given } = found.data, payer = account && await this.#payer(account), to = account ? payer?.email : this.tells?.to;
      if (to && now - at < KEEP_MS && (!account || STILL[which](payer, given))) {
        if (!(await this.#sent(to, { ...this.letters[which](given), once }, 'money', SURELY[which]))) return;   // and the rest wait too
      }
      await db.remove(doc);
    }
  }
}
