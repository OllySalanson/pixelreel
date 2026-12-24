// A real tab turned to, half a minute of nothing new, a busy moment, and a busy day: does the microphone stop, and what is said
import { writeFileSync } from 'node:fs';
const out = process.argv[2], wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const ask = async (url, method = 'GET', body) => { const res = await fetch(url, { method, headers: { 'content-type': 'application/json' }, ...(method === 'POST' ? { body: JSON.stringify(body ?? {}) } : {}) }), { value } = await res.json(); if (value?.error) throw new Error(`${value.error}: ${String(value.message).slice(0, 200)}`); return value; };
const ENGINES = {
  firefox: { at: 'http://127.0.0.1:4444', caps: { browserName: 'firefox', 'moz:firefoxOptions': { prefs: { 'media.navigator.streams.fake': true, 'media.navigator.permission.disabled': true, 'media.autoplay.default': 0 } } } },
  'chrome as Brave': { at: 'http://127.0.0.1:4445', caps: { browserName: 'chrome', 'goog:chromeOptions': { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--no-sandbox', '--no-first-run'] } } }
};
/** In the page: the microphone's own track kept to be looked at, and the service's answers pretended. */
const PRETEND = `
  const [kind] = arguments, was = window.fetch, open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  localStorage.setItem('pixelreel-count', 'off');
  window.seen = { asks: 0, log: [], tracks: [], kind };
  navigator.mediaDevices.getUserMedia = async (how) => { const stream = await open(how); window.seen.tracks.push(...stream.getTracks()); return stream; };
  window.fetch = async (url, init) => {
    if (!String(url).endsWith('/hear')) return was(url, init);
    const s = window.seen, n = ++s.asks, busy = (s.kind === 'one busy' && n === 3) || (s.kind === 'all busy' && n >= 3);
    await new Promise((ok) => setTimeout(ok, 250));
    if (busy) return new Response('{"error":"busy"}', { status: 503 });
    if (s.kind === 'quiet') { if (init.body.byteLength < (s.most ?? 0)) s.over = true; s.most = Math.max(s.most ?? 0, init.body.byteLength); }   // cut at a pause: what comes after it is the empty room
    const said = s.kind === 'quiet' ? (s.over ? '' : 'why is my tomato plant yellow') : ['why', 'is', 'my', 'tomato', 'plant', 'yellow'].slice(0, Math.max(1, Math.round(init.body.byteLength / 32000 * 1.2))).join(' ');
    return new Response(JSON.stringify({ text: said }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  setInterval(() => window.seen.log.push([Date.now(), document.hidden, window.seen.tracks.filter((t) => t.readyState === 'live').length, window.seen.asks, document.getElementById('mynotes-says').textContent, document.getElementById('mynotes-mic').title]), 250);
`;
for (const [engine, { at, caps }] of Object.entries(ENGINES)) for (const port of [8793, 8803]) for (const kind of ['tab', 'quiet', 'one busy', 'all busy']) {
  const name = `${engine} ${port === 8793 ? 'before' : 'now'} ${kind}`;
  let id = null;
  try {
    ({ sessionId: id } = await ask(`${at}/session`, 'POST', { capabilities: { alwaysMatch: caps } }));
    const go = (path, method, body) => ask(`${at}/session/${id}${path}`, method, body), run = (script, ...args) => go('/execute/sync', 'POST', { script, args });
    if (engine !== 'firefox') await go('/goog/cdp/execute', 'POST', { cmd: 'Page.addScriptToEvaluateOnNewDocument', params: { source: 'Object.defineProperty(navigator, "brave", { value: {} })' } });
    await go('/url', 'POST', { url: `http://localhost:${port}/` }); await wait(1500);
    await run(PRETEND, kind);
    const mic = Object.values(await go('/element', 'POST', { using: 'css selector', value: '#mynotes-mic' }))[0];
    await go(`/element/${mic}/click`, 'POST', {}); const pressed = Date.now(); await wait(kind === 'quiet' ? 48000 : 5000);
    let turned = null;
    if (kind === 'tab') {
      const [first] = await go('/window/handles'), { handle } = await go('/window/new', 'POST', { type: 'tab' });
      await go('/window', 'POST', { handle }); await go('/url', 'POST', { url: 'about:blank' }); turned = Date.now(); await wait(12000);
      await go('/window', 'POST', { handle: first }); await wait(800);
    } else if (kind !== 'quiet') await wait(7000);
    const { log, value, title } = await run(`return { log: window.seen.log, value: document.getElementById('mynotes-box').value, title: document.getElementById('mynotes-mic').title }`);
    const last = log.filter((l) => l[2]).at(-1), told = log.find((l) => /hear/.test(l[4])), hid = log.find((l) => l[1]);
    console.log(name, `| microphone on until ${last ? ((last[0] - pressed) / 1000).toFixed(1) : 'never'} s after the press, of ${((log.at(-1)[0] - pressed) / 1000).toFixed(1)}`, turned ? `| the other tab at ${((turned - pressed) / 1000).toFixed(1)} s, hidden seen: ${Boolean(hid)}, asked while hidden ${hid ? log.at(-1)[3] - hid[3] : '?'}` : '', `| said "${told?.[4] ?? ''}" ${told ? ((told[0] - pressed) / 1000).toFixed(1) + ' s' : ''}`, `| key "${title}", box "${value}", ${log.at(-1)[3]} asks`);
    writeFileSync(`${out}/${name.replaceAll(' ', '-')}.png`, Buffer.from(await go('/screenshot'), 'base64'));
  } catch (err) { console.log(name, 'STOPPED', err.message.slice(0, 300)); }
  if (id) await fetch(`${at}/session/${id}`, { method: 'DELETE' }).catch(() => {});
}
process.exit(0);
