// For a visit: a stand of its own with the front door on, a visitor in a browser, and pictures with the words on them.
import { spawn } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const wait = (ms) => new Promise((done) => setTimeout(done, ms));

export async function stand(port, env = {}) {
  const log = join(tmpdir(), `stand-${port}.log`), clock = join(tmpdir(), `stand-${port}.clock`);
  writeFileSync(log, ''); writeFileSync(clock, '0');
  const child = spawn(process.execPath, ['--import', './visits/clock.mjs', 'scripts/flow-stand.mjs', String(port)], { env: { ...process.env, VISIT_CLOCK: clock, PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_READY: '6', PIXELREEL_FLOW_PACE: '0.25', PIXELREEL_FLOW_DOOR_KEY: '', ...env } });
  child.stdout.on('data', (data) => appendFileSync(log, data));
  child.stderr.on('data', (data) => appendFileSync(log, data));
  const site = `http://localhost:${port}`;
  for (let i = 0; i < 120; i++) { try { if ((await fetch(site)).ok) break; } catch { /* not yet */ } await wait(500); }
  return {
    site, stop: () => child.kill(), log: () => readFileSync(log, 'utf8'), later: async (ms) => { writeFileSync(clock, String(ms)); await wait(500); },
    mail: (to) => { const found = [...readFileSync(log, 'utf8').matchAll(new RegExp(`email to ${to.replace(/[.+]/g, '\\$&')}:\\nYour Pixel Reel sign-in number is (\\d+)[\\s\\S]*?(http\\S+)`, 'g'))].at(-1); return found && { number: found[1], link: found[2] }; }
  };
}

/** Pictures in `out`/`who`, numbered, each with what was on the screen written beside it. */
export function camera(page, out, who) {
  const dir = join(out, who); mkdirSync(dir, { recursive: true });
  let n = 0;
  const born = Date.now();
  return async (name, note = '') => {
    const file = `${String(++n).padStart(2, '0')}-${name}`;
    await page.screenshot({ path: join(dir, `${file}.png`) });
    const words = await page.evaluate(() => {
      const open = document.querySelector('dialog[open]');
      const seen = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
      const rows = [];
      for (const el of (open ?? document).querySelectorAll('h1,h2,h3,p,button,a,label,li,textarea,input,dt,dd,summary')) {
        if (!seen(el)) continue;
        const box = el.getBoundingClientRect();
        if (box.bottom < 0 || box.top > innerHeight) continue;
        const said = String((el.matches('textarea,input') ? el.value : el.innerText) ?? '').trim().replace(/\s+/g, ' ');
        if (said && !rows.includes(said)) rows.push(said);
      }
      return { panel: Boolean(open), at: location.pathname + location.hash, rows: rows.slice(0, 60) };
    });
    writeFileSync(join(dir, `${file}.json`), JSON.stringify({ note, seconds: Math.round((Date.now() - born) / 1000), ...words }, null, 1));
    console.log(`[${who}] ${file} ${words.at}${words.panel ? ' (panel)' : ''} ${note}`);
  };
}

export async function quiet(context) {
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
}

export const box = async (page, words) => { await page.fill('#mynotes-box', words); await wait(300); };
export const press = (page) => page.click('#mynotes-make');
/** Presses Make it and waits for the reel's page, or for the panel or a line in the box: 'reel', 'panel' or 'line'. */
export async function make(page, words) {
  if (words) await box(page, words);
  const from = page.url();
  await press(page);
  for (let i = 0; i < 100; i++) {
    await wait(200);
    if (page.url() !== from && /\/r\//.test(page.url())) { await page.waitForLoadState('load'); return 'reel'; }
    const now = await page.evaluate(() => ({ panel: Boolean(document.getElementById('account')?.open), says: document.getElementById('mynotes-says')?.textContent ?? '' })).catch(() => null);
    if (now?.panel) return 'panel';
    if (now?.says && now.says !== 'One moment.') return 'line';
  }
  return 'nothing';
}
export async function reelReady(page) {
  const id = /\/r\/([^/#?]+)/.exec(page.url())?.[1];
  for (let i = 0; i < 200; i++) {
    const state = await page.evaluate(async (one) => (await (await fetch(`/r/${one}/play.json`)).json()).state, id).catch(() => null);
    if (state === 'ready' || state === 'failed') return state;
    await wait(300);
  }
  return 'late';
}
/** To the reel's end, as Next pressed over and over takes a viewer there. */
export async function toTheEnd(page) {
  for (let i = 0; i < 16; i++) {
    const next = page.locator('.reel-next').first();
    if (!(await next.isVisible().catch(() => false)) || !(await next.isEnabled().catch(() => false))) break;
    await next.click({ timeout: 2000 }).catch(() => {});
    await wait(250);
    if (await page.locator('.reel-end').first().isVisible().catch(() => false)) break;
  }
  await wait(1500);
}
export async function byEmail(page, look, theStand, email) {
  await page.fill('#account-address', email);
  await page.click('#account-email button[type="submit"]');
  await page.waitForSelector('#account-number:not([hidden])', { timeout: 15000 });
  await wait(400);
  await look('panel-number', 'the email has been sent');
  const { number } = theStand.mail(email);
  await page.fill('#account-digits', number);
  await page.click('#account-number button[type="submit"]');
  await page.waitForSelector('#account-in:not([hidden])', { timeout: 10000 });
  await wait(700);
}
