// Keeps a phone's screen on while a reel plays. A phone dims and locks when it has not been
// touched for a while (half a minute on many), and a reel is a cartoon to watch, not a video
// file: the phone does not know anything is being watched, so the picture went dark in the
// middle of a reel while the voice read on. Places that play video hold the screen on while it
// plays and let it go when it stops; so does this, where the browser lets a page ask.

/**
 * One keeper for the page: `keep(true)` asks for the screen to stay on, `keep(false)` lets it
 * go. A browser takes the screen back by itself when the page is left for another app or tab,
 * so it is asked for again when the page is come back to, if a reel is still playing. Where
 * the browser has no such thing, or will not give it (a phone saving its battery), nothing
 * happens and nothing is said. `nav` and `doc` are the browser's own unless a test hands others.
 */
export function screenKeeper({ nav = globalThis.navigator, doc = globalThis.document } = {}) {
  let want = false, lock = null, asking = false;
  const ask = async () => {
    if (!want || lock || asking || !nav?.wakeLock || doc?.visibilityState === 'hidden') return;
    asking = true;
    try {
      const got = await nav.wakeLock.request('screen');
      got.addEventListener?.('release', () => { if (lock === got) lock = null; });
      if (want) lock = got;
      else got.release().catch(() => {});   // stopped while the phone was still answering
    } catch {
      // not given: the screen is the phone's own
    }
    asking = false;
  };
  doc?.addEventListener?.('visibilitychange', () => { if (doc.visibilityState === 'visible') ask(); });
  return {
    keep(on) {
      want = Boolean(on);
      if (want) return ask();
      const was = lock;
      lock = null;
      return was ? was.release().catch(() => {}) : Promise.resolve();
    },
    get held() { return Boolean(lock); }
  };
}
