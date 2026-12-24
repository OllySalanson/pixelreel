// What real Firefox has for hearing, and what each way of it does
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), at = 'http://127.0.0.1:4444';
const ask = async (path, method = 'GET', body) => { const res = await fetch(at + path, { method, headers: { 'content-type': 'application/json' }, ...(method === 'POST' ? { body: JSON.stringify(body ?? {}) } : {}) }), { value } = await res.json(); if (value?.error) throw new Error(`${value.error}: ${String(value.message).slice(0, 300)}`); return value; };
for (const prefs of [{}, { 'media.navigator.streams.fake': true, 'media.navigator.permission.disabled': true, 'permissions.default.microphone': 1 }]) {
  const made = await ask('/session', 'POST', { capabilities: { alwaysMatch: { browserName: 'firefox', 'moz:firefoxOptions': { prefs } } } }), id = made.sessionId, go = (p, m, b) => ask(`/session/${id}${p}`, m, b);
  console.log('FF', made.capabilities.browserVersion, JSON.stringify(prefs));
  await go('/timeouts', 'POST', { script: 30000 }); await go('/url', 'POST', { url: 'http://localhost:8803/' }); await wait(1500);
  const js = (body) => go('/execute/async', 'POST', { script: `const done = arguments[0], w = window.wrappedJSObject ?? window; (async () => { ${body} })().then((v) => done(JSON.stringify(v)), (e) => done('threw ' + e.name + ': ' + e.message));`, args: [] });
  console.log('FF has', await js("return { speech: typeof w.SpeechRecognition, webkit: typeof w.webkitSpeechRecognition, gum: typeof navigator.mediaDevices?.getUserMedia, worklet: typeof w.AudioWorkletNode, secure: isSecureContext };"));
  console.log('FF gum', await js("const s = await Promise.race([navigator.mediaDevices.getUserMedia({ audio: true }), new Promise((ok) => setTimeout(() => ok(null), 6000))]); return s ? s.getTracks().map((t) => t.label + ' ' + t.readyState) : 'nothing in 6 s';"));
  console.log('FF context', await js("const c = new AudioContext(); const r = await Promise.race([c.resume().then(() => 'resumed'), new Promise((ok) => setTimeout(() => ok('not in 5 s'), 5000))]); return r + ' ' + c.state;"));
  // pressed as somebody would, with what its own script is told
  await go('/execute/sync', 'POST', { script: `const s = document.createElement('script'); s.src = document.querySelector('script[src*="/site/js/"]').src.replace(/[^/]+$/, 'ffspy.js'); document.head.append(s);`, args: [] }); await wait(800);
  const mic = Object.values(await go('/element', 'POST', { using: 'css selector', value: '#mynotes-mic' }))[0];
  console.log('FF mic', await go(`/element/${mic}/attribute/title`), await go(`/element/${mic}/displayed`));
  await go(`/element/${mic}/click`, 'POST', {});
  for (const s of [1, 5, 10]) { await wait(s * 1000); console.log('FF after', s, await js("return { heard: w.heard, title: document.getElementById('mynotes-mic').title, says: document.getElementById('mynotes-says').textContent, box: document.getElementById('mynotes-box').value };")); }
  await fetch(`${at}/session/${id}`, { method: 'DELETE' });
}
process.exit(0);
