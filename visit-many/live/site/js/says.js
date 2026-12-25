// A line on the page that is asked later what it says: whether it is still about a link that has gone, or a sign-in that is done.
// It is never asked by its words, as a browser that translates the page changes those: "Pixel Reel cannot watch a video" stayed
// under a plain question typed after it (24 Dec 2026). What is said carries the words it was written with instead.

/** Some words for a line on the page, that carry what they are (saidIn). */
export const saidAs = (words) => {
  const span = Object.assign(document.createElement('span'), { textContent: words });
  span.dataset.says = words;
  return span;
};

/** Says `words` in a line on the page (`says`) that is asked later whether it still says them (saidIn). */
export const sayIn = (says, words) => says.replaceChildren(saidAs(words));

/** What was last said in a line with sayIn, or '' where something else has been said there since. */
export const saidIn = (says) => says.querySelector?.('[data-says]')?.dataset.says ?? '';
