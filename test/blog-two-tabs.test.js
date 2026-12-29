import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, describe, it } from 'node:test';
import { promisify } from 'node:util';
import vm from 'node:vm';
import { SITE_PAGES, sitemapXml, sitePage } from '../service/site.mjs';

const BASE = 'https://pixelreel.pro', PATH = '/blog/two-tabs-one-list';
const page = sitePage(SITE_PAGES[PATH], BASE, { listed: true });
const plain = (html) => html.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&');
/** The code a reader copies, by its name there, as they paste it. */
const code = (name) => plain(new RegExp(`<pre [^>]*id="code-${name}"[^>]*><code>([\\s\\S]*?)</code></pre>`).exec(page)[1]);

/** What the tabs of one browser share: what is kept, and the word that goes to every other tab as one of them saves. */
function browser() {
  const kept = new Map(), tabs = [];
  let now = 1_798_000_000_000;
  return {
    kept,
    /** Opens a tab of the page whose script is `script`: what it shows, and adding to it as its form does. */
    open(script) {
      const shown = { textContent: '' }, form = {}, hears = [], tab = { hears };
      const does = {
        getItem: (key) => kept.get(key) ?? null,
        setItem: (key, text) => { kept.set(key, text); for (const other of tabs) if (other !== tab) for (const hear of other.hears) hear({ key }); }
      };
      const localStorage = new Proxy({}, { get: (_, name) => does[name], ownKeys: () => [...kept.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
      tabs.push(tab);
      const context = vm.createContext({ Date: { now: () => (now += 1) }, localStorage, document: { forms: [form], querySelector: (which) => { assert.equal(which, '#shown'); return shown; } }, addEventListener: (kind, hear) => { assert.equal(kind, 'storage'); hears.push(hear); }, removeEventListener: (kind, hear) => { hears.splice(hears.indexOf(hear), 1); } });
      vm.runInContext(script, context);
      return { context, hears, shows: () => shown.textContent, add: (item) => form.onsubmit({ preventDefault() {}, target: { item: { value: item }, reset() {} } }) };
    }
  };
}

describe('the post on two tabs', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pixelreel-post-'));
  after(() => rmSync(dir, { recursive: true, force: true }));
  // as a reader runs it: node <file>. The test runner tells its children they are in it, which would swallow what they say
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const run = async (name, text) => {
    writeFileSync(join(dir, name), text);
    return promisify(execFile)(process.execPath, [join(dir, name)], { env, timeout: 60_000 }).then(({ stdout, stderr }) => ({ ok: true, said: stdout + stderr }), (err) => ({ ok: false, said: `${err.stdout}${err.stderr}` }));
  };
  const script = /<script>([\s\S]*)<\/script>/.exec(code('tabs'))[1], was = /const add = [\s\S]*?\n};\n/.exec(script)[0];
  const mended = script.replace(was, () => `${code('mend')}\n`);

  const [reads, adds] = code('own').split('\n\n');
  const own = script.replace(/const read = [\s\S]*?;\n/, () => `${reads}\n`).replace(was, () => `${adds}\n`);

  it('loses the milk with the first code, keeps it with the mended, and shows it in both tabs once they listen', () => {
    for (const [name, text, first, both] of [['first', script, 'milk', 'eggs'], ['mended', mended, 'milk', 'milk, eggs'], ['listening', `${mended}\n${code('hear')}`, 'milk, eggs', 'milk, eggs'], ['a key for each', `${own}\n${code('hear')}`, 'milk, eggs', 'milk, eggs']]) {
      const { open } = browser(), one = open(text), two = open(text);
      one.add('milk');
      two.add('eggs');
      assert.equal(one.shows(), first, `${name}: the first tab, before it is opened again`);
      assert.equal(open(text).shows(), both, `${name}: opened again`);
    }
  });

  it('notices that another tab saved the same letter, and saves over nothing', () => {
    const { open, kept } = browser(), one = open(code('same')), two = open(code('same')), save = (tab, text) => vm.runInContext(`save(${JSON.stringify(text)})`, tab.context);
    assert.equal(save(one, 'Dear Ann'), true);
    assert.equal(save(one, 'Dear Anne'), true);
    assert.equal(save(two, 'Dear Bob'), false);
    assert.equal(kept.get('letter'), 'Dear Anne');
    assert.equal(save(two, 'Dear Bob'), false, 'and goes on refusing until it has looked');
    assert.equal(vm.runInContext('theirs()', two.context), 'Dear Anne');
    assert.equal(save(two, 'Dear Anne and Bob'), true);
    assert.equal(save(one, 'Dear Al'), false);
  });

  it('notices it in IndexedDB too, and is not refused by its own last save', async () => {
    const kept = new Map(), [, ...rest] = code('sameidb').split('\n');
    // idb-keyval as far as this uses it: each update is one step, which nothing gets into the middle of
    const get = async (key) => kept.get(key), update = async (key, change) => { await null; kept.set(key, change(kept.get(key))); };
    const open = new Function('get', 'update', `return (async () => { ${rest.join('\n')}\nreturn { save, theirs }; })();`);
    const one = await open(get, update), two = await open(get, update);
    assert.deepEqual(await Promise.all([one.save('Dear Ann'), one.save('Dear Anne'), two.save('Dear Bob')]), [true, true, false]);
    assert.equal(await two.theirs(), 'Dear Anne');
    assert.equal(await two.save('Dear Anne and Bob'), true);
    assert.deepEqual([await one.save('Dear Al'), kept.get('letter')], [false, 'Dear Anne and Bob']);
  });

  it('has a test that passes, fails with the fault in it, and passes with the fault where the second tab opens late, as the page says', async () => {
    const whole = code('test'), fault = whole.replace("?? '[]');\n  return", "?? '[]');\n  const list = read();\n  return").replace('...read()', '...list');
    assert.notEqual(fault, whole);
    const late = fault.replace("  const two = openTab(storage);\n  one.add('milk');\n", "  one.add('milk');\n  const two = openTab(storage);\n");
    assert.notEqual(late, fault);
    // and with a key for each thing in it, which the page says is the simplest mend
    const each = whole.replace(/const openTab = [\s\S]*?\n};\n/, () => `const openTab = (localStorage) => {\n  let list; const show = () => {};\n${code('own')}\n  return { all: read, add };\n};\n`);
    assert.notEqual(each, whole);
    const [own, kept, lost, missed] = await Promise.all([run('each.test.mjs', each), run('kept.test.mjs', whole), run('lost.test.mjs', fault), run('missed.test.mjs', late)]);
    assert.ok(kept.ok, kept.said);
    assert.ok(own.ok, own.said);
    assert.ok(!lost.ok && /not ok 1 - keeps what both tabs saved/.test(lost.said), lost.said);
    assert.ok(missed.ok, missed.said);
  });

  it('has a search that finds what is saved, whatever the file is called', async () => {
    mkdirSync(join(dir, 'src'));
    writeFileSync(join(dir, 'src/list.tsx'), `const a = 1;\n${was}localStorage.getItem('list');\n`);
    const { stdout } = await promisify(execFile)('bash', ['-c', code('find')], { cwd: dir });
    assert.match(stdout, /^src\/list\.tsx:\d+: +localStorage\.setItem\('list',\nsrc\/list\.tsx:\d+:localStorage\.getItem\('list'\);\n$/);
  });

  it('has a hook that loses one choice, and one that keeps both, hears the other tab, and stops hearing', () => {
    // the least of React that the two need: what is kept between two drawings, and what is done after one
    const draws = (hook, tab) => {
      const kept = [];
      let at = 0, after = [];
      Object.assign(tab.context, {
        useState: (first) => { const n = at++; if (!(n in kept)) kept[n] = first(); return [kept[n], (next) => { kept[n] = next; }]; },
        useEffect: (does, on) => { const n = at++; if (!kept[n] || kept[n].on.some((was, i) => was !== on[i])) after.push(() => { kept[n] = { on, undo: does() }; }); }
      });
      return { draw: () => { at = 0; after = []; const now = vm.runInContext(hook, tab.context); for (const does of after) does(); return now; }, undo: () => { for (const { undo } of kept.filter((one) => one?.undo)) undo(); } };
    };
    const choose = (hook, change) => {
      const shared = browser(), one = shared.open(''), two = shared.open('');
      const a = draws(hook, one), b = draws(hook, two);
      a.draw(); b.draw();
      change(a, 'size', 'big'); change(b, 'paper', 'blue');
      return { shared, a, b, one };
    };
    const faulty = choose(`(() => { ${code('hookold')}\nreturn { all, setAll }; })()`, (tab, key, value) => { const { all, setAll } = tab.draw(); setAll({ ...all, [key]: value }); tab.draw(); });
    assert.equal(faulty.shared.kept.get('all'), '{"paper":"blue"}', 'the size is gone');
    const mended = choose(`(() => { ${code('hook')}\nconst [size, keepSize] = useKept('size', 'usual'), [paper, keepPaper] = useKept('paper', 'cream'); return { size, paper, keepSize, keepPaper }; })()`, (tab, key, value) => { const now = tab.draw(); (key === 'size' ? now.keepSize : now.keepPaper)(value); });
    for (const tab of [mended.a, mended.b]) { const { size, paper } = tab.draw(); assert.deepEqual([size, paper], ['big', 'blue']); }
    assert.equal(mended.one.hears.length, 2);
    mended.a.undo();
    assert.equal(mended.one.hears.length, 0);
  });

  it('has a save for a database that an old copy cannot make', () => {
    const db = new DatabaseSync(':memory:'), save = code('sql');
    db.exec("CREATE TABLE lesson (id INTEGER, room TEXT, version INTEGER); INSERT INTO lesson VALUES (3, 'A1', 7)");
    assert.equal(db.prepare(save).run().changes, 1);
    assert.equal(db.prepare(save).run().changes, 0, 'the second, filled in from the same version, changes nothing');
    assert.deepEqual({ ...db.prepare('SELECT room, version FROM lesson').get() }, { room: 'B2', version: 8 });
  });

  it('is found by a search, and has the words of its cartoon to read', () => {
    assert.ok(sitemapXml(BASE).includes(`<loc>${BASE}${PATH}</loc>`));
    const { scenes } = JSON.parse(readFileSync(new URL('../reels/blog-two-tabs-one-list/reel.json', import.meta.url), 'utf8'));
    const said = plain(/<details class="post-said">([\s\S]*?)<\/details>/.exec(page)[1]);
    for (const { caption, say } of scenes) assert.ok(said.includes(caption) && said.includes(say), caption);
  });
});
