// A port for a service a test starts in a program of its own, which must be told the number before it listens. Not one the system
// gives out by itself (from 32768 up on Linux): between a test letting go of one of those and its service taking it, any of the tests
// running beside it could be given it, and the service then stopped as it started (24 Dec 2026, on GitHub).
import { createServer } from 'node:net';

const takes = (port) => new Promise((ok) => { const probe = createServer().once('error', () => ok(false)).listen(port, '127.0.0.1', () => probe.close(() => ok(true))); });

export async function freePort() {
  for (;;) {
    const port = 20_000 + Math.floor(Math.random() * 12_000);
    if (await takes(port)) return port;
  }
}
