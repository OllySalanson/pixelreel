// Three slips. The microphone left on: Nan presses Speak in Firefox or Brave, says her question, and the doorbell goes. Is the kitchen still being listened to, and sent, a minute on, in another tab, with the box full?
// A photo cropped after it was chosen: the file on the phone is no longer the one that was picked. And a photo that is gone again (still in the cloud).
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { AS_LIVE, chromium, finish, LAPTOP, line, sleep, stand, together } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_FLOW_HEAR: '1', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const loud = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });   // the pretend microphone beeps once a second
const mic = (port, says, bad = null) => async () => {
  const l = await line(port), sent = []; let n = 0; const began = Date.now();
  l.state.instead = (row, req) => { if (!/\/hear$/.test(req.url)) return null; let bytes = 0; const one = { at: Date.now() - began }; sent.push(one); req.on('data', (d) => { bytes += d.length; one.bytes = bytes; }); req.resume(); return bad && n++ > 1 ? bad : [200, 'application/json', JSON.stringify({ text: says(n++) })]; };
  const context = await loud.newContext({ ...LAPTOP, permissions: ['microphone'], proxy: l.proxy }); await context.addInitScript(() => { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; const get = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.__mics = []; navigator.mediaDevices.getUserMedia = async (o) => { const s = await get(o); window.__mics.push(...s.getTracks()); return s; }; });
  const page = await context.newPage(), t0 = Date.now(), heard = () => page.evaluate(() => `microphone ${window.__mics.map((t) => t.readyState).join() || 'never on'}; box holds ${document.querySelector('.mynotes textarea').value.length} letters; the key says ${document.querySelector('.mynotes [aria-pressed]')?.title}; under it "${document.querySelector('.mynotes [role=status], .mynotes-says')?.innerText ?? ''}"`), say = async (what) => { const real = sent; console.log(`[mic-${says.name}] ${((Date.now() - t0) / 1000).toFixed(0)}s ${what}: ${await heard()}; pieces of the kitchen sent so far: ${real.length} `); };
  await page.goto(here.url); await sleep(1500); await page.locator('.mynotes button[aria-pressed]:visible').first().click(); await sleep(4000); await say('Nan speaks');
  await sleep(20000); await say('the doorbell went 20 s ago'); await page.screenshot({ path: join(out, `mic-${says.name}.jpg`), type: 'jpeg', quality: 60 });
  const other = await context.newPage(); await other.goto('about:blank'); await other.bringToFront(); await page.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true }); Object.defineProperty(document, 'visibilityState', { get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
  await sleep(20000); await say('another tab for 20 s'); await sleep(20000); await say('another tab for 40 s'); await page.locator('.mynotes button[aria-pressed]:visible').first().click(); await sleep(3000); await say('she presses Done'); await context.close();
};
// Bea attaches the letter she wrote in Word, sees a slip in it, puts it right in Word and saves. The box still holds the one she picked. The same with a PDF and a picture, in three browsers.
import { firefox, webkit } from './kit.mjs';
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/MediaBox[0 0 300 300]/Parent 2 0 R>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FAAhKDveksOjmAAAAAElFTkSuQmCC', 'base64');
const { execFileSync } = await import('node:child_process'); const { mkdtempSync, readFileSync, mkdirSync } = await import('node:fs'); const { tmpdir } = await import('node:os');
const w = mkdtempSync(join(tmpdir(), 'word-')); mkdirSync(join(w, 'word')); mkdirSync(join(w, '_rels'));
writeFileSync(join(w, '[Content_Types].xml'), '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
writeFileSync(join(w, '_rels/.rels'), '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
writeFileSync(join(w, 'word/document.xml'), `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${'<w:p><w:r><w:t>The bins go out on Tuesday from now on, not on Monday.</w:t></w:r></w:p>'.repeat(8)}</w:body></w:document>`);
execFileSync('zip', ['-qr', 'letter.docx', '.'], { cwd: w }); const DOCX = readFileSync(join(w, 'letter.docx'));
const files = (kind, tool) => async () => {
  const br = await tool.launch();
  for (const [ext, bytes, then] of [['docx', DOCX, 'not touched'], ['docx', DOCX, 'saved again'], ['pdf', PDF, 'saved again'], ['png', PNG, 'saved again']]) {
    const path = join(mkdtempSync(join(tmpdir(), 'f-')), `letter.${ext}`); writeFileSync(path, bytes);
    const page = await (await br.newContext({ ...LAPTOP })).newPage(); await page.goto(here.url); await sleep(1200);
    await page.locator('input[type=file]').first().setInputFiles(path); await sleep(900); if (then === 'saved again') writeFileSync(path, Buffer.concat([bytes, Buffer.from(' ')]));
    await page.locator('button:visible').filter({ hasText: /^Make it/ }).first().click(); await page.waitForURL(/\/r\//, { timeout: 6000 }).catch(() => {}); await sleep(500);
    console.log(`[file-${kind}] ${ext}, ${then}: ${await page.evaluate(() => (/\/r\//.test(location.pathname) ? 'its reel is being made' : `NO REEL. It says: ${[...document.querySelectorAll('.mynotes *')].filter((e) => !e.children.length && e.offsetWidth && /file|read|could|error|permission|again/i.test(e.textContent)).map((e) => e.textContent.trim()).join(' / ')}`))}`);
    if (then === 'saved again' && ext === 'docx') await page.screenshot({ path: join(out, `file-${kind}.jpg`), type: 'jpeg', quality: 70 });
    await page.close();
  }
  await br.close();
};
await together(mic(8811, function quiet() { return 'How do I look after a tomato plant'; }), mic(8812, function kitchen(n) { return `and then he said to me ${'that the money was all gone '.repeat(n + 1)}`; }), mic(8813, function toobusy() { return 'How do I look'; }, [429, 'application/json', '{"error":"busy"}']));
await loud.close(); await finish(out); await here.stop(); process.exit(0);
