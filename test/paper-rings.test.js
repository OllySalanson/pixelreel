// The sheet a reel is printed on, and the line that nobody has checked it, while its page is open: another country chosen in the bar changed the number over the player and not the one that would be
// printed (Glasgow was given England's), and "Nobody has checked this reel yet." stayed after it had been (25 Dec 2026).
import assert from 'node:assert/strict';
import { it } from 'node:test';
import { UNCHECKED_SAYS } from '../site/js/official.js';
import { watching } from './watched.js';

const id = 'theprintedsheetrings01', said = (path) => globalThis.document.getElementById(path), sheet = () => said('sheet-official').textContent.replace(/\u00a0/g, ' ');
const reel = { title: 'Leaving a violent home', scenes: [1, 2, 3].map((n) => ({ title: `Part ${n}`, caption: 'You can ring.', say: `You can ring for help, ${n}.`, picture: { type: 'big', text: 'RING' } })) };
const clips = reel.scenes.map(({ say }, n) => ({ say, url: `/r/${id}/${n}.mp3` }));

it('prints the number of the country chosen in the bar, as the card over the player says it', async () => {
  const heard = [], keeps = { 'pixelreel-place': 'GB-ENG' }, localStorage = { getItem: (key) => keeps[key] ?? null, setItem() {}, removeItem() {} };
  const answer = (path) => (path.includes('/play.json') ? { state: 'ready', title: reel.title, reel, clips, moment: 'home', given: '', paper: { says: null, page: null, unchecked: false, moment: 'home' } } : {});
  await watching({ id, answer, browser: { localStorage, addEventListener: (name, run) => { if (name === 'place') heard.push(run); } } }, async ({ pass }) => {
    await pass(3000);
    assert.match(sheet(), /National Domestic Abuse Helpline: 0808 2000 247/);
    assert.match(said('sheet-official').textContent, /0808\u00a02000\u00a0247/, 'and no number is broken over two lines');
    keeps['pixelreel-place'] = 'GB-SCT';
    for (const run of heard) run(new Event('place'));
    assert.match(sheet(), /0800 027 1234/);
    assert.doesNotMatch(sheet(), /0808 2000 247/);
  });
});

it('takes "Nobody has checked this reel yet" away once it is checked, in sight and out of it, where there is no official page to give', async () => {
  let checked = false;
  const answer = (path) => (path.includes('/play.json') ? { state: checked ? 'ready' : 'recording', title: reel.title, moment: 'everyday', given: '', ...(checked ? { reel, clips } : { help: { says: null, page: null, unchecked: true } }) } : {});
  await watching({ id, answer }, async ({ pass }) => {
    const line = () => said('watch-help').querySelector('.watch-unchecked');
    await pass(3000);
    assert.deepEqual([line().textContent, line().classList.contains('is-done')], [UNCHECKED_SAYS, false]);
    assert.match(said('watch-help-says').textContent, /Nobody has checked/, 'said aloud, as it came while the page was open');
    checked = true;
    await pass(9000);
    assert.equal(line().classList.contains('is-done'), true);
    assert.equal(said('watch-help-says').textContent, '', 'nor found there afterwards by a screen reader');
  });
});
