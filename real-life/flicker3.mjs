// The same as flicker.mjs, at finer moments of the first half second.
process.env.FINE = '1';
await import('./flicker.mjs');
