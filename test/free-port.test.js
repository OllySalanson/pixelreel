import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { describe, it } from 'node:test';
import { promisify } from 'node:util';
import { freePort } from './free-port.js';

describe('a port for a service a test starts', () => {
  it('is given to one test alone, before the service has begun to use it too', async () => {
    const some = async () => JSON.parse((await promisify(execFile)(process.execPath, ['--input-type=module', '-e',
      "import { freePort } from './test/free-port.js'; console.log(JSON.stringify(await Promise.all(Array.from({ length: 200 }, freePort)))); setTimeout(() => {}, 1500);"], { cwd: new URL('..', import.meta.url) })).stdout);
    // tests beside each other, each a program of its own that has its ports for as long as it runs
    const given = (await Promise.all([Promise.all(Array.from({ length: 200 }, freePort)), some(), some()])).flat();
    assert.equal(given.length, 600);
    assert.equal(new Set(given).size, 600, 'no two the same');
    assert.ok(given.every((port) => port >= 20_000 && port < 26_000), 'and none the system gives out by itself');
  });
});
