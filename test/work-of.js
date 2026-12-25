// How much work a piece of plain code is, for the tests that hold one to so many milliseconds: every visitor waits while it runs.
/**
 * What `run` takes, in ms of the processor's time and not the clock's: on a computer with sixty other things to do the clock counts those as well, and turned
 * tests red with nothing wrong (24 Dec 2026). Not for anything that waits, as waiting is no work.
 */
export function workOf(run) {
  const from = process.cpuUsage();
  run();
  const { user, system } = process.cpuUsage(from);
  return (user + system) / 1000;
}
