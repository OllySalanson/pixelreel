#!/usr/bin/env node
// Writes site/js/zones.js: which country each time zone is in, for guessing where a visitor is
// from their browser's own time zone, at no cost (place.js). From the time zone database on this
// machine (zone.tab, and the links in tzdata.zi, so an old name such as Asia/Calcutta, which some
// browsers still give, is known as well as Asia/Kolkata), and Node's own list of each country's
// zones, which names some the way Chrome does:
//   npm run zones [-- <zoneinfo folder>]     (default /usr/share/zoneinfo)
// Run it when the database has a new zone in it; test/place.test.js checks what it wrote.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const from = process.argv[2] ?? '/usr/share/zoneinfo';
const out = new URL('../site/js/zones.js', import.meta.url);

const read = (name) => readFileSync(join(from, name), 'utf8');
const version = /^# version (\S+)/m.exec(read('tzdata.zi'))?.[1] ?? 'unknown';

/** Every zone's country: zone.tab's own lines first, which say it outright. */
const countryOf = new Map();
for (const line of read('zone.tab').split('\n')) {
  if (!line || line.startsWith('#')) continue;
  const [country, , zone] = line.split('\t');
  countryOf.set(zone, country);
}
const named = new Map(countryOf);
// then each old or other name of a zone (a link), as the zone it names: one that zone.tab gives a country of its own keeps it
for (const line of read('tzdata.zi').split('\n')) {
  const [kind, target, alias] = line.split(' ');
  if (kind !== 'L' || named.has(alias) || !countryOf.has(target)) continue;
  named.set(alias, countryOf.get(target));
}
// and the names Node's list gives each country, where neither has them
const countries = [...new Set(countryOf.values())].sort();
for (const country of countries) {
  let zones = [];
  try { zones = new Intl.Locale(`und-${country}`).getTimeZones?.() ?? []; } catch { /* none known */ }
  for (const zone of zones) if (!named.has(zone)) named.set(zone, country);
}

const byCountry = Object.fromEntries(countries.map((country) => [country, []]));
for (const [zone, country] of [...named].sort(([a], [b]) => a.localeCompare(b))) byCountry[country].push(zone);

const lines = countries.map((country) => `  ${country}: '${byCountry[country].join(' ')}'`);
writeFileSync(out, `// Made by npm run zones (scripts/zones.mjs) from the time zone database ${version}: do not change it by hand.
// Every country, by its two-letter code, with the time zones in it, each by every name a browser may give it. place.js
// guesses where a visitor is from their browser's time zone with it, and lists the countries a visitor can choose from.
export const ZONES = {
${lines.join(',\n')}
};
`);
console.log(`site/js/zones.js: ${countries.length} countries, ${named.size} time zone names, from the time zone database ${version}`);
