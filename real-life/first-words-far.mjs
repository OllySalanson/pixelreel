// The same with two seconds there and back.
process.env.WORDS_LAG = '1000'; process.env.WORDS_TIMES = '3'; process.env.WORDS_PATHS = '/'; await import('./first-words-net.mjs');
