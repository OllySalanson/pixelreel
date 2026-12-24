// Firefox 115, where Windows 7 stopped, and a Chrome from before :has() on a laptop: the same walk as old.mjs.
process.env.OLD_ONLY = 'firefox,chrome-102-laptop';
await import('./old.mjs');
