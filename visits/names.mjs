import { readFileSync } from 'node:fs';
// real questions of the site's own, as names for a shelf of two hundred reels
const src = readFileSync('service/site.mjs', 'utf8');
export const NAMES = [...new Set([...src.matchAll(/'([A-Z][^'\n]{12,60}\?)'/g)].map((m) => m[1]))];
