// The owner's page as it is sent (/owner, owner.mjs; site/pages/owner.html): what they are told of, and how. Its script
// (site/js/owner.js) puts in what they chose, and joins this phone or computer. `picture(name, scale)` is spriteSvg of an everyday
// icon, as member.mjs is given it.
import { EVENING, KINDS } from './owner.mjs';

const WHEN = { each: 'Each time', day: 'Once a day', off: 'Off' };

/** An hour, as a clock on the wall has it. */
const hourSays = (hour) => (hour === 0 ? 'midnight' : hour === 12 ? 'midday' : `${hour % 12} ${hour < 12 ? 'am' : 'pm'}`);

const tick = (id, words, more = '') => `<label class="mynotes-more"><input type="checkbox" id="${id}"${more}><span class="mynotes-more-box" aria-hidden="true"></span><span>${words}</span></label>`;

const kindHtml = (kind, { name }) => `
      <div class="owner-kind" data-kind="${kind}">
        <fieldset class="pick" aria-labelledby="owner-${kind}">
          <h3 id="owner-${kind}">${name}</h3>
          ${Object.entries(WHEN).map(([when, words]) => `<label><input type="radio" name="when-${kind}" value="${when}"><span>${words}</span></label>`).join('\n          ')}
        </fieldset>
        ${tick(`email-${kind}`, `<span class="sr-only">${name}: </span>Email too`)}
      </div>`;

const hoursHtml = (id, words) => `<label class="owner-hour" for="${id}">${words} <select class="account-field" id="${id}">${Array.from({ length: 24 }, (nothing, hour) => `<option value="${hour}">${hourSays(hour)}</option>`).join('')}</select></label>`;

/** All of it but its heading. */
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
      <p class="you-small">Once a day is at ${hourSays(EVENING)}. Lots at once come as one alert.</p>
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
