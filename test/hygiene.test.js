import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

const EM_DASH = String.fromCharCode(0x2014);
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TEXT = new Set(['.js', '.mjs', '.py', '.sh', '.html', '.css', '.json', '.md', '.yml', '.txt', '']);
const SKIP = new Set(['node_modules', 'models']);

function* textFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    // skip dependencies, tool folders such as .git and .venv (but not .github), and the lockfile
    if (SKIP.has(entry.name) || (entry.name.startsWith('.') && entry.name !== '.github') || entry.name === 'package-lock.json') continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* textFiles(path);
    else if (TEXT.has(extname(entry.name))) yield path;
  }
}

// the marks git leaves where two changes met: seven of one sign and a space, at the start of a line
const MARKS = ['<', '>'].map((sign) => `${sign.repeat(7)} `);

describe('house style', () => {
  it('holds no half-merged file: nothing git left for someone to finish', () => {
    // No other test notices these in a page of notes, and a rebase is easily carried on past them.
    const offenders = [...textFiles(ROOT)].filter((f) => readFileSync(f, 'utf8').split('\n').some((line) => MARKS.some((mark) => line.startsWith(mark))));
    assert.deepEqual(offenders.map((f) => f.slice(ROOT.length)), []);
  });

  it('names no login on a hosting account\'s server: the repository is public', () => {
    // a login at a host's shared machine (a numbered node or server, or a known host's own name) tells anybody where to aim password guesses
    // (scripts/bottles-safe.mjs reads NameHero's from the machine it runs on). An example address of a site is not one.
    const LOGIN = /\b[a-z0-9._-]+@(?:node|server|host|srv|vps|shared)[a-z0-9-]*\d[a-z0-9-]*\.(?:[a-z0-9-]+\.)*[a-z]{2,}\b|\b[a-z0-9._-]+@(?:[a-z0-9-]+\.)*(?:namehero|hostgator|bluehost|siteground|hostinger|a2hosting|dreamhost|webhostbox)\.(?:net|com)\b/i;
    const offenders = [...textFiles(ROOT)].filter((f) => LOGIN.test(readFileSync(f, 'utf8')));
    assert.deepEqual(offenders.map((f) => f.slice(ROOT.length)), []);
  });

  it('uses a plain dash, never an em dash', () => {
    const offenders = [...textFiles(ROOT)].filter((f) => readFileSync(f, 'utf8').includes(EM_DASH));
    assert.deepEqual(offenders.map((f) => f.slice(ROOT.length)), []);
  });
});
