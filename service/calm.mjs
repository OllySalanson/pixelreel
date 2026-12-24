// Whoever wakes the service is answered first, and all their page asks for, before it does anything that can wait: loading the spare voice, reading the
// picture bank and looking over the reels it has kept, all on the thread and the processors that answer them. They were begun as it woke, some before
// it would answer at all, and the site sleeps whenever nobody is on it: about twenty times a day somebody looked at an empty page for four or five
// seconds (24 Dec 2026).

/**
 * Resolves once nobody has asked `server` for anything, nor been answered, for `calm` ms, or once `most` ms have gone by, as on a busy site there is
 * always somebody. A page, its scripts and its pictures come close behind one another, so it is calm once a page has all it wants.
 */
export function calmed(server, { calm = 1500, most = 10_000 } = {}) {
  return new Promise((ok) => {
    let soon = null, over = false;
    const later = setTimeout(done, most);
    function done() {
      over = true;
      clearTimeout(soon);
      clearTimeout(later);
      server.off('request', asked);
      ok();
    }
    function wait() {
      if (over) return;
      clearTimeout(soon);
      soon = setTimeout(done, calm);
    }
    function asked(req, res) {
      wait();
      res.once('close', wait);
    }
    server.on('request', asked);
    wait();
  });
}
