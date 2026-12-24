// The long answer behind the cartoon on Add to Claude (site/pages/claude.html): why the sky is blue, in every word of it, as an AI
// tells it when nobody stops it. True, all of it, and far too much: that is the joke. How long it takes is worked out from its words.

/** Its paragraphs in order. A line that starts with # is a heading, and one that starts with - is a point in a list. */
export const LONG = [
  'Great question! The sky looks blue because of something called Rayleigh scattering. But to really understand what is going on, it helps to take a step back and look at a few things first.',
  '# 1. What sunlight is made of',
  'Sunlight looks white, but it is really a mixture of every colour of the rainbow. Each colour is light of a different wavelength. Red light has the longest wavelength we can see, at around 700 nanometres, and violet has the shortest, at around 400 nanometres.',
  'A nanometre is one billionth of a metre. For comparison, a human hair is roughly 80,000 nanometres across, although this varies from person to person.',
  '# 2. What the air is made of',
  'Dry air is about 78% nitrogen and 21% oxygen, with small amounts of argon, carbon dioxide and other gases. Their molecules are far smaller than the wavelength of visible light. This turns out to be very important, as we will see below.',
  '# 3. What happens when the two meet',
  'When light meets something much smaller than its own wavelength, some of it is scattered, which means it is sent off in all directions. How strongly depends on the wavelength. Specifically, it goes up with one over the wavelength to the power of four.',
  'In other words, halve the wavelength and the scattering is sixteen times stronger. Blue light, at around 450 nanometres, is therefore scattered almost six times as much as red light at 700. So blue light reaches your eyes from every part of the sky, and not only from the direction of the Sun.',
  '# 4. So why is the sky not violet?',
  'This is where it gets interesting! Violet light has an even shorter wavelength than blue, so it is scattered even more. There are several reasons why we do not see a violet sky:',
  '- The Sun gives out less violet light than blue light.',
  '- Some of the violet is absorbed high up in the atmosphere.',
  '- Our eyes are less sensitive to violet than they are to blue.',
  '# 5. What about sunsets?',
  'When the Sun is low, its light has to pass through much more air to reach you. By then most of the blue has been scattered out of the way, and what is left looks orange and red. Smoke and dust in the air can make the colours stronger still.',
  '# 6. What about clouds?',
  'The droplets of water in a cloud are much bigger than the wavelength of light, so they scatter every colour by about the same amount. All the colours together look white. This is known as Mie scattering, and it is a different process from the one described in section 3.',
  '# 7. What about other planets?',
  'It is worth noting that not every sky is blue. The Moon has almost no atmosphere, so its sky is black even in the daytime. On Mars, fine dust makes the sky a sort of butterscotch colour by day, and the sky around the setting Sun looks blue.',
  '# 8. A short history',
  'In the 1860s John Tyndall noticed that light shining through very fine particles looks blue from the side. In 1871 Lord Rayleigh worked out the mathematics, and in 1899 he showed that the molecules of the air are enough on their own. The effect has been named after him ever since.',
  '# Key points',
  '- Sunlight is a mixture of colours.',
  '- Air scatters blue light more than red light.',
  '- Violet is scattered even more, but we see it less well.',
  '- Sunsets are red because the blue has gone.',
  '- Clouds are white for a different reason.',
  '# In summary',
  'The sky is blue because the air scatters blue light from the Sun in all directions, far more than it scatters red light. It is a wonderful example of how something we see every day can turn out to have a surprisingly deep explanation.'
];
/** What it says last, whatever it was asked. */
export const LAST = 'I hope this helps! Would you like me to go into more detail?';

/** Words a grown-up reads in a minute, silently: the middle of 190 studies (Brysbaert, 2019). */
const A_MINUTE = 238;
const counted = (words) => words.split(/\s+/).filter((word) => /\w/.test(word)).length;
/** How long all of it takes to read, in minutes. */
export const LONG_MINUTES = Math.round(counted([...LONG, LAST].join(' ').replace(/[#-] /g, '')) / A_MINUTE);

/** The answer in a window of its own, with a mark in it where somebody has got to after `seconds`: as long as the cartoon lasts. */
export function wallHtml(safe, seconds = 42) {
  const upTo = (seconds / 60) * A_MINUTE;
  let read = 0, marked = false;
  const lines = LONG.map((line) => {
    const head = line.startsWith('# '), item = line.startsWith('- '), words = line.replace(/^[#-] /, '');
    const mark = !marked && read + counted(words) > upTo ? (marked = true, `<p class="wall-mark">${seconds} seconds. The cartoon is over.</p>`) : '';
    read += counted(words);
    return `${mark}<p${head ? ' class="wall-head"' : item ? ' class="wall-item"' : ''}>${safe(words)}</p>`;
  });
  return `<div class="wall-in">${lines.join('')}</div><p class="wall-last">${safe(LAST)}</p>`;
}
