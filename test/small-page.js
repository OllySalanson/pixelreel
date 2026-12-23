// A page small enough to hold in Node: `pageOf(html)` reads a page as the service sends it, and gives a document with what the
// site's scripts touch of one (finding by id or a plain selector, words, attributes, presses), so a script can be tested on the
// markup it is sent with. `onPage(html, { ... }, work)` has it stand as the browser's own while `work(page)` runs.

import { fakeContext } from './fake-canvas.js';

const VOID = new Set(['meta', 'link', 'input', 'img', 'br', 'hr', 'source', 'path', 'rect']);
const camel = (name) => name.replace(/-(\w)/g, (all, letter) => letter.toUpperCase());
const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': '\'' };
const plain = (text) => text.replace(/&(?:amp|lt|gt|quot|#39);/g, (one) => ENTITIES[one]);

class Part {
  constructor(tag, attributes = {}, doc = null) {
    Object.assign(this, { tag, attributes, doc, parent: null, nodes: [], heard: {}, disabled: 'disabled' in attributes, hidden: 'hidden' in attributes, checked: 'checked' in attributes, value: attributes.value ?? '', open: false });
    this.dataset = Object.fromEntries(Object.entries(attributes).filter(([name]) => name.startsWith('data-')).map(([name, value]) => [camel(name.slice(5)), value]));
    this.classes = new Set((attributes.class ?? '').split(' ').filter(Boolean));
    this.classList = { toggle: (name, on) => { if (on) this.classes.add(name); else this.classes.delete(name); }, contains: (name) => this.classes.has(name) };
  }

  get id() { return this.attributes.id ?? ''; }
  get href() { return this.attributes.href; }
  set href(to) { this.attributes.href = to; }
  set className(names) { this.classes = new Set(names.split(' ')); }
  get content() { return this; }   // a template's
  get childNodes() { return this.nodes; }
  get children() { return this.nodes.filter((node) => node instanceof Part); }
  get firstElementChild() { return this.children[0] ?? null; }
  get previousElementSibling() { const beside = this.parent.children; return beside[beside.indexOf(this) - 1] ?? null; }
  get textContent() { return this.nodes.map((node) => (node instanceof Part ? node.textContent : node)).join(''); }
  set textContent(words) { this.nodes = words === '' ? [] : [String(words)]; }
  get isConnected() { return true; }
  /** Its words as somebody reads them: nothing hidden among them. */
  get read() { return this.hidden ? '' : this.nodes.map((node) => (node instanceof Part ? ` ${node.read} ` : node)).join('').replace(/\s+/g, ' ').replace(/ (?=[.,:])/g, '').trim(); }

  append(...nodes) { for (const node of nodes) { if (node instanceof Part) node.parent = this; this.nodes.push(node); } }
  replaceChildren(...nodes) { this.nodes = []; this.append(...nodes); }
  setAttribute(name, value) { this.attributes[name] = value; }
  removeAttribute(name) { delete this.attributes[name]; }
  getClientRects() { return this.hidden ? [] : [{}]; }
  addEventListener(type, handler) { (this.heard[type] ??= []).push(handler); }
  focus() { this.doc.activeElement = this; }
  select() {}
  getContext() { return this.drawn ??= fakeContext(); }
  showModal() { this.open = true; }
  close() { this.open = false; this.tell('close'); }
  /** Tells it of an event, and gives back when all it set going is done. */
  async tell(type, event = {}) { await Promise.all((this.heard[type] ?? []).map((handler) => handler({ target: this, currentTarget: this, preventDefault() {}, ...event }))); }
  /** A press, as a finger makes one: never of a key that is hidden or off. */
  async press() {
    for (let one = this; one; one = one.parent) if (one.hidden) throw new Error(`#${this.id} cannot be pressed: ${one.id ? `#${one.id}` : one.tag} is hidden`);
    if (this.disabled) return;
    this.focus();
    if (this.attributes.type === 'checkbox') { this.checked = !this.checked; await this.tell('change'); } else await this.tell('click');
    await new Promise((done) => { setTimeout(done, 15); });
  }

  get all() { return this.children.flatMap((child) => [child, ...(child.tag === 'template' ? [] : child.all)]); }
  is(selector) {
    const [, tag, rest] = /^([a-z0-9]*)(.*)$/.exec(selector);
    if (tag && this.tag !== tag) return false;
    return [...rest.matchAll(/#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g)].every(([, id, name, attribute, value]) => (id ? this.id === id : name ? this.classes.has(name) : value === undefined ? attribute in this.attributes : this.attributes[attribute] === value));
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
    importNode: (part) => { const copy = (one) => { const made = new Part(one.tag, { ...one.attributes }, doc); made.append(...one.nodes.map((node) => (node instanceof Part ? copy(node) : node))); return made; }; return copy(part); }
  });
}

/**
 * Runs `work(page)` with `html` as the page the browser is on, at `address`: `answer(path, body)` answers what it asks for (a
 * Response, or throwing as a fetch with no signal does), `stored` and `session` are what the device and the tab keep. The page is
 * { $, asked, fired, went, tell }: $(id), what was asked for ([path, body]), its own events, where it was sent, and tell(type).
 */
export async function onPage(html, { address = '/', answer, stored = {}, session = {}, online = true }, work) {
  const document = pageOf(html), heard = {}, asked = [], fired = [], went = [], { pathname, hash } = new URL(address, 'https://reels.example');
  const store = (kept) => ({ getItem: (key) => kept[key] ?? null, setItem: (key, value) => { kept[key] = String(value); }, removeItem: (key) => { delete kept[key]; } });
  const given = {
    document, navigator: { onLine: online }, localStorage: store(stored), sessionStorage: store(session),
    location: { pathname, hash, search: '', assign: (to) => went.push(to) },
    history: { replaceState: (state, title, to) => { given.location.hash = new URL(to, 'https://reels.example').hash; } },
    addEventListener: (type, handler) => { (heard[type] ??= []).push(handler); },
    dispatchEvent: (event) => { fired.push([event.type, event.detail]); for (const handler of heard[event.type] ?? []) handler(event); return true; },
    fetch: async (path, init) => { const body = init?.body ? JSON.parse(init.body) : null; asked.push([path, body]); return answer(path, body); }
  };
  const were = Object.keys(given).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
  for (const [name, value] of Object.entries(given)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  try {
    await work({ $: document.getElementById, document, asked, fired, went, stored, session, tell: (type, detail) => given.dispatchEvent(Object.assign(new Event(type), { detail })) });
  } finally {
    for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
  }
}

/** Long enough for what a page set going to be done. */
export const settle = (ms = 20) => new Promise((done) => { setTimeout(done, ms); });
