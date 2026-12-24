// runs a script and closes its browser when it ends, however it ends
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { shut } from './open.mjs';
const [, , script, ...args] = process.argv;
process.argv = [process.argv[0], resolve(script), ...args];
let code = 0;
try { const made = await import(pathToFileURL(resolve(script)).href); code = Number(made.exit ?? process.exitCode ?? 0); } catch (err) { console.error(err); code = 2; }
await Promise.race([shut(), new Promise((ok) => setTimeout(ok, 5000))]);
process.exit(code);
