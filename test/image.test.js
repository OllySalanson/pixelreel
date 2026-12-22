import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { builtImage, copied, halves, plan, SITE, SITE_IMAGE, VOICES_IMAGE, voicesTag } from '../scripts/image.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const dockerfile = readFileSync(join(ROOT, 'Dockerfile'), 'utf8');
const DECEMBER = Date.parse('2026-12-23T09:00:00Z'), JANUARY = Date.parse('2027-01-01T09:00:00Z');

describe('the image, in two', () => {
  const { voices, site } = halves(dockerfile);

  it('is the Dockerfile cut once, with nothing lost', () => {
    assert.equal(`${voices}${SITE}\n${site}`, dockerfile);
    assert.throws(() => halves(dockerfile.replace(SITE, '')), /0 times, not once/);
    assert.throws(() => halves(`${dockerfile}\n${SITE}\n`), /2 times, not once/);
  });

  it('keeps everything slow with the voices, and every file of the site out of them', () => {
    assert.match(voices, /^FROM node:/m);
    assert.match(voices, /setup-voices\.sh &&/);
    assert.match(voices, /faster-whisper/);
    assert.match(site, /^COPY \. \.$/m);
    assert.match(site, /npm ci/);
    assert.doesNotMatch(site, /^FROM|pip install|apt-get/m);
    assert.deepEqual(copied(voices), ['scripts/setup-voices.sh', 'scripts/voice-versions.txt'], 'what the voices are made from: the site\'s own files in here would build them again at every deploy');
    for (const file of copied(voices)) assert.ok(existsSync(join(ROOT, file)), file);
  });

  it('uses no build argument of the voices in the site, where it would be empty', () => {
    const args = [...voices.matchAll(/^ARG (\w+)/gm)].map((m) => m[1]);
    assert.ok(args.length);
    for (const arg of args) assert.doesNotMatch(site.replace(/^#.*$/gm, ''), new RegExp(`\\$\\{?${arg}\\b`));
  });

  it('makes the voices again when their half or a file of theirs changes, and each month, and at no other time', () => {
    const read = (file) => `the words of ${file}`, tag = voicesTag(voices, read, DECEMBER);
    assert.match(tag, /^2026-12-[0-9a-f]{12}$/);
    assert.equal(voicesTag(voices, read, DECEMBER + 86400_000), tag);
    assert.notEqual(voicesTag(voices, read, JANUARY), tag);
    assert.notEqual(voicesTag(voices.replace('french', 'welsh'), read, DECEMBER), tag);
    assert.notEqual(voicesTag(voices, (file) => (file.endsWith('.txt') ? 'torch==9' : read(file)), DECEMBER), tag);
  });

  it('builds the site alone where the voices are made, and both where they are not', () => {
    const { voicesImage, files, config } = plan(ROOT, { tag: 'abc', now: DECEMBER });
    assert.ok(voicesImage.startsWith(`${VOICES_IMAGE}:2026-12-`));
    assert.equal(files['Dockerfile.site'], `FROM ${voicesImage}\n${site}`);
    assert.equal(files['Dockerfile.voices'], voices);
    assert.deepEqual(config(true).steps.map((step) => step.id), ['site']);
    assert.deepEqual(config(false).steps.map((step) => step.id), ['voices', 'keep-voices', 'site']);
    assert.deepEqual(config(true).images, [`${SITE_IMAGE}:abc`]);
  });

  it('serves the image a finished build made, by what is in it, and none from one that failed', () => {
    const images = [{ name: `${SITE_IMAGE}`, digest: 'sha256:1' }, { name: `${SITE_IMAGE}:abc`, digest: 'sha256:1' }];
    assert.equal(builtImage({ status: 'SUCCESS', results: { images } }), `${SITE_IMAGE}@sha256:1`);
    assert.equal(builtImage({ status: 'FAILURE', results: {} }), null);
    assert.equal(builtImage({ status: 'SUCCESS', results: { images: [{ name: `${VOICES_IMAGE}:x`, digest: 'sha256:2' }] } }), null);
    assert.equal(builtImage(null), null);
  });
});
