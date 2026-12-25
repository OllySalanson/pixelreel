// A reel's own page (site/pages/reel.html) names this before main.js, which starts what is handed over here among the rest, in its place. Every page used to load
// watch.js, and fourteen files that only it uses, to find that it was not a reel's: a quarter of a second of a slow phone (25 Dec 2026).
import { startWatching } from './watch.js';

globalThis.pixelreelWatching = startWatching;
