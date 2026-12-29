// The counts in the post on two tabs (site/pages/blog-two-tabs.html), made again: node scripts/visit.mjs scripts/visit-two-tabs.mjs <folder> --stand
//
// In Chromium, Firefox and WebKit it opens the post's own code in two real tabs of one browser, adds milk in the first and
// eggs in the second, and says what each shows. Then the two tabs save 200 things each, a hundredth of a second or so
// apart, by each of four ways, six times over, and it says how many of the 400 are gone. The post's table is two such
// visits together (29 Dec 2026). They differ from run to run: what matters is which are never anything but nought.
//
// The list is opened by http and as a file. As a file, Chromium comes back with nothing kept on a few reloads in a hundred
// (6 of 240, and none of 160 by http, 29 Dec 2026), so the post has its reader serve it.
import { execSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, firefox, webkit } from 'playwright';

const out = process.argv[3], said = [];
const say = (words) => { said.push(words); console.log(words); };
mkdirSync(out, { recursive: true });

const post = readFileSync('site/pages/blog-two-tabs.html', 'utf8');
const plain = (html) => html.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
const code = (name) => plain(new RegExp(`id="code-${name}"[^>]*><code>([\\s\\S]*?)</code>`).exec(post)[1]);
const READ = /const read = [\s\S]*?;\n/, ADD = /const add = [\s\S]*?\n};\n/;

// as the post says to put them together
const first = code('tabs'), mended = first.replace(ADD, () => `${code('mend')}\n`);
const listening = mended.replace('</script>', () => `${code('hear')}\n</script>`);
const [reads, adds] = code('own').split('\n\n');
const own = listening.replace(READ, () => `${reads}\n`).replace(ADD, () => `${adds}\n`);

const box = mkdtempSync(join(tmpdir(), 'idb-'));
execSync('npm pack idb-keyval@6.3.0 --silent && tar xzf *.tgz', { cwd: box });
const pages = { first, mended, listening, own, empty: `<!doctype html><title>Empty</title><script>${readFileSync(join(box, 'package/dist/umd.js'), 'utf8')}</script>` };
for (const [name, text] of Object.entries(pages)) writeFileSync(join(out, `${name}.html`), text);
const server = createServer((req, res) => { const text = pages[req.url.slice(1)]; res.writeHead(text ? 200 : 404, { 'content-type': 'text/html' }); res.end(text ?? ''); }).listen(0);
const at = `http://localhost:${server.address().port}/`;

// one save by tab `me`, its `i`th: the list is an object with a name for each thing, so that the same thing twice is one
const SAVE = `const all = JSON.parse(localStorage.getItem('list') ?? '{}'); all[me + i] = 1; localStorage.setItem('list', JSON.stringify(all));`;
const inList = () => Object.keys(JSON.parse(localStorage.getItem('list'))).length;
const WAYS = [
  ['read again, then save', SAVE, inList],
  ['the same, in a lock', `await navigator.locks.request('list', () => { ${SAVE} });`, inList],
  ['a key for each thing', 'localStorage.setItem(me + i, 1);', () => localStorage.length],
  ['IndexedDB, one transaction', "await idbKeyval.update('list', (had) => ({ ...had, [me + i]: 1 }));", async () => Object.keys(await globalThis.idbKeyval.get('list')).length]
];

for (const kind of [chromium, firefox, webkit]) {
  const browser = await kind.launch();
  say(`${kind.name()} ${browser.version()}`);
  /** Opens `address` in two tabs of a browser with nothing kept, and gives what `then` makes of them. */
  const two = async (address, then) => {
    const context = await browser.newContext(), one = await context.newPage(), other = await context.newPage();
    for (const tab of [one, other]) await tab.goto(address);
    await one.waitForTimeout(500);
    const gives = await then(one, other);
    await context.close();
    return gives;
  };
  const add = async (tab, item) => { await tab.fill('[name=item]', item); await tab.click('button'); await tab.waitForTimeout(300); };
  const shows = (tab) => tab.textContent('#shown');

  for (const name of ['first', 'mended', 'listening', 'own']) {
    for (const address of [pathToFileURL(join(out, `${name}.html`)).href, at + name]) {
      await two(address, async (one, other) => {
        await add(one, 'milk');
        await add(other, 'eggs');
        const before = await shows(one);
        for (const tab of [one, other]) await tab.reload();
        say(`  ${name}, by ${address.slice(0, 4)}: the first tab shows "${before}", and reloaded they show "${await shows(one)}" and "${await shows(other)}"`);
      });
    }
  }

  for (const [name, save, count] of WAYS) {
    const lost = [];
    for (let time = 0; time < 6; time += 1) {
      lost.push(await two(`${at}empty`, async (one, other) => {
        const go = (me) => `(async () => { const me = '${me}'; for (let i = 0; i < 200; i += 1) { ${save} await new Promise((r) => setTimeout(r, Math.random() * 20)); } })()`;
        await Promise.all([one.evaluate(go('a')), other.evaluate(go('b'))]);
        await one.waitForTimeout(700);   // what each saved has reached the other
        await one.reload();
        return 400 - await one.evaluate(count);
      }));
    }
    say(`  ${name}: of 400 saved, ${lost.join(', ')} lost`);
  }
  await browser.close();
}
server.close();
writeFileSync(join(out, 'said.txt'), `${said.join('\n')}\n`);
