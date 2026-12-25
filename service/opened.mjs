/**
 * The files people give are opened a few at a time, the rest in the order they came. Thirty at once, a class with one worksheet, held 60 MB each and
 * shared the processor so thinly that every one of them ran out of time (25 Dec 2026).
 */
export const OPEN_AT_ONCE = 2;

/** Gives `inTurn(work, signal)`: does `work` once fewer than `most` are being done, and gives what it gives. Given up by `signal` as it waits, it is never done. */
export function turns(most) {
  const waiting = [];
  let open = 0;
  const next = () => { while (open < most && waiting.length) waiting.shift()(); };
  return async (work, signal = null) => {
    signal?.throwIfAborted();
    if (open >= most) await new Promise((ok, no) => {
      const mine = () => { signal?.removeEventListener('abort', gone); open += 1; ok(); };
      const gone = () => { waiting.splice(waiting.indexOf(mine), 1); no(signal.reason); };
      waiting.push(mine);
      signal?.addEventListener('abort', gone, { once: true });
    }); else open += 1;
    try { return await work(); } finally { open -= 1; next(); }
  };
}

/** For a PDF (pdf.mjs) and a picture that must be cut (picture.mjs), between them. */
export const opened = turns(OPEN_AT_ONCE);
