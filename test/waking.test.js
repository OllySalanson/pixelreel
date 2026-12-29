// Whoever wakes the service is answered first (service/calm.mjs): what it does once nobody is waiting, and the service itself (main.mjs) started as it is.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { bankOnceAsked } from '../service/bank.mjs';
import { calmed } from '../service/calm.mjs';
import { writerHints } from '../service/makers.mjs';
import { practise } from '../service/practise.mjs';

const tick = () => new Promise((ok) => { setImmediate(ok); });

describe('a moment with nobody waiting', () => {
  /** A server nobody has asked for anything, and whether it is calm yet. */
  const quiet = (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const server = new EventEmitter(), now = { calm: false };
    calmed(server, { calm: 1500, most: 10_000 }).then(() => { now.calm = true; });
    const ask = () => { const res = new EventEmitter(); server.emit('request', {}, res); return () => res.emit('close'); };
    return { server, ask, after: async (ms) => { t.mock.timers.tick(ms); await tick(); return now.calm; } };
  };

  it('comes at once where nobody is there, and is put off by whoever asks, and again as they are answered', async (t) => {
    const { server, ask, after: by } = quiet(t);
    assert.equal(await by(1400), false);
    const answered = ask();
    assert.equal(await by(1400), false, 'a page is being asked for');
    answered();
    assert.equal(await by(1400), false, 'and what it needs comes close behind');
    ask();
    assert.equal(await by(1499), false);
    assert.equal(await by(1), true);
    assert.equal(server.listenerCount('request'), 0, 'and then it listens no more');
  });

  it('comes after ten seconds however many there are, as a busy site is never without somebody', async (t) => {
    const { ask, after: by } = quiet(t);
    for (let i = 0; i < 9; i++) { ask(); assert.equal(await by(1000), false); }
    const last = ask();
    assert.equal(await by(1000), true);
    last();   // answered since: nothing is begun again
    assert.equal(await by(5000), true);
  });
});

describe('the picture bank', () => {
  it('is read as it is first asked for something, and once', () => {
    let read = 0;
    const bank = bankOnceAsked(() => { read++; return { size: 2, find: (name) => ({ name, group: 'animals' }), front(name) { return this.find(name).group; } }; });
    assert.equal(read, 0);
    assert.deepEqual([bank.size, bank.find('bee').name, bank.front('bee'), bank.places, read], [2, 'bee', 'animals', undefined, 1]);
  });

  it('is not asked for its pictures as the writer\'s hints are made, but as one is wanted, or by whoever has a moment', async () => {
    let asked = 0;
    const bank = { things: () => { asked++; return [{ name: 'honey-jar', says: 'a jar of honey', words: ['honey'] }]; }, find: () => ({ name: 'honey-jar' }), senses: () => [] };
    const hints = await writerHints({ PIXELREEL_HINTS: 'lookup' }, { bank });
    assert.equal(asked, 0);
    hints.ready();
    assert.equal(asked, 1);
    assert.deepEqual(await hints({ kind: 'words', about: 'where does honey come from', notes: [] }), ['honey-jar']);
    assert.equal(asked, 1, 'and is not put together again');
  });
});

describe('the first question after it wakes', () => {
  it('has no pictures chosen ahead of its answer until they are read, as reading them held that answer up', async () => {
    let read = 0, asked = 0;
    const bank = { get size() { read++; return 1; }, things: () => { read++; return [{ name: 'honey-jar', says: 'a jar of honey', words: ['honey'] }]; }, find: () => ({ name: 'honey-jar' }), senses: () => [] };
    const client = { messages: { stream: () => { asked++; throw new Error('nobody there'); }, create: async () => { asked++; throw new Error('nobody there'); } } };
    const hints = await writerHints({}, { bank, asks: () => ({ client }) }), ask = () => hints.ahead({ kind: 'words', about: 'where does honey come from', notes: [] });
    assert.deepEqual([ask(), read, asked], [undefined, 0, 0]);
    hints.ready();
    assert.equal(typeof ask(), 'function', 'begun ahead from then on');
  });

  it('is read by rules that have been used already, with room between them for whoever asks for something', async () => {
    let turns = 0, over = false;
    const count = () => { turns++; if (!over) setImmediate(count); };
    setImmediate(count);
    await practise({ languages: ['french'], narrators: ['anna', 'vera'] });
    over = true;
    assert.ok(turns > 5, `${turns} turns`);
  });
});

describe('the service itself, as it wakes', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-calm-'));
  after(() => rmSync(tmp, { recursive: true, force: true }));

  it('answers before it reads the picture bank or starts its voice, and then does both', { timeout: 60_000 }, async () => {
    const voice = join(tmp, 'voice.sh');
    writeFileSync(voice, `#!/bin/sh\nexec "${process.execPath}" test/fake-voice.js "$@"\n`, { mode: 0o755 });
    // says what it reads and starts, which goes on as it would
    const tells = `data:text/javascript,${encodeURIComponent(`
      import child from 'node:child_process';
      import fs from 'node:fs';
      import { syncBuiltinESMExports } from 'node:module';
      const { spawn } = child, { readFileSync } = fs;
      let told = false;
      child.spawn = (program, args, ...rest) => { console.log('starts: ' + args.join(' ')); return spawn(program, args, ...rest); };
      fs.readFileSync = (file, ...rest) => { if (!told && /bank.pictures.animals/.test(String(file))) { told = true; console.log('reads the bank'); } return readFileSync(file, ...rest); };
      syncBuiltinESMExports();`)}`;
    const kept = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(PIXELREEL|ANTHROPIC|NODE_TEST)/.test(name)));
    const service = spawn(process.execPath, ['--import', tells, 'service/main.mjs'], {
      cwd: new URL('..', import.meta.url),
      env: { ...kept, PORT: '0', PIXELREEL_URL: 'http://localhost:1', PIXELREEL_DATA: join(tmp, 'store'), PIXELREEL_PYTHON: voice, PIXELREEL_TRY: '1', PIXELREEL_READY: '1', ANTHROPIC_API_KEY: 'stand-in' }
    });
    let said = '';
    const wants = ['reads the bank', '--serve', 'the picture bank has', 'saved: '];
    await new Promise((ok, fail) => {
      const hear = (words) => { said += words; if (wants.every((one) => said.includes(one))) ok(); };
      service.stdout.on('data', hear);
      service.stderr.on('data', hear);
      service.on('error', fail);
      service.on('exit', () => fail(new Error(`it stopped: ${said}`)));
    }).finally(() => { service.removeAllListeners('exit'); service.kill('SIGKILL'); });
    const answering = said.indexOf('; answering ');
    assert.ok(answering > 0);
    for (const one of wants) assert.ok(said.indexOf(one) > answering, `${one}: ${said}`);
  });
});
