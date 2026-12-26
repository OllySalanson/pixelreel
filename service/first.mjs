// The film on the home page's first screen (site/js/first.js): what comes back, moving, as somebody arrives.

/** The film, and the letter it was made from. To put another there, change this line. */
export const FIRST_FILM = { reel: 'dracula-letter', letter: '/site/art/letter.webp', kicker: 'Count Dracula’s letter' };

export const firstFilmHtml = ({ reel, letter, kicker } = FIRST_FILM) => `<div class="ff" id="first-film" data-film="${reel}">
      <div class="ff-set">
        <div class="ff-frame">
          <img class="ff-letter" src="${letter}" width="704" height="985" alt="" decoding="async">
          <canvas class="ff-film" width="321" height="183" aria-hidden="true"></canvas>
          <button class="ff-press" type="button" data-reel="${reel}" data-kicker="${kicker}"><span class="ff-key">Watch it<span class="sr-only">, read aloud: ${kicker}</span></span></button>
          <button class="ff-hold" type="button" aria-pressed="false"><span class="sr-only">Pause the picture</span></button>
        </div>
        <img class="ff-from" src="${letter}" width="704" height="985" alt="" decoding="async">
      </div>
      <div class="ff-foot">
        <canvas class="ff-reelie" width="31" height="33" aria-hidden="true"></canvas>
        <p class="ff-says" aria-hidden="true"></p>
      </div>
      <canvas class="ff-eats" aria-hidden="true"></canvas>
    </div>`;
