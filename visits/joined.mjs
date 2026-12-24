// The box with both changes in it: one photo, a blurred one, two sides of a letter, one saved again before Make it, and no internet, where everything said must be seen
import { chromium } from 'playwright'; import { createRequire } from 'node:module';
import { mkdirSync, unlinkSync, writeFileSync } from 'node:fs'; import { SIZES, wait } from './lib.mjs';
const out = process.argv[2], dir = `${process.env.RUNNER_TEMP}/files`; mkdirSync(dir, { recursive: true });
const require = createRequire(process.cwd() + '/package.json'), { createCanvas, GlobalFonts } = require('@napi-rs/canvas'); GlobalFonts.registerFromPath('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 'Letter');
const letter = (side, { soft = false } = {}) => { const c = createCanvas(1500, 2100), g = c.getContext('2d'); g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, 1500, 2100); g.fillStyle = '#222'; g.font = '34px Letter'; if (soft) g.filter = 'blur(9px)'; for (let y = 160; y < 2000; y += 58) g.fillText(`${side}: Your council tax for the year is ${(y * 7.13).toFixed(2)} pounds, by the ${y % 28 + 1}th.`, 90, y); return c.toBuffer('image/jpeg'); };
const put = (name, bytes) => { const path = `${dir}/${name}`; writeFileSync(path, bytes); return path; };
const browser = await chromium.launch();
for (const size of [320, 390, 1280]) {
  for (const what of ['one', 'blurred', 'two', 'two, second blurred', 'five', 'a photo saved again', 'two, first saved again', 'offline with two']) {
    const context = await browser.newContext({ ...SIZES[size], locale: 'en-GB' }), name = `${size}-${what.replaceAll(/[ ,]+/g, '-')}`;
    await context.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* none */ } });
    const page = await context.newPage(); page.on('pageerror', (e) => console.log(name, 'FAULT', e.message));
    let sent = 0; await page.route('**/try', (r) => { if (r.request().method() !== 'POST') return r.fallback(); try { sent = Buffer.from(JSON.parse(r.request().postData()).file.data, 'base64').length; } catch { sent = -1; } return r.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Pixel Reel is busy. Try again in a minute.', busy: true }) }); });
    const add = async (...paths) => { await page.locator('#make input[type=file]').first().setInputFiles(paths); await wait(1800); };
    const seen = async (step) => { const at = await page.evaluate(() => { const s = document.getElementById('mynotes-says'), b = s.getBoundingClientRect(); return { says: s.textContent, whole: b.top >= 0 && b.bottom <= innerHeight, chip: document.querySelector('.is-file')?.innerText.replace(/\s+/g, ' ') ?? '', at: Math.round(b.bottom), high: innerHeight }; }); console.log(name, '|', step, '|', at.whole ? 'SEEN' : `NOT SEEN (foot ${at.at} of ${at.high})`, '|', at.says, '| chip:', at.chip); await page.screenshot({ path: `${out}/${name}-${step.replaceAll(' ', '-')}.png` }); };
    const press = async (step) => { sent = 0; await page.locator('#mynotes-make').click(); await wait(1800); await seen(step); console.log(name, '|', step, '| sent', sent); };
    const a = put(`${size}-front.jpg`, letter('Front')), b = put(`${size}-back.jpg`, letter('Back')), soft = put(`${size}-soft.jpg`, letter('Soft', { soft: true }));
    try {
      await page.goto('http://localhost:8792/', { waitUntil: 'load' }); await wait(500);
      if (what === 'one') await add(a); else if (what === 'blurred') await add(soft); else if (what === 'five') await add(a, b, a, b, a);
      else if (what === 'two, second blurred') { await add(a); await add(soft); } else if (what === 'a photo saved again') await add(a); else { await add(a); await add(b); }
      await seen('added');
      if (what.includes('saved again')) { await wait(1100); writeFileSync(a, letter('Front, put right, and longer')); await press('pressed'); await press('pressed again'); if (what.startsWith('two')) { await add(b); await seen('a third after that'); } }
      if (what.startsWith('offline')) { await context.setOffline(true); await press('pressed'); }
      if (what === 'one' || what === 'blurred') await press('busy');
    } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); }
    await context.close();
  }
}
await browser.close();
