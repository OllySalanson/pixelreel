// what goes wrong while it is made: a link that will not load, the internet gone, asked for with the voice chosen, and the other panels
import { SIZES, wait, open, launch } from './lib.mjs';
const [site, out] = process.argv.slice(2);
const only = (process.env.ONLY ?? Object.keys(SIZES).join()).split(',');
const browser = await launch();
const ask = async (page, words) => {
  await page.goto(site); await wait(800);
  await page.locator('#make textarea, #make input[type=text]').first().fill(words);
  await page.getByRole('button', { name: /^Make it/ }).first().click();
  await page.waitForURL(/\/r\//, { timeout: 20000 });
};
await Promise.all(only.flatMap((size) => [
  async () => {
    const { context, page } = await open(browser, size);
    try { await ask(page, 'https://nowhere.invalid/page'); await wait(7500); await page.screenshot({ path: `${out}/${size}-a-link-failed.png` }); } catch (e) { console.log(size, 'a', e.message.slice(0, 200)); }
    await context.close();
  },
  async () => {
    const { context, page } = await open(browser, size);
    try { await ask(page, 'Why is the sky blue?'); await wait(5000); await context.setOffline(true); await wait(5000); await page.screenshot({ path: `${out}/${size}-b-offline.png` }); await context.setOffline(false); await wait(6000); await page.screenshot({ path: `${out}/${size}-b-online-again.png` }); } catch (e) { console.log(size, 'b', e.message.slice(0, 200)); }
    await context.close();
  },
  async () => {
    const { context, page } = await open(browser, size);
    try {
      await page.goto(site); await wait(800);
      const voice = page.locator('#make button', { hasText: /Imogen|Read by/ }).first();
      await voice.click({ timeout: 4000 }); await wait(900); await page.screenshot({ path: `${out}/${size}-c-voices.png` });
      await page.mouse.wheel?.(0, 600); await wait(400); await page.screenshot({ path: `${out}/${size}-c-voices-down.png` });
    } catch (e) { console.log(size, 'c', e.message.slice(0, 200)); }
    await context.close();
  }
].map((one) => one())));
await browser.close();
