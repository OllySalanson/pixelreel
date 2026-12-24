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

  it('writes the width of a screen as an older iPhone reads it, in every style of the site', () => {
    // (width < 40rem) came in Safari 16.4: an iPhone 7, which stops at 15, had none of a phone's styles where it was written so,
    // and "month" was cut in two beside each price (24 Dec 2026). (max-width: 39.99rem) says the same to every phone.
    const styles = [...textFiles(join(ROOT, 'site'))].filter((f) => f.endsWith('.css'));
    assert.ok(styles.length > 5, 'it finds them');
    const offenders = styles.flatMap((f) => (readFileSync(f, 'utf8').match(/@media[^{]*[<>][^{]*/g) ?? []).map((rule) => `${f.slice(ROOT.length)}: ${rule.trim()}`));
    assert.deepEqual(offenders, []);
  });

  it('asks nothing of a browser that an older iPhone cannot read, in any script a page loads', () => {
    // An iPhone 7 can never go past iOS 15, and Safari there cannot read a file with one of these in it at all, nor start whatever
    // asks for that file: one line in a panel left every page of the site dead, Play and Make it with it (23 Dec 2026).
    const TOO_NEW = [[/\(\?<[=!]/, 'a look-behind, (?<= or (?<!, which came in Safari 16.4'], [/\bstatic\s*\{/, 'a class\'s static block, from Safari 16.4'], [/\/[dgimsuy]*v[dgimsuy]*[.,;)]\s*$|\/[dgimsuy]*v[dgimsuy]*\.(?:test|exec)\(/m, 'a pattern\'s v flag, from Safari 17']];
    const loaded = ['site/js', 'src', 'extension'].flatMap((dir) => [...textFiles(join(ROOT, dir))].filter((f) => /[.](?:js|mjs|html)$/.test(f)));
    assert.ok(loaded.length > 60 && loaded.some((f) => f.endsWith('site/js/main.js')) && loaded.some((f) => f.endsWith('src/pictures.js')), 'it reads the site and the player');
    const offenders = loaded.flatMap((f) => { const words = readFileSync(f, 'utf8'); return TOO_NEW.filter(([sign]) => sign.test(words)).map(([, what]) => `${f.slice(ROOT.length)}: ${what}`); });
    assert.deepEqual(offenders, []);
  });

  it('calls nothing by name that an older iPhone never got, in any script of the site, but where it is made for one (older.js)', () => {
    // It can read these, so nothing looks wrong until somebody presses the key: Stop them, a bigger plan, and the reel somebody
    // signed in to make each did nothing on an iPhone 7 (24 Dec 2026). Asked for with ?.( it may be missing, and is let be.
    const LATER = [
      [/\bAbortSignal\.(?:timeout|any)\(/, 'within(), site/js/older.js'], [/\.requestSubmit\(/, 'submit(), site/js/older.js'],
      [/\.(?:toSorted|toReversed|toSpliced|showPicker|checkVisibility|showPopover|roundRect|createConicGradient)\(/, 'what it is made of'],
      [/\b(?:Array\.fromAsync|(?:Object|Map)\.groupBy|Promise\.(?:withResolvers|try)|URL\.(?:canParse|parse)|RegExp\.escape)\(/, 'what it is made of'],
      [/(?:\.(?:values|keys|entries)\(\)|\.matchAll\([^()]*\))\.(?:map|filter|some|every|find|reduce|forEach|flatMap|take|drop|toArray)\(/, 'a list, [...them], and then that']
    ];
    const loaded = ['site/js', 'src'].flatMap((dir) => [...textFiles(join(ROOT, dir))].filter((f) => /[.]m?js$/.test(f) && !/older[.]js$/.test(f)));
    const offenders = loaded.flatMap((f) => { const words = readFileSync(f, 'utf8'); return LATER.flatMap(([sign, use]) => (sign.test(words) ? [`${f.slice(ROOT.length)}: ${sign.exec(words)[0]} (use ${use})`] : [])); });
    assert.deepEqual(offenders, []);
  });
});
