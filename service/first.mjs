// The film on the home page's first screen (site/js/first.js): what comes back, moving, as somebody arrives.
//
// It is of a question, and no letter: opened on a penalty notice, though it said it was Count Dracula's, 30 of 48 fresh readers took it for a real one, or for a trick
// (26 Dec 2026). Its question is on a yellow note stuck to it, and it has one key: with three to choose from, 41 of the 48 said it was too much at once.

import { readFileSync } from 'node:fs';

/** The film, by its reel's name (reels/). To put another in: change this line, and `npm run first-film`. Its first scene must show what it is about, and move, from its first moment. */
export const FIRST_FILM = 'square-poo';

const safe = (words) => words.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/**
 * It moves with no scripts, as a picture (npm run first-film: its first scene), and first.js draws it from there on. For whoever asks for less movement it is one
 * picture. A press on it anywhere plays the reel over the page, with its voice, from the beginning. Under it are the words of the scene it is at; all of them hold
 * that strip open, unseen: as tall as its tallest line from the first, it moves nothing under it as they change.
 */
export function firstFilmHtml(name = FIRST_FILM) {
  const { title, scenes } = JSON.parse(readFileSync(new URL(`../reels/${name}/reel.json`, import.meta.url), 'utf8')), asks = safe(title), lines = scenes.map(({ caption }) => safe(caption ?? ''));
  return `<div class="ff" id="first-film" data-film="${name}">
      <div class="ff-set">
        <div class="ff-frame">
          <picture class="ff-moves"><source media="(prefers-reduced-motion: reduce)" srcset="/site/art/first-still.webp"><img src="/site/art/first-film.webp" width="640" height="360" alt=""></picture>
          <img class="ff-still" src="/site/art/first-still.webp" width="640" height="360" alt="" loading="lazy">
          <canvas class="ff-film" width="640" height="360" aria-hidden="true"></canvas>
          <button class="ff-hold" type="button" aria-pressed="false"><span class="sr-only">Pause the picture</span></button>
        </div>
        <div class="ff-foot">
          <div class="ff-line"><p class="ff-says">${lines[0]}</p><div class="ff-room" aria-hidden="true">${lines.map((line) => `<span>${line}</span>`).join('')}</div></div>
          <span class="ff-key" aria-hidden="true">Play with sound</span>
        </div>
        <p class="ff-note"><small>You ask: </small>${asks}</p>
        <button class="ff-press" type="button" data-reel="${name}" data-kicker="Now showing" aria-label="Play with sound: ${asks}"></button>
      </div>
      <div class="ff-perch" aria-hidden="true"><span class="ff-stand"><canvas class="ff-reelie" width="31" height="33"></canvas></span><span class="ff-hello">Hello!</span></div>
    </div>`;
}

/** Where Reelie holds up somebody's own letter, in the film's place, once there is one (letter.js, feed.js): nothing until then. */
export const ownLetterHtml = '<div class="munch" id="munch"></div>';
