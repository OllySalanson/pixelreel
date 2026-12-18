// Presses through a page of the website in a browser, as a visitor would, and says what
// did not do what it should: the menu, Easier reading from its key at the foot, the country reels are made for from its
// key across the top (or the menu's row), the free account's panel where the front door is on, pressing
// words to hear them, "Read this page to me", a reel opening over the page, the big Play
// button, and Turn sound off and on. It works whatever of those the page has, so it can be run on
// any page. No test can do this (the tests never run the pages), and
// scripts/site-fit.js only looks at how a page is laid out. Paste it into the console of a
// page (or hand it to a browser driver), at a phone's width and at a laptop's. It answers
// with what it found, and puts back the settings it changed. It makes no sound: the
// browser's voice is stood in for.
// docs/site/README.md says when to run it.
(async () => {
  const wait = (ms) => new Promise((done) => setTimeout(done, ms)), wrong = [], did = [];
  const check = (what, ok) => { if (!ok) wrong.push(what); };
  const root = document.documentElement, kept = localStorage.getItem('pixelreel-comfort'), before = { ...root.dataset };
  // the browser's voice, stood in for: it keeps what it is given to say, and says nothing
  const said = [], voice = window.speechSynthesis, real = voice && { speak: voice.speak, cancel: voice.cancel };
  if (voice) { voice.speak = (u) => { said.push(u.text); }; voice.cancel = () => {}; }

  // the menu: there when the links across the top are not, and a link in it closes it and goes there
  const menu = document.getElementById('menu'), opener = document.querySelector('.top-menu'), links = document.querySelector('.top-nav');
  check('neither the links across the top nor the Menu button is showing', links.offsetWidth > 0 || opener.offsetWidth > 0);
  if (opener.offsetWidth > 0) {
    did.push('the menu');
    opener.click();
    check('the Menu button did not open the menu', menu.open);
    // a link to a part of this page (Examples on the home page, Questions on How it works), not to the box, which has a press of its own
    const part = [...menu.querySelectorAll('a[href*="#"]')].find((link) => new URL(link.href).pathname === location.pathname && link.hash !== '#make');
    if (part) {
      part.click();
      await wait(900);
      check('a link in the menu did not close it', !menu.open);
      check('a link in the menu did not go to its part of the page', location.hash === part.hash);
    } else {
      menu.querySelector('[data-close]').click();   // on another page its links lead away: only that it opens and closes
      check('Close did not close the menu', !menu.open);
    }
  }

  // Easier reading, from its key at the foot (16 Dec 2026: the country took its place across the top): a choice made
  // in it is in force at once, and choosing the usual one again puts it back
  const comfort = document.getElementById('comfort'), pick = (name, value) => comfort.querySelector(`input[name="${name}"][value="${value}"]`);
  const comfy = [...document.querySelectorAll('[data-open="comfort"]')].find((key) => key.offsetWidth > 0);
  check('there is no key to Easier reading at the foot', Boolean(comfy));
  if (comfy && comfort) {
    did.push('Easier reading');
    comfy.click();
    check('Aa did not open Easier reading', comfort.open);
    pick('size', '2').click();
    await wait(60);
    check('Bigger, chosen in Easier reading, was not put in force', root.dataset.size === '2');
    pick('size', '1').click();
    await wait(60);
    check('Normal, chosen again, did not put the letters back', root.dataset.size === undefined);
    // pressing words to hear them, where the browser has a voice (its choice is out of sight where it has none)
    if (voice && pick('aloud', 'on').offsetParent !== null) {
      pick('aloud', 'on').click();
      await wait(60);
      check('choosing to hear words did not say so aloud', said.splice(0).join(' ') === 'On. Press any words to hear them.');
      comfort.close();
      const words = [...document.querySelectorAll('main p')].find((p) => p.offsetWidth > 0 && p.textContent.trim().length > 20 && !p.closest('.reel, .poster, .mynotes'));
      if (words) {
        did.push('words read aloud');
        words.click();
        await wait(60);
        check('a press on some words did not read them', said.splice(0).length > 0 && words.classList.contains('is-aloud'));
        words.click();
        await wait(60);
        check('a second press did not stop the reading', !words.classList.contains('is-aloud'));
      }
      comfy.click();
      pick('aloud', 'off').click();
      await wait(60);
      check('Off, chosen again, did not stop words being read', root.dataset.aloud === undefined);
    }
    comfort.close();
  }
  check('trying Easier reading left something changed on this device', localStorage.getItem('pixelreel-comfort') === kept);

  // the country reels are made for (place.js), from its key across the top or, where the bar has let go of it, the menu's
  // row: found by a few letters, chosen with a press, and shown on the key and kept on this device; and put back after
  const place = document.getElementById('place'), placeKept = localStorage.getItem('pixelreel-place'), shownKept = localStorage.getItem('pixelreel-place-shown');
  const placeKey = [...document.querySelectorAll('[data-open="place"]')].find((key) => key.offsetWidth > 0 && !key.closest('dialog')) ?? (opener.offsetWidth > 0 ? 'menu' : null);
  check('there is no key to the country across the top, nor a Menu with it', Boolean(placeKey));
  if (place && placeKey) {
    did.push('the country');
    if (placeKey === 'menu') { opener.click(); menu.querySelector('[data-open="place"]').click(); } else placeKey.click();
    check('the country key did not open the list of countries', place.open);
    check('the list does not show the country reels are made for now', Boolean(place.querySelector('.place-list button[aria-pressed="true"]')) || root.dataset.place === 'anywhere');
    const find = place.querySelector('input[type="search"]');
    find.value = 'wales';
    find.dispatchEvent(new Event('input'));
    const found = [...place.querySelectorAll('.place-list li')].filter((li) => !li.hidden);
    check(`typing "wales" found ${found.length} places, not Wales alone`, found.length === 1 && found[0].textContent === 'Wales');
    found[0]?.querySelector('button').click();
    await wait(60);
    check('choosing Wales did not close the list', !place.open);
    // named starting with what it shows: Wales across the top, Your country over Wales in the menu (placeLabel)
    check('choosing Wales did not show it on the key', [...document.querySelectorAll('[data-open="place"]')].every((key) => /^(Wales: your country|Your country: Wales)\./.test(key.getAttribute('aria-label'))));
    check('choosing Wales did not keep it on this device', localStorage.getItem('pixelreel-place') === 'GB-WLS');
  }
  // (the key shows Wales until the page is opened again)
  for (const [key, was] of [['pixelreel-place', placeKept], ['pixelreel-place-shown', shownKept]]) if (was === null) localStorage.removeItem(key); else localStorage.setItem(key, was);

  // the free account, where the front door is on (door.js): its key across the top or, where the bar has let go of the
  // links, the menu's row opens its panel, at every width (access hunt F1, 18 Dec 2026: a computer showed no way to it)
  const account = document.getElementById('account');
  if (account) {
    const accountKey = [...document.querySelectorAll('[data-open="account"]')].find((key) => key.offsetWidth > 0 && !key.closest('dialog')) ?? (opener.offsetWidth > 0 ? 'menu' : null);
    check('there is no key to the free account across the top, nor a Menu with it', Boolean(accountKey));
    if (accountKey) {
      did.push('the free account');
      if (accountKey === 'menu') { opener.click(); menu.querySelector('[data-open="account"]').click(); } else accountKey.click();
      for (let i = 0; i < 30 && !account.open; i++) await wait(100);
      check('the free account key did not open its panel', account.open);
      document.getElementById('account-close').click();
      check('Close did not close the account panel', !account.open);
      if (menu.open) menu.querySelector('[data-close]').click();
    }
  }

  // "Read this page to me": it reads the page, says "Stop reading" while it does, and a second press stops it
  const reader = [...document.querySelectorAll('button[data-read-page]')].find((button) => button.offsetWidth > 0);
  if (reader && voice) {
    did.push('the page read out');
    reader.click();
    await wait(80);
    check('"Read this page to me" read nothing', said.splice(0).length > 0 && document.querySelector('.is-aloud') !== null);
    check('the button did not say "Stop reading" while it read', reader.textContent === 'Stop reading');
    reader.click();
    await wait(80);
    check('a second press did not stop the reading', document.querySelector('.is-aloud') === null && reader.textContent === 'Read this page to me');
    scrollTo({ top: 0, behavior: 'instant' });
  }

  // a reel over the page ("Make a pixel reel about this", or an example's poster): it opens and plays, and closing it stops it
  const theatre = document.getElementById('theatre'), about = [...document.querySelectorAll('main button[data-reel]')].find((button) => button.offsetWidth > 0);
  if (about) {
    did.push('a reel over the page');
    about.click();
    for (let i = 0; i < 40 && !theatre.querySelector('.reel').pixelreel?.player?.playing; i++) await wait(100);
    const over = theatre.querySelector('.reel').pixelreel;
    check('a press on a reel did not open it over the page', theatre.open);
    check('the reel over the page did not start to play', over.player?.playing === true);
    theatre.close();
    await wait(300);
    check('closing the reel did not stop it', !over.player?.playing && !over.root.classList.contains('is-full'));
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
  }

  // the big Play button of the first player in the page
  const first = [...document.querySelectorAll('main .reel')].find((reel) => reel.pixelreel?.player && reel.querySelector('.reel-big')?.offsetWidth > 0);
  if (first) {
    did.push('the big Play button');
    first.querySelector('.reel-big').click();
    await wait(500);
    check('the big Play button did not play', first.pixelreel.player.playing === true);
    first.pixelreel.pause();
    if (first.classList.contains('is-full')) first.pixelreel.toggleFull();   // a phone held on its side fills the screen
    await wait(200);
    // Turn sound off and Turn sound on change the sound and nothing else: not the words under the
    // picture, not their size, and nothing on the page moves
    const sound = first.querySelector('.reel-sound');
    if (sound?.offsetWidth) {
      did.push('Turn sound off and on');
      const look = () => JSON.stringify([getComputedStyle(first.querySelector('.reel-words')).fontSize, first.querySelector('.reel-words p.on')?.textContent,
        ...[...document.querySelectorAll('main a, main button')].filter((el) => el.offsetWidth).map((el) => { const box = el.getBoundingClientRect(); return [Math.round(box.left), Math.round(box.top + scrollY)]; })]);
      const was = look();
      for (const press of ['once', 'twice']) {
        sound.click();
        await wait(200);
        check(`pressing the Sound key ${press} changed more than the sound`, look() === was);
      }
    }
  }

  // a file the paperclip turns away (an iPhone's HEIC photo) is said where the visitor is looking: under the box, it was
  // under the foot of a small phone's screen, and the paperclip looked as if it did nothing (looks round of 18 Dec 2026)
  const files = document.getElementById('mynotes-files'), says = document.getElementById('mynotes-says');
  if (files && says && document.getElementById('mynotes-file')?.offsetWidth > 0) {
    did.push('a file turned away');
    scrollTo({ top: 0, behavior: 'instant' });
    const given = new DataTransfer();
    given.items.add(new File([new Uint8Array(64)], 'IMG_4021.HEIC', { type: 'image/heic' }));
    files.files = given.files;
    files.dispatchEvent(new Event('change'));
    for (let i = 0; i < 20 && !says.textContent; i++) await wait(100);
    await wait(900);   // a smooth scroll to it
    const box = says.getBoundingClientRect();
    check('a HEIC photo, turned away, was not said so', Boolean(says.textContent));
    check(`a file turned away was said ${Math.round(box.bottom - innerHeight)}px under the foot of the screen`, box.bottom <= innerHeight + 1);
    says.textContent = '';
  }

  // put everything back
  if (voice) Object.assign(voice, real);
  for (const key of Object.keys(root.dataset)) if (!(key in before)) delete root.dataset[key];
  if (kept === null) localStorage.removeItem('pixelreel-comfort'); else localStorage.setItem('pixelreel-comfort', kept);
  scrollTo({ top: 0, behavior: 'instant' });
  return wrong.length ? wrong.join('\n') : `All well at ${root.clientWidth} pixels wide: ${did.join(', ') || 'nothing on this page to press'}.`;
})();
