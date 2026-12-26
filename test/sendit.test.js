// Send it, under a made reel and at its end (site/js/sendit.js): a phone's own way of sending things, with the reel as a
// video once the page has it, and on a computer the link copied at once and a panel saying so, with the other ways on.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it, mock } from 'node:test';
import { sitePage } from '../service/site.mjs';
import { linkParts, panelWords, sendLinks, shareReel, startSendIt } from '../site/js/sendit.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const URL_ = 'https://pixelreel.pro/r/AbCdEfGhIjKlMnOpQrStUv';
const page = sitePage('reel', 'https://reels.example', { path: '/r/AbCdEfGhIjKlMnOpQrStUv', values: { reelid: 'AbCdEfGhIjKlMnOpQrStUv', reeltitle: 'Tea', reelwho: 'Peter', reelstate: 'ready', here: 'on' } });
const panel = /<dialog class="send" id="send"[\s\S]*?<\/dialog>/.exec(page)?.[0] ?? '';

describe('Send it', () => {
  it('hands a phone the video, with the reel\'s words and link, where the page has it, and the link where it has not', async () => {
    const handed = [];
    const share = async (what) => { handed.push(what); };
    const file = { name: 'Pixel Reel.mp4' };
    assert.equal(await shareReel('Tea', URL_, { share, file }), 'video');
    assert.deepEqual(handed.pop(), { files: [file], title: 'Tea', text: `Tea, as a pixel reel. Press Play. ${URL_}` }, 'the link in the words, as a file\'s share has no other place for it everywhere');
    assert.equal(await shareReel('Why do cats purr?', URL_, { share }), 'shared');
    assert.deepEqual(handed.pop(), { title: 'Why do cats purr?', text: 'Why do cats purr? A pixel reel. Press Play.', url: URL_ });
  });

  it('knows when they changed their mind, and when the phone would not open its way of sending', async () => {
    const refuse = (name) => async () => { throw new DOMException('no', name); };
    assert.equal(await shareReel('Tea', URL_, { share: refuse('AbortError') }), 'stopped');
    assert.equal(await shareReel('Tea', URL_, { share: refuse('NotAllowedError'), file: {} }), 'failed', 'then the link is copied, and the panel opens');
    assert.equal(await shareReel('Tea', URL_, { share: refuse('DataError'), file: {} }), 'failed');
  });

  it('leads to WhatsApp and an email with the reel\'s words and its link', () => {
    const { whatsapp, email } = sendLinks('Tea & cake?', URL_);
    assert.equal(whatsapp, `https://wa.me/?text=${encodeURIComponent(`Tea & cake? A pixel reel. Press Play. ${URL_}`)}`);
    assert.equal(new URL(whatsapp).searchParams.get('text'), `Tea & cake? A pixel reel. Press Play. ${URL_}`, 'an & in the title is the title\'s');
    assert.match(email, /^mailto:\?subject=Tea%20%26%20cake%3F&body=/);
    assert.equal(decodeURIComponent(email.split('&body=')[1]), `Tea & cake? A pixel reel. Press Play.\n\n${URL_}`);
  });

  it('says in its panel that the link was copied, or where it was not, what the link is', () => {
    assert.deepEqual(panelWords('copied'), { title: 'Link copied', says: '' });
    assert.deepEqual(panelWords('failed'), { title: 'Send it', says: 'That did not copy. The link is:' });
  });

  it('shows the link itself under the panel\'s name, copied or not', () => {
    // round U5: "Link copied? Copied where?" (Maureen), "Copied what? It doesn't show me the link" (Dev)
    assert.match(panel, /<p class="send-says" id="send-says" role="status"><\/p>\s*<p class="send-link" id="send-link" translate="no"><\/p>/);
    assert.match(read('site/js/sendit.js'), /if \(link\) link\.replaceChildren\(\.\.\.linkParts\(url\(\)\)\.map\(/, 'the reel\'s own address, never its key');
    assert.deepEqual(linkParts('https://pixelreel.pro/r/AbCd'), ['https://pixelreel.pro/r/', 'AbCd'], 'broken, if at all, before its name');
    for (const whole of ['https://pixelreel.pro/r/', 'AbCd', '']) assert.deepEqual(linkParts(whole), [whole], 'one with no name after its last slash, or no slash, is one part');
    const css = read('site/css/site.css');
    assert.match(css, /\n\.send-link \{[^}]*overflow-wrap: anywhere;[^}]*user-select: all; \}/, 'whole, and selected whole with one press');
  });

  it('is at the reel\'s end and under it, its panel on the page with the other ways on', () => {
    assert.equal((page.match(/<button class="btn btn-gold" type="button" data-send-it data-send="Tea">Send it<\/button>/g) ?? []).length, 2);
    // by "Pay £84.10", "Send it" read as sending the money, or the letter: eight made-up readers of eight (25 Dec 2026)
    const ofPaper = sitePage('reel', 'https://reels.example', { values: { reelid: 'AbCdEfGhIjKlMnOpQrStUv', reeltitle: 'Tea', reelstate: 'ready', here: 'on', ownpaper: true } });
    assert.deepEqual([...ofPaper.matchAll(/data-send-it data-send="Tea">([^<]*)</g)].map(([, says]) => says), ['Send this reel', 'Send this reel'], 'of somebody\'s own paper, what is sent is said');
    assert.doesNotMatch(/<section class="watch sky"[\s\S]*?<\/section>/.exec(page)[0], />Copy link</, 'Copy link is an example\'s, and the theatre\'s');
    assert.match(panel, /^<dialog class="send" id="send" aria-labelledby="send-title" aria-describedby="send-says">/);
    assert.match(panel, /<h2 id="send-title">Link copied<\/h2>\s*<button class="btn btn-paper btn-small" type="button" data-close>Close<\/button>/);
    assert.match(panel, /<p class="send-says" id="send-says" role="status"><\/p>/);
    const rows = [...panel.matchAll(/<(a|button) [^>]*data-send-by="([a-z]+)"[^>]*>(<svg class="px"[\s\S]*?<\/svg>)<span>([^<]+)<\/span><\/\1>/g)].map(([, , by, , words]) => [by, words]);
    assert.deepEqual(rows, [['whatsapp', 'WhatsApp'], ['email', 'Email'], ['video', 'Download video'], ['print', 'Print the pictures'], ['website', 'Put it on my website']]);
    assert.match(panel, /<a href="https:\/\/wa\.me\/" target="_blank" rel="noopener" data-send-by="whatsapp">/, 'its own tab, the reel still here');
    assert.match(panel, /<button type="button" data-send-by="video" hidden>/, 'shown once the reel is made (sendit.js)');
    assert.match(panel, /<button type="button" data-send-by="print" hidden>/, 'shown once the page has drawn its pictures');
    // Put it on my website too, as its own button under the reel does it: on a laptop that was a scroll under the box
    // beside the reel, and Rachel, who made her reel for her own website, looked for it here (flow round 1216f)
    assert.match(panel, /<button type="button" data-send-by="website" hidden>/, 'shown where the page has that button (sendit.js)');
    const sendit = read('site/js/sendit.js');
    assert.match(sendit, /const site = panel\.querySelector\('\[data-send-by="website"\]'\), onSite = holder\.querySelector\('button\[data-website\]'\);/);
    assert.match(sendit, /if \(site\) site\.hidden = !onSite \|\| onSite\.hidden \|\| 'care' in holder\.dataset;/);
    assert.match(sendit, /site\?\.addEventListener\('click', \(\) => \{\n\s+panel\.close\(\);\n\s+onSite\?\.click\(\);\n\s+\}\);/, 'its own panel in this one\'s place, the code copied at the same press');
    // the code for a phone's camera, of the reel's own address, never its key: shown only where there is a mouse (.scan)
    assert.match(panel, /<div class="scan send-scan">\s*<svg class="qr"[^>]* aria-label="A QR code\. It opens this page on a phone\.">/);
    assert.match(panel, /<h3>Watch it on your phone<\/h3>\s*<p>Point its camera at this square\.<\/p>/);
  });

  it('is woken on a made reel\'s page by its own script, and the older Copy link\'s leaves it be', () => {
    const watch = read('site/js/watch.js'), main = read('site/js/main.js'), sendit = read('site/js/sendit.js');
    assert.match(watch, /startSendIt\(holder, \{ leaveFull: \(\) => player\.leaveFull\(\) \}\);/, 'out of full screen, for the panel to be seen');
    assert.doesNotMatch(main, /startVideo/, 'Share video is Send it\'s now');
    // the link it sends is the reel's own address: the key after it, which only its maker has, never goes
    assert.match(sendit, /const url = \(\) => location\.origin \+ location\.pathname;/);
    // the video is had before the press (the phone below shows when): a phone opens its way only straight after one
    assert.match(sendit, /if \(share && sharesFiles\(\)\) \{/);
    // on a phone, the phone's own way first, and the panel only if it fails; on a computer, the link copied, then the panel
    assert.match(sendit, /if \(share\) \{\n[\s\S]*? {8}const how = await shareReel\(title\(\), url\(\), \{ share, file: unsure \? null : file \}\);[\s\S]*?if \(how !== 'failed'\) return;\n {6}\}\n {6}const how = \(await copyText\(url\(\)\)\) \? 'copied' : 'failed';/);
  });

  it('is the menu\'s panel, from the same side, its rows the menu\'s, its words never in gold on its paper', () => {
    const css = read('site/css/site.css');
    assert.match(css, /\n\.send \{ position: fixed;/);
    assert.match(css, /\n\.send-in \{ --pad: 1\.5rem;/);
    assert.match(panel, /<div class="menu-list send-list">/);
    assert.match(css, /\n\.send-says \{ max-width: none; font-weight: 700; overflow-wrap: anywhere; \}/, 'a link it could not copy breaks where it must');
    assert.match(css, /\n\.send-says:empty \{ display: none; \}/);
  });

  describe('on a phone that sends files, its video had before Send it is pressed', () => {
    // A made reel's page on a phone, with nothing pressed on it: the reel plays by itself, and its video is made after
    // its voice. `videoFrom` is the answer of play.json that first names the video, and `uprightFrom` the one made for a phone held upright:
    // with neither `agent` nor that it is a tablet, which is handed the wide one.
    function phone({ videoFrom, uprightFrom = null, agent = '', first = 'none' }) {
      const was = { document: globalThis.document, navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'), matchMedia: globalThis.matchMedia,
        fetch: globalThis.fetch, location: globalThis.location, addEventListener: globalThis.addEventListener };
      const win = new EventTarget(), page = new EventTarget(), shared = [], asked = [];
      const thing = () => Object.assign(new EventTarget(), { hidden: true, dataset: {}, textContent: '' });
      const panel = Object.assign(thing(), { querySelector: () => thing(), showModal() {} });
      const held = { send: panel, 'send-title': thing(), 'send-says': thing(), 'send-link': thing() };
      globalThis.document = Object.assign(page, { hidden: false, title: 'Tea', getElementById: (id) => held[id] ?? null });
      Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: agent, share: async (what) => { shared.push(what); }, canShare: () => true } });
      globalThis.matchMedia = () => ({ matches: true });
      globalThis.location = new URL('https://pixelreel.pro/r/AbCd');
      globalThis.addEventListener = win.addEventListener.bind(win);
      let plays = 0, film = 'https://pixelreel.pro/r/AbCd/video.mp4', reached = true;
      globalThis.fetch = async (url, { method = 'GET' } = {}) => {
        asked.push(method === 'GET' ? url : `${method} ${url}`);
        if (url === '/r/AbCd/play.json') {
          if (!reached) throw new TypeError('no signal');
          plays += 1;
          const upright = uprightFrom === null ? {} : plays >= uprightFrom && (videoFrom === null || asked.includes('POST /r/AbCd/upright?ahead')) ? { upright: 'https://pixelreel.pro/r/AbCd/upright.mp4' } : { uprightState: videoFrom === null || asked.includes('POST /r/AbCd/upright?ahead') ? 'queued' : first };
          return Response.json({ state: 'ready', ...(film && videoFrom !== null && plays >= videoFrom ? { video: film } : { videoState: videoFrom === null ? 'none' : 'queued' }), ...upright });
        }
        if (url === '/r/AbCd/video.mp4') return new Response('an mp4');
        if (url === '/r/AbCd/video.mp4?v=2') return new Response('a new mp4');
        if (url === '/r/AbCd/upright.mp4') return new Response('an upright mp4');
        return new Response('', { status: 404 });
      };
      const button = Object.assign(new EventTarget(), { dataset: { send: 'Tea' } });
      const holder = Object.assign(new EventTarget(), { dataset: { watch: 'AbCd', state: 'writing' }, querySelectorAll: () => [button], querySelector: () => null });
      mock.timers.enable({ apis: ['setTimeout', 'Date'] });
      startSendIt(holder);
      const settle = () => new Promise((done) => setImmediate(done));
      return {
        filmed: () => 'filmed' in holder.dataset,   // whether the page knows that its video has gone to somebody (line.js)
        reach: (on) => { reached = on; },
        film: (now) => { film = now; },   // where the film is, or null while it is made again with a line changed
        wanted: () => asked.filter((url) => url === 'POST /r/AbCd/video').length,
        asked: () => asked.filter((url) => url.endsWith('play.json')).length,
        every: () => asked.filter((url) => !url.endsWith('play.json')),
        tell: async (what) => { holder.dispatchEvent(new Event(what)); await settle(); await settle(); },
        wait: async (ms) => { for (let gone = 0; gone < ms; gone += 1000) { mock.timers.tick(1000); await settle(); await settle(); } },
        hide: async (hidden) => { page.hidden = hidden; page.dispatchEvent(new Event('visibilitychange')); await settle(); await settle(); },
        // pressed by a finger, it is a click; with no pointerdown before it, nothing pressed has fetched the video
        names: (...marks) => { for (const mark of ['named', 'care']) if (marks.includes(mark)) holder.dataset[mark] = ''; else delete holder.dataset[mark]; },
        sendIt: async () => { button.dispatchEvent(new Event('click')); await settle(); await settle(); return shared.at(-1); },
        done: () => {
          mock.timers.reset();
          if (was.navigator) Object.defineProperty(globalThis, 'navigator', was.navigator); else delete globalThis.navigator;
          Object.assign(globalThis, { document: was.document, matchMedia: was.matchMedia, fetch: was.fetch, location: was.location, addEventListener: was.addEventListener });
        }
      };
    }

    it('says a reel\'s name in the message only where the service says that it may be named, as the link\'s own picture does', async () => {
      const page = phone({ videoFrom: null });
      try {
        await page.tell('reelready');
        const said = async (...marks) => { page.names(...marks); const { title, text } = await page.sendIt(); return [title, text.replace(/ https:.*/, '')]; };
        assert.deepEqual(await said(), ['Pixel Reel', 'A pixel reel. Press Play.'], 'an eviction letter\'s, a worry, and any that nobody has judged yet');
        assert.deepEqual(await said('named'), ['Tea', 'Tea, as a pixel reel. Press Play.']);
        assert.deepEqual(await said('named', 'care'), ['Pixel Reel', 'A pixel reel. Press Play.'], 'nor one whose page has said who to ring');
      } finally {
        page.done();
      }
    });

    it('hands over the video at the first Send it after a reel that played by itself, its video made after its voice', async () => {
      const page = phone({ videoFrom: 2 });
      try {
        await page.tell('reelplay');   // made, the reel plays by itself while Peter records it, with nothing pressed
        assert.equal(page.asked(), 0, 'nothing to ask for until it is ready');
        await page.tell('reelready');
        assert.equal(page.asked(), 1, 'asked as soon as it is ready: the video is not made yet');
        await page.wait(15000);
        assert.equal(page.asked(), 2, 'and asked again, by itself');
        const handed = await page.sendIt();
        assert.equal(handed.files?.length, 1, `the video, not only the link: ${JSON.stringify(handed)}`);
        assert.deepEqual([handed.files[0].name, handed.files[0].type], ['Pixel Reel.mp4', 'video/mp4']);
        await page.wait(60000);
        assert.equal(page.asked(), 2, 'once it is had, never again');
      } finally {
        page.done();
      }
    });

    it('asks once more as the reel ends, where Send it is, and never while the page is out of view', async () => {
      const page = phone({ videoFrom: 3 });
      try {
        await page.tell('reelplay');
        await page.tell('reelready');
        await page.hide(true);
        await page.wait(60000);
        assert.equal(page.asked(), 1, 'not asked for while the phone shows something else');
        await page.hide(false);
        assert.equal(page.asked(), 2, 'asked again as soon as it is back');
        await page.tell('reelend');
        assert.equal(page.asked(), 3, 'and at the end, at once');
        assert.equal((await page.sendIt()).files?.length, 1);
      } finally {
        page.done();
      }
    });

    // a reader of the code, 25 Dec 2026: they put a wrong time right on their computer, and the phone went on sending the film it had, wrong time and all
    it('drops the film it has where a line was changed on another device while the page was out of view, and sends the new one once it is made', async () => {
      const page = phone({ videoFrom: 1 });
      try {
        await page.tell('reelplay');
        await page.tell('reelready');
        assert.equal(page.filmed(), false);
        assert.equal((await page.sendIt()).files?.length, 1);
        assert.equal(page.filmed(), true);
        await page.hide(true);
        await page.hide(false);
        assert.deepEqual([page.asked(), (await page.sendIt()).files?.length, page.every().length], [2, 1, 1], 'the same film is asked about, and not had again');
        await page.hide(true);
        page.film(null);
        await page.hide(false);
        assert.deepEqual([(await page.sendIt()).files, (await page.sendIt()).url], [undefined, 'https://pixelreel.pro/r/AbCd'], 'the link, which has the new words');
        page.film('https://pixelreel.pro/r/AbCd/video.mp4?v=2');
        await page.wait(20000);
        assert.equal(await (await page.sendIt()).files[0].text(), 'a new mp4');
      } finally {
        page.done();
      }
    });

    it('sends the link while it cannot say yet whether the film it has is from before a line was changed, and asks again', async () => {
      const page = phone({ videoFrom: 1 });
      try {
        await page.tell('reelplay');
        await page.tell('reelready');
        await page.hide(true);
        page.reach(false);
        await page.hide(false);
        assert.equal((await page.sendIt()).url, 'https://pixelreel.pro/r/AbCd');
        page.reach(true);
        await page.wait(20000);
        assert.equal((await page.sendIt()).files?.length, 1, 'the same film, as nothing was changed');
        assert.equal(page.every().filter((url) => url.endsWith('.mp4')).length, 1, 'not had again');
      } finally {
        page.done();
      }
    });

    it('asks for a video still waiting its turn when Send it is pressed, and sends the link meanwhile', async () => {
      const page = phone({ videoFrom: 2 });
      try {
        await page.tell('reelplay');
        await page.tell('reelready');
        assert.equal(page.wanted(), 0, 'watching is not asking for it');
        assert.equal((await page.sendIt()).url, 'https://pixelreel.pro/r/AbCd');
        assert.equal(page.wanted(), 1);
        await page.wait(15000);
        assert.equal((await page.sendIt()).files?.length, 1, 'the video goes the next time');
        assert.equal(page.wanted(), 1, 'and is not asked for again');
      } finally {
        page.done();
      }
    });

    const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1 Mobile/15E148 Safari/604.1';

    it('hands a phone the film made for one held upright, made with the voice of a reel begun on a phone', async () => {
      const page = phone({ videoFrom: null, uprightFrom: 2, agent: IPHONE });
      try {
        await page.tell('reelplay');
        await page.tell('reelready');
        assert.deepEqual(page.every(), [], 'it is in line already, so nothing is asked for');
        await page.wait(15000);
        const handed = await page.sendIt();
        assert.equal(await handed.files[0].text(), 'an upright mp4');
        assert.deepEqual(page.every(), ['/r/AbCd/upright.mp4'], 'and the wide one is never fetched');
        await page.wait(60000);
        assert.equal(page.asked(), 2);
      } finally {
        page.done();
      }
    });

    it('has one made as a phone first plays a reel made at a computer, before anybody presses Send it, once', async () => {
      const page = phone({ videoFrom: 1, uprightFrom: 3, agent: IPHONE });
      try {
        await page.tell('reelready');
        await page.wait(30000);
        assert.deepEqual(page.every(), [], 'not for a page nobody plays');
        await page.tell('reelplay');
        assert.deepEqual(page.every(), ['POST /r/AbCd/upright?ahead'], 'nobody waits for it yet');
        await page.wait(15000);
        await page.wait(15000);
        assert.deepEqual(page.every(), ['POST /r/AbCd/upright?ahead', '/r/AbCd/upright.mp4']);
        assert.equal(await (await page.sendIt()).files[0].text(), 'an upright mp4');
      } finally {
        page.done();
      }
    });

    // one that failed was never asked for again, on any page: the link went alone for good (25 Dec 2026)
    it('has one that failed made again, once', async () => {
      const page = phone({ videoFrom: 1, uprightFrom: 3, agent: IPHONE, first: 'failed' });
      try {
        await page.tell('reelready');
        await page.tell('reelplay');
        await page.wait(30000);
        assert.deepEqual(page.every(), ['POST /r/AbCd/upright?ahead', '/r/AbCd/upright.mp4']);
      } finally {
        page.done();
      }
    });

    it('sends the wide one where the reel ends before that is drawn, and the upright one as soon as it is', async () => {
      const page = phone({ videoFrom: 1, uprightFrom: 4, agent: IPHONE });
      try {
        await page.tell('reelplay');
        await page.tell('reelready');
        await page.tell('reelend');
        assert.equal(await (await page.sendIt()).files[0].text(), 'an mp4');
        await page.wait(15000);
        await page.wait(15000);
        assert.equal(await (await page.sendIt()).files[0].text(), 'an upright mp4');
        const got = page.asked();
        await page.wait(60000);
        assert.equal(page.asked(), got, 'and asks no more');
      } finally {
        page.done();
      }
    });

    it('stops asking after ten minutes of a video that is never made, and the link goes', async () => {
      const page = phone({ videoFrom: Infinity });
      try {
        await page.tell('reelplay');
        await page.tell('reelready');
        await page.wait(15 * 60000);
        assert.equal(page.asked(), 40);
        page.names('named');
        assert.deepEqual(await page.sendIt(), { title: 'Tea', text: 'Tea, as a pixel reel. Press Play.', url: 'https://pixelreel.pro/r/AbCd' });
      } finally {
        page.done();
      }
    });

    it('fetches nothing for a page nobody is watching: nothing pressed, nothing played', async () => {
      const page = phone({ videoFrom: 1 });
      try {
        await page.tell('reelready');
        await page.wait(60000);
        assert.equal(page.asked(), 0);
      } finally {
        page.done();
      }
    });
  });
});
