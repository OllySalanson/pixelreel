// A file put in the box, then saved again (or cropped, or deleted) before Make it is pressed: what is said, and which one is sent
import { chromium, firefox, webkit } from 'playwright'; import { createRequire } from 'node:module';
import { mkdirSync, unlinkSync, writeFileSync } from 'node:fs'; import { wait } from './lib.mjs';
const out = process.argv[2], NAMES = { 8793: 'before', 8803: 'now' }, dir = `${process.env.RUNNER_TEMP}/files`; mkdirSync(dir, { recursive: true });
const require = createRequire(process.cwd() + '/package.json'), { createCanvas } = require('@napi-rs/canvas');
const pdf = (words) => Buffer.from(`%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n% ${words}\n%%EOF`);
const word = (words) => Buffer.concat([Buffer.from('PK\u0003\u0004'), Buffer.from(words.padEnd(4000, '.'))]);
const photo = (words, w = 3000) => { const c = createCanvas(w, 2000), g = c.getContext('2d'); g.fillStyle = words === 'OLD' ? '#a00' : '#00a'; g.fillRect(0, 0, w, 2000); for (let i = 0; i < 20000; i++) { g.fillStyle = `hsl(${i % 360} 80% 50%)`; g.fillRect((i * 97) % w, (i * 31) % 2000, 9, 9); } return c.toBuffer('image/jpeg'); };
const small = (words) => { const c = createCanvas(words === 'OLD' ? 60 : 40, 40), g = c.getContext('2d'); g.fillStyle = '#a00'; g.fillRect(0, 0, 60, 40); return c.toBuffer('image/png'); };
const FILES = { 'letter.docx': word, 'letter.pdf': pdf, 'letter.jpg': photo, 'small.png': small };
for (const [engine, kind] of Object.entries({ chromium, firefox, webkit })) {
  const browser = await kind.launch();
  for (const port of [8793, 8803]) for (const [file, made] of Object.entries(FILES)) for (const then of ['changed', 'touched', 'gone', 'kept']) {
    const name = `${engine} ${NAMES[port]} ${file} ${then}`, path = `${dir}/${engine}-${port}-${then}-${file}`, olds = made('OLD'), news = made('NEW');
    writeFileSync(path, olds);
    const context = await browser.newContext({ viewport: { width: 390, height: 664 } });
    await context.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* none */ } });
    const page = await context.newPage(); page.on('pageerror', (e) => console.log(name, 'FAULT', e.message));
    let sent = null;
    await page.route('**/try', (r) => { if (r.request().method() !== 'POST') return r.fallback(); try { sent = Buffer.from(JSON.parse(r.request().postData()).file.data, 'base64'); } catch { sent = Buffer.from('nothing'); } return r.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'SENT', busy: true }) }); });
    const which = () => { if (!sent) return 'nothing sent'; if (sent.equals(olds)) return 'the OLD one sent'; if (sent.equals(news)) return 'the NEW one sent'; return `sent ${sent.length} bytes (made smaller)`; };
    const press = async () => { sent = null; await page.locator('#mynotes-make').click(); await wait(1500); return `${which()}: "${await page.locator('#mynotes-says').textContent()}"`; };
    try {
      await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(500);
      await page.locator('#make input[type=file]').first().setInputFiles(path); await wait(file === 'letter.jpg' ? 1800 : 500);
      await wait(1100);   // a second later, as a file's time is kept in whole seconds in places
      if (then === 'changed') writeFileSync(path, news); if (then === 'touched') writeFileSync(path, olds); if (then === 'gone') unlinkSync(path);
      const first = await press(); console.log(name, '| first press', first);
      if (then === 'changed' && file === 'letter.docx') await page.screenshot({ path: `${out}/${engine}-${NAMES[port]}-changed.png` });
      if (then !== 'kept') console.log(name, '| pressed again', await press());
      if (then === 'changed') { await page.locator('#make input[type=file]').first().setInputFiles(path); await wait(file === 'letter.jpg' ? 1800 : 500); console.log(name, '| chosen again', await press()); }
    } catch (err) { console.log(name, 'STOPPED', err.message.split('\n')[0]); }
    await context.close();
  }
  await browser.close();
}
