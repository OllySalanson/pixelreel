// A copy of the service in a process of its own, for test/keep-awake.test.js, which stops the process whenever no request is
// open, as the host does where it is paid for only while one is. Its writer, voice and video are stand-ins that take a while
// (WRITES, READS and FILMS, in ms), as is what sends its emails, once a note has been left for QUIET ms; WRITES=never is a writer that hangs. All else is the service's own, put together as main.mjs does.
import { writeFile } from 'node:fs/promises';
import { setTimeout as after } from 'node:timers/promises';
import { Handover } from '../service/handover.mjs';
import { KeepAwake } from '../service/keep-awake.mjs';
import { RateLimit } from '../service/limits.mjs';
import { Reels } from '../service/reels.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';
import { Tally } from '../service/tally.mjs';
import { fakePicture, fakeRecord } from './ready-fakes.js';

const env = process.env, ms = (name) => Number(env[name]) || 0;
if (!env.COPY_PORT) process.exit(0);   // run by a bare `node --test`, as every file here is
const log = (line) => console.log(line);
const scene = (title, say) => ({ title, caption: say, say, picture: { type: 'big', text: title.toUpperCase() } });
const tea = { format: 'pixelreel/1', title: 'Tea', scenes: [scene('Kettle', 'Boil the kettle.'), scene('Pour', 'Pour it over the tea.')] };

const keepAwake = new KeepAwake({ url: env.COPY_URL, on: env.KEEP === '1', log, linger: 200, ...(env.MOST ? { most: ms('MOST') } : {}), ...(env.RENEW ? { renew: ms('RENEW'), longest: ms('LONGEST') || ms('RENEW') * 2 } : {}) }), { during } = keepAwake;
const store = keepAwake.over('something being kept', new DiskStore(env.COPY_STORE));
const tally = new Tally({ store, during, log, writeMs: 500 });
await tally.load();
const reels = new Reels({
  store, during, log, picture: fakePicture,
  record: async (dir, ...told) => { log('reads'); await after(ms('READS')); await fakeRecord(dir, ...told); },
  video: async (_dir, out) => { log('films'); await after(ms('FILMS')); await writeFile(out, 'an mp4'); }
});
const writer = async () => {
  log('writes');
  if (env.WRITES === 'never') await new Promise(() => { setInterval(() => {}, 1000); });
  await after(ms('WRITES'));
  return tea;
};
const limits = { tries: new RateLimit({ perHour: 50, perDay: 1000, tally, name: 'tries' }) };
const server = createService({ reels, baseUrl: env.COPY_URL, log, limits, writer, keepAwake: keepAwake.on ? keepAwake : null, bottle: { key: 'link-secret', reader: 'reader-secret', notify: 'owner@example.org', mail: async (email) => { log(`emails: ${email.subject}`); return { id: 'm' }; }, quiet: ms('QUIET'), every: 200 }, handover: new Handover({ secret: 'the store\'s', url: env.COPY_URL }) });
during('the voice loading', after(ms('LOADS')).then(() => log('the voice is loaded')));
server.listen(Number(env.COPY_PORT), '127.0.0.1', () => { log('answering'); keepAwake.start(); });
during('what the copy before left', reels.wake(ms('WAKES'))).then((again) => log(`left: ${JSON.stringify(again)}`));
const stop = (most) => {
  log('stopping');
  if (!most) keepAwake.stop();
  server.close();
  const jobs = reels.stop();
  const handed = server.finish(ms('STOP_WRITING'), 1000), done = handed.then(() => jobs).then(() => tally.stop());
  (most ? Promise.race([done, after(most)]).then(() => keepAwake.answered(most)) : done).then(() => { log('gone'); process.exit(0); });
  return handed;
};
process.on('SIGTERM', () => stop());
keepAwake.replaced = () => stop(ms('STOP') || 2000);
