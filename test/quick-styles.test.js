// What one small change on a page costs in Chrome, which is what most phones here have. A rule with :has() is looked at again as anything on the page
// changes, and what it may restyle is found by the last thing it names: a class, a tag or an id. Where that is anything at all (`> :not(.one)`, `> :last-child`,
// `*`) it is every part of the page, and one such rule has it for all of them. There were nine of 84: a word changed took a whole page's worth of
// work, and the player, which measures each of its names, held a slow phone still for a second as a reel was pressed (24 Dec 2026).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import { notesHtml } from '../service/site.mjs';

const root = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

/** `text` parted at each of `marks` that is in no brackets. */
function parted(text, marks) {
  const parts = [''];
  let deep = 0;
  for (const letter of text) {
    if ('(['.includes(letter)) deep++;
    if (')]'.includes(letter)) deep--;
    if (!deep && marks.includes(letter)) parts.push(''); else parts[parts.length - 1] += letter;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
}
/** The selectors in the brackets of `name`, as :not's, in `part`: a list for each time it is there. */
const inside = (part, name) => [...part.matchAll(new RegExp(`:${name}\\(`, 'g'))].map(({ index }) => {
  let deep = 0, end = index + name.length + 1;
  do { if (part[end] === '(') deep++; if (part[end] === ')') deep--; end++; } while (deep);
  return parted(part.slice(index + name.length + 2, end - 1), ',');
});
/** `part` with what is in the brackets of its pseudo-classes left out. */
const bare = (part) => { let deep = 0; return [...part].filter((letter) => { if (letter === '(') deep++; const out = !deep; if (letter === ')') deep--; return out; }).join(''); };
/** Whether what `part` picks can be found by a name: its own, or that of each thing it may be. */
const named = (part) => /^[a-z]|[.#[]/i.test(bare(part)) || [...inside(part, 'is'), ...inside(part, 'where')].some((list) => list.every((one) => named(parted(one, ' >+~').at(-1))));
/** The rules in `selector` that look inside something (:has) and then may restyle anything at all in or after it. */
function anything(selector) {
  return parted(selector, ',').flatMap((one) => {
    const parts = parted(one, ' >+~'), looks = parts.slice(0, -1).some((part) => part.includes(':has('));
    return [...(looks && !named(parts.at(-1)) ? [one] : []), ...parts.flatMap((part) => ['is', 'where', 'not'].flatMap((name) => inside(part, name).flatMap((list) => list.flatMap(anything))))];
  });
}
const selectorsOf = (css) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{};]+)\{/g)].map(([, one]) => one.trim()).filter((one) => !one.startsWith('@'));

describe('a rule that looks inside something', () => {
  it('names what it restyles, so a word changed is not a whole page\'s work', () => {
    assert.equal(anything('.a:has(> .b) > :not(.b)').length, 1);
    assert.equal(anything('.a:is(body:has(.b) *, .c *)').length, 1);
    assert.equal(anything('.a:has(> .b) > .c > :last-child').length, 1);
    assert.equal(anything('.a:has(> .b) > :is(.c, p), .a:not(:has(> .b))::after, .a:has(:not([hidden])), .a > :not(.b), .a:has(.b) .c:not(:is(.d *))').length, 0);
    let looked = 0;
    for (const file of readdirSync(root('site/css')).filter((name) => name.endsWith('.css'))) {
      for (const selector of selectorsOf(readFileSync(join(root('site/css'), file), 'utf8'))) {
        if (selector.includes(':has(')) looked++;
        assert.deepEqual(anything(selector), [], `${file}: say what is restyled, by its class`);
      }
    }
    assert.ok(looked > 60, `${looked} rules with :has() in them`);
  });

  it('and leaves nothing out that it hid when it said "all but this one"', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const list = (from) => { const at = css.indexOf(from); assert.ok(at > 0, from); return css.slice(at + from.length, css.indexOf(')', at + from.length)).split(',').map((one) => one.trim().slice(1)); };
    /** The classes of each child of the first `start` in `html`, whose own closing tag stands at the start of a line, two deeper for its children. */
    const childrenOf = (html, start, indent) => {
      const from = html.indexOf('>', html.indexOf(start)) + 1, out = [];
      let depth = 0;
      for (const [, shut, tag, more] of html.slice(from).matchAll(/<(\/?)([a-z0-9]+)((?:"[^"]*"|[^>"])*)>/g)) {
        if (shut) { if (!depth) break; depth--; continue; }
        if (!depth) out.push({ tag, classes: /class="([^"]*)"/.exec(more)?.[1].split(' ') ?? [] });
        if (!['input', 'link', 'img', 'br'].includes(tag) && !more.endsWith('/')) depth++;
      }
      assert.ok(out.length > indent, `${start}: ${out.length} children`);
      return out;
    };
    const box = childrenOf(notesHtml(false, { shown: true, door: true, waiting: true, ask: '\n  <div class="mynotes-ask" id="mynotes-ask"></div>' }), '<aside class="mynotes"', 7);
    for (const kept of ['mynotes-wait', 'mynotes-ask']) {
      const hidden = list(`.mynotes:has(> .${kept}) > :is(`);
      for (const { tag, classes } of box) if (tag !== 'template') assert.equal(classes.some((one) => hidden.includes(one)), !classes.includes(kept), `beside ${kept}: ${tag}.${classes.join('.')}`);
    }
    const which = readFileSync(root('site/css/which.css'), 'utf8').split('.mynotes-wait:has(> .which:not(:empty)) > :is(')[1].split(')')[0].split(',').map((one) => one.trim().slice(1));
    for (const { tag, classes } of childrenOf(notesHtml(false, { waiting: true }), '<div class="mynotes-wait', 4)) if (tag !== 'link') assert.equal(classes.some((one) => which.includes(one)), !classes.includes('which'), `beside which one you are: ${tag}.${classes.join('.')}`);
    const foot = childrenOf(readFileSync(root('site/pages/reel.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/\{\{[^}]*\}\}/g, ''), '<div class="watch-foot"', 6), under = list(':has(.mynotes-wait) > .watch-foot > :is(');
    for (const { tag, classes } of foot) assert.equal(classes.some((one) => under.includes(one)), !classes.includes('urgent'), `under the reel: ${tag}.${classes.join('.')}`);
    assert.deepEqual(list('p[data-end]:has(> .end-over-says) > :is('), [...readFileSync(root('site/js/player.js'), 'utf8').matchAll(/\['(end-[a-z]+)', way\[\d\]\]/g)].map(([, one]) => one));
  });
});
