// One writer gives up after three calm scenes, another starts over with others, and Claude's word on the first three comes only then.
process.env.STAND_RESTART = '500'; process.env.STAND_SOON_LATE = '4'; await import('./feed-turns.mjs');
