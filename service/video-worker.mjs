// Draws one reel's MP4 in a program of its own, for the service (videoWith in reels.mjs): told what to draw ({ dir, out }, and
// renderVideo's options), it says how much is drawn ({ part }, 0 to 1), then { done } or { error }. It, and the ffmpeg it starts, give way
// to everything else on the machine: a reel somebody is waiting to watch, and the pages, come before a file of one that plays already.
import { setPriority } from 'node:os';
import { renderVideo } from '../scripts/video.mjs';

try { setPriority(10); } catch { /* a host that does not let it: it draws as it is */ }
process.on('disconnect', () => process.exit(1));   // the service has gone: nobody is left to draw for
process.on('message', async ({ dir, out, ...how }) => {
  try {
    await renderVideo(dir, out, { ...how, progress: (part) => process.send({ part }) });
    process.send({ done: true });
  } catch (err) {
    process.send({ error: String(err.stack ?? err) });
  }
});
