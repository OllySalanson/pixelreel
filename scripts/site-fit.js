// Checks a page of the website in a browser, at every setting of Easier reading: that the bar
// across the top is on one row, that no word is cut in two at the end of a line, that no
// words sit on a pattern in the night scenes, that nothing is wider than the screen, and that
// no part held to a size runs its words out past its foot. It opens each panel that lies over
// the page (the menu, Easier reading, a reel over the page) and checks those too. Paste it into
// the console of a page (or hand it to a
// browser driver) at each screen width you care about. It answers with what it found.
// docs/site/README.md says when to run it.
(async () => {
  const root = document.documentElement, before = { ...root.dataset }, found = [];
  const settle = () => new Promise((done) => setTimeout(done, 200));   // long enough for the scenes to be drawn again

  // words kept for a screen reader alone, clipped to a pixel (as .sr-only is), are not seen, nor is anything inside them
  const unseen = (el, stop = null) => {
    for (; el && el !== stop; el = el.parentElement) if (el.offsetWidth <= 1 && getComputedStyle(el).overflow === 'hidden') return true;
    return false;
  };
  // every run of letters that sits on more than one line; a break after a hyphen or at a slash is fair.
  // In the page, or in one panel that is open over it (the page's own words leave the panels out).
  const cutWords = (panel = null) => {
    const cut = new Set(), range = document.createRange();
    const texts = document.createTreeWalker(panel ?? document.body, NodeFilter.SHOW_TEXT);
    for (let text = texts.nextNode(); text; text = texts.nextNode()) {
      const el = text.parentElement;
      if (!el?.offsetParent || el.closest(`${panel ? '' : 'dialog, '}script, style, noscript, [hidden]:not([data-styled])`) || unseen(el, panel)) continue;
      for (const word of text.data.matchAll(/[^\s]+/g)) {
        range.setStart(text, word.index);
        range.setEnd(text, word.index + word[0].length);
        const lines = new Set([...range.getClientRects()].filter((box) => box.width > 0).map((box) => Math.round(box.top)));
        if (lines.size > 1 && !/[-/]/.test(word[0])) cut.add(word[0]);
      }
    }
    return [...cut];
  };
  // words lying straight on a night scene (nothing of their own behind them) with more than one colour of sky under them
  const onPattern = () => {
    const found = new Set(), range = document.createRange();
    const ownGround = (el, stop) => {
      for (; el && el !== stop; el = el.parentElement) {
        const ground = getComputedStyle(el).backgroundColor;
        if (ground !== 'transparent' && !/, 0\)$/.test(ground)) return true;
      }
      return false;
    };
    for (const canvas of document.querySelectorAll('canvas.scene')) {
      const box = canvas.getBoundingClientRect(), section = canvas.parentElement;
      if (!box.width || !canvas.width) continue;
      const g = canvas.getContext('2d'), across = canvas.width / box.width, down = canvas.height / box.height;
      const texts = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
      for (let text = texts.nextNode(); text; text = texts.nextNode()) {
        const el = text.parentElement;
        if (!text.data.trim() || !el?.offsetParent || unseen(el, section) || el.closest('dialog, [hidden]:not([data-styled])') || ownGround(el, section)) continue;
        range.selectNodeContents(text);
        for (const line of range.getClientRects()) {
          const x = Math.max(0, Math.ceil((line.left - box.left) * across) + 1), y = Math.max(0, Math.ceil((line.top - box.top) * down) + 1);
          const w = Math.min(canvas.width - x, Math.floor(line.width * across) - 2), h = Math.min(canvas.height - y, Math.floor(line.height * down) - 2);
          if (w <= 0 || h <= 0) continue;
          const sky = new Uint32Array(g.getImageData(x, y, w, h).data.buffer);
          if (sky.some((colour) => colour !== sky[0])) found.add(text.data.trim().slice(0, 28));
        }
      }
    }
    return [...found];
  };
  // a part held to a size not its own (contain: size, as the box beside a player is held to the player's height) whose
  // words run on past its foot, through its frame: it must scroll them instead. A letter pasted into the box beside a
  // reel at 1280 x 657 ran out through the frame (odd-data hunt F8, 18 Dec 2026): fill the box with 2,000 letters to try it
  const spilt = () => [...document.querySelectorAll('body *')].filter((el) => {
    const style = getComputedStyle(el);
    return /size|strict/.test(style.contain) && style.overflowY === 'visible' && el.offsetParent && el.scrollHeight > el.clientHeight + 1;
  }).map((el) => (el.id ? `#${el.id}` : `.${[...el.classList].join('.')}`));

  // what stands in the row of keys inside the box and runs out of its side, under the box's own frame: "3 reels left" lost its 3 there at 320 pixels in
  // the biggest letters, for somebody signed in (24 Dec 2026). The page is no wider for it, and no word is cut in two, so nothing above sees it
  const outOfRow = () => [...document.querySelectorAll('.mynotes-keys > *')].filter((el) => {
    const row = el.parentElement.getBoundingClientRect(), at = el.getBoundingClientRect();
    return at.width > 1 && el.checkVisibility() && (at.left < row.left - 1 || at.right > row.right + 1);
  }).map((el) => `"${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 24)}"`);

  // a page with no bar (a reel in another website's frame, /r/<id>/embed) has nothing to be on two rows
  const barRows = () => {
    const bar = document.querySelector('.top-in');
    if (!bar) return 1;
    const middles = [...bar.children].filter((el) => el.offsetWidth > 0)
      .map((el) => el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2);
    return Math.max(...middles) - Math.min(...middles) < 12 ? 1 : 2;
  };

  for (const font of ['lexend', 'atkinson', 'opendyslexic']) {
    root.dataset.font = font;
    const family = getComputedStyle(document.body).fontFamily.split(',')[0];
    await Promise.all([400, 500, 700, 800].map((weight) => document.fonts.load(`${weight} 16px ${family}`)));
    for (const size of ['1', '2', '3']) {
      for (const space of ['1', '2', '3']) {
        Object.assign(root.dataset, { size, space });
        await settle();
        const wrong = [];
        if (barRows() > 1) wrong.push('the bar across the top is on two rows');
        if (root.scrollWidth > root.clientWidth) wrong.push(`the page is ${root.scrollWidth - root.clientWidth}px wider than the screen`);
        const cut = cutWords();
        if (cut.length) wrong.push(`cut in two: ${cut.slice(0, 8).join(' ')}`);
        const over = spilt();
        if (over.length) wrong.push(`words run out past the foot of ${over.slice(0, 4).join(', ')}`);
        const out = outOfRow();
        if (out.length) wrong.push(`runs out of the box's row of keys: ${out.join(', ')}`);
        const patterned = onPattern();
        if (patterned.length) wrong.push(`on a pattern: ${patterned.slice(0, 5).join(' | ')}`);
        // the menu under the little person, for somebody signed in: opened, measured, and closed again
        const menu = document.getElementById('person-menu');
        if (menu && root.dataset.account === 'in') {
          menu.hidden = false;
          const at = menu.getBoundingClientRect(), cutIn = cutWords(menu);
          if (at.left < 0 || at.right > root.clientWidth || at.bottom > innerHeight) wrong.push('the menu under the little person runs off the screen');
          if (cutIn.length) wrong.push(`cut in two in the menu: ${cutIn.slice(0, 6).join(' ')}`);
          menu.hidden = true;
        }
        // each panel that opens over the page: opened, measured, and closed again
        for (const panel of document.querySelectorAll('dialog[id]')) {
          if (panel.open) continue;
          panel.showModal();
          if (panel.scrollWidth > panel.clientWidth) wrong.push(`the ${panel.id} panel is ${panel.scrollWidth - panel.clientWidth}px wider than its own width`);
          const cutIn = cutWords(panel);
          if (cutIn.length) wrong.push(`cut in two in the ${panel.id} panel: ${cutIn.slice(0, 6).join(' ')}`);
          // the voices panel opens on a voice to hear and choose, Hear and all, not on a screen of accents (looks round of 18 Dec 2026)
          const voice = [...panel.querySelectorAll('.voicing-one')].find((one) => one.offsetWidth > 0);
          const under = voice ? voice.getBoundingClientRect().bottom - panel.getBoundingClientRect().top - panel.clientHeight : 0;
          if (under > 0) wrong.push(`the ${panel.id} panel opens with no voice in sight: its first ends ${Math.round(under)}px under its foot`);
          // and the voices of every other accent, kept out of sight until theirs is pressed: a name cut in two there was never seen (24 Dec 2026)
          const others = [...panel.querySelectorAll('.voicing-list[hidden]')];
          for (const list of others) list.hidden = false;
          const cutThere = others.length ? cutWords(panel).filter((word) => !cutIn.includes(word)) : [];
          for (const list of others) list.hidden = true;
          if (cutThere.length) wrong.push(`cut in two in the ${panel.id} panel's other lists: ${cutThere.slice(0, 6).join(' ')}`);
          panel.close();
        }
        if (wrong.length) found.push(`${font}, size ${size}, spacing ${space}: ${wrong.join('; ')}`);
      }
    }
  }
  for (const key of ['font', 'size', 'space']) {
    if (key in before) root.dataset[key] = before[key]; else delete root.dataset[key];
  }
  return found.length ? found.join('\n') : `All well at ${root.clientWidth} pixels wide: one row, whole words, plain sky behind them, nothing too wide, in the page and in its panels, at all 27 settings.`;
})();
