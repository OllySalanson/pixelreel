# Chrome Web Store listing: Pixel Reel

The words to paste into the Chrome Web Store's Developer Dashboard (docs/extension.md,
"Submitting it"). The pictures are beside this file.

## Name

Pixel Reel

(If the store already has an extension called Pixel Reel: Pixelreel Pro.)

## Summary (132 letters at most)

Press it on any web page and get a short pixel-art cartoon that explains it, read aloud in a warm, friendly voice.

## Description

Some pages are hard going: a long article, a guide full of rules, a letter written in
jargon. Press the Pixel Reel button and Pixel Reel turns the page into a pixel reel: a short
pixel-art cartoon that explains it in plain words, read aloud by a warm British voice.

How it works:
- Open any web page and press the Pixel Reel button.
- Your reel opens in a new tab on pixelreel.pro. You can watch while it is being made: it
  usually takes about a minute.
- Press Play. Use Back and Next any time, and switch the sound off if you would rather read.
- Send the link to anyone. Reels are kept for 30 days, and you can delete yours sooner.

Made for everyone, including people who find reading hard: plain words, big buttons, and
letters you can change to suit you on the website.

Private by design:
- The button sees only the address of the page you press it on, and only when you press it.
  It asks for no other permissions and shows no warning when you add it.
- It sends that address to Pixel Reel and nothing else. It never reads your other tabs or
  your history. Pages you have to sign in to see cannot be made into reels.
- No account, no sign-up.

Reels are written by Claude, from Anthropic. A few reels an hour for each person, so that
it stays free.

## Category

Education

## Single purpose

Makes a short narrated pixel-art video (a pixel reel) explaining the web page the user presses
it on, and opens that video in a new tab on pixelreel.pro.

## Permission justification: activeTab

When the user presses the button, it reads the address (URL) of the current tab, and only
that tab, so that Pixel Reel can make a reel about that page. It reads nothing on the page
itself and nothing of any other tab.

## Remote code

No. All the extension's code is in its package. It sends one request to
https://pixelreel.pro/try and opens the address it is given.

## Data usage

- Web history: yes, only the address of the page the user presses the button on, sent once
  to make the reel.
- Nothing else is collected.
- Not sold to third parties; not used or transferred for purposes unrelated to the single
  purpose; not used to decide creditworthiness or for lending.

## Privacy policy

https://pixelreel.pro/privacy
