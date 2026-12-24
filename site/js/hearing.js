// the box's microphone, where the browser's own speech recognition does not work (Brave has
// the name with nothing behind it, and Firefox's must be downloaded first: speechHere,
// notes.js): the page records what is said and sends it to the service as it is said (POST
// /hear, service/hear.mjs), which writes it down. The words so far are shown as they come
// back, and put right as more is heard: the next piece goes as soon as the last is back, so
// they keep up with the speaker as well as the service
// can. Only the Listener and downsample() are needed by Node, which tests them; the rest runs
// in a page.
import { reach } from './older.js';

/** Samples a second the service takes: mono, 16-bit. */
export const RATE = 16_000;

/** Longer than this, in seconds, and what is said is cut at a pause, and that much written down for good. */
export const CUT_AFTER = 7;

/** How far back from the end a cut may be, in seconds: it is made at the quietest moment in that stretch. */
export const CUT_WITHIN = 3;

/** Under this, in seconds, there is nothing yet worth sending. */
const LEAST = 0.4;

/** The first piece, in seconds: the first words are on their way as soon as there is a word or two to hear. */
export const FIRST = 0.9;

/** How much more, in seconds, must be recorded before the words so far are asked for again. */
export const STEP = 0.5;

/** A pause this long, in seconds, and the words before it are written down for good. */
const PAUSE = 1;

/** How often, in ms, the page looks whether there is more to send. Nothing is sent while a piece is on its way. */
export const TICK = 100;
/** How long, in ms, a browser has to begin once the microphone is open. */
export const RUNS_WITHIN = 4000;

/** The longest piece ever sent, in seconds, under what the service takes (HEAR_MOST_SECONDS, service/hear.mjs): one waiting its turn may leave more than CUT_AFTER behind it. */
export const LONGEST = 10;

/** How long after a piece was turned away it is sent again, in ms, and then again: the service hears one at a time, and on a busy day is asked for more than may wait their turn. */
export const AGAIN = [1000, 2500];

/** Quieter than this everywhere (of 32,767), and nothing was said. */
const HUSH = 400;

/** `samples` (floats from -1 to 1) at `from` a second, as 16-bit samples at RATE: each new sample the mean of the old ones it stands for. */
export function downsample(samples, from) {
  const step = from / RATE, out = new Int16Array(Math.floor(samples.length / step));
  for (let i = 0; i < out.length; i++) {
    const a = Math.floor(i * step), b = Math.max(a + 1, Math.floor((i + 1) * step));
    let sum = 0;
    for (let j = a; j < b; j++) sum += samples[j];
    out[i] = Math.max(-32768, Math.min(32767, Math.round((sum / (b - a)) * 32767)));
  }
  return out;
}

/** Where the quietest twentieth of a second is, between samples `from` and `to` of `pcm`: the sample to cut at. */
export function quietest(pcm, from, to) {
  const span = RATE / 20;
  let best = to, least = Infinity;
  for (let at = Math.max(0, from); at + span <= to; at += span / 2) {
    let sum = 0;
    for (let j = at; j < at + span; j++) sum += pcm[j] * pcm[j];
    if (sum < least) { least = sum; best = at + span / 2; }
  }
  return Math.round(best);
}

const join = (...parts) => parts.map((part) => part.trim()).filter(Boolean).join(' ');

const quietFrom = (pcm, from = 0) => !pcm.subarray(from).some((sample) => Math.abs(sample) > HUSH);

/**
 * What is said, as it is said. add() takes the samples recorded (16-bit, at RATE); step(),
 * called every TICK, sends what has not been written down for good to `send(pcm)`, which
 * resolves to its words: the first piece once FIRST seconds are recorded, and each next as
 * soon as the last is back and STEP seconds more are recorded, unless nothing more was said
 * (a pause sends nothing, and after PAUSE the words before it are written down for good).
 * What runs past CUT_AFTER seconds is cut at a pause and written down for good, so no piece
 * sent is ever long, and the words so far are always quick to come back. `onText(words)` is
 * told every change. finish() sends the rest, unless nothing more was said after the words so
 * far were heard, and resolves to all of it. A piece that could not be heard is sent twice more (`again`, AGAIN), as nothing
 * recorded meanwhile is lost; after that `failed` says why, and nothing more is sent.
 */
export class Listener {
  constructor({ send, onText = () => {}, again = AGAIN }) {
    Object.assign(this, { send, onText, again });
    this.kept = '';     // written down for good
    this.guess = '';    // what the rest is heard as, so far
    this.tail = new Int16Array(0);   // recorded, and not yet written down for good
    this.asked = 0;     // how much of the tail was last sent
    this.guessed = 0;   // how much of the tail the guess heard
    this.begun = false;
    this.busy = null;
    this.failed = null;
  }

  add(samples) {
    const longer = new Int16Array(this.tail.length + samples.length);
    longer.set(this.tail);
    longer.set(samples, this.tail.length);
    this.tail = longer;
  }

  get text() { return join(this.kept, this.guess); }

  /** Sends what there is, unless a piece is still on its way, or too little more has been recorded since the last. */
  step() {
    if (this.busy || this.failed) return this.busy;
    if (quietFrom(this.tail, this.asked)) {
      // nothing said since the last piece was sent: its words stand, and nothing is sent. After a second of quiet they
      // are written down for good as they are, and the quiet let go, so what is said next is sent on its own
      if (this.tail.length - this.guessed > PAUSE * RATE) {
        this.kept = join(this.kept, this.guess);
        this.guess = '';
        this.tail = this.tail.slice(this.tail.length - RATE / 2);
        this.asked = this.guessed = 0;
      }
      return null;
    }
    if (this.tail.length > CUT_AFTER * RATE) {
      return this.ask(this.cut(), true);
    }
    if (this.tail.length < (this.begun ? LEAST : FIRST) * RATE || this.tail.length - this.asked < STEP * RATE) return null;
    return this.ask(this.tail, false);
  }

  /** Cuts what is waiting at a pause, and gives what came before it. */
  cut() {
    const end = Math.min(this.tail.length, LONGEST * RATE), at = quietest(this.tail, end - CUT_WITHIN * RATE, end), piece = this.tail.slice(0, at);
    this.tail = this.tail.slice(at);
    this.asked = this.guessed = 0;
    return piece;
  }

  ask(piece, forGood) {
    const heard = this.tail.length, before = this.text;
    this.begun = true;
    if (!forGood) this.asked = heard;
    this.busy = (quietFrom(piece) ? Promise.resolve('') : this.hear(piece)).then((words) => {
      if (forGood) {
        this.kept = join(this.kept, words);
        this.guess = '';
      } else if (this.tail.length >= heard) {   // still the start of what is waiting
        this.guess = words;
        this.guessed = heard;
      }
      if (this.text !== before) this.onText(this.text);
    }, (err) => { this.failed = err; }).finally(() => { this.busy = null; });
    return this.busy;
  }

  /** The words of `piece`, asked for again where the service was too busy for it; not where its answer never came (`late`), as they have waited long enough. */
  async hear(piece) {
    for (const ms of this.again) {
      try { return await this.send(piece); } catch (err) { if (err?.late) throw err; await new Promise((ok) => { setTimeout(ok, ms); }); }
    }
    return this.send(piece);
  }

  /**
   * Writes down the rest for good, and resolves to everything said. Rejects if a piece could not be heard. Where
   * nothing was said after the words so far were heard (a speaker stops talking, then presses Done), they are kept
   * as they are, at once: sent again, the whole of it took another second and a half to come back the same.
   */
  async finish() {
    while (this.busy) await this.busy;
    while (!this.failed && this.tail.length > LONGEST * RATE) await this.ask(this.cut(), true);
    if (!this.failed) {
      const rest = this.tail;
      this.tail = new Int16Array(0);
      if (rest.length < 0.15 * RATE || quietFrom(rest, this.guessed)) this.kept = join(this.kept, this.guess);
      else await this.ask(rest, true);
    }
    if (this.failed) throw this.failed;
    this.guess = '';
    return this.text;
  }
}

/** True where a page can record the microphone for the service to hear. */
export const canRecord = (scope = globalThis) => Boolean(scope.navigator?.mediaDevices?.getUserMedia && scope.AudioWorkletNode && scope.AudioContext);

/**
 * Has the service make ready to hear (POST /hear with nothing in it): its model takes a few seconds to load the first
 * time, so a page that will record asks for it as it opens, not when the first words are sent. Never fails.
 */
export function wakeHearing(endpoint = '/hear') {
  try {
    fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: new Uint8Array(0) }).catch(() => {});
  } catch {
    // no fetch here: the first piece wakes it instead
  }
}

/**
 * Starts recording, for the service to write down. Resolves to { stop() }, once the
 * microphone is on (the browser may ask first); stop() resolves to everything said.
 * `onText(words)` is told the words so far as they come back, and `onLost()` that no more can be heard, for whoever is
 * still talking to be told at once: it went on looking as if it listened until they pressed Done. `endpoint` is where to send it.
 * Call it in the press itself: the sound is made ready while the browser opens the microphone.
 */
export async function recordForService({ onText, onLost = () => {}, endpoint = '/hear' }) {
  const context = new AudioContext();
  let stream = null;
  const end = () => { for (const track of stream?.getTracks() ?? []) track.stop(); context.close().catch(() => {}); };
  try {
    const opening = navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    const worklet = '/site/js/hear-worklet.js';   // as it is now where this page's own has gone since it was opened: it stands alone
    const loading = context.audioWorklet.addModule(new URL('./hear-worklet.js', import.meta.url)).catch(() => context.audioWorklet.addModule(worklet));
    loading.catch(() => {});   // the microphone may be refused first
    stream = await opening;
    await loading;
    // a browser may hold a new one paused, after the wait for the microphone; and Firefox for good on a computer with nothing to
    // play sound through (no speakers, a remote desktop): the box said "Listening" and heard nobody, so it is given up on
    context.resume().catch(() => {});
    for (let waited = 0; context.state === 'suspended' && waited < RUNS_WITHIN; waited += TICK) await new Promise((ok) => { setTimeout(ok, TICK); });
    if (context.state === 'suspended') throw new Error('not heard');
  } catch (err) {
    end();
    throw err;
  }
  const listener = new Listener({
    onText,
    send: async (pcm) => {
      // a piece that never comes back is one not heard, and the box says so: somebody who had finished speaking was left before "One moment." (24 Dec 2026)
      const { ok, answer } = await reach(endpoint, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: pcm });
      if (!ok || !answer) throw new Error('not heard');
      return answer.text ?? '';
    }
  });
  const node = new AudioWorkletNode(context, 'pixelreel-hear');
  node.port.onmessage = (e) => listener.add(downsample(e.data, context.sampleRate));
  context.createMediaStreamSource(stream).connect(node);
  const ticking = setInterval(() => {
    if (listener.failed) { clearInterval(ticking); onLost(); } else listener.step();
  }, TICK);
  return {
    async stop() {
      clearInterval(ticking);
      node.port.onmessage = null;
      end();
      return listener.finish();
    }
  };
}
