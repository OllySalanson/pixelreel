// The pages an account has: its own (/you, site/pages/you.html), where the front door is on, and the plans (/plans,
// site/pages/plans.html), where there is a till behind it as well (pagesAt, site.mjs). Each is drawn whole here, and its script
// (site/js/you.js, till.js) puts in what is somebody's own. How many reels are left, and the plan they have, are put in before
// the page is first drawn, from what this device saw last (leftHere in site/js/door.js, boot.js), so nothing jumps.
// `escape` is escapeHtml (site.mjs), which this may not ask for itself, as site.mjs asks for this.
import { LATE_SAYS, WHO_AT, WHO_SAYS } from '../site/js/till.js';
import { ZONES } from '../site/js/zones.js';
import { WHY } from './numbers.mjs';

const tick = (id, words) => `<label class="mynotes-more"><input type="checkbox" id="${id}"><span class="mynotes-more-box" aria-hidden="true"></span><span>${words}</span></label>`;

/** Where a plan gives whoever pays for it an ending of their own (ending.mjs), its step (site/js/ownend.js): how their reels will end, drawn as the video draws it, and what to give for it. Its lines take more than may be kept (ENDING_MOST), so that what is too long is said and not cut. */
const OWN_END = `
    <div class="own-end" id="own-end" hidden>
      <h1 id="own-end-title" tabindex="-1">How your reels end</h1>
      <canvas id="own-end-look" role="img" aria-label="The last picture of your reels"></canvas>
      <form class="account-form" id="own-end-form">
        <label for="own-end-name" data-own-give>Name</label>
        <input data-own-give class="account-field" id="own-end-name" name="name" maxlength="200" autocomplete="organization" spellcheck="false">
        <label for="own-end-web" data-own-give>Web address</label>
        <input data-own-give class="account-field" id="own-end-web" name="web" maxlength="400" inputmode="url" autocomplete="url" autocapitalize="none" spellcheck="false">
        <div class="account-buttons" data-own-give>
          <button class="btn btn-paper" type="button" id="own-end-pick">Choose a logo</button>
          <button class="btn btn-paper" type="button" id="own-end-off" hidden>Take the logo off</button>
        </div>
        <input type="file" id="own-end-file" accept="image/*" aria-label="Logo" hidden>
        <p class="account-says" id="own-end-says" role="status"></p>
        <div class="account-buttons own-end-keys">
          <button class="btn btn-gold" type="submit" id="own-end-save">Save</button>
          <button class="btn btn-paper" type="button" id="own-end-back">Back</button>
        </div>
        <p class="you-small" id="own-end-small">For the reels you make from now on. Only use a name and a logo that are yours.</p>
      </form>
    </div>`;

/** One line of the account page: what it is and what it says, and at its end the key to it. `id` names its words for the key; `more` is said of the line itself. */
const line = ({ id, title, says = '', end = '', more = '', beside = '' }) => `
        <li${more}>
          <div><h2${id ? ` id="${id}"` : ''}>${title}</h2>${says}</div>${end && `
          <div class="you-ends">${end}</div>`}${beside}
        </li>`;
const key = (id, words, about, more = '') => `<button class="btn btn-paper btn-small" type="button" id="${id}"${about ? ` aria-describedby="${about}"` : ''}${more}>${words}</button>`;

/**
 * What Stop paying and Start paying again are described by: how what they pay stands, over them. Each press gives the keyboard to the
 * other key, so a screen reader reads out what it did: it read "Start paying again", and never that they had stopped (24 Dec 2026).
 */
const TOLD = 'you-plan';

/**
 * What the account page shows somebody signed in (`door`, Door.page), one list, a line for each thing with the key to it at its end. First how
 * many new reels are left and when more come, with, for somebody who pays for nothing, what more would cost and the way to it, shown only where
 * they could buy it (`data-more` on the root: leftHere in site/js/door.js). Whoever pays has how that stands instead, with the keys to change or
 * stop it, which two of eight saw where they were the fifth line down (24 Dec 2026), and lines
 * of their own (`data-paid`; startPlan in till.js), and is offered nothing. `reelie` is Reelie as an svg.
 */
export function youHtml(door, { reelie }) {
  const { free, till, counts } = door;
  return `<p class="account-says" id="you-lost" role="status"></p>
    <div id="you-cards">
      <ul class="you-list" role="list"${till ? ' id="till"' : ''}>${line({
    more: ' class="you-top"', id: 'you-band-title', title: `${free ? '<span data-left-says></span>' : '<span>As many new reels as you like</span>'}${till ? `<span id="you-late" hidden>${LATE_SAYS}</span>` : ''}`,
    says: `<p id="you-when" data-left-more></p>${till ? '<p id="you-plan" hidden></p><p class="you-offer"><span class="whole" data-plan-more></span> <span class="whole">Stop any time, in one press.</span></p><p class="account-says" id="till-says" role="status"></p>' : ''}`,
    end: till ? `<a class="btn btn-gold you-offer" id="you-offer" href="/plans">Get more reels</a>${key('till-keep', 'Start paying again', TOLD, ' hidden')}<a class="btn btn-paper btn-small" id="till-plans" href="/plans" hidden>Change plan</a>${key('till-stop', 'Stop paying', TOLD, ' hidden')}` : '',
    beside: `\n          ${heapSvg(reelie, { from: 60, to: 180 })}`
  })}${till && counts ? `
        <li id="till-why" hidden>
          <div><h2 id="till-why-title">Why did you stop?</h2><p>Press one, if you like.</p></div>
          <div class="you-whys" role="group" aria-labelledby="till-why-title">${Object.entries(WHY).map(([why, words]) => `<button class="btn btn-paper btn-small" type="button" data-why="${why}">${words}</button>`).join('')}</div>
        </li>` : ''}${till?.own ? line({
    more: ' id="own-end-line" hidden', id: 'own-end-line-title', title: 'Your name and logo', says: '<p id="own-end-line-says">At the end of your reels.</p>', end: key('own-end-key', 'Set it up', 'own-end-line-title', ' hidden')
  }) : ''}${line({
    id: 'you-reels-title', title: 'Your reels', says: '<ul class="you-reels" id="you-reels" role="list"></ul><p id="you-none" hidden>No reels yet.</p>',
    end: '<a class="btn btn-paper btn-small" id="you-all" href="/yours">See them all</a><a class="btn btn-paper btn-small" id="you-first" href="/#make" hidden>Make one</a>'
  })}${till ? line({ more: ' class="you-pays" id="till-card-line"', id: 'till-card-title', title: 'Card and receipts', end: key('till-card', 'Open', 'till-card-title') }) : ''}
        <li id="you-mail-line">
          <h2 id="you-emails-title">Emails</h2>
          <div id="you-emails">
            ${tick('mail-used', 'When my reels run out')}
            ${tick('mail-news', 'New things')}
          </div>
          <div id="you-unchecked" hidden>
            <p>We only email an address we have checked.</p>
            <button class="btn btn-gold btn-small" type="button" id="you-check">Check mine</button>
          </div>
          <p class="account-says" id="mail-says" role="status"></p>
        </li>${line({
    more: ' id="you-in-line"', id: 'you-email', title: '', says: '<p>You signed in <span id="you-way"></span>.</p><p class="account-says" id="you-says" role="status"></p>',
    end: `${key('you-out', 'Sign out')}${key('you-close', 'Close account')}`
  })}
        <li id="you-closing" hidden>
          <div class="you-card" role="group" aria-labelledby="you-closing-title">
            <h2 id="you-closing-title" tabindex="-1">Close your account?</h2>
            <p class="you-small" data-you-email></p>
            <div class="you-goes"><div><h3 id="you-goes-title">What goes</h3><ul id="you-goes" role="list" aria-labelledby="you-goes-title"></ul></div><div><h3 id="you-stays-title">What stays</h3><ul id="you-stays" role="list" aria-labelledby="you-stays-title"></ul></div></div>
            <p id="you-closing-back"></p>
            <div class="account-buttons">${key('you-yes', 'Yes, close it')}<button class="btn btn-gold btn-small" type="button" id="you-keep">Keep it</button></div>
            <p class="account-says" id="you-closing-says" role="status"></p>
          </div>
        </li>
      </ul>${whoHtml(till)}
    </div>${till?.own ? OWN_END : ''}`;
}

/** The quiet way to who sells, at the end of the terms, where those say (`who`, Till.page): never the name and address themselves. */
const whoHtml = (till) => (till?.who ? `\n      <p class="who-from"><a href="${WHO_AT}">${WHO_SAYS}</a></p>` : '');

/** Reelies stood in a heap under the stars, for more reels: where each stands, in picture pixels, and how much of the sky beside them is shown (`from` one side `to` the other). */
const HEAP = [[107, 2], [92, 12], [122, 12], [77, 22], [107, 22], [137, 22]];
function heapSvg(reelie, { from = 0, to = 240 } = {}) {
  const wide = 240, high = 52, inner = /<svg[^>]*>([\s\S]*)<\/svg>/.exec(reelie)[1];
  const stars = Array.from({ length: 46 }, (_, i) => `M${(i * 73 + 11) % wide} ${(i * 37 + 5) % high}h1v1h-1z`).join('');
  return `<svg viewBox="${from} 0 ${to - from} ${high}" width="${(to - from) * 2}" height="${high * 2}" shape-rendering="crispEdges" aria-hidden="true"><path fill="#7f93b8" d="${stars}"/>${HEAP.map(([x, y]) => `<g transform="translate(${x} ${y})">${inner}</g>`).join('')}</svg>`;
}

/**
 * What a reel is called on the plans page: a film to somebody signed out, who has not met a reel and took it for Instagram's or a
 * fishing rod's (24 Dec 2026), told of the name as they sign in (startPlans, site/js/till.js), and a reel to whoever has an account.
 */
const CALLED = '<span class="for-out">films</span><span class="for-in">reels</span>';

/**
 * The wall on the plans page: `there` small pictures from the picture bank, `across` in a row, each in a place `wide` by `high` with
 * a `gap` between, all in one picture, site/art/plan-wall.png (scripts/plan-wall.mjs draws it).
 */
export const PLAN_WALL = { there: 200, across: 20, wide: 24, high: 22, gap: 4 };

/** `count` of the wall's pictures, `across` in a row, from its `from`th on: each row a strip cut out of the one picture. */
function wallSvg(from, count, across) {
  const { there, wide, high, gap } = PLAN_WALL, right = wide + gap, down = high + gap, all = [PLAN_WALL.across * right - gap, there / PLAN_WALL.across * down - gap];
  const strips = Array.from({ length: Math.ceil(count / across) }, (_, row) => {
    const at = (from + row * across) % there, long = Math.min(across, count - row * across) * right - gap;
    return `<svg y="${row * down}" width="${long}" height="${high}" viewBox="${at % PLAN_WALL.across * right} ${Math.floor(at / PLAN_WALL.across) * down} ${long} ${high}"><image href="/site/art/plan-wall.png" width="${all[0]}" height="${all[1]}"/></svg>`;
  });
  const size = [across * right - gap, strips.length * down - gap];
  return `<svg class="wall-${across}" viewBox="0 0 ${size.join(' ')}" width="${size[0]}" height="${size[1]}">${strips.join('')}</svg>`;
}

/** The wall: a picture for each new reel `plans` give, up to the smallest plan's, then up to the next one's, twenty across, and ten on a phone. Nothing where there are not enough. */
function wallHtml(plans) {
  const sizes = [...new Set(plans.map(({ reels }) => reels))].sort((a, b) => a - b);
  if (sizes.at(-1) > PLAN_WALL.there) return '';
  const upTo = (reels, i) => {
    const before = sizes[i - 1] ?? 0, from = Math.ceil(before / PLAN_WALL.across) * PLAN_WALL.across;   // each begins a row of its own
    return `${[PLAN_WALL.across, PLAN_WALL.across / 2].map((across) => wallSvg(from, reels - before, across)).join('')}<p>${reels} ${CALLED}</p>`;
  };
  return `
      <div class="plans-wall" id="plans-wall" aria-hidden="true">${sizes.map(upTo).join('')}</div>`;
}

/**
 * The plans page's own part (`door`, Door.page): for somebody signed out, the free ones first, on their own, as the way in; then one list of what they have now and the plans on sale, each line its own key, how many reels that is
 * beside it, and the step before paying. Each plan is drawn at its first price (Till.page), with its price in every country it is sold in
 * (`data-prices`) and the time zones of each (`data-zones`), so that boot.js puts it right before the page is first drawn: in Ohio £1 became $2
 * as it was looked at (24 Dec 2026). till.js has the last word, once it has asked.
 */
export function plansHtml({ free, till }, { escape }) {
  const line = ({ reels, called = CALLED, period, price, more = '', end = '' }) => `<b>${reels}</b><p>new ${called} a ${period} <strong>${price}</strong>${more && ` <small>${more}</small>`}</p>${end}`;
  const offer = ({ id, reels, price, prices, own }) => `
        <li class="plan" data-plan="${escape(id)}"${prices ? ` data-prices="${escape(JSON.stringify(prices))}"` : ''}>${line({ reels, period: 'month', price: `<span data-price>${escape(price)}</span> a month`, more: own ? 'Your name and logo at the end. Made first when it is busy.' : '', end: `<button class="btn btn-gold" type="button" data-choose>Get ${reels}</button>` })}</li>`;
  return `<div id="plans-pick">
      <p class="account-says" id="plans-says" role="status"></p>
      <p class="plans-what for-out"><span class="whole">You ask a question.</span> <span class="whole">A short film answers it.</span></p>
      <div>
      <div class="plans-free for-out"><h2>${free.most} free a ${free.period}</h2><p>No card needed.</p><a class="btn btn-gold" href="/#make">Start free</a></div>
      <h2 class="plans-more for-out" id="plans-more">Want more?</h2>
      <ul class="plans" id="plans-list" role="list"${till.plans[0]?.prices ? ` data-zones="${escape(JSON.stringify(Object.fromEntries(Object.keys(till.plans[0].prices).map((country) => [country, ZONES[country]]))))}"` : ''}>
        <li class="plan for-in" id="plans-now" hidden data-styled>${line({ reels: `<span data-plan-most>${free.most}</span>`, called: 'reels', period: `<span data-plan-period>${free.period}</span>`, more: 'You have this now.', price: '<span data-plan-name>Free</span>' })}</li>${till.plans.map(offer).join('')}
      </ul>
      <div class="account-buttons">
        <button class="btn btn-gold" type="button" id="plans-card" hidden>Change card</button>
        <a class="btn btn-paper" id="plans-you" href="/you" hidden>Your account</a>
      </div>
      </div>
      <div class="plans-side">${wallHtml(till.plans)}
      <p class="plans-facts">Stop any time, in one press. Changed your mind? Email us in the first 14 days and you get it all back. You pay with Stripe, so we never see your whole card number.${till.who ? ` <a href="${WHO_AT}">${WHO_SAYS}</a>` : ''}</p>
      </div>
    </div>
    <div class="till-pay" id="till-pay" hidden>
      <h1 id="till-title" tabindex="-1"></h1>
      <ul class="till-days" id="till-days" role="list"></ul>
      <div class="till-more till-first">
        <p class="till-any">Stop any time, in one press.</p>
        <div class="till-more" id="till-facts"></div>
      </div>
      <label class="mynotes-more till-move" id="till-move" hidden><input type="checkbox" id="till-sure"><span class="mynotes-more-box" aria-hidden="true"></span><span><span id="till-sure-says"></span> <span class="you-small" id="till-sure-card"></span></span></label>
      <p class="account-says" id="till-says" role="status"></p>
      <div class="account-buttons">
        <button class="btn btn-gold" type="button" id="till-go">Pay</button>
        <button class="btn btn-gold" type="button" id="till-change" hidden>Change card</button>
        <a class="btn btn-gold" id="till-bank" target="_blank" rel="noopener" hidden>Go to the check</a>
        <button class="btn btn-paper" type="button" id="till-back">Back</button>
      </div>
      <div class="till-more">
        <p id="till-by"></p>${whoHtml(till) || '\n        <p class="you-small" id="till-seller" data-nosnippet></p>'}
      </div>
    </div>`;
}
