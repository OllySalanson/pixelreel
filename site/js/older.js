// What the scripts ask of a browser that an older iPhone never got, made here in what it has: an iPhone 6s, 7 or first SE can go no
// further than iOS 15. Each of these came in iOS 16, and asked for by name it threw: Stop them, from the link in an email, said
// "Stopping your emails..." for ever, a bigger plan could not be bought, and signing in did not make the reel it was for (24 Dec
// 2026). test/hygiene.test.js lets no other script name them.

/** What `ask(signal)` gives, asked for `ms` at most: `signal`, for fetch, gives it up then, and what it was asking throws. */
export async function within(ms, ask) {
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), ms);
  try { return await ask(stop.signal); } finally { clearTimeout(late); }
}

/** Sends `form` as a press of its button would. Its own script hears it, and has it go nowhere, as every form here does. */
export function submit(form) {
  if (form.requestSubmit) form.requestSubmit();
  else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}
