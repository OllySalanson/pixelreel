// The front door's small database (door.mjs): the accounts, the sign-in links waiting to be used, and each day's
// figures (what was spent, how many emails went). Live, it is Google's Firestore, a database of Pixel Reel's own in
// europe-west1 (`pixelreel`), which costs pennies at this size, read and written through its
// web address with the token the server is given by Google (FirestoreDb); on this machine and in the tests, a
// stand-in kept in memory (MemoryDb). Both do the same six things:
//   get(doc)                        { data, version } or null
//   create(doc, data)               true, or false if there is one already
//   put(doc, data, { version })     replaces it, only if it is still the version read (or with no version, always): true, or false if it changed meanwhile
//   add(doc, counts)                adds to numbers in it, making it if there is none: two at once never lose one, and each is given what its own came to
//   remove(doc)
//   having(collection, field, fields)   every doc of the collection that has `field`: { id, data }, its data only `field` and `fields`, or all of it for null
// A doc is "collection/id". Values are strings, numbers, true or false, null, lists and objects of those.

const DOC = /^[a-z][a-z-]{0,30}\/[A-Za-z0-9_.-]{1,200}$/;

/** Checks a doc's name: one collection, one id, nothing that could reach another. */
export function checkDoc(doc) {
  if (typeof doc !== 'string' || !DOC.test(doc) || doc.split('/')[1].startsWith('.') || /^__.*__$/.test(doc.split('/')[1])) throw new Error(`"${doc}" is not a doc the database takes`);
  return doc;
}

const copy = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));

/**
 * Asks of one record decided in rounds, by `decide(asks)`, which reads it once, decides each ask in the order asked, and
 * writes it once (with the version it read, so that only another copy of the service can come between): resolving with
 * a list of what each ask comes to, or throwing, which each of them throws. Asks made while a round is under way are the
 * next round's, together. So asks made at once wait at most two rounds, however many there are, where one at a time
 * each waited for every one before it: with the database slow (3 s a call), six visitors pressing Make it together waited
 * 42 to 102 s (outside services hunt F9, 18 Dec 2026). The first round waits for the asks made in the same moment.
 */
export class Rounds {
  #waiting = [];
  #running = false;

  constructor(decide) {
    this.decide = decide;
  }

  ask(what) {
    return new Promise((resolve, reject) => {
      this.#waiting.push({ what, resolve, reject });
      if (!this.#running) {
        this.#running = true;
        queueMicrotask(() => this.#run());
      }
    });
  }

  async #run() {
    while (this.#waiting.length) {
      const round = this.#waiting.splice(0);
      try {
        const came = await this.decide(round.map((one) => one.what));
        round.forEach((one, i) => one.resolve(came[i]));
      } catch (err) {
        for (const one of round) one.reject(err);
      }
    }
    this.#running = false;
  }
}

/** How many times a change is tried again while another copy of the service keeps getting in before it (Records), and the most it waits before the next, more each time. */
const CHANGE_TRIES = 8, CHANGE_WAIT_MS = 40;

/**
 * The docs of one `collection`, each changed by many at once: change(id, change) has doc `id` be what `change(data)` gives of what is in it now
 * (null where there is none), or be let be where that gives null. It resolves to { data, changed }: the doc as it is with that done, and whether it did
 * anything. `change` may be asked more than once, and changes nothing itself.
 *
 * What is asked of one doc while the database is answering is settled together, each on what the one before it left, in one write (Rounds); so only
 * another copy of the service can get in between now, and then all of it is asked again after a short wait of any length. Each read and wrote by itself
 * before, and began again if anybody had written between: a class of thirty on their teacher's account pressed Make it together, one of them got in at
 * each turn, and 20 were told to sign in, who were; what the teacher paid meanwhile could not be written down either (24 Dec 2026).
 */
export class Records {
  constructor({ db, collection }) {
    Object.assign(this, { db, collection });
    this.changing = new Map();   // the docs being changed now: { asked, rounds } each, gone once nothing more is asked of it
  }

  change(id, change) {
    if (!this.changing.has(id)) this.changing.set(id, { asked: 0, rounds: new Rounds((changes) => this.#settle(`${this.collection}/${id}`, changes)) });
    const one = this.changing.get(id);
    one.asked++;
    return one.rounds.ask(change)
      .then(({ err, ...came }) => { if (err) throw err; return came; })
      .finally(() => { if (!--one.asked) this.changing.delete(id); });
  }

  async #settle(doc, changes) {
    for (let tries = 0; tries < CHANGE_TRIES; tries++) {
      if (tries) await new Promise((done) => { setTimeout(done, Math.random() * CHANGE_WAIT_MS * tries); });
      const found = await this.db.get(doc), was = found?.data ?? null;
      let data = was;
      const came = changes.map((change) => {
        try {
          const next = change(data);
          if (next === null) return { data, changed: false };
          data = next;
          return { data, changed: true };
        } catch (err) {
          return { err };   // its own, and nobody else's
        }
      });
      if (data === was || await (found ? this.db.put(doc, data, { version: found.version }) : this.db.create(doc, data))) return came;
    }
    throw new Error(`one of ${this.collection} kept changing while it was written`);
  }
}

/** The database kept in memory: forgotten when the service stops. For this machine and the tests. */
export class MemoryDb {
  constructor() {
    this.docs = new Map();
    this.versions = 0;
    this.fail = null;   // a test sets it to an Error, and every call throws it, as a database that cannot be reached
  }

  toString() {
    return 'memory';
  }

  #check() {
    if (this.fail) throw this.fail;
  }

  async get(doc) {
    this.#check();
    const found = this.docs.get(checkDoc(doc));
    return found ? { data: copy(found.data), version: found.version } : null;
  }

  async create(doc, data) {
    this.#check();
    if (this.docs.has(checkDoc(doc))) return false;
    this.docs.set(doc, { data: copy(data), version: String(++this.versions) });
    return true;
  }

  async put(doc, data, { version = null } = {}) {
    this.#check();
    const found = this.docs.get(checkDoc(doc));
    if (version !== null && found?.version !== version) return false;
    this.docs.set(doc, { data: copy(data), version: String(++this.versions) });
    return true;
  }

  async add(doc, counts) {
    this.#check();
    const data = this.docs.get(checkDoc(doc))?.data ?? {};
    for (const [name, by] of Object.entries(counts)) data[name] = (Number(data[name]) || 0) + by;
    this.docs.set(doc, { data, version: String(++this.versions) });
    return Object.fromEntries(Object.keys(counts).map((name) => [name, data[name]]));
  }

  async remove(doc) {
    this.#check();
    this.docs.delete(checkDoc(doc));
  }

  async having(collection, field, fields = []) {
    this.#check();
    return [...this.docs].filter(([doc, { data }]) => doc.startsWith(`${collection}/`) && (data[field] ?? null) !== null)
      .map(([doc, { data }]) => ({ id: doc.split('/')[1], data: copy(fields ? Object.fromEntries([field, ...fields].filter((name) => name in data).map((name) => [name, data[name]])) : data) }));
  }
}

/** A value as Firestore writes one. */
export function toValue(value) {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (typeof value === 'string') return { stringValue: value };
  if (Array.isArray(value)) return { arrayValue: value.length ? { values: value.map(toValue) } : {} };
  if (typeof value === 'object') return { mapValue: { fields: toFields(value) } };
  throw new Error(`the database cannot keep a ${typeof value}`);
}

/** An object's fields as Firestore writes them. */
export const toFields = (data) => Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined).map(([name, value]) => [name, toValue(value)]));

/** A value as Firestore gives one back. */
export function fromValue(value) {
  if ('nullValue' in value) return null;
  if ('booleanValue' in value) return value.booleanValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return Number(value.doubleValue);
  if ('stringValue' in value) return value.stringValue;
  if ('timestampValue' in value) return value.timestampValue;
  if ('arrayValue' in value) return (value.arrayValue.values ?? []).map(fromValue);
  if ('mapValue' in value) return fromFields(value.mapValue.fields ?? {});
  return null;
}

export const fromFields = (fields) => Object.fromEntries(Object.entries(fields ?? {}).map(([name, value]) => [name, fromValue(value)]));

/** What Firestore said, for an error: its status and the start of its words, never a value of ours. */
async function failed(res, what) {
  const body = await res.text().catch(() => '');
  let status = '';
  try { status = JSON.parse(body)?.error?.status ?? ''; } catch { /* not JSON */ }
  return Object.assign(new Error(`Firestore would not ${what}: ${res.status} ${status}`.trim()), { status: res.status, code: status });
}

/**
 * The token Google gives a program running on Cloud Run for its own service account, kept until a minute before it
 * runs out. The account needs the role Cloud Datastore User (roles/datastore.user) on the project (docs/deploy.md).
 */
export function metadataToken(fetch = globalThis.fetch, now = () => Date.now()) {
  let held = null;
  return async () => {
    if (held && held.until > now() + 60_000) return held.token;
    const res = await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token', { headers: { 'metadata-flavor': 'Google' } });
    if (!res.ok) throw new Error(`Google would not give the server a token: ${res.status}`);
    const { access_token: token, expires_in: seconds } = await res.json();
    held = { token, until: now() + Number(seconds) * 1000 };
    return token;
  };
}

/**
 * Google's Firestore, through its web address (firestore.googleapis.com): `project` is the Google project
 * (pixelreel-515501), `database` the one in it: Pixel Reel's own, never the project's default one, which anything else in the
 * project may use, and people's email addresses are in this one (23 Dec 2026).
 * `token()` gives what to sign each request with (metadataToken, on Cloud Run). `host` is another address for the
 * same, such as Firestore's emulator on this machine (http://localhost:8080), which takes any token.
 */
export class FirestoreDb {
  constructor({ project, database = 'pixelreel', token, host = 'https://firestore.googleapis.com', fetch = globalThis.fetch, timeout = 8000 }) {
    if (!/^[a-z][a-z0-9-]{4,61}[a-z0-9]$/.test(String(project ?? ''))) throw new Error(`"${project}" is not a Google project's id`);
    Object.assign(this, { project, database, token, host: host.replace(/\/$/, ''), fetch, timeout });
    this.root = `projects/${project}/databases/${database}/documents`;
  }

  toString() {
    return `Firestore ${this.project} ${this.database}`;
  }

  async #ask(path, { method = 'GET', body = null } = {}) {
    return this.fetch(`${this.host}/v1/${path}`, {
      method, signal: AbortSignal.timeout(this.timeout),
      headers: { authorization: `Bearer ${await this.token()}`, ...(body ? { 'content-type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
  }

  async get(doc) {
    const res = await this.#ask(`${this.root}/${checkDoc(doc)}`);
    if (res.status === 404) return null;
    if (!res.ok) throw await failed(res, `read ${doc.split('/')[0]}`);
    const found = await res.json();
    return { data: fromFields(found.fields), version: found.updateTime };
  }

  async create(doc, data) {
    const [collection, id] = checkDoc(doc).split('/');
    const res = await this.#ask(`${this.root}/${collection}?documentId=${encodeURIComponent(id)}`, { method: 'POST', body: { fields: toFields(data) } });
    if (res.status === 409) return false;
    if (!res.ok) throw await failed(res, `make one in ${collection}`);
    return true;
  }

  async put(doc, data, { version = null } = {}) {
    const res = await this.#ask(`${this.root}/${checkDoc(doc)}${version ? `?currentDocument.updateTime=${encodeURIComponent(version)}` : ''}`, { method: 'PATCH', body: { fields: toFields(data) } });
    if (res.ok) return true;
    const err = await failed(res, `change one in ${doc.split('/')[0]}`);
    // or nothing was written, as too many were writing it at once (ABORTED): to be read and tried again all the same
    if (version && (['FAILED_PRECONDITION', 'NOT_FOUND', 'ABORTED'].includes(err.code) || res.status === 412)) return false;
    throw err;
  }

  async add(doc, counts) {
    const name = `${this.root}/${checkDoc(doc)}`;
    // an update of no fields that adds to some: made if there is none, and each sum done by Firestore itself
    const write = { update: { name, fields: {} }, updateMask: { fieldPaths: [] }, updateTransforms: Object.entries(counts).map(([fieldPath, by]) => ({ fieldPath, increment: toValue(by) })) };
    const res = await this.#ask(`projects/${this.project}/databases/${this.database}/documents:commit`, { method: 'POST', body: { writes: [write] } });
    if (!res.ok) throw await failed(res, `add to ${doc.split('/')[0]}`);
    // it says what each came to, in the order asked; added all the same if that cannot be read, so it is no failure here
    const came = (await res.json().catch(() => null))?.writeResults?.[0]?.transformResults ?? [];
    return Object.fromEntries(Object.keys(counts).map((name, i) => [name, came[i] ? fromValue(came[i]) : undefined]));
  }

  async remove(doc) {
    const res = await this.#ask(`${this.root}/${checkDoc(doc)}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 404) throw await failed(res, `remove one from ${doc.split('/')[0]}`);
  }

  async having(collection, field, fields = []) {
    const named = (fieldPath) => ({ fieldPath });
    const query = { ...(fields ? { select: { fields: [field, ...fields].map(named) } } : {}), from: [{ collectionId: collection }], where: { unaryFilter: { field: named(field), op: 'IS_NOT_NULL' } }, orderBy: [{ field: named(field) }] };
    const res = await this.#ask(`${this.root}:runQuery`, { method: 'POST', body: { structuredQuery: query } });
    if (!res.ok) throw await failed(res, `look through ${collection}`);
    return (await res.json()).filter((one) => one.document).map(({ document }) => ({ id: document.name.split('/').at(-1), data: fromFields(document.fields) }));
  }
}
