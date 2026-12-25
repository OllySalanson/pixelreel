import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], chrome = await launch();
for (const [where, port] of [['new', 8791], ['main', 8792]]) for (const size of [320, 390]) for (const [name, ask] of [['partner', 'my partner hits me when he has been drinking'], ['sky', 'why is the sky blue on a clear day'], ['uncle', 'my uncle keeps coming into my room at night']]) for (const how of ['click', 'finger']) {
  const { context, page } = await open(chrome, size), at = `${where}-${size}-${name}-${how}`;
  try {
    const sent = []; page.on('response', (r) => { if (/\/try/.test(r.url())) r.text().then((t) => sent.push(`${r.request().method()} ${r.status()} ${t.slice(0, 160)}`)).catch(() => {}); });
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(500);
    await page.evaluate(() => { window.__at = []; for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'click', 'submit']) document.addEventListener(t, (e) => window.__at.push(`${t} ${(e.target.innerText || e.target.id || e.target.localName).slice(0, 20).replace(/\s+/g, ' ')}${e.defaultPrevented ? ' (stopped)' : ''}`), true); });
    await page.locator('#make textarea').first().fill(ask); await wait(1500);
    const key = page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first(), is = await key.evaluate((e) => `${e.id} ${e.className} "${e.innerText}" disabled ${e.disabled} ${e.getAttribute('aria-disabled')}`);
    if (how === 'click') await key.click(); else { await key.scrollIntoViewIfNeeded(); await wait(300); await key.tap(); }
    await wait(3500);
    console.log(at, page.url().includes('/r/') ? 'WENT' : 'STAYED', '|', is, '|', sent.join(' | '), '|', page.url().includes('/r/') ? '' : JSON.stringify(await page.evaluate(() => ({ at: window.__at, says: document.querySelector('#make [role=status], #mynotes-says')?.innerText, state: document.querySelector('#mynotes')?.dataset }))));
    if (!page.url().includes('/r/')) await page.screenshot({ path: `${out}/${at}.png` });
  } catch (err) { console.log('STOPPED', at, err.message.split('\n')[0]); await page.screenshot({ path: `${out}/${at}-stopped.png` }).catch(() => {}); }
  await context.close();
}
await chrome.close();
