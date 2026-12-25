// Drawn answers (answers/): kept reels whose scenes are drawn again, each as one big picture that shows the answer (src/drawn.js).
// They are put in as a kept reel is read (Reels.reel), scene by scene, by the words that are said over them: a scene said in other
// words, or in another language, keeps the picture it was made with, and nothing in the store is changed. One said as it was before
// its line was put right (mends.mjs) has the picture of the line as it is now. `npm run answers`
// (scripts/answers.mjs) writes them from the programs that draw them.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { clipLookup } from '../src/reel.js';
import { mends } from './mends.mjs';
import { pacePicture } from './pacing.mjs';

const FOLDER = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'answers');
/** How many reels' pictures are held once read: a front page's worth, so the most watched are read from the disk once. */
const HELD = 16;

const saidIn = (scene) => String(scene?.say ?? scene?.caption ?? '').trim();

/** The drawn answers in `folder`: `over(raw, manifest)` gives reel.json `raw` with each scene there is one for drawn so, or `raw` itself where there is none. */
export function drawnAnswers(folder = FOLDER, { now } = mends()) {
  let lines = null;   // each line said over a drawn answer, and where that is: [file, scene, the mark of what it is drawn from]
  const held = new Map();
  const find = (say) => {
    if (!lines) {
      lines = new Map();
      for (const [name, { from, says }] of Object.entries(JSON.parse(readFileSync(join(folder, 'index.json'), 'utf8')))) says.forEach((line, i) => { if (line) lines.set(line, [name, i, from]); });
    }
    return lines.get(say) ?? lines.get(now(say));
  };
  const read = (name) => {
    const scenes = held.get(name) ?? JSON.parse(readFileSync(join(folder, `${name}.json`), 'utf8')).scenes;
    held.delete(name);
    held.set(name, scenes);   // the last read is the last to go
    if (held.size > HELD) held.delete(held.keys().next().value);
    return scenes;
  };
  const has = (raw) => (Array.isArray(raw?.scenes) ? raw.scenes : []).some((scene) => find(saidIn(scene)));
  return {
    has,
    /** A mark of the drawn answers in `raw`, for a film or a picture of it to be known by: another once any of them is drawn again; null where it has none. */
    mark: (raw) => (has(raw) ? [...new Set(raw.scenes.map((scene) => find(saidIn(scene))?.[2] ?? '-'))].join('.') : null),
    over(raw, manifest = null) {
      const clipFor = clipLookup(manifest);
      let any = false;
      const scenes = raw.scenes.map((scene) => {
        const say = saidIn(scene), at = find(say), picture = at && read(at[0])[at[1]];
        if (!picture) return scene;
        any = true;
        const seconds = clipFor({ say })?.seconds;
        return { ...scene, picture: seconds > 0 ? pacePicture(picture, say, seconds) : picture };
      });
      if (!any) return raw;
      const { drawings, ...rest } = raw;   // the reel's own drawings, for its stages: with none of those left, nothing names one
      return { ...(drawings && scenes.some(({ picture }) => picture?.type !== 'drawn') ? raw : rest), scenes };
    }
  };
}
