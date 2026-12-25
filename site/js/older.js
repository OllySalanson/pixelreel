// What the scripts ask of a browser that an older iPhone never got, made here in what it has: an iPhone 6s, 7 or first SE can go no
// further than iOS 15. Each of these came in iOS 16, and asked for by name it threw: Stop them, from the link in an email, said
// "Stopping your emails..." for ever, a bigger plan could not be bought, and signing in did not make the reel it was for (24 Dec
// 2026). test/hygiene.test.js lets no other script name them.

/** What `ask(signal)` gives, asked for `ms` at most: `signal`, for fetch, gives it up then, and what it was asking throws. */
export async function within(ms, ask) {
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), ms);
  try { return await ask(stop.signal); } finally { clearTimeout(late); }
}

/**
 * How long a page waits for what it asks of the service. A line that dies half way, in a lift or a tunnel, never says so: Chrome waits five
 * minutes, and Pay said "One moment." all that while, with no key left to press (24 Dec 2026). `money` is longer than Stripe is given to answer
 * the service, asked twice (STRIPE_MS), so that the page never says it was not reached while the service may yet do it.
 */
export const ANSWER_MS = { page: 20_000, money: 45_000 };

/** Sent with an ask for what a reel says now, by whatever must know it from the service itself: the copy saved on the device never stands in for that (reelPlay in sw.js), however slow the line. */
export const FRESH = { 'x-reel-fresh': '1' };

/** What to throw for `err`: one given up for being too long in coming is as if nothing had been reached, never a browser's own words, "This operation was aborted". */
export const unanswered = (err) => (err?.name === 'AbortError' ? Object.assign(new TypeError('No answer came'), { late: true }) : err);

/** What the service answers at `path`: { ok, status, answer }, `answer` null where it cannot be read. One that has not come in `ms` throws as fetch does where nothing was reached. */
export async function reach(path, options = {}, ms = ANSWER_MS.page, get = fetch) {
  try {
    return await within(ms, async (signal) => {
      const res = await get(path, { ...options, signal });
      return { ok: res.ok, status: res.status, answer: await res.json().catch((err) => { if (signal.aborted) throw err; return null; }) };
    });
  } catch (err) { throw unanswered(err); }
}

/**
 * For what is long, or much that comes at once, a film or a reel to be saved: get(path, options) gives the answer once all of it has come, and gives up only once nothing of
 * anything it was asked for has come for `ms`, so that a line only slow is waited for. Once it has given up it asks for nothing more.
 */
export function whileItComes(ask = fetch, ms = ANSWER_MS.page) {
  const stop = new AbortController();
  let late = null, under = 0;
  const comes = () => { clearTimeout(late); if (under) late = setTimeout(() => stop.abort(), ms); };
  return async (path, options = {}) => {
    under++;
    comes();
    try {
      const res = await ask(path, { ...options, signal: stop.signal }), parts = res.clone().body?.getReader();   // what is given is `res` itself, whose own half has come with this one
      do comes(); while (parts && !(await parts.read()).done);
      return res;
    } finally { under--; comes(); }
  };
}

/**
 * For a page that asks the same thing over and over while it waits: ask(path, options) gives what the service answers, or throws as reach() does, and where the
 * answer is not one. One ask that never came back was the last: a reel was ready and its page said "Making your reel" until it was opened again (24 Dec 2026).
 * Each is given `first` ms, and twice as long after one that took too long, up to `most`, so that a line only slow has its answer in the end.
 */
export function asker({ first = 10_000, most = 60_000 } = {}) {
  let given = first;
  return async (path, options = {}) => {
    const began = Date.now();
    try {
      const { answer } = await reach(path, options, given);
      if (answer === null) throw new TypeError('No answer came');
      given = first;
      return answer;
    } catch (err) {
      if (Date.now() - began >= given) given = Math.min(most, given * 2);
      throw err;
    }
  };
}

/** Sends `form` as a press of its button would. Its own script hears it, and has it go nowhere, as every form here does. */
export function submit(form) {
  if (form.requestSubmit) form.requestSubmit();
  else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}
