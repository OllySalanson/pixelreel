/**
 * Opens a page for a check of ours and reads all of it within `patience` ms: { status, ok, url, words }. Anything slower throws a
 * TimeoutError. The clock is held here and raced with the whole read, never left to fetch's own `signal` alone: `npm run rules`
 * once waited three hours with no line open (30 Dec 2026), and a check that never ends says nothing.
 */
export async function readPage(address, { patience = 20_000, headers = {}, ask = fetch } = {}) {
  const stopping = new AbortController();
  let clock;
  const late = new Promise((_resolve, reject) => {
    clock = setTimeout(() => {
      const err = new DOMException('did not answer', 'TimeoutError');
      reject(err);
      stopping.abort(err);
    }, patience);
  });
  const reading = (async () => {
    const res = await ask(address, { headers, signal: stopping.signal });
    return { status: res.status, ok: res.ok, url: res.url, words: await res.text() };
  })();
  reading.catch(() => {});   // one given up on may still fail later, with nobody waiting for it
  try {
    return await Promise.race([reading, late]);
  } finally {
    clearTimeout(clock);
  }
}
