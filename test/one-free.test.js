// With the service paid for only while a request is open, its own heavy work leaves one processor free (service/one-free.mjs).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { pathToFileURL } from 'node:url';
import { Hearing } from '../service/hear.mjs';
import { oneFree } from '../service/one-free.mjs';
import { videoWith } from '../service/reels.mjs';
import { WarmVoice } from '../service/voice.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'one-free-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

const yes = () => ({ status: 0 }), may = (list) => () => `Name:\tnode\nCpus_allowed:\tff\nCpus_allowed_list:\t${list}\n`;
const before = oneFree(), can = before.length > 0;   // not on a Mac, nor where there is one processor
const mine = () => /Cpus_allowed_list:\s*(\S+)/.exec(readFileSync('/proc/self/status', 'utf8'))[1];
/** A program that writes down which processors it, and one it starts, may use, and then does `then`. */
const says = (name, then) => {
  const file = join(tmp, `${name}.mjs`), out = join(tmp, `${name}.txt`), look = "/Cpus_allowed_list:\\s*(\\S+)/.exec(readFileSync('/proc/self/status', 'utf8'))[1]";
  writeFileSync(file, `import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const under = spawnSync('sh', ['-c', 'grep Cpus_allowed_list /proc/self/status'], { encoding: 'utf8' }).stdout.split(':')[1].trim();
writeFileSync(${JSON.stringify(out)}, ${look} + ' ' + under);
${then}`);
  return { file, read: () => readFileSync(out, 'utf8').split(' ') };
};

describe('one processor left free', () => {
  it('by keeping to the first there is to use, however many are shown', () => {
    assert.deepEqual(oneFree({ status: may('0-1'), run: yes }), ['taskset', '-c', '0']);
    // the host of the live site shows five or six, and gives two's worth of time: kept off the last alone, the work had all of it (24 Dec 2026)
    for (const shown of ['0-4', '0-5', '0-63']) assert.deepEqual(oneFree({ status: may(shown), run: yes }), ['taskset', '-c', '0'], shown);
    assert.deepEqual(oneFree({ status: may('2,5-6'), run: yes }), ['taskset', '-c', '2']);
    assert.deepEqual(oneFree({ status: may('12-13'), run: yes }), ['taskset', '-c', '12']);
  });

  it('is not asked for where there is only one, or no way to', () => {
    assert.deepEqual(oneFree({ status: may('0'), run: yes }), []);
    assert.deepEqual(oneFree({ status: may('11'), run: yes }), []);
    assert.deepEqual(oneFree({ status: () => { throw new Error('no such file'); }, run: yes }), [], 'a Mac');
    assert.deepEqual(oneFree({ status: may('0-1'), run: () => ({ status: null, error: new Error('not found') }) }), [], 'no taskset');
    assert.deepEqual(oneFree({ status: may('0-1'), run: () => ({ status: 1 }) }), [], 'or it is not let');
  });

  it('by what draws the videos, and by the ffmpeg it starts', { skip: !can }, async () => {
    const { file, read } = says('draws', 'process.on("message", () => { process.send({ part: 0.5 }); process.send({ done: true }); });'), told = [];
    await videoWith({ worker: pathToFileURL(file), before })(tmp, join(tmp, 'tea.mp4'), (part) => told.push(part));
    assert.notEqual(kept(), mine());
    assert.deepEqual([told, read()], [[0.5], [kept(), kept()]]);
    await videoWith({ worker: pathToFileURL(file) })(tmp, join(tmp, 'tea.mp4'));
    assert.deepEqual(read(), [mine(), mine()], 'and by nothing where it is not asked to');
  });

  it('by the voice that reads, and by what writes down what is said', { skip: !can }, async () => {
    const voice = says('reads', 'console.log(JSON.stringify({ ready: true })); setInterval(() => {}, 1000);'), ears = says('hears', 'console.log(JSON.stringify({ ready: true })); setInterval(() => {}, 1000);');
    const warm = new WarmVoice({ command: [process.execPath, voice.file], before }), hearing = new Hearing({ command: [process.execPath, ears.file], before });
    try {
      assert.equal(await warm.start(), true);
      await hearing.start();
      assert.deepEqual([voice.read(), ears.read()], [[kept(), kept()], [kept(), kept()]]);
    } finally { warm.child?.kill('SIGKILL'); hearing.child?.kill('SIGKILL'); }
  });
});

/** The processors a program begun with `before` may use, as Linux writes them. */
function kept() {
  return /Cpus_allowed_list:\s*(\S+)/.exec(spawnSync(before[0], [...before.slice(1), 'cat', '/proc/self/status'], { encoding: 'utf8' }).stdout)[1];
}
