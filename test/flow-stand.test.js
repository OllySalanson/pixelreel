// The flow stand (scripts/flow-stand.mjs), the website as a visitor meets it at no cost, is what the best-of-year-flow
// skill walks: it starts, keeps the things to try ready, and makes a reel. On 16 Dec 2026 it would not start at all, as it
// still asked the service to make the things to try (server.prebuild), which the service no longer does (npm run ready).
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { after, describe, it } from 'node:test';
import { TRY_KEPT, TRY_MORE, TRY_ONE } from '../service/site.mjs';

const freePort = () => new Promise((done, fail) => {
  const probe = createServer().once('error', fail).listen(0, '127.0.0.1', () => {
    const { port } = probe.address();
    probe.close(() => done(port));
  });
});

describe('the flow stand', () => {
  let stand = null;
  after(() => { stand?.kill('SIGTERM'); });

  it('starts with the things to try kept ready, and makes a reel asked for', { timeout: 90_000 }, async () => {
    const port = await freePort();
    stand = spawn(process.execPath, ['scripts/flow-stand.mjs', String(port)], {
      cwd: new URL('..', import.meta.url), env: { ...process.env, PIXELREEL_FLOW_PACE: '0.01', PIXELREEL_FLOW_READY: '8' }, stdio: ['ignore', 'pipe', 'pipe']
    });
    let said = '';
    stand.stdout.on('data', (chunk) => { said += chunk; });
    stand.stderr.on('data', (chunk) => { said += chunk; });
    const open = await new Promise((done) => {
      const look = setInterval(() => {
        if (said.includes('as a visitor meets it')) { clearInterval(look); done(true); }
        if (stand.exitCode !== null) { clearInterval(look); done(false); }
      }, 100);
    });
    assert.ok(open, `the stand did not open:\n${said}`);
    assert.match(said, / 8 things to try are kept ready/);
    const version = await (await fetch(`http://localhost:${port}/version`)).json();
    assert.deepEqual([version.kept.ready, version.kept.of], [8, TRY_ONE.length + TRY_MORE.length + TRY_KEPT.length]);
    const res = await fetch(`http://localhost:${port}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: `http://localhost:${port}`, 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: ['Why do cats knead blankets?'] }) });
    const answer = await res.json();
    assert.equal(res.status, 200, JSON.stringify(answer));
    assert.match(answer.watch, /^\/r\//, 'a thing to try is given at once, kept ready');
  });
});
