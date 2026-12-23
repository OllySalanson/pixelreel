// A phone set to Spanish while Claude is away: a question on the page tapped, and one typed in English.
import { devices } from 'playwright';
import { pair } from './pair.mjs';

// two writers, as live has: the one that writes English, and Claude, whose key is refused once the stand is open
const patch = (s) => s
  .replace("import { TryError } from '../service/try.mjs';", "import { TryError } from '../service/try.mjs';\nimport { eitherWriter } from '../service/writer.mjs';")
  .replace('async function writer(source,', 'async function plain(source,')
  .replace('/** Stands in for Claude Haiku saying', `const refused = async (source, opts) => { if (hurry) return plain(source, opts); await wait(700); throw new TryError(PAUSED_SAYS, { free: true, paused: true }); };
plain.made = { model: 'the writer in English' }; refused.made = { model: 'Claude' };
const writer = eitherWriter({ other: plain, claude: refused, log });
/** Stands in for Claude Haiku saying`);

await pair({
  after: 'mend/phone-language', patch, env: { PIXELREEL_LANGUAGES: 'spanish,german,french', PIXELREEL_FLOW_PACE: '0.3', PIXELREEL_FLOW_READY: '6' },
  look: { ...devices['Pixel 7'], locale: 'es-ES', timezoneId: 'Europe/Madrid' },
  steps: async ({ page, shot, url, say }) => {
    const make = async (what, name) => {
      await page.goto(url);
      await what();
      await page.click('#mynotes-make');
      await page.waitForURL(/\/r\//, { timeout: 60_000 });
      const id = page.url().match(/\/r\/([^/#?]+)/)[1], from = Date.now();
      let play = null;
      do { await page.waitForTimeout(500); play = await (await page.request.get(`${url}/r/${id}/play.json`)).json(); } while (!['ready', 'failed'].includes(play.state) && Date.now() - from < 90_000);
      await page.waitForTimeout(2500);
      say(`${name}: ${play.state} after ${Math.round((Date.now() - from) / 1000)} s${play.error ? `: ${play.error}` : ''}${play.language ? ` in ${play.language}` : ''}`);
      await shot(name);
    };
    const typed = (words) => async () => { await page.fill('#make textarea, #make [contenteditable]', words); };
    await make(typed('How does a volcano work?'), 'typed');
    await make(async () => page.locator('[data-try-note]').first().click(), 'tapped');
  }
});
