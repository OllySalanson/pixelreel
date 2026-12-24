import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readRepo, repoOf, repoText } from '../service/github.mjs';

describe('a GitHub repository', () => {
  const pallet = { owner: 'octo-example', name: 'heist-game', link: 'https://github.com/octo-example/heist-game' };

  it('is found in a link to its page, however it was copied', () => {
    for (const link of [
      'https://github.com/octo-example/heist-game',
      'https://github.com/octo-example/heist-game/',
      'http://github.com/octo-example/heist-game',
      'https://www.github.com/octo-example/heist-game',
      'www.github.com/octo-example/heist-game',
      'github.com/octo-example/heist-game',
      'https://github.com/octo-example/heist-game.git',
      'https://github.com/octo-example/heist-game#readme',
      'https://github.com/octo-example/heist-game?tab=readme-ov-file',
      'https://github.com/octo-example/heist-game/tree/main',
      '  https://GitHub.com/octo-example/heist-game  '
    ]) assert.deepEqual(repoOf(link), pallet, link);
    assert.deepEqual(repoOf('https://github.com/a/b.c_d-e'), { owner: 'a', name: 'b.c_d-e', link: 'https://github.com/a/b.c_d-e' });
  });

  it('is not anything else on GitHub, or anywhere else', () => {
    for (const link of [
      'https://github.com/octo-example',
      'https://github.com/octo-example/heist-game/blob/main/README.md',
      'https://github.com/octo-example/heist-game/issues/3',
      'https://github.com/octo-example/heist-game/tree/main/src',
      'https://github.com/features/copilot',
      'https://github.com/orgs/anthropics/repositories',
      'https://github.com/topics/pixel-art',
      'https://github.com/settings/profile',
      'https://gist.github.com/octo-example/abc',
      'https://github.com.example.com/octo-example/heist-game',
      'https://example.com/github.com/octo-example/heist-game',
      'https://user:secret@github.com/octo-example/heist-game',
      'https://github.com:8443/octo-example/heist-game',
      'https://github.com/-bad-/x',
      'https://github.com/a/..',
      'https://github.com/a/b%2F..%2F..',
      'not a link at all'
    ]) assert.equal(repoOf(link), null, link);
  });

  // a README begun from a Windows command line is written so, and Claude was given a blank between every two letters of it (24 Dec 2026)
  it('is read in the letters its README was saved in', async () => {
    const said = '# The heist\nTickets cost \u00a35.';
    for (const bytes of [Buffer.from(said), Buffer.from(`\ufeff${said}`, 'utf16le')]) {
      const get = async (url) => (url.endsWith('/readme') ? new Response(bytes) : Response.json({ name: 'heist-game' }));
      assert.equal((await readRepo(pallet, { get })).readme, said);
    }
  });

  it('is told to Claude as its page shows it', () => {
    assert.equal(repoText({ owner: 'o', name: 'r', description: 'A game.', topics: ['game'], website: 'https://r.example', language: 'Rust', readme: '# R' }),
      'Repository: o/r\nDescription: A game.\nTopics: game\nWebsite: https://r.example\nWritten mostly in: Rust\nREADME:\n# R');
    assert.equal(repoText({ owner: 'o', name: 'r', description: null, topics: [], website: null, language: null, readme: null }), 'Repository: o/r\nIt has no README.');
  });
});
