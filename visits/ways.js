// Two ways for a cartoon's keys, put on the real page as it opens: html[data-way] says which
(way) => {
  if (!way) return;
  const px = (rows) => `<svg class="w-ico" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true"><path d="${rows.flatMap((r, y) => [...r].map((c, x) => (c === 'X' ? `M${x} ${y}h1v1h-1z` : ''))).join('')}"/></svg>`;
  const PLAY = px(['XX......', 'XXXX....', 'XXXXXX..', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXX..', 'XXXX....', 'XX......']), PAUSE = px(['XXX..XXX', 'XXX..XXX', 'XXX..XXX', 'XXX..XXX', 'XXX..XXX', 'XXX..XXX', 'XXX..XXX', 'XXX..XXX']);
  const AGAIN = px(['..XXXX.X', '.XX..XXX', 'XX...XXX', 'XX......', 'XX.....X', 'XX....XX', '.XX..XX.', '..XXXX..']), ON = px(['XX....XX', 'XXXX..XX', 'XXXXX.XX', 'XXXXXXXX', 'XXXXXXXX', 'XXXXX.XX', 'XXXX..XX', 'XX....XX']), BACK = px(['XX....XX', 'XX..XXXX', 'XX.XXXXX', 'XXXXXXXX', 'XXXXXXXX', 'XX.XXXXX', 'XX..XXXX', 'XX....XX']);
  const css = `
  .w-ico { fill: currentColor; width: 1.25rem; height: 1.25rem; flex: none; }
  html[data-way] .reel:not(.is-full) .reel-full, html[data-way] .reel:not(.is-full) .reel-sound { position: static !important; flex: 0 0 3rem !important; width: 3rem !important; min-width: 0 !important; height: auto !important; min-height: 2.75rem !important; padding: 0 !important; margin: 0 !important; display: grid !important; place-items: center !important; background: #0b1220 !important; color: var(--cream) !important; border: 0; box-shadow: inset var(--u) 0 0 0 var(--frame) !important; opacity: 1 !important; pointer-events: auto !important; visibility: visible !important; }
  html[data-way] .reel-sound > span { font-size: 0 !important; line-height: 0 !important; } html[data-way] .reel-sound .ico { width: 1.5rem !important; height: 1.5rem !important; margin: 0 !important; } html[data-way] .reel-full .ico { width: 1.25rem !important; height: 1.25rem !important; }
  html[data-way] .w-bar { display: flex !important; flex-flow: row nowrap !important; gap: 0 !important; padding: 0 !important; margin: 0 !important; border: 0 !important; border-block: var(--u) solid var(--frame) !important; background: #0b1220; min-height: 0 !important; visibility: visible !important; position: relative; }
  html[data-way] .w-bar, html[data-way] .w-bar > *, html[data-way] .w-bar > * > .on, html[data-way] .w-bar .ico, html[data-way] .w-bar .w-ico, html[data-way] .w-bar .reel-seek * { visibility: visible !important; } html[data-way] .w-bar button > span:not(.on), html[data-way] .w-bar .reel-full .ico:not(.on) { display: none !important; }
  html[data-way] .w-bar > .reel-seek { flex: 1 1 0 !important; height: auto !important; min-height: 2.75rem; margin: 0 !important; border: 0 !important; }
  html[data-way] .reel:not(.is-full) { display: flex !important; flex-direction: column; } html[data-way] .reel-screen { order: 1; } html[data-way] .w-bar { order: 2; } html[data-way] .reel-cap { order: 3; } html[data-way] .reel-turn { order: 5; } html[data-way] .reel > .reel-keys:not(.w-bar) { order: 4; }
  html[data-way][data-short] .watch .reel:not(.is-full) { display: grid !important; grid-template-rows: auto minmax(0, 1fr) auto !important; }
  html[data-way][data-short] .watch .reel:not(.is-full) > .reel-screen { grid-area: 1 / 1 / 3 / 2 !important; } html[data-way][data-short] .watch .reel:not(.is-full) > .w-bar { grid-area: 3 / 1 !important; border-bottom: 0 !important; }
  html[data-way] .reel:not(.is-full) .reel-play > span { display: inline-flex; align-items: center; gap: 0.7rem; } html[data-way] .reel-words .by-keys { visibility: hidden; }
  html[data-way][data-short] .watch .reel:not(.is-full) .reel-words p { font-size: 1.75rem !important; line-height: 1.35 !important; }
  /* 1: on the picture */
  html[data-way="1"] .reel:not(.is-full) .reel-big:not([hidden]) { display: inline-flex !important; visibility: visible !important; left: calc(var(--u) * 4) !important; right: auto !important; top: auto !important; bottom: calc(var(--u) * 5) !important; transform: none !important; min-height: 3.25rem !important; padding: 0.4rem 1.1rem 0.5rem 1rem !important; gap: 0.7rem !important; font-size: 1.375rem !important; }
  html[data-way="1"] .reel-screen > .reel-turn { display: none !important; } html[data-way="1"] .reel.end-shown:not(.is-full) .reel-screen > .reel-turn { display: flex !important; position: absolute; z-index: 4; left: calc(var(--u) * 4); bottom: calc(var(--u) * 5); width: auto; margin: 0 !important; padding: 0 !important; gap: calc(var(--u) * 4); border: 0 !important; background: none !important; }
  html[data-way="1"] .reel-screen > .reel-turn > button, html[data-way="1"] .reel-screen > .reel-turn > a { flex: none !important; min-height: 3.25rem !important; padding: 0.4rem 1.1rem 0.5rem !important; font-size: 1.1875rem !important; }
  html[data-way="1"]:not([data-short]) .reel-big::after { content: none !important; }
  html[data-way="1"] .reel-big::after { content: attr(data-long); font-weight: 500; font-size: 1.0625rem; } html[data-way="1"] .reel-big .ico { width: 1.1rem !important; height: 1.25rem !important; }
  html[data-way="1"] .reel:not(.is-full) .reel-play { flex: 0 0 3.5rem !important; min-width: 0 !important; width: 3.5rem; min-height: 2.75rem !important; padding: 0 !important; margin: 0 !important; font-size: 0 !important; display: grid !important; place-items: center; box-shadow: inset calc(var(--u) * -1) 0 0 0 var(--frame) !important; color: #141b2d !important; background: var(--gold) !important; }
  html[data-way="1"] .reel:not(.is-full):is(.big-shown, .end-shown) .reel-play { color: var(--cream) !important; background: #0b1220 !important; } html[data-way="1"] .reel-play > .on::before, html[data-way="1"] .reel-play > .on::after { content: none !important; }
  html[data-way="1"] :is(.reel-back, .reel-next) { display: none !important; } html[data-way="1"][data-short] .watch .reel:not(.is-full) > .reel-cap { grid-row: 1 / 3 !important; }
  /* 2: one key under the thumb */
  html[data-way="2"] .reel-big { display: none !important; }
  html[data-way="2"] .reel:not(.is-full) > .reel-keys { display: grid !important; grid-template-columns: 3.25rem minmax(0, 1fr) 3.25rem !important; gap: calc(var(--u) * 3) !important; min-height: 0 !important; }
  html[data-way="2"] .reel:not(.is-full) > .reel-keys > button { display: inline-grid !important; min-width: 0 !important; min-height: 3.5rem !important; padding: 0.3rem !important; place-items: center; font-size: 1.375rem !important; grid-column: auto !important; }
  html[data-way="2"] .reel:not(.is-full) > .reel-keys > :is(.reel-back, .reel-next) { font-size: 0 !important; line-height: 0 !important; align-content: center !important; } html[data-way="2"] .reel.big-shown:not(.is-full) > .reel-keys > :is(.reel-back, .reel-next) { display: none !important; } html[data-way="2"] .reel.big-shown:not(.is-full) > .reel-keys > .reel-play { grid-column: 1 / -1 !important; }
  html[data-way="2"] .reel:not(.is-full) > .reel-keys > .reel-play { color: #141b2d !important; background: var(--gold) !important; font-weight: 800; box-shadow: 0 calc(var(--u) * -1) 0 0 #05080f, calc(var(--u) * -1) 0 0 0 #05080f, var(--u) 0 0 0 #05080f, 0 var(--u) 0 0 var(--gold-lip), calc(var(--u) * -1) var(--u) 0 0 #05080f, var(--u) var(--u) 0 0 #05080f, 0 calc(var(--u) * 2) 0 0 #05080f !important; }
  html[data-way="2"] .reel-play > .on::before { content: none !important; } html[data-way="2"] .reel-play > .on::after { content: attr(data-long) !important; visibility: visible !important; min-width: 0 !important; margin: 0 !important; font-weight: 500; font-size: 1.0625rem; }
  html[data-way="2"] .reel.is-playing .reel-play > .on::after, html[data-way="2"] .reel:not(.big-shown) .reel-play > .on::after { content: none !important; }`;
  const set = () => {
    document.documentElement.dataset.way = way; const sheet = new CSSStyleSheet(); sheet.replaceSync(css); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    const reel = document.querySelector('main .reel'); if (!reel) return;
    const f = (s) => reel.querySelector(s.replace(':scope', 'main .reel')) ?? null, keys = f('.reel-keys'), screen = f('.reel-screen'), play = f('.reel-play');
    const bar = way === '1' ? keys : document.createElement('div'); bar.classList.add('w-bar'); screen.after(bar);
    bar.append(...(way === '1' ? [play] : []), f('.reel-seek'), f('.reel-sound'), f('.reel-full')); if (way === '1') bar.append(f('.reel-back'), f('.reel-next'));
    [PLAY, PAUSE, AGAIN].forEach((ico, i) => play.children[i].insertAdjacentHTML('afterbegin', ico));
    for (const [s, ico, name] of [['.reel-back', BACK, 'The scene before'], ['.reel-next', ON, 'The next scene']]) { const el = f(s); el.setAttribute('aria-label', name); el.insertAdjacentHTML('afterbegin', ico); }
    const long = () => { const said = play.children[0].dataset.long; if (said) f('.reel-big').dataset.long = said; }; new MutationObserver(long).observe(play, { subtree: true, attributes: true }); long(); dispatchEvent(new Event('resize'));
    if (way === '1') new MutationObserver(() => { const turn = f(':scope > .reel-turn'); if (turn) screen.append(turn); }).observe(reel, { childList: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', set); else set();
}
