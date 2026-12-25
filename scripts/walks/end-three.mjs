// What the tab, the lock screen and the lists say of the three, too. The end of one of the site's own questions, a typed one and a frightened one, for whoever made it and whoever is sent it: only the first may have anything playful. On a stand, its writer a stand-in.
const PORT = 9400 + 3 * (Math.floor(Date.now() / 1000) % 60);
import { createHash } from 'node:crypto';
import { AS_LIVE, browserOf, closeAll, sleep, stand } from './kit.mjs';
const out = process.argv[3], here = await stand(PORT, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_REELS_WITHOUT_ACCOUNT: '500/day', PIXELREEL_STOP: '5000' }), browser = await browserOf();
const TRIED = [['OURS', 'Why does popcorn pop?', true], ['TYPED', 'how do i tell my boss i am leaving', false], ['FRIGHTENED', 'my uncle keeps coming into my room', false]];
const size = (small) => ({ ...(small ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } }), locale: 'en-GB', timezoneId: 'Europe/London' });
/** Plays the reel on `page` to its end, and says what moved after it: frames of its picture for ten seconds, and what stands over and under it. */
async function toEnd(page, name) {
  const ended = () => page.evaluate(() => document.querySelector('main .reel').classList.contains('end-shown'));
  if (!await page.evaluate(() => /^0:\d\d \//.test(document.querySelector('main .reel-time')?.textContent ?? ''))) await page.locator('main .reel :is(.reel-big, .reel-play):visible').first().click({ timeout: 6000 }).catch(() => {});
  const last = () => page.evaluate(() => document.querySelector('main .reel-next')?.disabled ?? true);
  for (let n = 0; n < 40 && !await last() && !await ended(); n++) { await page.locator('main .reel-next').first().click({ timeout: 900 }).catch(() => {}); await sleep(450); }
  const frames = [], canvas = page.locator('main .reel canvas').first(); let shots = 0, before = null;
  for (let n = 0; n < 60 && !await ended(); n++) { await sleep(150); }
  const from = Date.now();
  while (Date.now() - from < 9000) { const now = createHash('sha1').update(await canvas.screenshot()).digest('hex'); if (now !== before && shots < 8) { await page.locator('main .reel').first().screenshot({ path: `${out}/${name}-${shots}.png` }); shots += 1; } before = now; frames.push(now); await sleep(250); }
  await page.screenshot({ path: `${out}/${name}-page.png` });
  return page.evaluate((moved) => { const r = document.querySelector('main .reel'), seen = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
    return { ended: r.classList.contains('end-shown'), moved, bow: r.classList.contains('has-after'), jokes: document.querySelectorAll('main .cast-key').length, faces: Boolean(document.querySelector('.which-board')), next: [...document.querySelectorAll('#watch-next a, #watch-next button')].filter(seen).length, rings: [...document.querySelectorAll('main a[href^="tel:"]')].filter(seen).length }; }, new Set(frames).size);
}
await Promise.all(TRIED.map(async ([kind, question, plays], i) => {
  try {
    await sleep(i * 1500);
    const page = await (await browser.newContext(size(i !== 1))).newPage(); await page.goto(here.url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(1500); await page.locator('#mynotes-box').fill(question); await sleep(900); await page.locator('#mynotes-make').click();
    for (let n = 0; n < 60 && !/\/r\//.test(page.url()); n++) await sleep(300);
    let faces = false; for (let n = 0; n < 90; n++) { faces ||= await page.evaluate(() => Boolean(document.querySelector('.which-board'))); if (await page.evaluate(() => Boolean(document.querySelector('main .reel')?.pixelreel?.player && !document.querySelector('main .reel').classList.contains('is-waiting') && /\d \//.test(document.querySelector('main .reel-time')?.textContent ?? '')))) break; await sleep(400); }
    await sleep(1200);
    const sent = await (await browser.newContext(size(i === 1))).newPage(); await sent.goto(page.url().split('#')[0], { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(2500);
    const outside = (p) => p.evaluate(() => `tab "${document.title}", lock screen "${navigator.mediaSession?.metadata ? `${navigator.mediaSession.metadata.title} / ${navigator.mediaSession.metadata.artist}` : 'nothing'}"`);
    const said = { 'made, its maker': await outside(page), 'opened, sent': await outside(sent) }, preview = await (await fetch(page.url().split('#')[0])).text();
    console.log(`THREE note ${kind}: a link sent is drawn as "${/property="og:title" content="([^"]*)"/.exec(preview)?.[1]}", picture ${/property="og:image" content="([^"]*)"/.exec(preview)?.[1]?.replace(/^.*\/(site|r)\//, '$1/').replace(/r\/[^/]+/, 'r/..')}`);
    await sent.screenshot({ path: `${out}/${kind}-sent-start.png` });
    const line = await sent.evaluate(() => { const g = [...document.querySelectorAll('main .reel [class*="guess"], main .reel [class*="suspect"], main .reel [data-guess]')].filter((e) => e.getBoundingClientRect().width > 0); return g.map((e) => e.textContent.trim().replace(/\s+/g, ' ')).filter(Boolean).slice(0, 1).join(''); });
    console.log(`THREE ${Boolean(line) === plays ? 'right' : 'WRONG'} ${kind}, before Play, for whoever is sent it: ${line ? `a line-up, "${line.slice(0, 120)}"` : 'no line-up'}`);
    const [mine, theirs] = await Promise.all([toEnd(page, `${kind}-maker`), toEnd(sent, `${kind}-sent`)]);
    said['ended, its maker'] = await outside(page); said['ended, sent'] = await outside(sent);
    for (const [when, words] of Object.entries(said)) console.log(`THREE note ${kind}, ${when}: ${words}`);
    const keep = await page.evaluate(() => [...document.querySelectorAll('main button, main a')].filter((e) => /^keep it$/i.test(e.textContent.trim()) && e.getBoundingClientRect().width > 0).length);
    await page.locator('main').screenshot({ path: `${out}/${kind}-maker-whole.png` }).catch(() => {});
    const lists = await page.context().newPage(); const listed = {}; for (const at of ['', 'yours']) { await lists.goto(`${here.url.replace(/\/$/, '')}/${at}`); await sleep(1500); listed[at || 'front page'] = await lists.evaluate((id) => document.querySelector('main').innerHTML.includes(id), page.url().split('/r/')[1].split(/[#?]/)[0]); await lists.screenshot({ path: `${out}/${kind}-list-${at || 'front'}.png` }); }
    console.log(`THREE ${(kind === 'FRIGHTENED') === !Object.values(listed).some(Boolean) && (kind === 'FRIGHTENED') === (keep > 0) ? 'right' : 'WRONG'} ${kind}: listed ${JSON.stringify(listed)}, Keep it ${keep}`);
    for (const [who, one] of [['its maker', { ...mine, faces: mine.faces || faces }], ['somebody sent it', theirs]]) {
      const playful = (kind !== 'TYPED' && (one.moved > 1 || one.bow)) || one.jokes > 0 || one.faces || one.next > 0;   // a typed one ends on its own film, no bow: laststrip.js
      console.log(`THREE ${one.ended && (plays ? who !== 'its maker' ? one.bow : one.moved > 1 : !playful) ? 'right' : 'WRONG'} ${kind} "${question}", ${who}: ${one.ended ? 'ended' : 'NEVER ENDED'}, pictures after the end ${one.moved}, bow ${one.bow}, faces ${one.faces}, jokes ${one.jokes}, more to ask ${one.next}, numbers to ring ${one.rings}`);
    }
  } catch (e) { console.log(`THREE WRONG ${kind}: STOPPED ${e.message.split('\n')[0]}`); }
}));
await closeAll(); await here.stop(); process.exit(0);
