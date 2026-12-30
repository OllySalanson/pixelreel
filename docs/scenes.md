# Writing scenes

Everything a reel can do, with a tiny example of each. For the voice, see
[voices.md](voices.md); for putting a reel on the web, see [sharing.md](sharing.md).

- [The reel file](#the-reel-file)
- [Scenes](#scenes)
- [A reel as data: reel.json](#a-reel-as-data-reeljson)
- [Ready-made pictures](#ready-made-pictures)
- [Transitions](#transitions)
- [Typewriter captions](#typewriter-captions)
- [The pixel kit](#the-pixel-kit)
- [Checking your work](#checking-your-work)

## The reel file

A reel is one file, `reels/<name>/reel.js`, that exports one object:

```js
export default {
  title: 'How tea is made',
  intro: 'Sound will start. Use Next and Back any time.',
  note: 'Made with pixelreel.',
  transition: 'dissolve',
  captions: 'typewriter',
  images: { garden: 'images/garden.png' },
  scenes: [ /* ... */ ]
};
```

| Field | Needed | What it is |
| --- | --- | --- |
| `title` | yes | The reel's name, shown above the player. |
| `scenes` | yes | The list of scenes, in order. |
| `intro` | no | Shown before anyone presses Play. |
| `note` | no | Small print under the player: credits, a link. Shown where a reel plays by itself (`src/main.js`), not on the website, so it is not offered to Claude in a chat. |
| `transition` | no | How every scene enters, unless it says otherwise. Default `'cut'`. See [Transitions](#transitions). |
| `captions` | no | `'plain'` (the default) or `'typewriter'`. See [Typewriter captions](#typewriter-captions). |
| `language` | no | The language the reel's words are in: `'english'` (the default), `'french'`, `'german'`, `'spanish'`, `'italian'`, `'portuguese'` or `'dutch'` (in any case, or its code such as `'fr'`). The player's own buttons and words are then in it too, and a browser reads it aloud in a voice of that language. Leave it out for any other language. |
| `images` | no | Pictures the scenes can show, as `name: 'path'`, relative to the reel's folder. |
| `drawings` | no | Drawings of the reel's own for its [stages](#ready-made-pictures), by name, for things and places the library does not have: `{ bee: { rows: [...], colours: { ... } } }`. See **stage**. |

`npm run new my-reel` writes a starter file; `npm run new my-reel -- --from notes.md` writes
one [from a script](sharing.md#make-a-reel-from-a-script).

## Scenes

```js
{
  title: 'Picking',
  caption: 'Only the top two leaves and a bud are picked.',
  say: 'First, the picking. Only the top two leaves and a bud are taken from each bush.',
  transition: 'wipe',
  draw(t, px) {
    px.sky('#0b1220', '#24476b');
    px.sign('PICKING', px.W / 2, 20, 16, '#ffcc4d');
  }
}
```

| Field | Needed | What it is |
| --- | --- | --- |
| `title` | yes | The heading over the caption. |
| `caption` | yes | The words on screen. Short sentences read best. |
| `say` | no | What the narrator says. Leave it out to read the caption aloud. |
| `draw(t, px)` | no | Paints the picture. `t` is seconds since the scene started; `px` is the [pixel kit](#the-pixel-kit). |
| `picture` | no | A [ready-made picture](#ready-made-pictures) instead of `draw`. |
| `transition` | no | How this scene enters, overriding the reel's. |
| `captions` | no | `'plain'` or `'typewriter'`, overriding the reel's. |

A scene with neither `draw` nor `picture` gets a plain title card. When the narration ends
the player waits a moment, then moves on by itself. Aim for 6 to 16 scenes of 20 to 50
spoken words each. If a reel has a mistake, the player (and `npm run check`) says what and
where instead of playing.

## A reel as data: reel.json

A reel can also be plain JSON: `reels/<name>/reel.json` in place of `reel.js` (a folder has
one or the other). It is the same reel without the code: every scene uses a
[ready-made picture](#ready-made-pictures) or the plain title card, and nothing in it ever
runs. That makes it the format to use when a script, an AI agent or a web service writes the
reel, or when you play a reel someone else sent you.

```json
{
  "format": "pixelreel/1",
  "title": "How tea is made",
  "transition": "dissolve",
  "scenes": [
    { "title": "Tea", "caption": "From the bush to the cup.",
      "picture": { "type": "title", "text": "TEA", "sub": "From the bush to the cup" } },
    { "title": "Steep", "caption": "Three minutes, no more.",
      "say": "Leave it for three minutes. No more.",
      "picture": { "type": "big", "text": "3 MIN" } }
  ]
}
```

- `format` is needed, and says which version of the format this is: `"pixelreel/1"`.
- The other fields are the ones in the tables above, except `draw`. A field the format does
  not know is a mistake, so a typo such as `captoin` is pointed out rather than ignored.
- `npm run check`, `npm run voices` and the player all take a `reel.json` just like a `reel.js`.
- `reelSchema()` in `src/format.js` gives the whole format as a JSON Schema, made from the
  ready-made pictures themselves, to hand to a tool or an AI agent as the shape to write.
  `reelFromData()` checks a reel and says every problem at once.

## Ready-made pictures

![A telly flicking through ready-made pictures: a ticked list, a terminal, a chat and a title.](readme/pictures.svg)

No drawing needed: give a scene a `picture` and it animates in time by itself. They are
plain data, so a script or an AI agent can write a whole reel of them. A kit helper,
`px.picture(spec, t)`, draws one inside your own `draw` too.

**title**: a big title dropping in over a night sky, with a line typed underneath. The one a reel opens on is drawn over the
reel's own first place instead (or that of the scene whose number `scene` gives, where another shows it better), with who and
what stands there, so a reel and its link show what it is about. They come on
one after another and the place goes slowly by behind them, so it never looks stuck; it holds still for whoever asks for less motion.

```js
picture: { type: 'title', text: 'TEA', sub: 'From the bush to the cup' }
```

**list**: items arriving one by one with a tick (or a number), `every` seconds from `start`, or each at its own of `times`
(`times: [0.6, 1.5, 4.2]`, one for each item; so have icons, a flow, a compare and a table). An
item that reports something was not done ("Tests not run") has a dash, not a tick. Advice ("Never share
your PIN") is ticked as anything else is.

```js
picture: { type: 'list', heading: 'YOU WILL NEED', items: ['A kettle', 'A teapot', 'Patience'], numbered: true, every: 1.5 }
```

**terminal**: a terminal window. Lines starting with `$ ` type out; the rest is output.

```js
picture: { type: 'terminal', title: 'bash', lines: ['$ kettle --boil', 'Boiled in 2m 40s', '$ steep --minutes 3'] }
```

**code**: an editor that types out the code, with simple highlighting.

```js
picture: { type: 'code', title: 'tea.js', lines: ['const cup = brew({', "  leaves: 'assam',", '  minutes: 3', '});'] }
```

**chat**: messages arriving with a typing indicator. The first sender sits on the left.

```js
picture: { type: 'chat', title: 'Kitchen', messages: [{ from: 'Kettle', text: 'Ready.' }, { from: 'You', text: 'Pour away.' }] }
```

**big**: one big word or number on a paper card, punched in, a gold line drawn under it,
with a line of words beneath. For the one number or word the reel turns on; once in a reel
is plenty.

```js
picture: { type: 'big', text: '3 MIN', sub: 'and not a second more' }
```

**image**: one of the reel's `images`, slowly pushing in.

```js
picture: { type: 'image', name: 'garden' }
```

**icons**: one to four everyday icons dropping in one by one, each with a label underneath.
Good for "what you need" or "who is involved". A `label` is optional. An `icon` may also be one of the
library's things or of the reel's own `drawings`, by its name, here and in a flow and a compare.

```js
picture: { type: 'icons', heading: 'YOU NEED', items: [{ icon: 'letter', label: 'The letter' }, { icon: 'phone', label: 'Your phone' }] }
```

**flow**: the same icons joined by arrows, arriving in turn: how one thing leads to the next.

```js
picture: { type: 'flow', items: [{ icon: 'person', label: 'You ask' }, { icon: 'computer', label: 'We check' }, { icon: 'letter', label: 'You hear back' }] }
```

**compare**: two cards side by side, the one to avoid (with a cross) and then the one to
choose (with a tick). Both need an `icon` and a `label`, and a picture each: one icon on both compares nothing.

```js
picture: { type: 'compare', bad: { icon: 'document', label: 'A long letter' }, good: { icon: 'computer', label: 'A pixel reel' } }
```

**table**: a small table on a paper card, for what is set out in rows and columns: a
timetable, a bill, prices, dates. `rows` is one to five rows, each a list of two to four
short cells, every row the same length; `columns` (optional) gives a heading for each
column. The rows arrive one by one, the newest lit. Keep a cell to a word or two, a time or
an amount: the longest cell of each column may come to 56 letters between them. A cell holds
24 letters at most, so a web address longer than that goes whole in the caption, never split
over two cells or rows.

```js
picture: { type: 'table', heading: 'SUNDAY BUSES', columns: ['Stop', '1st bus', '2nd bus'], rows: [['High Street', '9:05', '9:35'], ['Station', '9:20', '9:50']] }
```

Three pictures are the idea itself, moving, for when watching it happen explains more than a
thing standing for it could. They are drawn in `src/demos.js`.

**ways**: a ball goes up and down between two plates (`go: 'bounce'`), or up and down inside
something that is moving along (`go: 'zigzag'`, in the thing named by `on`), leaving its track
behind it. Two of them go at one speed, one above the other, so the one with further to go
falls behind. `count` counts each time up and down, and `beat` is a thing that beats in time
with it (`beats` times for each, if not once). The other two ways, `away` and `chase`, are off and
away from what is standing still, and from what is going after it: both leave at the one speed.

```js
picture: { type: 'ways', ways: [{ go: 'bounce', label: 'Standing still' }, { go: 'zigzag', label: 'On the bus', on: 'bus' }], count: true, beat: 'heart' }
```

`between` puts a thing, such as an atom, in place of the two mirrors.

**waves**: waves added to one another, the newest above and all of them together below. (Or, with `taps`
and no waves, a tap at each number of the row that is `lit`, one after the next: a rhythm, drawn as a sound.)
`waves` is one to forty numbers: how many times each goes up and down across the picture, and
a minus number is upside down, so `[6, -6]` is silence. `from` and `to` put numbered windows
underneath, each lit where the waves together stand high, or name the ones that are lit all
along with `lit`, to set a wave against them; `level` stands the first few
side by side with a dot on the top of each, all on one line; `loud` keeps that row of dots above
and has one wave grow taller than the rest and drown them out. With `stretch` they are the waves behind the prime numbers.
`bars` shows how tall each wave is as a stereo's bars do, jumping about to music; with `level` they
settle, all at one height, and with `loud` one of them grows until it is over the rest.

```js
picture: { type: 'waves', waves: [14, 16], heading: 'TWO NOTES TOGETHER' }
```

**squeeze**: a crowd of balls pushed through a tight place, three abreast and then one at a
time, bumping the walls as they go. `hot` heats the walls until they glow, `back` pushes the
crowd and pulls it back, over and over, so it gets nowhere, and `label` says what the tight place is.

```js
picture: { type: 'squeeze', label: 'Two lanes into one' }
```

**tosses**: one thing or the other, over and over: heads or tails, odd or even, a win or a loss.
Each run is written as letters, `u` for up and blue, `d` for down and red. With `from`, one run of
up to 24 lands as tiles, blue ones up and red ones down, each with its number, counting from there. `steps` stands each where
the last one left off, a step up or a step down, so they are seen to be the start of the line.
Without it, one or two runs of up to 600 are lines that go a step up or a step down for each, so they
show how far one gets ahead of the other. Two share a scale, and `labels` names them. `room` shades
the part a fair coin's line keeps to nineteen times out of twenty (twice the square root of the
tosses so far), so a line that is not chance is seen to break out of it.

```js
picture: { type: 'tosses', tosses: ['uduuduudud'], from: 1, heading: 'HEADS AND TAILS' }
```

The icons, by what they are about:

- **Paperwork and money:** `letter`, `document`, `money`, `card`, `bank`, `calendar`, `clock`, `hourglass`, `bag`, `basket`, `gift`, `chart`
- **People and home:** `person`, `people`, `woman`, `man`, `girl`, `boy`, `children`, `baby`, `heart`, `house`, `bed`, `key`, `lock`, `bin`, `cup`, `apple`, `egg`, `bread`, `bowl`, `bottle`, `pan`, `tap`, `shirt`, `tooth`, `pill`, `thermometer`, `dog`, `cat`
- **Out and about:** `car`, `bus`, `train`, `plane`, `pin`, `world`, `flag`, `ball`, `trophy`, `music`, `book`, `pencil`
- **Technology:** `phone`, `computer`, `camera`, `wifi`, `battery`, `plug`, `cog`, `search`, `speech`, `bell`, `eye`, `shield`, `rocket`
- **Weather and nature:** `sun`, `moon`, `cloud`, `rain`, `water`, `fire`, `bolt`, `tree`
- **Signs:** `tick`, `cross`, `warning`, `question`, `star`, `lightbulb`

Pick the one that means the thing; if none does, a list, a table or a sprite says it
better than an icon that does not fit. `every` and `start` set their timing, as for a list.

People are drawn as who they are. `woman`, `man`, `girl`, `boy` and `baby` are one person
each, and their item can say how they look: `skin` (`light`, `medium` or `deep`) and `hair`
(`black`, `brown`, `blonde`, `ginger` or `grey`). Left out, each gets a look of their own,
chosen from their label, so the same person looks the same in every scene and nobody is one
colour by default. `person` is anyone at all (a plain outline), `people` a woman and a man,
and `children` a girl and a boy.

```js
picture: { type: 'icons', items: [{ icon: 'woman', label: 'Maureen', hair: 'ginger' }, { icon: 'children', label: 'Her class' }] }
```

**sprite**: pixel art of your own, from rows of [sprite letters](#sprite-letters), scaled up to
fill the picture and dropped in, with an optional `label`. `colours` adds letters of your own.
Up to 40 rows of up to 64 letters; `.` is see-through. Keep every row the same length: a
stray space or letter pushes the rest of that row sideways.

```js
picture: { type: 'sprite', label: 'MY CAT', colours: { h: '#6b3e2e' }, rows: ['.h....h.', 'hhh..hhh', 'hkhhhhkh', 'hhhyyhhh', '.hhhhhh.'] }
```

**drawn**: one big picture that fills the frame and changes from moment to moment as its line is
read, for an answer that no thing or place in the library shows. It is 107 cells by 61, three
picture pixels to a cell, and every cell is given, so it is written by a program that draws
rather than by hand. `colours` is what it is drawn in (up to 88), `moments` the picture at each
moment, evenly over the line, each only what has changed since the one before (`written()` in
[`src/drawn.js`](../src/drawn.js) writes one from its cells), and `labels` up to 200
`{ text, x, y, from, to }`: a few words, the cell they stand over, and the share of the line they
are there for. `title` puts the reel's name over the top, for the scene a reel opens on. The last
moment stays until the next scene, and is the one shown before Play and to anyone who has asked
for less motion, so the whole answer must be in it.

```js
picture: { type: 'drawn', colours, moments: cells.map((now, i) => written(now, cells[i - 1])), labels: [{ text: 'Steam', x: 53, y: 20, from: 0.4 }] }
```

**stage**: something happening, not a sign for it. A `place`, up to six `things` standing in
it, and up to six `moves` between them, each landing on the words the narrator says.

- `place`: `home`, `office`, `surgery`, `shop`, `school`, `kitchen`, `bedroom`, `cafe`, `park`,
  `festival`, `station`, `outside`, `street`, `night`, `sea` or `plain` (`PLACES` in `src/stage.js` says what each looks like),
  or one of the reel's own `drawings` that is a place (below).
- `things`: each `{ "id", "is", "spot" }`. `is` is `reelie` (the film reel who presents), a
  person or a thing from the library (`src/library.js`; `npm run library -- sheet` draws
  them all on one page), or an icon; `spot` is `far-left`, `left`, `middle`, `right` or `far-right`, one thing to a spot
  on the ground and one in the air (`"up": true`, for a cloud or a plane). Optional: `label`
  (three words at most, under it; a `calendar` with a date for one, `10 January`, shows that day), `size` (`medium`, or `big`, which needs the spots either
  side clear and cannot stand at either end), `flip`, and a person's `skin`, `hair` and
  `wears`, which says what they do: `everyday`, `doctor-coat`, `nurse`, `scrubs`, `hi-vis`,
  `builder`, `suit`, `chef`, `apron`, `overalls`, `police`, `firefighter`, `postie`,
  `school-uniform`, `winter-coat`, `sports-kit`, `cap`, `sun-hat`, `spacesuit`, `camouflage`,
  `royal-robe`, `armour`, `judge`, `barrister`, `officer`, `habit`, `referee`, `ball-gown`,
  `period-coat`, `clergy`, `ancient-robe`, `racing-suit`, `superhero`, `period-dress`, `graduate`,
  `wizard`, `prisoner`, `paramedic`, `toga`, `protective-suit`, `hospital-gown`, `wedding-dress`,
  `pyjamas`, `american-football`, `goalkeeper`, `away-kit`, `cowboy`, `sailor`, `magician`, `mayor`,
  `wetsuit`, `sari`, `thobe`, `hijab`, `kimono`, `santa-suit`,
  `monk-robe`, `angel`, `lucia`, `pharaoh`, `kilt`, `piper`, `roman-soldier`, `samurai`,
  `cricketer`, `boxer`, `napoleonic`, `bishop`, `judo-gi`, `redcoat`, `farmer`, `ww1-soldier`,
  `union-soldier`, `confederate-soldier`, `mountie`, `park-ranger`, `pirate`, `elf`, `lederhosen`,
  `maid`, `soviet-soldier`, `explorer`, `fisherman`, `guardsman`, `beefeater`, `chimney-sweep`,
  `stone-age`, `jester`, `hoplite`, `beekeeper`, `ballet`, `mariachi`, `lumberjack`,
  `victorian-gent`, `pilgrim`, `archer`, `aviator`, `miner`, `artist`, `detective`, `ringmaster`,
  `lion-dance`, `dragon-dance`, `tang-suit`, `kente`, `rice-farmer`, `samba`, `ancient-egyptian`,
  `waiter`, `scout`, `witch`, `friar`, `tennis`, `ninja`, `clown`, `jockey`, `conductor`, `skier`,
  `hiker`, `fairy`, `vampire`, `basketball`, `trench-coat`, `ice-hockey`, `chinese-emperor`,
  `burglar`, `thai-dance`, `bellhop`, `gondolier`, `janitor`, `rock-star`, `violinist`, `sheriff`,
  `shepherd`, `skeleton`, `mummy`, `mermaid`, `weightlifter`, `rugby`, `blacksmith`, `gardener`,
  `golfer`, `butcher`, `robot-costume`, `pumpkin-costume`, `reindeer-costume`, `bee-costume`,
  `cat-costume`, `dinosaur-costume`, `snowman-costume`, `gingerbread-costume`,
  `christmas-tree-costume`, `lion-costume`, `unicorn-costume`, `shark-costume`, `bunny-costume`,
  `tiger-costume`, `scarecrow`, `dj`, `gamer`, `flamenco`, `crossing-patrol`, `black-tie`,
  `decorator`, `christmas-jumper`, `nutcracker`, `penguin-costume`, `panda-costume`,
  `ladybird-costume`, `fencer`, `musketeer`, `morris-dancer`, `pudding-costume`, `present-costume`,
  `candy-cane-costume`, `punk`, `dalmatian-costume`, `fox-costume`, `cow-costume`, `sheep-costume`,
  `frog-costume`, `pig-costume`, `chicken-costume`, `mouse-costume`, `butterfly-costume`,
  `owl-costume`, `giraffe-costume`, `cheerleader`, `donkey-costume`, `zebra-costume`,
  `ghost-costume`, `spider-costume`, `alien-costume`, `monkey-costume`, `banana-costume`,
  `strawberry-costume`, `carrot-costume`, `pineapple-costume`, `cupcake-costume`, `burger-costume`,
  `hot-dog-costume`, `fried-egg-costume`, `corn-costume`, `avocado-costume`, `chick-costume`,
  `parrot-costume`, `raccoon-costume`, `skunk-costume`, `squirrel-costume`, `badger-costume`,
  `dog-costume`, `walrus-costume`, `pizza-costume`, `popcorn-costume`, `clownfish-costume`,
  `leopard-costume`, `watermelon-costume`, `ice-cream-costume`, `bear-costume`, `devil-costume`,
  `sunflower-costume`, `cactus-costume`, `toadstool-costume`, `apple-costume`, `dragon-costume`,
  `eagle-costume`, `caterpillar-costume`, `cake-costume`, `peacock-costume`, `lobster-costume`,
  `tree-costume`, `rainbow-costume`, `daisy-costume`, `chips-costume`, `grapes-costume`, `tourist`,
  `earth-costume`, `gnome`, `statue-of-liberty`, `leprechaun`, `uncle-sam`, `grim-reaper`,
  `flapper`, `mime`, `swiss-guard`, `red-riding-hood`, `hula`, `ao-dai`, `cupid`,
  `hedgehog-costume`, `candle-costume`, `medusa`, `zeus`, `poseidon`, `anubis`, `minotaur`,
  `cone-costume`, `acorn-costume`, `aubergine-costume`, `father-time`, `britannia`, `alice`,
  `white-rabbit`, `cheshire-cat`, `mad-hatter`, `queen-of-hearts`, `hamlet`, `dorothy`, `tin-man`,
  `puss-in-boots`, `peter-pan`, `pinocchio`, `aladdin`, `lifeguard`, `snooker-player`, `baseball`,
  `hanbok`, `evzone`, `hippie`, `mrs-claus`, `traffic-warden`, `cyclist`, `delivery-rider`,
  `swimmer`, `ice-cream-seller`, `ice-skater`, `runner`, `matador`, `chaniya-choli`, `gandhi-cap`,
  `medieval-lady`, `welsh-dress`, `town-crier`, `florist`, `flight-attendant`, `viking`, `welder`,
  `pope`, `maasai`, `dirndl`, `qipao`, `barong`, `native-american-dress`, `folk-dress`, `rabbi`,
  `security-guard`, `sparkly-stage-outfit`, `gele`, `agbada`, `catrina`, `marching-band`,
  `galabeya` or `xhosa-dress` (`WEARS` in `src/library.js`: each
  is put together from the person's own rows, so it fits every person, and
  `npm run library -- outfits --look` shows them all to two readers who are not told their names,
  as the bank's pictures are).
  The people are `woman`, `man`, `girl`, `boy`, `baby`, `older-woman`, `older-man` and
  `person` (an outline: anyone at all). Each gets a look of their own from their label unless
  the reel says, and an older person grey hair. They keep it all through the reel, whatever else
  a scene calls them, by their label or their `id` (`samePeople` in `src/pictures.js`): so give one
  person one `id` that says who they are (`son`, not `a`), and two people two. Skin and hair said
  in one scene hold in all of them, and an outline who is a woman in another scene is her there too.
  And an outline who `wears` something for a job in any scene is a woman or a man all through the reel, with a
  face, skin and hair of their own: all one colour, a nurse had a blue head and no eyes (24 Dec 2026). They are who
  the lines call them ("she", "his"), or as often a woman as a man, by their label.
- `moves`: each `{ "do", ... }`, in the order they happen. `arrive` (`who`) drops a thing in;
  `send` (`what`, `from`, `to`, `again?`) flies something small across, and bounces it back
  off a `block` (`from`, `to`), a barrier that rises between two things; `flow` (`from`, `to`)
  is a steady stream of dots; `wave` (`from`, `to`) a sound wave; `pile` (`on`, `count` 1 to
  10) coins; `meter` (`on`, `to` 0 to 1) a bar that fills; `count` (`on`, `to`, `before?`,
  `after?`) a number, shown whole, its thousands marked as its `cue` marks them or with a comma
  (£12,570, but 1863 for a year); `mark` (`on`, `with`: `tick`, `cross`, `question`,
  `warning`, `lock`, `clock`, `heart` or `star`) a badge; `pulse` (`on`) rings; `say`
  (`who`, `text` of four words at most) a speech bubble; `walk` (`who`, `to` a spot; what has a front faces the way it goes, and a digit, a sign or
  money is never turned round); and
  `leave` (`who`).
- The rest of the moves are events: something happening to a thing, or across the stage, which
  a sign could only stand for. `fall` (`what`, `on?`): many of it fall from the top of the
  picture, or from `on` (a cloud, a tree), until the scene ends; `rain`, `snow` and `confetti`
  (however written: "raindrops", "snowflakes") are drawn as the weather is, and anything else
  as its picture, small, a heavy thing straight down and a light one drifting. `rise` (`on`,
  `what?`): puffs of steam or smoke rise from it, or its `what` does (bubbles, music notes).
  `grow` (`who`) brings a thing in from nothing, growing up from where it stands; `shrink`
  (`who`) takes it away to nothing. `burst` (`on`, `what?`, `again?`): on the ground a flash
  at its top, a fountain thrown up and dark smoke (a volcano), and it stays; in the air a
  firework's ring of sparks, and it is gone (a firework, a balloon), unless `again`. `launch`
  (`who`): a rocket, a missile or a firework lifts straight off on its fire and smoke; anything wider
  than it is tall takes off forwards like a plane, the way it faces; anything else springs up and
  away (a duck, a cat), or straight up if it faces neither way (a balloon). Each is then gone out
  of the picture. `burn` (`on`)
  flames and dark smoke over it; `break` (`who`) a crack down and across it, then four pieces
  tumbling to lie on the ground; `shake` (`who`, `again?`) a moment's shaking with lines
  either side; `crash` (`who`, `to`) runs one into the other with a bang, shakes both and
  takes it back to its spot; `glow` (`on`) a halo and rays; `spin` (`who`) turns it round with
  curved arrows; `beat` (`who`) throbs; and `cheer` (`who?`) jumps for joy with stars and
  confetti, everyone on the stage when it names nobody.
- Five more show what one thing does to another, or becomes. `fight` (`who`, `to`): the two
  rush at each other, clash in a burst and spring back, again and again until the scene ends
  or one of them does something else, clear of anybody standing between them; nobody is hurt,
  and nobody bleeds. `change` (`who`,
  `what`, `wears?`, `label?`): the thing turns into `what` where it stands, from the ground up,
  and is called `label` from then on; `what` may be a person here, and nowhere else, and a new
  form too wide for its room is drawn narrower. Do not stand `what` on the stage as well: two of
  it hide that one has turned into the other. `eat` (`who`, `what`, `again?`): `what` (food
  by name, or the `id` of a thing on the stage) goes to the mouth and is gone in four bites; a
  creature turns to face it and bites into it, and a person holds it up. `pour` (`from`, `to`, `what?`): `from` is tipped up over `to`, its
  spout or lip over the middle, and what runs out fills a cup, a glass or a bath and runs down
  and off anything else; a tap only runs, and a person pours from a jug. `what` is `water`
  unless it says `milk`, `tea`, `coffee`, `juice`, `wine`, `oil`, `sand`, `concrete` or `lava`
  (or anything else, in the colours of its picture). `orbit` (`who`, `to`): it goes round and
  round the other on a dotted path, behind it and then in front, smaller than what it goes
  round; a moon can go round a planet that itself goes round a sun.
- Two more leave a thing where it goes, where `send` flies across and is gone. `put` (`what`,
  `on`): `what` (a thing or a person on the stage by its `id`, which hops over, or any thing by
  name, which drops in) comes to rest on `on` and goes wherever that goes. Where is worked out
  from what the two are (`restsOn` in `src/stage.js`): somebody lies in a bed with the covers up
  and sits in a chair, a hat goes on a head and goggles over a face, what is put in a bin or a
  bowl shows over the rim, a cloth, a plaster or a stamp lies flat, and anything else stands on
  top, never wider than what it is on. A `walk` afterwards takes it off again. `join` (`from`,
  `to`, `what?`): a `cable`, or `leads` (jump leads: two, red and black, each to its own
  terminal, or under a car's bonnet), a `rope`, a `chain`, a `pipe` or a `hose` runs from one to
  the other and stays, behind anything between them; what flows between the two then runs along it.
- `push` (`from`, `to`): a pipe full of marbles runs from one to the other. One goes in at the
  near end, all of them move along by one, and one comes out at the far end, almost at once: how
  a push goes all the way while nothing in it goes far. One marble is gold, to be watched. With
  `again` it goes on and on, and one each way with `again` rocks to and fro.
- A thing may have a `stain` (`wine`, `coffee`, `mud`, `mould` and so on: `STAINS`): a patch of
  it on the thing from the start. What is poured on something that soaks it up (a rug, a sofa, a
  shirt) stains it as it lands; anything else it runs down and off, as before.
- One thing at a time, so there is one place to look, and nobody has to do anything to get it. What stood in the scene
  before, in the same place and at the same spot, is there already and does not drop in again (`arrivals`); what is new
  lands one thing after another, in time for the first move it is in (`landings`). A move that goes on (`pulse`, `wave`,
  `flow`, `glow`, `rise`, `spin`, `beat`, `cheer`, and whatever is done `again`) rests when the next one begins, once it has
  been seen for a moment, and the last of them goes on (`restsAt`); rain, a fire, a fight and an orbit go on as they were.
  And what the last moves are not about steps back for three seconds, and then slowly comes forward again: solid, still named,
  its colours part of the way to the place's (`stepBack`). A move about nobody, such as rain, puts nobody back, and two within a second are taken together.
  A thing comes forward again as the voice says its name (its label, what it is, or what it turns into; a word that two of them share
  names neither), or stays there if it was named within a second before the move. When each word is said is worked out from the
  line and its moves' cues (`withNames` in `src/said.js`), so nothing is written for it.
  And a scene in the same place opens as the last one closed: what had stepped back is as quiet still, and comes forward from
  there (`carriedOn`), as its snapping bright at the change would be something to look at for nothing said.
- Held still (before Play, or for somebody whose device asks for less motion), a scene shows
  its finished picture. A fight, a meal and a pour are plain only part of the way through, so
  they are held there (`HELD` in `src/stage.js`, `px.still` in `src/kit.js`), whoever leaves or
  cheers afterwards (`heldStill`), and a change shows what the thing was beside it, with an arrow.
- A thing growing, turning, breaking, eaten or poured from keeps the one pixel size: it is
  drawn with fewer or more of its own pixels, never smaller ones. `npm run library -- moves
  --look` shows each in its common uses, as a strip of four moments (or, with `--still`, held
  still), to a reader not told what happens ([library.md](library.md), "What happens").
- Each move's `cue` is the words the narrator says as it happens. The service times the move
  to them once the voice is recorded, and so do `npm run page` and `npm run video`; `at`
  (seconds) sets it by hand. With neither, or in the player page (`npm start`), which times
  nothing itself, the moves come one after another.
- A thing the library does not have can be drawn by the reel. For one thing, give it `rows`
  (and `colours`) in place of `is`, as a sprite's, up to 24 by 24. For a thing used in more
  than one scene, or sent by a move, draw it once in the reel's `drawings` and name it:
  `drawings: { bee: { rows: [...], colours: { w: '#dff3ff' } } }`, then `is: 'bee'` or
  `what: 'bee'`. A drawing's name is small letters, numbers and dashes; it is up to 30 letters
  across and 26 rows down, every row the same length, as the library's own are; a reel
  carries 24 at most; and where it has the name of a library thing, the reel's own is drawn.
- A place the player does not have can be drawn by the reel too: a drawing in `drawings`
  exactly 107 letters across and 61 rows down (`PLACE_SIZE` in `src/stage.js`), with no `.`,
  as nothing behind the things is see-through, named as the stage's `place`. It fills the
  whole picture at the one pixel size, three picture pixels to one of its own, and its row 49
  is the ground, where things stand (row 21 is where a thing in the air has its feet). A reel
  carries 4 places at most. Draw it as boldly as you like: it is made calm like any other. The
  labels on it are in ink or cream, whichever its own pixels
  behind them show best. The picture bank has places drawn this way ([bank.md](bank.md),
  "Places"), which the service hands a reel that names one.

- Every place, the player's own or one the reel brings, is calm behind what stands in it, so
  the story is seen first, above all by somebody easily pulled away by what they see. Only what
  the story is about has an outline, and only that moves: the place's lines take the colour of
  what they go round, its small bits (books, tiles, windows) go most of the way towards what is
  round them, and all of it is a little paler and closer together, most where things stand and
  are named. No shape is moved or smoothed away, as that turned shelves of books into blots
  (`src/calm.js`, where `CALM` says how much of each). When a reel comes to a place it shows
  itself clearly for half a second and then settles back; the scenes after it in the same place
  start calm, and so does every scene for anybody who asks for less motion.

- What is on a stage is drawn as close as the scene lets it be, up to twice its size, by itself:
  there is nothing to ask for. The player looks at all that happens in the scene first, so
  nothing that stands there, moves, speaks, has a name or is counted ever leaves the picture,
  and then holds that size all scene long. The place behind keeps its own size, whole. In the
  next scene in the same place it stays as it was where it can, or, where that scene is cut to,
  goes there over 0.7 seconds, and at once for anybody who asks for less motion
  (`src/camera.js`). So put in a scene only what it is about: fewer things, closer together, are
  seen bigger.

```js
picture: { type: 'stage', place: 'street',
  things: [{ id: 'home', is: 'house', spot: 'left', label: 'Your home' }, { id: 'bank', is: 'bank', spot: 'right', label: 'The bank' }],
  moves: [{ do: 'send', what: 'letter', from: 'bank', to: 'home', cue: 'sends a letter' }, { do: 'pile', on: 'bank', count: 5, cue: 'what you owe' }] }
```

## Transitions

![Five little screens looping a fade, a wipe, a dissolve, a slide and an iris between day and night.](readme/transitions.svg)

How one scene gives way to the next: set `transition` on the reel for every scene, or on a
scene for just that one.

| Name | What happens |
| --- | --- |
| `cut` | Switches at once (the default). |
| `fade` | Dithers down to black and back up. |
| `dissolve` | The old picture crumbles away in blocks. |
| `wipe` | The new picture sweeps in from the left behind a zigzag edge. |
| `slide` | The new picture pushes the old one off to the left. |
| `blinds` | Slats close over the old picture. |
| `iris` | A closing circle, like the end of an old cartoon, then opening on the new scene. |
| `flash` | A white flash. |
| `star` | The new scene bursts out of a spinning star. You know what you did. |

```js
{ title: 'The end', caption: 'Thanks for watching.', transition: 'iris' }
```

Anyone whose system asks for less motion gets plain cuts.

## Typewriter captions

With `captions: 'typewriter'`, each caption types itself out as the narrator speaks,
finishing a little before the voice does. Paused, it shows in full so it can be read, and a
screen reader is given the whole caption at once.

```js
export default { title: 'Tea', captions: 'typewriter', scenes: [ /* ... */ ] };
```

## The pixel kit

![A film reel mascot walking through a parallax sunset as the layers separate, then a huge burst of confetti.](readme/kit.svg)

Pictures are drawn on a grid of 320 x 180 logical pixels (`px.W` x `px.H`), scaled up
crisply, about 20 times a second. `t` is the seconds since the scene started, so anything
worked out from `t` moves in time with the narration and holds still when paused.

### Drawing

| Helper | Draws | Example |
| --- | --- | --- |
| `px.rect(colour, x, y, w, h)` | A filled rectangle. | `px.rect('#ffcc4d', 10, 10, 40, 20)` |
| `px.sprite(rows, x, y, scale, flip, colours)` | Pixel art from rows of letters ([palette below](#sprite-letters)). `.` is see-through; `colours` adds letters of your own. | `px.sprite(['.hh.', 'hyyh'], 50, 50, 4, false, { h: '#6b3e2e' })` |
| `px.grid(cells, cols, colours, x, y, size)` | A whole picture of square cells at once, each a place in `colours`, `cols` of them a row and `size` pixels a side. Give it the same `cells` while the picture is the same: they are painted once. | `px.grid(new Uint8Array([0, 1, 1, 0]), 2, ['#13203a', '#ffcc4d'], 100, 60, 40)` |
| `px.text(str, x, y, size, colour, align, shadow)` | Text in the Orange Kid pixel font; `shadow` is a colour for a drop shadow. | `px.text('HELLO', 160, 20, 24, '#ffcc4d', 'center', '#1a1a1a')` |
| `px.textW(str, size)` | How wide that text would be. | `const w = px.textW('HELLO', 24)` |
| `px.ringed(text, x, y, size, colour, align, ring)` | Text with a dark line all round its letters, to be read on anything. | `px.ringed('Mum', 160, 150, 14, '#fdf6e3', 'center')` |
| `px.wrap(str, maxW, size)` | The text broken into lines that fit. | `px.wrap(longText, 200, 12).forEach((l, i) => px.text(l, 10, 10 + i * 13))` |
| `px.window(x, y, w, h, fill)` | A framed panel. | `px.window(20, 20, 100, 60)` |
| `px.sign(str, cx, y, size, bg, fg)` | A label in a panel, centred on `cx`. | `px.sign('PICKING', 160, 10, 16, '#ffcc4d')` |
| `px.bubble(str, x, y, size, tailX, bg, fg, maxW)` | A speech bubble, wrapped, with a tail pointing down at `tailX`. | `px.bubble('Morning!', 120, 30, 12, 140)` |
| `px.image(name, x, y, w, h, frame)` | One of the reel's `images`, fitted in the box. | `px.image('garden', 60, 40, 200, 110)` |

### Scenery

| Helper | Draws | Example |
| --- | --- | --- |
| `px.sky(top, bottom)` | A banded sky between two `#rrggbb` colours. | `px.sky('#0b1220', '#2f5d8a')` |
| `px.stars(t)` | Twinkling stars. | `px.stars(t)` |
| `px.moon(cx, cy)` | A crescent moon. | `px.moon(280, 26)` |
| `px.hills(colour, y, amp, shift, seed)` | Rolling hills along the bottom, tops between `y - amp` and `y`. They repeat every 320 pixels, so a growing `shift` scrolls them forever; layers at different speeds make parallax. | `px.hills('#1f3b5e', 150, 24, t * 8)` |
| `px.clouds(t, y, speed, colour, count, seed)` | Chunky clouds drifting across. | `px.clouds(t, 20, 6)` |
| `px.parallax(t, speed, width, draw)` | Calls `draw(x)` for each copy of a `width`-wide layer needed to fill the picture as it scrolls. | `px.parallax(t, 30, 64, (x) => px.rect('#333', x, 150, 40, 30))` |

### Shapes

| Helper | Draws | Example |
| --- | --- | --- |
| `px.circle(colour, cx, cy, r)` | A filled circle. | `px.circle('#ffcc4d', 160, 90, 20)` |
| `px.ring(colour, cx, cy, r, w)` | A circle outline `w` pixels thick. | `px.ring('#d63a3a', 160, 90, 30, 3)` |
| `px.line(colour, x0, y0, x1, y1)` | A one-pixel line. | `px.line('#fdf6e3', 0, 179, 319, 120)` |
| `px.dither(colour, x, y, w, h, level)` | Speckles a box in an ordered dither, from `level` 0 (clear) to 1 (solid): pixel-art shading and fades. | `px.dither('#000', 0, 0, 320, 180, 1 - t / 2)` |

### Motion

| Helper | Gives | Example |
| --- | --- | --- |
| `px.tween(t, start, dur, from, to, ease)` | A number moving from `from` to `to` over `dur` seconds from `start`. `ease` is `'linear'`, `'in'`, `'out'` (default), `'inOut'`, `'back'`, `'bounce'`, `'elastic'` or a function. | `const y = px.tween(t, 1, 0.8, -40, 60, 'bounce')` |
| `px.bob(t, speed, amp)` | A gentle bounce to add to a position. | `px.circle('#fff', 160, 90 + px.bob(t), 8)` |
| `px.shown(t, i, every, start)` | True once item `i` should show, one every `every` seconds from `start`. | `if (px.shown(t, 2, 1.5, 1)) px.sign('THREE', 250, 80)` |
| `px.frame(t, fps, frames)` | The frame of an animation for time `t`. | `px.sprite(px.frame(t, 6, [WALK1, WALK2]), x, 140, 2)` |
| `px.blink(t, rate)` | True for the first half of each blink, `rate` blinks a second. | `if (px.blink(t)) px.text('PRESS START', 160, 150, 16, '#fff', 'center')` |
| `px.type(str, x, y, t, size, colour, start, cps)` | Types text out from `start` with a cursor; true once it is all there. | `px.type('Hello, world', 20, 40, t, 16, '#55d6be', 1)` |
| `px.typed(str, t, start, cps)` | Just the part typed so far, to draw however you like. | `px.sign(px.typed('LOADING...', t), 160, 80)` |
| `px.lerp(a, b, k)`, `px.clamp(v, lo, hi)` | In-between numbers and keeping numbers in range. | `px.lerp(0, 100, 0.25)` |
| `px.rand(n)` | A steady pseudo-random number in [0, 1): the same `n` always gives the same answer, so nothing flickers. | `const x = px.rand(i) * px.W` |

### Effects and camera

| Helper | Does | Example |
| --- | --- | --- |
| `px.confetti(t, start, x, y, count)` | A burst of confetti from `x, y` at `start`, falling away over two seconds. | `px.confetti(t, 3, 160, 90)` |
| `px.sparkle(x, y, t, colour)` | A little twinkling star. | `px.sparkle(40, 30, t)` |
| `px.shake(t, start, dur, amp)` | `[dx, dy]` for a shake that dies away. | `const [dx, dy] = px.shake(t, 2, 0.5, 4)` |
| `px.shift(dx, dy, fn)` | Draws whatever `fn()` draws moved by `dx, dy`: a camera. | `px.shift(...px.shake(t, 2), () => drawCity(t))` |
| `px.zoom(k, cx, cy, fn)` | Draws whatever `fn()` draws magnified around `cx, cy`. Whole numbers keep pixels square. | `px.zoom(2, 160, 90, () => px.sprite(HERO, 150, 80))` |
| `px.view({ k, x, y }, fn)` | Draws whatever `fn()` draws `k` times as big and then moved by `x, y`, with every edge on a whole pixel of the screen whatever `k` is. | `px.view({ k: 1.5, x: -80, y: -60 }, () => drawCity(t))` |
| `px.clip(rects, fn)` | Draws whatever `fn()` draws only inside a list of `[x, y, w, h]`. | `px.clip([[20, 20, 100, 60]], () => px.stars(t))` |
| `px.transition(kind, p, drawOld, drawNew, box)` | Frame `p` (0 to 1) of a [transition](#transitions), inside your own picture. | `px.transition('iris', t % 1, () => dayTime(), () => nightTime(), { x: 20, y: 20, w: 120, h: 70 })` |
| `px.picture(spec, t, drawings)` | A [ready-made picture](#ready-made-pictures), inside your own `draw`. `drawings` is for a stage that names drawings of your own. | `px.picture({ type: 'big', text: 'WOW' }, t)` |

`px.W` and `px.H` are the picture size, `px.PAL` the sprite palette and `px.EASE` the
easing curves.

### Sprite letters

`k` ink, `w` white, `r` red, `g` green, `b` blue, `y` yellow, `o` orange, `p` purple, `t` teal,
`s`, `S` and `d` skin (light, medium and deep), `n` brown, `e` grey, `c` cream, and capitals `B`,
`R`, `N`, `G` for darker shades of blue, red, brown and green. Pass `colours`, such as
`{ h: '#6b3e2e', s: '#c68642' }`, to add letters or change these for one sprite.

For anything else, write your own helpers at the top of the reel file, as the
[example reel](../reels/what-is-pixelreel/reel.js) does for its film reel and speech bubble.

## Checking your work

- Open `?reel=my-reel&scene=3&t=12` to hold scene 3 at twelve seconds in, to check a
  picture by eye. Press Play to carry on from there.
- `npm run check my-reel` checks the reel without a browser: it lists every problem and
  where it is, how long the reel runs, and which scenes still have no recording.
- In the player, the progress bar under the picture jumps to any moment; the ticks mark
  where each scene starts.
