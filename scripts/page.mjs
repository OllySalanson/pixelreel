#!/usr/bin/env node
// Makes a reel into one HTML file that plays anywhere: npm run page my-reel [-- --out tea.html]
// The player, its font, the reel and its recordings all go inside the page, so it can be
// emailed, sent in a chat or opened from a download, with nothing to host. Only a reel that is
// all data can be made into a page (a reel.json, or a reel.js with no code in it, such as one
// npm run new made from notes), so the page runs no code but the player's own.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { timedReel } from '../service/pacing.mjs';
import { parseReelJson, REEL_FORMAT } from '../src/format.js';
import { bundle } from './bundle.mjs';
import { reelFile } from './reel-file.mjs';
import { reelDir } from './voices.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.png': 'image/png', '.gif': 'image/gif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };

const dataUrl = (file) => {
  const type = TYPES[extname(file).toLowerCase()];
  if (!type) throw new Error(`${basename(file)} is not a kind of file a page can carry (${Object.keys(TYPES).join(', ')})`);
  return `data:${type};base64,${readFileSync(file).toString('base64')}`;
};

/** JSON that is safe inside a <script> element: no "</script>" can end it early. */
const scriptJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The player page with everything inside it. `reelJson` is the text to put in the page as the
 * reel (already checked, or a placeholder for a tool to fill in), made safe to sit inside a
 * <script> element here; `manifest` is an audio
 * manifest whose clip files are data: URLs, or null for a page with no recordings, which
 * starts with the sound off.
 *
 * With `app` ({ service, bridge }), it is instead the player for inside a chat (an MCP App):
 * no reel in it, the player started by the `bridge` script once the reel arrives from
 * `service`, and laid out to fit a chat.
 */
export function pageHtml({ reelJson = '', manifest = null, title = 'pixelreel', app = null }) {
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const font = `data:font/woff2;base64,${readFileSync(join(ROOT, 'fonts', 'orange-kid.woff2')).toString('base64')}`;
  const css = readFileSync(join(ROOT, 'src', 'pixelreel.css'), 'utf8').replace("url('../fonts/orange-kid.woff2')", `url('${font}')`);
  if (css.includes('../fonts/')) throw new Error('src/pixelreel.css names a font file the page cannot carry');
  const player = bundle([join(ROOT, 'src', 'main.js')]);
  const script = (app ? `function startPixelreel() {\n${player}}\n\n${app.bridge}` : player).replace(/<\/script/gi, '<\\/script');
  const body = app ? `<body class="embed app" data-service="${escapeHtml(app.service)}">` : manifest ? '<body>' : '<body data-sound="off">';
  const data = app ? '' : `<script type="application/json" id="reel-data">${reelJson.replace(/</g, '\\u003c')}</script>\n` +
    (manifest ? `<script type="application/json" id="reel-audio">${scriptJson(manifest)}</script>\n` : '');
  const swaps = [
    [/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(title)}</title>`],
    [/\n<link rel="preload"[^>]*>/, () => ''],
    [/<link rel="stylesheet" href="src\/pixelreel\.css">/, () => `<style>\n${css}</style>`],
    [/<script type="module" src="src\/main\.js"><\/script>/, () => `<script type="module">\n${script}</script>`],
    [/<!-- data-reel [^>]*-->\n<body data-reel="[^"]*">/, () => body],
    [/<\/body>/, () => `${data}</body>`]
  ];
  let page = html;
  for (const [from, to] of swaps) {
    if (!from.test(page)) throw new Error(`index.html has changed: ${from} no longer matches, so update scripts/page.mjs`);
    page = page.replace(from, to);
  }
  return page;
}

/** Where `value` holds code, as paths such as "scenes[1].draw": empty when it is all data. */
function codeIn(value, path = '') {
  if (typeof value === 'function') return [path];
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, inner]) => codeIn(inner, Array.isArray(value) ? `${path}[${key}]` : path ? `${path}.${key}` : key));
}

/**
 * The reel a reel.js gives, as the data a reel.json would hold. One with code in it (a scene
 * that draws its own picture) cannot be a page: JSON would silently drop the code, and with it
 * the picture.
 */
async function reelJsData(file, name) {
  const raw = (await import(pathToFileURL(file).href)).default;
  const code = codeIn(raw);
  if (code.length) {
    const scenes = [...new Set(code.map((path) => /^scenes\[(\d+)\]/.exec(path)?.[1]).filter(Boolean))].map((i) => Number(i) + 1);
    const where = scenes.length ? `${scenes.length === 1 ? 'scene' : 'scenes'} ${scenes.length === 1 ? scenes[0] : `${scenes.slice(0, -1).join(', ')} and ${scenes.at(-1)}`} ${scenes.length === 1 ? 'draws its own picture' : 'draw their own pictures'}` : `it holds code (${code.join(', ')})`;
    throw new Error(`${name} cannot be made into one page: ${where}, and a page to send holds no code. Make a video of it instead (npm run video ${name}), or give ${scenes.length === 1 ? 'that scene' : 'those scenes'} a ready-made picture (docs/scenes.md).`);
  }
  return { format: REEL_FORMAT, ...JSON.parse(JSON.stringify(raw)) };
}

/** The one-file page for the reel in folder `dir` (all data), with its pictures and recordings inside. */
export async function onePage(dir) {
  const file = reelFile(dir);
  if (!file) throw new Error(`There is no reel.js or reel.json in ${dir}.`);
  const raw = file.endsWith('.json') ? JSON.parse(readFileSync(file, 'utf8')) : await reelJsData(file, basename(dir));
  const reel = parseReelJson(JSON.stringify(raw));   // checks it, saying every problem at once
  if (raw.images) {
    for (const [name, src] of Object.entries(raw.images)) {
      if (!/^([a-z][a-z0-9+.-]*:|\/)/i.test(src)) raw.images[name] = dataUrl(join(dir, src));
    }
  }
  const manifestFile = join(dir, 'audio', 'manifest.json');
  let manifest = null, timed = raw;
  if (existsSync(manifestFile)) {
    const said = new Set(reel.scenes.map((s) => s.say));
    const read = JSON.parse(readFileSync(manifestFile, 'utf8')).clips.filter((c) => said.has(c.text?.trim()) && existsSync(join(dir, 'audio', c.file)));
    timed = timedReel(raw, { clips: read });   // the player times nothing itself
    const clips = read.map((c) => ({ text: c.text, file: dataUrl(join(dir, 'audio', c.file)), seconds: c.seconds }));
    if (clips.length) manifest = { clips };
  }
  return pageHtml({ reelJson: JSON.stringify(timed), manifest, title: `${reel.title} - pixelreel` });
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { out: { type: 'string' } } });
  const dir = reelDir(positionals[0], 'page');
  const out = resolve(values.out ?? `${basename(dir)}.html`);
  const page = await onePage(dir);
  writeFileSync(out, page);
  console.log(`Wrote ${out} (${Math.round(page.length / 1024)} KB). Open it in any browser, or send it to someone.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => { console.error(err.problems ? `This reel has problems:\n- ${err.problems.join('\n- ')}` : err.message); process.exitCode = 1; });
}
