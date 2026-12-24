// The newest main with both mends in: how soon a press shows something, and Ted's two fingers.
// sheet: 260 wide, 12 of them, /./
import { execSync, spawnSync } from 'node:child_process';
const sh = (c) => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 100000 }); } catch (e) { return `${e.stdout ?? ''}${e.stderr ?? ''}`; } };
const say = (w) => console.log(`[again] ${w}`);
const prof = (name) => { const r = spawnSync('node', ['real-life/press-profile.mjs', process.argv[2] ?? '', process.argv[3] ?? ''], { encoding: 'utf8', timeout: 200000 }); say(`${name}: ${r.stdout.split('\n').filter((l) => l.startsWith('[prof] ==') || l.includes('??')).map((l) => l.replace('[prof] ', '')).join(' ; ')}${r.stdout ? '' : r.stderr.slice(-300)}`); };
prof('main as it is'); prof('main as it is, again');
say(`both go in: ${sh('git apply real-life/f84.patch && git apply real-life/f85.patch && git status --short | grep -v real-life').trim().replace(/\n/g, ' ')}`);
prof('with both'); prof('with both, again');
process.env.PINCH_TAG = 'mended';
await import('./pinch.mjs');
