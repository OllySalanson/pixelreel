(() => {
  const said = [], from = Date.now(), tell = (what) => { said.push(`${((Date.now() - from) / 1000).toFixed(1)} ${what}`); document.documentElement.dataset.speech = said.join(' | '); };
  const S = window.SpeechRecognition;
  tell(`own members: ${Object.getOwnPropertyNames(S)} / ${Object.getOwnPropertyNames(S.prototype)}`);
  for (const local of [true, false]) S.available?.({ langs: ['en-GB'], processLocally: local }).then((v) => tell(`available ${local}: ${v}`), (e) => tell(`available ${local} threw ${e.name} ${e.message}`));
  addEventListener('click', () => {
    const r = new S(); r.lang = 'en-GB'; r.continuous = true; r.interimResults = true;
    tell(`processLocally ${r.processLocally}`);
    for (const e of ['start', 'audiostart', 'soundstart', 'speechstart', 'speechend', 'soundend', 'audioend', 'result', 'nomatch', 'error', 'end']) r.addEventListener(e, (x) => tell(`${e} ${x.error ?? ''} ${x.message ?? ''} ${x.results ? [...x.results].map((q) => q[0].transcript).join('/') : ''}`));
    try { r.start(); tell('started'); } catch (e) { tell(`start threw ${e.name} ${e.message}`); }
  }, { once: true });
})();
