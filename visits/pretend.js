(() => {
  const kind = document.documentElement.dataset.pretend, was = window.fetch, open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  localStorage.setItem('pixelreel-count', 'off');
  const Context = window.AudioContext; window.AudioContext = class extends Context { constructor(...a) { super(...a); window.seen.context = this; } };
  window.seen = { asks: 0, log: [], tracks: [], kind };
  navigator.mediaDevices.getUserMedia = async (how) => { let stream; try { stream = await open(how); } catch (err) { window.seen.fault = `${err.name}: ${err.message}`; throw err; } window.seen.tracks.push(...stream.getTracks()); return stream; };
  window.fetch = async (url, init) => {
    if (!String(url).endsWith('/hear')) return was(url, init);
    const s = window.seen, n = ++s.asks, busy = (s.kind === 'one busy' && n === 3) || (s.kind === 'all busy' && n >= 3);
    await new Promise((ok) => setTimeout(ok, 250));
    if (busy) return new Response('{"error":"busy"}', { status: 503 });
    if (s.kind === 'quiet') { if (init.body.byteLength < (s.most ?? 0) / 2) s.over = true; s.most = Math.max(s.most ?? 0, init.body.byteLength); }   // cut at a pause: what comes after it is the empty room
    const said = s.kind === 'quiet' ? (s.over ? '' : 'why is my tomato plant yellow') : ['why', 'is', 'my', 'tomato', 'plant', 'yellow'].slice(0, Math.max(1, Math.round(init.body.byteLength / 32000 * 1.2))).join(' ');
    return new Response(JSON.stringify({ text: said }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  setInterval(() => window.seen.log.push([Date.now(), document.hidden, window.seen.tracks.filter((t) => t.readyState === 'live').length, window.seen.asks, document.getElementById('mynotes-says').textContent, document.getElementById('mynotes-mic').title]), 250);
})();
