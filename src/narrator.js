// Who does the talking. A recorded clip when the reel has one for the scene; otherwise
// the browser's own voice; otherwise (or with the sound off) a quiet timer that takes
// about as long as the words would.
import { estimateSpeechMs, narrationMs, speechWatchdogMs } from './timing.js';

/** How often a narrator waiting for a recording looks for it, in ms. */
const WAIT_MS = 250;

/**
 * How often a narrator whose recording the internet took away asks for it again while the device says it is online,
 * in ms, and how many times at most for one scene: after that only the internet coming back, or a press, asks again.
 */
const AGAIN_MS = 3000;
const AGAIN_TIMES = 40;

/**
 * How often a narrator that has no voice but the recordings' (`only`) looks again for one that is not there, or will not play, in ms, and how many
 * times: then its line goes unsaid, for as long as it would take.
 */
const MISSING_MS = 1000;
const MISSING_TIMES = 3;

/** MediaError.MEDIA_ERR_NETWORK: a recording that stopped coming, not one that is not there. */
const NETWORK_ERROR = 2;

/**
 * MediaError.MEDIA_ERR_DECODE: a recording that came and cannot be played. It is what Firefox says on a computer with no
 * speakers, or as they are taken away, each time an instant after it has said that it plays (24 December 2026).
 */
const PLAY_ERROR = 3;

/** How far on its sound must have gone, in ms, before a recording is one that plays. */
const HEARD_MS = 200;

/** How often a narrator looks whether a sound that says it plays moves on, in ms, and how many times it may be found where it was. */
const STILL_MS = 1000;
const STILL_TIMES = 4;
/** How many looks in a row with nothing more of a recording come before it is asked for again: a slow line that still moves is left alone. */
const DRY_TIMES = 12, DRY_FIRST = 18;

/**
 * @param {object} o
 * @param {Array<{ say: string }>} o.scenes
 * @param {(scene: object) => ({ url: string, seconds: number } | null)} o.clipFor
 * @param {HTMLAudioElement} [o.audio]        plays recorded clips
 * @param {SpeechSynthesis} [o.speech]        the browser's voice, if it has one
 * @param {Function} [o.Utterance]            SpeechSynthesisUtterance
 * @param {string} [o.lang]                   preferred voice language for the browser voice
 * @param {{ set: Function, clear: Function }} [o.timer]
 * @param {() => number} [o.now]              a clock in milliseconds
 * @param {(scene: object) => boolean} [o.expecting]  true while a scene's recording is still on its way (a reel
 *   that plays while it is being recorded): the narrator waits for it rather than read the line in another voice
 * @param {() => boolean} [o.only]            true where a scene is said in its recording or not at all, as in a reel that has
 *   recordings on the website: a scene whose own was missing was read by the phone, between two in the voice somebody had
 *   chosen (23 December 2026). It is asked for again, and only then left unsaid, with its words on the screen
 * @param {(index: number, how: 'asked' | 'found' | 'unsaid' | 'device' | 'silent' | 'heard') => void} [o.onMissing]  called, with `only`, as a scene's recording is
 *   missed, for the page to ask for the reel again; as it is found after all; or as its line goes unsaid; and, without it, as the device's voice reads a line;
 *   and, either way, as a line that has its recording goes on without its sound, as the device cannot play it ('silent'), and once it is 'heard' after all
 * @param {() => void} [o.onArrive]           called when a recording that was waited for begins
 * @param {() => void} [o.onWait]            called when a recording, or more of its sound, has to be waited for, and
 * @param {(ms: number) => void} [o.onSound]  when it begins or picks up again, with how far into it it is: on a slow
 *   connection a scene's recording took seconds to come, and its pictures ran on without it
 * @param {(ms: number) => void} [o.onHalt]   called when the device stops a recording's sound by itself (a call, a
 *   notification, headphones out, the phone locked), with how far into it it is: the player pauses there. Its pictures
 *   ran on to the scene's end and stayed there, still saying Pause (bug hunt on phones, 18 Dec 2026)
 * @param {() => void} [o.onGoOn]             called when the device gives the sound back and starts it again by itself (the call has ended): the player
 *   plays on. The voice finished its line over a still picture and a key that said Play (24 Dec 2026)
 * @param {() => boolean} [o.online]          whether the device has the internet: navigator.onLine
 * @param {(fn: () => void) => () => void} [o.whenOnline]  calls `fn` each time the internet comes back ('online'), and
 *   returns how to stop
 * @returns {import('./player.js').Narrator & { lastSource: string }}
 */
export function createNarrator({ scenes, clipFor, audio, speech, Utterance, lang = 'en-GB', timer, now = () => Date.now(), expecting = () => false, only = () => false, onGoOn = () => {}, onMissing = () => {}, onArrive = () => {}, onWait = () => {}, onSound = () => {}, onHalt = () => {}, online, whenOnline }) {
  timer ??= { set: (fn, ms) => setTimeout(fn, ms), clear: (id) => clearTimeout(id) };
  online ??= () => globalThis.navigator?.onLine !== false;
  whenOnline ??= (fn) => {
    if (!globalThis.addEventListener) return () => {};
    globalThis.addEventListener('online', fn);
    return () => globalThis.removeEventListener('online', fn);
  };
  const narrator = { lastSource: 'none', speak };
  let loaded = null, held = null;   // the clip the audio element has loaded, so resuming it does not fetch it again, and what the element said it held then
  const silent = new Set();   // the scenes that went on without their sound, by number

  function quietly(ms, done) {
    const id = timer.set(done, Math.max(0, ms));
    return () => timer.clear(id);
  }

  function pickVoice() {
    const voices = speech.getVoices?.() ?? [];
    const base = lang.split('-')[0].toLowerCase();
    return voices.find((v) => v.lang?.toLowerCase() === lang.toLowerCase())
      ?? voices.find((v) => v.lang?.toLowerCase().startsWith(base))
      ?? null;
  }

  /** Reads the scene with the browser's voice, which can only start a line from the top. */
  function aloud(scene, done, failed = () => {}) {
    const u = new Utterance(scene.say);
    narrator.lastSource = 'browser-voice';
    const voice = pickVoice();
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? lang;
    u.rate = 0.95;
    let over = false, hold = null;
    const startedAt = now();
    const finish = () => { if (!over) { over = true; timer.clear(watchdog); timer.clear(hold); done(); } };
    // A browser with no voices ends (or fails) at once without saying a word. Nobody can say
    // the line faster than this, so an earlier end waits out the rest quietly instead of skipping.
    const finishNoSooner = (ms) => () => {
      const left = ms - (now() - startedAt);
      if (left > 0) { timer.clear(hold); hold = timer.set(finish, left); } else finish();
    };
    // some browsers never report the end of speech at all, so never wait forever
    const watchdog = timer.set(finish, speechWatchdogMs(scene.say));
    u.onend = finishNoSooner(Math.round(estimateSpeechMs(scene.say) * 0.4));
    u.onerror = () => { failed(); finishNoSooner(narrationMs(scene, null))(); };
    speech.cancel();
    speech.speak(u);
    return () => { over = true; timer.clear(watchdog); timer.clear(hold); u.onend = u.onerror = null; speech.cancel(); };
  }

  function unrecorded(index, from, done) {
    const scene = scenes[index];
    if (speech && Utterance) { onMissing(index, 'device'); return { stop: aloud(scene, done, () => onMissing(index, 'silent')), from: 0 }; }
    narrator.lastSource = 'timer';
    onMissing(index, 'silent');   // no voice at all: whoever shows it writes out every word
    return { stop: quietly(narrationMs(scene, null) - from, done), from };
  }

  /** Waits for a scene's recording, looking for it a few times a second, then says the scene from the top. */
  function awaited(index, done) {
    narrator.lastSource = 'waiting';
    let stopped = false, id = null, saying = null;
    const look = () => {
      if (stopped) return;
      const scene = scenes[index];
      if (!clipFor(scene) && expecting(scene)) { id = timer.set(look, WAIT_MS); return; }
      onArrive();
      saying = speak(index, { muted: false, from: 0 }, done);   // its recording, or if it is no longer coming, the usual stand-in
    };
    id = timer.set(look, WAIT_MS);
    onWait();   // its picture played to its end with nobody saying a word, and then again with the words (25 Dec 2026)
    return { from: 0, stop() { stopped = true; timer.clear(id); saying?.stop(); } };
  }

  /** Looks again for a scene's recording that is not there or would not play, the `tries`th time, and then leaves its line unsaid, for as long as it would take. */
  function missed(index, tries, done) {
    if (tries >= MISSING_TIMES) {
      narrator.lastSource = 'unsaid';
      onMissing(index, 'unsaid');
      onSound(0);
      return { from: 0, stop: quietly(narrationMs(scenes[index], null), done) };
    }
    narrator.lastSource = 'missing';
    onWait();
    if (tries === 0) onMissing(index, 'asked');
    let saying = null;
    const id = timer.set(() => { saying = speak(index, { muted: false, from: 0, tries: tries + 1 }, done); }, MISSING_MS);
    return { from: 0, stop() { timer.clear(id); saying?.stop(); } };
  }

  function speak(index, { muted, from = 0, tries: missing = 0 }, done) {
    const scene = scenes[index];
    const clip = clipFor(scene);
    if (muted) { narrator.lastSource = 'muted'; return { stop: quietly(narrationMs(scene, clip) - from, done), from }; }
    if (!clip && audio && expecting(scene)) return awaited(index, done);
    if (!clip && audio && only()) return missed(index, missing, done);
    if (!clip || !audio) return unrecorded(index, from, done);

    narrator.lastSource = 'clip';
    let stopped = false, fallback = null, cut = null, at = from, tries = 0, watch = null;
    const heard = () => !stopped && !fallback && !cut;   // what the audio element says is about this scene's recording, playing
    const fail = () => {
      if (!heard()) return;
      loaded = null;
      // The internet went (a tunnel, a lift): the pictures wait for it, and the line carries on in the same voice. The
      // browser's own voice read a whole scene in another, robot voice (bug hunt on phones, 18 Dec 2026): it is only
      // for a recording that is not there.
      if (audio.error?.code === PLAY_ERROR) { unheard(); return; }   // first, as a saved reel is played with no internet, on a computer with no speakers
      if (!online() || audio.error?.code === NETWORK_ERROR) { lost(); return; }
      if (only()) { fallback = missed(index, missing, done).stop; return; }
      fallback = unrecorded(index, 0, done).stop;   // the clip is missing or would not play: read it aloud instead
      onSound(0);
    };
    /**
     * Goes on without its sound, from where that stopped, for as long as the rest of the line takes: this device has nothing
     * to play it on. Asked for again and again it kept the reel at its first line for ever. The next line is tried afresh,
     * so speakers put back are heard.
     */
    const unheard = () => {
      at = Math.max(at, Math.round((audio.currentTime || 0) * 1000));
      loaded = null;
      narrator.lastSource = 'silent';
      fallback = quietly(narrationMs(scene, clip) - at, done);
      audio.pause();
      silent.add(index);
      onMissing(index, 'silent');
      onSound(at);
    };
    /** Looks now and then whether the sound moves on: a device may say that it plays, and nothing more. */
    let was = null, still = 0, had = -1, dry = 0;
    const look = () => {
      if (stopped || fallback) return;
      still = heard() && !audio.paused && audio.readyState >= 3 && audio.currentTime === was ? still + 1 : 0;
      was = audio.currentTime;
      // and whether any more of it comes: on a train its bytes may stop with no error at all, and the reel stood still for ever and said nothing (25 Dec 2026)
      const got = audio.buffered?.length ? audio.buffered.end(audio.buffered.length - 1) : 0;
      dry = heard() && !audio.paused && audio.readyState < 3 && got === had ? dry + 1 : 0;
      had = got;
      // a slow connection that still works is given time, before its first sound the most, and longer each time it is asked: asked afresh after 7 seconds each time, one that took 8 never spoke
      if (dry >= (got ? DRY_TIMES : DRY_FIRST) * (1 + Math.min(tries, 3))) { dry = 0; loaded = null; lost(); audio.pause(); }   // nor may it go on by itself while the pictures wait
      if (still < STILL_TIMES) watch = timer.set(look, STILL_MS);
      else unheard();
    };
    /** Waits for the internet, then asks for the recording again, from where it stopped. */
    const lost = () => {
      at = Math.max(at, Math.round((audio.currentTime || 0) * 1000));
      narrator.lastSource = 'offline';
      let wait = null;
      const again = (back) => {
        if (stopped || !cut) return;
        if (!back && !online()) { arm(); return; }
        cut.stop();
        cut = null;
        narrator.lastSource = 'clip';
        begin(at);
      };
      const arm = () => { if (tries++ < AGAIN_TIMES) wait = timer.set(() => again(false), AGAIN_MS); };
      const unhook = whenOnline(() => again(true));
      cut = { stop() { unhook(); timer.clear(wait); } };
      arm();
      onWait();
    };
    audio.onended = () => { if (heard()) { timer.clear(watch); done(); } };
    audio.onerror = fail;
    audio.onwaiting = () => { if (heard()) onWait(); };
    audio.onplaying = () => {
      if (heard()) onSound(Math.round(audio.currentTime * 1000));
    };
    // found once it has been heard, not as it says that it plays, which a device with no speakers says of every one
    audio.ontimeupdate = () => {
      if (!heard() || !(missing || silent.has(index)) || audio.currentTime * 1000 < from + HEARD_MS) return;
      onMissing(index, missing ? 'found' : 'heard');
      missing = 0;
      silent.delete(index);
    };
    // stopped by the device, not by stop() (which lets go of it first), nor at its end (which pauses it too), nor a pause
    // from before it was asked to play again (an event is heard only after what set it off has finished)
    audio.onplay = null;
    audio.onpause = () => {
      if (!heard() || audio.ended || !audio.paused) return;
      onHalt(Math.round(audio.currentTime * 1000));
      // the call over, the phone gives the sound back and the browser starts the recording by itself: the pictures go on with it
      audio.onplay = () => { audio.onplay = null; audio.pause(); onGoOn(); };
    };
    let asked = 0;
    const begin = (ms) => {
      const ask = ++asked;   // a refusal heard late, of an ask from before the internet went, is not this one's
      // something else may have been put in it since (unlock, site/js/player.js: a silence, to let a phone play): the line it was paused in was then silent, and passed over (25 Dec 2026)
      if (loaded !== clip.url || audio.src !== held || audio.error) {   // or it broke while it was paused: Play then did nothing, for good
        audio.src = clip.url;
        loaded = clip.url;
        held = audio.src;
      }
      audio.currentTime = ms / 1000;
      const playing = audio.play();
      if (playing?.catch) {
        playing.catch((err) => {
          if (err?.name === 'AbortError' || ask !== asked) return;
          if (err?.name === 'NotAllowedError' && only()) { if (heard()) onHalt(ms); return; }   // the browser wants a press first: it waits at Play
          fail();
        });
      }
    };
    begin(from);
    watch = timer.set(look, STILL_MS);
    return {
      from,
      stop() {
        stopped = true;
        timer.clear(watch);
        audio.onended = audio.onerror = audio.onwaiting = audio.onplaying = audio.ontimeupdate = audio.onpause = null;
        audio.pause();
        const mine = audio.src;
        audio.onplay = () => { if (audio.src === mine) audio.pause(); };   // a headset's own key plays the sound by itself, and the voice ran on over a still picture (25 Dec 2026)
        if (fallback) fallback();
        if (cut) cut.stop();
      }
    };
  }

  return narrator;
}
