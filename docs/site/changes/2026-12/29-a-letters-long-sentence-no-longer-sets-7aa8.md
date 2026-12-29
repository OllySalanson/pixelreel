# A letter's long sentence no longer sets the page shaking in bigger letters

- **Beside a reel of a letter, the page stands still.** Where the letter's own sentence was a long one, the picture grew and shrank by 46 pixels, up to 19 times a second, and never stopped, so Next could hardly be pressed.
- **Why.** The player tries the picture at one size and another until all of it is on the screen. The words beside a smaller picture take fewer lines, but the letter's sentence under them was moved a moment
  after, once the player had measured. So it fitted, then did not, over and over. Now the sentence goes with its words at every size tried (`onFit`, `site/js/player.js` and `site/js/slip.js`).
- **It was found before it went out**, where the three new keys under a reel met the letter's own sentence, in a count of how often Next moved in two and a half seconds, on four sizes of window in five kinds of letters, and on four more in the usual ones.
