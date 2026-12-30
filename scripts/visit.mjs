#!/usr/bin/env node
// Visits the site in real browsers on GitHub's machine instead of this one
// (.github/workflows/visit.yml), and puts the films and pictures in the folder asked for:
//
//   node scripts/visit.mjs <visit .mjs or .sh> <folder> [--stand] [--page=<address or file>] [--on=<branch>] [--at=<commit>] [--all]
//
// A visit is a script of your own, committed and pushed on a branch of your own; it never
// needs merging. It is given the address to visit and the folder to put things in, and has
// Playwright, with Chromium, Firefox and WebKit (which is Safari's), there to import:
//
//   import { chromium, devices } from 'playwright';
//   const [site, out] = process.argv.slice(2);
//   const browser = await chromium.launch();
//   const phone = await browser.newContext({ ...devices['Pixel 7'], locale: 'en-GB', timezoneId: 'Europe/London', recordVideo: { dir: out } });
//   await phone.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
//   const page = await phone.newPage();
//   await page.goto(site);
//   await page.screenshot({ path: `${out}/first-look.png` });
//   await browser.close();   // the film is written as its browser closes
//
// (A .sh visit finds the same two as VISIT_URL and VISIT_OUT.) The machine is in America: the
// locale and time zone are what put a visitor in Britain, or anywhere else. It cannot reach
// Google's counter, and every browser it opens says on the live site that it is ours (scripts/left-out.mjs), so no
// visit is ever counted as a person (a reel or an account it made there would be); saying off, as above, also spares some presses the second they would wait for its answer.
//
// It visits https://pixelreel.pro unless told otherwise: --stand visits this branch's own site,
// stood up there with scripts/flow-stand.mjs, where a reel costs nothing, and is the one to choose
// unless it is the live site itself you want to see: a new browser asks that for about 105 files
// to open one page, and visits have been most of what it answered in a day. A visit that opens
// several there takes `const browser = keeps(await chromium.launch());` from scripts/once.mjs, and
// asks for each once. --page= is any other address, or a page on the branch by its path, such as a
// draft. A visit of the stand has no way to the live site, nor has one that brings a browser of its
// own: every visit leaves the seller's line out of what it hands back (scripts/left-out.mjs, which says
// how such a visit may have it too). For stills of a page at a phone's width and a laptop's there is one written already:
// node scripts/visit.mjs scripts/visit-look.mjs <folder> --page=draft.html
//
// --on=main runs a visit that is on main already, as it is there, whatever is checked out here, and --at= as
// it was in that commit: npm run deploy ends with one, scripts/visit-older-iphones.sh, as it is in what it released.
//
// Whoever asked may be on a phone's internet, so where a visit made more than 3 MB, what comes back is a sheet of its
// pictures, its words, and a list of every file (scripts/visit-sheet.mjs). --all brings everything, as does the line it
// prints, for the three days GitHub keeps them. It asks GitHub how it is going once a minute: an account may ask
// so many times an hour, and ten visits asking every ten seconds had it turned away (24 Dec 2026).
//
// It needs nothing but Node and the GitHub command line, signed in. The repository is public:
// put no key, no real person's name or address and nothing private in a visit, its log or its pictures.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { relative, resolve } from 'node:path';

/** How often GitHub is asked whether a visit is over: it answers an account 5,000 times an hour in all, and a dozen visits asking every 10 seconds used them up (24 Dec 2026). */
const LOOK_EVERY_MS = 60_000;
const SMALL_BYTES = 3_000_000;
const GIVE_UP_MS = 45 * 60_000;
const LOG_LINES = 60;

const run = (command, args, options = {}) =>
  execFileSync(command, args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['pipe', 'pipe', 'pipe'], ...options }).trim();
const api = (path) => JSON.parse(run('gh', ['api', `repos/{owner}/{repo}/${path}`]));
const stop = (why) => {
  console.error(why);
  process.exit(1);
};

const args = process.argv.slice(2);
const [script, out] = args.filter((arg) => !arg.startsWith('--'));
const page = args.find((arg) => arg.startsWith('--page='))?.slice('--page='.length);
const on = args.find((arg) => arg.startsWith('--on='))?.slice('--on='.length);
const at = args.find((arg) => arg.startsWith('--at='))?.slice('--at='.length);
const stand = args.includes('--stand'), all = args.includes('--all');
if (!script || !out) stop('usage: node scripts/visit.mjs <visit .mjs or .sh> <folder> [--stand] [--page=<address or file>] [--on=<branch>] [--at=<commit>] [--all]');
if (stand && page) stop('Choose one: --stand visits this branch\'s own site, --page= somewhere else.');
if (existsSync(out) && readdirSync(out).length > 0) stop(`${out} has something in it already. Name an empty folder, so two visits cannot be mixed.`);

// GitHub runs what is pushed, so what is here must be there, and at the tip of a branch.
const root = run('git', ['rev-parse', '--show-toplevel']);
const onBranch = (file) => relative(root, resolve(file)).replaceAll('\\', '/');
const files = [script, ...(page && !/^https?:/.test(page) ? [page] : [])].map(onBranch);
let branch = on;
if (!on) {
  for (const file of files) {
    try {
      run('git', ['cat-file', '-e', `HEAD:${file}`], { cwd: root });
    } catch {
      stop(`${file} is not committed here. Commit it on a branch of your own and push it first.`);
    }
  }
  if (run('git', ['status', '--porcelain', '--untracked-files=no'])) console.warn('Some changes here are not committed, and the visit will not have them.');
  const commit = run('git', ['rev-parse', 'HEAD']);
  branch = run('git', ['ls-remote', '--heads', 'origin'])
    .split('\n')
    .map((line) => line.split('\t'))
    .find(([tip]) => tip === commit)?.[1]
    .replace('refs/heads/', '');
  if (!branch) stop(`No branch on GitHub ends at ${commit.slice(0, 8)}. Push it first: git push origin HEAD:refs/heads/visit/<a name>`);
}

// It runs the visit as that branch has it, so one from before every visit left the seller's line out is not started.
// Nor one from before every browser of a visit said that it was ours, as it could be counted as a person.
let goes = '';
try {
  goes = Buffer.from(api(`contents/scripts/left-out.mjs?ref=${encodeURIComponent(branch)}`).content, 'base64').toString();
} catch { /* it has none */ }
if (!goes.includes('saysOurs')) stop(`${branch} has ${goes ? 'an old' : 'no'} scripts/left-out.mjs, which every visit goes with. Join main into it and push it again.`);

// GitHub answers with the run it started, so nobody else's can be taken for it.
const { workflow_run_id: id, html_url: address } = JSON.parse(
  run('gh', ['api', 'repos/{owner}/{repo}/actions/workflows/visit.yml/dispatches', '--method', 'POST', '--input', '-'], {
    input: JSON.stringify({ ref: branch, return_run_details: true, inputs: { script: files[0], stand: String(stand), ...(page ? { page: files[1] ?? page } : {}), ...(at ? { at } : {}) } })
  })
);
console.log(`Visiting: ${address}`);

const started = Date.now();
for (let finished = false; !finished; ) {
  await new Promise((wake) => setTimeout(wake, LOOK_EVERY_MS));
  if (Date.now() - started > GIVE_UP_MS) stop(`Still not finished after ${GIVE_UP_MS / 60_000} minutes: ${address}`);
  try {
    finished = api(`actions/runs/${id}`).status === 'completed';
  } catch {
    // the connection went for a moment, and the visit has not
  }
}

const { artifacts } = api(`actions/runs/${id}/artifacts`), whole = artifacts.find(({ name }) => name === 'visit');
if (whole) {
  const small = !all && whole.size_in_bytes > SMALL_BYTES && artifacts.some(({ name }) => name === 'visit-small');
  run('gh', ['run', 'download', String(id), '--name', small ? 'visit-small' : 'visit', '--dir', out]);
  if (small) console.log(`A sheet and the words: all of it is ${(whole.size_in_bytes / 1e6).toFixed(0)} MB, and all.txt lists it. To have it: gh run download ${id} --name visit --dir ${out}/all`);
  console.log(`${readdirSync(out, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).length} files in ${out}`);
}
const [job] = api(`actions/runs/${id}/jobs`).jobs;
// Every line comes as job, step, then its time and what was said: the visit's own words are its step's.
const said = run('gh', ['run', 'view', '--job', String(job.id), '--log'])
  .split('\n')
  .map((line) => line.split('\t'))
  .map(([, step, ...rest]) => ({ step, line: rest.join('\t').replace(/^\S+Z /, '') }));
const failed = job.steps.find(({ conclusion }) => conclusion === 'failure');
if (job.conclusion !== 'success') {
  console.error(`\nFailed at "${failed?.name ?? job.conclusion}". The last it said:\n${said.filter(({ step }) => !failed || step === failed.name).slice(-LOG_LINES).map(({ line }) => line).join('\n')}`);
  process.exitCode = 1;
}
console.log(`${process.exitCode ? 'Failed' : 'Done'} after ${Math.round((Date.now() - started) / 1000)} seconds.`);
