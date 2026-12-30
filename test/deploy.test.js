import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer as createWebServer } from 'node:http';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { askGitHub, beforeUpload, changedSettings, notOver, servedCommit, settingsOf, wayBack } from '../scripts/deploy.mjs';
import { main as rollback, numberOf, tooOld } from '../scripts/rollback.mjs';
import { keptNote, liveCheck, logErrors, openPage, steady, unreadNote, wwwFault } from '../scripts/live-check.mjs';
import { createService, properHome } from '../service/server.mjs';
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

describe('what the live check takes for wrong in the log', () => {
  // "the front door stays off: PIXELREEL_STOP must be pounds" has no word of an error in it, and the live check passed with no robot check and no accounts (25 Dec 2026)
  it('is a part of the service that has switched itself off, as well as an error', () => {
    let filter = '';
    assert.deepEqual(logErrors({ since: '2026-12-25T00:00:00Z', run: (args) => { filter = args[2]; return '[]'; } }), []);
    const words = new RegExp(/textPayload=~"\(\?i\)([^"]+)"/.exec(filter)[1], 'i');
    for (const line of ['the front door stays off: PIXELREEL_STOP must be pounds and pence', 'the till stays off: no key', 'TypeError: x is not a function']) assert.match(line, words);
    assert.doesNotMatch('left: {"queued":0}', words);
  });
});

describe('asking GitHub whether main is green', () => {
  /** GitHub's command line, turned away `times` times with `stderr` before it answers; and what was waited and said. */
  const asked = async (times, stderr) => {
    const waits = [], said = []; let asks = 0;
    const ask = () => { asks++; if (asks <= times) throw Object.assign(new Error('Command failed: gh api'), { stderr }); return 'answered\n'; };
    const answer = await askGitHub(['api', 'x'], { ask, wait: async (ms) => { waits.push(ms); }, say: (line) => said.push(line) }).catch((err) => err);
    return { answer, asks, waited: waits.reduce((a, b) => a + b, 0), said };
  };
  const AWAY = 'gh: API rate limit exceeded for user ID 1. If you reach out to GitHub Support for help, please include the request ID A:1 (HTTP 403)';

  it('asks again once a minute while GitHub turns us away, says so once, and goes on as it answers', async () => {
    assert.deepEqual(await asked(0, AWAY), { answer: 'answered', asks: 1, waited: 0, said: [] });
    const later = await asked(7, AWAY);
    assert.equal(later.answer, 'answered');
    assert.equal(later.waited, 7 * 60_000);
    assert.equal(later.said.length, 1);
    for (const lost of ['error connecting to api.github.com', 'gh: Bad Gateway (HTTP 502)', 'read tcp: i/o timeout', 'connection reset by peer']) assert.equal((await asked(1, lost)).answer, 'answered', lost);
  });
  it('gives up after 15 minutes', async () => {
    const { answer, waited } = await asked(1000, AWAY);
    assert.match(answer.stderr, /rate limit/);
    assert.equal(waited, 15 * 60_000);
  });
  it('asks only once where asking again can change nothing', async () => {
    for (const no of ['gh: Not Found (HTTP 404)', 'gh: Resource not accessible by integration (HTTP 403)', 'To get started with GitHub CLI, please run:  gh auth login']) {
      const { answer, asks } = await asked(1000, no);
      assert.equal(answer.stderr, no);
      assert.equal(asks, 1, no);
    }
  });
});

describe('waiting until the line is free, before a release sends anything', () => {
  // a release took the whole of a shared line at once, in the middle of somebody's game (30 Dec 2026)
  const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-line-')), program = join(tmp, 'before-upload'), sent = join(tmp, 'said');
  after(() => rmSync(tmp, { recursive: true, force: true }));
  const says = (script) => { writeFileSync(program, `#!/bin/sh\n${script}\n`); chmodSync(program, 0o755); };

  it('sends at once where a computer has no such program', () => {
    assert.equal(beforeUpload({ program: join(tmp, 'none'), run: () => assert.fail('there is nothing to run') }), null);
  });

  it('runs it to its end first, and sends nothing where it could not say', () => {
    says(`sleep 0.3; echo free > '${sent}'`);
    assert.equal(beforeUpload({ program }), null);
    assert.equal(readFileSync(sent, 'utf8'), 'free\n', 'it had ended by then');
    says('exit 3');
    assert.match(beforeUpload({ program }), /did not say that it may be sent now \(it ended with 3\), so nothing was$/);
    says('kill -9 $$');
    assert.match(beforeUpload({ program }), /\(SIGKILL\)/);
    chmodSync(program, 0o644);
    assert.match(beforeUpload({ program }), /EACCES/);
  });

  it('is asked just before each of the two times something is sent, not as the release begins', () => {
    const deploy = readFileSync(new URL('../scripts/deploy.mjs', import.meta.url), 'utf8');
    assert.match(deploy, /if \(!whole\) waits\(\);\n {2}const build = whole \? null : building\(commit\)/);
    assert.match(deploy, /else waits\(\);[^]*'--source', '\.'/);
  });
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
    const ok = await liveCheck({ site, out: (line) => said.push(line), logs: ({ since }) => { asked.push(since); return []; }, since: '2026-12-11T00:00:00Z', late: 0 });
    assert.equal(ok, true, said.join('\n'));
    assert.match(said.join('\n'), /its first recording plays/);
    assert.match(said.join('\n'), /the reel was deleted\nok: and it stays deleted, its video too/);
    assert.equal(said.at(-1), 'LIVE CHECK PASSED');
    assert.deepEqual(asked, ['2026-12-11T00:00:00Z']);
    const made = /made reel ([A-Za-z0-9_-]+)/.exec(said.join('\n'))[1];
    assert.equal(await reels.status(made), null, 'the check leaves no reel behind');
  });

  it('fails where a reel it deleted is there again a moment later, as four of its own were until 13 Dec 2026', async () => {
    const said = [];
    let back = 0;
    // its page is not there as it is deleted, and answers again once its video is made
    const fetch = async (url, options) => (/\/r\/[\w-]{22}$/.test(String(url)) && said.includes('ok: the reel was deleted') && ++back === 2 ? new Response('back', { status: 200 }) : globalThis.fetch(url, options));
    assert.equal(await liveCheck({ site, fetch, out: (line) => said.push(line), logs: () => [], late: 0 }), false);
    assert.ok(said.includes('FAIL: the deleted reel still answers: its page and video said 404 and 404, then 200 and 404'), said.join('\n'));
  });

  it('names the films on the wall with a line nobody has read, and only asks', async () => {
    const asked = [], fetch = (more) => async (url, how) => { asked.push(`${how?.method ?? 'GET'} ${url}`); return { json: async () => ({ clips: [], ...(more.some((name) => url.includes(`/${name}/`)) ? { more: true } : {}) }) }; };
    assert.equal(await unreadNote('https://site.example', { fetch: fetch([]), names: ['a', 'b'] }), null);
    assert.deepEqual(asked.sort(), ['a', 'b'].map((name) => `GET https://site.example/reels/${name}/audio/manifest.json`));
    assert.match(await unreadNote('https://site.example', { fetch: fetch(['b']), names: ['a', 'b'] }), /^note: 1 of the 2 films on the wall has a line nobody has read, .*: b$/);
    assert.match(await unreadNote('https://site.example', { fetch: fetch([...'abcdefg']), names: [...'abcdefg'] }), /^note: 7 of the 7 .* have .*: a, b, c, d, e and more$/);
  });

  it('says how many of the things to try are kept ready, where any are, and never fails for it', () => {
    assert.equal(keptNote({ commit: 'abc', kept: { ready: 8, of: 8 } }), 'note: all 8 things to try are kept ready');
    assert.equal(keptNote({ commit: 'abc', kept: { ready: 3, of: 8 } }), 'note: 3 of the 8 things to try were made by the reel maker as it is now; the rest play as they are, and nothing need be done');
    assert.equal(keptNote({ commit: 'abc' }), null, 'a service that keeps none says nothing');
    assert.equal(keptNote(null), null);
    assert.equal(keptNote({ kept: { ready: 'many' } }), null);
  });

  it('sees that www. goes to the same page at the site\'s own address, where the site has one', async () => {
    const asked = [], answering = (status, to = null) => async (url) => { asked.push(url); return { status, to }; };
    assert.equal(await wwwFault('https://reels.example', answering(301, 'https://reels.example/plans?from=paper')), null);
    assert.deepEqual(asked, ['https://www.reels.example/plans?from=paper']);
    assert.match(await wwwFault('https://reels.example', answering(200)), /answered 200, not the same page/);
    assert.match(await wwwFault('https://reels.example', answering(301, 'https://reels.example/')), /to https:\/\/reels\.example\/, not/);
    assert.equal(await wwwFault(site, answering(500)), null, 'one on this machine has no such name');
  });

  it('asks for www. as somebody opening a page does, or the service would leave it where it is', async () => {
    // the service's own rule, for a site whose name this machine's server is given
    const www = createWebServer((req, res) => {
      const home = properHome({ method: req.method, url: req.url, headers: { ...req.headers, host: 'www.reels.example' } }, 'https://reels.example');
      res.writeHead(home ? 301 : 200, home ? { location: home } : {}).end('a page');
    });
    await new Promise((ok) => www.listen(0, '127.0.0.1', ok));
    try {
      const here = `http://127.0.0.1:${www.address().port}`, there = (open) => wwwFault('https://reels.example', (url) => open(url.replace('https://www.reels.example', here)));
      assert.equal(await there(openPage), null);
      // Node's fetch says it is a script, so the first release with this check failed on a site that was right
      assert.match(await there(async (url) => ({ status: (await fetch(url, { redirect: 'manual' })).status, to: null })), /answered 200/);
    } finally { www.closeAllConnections(); await new Promise((ok) => www.close(ok)); }
  });

  it('fails when the commit served is not the one deployed, or the log has errors', async () => {
    const said = [];
    const ok = await liveCheck({ site, commit: 'abc123', wait: 0, late: 0, out: (line) => said.push(line), logs: () => ['2026-12-11T00:01:00Z ERROR pixelreel-00085: boom'] });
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

describe('a release beside another, and one that goes wrong', () => {
  const holds = (one, other) => [['old', 'mine'], ['older', 'mine'], ['mine', 'newer']].some(([a, b]) => a === one && b === other);

  it('never goes over a version it has not got in it: the newer of two may have landed first', () => {
    assert.match(notOver('newer', 'mine', holds), /live serves newer, which mine has not got in it.*Start again from main/);
    for (const serves of ['old', 'older', 'mine']) assert.equal(notOver(serves, 'mine', holds), null, `over ${serves}, which it has, or one gone back to`);
  });

  it('goes out where live says nothing: it may be what puts the site right', async () => {
    const waits = [], says = (answer) => servedCommit({ service: 'https://x', wait: async (ms) => { waits.push(ms); }, fetch: async (url) => { assert.equal(url, 'https://x/version'); return answer(); } });
    assert.equal(await says(() => Response.json({ commit: 'old' })), 'old');
    let died = 0;
    assert.equal(await says(() => { if (++died < 3) throw new Error('other side closed'); return Response.json({ commit: 'newer' }); }), 'newer', 'one connection that died is asked again, or the guard is passed by');
    assert.equal(waits.length, 2);
    for (const answer of [() => { throw new Error('other side closed'); }, () => new Response('Service Unavailable', { status: 503 }), () => Response.json({})]) {
      const serves = await says(answer);
      assert.deepEqual([serves, notOver(serves, 'mine', holds)], [null, null]);
    }
  });

  it('says how to go back to the revision before, known or not which serves now, and nothing where that one still serves', () => {
    assert.equal(wayBack('pixelreel-00009-abc', 'pixelreel-00010-def'), 'To put back the revision that served before: npm run rollback -- pixelreel-00009-abc');
    assert.match(wayBack('pixelreel-00009-abc', null), /^Which revision serves could not be asked.*if another serves now and is wrong, npm run rollback -- pixelreel-00009-abc$/);
    assert.match(wayBack('pixelreel-00009-abc', 'pixelreel-00009-abc', true), /^Live is held on pixelreel-00009-abc.*npm run rollback -- --latest$/);
    assert.equal(wayBack('pixelreel-00009-abc', 'pixelreel-00009-abc', true, false), 'Live is held on pixelreel-00009-abc, as before this release. Nothing new was put there.', 'the newest there is may be the bad one');
    // it said to go back to the one that served still, which would have held the next release off live (25 Dec 2026)
    assert.equal(wayBack('pixelreel-00009-abc', 'pixelreel-00009-abc'), 'pixelreel-00009-abc serves still, as before this release: there is nothing to put back.');
    assert.equal(wayBack(undefined, 'pixelreel-00010-def'), 'To put an earlier revision back: npm run rollback');
  });
});

describe('rolling back', () => {
  /** Stands in for gcloud: what is serving, the revisions, and every call it was asked. */
  const gcloud = (serving = 'pixelreel-00283-drw') => {
    const calls = [];
    const run = (args) => {
      calls.push(args.join(' '));
      if (args[1] === 'services' && args[2] === 'describe') return serving;
      if (args[1] === 'services' && args[2] === 'update-traffic') { serving = args.find((a) => a.startsWith('--to-revisions='))?.split('=')[1] ?? 'pixelreel-00283-drw'; return ''; }
      if (args[1] === 'revisions') return 'pixelreel-00283-drw\t2026-12-18T08:51:49Z\npixelreel-00248-8bw\t2026-12-18T01:53:49Z\npixelreel-00167-gwj\t2026-12-18T01:24:00Z';
      throw new Error(`not expected: ${args.join(' ')}`);
    };
    return { run, calls, moved: () => calls.filter((c) => c.includes('update-traffic')) };
  };

  it('knows a revision too old by its number: one built before pull 678 deletes every typed question\'s kept reel', () => {
    assert.equal(numberOf('pixelreel-00248-8bw'), 248);
    assert.equal(numberOf('pixelreel-latest'), null);
    assert.match(tooOld('pixelreel-00167-gwj'), /before pull 678.*deletes every typed question's kept reel/);
    assert.match(tooOld('pixelreel-00019-g9r'), /pull 678/);
    for (const old of ['pixelreel-00168-lq8', 'pixelreel-00247-c7v']) assert.match(tooOld(old), /before pull 1145.*what was typed/, 'nor one that tells a reel\'s words to whoever has its link');
    assert.equal(tooOld('pixelreel-00248-8bw'), null, 'the first built after it');
    assert.equal(tooOld('pixelreel-00283-drw'), null);
  });

  it('refuses to send traffic to a revision too old, unless forced', () => {
    const cloud = gcloud(), said = [];
    assert.equal(rollback(['pixelreel-00167-gwj'], { run: cloud.run, out: (line) => said.push(line) }), 1);
    assert.deepEqual(cloud.moved(), [], 'the traffic stays where it was');
    assert.match(said[0], /^Not sending traffic to pixelreel-00167-gwj: it was built before pull 678/);
    assert.match(said[1], /--force sends it there all the same: the store keeps what it deletes for 7 days/);
    assert.equal(rollback(['pixelreel-00167-gwj', '--force'], { run: cloud.run, out: (line) => said.push(line) }), 0);
    assert.deepEqual(cloud.moved(), ['run services update-traffic pixelreel --to-revisions=pixelreel-00167-gwj=100 --region=europe-west1 --quiet']);
  });

  it('sends traffic to a revision new enough, and back to the newest once it is put right', () => {
    const cloud = gcloud(), said = [];
    assert.equal(rollback(['pixelreel-00248-8bw'], { run: cloud.run, out: (line) => said.push(line) }), 0);
    assert.deepEqual(said, ['Live traffic is on pixelreel-00248-8bw.', 'A deploy now gets no traffic until it is sent there: once main is put right, npm run deploy, then npm run rollback -- --latest.']);
    assert.equal(rollback(['--latest'], { run: cloud.run, out: (line) => said.push(line) }), 0);
    assert.equal(cloud.moved()[1], 'run services update-traffic pixelreel --to-latest --region=europe-west1 --quiet');
  });

  it('lists the latest revisions, marking the one serving and those too old', () => {
    const cloud = gcloud(), said = [];
    assert.equal(rollback([], { run: cloud.run, out: (line) => said.push(line) }), 0);
    assert.equal(said[0], 'pixelreel-00283-drw  2026-12-18T08:51:49Z  serving now');
    assert.equal(said[1], 'pixelreel-00248-8bw  2026-12-18T01:53:49Z');
    assert.match(said[2], /^pixelreel-00167-gwj {2}2026-12-18T01:24:00Z {2}TOO OLD: it was built before pull 678/);
    assert.deepEqual(cloud.moved(), []);
  });

  it('refuses what is not a revision\'s name, and moves nothing', () => {
    const cloud = gcloud(), said = [];
    assert.equal(rollback(['00167'], { run: cloud.run, out: (line) => said.push(line) }), 2);
    assert.equal(rollback(['pixelreel-00248-8bw', '--latest'], { run: cloud.run, out: (line) => said.push(line) }), 2);
    assert.deepEqual(cloud.moved(), []);
  });
});
