// Under a reel of somebody's own letter, and of a question: the keys under the film, and the reel on one page with its two keys
import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch(), BIG = { font: 'opendyslexic', size: '3', space: '3' };
const LETTER = 'Dear parent or carer,\n\nYear 4 are going swimming on Tuesday 12 January 2027. Please send a towel, a swimming cap and £3.50 in a named envelope by Friday 8 January.\n\nPupils must be at the school gate by 8.45 a.m. If your child cannot swim that day, ring the school office on 01632 960 001.\n\nYours sincerely,\nThe school office';
const box = (e) => { const b = e?.getBoundingClientRect(); return b && b.height && getComputedStyle(e).visibility !== 'hidden' ? [b.left, b.top, b.width, b.height].map(Math.round).join(',') : '-'; };
const one = async (port, size, kind, how = '') => {
  const name = `${port === 8791 ? 'was' : 'now'}-${kind}-${size}${how && `-${how}`}`;
  const { context, page } = await open(browser, size, { ...(how === 'big' ? { comfort: BIG } : how === 'every' ? { comfort: { words: 'all', every: '1', captions: 'every' } } : {}), more: { serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] } });
  try {
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(500);
    await page.locator('#make textarea').first().fill(kind === 'letter' ? LETTER : 'why does swiss cheese have holes');
    await page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first().click(); await page.waitForURL(/\/r\//, { timeout: 40000 });
    await wait(300); const early = await page.evaluate(() => { const b = document.querySelector('.watch-foot > .row > [data-website]'); return b ? getComputedStyle(b).display : 'none there'; });
    await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting') && !document.getElementById('sheet').hidden, null, { timeout: 60000 });
    await page.waitForFunction(() => { const b = document.querySelector('[data-send-it]'); return b && !b.hidden; }, null, { timeout: 30000 }).catch(() => {}); await wait(900);
    const look = await page.evaluate(`(() => { const box = ${box}; return { own: document.querySelector('#watch')?.dataset.ownPaper ?? null, keys: [...document.querySelectorAll('.watch-foot > .row > :is(a, button)')].map((b) => b.textContent.trim().slice(0, 24) + ' ' + box(b)).filter((l) => !l.endsWith(' -')), wide: document.documentElement.scrollWidth - innerWidth, sheet: [...document.querySelectorAll('.sheet-part .head button')].map((b) => b.textContent.trim() + ' ' + box(b)) }; })()`);
    await page.screenshot({ path: `${out}/${name}.png` });
    await page.evaluate(() => document.getElementById('sheet').scrollIntoView()); await wait(500);
    let said = '';
    if (port === 8792) { await page.locator('#sheet-copy').click(); await wait(300); said = await page.evaluate(() => document.getElementById('sheet-copied').textContent); look.copied = (await page.evaluate(() => navigator.clipboard.readText())).slice(0, 120).replace(/\n/g, ' / '); }
    await page.screenshot({ path: `${out}/${name}-sheet.png` });
    if (size === 1280 && !how) { await page.emulateMedia({ media: 'print' }); await wait(200); look.printed = await page.evaluate(() => [...document.querySelectorAll('.sheet-part button, #sheet-copied')].map((b) => b.id + ' ' + (b.offsetHeight ? 'SEEN' : 'no')).join(', ')); await page.emulateMedia({ media: 'screen' }); }
    await page.locator('.watch-foot [data-send-it]').click({ timeout: 8000 }); await wait(600);
    look.panel = await page.evaluate(() => [...document.querySelectorAll('#send :is(a, button)')].filter((b) => b.offsetHeight).map((b) => b.textContent.trim().slice(0, 22)).join(' | '));
    console.log(name, '| at first', early, '| own', look.own, '|', look.keys.join(' ; '), '| wide', look.wide, '| sheet', look.sheet.join(' ; '), '| says', said, '|', look.copied ?? '', '| print', look.printed ?? '', '| Send it:', look.panel);
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); await page.screenshot({ path: `${out}/${name}-stopped.png` }).catch(() => {}); }
  await context.close();
};
const jobs = [];
if (!process.env.FEW) for (const port of [8791, 8792]) for (const kind of ['letter', 'question']) for (const size of [320, 390, 820, 1280, 1366]) jobs.push([port, size, kind]);
if (process.env.FEW) jobs.push([8792, 390, "letter"], [8792, 320, "letter"], [8792, 1280, "letter"], [8792, 820, "question"], [8792, 390, "letter", "big"]); else for (const [size, how] of [[320, "big"], [390, 'big'], [1280, 'big']]) jobs.push([8792, size, 'letter', how], [8791, size, 'letter', how]);
await Promise.all(Array.from({ length: 3 }, async () => { while (jobs.length) await one(...jobs.shift()); }));
await browser.close();
