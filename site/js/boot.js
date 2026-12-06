// Runs before the page is drawn, so that nothing jumps once it is. It puts back the comfort
// settings chosen last time (see comfort.js), says whether this device has reels of its own,
// and keeps the bar across the top on one row.
{
  const root = document.documentElement;
  try {
    const saved = JSON.parse(localStorage.getItem('pixelreel-comfort') || '{}');
    for (const key of ['font', 'size', 'space', 'paper', 'motion', 'pace', 'words', 'ruler', 'aloud']) {
      if (typeof saved[key] === 'string' && /^[a-z0-9]{1,16}$/.test(saved[key])) root.dataset[key] = saved[key];
    }
  } catch {
    // nothing saved, or nowhere to save it: the page keeps its usual look
  }
  // Whether this device has reels of its own that are still kept (Your reels, mine.js), so the
  // home page greets someone coming back with the way to them from the first moment, rather
  // than changing its words once the scripts have run.
  try {
    const mine = JSON.parse(localStorage.getItem('pixelreel-mine') || '[]');
    if (Array.isArray(mine) && mine.some((reel) => typeof reel?.id === 'string' && !(typeof reel.expires === 'string' && Date.parse(reel.expires) <= Date.now()))) root.dataset.mine = 'yes';
  } catch {
    // nothing kept: a first visit
  }
  // Whether the browser has a voice, for what reads the page aloud (aloud.js): said here, before
  // the page is drawn, so that "Read this page to me" is there from the start, rather than
  // appearing once the scripts have run and pushing everything under it down. Without the
  // scripts, or a voice, site.css keeps it out of sight.
  if (globalThis.speechSynthesis && globalThis.SpeechSynthesisUtterance) root.dataset.speech = 'yes';

  // The bar across the top. Bigger letters and wider typefaces need more room than a fixed
  // rule can know, so this measures: it lets go of one thing at a time (site.css says what
  // goes at each step, under "the bar across the top") until what is left sits on one row.
  const STEPS = 9;
  const fit = () => {
    const bar = document.querySelector('.top-in');
    if (!bar) return;
    const oneRow = () => {
      const shown = [...bar.children].filter((el) => el.offsetWidth > 0);
      return shown.every((el) => el.offsetTop < shown[0].offsetTop + shown[0].offsetHeight);
    };
    for (let step = 0; step <= STEPS; step++) {
      if (step) bar.dataset.tight = String(step); else delete bar.dataset.tight;
      if (oneRow()) break;
    }
  };
  // First as soon as the bar has been read, which is when what follows it is there. The
  // stylesheet is in by then: it comes before this script, which waits for it.
  const read = new MutationObserver(() => {
    if (!document.getElementById('main')) return;
    read.disconnect();
    fit();
  });
  read.observe(root, { childList: true, subtree: true });
  // Then whenever the room or the letters change.
  addEventListener('resize', fit);
  document.fonts?.addEventListener('loadingdone', fit);
  new MutationObserver(fit).observe(root, { attributes: true, attributeFilter: ['data-font', 'data-size'] });
}
