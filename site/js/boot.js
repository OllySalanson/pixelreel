// Runs before the page is drawn, so that nothing jumps once it is. It puts back the comfort
// settings chosen last time (see comfort.js), says whether this device has reels of its own,
// and keeps the bar across the top on one row.
{
  const root = document.documentElement;
  // Typed with the full stop that ended the sentence it was in ("pixelreel.pro."), the page looks right and nothing on it works, as only
  // the site's own address may ask. The service cannot tell, as its host takes the stop off (24 Dec 2026), so the page goes home itself.
  const { protocol, hostname, port, pathname, search, hash } = globalThis.location ?? {};
  if (hostname?.endsWith('.')) location.replace(`${protocol}//${hostname.replace(/\.+$/, '')}${port ? `:${port}` : ''}${pathname}${search}${hash}`);
  // The page's scripts, all asked for now: a browser runs this once the styles before it are in, so they have the line to themselves (scriptsAhead in service/site.mjs)
  for (const link of document.querySelectorAll('link[rel="ahead"]')) link.rel = link.getAttribute('as') ? 'preload' : 'modulepreload';
  // A page and its scripts are of one version, which is in each one's address (service/static.mjs), and a page is loaded anew where
  // they are not: one a browser kept from before pages said theirs (data-code); one of a version that is gone (pixelreelGone,
  // put before this by the service); and one whose script or styles did not come, lost on the way or asked of a copy of the
  // service that has not got them yet. As it was, the new page ran an old script, and its Sign in button did nothing when pressed
  // (23 Dec 2026). Once for each version, and never where that cannot be remembered, so none goes round and round.
  const loadAnew = () => {
    try {
      const code = root.dataset.code ?? 'none';
      if (sessionStorage.getItem('pixelreel-anew') === code) return false;
      sessionStorage.setItem('pixelreel-anew', code);
      location.reload();
      return true;
    } catch {
      return false;   // nowhere to remember it
    }
  };
  if ((!root.dataset.code || globalThis.pixelreelGone) && navigator.onLine !== false) loadAnew();   // with no internet there is no newer one to be had
  // One lost on the way, as a phone goes from the wifi to the street and has no signal for a second: the page was left dead for good,
  // Play saying Starting for ever (24 Dec 2026). It is loaded anew once Pixel Reel can be reached, and meanwhile, or where once
  // was not enough, says so, with a link that does the same (.reload, site.css). So does a page that is not awake by SLOW_MS.
  const SLOW_MS = 20_000, ASK_MS = 1500, REACH_MS = 4000;
  let lost = false;
  const saySo = () => { root.dataset.lost = 'yes'; rests?.(); };   // a key that says One moment. (below) has its own words again beside it
  // a copy of the page at somebody else's address, as Google's "Translate this page" makes, asks for the scripts from there and is
  // rightly refused, so nothing on it works, and loading it anew would only bring the copy again: it says so, and leads here
  const real = () => {
    const own = document.querySelector('link[rel="canonical"]')?.href;
    return own && new URL(own).host !== location.host ? own : '';
  };
  const sayCopy = () => {
    const line = document.querySelector('.reload');
    if (!line) return void addEventListener('DOMContentLoaded', sayCopy, { once: true });   // the page is still being read
    const link = Object.assign(document.createElement('a'), { className: 'whole', href: real(), textContent: 'Open Pixel Reel' });
    line.replaceChildren('This is a copy: its buttons do not work. ', link);
    saySo();
  };
  const reach = async () => {
    try {
      // asked for in the moment the signal comes back, it can hang, neither answered nor refused
      await Promise.race([fetch('/health', { cache: 'no-store' }), new Promise((_, no) => { setTimeout(no, REACH_MS); })]);
      if (!loadAnew()) saySo();
    } catch {
      saySo();
      if (navigator.onLine === false) addEventListener('online', reach, { once: true }); else setTimeout(reach, ASK_MS);
    }
  };
  const didNotCome = () => { if (!lost) { lost = true; kept?.pixelreelPressed(); forget(); if (real()) sayCopy(); else reach(); } };   // no press will be heard now
  setTimeout(() => { if (!root.dataset.ready) saySo(); }, SLOW_MS);
  // its link by itself leaves out the end of the address, where the sign-in link in an email carries its key
  addEventListener('click', (e) => { if (!real() && e.target.closest?.('.reload a')) { e.preventDefault(); location.reload(); } });
  // a script that did not come, or one it imports, says so here and nowhere else; so does one the page fetches as it opens
  addEventListener('error', ({ target }) => {
    if ((target?.localName === 'script' && target.src.includes('/v/')) || (target?.rel === 'stylesheet' && target.href.includes('/v/'))) didNotCome();
  }, true);
  addEventListener('unhandledrejection', ({ reason }) => { if (reason instanceof TypeError && /module/i.test(reason.message)) didNotCome(); });
  // and what went wrong in one that did is kept for came.js, which comes last of all and counts it: `push` is its own from then on
  for (const wrong of ['error', 'unhandledrejection']) addEventListener(wrong, (e) => { const broke = (globalThis.pixelreelBroke ??= []); if (!(broke.length >= 20)) broke.push(e); });
  let left = null;   // how many new reels the account signed in here had left, as last seen (below)
  try {
    const saved = JSON.parse(localStorage.getItem('pixelreel-comfort') || '{}');
    for (const key of ['font', 'size', 'space', 'paper', 'motion', 'pace', 'words', 'ruler', 'aloud']) {
      if (typeof saved[key] === 'string' && /^[a-z0-9]{1,16}$/.test(saved[key])) root.dataset[key] = saved[key];
    }
  } catch {
    // nothing saved, or nowhere to save it: the page keeps its usual look
  }
  // What more reels cost is drawn in pounds, and held back until place.js has said whose money it is to be (site.css, data-costs): on a clock set to London, with no
  // country chosen, that is known already. A second late, it looked like a catch (26 Dec 2026)
  try {
    if (!localStorage.getItem('pixelreel-place') && Intl.DateTimeFormat().resolvedOptions().timeZone === 'Europe/London') root.dataset.place = 'GB';
  } catch {
    // no telling: it is said once place.js has come
  }
  // A phone (or computer) set to dark gets Dark paper, wherever no paper has been chosen in Easier reading: a choice made
  // there always wins. Left cream, the page was the brightest thing on a dark phone, and a browser that darkens pages
  // itself turned the gold buttons' letters pale and the pictures' colours inside out (round P21 on a phone). Dark paper
  // followed is marked as followed, so comfort.js never keeps it as chosen, and it changes as the phone does.
  const dark = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
  let darkened = false;   // by an add-on, on a phone or computer set to light (below)
  const follow = () => {
    let chosen = false;
    try {
      const { paper } = JSON.parse(localStorage.getItem('pixelreel-comfort') || '{}');
      chosen = typeof paper === 'string' && /^[a-z0-9]{1,16}$/.test(paper);   // as put back above
    } catch {
      // none kept
    }
    // or it was, on a device with nowhere to keep it: it lasts until the page is closed
    if (chosen || (root.dataset.paper && !root.dataset.paperFrom)) delete root.dataset.paperFrom;
    else if (dark?.matches || darkened) Object.assign(root.dataset, { paper: 'night', paperFrom: 'phone' });
    else if (root.dataset.paperFrom) { delete root.dataset.paper; delete root.dataset.paperFrom; }
  };
  // the phone's own bar over the page in the colour of the site's bar under it: the morning's sky (--sky in site.css), or
  // night on Dark paper. Left night, it stood as a dark strip over the sky
  const over = () => document.querySelector('meta[name="theme-color"]');
  const toolbar = () => { const bar = over(), colour = root.dataset.paper === 'night' ? '#0b1220' : '#8bcff5'; if (bar && bar.content !== colour) bar.setAttribute('content', colour); };
  follow();
  toolbar();
  dark?.addEventListener?.('change', () => { follow(); dispatchEvent(new Event('comfort')); });   // the pictures drawn again on it
  addEventListener('comfort', () => { follow(); toolbar(); });   // a choice put back with Put it all back: the phone's again
  // Letters chosen other than the usual ones: the page is shown once they are here, or after a
  // second without them. They were asked for only as the page was first drawn, so it was drawn in
  // the browser's own letters and jumped as theirs came, the bar's buttons by a tenth of its
  // width (round 113). Asked for here, they are mostly here by then. (The page's head asks for
  // Lexend, the usual ones, before anything else.)
  const LETTERS = {
    opendyslexic: ['400 1em OpenDyslexic', '700 1em OpenDyslexic'],
    atkinson: ['400 1em "Atkinson Hyperlegible Next"', '700 1em "Atkinson Hyperlegible Next"']
  };
  if (Object.hasOwn(LETTERS, root.dataset.font ?? '') && document.fonts?.load) {
    root.dataset.letters = 'coming';
    const show = () => { delete root.dataset.letters; };
    setTimeout(show, 1000);
    Promise.all(LETTERS[root.dataset.font].map((face) => document.fonts.load(face))).then(show, show);
  }
  // Whether the sound was switched off, the last time it was switched (keepSound, reels.js): the Sound key says so and
  // the words before Play promise none, from the first moment (site.css), and the reel starts quiet (player.js).
  try {
    if (localStorage.getItem('pixelreel-sound') === 'off') root.dataset.sound = 'off';
  } catch {
    // nothing kept: the sound is on
  }
  // Turn sound off, pressed before the player's script has come, is done here, as toggleSound does it (player.js), which finds it so as it wakes. It
  // was lost without a word: somebody in a waiting room pressed it, then Play, and the reel spoke out loud (24 Dec 2026).
  addEventListener('click', (e) => {
    const key = e.target?.closest?.('.reel-sound');
    if (!key || key.disabled || key.closest('.reel').pixelreel) return;
    const off = root.dataset.sound !== 'off';
    if (off) root.dataset.sound = 'off'; else delete root.dataset.sound;
    try {
      if (off) localStorage.setItem('pixelreel-sound', 'off'); else localStorage.removeItem('pixelreel-sound');
    } catch {
      // it lasts as long as the page
    }
  });
  // And so is the speed key's (nextPace, player.js): the next of the speeds it holds, in its order, kept with what Easier reading keeps
  addEventListener('click', (e) => {
    const key = e.target?.closest?.('.reel-speed');
    if (!key || key.disabled || key.closest('.reel').pixelreel) return;
    const paces = [...key.querySelectorAll('[data-pace]')].map((one) => one.dataset.pace), at = paces.indexOf(root.dataset.pace);
    const pace = paces[((at < 0 ? paces.indexOf('usual') : at) + 1) % paces.length];
    if (pace === 'usual') delete root.dataset.pace; else root.dataset.pace = pace;
    try {
      const kept = { ...JSON.parse(localStorage.getItem('pixelreel-comfort') || '{}'), pace };
      if (pace === 'usual') delete kept.pace;
      if (Object.keys(kept).length) localStorage.setItem('pixelreel-comfort', JSON.stringify(kept)); else localStorage.removeItem('pixelreel-comfort');
    } catch {
      // as above
    }
  });
  // Whether this device has reels of its own (Your reels, mine.js), so the
  // home page greets someone coming back with the way to them from the first moment, rather
  // than changing its words once the scripts have run.
  try {
    const mine = JSON.parse(localStorage.getItem('pixelreel-mine') || '[]');
    const kept = Array.isArray(mine) ? mine.filter((reel) => typeof reel?.id === 'string') : [];
    if (kept.length) root.dataset.mine = 'yes';
    // and whether one of them was made here: whoever has only been sent one has still to hear that no sign-up is wanted to start
    if (kept.some((reel) => reel.key || reel.made)) root.dataset.begun = 'yes';
    // and whether there are so many that Your reels has a line to find one by (FIND_FROM, mine.js): there from the first too
    if (kept.length >= 7) root.dataset.many = 'yes';
    // And whether the reel this page is for (/r/<id>) was made here: its maker has its key, kept,
    // or in the address the page was opened at, which its script keeps (takeKey, mine.js). From
    // the first moment, its page's box asks them more about it, with Make a simpler one and Make
    // a shorter one under it, where whoever they send it to is offered to make one of their own
    // (watch.js says so again once it wakes).
    const id = /^\/r\/([A-Za-z0-9_-]{22})$/.exec(globalThis.location?.pathname ?? '')?.[1];
    // (or on no list, as it showed who to ring: AWAY, mine.js)
    const away = JSON.parse(localStorage.getItem('pixelreel-mine-away') || '[]');
    if (id && ([...mine, ...(Array.isArray(away) ? away : [])].some((reel) => reel?.id === id && reel.key) || new URLSearchParams(location.hash.slice(1)).has('key'))) root.dataset.made = 'yes';
  } catch {
    // nothing kept: a first visit
  }
  // Whether this page's reel (/r/<id>, or a question's own, /watch/<name>) had its poster pressed a moment ago, to play it (askToPlay,
  // reels.js): its big Play is kept out of sight from the first, rather than drawn for a third of
  // a second and gone as the reel starts. watch.js takes the mark off as soon as the reel starts,
  // or cannot start by itself; so does this, in case that script never comes.
  try {
    const id = /^\/(?:r|watch)\/([A-Za-z0-9_-]+)$/.exec(globalThis.location?.pathname ?? '')?.[1];
    const asked = JSON.parse(sessionStorage.getItem('pixelreel-play') || 'null');
    if (id && asked?.id === id && Date.now() - asked.at < 15000) {
      root.dataset.asked = 'play';
      if (asked.by === 'idea') root.dataset.idea = '';   // pressed in the front page's box, which is counted by itself (answer.js)
      setTimeout(() => { delete root.dataset.asked; }, 3000);
    }
  } catch {
    // nothing asked
  }
  // On the home page, whether it is only on the way to a reel: one of the site's own questions was pressed on the examples' wall a moment ago (WALL_ASKED,
  // examples.js). What was pressed stays in sight, big, in the dark (site.css), rather than this page for a second and gone. notes.js takes the mark off
  // where its reel cannot be played at once; so does this, in case that script never comes.
  try {
    const asked = globalThis.location?.pathname === '/' && JSON.parse(sessionStorage.getItem('pixelreel-asked:wall') || 'null');
    if (asked && Date.now() - asked.at < 15000 && /^[a-z0-9-]+$/.test(asked.words[1] ?? '')) {
      root.dataset.curtain = 'wall';
      root.style.setProperty('--way-film', `url("/site/art/film-${asked.words[1]}.png")`);
      root.style.setProperty('--way-words', JSON.stringify(asked.words[0]));
      setTimeout(() => { delete root.dataset.curtain; }, 8000);
    }
  } catch {
    // nothing asked
  }
  // And whether this device was signed in last, where the front door is on (ACCOUNT_SEEN, door.js, which asks the service as it
  // wakes): the bar says Sign in, or shows a person with a tick, from the first moment, and the bar is fitted to it.
  if (root.dataset.door) {
    try { root.dataset.account = localStorage.getItem('pixelreel-account') === 'in' ? 'in' : 'out'; } catch { root.dataset.account = 'out'; }
    // and how many new reels they had left (REELS_LEFT, door.js, which asks again as it wakes), put on the page as it is read: with
    // none, until more come, the home page says when that is in the place of its box
    // (never as they come back from paying, when what was kept is from before: their plan and count wait for the service, till.js; and
    // how that went, `yes` where it is paid, is the first thing the home page says)
    const paying = /^#paid=([a-z]+)/.exec(globalThis.location?.hash ?? '')?.[1];
    if (paying) root.dataset.paying = paying;
    try {
      const kept = JSON.parse(localStorage.getItem('pixelreel-left') || 'null');
      if (!root.dataset.paying && root.dataset.account === 'in' && kept?.until > Date.now()) left = kept;
      if (left?.none) root.dataset.left = 'none';
      if (left?.paid) root.dataset.paid = 'yes';
      if (left?.more) root.dataset.more = 'yes';   // there is more to buy, and they pay for nothing (markLeft, door.js)
      if (left?.nomore) root.dataset.nomore = 'yes';   // or there is nothing more to buy, so nothing here offers it
      if (left?.late) root.dataset.unpaid = 'yes';   // their card did not pay: said in the place of how many are left
      // nor has a device without an account any left until then (LAST): the page of a reel made here says under its box what the next one asks of them
      if (root.dataset.account === 'out' && Number(localStorage.getItem('pixelreel-last')) > Date.now()) root.dataset.last = 'yes';
    } catch {
      // nothing kept: door.js says
    }
    // This page's reel was made straight after signing in, a moment ago (JOINED, door.js): said over it, this once
    try {
      const joined = sessionStorage.getItem('pixelreel-joined');
      if (joined && globalThis.location?.pathname === `/r/${joined}`) { root.dataset.joined = 'yes'; sessionStorage.removeItem('pixelreel-joined'); }
    } catch {
      // nothing kept: not said
    }
  }
  // Whether the browser has a voice, for what reads the page aloud (aloud.js): said here, before
  // the page is drawn, so that "Read this page to me" is there from the start, rather than
  // appearing once the scripts have run and pushing everything under it down. Without the
  // scripts, or a voice, site.css keeps it out of sight.
  if (globalThis.speechSynthesis && globalThis.SpeechSynthesisUtterance) root.dataset.speech = 'yes';
  // That the scripts are on, so what needs them is there from the start, the button to fill the
  // screen and Send it or Copy link, rather than appearing once they have run and pushing what is under them
  // down (round 108); without them, site.css keeps those out of sight.
  root.dataset.scripts = 'on';
  // And how the box's microphone can hear here, as notes.js will find (speechHere, and canRecord
  // in hearing.js): the browser's own speech recognition, but in Brave and Firefox, or by recording for the
  // service to write down, where its page says the service can (data-mic, site.css). So the
  // microphone is in the line from the start, rather than coming once the scripts have run.
  if (!globalThis.navigator?.brave && !/\bFirefox\//.test(globalThis.navigator?.userAgent) && (globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition)) root.dataset.microphone = 'speech';
  else if (globalThis.navigator?.mediaDevices?.getUserMedia && globalThis.AudioWorkletNode && globalThis.AudioContext) root.dataset.microphone = 'record';

  // The bar across the top. Bigger letters and wider typefaces need more room than a fixed
  // rule can know, so this measures: it lets go of one thing at a time (site.css says what
  // goes at each step, under "the bar across the top") until what is left sits on one row.
  const STEPS = 7;
  const fit = () => {
    const bar = document.querySelector('.top-in');
    if (!bar) return;
    const oneRow = () => {
      const shown = [...bar.children].filter((el) => el.offsetWidth > 0);
      return shown.every((el) => el.offsetTop < shown[0].offsetTop + shown[0].offsetHeight);
    };
    // The name let go of, and then put back as the bar is measured again (somebody's account is known, the letters change), went on being
    // taken for no width at all in Safari 16.4 to 18.1, so all seemed to be on one row, and "Pixel Reel" was printed over "Examples" (24 Dec
    // 2026). Out of the page and in again, it is measured afresh.
    const afresh = (name) => { if (!name) return; name.style.display = 'none'; void name.offsetWidth; name.style.display = ''; };
    // The bar keeps the height it has while the steps are tried: two rows for a moment, as they are, moved the page under it down by a row, and
    // a phone's browser, which keeps the words being read where they are, went down with it and stayed. So on the home page's way up the box
    // came in sight, went again, and Make a reel came and went in the bar as fast as a finger could drag: nobody got up (24 Dec 2026).
    const head = bar.parentElement;
    head.style.height = `${head.getBoundingClientRect().height}px`;
    for (let step = 0; step <= STEPS; step++) {
      if (step) bar.dataset.tight = String(step); else { delete bar.dataset.tight; afresh(bar.querySelector?.('.logo span')); }
      if (oneRow()) break;
    }
    head.style.height = '';
    // and how tall it is then, so that a part of the page a link leads to starts right under it (site.css, section[id]),
    // said before the browser takes a page opened at one of its parts there
    root.style.setProperty('--bar', `${head.getBoundingClientRect().height}px`);
  };
  // First as soon as the bar has been read, which is when what follows it is there. The
  // stylesheet is in by then: it comes before this script, which waits for it.
  const read = new MutationObserver(() => {
    if (!document.getElementById('main')) return;
    read.disconnect();
    // what is left, in its places on the page, as showLeft (door.js) puts it there
    for (const [name, words] of Object.entries(left?.says ?? {})) {
      if (typeof words === 'string' && /^[a-z-]{1,16}$/.test(name)) for (const el of document.querySelectorAll(`[data-${name}]`)) el.textContent = left.turns <= Date.now() ? words.replace(' tomorrow', '') : words;
    }
    if (left?.late) for (const el of document.querySelectorAll('[data-reels-left]')) el.href = '/you';
    fit();
    // and whenever its words change: a browser's translator puts longer ones in, and Examples went to a row of its own under the rest (25 Dec 2026). fit changes no word, so it never answers itself
    const bar = document.querySelector('.top-in');
    if (bar) new MutationObserver(fit).observe(bar, { childList: true, characterData: true, subtree: true });
  });
  read.observe(root, { childList: true, subtree: true });
  // The prices are sent as the first country they are sold in pays them, with every other's (plansHtml, service/member.mjs). Put right as they are read,
  // by the country chosen here, or the one this browser's time is of: in Ohio £1 became $2 as it was looked at, after 14 seconds of pounds on a slow
  // phone (24 Dec 2026). Where that is none of them, none is shown until the service says (till.js), their room kept (site.css).
  if (globalThis.location?.pathname === '/plans') {
    let here = null;
    const priced = new MutationObserver(() => {
      const list = document.querySelector('[data-zones]');
      if (!list) return;
      if (here === null) {
        here = '';
        try {
          const zones = JSON.parse(list.dataset.zones), zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
          let chosen = null;
          try { chosen = localStorage.getItem('pixelreel-place'); } catch { /* nothing kept: by the time, then */ }
          here = Object.keys(zones).find((country) => (chosen ? chosen.slice(0, 2) === country : zones[country].split(' ').includes(zone))) ?? '';
        } catch { /* not to be known here */ }
        if (!here) root.dataset.priced = 'wait';
      }
      for (const plan of here ? list.querySelectorAll('[data-prices]') : []) {
        const says = plan.querySelector('[data-price]'), price = JSON.parse(plan.dataset.prices)[here];
        if (says && says.textContent !== price) says.textContent = price;
      }
    });
    priced.observe(root, { childList: true, subtree: true });
    addEventListener('DOMContentLoaded', () => priced.disconnect());
  }
  // A computer's screen too short for a reel's player one part under another: its picture went no narrower than 32rem,
  // the narrowest its four buttons share a row at, so under about 40rem of the letters chosen the buttons were under the
  // screen's foot (with the biggest letters at 1366 x 650, Back, Pause and Next 125 pixels under it while a reel played:
  // flow round, 16 Dec 2026, Maureen), and more with the roomiest spacing or OpenDyslexic, whose lines are taller. There
  // site.css puts its words and buttons beside its picture. Measured at every one of the 27 settings, with a reel whose
  // words take two lines; in rem, as the letters chosen grow it (a rule of the stylesheet's own measures in the browser's
  // rem, whatever is chosen). With the usual letters at 1366 x 650 it all fits one part under another, the box beside it,
  // which is kept: a fresh marker put the box beside the reel before a bigger picture with it under (Dev, who asks more).
  // Just over this height it fits by giving up a little of the room round its words and buttons (--snug, site.css).
  // A page opened while its reel is made needs up to 5rem more (WAIT_REM): the wait's words and the making's steps under
  // them, and its words' room kept as the reel begins, so nothing moves. With the usual letters at 1366 x 650 its steps
  // were 26 pixels under the foot, and Back, Pause and Next 2 as it played, the frame under them cut (flow round 1216c,
  // Priti). Measured at all 27 settings at 1366 x 650, 0.2 to 4.9rem more than the room a page opened once made is given.
  // A name of two lines even in a small laptop's smaller letters (namedLong in service/site.mjs) needs a line more (NAME_REM).
  // Whoever made the reel has Change the words under its words too (--row, site.css), which the room round them can give with the
  // usual letters, or OpenDyslexic, but not where the lines are further apart as well (ROW_REM).
  // The page of an answer (data-beside) has the answer over its player, so there they stand beside its picture on every such screen: under it, there was room for a picture of 200 pixels.
  const SHORT_REM = 40, WAIT_REM = 5, NAME_REM = 1.65, ROW_REM = 0.9;
  const short = () => {
    const rem = parseFloat(globalThis.getComputedStyle?.(root).fontSize) || 16;
    const room = SHORT_REM + (root.dataset.opened === 'making' ? WAIT_REM : 0) + (root.dataset.named === 'long' ? NAME_REM : 0) + (root.dataset.made && root.dataset.space > 1 ? ROW_REM : 0) + (root.dataset.space === '3' ? 2.5 : 0) + (root.dataset.font === 'opendyslexic' ? 5.5 : 0);
    if (globalThis.innerWidth >= 62 * 16 && innerWidth > innerHeight && (root.dataset.beside !== undefined || innerHeight < room * rem)) root.dataset.short = '';
    else delete root.dataset.short;
    // on a phone that answer pushes the key under the picture off the first screen, so Play is over the picture, as on every other page, and from the first (data-low, site.css):
    // it came with the player's own script, five seconds later on a slow line, with nothing until then to say the picture plays (25 Dec 2026)
    if (root.dataset.beside !== undefined && innerWidth < 62 * 16) root.dataset.low = '';
    else delete root.dataset.low;
  };
  short();
  // Then whenever the room or the letters change, or the space between them, or what the bar holds (somebody signs in or out, has
  // reels here, could buy more or pays, or Make a reel joins it: menu.js): Roomy in Easier reading left Aa on a second row, and held sideways at 844 x 390 the reel's
  // picture under the foot of the screen, until the page was opened again (round P9 on a phone).
  addEventListener('resize', () => { fit(); short(); keepsPlace(); });
  document.fonts?.addEventListener('loadingdone', fit);
  // and once the letters it is set in are here, by asking for them, as Safari does not say when those named in the stylesheet come: a
  // second look at the site had no Examples in the bar, though there was room, measured in the ones that stand in for ours (24 Dec 2026)
  const fitInOurs = () => { if (document.fonts?.load) Promise.all((Object.hasOwn(LETTERS, root.dataset.font ?? '') ? LETTERS[root.dataset.font] : ['700 1em Lexend']).map((face) => document.fonts.load(face))).then(() => { fit(); if (relaid && (scrollY === put || document.querySelector('dialog[open]'))) keepsPlace(true); }, () => {}); };
  fitInOurs();
  // and what somebody is reading stays under the bar as they choose other letters, bigger ones or more room, and again once those letters have come, unless they have read on by then: bigger ones chosen half way down the privacy page left
  // them 2,500 pixels from their line in Chrome and Firefox (25 Dec 2026)
  let relaid = false;
  new MutationObserver((changes = []) => { fit(); short(); relaid = changes.some(({ attributeName }) => ['data-font', 'data-size', 'data-space'].includes(attributeName)); if (relaid) keepsPlace(true); fitInOurs(); }).observe(root, { attributes: true, attributeFilter: ['data-font', 'data-size', 'data-space', 'data-account', 'data-mine', 'data-more', 'data-left', 'data-make'] });

  // A phone turned on its side went to the top of the page, on every page of the site (a real Android, 24 Dec 2026): Chrome keeps its place by whatever stands at
  // the top of the screen, which here is always the bar. So what is being read, under the bar, is remembered as the page comes to rest, and how far down it the
  // line at the bar's edge is; and it is put back there when the page is laid out to another width. A window made narrower keeps its place too.
  let spot = null, put = -1;
  const edge = () => (document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0) + 8;
  const stops = () => {
    if (scrollY === put) return;   // only where it was put back: turned upright again, it is the same words that count
    const line = edge(), under = (one) => { const box = one.getBoundingClientRect(); return box.height > 0 && box.bottom > line; };
    let one = scrollY > 0 && !document.fullscreenElement ? document.elementFromPoint(innerWidth / 2, line) : null;
    while (one?.getBoundingClientRect().height > innerHeight / 2) { const next = [...one.children].find(under); if (!next) break; one = next; }
    const box = one?.getBoundingClientRect();
    spot = box?.height ? { one, part: Math.min(1, Math.max(0, (line - box.top) / box.height)), gap: Math.max(0, box.top - line), wide: innerWidth } : null;
  };
  addEventListener('scrollend', stops);
  addEventListener('click', (e) => { if (e.target?.closest?.('[data-open="comfort"]')) stops(); }, true);   // an older Safari never says that a scroll has ended: as Easier reading is opened, before it lies over the page
  const keepsPlace = (letters = false) => {   // the bar is fitted first, as it may take a second row
    if (!spot || (spot.wide === innerWidth && !letters) || document.fullscreenElement || !spot.one.isConnected) return;
    spot.wide = innerWidth;
    const box = spot.one.getBoundingClientRect();
    if (box.height) scrollBy({ top: box.top + spot.part * box.height - spot.gap - edge(), behavior: 'instant' });
    put = scrollY;
  };

  // The Dark Reader add-on, which darkens every page somebody opens, turns words pale but cannot darken a sky that is a picture:
  // the first words on the site were pale grey on pale blue, and could hardly be read (24 Dec 2026). The site has a dark page of
  // its own, so it is given as soon as the add-on says it has darkened this one, unless a paper has been chosen, and the add-on is
  // asked to leave the page be, by its own lock. Only where it goes over each colour (dynamic): its other ways turn the whole
  // page over, pictures and all, and can be read.
  const darkening = new MutationObserver(() => letBe());
  const letBe = () => {
    if (root.dataset.darkreaderMode !== 'dynamic' || root.dataset.darkreaderScheme !== 'dark') return;
    darkening.disconnect();
    darkened = true;
    dispatchEvent(new Event('comfort'));   // Dark paper, and the pictures drawn again on it
    document.head.append(Object.assign(document.createElement('meta'), { name: 'darkreader-lock' }));
    if (over()) new MutationObserver(toolbar).observe(over(), { attributes: true, attributeFilter: ['content'] });   // as it goes, now and again later, it puts the phone's bar back as it found it, by day
  };
  darkening.observe(root, { attributes: true, attributeFilter: ['data-darkreader-mode', 'data-darkreader-scheme'] });
  letBe();

  // A finger kept on a key till something happens, as on a lift's, or held on the microphone to talk: to a phone's browser half a second is a long press, and
  // no press comes of it. On an Android phone every key did nothing, and a word in it was picked out to be copied (24 Dec 2026). So a key held is pressed as
  // the finger leaves it. A link keeps the long press it has everywhere, which offers to open it beside this page, and so does a box to type in. An iPhone
  // presses a key however long it is held, and says no contextmenu; and where a browser presses it as well, that second press is not one.
  let finger = false, held = null, letGo = -Infinity;
  addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; held = null; }, true);
  addEventListener('contextmenu', (e) => {
    const key = finger ? e.target?.closest?.('button, summary, label, .reel canvas') : null;
    if (!key || key.disabled || (key.control && !/^(?:checkbox|radio)$/.test(key.control.type))) return;
    e.preventDefault();
    held = key;
  }, true);
  addEventListener('pointerup', (e) => {
    const key = held;
    held = null;
    if (!key?.contains(document.elementFromPoint(e.clientX, e.clientY))) return;   // the finger slid off it: it was not meant
    letGo = e.timeStamp;
    key.dispatchEvent(new PointerEvent('click', { bubbles: true, cancelable: true, composed: true, detail: 1, clientX: e.clientX, clientY: e.clientY, pointerType: 'touch' }));
  }, true);
  addEventListener('pointercancel', () => { held = null; }, true);
  addEventListener('click', (e) => { if (e.isTrusted && e.timeStamp - letGo < 500) { letGo = -Infinity; e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  // Get 10, Join or sign in, or a key that opens a panel or puts a question in the box, pressed before the script that hears it has come. On a slow phone they are drawn twelve seconds before, and the press
  // did nothing and said nothing (24 Dec 2026). The last one pressed is kept, says One moment. as `waits` has it, and is pressed as that script wakes
  // (both in onepress.js). But the box's own for a photo opens the list of them at once, as a browser does that only in the press itself, and the box takes
  // what was chosen as it wakes (notes.js). Speak is left as it is: nobody is listened to ten seconds after they pressed.
  // Where the page says it may not be working, with Load it again (saySo), the key says One moment. no longer, as it went on doing for ever: that link is
  // where to go, and has the keyboard. The press is still made if the page wakes after all, but not where its script is known to be lost.
  let kept = null, rests = null;
  // The question ready in the box on a phone is a link, so a press goes to its page at once; that it was pressed is kept here, as this comes first of all: on a slow phone the script of the day's
  // questions is the last to come, and a press before it opened a page that stood still (30 Dec 2026). Opened in a tab of its own, it waits for Play there.
  addEventListener('click', (e) => {
    const idea = e.target?.closest?.('.mynotes-idea');
    if (!idea || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    try { sessionStorage.setItem('pixelreel-play', JSON.stringify({ id: idea.dataset.still, at: Date.now(), by: 'idea' })); } catch { /* it waits for Play */ }
  });
  const loadsAgain = () => document.querySelector('.reload a')?.focus();
  addEventListener('click', (e) => {
    const key = e.target?.closest?.('button[data-choose], button[data-open], button[data-reel], button[data-reels], button[data-starter], #mynotes-file, #mynotes-turn, .mynotes-try-one, #mynotes-make, .today-who, .first-who, button[data-hear], button[data-accent]');
    if (!key || key.pixelreel) return;
    if (lost || (key === kept && root.dataset.lost)) { loadsAgain(); return; }
    if (key === kept) return;
    if (key.id === 'mynotes-make' && !document.getElementById('mynotes-box').value.trim() && !document.getElementById('mynotes-files').files?.length) { document.getElementById('mynotes-box').focus(); return; }   // nothing to make a reel of yet: here is where to write it
    if (key.id === 'mynotes-file') { document.getElementById('mynotes-files').click(); return; }
    kept?.pixelreelPressed();   // another one, pressed before: only one of them is meant
    kept = key;
    const says = document.getElementById(key.dataset.choose !== undefined ? 'plans-says' : key.dataset.open === 'account' ? 'you-out-says' : 'mynotes-try-says');
    const own = [...key.childNodes], seen = !says?.classList.contains('sr-only');
    key.pixelreelPressed = () => { kept = null; delete key.pixelreelPressed; rests?.(); };
    if (root.dataset.lost) { loadsAgain(); return; }
    if (key.matches('.btn:not([data-accent])')) {   // one that is a word or two among others blinks instead (site.css): there is no room for more
      Object.assign(key.style, { width: `${key.offsetWidth}px`, height: `${key.offsetHeight}px` });
      key.replaceChildren('One moment.');
    }
    key.classList.add('is-pressed');
    if (says) { says.classList.add('sr-only'); says.textContent = 'One moment.'; }
    rests = () => {
      rests = null;
      key.replaceChildren(...own);
      key.classList.remove('is-pressed');
      Object.assign(key.style, { width: '', height: '' });
      if (says) { says.classList.toggle('sr-only', !seen); says.textContent = ''; }
    };
  });

  // Play pressed before the player's script has come. On a slow phone line it is drawn seconds before, and the press did
  // nothing and said nothing (23 Dec 2026). It is kept on its player, which plays as soon as its reel has come (playPressed,
  // player.js), and its big Play says so meanwhile (PRESSED, player.js). The sound is started here, silently, in the press
  // itself: an iPhone lets the reel talk later only so. A player that is awake keeps its own presses.
  let early = null;
  const startsSoon = (reel, on) => {
    reel.classList.toggle('is-pressed', on);
    reel.querySelector('.reel-big').lastElementChild.textContent = on ? 'Starting' : 'Play';
    reel.querySelector('.reel-live').textContent = on ? 'Starting. It plays as soon as it is here.' : '';
  };
  const forget = () => {
    if (early && !early.pixelreel) { startsSoon(early, false); delete early.pixelreelPressed; }
    early = null;
  };
  addEventListener('click', (e) => {
    const reel = e.target?.closest?.('.reel-big, .reel-play, .reel-screen canvas')?.closest('main .reel');
    if (!reel || reel === early || reel.pixelreel || reel.matches('.is-waiting, .is-sorry')) return;
    forget();   // another reel on the page, pressed before: only one of them talks
    early = reel;
    const audio = new Audio('/site/art/silence.mp3');
    audio.play()?.catch(() => {});
    reel.pixelreelPressed = audio;
    startsSoon(reel, true);
  });
  // the scripts did not come: nothing is starting
  addEventListener('error', (e) => { if (e.target?.type === 'module') forget(); }, true);

  // Watch the answer too, by a press or by Enter in the box. It is off in the page as it comes, for a browser that runs no scripts, and a question typed, or a
  // photo given, and it pressed came to nothing until the box was awake, without a word (24 Dec 2026). It is on from the moment it is read.
  const turnOn = () => { const make = document.querySelector('.mynotes[data-first] #mynotes-make, .strip-box #mynotes-make'); if (make) make.disabled = false; return Boolean(make); };
  if (!turnOn()) {
    const comes = new MutationObserver(() => { if (turnOn()) comes.disconnect(); });
    comes.observe(root, { childList: true, subtree: true });
    addEventListener('DOMContentLoaded', () => comes.disconnect());
  }
  // What is typed before the box is awake was on the page and nowhere else, so the page loaded again, by Load it again, by the browser or by itself (loadAnew),
  // came back with an empty box, twelve times in twelve (24 Dec 2026). It is kept in this tab alone as it is typed, for Safari says nothing as a page still
  // coming is left, and put back as the box is read. The box lets go of it as it wakes, and keeps its own from then on (notes.js); before that it goes with
  // the rest of what was typed here (TAB_WORDS_AT, unsent.js), as somebody signs out, or a day old. A photo is too big to keep: the box says so (droppedFile).
  const DAY_MS = 24 * 3600_000;
  const earlyBox = () => {
    const box = document.getElementById('mynotes-box'), id = root.dataset.made ? globalThis.location.pathname.slice('/r/'.length) : 'make';   // whose box it is, as startNotes has it
    return box && !document.getElementById('mynotes-make')?.pixelreel ? { box, words: `pixelreel-early:${id}`, file: `pixelreel-file:${id}`, type: document.getElementById('mynotes-files')?.files?.[0]?.type } : null;
  };
  const putBack = ({ box, words }) => {
    try {
      const was = JSON.parse(sessionStorage.getItem(words) ?? 'null');
      const letGo = Number.parseInt(localStorage.getItem('pixelreel-forgotten'), 10) || 0;   // when this device last let go of what was typed on it (FORGOTTEN, unsent.js)
      if (was && !box.value && was.at > letGo && Date.now() - was.at < DAY_MS) box.value = was.words[0];
    } catch {
      // nothing kept
    }
  };
  const keepEarly = () => {
    const early = earlyBox();
    if (!early) return;
    try {
      if (early.box.value.trim()) sessionStorage.setItem(early.words, JSON.stringify({ at: Date.now(), words: [early.box.value], ...(root.dataset.account === 'in' ? { theirs: Date.now() } : {}) })); else sessionStorage.removeItem(early.words);
      if (early.type) sessionStorage.setItem(early.file, /^image\//.test(early.type) ? 'picture' : /pdf$/.test(early.type) ? 'pdf' : 'docx');
    } catch {
      // nowhere to keep it
    }
  };
  for (const typed of ['input', 'change']) addEventListener(typed, keepEarly);
  const boxRead = new MutationObserver(() => { const early = earlyBox(); if (early) { boxRead.disconnect(); putBack(early); } });
  boxRead.observe(root, { childList: true, subtree: true });
  addEventListener('DOMContentLoaded', () => boxRead.disconnect());
  addEventListener('submit', (e) => { if (e.target?.id === 'mynotes-add') e.preventDefault(); });   // which would load the page again
  addEventListener('keydown', (e) => {
    const box = e.target, make = box?.id === 'mynotes-box' && e.key === 'Enter' ? document.getElementById('mynotes-make') : null;
    if (!make || make.pixelreel || make.disabled || e.shiftKey || e.altKey || e.isComposing) return;
    if (!e.ctrlKey && !e.metaKey && /[:,]\s*$/.test(box.value.slice(0, box.selectionStart))) return;   // a new line, as goesOn has it (notes.js)
    e.preventDefault();
    if (!e.repeat) make.click();
  });

  // Things to try on the home page (Try one, with the box) that this device has made a reel of
  // go to the end of the list, oldest first, which notes.js keeps: so someone coming back is
  // offered ones they have not had, as soon as the list has been read and so before it is drawn.
  // Before them go those the arrow round has put away, oldest first, so it goes on from where it was left.
  const listed = (key) => {
    try {
      const kept = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(kept) ? kept : [];
    } catch { return []; }
  };
  const last = [...listed('pixelreel-passed'), ...listed('pixelreel-tried')];
  if (last.length) {
    let sorted = false;
    const sort = () => {
      const list = document.querySelector('.mynotes-try-list');
      if (sorted || !list) return;
      sorted = true;
      const ones = [...list.children];
      for (const words of last) {
        const one = ones.find((li) => li.textContent.trim() === words);
        if (one) list.append(one);
      }
    };
    // the list is all there once what follows it is (or the page has been read, if it has none)
    const reading = new MutationObserver(() => { if (document.getElementById('mynotes-add')) { reading.disconnect(); sort(); } });
    reading.observe(root, { childList: true, subtree: true });
    addEventListener('DOMContentLoaded', () => { reading.disconnect(); sort(); });
  }
}
