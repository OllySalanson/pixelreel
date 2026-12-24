// The ways to join Pixel Reel, in the account panel (accountPanelHtml, site.mjs; site/js/door.js), where the front door is on: a
// button for each company somebody may sign in with (ways.mjs), and what they agree to under the email's own way in.
import { COMPANIES, offerSays } from '../site/js/door.js';

/** Each company's own mark, as it gives it out, never recoloured or redrawn, as each one's rules for a button of a site's own say. */
const MARKS = {
  google: '<svg class="join-mark" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',
  facebook: '<svg class="join-mark" viewBox="0 0 1024 1024" aria-hidden="true"><path fill="#1877f2" d="M1024 512C1024 229.23 794.77 0 512 0S0 229.23 0 512c0 255.55 187.23 467.37 432 505.78V660H302V512h130V399.2C432 270.88 508.44 200 625.39 200c56 0 114.61 10 114.61 10v126h-64.56c-63.6 0-83.44 39.47-83.44 80v96h142l-22.7 148H592v357.78c244.77-38.41 432-250.23 432-505.78z"/><path fill="#fff" d="M711.3 660 734 512H592v-96c0-40.49 19.84-80 83.44-80H740V210s-58.59-10-114.61-10C508.44 200 432 270.88 432 399.2V512H302v148h130v357.78a517.58 517.58 0 0 0 160 0V660z"/></svg>',
  microsoft: '<svg class="join-mark" viewBox="0 0 21 21" aria-hidden="true"><path fill="#f25022" d="M0 0h10v10H0z"/><path fill="#7fba00" d="M11 0h10v10H11z"/><path fill="#00a4ef" d="M0 11h10v10H0z"/><path fill="#ffb900" d="M11 11h10v10H11z"/></svg>'
};

const button = (way, id = '') => `
        <a class="btn join-way"${id} data-way="${way}" href="/account/${way}">${MARKS[way]}<span>Continue with ${COMPANIES[way]}</span></a>`;

/** A button for each company switched on (`ways`, Door.page), all as big as each other, and the word between them and the email. */
export function companiesHtml(ways = []) {
  if (!ways.length) return '';
  return `
      <div class="account-companies" id="account-companies">${ways.map((way) => button(way, ` id="account-${way}"`)).join('')}
        <p class="join-or"><span>or</span></p>
      </div>`;
}

/**
 * Asked beside the last reel somebody may make without an account (`data-last`, boot.js), where the box that asks more about it
 * would be, as it starts to play: what joining gives (`free`, Door.page), and the same ways in, to press there and then.
 */
export const askHtml = ({ ways = [], free = null }, { picture }) => `
  <div class="mynotes-ask" id="mynotes-ask">
    <h2 class="mynotes-title" id="mynotes-ask-title">Make another?</h2>
    <p class="mynotes-ask-says">${offerSays(free)}</p>
    <div class="account-companies">${ways.map((way) => button(way)).join('')}
        <button class="btn join-way" type="button" data-open="account" aria-haspopup="dialog">${picture('letter')}<span>Use my email</span></button>
    </div>
    <p class="join-small">No password, and no card. We only ask for your email address.</p>
  </div>`;

/** Whether they want emails about new things, never ticked for them; and what joining asks of them and what it does not do. */
export const joiningHtml = () => `
      <div class="account-joining" id="account-joining">
        <label class="mynotes-more account-news"><input type="checkbox" id="account-news"><span class="mynotes-more-box" aria-hidden="true"></span><span>Email me about new things</span></label>
        <p class="join-small">No password<span class="join-no-card">, and no card</span>. We only ask for your email address. We never post for you. By joining you agree to our <a href="/terms">terms</a>. <a href="/privacy">What we keep</a>.</p>
      </div>`;
