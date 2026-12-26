// The film on the home page's first screen (site/js/first.js): what comes back, moving, as somebody arrives.
//
// The letter is the government's own sample of its Dart Charge penalty notice, as published in 2022 under the Open Government Licence v3.0, which lets anybody copy
// it, change it and use it in business, and asks to be said (credits.md). Its badges, photographs, number plate, and how to pay with its numbers and QR code, are taken
// out: the licence covers no badges and nobody's own details, and this page must lead nobody to a payment. It is Count Dracula's: shown as it was, half of those who
// saw it took the fine for their own, or the page for a trick (24 Dec 2026), so a yellow note is stuck over its heading, "Penalty charge notice (PCN) - do not ignore",
// and says "Not yours. Phew."

import { readFileSync } from 'node:fs';
import { isLong } from '../site/js/roll.js';

/**
 * The film, the letter it was made from, whose it is, and what is said while the letter is there. To put another in: change this line, and `npm run first-film`.
 * The letter is a picture 704 by 985, of which the top is seen; the film's first scene must move from its first moment, as the letter turns into that.
 */
export const FIRST_FILM = { reel: 'dracula-letter', letter: 'site/art/letter.webp', whose: 'Count Dracula\u2019s letter', opens: 'Count Dracula got this letter.' };

/** The words under each of its scenes. All of them hold the strip under the film open, unseen: as tall as its tallest line from the first, it moves nothing under it as the lines change. */
const linesOf = (reel) => JSON.parse(readFileSync(new URL(`../reels/${reel}/reel.json`, import.meta.url), 'utf8')).scenes.map(({ caption }) => caption).filter(Boolean).map((line) => line.replace(/&/g, '&amp;').replace(/</g, '&lt;'));

/**
 * It moves with no scripts, as a picture (npm run first-film: the letter, Reelie rolling over it, and the first scene), and first.js draws it from there on. For
 * whoever asks for less movement it is one picture. A press on it anywhere plays the reel over the page, with its voice, from the beginning.
 */
export const firstFilmHtml = ({ reel, whose, opens } = FIRST_FILM) => `<div class="ff" id="first-film" data-film="${reel}" data-opens="${opens}">
      <div class="ff-set">
        <div class="ff-frame">
          <img class="ff-letter" src="/site/art/first-letter.webp" width="704" height="396" alt="${whose}, a page of small print, which turns into a cartoon by itself.">
          <picture class="ff-moves"><source media="(prefers-reduced-motion: reduce)" srcset="/site/art/first-still.webp"><img src="/site/art/first-film.webp" width="640" height="360" alt=""></picture>
          <img class="ff-still" src="/site/art/first-still.webp" width="640" height="360" alt="" loading="lazy">
          <canvas class="ff-film" width="640" height="360" aria-hidden="true"></canvas>
          <button class="ff-press" type="button" data-reel="${reel}" data-kicker="${whose}" aria-label="Watch it, read aloud: ${whose}"><span class="ff-key ff-comes">Watch it</span></button>
          <button class="ff-hold ff-comes" type="button" aria-pressed="false"><span class="sr-only">Pause the picture</span></button>
        </div>
        <img class="ff-from ff-comes" src="/site/art/first-letter.webp" width="704" height="396" alt="">
      </div>
      <div class="ff-foot">
        <div class="ff-line"><p class="ff-says">${opens}</p><div class="ff-room" aria-hidden="true">${[opens, ...linesOf(reel)].map((line) => `<span${isLong(line) ? ' data-long' : ''}>${line}</span>`).join('')}</div></div>
        <button class="btn btn-paper ff-yours munch-yours" type="button">Feed me yours<span class="sr-only">: a photo or a PDF of a letter</span></button>
      </div>
      <div class="ff-perch" aria-hidden="true"><span class="ff-stand"><canvas class="ff-reelie" width="31" height="33"></canvas></span><span class="ff-hello">Hello!</span></div>
    </div>`;

/** Where Reelie holds up somebody's own letter, in the film's place, once there is one (letter.js, feed.js): nothing until then. */
export const ownLetterHtml = '<div class="munch" id="munch"></div>';
