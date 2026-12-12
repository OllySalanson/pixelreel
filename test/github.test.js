import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { repoOf, repoText } from '../service/github.mjs';

describe('a GitHub repository', () => {
  const pallet = { owner: 'OllySalanson', name: 'escape-from-pallet-town-web', link: 'https://github.com/OllySalanson/escape-from-pallet-town-web' };

  it('is found in a link to its page, however it was copied', () => {
    for (const link of [
      'https://github.com/OllySalanson/escape-from-pallet-town-web',
      'https://github.com/OllySalanson/escape-from-pallet-town-web/',
      'http://github.com/OllySalanson/escape-from-pallet-town-web',
      'https://www.github.com/OllySalanson/escape-from-pallet-town-web',
      'www.github.com/OllySalanson/escape-from-pallet-town-web',
      'github.com/OllySalanson/escape-from-pallet-town-web',
      'https://github.com/OllySalanson/escape-from-pallet-town-web.git',
      'https://github.com/OllySalanson/escape-from-pallet-town-web#readme',
      'https://github.com/OllySalanson/escape-from-pallet-town-web?tab=readme-ov-file',
      'https://github.com/OllySalanson/escape-from-pallet-town-web/tree/main',
      '  https://GitHub.com/OllySalanson/escape-from-pallet-town-web  '
    ]) assert.deepEqual(repoOf(link), pallet, link);
    assert.deepEqual(repoOf('https://github.com/a/b.c_d-e'), { owner: 'a', name: 'b.c_d-e', link: 'https://github.com/a/b.c_d-e' });
  });

  it('is not anything else on GitHub, or anywhere else', () => {
    for (const link of [
      'https://github.com/OllySalanson',
      'https://github.com/OllySalanson/escape-from-pallet-town-web/blob/main/README.md',
      'https://github.com/OllySalanson/escape-from-pallet-town-web/issues/3',
      'https://github.com/OllySalanson/escape-from-pallet-town-web/tree/main/src',
      'https://github.com/features/copilot',
      'https://github.com/orgs/anthropics/repositories',
      'https://github.com/topics/pixel-art',
      'https://github.com/settings/profile',
      'https://gist.github.com/OllySalanson/abc',
      'https://github.com.example.com/OllySalanson/escape-from-pallet-town-web',
      'https://example.com/github.com/OllySalanson/escape-from-pallet-town-web',
      'https://user:secret@github.com/OllySalanson/escape-from-pallet-town-web',
      'https://github.com:8443/OllySalanson/escape-from-pallet-town-web',
      'https://github.com/-bad-/x',
      'https://github.com/a/..',
      'https://github.com/a/b%2F..%2F..',
      'not a link at all'
    ]) assert.equal(repoOf(link), null, link);
  });

  it('is told to Claude as its page shows it', () => {
    assert.equal(repoText({ owner: 'o', name: 'r', description: 'A game.', topics: ['game'], website: 'https://r.example', language: 'Rust', readme: '# R' }),
      'Repository: o/r\nDescription: A game.\nTopics: game\nWebsite: https://r.example\nWritten mostly in: Rust\nREADME:\n# R');
    assert.equal(repoText({ owner: 'o', name: 'r', description: null, topics: [], website: null, language: null, readme: null }), 'Repository: o/r\nIt has no README.');
  });
});
