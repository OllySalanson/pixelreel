// A promise nobody caught is said in the log, and the service goes on (service/net-under.mjs)
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { it } from 'node:test';

const run = (code) => new Promise((ok) => {
  execFile(process.execPath, ['--input-type=module', '-e', code], { cwd: new URL('..', import.meta.url).pathname, timeout: 20_000 }, (err, stdout) => ok({ ended: err?.code ?? 0, stdout }));
});
const LOST = "Promise.reject(new Error('the store did not answer')); setTimeout(() => console.log('still here'), 50);";

it('a promise nobody caught is said in the log, and the service goes on', async () => {
  assert.equal((await run(LOST)).ended, 1, 'without it the program ends');
  const { ended, stdout } = await run(`import { netUnder } from './service/net-under.mjs'; netUnder(process, (line) => console.log(line)); ${LOST}`);
  assert.equal(ended, 0);
  assert.match(stdout, /^NOBODY CAUGHT: Error: the store did not answer\n[\s\S]*still here\n$/);
  assert.match(readFileSync(new URL('../service/main.mjs', import.meta.url), 'utf8'), /^netUnder\(process, log\);$/m, 'and the service has it');
});
