// Stands the site up with the ten reels in it, and says where.
import { spawn } from 'node:child_process';
export async function up(port = 8795) {
  const child = spawn('node', ['visits/stand-ten.mjs', String(port)], { stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((go, no) => { child.stdout.on('data', (d) => { if (/up on/.test(String(d))) go(); }); child.on('exit', (c) => no(new Error(`the site stopped, ${c}`))); });
  process.argv[2] = `http://localhost:${port}`;
  return { site: process.argv[2], out: process.argv[3], down: () => { child.removeAllListeners('exit'); child.kill(); } };
}
