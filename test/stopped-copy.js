// A copy of the service in a process of its own, for test/keep-awake.test.js, which stops the process whenever no request is
// open, as the host does where it is paid for only while one is. Its writer, voice and video are stand-ins that take a while
// (WRITES, READS and FILMS, in ms), as is what sends its emails, once a note has been left for QUIET ms; WRITES=never is a writer that hangs, and BUSY how long its one thread then does nothing else. All else is the service's own, put together as main.mjs does.
import { writeFile } from 'node:fs/promises';
import { setTimeout as after } from 'node:timers/promises';
import { Handover } from '../service/handover.mjs';
import { KeepAwake } from '../service/keep-awake.mjs';
import { leaving } from '../service/leaving.mjs';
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

// every one of its times is made shorter by as much: with only some of them so, one ask lost on the way left the next 200 ms to spare, where the service has 11 s, and a busy computer missed it (24 Dec 2026)
const keepAwake = new KeepAwake({ url: env.COPY_URL, on: env.KEEP === '1', log, linger: 200, ...(env.MOST ? { most: ms('MOST') } : {}), ...(env.RENEW ? { renew: ms('RENEW'), longest: ms('LONGEST') || ms('RENEW') * 2, again: ms('RENEW') / 5 } : {}) }), { during } = keepAwake;
const shelf = new DiskStore(env.COPY_STORE), store = keepAwake.over('something being kept', shelf);
const tally = new Tally({ store: shelf, during, alone: () => keepAwake.alone, log, writeMs: 500 });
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
  for (const by = Date.now() + ms('BUSY'); Date.now() < by;);   // at work without a pause, as on a long text
  return tea;
};
const limits = { tries: new RateLimit({ perHour: 50, perDay: 1000, tally, name: 'tries' }), reels: new RateLimit({ perHour: 50, perDay: 1000 }), videos: new RateLimit({ perHour: 50, perDay: 1000 }) };
const handover = new Handover({ secret: 'the store\'s', url: env.COPY_URL });
const server = createService({ reels, baseUrl: env.COPY_URL, log, limits, writer, keepAwake, bottle: { key: 'link-secret', reader: 'reader-secret', notify: 'owner@example.org', mail: async (email) => { log(`emails: ${email.subject}`); return { id: 'm' }; }, quiet: ms('QUIET'), every: 200 }, handover });
during('the voice loading', after(ms('LOADS')).then(() => log('the voice is loaded')));
server.listen(Number(env.COPY_PORT), '127.0.0.1', () => { log('answering'); keepAwake.start(); });
during('what the copy before left', reels.wake(ms('WAKES'))).then((again) => log(`left: ${JSON.stringify(again)}`));
const { stop, replaced, restored } = leaving({ reels, server, keepAwake, handover, tally, log, exit: () => { log('gone'); process.exit(0); }, writing: ms('STOP_WRITING'), handing: ms('HANDS') || 4500, most: ms('STOP') || 2000 });
process.on('SIGTERM', () => stop());
Object.assign(keepAwake, { replaced, restored });
