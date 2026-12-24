// What Firefox's own speech recognition does when it is started: every event it sends, for 40 seconds, with a pretend microphone and with none
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), at = 'http://127.0.0.1:4444';
const ask = async (path, method = 'GET', body) => { const res = await fetch(at + path, { method, headers: { 'content-type': 'application/json' }, ...(method === 'POST' ? { body: JSON.stringify(body ?? {}) } : {}) }), { value } = await res.json(); if (value?.error) throw new Error(`${value.error}: ${String(value.message).slice(0, 300)}`); return value; };
for (const prefs of [{}, { 'media.navigator.streams.fake': true, 'media.navigator.permission.disabled': true, 'permissions.default.microphone': 1 }]) {
  const made = await ask('/session', 'POST', { capabilities: { alwaysMatch: { browserName: 'firefox', 'moz:firefoxOptions': { prefs } } } }), id = made.sessionId, go = (p, m, b) => ask(`/session/${id}${p}`, m, b);
  console.log('SP', made.capabilities.browserVersion, JSON.stringify(prefs));
  await go('/url', 'POST', { url: 'http://localhost:8803/' }); await wait(1200);
  await go('/execute/sync', 'POST', { script: `const s = document.createElement('script'); s.src = document.querySelector('script[src*="/site/js/"]').src.replace(/[^/]+$/, 'ffspeech.js'); document.head.append(s);`, args: [] }); await wait(500);
  const read = () => go('/execute/sync', 'POST', { script: "return document.documentElement.dataset.speech ?? 'nothing'", args: [] });
  console.log('SP has', await read());
  const h1 = Object.values(await go('/element', 'POST', { using: 'css selector', value: 'h1' }))[0]; await go(`/element/${h1}/click`, 'POST', {});
  for (const s of [2, 8, 30]) { await wait(s * 1000); console.log('SP after', s, await read()); }
  await fetch(`${at}/session/${id}`, { method: 'DELETE' });
}
process.exit(0);
