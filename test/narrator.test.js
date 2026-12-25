import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { createNarrator } from '../src/narrator.js';
import { Player } from '../src/player.js';
import { estimateSpeechMs, narrationMs, speechWatchdogMs } from '../src/timing.js';

const scenes = [{ say: 'Recorded line.' }, { say: 'A line with no recording at all.' }];
const clipFor = (s) => (s === scenes[0] ? { url: 'audio/a.mp3', seconds: 6 } : null);

function fakeAudio({ fails = false } = {}) {
  let src = '';
  return {
    loads: 0, currentTime: 0, paused: true, ended: false, onended: null, onerror: null,
    get src() { return src; },
    set src(v) { src = v; this.loads++; },
    play() { this.plays = (this.plays ?? 0) + 1; this.paused = false; return fails ? Promise.reject(Object.assign(new Error('nope'), { name: 'NotSupportedError' })) : Promise.resolve(); },
    pause() { this.paused = true; }
  };
}

function fakeSpeech() {
  return {
    spoken: [], cancelled: 0,
    getVoices: () => [{ lang: 'en-US', name: 'US' }, { lang: 'en-GB', name: 'UK' }],
    speak(u) { this.spoken.push(u); },
    cancel() { this.cancelled++; }
  };
}
class Utterance { constructor(text) { this.text = text; } }

describe('createNarrator', () => {
  beforeEach(() => mock.timers.enable({ apis: ['setTimeout', 'Date'] }));
  afterEach(() => mock.timers.reset());

  it('plays the recorded clip and reports when it ends', () => {
    const audio = fakeAudio();
    const n = createNarrator({ scenes, clipFor, audio, speech: fakeSpeech(), Utterance });
    let done = 0;
    n.speak(0, { muted: false }, () => done++);
    assert.equal(audio.src, 'audio/a.mp3');
    assert.equal(audio.paused, false);
    assert.equal(n.lastSource, 'clip');
    audio.onended();
    assert.equal(done, 1);
  });

  it('reads the line with the browser voice when there is no clip, preferring a British voice', () => {
    const speech = fakeSpeech();
    const n = createNarrator({ scenes, clipFor, audio: fakeAudio(), speech, Utterance });
    let done = 0;
    n.speak(1, { muted: false }, () => done++);
    assert.equal(n.lastSource, 'browser-voice');
    assert.equal(speech.spoken[0].text, scenes[1].say);
    assert.equal(speech.spoken[0].voice.name, 'UK');
    mock.timers.tick(estimateSpeechMs(scenes[1].say));
    speech.spoken[0].onend();
    speech.spoken[0].onend();
    assert.equal(done, 1, 'finishes once');
  });

  it('does not skip ahead when the browser voice fails or ends at once', () => {
    for (const event of ['onerror', 'onend']) {
      const speech = fakeSpeech();
      const n = createNarrator({ scenes, clipFor, audio: fakeAudio(), speech, Utterance });
      let done = 0;
      n.speak(1, { muted: false }, () => done++);
      speech.spoken[0][event]({ error: 'synthesis-failed' });
      assert.equal(done, 0, `${event} straight away waits`);
      mock.timers.tick(estimateSpeechMs(scenes[1].say));
      assert.equal(done, 1, `${event} finishes once the words would have been said`);
    }
  });

  it('falls back to the browser voice when a clip will not play', async () => {
    const speech = fakeSpeech();
    const n = createNarrator({ scenes, clipFor, audio: fakeAudio({ fails: true }), speech, Utterance });
    n.speak(0, { muted: false }, () => {});
    await Promise.resolve(); await Promise.resolve();
    assert.equal(speech.spoken.length, 1);
    assert.equal(speech.spoken[0].text, scenes[0].say);
  });

  it('moves on even when the browser voice never says it has finished', () => {
    const speech = fakeSpeech();
    const n = createNarrator({ scenes, clipFor, audio: fakeAudio(), speech, Utterance });
    let done = 0;
    n.speak(1, { muted: false }, () => done++);
    mock.timers.tick(speechWatchdogMs(scenes[1].say) - 1);
    assert.equal(done, 0);
    mock.timers.tick(1);
    assert.equal(done, 1);
  });

  it('with no voice at all, waits about as long as the words would take', () => {
    const n = createNarrator({ scenes, clipFor, audio: fakeAudio() });
    let done = 0;
    n.speak(1, { muted: false }, () => done++);
    assert.equal(n.lastSource, 'timer');
    mock.timers.tick(estimateSpeechMs(scenes[1].say));
    assert.equal(done, 1);
  });

  it('muted, stays quiet for the length of the clip', () => {
    const audio = fakeAudio(), speech = fakeSpeech();
    const n = createNarrator({ scenes, clipFor, audio, speech, Utterance });
    let done = 0;
    n.speak(0, { muted: true }, () => done++);
    assert.equal(audio.src, '');
    assert.equal(speech.spoken.length, 0);
    mock.timers.tick(5999);
    assert.equal(done, 0);
    mock.timers.tick(1);
    assert.equal(done, 1);
  });

  it('stopping silences the clip and the browser voice', () => {
    const audio = fakeAudio(), speech = fakeSpeech();
    const n = createNarrator({ scenes, clipFor, audio, speech, Utterance });
    let done = 0;
    n.speak(0, { muted: false }, () => done++).stop();
    assert.equal(audio.paused, true);
    assert.equal(audio.onended, null);
    const { stop } = n.speak(1, { muted: false }, () => done++);
    const before = speech.cancelled;
    stop();
    assert.equal(speech.cancelled, before + 1);
    mock.timers.tick(speechWatchdogMs(scenes[1].say) * 2);
    assert.equal(done, 0);
  });

  it('starts a clip part of the way in, and resumes it without loading it again', () => {
    const audio = fakeAudio();
    const n = createNarrator({ scenes, clipFor, audio, speech: fakeSpeech(), Utterance });
    const first = n.speak(0, { muted: false, from: 0 }, () => {});
    first.stop();
    const again = n.speak(0, { muted: false, from: 2500 }, () => {});
    assert.equal(again.from, 2500);
    assert.equal(audio.currentTime, 2.5);
    assert.equal(audio.loads, 1, 'the same clip is not fetched twice');
    assert.equal(audio.paused, false);
  });

  it('says from the top with the browser voice, and says so', () => {
    const speech = fakeSpeech();
    const n = createNarrator({ scenes, clipFor, audio: fakeAudio(), speech, Utterance });
    const said = n.speak(1, { muted: false, from: 3000 }, () => {});
    assert.equal(said.from, 0);
    assert.equal(speech.spoken[0].text, scenes[1].say);
  });

  it('muted part of the way in, waits only for the rest', () => {
    const n = createNarrator({ scenes, clipFor, audio: fakeAudio(), speech: fakeSpeech(), Utterance });
    let done = 0;
    const said = n.speak(0, { muted: true, from: 2000 }, () => done++);
    assert.equal(said.from, 2000);
    mock.timers.tick(3999);
    assert.equal(done, 0);
    mock.timers.tick(1);
    assert.equal(done, 1);
  });

  it('with no voice at all, part of the way in, waits only for the rest', () => {
    const n = createNarrator({ scenes, clipFor, audio: fakeAudio() });
    let done = 0;
    const said = n.speak(1, { muted: false, from: 1000 }, () => done++);
    assert.equal(said.from, 1000);
    mock.timers.tick(estimateSpeechMs(scenes[1].say) - 1000);
    assert.equal(done, 1);
  });
  it('waits for a recording that is on its way, rather than read the line in another voice', () => {
    const audio = fakeAudio(), speech = fakeSpeech(), have = new Map([[scenes[0], { url: 'audio/a.mp3', seconds: 6 }]]);
    const more = true;
    let arrived = 0, done = 0, waits = 0;
    const n = createNarrator({ scenes, clipFor: (s) => have.get(s) ?? null, audio, speech, Utterance, expecting: (s) => more && !have.has(s), onArrive: () => arrived++, onWait: () => waits++ });
    const said = n.speak(1, { muted: false, from: 2000 }, () => done++);
    assert.equal(n.lastSource, 'waiting');
    assert.equal(said.from, 0, 'when it comes it will be said from the top');
    assert.equal(waits, 1, 'and its picture waits with it');
    mock.timers.tick(250);
    mock.timers.tick(250);
    assert.deepEqual([speech.spoken.length, audio.loads, arrived], [0, 0, 0], 'nothing is said meanwhile');
    have.set(scenes[1], { url: 'audio/b.mp3', seconds: 4 });
    mock.timers.tick(250);
    assert.deepEqual([n.lastSource, audio.src, audio.paused, arrived], ['clip', 'audio/b.mp3', false, 1]);
    audio.onended();
    assert.equal(done, 1);
  });

  it('tells the player when a recording has to wait for more of it to come, and where it is when its sound begins', () => {
    const audio = fakeAudio(), heard = [];
    const n = createNarrator({ scenes, clipFor, audio, speech: fakeSpeech(), Utterance, onWait: () => heard.push('wait'), onSound: (ms) => heard.push(ms) });
    const said = n.speak(0, { muted: false }, () => {});
    audio.onwaiting();
    audio.currentTime = 0;
    audio.onplaying();
    audio.onwaiting();
    audio.currentTime = 2.5;
    audio.onplaying();
    assert.deepEqual(heard, ['wait', 0, 'wait', 2500]);
    said.stop();
    assert.deepEqual([audio.onwaiting, audio.onplaying], [null, null], 'nothing more once it is stopped');

    heard.length = 0;
    const broken = fakeAudio();
    const m = createNarrator({ scenes, clipFor, audio: broken, speech: fakeSpeech(), Utterance, onWait: () => heard.push('wait'), onSound: (ms) => heard.push(ms) });
    m.speak(0, { muted: false }, () => {});
    broken.onwaiting();
    broken.onerror();   // it never came: the browser's voice reads the line from the top instead
    broken.onplaying?.();
    assert.deepEqual(heard, ['wait', 0]);
  });

  it('stops waiting when told to, and reads the line itself if the recording is not coming after all', () => {
    const audio = fakeAudio(), speech = fakeSpeech();
    let more = true, done = 0;
    const n = createNarrator({ scenes, clipFor, audio, speech, Utterance, expecting: (s) => more && !clipFor(s) });
    n.speak(1, { muted: false }, () => done++).stop();
    mock.timers.tick(1000);
    assert.deepEqual([speech.spoken.length, audio.loads, done], [0, 0, 0], 'stopped while waiting: nothing is ever said');

    const waiting = n.speak(1, { muted: false }, () => done++);
    mock.timers.tick(250);
    more = false;   // the recorder has finished, and there is still none for this line
    mock.timers.tick(250);
    assert.equal(n.lastSource, 'browser-voice');
    assert.equal(speech.spoken[0].text, scenes[1].say);
    waiting.stop();
    assert.equal(speech.cancelled >= 1, true, 'and stopping it stops that voice too');

    n.speak(1, { muted: true }, () => done++);
    assert.equal(n.lastSource, 'muted', 'with the sound off there is nothing to wait for');
    assert.equal(createNarrator({ scenes, clipFor, audio, speech, Utterance }).speak(1, { muted: false }, () => {}).from, 0);
    assert.equal(n.speak(0, { muted: false }, () => {}).from, 0, 'a scene that has its recording is said at once');
    assert.equal(n.lastSource, 'clip');
  });

  it('pauses the player where the words stopped when the device stops the sound itself, and Play carries on from that word', () => {
    // a call comes in, headphones come out, the phone is locked: the browser pauses the recording, not the player
    const audio = fakeAudio();
    const n = createNarrator({ scenes, clipFor, audio, speech: fakeSpeech(), Utterance, onHalt: (ms) => player.pause(ms) });
    const player = new Player({ count: 2, narrator: n, durations: [6000, 3000], now: () => Date.now() });
    player.play();
    mock.timers.tick(3800);
    audio.currentTime = 3.8;
    audio.pause();
    audio.onpause();
    assert.deepEqual([player.playing, player.index, player.positionMs], [false, 0, 3800]);
    mock.timers.tick(20_000);
    assert.deepEqual([player.playing, player.index, player.positionMs], [false, 0, 3800], 'the pictures wait with the words');

    player.play();
    assert.deepEqual([player.playing, player.index, audio.currentTime, audio.paused, audio.loads], [true, 0, 3.8, false, 1], 'the same clip, from that word, not fetched again');
    assert.equal(n.lastSource, 'clip');
  });

  it('goes on with the pictures when the call ends and the device starts the sound again by itself', () => {
    const audio = fakeAudio();
    const n = createNarrator({ scenes, clipFor, audio, speech: fakeSpeech(), Utterance, onHalt: (ms) => player.pause(ms), onGoOn: () => player.play() });
    const player = new Player({ count: 2, narrator: n, durations: [6000, 3000], now: () => Date.now() });
    player.play();
    mock.timers.tick(1600);
    audio.currentTime = 1.6;
    audio.pause();
    audio.onpause();
    mock.timers.tick(20_000);   // talking
    audio.play();   // the browser, not the page
    audio.onplay();
    assert.deepEqual([player.playing, player.index, audio.paused, audio.currentTime, audio.loads], [true, 0, false, 1.6, 1], 'both go on, from that word');
    assert.equal(audio.onplay, null, 'told once');

    audio.pause();
    audio.onpause();
    player.play();
    assert.equal(audio.onplay, null, 'Play pressed first: nothing is left to go on by itself');
  });

  it('takes no pause of its own for the device stopping the sound', () => {
    const audio = fakeAudio(), halts = [];
    const n = createNarrator({ scenes, clipFor, audio, speech: fakeSpeech(), Utterance, onHalt: (ms) => halts.push(ms) });
    const said = n.speak(0, { muted: false }, () => {});
    audio.ended = true;
    audio.pause();
    audio.onpause();   // at its end the browser pauses it too, just before it says it has ended
    audio.ended = false;
    said.stop();
    assert.equal(audio.onpause, null, 'stopped: a pause it asked for is not heard');
    n.speak(0, { muted: false, from: 1000 }, () => {});
    audio.onpause();   // heard late, from the pause before it was asked to play again (a seek): it is playing
    assert.deepEqual(halts, []);
  });

  it('waits for the internet when it takes a recording away, and carries on in the same voice, never the browser\'s', () => {
    // a train goes into a tunnel: the next scene's recording cannot be had
    const audio = fakeAudio(), speech = fakeSpeech(), heard = [], hooks = new Set();
    let on = true;
    const n = createNarrator({
      scenes, clipFor, audio, speech, Utterance, online: () => on,
      whenOnline: (fn) => { hooks.add(fn); return () => hooks.delete(fn); },
      onWait: () => heard.push('wait'), onSound: (ms) => heard.push(ms)
    });
    let done = 0;
    n.speak(0, { muted: false, from: 1000 }, () => done++);
    on = false;
    audio.error = { code: 4 };   // as Chrome says it with no internet: no such recording
    audio.onerror();
    assert.deepEqual([speech.spoken.length, n.lastSource, heard], [0, 'offline', ['wait']], 'the pictures wait, and nobody else reads the line');
    mock.timers.tick(60_000);
    assert.deepEqual([speech.spoken.length, audio.plays], [0, 1], 'nothing is asked for while the device says there is no internet');

    on = true;
    audio.error = null;
    for (const back of [...hooks]) back();
    assert.deepEqual([audio.src, audio.loads, audio.plays, audio.currentTime], ['audio/a.mp3', 2, 2, 1], 'the same recording, asked for afresh, from where it was');
    assert.equal(n.lastSource, 'clip');
    audio.currentTime = 1.2;
    audio.onplaying();
    assert.deepEqual(heard, ['wait', 1200], 'and the pictures go on with it');
    assert.equal(hooks.size, 0);
    audio.onended();
    assert.equal(done, 1);
  });

  it('says so and asks again where the bytes of a recording stop with no error, and leaves a slow line alone', () => {
    // on a train the reel stood still for ever, and pressing Pause and Play did nothing (25 Dec 2026)
    let end = 1, waits = 0;
    const audio = Object.assign(fakeAudio(), { readyState: 2, buffered: { length: 1, end: () => end } });
    const n = createNarrator({ scenes, clipFor, audio, onWait: () => waits++, online: () => true });
    n.speak(0, { muted: false }, () => {});
    audio.currentTime = 1;
    for (let i = 0; i < 20; i++) { end += 0.1; mock.timers.tick(1000); }
    assert.deepEqual([audio.loads, waits], [1, 0], 'a little of it each second is coming');
    for (let i = 0; i < 14; i++) mock.timers.tick(1000);
    assert.deepEqual([waits, n.lastSource, audio.paused], [1, 'offline', true]);
    for (let i = 0; i < 60; i++) mock.timers.tick(1000);
    assert.ok(audio.loads > 1 && audio.currentTime === 1, 'asked for again, from where it stopped');
  });

  it('gives a slow line time before its first sound, and longer each time it asks', () => {
    const audio = Object.assign(fakeAudio(), { readyState: 0, buffered: { length: 0, end: () => 0 } });
    let waits = 0;
    const n = createNarrator({ scenes, clipFor, audio, onWait: () => waits++, online: () => true });
    n.speak(0, { muted: false }, () => {});
    for (let i = 0; i < 16; i++) mock.timers.tick(1000);
    assert.deepEqual([audio.loads, waits], [1, 0], 'asked afresh after 7 seconds, one that takes 8 to come never spoke');
    for (let i = 0; i < 8; i++) mock.timers.tick(1000);
    assert.deepEqual([audio.loads, waits], [2, 1]);
    for (let i = 0; i < 30; i++) mock.timers.tick(1000);
    assert.equal(audio.loads, 2, 'and the next has twice as long');
  });

  it('asks again on Play for a recording that broke while it was paused', () => {
    const audio = fakeAudio(), n = createNarrator({ scenes, clipFor, audio });
    const { stop } = n.speak(0, { muted: false }, () => {});
    stop();
    audio.error = { code: 2 };
    n.speak(0, { muted: false, from: 3000 }, () => {});
    assert.deepEqual([audio.loads, audio.currentTime], [2, 3]);
  });

  it('is not started from outside once it is paused, but for another sound of the page\u2019s', () => {
    const audio = fakeAudio(), n = createNarrator({ scenes, clipFor, audio });
    n.speak(0, { muted: false }, () => {}).stop();
    audio.play();
    audio.onplay();
    assert.equal(audio.paused, true, 'a headset\u2019s own key');
    audio.src = 'data:audio/wav;base64,silence';
    audio.play();
    audio.onplay?.();
    assert.equal(audio.paused, false);
    n.speak(0, { muted: false }, () => {});
    audio.onplay?.();
    assert.equal(audio.paused, false, 'and Play plays it');
  });

  it('says that nothing says it, where a device has no voice at all or its voice fails', () => {
    const told = [], ask = (more) => createNarrator({ scenes, clipFor, onMissing: (...one) => told.push(one), ...more }).speak(1, { muted: false }, () => {});
    ask({});
    assert.deepEqual(told.splice(0), [[1, 'silent']]);
    const speech = fakeSpeech();
    ask({ speech, Utterance });
    speech.spoken[0].onerror();
    assert.deepEqual(told, [[1, 'device'], [1, 'silent']]);
  });

  it('asks again now and then for a recording that stopped coming while the device says it is online, a few times at most', () => {
    const audio = fakeAudio(), speech = fakeSpeech(), hooks = new Set();
    const n = createNarrator({ scenes, clipFor, audio, speech, Utterance, online: () => true, whenOnline: (fn) => { hooks.add(fn); return () => hooks.delete(fn); } });
    const said = n.speak(0, { muted: false }, () => {});
    const lose = () => { audio.error = { code: 2 }; audio.onerror(); };   // MEDIA_ERR_NETWORK
    lose();
    assert.equal(n.lastSource, 'offline');
    mock.timers.tick(3000);
    assert.deepEqual([audio.plays, n.lastSource], [2, 'clip']);
    for (let i = 0; i < 100; i++) { lose(); mock.timers.tick(3000); }
    assert.equal(audio.plays, 41, 'forty times, two minutes, then only when the internet comes back');
    assert.equal(speech.spoken.length, 0);
    lose();
    for (const back of [...hooks]) back();
    assert.equal(audio.plays, 42);
    lose();
    said.stop();
    assert.equal(hooks.size, 0, 'stopped, it waits for nothing');
    for (const back of [...hooks]) back();
    mock.timers.tick(10_000);
    assert.equal(audio.plays, 42);
  });

  it('never reads a line in the device\'s voice where only recordings may: it asks again, then leaves it unsaid for as long as it would take', () => {
    const audio = fakeAudio(), speech = fakeSpeech(), heard = [];
    let done = 0, there = null;
    const n = createNarrator({
      scenes, clipFor: (s) => clipFor(s) ?? there, audio, speech, Utterance, only: () => true,
      onMissing: (index, how) => heard.push([index, how]), onWait: () => heard.push('wait'), onSound: (ms) => heard.push(ms)
    });
    n.speak(1, { muted: false }, () => done++);
    assert.deepEqual([n.lastSource, heard], ['missing', ['wait', [1, 'asked']]], 'the pictures wait, and the page asks for the reel again');
    for (const ms of [1000, 1000, 999]) mock.timers.tick(ms);
    assert.deepEqual(heard.filter((one) => one !== 'wait'), [[1, 'asked']], 'once');
    mock.timers.tick(1);
    assert.deepEqual([n.lastSource, heard.slice(-2)], ['unsaid', [[1, 'unsaid'], 0]], 'three seconds is all it waits');
    mock.timers.tick(narrationMs(scenes[1], null) - 1);
    assert.equal(done, 0);
    mock.timers.tick(1);
    assert.deepEqual([done, speech.spoken.length], [1, 0]);

    heard.length = 0;
    const said = n.speak(1, { muted: false }, () => done++);
    there = { url: 'audio/b.mp3', seconds: 5 };
    mock.timers.tick(1000);
    assert.deepEqual([n.lastSource, audio.src], ['clip', 'audio/b.mp3']);
    audio.onplaying();
    audio.ontimeupdate();
    audio.onplaying();
    assert.deepEqual(heard, ['wait', [1, 'asked'], 0, 0], 'it says that it plays: not heard yet');
    audio.currentTime = 0.25;
    audio.ontimeupdate();
    audio.ontimeupdate();
    assert.deepEqual(heard.slice(4), [[1, 'found']], 'there after all: said from the top, and told once');
    said.stop();

    there = null;
    n.speak(1, { muted: false }, () => done++).stop();
    mock.timers.tick(20_000);
    assert.deepEqual([done, n.lastSource], [1, 'missing'], 'stopped, it asks for nothing');
  });

  // Firefox on a computer with no speakers, 24 December 2026: every recording says that it plays, and an instant later that it cannot
  // be played. A line's was asked for 174 times in 35 seconds, and the reel stood at its first picture
  it('goes on without its sound where the device cannot play it, a line\'s own length, and tries the next line afresh', () => {
    for (const recordingsOnly of [true, false]) {
      const audio = fakeAudio(), speech = fakeSpeech(), heard = [];
      let done = 0;
      const n = createNarrator({ scenes, clipFor, audio, speech, Utterance, only: () => recordingsOnly, onMissing: (index, how) => heard.push([index, how]), onSound: (ms) => heard.push(ms) });
      const deaf = () => { audio.onplaying(); audio.error = { code: 3 }; audio.onerror(); };   // MEDIA_ERR_DECODE
      n.speak(0, { muted: false }, () => done++);
      deaf();
      assert.deepEqual([n.lastSource, heard, audio.paused], ['silent', [0, [0, 'silent'], 0], true]);
      mock.timers.tick(narrationMs(scenes[0], clipFor(scenes[0])) - 1);
      assert.equal(done, 0);
      mock.timers.tick(1);
      assert.deepEqual([done, audio.plays, speech.spoken.length], [1, 1, 0], 'asked for once, and no other voice');

      // the speakers taken away part of the way in: it goes on from there
      heard.length = 0;
      audio.error = null;
      n.speak(0, { muted: false }, () => done++);
      assert.deepEqual([n.lastSource, audio.loads], ['clip', 2], 'the next is tried afresh');
      audio.onplaying();
      audio.currentTime = 1;
      audio.ontimeupdate();
      audio.ontimeupdate();
      deaf();
      assert.deepEqual(heard, [0, [0, 'heard'], 1000, [0, 'silent'], 1000]);
      mock.timers.tick(narrationMs(scenes[0], clipFor(scenes[0])) - 1000);
      assert.equal(done, 2);
      mock.timers.tick(60_000);
      assert.deepEqual([done, audio.plays], [2, 2], 'and nothing more of it');
    }
  });

  it('goes on without its sound where the device says that it plays, and it stands still', () => {
    const audio = Object.assign(fakeAudio(), { readyState: 4 }), heard = [];
    let done = 0;
    const n = createNarrator({ scenes, clipFor, audio, only: () => true, onMissing: (index, how) => heard.push(how) });
    const said = n.speak(0, { muted: false }, () => done++);
    for (let i = 1; i <= 3; i++) { audio.currentTime = i; mock.timers.tick(1000); }
    assert.equal(n.lastSource, 'clip', 'it moves on: left alone');
    audio.readyState = 2;
    for (let i = 0; i < 9; i++) mock.timers.tick(1000);
    assert.equal(n.lastSource, 'clip', 'more of it is on its way: waited for');
    audio.readyState = 4;
    for (let i = 0; i < 3; i++) mock.timers.tick(1000);
    audio.paused = true;
    for (let i = 0; i < 9; i++) mock.timers.tick(1000);
    assert.equal(n.lastSource, 'clip', 'paused: left alone');
    audio.paused = false;
    for (let i = 0; i < 4; i++) mock.timers.tick(1000);
    assert.deepEqual([n.lastSource, heard, audio.paused], ['silent', ['silent'], true]);
    said.stop();
    mock.timers.tick(60_000);
    assert.equal(done, 0, 'stopped, it says nothing');
  });

  it('waits at Play, in a reel only recordings may say, where the browser lets no sound start without a press', async () => {
    const audio = fakeAudio(), speech = fakeSpeech(), halted = [];
    audio.play = () => Promise.reject(Object.assign(new Error('press first'), { name: 'NotAllowedError' }));
    createNarrator({ scenes, clipFor, audio, speech, Utterance, only: () => true, onHalt: (ms) => halted.push(ms) }).speak(0, { muted: false, from: 1500 }, () => {});
    await Promise.resolve(); await Promise.resolve();
    assert.deepEqual([halted, speech.spoken.length], [[1500], 0]);
  });

  it('tells the page when the device\'s own voice reads a line, in a reel with no recordings', () => {
    const heard = [];
    createNarrator({ scenes, clipFor, audio: fakeAudio(), speech: fakeSpeech(), Utterance, onMissing: (index, how) => heard.push([index, how]) }).speak(1, { muted: false }, () => {});
    assert.deepEqual(heard, [[1, 'device']]);
  });

  it('still reads a recording that is truly missing in the browser\'s voice, in a reel that may have one', () => {
    const audio = fakeAudio(), speech = fakeSpeech();
    const n = createNarrator({ scenes, clipFor, audio, speech, Utterance, online: () => true, whenOnline: () => () => {} });
    n.speak(0, { muted: false }, () => {});
    audio.error = { code: 4 };
    audio.onerror();
    assert.deepEqual([n.lastSource, speech.spoken.length], ['browser-voice', 1]);
  });
});
