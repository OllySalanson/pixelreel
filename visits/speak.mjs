// Speak on a phone that stops by itself and hands half-heard pieces over as final, acted out as Chrome 124 on Android does it: main on 8791, this branch on 8792.
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
const out = process.argv[2], said = [];
const AGENT = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';
const ears = () => {
  window.goes = 0;
  class Ears extends EventTarget {
    start() { window.goes++; window.ears = this; setTimeout(() => this.onstart?.(new Event('start')), 50); this.quiet = setTimeout(() => this.done(), 5200); }
    stop() { this.done(); } abort() { this.done(); }
    done() { clearTimeout(this.quiet); if (!this.over) { this.over = true; setTimeout(() => this.onend?.(new Event('end')), 80); } }
  }
  window.webkitSpeechRecognition = window.SpeechRecognition = Ears;
  // said to whatever listens as each word comes; to nobody where nothing does
  window.say = async (tries) => {
    const mine = window.ears, list = [];
    if (mine.over) return 'said to nobody';
    clearTimeout(mine.quiet);
    for (const [i, text] of tries.entries()) {
      const last = i === tries.length - 1, one = Object.assign([{ transcript: text, confidence: last ? 0.9 : 0 }], { isFinal: mine.continuous ? true : last });
      if (mine.continuous) list.push(one); else list[0] = one;
      mine.onresult?.(Object.assign(new Event('result'), { results: [...list], resultIndex: list.length - 1 }));
      await new Promise((d) => setTimeout(d, 260));
    }
    mine.done();
    return 'heard';
  };
};
const browser = await chromium.launch();
for (const [name, port] of [['before', 8791], ['now', 8792]]) {
  for (const [what, wait, tries] of [
    ['slow', 9000, ['why', 'why does', 'why does my boiler', 'why does my boiler keep', 'why does my boiler keep losing pressure']],
    ['pieces', 600, ['my', 'my uncle', 'my uncle keeps', 'my uncle keeps coming', 'my uncle keeps coming into my room']],
    ['mind', 600, ['how do I', 'how do I tell my door', 'how do I tell my daughter', 'How do I tell my daughter I am moving']],
    ['nobody', 34000, null]
  ]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 700 }, userAgent: AGENT, hasTouch: true, isMobile: true, timezoneId: 'Europe/London' }), page = await context.newPage();
    page.on('pageerror', (err) => said.push(`${name} ${what}: ERROR ${err.message}`));
    await page.addInitScript(() => localStorage.setItem('pixelreel-count', 'off')); await page.addInitScript(ears);
    await page.goto(`http://localhost:${port}/`); await page.waitForTimeout(1200);
    await page.locator('#mynotes-mic').click(); await page.waitForTimeout(wait);
    const heard = tries ? await page.evaluate((t) => window.say(t), tries) : 'nothing said';
    await page.waitForTimeout(1600);
    said.push(`${name} ${what}: ${JSON.stringify({ heard, ...(await page.evaluate(() => ({ goes: window.goes, box: document.querySelector('#mynotes-box').value, key: document.querySelector('#mynotes-mic').title, says: document.querySelector('#mynotes-says').innerText, ring: Boolean([...document.querySelectorAll('a[href^="tel:"]')].find((a) => a.getClientRects().length)) }))) })}`);
    await page.screenshot({ path: `${out}/${name}-${what}.png` });
    await context.close();
  }
}
await browser.close();
writeFileSync(`${out}/said.txt`, said.join('\n')); console.log(said.join('\n'));
