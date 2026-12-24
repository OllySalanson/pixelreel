// How a copy of the service goes, once a release has another take its place.
//
// The host tells it to stop (SIGTERM), and gives it ten seconds. Where its processor stops between requests (keep-awake.mjs), it finds out
// for itself first, as its own request reaches the other: then it hands on what it has in hand, and stays. It answers until it is told to
// stop, as the host may still send somebody to it. As it was, it went, and on 24 December 2026 the host started another copy of the
// same release for whoever came next: a reel begun in that one was not finished. What is begun here from then on is handed on too, before whoever began it has their answer.
import { setTimeout as wait } from 'node:timers/promises';
import { REPLACED_MS } from './keep-awake.mjs';

/** The longest a copy that is going waits for the reels being written, and then for the other to take those that are not, in ms: both inside the host's ten seconds. */
const STOP_WRITING_MS = 4_000;
const HAND_OVER_MS = 4_500;

/**
 * { stop, replaced, restored } for the parts of a service, put together: `stop()` as the host tells it to, which ends with `exit()`; and for keep-awake.mjs,
 * `replaced()`, as it finds that another has its place, and after whatever is begun here later, which resolves once that is handed on; and
 * `restored()`, as the traffic is sent back to it.
 */
export function leaving({ reels, server, keepAwake, handover = null, tally, log = () => {}, exit, writing = STOP_WRITING_MS, handing = HAND_OVER_MS, most = REPLACED_MS }) {
  let known = false, stopping = false;
  /** Has the copy that takes over record, or film, reel `id`, whose words are kept. Where none takes it, its mark is there for the next copy to start. */
  const passOn = async (id) => {
    const taken = await handover?.give({ id, left: true }, Date.now() + handing);
    log(taken ? `replaced: ${id} left to the copy that takes over` : `replaced: ${id} is left for the next copy that starts, as none took it`);
  };
  const written = async (ms) => {
    const cut = await server.finish(ms, handing);
    if (cut) log(`stopping: ${cut} reel${cut === 1 ? '' : 's'} still being written failed, and ${cut === 1 ? 'its visitor was' : 'their visitors were'} told to make it again`);
  };
  const replaced = async () => {
    if (stopping) return;
    const first = !known;
    known = true;
    if (first) log('replaced: handing on what is in hand, and staying until the host says stop');
    const jobs = reels.stop(passOn);
    // it has its processor while one of its own requests is open still, and may finish what it is reading aloud; without one it leaves that at once
    if (!keepAwake.open.size) await reels.letGo();
    else if (first) keepAwake.during('what it has in hand as it is replaced', Promise.race([jobs, wait(most)]).then(() => { if (known) return reels.letGo(); }));
    await written(first && keepAwake.open.size ? writing : 0);
    await Promise.all([reels.passed(), tally.flush()]);
  };
  const restored = () => {
    if (stopping || !known) return;
    known = false;
    log('replaced no longer: the traffic is sent here again');
    server.goOn();
    reels.goOn();
  };
  const stop = async () => {
    if (stopping) return;
    stopping = true;
    log('stopping: finishing the job in hand first');
    keepAwake.stop();
    server.close();
    // no job is started, and the reels being written are waited for a moment, then handed to the copy that takes over, which writes them
    // from the start. Only where none takes one is whoever waits on it told to make it again (server.finish), not left watching "Writing it"
    const jobs = known ? reels.letGo() : reels.stop();
    await written(known ? 0 : writing);
    await jobs;
    await reels.passed();
    await tally.stop();
    exit();
  };
  return { stop, replaced, restored };
}
