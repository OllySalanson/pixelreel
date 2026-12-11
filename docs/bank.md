# The picture bank

The stage draws people, places and about ninety things from the library (`src/library.js`),
which is built into the player. That is far too few: a reel about bees had no bee to draw, so
it drew a person with "Worker bee" written under them (Olly, 11 Dec 2026).

The picture bank (`bank/`) is everything else: thousands of everyday things, each a small
pixel picture in the library's style, with the words that find it. It is not built into the
player. A reel that needs a bee is handed the bee to carry as one of its own drawings (its
`"drawings"`, [scenes.md](scenes.md)), so the reel's page, the player in a chat, the video and
a phone with no signal all draw the same bee.

**Where it stands (11 Dec 2026):** the bank, its checks and its tool are here, with the first
pictures. The service does not fill reels from it yet; that is the next change.

## What is in it

| | |
| --- | --- |
| `bank/names/<group>.jsonl` | What the bank should hold: each thing's `name` (`honey-jar`), what it `says` it is ("a jar of honey"), and the other `words` that find it ("honey pot"). One thing a line. |
| `bank/pictures/<group>.jsonl` | What it holds: each picture as it passed its checks, one a line, with who drew it (`by`), the `day`, and what it was taken for by someone who was not told its name (`seen`). |

Both are written only by `npm run bank` (`scripts/bank.mjs`), never by hand, and
`test/bank.test.js` holds the whole bank to its checks: a picture with a fault, a name on no
list, or two pictures claiming one word fails the tests.

A name is in one group only, and is never one the player has built in. Where the everyday
word is taken (`heart` is the love heart, `bolt` is lightning), the bank's thing has a name
that says which it is: `human-heart`, `metal-bolt`.

## Finding a picture

`createBank()` in `service/bank.mjs` reads the pictures, and `find('Tea bags')` answers with
the tea bag: a name is found however it is written (capitals, dashes, spaces, run together),
as one of a thing or as several (bees, tomatoes, leaves), and by any of its words (honeybee).
It never answers with a near thing. A bee or nothing: standing something in is what the bank
is there to stop.

    npm run bank -- find "tea bags" honeybee wasp

## How a picture gets in

Every picture, whoever draws it, goes the same way:

1. **Drawn** in the house style from the brief, which `npm run bank -- brief` writes from the
   code itself (the palette, the size a reel may carry, the library's drawings to match), so
   it is never out of step: outlined in black, flat colours, a little shading, known from its
   shape alone, no words, never a brand, a character or a real person. Drawings are written
   to a tray: a file with one drawing a line, anywhere outside `bank/`.
2. **Checked for faults** (`npm run bank -- faults tray.jsonl`): rows of one length, letters
   the palette has, an outline, a size the stage can show, no empty edge.
3. **Looked at without its name.** `npm run bank -- sheet tray.jsonl --blind --out look.png`
   draws numbered pages. Somebody who has not been told what the drawings are says what each
   one is. A drawing they did not know is not taken: it is drawn again, or looked at by eye
   and passed by name (`--pass`) when their answer was as good as right ("air conditioner"
   for the outdoor box of a heat pump).
4. **Taken** (`npm run bank -- take tray.jsonl --seen seen.jsonl --by "who drew them"`), with
   what it is and its words from the list of names.

The starter bank was drawn this way in December 2026 by Claude in Claude Code sessions, on
Olly's Claude subscription (his ruling, 11 Dec 2026: the starter bank is not drawn on the
website's Claude key): one session draws a group and looks at its own sheet, another is shown
the numbered pages and says what it sees.

    npm run bank -- todo                              # each group: listed, drawn, left
    npm run bank -- brief --group animals-land        # the brief, and the next names to draw
    npm run bank -- sheet --group animals-land --out animals.png
    npm run bank -- check                             # everything wrong with the bank

## The bank and the library

The library stays as it is: the people (who take any skin and hair), the places, and the
things the player can draw with nothing handed to it, which the skill and hand-written reels
rely on. The bank is for everything a question might need beyond that. A picture does not
have to move from one to the other to be used.
