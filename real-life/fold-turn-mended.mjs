// The same, with my mend in: a film that plays stays before your eyes.
// sheet: 400 wide, 24 of them, /turned-on|half-the/
import { execFileSync } from 'node:child_process'; console.log(`[turn] the mend goes in: ${execFileSync('bash', ['-c', 'git apply real-life/f79.patch && git status --short | grep -v real-life']).toString().trim()}`); await import('./fold-turn.mjs');
