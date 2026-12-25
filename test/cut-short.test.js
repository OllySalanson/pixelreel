// A line the voice stops dead in is read again (scripts/pocket_speak.py). The voice, PyTorch and the sound writer are stand-ins.
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'pocket_speak.py');
const python = spawnSync('python3', ['--version']).status === 0;

describe('a line the voice stops dead in', { skip: !python && 'needs Python' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'pixelreel-cut-short-'));
  after(() => rmSync(dir, { recursive: true, force: true }));
  // each go at a line takes the next of the lengths its words name, in seconds, and the last of them from then on
  writeFileSync(join(dir, 'pocket_tts.py'), `
class Sound(list):
    def numpy(self): return self
class TTSModel:
    sample_rate = 100
    goes = {}
    @staticmethod
    def load_model(**_): return TTSModel()
    def get_state_for_audio_prompt(self, name): return name
    def generate_audio(self, state, text):
        lengths = [float(n) for n in text.split('|')[1].split()]
        n = self.goes[text] = self.goes.get(text, 0) + 1
        return Sound([n] * int(100 * lengths[min(n, len(lengths)) - 1]))
`);
  writeFileSync(join(dir, 'torch.py'), 'def set_num_threads(n): pass\n');
  writeFileSync(join(dir, 'soundfile.py'), "def write(path, samples, rate): open(path, 'w').write(str(samples[0]))\n");
  /** [how long the recording kept is, in seconds, and which go at it that was] for each of `lines`. */
  const speak = (lines, language) => {
    const run = spawnSync('python3', [SCRIPT], { input: JSON.stringify({ voice: 'peter', language, lines: lines.map((text, i) => ({ text, wav: join(dir, `${i}.wav`) })) }), encoding: 'utf8', env: { ...process.env, PYTHONPATH: dir } });
    assert.equal(run.status, 0, run.stderr);
    return run.stdout.trim().split('\n').map((line) => JSON.parse(line)).map(({ wav, seconds }) => [seconds, Number(readFileSync(wav, 'utf8'))]);
  };
  const WORDS = 'Pay by the tenth of January, or the bailiffs may come. |';

  it('is read again, and a whole one is read once', () => assert.deepEqual(speak([`${WORDS}0.72 3.2`, `${WORDS}3.1 9`]), [[3.2, 2], [3.1, 1]]));
  // at 0.03 seconds a letter, half a line passed for a whole one as often as not (25 Dec 2026)
  it('is read again where only its second half is lost, in English, whose speed was measured', () => {
    assert.deepEqual(speak([`${WORDS}1.8 3.2`, `${WORDS}2.8 9`]), [[3.2, 2], [2.8, 1]]);
    assert.deepEqual(speak([`${WORDS}1.9 3.2`], 'french'), [[1.9, 1]]);
  });
  it('is read three times at the most, and the longest is kept', () => assert.deepEqual(speak([`${WORDS}0.7 0.9 0.8 3`]), [[0.9, 2]]));
  it('is never a word or two, which take no time to say', () => assert.deepEqual(speak(['No. |0.2 9']), [[0.2, 1]]));
});
