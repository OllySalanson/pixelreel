import { writeFileSync } from 'node:fs';
const out = process.argv[2], wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), NAMES = { 8791: 'before', 8792: 'now' };
const say = async (method, path, body) => { const res = await fetch(`http://127.0.0.1:4455${path}`, { method, headers: { 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }), { value } = await res.json(); if (value?.error) throw new Error(`${value.error}: ${value.message}`.slice(0, 200)); return value; };
const { sessionId, capabilities } = await say('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'firefox', 'moz:firefoxOptions': { binary: process.env.FOX, args: ['-headless'], prefs: { 'media.autoplay.default': 0 } } } } });
console.log('in', capabilities.browserName, capabilities.browserVersion);
const at = `/session/${sessionId}`, run = (code, ...args) => say('POST', `${at}/execute/sync`, { script: code, args }), shot = async (name) => writeFileSync(`${out}/${name}.png`, Buffer.from(await say('GET', `${at}/screenshot`), 'base64'));
const size = async (width, height) => { await say('POST', `${at}/window/rect`, { width, height }); const [w, h] = await run('return [innerWidth, innerHeight]'); await say('POST', `${at}/window/rect`, { width: width + width - w, height: height + height - h }); };
const until = async (code, ms = 60000) => { for (const t = Date.now(); Date.now() - t < ms;) { if (await run(code).catch(() => false)) return true; await wait(300); } return false; };
const seen = 'const b = (s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }; return JSON.stringify({ inner: [innerWidth, innerHeight], at: document.querySelector(".reel")?.pixelreel?.player?.index ?? null, playing: document.querySelector(".reel")?.pixelreel?.player?.playing ?? null, wide: document.documentElement.scrollWidth, short: document.documentElement.dataset.short !== undefined, picture: b(".reel canvas"), words: b(".reel-cap"), keys: b(".reel-keys"), big: b(".reel-big"), box: b(".watch-pair > .mynotes"), send: b(".watch-foot [data-send-it]"), headline: b("h1") });';
for (const port of [8791, 8792]) for (const [w, h] of [[1366, 650], [1280, 800], [820, 1000]]) {
  const name = `${NAMES[port]}-${w}x${h}`;
  try {
    await size(w, h);
    await say('POST', `${at}/url`, { url: `http://localhost:${port}/` }); await run('try { localStorage.clear(); sessionStorage.clear(); localStorage.setItem("pixelreel-count", "off"); } catch (e) {}');
    await say('POST', `${at}/url`, { url: `http://localhost:${port}/?r=${w}` }); await wait(900); await shot(`${name}-home`);
    await run('const b = document.querySelector("#make textarea"); b.value = "why has my gas bill gone up"; b.dispatchEvent(new Event("input", { bubbles: true })); [...document.querySelectorAll("#make button")].find((x) => /^\\s*Make it/.test(x.textContent)).click();');
    if (!await until('return location.pathname.startsWith("/r/")')) throw new Error('no reel begun');
    await wait(3500); console.log(name, 'wait', await run(seen)); await shot(`${name}-wait`);
    await until('const r = document.querySelector(".reel"); return Boolean(r && r.pixelreel && r.pixelreel.player && !r.pixelreel.coming)');
    const press = async (what) => { const found = await say('POST', `${at}/element`, { using: 'css selector', value: what }); await say('POST', `${at}/element/${Object.values(found)[0]}/click`, {}).catch(() => console.log(name, 'plays by itself')); };
    await press('.reel-big'); await wait(5000);
    console.log(name, 'made', await run(seen)); await shot(`${name}-made`);
    const url = await run('return location.href.split("#")[0]');
    await run('localStorage.removeItem("pixelreel-mine")'); await say('POST', `${at}/url`, { url }); await wait(1800); await press('.reel-big'); await wait(5000);
    console.log(name, 'sent', await run(seen)); await shot(`${name}-sent`);
  } catch (err) { console.log(name, 'STOPPED', err.message); }
}
await say('DELETE', at);
