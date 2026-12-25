// The press page's one download (/press/pixel-reel-press-pack.zip): every picture, logo and film the page gives away, and the
// words to go with them, in one file. Put together from the site's own files the first time somebody asks, and kept, so it can
// never hold a picture the page has stopped showing or words that are no longer so.
import { readFileSync } from 'node:fs';
import { zip } from '../scripts/zip.mjs';

export const PRESS_PACK = '/press/pixel-reel-press-pack.zip';

const art = (file) => new URL(`../site/art/${file}`, import.meta.url);
const strip = (html) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

/**
 * The files the press page (`html`, as it is served) offers to save, in its own order: { file, name }, the name each is saved
 * under. Read from the page itself, so whatever it offers is in the pack.
 */
export const offered = (html) => [...html.matchAll(/<a [^>]*href="\/site\/art\/([^"]+)" download="([^"]+)"/g)].map(([, file, name]) => ({ file, name }));

/** The words on the press page marked to be taken (data-take="In one line"), as plain writing under their names, ending with where to write. */
export function wordsOf(html, baseUrl) {
  const taken = [...html.matchAll(/<([a-z]+)[^>]* data-take="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)].map(([, , name, words]) => `${name}\n${strip(words)}`);
  return `Pixel Reel\n${baseUrl}\n\n${taken.join('\n\n')}\n\nWrite to us\nhello@pixelreel.pro\n`;
}

/** The pack itself, for the press page as it is served: its words first, then everything it offers. */
export const pressPack = (html, baseUrl) => zip([
  { name: 'Pixel Reel/Read me first.txt', data: wordsOf(html, baseUrl) },
  ...offered(html).map(({ file, name }) => ({ name: `Pixel Reel/${name}`, data: readFileSync(art(file)) }))
]);
