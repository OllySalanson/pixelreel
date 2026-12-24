// A letter with two sides, photographed on a phone: 12 million pixels, lying on its side with a note in it of which way is up, as every phone saves them.
import { chromium } from './kit.mjs';
const FRONT = `<h2>Northwick Borough Council</h2><p>Ms M Example<br>14 Sample Road<br>Northwick NW9 0ZZ</p><p>Account number: 5550 1234<br>Date: 18 December 2026</p><h1>COUNCIL TAX FINAL NOTICE</h1>
<p>You have not paid the council tax due on this account. The amount now due is <b>£412.60</b>.</p><p>You must pay the whole amount by <b>8 January 2027</b>.</p>
<p>If you do not pay in full by that date we will ask the Magistrates' Court for a liability order without writing to you again. You would then also owe costs of £95.00.</p>
<p>You have lost the right to pay by instalments.</p><p><b>Please turn over</b> for ways to pay and what to do if you cannot pay.</p>`;
const BACK = `<h2>Northwick Borough Council</h2><h1>IF YOU CANNOT PAY</h1><p>Ring us before 8 January 2027 on <b>01632 960 118</b>. Lines are open 9am to 4.30pm, Monday to Friday, but not 25 to 28 December.</p>
<p>You may be able to get <b>Council Tax Reduction</b>. Ask for form CTR1. It must reach us by <b>22 January 2027</b>.</p><p>If you live alone you may get 25% off. Tell us in writing.</p>
<h2>WAYS TO PAY</h2><p>At any Post Office with this letter, or by phone, day or night, on 01632 960 119.</p><p>If you paid in the last 7 days, ignore this notice.</p><p style="margin-top:9em">Page 2 of 2. CT/FN/11</p>`;
const page1 = (words) => `<!doctype html><meta charset=utf-8><style>body{margin:0;width:1240px;height:1754px;background:#fff;font:27px/1.5 Arial,sans-serif;color:#111;box-sizing:border-box;padding:90px 110px}h1{font-size:44px}h2{font-size:32px}</style>${words}`;
/** An EXIF note that says "turn me a quarter to the right". */
function turned(jpeg) {
  const tiff = Buffer.from([0x49, 0x49, 0x2a, 0, 8, 0, 0, 0, 1, 0, 0x12, 1, 3, 0, 1, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0]), body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
  const head = Buffer.alloc(4); head.writeUInt16BE(0xffe1, 0); head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([jpeg.subarray(0, 2), head, body, jpeg.subarray(2)]);
}
export async function photos() {
  const b = await chromium.launch(), out = {};
  for (const [name, words, blur, lean] of [['front', FRONT, 0, 0.012], ['back', BACK, 0, -0.02], ['backBlurred', BACK, 11, -0.02], ['table', '', 0, 0]]) {
    const p = await b.newPage({ viewport: { width: 1240, height: 1754 }, deviceScaleFactor: 2 });
    await p.setContent(page1(words)); const sheet = (await p.screenshot({ type: 'png' })).toString('base64');
    const jpeg = await p.evaluate(async ([png, soft, tilt]) => {
      const im = new Image(); im.src = `data:image/png;base64,${png}`; await im.decode();
      const c = Object.assign(document.createElement('canvas'), { width: 4032, height: 3024 }), g = c.getContext('2d');
      g.translate(0, 3024); g.rotate(-Math.PI / 2);   // the sensor lies on its side: up is to the left
      g.fillStyle = '#7a5636'; g.fillRect(0, 0, 3024, 4032); for (let i = 0; i < 60; i++) { g.fillStyle = i % 2 ? '#704d2f' : '#80603f'; g.fillRect(0, i * 68, 3024, 30); }
      g.translate(1512, 2016); g.rotate(tilt); g.shadowColor = '#0008'; g.shadowBlur = 60; if (soft) g.filter = `blur(${soft}px)`;
      g.drawImage(im, -1240, -1754, 2480, 3508);
      return new Promise((done) => c.toBlob((blob) => { const r = new FileReader(); r.onload = () => done(r.result.split(',')[1]); r.readAsDataURL(blob); }, 'image/jpeg', 0.9));
    }, [sheet, blur, lean]);
    out[name] = turned(Buffer.from(jpeg, 'base64')); await p.close();
  }
  await b.close();
  return out;
}
export const asFile = (buffer, name) => ({ name, mimeType: 'image/jpeg', buffer });
/** What went with the press: each photo sent to /try, put in the story's folder, and what was said with it. */
export function sentBy(page, dir, writeFileSync) {
  const sent = [];
  page.on('request', (r) => { if (r.method() === 'POST' && new URL(r.url()).pathname === '/try') { try { const b = JSON.parse(r.postData()); const at = sent.push(b) - 1; if (b.file) writeFileSync(`${dir}/sent-${at + 1}.jpg`, Buffer.from(b.file.data, 'base64')); } catch (e) { sent.push({ unread: e.message }); } } });
  return sent;
}
export const box = (page) => page.evaluate(() => {
  const seen = (el) => el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden', one = (q) => { const el = document.querySelector(q); return seen(el) ? el.innerText.replace(/\s+/g, ' ').trim() : ''; };
  const says = document.querySelector('#mynotes-says'), b = says?.getBoundingClientRect(), make = document.querySelector('#mynotes-make')?.getBoundingClientRect();
  return `box "${document.querySelector('#mynotes-box')?.value ?? ''}" | in it: ${one('#mynotes-list') || 'nothing'} | says: ${one('#mynotes-says') || 'nothing'}${b && says.textContent ? ` (${b.top >= 0 && b.bottom <= innerHeight ? 'in sight' : `OUT OF SIGHT ${Math.round(b.top)} to ${Math.round(b.bottom)} of ${innerHeight}`})` : ''} | key "${one('#mynotes-make')}"${document.querySelector('#mynotes-make')?.disabled ? ' off' : ''} at ${Math.round(make?.top)} to ${Math.round(make?.bottom)} of ${innerHeight} | panel: ${document.querySelector('dialog[open]')?.innerText.replace(/\s+/g, ' ').slice(0, 160) ?? 'none'}`;
});
