// The lost place, mended: every long page, turned on its side and back in Chrome's engine as a phone, a window made narrower, Firefox and Safari's engine. As it is, then with the mend. Then the tests.
// sheet: 330 wide, 4 of them, /./
process.env.KIT_BRAKE_MS = '500000'; process.env.STAND_FILE = 'real-life/stand-now.mjs';
import { execSync } from 'node:child_process';
const { chromium, firefox, webkit, sleep, stand } = await import('./kit.mjs');
const say = (w) => console.log(`[place] ${w}`);
const at = (p) => p.evaluate(() => { const e = [...document.querySelectorAll('p, li, h2')].find((x) => { const r = x.getBoundingClientRect(); return r.height > 0 && r.bottom > 120; }); return `${Math.round(scrollY)} "${(e?.innerText ?? '?').replace(/\s+/g, ' ').slice(0, 26)}"`; });
const go = async (tag, port) => { const here = await stand(port, { PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1' });
  for (const [name, kind, mobile] of [['chrome as a phone', chromium, true], ['chrome, a window', chromium, false], ['firefox', firefox, false], ['safari as a phone', webkit, true]]) { const b = await kind.launch(), all = []; let kept = 0, n = 0;
    for (const path of ['/', '/how', '/privacy', '/bank', '/help', '/prices', '/claude', '/press']) for (const part of [0.3, 0.7]) { try { const c = await b.newContext({ viewport: { width: 412, height: 783 }, ...(mobile ? { isMobile: true } : {}), hasTouch: true }); const p = await c.newPage(); await p.goto(`http://localhost:${port}${path}`); await sleep(1300);
      await p.evaluate((k) => scrollTo({ top: k * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' }), part); await sleep(900);
      const mark = () => p.evaluate(() => { const line = (document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0) + 12; const seen = [...document.querySelectorAll('main h1, main h2, main h3, main p, main li, main a, main button')].filter((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.height < 400 && r.bottom > line && r.top < innerHeight; }); return { y: Math.round(scrollY), first: seen.slice(0, 14).map((e) => (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 34)).filter(Boolean) }; });
      const was = await mark(); await p.setViewportSize({ width: 863, height: 364 }); await sleep(1200); const side = await mark(); await p.setViewportSize({ width: 412, height: 783 }); await sleep(1200); const back = await mark(); const ok = (x) => x.first.some((w) => was.first.slice(0, 5).includes(w)); n += 2; kept += Number(ok(side)) + Number(ok(back)); all.push(`${path} ${was.y}>${side.y}${ok(side) ? '' : ' LOST'}>${back.y}${ok(back) ? '' : ' LOST'}`); await c.close(); } catch (e) { all.push(`${path} !! ${e.message.slice(0, 60)}`); } }
    say(`${tag}, ${name}: ${kept} of ${n} turns kept the place. ${all.join(' | ')}`); await b.close(); }
  await here.stop(); };
await go('as it is', 8800); execSync('git apply real-life/f89.patch'); await go('mended', 8850);
const run = (cmd) => { try { return execSync(cmd, { maxBuffer: 5e7, stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { return `${e.stdout}${e.stderr}`; } }, ends = (t) => t.split('\n').filter((l) => /^# (pass|fail)|^not ok|^\s+not ok|error:/.test(l)).map((l) => l.trim()).slice(0, 8).join(' | ');
say(`== tests with the mend: ${ends(run('node --test --test-reporter=tap --test-concurrency=2 test/early-press.test.js test/site.test.js test/www.test.js test/member.test.js test/notes.test.js test/hygiene.test.js'))}; lint ${run('npx eslint site/js/boot.js test/early-press.test.js').trim().slice(0, 300) || 'clean'}`);
run('git checkout site/js/boot.js'); say(`== its test, no mend: ${ends(run('node --test --test-reporter=tap test/early-press.test.js'))}`);
say('== done'); process.exit(0);
