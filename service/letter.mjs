// The letter at the top of the home page, for Reelie to eat (site/js/letter.js), and what it said. It is the government's own sample
// of its Dart Charge penalty notice, as published in 2022 under the Open Government Licence v3.0, which lets anybody copy it, change
// it and use it in business, and asks to be said (credits.md). Its badges, photographs, number plate, and how to pay with its numbers
// and QR code, are taken out: the licence covers no badges and nobody's own details, and this page must lead nobody to a payment. What
// a crossing costs has changed since, so its sums are only ever said as what that letter said. reels/dracula-letter is it as a reel.
//
// It is Count Dracula's. Shown as it was, half of those who saw it took the fine for their own, or the page for a trick (24 Dec 2026).
// So a yellow note is stuck over its heading, "Penalty charge notice (PCN) - do not ignore", and says "Not yours. Phew.": beside that
// heading, and then above it, everybody still had a second of fright, as crooks send messages that begin just so. Whose it is, is the
// biggest thing on it. The button and the answer say whose it is too: "Feed me this letter" had them wondering which, and "Pay
// £2.50" over a gold button was taken for a price. He crossed in the evening, before ten: a crossing costs nothing after that.

/**
 * On a phone, the letter as the first of the things to try, with an envelope (`envelope`, a picture) where the others have an arrow. The
 * letter itself stood under them all, 745 pixels down where an iPhone shows 660, so nobody saw it; and over the box it lost all eight who
 * read it there. So it waits out of sight, and comes where this was once it is pressed, for Reelie to eat (letter.js). Said as a question,
 * as the rest are, and with nobody's name on it: "Feed me Dracula's letter" lost seven to one there, and whoever chose popcorn over "Dracula
 * got a letter" was puzzled by him. Whose it is, the letter says itself, in yellow, as it comes.
 */
export const letterKeyHtml = (envelope) => `<button class="mynotes-try-one munch-ask" id="munch-ask" type="button">${envelope}<span>What does this letter want?</span></button>`;

/**
 * The letter, its button, and what it said, for {{letter}} on the home page: whole with no scripts, where nobody eats it. Then on to
 * their own: beside the box on a computer, a link into it; on a phone, where there was nothing but popcorn after it, a key with a
 * `camera` on it (a picture) that takes a photo. Six of eight would rather have it, and more would show it a real letter with "Put
 * your thumb over your name" on it than without (43 in a hundred, not 36): a promise to keep nothing they had heard before, and a
 * thumb is their own (24 Dec 2026).
 */
export const letterHtml = (camera) => `<div class="hero-peek munch" id="munch">
      <img class="munch-page" src="/site/art/letter.webp" data-answer="/site/art/letter-answer.png" width="704" height="985" decoding="async" fetchpriority="low" alt="Count Dracula\u2019s letter. A yellow note stuck over its heading says: Not yours. Phew. The rest is a page of small print about a fine.">
      <button class="munch-press" type="button"><span class="munch-key"><span class="munch-feed"><span class="sr-only">Reelie says: </span>Feed me <span>Dracula\u2019s letter</span></span><span class="munch-again">Again</span></span></button>
      <button class="munch-watch" type="button" data-reel="dracula-letter" data-fed-only hidden><span class="munch-play"><span>Watch it<span class="sr-only">, read aloud</span></span></span></button>
      <div role="status">
        <div class="munch-answer" data-fed-only hidden>
          <p class="munch-kicker">What it said:</p>
          <p class="munch-says"><span class="munch-long">Dracula must pay</span><span class="munch-short">Pay</span> \u00a32.50 within 14 days.</p>
          <p class="munch-after">After that, \u00a372.50 or more.</p>
          <p class="munch-from"><a href="/credits#letter">The government\u2019s sample, 2022</a></p>
        </div>
      </div>
      <noscript><p class="munch-told">It said: Dracula must pay \u00a32.50 within 14 days, or \u00a372.50 or more after that.</p></noscript>
      <a class="btn btn-gold munch-mine" data-fed-only hidden href="#mynotes" data-starter="Paste yours, or add a photo">Now do mine</a>
      <button class="btn btn-gold munch-photo" type="button" data-fed-only hidden>${camera}<span>Now do mine <small>Put your thumb over your name.</small></span></button>
    </div>`;
