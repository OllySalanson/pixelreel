// The same on a real Android, with my mend in.
// sheet: 420 wide, 14 of them, /(turned|back)/
import { execFileSync } from 'node:child_process'; console.log(`[pen] 0s the mend goes in: ${execFileSync('bash', ['-c', 'git apply real-life/f79.patch && git status --short | grep -v real-life']).toString().trim()}`); globalThis.HOW = 'MENDED'; await import('./android-turn.mjs');
