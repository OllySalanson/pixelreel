import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { changedSettings, settingsOf } from '../scripts/deploy.mjs';
import { keptNote, liveCheck, steady } from '../scripts/live-check.mjs';
import { createService } from '../service/server.mjs';
import { Reels } from '../service/reels.mjs';
import { DiskStore } from '../service/store.mjs';

/** A Cloud Run service as `gcloud run services describe --format=json` gives it, with some of its settings. */
const service = ({ env = [], version = '582.0.0', memory = '4Gi' } = {}) => ({
  metadata: { labels: {} },
  spec: {
    template: {
      metadata: { annotations: { 'autoscaling.knative.dev/maxScale': '1', 'run.googleapis.com/client-version': version } },
      spec: {
        serviceAccountName: 'run@example', containerConcurrency: 40, timeoutSeconds: 300,
        containers: [{ resources: { limits: { cpu: '2', memory } }, env }]
      }
    }
  }
});

describe('deploying keeps every setting', () => {
  const env = [{ name: 'PIXELREEL_TRY', value: '1' }, { name: 'ANTHROPIC_API_KEY', valueFrom: { secretKeyRef: { name: 'claude-key', key: 'latest' } } }];

  it('sees no change when only the gcloud that deployed it differs', () => {
    assert.deepEqual(changedSettings(settingsOf(service({ env })), settingsOf(service({ env, version: '600.0.0' }))), []);
  });

  it('names each setting, env var or secret that changed, never its value', () => {
    const changed = changedSettings(settingsOf(service({ env })), settingsOf(service({
      env: [{ name: 'PIXELREEL_TRY', value: '0' }, { name: 'ANTHROPIC_API_KEY', valueFrom: { secretKeyRef: { name: 'other-key', key: 'latest' } } }, { name: 'NEW', value: 'x' }],
      memory: '2Gi'
    })));
    assert.deepEqual(changed, ['env.ANTHROPIC_API_KEY', 'env.NEW', 'env.PIXELREEL_TRY', 'resources.limits.memory']);
  });

  it('sees an env var that went', () => {
    assert.deepEqual(changedSettings(settingsOf(service({ env })), settingsOf(service({ env: env.slice(1) }))), ['env.PIXELREEL_TRY']);
  });
});

describe('the live check', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-deploy-'));
  after(() => rmSync(tmp, { recursive: true, force: true }));
  // the recorder stands in for npm run voices: a manifest and a small file for each line
  const record = async (dir) => {
    const reel = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8'));
    mkdirSync(join(dir, 'audio'), { recursive: true });
    const clips = reel.scenes.map((s, i) => ({ text: s.say ?? s.caption, file: `clip${i}.mp3`, seconds: 3 }));
    clips.forEach((c) => writeFileSync(join(dir, 'audio', c.file), 'ID3'));
    writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
  };
  const reels = new Reels({ store: new DiskStore(join(tmp, 'store')), record, video: async () => {}, picture: async () => {} });
  let server, site;
  before(async () => {
    // the service's links name its own address, so find a free port first
    const port = await new Promise((ok) => { const probe = createServer().listen(0, '127.0.0.1', () => { const { port } = probe.address(); probe.close(() => ok(port)); }); });
    site = `http://127.0.0.1:${port}`;
    server = createService({ reels, baseUrl: site });
    await new Promise((ok) => server.listen(port, '127.0.0.1', ok));
  });
  after(() => server.close());

  it('makes a reel end to end, plays it and deletes it, and reads the log', async () => {
    const said = [], asked = [];
    const ok = await liveCheck({ site, out: (line) => said.push(line), logs: ({ since }) => { asked.push(since); return []; }, since: '2026-12-11T00:00:00Z' });
    assert.equal(ok, true, said.join('\n'));
    assert.match(said.join('\n'), /its first recording plays/);
    assert.match(said.join('\n'), /the reel was deleted/);
    assert.equal(said.at(-1), 'LIVE CHECK PASSED');
    assert.deepEqual(asked, ['2026-12-11T00:00:00Z']);
    const made = /made reel ([A-Za-z0-9_-]+)/.exec(said.join('\n'))[1];
    assert.equal(await reels.status(made), null, 'the check leaves no reel behind');
  });

  it('says how many of the things to try are kept ready, where any are, and never fails for it', () => {
    assert.equal(keptNote({ commit: 'abc', kept: { ready: 8, of: 8 } }), 'note: all 8 things to try are kept ready');
    assert.equal(keptNote({ commit: 'abc', kept: { ready: 3, of: 8 } }), 'note: 3 of the 8 things to try are kept ready by this reel maker; the rest play as they were until npm run ready -- make makes them on Olly\'s Claude login');
    assert.equal(keptNote({ commit: 'abc' }), null, 'a service that keeps none says nothing');
    assert.equal(keptNote(null), null);
    assert.equal(keptNote({ kept: { ready: 'many' } }), null);
  });

  it('fails when the commit served is not the one deployed, or the log has errors', async () => {
    const said = [];
    const ok = await liveCheck({ site, commit: 'abc123', wait: 0, out: (line) => said.push(line), logs: () => ['2026-12-11T00:01:00Z ERROR pixelreel-00085: boom'] });
    assert.equal(ok, false);
    assert.ok(said.includes('FAIL: serves commit unknown, not abc123'), said.join('\n'));
    assert.ok(said.some((line) => line.includes('boom')));
    assert.equal(said.at(-1), 'LIVE CHECK FAILED');
  });
});

describe('a request that does not get through', () => {
  const dropped = () => Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNRESET' } });

  it('is asked again, as a new revision can drop a connection as it takes the traffic', async () => {
    let asked = 0; const said = [];
    const fetch = steady(async () => { if (++asked < 3) throw dropped(); return { ok: true, status: 200 }; }, { gap: 0, out: (line) => said.push(line) });
    assert.equal((await fetch('https://pixelreel.example/mcp')).status, 200);
    assert.equal(asked, 3);
    assert.deepEqual(said, Array(2).fill('  https://pixelreel.example/mcp did not answer (ECONNRESET); asking again'));
  });

  it('fails after three tries, saying why', async () => {
    const fetch = steady(async () => { throw dropped(); }, { gap: 0 });
    await assert.rejects(fetch('https://pixelreel.example/mcp'), { message: 'fetch failed (ECONNRESET) at https://pixelreel.example/mcp, three times' });
  });

  it('never asks again once there is an answer, even an error', async () => {
    let asked = 0;
    const fetch = steady(async () => { asked++; return { ok: false, status: 500 }; }, { gap: 0 });
    assert.equal((await fetch('https://pixelreel.example/mcp')).status, 500);
    assert.equal(asked, 1);
  });
});
