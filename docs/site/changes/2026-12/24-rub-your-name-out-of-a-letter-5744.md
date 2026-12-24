# Rub your name out of a letter with a finger, before it is sent

- **A photo in the box has a new key under it, "Black out your name and address".** It opens the photo big. A finger, a mouse or the arrow keys lay
  black over whatever is private, Undo takes the last of it back, and a letter of several pages is gone through page by page. The box then says
  "Blacked out, for good. Only this copy is sent.", and its small picture has the black on it.
- How it works has always asked people to cover their name, address and account number first, and gave them nothing to do it with: a thumb, a bit of
  paper, or the photo taken again.
- **The black is in the picture, not over it**, and the first photo is let go: it is drawn on the device, before anything is sent (`site/js/pen.js`;
  docs/service.md, "Several photos").
- **Nothing can go while the black copy is being made.** The first photo is let go the moment Done, Escape or Back is pressed, the pen stays up
  saying "One moment." until the black copy is in the box, and a reel asked for any other way waits for it. If a browser cannot make one, the photo
  is taken out and not sent. The testers found it before it went live: Make it, pressed in that second, still sent the name.
- **Closing it another way keeps the black.** Escape and a phone's Back would mostly be taken to throw it away, and the name would have gone unsaid.
- Eight made-up readers, each a fresh Claude playing somebody who had not seen it, chose between the box as it was, this pen, and a pair of scissors that cut the top off the letter. Seven chose
  the pen and nobody the box as it was. How hard it was to hide a name went from 4.1 out of 10 to 2.1, and how happy they were to send the letter
  from 2.4 to 8. The scissors were quicker for shaking hands, and left the name after "Dear".
- All eight asked for the same thing: a button, not the small link they were shown, and for it to say more than the name. It is one now.

| The box before, then the box now, the pen, and the box after it |
| --- |
| ![A photo of a letter in the box, with nothing under it but what happens to it. Now a button says Black out your name and address. The letter is open big on a dark screen with black over its name, address, account number and the name after Dear. Back in the box it says Blacked out, for good. Only this copy is sent](../../log/2026-12-24-rub-your-name-out-of-a-letter-5744.jpg) |

## Walked

- **Step**: 3. Make
- **Who and where**: somebody wary with a letter from the water company, at 320 (biggest letters), 390, 820, 1280 and 1366 wide, in Chrome's, Safari's and
  Firefox's engines, with a finger, a mouse, and the keyboard alone. What left the page was opened and looked at: the name was not in it.
  The website's writer then made a reel from that very picture: who it was from, the day, the hours, the number to ring and by when were all right,
  and it never spoke of the black.
- **Before**: they take the photo again with a thumb over their name, or send it as it is.
- **After**: they rub three times, press Done, and press the gold key.
