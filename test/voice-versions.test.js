import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// The voice's Python packages are installed at the exact versions scripts/voice-versions.txt names
// (docs/voices.md, "Its versions"). Unpinned, a build on 16 Dec 2026 took tokenizers 1.0.0, which
// Pocket TTS 4.0.1 cannot read its words with, and every deploy failed until they were pinned.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const VERSIONS = 'scripts/voice-versions.txt';
const SETUP = read('scripts/setup-voices.sh');
const DOCKERFILE = read('Dockerfile');

/** A package's name as pip compares them: any run of - _ . is one -, in lower case. */
const named = (name) => name.toLowerCase().replace(/[-_.]+/g, '-');
const lines = read(VERSIONS).split('\n').filter((line) => line.trim() && !line.startsWith('#'));
const pins = new Map(lines.map((line) => line.split('==')).map(([name, version]) => [named(name), version]));

/** Each `"name>=x,<y"` an install line asks for, as { name, range }, and `pip` where it upgrades pip itself. */
const asked = (text) => text.split('\n')
  .filter((line) => /pip_install |pip install /.test(line) && !line.includes('()'))
  .flatMap((line) => [
    ...[...line.matchAll(/"([A-Za-z0-9._-]+)((?:[<>=!]=?[0-9.]+,?)+)"/g)].map(([, name, range]) => ({ name: named(name), range })),
    ...(/--upgrade pip\b/.test(line) ? [{ name: 'pip', range: '' }] : [])
  ]);

/** Whether a version such as 4.0.1 is within a range such as >=4,<5. */
function within(version, range) {
  const compare = (a, b) => {
    const [x, y] = [a, b].map((v) => v.split('.').map(Number));
    for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
    return 0;
  };
  return range.split(',').filter(Boolean).every((part) => {
    const [, op, bound] = part.match(/^([<>=!]=?)(.+)$/);
    const c = compare(version, bound);
    return { '>=': c >= 0, '>': c > 0, '<=': c <= 0, '<': c < 0, '==': c === 0, '!=': c !== 0 }[op];
  });
}

describe('the voice\'s Python packages are pinned', () => {
  it('names one exact version of each package and nothing else, torch without its +cpu so a Mac can take it too', () => {
    for (const line of lines) assert.match(line, /^[A-Za-z0-9][A-Za-z0-9._-]*==[0-9][0-9A-Za-z.]*$/, line);
    assert.equal(pins.size, lines.length, 'no package twice');
  });

  it('pins every package the setup script and the image ask for, inside the range each asks', () => {
    const wanted = [...asked(SETUP), ...asked(DOCKERFILE)];
    assert.deepEqual([...new Set(wanted.map(({ name }) => name))].sort(), ['faster-whisper', 'kokoro-onnx', 'pip', 'pocket-tts', 'soundfile', 'torch']);
    for (const { name, range } of wanted) {
      assert.ok(pins.has(name), `${name} is pinned`);
      assert.ok(within(pins.get(name), range), `${name} ${pins.get(name)} is within ${range}`);
    }
  });

  it('keeps tokenizers below 1.0 while Pocket TTS is 4: its 1.0 Tokenizer has no get_vocab_size or encode', () => {
    assert.ok(within(pins.get('pocket-tts'), '>=4,<5'));
    assert.ok(within(pins.get('tokenizers'), '<1'), `tokenizers ${pins.get('tokenizers')}`);
  });

  it('installs nothing without them, in the setup script or the image', () => {
    const installs = SETUP.split('\n').filter((line) => /\bpip install\b/.test(line));
    assert.deepEqual(installs, ['  "$ROOT/.venv/bin/python" -m pip install --quiet --constraint "$ROOT/scripts/voice-versions.txt" "$@"'], 'every install goes through pip_install');
    assert.doesNotMatch(SETUP, /\$PIP\b/);
    const steps = DOCKERFILE.split('\n').filter((line) => /\bpip install\b/.test(line));
    assert.ok(steps.length > 0);
    for (const step of steps) assert.match(step, /pip install --quiet --constraint scripts\/voice-versions\.txt /, step);
    const copied = DOCKERFILE.search(/^COPY scripts\/setup-voices\.sh scripts\/voice-versions\.txt scripts\/$/m);
    assert.ok(copied > 0 && copied < DOCKERFILE.indexOf('sh scripts/setup-voices.sh'), 'the image has the versions before it sets up the voice');
  });

  it('takes only torch from PyTorch\'s index, and what torch needs from PyPI with Pocket TTS', () => {
    // PyTorch's index holds just a few versions of what torch needs: on 16 Dec 2026 its newest
    // setuptools was 78.1.0, so with 79.0.1 pinned pip could not install torch and no image built.
    const fromIndex = SETUP.split('\n').filter((line) => line.includes('download.pytorch.org'));
    assert.deepEqual(fromIndex, ['  pip_install --no-deps --index-url https://download.pytorch.org/whl/cpu "torch>=2.5"']);
    assert.ok(SETUP.indexOf(fromIndex[0]) < SETUP.indexOf('pip_install "pocket-tts'), 'torch is there before Pocket TTS asks for it');
    assert.match(SETUP, /\npip_install "pocket-tts[^\n]*\n"\$ROOT\/\.venv\/bin\/python" -m pip check\n/, 'a build missing anything torch needs stops there');
  });
});
