// Put to use: on somebody's own web page, in an email, on paper, and as a video on a phone held upright.
/* global document */
import { execSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { up } from './ten-up.mjs';
import { devices, visitor } from './kit.mjs';
try { execSync('command -v ffmpeg', { stdio: 'ignore' }); } catch { execSync('sudo apt-get install -y -qq ffmpeg > /dev/null 2>&1'); }
const { site, out, down } = await up(), jobs = JSON.parse(await readFile(new URL('./ten/asks.json', import.meta.url), 'utf8')), job = (n) => jobs.find((j) => j.name === n).notes[0];
const desk = { look: { viewport: { width: 1280, height: 800 } }, film: false };
const make = async (name, how = desk) => {
  const v = await visitor(out, name, how);
  await v.land(site); await v.page.waitForTimeout(1200); await v.press('#mynotes-box'); await v.page.keyboard.insertText(job(name)); await v.press('#mynotes-make');
  await v.page.waitForSelector('.reel canvas', { state: 'visible', timeout: 60_000 }); await v.page.waitForTimeout(3000); v.say(`reel at ${v.page.url()}`); return v;
};
const pages = {}, served = createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(pages[req.url] ?? ''); }).listen(8796);
const wrap = (name, body) => `<!doctype html><meta name="viewport" content="width=device-width"><title>${name}</title><body style="font:17px/1.5 Georgia,serif;margin:0;background:#fff;color:#222"><header style="background:#0b4f4a;color:#fff;padding:18px 24px;font:bold 22px Arial">${name}</header><main style="max-width:760px;margin:0 auto;padding:20px">${body}</main></body>`;
await Promise.all([
  (async () => {   // the letting agent's web page
    const v = await make('letting'); await v.press('Put it on my website'); await v.page.waitForTimeout(1200); await v.see('the-lines-to-paste');
    const code = await v.page.evaluate(() => [...document.querySelectorAll('textarea, pre, code, input')].map((e) => e.value ?? e.textContent).find((t) => /<iframe/.test(t ?? '')) ?? ''); v.say(`code ${code.slice(0, 600)}`);
    pages['/tenants'] = wrap('Harbour Lets', `<h1>No heating or hot water?</h1><p>Watch this first. It takes a minute.</p>${code}<p>Still not working? Report it in the tenant portal.</p>`);
    await v.page.goto('http://localhost:8796/tenants'); await v.page.waitForTimeout(3500); await v.see('on-their-page'); await v.leave();
    const p = await visitor(out, 'letting-phone', { look: devices['Pixel 7'], film: false }); await p.land('http://localhost:8796/tenants'); await p.page.waitForTimeout(3500); await p.see('on-their-page-phone'); await p.leave();
  })(),
  (async () => {   // the hall's notice board
    const v = await make('hall'); await v.page.evaluate(() => document.getElementById('sheet')?.scrollIntoView()); await v.page.waitForTimeout(1500); await v.see('every-scene');
    await v.page.pdf({ path: `${out}/hall/notice.pdf`, format: 'A4', printBackground: true }).catch((e) => v.say(`! ${e.message}`)); await v.press('Send it'); await v.page.waitForTimeout(1500); await v.see('send-it'); await v.leave();
  })(),
  ...['cafe', 'charity', 'training'].map(async (name) => {   // the video, on a phone held upright
    const v = await make(name); await v.press('Send it'); await v.page.waitForTimeout(1200); if (name === 'cafe') await v.see('send-it');
    const got = v.page.waitForEvent('download', { timeout: 280_000 }).catch(() => null); await v.press(/Download video/);
    const file = await got; if (!file) { v.say('! no video came'); await v.see('no-video'); return v.leave(); }
    await file.saveAs(`${out}/${name}/${name}.mp4`); v.say(`video ${file.suggestedFilename()} ${execSync(`ffprobe -v error -show_entries stream=codec_type,width,height:format=duration,size -of compact ${out}/${name}/${name}.mp4`).toString().replace(/\s+/g, ' ')}`);
    execSync(`ffmpeg -loglevel error -y -ss 14 -i ${out}/${name}/${name}.mp4 -vf "scale=1080:-2,pad=1080:1920:0:(oh-ih)/2:black" -frames:v 1 ${out}/${name}/upright.jpg && ffmpeg -loglevel error -y -sseof -1 -i ${out}/${name}/${name}.mp4 -frames:v 1 ${out}/${name}/last.jpg`);
    await v.leave();
  })
]);
await writeFile(`${out}/done.txt`, 'done'); served.close(); down();
