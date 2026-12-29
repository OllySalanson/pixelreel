// Squeezes the site's scripts and styles into .squeezed, or the folder it is told, as the image is built (Dockerfile), so that the service sends them as they are from the first: see keptSqueezed.
import { keptSqueezed } from '../service/static.mjs';

console.log(`${keptSqueezed(process.argv[2])} scripts and styles squeezed`);
