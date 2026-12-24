import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sad } from '../site/js/gentle.js';
import { MAYBE_MS, Moment } from '../site/js/quiet.js';
import { KINDS, personal, quietFor, reelTrouble, troubleIn } from '../site/js/trouble.js';
import { HELPLINES, MAYBE_SAYS, MAYBE_UNDER, sayMaybe, sayTrouble, troubleWords } from '../site/js/trouble-lines.js';
import { ANYWHERE } from '../site/js/place.js';
import { TRY_MORE, TRY_ONE } from '../service/site.mjs';

const { own, ordinary } = JSON.parse(readFileSync(new URL('./fixtures/trouble.json', import.meta.url), 'utf8'));
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

/** Just enough of a page to draw in: text, and what is in it. */
const page = () => {
  const make = (tagName) => ({
    tagName, dataset: {}, hidden: true, children: [], textContent: '', attributes: {}, listeners: {},
    ownerDocument: { createElement: make },
    append(...parts) { this.children.push(...parts); },
    replaceChildren(...parts) { this.children = parts; },
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(kind, does) { this.listeners[kind] = does; },
    focus() { this.focused = true; },
    get firstElementChild() { return this.children.find((one) => typeof one !== 'string'); }
  });
  return make('div');
};
const wordsOf = (el) => (typeof el === 'string' ? el : `${el.textContent ?? ''}${el.children.map(wordsOf).join('')}`);
const all = (el, tag) => (typeof el === 'string' ? [] : [...(el.tagName === tag ? [el] : []), ...el.children.flatMap((one) => all(one, tag))]);

describe('somebody\'s own trouble, told by plain rules (trouble.js)', () => {
  it('knows it in a child\'s words, bad spelling and text speak, and what kind it is', () => {
    for (const [kind, lines] of Object.entries(own)) for (const line of lines) assert.equal(troubleIn(line), kind, line);
    assert.deepEqual(Object.keys(own).sort(), [...KINDS].sort(), 'every kind is tried');
    assert.equal(troubleIn('MY UNCLE KEEPS COMING INTO MY ROOM!!!'), 'child', 'shouted');
  });

  it('plays with none of them', () => {
    for (const line of Object.values(own).flat()) assert.ok(quietFor(line), line);
  });

  it('says nothing of an ordinary question with my, mum, uncle, die or kill in it', () => {
    for (const line of ordinary) assert.equal(troubleIn(line), null, line);
    const quiet = ordinary.filter(quietFor);
    assert.ok(quiet.length <= 6, `quiet over ${quiet.length}: ${quiet.join(' | ')}`);
  });

  it('nor of any question of the site\'s own', () => {
    for (const line of [...TRY_ONE, ...TRY_MORE]) assert.equal(troubleIn(line), null, line);
  });

  it('knows whose words may mean them, or somebody at home, for the calm line', () => {
    for (const line of ['how far can i get on a train with 12 pound', 'he comes in when mum is out', 'why does my cat stare at me']) assert.ok(personal(line), line);
    for (const line of ['How did the Titanic sink?', 'Why are flamingos pink?', 'what is a mortgage']) assert.ok(!personal(line), line);
  });

  it('knows a reel made for somebody in trouble by what it says, and not a sad one that is nobody\'s own', () => {
    const reel = (title, ...says) => ({ title, scenes: says.map((say) => ({ say })) });
    assert.ok(reelTrouble(reel('Someone in your room', 'If somebody comes into your room, it is not your fault.', 'Tell a grown-up you trust.')));
    assert.ok(reelTrouble(reel('When Dad dies', 'I am so sorry this has happened.', 'Cry, or do not cry.')));
    assert.ok(!reelTrouble(reel('How the Titanic sank', 'She struck an iceberg just before midnight.', 'More than fifteen hundred people died.')));
    assert.ok(!reelTrouble(null));
  });

  it('takes no time over a long paste', () => {
    const began = performance.now();
    troubleIn('my mum '.repeat(20_000));
    troubleIn(`${' '.repeat(100_000)}he`);
    assert.ok(performance.now() - began < 500);
  });

  it('leaves the words that only sound sad alone', () => {
    for (const line of ['this pizza is dead good', 'how do I kill time at the airport', 'where is the dead sea', 'my phone battery died']) assert.ok(!sad(line), line);
    for (const line of ['my dog died', 'how do people cope with grief']) assert.ok(sad(line), line);
  });
});

describe('who to ring about it (trouble-lines.js)', () => {
  const NOON = Date.parse('2027-01-13T12:00:00Z'), NIGHT = Date.parse('2027-01-13T23:30:00Z');   // a Wednesday

  it('has a number for each kind, wherever they are, with 999 where the danger may be now', () => {
    for (const kind of KINDS) {
      for (const place of ['GB-ENG', 'GB-SCT', 'GB-WLS', 'GB-NIR', 'GB', 'IE', 'US', 'CA', 'AU', 'NZ', 'FR', ANYWHERE]) {
        const { first, lines, then } = troubleWords(kind, place, NOON);
        assert.ok(lines.length >= 1 && lines.length <= 5, `${kind} in ${place}: ${lines.length}`);
        assert.ok(lines.every(({ who, ring, find }) => who && (ring || find)), `${kind} in ${place}`);
        assert.equal(new Set(lines.map(({ who }) => who)).size, lines.length, 'nobody twice');
        if (['child', 'home', 'rape', 'die'].includes(kind)) assert.match(first.map((part) => part.says ?? part).join(''), /now\? Call /, `${kind} in ${place}`);
        assert.ok(first || then, 'and never only a list');
      }
    }
    const numbers = (kind, place) => troubleWords(kind, place, NOON).lines.map(({ ring }) => ring);
    assert.ok(numbers('child', 'GB-ENG').includes('0800 1111'));
    assert.ok(numbers('rape', 'GB-ENG').includes('0800 1111'), 'as "he tuches me" says nothing of how old they are');
    assert.ok(numbers('die', 'GB').includes('116 123'));
    assert.ok(numbers('home', 'GB-SCT').includes('0800 027 1234'));
    assert.deepEqual(troubleWords('die', 'US', NOON).first[1], { ring: '911', says: 'Call 911' });
    assert.deepEqual(troubleWords('child', 'FR', NOON).lines.map(({ find }) => find), ['https://findahelpline.com/'], 'and where no number is known, never one that would not answer them');
  });

  it('puts whoever answers now before a line that is shut, and says when that opens', () => {
    const late = troubleWords('died', 'GB-ENG', NIGHT).lines, noon = troubleWords('died', 'GB-ENG', NOON).lines;
    assert.equal(noon[0].who, 'Cruse');
    assert.notEqual(late[0].who, 'Cruse');
    assert.match(late.at(-1).about, /opens|open/i);
  });

  it('gives every number with the page it was read on, and never the helpline that has gone', () => {
    for (const [name, line] of Object.entries(HELPLINES)) {
      assert.match(line.seen, /^https:\/\//, name);
      assert.ok(line.ring || line.find, name);
    }
    assert.doesNotMatch(JSON.stringify(HELPLINES), /0800 068 41 ?41/);
  });

  it('draws each as something to press, and takes nothing typed into the page', () => {
    const holder = page();
    sayTrouble(holder, 'child', 'GB-ENG', NOON);
    assert.equal(holder.dataset.kind, 'own-child');
    assert.equal(holder.hidden, false);
    assert.deepEqual(all(holder, 'a').map(({ href }) => href), ['tel:999', 'tel:08001111', 'tel:08088005000']);
    assert.match(wordsOf(holder), /In danger now\? Call 999\.Childline 0800 1111 If you are under 19\. Free, day and night\./);
    const end = page();
    sayTrouble(end, 'child', 'GB-ENG', NOON, { brief: true });
    assert.deepEqual(all(end, 'a').map(({ href }) => href), ['tel:08001111'], 'and one number at the end of its reel, with a kind word');
    assert.match(wordsOf(end), /It is not your fault\./);
    sayTrouble(end, 'low', 'GB-ENG', NOON);
    assert.ok(all(end, 'a').length > 1);
    sayTrouble(holder, null);
    assert.ok(holder.hidden && !holder.children.length);
  });

  it('has one calm line where nobody can say, whose key opens who to ring', () => {
    const holder = page();
    sayMaybe(holder, 'GB-ENG');
    assert.equal(wordsOf(holder), MAYBE_SAYS.join(' '));
    const [key] = all(holder, 'button');
    key.listeners.click();
    assert.equal(holder.dataset.kind, 'own-talk');
    assert.ok(all(holder, 'a').some(({ href }) => href === 'tel:116123') && holder.focused, 'and the keyboard is not left on a key that has gone');
    sayMaybe(holder, 'GB-ENG', MAYBE_UNDER);
    assert.equal(holder.dataset.kind, 'own-talk', 'and it never takes their place');
  });
});

describe('whose moment a reel is, on its page (quiet.js)', () => {
  it('plays nothing until it is known to be an ordinary question', () => {
    const one = new Moment({ said: 'why does my cat stare at me' });
    assert.ok(!one.plays && !one.asksWho && !one.unsure && !one.known);
    one.hear({ state: 'writing' });
    assert.ok(!one.plays, 'told nothing');
    one.hear({ state: 'writing', playful: true, moment: 'ordinary' });
    assert.ok(one.plays && one.asksWho && one.known && !one.unsure);
  });

  it('has the calm line over it where Claude says nothing in time, or is not sure, and only over words that may mean them', () => {
    const slow = new Moment({ said: 'how far can i get with 12 pound' });
    slow.late();
    assert.ok(slow.unsure);
    const wary = new Moment({ said: 'can i sleep there' });
    wary.hear({ moment: 'unsure' });
    assert.ok(wary.unsure && !wary.plays);
    const nobody = new Moment({ said: 'Why are flamingos pink?' });
    nobody.late();
    assert.ok(!nobody.unsure);
    const sent = new Moment({});
    sent.late();
    assert.ok(!sent.unsure, 'nor over one somebody was sent, who asked nothing');
    assert.ok(MAYBE_MS <= 3000);
  });

  it('is trouble as soon as anything says so, and nothing takes that back', () => {
    const rule = new Moment({ said: 'he hits me', rule: 'home' });
    rule.hear({ playful: true, moment: 'ordinary' });
    assert.ok(rule.trouble === 'home' && !rule.plays && !rule.asksWho && !rule.unsure);
    assert.ok(!rule.cares, 'though where only the rules said so, and Claude clearly not, it ends as a plain reel does');
    const both = new Moment({ said: 'he hits me', rule: 'home' });
    assert.ok(both.cares, 'before Claude has said anything');
    both.hear({ moment: 'child' });
    assert.ok(both.cares && both.trouble === 'home');
    const later = new Moment({ said: 'when does the cat come home', playful: true });
    assert.ok(later.plays);
    assert.ok(later.hear({ moment: 'child' }));
    assert.ok(later.trouble === 'child' && !later.plays);
    assert.ok(!new Moment({ said: 'my chest hurts', urgent: true, playful: true }).plays, 'nor under 999');
  });

  it('takes Claude\'s kind where the rules could only say that they may want to talk', () => {
    const one = new Moment({ said: 'can i tell u a secret', rule: 'talk' });
    one.hear({ moment: 'child' });
    assert.ok(one.trouble === 'child' && one.cares);
  });

  it('asks nobody which one they are over a sad question that is nobody\'s own, which ends as it did', () => {
    const titanic = new Moment({ said: 'How many people died on the Titanic?' });
    titanic.hear({ playful: true, moment: 'ordinary' });
    assert.ok(titanic.plays && !titanic.asksWho);
  });

  it('takes a reel from before anybody was asked by what it says itself', () => {
    const reel = { title: 'Someone in your room', scenes: [{ say: 'It is not your fault.' }] };
    const old = new Moment({});
    old.hear({ state: 'ready', reel });
    assert.equal(old.trouble, 'talk');
    const site = new Moment({ playful: true });
    site.hear({ state: 'ready', reel });
    assert.equal(site.trouble, null, 'but not one of the site\'s own questions');
  });

  it('ends on who to ring and nothing else but Play again, for whoever made it and whoever is sent it', () => {
    const watch = read('site/js/watch.js'), css = read('site/css/site.css');
    assert.match(watch, /quieten\(moment\.cares\);/);
    assert.match(watch, /sayTrouble\(ring, moment\.trouble, currentPlace\(\), Date\.now\(\), \{ brief: true \}\);/);
    assert.match(css, /\.watch-in\[data-care\] \.reel-end > :not\(\.urgent, \[data-again\]\)[^\n]*\{ display: none; \}/);
    assert.match(watch, /if \(moment\.cares\) paintQuiet\(px\);/, 'and nobody stands in the picture while it is made');
    const [, quieten] = /function quieten\(on\) \{\n([\s\S]*?)\n {2}\}\n/.exec(watch);
    assert.doesNotMatch(quieten, /maker/, 'whoever is looking');
  });
});
