// What an iPhone's Safari of a given version never had, from MDN's own table of which browser learned what and when
// (@mdn/browser-compat-data), and taking it away from a browser that says it is that version and knows more. Playwright's
// WebKit is built from Safari's newest work of its day: the one that says 15.4 had AbortSignal.timeout, which no iPhone had
// before 16, so two keys that did nothing on an iPhone 7 passed the check every release ends with (24 Dec 2026).

/** A version as a number to compare: '15.4' is 15.04, and '15.10' would be 15.1. */
const number = (version) => { const [major, minor = 0] = String(version).replace('≤', '').split('.').map(Number); return major + minor / 100; };

/**
 * Whether Safari on an iPhone at `version` has what `support` (the table's word on it for one browser) is about, under its own name. Where the
 * table does not know, it has: nothing is taken away on a guess.
 */
export function had(support, version) {
  const said = [support ?? { version_added: null }].flat();
  return said.some((one) => {
    if (one.version_added === null || one.version_added === true) return !one.flags;
    if (one.version_added === false || one.version_added === 'preview') return false;
    if (one.flags || one.prefix || one.alternative_name || number(one.version_added) > number(version)) return false;
    return !(typeof one.version_removed === 'string' && number(one.version_removed) <= number(version));
  });
}

/** What an iPhone at `version` lacks, by `table`: [the thing it is on, its name], as takeAway has them. A thing with no name after it is lacking whole. */
export function iphoneLacks(table, version) {
  const gone = [];
  for (const [on, members] of [...Object.entries(table.api), ...Object.entries(table.javascript.builtins)]) {
    const lacks = (what) => Boolean(what?.__compat) && !had(what.__compat.support.safari_ios, version);
    if (lacks(members)) { gone.push([on]); continue; }
    for (const [name, member] of Object.entries(members)) if (name !== '__compat' && name !== on && lacks(member)) gone.push([on, name]);
  }
  return gone;
}

/**
 * Takes `gone` away from the page it runs in, before any script of the page's own: given to a browser whole, so it uses nothing from
 * this file. Says how many were there to take. `on` is what holds them, the page's window.
 */
export function takeAway(gone, on = globalThis) {
  let taken = 0;
  const drop = (from, name) => {
    if (!from || !Object.hasOwn(from, name)) return;
    try { if (delete from[name]) taken += 1; } catch { /* the browser will not let go of it */ }
  };
  for (const [thing, member] of gone) {
    if (!member) { drop(on, thing); continue; }
    const name = member.replace(/_(static|event)$/, ''), holder = on[thing];
    if (member.endsWith('_event')) { drop(holder?.prototype, `on${name}`); continue; }
    if (member.endsWith('_static')) { drop(holder, name); continue; }
    if (thing === 'Window') drop(on, name);
    // the table has a function of a plain object (Object.groupBy, Math.sumPrecise) with no word that it is not for each of its kind
    drop(holder?.prototype, name);
    if (Object.hasOwn(holder ?? {}, name) && !['name', 'length', 'prototype'].includes(name)) drop(holder, name);
  }
  return taken;
}
