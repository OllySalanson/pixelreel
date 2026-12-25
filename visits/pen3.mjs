// A photo of a letter goes in the box: the black pen goes over the name and address by itself. On the front page's box, and by Reelie's own key; a phone (Chromium slowed four times, and WebKit) and a laptop; a recipe, which must not bring it
import { SIZES, launch, open, wait, webkit } from './lib.mjs';
SIZES.phone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const out = process.argv[2], here = 'http://localhost:8792/', photo = (name) => `visits/pen-${name}.jpg`;
const look = (page) => page.evaluate(() => { const d = document.querySelector('dialog.pen'), c = d?.querySelector('canvas')?.getBoundingClientRect(), b = [...(d?.querySelectorAll('button') ?? [])].filter((one) => one.getClientRects().length).map((one) => `${one.textContent}${one.disabled ? ' (off)' : ''} ${Math.round(one.getBoundingClientRect().bottom)}`); return { open: Boolean(d?.open), title: d?.querySelector('h2')?.textContent, says: d?.querySelector('.pen-says')?.textContent, photo: c ? [c.left, c.top, c.width, c.height].map(Math.round) : null, keys: b, screen: [innerWidth, innerHeight], box: document.getElementById('mynotes-says')?.textContent, chip: document.querySelector('#mynotes-list .is-file')?.innerText?.replace(/\n+/g, ' | '), bubble: document.querySelector('.munch-bubble')?.textContent }; });
const go = async (browser, size, name, files, { slow = 1, by = 'box' } = {}) => {
  const { context, page } = await open(browser, size);
  try {
    if (slow > 1) { const cdp = await context.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow }); }
    await page.goto(here, { waitUntil: 'load' }); await wait(1200);
    await page.evaluate(() => { new MutationObserver(() => { if (document.querySelector('dialog.pen[open]') && !window.penAt) window.penAt = performance.now(); }).observe(document.body, { childList: true, subtree: true, attributes: true }); });
    if (by === 'reelie') { const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.munch-yours').filter({ visible: true }).first().click()]); await page.evaluate(() => { window.gave = performance.now(); }); await chooser.setFiles(files.map((one) => (one.includes('/') ? one : photo(one)))); }
    else { await page.evaluate(() => { window.gave = performance.now(); }); await page.setInputFiles('#mynotes-files', files.map((one) => (one.includes('/') ? one : photo(one)))); }
    await page.waitForFunction(() => window.penAt, null, { timeout: 15000 }).catch(() => {});
    for (const ms of [250, 500, 700, 900, 1800]) { await wait(ms); await page.screenshot({ path: `${out}/${name}-${ms}.png` }); }
    console.log(name, 'pen after', await page.evaluate(() => Math.round((window.penAt ?? NaN) - window.gave)), 'ms', JSON.stringify(await look(page)));
    if (await page.locator('dialog.pen').count()) {
      for (let i = 0; i < 5 && await page.locator('dialog.pen[open]').count(); i++) { await page.locator('dialog.pen button.btn-gold').click({ timeout: 3000 }).catch(() => {}); await wait(1100); console.log(name, 'says', await page.evaluate(() => document.querySelector('dialog.pen .pen-says')?.textContent ?? 'closed')); await page.screenshot({ path: `${out}/${name}-done-${i}.png` }); }
    }
    await wait(1500); await page.screenshot({ path: `${out}/${name}-after.png` }); console.log(name, 'after', JSON.stringify(await look(page)));
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); await page.screenshot({ path: `${out}/${name}-stopped.png` }).catch(() => {}); }
  await context.close();
};
const chrome = await launch(), safari = await launch(webkit);
// letters as PDFs, printed by a browser as an office does
const maker = await chrome.newPage(), body = 'We have looked at your account and found that a payment is still owed to us for last quarter. If you have paid this since we wrote, please take no notice of this letter and accept our thanks. You can pay online, by phone or at any Post Office, and we will need your account number, which is at the top of this page.';
const letter = (font, more = '') => `<body style="font: 11pt ${font}; margin: 0"><div style="text-align: right; font-size: 9pt">Harrowdene Council<br>Civic Offices<br>Market Street<br>Harrowdene<br>HD1 4QT</div><div style="margin-top: 40pt; line-height: 1.35">Mrs Dilys Pemberton<br>14 Larkspur Close<br>Harrowdene<br>HD3 9LP</div><p style="text-align: right">3 December 2026</p><p>Dear Mrs Pemberton,</p><h2>Council tax reminder</h2>${`<p>${body}</p>`.repeat(4)}<p>Yours sincerely,</p><p>R Hallam</p>${more}</body>`;
const print = async (name, html) => { await maker.setContent(html); await maker.pdf({ path: `${out}/${name}.pdf`, format: 'A4', margin: { top: '50px', bottom: '50px', left: '60px', right: '60px' } }); };
await print('sans', letter('Liberation Sans, Arial, sans-serif')); await print('serif', letter('Liberation Serif, Times, serif', `<div style="break-before: page"><p>${body}</p><p>${body}</p></div>`));
await print('long', letter('Arial', `<div style="break-before: page"><p>${body}</p></div>`.repeat(6))); await print('soup', '<h1>Lentil soup</h1><ul><li>200g red lentils<li>1 onion<li>2 carrots</ul><p>Fry the onion. Add the rest and boil it for half an hour.</p>');
const pdf = (name) => [`${out}/${name}.pdf`];
// the council's letter lying on its side, and upside down
const { createCanvas, loadImage } = await import('@napi-rs/canvas'), { writeFileSync } = await import('node:fs');
for (const [name, quarter] of [['side', 1], ['down', 2]]) {
  const image = await loadImage(photo('council')), flat = quarter % 2, c = createCanvas(flat ? image.height : image.width, flat ? image.width : image.height), g = c.getContext('2d');
  g.translate(c.width / 2, c.height / 2); g.rotate(quarter * Math.PI / 2); g.drawImage(image, -image.width / 2, -image.height / 2); writeFileSync(`${out}/${name}.jpg`, c.toBuffer('image/jpeg', 85));
}
await go(chrome, 'phone', 'photo-phone', ['council'], { slow: 4 });
await go(safari, 'phone', 'photo-iphone', ['tax']);
await go(chrome, 1280, 'photo-laptop', ['council']);
await go(chrome, 320, 'photo-320', ['council']);
await go(chrome, 'phone', 'photo-side', [`${out}/side.jpg`], { slow: 4 });
await go(safari, 'phone', 'photo-down', [`${out}/down.jpg`]);
await go(chrome, 1280, 'photo-reelie', ['council'], { by: 'reelie' });
await go(chrome, 'phone', 'photo-two', ['council', 'tax'], { slow: 4 });
await go(chrome, 'phone', 'photo-soup', ['soup'], { slow: 4 });
await go(chrome, 'phone', 'pdf-phone', pdf('sans'), { slow: 4 });
await go(safari, 'phone', 'pdf-iphone', pdf('serif'));
await go(chrome, 1280, 'pdf-laptop', pdf('serif'));
// what goes: the letter as it is sent, from the laptop
{
  const { context, page } = await open(chrome, 1280);
  let sent = null; await page.route('**/try*', async (route) => { if (route.request().method() === 'POST') { sent = route.request().postData(); await route.fulfill({ status: 503, body: '{}' }); } else await route.continue(); });
  await page.goto(here, { waitUntil: 'load' }); await wait(1000); await page.setInputFiles('#mynotes-files', pdf('serif'));
  await page.waitForSelector('dialog.pen[open]'); await page.locator('dialog.pen button.btn-gold').click(); await wait(900); await page.locator('dialog.pen button.btn-gold').click(); await wait(1500);
  await page.locator('#mynotes-make').click(); await wait(3000);
  const file = sent ? JSON.parse(sent).file : null; console.log('SENT', file ? `${file.type} ${file.name} ${file.data.length}` : sent);
  if (file) (await import('node:fs')).writeFileSync(`${out}/sent.jpg`, Buffer.from(file.data, 'base64'));
  await context.close();
}
await chrome.close(); await safari.close();
