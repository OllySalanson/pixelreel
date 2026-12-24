// Leaves one of the service's two processors free of its own heavy work: the videos it draws, the voice that reads aloud here, and the ears.
//
// Where the host is paid for only while a request is open (keep-awake.mjs), it goes by how busy the processors are while one is, and with work in
// hand one always is. Over 90 per cent, it lets the copy have fewer visitors at once each second, and turns the rest away. On 24 December 2026, on a
// throwaway copy with two processors drawing a video every ten seconds, it turned away 18 of 100 who came, and half of them waited over seven
// seconds. With all of it kept to processor 0, it turned away none of 200, and half had their answer in a quarter of a second.
//
// One, and always one, is what it is kept to. Leaving out the last of those there are is no cure on that host: it gives two processors' worth of
// time (`--cpu 2`), but shows five or six to spread it over, so the work could still have had all of it (24 December 2026). How many are shown
// says nothing of how many are had. With more than two paid for, one would be too few.
//
// Linux only, with `taskset` (util-linux, which every Debian has). Anywhere else the work is done as it was.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

/**
 * What to put before a program and its arguments, so that it, and all it starts, keeps to the first of the processors there are to use:
 * nothing where there is only one, or no way to.
 */
export function oneFree({ status = () => readFileSync('/proc/self/status', 'utf8'), run = spawnSync } = {}) {
  try {
    const [, first, others] = /Cpus_allowed_list:\s*(\d+)(\S*)/.exec(status());   // as Linux writes them: "0-2,5" is 0, 1, 2 and 5
    if (!others) return [];
    const before = ['taskset', '-c', first];
    return run(before[0], [...before.slice(1), 'true']).status === 0 ? before : [];
  } catch {
    return [];
  }
}
