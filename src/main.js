// Wires a reel to the page: loads it, then draws scenes on the canvas and keeps the
// caption, progress bar, buttons and dots in step with the player.
import { createKit, W, H } from './kit.js';
import { inlineReel, loadReel } from './load.js';
import { createNarrator } from './narrator.js';
import { noSignal } from './pictures.js';
import { Player, sceneNews } from './player.js';
import { INTRO } from './reel.js';
import { saidNow, scenesOf, takeScenes } from './late.js';
import { clockTime, narrationMs, typedLength } from './timing.js';
import { heldKeys, holdBar, PULSE_ICONS, PULSE_MS, pulseFor, swipeAsks } from './touch.js';
import { filled, LANG_CODES, wordsFor } from './words.js';
import { transitionMs } from './transitions.js';

const FRAME_MS = 50;
/** Where someone finds Peter's recorded voice: the website's page for adding Pixel Reel to Claude. */
const CLAUDE_PAGE = 'https://pixelreel.pro/claude';   // about 20 frames a second: plenty for pixel art, and easy on the machine

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Shows the one of a button's stacked labels that reads `text`; the rest keep their room, so it never changes width. */
function showLabel(button, text) {
  for (const span of button.children) span.classList.toggle('on', span.textContent === text);
}

function showError(message) {
  $('heading').textContent = 'This reel could not be played';
  $('cap-title').textContent = 'Something is wrong';
  $('cap-typed').textContent = message;
  $('cap-body').removeAttribute('aria-hidden');
  $('cap').classList.add('error');
  for (const el of [document.querySelector('.controls'), $('seek')]) el.hidden = true;
  const canvas = $('stage'), g = canvas.getContext('2d'), px = createKit(g);
  canvas.setAttribute('aria-label', 'No signal: the reel could not be played');
  canvas.style.cursor = 'default';
  const born = performance.now();
  let last = -Infinity;
  const card = (now) => {
    if (!calm.matches) requestAnimationFrame(card);
    if (now - last < FRAME_MS) return;
    last = now;
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    g.imageSmoothingEnabled = false;
    noSignal(calm.matches ? 0 : (now - born) / 1000, px);
  };
  // the font first, so the sign is not drawn in a stand-in
  (document.fonts ? document.fonts.load("12px 'Orange Kid'").catch(() => {}) : Promise.resolve()).then(() => requestAnimationFrame(card));
}

async function start() {
  if (params.has('embed')) document.body.classList.add('embed');
  // A one-file reel carries its reel (and any recordings) in the page; any other loads by name.
  const inline = $('reel-data');
  const { reel, clipFor, images } = inline ? inlineReel(inline.textContent, $('reel-audio')?.textContent)
    : await loadReel(params.get('reel') || document.body.dataset.reel);
  const scenes = reel.scenes;
  // Recordings that arrive after the player has started: a reel that plays while its voice
  // is still being recorded (the player in a chat) leaves them in window.pixelreelClips,
  // { clips: [{ text, file, seconds }], more, guesses }, and says so with a "pixelreel:clips"
  // event. `more` is true while others are still on their way, and `guesses` ([{ text,
  // seconds }]) say about how long those will last, for the reel's clock until they come.
  // `reel` is the reel as it is by then, as what it says and shows may have been put right
  // since it began: each scene's words, picture and recording are taken together (late.js).
  const late = new Map(), guessed = new Map();
  let coming = false;   // true while recordings are still on their way
  const clipNow = (scene) => late.get(scene.say) ?? clipFor(scene);
  const lengths = () => scenes.map((s) => narrationMs(s, clipNow(s) ?? guessed.get(s.say) ?? null));
  let durations = lengths();

  const canvas = $('stage'), g = canvas.getContext('2d');
  const px = createKit(g, images);
  const dots = $('dots'), playBtn = $('play'), muteBtn = $('mute'), bigPlay = $('bigplay'), seek = $('seek');
  document.title = reel.title + ' - pixelreel';
  // The player's own words, in the reel's language: the one the reel names, or the one whoever
  // frames the player says (data-language on the body, named as a reel names it: french);
  // otherwise in English.
  const language = reel.language ?? document.body.dataset.language, words = wordsFor(language);
  // told to a screen reader, so that it reads the words as that language; and to the browser's own voice, if it has to read a line
  const code = LANG_CODES[language];
  if (code) document.documentElement.lang = code;
  seek.setAttribute('aria-label', words.position);
  $('back').textContent = words.back;
  $('next').textContent = words.next;
  [words.play, words.pause, words.replay].forEach((label, i) => { playBtn.children[i].textContent = label; });
  // the Sound key says what a press does, each of its words after a picture of the sound as it is (index.html), all but the
  // first in a part of their own, which goes under it where that keeps the four keys on one row (pairKeys)
  [words.soundOff, words.soundOn].forEach((label, i) => {
    const said = muteBtn.children[i], [first, ...rest] = label.split(' ');
    said.replaceChildren(said.querySelector('svg'), rest.length ? `${first} ` : first, ...(rest.length ? [Object.assign(document.createElement('span'), { textContent: rest.join(' ') })] : []));
  });
  document.body.dataset.opens = reel.opens;
  $('heading').textContent = reel.title;
  $('note').textContent = reel.note;
  // A page with no recordings (a one-file page the Claude skill made, say) reads in the device's own
  // voice, which can sound flat: it says so, and where Peter's recorded voice is (11 Dec 2026).
  // Its own line, under any note the reel has.
  if (document.body.dataset.sound === 'off') {
    const [before, after = ''] = words.device.split('{link}');
    const link = Object.assign(document.createElement('a'), { href: CLAUDE_PAGE, textContent: CLAUDE_PAGE.replace(/^https:\/\//, ''), target: '_blank', rel: 'noopener' });
    const line = Object.assign(document.createElement('p'), { className: 'note device-voice' });
    line.append(before, link, after);
    $('note').after(line);
  }
  canvas.setAttribute('aria-label', filled(words.pictures, { title: reel.title }));

  let sounded = false;        // a recording has been heard
  const unsaid = new Set();   // the scenes whose recording could not be had, by number: every word of theirs is shown
  const narrator = createNarrator({
    scenes,
    clipFor: clipNow,
    audio: new Audio(),
    speech: window.speechSynthesis,
    Utterance: window.SpeechSynthesisUtterance,
    ...(code && code !== 'en' ? { lang: code } : {}),   // English keeps the narrator's own choice of a British voice
    expecting: (scene) => coming && !clipNow(scene),
    // once a recording has been heard in a chat, no other voice reads a line: a frame that lets none play at all still has the device's
    only: () => sounded && Boolean(window.pixelreelClips),
    onMissing: (index, how) => {
      const wordless = how === 'unsaid' || how === 'silent';   // it goes on without its sound: its words are all there is of it
      if (how !== 'asked' && unsaid.has(index) !== wordless) {
        if (wordless) unsaid.add(index); else unsaid.delete(index);
        fitCaption();
      }
      if (how === 'silent' || how === 'heard') return;   // this device has nothing to play it on: nothing is missing
      document.dispatchEvent(new CustomEvent('pixelreel:missing', { detail: { scene: index + 1, how } }));   // the chat's page asks for the reel again (service/app-bridge.js)
    },
    onArrive: () => player.resync(),
    onWait: () => player.stall(),
    onSound: (ms) => { if (narrator.lastSource === 'clip') sounded = true; player.resync(ms); },   // a recording slow to come: the pictures wait for the words
    onGoOn: () => { putRight(); player.play(); },   // and gave it back (the call has ended)
    onHalt: (ms) => player.pause(ms)   // the device stopped the sound (a call, headphones out): paused where the words stopped
  });
  const player = new Player({ count: scenes.length, narrator, onChange: render, durations });
  let total = player.timeline.total;

  // The progress bar's ticks, one where each scene after the first starts, and how long the reel is.
  function markScenes() {
    total = player.timeline.total;
    seek.setAttribute('aria-valuemax', String(Math.round(total / 1000)));
    for (const old of seek.querySelectorAll('.tick')) old.remove();
    for (const at of player.timeline.starts.slice(1)) {
      const tick = document.createElement('div');
      tick.className = 'tick';
      tick.style.left = `${(100 * at) / total}%`;
      seek.appendChild(tick);
    }
  }
  markScenes();

  let now = null;   // the scenes as they are by now, once they have changed since the reel began

  /** Gives every scene but those `held` what it is by now, words, picture and all, and its dot its name. True if what any says is different. */
  function catchUp(but) {
    if (!takeScenes(scenes, now, but)) return false;
    [...dots.children].forEach((d, i) => { d.title = filled(words.dot, { n: i + 1, title: scenes[i].title }); });
    return true;
  }

  /** Makes each scene as long as its line is now. */
  function retime() {
    durations = lengths();
    player.retime(durations);
    markScenes();
    shownSecond = -1;   // the time shown is out of date
  }

  // Takes the recordings left in window.pixelreelClips, and the reel they are of as it is by now: scenes they are for now last as long as their recordings.
  function takeClips() {
    const box = window.pixelreelClips;
    if (!box) return;
    coming = Boolean(box.more);
    now = scenesOf(box.reel, scenes.length) ?? now;
    const other = catchUp({ held: [saidNow(player, narrator), fade?.from], shown: player.index });
    for (const clip of box.clips ?? []) {
      if (typeof clip?.text === 'string' && typeof clip.file === 'string') late.set(clip.text.trim(), { url: clip.file, seconds: Number(clip.seconds) || 0 });
    }
    guessed.clear();
    for (const guess of box.guesses ?? []) {
      if (typeof guess?.text === 'string' && guess.seconds > 0) guessed.set(guess.text.trim(), { seconds: Number(guess.seconds) });
    }
    retime();
    if (other) fitCaption();
  }
  document.addEventListener('pixelreel:clips', takeClips);

  dots.classList.toggle('many', scenes.length > 10);
  scenes.forEach((s, i) => {
    const d = document.createElement('button');
    d.className = 'dot';
    // named by its title alone, which a mouse held over it shows too: as "1. Sunlight" beside an aria-label of "Scene 1:
    // Sunlight", Chrome gave a screen reader both, the scene named twice (round 139, Lee, with a screen reader)
    d.title = filled(words.dot, { n: i + 1, title: s.title });
    d.onclick = () => { leaveIntro(); player.goTo(i); };
    dots.appendChild(d);
  });

  let shownSecond = -1;                     // the second the time under the picture shows
  let intro = !params.has('scene');        // the "Press Play" card, until anyone does anything
  let shownIndex = -1, lastT = 0, lastStill = false;
  let fade = null;                          // a transition in progress: { from, kind, start, ms, t, still }
  let scrubbing = null;                     // dragging the progress bar: { resume }
  let asked = false;                        // a key has just asked for the scene that comes: said even while it is read (sceneNews)
  const held = heldKeys();   // a key held down presses once
  const asking = (move) => { asked = true; try { move(); } finally { asked = false; } };
  let typed = 0, typedText = null;          // typewriter captions: how much of which caption is typed
  let shownCaption = null;
  const warmed = new Set(), broken = new Set();

  function leaveIntro() { intro = false; }

  // What is said before Play is pressed. With the sound off (as a page with no recordings
  // starts) the usual words would promise sound that does not come, so they say how to get it.
  function introWords() {
    if (reel.intro !== INTRO) return reel.intro;   // the reel's own words for before Play
    return player.muted ? words.quiet : words.intro;
  }

  // The picture's clock: the narration's while playing, or paused part of the way through;
  // otherwise, before Play or paused at a scene's start, the scene's finished picture, still.
  // The picture moves only while the reel plays: it looped through its scene while it waited
  // for Play, as if it were playing (9 Dec 2026). For a device that asks for less motion,
  // it is each scene's finished picture while the reel plays too, changing only from one scene
  // to the next (round 126: its hills panned, and its stars twinkled, as it played).
  function sceneTime() {
    return holds() ? durations[player.index] / 1000 : player.elapsedMs / 1000;
  }
  // Whether the picture is one held still, so a move that is plain only part of the way through is drawn there (px.still in kit.js).
  // One that waits for its line is held as it ends: at its first instant it was more often than not an empty place (14 of 24 looked at, 25 Dec 2026).
  function holds() { return calm.matches || !(player.playing || player.ended || player.held) || (player.playing && narrator.lastSource === 'waiting'); }

  function render(state) {
    const now = performance.now();
    let other = false;   // whether any scene has other words from now on, and so another length
    if (state.index !== shownIndex) {
      other = catchUp({ held: [shownIndex] });   // the scene that was being said is only drawn on its way out now, and taken after that
      const kind = calm.matches || scrubbing || shownIndex < 0 ? 'cut' : scenes[state.index].transition;
      fade = transitionMs(kind) ? { from: shownIndex, kind, start: now, ms: transitionMs(kind), t: lastT, still: lastStill } : null;
      shownIndex = state.index;
      typedText = null;
      const s = scenes[state.index];
      $('cap-live').textContent = sceneNews({ heading: filled(words.scene, { n: state.index + 1, of: scenes.length }), title: s.title, caption: s.caption, saying: state.playing && !state.muted, asked });
      const next = scenes[state.index + 1], nextClip = next && clipNow(next);
      if (nextClip && !warmed.has(nextClip.url)) { warmed.add(nextClip.url); new Audio().src = nextClip.url; }   // so it starts at once
    }
    if (state.started) intro = false;
    [...dots.children].forEach((d, j) => {
      d.classList.toggle('on', j === state.index);
      if (j === state.index) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
    });
    showLabel(playBtn, state.playing ? words.pause : state.ended ? words.replay : words.play);
    showLabel(muteBtn, state.muted ? words.soundOn : words.soundOff);
    bigPlay.hidden = !(intro || state.ended);
    $('bigplay-label').textContent = state.ended ? words.again : words.play;
    if (other) { retime(); fitCaption(); }
    paintCaption();
  }

  /** What is written under scene `s`: its caption, or every word of a line that could not be heard. */
  const shownOf = (s, i) => (unsaid.has(i) ? s.say : s.caption);

  // The caption, typed out as the narrator speaks when the scene asks for it. It never
  // un-types, and shows in full whenever the reel is not playing, so it can be read.
  function paintCaption() {
    const s = scenes[player.index];
    const title = intro ? words.press : `${player.index + 1}. ${s.title}`;
    // a scene skipped to before its recording has come, or waiting for the internet to come back: say why it is quiet,
    // until the voice begins
    const quiet = player.playing && { waiting: words.still, offline: words.offline }[narrator.lastSource];
    const text = intro ? introWords() : quiet || shownOf(s, player.index);
    if (text !== typedText) { typedText = text; typed = 0; }
    let n = text.length;
    if (!intro && s.captions === 'typewriter' && !calm.matches && player.playing) {
      n = Math.max(typed, typedLength(text, player.elapsedMs, durations[player.index]));
    }
    typed = n;
    const key = `${title}|${text}|${n}`;
    if (key === shownCaption) return;
    shownCaption = key;
    $('cap-title').textContent = title;
    $('cap-typed').textContent = text.slice(0, n);
    $('cap-rest').textContent = text.slice(n);
    $('cap').classList.toggle('typing', n < text.length);
  }

  // Every caption gets the room the longest one needs, so the buttons below never jump as
  // the scenes change, and the picture shrinks to keep that room on screen. Measured with
  // each caption in full, then again at the width that leaves. If the page still needs a
  // scrollbar (the buttons wrap onto a second row in a narrower player, say), the picture
  // shrinks a little more, but only when that makes the whole page fit: a window too short
  // for any size of player keeps the bigger picture and scrolls.
  // Back, Play, Next and Sound share one row where they fit, if need be with Sound's words on
  // two lines (Turn, then sound off: stacked), as one row a line taller is shorter than two.
  // Where they do not (a chat on a phone, longer words in another language, bigger letters),
  // they go in two even rows of two, rather than leave Sound alone on a row under the other three.
  function pairKeys() {
    const controls = document.querySelector('.controls');
    controls.classList.remove('stacked', 'paired');
    // on one row where each overlaps the first from top to foot: they are centred in it, so a taller one starts higher
    const keys = [...controls.querySelectorAll(':scope > button')];
    const oneRow = () => keys.every((key) => key.offsetTop < keys[0].offsetTop + keys[0].offsetHeight && keys[0].offsetTop < key.offsetTop + key.offsetHeight);
    if (oneRow()) return;
    controls.classList.add('stacked');
    if (oneRow()) return;
    controls.classList.replace('stacked', 'paired');
    // and in a pair, where Sound's words still take two lines, broken there too, not wherever they fall
    if (muteBtn.offsetHeight > playBtn.offsetHeight + 2) controls.classList.add('stacked');
  }

  function fitCaption() {
    const cap = $('cap'), main = document.querySelector('main'), page = document.documentElement;
    cap.style.minHeight = '';
    const least = parseFloat(getComputedStyle(cap).minHeight) || 0;
    const before = reel.intro === INTRO ? [words.intro, words.quiet] : [reel.intro];
    const all = [...before.map((text) => [words.press, text]), ...(coming ? [[words.press, words.still]] : []), ...scenes.map((s, i) => [`${i + 1}. ${s.title}`, shownOf(s, i)])];
    cap.classList.remove('typing');
    $('cap-rest').textContent = '';
    // Sizes the caption for the player as wide as it can be with `more` pixels taken off the
    // picture's height, and says by how much the page is then too tall for the window. With
    // `shrink` false the caption's room is measured at that width and the player kept at it:
    // otherwise a taller caption narrows the player, which makes the caption taller still.
    const fit = (more, shrink = true) => {
      main.style.setProperty('--caption-extra', `${more}px`);
      let room = least;
      for (let pass = 0; pass < (shrink ? 3 : 1); pass++) {
        cap.style.minHeight = '0px';
        let tallest = least;
        for (const [title, text] of all) {
          $('cap-title').textContent = title;
          $('cap-typed').textContent = text;
          tallest = Math.max(tallest, cap.offsetHeight);
        }
        cap.style.minHeight = `${tallest}px`;
        if (!shrink || (tallest === room && pass > 0)) break;
        room = tallest;
        main.style.setProperty('--caption-extra', `${room - least + more}px`);
      }
      pairKeys();
      return Math.ceil(page.scrollHeight - page.clientHeight);
    };
    let over = fit(0), more = 0;
    for (let pass = 0; pass < 4 && over > 0; pass++) {
      const width = main.offsetWidth;
      more += over;
      over = fit(more);
      if (main.offsetWidth === width) break;   // as small as the player goes
    }
    // too short for any size of player: the biggest picture, and the page scrolls
    if (over > 0) fit(0, false);
    shownCaption = null;
    paintCaption();
  }
  let fitting = false;
  addEventListener('resize', () => {
    if (fitting) return;
    fitting = true;
    requestAnimationFrame(() => { fitting = false; fitCaption(); });
  });

  function paintProgress() {
    const at = player.positionMs;
    $('seek-fill').style.width = `${(100 * at) / total}%`;
    const second = Math.floor(at / 1000);
    if (second === shownSecond) return;
    shownSecond = second;
    $('time').textContent = `${clockTime(at)} / ${clockTime(total)}`;
    seek.setAttribute('aria-valuenow', String(second));
    seek.setAttribute('aria-valuetext', filled(words.where, { at: clockTime(at), total: clockTime(total), n: player.index + 1, title: scenes[player.index].title }));
  }

  function seekToPointer(e) {
    const r = seek.getBoundingClientRect();
    player.seek(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * total);
  }
  holdBar(seek, {   // a finger that means to move the page moves nothing here
    grab: (e) => {
      leaveIntro();
      scrubbing = { resume: player.playing };
      player.pause();   // scrub with the picture held, then carry on from wherever it lands
      seekToPointer(e);
    },
    along: seekToPointer,
    drop: () => {
      const { resume } = scrubbing;
      scrubbing = null;
      if (resume) { putRight(); player.play(); }
    }
  });
  seek.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -5000, ArrowDown: -5000, ArrowRight: 5000, ArrowUp: 5000, PageDown: -30000, PageUp: 30000 }[e.key];
    const to = step ? player.positionMs + step : e.key === 'Home' ? 0 : e.key === 'End' ? total : null;
    if (to === null) return;
    e.preventDefault();
    e.stopPropagation();   // the arrow keys move a whole scene everywhere else
    if (held(e, true)) return;
    leaveIntro();
    asking(() => seekTo(to));
  });

  // the second press of a double-click is the first one's: the big Play goes as it starts the reel, and the second paused it
  const play = (e) => { if (e?.detail > 1) return; leaveIntro(); putRight(); player.toggle(); };
  /** Goes to `ms` into the reel, by a key of the bar. A line put right since is never said again as it was, wherever in it that lands. */
  function seekTo(ms) {
    const again = player.playing && isOld();
    if (again) player.pause();
    player.seek(ms);
    if (again) { putRight(); player.play(); }
  }
  /** Whether the line of the scene that is on has been put right since the player had it. */
  function isOld() { return Boolean(now) && now[player.index].say !== scenes[player.index].say; }
  /** Paused in the middle of a line that was wrong, and has been put right since: Play says it from its top, as it is now, and so do the bar and its keys. */
  function putRight() {
    if (player.ended || !isOld()) return;
    player.goTo(player.index);
    catchUp({ held: [fade?.from] });
    retime();
    fitCaption();
  }
  // A press on the picture itself, or Space, shows what it did in the middle of the picture for a moment, as on the
  // website and as a video's page does: paused so, the picture simply stopped, with nothing on it to say why
  // (pulseFor, touch.js). The Play key under the picture says what it did where it is pressed.
  const pulse = $('pulse');
  let pulseOff = 0;
  const playShown = (e) => {
    if (e?.detail > 1 || swiped) return;
    const before = { intro, ended: player.ended, still: calm.matches };
    play();
    const mark = pulseFor(before, player.playing);
    if (!mark || !pulse) return;
    pulse.querySelector('path').setAttribute('d', PULSE_ICONS[mark]);
    pulse.classList.remove('on');
    void pulse.offsetWidth;   // so a second press, a moment after the first, starts it afresh
    pulse.classList.add('on');
    clearTimeout(pulseOff);
    pulseOff = setTimeout(() => pulse.classList.remove('on'), PULSE_MS);
  };
  playBtn.onclick = play;
  bigPlay.onclick = () => { leaveIntro(); putRight(); player.play(); };
  canvas.onclick = playShown;
  // A finger drawn across the picture goes on a scene, or back one, as on the website and as stories and pictures in a row
  // do on a phone (swipeAsks, touch.js). Up and down still moves the page (pixelreel.css); a mouse is not a finger.
  let drawn = null, swiped = false;
  canvas.addEventListener('pointerdown', (e) => { drawn = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY, at: e.timeStamp, id: e.pointerId }; });
  canvas.addEventListener('pointercancel', () => { drawn = null; });
  canvas.addEventListener('pointerup', (e) => {
    const from = drawn;
    drawn = null;
    if (!from || from.id !== e.pointerId) return;
    const asks = swipeAsks({ dx: e.clientX - from.x, dy: e.clientY - from.y, ms: e.timeStamp - from.at });
    if (!asks) return;
    // should the browser count the finger's lift as a press as well, it is not one: the reel is not paused by it
    swiped = true;
    setTimeout(() => { swiped = false; }, 400);
    leaveIntro();
    asking(() => (asks === 'next' ? player.next() : player.back()));
  });
  $('next').onclick = () => { leaveIntro(); asking(() => player.next()); };
  $('back').onclick = () => { leaveIntro(); asking(() => player.back()); };
  muteBtn.onclick = () => player.toggleMuted();
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target instanceof HTMLButtonElement && (e.key === ' ' || e.key === 'Enter')) { if (e.repeat) e.preventDefault(); return; }   // held, it presses once
    if (held(e, e.key.startsWith('Arrow'))) { if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault(); return; }
    if (e.key === ' ') { e.preventDefault(); playShown(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); leaveIntro(); asking(() => player.next()); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); leaveIntro(); asking(() => player.back()); }
    else if (e.key.toLowerCase() === 'm') player.toggleMuted();
  });

  // ?scene=N&t=S holds scene N (counting from 1) at S seconds in: handy for checking a picture
  // (t=0 too, held a millisecond in: a scene not begun shows its finished picture)
  player.goTo((Number(params.get('scene')) || 1) - 1, params.has('t') ? Math.max(1, (Number(params.get('t')) || 0) * 1000) : 0);
  if (document.body.dataset.sound === 'off') player.setMuted(true);   // a one-file reel with no recordings starts quiet

  function paint(s, t, i, still) {
    px.still = still;
    try {
      s.draw(t, px, s);
    } catch (err) {
      if (!broken.has(i)) { broken.add(i); console.error(`scene ${i + 1} could not draw:`, err); }
    }
  }

  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (now - last < FRAME_MS) return;
    last = now;
    paintCaption();
    paintProgress();
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, W, H);
    const i = player.index, t = sceneTime(), still = holds();
    if (fade && now - fade.start >= fade.ms) fade = null;
    if (fade) {
      const { from, kind, start, ms } = fade, oldT = fade.t + (now - start) / 1000;
      px.transition(kind, (now - start) / ms, () => paint(scenes[from], oldT, from, fade.still), () => paint(scenes[i], t, i, still));
    } else {
      paint(scenes[i], t, i, still);
    }
    lastT = t;
    lastStill = still;
  }
  await (document.fonts ? document.fonts.load("12px 'Orange Kid'").catch(() => {}) : null);
  takeClips();   // any that were left before the player was ready to take them
  fitCaption();
  requestAnimationFrame(frame);

  // a small window into the player, for automated checks and the curious
  window.pixelreel = {
    reel, player,
    get source() { return narrator.lastSource; },
    sceneTime,
    clipFor: (i) => clipNow(scenes[i])
  };
  document.body.dataset.ready = 'true';
}

start().catch((err) => {
  console.error(err);
  showError(err.message || String(err));
});
