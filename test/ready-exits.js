// Run by test/ready.test.js as a process of its own: npm run ready -- make for one thing to
// try, into the folder named, with stand-ins for claude -p, the site and the voice but the
// command's own waits, so the test can see that it stops by itself once its reel is made.
import { reelMakers } from '../service/makers.mjs';
import { makerPrint } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';
import { main } from '../scripts/ready.mjs';
import { EIGHT, fakeClaude, fakeHome, fakePicture, fakeRecord, fakeVideo, TRY_MORE } from './ready-fakes.js';

const [dir] = process.argv.slice(2);
const never = () => ({});   // the site's own makers, for its print alone: never asked
const { writer, drawer, critic, swapper, matcher, picker, facts } = await reelMakers({ ...process.env, PIXELREEL_TRY: '1' }, { store: new DiskStore(dir), client: never });
const print = makerPrint(writer, { drawer, critic, swapper, matcher, picker, facts });
const fetch = async () => ({ ok: true, json: async () => ({ commit: 'abc1234', kept: { ready: 0, of: 8, print } }) });
process.exitCode = await main(['make', TRY_MORE[0], '--data', dir, '--site', 'https://site.example'], {
  fetch, home: fakeHome(dir), run: fakeClaude().run, voice: () => true, record: fakeRecord, video: fakeVideo, picture: fakePicture, every: 2, examples: EIGHT
});
