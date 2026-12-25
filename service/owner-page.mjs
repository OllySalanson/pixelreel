// The owner's page as it is sent (/owner, owner.mjs; site/pages/owner.html): their numbers, which site/js/numbers.js puts in, then what they
// are told of, and how. Its script (site/js/owner.js) puts in what they chose, and joins this phone or computer. `picture(name, scale)` is spriteSvg of an everyday
// icon, as member.mjs is given it.
import { EVENING, KINDS, whenOf } from './owner.mjs';
import { MAILS_A_DAY, mailsNear } from './accounts.mjs';
import { GAP_MOST } from './numbers.mjs';

const WHEN = { each: 'Each time', day: 'Once a day', off: 'Off' };

/** An hour, as a clock on the wall has it. */
const hourSays = (hour) => (hour === 0 ? 'midnight' : hour === 12 ? 'midday' : `${hour % 12} ${hour < 12 ? 'am' : 'pm'}`);

const tick = (id, words, more = '') => `<label class="mynotes-more"><input type="checkbox" id="${id}"${more}><span class="mynotes-more-box" aria-hidden="true"></span><span>${words}</span></label>`;

const kindHtml = (kind, { name, weekly = false }) => `
      <div class="owner-kind" data-kind="${kind}">
        <fieldset class="pick" aria-labelledby="owner-${kind}">
          <h3 id="owner-${kind}">${name}</h3>
          ${whenOf(kind).map((when) => `<label><input type="radio" name="when-${kind}" value="${when}"><span>${weekly && when === 'each' ? 'Mondays' : WHEN[when]}</span></label>`).join('\n          ')}
        </fieldset>
        ${tick(`email-${kind}`, `<span class="sr-only">${name}: </span>Email too`)}
      </div>`;

const hoursHtml = (id, words) => `<label class="owner-hour" for="${id}">${words} <select class="account-field" id="${id}">${Array.from({ length: 24 }, (nothing, hour) => `<option value="${hour}">${hourSays(hour)}</option>`).join('')}</select></label>`;

/** One number: what it is, how many, a line of the last 30 days under it, and a few small words. */
const numberHtml = (id, name, { line = true } = {}) => `
      <li class="owner-number"><h2>${name}</h2><strong id="n-${id}">-</strong>${line ? `<span class="owner-line" id="line-${id}" aria-hidden="true"></span>` : ''}<span class="you-small" id="small-${id}"></span></li>`;

const RANGES = { 1: 'Today', 7: '7 days', [GAP_MOST]: `${GAP_MOST} days` };

/** How many days the numbers are for. */
export const rangeHtml = () => `<fieldset class="pick owner-range"><legend class="sr-only">How long</legend>${Object.entries(RANGES).map(([days, words]) => `<label><input type="radio" name="range" value="${days}"${days === '7' ? ' checked' : ''}><span>${words}</span></label>`).join('')}</fieldset>`;

/** A table with a line for each thing: `heads` say what it is of, then what its figures are. One too wide for a phone, in big letters, moves sideways by itself (`owner-wide`). */
const tableHtml = (id, heads) => `<div class="owner-wide"><table class="owner-table" id="${id}"><thead><tr>${heads.map((head) => `<th scope="col">${head}</th>`).join('')}</tr></thead><tbody></tbody></table></div>`;

/** Who came, what they made, what it earned and cost, where they stopped on the way, what was behind it, whether a sent reel brings anybody, which place and which link brings people who pay, how far they get in the shop, and whether they come back: for today, 7 days or 30. */
export const numbersHtml = ({ mails = MAILS_A_DAY } = {}) => `<p class="account-says" id="numbers-lost" role="status"></p>
    <div class="owner-numbers" id="numbers" hidden>
    <ul class="owner-row owner-four">${numberHtml('came', 'People who came')}${numberHtml('reels', 'Reels made')}${numberHtml('joined', 'New accounts')}${numberHtml('paying', 'Paying now', { line: false })}
    </ul>
    <ul class="owner-row owner-money">${numberHtml('taken', 'Money in')}${numberHtml('spent', 'What reels cost')}${numberHtml('left', 'What is left', { line: false })}
    </ul>
    <p class="you-small">Money you give back is not taken off.</p>
    <section class="you-card owner-way" aria-labelledby="owner-way-title">
      <h2 id="owner-way-title">How far they got</h2>
      <ol id="owner-way"></ol>
    </section>
    <div class="owner-row owner-three">
      ${[['from', 'How new people found us'], ['topics', 'What reels were about'], ['failed', 'What went wrong']].map(([id, name]) => `<section class="you-card owner-most" aria-labelledby="most-${id}-title"><h2 id="most-${id}-title">${name}</h2><ol id="most-${id}"></ol></section>`).join('\n      ')}
    </div>
    <section class="you-card owner-way" aria-labelledby="owner-sent-title">
      <h2 id="owner-sent-title">Does a sent reel bring people?</h2>
      <p class="owner-answer" id="sent-says"></p>
      <ol id="owner-sent"></ol>
      <p class="you-small">Your own reels are left out. So are reels made in Claude: there, whoever made one looks the same as whoever was sent it.</p>
    </section>
    <section class="you-card owner-way" aria-labelledby="owner-watched-title">
      <h2 id="owner-watched-title">Do people watch to the end?</h2>
      <p class="owner-answer" id="watched-says"></p>
      <ol id="owner-watched"></ol>
      ${[['topic', 'About'], ['length', 'How long'], ['voice', 'Read by']].map(([by, name]) => tableHtml(`owner-by-${by}`, [name, 'Played', 'To the end', 'Sent', 'Made again'])).join('\n      ')}
      <p class="you-small">Each reel once for each phone or computer, by whoever made it or was sent it.</p>
    </section>
    <section class="you-card" aria-labelledby="owner-ways-title">
      <h2 id="owner-ways-title">Which place brings people who pay?</h2>
      <p class="owner-answer" id="ways-says"></p>
      ${tableHtml('owner-ways', ['Place', 'New', 'Accounts', 'Paid'])}
      <h3 id="owner-links-title">Your links</h3>
      ${tableHtml('owner-links', ['Link', 'People', 'Accounts', 'Paid'])}
      <p class="you-small">Give each post, advert or email a link of its own. Its line here says how many people it brought.</p>
      <form class="owner-link" id="link-make" novalidate>
        <label for="link-name">What is it for? Such as: Reddit post, 28 December</label>
        <input class="account-field" id="link-name" type="text" maxlength="60" autocomplete="off">
        <button class="btn btn-gold btn-small">Make a link</button>
      </form>
      <p class="owner-made" id="link-made" hidden><strong id="link-is"></strong> <button class="btn btn-gold btn-small" type="button" id="link-copy">Copy</button></p>
      <p class="account-says" id="link-says" role="status"></p>
    </section>
    <section class="you-card owner-way" aria-labelledby="owner-shop-title">
      <h2 id="owner-shop-title">How far do people get in the shop?</h2>
      <p class="owner-answer" id="shop-says"></p>
      <ol id="owner-shop"></ol>
    </section>
    <section class="you-card owner-way" aria-labelledby="owner-used-title">
      <h2 id="owner-used-title">What do people do after their last free reel?</h2>
      <p class="owner-answer" id="used-says"></p>
      <ol id="owner-used"></ol>
    </section>
    <section class="you-card" aria-labelledby="owner-waits-title">
      <h2 id="owner-waits-title">How long do people wait for a reel?</h2>
      <p class="owner-answer" id="waits-says"></p>
      ${tableHtml('owner-waits', ['On', 'Reels', 'Middle wait', 'Slowest tenth'])}
      <p class="you-small">From pressing Make it until it can be played. Reels that were ready already are left out, and people who left the page while they waited. A dash means too few people to say yet.</p>
      <h3 id="owner-wrong-title">What broke</h3>
      <p class="owner-answer" id="wrong-says"></p>
      ${tableHtml('owner-wrong', ['Where', 'Phone', 'Computer'])}
      <p class="you-small">How many people met it, each once a day.</p>
    </section>
    <section class="you-card" aria-labelledby="owner-weeks-title">
      <h2 id="owner-weeks-title">Do they come back?</h2>
      <p class="owner-answer" id="weeks-says"></p>
      ${tableHtml('owner-weeks', ['Joined', 'People', '1 week later', '4 weeks later'])}
      <p class="you-small" id="weeks-small">How many made a reel then. The last eight weeks, whatever is chosen at the top.</p>
      <h3 id="owner-each-title">Reels each, in 30 days</h3>
      ${tableHtml('owner-each', ['Account', 'People', 'Reels', 'Each'])}
      <p class="you-small">Of the people who made one.</p>
    </section>
    <section class="you-card" aria-labelledby="owner-lasting-title">
      <h2 id="owner-lasting-title">Is the money lasting?</h2>
      <p class="owner-answer" id="lasting-says"></p>
      ${tableHtml('owner-months', ['Month', 'Money in', 'New', 'Stopped', 'Card failed'])}
      ${tableHtml('owner-why', ['Why they stopped', 'People'])}
      <p class="you-small">Before Stripe's fees. Money you give back is not taken off.</p>
    </section>
    <section class="you-card owner-mails" aria-labelledby="owner-mails-title">
      <h2 id="owner-mails-title">Are there enough emails?</h2>
      <p class="owner-answer" id="mails-says"></p>
      <span class="owner-line" id="line-mails" aria-hidden="true"></span>
      <p class="you-small">The last ${GAP_MOST} days. Emails that come to you count too. Once ${mails.toLocaleString('en-GB')} have gone, new people can only join with Google until the next day. You get an alert at ${mailsNear(mails).map((many) => many.toLocaleString('en-GB')).join(' and at ')}: if those come often, it is time for the bigger email plan.</p>
      <h3 id="owner-letters-title">What became of them</h3>
      <p class="owner-answer" id="letters-says"></p>
      ${tableHtml('owner-letters', ['Email', 'Sent', 'Arrived', 'Came back', 'Used'])}
      <p class="you-small">Used: its button was pressed, or its number typed.</p>
    </section>
    <p class="you-small" id="numbers-small"></p>
    </div>`;

/** What they are told of, and how. */
export const ownerHtml = () => `<p class="account-says" id="owner-lost" role="status"></p>
    <div class="owner-all" id="owner-all">
    <section class="you-card owner-here" aria-labelledby="owner-here-title">
      <h2 id="owner-here-title">On this <span id="owner-device">computer</span></h2>
      <p id="owner-here" role="status">One moment.</p>
      <div class="account-buttons">
        <button class="btn btn-gold btn-big" type="button" id="owner-on" hidden>Turn on alerts</button>
        <button class="btn btn-gold btn-small" type="button" id="owner-try" hidden>Try it</button>
        <button class="btn btn-paper btn-small" type="button" id="owner-off" hidden>Turn off</button>
        <a class="btn btn-gold btn-small" id="owner-app" href="/app" hidden>Show me how</a>
      </div>
      <p class="account-says" id="owner-says" role="status"></p>
    </section>
    <section class="you-card owner-kinds" aria-labelledby="owner-kinds-title">
      <h2 id="owner-kinds-title">Tell me about</h2>${Object.entries(KINDS).map(([kind, one]) => kindHtml(kind, one)).join('')}
      <p class="you-small">Once a day is at ${hourSays(EVENING)}. Your week comes on Mondays, at half past nine. Lots at once come as one alert.</p>
      <p class="account-says" id="owner-kinds-says" role="status"></p>
    </section>
    <section class="you-card" aria-labelledby="owner-quiet-title">
      <h2 id="owner-quiet-title">Quiet hours</h2>
      ${tick('quiet-on', 'No alerts at night')}
      <div class="owner-hours" id="quiet-hours">${hoursHtml('quiet-from', 'From')}${hoursHtml('quiet-to', 'to')}</div>
      <p class="you-small">What happens then waits until they are over.</p>
      <p class="account-says" id="owner-quiet-says" role="status"></p>
    </section>
    </div>`;
