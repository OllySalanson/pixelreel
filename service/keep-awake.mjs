// Keeps the service awake while it has work that nobody waits for, and lets it sleep once it has none.
//
// The host (Cloud Run) can be paid for only while a request is open, and stops the processor between them. A reel is
// written, read aloud and filmed after its page has had its answer, so a visitor who began one and shut the page would have
// left it frozen half made. So while there is any such work, the service keeps one request open to itself, through the site's
// own address, as only one that comes in by the front counts; and it ends it once the work is done. In the week to 23 December
// 2026 the site was paid for for 123 hours, and had a request open for an hour and a quarter of them.
//
// Off unless PIXELREEL_KEEP_AWAKE=1, and then all it does is tell a copy that has it on, and asks, that another has its place. It makes no difference to a visitor, nor to a service
// whose processor is never stopped. It is for a service with one copy at most (docs/deploy.md): with more, the request may reach another.
//
// It never holds on for ever. Each request ends by itself within LONGEST_MS; a piece of work still going after MOST_MS
// is let go of; and so is everything once nobody has asked the site for anything for MOST_MS. What is let go of so
// is not stopped: it goes on whenever somebody next asks for something.
import { randomUUID } from 'node:crypto';

/** Where the service holds a request open to itself (POST). */
export const AWAKE_PATH = '/keep-awake';

/**
 * How long a copy that has been replaced has, in ms, to hand on what it has in hand and go: what the host gives one it tells to
 * stop. It does not wait to be told: on 24 December 2026 two of four were told within ten seconds, and two after five minutes. With no
 * request open they had no processor till then, while the copy that takes over fails a reel half written after 30 seconds (HANDOVER_MS in reels.mjs).
 */
export const REPLACED_MS = 10_000;

/** How long after one request is begun the next is, in ms: a release sends it to the copy that takes over, which is how this one knows. */
const RENEW_MS = 5_000;
/** The longest any one request is held, in ms: so long that one of those before is open still for as long as going takes, or while one lost on the way is asked again. */
const LONGEST_MS = RENEW_MS + REPLACED_MS + 2_000;

/** The longest a piece of work is held for, and the longest anything is after the last request from outside, in ms. */
export const MOST_MS = 20 * 60_000;

/** How long it holds on after the last of its work, in ms: one piece often begins another a moment later. */
const LINGER_MS = 1_000;

/** How long before it tries again, in ms, where its request did not reach it. */
const AGAIN_MS = 1_000;

/** The longest an answer waits, in ms, for the request that is to outlast it to be open. */
const ANSWER_MS = 1_000;

/**
 * How long after a copy takes over another of the release before may still be started, in ms, for somebody the host sends there: 8 and 9 seconds,
 * on 24 December 2026. One started longer after is of a release the traffic has been sent back to, and is about to take over itself.
 */
const LATE_MS = 120_000;

/** Which release `revision` ("pixelreel-00244-42j") is, counted from the first, or NaN. */
const releaseOf = (revision) => Number(/-(\d+)-[^-]+$/.exec(revision)?.[1] ?? NaN);

/** What `during` does where nothing is held: the work goes on, and nothing else happens. */
export const asItIs = (_what, work) => work;

export class KeepAwake {
  /** @param {{ url: string, on?: boolean, fetch?: typeof fetch, log?: (line: string) => void, now?: () => number, most?: number, longest?: number, renew?: number, linger?: number, again?: number, revision?: string }} options   `url` is the site's own address, and `revision` which release this copy is of (Cloud Run says) */
  constructor({ url, on = true, fetch = (...asked) => globalThis.fetch(...asked), log = () => {}, now = () => Date.now(), most = MOST_MS, longest = LONGEST_MS, renew = RENEW_MS, linger = LINGER_MS, again = AGAIN_MS, revision = process.env.K_REVISION ?? '' }) {
    Object.assign(this, { url: `${url.replace(/\/$/, '')}${AWAKE_PATH}`, on, fetch, log, now, most, longest, renew, linger, again, revision });
    this.id = randomUUID();        // this copy's: a request that reaches another copy, or that anybody else sends, holds nothing
    this.work = new Map();         // each piece of work going on: { what, at }
    this.answers = new Set();      // the visitors' requests not yet answered: while there is one, nothing need be held
    this.open = new Set();         // our own requests, open here now
    this.taken = 0;                // and how many have come in
    this.asked = now();            // when anybody outside last asked for anything
    this.holding = null;           // resolves once it has let go, while it holds
    this.wakes = new Set();        // what waits for something to change: see #until
    this.began = now();
    this.replaced = null;          // what hands on the work in hand, once a newer release has this copy's place, and again after more is begun here: leaving.mjs says
    this.restored = null;          // and what undoes it, where the traffic comes back to this copy after all
    this.hurry = false;            // whether to ask again at once, where the last request has not reached it
    this.gone = false;             // whether another has its place, as far as it last heard
    this.going = null;             // resolves once it has handed on what was in hand, while it does
    this.stopped = false;
    this.started = false;
    this.during = this.during.bind(this);
  }

  /** Whether nobody has asked for anything for so long that nothing is held for any more: what is only looked at now and then can wait for somebody too. */
  get alone() { return this.on && this.now() - this.asked > this.most; }

  /** Holds a request open while `work` (a promise) goes on, called `what` in the log: gives `work` back as it is. */
  during(what, work) {
    if (!this.on || typeof work?.then !== 'function') return work;
    const piece = { what, at: this.now() };
    this.work.set(piece, piece);
    const done = () => { this.work.delete(piece); this.#changed(); };
    work.then(done, done);
    this.#look();
    return work;
  }

  /** `client` (the store, the database, what sends email) with each call under way counted as work, called `what`: a small thing nobody waited for is finished too. */
  over(what, client) {
    if (!this.on || !client) return client;
    if (typeof client === 'function') return (...given) => this.during(what, client(...given));
    const { during } = this, calls = new Map();
    return new Proxy(client, {
      get(target, name) {
        const value = Reflect.get(target, name, target);
        if (typeof value !== 'function') return value;
        if (calls.get(name)?.value !== value) calls.set(name, { value, call: (...given) => during(what, Reflect.apply(value, target, given)) });
        return calls.get(name).call;
      }
    });
  }

  /**
   * Answers request `req` with `answer(req, res)`, or holds it, if it is our own. An answer that leaves work behind it, with no
   * other request open, waits a moment to be sent until one of ours is: else the processor could stop before it had begun.
   */
  answer(req, res, answer) {
    const path = req.url.split(/[?#]/, 1)[0], own = path === AWAKE_PATH;
    // off, it holds nothing, but says to a copy of the release before that asks, which may have been on, that another has its place
    if (!this.on) return own && req.headers['x-reel-awake-copy'] ? this.#take(req, res) : answer(req, res);
    if (own) return this.#take(req, res);
    // a timer that asks every few minutes whether it is up is nobody: counted, it would have what is held for held for ever
    if (path !== '/health') this.asked = this.now();
    this.answers.add(res);
    const end = res.end;
    res.end = (...given) => {
      res.end = end;
      const last = this.answers.size === 1 && this.answers.has(res);
      if (last && this.#left().length && (this.gone || !this.open.size) && this.started && !this.stopped) this.#opened().then(() => { this.answers.delete(res); end.apply(res, given); });
      else { this.answers.delete(res); end.apply(res, given); }
      return res;
    };
    const answered = Promise.resolve(answer(req, res));
    res.once('close', () => {
      this.answers.delete(res);
      this.#changed();
      // whoever asked has gone: what they asked for is finished all the same
      if (!res.writableEnded) this.during('an answer nobody waited for', answered).catch(() => {}).then(() => (this.gone ? this.#opened() : null));
      this.#look();
    });
    return answered;
  }

  /** From now on it may hold: called once the service answers, as no request can reach it before. */
  start() {
    this.started = true;
    this.asked = this.now();
    this.#look();
  }

  /** Lets go, and holds nothing more: as the service stops, which it is given its own time for. */
  stop() {
    this.stopped = true;
    this.#changed();
  }

  /** The work still held for: none of it older than `most`, nor any once nobody has asked for anything for as long. */
  #left() {
    const now = this.now(), late = (at) => now - at > this.most, minutes = Math.round(this.most / 60_000);
    for (const piece of this.work.values()) {
      if (!late(piece.at)) continue;
      this.work.delete(piece);
      this.log(`keep awake: let go of ${piece.what}, still going after ${minutes} minutes`);
    }
    return late(this.asked) ? [] : [...this.work.values()];
  }

  /** Begins to hold, if there is work and nobody's request is open. */
  #look() {
    if (this.holding || this.gone || !this.started || this.stopped || this.answers.size || !this.#left().length) return;
    this.#hold();
  }

  /**
   * Resolves once one of our own requests is open here, or after ANSWER_MS; or, where another copy has this one's place and none ever will be, once
   * what is in hand is handed on. It is asked again each time, as the traffic may have been sent back here since.
   */
  async #opened() {
    await this.going;
    // somebody has just reached this copy, so its own request will too: one asked for before, which may have gone to the copy before it, is not waited for
    if (this.holding) { this.hurry = true; this.#changed(); }
    this.#hold();
    let by = Date.now() + ANSWER_MS;
    while ((this.gone || !this.open.size) && this.holding && !this.going && Date.now() < by) await this.#until(by - Date.now());
    if (!this.going) return;
    await this.going;
    // anything else under way has a moment, as nothing of ours keeps the processor going for it
    by = Date.now() + ANSWER_MS;
    while (!this.open.size && this.#left().length && Date.now() < by) await this.#until(by - Date.now());
  }

  /** Holds a request open, one after another, until the work is done. */
  #hold() {
    this.holding ??= (async () => {
      const began = this.now(), held = new Set();
      let missed = false;
      while (!this.stopped) {
        const left = this.#left();
        for (const { what } of left) held.add(what);
        if (!left.length) {
          const by = Date.now() + this.linger;
          while (!this.stopped && !this.#left().length && Date.now() < by) await this.#until(by - Date.now());
          if (!this.#left().length) break;
          continue;
        }
        const how = {}, asked = this.#ask().then((answered) => { Object.assign(how, answered); this.#changed(); });
        const next = Date.now() + this.renew;
        this.hurry = false;
        while (!('reached' in how) && !this.stopped && this.#left().length && Date.now() < next && !(this.hurry && !this.open.size)) await this.#until(next - Date.now());
        if (how.reached !== false) continue;
        await asked;
        if (how.newer && this.replaced) {
          // it has the processor while one of those before is open still: so none is let go of, and no more are asked for
          if (!this.gone) this.log('keep awake: a newer copy has taken over, so this one hands on what it has in hand');
          this.gone = true;
          this.going = this.replaced().finally(() => { this.going = this.holding = null; for (const one of this.open) if (one.late) setTimeout(one.end, this.longest); this.#changed(); });
          this.#changed();
          return;
        }
        // lost on the way, or something else answers at the site's address. What is open is kept, as it is all that keeps the processor going
        if (!missed) this.log('keep awake: its request did not reach it, so it tries again until it does');
        missed = true;
        await this.#until(this.again, true);
      }
      this.#letGo();
      this.holding = null;
      const seconds = (this.now() - began) / 1000;
      if (seconds >= 10) this.log(`keep awake: let go after ${Math.round(seconds)} seconds (${[...held].join(', ')})`);
      this.#look();   // begun as it let go
    })();
  }

  /** Asks the site for one request to be held: { reached } once it has been, or could not, and whether a `newer` copy answered in this one's place. */
  async #ask() {
    const before = this.taken;
    try {
      const res = await this.fetch(this.url, { method: 'POST', headers: { 'x-reel-awake': this.id, 'x-reel-awake-copy': `${this.began} ${this.revision}` }, redirect: 'error', signal: AbortSignal.timeout(this.longest * 3) });
      await res.arrayBuffer();
      return { reached: res.ok && this.taken > before, newer: res.headers.get('x-reel-awake') === 'newer' };   // and not something else that answers at the address
    } catch {
      return { reached: false };
    }
  }

  /** One of our own requests as it comes in, kept open; or anybody else's, for whom there is nothing here. */
  #take(req, res) {
    req.resume();
    const mine = req.headers['x-reel-awake'] === this.id;
    if (!mine || this.stopped) { res.writeHead(mine ? 503 : 404, { 'cache-control': 'no-store', ...(!mine && this.#replaces(req.headers['x-reel-awake-copy']) ? { 'x-reel-awake': 'newer' } : {}) }).end(); return; }
    const end = () => { one.over = true; if (!res.writableEnded) res.writeHead(200, { 'cache-control': 'no-store' }).end(); };
    // never the last one open while there is work: a processor kept busy for longer than one is held had each end in the same moment, before the next could be sent, and stopped (25 Dec 2026)
    const timer = setTimeout(() => { if (this.gone || !this.#left().length || [...this.open].some((other) => other !== one && !other.over)) end(); else one.late = true; }, this.longest);
    const one = { end, late: false, over: false };
    for (const before of this.open) if (before.late) before.end();   // held past its time until this one came
    this.open.add(one);
    if (this.gone && !this.going) { this.gone = false; this.restored?.(); }
    this.taken++;
    res.once('close', () => { clearTimeout(timer); this.open.delete(one); });
    this.#changed();
    this.#look();   // one that comes where nothing is held for is let go of with the work, as any other is
  }

  /**
   * Whether this copy has the place of the `copy` that asks: it is of another release, and began after it, or a moment before one of an earlier
   * release (LATE_MS). A copy of the same one is a helper beside it, and one about to take over is asked too.
   */
  #replaces(copy) {
    const [began, revision] = String(copy ?? '').split(' '), since = Number(began) - this.began;
    return Boolean(this.revision && revision) && revision !== this.revision && (since < 0 || (since < LATE_MS && releaseOf(revision) < releaseOf(this.revision)));
  }

  /** Ends every request of ours that is open here. */
  #letGo() {
    for (const one of [...this.open]) one.end();
    this.open.clear();
  }

  /** Something has changed: whatever waits looks again. */
  #changed() {
    for (const wake of [...this.wakes]) wake();
  }

  /** Resolves after `ms`, or as soon as anything changes (with `whole`, only as it stops, or is in a hurry). */
  async #until(ms, whole = false) {
    if (whole && this.hurry) return;
    let timer, wake;
    await new Promise((ok) => {
      wake = () => { if (!whole || this.stopped || this.hurry) ok(); };
      timer = setTimeout(ok, Math.max(0, ms));
      this.wakes.add(wake);
    });
    clearTimeout(timer);
    this.wakes.delete(wake);
  }
}
