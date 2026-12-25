// Reads a public GitHub repository for the writer (service/writer.mjs). GitHub answers
// Claude's page reader with "too many requests" for its own pages (github.com), so a link to
// a repository would never be read: one pasted on 12 Dec 2026 was told the page
// could not be opened. Instead the service asks GitHub's API for the repository's name,
// description and README, at an address it builds itself from the repository's owner and
// name, on GitHub's own hosts only: it still never fetches an address a visitor gave it.
// docs/service.md, "A GitHub repository".
import { firstPart, goesOn } from './first-part.mjs';
import { wordsSaved } from '../site/js/pagewords.js';
import { TryError } from './try.mjs';

/** Names at github.com/<name> that are GitHub's own pages, not an owner of repositories. */
const NOT_OWNERS = new Set(['about', 'account', 'apps', 'blog', 'codespaces', 'collections', 'contact', 'copilot', 'customer-stories', 'dashboard', 'education', 'enterprise', 'events', 'explore', 'features', 'git-guides', 'github', 'issues', 'join', 'login', 'logout', 'marketplace', 'mobile', 'new', 'nonprofit', 'notifications', 'organizations', 'orgs', 'partners', 'pricing', 'pulls', 'readme', 'resources', 'search', 'security', 'settings', 'site', 'solutions', 'sponsors', 'stars', 'team', 'topics', 'trending', 'users', 'watching']);

/**
 * The repository a link names, as { owner, name, link }, or null for any other address: only
 * a repository's own page (github.com/<owner>/<name>, with or without ".git", a branch's page
 * or "#readme"), not a file, an issue or anything else on GitHub, which is left to Claude's
 * page reader. An address typed without "https://" is taken too.
 */
export function repoOf(address) {
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(address.trim()) ? address.trim() : `https://${address.trim()}`);
  } catch {
    return null;
  }
  if (!/^(www\.)?github\.com$/i.test(url.hostname) || url.username || url.password || (url.port && url.port !== '443')) return null;
  const [owner, repo, ...rest] = url.pathname.split('/').filter(Boolean);
  if (!owner || !repo || NOT_OWNERS.has(owner.toLowerCase())) return null;
  if (!/^[a-z0-9](?:[a-z0-9-]{0,38})$/i.test(owner)) return null;
  const name = repo.replace(/\.git$/i, '');
  if (!/^[a-z0-9._-]{1,100}$/i.test(name) || /^\.+$/.test(name)) return null;
  // a branch's page shows the same README as the repository's own: anything deeper is not the repository's page
  if (rest.length && !(rest[0] === 'tree' && rest.length === 2)) return null;
  return { owner, name, link: `https://github.com/${owner}/${name}` };
}

/** The most of a README Claude is given, in characters: about the 10,000 tokens of a page Claude may read (PAGE_TOKENS in service/writer.mjs). */
export const README_MOST = 40_000;

/** The most of an answer from GitHub that is read, in bytes: a README longer than this is cut anyway. */
const BYTES_MOST = 256 * 1024;

/** What GitHub is told of who is asking: it turns away a request that does not say. */
const ASKING = { 'User-Agent': 'pixelreel', 'X-GitHub-Api-Version': '2022-11-28' };

/** Shown when GitHub says there is no such public repository. */
export const NOT_THERE = 'That GitHub repository could not be opened: it is private, or it is not there. Give one anyone can see, or paste its README here.';

/** Shown when GitHub would not answer just now. */
export const NOT_NOW = 'GitHub would not show that repository just now. Try again in a few minutes, or paste its README here.';

/** The READMEs most repositories have, by the names they most often go by: tried in turn when GitHub's API is busy. */
const README_NAMES = ['README.md', 'readme.md', 'Readme.md', 'README', 'README.rst', 'README.markdown', 'README.txt'];

/** The words of an answer, no more than BYTES_MOST of them. */
async function wordsOf(response) {
  const reader = response.body?.getReader();
  if (!reader) return '';
  const parts = [];
  let size = 0;
  while (size < BYTES_MOST) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    size += value.length;
  }
  await reader.cancel().catch(() => {});
  return wordsSaved(Buffer.concat(parts).subarray(0, BYTES_MOST));
}

/**
 * Reads a repository (from repoOf) through GitHub's API: { owner, name, link, description,
 * topics, website, language, readme } (each null or empty where it has none), the README cut
 * to README_MOST. When the API is busy (it lets an address ask only so often), the README
 * is read from where GitHub keeps its files, with no description. Throws a TryError, which
 * cost nothing, when GitHub says there is no such public repository or would not answer.
 * `get` is fetch, or a stand-in for it; `log` is told how it went, never which repository.
 */
export async function readRepo(repo, { get = globalThis.fetch, log = () => {}, timeout = 10_000 } = {}) {
  const ask = (url, accept) => get(url, { headers: { ...ASKING, Accept: accept }, redirect: 'follow', signal: AbortSignal.timeout(timeout) });
  const api = `https://api.github.com/repos/${repo.owner}/${repo.name}`;
  let about, readme = null;
  try {
    const [details, text] = await Promise.all([ask(api, 'application/vnd.github+json'), ask(`${api}/readme`, 'application/vnd.github.raw+json')]);
    try {
      if (details.status === 404) {
        log('try: GitHub says that repository is private or not there');
        throw new TryError(NOT_THERE, { free: true, unread: true });
      }
      if (details.ok) {
        about = JSON.parse(await wordsOf(details));
        // a repository with no README is still its name and description
        if (text.ok) readme = await wordsOf(text);
      } else {
        log(`try: GitHub's API answered ${details.status} for a repository`);
      }
    } finally {
      // what was not read is let go, so that the connection is not held open for it
      for (const answer of [details, text]) if (!answer.bodyUsed) await answer.body?.cancel().catch(() => {});
    }
  } catch (err) {
    if (err instanceof TryError) throw err;
    log(`try: GitHub's API could not be asked about a repository: ${err.name}`);
  }
  if (!about) {
    // the API is busy: the README alone is still worth a reel, from where GitHub keeps the files themselves
    for (const file of README_NAMES) {
      try {
        const answer = await ask(`https://raw.githubusercontent.com/${repo.owner}/${repo.name}/HEAD/${file}`, 'text/plain');
        if (answer.ok) { readme = await wordsOf(answer); break; }
        await answer.body?.cancel().catch(() => {});
      } catch {
        break;
      }
    }
    if (readme === null) throw new TryError(NOT_NOW, { free: true });
    log('try: a repository read from its README alone, as GitHub\'s API was busy');
  }
  return {
    owner: about?.owner?.login ?? repo.owner,
    name: about?.name ?? repo.name,
    link: about?.html_url ?? repo.link,
    description: about?.description?.trim() || null,
    topics: Array.isArray(about?.topics) ? about.topics.filter((topic) => typeof topic === 'string') : [],
    website: about?.homepage?.trim() || null,
    language: about?.language ?? null,
    readme: readme === null ? null : firstPart(readme.trim(), README_MOST),
    more: (readme?.trim().length ?? 0) > README_MOST
  };
}

/** A repository (from readRepo) as Claude is given it: what GitHub shows on its page, as plain lines. */
export function repoText(read) {
  return [
    `Repository: ${read.owner}/${read.name}`,
    read.description && `Description: ${read.description}`,
    read.topics.length && `Topics: ${read.topics.join(', ')}`,
    read.website && `Website: ${read.website}`,
    read.language && `Written mostly in: ${read.language}`,
    read.readme ? `README:\n${read.readme}` : 'It has no README.',
    read.more && goesOn('README')
  ].filter(Boolean).join('\n');
}
