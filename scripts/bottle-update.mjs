#!/usr/bin/env node
// Remakes Pixel Reel's copy of Message in a Bottle from its own repository
// (github.com/OllySalanson/message-in-a-bottle, private): npm run bottle-update [-- <ref>]
// clones it, takes its newest released version (or the tag, branch or commit named), runs its
// checks there, packs it with npm pack into vendor/, and points package.json at the new copy.
// The copy is committed, so the image builds without reaching a private repository
// (docs/deploy.md, "Message in a Bottle").
//
// A version is released when a commit on main raises the version in its package.json, so the
// newest is read from main, never from tags: tags stopped at v0.7.2 while main went on to 0.8.10,
// and a script that read only tags kept Pixel Reel on 0.7.1 without a word (18 Dec 2026). The
// bottle's own `bottles update-all` names the tag (`-- v<version>`), which is taken as named. It takes the commit that made the version, not later commits that are not in one yet,
// says when tags or main have moved past it, and refuses to put back an older version than the
// copy here unless that version is named.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = 'https://github.com/OllySalanson/message-in-a-bottle.git';
const NAME = 'message-in-a-bottle';
const VENDOR = join(ROOT, 'vendor');

/** A version's numbers, [major, minor, patch], from "0.8.10" or "v0.8.10"; null for anything else. */
export const versionOf = (said) => {
  const found = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(said ?? '').trim());
  return found ? found.slice(1).map(Number) : null;
};

/** Below 0 when version a is older than b, above when newer, 0 when the same. */
export const compareVersions = (a, b) => {
  const [x, y] = [versionOf(a), versionOf(b)];
  return x.reduce((d, n, i) => d || n - y[i], 0);
};

/**
 * The commit that released the newest version, from `history`: main's commits that changed its
 * package.json, newest first, each { commit, version }. That is the oldest of the newest run with
 * main's own version: later commits in that run changed something else in package.json.
 */
export function newestRelease(history) {
  if (!history.length || !versionOf(history[0].version)) throw new Error('main has no package.json with a version');
  let release = history[0];
  for (const step of history.slice(1)) {
    if (step.version !== release.version) break;
    release = step;
  }
  return release;
}

/** The newest v<major>.<minor>.<patch> of `tags`, or null if there is none. */
export const newestTag = (tags) => tags.filter((t) => /^v\d+\.\d+\.\d+$/.test(t)).sort(compareVersions).at(-1) ?? null;

/** The version of the copy in vendor/ that `pkg` (Pixel Reel's package.json) points at, or null. */
export const vendoredVersion = (pkg) => /-(\d+\.\d+\.\d+)\.tgz$/.exec(pkg.dependencies?.[NAME] ?? '')?.[1] ?? null;

/**
 * What to take, from what the clone says: `named` (a ref given, or null for the newest release),
 * `history` (newestRelease's), `tags`, `ahead` (how many commits main has after the release),
 * `here` (the version in vendor/ now), and for a named ref its `commit` and `version`. Gives
 * { commit, version, notes } or throws to refuse.
 */
export function choose({ named = null, history, tags, ahead = 0, here = null, commit = null, version = null }) {
  const notes = [];
  if (named) {
    if (!versionOf(version)) throw new Error(`${named} has no package.json with a version`);
    if (here && compareVersions(version, here) < 0) notes.push(`${named} is ${version}, older than the ${here} here: taken, as it was named`);
    return { commit, version, notes };
  }
  const release = newestRelease(history);
  if (ahead > 0) notes.push(`main has ${ahead} commit${ahead === 1 ? '' : 's'} after ${release.version}, not in a version yet: they come with its next one, or name main to take them now`);
  const tag = newestTag(tags);
  if (tag && compareVersions(tag, release.version) > 0) throw new Error(`the newest tag, ${tag}, is newer than main's ${release.version}: name the one to take (npm run bottle-update -- <tag or commit>)`);
  if (tag && compareVersions(tag, release.version) < 0) notes.push(`its newest tag, ${tag}, is older than main's ${release.version}: versions are read from main, not tags`);
  if (here && compareVersions(release.version, here) < 0) throw new Error(`main's ${release.version} is older than the ${here} here: name it to go back (npm run bottle-update -- ${release.commit.slice(0, 7)})`);
  return { commit: release.commit, version: release.version, notes };
}

const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();

function main(argv) {
  const named = argv.find((arg) => !arg.startsWith('-')) ?? null;
  const file = join(ROOT, 'package.json'), pkg = JSON.parse(readFileSync(file, 'utf8'));
  const work = mkdtempSync(join(tmpdir(), 'bottle-update-'));
  try {
    run('git', ['clone', '--quiet', REPO, work]);
    const git = (...args) => run('git', args, work);
    const versionAt = (commit) => { try { return JSON.parse(git('show', `${commit}:package.json`)).version ?? null; } catch { return null; } };
    let found;
    if (named) {
      const commit = [named, `origin/${named}`].map((ref) => { try { return git('rev-parse', '--verify', '--quiet', `${ref}^{commit}`); } catch { return null; } }).find(Boolean);
      if (!commit) throw new Error(`${REPO} has no tag, branch or commit ${named}`);
      found = choose({ named, history: [], tags: [], here: vendoredVersion(pkg), commit, version: versionAt(commit) });
    } else {
      const history = git('rev-list', '--first-parent', 'origin/main', '--', 'package.json').split('\n').filter(Boolean).map((commit) => ({ commit, version: versionAt(commit) }));
      const release = newestRelease(history);
      found = choose({ history, tags: git('tag', '--list').split('\n').filter(Boolean), ahead: Number(git('rev-list', '--count', `${release.commit}..origin/main`)), here: vendoredVersion(pkg) });
    }
    for (const note of found.notes) console.log(`Note: ${note}.`);
    git('-c', 'advice.detachedHead=false', 'checkout', '--quiet', found.commit);
    run('npm', ['ci', '--no-audit', '--no-fund'], work);
    try { run('npm', ['run', 'check'], work); } catch (err) {
      // its checks write to stdout, which is kept: show the end of it, where they say what failed
      const said = String(err.stdout ?? '').trim().split('\n').slice(-25).join('\n');
      throw new Error(`its own checks (npm run check) failed at ${found.version}, so nothing here changed${said ? `:\n${said}` : ''}`, { cause: err });
    }
    for (const old of readdirSync(VENDOR).filter((f) => f.startsWith(`${NAME}-`) && f.endsWith('.tgz'))) rmSync(join(VENDOR, old));
    const packed = JSON.parse(run('npm', ['pack', '--json', '--pack-destination', VENDOR], work))[0].filename;
    pkg.dependencies[NAME] = `file:vendor/${packed}`;
    writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`);
    run('npm', ['install', '--no-audit', '--no-fund'], ROOT);
    console.log(`Message in a Bottle is ${found.version} (${found.commit.slice(0, 7)}${named ? `, ${named}` : ', the newest on main'}), in vendor/${packed}`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    console.error(`bottle-update: ${err.message}`);
    process.exitCode = 1;
  }
}
