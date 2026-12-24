// The front page printed by somebody who reads on the dark paper: as it is, and with the mend; the ink on the sheet looked at, with the backgrounds printed and without.
// sheet: 620 wide, 8 of them, /./
process.env.KIT_BRAKE_MS = '200000';
process.env.STAND_FILE = 'real-life/stand-now.mjs';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const sh = (c) => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 100000 }); } catch (e) { return `${e.stdout ?? ''}${e.stderr ?? ''}`; } };
const say = (w) => console.log(`[print] ${w}`);
const out = process.argv[3];
mkdirSync(out, { recursive: true });
sh('sudo apt-get install -y poppler-utils > /tmp/apt.log 2>&1');
const { chromium, sleep, stand } = await import('./kit.mjs');
const test = () => sh("node --test --test-name-pattern='on paper' test/site.test.js 2>&1 | grep -E '^# (pass|fail)|^ *not ok' | head -6").replace(/\n/g, ' ');
const print = async (name, port) => {
  const here = await stand(port, { PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1' });
  const b = await chromium.launch();
  for (const paper of ['night', 'cream']) {
    const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
    await p.goto(here.url, { waitUntil: 'load' });
    await p.evaluate((x) => { document.documentElement.dataset.paper = x; }, paper);
    await sleep(900);
    for (const bg of [true, false]) {
      const f = `/tmp/${name}-${paper}-${bg ? 'with' : 'without'}-backgrounds`;
      writeFileSync(`${f}.pdf`, await p.pdf({ format: 'A4', printBackground: bg }));
      sh(`pdftoppm -r 80 -f 1 -l 1 -jpeg ${f}.pdf ${f} && cp ${f}*.jpg ${out}/`);
      say(`${name}, ${paper} paper, ${bg ? 'with' : 'without'} backgrounds: ${sh(`pdfinfo ${f}.pdf | grep Pages`).trim()}; ${sh(`pdftotext -f 1 -l 1 ${f}.pdf - | tr '\\n' ' '`).slice(0, 200)}`);
    }
    await p.close();
  }
  await b.close();
  await here.stop();
};
await print('as-it-is', 8800);
say(`tests as it is, with the new test: ${sh('git apply --include=test/site.test.js real-life/f82.patch').trim()}${test()}`);
sh('git checkout test/site.test.js');
say(`the mend goes in: ${sh('git apply real-life/f82.patch && git status --short | grep -v real-life').trim().replace(/\n/g, ' ')}`);
say(`tests with it: ${test()}; lint ${sh('npx eslint test/site.test.js 2>&1 | tail -3').trim() || 'clean'}`);
await print('mended', 8810);
say('== done');
process.exit(0);
