// The Pixel Reel button: pressed, it asks for a reel about the page it was pressed on, and
// opens the reel's own page in a new tab beside it, where the reel is written and recorded
// while whoever pressed it watches. Only the page's address is sent: the browser lets the
// button see it (activeTab) only because the button was pressed on that page.
import { beginReel, SAYS, SayError } from './ask.js';

const board = document.getElementById('board'), says = document.getElementById('says'), again = document.getElementById('again'), go = document.getElementById('go');
let goTo = null;

/**
 * Shows what the button is doing: 'making', or 'sorry' with the words to say, Try again where
 * it may help, and a button to a page that can do what it cannot (`page`: { label, url }).
 */
function show(state, words = '', { offerAgain = false, page = null } = {}) {
  board.dataset.state = state;
  says.textContent = words;
  again.hidden = !offerAgain;
  goTo = page?.url ?? null;
  go.textContent = page?.label ?? '';
  go.hidden = !page;
}

async function make() {
  show('making');
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) throw new SayError(SAYS.notPage);
    const watch = await beginReel(tab.url ?? '');
    await chrome.tabs.create({ url: watch, index: tab.index + 1, openerTabId: tab.id });
    window.close();
  } catch (err) {
    const known = err instanceof SayError;
    show('sorry', known ? err.message : SAYS.failed, { offerAgain: !known || err.again, page: known ? err.go : null });
    if (!again.hidden) again.focus();
    else if (!go.hidden) go.focus();
  }
}

again.addEventListener('click', make);
go.addEventListener('click', async () => {
  await chrome.tabs.create({ url: goTo });
  window.close();
});
make();
