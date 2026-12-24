import { open, site, shut } from '/srv/tools/open.mjs';
import { execSync } from 'node:child_process';
const { page } = await open({ like: 'android', width: 360, height: 700, quiet: true }); page.setDefaultTimeout(12000);
const who = `grace${Date.now() % 1e7}@gmail.com`;
await page.goto(`${site}/plans`, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(700); await page.locator('[data-choose]:visible').first().click(); await page.waitForTimeout(500); await page.locator('#account-google').click();
await page.locator('input[name=email]').fill(who); await page.getByRole('button', { name: /continue/i }).click(); await page.waitForURL(/9400/); await page.locator('#till-go').waitFor();   // at the step before paying
// her month's two free reels asked for, as Make it asks for them, while she goes on to pay
const asked = await page.evaluate(async () => { const out = []; for (const note of ['Why is ice slippery?', 'How do trees drink?']) { const res = await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX', 'x-reel-place': 'GB', 'x-reel-zone': 'Europe/London' }, body: JSON.stringify({ notes: [note] }) }); out.push(res.status); } return out; });
await page.locator('#till-go').click(); await page.waitForURL(/9402/); await page.getByText('Pay with a card that pays').click(); await page.waitForURL(/9400/); await page.waitForTimeout(25000);
const log = execSync('site log 1500').toString(), mails = log.split(/(?=\d\d:\d\d:\d\d door: an email to )/).filter((m) => m.includes(`to ${who}`)).map((m) => m.split('\n').slice(0, 8).filter(Boolean).join(' / ')); console.log('reels asked for:', asked.join(), `\n${mails.join('\n')}`);
const paid = mails.findIndex((m) => /£1 paid/.test(m)), wrong = mails.findIndex((m) => /All 2 made/.test(m)), bad = paid >= 0 && wrong > paid; process.exitCode = bad ? 1 : 0; console.log(bad ? 'STILL THERE: "All 2 made ... Want more now?" sent after she paid for ten more' : 'GONE');
await shut();
