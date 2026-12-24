// sheet.mjs <folder>: every picture in it onto one sheet, sheet-1.jpg and on, and the pictures themselves away, so little comes back over a phone
import { readdirSync, readFileSync, rmSync, statSync } from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire(`${process.cwd()}/x.mjs`)('playwright'), dir = process.argv[2], all = readdirSync(dir).filter((f) => /\.(png|jpe?g|webp)$/.test(f) && !f.startsWith('sheet-')).sort();
if (all.length) {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1680, height: 900 } }); let sheet = 0;
  for (let i = 0; i < all.length; i += 24) {
    const of = all.slice(i, i + 24).map((f) => `<figure><img src="data:image/${f.endsWith('png') ? 'png' : 'jpeg'};base64,${readFileSync(`${dir}/${f}`).toString('base64')}"><figcaption>${f}</figcaption></figure>`).join('');
    await page.setContent(`<!doctype html><style>body{margin:6px;font:13px sans-serif;background:#ddd;columns:6;column-gap:6px}figure{margin:0 0 8px;break-inside:avoid}img{width:100%;max-height:900px;object-fit:contain;object-position:top;display:block}</style>${of}`, { waitUntil: 'load' });
    await page.screenshot({ path: `${dir}/sheet-${++sheet}.jpg`, type: 'jpeg', quality: 62, fullPage: true });
  }
  await browser.close(); for (const f of all) if (!process.env.FULL) rmSync(`${dir}/${f}`);
}
console.log('sheets:', readdirSync(dir).map((f) => `${f} ${Math.round(statSync(`${dir}/${f}`).size / 1000)} kB`).join(', '));
