// The app page (site/pages/app.html): it opens on the presses for the device in hand, beside a drawn phone to try them on.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { deviceOf } from '../site/js/app.js';
import { LETTERS, PESTER, PRESSES, pressOf, stepTo } from '../site/js/pocket.js';
import { APPS, FIRST } from '../service/pocket.mjs';
import { sitePage } from '../service/site.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const page = sitePage('app', 'https://reels.example'), css = read('site/css/pocket.css');
const apple = (version, more = '') => ({ userAgent: `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${version} Mobile/15E148 Safari/604.1${more}` });
/** What whichphone.js says of a browser, on a pretend page. */
const which = (navigator) => {
  const root = { dataset: {} };
  runInNewContext(read('site/js/whichphone.js'), { document: { documentElement: root }, navigator });
  return { ...root.dataset };
};

describe('which button opens the way in, on the device in hand', () => {
  it('is the three lines on the newest iPhones, the three dots on the ones before, and Share itself on older ones', () => {
    // Apple's own page, "Turn a website into an app in Safari", as it stood for iOS 27 and for iOS 26 on 24 December 2026:
    // https://support.apple.com/en-gb/guide/iphone/iphea86e5236/ios (/26.0/ios/26.0 on its end for the one before). Chrome's is
    // https://support.google.com/chrome/answer/9658361
    assert.deepEqual(which(apple('27.0')), { phone: 'iphone', way: 'lines' });
    assert.deepEqual(which(apple('28.1')), { phone: 'iphone', way: 'lines' }, 'one newer than the page knows of has what the newest it knows has');
    assert.deepEqual(which(apple('26.2')), { phone: 'iphone', way: 'dots' });
    assert.deepEqual(which(apple('18.6')), { phone: 'iphone', way: 'square' });
    assert.deepEqual(which({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/147.0.0.0 Mobile/15E148 Safari/604.1' }), { phone: 'iphone', way: 'square' }, 'Chrome on an iPhone');
  });

  it('is Safari first, from inside somebody else\'s app, which cannot add anything', () => {
    assert.deepEqual(which({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS]' }), { phone: 'iphone', way: 'lines', inside: 'yes' });
  });

  it('is Chrome first on Android, from inside Facebook, Instagram or any app that shows a page in itself, and only there', () => {
    const android = (rest) => which({ userAgent: `Mozilla/5.0 (Linux; Android 16; Pixel 9${rest}` });
    for (const rest of ['; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/147.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/540.0.0.0;]', ') AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/147.0.0.0 Mobile Safari/537.36 Instagram 400.0.0.0 Android', '; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/147.0.0.0 Mobile Safari/537.36']) assert.deepEqual(android(rest), { phone: 'android', way: 'more', inside: 'yes' }, rest);
    assert.deepEqual(android(') AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Mobile Safari/537.36'), { phone: 'android', way: 'more' });
    // Firefox makes no offer and has presses of its own: one of Chrome's three is not on it at all (24 Dec 2026)
    assert.deepEqual(which({ userAgent: 'Mozilla/5.0 (Android 16; Mobile; rv:149.0) Gecko/149.0 Firefox/149.0' }), { phone: 'android', way: 'fox' });
    // nor are Chrome's the ones on a Samsung phone's own browser, which about one visitor in twenty with a phone comes with (25 Dec 2026)
    assert.deepEqual(android(') AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36'), { phone: 'android', way: 'samsung' });
    assert.match(css, /html\[data-way="fox"\] \.pocket-android \{ display: none; \}/, 'nor is there a big button there, which could do nothing');
    assert.match(css, /html\[data-way="more"\]\[data-inside\] :is\(\.pocket-android, \.in-safari, \.tap-more, /, 'the big button, which can do nothing there, is not shown');
    // "Open this page in Safari first" said neither how nor where, and none of the presses after it is there to press (25 Dec 2026)
    assert.match(read('site/pages/app.html'), /<span>Open <b class="in-safari">Safari<\/b><b class="in-chrome">Chrome<\/b>\. Type <b>pixelreel\.pro<wbr>\/app<\/b><\/span>/);
    assert.match(read('site/pages/app.html'), /<h2 id="how-title" data-not-app>/, 'on the home screen the list goes, and the words over it with it');
    assert.match(read('site/pages/app.html'), /<dt>iPhone or iPad, in Chrome<\/dt>/, 'which has presses of its own over it, and was in no list');
  });

  it('tells the devices apart as the rest of the site does', () => {
    for (const navigator of [apple('27.0'), apple('18.6'), {}, { userAgent: 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 Chrome/147.0.0.0 Mobile Safari/537.36' }, { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/147.0.0.0 Safari/537.36', platform: 'Win32' },
      ...[0, 5].map((maxTouchPoints) => ({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/27.0 Safari/605.1.15', platform: 'MacIntel', maxTouchPoints }))]) {
      assert.equal(which(navigator).phone, deviceOf(navigator), JSON.stringify(navigator));
    }
  });

  it('is known before anything is drawn, so nothing on the page moves', () => {
    assert.ok(page.indexOf('js/whichphone.js') < page.indexOf('id="pocket-title"'));
    assert.match(page, /<script src="[^"]*\/site\/js\/whichphone\.js"><\/script>/, 'a plain script, which the page waits for');
  });
});

describe('the presses', () => {
  const shown = (way) => [...css.matchAll(/([^{}]+)\{ display: grid; \}/g)].flatMap(([, rule]) => rule.split(',\n').flatMap((part) => part.split(/, (?=html)/)))
    .filter((one) => one.includes(`[data-way="${way}"]`) && !one.includes('[data-inside]')).flatMap((one) => [...one.matchAll(/\.(tap-[a-z]+)/g)].map(([, name]) => name));

  it('are shown on each phone as that phone has them, each with its button', () => {
    assert.deepEqual(['lines', 'dots', 'square', 'more', 'fox', 'samsung'].map((way) => shown(way).sort()), [
      ['tap-add', 'tap-home', 'tap-lines', 'tap-share'], ['tap-add', 'tap-dots', 'tap-home', 'tap-share'], ['tap-add', 'tap-home', 'tap-share'], ['tap-install', 'tap-more', 'tap-shortcut'], ['tap-add', 'tap-app', 'tap-fox', 'tap-further'],
      ['tap-add', 'tap-addpage', 'tap-three', 'tap-tohome']
    ]);
    for (const [, name, inside] of page.matchAll(/<li class="(tap-[a-z]+)"><span class="tap-key[^>]*>(<svg|[A-Z][a-z]+)/g)) assert.ok(inside, name);
    assert.match(css, /html:not\(\[data-phone="iphone"\], \[data-way="fox"\], \[data-by-hand\], \[data-inside\]\) :is\(\.taps, \.taps \+ \.pocket-try\) \{ display: none; \}/, 'an Android phone has one button, and these only where its browser makes no offer');
  });

  it('have the key over its words where there is no room beside it, or the address to type is in two pieces', () => {
    assert.match(css, /\.pocket-way \{ container: pocket \/ inline-size;/);
    assert.doesNotMatch(css, /\.taps \{[^}]*container/, 'a list as wide as what is in it has no width at all once it is asked how wide it is');
    assert.match(css, /@container pocket \(max-width: 16rem\) \{ \.taps > li \{ grid-template-columns: minmax\(0, 1fr\);/);
    assert.match(css, /@container pocket \(max-width: 19rem\) \{ html\[data-font="opendyslexic"\] \.taps > li \{ grid-template-columns: minmax\(0, 1fr\);/);
  });

  it('can be tried wherever they are what to press, and are gone once it is on the phone', () => {
    // a Samsung phone's own presses were drawn for the phone on the page, and nothing on that phone led to them (25 Dec 2026)
    assert.match(css, /html\[data-phone="android"\]:not\(\[data-way="fox"\], \[data-by-hand\]\) \.taps \+ \.pocket-try, html\[data-added\] :is\(\.taps-why, \.taps, \.taps \+ \.pocket-try\),/);
    assert.match(page, /<\/ol>\s*<button class="pocket-try" type="button" data-practise>/);
  });

  it('can be tried on the drawn phone, which says each, with something there to press', () => {
    for (const [way, presses] of Object.entries(PRESSES)) {
      presses.forEach((press, n) => {
        const step = pressOf(way, n);
        assert.equal(step.count, `${n + 1} of ${presses.length}`);
        assert.ok(step.says, `${way} ${press}`);
        assert.ok(page.includes(`data-press="${press}"`), `${press}: a button on the phone`);
        assert.match(page, new RegExp(`data-at="(?:[a-z]+ )*${step.screen}(?: [a-z]+)*"`), `${press}: a screen of its own`);
      });
    }
    assert.equal(pressOf('more', 2).says, 'Press Install.', 'the last press has the word that phone has on it');
    assert.equal(pressOf('lines', 3).says, 'Press Add.');
  });

  it('are written down for every phone, for whoever has another, no scripts, or a sheet of paper', () => {
    const written = page.slice(page.indexOf('id="how"'));
    for (const words of ['iPhone or iPad, in Safari', 'Add to Home Screen', 'Android phone, in Chrome', 'Install and create shortcut', 'Samsung phone, in its own browser', 'Add page to', 'Android phone, in Firefox', 'Add app to Home screen', 'Computer, in Chrome or Edge']) assert.ok(written.includes(words), words);
    assert.match(css, /html:not\(\[data-phone\]\) \.pocket-way \{ display: none; \}/, 'with no scripts nothing says which phone it is, so these are all there is');
  });
});

describe('the phone that pesters', () => {
  const script = read('site/js/pocket.js');

  it('has the bank\'s picture on every app, and the gym speaking as the page opens', () => {
    assert.equal(APPS.length, 12);
    assert.equal((page.match(/<li><button class="home-app"[^>]*><span class="home-tile"><svg /g) ?? []).length, 12);
    assert.match(page, /<p class="fone-says" aria-hidden="true"><b>Gym<\/b><span>You last opened this on 2 January\.<\/span><\/p>/);
    assert.equal(APPS[FIRST][1], 'Gym');
  });

  it('has each pester in turn, and gives each its last words, for whichever is thrown out', () => {
    assert.deepEqual([...PESTER].sort((a, b) => a - b), APPS.map((_, i) => i), 'everybody has a go');
    PESTER.forEach((one, i) => assert.ok(Math.abs(one - PESTER[(i + 1) % PESTER.length]) > 1, 'nobody beside the one before'));
    for (const [, name, sends, last] of APPS) {
      assert.ok(last && last !== sends, name);
      assert.ok(page.includes(`data-last="${last.replace(/"/g, '&quot;')}"`), name);
    }
  });

  it('has two letters land, each with a screen of its own that says no more than is said of it', () => {
    assert.equal(LETTERS.length, 2);
    LETTERS.forEach(({ says }, i) => {
      const screen = page.match(new RegExp(`data-letter="${i}"[^>]*>[\\s\\S]*?<strong>([^]*?)</strong>`))[1].replace('<br>', ' ').replace('&nbsp;', ' ');
      assert.ok(says.endsWith(screen), `${says} / ${screen}`);
    });
  });

  it('says why before how on a phone that takes a few presses, with a button down to them', () => {
    assert.ok(page.indexOf('class="fone"') < page.indexOf('id="do"'));
    assert.match(page, /<p class="pocket-go" data-not-app><a class="btn btn-gold" href="#do">Put it on my home screen<\/a><\/p>/);
    assert.match(css, /html\[data-phone="android"\]:not\(\[data-way="fox"\], \[data-inside\]\) \.fone-side \{ order: 3; /, 'where one button does it, the button is first');
  });

  it('asks nothing until a press is heard, waits for whoever looked away, and prints none of it', () => {
    assert.match(css, /\.fone-over \{ visibility: hidden;/);
    assert.match(script, /above\.classList\.add\('is-awake'\);/);
    assert.match(script, /const here = \(\) => !waits \|\| \(seen && !document\.hidden\);/);
    assert.match(css, /@media print \{ \.fone-side, \.pocket-go, \.pocket-way \{ display: none !important; \} \}/);
    assert.match(css, /html:not\(\[data-app\]\):is\([^)]*\) \.pocket-go/, 'no button to a way in that the installed app hides');
  });

  it('is one stop for Tab, and the arrow keys go round it', () => {
    const buttons = [...page.matchAll(/<button class="home-app"[^>]*>/g)].map(([button]) => button);
    assert.equal(buttons.filter((button) => !button.includes('tabindex="-1"')).length, 1);
    assert.deepEqual([stepTo('ArrowRight', 1, 12), stepTo('ArrowDown', 1, 12), stepTo('ArrowUp', 1, 12), stepTo('ArrowRight', 11, 12), stepTo('Enter', 4, 12)], [2, 4, 1, 11, 4]);
  });

  it('says nothing by itself to whoever listens, and keeps still where stillness is asked for', () => {
    assert.match(script, /if \(asked\) aloud\.textContent = /);
    assert.match(script, /if \(!seen \|\| trying \|\| document\.hidden \|\| calm\(\) \|\| phone\.classList\.contains\('has-it'\) \|\| /);
    assert.match(css, /html\[data-motion="off"\] \.fone \*, html\[data-motion="off"\] \.fone \*::before, html\[data-motion="off"\] \.fone \*::after \{ animation: none; \}\n@media \(prefers-reduced-motion: reduce\) \{ html:not\(\[data-motion="on"\]\) \.fone \*, html:not\(\[data-motion="on"\]\) \.fone \*::before, html:not\(\[data-motion="on"\]\) \.fone \*::after \{ animation: none; \} \}/, 'unless Moving was chosen');
  });
});
