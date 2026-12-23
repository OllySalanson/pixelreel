// Does anything at all play for somebody whose phone is not in English, though all they ask is in English?
import { devices, visitor } from './kit.mjs';
const [site, out] = process.argv.slice(2);
const ask = async (name, locale, timezoneId, words) => {
  const v = await visitor(out, name, { look: devices['Pixel 7'], locale, timezoneId });
  await v.land(site); await v.page.waitForTimeout(2500);
  if (words) await v.type(words, { slow: 30 }); else await v.press('.mynotes-try-one');
  await v.page.waitForTimeout(600); await v.press('#mynotes-make');
  for (let i = 0; i < 40; i++) {
    await v.page.waitForTimeout(700);
    const said = await v.page.evaluate(() => `${document.querySelector('[data-watch]')?.dataset.state ?? 'home'} ${document.querySelector('.reel-words')?.innerText ?? document.querySelector('#mynotes-says')?.innerText ?? ''}`.replace(/\s+/g, ' ')).catch(() => '');
    if (/Sorry|0:0[1-9]|only make|not make/.test(said) || (/^ready|^failed/.test(said) && i > 8)) break;
  }
  await v.see('what-came'); await v.leave();
};
await Promise.all([ask('try-one-spain', 'es-ES', 'Europe/Madrid'), ask('exact-spain', 'es-ES', 'Europe/Madrid', 'Why is the sea salty?')]);
await Promise.all([ask('try-one-germany', 'de-DE', 'Europe/Berlin'), ask('english-phone-in-spain', 'en-GB', 'Europe/Madrid', 'Why is the sea salty?')]);
