// The front page in strong contrast with the mend in; and its test, with and without it.
// sheet: 640 wide, 9 of them, /./
import { execSync } from 'node:child_process'; const sh = (c) => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 100000 }); } catch (e) { return `${e.stdout ?? ''}${e.stderr ?? ''}`; } };
console.log(`[front] the mend goes in: ${sh('git apply real-life/f81.patch && git status --short | grep -v real-life').trim()}`);
const t = () => sh("node --test --test-name-pattern='high contrast|its box|placeholder|box' test/site.test.js 2>&1 | grep -E '^# (pass|fail)|^ *not ok' | head -8").replace(/\n/g, ' ');
console.log(`[front] tests with it: ${t()}`); sh('git stash list; cp site/css/site.css /tmp/mended.css; git show HEAD:site/css/site.css > site/css/site.css'); console.log(`[front] and without its rules: ${t()}`); sh('cp /tmp/mended.css site/css/site.css'); console.log(`[front] lint: ${sh('npx eslint test/site.test.js 2>&1 | tail -3').trim() || 'clean'}`);
await import('./contrast-front.mjs');
