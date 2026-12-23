// The first five jobs, each watched to its end on a phone.
import { readFile } from 'node:fs/promises';
import { up } from './ten-up.mjs';
import { askAll } from './vs.mjs';
const { down } = await up(), jobs = JSON.parse(await readFile(new URL('./ten/asks.json', import.meta.url), 'utf8'));
await askAll(jobs.slice(0, 5).map((j) => [j.name, j.notes[0]])); down();
