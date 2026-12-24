# A changed word costs a tenth of what it did

- **A word that changes on a page no longer has Chrome read the style of all of it again.** One rule, for the colour of Make a reel in the bar, looked for a sky anywhere in the page (`body:has(.sky)`), so
  every caption, every second of a clock and every letter typed sent Chrome through the whole page. The rule names its pages now: a reel's, one of our own reels', and the page of a reel that has gone.
  Nothing looks different: the key was the same colour before and after on the six pages looked at, on both papers, signed in and out.

| Chrome, as a phone slowed four times | Before | Now |
| --- | --- | --- |
| One changed word on the front page | 17 ms | 1.4 ms |
| One changed word on How it works | 8 ms | 1.5 ms |
| One changed word beside a reel | 8 ms | 1.7 ms |
| The front page opening: how long it answers nothing, middle of five | 972 ms | 676 ms |
| How it works opening, the same | 440 ms | 363 ms |

Safari's engine and Firefox never paid for it.
