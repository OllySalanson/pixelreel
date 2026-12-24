// A port for a service a test starts in a program of its own, which must be told the number before it listens. Not one the system
// gives out by itself (from 32768 up on Linux): between a test letting go of one of those and its service taking it, any of the tests
// running beside it could be given it, and the service then stopped as it started (24 Dec 2026, on GitHub). Nor one another test has been
// given and has not begun to use, which met by chance as well: each port has another that stands for it, and whoever is given the one
// listens at the other until its program ends, however it ends.
import { createServer } from 'node:net';

const FIRST = 20_000, ROOM = 6_000;
/** Listens at `port` and gives the server, or null where somebody does already. */
const listen = (port) => new Promise((ok) => { const server = createServer().once('error', () => ok(null)).listen(port, '127.0.0.1', () => ok(server)); });
const close = (server) => new Promise((ok) => { server.close(ok); });

export async function freePort() {
  for (;;) {
    const port = FIRST + Math.floor(Math.random() * ROOM), claim = await listen(port + ROOM);
    if (!claim) continue;
    claim.unref();   // held for as long as this program runs, and never what keeps it running
    const probe = await listen(port);
    if (probe) { await close(probe); return port; }
    await close(claim);
  }
}
