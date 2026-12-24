// The site has one address. Somebody who typed www. before it was shown the front page, and nothing on it worked: every press of Make it, and every
// sign-in, was refused with "Ask from the Pixel Reel website." (24 Dec 2026). Here a real service is asked under each name it answers to.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { request } from 'node:http';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { runInNewContext } from 'node:vm';
import { MemoryDb } from '../service/db.mjs';
import { Door, doorSettings } from '../service/door.mjs';
import { Reels } from '../service/reels.mjs';
import { createRobotCheck } from '../service/robot.mjs';
import { createService, properHome } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';

const BASE = 'https://reels.example';
const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-www-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

describe('the site asked for under another name', () => {
  const db = new MemoryDb(), reels = new Reels({ store: new DiskStore(join(tmp, 'store')), record: async () => {}, video: async () => {} });
  const settings = doorSettings({ PIXELREEL_DOOR: '1', PIXELREEL_TURNSTILE_SITEKEY: 'k', PIXELREEL_TURNSTILE_SECRET: 's', PIXELREEL_DOOR_SECRET: 'a door secret of more than thirty-two letters', PIXELREEL_DOOR_DB: 'memory' });
  const robot = createRobotCheck({ secret: 's', hostname: 'reels.example', fetch: async () => Response.json({ success: false }) });
  const door = new Door({ settings, db, reels, baseUrl: BASE, mail: async () => ({ id: 'm' }), robot, log: () => {} });
  const server = createService({ reels, baseUrl: BASE, writer: async () => ({}), door, listed: true, log: () => {} });
  let port;
  before(() => new Promise((ok) => { server.listen(0, '127.0.0.1', () => { ({ port } = server.address()); ok(); }); }));
  after(() => { server.close(); server.closeAllConnections(); });

  /** What is answered to `path` asked for at `host`: { status, headers, body }. */
  const ask = (host, path, { method = 'GET', headers = {}, body = null } = {}) => new Promise((done, failed) => {
    const req = request({ host: '127.0.0.1', port, method, path, headers: { host, ...headers } }, async (res) => {
      const got = [];
      for await (const chunk of res) got.push(chunk);
      done({ status: res.statusCode, headers: res.headers, body: String(Buffer.concat(got)) });
    });
    req.on('error', failed);
    req.end(body);
  });

  it('goes for good to the same page at its own, with all that came after it', async () => {
    const id = 'a'.repeat(22);
    for (const path of ['/', '/plans?from=paper&for=a%20friend', `/r/${id}?s=2`, '/account/google?back=%2F%23make', '/account/google/back?code=x&state=y', '/make?q=why+is+the+sky+blue', '/nowhere', '//elsewhere.example/a', '//']) {
      const { status, headers, body } = await ask('www.reels.example', path);
      assert.deepEqual([status, headers.location, body], [301, `${BASE}${path}`, ''], path);
      assert.match(headers['strict-transport-security'], /max-age/);
    }
    assert.equal((await ask('www.reels.example', '/', { headers: { 'sec-fetch-mode': 'navigate' } })).status, 301, 'as a browser opens it');
    assert.equal((await ask('www.reels.example', '/', { method: 'HEAD' })).status, 301);
  });

  it('does so for www. however it is typed, and for a full stop after either name', async () => {
    for (const host of ['WWW.Reels.Example', 'www.reels.example:443', 'www.reels.example.', 'reels.example.', 'reels.example.:443']) {
      const { status, headers } = await ask(host, '/plans');
      assert.deepEqual([status, headers.location], [301, `${BASE}/plans`], host);
    }
  });

  it('never goes round in a circle, or anywhere but the site\'s own address', async () => {
    const sent = await ask('www.reels.example', '/');
    for (const host of [new URL(sent.headers.location).host, 'reels.example:443', 'REELS.example']) {
      const { status, headers } = await ask(host, '/');
      assert.deepEqual([status, headers.location], [200, undefined], host);
    }
    // a whole address where a path belongs, as a proxy is asked: never sent on to it
    const said = await new Promise((done) => {
      let got = '';
      const line = connect(port, '127.0.0.1', () => line.write('GET http://evil.example/a HTTP/1.1\r\nhost: www.reels.example\r\nconnection: close\r\n\r\n'));
      line.on('data', (chunk) => { got += chunk; });
      line.on('close', () => done(got));
    });
    assert.match(said, /^HTTP\/1\.1 301 [\s\S]*\r\nlocation: https:\/\/reels\.example\/\r\n/i);
  });

  it('leaves every other name the service answers to as it was', async () => {
    for (const host of ['reels-1234.europe-west1.run.app', 'kept---reels-1234.a.run.app', `127.0.0.1:${port}`, 'localhost', 'www.other.example', 'my-www.reels.example', 'www.www.reels.example', 'reels.example.other.example']) {
      assert.equal((await ask(host, '/')).status, 200, host);
    }
  });

  it('answers what is not somebody opening a page under any name, as it did', async () => {
    const www = 'www.reels.example', posted = { 'content-type': 'application/json', origin: 'https://www.reels.example' };
    assert.deepEqual([(await ask(www, '/health')).status, (await ask(www, '/health')).body], [200, 'ok']);
    assert.equal((await ask(www, '/version')).status, 200);
    // the connector, asked as a Claude app asks it
    const hello = { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } } }) };
    const connected = await ask(www, '/mcp', hello);
    assert.equal(connected.status, 200);
    assert.match(connected.body, /serverInfo/);
    assert.equal((await ask(www, '/mcp')).status, (await ask('reels.example', '/mcp')).status);
    assert.equal((await ask(www, '/.well-known/oauth-protected-resource')).status, (await ask('reels.example', '/.well-known/oauth-protected-resource')).status);
    // nothing that is sent is ever sent on: a browser would drop what it holds
    for (const path of ['/', '/try', '/account/email', '/account/stripe', '/share']) {
      const there = await ask(www, path, { method: 'POST', headers: posted, body: '{}' }), here = await ask('reels.example', path, { method: 'POST', headers: posted, body: '{}' });
      assert.deepEqual([there.status, there.headers.location, there.body.slice(0, 60)], [here.status, here.headers.location, here.body.slice(0, 60)], path);
      assert.notEqual(there.status, 301);
    }
    // a page that was open there already, and the pictures and scripts of one
    for (const [path, mode] of [['/account', 'cors'], ['/sw.js', 'same-origin'], ['/sw.js', null], ['/site/js/main.js', null], ['/try?ready', null], ['/robots.txt', null]]) {
      const { status } = await ask(www, path, { headers: mode ? { 'sec-fetch-mode': mode } : {} });
      assert.equal(status, 200, path);
    }
  });

  it('is left by the page itself where its name has a full stop, which the host takes off before the service hears it', () => {
    const went = (address) => {
      const { protocol, hostname, port, pathname, search, hash } = new URL(address), gone = [];
      const page = { document: { documentElement: { dataset: { code: 'v' } } }, location: { protocol, hostname, port, pathname, search, hash, replace: (to) => gone.push(to), reload() {} } };
      try { runInNewContext(readFileSync(new URL('../site/js/boot.js', import.meta.url), 'utf8'), page); } catch { /* the rest of it wants more of a page than this */ }
      return gone;
    };
    assert.deepEqual(went('https://reels.example./plans?from=paper#till'), ['https://reels.example/plans?from=paper#till']);
    assert.deepEqual(went('http://localhost.:8790/'), ['http://localhost:8790/']);
    for (const right of ['https://reels.example/plans?from=paper', 'https://reels-1234.europe-west1.run.app/', 'http://localhost:8790/']) assert.deepEqual(went(right), [], right);
  });

  it('is measured from whatever address the service is given', () => {
    const at = (baseUrl, host, url = '/a?b') => properHome({ method: 'GET', url, headers: { host } }, baseUrl);
    assert.equal(at('https://www.example.org', 'www.example.org'), null);
    assert.equal(at('https://www.example.org/', 'www.example.org.'), 'https://www.example.org/a?b');
    assert.equal(at('http://localhost:8790', 'localhost:8790'), null);
    assert.equal(at('http://localhost:8790', '127.0.0.1:8790'), null);
    assert.equal(at('https://reels.example', undefined), null, 'one that names nobody');
  });
});
