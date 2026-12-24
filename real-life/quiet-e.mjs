// Stopping one of the site's own questions while it is made, and asking something sad instead. Nothing is kept ready here, so there is something to stop.
process.env.QUIET_READY = '0';
const { run } = await import('./quiet-kit.mjs'); await run('stopped-and-changed', 'ours-small-letters');
