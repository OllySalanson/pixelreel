import { open, site } from '/srv/tools/open.mjs';
const shot = new URL(import.meta.url).searchParams.get('shot') ?? process.argv[2];
const { page } = await open({ quiet: true });
await page.goto(site + '/');
// their one reel without an account is made
const made = await page.evaluate(async () => (await (await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX' }, body: JSON.stringify({ notes: ['how do kettles work'] }) })).json()).id);
const wrong = [];
for (const words of ['why does my boiler bang when it starts up', 'what is my back garden worth']) {
  await page.goto(site + '/how'); await page.goto(site + '/'); await page.fill('#mynotes-box', words); await page.click('#mynotes-make');
  await page.waitForFunction(() => /Sign in|all your/.test(document.getElementById('mynotes-says').textContent), null, { timeout: 60000 }); await page.waitForTimeout(600);
  const red = await page.evaluate(() => [...document.querySelectorAll('.urgent')].filter((u) => !u.hidden).map((u) => u.innerText.replace(/\s+/g, ' ').trim()).join(' '));
  if (red) wrong.push(`"${words}" is answered "${red}"`);
}
if (shot) await page.screenshot({ path: shot });
if (!made) { console.log('no first reel'); process.exitCode = 2; } else if (wrong.length) { console.log(`STILL THERE: ${wrong.join('; ')}`); process.exitCode = 1; } else { console.log('GONE'); process.exitCode = 0; }
