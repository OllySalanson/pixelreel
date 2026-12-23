// The front door on: a stranger's first try is a link that will not open, and then they ask something else.
import { devices } from 'playwright';
import { pair } from './pair.mjs';

await pair({
  after: 'mend/link-gives-back', env: { PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_PACE: '0.3', PIXELREEL_FLOW_READY: '2' },
  look: { ...devices['Pixel 7'], locale: 'en-GB' },
  steps: async ({ page, shot, url, say }) => {
    const press = async (words) => {
      await page.goto(url);
      await page.fill('#mynotes-box', words);
      await page.waitForTimeout(1500);
      await page.click('#mynotes-make');
    };
    await press('https://nowhere.invalid/page');
    await page.waitForURL(/\/r\//, { timeout: 60_000 });
    await page.getByText('would not load').first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(1200);
    await shot('link');
    await press('How does a volcano work?');
    await Promise.race([page.waitForURL(/\/r\//, { timeout: 40_000 }).catch(() => {}), page.getByText(/sign in to make/i).first().waitFor({ timeout: 40_000 }).catch(() => {})]);
    await page.waitForTimeout(12_000);
    say(`the second: ${page.url().replace(url, '')}`);
    await shot('second');
  }
});
