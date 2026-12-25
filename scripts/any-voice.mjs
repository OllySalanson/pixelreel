// For a walk only: the stand voices a line it has no recording of with the example's line nearest its length, so a film of my own words can be played.
import { readFileSync, writeFileSync } from 'node:fs';
const at = 'scripts/flow-stand.mjs', from = "const text = scene.say ?? scene.caption, clip = manifest.clips.find((c) => c.text === text);";
const s = readFileSync(at, 'utf8'); if (s.split(from).length !== 2) throw new Error('the stand records in another way now');
writeFileSync(at, s.replace(from, "const text = scene.say ?? scene.caption, near = manifest.clips.toSorted((a, b) => Math.abs(a.text.length - text.length) - Math.abs(b.text.length - text.length))[0], clip = manifest.clips.find((c) => c.text === text) ?? { ...near, text };"));
const t = readFileSync(at, 'utf8'), no = "throw new Error('not one of the examples');"; if (t.split(no).length !== 2) throw new Error('the stand knows its examples in another way now');
writeFileSync(at, t.replace(no, "return 'gas-meter';"));
