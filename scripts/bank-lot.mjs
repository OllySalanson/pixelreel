#!/usr/bin/env node
// One lot of the picture bank's pictures, start to finish (docs/bank.md, "How a picture gets
// in"), on a Claude Code login of this machine's only, never an API key (scripts/claude-login.mjs):
// every call is checked, and none is made once the login's weekly use reaches --weekly.
//
//   npm run bank-lot -- draw <names.jsonl> --out <dir> [--lot 1] [--most 48] [--weekly 0.9] [--at-once 4]
//       Claude Opus draws the names the bank lacks (lines { name, says, lot? }; --lot only those
//       of that lot), 12 to a call. Both judges look at every drawing with its name under it,
//       and a drawing they turn down is drawn once more, told why.
//   npm run bank-lot -- judge <tray.jsonl> --out <dir> [--names <names.jsonl>] [--weekly 0.9] [--at-once 4]
//       only looks: old drawings, or pictures made by code. A tray may hold several drawings of
//       one name: the first both judges pass is kept.
//
// The judges are Claude Sonnet and Claude Opus, each shown the drawings as a reel shows them,
// on a stage with their names under them: a drawing is kept when both say a viewer takes it
// for that thing at once (JUDGE). It writes, in <dir>:
//   pass.jsonl, seen.jsonl, pass.txt   a tray, what each was taken for, and the names passed:
//       npm run bank -- take <dir>/pass.jsonl --seen <dir>/seen.jsonl --pass "$(cat <dir>/pass.txt)" --fair --by "who drew them"
//   miss.jsonl   each drawing turned down, with why: left alone, never drawn a third time
//   sheet.png    the drawings passed, to look at before taking them
// A failed call (the five-hour limit, the internet) stops the lot: run the same line again
// later and it carries on, as every reply is kept in <dir>/replies.json and nothing is asked
// twice. --dry reads, draws and counts as a real run would, but asks nothing and writes nothing.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { createKit } from '../src/kit.js';
import { BANK_DIR, pictureFaults, readNames, readPictures, trimmed } from '../service/bank.mjs';
import { brief, sheetPng } from './bank.mjs';
import { loginAsker, loginSettings, newMeter, WEEKLY_MOST } from './claude-login.mjs';

GlobalFonts.registerFromPath(join(dirname(fileURLToPath(import.meta.url)), '..', 'fonts', 'orange-kid.woff2'), 'Orange Kid');

/** The models: Opus draws; Sonnet and Opus judge, and both must pass a drawing. */
export const DRAWER = 'claude-opus-5-5';
export const JUDGES = [['sonnet', 'claude-sonnet-5-5'], ['opus', 'claude-opus-5-5']];

/** How many names one call draws, and how many drawings one call judges. */
export const DRAW_EACH = 12;

/**
 * How long one call may take: Claude Opus drawing twelve at high effort has thought for over
 * 15 minutes, and a call killed before it answers has spent the week's use for nothing.
 */
export const CALL_MS = 40 * 60_000;
export const JUDGE_EACH = 11;

/** What the drawer is told: the bank's own brief, up to what to write, then how to write it here. */
export const DRAW = `${brief([]).slice(0, brief([]).indexOf('## What to write'))}
## What to write

One JSON object a line for each name asked for, each name once, nothing else:

{"name":"bee","rows":["...kk...","..kyyk.."],"colours":{"w":"#dff3ff"}}

"name" is the name you were given, unchanged; "colours" only if you added letters. Draw the thing alone: no scenery, and no other thing beside it unless it cannot be known without it. Keep to 24 letters across at most unless it is long or tall. A picture is shown with its name under it, so what matters is that it plainly is that thing and not its nearest look-alike. Clothes are drawn on their own, with nobody in them. A part of the body (a hand, a knee, a face) is drawn alone, outlined, in pale cream (w, shaded c), so that it is nobody's in particular.
`;

/** What each judge is told: a viewer sees the picture and its name together, so judge it so. */
export const JUDGE = `Short explainer videos show things on a little stage, each a small pixel-art picture (about 20 pixels across) with its name written under it, while a narrator speaks. You check pictures before they go in. For each numbered picture, the label says what it is meant to be. Judge as a viewer who sees picture and label together for three seconds:
yes: they take it for that thing without a second look, and nothing in it is wrong for that thing. It need not be nameable without the label.
no: it looks more like something else than like the labelled thing; or it plainly shows a different thing (a near relative whose looks differ counts as different); or the thing is lost among other things; or it would teach something wrong; or it shows a real-looking person's face or skin, or a brand (a part of the body on its own, outlined and in pale cream, is fine).
Look at the picture first and ask what you would call it, then read the label. Do not talk yourself into it because of the label. When unsure, no.
Reply with one JSON object a line, nothing else: {"n": number, "looks": "what you would call it without the label, in a few words", "fair": "yes" or "no", "why": "a few words"}.`;

/** The JSON objects in a reply, one a line, whatever is written round them; a line that is not one is passed over. */
export function replyLines(text) {
  return String(text).split('\n').flatMap((line) => {
    const at = line.indexOf('{');
    if (at < 0) return [];
    try { return [JSON.parse(line.slice(at, line.lastIndexOf('}') + 1))]; } catch { return []; }
  });
}

/** A drawing with rows of one length and no empty edge, as the bank keeps one: { name, rows, colours? }. */
export function tidy(drawing) {
  const width = Math.max(...drawing.rows.map((row) => row.length));
  const t = trimmed({ ...drawing, rows: drawing.rows.map((row) => row.padEnd(width, '.')) });
  return { name: drawing.name, rows: t.rows, ...(t.colours && Object.keys(t.colours).length ? { colours: t.colours } : {}) };
}

/** A name as a reel's label writes it: honey-jar is "Honey jar", and letter-l "Letter L", as a small l under a capital reads as a mistake. */
export const labelOf = (name) => name.replace(/-/g, ' ').replace(/^.|(?<=^letter ).$/g, (x) => x.toUpperCase());

/** The drawing on a stage with its name under it, as a reel shows it: an image for Claude. */
export function staged({ name, rows, colours }) {
  const c = createCanvas(640, 360), g = c.getContext('2d');
  g.scale(2, 2);
  createKit(g).picture({ type: 'stage', place: 'plain', things: [{ id: 'a', is: 'it', spot: 'middle', label: labelOf(name) }], moves: [] }, 5, { it: { rows, ...(colours ? { colours } : {}) } });
  return { type: 'image', source: { type: 'base64', media_type: 'image/png', data: c.toBuffer('image/png').toString('base64') } };
}

const lines = (file) => readFileSync(file, 'utf8').split('\n').filter((line) => line.trim()).map((line) => JSON.parse(line));

/**
 * Runs one lot: `mode` 'draw' (names in `file`) or 'judge' (a tray in `file`), into the folder
 * `out`, asking Claude through `ask` (loginAsker, or a stand-in). The bank in `dir` says what is
 * drawn already. Resolves to { asked, passed: [names], missed: [names], cost, failed, wouldAsk }:
 * `failed` says why calls stopped (run it again later), `wouldAsk` the calls a `dry` run would make.
 */
export async function runLot({ mode, file, out, lot = null, most = 48, names = null, dry = false, ask, dir = BANK_DIR, log = console.log }) {
  if (!['draw', 'judge'].includes(mode)) throw new Error(`a lot draws or judges, not "${mode}"`);
  if (!dry) mkdirSync(out, { recursive: true });
  const keptFile = join(out, 'replies.json'), kept = existsSync(keptFile) ? JSON.parse(readFileSync(keptFile, 'utf8')) : {};
  const has = new Set(readPictures(dir).map((picture) => picture.name)), says = new Map(readNames(dir).map((entry) => [entry.name, entry.says]));
  for (const f of [names, mode === 'draw' ? file : null]) if (f) for (const entry of lines(f)) if (!says.has(entry.name)) says.set(entry.name, entry.says);
  const wouldAsk = [];
  let cost = 0, failed = null;   // one failed call stops the lot: what was asked before it is kept

  /** One call, or its reply kept from an earlier run: each is known by what it asks, so another lot's names are another call. */
  async function call(tag, model, effort, system, content) {
    const id = `${tag}-${createHash('sha256').update(JSON.stringify([model, system, content])).digest('hex').slice(0, 8)}`;
    if (failed) throw new Error('an earlier call failed: nothing more is asked');
    if (kept[id] === undefined) {
      if (dry) { wouldAsk.push(`${tag} (${model})`); return ''; }
      const got = await ask(tag, { model, output_config: { effort }, system, messages: [{ role: 'user', content }] }).catch((err) => { failed ??= err.message; throw err; });
      kept[id] = got.result.result; cost += got.result.total_cost_usd ?? 0;
      writeFileSync(keptFile, JSON.stringify(kept));
      log(`${id}: done${typeof got.weekly === 'number' ? `, weekly use ${Math.round(got.weekly * 100)}%` : ''}`);
    }
    return kept[id];
  }

  /** Both judges on every drawing: adds { fair, looks, why } to each. Both must say yes. */
  async function judge(tag, tray) {
    const jobs = [];
    for (let i = 0; i < tray.length; i += JUDGE_EACH) {
      const part = tray.slice(i, i + JUDGE_EACH), content = part.flatMap((d, j) => [{ type: 'text', text: `Picture ${i + j + 1}` }, staged(d)]);
      for (const [who, model] of JUDGES) {
        jobs.push(call(`${tag}-${who}-${i}`, model, 'medium', JUDGE, content).then((text) => {
          for (const a of replyLines(text)) if (tray[a.n - 1] && a.n > i && a.n <= i + JUDGE_EACH) tray[a.n - 1][who] = a;
        }));
      }
    }
    for (const r of await Promise.allSettled(jobs)) if (r.status === 'rejected') log(`not judged: ${r.reason.message}`);
    for (const d of tray) {
      const answers = JUDGES.map(([who]) => d[who]);
      d.judged = answers.every(Boolean);
      d.fair = answers.every((a) => a?.fair === 'yes');
      d.looks = d.sonnet?.looks ?? '';
      d.why = answers.filter((a) => a?.fair === 'no').map((a) => `${a.looks}: ${a.why}`).join('; ');
    }
  }

  /**
   * Opus draws `wanted` ([{ name, says, note? }]): the drawings with no fault, one a name, in
   * the order of `wanted` whichever call answers first, so the judges are asked the same calls
   * when a stopped lot is run again, and their kept replies are found.
   */
  async function draw(tag, wanted) {
    const parts = [], jobs = [];
    for (let i = 0; i < wanted.length; i += DRAW_EACH) {
      const part = wanted.slice(i, i + DRAW_EACH), drawn = [];
      parts.push(drawn);
      jobs.push(call(`${tag}-${i}`, DRAWER, 'high', DRAW, [{ type: 'text', text: `Draw these:\n\n${part.map((n) => `- ${n.name}: ${n.says}${n.note ? ` (${n.note})` : ''}`).join('\n')}` }]).then((text) => {
        for (const d of replyLines(text)) {
          if (!part.some((n) => n.name === d.name) || !Array.isArray(d.rows) || !d.rows.length || !d.rows.every((row) => typeof row === 'string')) continue;
          const t = tidy(d);
          if (!pictureFaults(t).length) drawn.push(t);
        }
      }));
    }
    for (const r of await Promise.allSettled(jobs)) if (r.status === 'rejected') log(`not drawn: ${r.reason.message}`);
    const tray = new Map();
    for (const d of parts.flat()) tray.set(d.name, d);
    return [...tray.values()];
  }

  const passed = new Map(), misses = [];
  const sort = (tray) => { for (const d of tray) { if (!d.judged) continue; if (d.fair && !passed.has(d.name)) passed.set(d.name, d); else if (!d.fair) misses.push(d); } };
  let asked;
  if (mode === 'judge') {
    const all = lines(file).filter((d) => !has.has(d.name)).map(tidy), tray = all.filter((d) => !pictureFaults(d, { place: false }).length);   // a place is never a thing on a stage
    if (tray.length < all.length) log(`skipped, with faults or a place: ${all.filter((d) => !tray.includes(d)).map((d) => d.name).join(', ')}`);
    asked = new Set(tray.map((d) => d.name)).size;
    await judge('judge', tray);
    sort(tray);
  } else {
    const wanted = lines(file).filter((n) => !has.has(n.name) && (lot === null || String(n.lot) === String(lot))).slice(0, most);
    asked = wanted.length;
    log(`${asked} names to draw`);
    const first = await draw('draw', wanted);
    await judge('look', first);
    sort(first);
    // a drawing turned down is drawn once more, told why; one never drawn is asked for again
    const why = new Map(misses.map((d) => [d.name, d.why]));
    const again = wanted.filter((n) => !passed.has(n.name) && (why.has(n.name) || !first.some((d) => d.name === n.name)))
      .map((n) => ({ ...n, ...(why.has(n.name) ? { note: `a first drawing was turned down: ${why.get(n.name)}. Draw it another way` } : {}) }));
    if (again.length && !failed) {
      const second = await draw('again', again);
      await judge('look2', second);
      sort(second);
    }
  }
  if (dry) return { asked, passed: [], missed: [], cost: 0, failed: null, wouldAsk };
  const good = [...passed.values()], missed = misses.filter((d) => !passed.has(d.name));
  const write = (name, list) => writeFileSync(join(out, name), list.map((o) => JSON.stringify(o)).join('\n') + (list.length ? '\n' : ''));
  write('pass.jsonl', good.map(({ name, rows, colours }) => ({ name, rows, ...(colours ? { colours } : {}) })));
  write('seen.jsonl', good.map((d, i) => ({ n: i + 1, seen: d.looks || d.name })));
  write('miss.jsonl', missed.map(({ name, rows, colours, why }) => ({ name, says: says.get(name), rows, ...(colours ? { colours } : {}), why })));
  writeFileSync(join(out, 'pass.txt'), good.map((d) => d.name).join(','));
  if (good.length) writeFileSync(join(out, 'sheet.png'), await sheetPng(good, { perRow: 10, scale: 4 }));
  return { asked, passed: good.map((d) => d.name), missed: [...new Set(missed.map((d) => d.name))], cost, failed, wouldAsk };
}

async function main() {
  const { values, positionals: [mode, file] } = parseArgs({
    allowPositionals: true,
    options: { out: { type: 'string' }, lot: { type: 'string' }, most: { type: 'string', default: '48' }, names: { type: 'string' }, weekly: { type: 'string', default: String(WEEKLY_MOST) }, 'at-once': { type: 'string', default: '4' }, dry: { type: 'boolean' } }
  });
  if (!['draw', 'judge'].includes(mode) || !file || !values.out) { console.error('npm run bank-lot -- draw|judge <file> --out <dir> (see the top of scripts/bank-lot.mjs)'); process.exitCode = 2; return; }
  const settings = loginSettings(), meter = newMeter();
  const ask = loginAsker({ settings: settings.dir, meter, weeklyMost: Number(values.weekly), most: Number(values['at-once']), timeout: CALL_MS });
  try {
    const got = await runLot({ mode, file, out: values.out, lot: values.lot ?? null, most: Number(values.most), names: values.names ?? null, dry: values.dry, ask });
    if (values.dry) { console.log(`dry run: ${got.asked} names, ${got.wouldAsk.length} Claude calls would be made first, none was, nothing written: ${got.wouldAsk.slice(0, 4).join(', ')}${got.wouldAsk.length > 4 ? ', ...' : ''}`); return; }
    console.log(`${got.asked} names, ${got.passed.length} passed both judges (${Math.round(100 * got.passed.length / (got.asked || 1))}%), ${got.missed.length} missed. Weekly use ${meter.weekly === null ? 'not asked' : `${Math.round(meter.weekly * 100)}%`}, worth about $${got.cost.toFixed(2)}, ${meter.calls} calls, key source ${[...meter.keySources].join() || 'none asked'}`);
    if (got.failed) { console.log(`STOPPED: ${got.failed.slice(0, 300)}\nRun the same line again when that is put right: nothing is asked twice.`); process.exitCode = 2; }
  } finally {
    settings.remove();
    ask.remove();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => { console.error(err.message); process.exitCode = 1; });
}
