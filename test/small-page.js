// A page small enough to hold in Node: `pageOf(html)` reads a page as the service sends it, and gives a document with what the
// site's scripts touch of one (finding by id or a plain selector, words, attributes, presses), so a script can be tested on the
// markup it is sent with. `onPage(html, { ... }, work)` has it stand as the browser's own while `work(page)` runs.

import { fakeContext } from './fake-canvas.js';

const VOID = new Set(['meta', 'link', 'input', 'img', 'br', 'hr', 'source', 'path', 'rect', 'image']);
const camel = (name) => name.replace(/-(\w)/g, (all, letter) => letter.toUpperCase());
const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': '\'' };
const plain = (text) => text.replace(/&(?:amp|lt|gt|quot|#39);/g, (one) => ENTITIES[one]);

class Part {
  constructor(tag, attributes = {}, doc = null) {
    Object.assign(this, { tag, attributes, doc, parent: null, nodes: [], heard: {}, disabled: 'disabled' in attributes, hidden: 'hidden' in attributes && !('data-styled' in attributes), checked: 'checked' in attributes, value: attributes.value ?? '', open: false });
    this.dataset = Object.fromEntries(Object.entries(attributes).filter(([name]) => name.startsWith('data-')).map(([name, value]) => [camel(name.slice(5)), value]));
    this.classes = new Set((attributes.class ?? '').split(' ').filter(Boolean));
    this.classList = {
      toggle: (name, on = !this.classes.has(name)) => { if (on) this.classes.add(name); else this.classes.delete(name); return on; }, contains: (name) => this.classes.has(name),
      add: (...names) => { for (const name of names) this.classes.add(name); }, remove: (...names) => { for (const name of names) this.classes.delete(name); }
    };
    this.style = { setProperty(name, value) { this[name] = value; }, removeProperty(name) { delete this[name]; } };
  }

  get id() { return this.attributes.id ?? ''; }
  set id(name) { this.attributes.id = name; }
  get href() { return this.attributes.href; }
  set href(to) { this.attributes.href = to; }
  get className() { return [...this.classes].join(' '); }
  set className(names) { this.classes = new Set(names.split(' ')); }
  get content() { return this; }   // a template's
  get childNodes() { return this.nodes; }
  get firstChild() { return this.nodes[0] ?? null; }
  get children() { return this.nodes.filter((node) => node instanceof Part); }
  get firstElementChild() { return this.children[0] ?? null; }
  get ownerDocument() { return this.doc; }
  get parentElement() { return this.parent; }
  get lastElementChild() { return this.children.at(-1) ?? null; }
  get nextElementSibling() { const beside = this.parent?.children ?? []; return beside[beside.indexOf(this) + 1] ?? null; }
  get previousElementSibling() { const beside = this.parent.children; return beside[beside.indexOf(this) - 1] ?? null; }
  get textContent() { return this.nodes.map((node) => (node instanceof Part ? node.textContent : node)).join(''); }
  set textContent(words) { this.nodes = words === '' ? [] : [String(words)]; }
  get isConnected() { return true; }
  /** Its words as somebody reads them: nothing hidden among them. */
  get read() { return this.hidden ? '' : this.nodes.map((node) => (node instanceof Part ? ` ${node.read} ` : node)).join('').replace(/\s+/g, ' ').replace(/ (?=[.,:])/g, '').trim(); }

  append(...nodes) { for (const node of nodes) { if (node instanceof Part) { if (node.parent) node.parent.nodes = node.parent.nodes.filter((one) => one !== node); node.parent = this; } this.nodes.push(node); } }   // moved, where it was somewhere already
  prepend(...nodes) { const after = this.nodes.filter((node) => !nodes.includes(node)); this.append(...nodes); this.nodes = [...nodes, ...after]; }
  replaceChildren(...nodes) { this.nodes = []; this.append(...nodes); }
  cloneNode() { return this.doc.importNode(this); }
  appendChild(node) { this.append(node); return node; }
  after(...nodes) { const beside = this.parent.nodes; for (const node of nodes) node.parent = this.parent; beside.splice(beside.indexOf(this) + 1, 0, ...nodes); }
  remove() { if (this.parent) this.parent.nodes = this.parent.nodes.filter((node) => node !== this); this.parent = null; }
  toggleAttribute(name, on = !this.hasAttribute(name)) { if (on) this.attributes[name] = ''; else delete this.attributes[name]; return on; }
  hasAttribute(name) { return name in this.attributes; }
  getAttribute(name) { return this.attributes[name] ?? null; }
  matches(selector) { return this.is(selector); }
  closest(selector) { for (let one = this; one instanceof Part; one = one.parent) if (selector.split(', ').some((each) => one.is(each))) return one; return null; }
  contains(other) { for (let one = other; one; one = one.parent) if (one === this) return true; return false; }
  /** An event it sends itself, as a script does: heard by it and by all it is in. */
  dispatchEvent(event) { for (let one = this; one; one = one.parent) for (const handler of one.heard[event.type] ?? []) handler(event); return true; }
  setAttribute(name, value) { this.attributes[name] = value; }
  removeAttribute(name) { delete this.attributes[name]; }
  getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; }   // nothing is laid out here
  getClientRects() { return this.hidden ? [] : [{}]; }
  addEventListener(type, handler) { (this.heard[type] ??= []).push(handler); }
  removeEventListener(type, handler) { this.heard[type] = (this.heard[type] ?? []).filter((one) => one !== handler); }
  focus() { this.doc.activeElement = this; }
  scrollIntoView() {}
  select() {}
  getContext() { return this.drawn ??= fakeContext(); }
  showModal() { this.open = true; }
  close() { this.open = false; this.tell('close'); }
  /** Tells it of an event, and gives back when all it set going is done. */
  async tell(type, event = {}) { await Promise.all((this.heard[type] ?? []).map((handler) => handler({ target: this, currentTarget: this, preventDefault() {}, ...event }))); }
  requestSubmit() { return this.tell('submit'); }
  /** A press, as a finger makes one: never of a key that is hidden or off. */
  async press() {
    for (let one = this; one; one = one.parent) if (one.hidden) throw new Error(`#${this.id} cannot be pressed: ${one.id ? `#${one.id}` : one.tag} is hidden`);
    if (this.disabled) return;
    this.focus();
    if (this.attributes.type === 'checkbox') { this.checked = !this.checked; await this.tell('change'); } else await this.tell('click');
    await new Promise((done) => { setTimeout(done, 15); });
  }

  /** The same, as a script presses it. */
  click() { if (!this.disabled) this.tell('click'); }

  get all() { return this.children.flatMap((child) => [child, ...(child.tag === 'template' ? [] : child.all)]); }
  /** What a script has put in its dataset under an attribute's name. */
  kept(attribute) { return attribute.startsWith('data-') ? this.dataset[camel(attribute.slice(5))] : undefined; }
  is(selector) {
    const nots = [...selector.matchAll(/:not\(([^()]*)\)/g)].map(([, one]) => one), [, tag, rest] = /^([a-z0-9]*)(.*)$/.exec(selector.replace(/:not\([^()]*\)/g, ''));
    if (nots.some((one) => this.is(one))) return false;
    if (tag && this.tag !== tag) return false;
    return [...rest.matchAll(/#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g)].every(([, id, name, attribute, value]) => (id ? this.id === id : name ? this.classes.has(name) : value === undefined ? attribute in this.attributes || this.kept(attribute) !== undefined : this.attributes[attribute] === value || this.kept(attribute) === value));
  }
  /** By one or more plain selectors: tags, #ids, .classes and [attributes], one within another. */
  querySelectorAll(selectors) {
    const found = selectors.split(',').map((one) => one.trim().split(/\s+/));
    return this.all.filter((one) => found.some((steps) => {
      if (!one.is(steps.at(-1))) return false;
      let above = one.parent;
      for (const step of steps.slice(0, -1).reverse()) { while (above && !above.is(step)) above = above.parent; if (!above) return false; above = above.parent; }
      return true;
    }));
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
}

export function pageOf(html) {
  const doc = new Part('#document');
  let at = doc;
  for (const [, tag, given, closing, words] of html.replace(/<!--[\s\S]*?-->|<!doctype[^>]*>|<(script|style)[\s\S]*?<\/\1>/gi, '').matchAll(/<([a-zA-Z][\w-]*)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*\/?>|<\/([a-zA-Z][\w-]*)>|([^<]+)/g)) {
    if (words !== undefined) at.append(plain(words));
    else if (tag) {
      const part = new Part(tag, Object.fromEntries([...given.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map(([, name, value = '']) => [name, plain(value)])), doc);
      at.append(part);
      if (!VOID.has(tag)) at = part;
    } else if (at.tag === closing) at = at.parent;
  }
  const [root] = doc.children;
  return Object.assign(doc, {
    documentElement: root, body: doc.querySelector('body'), activeElement: doc.querySelector('body'),
    getElementById: (id) => doc.all.find((one) => one.id === id) ?? null,
    createElement: (tag) => new Part(tag, {}, doc),
    createElementNS: (space, tag) => new Part(tag, {}, doc),
    importNode: (part) => { const copy = (one) => { const made = new Part(one.tag, { ...one.attributes }, doc); made.append(...one.nodes.map((node) => (node instanceof Part ? copy(node) : node))); return made; }; return copy(part); }
  });
}

/**
 * Runs `work(page)` with `html` as the page the browser is on, at `address`: `answer(path, body)` answers what it asks for (a
 * Response, or throwing as a fetch with no signal does), `stored` and `session` are what the device and the tab keep. The page is
 * { $, asked, fired, went, tell }: $(id), what was asked for ([path, body]), its own events, where it was sent, and tell(type, detail, more).
 */
export async function onPage(html, { address = '/', answer, stored = {}, session = {}, online = true }, work) {
  const document = pageOf(html), heard = {}, asked = [], fired = [], went = [], { pathname, hash, search } = new URL(address, 'https://reels.example');
  const store = (kept) => ({ getItem: (key) => kept[key] ?? null, setItem: (key, value) => { kept[key] = String(value); }, removeItem: (key) => { delete kept[key]; } });
  const given = {
    document, navigator: { onLine: online }, localStorage: store(stored), sessionStorage: store(session),
    location: { pathname, hash, search, assign: (to) => went.push(to) },
    history: { state: null, replaceState: (state, title, to) => { given.history.state = state; given.location.hash = new URL(to, 'https://reels.example').hash; } },
    matchMedia: () => ({ matches: false, addEventListener() {} }),   // no special wishes: Node has none, and a page asks it whether to glide or jump
    addEventListener: (type, handler) => { (heard[type] ??= []).push(handler); },
    dispatchEvent: (event) => { fired.push([event.type, event.detail]); for (const handler of heard[event.type] ?? []) handler(event); return true; },
    fetch: async (path, init) => { const body = init?.body ? JSON.parse(init.body) : null; asked.push([path, body]); return answer(path, body, init); }
  };
  // what a page has still to do goes with it, as in a browser: the last page's look at its box came 900 ms on, over the words of the next one, on a busy machine
  const due = new Set(), { setTimeout: wait } = globalThis;
  given.setTimeout = (...asked) => { const one = wait(...asked); due.add(one); return one; };
  const were = Object.keys(given).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
  for (const [name, value] of Object.entries(given)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  try {
    await work({ $: document.getElementById, document, asked, fired, went, stored, session, tell: (type, detail, more = {}) => given.dispatchEvent(Object.assign(new Event(type), { detail, ...more })) });
  } finally {
    for (const one of due) clearTimeout(one);
    for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
  }
}

/**
 * What a stand-in for a line on the page does as something is put in it: reads as its words, and gives back the part that says what it
 * is (sayIn, notes.js) until something else is said there. Spread into the stand-in.
 */
export const holdsWords = {
  replaceChildren(...kids) { this.textContent = this.wrote = kids.map((kid) => (typeof kid === 'string' ? kid : kid.textContent ?? '')).join(''); this.kids = kids; },
  querySelector(what) { return what === '[data-says]' && this.kids && this.textContent === this.wrote ? this.kids.find((kid) => kid.dataset?.says) ?? null : null; }
};

/** Long enough for what a page set going to be done. */
export const settle = (ms = 20) => new Promise((done) => { setTimeout(done, ms); });
