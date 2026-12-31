// What is asked on Add to Claude (site/pages/claude.html), and its two answers: every word of the long one, as an AI gives it when nobody
// stops it, and the cartoon. The long one goes down the whole page beside everything else there is to say, says how long it takes, is marked
// where the cartoon has already ended, and comes to the very thing the cartoon says. All of it is so, and most of it is of no use: that is
// the joke, and the point.

import { posterName } from '../site/js/reels.js';

/** What is asked, the reel that answers it, the scene its picture rests on, and how many seconds it lasts (test/chat.test.js holds it to that). */
export const ASKED = { ask: 'What does this pension letter want?', reel: 'pension-letter', scene: 2, seconds: 45 };

/** How the long answer opens. */
export const OPENS = "Great question! Pension letters can feel a little overwhelming, so let's break this one down step by step. First, it helps to take a step back and look at what a pension actually is.";
/** And goes on. A line that starts with # is a heading, and one that starts with - is a point in a list. */
export const GOES_ON = [
  '# 1. What is a pension?',
  'A pension is a way of saving for later life. The word comes from the Latin "pensio", which means a payment. In Britain the first state pension was paid on 1 January 1909. It was up to five shillings a week, for people aged 70 and over.',
  'There are several types of pension. The three most common are the State Pension, workplace pensions and personal pensions. This letter could be about either of the last two.',
  '# 2. Why have you been sent this?',
  'Pension companies usually write to you once a year. This is known as an annual statement, although it is worth noting that yours may be called something else.',
  '# 3. What is the big number?',
  'The big number is how much is in your pot today. You may also see it called the pot value, the fund value, the plan value or the current value. These all mean the same thing.',
  '# 4. What went in this year?',
  'There are three things that can go into a pension:',
  '- What you paid in.',
  '- What your employer paid in, if they did.',
  '- Tax relief, which is money that would have gone to the government.',
  '# 5. What came out?',
  'You may also see one or more charges. This is what the pension company takes for looking after your money. Charges can be shown as a percentage, in pounds, or as both.',
  'A percentage is a number out of a hundred. For example, 1% of £100 is £1.',
  '# 6. What might you get one day?',
  'This is an estimate, and not a promise. It depends on a number of factors, including:',
  '- How much goes in from now on.',
  '- How well the investments do.',
  '- How much prices go up.',
  '- How old you are when you stop work.',
  'It is important to remember that all of these can change.',
  '# 7. Where should you keep it?',
  'There are many ways to keep a letter. Popular options include a folder, a ring binder and a drawer. Each has its advantages. For most people, a drawer offers a good balance of safety and convenience.',
  '# 8. What about the envelope?',
  'The envelope can usually be recycled. If it has a plastic window, it is worth checking with your council first, as the rules are different from place to place.',
  '# 9. Should you read the letter?',
  'That is entirely up to you. Some people like to read every page, while others prefer to look at the first one. Both are perfectly reasonable, and there is no right or wrong answer.',
  '# 10. What about the small print?',
  'The small print is the part that is printed smaller than the rest. It can be found at the bottom of the page, on the back of the page, or on a page of its own.',
  '# 11. What is not in this letter?',
  'This letter is only about this pension. If you have had several jobs, you may have several pensions, and each of them may send you a letter. Those letters may look like this one, or they may look different.',
  '# 12. Why is it so long?',
  'There is a great deal that a pension letter could say, and many of them say it. A long letter can feel more important than it is.',
  '# 13. What if something looks wrong?',
  'You may wish to contact your pension company. A phone number can be found in a number of places, one of which is the letter. However, some letters are fakes, so it is generally advisable to find the number on GOV.UK instead.',
  '# Key points',
  '- A pension is a way of saving for later life.',
  '- The big number is what you have today.',
  '- The other big number is a guess.',
  '- There are many ways to keep a letter.'
];
/** What it comes to in the end, and what it says last, whatever it was asked. */
export const ENDS = ['# In summary', 'So, what does this letter want? Usually nothing, unless your letter gives a date to reply by.', 'I hope this helps! Would you like me to go into more detail?'];

/** Words a grown-up reads in a minute, to themselves: the middle of 190 studies (Brysbaert, 2019). */
const A_MINUTE = 238;
const counted = (words) => words.split(/\s+/).filter((word) => /\w/.test(word)).length;
/** How long the long answer takes to read, in whole minutes. */
export const LONG_MINUTES = Math.round(counted([OPENS, ...GOES_ON, ...ENDS].join(' ').replace(/[#-] /g, '')) / A_MINUTE);

/**
 * The long answer, `safe` making its words fit for a page: what is asked and how it opens, then the rest, which is only to be looked at
 * (nobody has to hear it), with a mark where a reader has got to by the end of the cartoon.
 */
export function longHtml(safe) {
  const upTo = (ASKED.seconds / 60) * A_MINUTE;
  let read = counted(OPENS), marked = false;
  const line = (words) => {
    const kind = words.startsWith('# ') ? ' class="long-head"' : words.startsWith('- ') ? ' class="long-item"' : '', said = words.replace(/^[#-] /, '');
    const mark = !marked && read + counted(said) > upTo ? `<p class="long-mark">${ASKED.seconds} seconds. The cartoon is over.</p>` : '';
    marked ||= Boolean(mark);
    read += counted(said);
    return `${mark}<p${kind}>${safe(said)}</p>`;
  };
  return `
      <p class="long-top">Claude without Pixel Reel <span>${LONG_MINUTES} minutes to read</span></p>
      <p class="chat-you"><span class="sr-only">You ask: </span>${safe(ASKED.ask)}</p>
      <p class="long-opens"><span class="sr-only">Claude says: </span>${safe(OPENS)}</p>
      <div class="long-on" aria-hidden="true">${GOES_ON.map(line).join('')}</div>
      <div class="long-ends" aria-hidden="true">${ENDS.map(line).join('')}</div>
      <p class="long-more">And so on, for ${LONG_MINUTES} minutes.</p>
    `;
}

/** The cartoon, as a poster to press; `titleOf` gives a reel's own name. */
export function shownHtml(titleOf, safe) {
  const { reel, scene } = ASKED, title = titleOf(reel);
  return `
        <button class="poster" type="button" data-reel="${reel}" data-kicker="In a chat with Claude" aria-label="${safe(posterName(title, '', 'About a minute'))}">
          <canvas class="shot" data-reel="${reel}" data-scene="${scene}" data-whole width="960" height="540" aria-hidden="true"></canvas>
          <span class="poster-title">${safe(title)}</span>
          <span class="poster-meta"><span class="poster-length" data-length="${reel}">About a minute</span></span>
        </button>
      `;
}
