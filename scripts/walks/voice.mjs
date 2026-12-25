// For a walk only: the stand says in its log what it was asked, can lose its voice (VOICE=never), and with ANY_VOICE reads any line at all. By the words around each place, so a stand that has moved on is said, never guessed at.
import { readFileSync, writeFileSync } from 'node:fs';
const at = 'scripts/flow-stand.mjs'; let s = readFileSync(at, 'utf8');
const put = (from, to, need = true) => { const n = s.split(from).length - 1; if (n !== 1) { if (need) throw new Error(`the stand has moved on: ${n} of "${from.slice(0, 60)}"`); return false; } s = s.replace(from, () => to); return true; };
put('async function sameWords(question, before) {\n', "async function sameWords(question, before) {\n  if (/only claude knows/i.test(question) && before.length) { log('KEPT GIVEN'); return { same: 0, cents: 0 }; }\n");
put('async function record(dir, _log, onLine, { voice = null } = {}) {\n', "async function record(dir, _log, onLine, { voice = null } = {}) {\n  if (process.env.VOICE === 'never') throw new Error('the voice broke');\n");
put('const momentOf = async (words, { made = false } = {}) => {\n', "const momentOf = async (words, { made = false } = {}) => {\n  log(`MOMENT ${made ? 'made' : 'typed'} ${String(words).replace(/\\s+/g, ' ').slice(0, 400)}`);\n");
if (process.env.ANY_VOICE) {
  put('const text = scene.say ?? scene.caption, clip = manifest.clips.find((c) => c.text === text);', 'const text = scene.say ?? scene.caption, near = manifest.clips.toSorted((a, b) => Math.abs(a.text.length - text.length) - Math.abs(b.text.length - text.length))[0], clip = manifest.clips.find((c) => c.text === text) ?? { ...near, text };', false)
    || put('clip = known ?? (own ? await borrowed(dir, text) : null);', 'clip = known ?? (await borrowed(dir, text));');
  put("throw new Error('not one of the examples');", "return 'gas-meter';");
}
writeFileSync(at, s);
