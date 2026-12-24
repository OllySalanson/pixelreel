// Forty seconds of quiet in the middle, twice.
process.env.HALF = 'b'; process.env.ONLY_40 = '1'; await import('./slow-photo.mjs');
