// The bar across the top of every page: what is in it for somebody new, signed in, or paying, the account's menu under the little
// person (startPerson in site/js/menu.js), and Make a reel, which joins it once nothing on the screen says so (startMakeKey).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { sitePage } from '../service/site.mjs';
import { startMakeKey, startPerson } from '../site/js/menu.js';
import { onPage } from './small-page.js';

const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
const OFF = { sitekey: 'k', ways: ['google'], signUp: true, free: { most: 3, period: 'month' } };
const ON = { ...OFF, till: { seller: { name: 'A Seller', email: 'help@example.org' }, from: ['£1'], own: false, plans: [{ id: 'small', name: 'Small', reels: 10, price: '£1', own: false }] } };
const page = (name, door = null) => sitePage(name, 'https://reels.example', { door, values: { here: 'on' } });
const NAMES = ['home', 'how', 'yours', 'app', 'claude', 'bank', 'press', 'privacy'];
const barOf = (html) => /<header class="top">[\s\S]*?<\/header>/.exec(html)[0];
/** The links and buttons of a piece of a page, as [where it leads or what it opens, the words of it]. */
const ways = (html) => [...html.matchAll(/<(a|button)\b([^>]*)>([\s\S]*?)<\/\1>/g)].map(([, , given, inside]) => [/ (?:href|data-open|id)="([^"]*)"/.exec(given)[1], inside.replace(/<svg[\s\S]*?<\/svg>|<[^>]*>/g, '')]);

describe('the bar across the top', () => {
  it('has the same few ways on every page: Examples, Your reels and Make a reel, and no more where there are no accounts', () => {
    for (const name of NAMES) assert.deepEqual(ways(barOf(page(name))).slice(1), [['/examples', 'Examples'], ['/yours', 'Your reels'], ['/#make', 'Make a reel']], name);
  });

  it('has Sign in as well where there are accounts, in words, and Prices and Get more reels only where there is something to buy', () => {
    for (const name of NAMES) {
      const free = barOf(page(name, OFF)), sold = barOf(page(name, ON));
      assert.deepEqual(ways(free.split('<div class="person-menu"')[0]).slice(1), [['/examples', 'Examples'], ['/yours', 'Your reels'], ['/#make', 'Make a reel'], ['/you', 'Sign inYour account: signed in']], name);
      assert.doesNotMatch(free, /Prices|Get more|\/plans|£/, `${name}: nothing to buy, so nothing of it`);
      assert.deepEqual(ways(sold.split('<div class="person-menu"')[0]).slice(1), [['/examples', 'Examples'], ['/yours', 'Your reels'], ['/plans', 'Prices'], ['/#make', 'Make a reel'], ['/plans', 'Get more reels'], ['/you', 'Sign inYour account: signed in']], name);
      assert.doesNotMatch(sold, /£\d/, `${name}: a price is said on the plans' page and the account's, never in the bar`);
    }
  });

  it('shows each of them to whom it is for: somebody new, signed in, out of reels, or paying', () => {
    for (const rule of [
      // somebody new: Examples and Prices. With reels here, or signed in, Your reels in the place of Examples
      '.top-yours, .top-more, :root:is([data-mine], [data-account="in"]) .top-examples, :root[data-account="in"] .top-prices { display: none; }',
      ':root:is([data-mine], [data-account="in"]) .top-yours { display: block; }',
      // Get more reels to whoever could buy more (data-more: never to somebody who pays), but where the page itself begins with it
      ':root[data-account="in"][data-more] body:not(.page-you, .page-plans) .top-more { display: inline-flex; }',
      ':root[data-account="in"][data-left="none"]:not([data-make="bar"]) body.page-home .top-more { display: none; }'
    ]) assert.ok(css.includes(`\n${rule}\n`), rule);
    // one gold thing in it: Make is white beside Get more reels, where a reel has gone and the page's own key is gold, and over a reel, where gold it was the brightest thing on the screen
    // while one was made ("Did it not work? Do I press that?", the usability test of 12 Dec 2026, Kayla)
    const quiet = 'body:is(:root[data-account="in"][data-more] > *, .page-reel, .page-watch, .page-answer, .page-reel-gone, .page-examples, .page-plans:has(#till-pay:not([hidden]))) .top .top-make';
    assert.ok(css.includes(`\n${quiet} { --bg: #ffffff; --fg: var(--ink); --lip: var(--edge); }\n`));
    assert.ok(css.includes(`\nhtml[data-paper="night"] ${quiet} { --bg: var(--navy); --fg: var(--gold); }\n`), 'and navy, framed in gold, on Dark paper');
    // by its name, each page over which a sky is drawn: a rule that looked for one in the page made every changed word on the front page cost three times what it does (24 Dec 2026)
    const skies = readdirSync(new URL('../site/pages/', import.meta.url)).filter((file) => /class="[^"]*\bsky\b/.test(readFileSync(new URL(`../site/pages/${file}`, import.meta.url), 'utf8'))).map((file) => file.replace('.html', ''));
    assert.deepEqual(skies.sort(), ['answer', 'home', 'reel', 'watch'], 'one more is named in that rule, or left out of it as the home page is');
    for (const [rule] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/[^{};]*:has\([^{]*\{/g)) assert.doesNotMatch(rule, /(?:^|[\s,(])(?:body|html|:root)(?::is\(|:where\()?[^\s,]*:has\([^{]*\) \*/, rule);
    // that frame inside it, where its gold is on every other page: as its edge, outside it, it stood 4 pixels larger on every side (round 124)
    const at = css.indexOf(`\nhtml[data-paper="night"] ${quiet}::before { content: ''; position: absolute; inset: var(--u);`);
    assert.ok(at > 0);
    assert.equal(css.slice(at, css.indexOf('}', at)).match(/var\(--gold\)/g).length, 7, 'the seven shadows of every button, so its corners are notched, all gold');
  });

  it('marks the page someone is on, and has no second button that opens a list of pages', () => {
    assert.match(barOf(page('yours')), /<a class="top-yours" href="\/yours" aria-current="page">Your reels<\/a>/);
    assert.match(barOf(page('plans', ON)), /<a class="top-prices" href="\/plans" aria-current="page">Prices<\/a>/);
    assert.match(css, /\n\.top-nav a\[aria-current="page"\] \{ color: var\(--bar-ink\); text-decoration: underline; text-decoration-color: var\(--bar-mark\);/);
    for (const name of NAMES) assert.doesNotMatch(page(name, ON), /data-open="menu"|id="menu"|top-menu|top-place/, name);
  });

  it('says each key by the words on it first, however few of them there is room for', () => {
    // round P5 on a phone: seen as Make a reel, it was named by words that were not on it, so nobody could press it by saying it
    for (const [key, words] of [['top-more-what', ' reels'], ['top-make-what', ' a reel']]) assert.ok(barOf(page('how', ON)).includes(`<span class="${key}">${words}</span>`), key);
    const rule = /\n((?:\.top-in[^\n]*,\n)+\.top-in[^\n]*) \{ position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset\(50%\); white-space: nowrap; \}/.exec(css)[1];
    for (const words of ['.top-more-what', '.top-make-what', '.account-out', '.logo span']) assert.ok(rule.includes(words), `${words}: out of sight, and still said`);
  });
});

describe('Make a reel in the bar', () => {
  /** A page whose own ways to make one, `count` of them, come and go as `show(which, seen)` says. */
  const pretend = (count) => {
    const all = Array.from({ length: count }, (nothing, i) => ({ i })), root = { dataset: {} }, tell = {};
    globalThis.IntersectionObserver = class { constructor(run, options) { this.of = tell[options.rootMargin] = { run, watched: [] }; } observe(one) { this.of.watched.push(one); } };
    try {
      startMakeKey({ documentElement: root, querySelectorAll: () => all, querySelector: () => ({ getBoundingClientRect: () => ({ height: 72.25 }) }) });
    } finally { delete globalThis.IntersectionObserver; }
    const [near, seen] = Object.values(tell), say = (of, which, isIntersecting) => of.run([{ target: all[which], isIntersecting }]);
    /** The `which`th in sight, or not; and in the second place whether it is still in the gap round the screen. */
    return { root, tell, show: (which, inSight, inGap = inSight) => { say(near, which, inGap); say(seen, which, inSight); } };
  };

  it('joins once neither the box nor a button to it is on the screen, and goes as one comes back', () => {
    const { root, tell, show } = pretend(2);
    assert.deepEqual(Object.entries(tell).map(([room, { watched }]) => [room, watched.length]), [['24px 0px 96px', 2], ['-72px 0px 0px', 2]], 'what the bar itself covers is not on the screen');
    assert.equal(root.dataset.make, undefined);
    show(0, true);
    assert.equal(root.dataset.make, 'page');
    show(1, true);
    show(0, false);
    assert.equal(root.dataset.make, 'page', 'the other is there still');
    show(1, false);
    assert.equal(root.dataset.make, 'bar');
    show(0, true);
    assert.equal(root.dataset.make, 'page');
  });

  it('says nothing again that it has said, as the page is measured afresh each time it is told', () => {
    const { root, show } = pretend(2), told = [];
    root.dataset = new Proxy(root.dataset, { set: (on, name, says) => { told.push(`${name} ${says}`); on[name] = says; return true; } });
    show(0, true);
    show(1, true);
    show(1, false);
    show(0, false, true);
    show(0, true);
    show(0, false);
    show(1, false);
    assert.deepEqual(told, ['make bar', 'make page', 'make bar'], 'the ring round the screen is told of first');
  });

  it('stays as it was in a gap round the screen, so a page that moves a little cannot have it come and go under a finger', () => {
    // 24 Dec 2026, on a phone: up from the examples the box came in sight, the page moved by a row of the bar, and it was gone again, over and over
    const { root, show } = pretend(1), was = [];
    for (const [inSight, inGap] of [[true, true], [false, true], [true, true], [false, true], [false, false], [false, true], [true, true]]) { show(0, inSight, inGap); was.push(root.dataset.make); }
    assert.deepEqual(was, ['page', 'page', 'page', 'page', 'bar', 'bar', 'page']);
    const { root: opened, show: first } = pretend(1);
    first(0, false, true);
    assert.equal(opened.dataset.make, 'bar', 'a page opened with it just off the screen has the key');
  });

  it('is there from the start on a page that has none of its own, and where the browser cannot say what is in sight', () => {
    assert.equal(pretend(0).root.dataset.make, 'bar');
    const root = { dataset: {} };
    startMakeKey({ documentElement: root, querySelectorAll: () => [{}] });
    assert.equal(root.dataset.make, 'bar');
  });

  it('is never drawn and then taken away on the pages that begin with one, nor there with no new reels left', () => {
    assert.ok(css.includes('\n:root[data-make="page"] .top-make, :root[data-scripts]:not([data-make="bar"]) :is(.page-home, .page-yours) .top-make, :root[data-scripts]:not([data-make="bar"], [data-account="in"]) .page-plans .top-make, :root[data-account="in"][data-left="none"] .top-make { display: none; }\n'));
    assert.match(page('home'), /<body class="page-home">/);
    assert.match(page('yours'), /<body class="page-yours">/);
  });
});

describe('the menu under the little person', () => {
  /** The home page with somebody signed in, or not, and its menu awake; `leave` is the front door's way out. */
  const meet = (work, { inside = true, leave = async () => ({ out: true, said: 'You are signed out.' }) } = {}) => onPage(page('home', ON), { answer: () => Response.json({}) }, async (given) => {
    if (inside) given.document.documentElement.dataset.account = 'in';
    const person = startPerson({ leave }), menu = given.$('person-menu'), key = person.key;
    person.name();
    const says = () => ['role', 'aria-haspopup', 'aria-controls', 'aria-expanded'].map((name) => key.getAttribute(name));
    await work({ ...given, person, menu, key, says, rows: menu.querySelectorAll('li').map((row) => row.firstElementChild) });
  });

  it('has five ways and no more, their words alone', () => {
    const [, list] = /<div class="person-menu" id="person-menu" hidden>([\s\S]*?)<\/ul>/.exec(page('home', ON));
    assert.deepEqual(ways(list), [['/yours', 'Your reels'], ['/you', 'Your account'], ['/how', 'How it works and questions'], ['comfort', 'Easier reading'], ['person-out', 'Sign out']]);
    assert.match(page('how', ON), /<li><a href="\/how" aria-current="page">How it works and questions<\/a><\/li>/, 'the page they are on, marked');
    assert.doesNotMatch(page('home'), /person-menu|top-account/, 'and none where there are no accounts');
  });

  it('is a button to a screen reader, which says whether it is open, and a link to the account without a script', async () => {
    assert.match(page('home', ON), /<a class="top-account" href="\/you" data-open="account">/);
    await meet(({ person, menu, says }) => {
      assert.deepEqual([menu.hidden, says()], [true, ['button', null, 'person-menu', 'false']]);
      person.press();
      assert.deepEqual([menu.hidden, says()], [false, ['button', null, 'person-menu', 'true']]);
      person.press();
      assert.deepEqual([menu.hidden, says()], [true, ['button', null, 'person-menu', 'false']]);
    });
    await meet(({ says }) => assert.deepEqual(says(), ['button', 'dialog', null, null], 'signed out, it opens Join or sign in'), { inside: false });
  });

  it('closes on Escape, with the keyboard back on the person, and on a press or the keyboard going anywhere else', async () => {
    await meet(async ({ document, person, menu, key, rows }) => {
      const around = key.parentElement;
      person.press();
      rows[2].focus();
      await around.tell('keydown', { key: 'a' });
      assert.equal(menu.hidden, false);
      await around.tell('keydown', { key: 'Escape' });
      assert.deepEqual([menu.hidden, document.activeElement === key], [true, true]);
      person.press();
      await document.tell('pointerdown', { target: rows[0] });
      assert.equal(menu.hidden, false, 'a press inside it');
      await document.tell('pointerdown', { target: document.body });
      assert.equal(menu.hidden, true, 'and one outside');
      person.press();
      await around.tell('focusout', { relatedTarget: rows[1] });
      await around.tell('focusout', { relatedTarget: null });
      assert.equal(menu.hidden, false, 'on to its next row, or away to another window');
      await around.tell('focusout', { relatedTarget: document.querySelector('main a') });
      assert.equal(menu.hidden, true, 'on past it');
    });
  });

  it('closes as a way in it is pressed, and gives the person the keyboard, so Easier reading gives it back there', async () => {
    await meet(async ({ document, person, menu, key, rows }) => {
      person.press();
      await menu.tell('click', { target: menu.querySelector('.person-left') });
      assert.equal(menu.hidden, false, 'its words are not a way');
      rows[3].focus();
      await menu.tell('click', { target: rows[3] });
      assert.deepEqual([rows[3].dataset.open, menu.hidden, document.activeElement === key], ['comfort', true, true]);
    });
  });

  it('signs out, says so, and leaves the keyboard on Sign in; and says why where it could not', async () => {
    await meet(async ({ $, document, person, menu, key, rows }) => {
      person.press();
      await menu.tell('click', { target: $('person-out') });
      assert.equal(menu.hidden, false, 'it stays to say what came of it');
      await $('person-out').press();
      assert.deepEqual([$('person-says').textContent, document.activeElement === key, rows[0].closest('ul').hidden], ['You are signed out.', true, true]);
    }, { leave: async () => { globalThis.document.documentElement.dataset.account = 'out'; return { out: true, said: 'You are signed out.' }; } });
    await meet(async ({ $, document, person, menu, rows }) => {
      person.press();
      await $('person-out').press();
      assert.deepEqual([$('person-says').textContent, menu.hidden, document.activeElement === $('person-out'), $('person-out').disabled, rows[0].closest('ul').hidden], ['Try again.', false, true, false, false]);
    }, { leave: async () => ({ out: false, said: 'Try again.' }) });
  });

  it('is as tall as the screen has room for, and is there for nobody who has signed out in another tab', async () => {
    // in the bar --bar is its colour, and a height taken from it was no height: held sideways, a phone could not reach Sign out
    assert.match(css, /\n:root \{ --bar-tall: var\(--bar, 4\.5rem\); \}\n/);
    assert.match(css, /\n\.person-menu \{[^}]*max-height: calc\(100dvh - var\(--bar-tall\) - 1rem\);[^}]*overflow-y: auto;/);
    await meet(({ document, person, menu, says }) => {
      person.press();
      document.documentElement.dataset.account = 'out';
      person.name();
      assert.deepEqual([menu.hidden, says()], [true, ['button', 'dialog', null, null]]);
    });
  });

  it('does nothing on a page with no accounts', async () => {
    await onPage(page('home'), { answer: () => Response.json({}) }, () => assert.equal(startPerson({ leave() {} }), null));
  });
});
