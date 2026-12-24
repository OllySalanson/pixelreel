// Leaves one of the machine's processors free of the service's own heavy work: the videos it draws, the voice that reads aloud here, and the ears.
//
// Where the host is paid for only while a request is open (keep-awake.mjs), it goes by how busy the processors are while one is, and with work in
// hand one always is. Over 90 per cent, it lets the copy have fewer visitors at once each second, and turns the rest away. On 24 December 2026, on a
// throwaway copy with two processors drawing a video every ten seconds, it turned away 18 of 100 who came, and half of them waited over seven
// seconds. With the videos kept to one of the two, it turned away none of 200, and half had their answer in a quarter of a second.
//
// Linux only, with `taskset` (util-linux, which every Debian has). Anywhere else the work is done as it was.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

/** Each processor in `list`, as Linux writes them: "0-2,5" is 0, 1, 2 and 5. */
const eachOf = (list) => list.split(',').flatMap((some) => {
  const [from, to = from] = some.split('-').map(Number);
  return Array.from({ length: to - from + 1 }, (_, n) => from + n);
});

/**
 * What to put before a program and its arguments, so that it, and all it starts, keeps off the last of the processors there are to use:
 * nothing where there is only one, or no way to.
 */
export function oneFree({ status = () => readFileSync('/proc/self/status', 'utf8'), run = spawnSync } = {}) {
  try {
    const all = eachOf(/Cpus_allowed_list:\s*(\S+)/.exec(status())[1]);
    if (all.length < 2) return [];
    const before = ['taskset', '-c', all.slice(0, -1).join(',')];
    return run(before[0], [...before.slice(1), 'true']).status === 0 ? before : [];
  } catch {
    return [];
  }
}
