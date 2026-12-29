import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { promisify } from 'node:util';
import { SITE_PAGES, sitemapXml, sitePage } from '../service/site.mjs';

const BASE = 'https://pixelreel.pro', PATH = '/blog/a-file-that-stops-a-server';
const page = sitePage(SITE_PAGES[PATH], BASE, { listed: true });
const plain = (html) => html.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&');
/** The code a reader copies, by its name there, as they paste it. */
const code = (name) => plain(new RegExp(`<pre [^>]*id="code-${name}"[^>]*><code>([\\s\\S]*?)</code></pre>`).exec(page)[1]);

describe('the post on a slow pattern', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pixelreel-post-'));
  after(() => rmSync(dir, { recursive: true, force: true }));
  // as a reader runs it: node <file>. The test runner tells its children they are in it, which would swallow what they say
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const run = async (name, text) => {
    writeFileSync(join(dir, name), text);
    return promisify(execFile)(process.execPath, [join(dir, name)], { env, timeout: 60_000 }).then(({ stdout, stderr }) => ({ ok: true, said: stdout + stderr }), (err) => ({ ok: false, said: `${err.stdout}${err.stderr}` }));
  };

  it('has code that does what the page says it does, as it is copied', async () => {
    const slow = [...(await run('slow.mjs', code('slow'))).said.matchAll(/^(\d+) KB: (\d+) ms$/gm)].map(([, size, ms]) => [+size, +ms]);
    assert.deepEqual(slow.map(([size]) => size), [5, 10, 20, 40]);
    assert.ok(slow[3][1] > slow[0][1] * 8, `eight times the text takes far more than eight times as long: ${slow.join(' ')}`);
    const mended = new Function('text', `return ${code('mend')}`);
    assert.equal(mended('<w:t>Dear <b>Ms</b> Patel</w:t>'), 'Dear Ms Patel');
    const kept = await run('kept.test.mjs', code('test')), old = await run('old.test.mjs', code('test').replace('[^<>]*?', '[^>]*?'));
    assert.ok(kept.ok, kept.said);
    for (const bit of ['open tags', 'named tags']) assert.ok(!old.ok && old.said.includes(`not ok`) && new RegExp(`not ok \\d+ - is quick with ${bit}`).test(old.said), `and with the old pattern in it, ${bit} fails`);
    const real = await run('real.test.mjs', code('test').replace('/<[^<>]*?>/g', plain(/The real pattern began <code>(.*?)<\/code>/.exec(page)[1]).replace('[^>]', '[^<>]') + 'g').replace('100_000', '50_000'));
    assert.match(real.said, /not ok \d+ - is quick with one long name/, 'one character does not mend the longer pattern, as the page says');
    const tidy = new Function(`${code('trim')}\nreturn tidy;`)(), lines = 'Dear Ms Patel, \t\n\n  Yours  \nSam', spaces = ' '.repeat(300_000), start = performance.now();
    assert.equal(tidy(lines), lines.replace(/[ \t]+\n/g, '\n'));
    tidy(`${spaces}x`);
    assert.ok(performance.now() - start < 200, 'a paste of spaces is no trouble');
    // the search shows every pattern of the kinds the page calls slow, whatever its file is called, and not what is no such thing
    const slowOnes = ['/<[^>]*?>/g', '/<[^>]*>/g', '/<[^>]+>/g', '/<[^>]+?>/g', '/[ \\t]+\\n/g', '/\\s+$/', '/ +$/'], fine = ['/abc/g', 'line.trimEnd()', 'const a = [b, c];'];
    mkdirSync(join(dir, 'src'));
    writeFileSync(join(dir, 'src/all.ts'), [...slowOnes, ...fine].join('\n'));
    const { stdout } = await promisify(execFile)('bash', ['-c', code('find')], { cwd: dir });
    assert.deepEqual(stdout.trim().split('\n').map((line) => line.replace(/^src\/all\.ts:\d+:/, '')), slowOnes);
    const held = await run('held.mjs', `${code('lag').replace('5000', '300')}\nsetTimeout(() => { const end = performance.now() + 400; while (performance.now() < end); }, 100);\nsetTimeout(() => {}, 1500);`);
    assert.match(held.said, /^\S+Z held \d{3,} ms$/m);
    assert.ok((await run('end.mjs', `${code('end')}\nprocess.kill(process.pid, 'SIGINT'); setTimeout(() => process.exit(1), 5000);`)).ok, 'Ctrl+C ends it tidily');
  });

  it('is found by a search, and has the words of its cartoon to read', () => {
    assert.ok(sitemapXml(BASE).includes(`<loc>${BASE}${PATH}</loc>`));
    const { scenes } = JSON.parse(readFileSync(new URL('../reels/blog-one-pair-of-hands/reel.json', import.meta.url), 'utf8'));
    const said = plain(/<details class="post-said">([\s\S]*?)<\/details>/.exec(page)[1]);
    for (const { caption, say } of scenes) assert.ok(said.includes(caption) && said.includes(say), caption);
  });
});
