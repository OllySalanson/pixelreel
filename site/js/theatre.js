// The theatre: "Make a pixel reel about this" opens it over the page and plays the reel
// that was made earlier for that part of the page. Any <button data-reel="name"> opens it, or a link so marked.
// Also "Hear Peter say hello", which plays one line.
import { count } from './count.js';
import { wakes } from './onepress.js';
import { rateOf } from './pace.js';
import { addTalker, hush, ReelPlayer, SILENCE } from './player.js';
import { askToPlay, loadReel } from './reels.js';
import { countSent, sendReel, sentWords } from './send.js';
import { tabStorage } from './stored.js';

/** What the way to one's own says where there are questions to press over it, as at the end of a reel somebody was sent (NEXT_SAYS, watch.js). */
const NEXT_OWN = 'Ask my own';

export function startTheatre() {
  const dialog = document.getElementById('theatre');
  if (!dialog) return;
  const title = document.getElementById('theatre-title'), kicker = document.getElementById('theatre-kicker');
  // the reels with a page of their own (/watch/<name>) can be sent to someone from here
  const send = document.getElementById('theatre-send'), sent = document.getElementById('theatre-sent'), own = document.getElementById('theatre-own');
  const pages = (dialog.dataset.pages ?? '').split(' ');
  // the questions to press as the front page's own film ends (service/first.mjs), and the way to one's own under them, which says so there
  const nexts = dialog.querySelector('.reel-nexts'), way = nexts?.parentElement.querySelector('a.btn'), waySays = way?.textContent;
  let run = null;   // what is showing: { queue: [reel names], at }
  const more = () => dialog.open && run && run.at < run.queue.length - 1;
  const player = new ReelPlayer(dialog.querySelector('.reel'), {
    onEnd() { if (more()) play(run, run.at + 1); },
    // in a run of reels, Next on a reel's last scene goes on to the next reel
    onPast() {
      if (!more()) return false;
      play(run, run.at + 1);
      return true;
    },
    hasPast: more
  });

  // named as it opens: one that did not come the first time may come when Play asks for it again (keepPress, player.js)
  player.root.addEventListener('reelopen', () => {
    if (run) title.textContent = run.queue.length > 1 ? `${run.at + 1} of ${run.queue.length}: ${player.show.reel.title}` : player.show.reel.title;
  });

  /** Plays reel `at` of a run: one reel, or one after another for "Watch this whole page". */
  async function play(mine, at) {
    mine.at = at;
    const name = mine.queue[at];
    title.textContent = 'One moment';
    send.hidden = !pages.includes(name);
    sent.textContent = '';   // Link copied was said of the reel before
    own.hidden = !send.hidden;   // there is room for one or the other beside the button to add it
    if (nexts) {
      nexts.hidden = nexts.dataset.after !== name;
      way.textContent = nexts.hidden ? waySays : NEXT_OWN;
      if (!nexts.hidden) for (const still of nexts.querySelectorAll('img')) still.loading = 'eager';   // there as the film ends
    }
    try {
      await player.load(name);
      if (!dialog.open || run !== mine || mine.at !== at) return;   // closed, or moved on, while it loaded
      player.start();
    } catch {
      title.textContent = 'Sorry, that one will not play';
    }
  }

  function open(button) {
    player.unlock();   // in the press itself, so a phone lets the voice start once the reel has loaded
    hush(player);
    kicker.textContent = button.dataset.kicker ?? "Here's one we made earlier";
    run = { queue: (button.dataset.reels ?? button.dataset.reel).split(/\s+/).filter(Boolean), at: 0 };
    dialog.showModal();
    player.playKey.focus();   // so Space pauses, and Tab moves on to Next and Sound
    player.fillOnItsSide();   // in the press itself: on a phone held on its side the reel fills the screen
    play(run, 0);
  }

  // pressed, its page plays it as it opens (answer.js); opened in a tab of its own, it waits for Play there
  nexts?.addEventListener('click', (e) => {
    const one = e.target.closest('a');
    if (!one || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    askToPlay(tabStorage(), one.dataset.still);
    count('make_step', { step: 'next_pressed', how: 'film' });
  });

  const opener = (target) => target instanceof Element && target.closest('button[data-reel], button[data-reels], a[data-reel]');
  document.addEventListener('click', (e) => {
    const button = opener(e.target);
    if (!button) return;
    // a link to the reel's own page, for a page with no scripts: asked for in a new tab, it goes there still
    if (button.localName === 'a') { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); }
    open(button);
  });
  for (const button of document.querySelectorAll('button[data-reel], button[data-reels]')) wakes(button);   // one pressed before this had come plays now
  // fetch a reel as soon as its button is pointed at or reached, so it plays the moment it is pressed
  for (const kind of ['pointerenter', 'focusin']) {
    document.addEventListener(kind, (e) => {
      const button = opener(e.target);
      if (button) loadReel((button.dataset.reels ?? button.dataset.reel).split(/\s+/)[0]).catch(() => {});
    }, true);
  }
  send.addEventListener('click', async () => {
    const path = `/watch/${run.queue[run.at]}`, url = location.origin + path;
    const how = await sendReel(player.show?.reel.title ?? 'A pixel reel', url);   // Copy link: it copies, on a phone too
    countSent(how, path);
    // beside the button, in what room the theatre has: no more than that it worked (a reel's own page says what next)
    sent.textContent = how === 'copied' ? 'Link copied.' : sentWords(how, url);
    if (how === 'failed') { location.assign(path); return; }   // its own page, where the address can be copied by hand
  });
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    run = null;
    player.stop();
    player.dropPress();   // Play pressed before its reel had come: nobody is there for it now
    player.leaveFull();   // closed while it filled the screen: the page comes back
  });
}

/** How long a voice may take to be heard before its key says it did not come, in ms. */
const HEAR_MS = 15_000;

/** <button data-hear="reel-name">: plays that reel's first line, and stops it if pressed again. */
export function startHearing() {
  for (const button of document.querySelectorAll('button[data-hear]')) {
    const audio = new Audio();
    // its own words, kept as it is pressed: pressed before this script had come, what is in it as this begins is boot.js's "One moment.", and it said that for good once the voice was done (25 Dec 2026)
    let label = [...button.childNodes], coming = false, missed = false, talking = false;
    /** The key as it is while nothing is heard: `on` its way, when it blinks, or as it was, or saying it was `lost`. */
    const rests = (on = false, lost = false) => {
      [coming, missed, talking] = [on, lost, false];
      button.classList.toggle('is-coming', on);
      button.replaceChildren(...(lost ? ['Try again', ...label.filter((part) => part.classList?.contains('sr-only'))] : label));
      button.style.minWidth = '';
    };
    let pressed = 0;   // which press it is on: one still being fetched when another voice is asked for, or this is pressed again, does not talk once it comes (24 Dec 2026)
    const stops = (lost = false) => { pressed++; audio.pause(); audio.currentTime = 0; if (coming || missed || talking) rests(false, lost); }, talker = { pause() { stops(); } };
    addTalker(talker);
    for (const over of ['ended', 'pause']) audio.addEventListener(over, () => { if (talking) rests(); });   // paused by the phone too: a call, or the headphones pulled out
    button.addEventListener('click', async () => {
      // on a slow line it said nothing until the voice came, so it was pressed again, and that stopped it as it was about to talk (25 Dec 2026)
      if (coming) return;
      if (talking) { stops(); return; }
      hush(talker);
      if (!missed) label = [...button.childNodes];
      const mine = ++pressed, gone = () => { if (mine === pressed) stops(true); }, late = setTimeout(gone, HEAR_MS);
      rests(true);
      audio.src = SILENCE;   // started in the press itself, as a phone plays nothing that begins once its words have come (unlock, player.js)
      audio.play()?.catch(() => {});
      try {
        const { reel, clipFor } = await loadReel(button.dataset.hear);
        if (mine !== pressed) return;
        audio.src = clipFor(reel.scenes[0]).url;
        audio.playbackRate = rateOf(document.documentElement.dataset.pace);   // at the pace chosen in Easier reading
        await audio.play();
        if (mine !== pressed) return;
        rests();
        // Stop is shorter: the button keeps its width while it says it, so nothing beside or under it moves
        // (beside the radio, the button after it came up beside Stop, and all under them 40 pixels with it)
        button.style.minWidth = `${button.getBoundingClientRect().width}px`;
        button.textContent = 'Stop';
        talking = true;
      } catch {
        gone();
      } finally { clearTimeout(late); }
    });
    wakes(button);   // pressed on a slow line before this had come, it did nothing, then or later (25 Dec 2026)
  }
}
