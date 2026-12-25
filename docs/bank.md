# The picture bank

The stage draws people, places and about ninety things from the library (`src/library.js`),
which is built into the player. That is far too few: a reel about bees had no bee to draw, so
it drew a person with "Worker bee" written under them (11 Dec 2026).

The picture bank (`bank/`) is everything else: thousands of everyday things, each a small
pixel picture in the library's style, with the words that find it. It is not built into the
player. A reel that needs a bee is handed the bee to carry as one of its own drawings (its
`"drawings"`, [scenes.md](scenes.md)), so the reel's page, the player in a chat, the video and
a phone with no signal all draw the same bee.

## What is in it

| | |
| --- | --- |
| `bank/names/<group>.jsonl` | What the bank should hold: each thing's `name` (`honey-jar`), what it `says` it is ("a jar of honey"), and the other `words` that find it ("honey pot"). One thing a line. |
| `bank/tried.jsonl` | The names whose drawings were taken for something else by whoever looked without the name, with what each was taken for. After two such drawings `brief` stops asking for the name (`todo` counts them as "not known twice"), so the bank only holds pictures people know, and nobody draws a substation a third time. |
| `bank/pictures/<group>.jsonl` | What it holds: each picture by its name, as it passed its checks, one a line, with who drew it (`by`), the `day`, and what it was taken for by someone who was not told its name (`seen`). What finds a picture is its name's words on the list, so a word added to a name finds the picture it already has. |
| `bank/flags.jsonl` | The pictures somebody flagged to be drawn again, one name a line: its `name`, the `drawing` flagged (its print, as `tried.jsonl` names a drawing) and when (`at`). There is no file while nothing is flagged ("Looking through it"). |
| `bank/coverage.json` | How much of what reels may ask for the bank covers, worked out elsewhere, if anyone has: only shown, never used ("Coverage"). |

They are written only by `npm run bank` (`scripts/bank.mjs`), never by hand (the coverage
file aside), and `test/bank.test.js` holds the whole bank to its checks: a picture with a
fault, a name on no list, two pictures claiming one word, a flag on a picture that is not
there or a coverage file of the wrong shape fails the tests.

A name is in one group only, and is never one the player has built in. Where the everyday
word is taken (`heart` is the love heart, `bolt` is lightning), the bank's thing has a name
that says which it is: `human-heart`, `metal-bolt`.

Nobody in the bank is a person. Pixel Reel draws people its own way, each as who they are
(`personLook` in `src/pictures.js`), so the bank holds no farmer and no king. A figure that
is not a person (a statue, a scarecrow, an astronaut in a suit) is drawn so that no skin
shows, and a part of the body drawn alone (a hand, an ear) is an outline in pale cream, so
that it is nobody's in particular.

An animal is drawn so that it can be told from its nearest look-alike when it is small. Its eyes
show against the colour round them. A face with both cheeks, both nostrils, or an ear or a horn
on each side has two eyes; only a true side view, the nose sticking out to one side, has one. It
has two pairs of legs, with a gap between them, that reach the bottom row. The one or two parts
that say which animal it is (a beaver's teeth and flat tail, a raccoon's mask) are drawn bigger
than life. There are no black lines inside it but where one part passes in front of another, and
nothing else is in the picture unless its name says so.

## Finding a picture

`createBank()` in `service/bank.mjs` reads the pictures, and `find('Tea bags')` answers with
the tea bag: a name is found however it is written (capitals, dashes, spaces, run together),
as one of a thing or as several (bees, tomatoes, leaves), and by any of its words (honeybee).
It never answers with a near thing. A bee or nothing: standing something in is what the bank
is there to stop. A "the" in front or an "'s" is looked past, only once the name as written
has found nothing: "the Brazilian flag" and "Brazil's flag" are both Brazil's flag.

    npm run bank -- find "tea bags" honeybee wasp

### Words with two meanings

The bank hands over a picture by its name alone, before the picker or the look ever see the
scene, so a name that means two things hands the wrong kind of thing to a reel that means the
other. On 17 Dec 2026 a reel on why the sky is blue asked for "blue light" and got a police
car's flashing light, and "red light" a traffic light on red. So those words find nothing any
more, and the pictures were renamed to say what they show: `emergency-blue-light`,
`red-traffic-light`. A reel that means blue light itself now gets a plain card that says
"Blue light" (or a fair picture, as below) and asks for one on the list of pictures wanted.

`bank/two-meanings.jsonl` holds every such word, one a line: `{ "words", "picture", "other",
"was"? }`, the words, the picture they used to find, what else they mean, and, where the words
were the picture's own name, that name (`readTwoMeanings` in `service/bank.mjs`).

- No thing is found by them, whatever claims them (`createBank`), and no picture is taken
  under them, so a picture kept in the store under such a name never comes back (`keptBank`).
  A place may be: a "border" may be a flower bed's among things, but a stage is only ever at
  a country's, so `border` is a word of the border crossing, `market` of the market town.
- `npm run bank -- check` fails if a name or word on the lists is one of them again, and
  `list` turns one away, saying what else it means.
- The bank's tools follow a name that `was` to the name now wherever they keep names written
  before it changed: `tried.jsonl`, `flags.jsonl`, a tray drawn to an older brief, `gave-up`.
  A reel made before keeps working: it carries its pictures in its own `drawings`, under the
  name it gave them.
- `find` says what such words no longer find, and why.

Renaming alone is not enough: on the same reel, Claude Haiku picked the siren for "blue
light" and Claude Sonnet, shown no scene for it (a move sent it, and only things that stand
were described), called it the same thing. So Sonnet is told the light of the sky is not a
police car's (`MATCH` in `service/match.mjs`), and shown what Peter says over every thing it
judges, and the critic swaps any that still gets through.

The first lot (31 names renamed, 82 words dropped) came from three passes of Claude Opus on
the owner's Claude login over every name and every short word, each kept by hand only where explainers
often mean the other thing and the picture would teach something wrong (lights, waves,
X-rays, "spring", "stage", "ray", "beam", "ice", "file"). A name whose other meaning is rare
in an explainer, such as "mouse" or "orange", keeps its picture: the critic looks at every
reel's frames and swaps a thing of the wrong kind for its scene (docs/service.md, "The
critic"). Add to the list by hand, with the rename in the lists, `tried.jsonl` and the
pictures in the same change, and `npm run bank -- check` clean.

The second lot (21 Dec 2026: 5 names renamed, 54 words dropped) came from 829 real reels,
each picture judged by Claude Sonnet against what Peter says over it and every fault
confirmed by Claude Opus, and from a pass of Claude Opus over every name and word that finds
a picture. A reel on drywall framed its timber walls in a picture frame ("wooden frame"), a
nativity scene laid the baby in a cot ("crib"), a supermarket till held an office scanner, a
Hanukkah reel's temple in Jerusalem was a Greek one, and "mum" was a chrysanthemum, "stove" a
mud stove and "kit" a baby rabbit. `hole`, `cricket`, `china`, `scales` and `red-ribbon` are
now `dug-hole`, `cricket-insect`, `china-cups`, `balance-scales` and `aids-ribbon`. Words
whose real reels all meant the picture stay: "fan" (twelve reels, each the machine), "flask"
(a dozen chemistry reels) and "buffalo" (Durga Puja's water buffalo). A word is barred as
written: "marble" finds nothing, though "marbles" still finds the toy, as `find` stops at a
barred word before it tries the word's other forms. A picture's own name that was changed
still marks a kind of thing, so a ball in a reel on cricket is still the cricket ball (below).

### Said near: which meaning a reel wants

Barring a word makes it find nothing, and a word like "mouse" should find a mouse nearly
always. So `bank/senses.jsonl` says what a word is where other words are said with it, one
meaning a line: `{ "word": "mouse", "is": "computer-mouse", "near": ["computer", "click",
"cursor"] }` (`readSenses`, `senseIn` and `meanings` in `service/bank.mjs`). It is free and
sure: no Claude is asked, so it works while Claude is away.

- `near` is looked for in the thing's label, then in what its scene says, then in the reel's
  title, and last in the whole reel, where two of them must be said. The meaning with the
  most of them wins. Said with none, the word finds what it always did (or, barred, nothing).
- It is asked only where the reel says the word of the thing: a bank labelled "The council"
  is never a river's bank, whatever its scene says.
- `is` may be a bank picture, one of the player's own things, or somebody. Where the bank has
  no picture of the other meaning, it is the nearest plain thing (a crown for a king who is a
  "ruler"), and the thing is labelled with its word. Never the wrong meaning.
- Choose `near` words the first meaning is never said with. "Cricket" is not one for "bat":
  bats eat crickets. "Bands" is not one for "rock". A word is not said near itself.
- A barred word may have lines here too: "spring" finds nothing by itself, a coil beside
  "mattress" and blossom beside "winter".
- The look that puts wrong pictures right (`service/swap.mjs`) never takes away a picture the
  narrator names, but for another thing its word means here. What it or the critic chose is
  not asked again (`chosen` in `fill`).
- The writer's free hints ask it too, of the dozen words either side (`createLookUp`). And several words that mean two
  things (`bank/two-meanings.jsonl`: "green light") bring the writer no picture of one meaning alone, by the lookup or by
  Claude Haiku's choice, unless the words say that one (`oneMeaning`): the green light in The Great Gatsby is no traffic
  light, and a police car's blue light is still its own. Telling Claude Haiku so instead made it worse (23 Dec 2026).

23 Dec 2026: a tutor's "Year 8 pupil" was a giant eyeball in four reels out of four, a web
page's "Get new link" button one off a shirt, and a roundabout's exit a fire door. The first
lot, 375 meanings of 234 words, came from reading every one-word name that finds a picture.
Over 1,966 reels kept from earlier trials it changed 25, each for the better (a laxative's
"stool" had been a wooden one, IVF's "egg" a hen's). `npm run bank -- check` holds the list
to its shape, and `test/senses.test.js` says fifty of them both ways round.

## How a reel gets its pictures

Whoever writes a reel (Claude in a chat through `make_reel`, or the website's writer) names
what stands on its stages and draws none of it: `"is": "bee"`, `"is": "tea bag"`. The guide
tells it to name a thing plainly, in one to three words, as a child would, and to put what
is special about it in its label ("Worker bee").

When the service takes the reel (`Reels.pictured` in `service/reels.mjs`, `fill` in
`service/bank.mjs`), every name the player does not draw itself is looked up in the bank:

- **The bank has it**: the picture goes into the reel's `"drawings"` under the bank's name
  for it, and the name on the stage is written that way too ("Honeybees" becomes `bee`).
- **It is somebody** (22 Dec 2026): a name for a person by what they do or who they are
  ("police", "Judges", "customer", "grandma") is one of the people the player draws, in what
  they wear, free, with no Claude asked (below, "Somebody named by what they do").
- **Nobody has it**: a picture there is stands in for it, under its own label, where one is
  a fair picture of it (a wyvern as the dragon), and otherwise a plain card with a label
  that says what it is ("Tea bag"); either way it goes on the list of pictures wanted
  (below). Nothing is drawn while a visitor waits. A card is honest where a near thing
  is not: a shopping bag labelled "Tea bag" is the mistake the bank is there to stop. If
  the lists of names have the thing, it goes by the name they give it ("power pylons" and
  "transmission tower" are both `pylon`), so the picture drawn for it is found by every
  word the lists have for it from then on.
- **A general picture where the reel means one of its kinds** (18 Dec 2026): before it is
  looked up, a thing named by a general picture is shown as the kind the reel means, free,
  with no Claude asked. Its label decides first, where that is a picture whose name or words
  hold the general one (a `planet` labelled "Earth" is `earth`, found by "planet earth");
  otherwise what the reel is about, where its title or first scene names the rest of one
  kind's name, that word is a thing of its own, the reel says the two together, in order
  ("a cricket ball"), and no other such kind is named as often (a `ball` in "How cricket is
  scored" is then `cricket-ball`, sent as one too, but a `dog` in hot weather is never a
  `hot-dog`). Since 23 December 2026 both words said apart are not enough: "your card number"
  had made a bank card a `number-card`, the five of diamonds. People, a label that names some other picture, and a
  picture the reel drew itself are left alone. The service's log says what gave way ("the
  kind the reel means, not a general picture: planet as earth"). A label naming a picture
  that is no kind of the thing changes nothing: "Lift" under a plane is the force, not a lift.
- **Nothing from after its time** (24 Dec 2026, `service/then.mjs`): in a scene of long ago, what came later gives way to
  what stood there before, free: our `ship`, a steamer, to the `sailing-ship`, tower blocks to a `village`, and a quay with a
  container crane, a street with a red bus, a study with a laptop and a ward with screens to places with none of them. The
  year is the last one the reel said, and goes on only into a scene told in the past; "today", "online" or steam ends it.
  The table there (`CAME_LATER`) says the year each came: add a thing or a place to it when one is seen too early.

### Somebody named by what they do

Nobody in the bank is a person, so a thing a reel named "police" was a plain card labelled
"Police" for good: nothing would ever draw it. Yet the player has a person in a police
uniform. Whoever writes a reel is told the outfits by name, for a person's `wears`, and now
and then writes one as the thing itself: of the 683 reels written for the study of 21 Dec
2026, 10 did (police five times, a superhero twice, a judge, a doctor, a wizard, a referee).

`service/somebody.mjs` holds the names: what whoever wears each outfit is called (`WORN_BY`,
beside the outfit's own name), and people in no outfit (`PLAIN`: a customer, a teacher,
a mum, a family). `somebodyFor` in `service/bank.mjs` looks a name up there as it looks up
any, and `fill` puts the person on the stage in the card's place, keeping the thing's label,
spot and moves, and the clothes the reel gave them if it gave any.

- They are `person`, the outline who may be anyone, unless the word says who (a king, a
  policewoman, a grandma), as whoever writes a reel is told too.
- What the bank has under the name as written comes first: a "scarecrow" is its scarecrow.
  Clothes are the exception (`CLOTHES`): a `racing-suit` the reel labels "Driver" has a
  driver in it, all through that reel, where one labelled "Race suit" is only the suit.
- A word that as often means something else in an explainer is nobody's: a conductor carries
  electricity, a pilgrim may be on the Hajj, a queen may be a bee. Nobody is dressed by where
  they are from, and no prophet, god or holy person of a living faith is drawn for a word.
- What a move sends keeps its card, as a person cannot be sent.
- `check` fails and `list` turns away a name or word on the lists that is somebody, and
  `find` says who a name is.

A kept reel with a card for somebody shows them as it is read ("Once the bank has it", below).

`get_reel` hands a reel back without these pictures, as it was written, so a reel that is
changed and sent again gets them afresh.

### A wrong picture put right, once it is written

A writer is told at most thirty of the bank's pictures, chosen before a word is written (below), so
a scene may still show the nearest thing its writer knew. Since 23 Dec 2026, while the reel is
recorded, Claude Haiku reads what it says beside every picture's name, and a picture that shows
something else than the words mean gives way to the one that shows it: a trophy labelled "IBF belt"
to `title-belt` (`service/swap.mjs`; docs/service.md, "A wrong picture put right"). So a new picture
is found by every reel that means it from the moment it is in the bank, whatever its writer was told.

### Told the pictures that fit, before it writes

A writer that does not know the bank has a thing names one it does know and labels it as the
thing: a town hall labelled "Court" where the bank has a courthouse. Since 21 Dec 2026 the
website's writer (Claude or Muse Ember) is told, before it writes, up to 30 of the bank's
pictures that fit the reel, by name (`service/hints.mjs`), in its request and never in what
every reel is told, which is kept to hand: "Pixel Reel has pictures of these, among others:
courthouse, gavel, ... Where one of them is a thing you show, name it by that name, rather
than another thing labelled as it. Use only those that fit." Two ways choose them, and
Claude Haiku's come first:

- **Claude Haiku**, shown every picture's name as words ("blood pressure monitor", which it
  reads and writes sooner than with hyphens), says which pictures a video about the visitor's
  words would show, the most specific first, never a picture of a person (`createChooser`).
  It is begun as soon as a visitor is let in (`writer.ahead` in `handleTry`), while the
  service looks for a reel kept for the question and begins theirs, and the writer waits for
  it at most a second more (`CHOOSE_WAIT_MS`), then takes the names it has written so far. It
  goes on, as the reel's own page shows the first few of all it chose until there is a scene to
  draw (`hints.picked`, `Reels.pick`; docs/service.md, "While it is made"). Its first names come about 0.8 seconds after it is asked, at a slow hour 1.2.
  Every picture's name is kept to hand for an hour, about 31,000 tokens, so a reel pays only
  for its own words and answer; at most `PIXELREEL_HINTS_PER_DAY` reels a day.
- **The bank's own lookup**, free and in a few milliseconds (`createLookUp`): every name and
  word the bank's lists have for a picture that the visitor's words say ("tea bags", "blue
  whale"; a word with two meanings finds nothing, and a flag only its own country's name),
  then the pictures whose names and words share the most with them. The words, a pasted
  paper, a page that was read or a document are looked through, their first 8,000 letters.

A link or a file is not begun ahead, as what it says is read later: its pictures are chosen
as its writer starts. `npm run ready -- make`, which nobody waits for, waits two minutes for
Claude Haiku (`HINTS_WAIT_MS` in `scripts/ready.mjs`). `PIXELREEL_HINTS=lookup` is the lookup
alone, as is a service without a credential for the Claude API, and `PIXELREEL_HINTS=0` tells
the writer none. What a writer is told is part of the reel maker's print, so the things to try
kept ready are out of date until they are made again (docs/service.md, "Things to try, kept
ready").

What it did, in a trial on 240 of the saved reels' questions (21 Dec 2026): Claude Sonnet wrote
each reel each way, and a fresh Claude read every reel blind, not knowing which way it was
written, for things shown as something else ("near pictures"), up to four times. Told no
pictures, the reels showed 84 near pictures, 73 of them where the bank had the real thing, and
16 plain cards. Against those, in the same readings: told the lookup's alone, 81 in 100 of the
near pictures (70 in 100 where the bank had the real thing) and 12 cards; Claude Haiku's and the
lookup's, Claude Haiku waited for until it was done, 52 (46) and 5. As here, with Claude Haiku's
names taken as they stood 1.2 seconds after it was begun (the writer's second, after the 0.2 to
0.4 seconds the service takes to look for a kept reel and begin the visitor's: six calls to the
store), 48 (32) and 9, at an hour when its first names came after 0.8 seconds. When they came
after 1.1 seconds, a second's wait gave it almost none: 94 (86) and 22, as good as nothing; a
second and a half's (`PIXELREEL_HINTS_WAIT_MS=1500`) gave 40 (24) and 6. The bank's pictures in a
reel went from 3.1 to 5.9, and its writer's request grew by 100 to 200 tokens.

**The board in a reel about a sum shows that sum** (`service/sums.mjs`, 23 Dec 2026). The bank's picture of
an equation had 0+0=0 drawn on it, and stood so, ticked, in a tutor's reel on 3x + 5 = 20. Now it has signs
and no numbers, and the code writes the reel's own sum on it in chalk: the one in the board's label, or
else in its scene's caption, title or line, and for the reel's first board the one in its title. It is
worked out each time the reel is laid out (`laidOut` in `service/layout.mjs`), so a label the fact check
mends mends its board, and a reel made before is right the next time it is watched. Never draw a
picture with a sum in it: it is wrong in every reel but one.

## Places

The player has sixteen places of its own (`PLACES` in `src/stage.js`): a kitchen, a street,
a park. A question about an experiment needs a laboratory, one about a match a stadium, one
about a trial a courtroom, so the bank holds places too: the `places` group, drawn from what
a study of a thousand real questions asked for most (December 2026).

A place is a picture as big as the whole scene: 107 pixels across and 61 down
(`PLACE_SIZE`), at the one pixel size, with nothing see-through and 8 colours of its own at
most. Its row 49 is the ground the things stand on, its floor is kept plain so their labels
can be read, and what says which place it is sits high on the wall and at the edges, where
nothing stands in front of it. A reel carries it as one of its `"drawings"`, as it carries a
bee, and names it as its stage's `place` ([scenes.md](scenes.md)); a reel carries 4 at most.

Whoever writes a reel is offered every place the bank has drawn beside the player's own, by
name and what it is (`bankPlaces`, read into the guide and `make_reel`'s list of places in
`service/mcp.mjs`), and the critic may move a stage to one. The service looks a place up
apart from things (`findPlace`), each by words of its own, since one word may name both: a
football pitch is a pitch to stand on a stage, and a stadium to be in. A place nobody has
drawn is never drawn while a reel waits, as a thing is: its stage is `plain`, and the name
is noted with what the bank lacked, so the lists can follow what people ask for. A name the
bank has no place for may be another name for one of the player's own ("classroom" is its
`school`, "living room" its `home`): those are `BUILT_IN_PLACES` in `service/bank.mjs`. In
the study of real questions, 2,730 of the places wished for were ones there already, under a
name nothing was found by; a place may have 14 other words, not a thing's 8, as they go in no
prompt.

A thing that changes into itself in another colour is its own drawing with its colours changed
(`service/tint.mjs`, 23 Dec 2026), made in the reel's own drawings for nothing. Writers name one plainly ("leaf" into
"yellow leaf", "banana" into "brown banana"), and the bank has no yellow leaf, so the matcher gave the leaf back and it
turned into what it was: of the 18 reels written for six questions about a thing that changes, 8 asked for one this way. The colour is
the one in the name, or in the label it has from then on. The letters of the colour there is most of
take the new one, with its shades; the outline, a stalk or the branch a chameleon is on stay. The thing is that colour wherever else the
reel names it so. A picture of its own ("rusty nail") comes first, and nobody is painted. Nothing in the player or
the format is new, so such a reel plays anywhere.

A scene stands in the weather it is about (`service/weather.mjs`, as the places are filled in,
and as a reel made before is played, `weathered`).
The player's own open air is always a fine day, so penguins stood on green hills and a storm
was counted in sunshine. Where a scene in `outside`, `park` or `street` has snow, cold, a
storm, rain or night in its title, caption, things or moves, it goes to `snowfield`,
`snowy-forest`, `snowy-street`, `moorland` (a grey sky) or `night`. One with the sun, somewhere
hot or a rainbow in it stays, as does any setting chosen for itself; what is only said does
not count. A scene that names no weather has what its reel's title is about. The bank has no street under a grey sky, so rain on the `street` stays there. In a
room, rain with nothing to fall from runs from the first thing in it, and snow does not fall.
Of 9,218 scenes from tests, 127 stood in a fine day with a word of weather in them. This moved
61 of those, and 6 more by their reel's title; most of the rest are right as they are, such as
a rainbow (23 Dec 2026).

Places go in as every picture does (below), with a brief of their own (`brief --group
places`) and one more sheet, `sheet tray.jsonl --staged`, that shows each place as a scene
with people and things standing in it and their labels, to see that what stands on it still
stands out. The first twenty were drawn on 16 Dec 2026 in a Claude Code session, each as a small program that sets its pixels, and all twenty were known
without their names. On 18 Dec 2026 a cricket ground joined them, and outer space lost the
ringed planet in its sky, which reels took for Earth: the planet it shows is Earth, below.
On 20 Dec 2026 twenty-six more joined them the same way, from an ice rink and a race track
to a rice valley and a tropical beach, and a fresh Claude knew every one without its name;
five it named in words of its own (a petrol station, a polling station), passed by eye.
On 20 and 21 Dec 2026 one hundred and twenty-eight more joined them, from a hospital ward
and a cinema to an open road, a vet's and a snowy street, each named by a fresh Claude that
never saw its name.
Later on 21 Dec 2026 seventy more joined them, from a dojo, a zoo and a brewery to a casino,
a golf course and the Great Wall, each named by two fresh Claudes, Sonnet and Opus, without
seeing its name.
On 22 Dec 2026 came the places the study of real questions still wanted most, drawn by Claude
Opus 5.6: a rooftop at night, a Mexican courtyard, a street parade, a Durga Puja pandal, the
White House. Near twins share one: a South Indian village yard is found as a "village house"
and a "house courtyard" too.
On 23 Dec 2026 156 of them were mended: things left hanging in the air, a strip of sky under a
street, a crowd that was only brown blocks, or something the name says that was not there (a
swimming pool's lanes, a classroom's stove). Look at a new place that way before it goes in:
does everything stand on something, is anything cut off or broken, and is all that its list
says in it?
The same day 27 were drawn again, twelve too full or too broken to mend (a moor that was brown
and purple dots, a hospital corridor with a floating bed) and fifteen still muddled (an exam
hall, a museum's skeleton, a cricket ground's stumps). They are plainer than the rest on
purpose, and a new place is best drawn the same way: a few big shapes, with what says the place
high up and at the two sides, and the middle, from about a fifth of the way across to four
fifths, quiet, flat colour, as people and things stand there.

## When the bank has no picture

Nothing is drawn while a visitor waits (16 Dec 2026). A thing the bank lacks is shown
as a picture there is only where that picture is the same thing or a fair picture of it, and
otherwise as a plain card with its label; and it goes on the list of pictures wanted, which
is drawn only when the owner says so (below). In three steps (`matchedIn` in `service/match.mjs`):

1. **Free**: the pictures there are whose name, or one of the words that find them, is made
   of words of its own name ("bee" for "flying bee", "boat" for "navy boat"), and up to two
   made of words of its label (22 Dec 2026), which often says which of two things a name is:
   a "crib" labelled "Manger" is the manger, a "spring" labelled "Coil of wire" the wire coil.
2. **Cheap**: Claude Haiku is shown the name of every picture there is (the bank's, the ones
   kept in the store, the library's own and its icons, `person` and `people`: about 17,000
   tokens, the same for every reel and kept to hand for an hour) and the reel's things, and
   picks up to five that might stand in for each, the most specific first (the warship for a
   navy boat), choosing even when unsure (`service/picker.mjs`).
3. **Careful**: Claude Sonnet is shown each thing, its label and scene (its title and the
   start of what Peter says, for a thing a move sends too, which has no label), and the pictures both
   steps found, each with what it shows, and says which, if any, shows that same thing, and
   else which, if any, is a fair picture of it: one a viewer takes for that thing under its
   label without a second look, and learns nothing wrong from. A thing that only shares a word
   with it, only goes with it, or is used alike but looks different is neither, and when
   Sonnet is not sure it is neither (`MATCH` in `service/match.mjs`).

The same thing is that picture, under the reel's own label, and is not wanted: "flying bee"
is the bee, "flu jab syringe" the syringe, "message in bottle" the message-bottle. A fair
picture stands in under a label that says what the thing is, as its card would have ("Wyvern"
under the dragon), and the thing is wanted. Anything else keeps its card and is wanted. It is
at most two calls for a reel, only for a reel that lacks a picture: about a fifth of a US cent
for the pick and as much again for the look, against about 7 cents a drawing.

Why both: Claude Haiku alone, asked for the one closest picture, misled with about one
stand-in in five in a trial on a Claude Code login (16 Dec 2026: a
wax tablet as a computer tablet, a fraction wall as a brick wall, a crankshaft as a steam
engine, a leaf blower as an air compressor, among 18 names), and chose the plain boat over the
warship for a navy boat. With Sonnet's look (17 Dec 2026, on a Claude Code login, the examples in
both prompts kept apart from these names): four runs on those 18 names and the navy boat, and
two on 20 more names chosen at random from the lists, showed no picture that misleads. Of the
19, four to six stood in each run (the wyvern as the dragon, the tern as the seagull, the
navy boat as the warship, the bodhi tree as a tree), the old house was a house, and the wax
tablet, the fraction wall, the crankshaft and the leaf blower kept their cards; of the 20,
two to six (an iron tablet as a pill, an evening dress as a ball gown, a checkout as a till).
The one stand-in that is only so-so is a nectar drop as the blue water drop. The look is
careful rather than generous: an ice shelf, the big bang or a pet microchip keep their cards.

Before the look could stand pictures in, it only matched the same thing. On the 1,056 reels
the writer wrote for real questions in the coverage study (16 Dec 2026, on a Claude Code login, two
runs), one reel in seven needed a look, and the things a reel lacked fell from 0.45 to 0.42.
Of its 30 matches, one was arguable (a watermill for a flour mill) and none showed another
thing. Claude Haiku, as the look, matched half as many again, but about one in six of its
matches was a near thing (a fence for a fence post, a pin badge for a police badge), so it
only picks, and Sonnet looks.

### Once the bank has it

A reel keeps what it was made with, so a picture drawn after it was made reaches it only as
it is read (18 Dec 2026: `Reels.reel`, `wishedFor` in `service/bank.mjs`; nothing is written).
A plain card the bank now has a picture for shows that picture, and a card for somebody
("police") shows them. A thing of the player's own
that stood in under a label, as a reel made before the service handed reels the bank's
pictures (11 Dec 2026) did ("How bees make honey": a person labelled "Bee", a house labelled
"Hive"), becomes the picture its label names, by itself or by its last word ("Other bee"),
only where the reel wished for that picture (`missing` in its status): a label alone says too
little, as a woman labelled "Fan" or a plane labelled "Airlines" shows. A picture too wide for
where its stand-in stood is drawn narrower, as one drawn for a reel is, and one that fits
nowhere is left out. On the live store (68 reels, 18 Dec 2026) seven reels took a picture so:
four on bees, a phone charger and a pillow, a weight, and a text message for a card.

### The pictures wanted

Every thing a reel lacked (a card or a stand-in showed it), and every place a stage was plain
for, is counted once for each reel that is taken, by the connector, the website or the Chrome
button alike, in one file in the store, beside the pictures the service drew: `bank/wanted.json`
(`service/wanted.mjs`), each name with how many reels asked for it, the first and last day,
and what stood in for it last. Only a name, never anything of the reel. A thing that is the
same as a picture there is is not wanted.

    npm run bank -- wanted              # read from the live store (gcloud, as npm run ready does)
    npm run bank -- wanted wanted.json  # or from a copy: gcloud storage cp gs://pixelreel-515501-reels/bank/wanted.json .

says each name, the most asked for first, leaving out those the bank has a picture of by now,
and what drawing them all would take in Claude Code sessions: the share of a
week's use, the time, and about how many would be known at the first go (`DRAWING` in
`service/wanted.mjs`, from the bank's lots of December 2026: a lot of 40 to 50 names, drawn,
looked at blind, the misses drawn once more, used 1 to 3% of a week's use, took half an hour
to 45 minutes, and about half went in). `--json` says the same as data. It is a report for
the owner: nothing draws the list by itself, nightly or otherwise.
The pictures asked for by hand, for a reason no count shows, head it, each with why:
`bank/asked.jsonl`, one a line, `{ "name", "says", "why", "day" }` (`readAsked` in
`service/wanted.mjs`), such as a ray of blue light from the Sun for the reel that showed a
siren. What the owner says
yes to is drawn the bank's own way (How a picture gets in, below), and each name drawn is
there for every reel after.

### Drawing while a visitor waits, as before (PIXELREEL_DRAW=1)

Until 16 Dec 2026 a thing the bank lacked was drawn while Peter recorded, on the website's
Claude key. It is off unless `PIXELREEL_DRAW=1`, which brings it back as it was: no picture
stands in, the picker is not asked, and the drawer below draws what the look did not match.

Otherwise the service draws it (`service/drawer.mjs`), on its own Claude key, while Peter records:

1. Claude (`claude-sonnet-5-5`, thinking hard) is told the palette, the house
   style and a few of the library's drawings, and draws the thing by name, with what the
   lists say it is where they have it ("a pylon: an electricity pylon carrying power lines").
2. The drawing is checked for faults, and sent back once to be mended if it has any.
3. A second Claude (`claude-sonnet-5-5`) is shown the drawing without its name and says what
   it is. If it does not name the thing (by its name, or a word the lists find it by, spelled
   either way: an "airplane wing" names the aeroplane-wing, as "jewelry" does the jewellery;
   `SPELLINGS` in `service/bank.mjs`), the drawing is made again, told what it was taken
   for, and looked at again: twice at most. These drawings came out best of nine ways to
   draw in a blind test (the effort lab, 15 Dec 2026), where more goes mattered more than
   more thought.
   A thing on no list is also known by what the drawer said it drew, and any thing by up to
   four other names the drawer gave with its first sound drawing, before anybody looked
   (`also`): another name for the same thing, or the picture everybody draws for it. A message drawn as a speech bubble, then as an envelope,
   was drawn three times and went without on 16 Dec 2026, as neither look said "message"; a
   speech bubble or an envelope now names it. A name made only of words any drawing could be
   called ("icon", "blue") is dropped, and a drawing made again cannot add a name, so one
   taken for a coffee mug is still drawn again.
   A thing nobody could name from a picture alone (an ion, a feeling, an idea) is looked at
   told what it is instead, and asked whether the drawing is a fair picture of it; one called
   unfair is made again, told what was wrong. The drawer says which kind a thing is with its
   first sound drawing (`named`), and that holds for its later goes. Asked "what is this?", a
   looker took a fair ion for a coin, and the ion drawn again, told so, was marked worse than
   the first (flow round 1216d). On a Claude Code login on 16 Dec 2026, an ion was drawn
   once and called fair, a red ball with a plus, where the blind look had it drawn three times,
   about 75 seconds, ending on an atom in brackets; a fresh reader, as a busy parent, marked the
   ball Clear 5 and the atom 2 in a moving cartoon. A kettle is still looked at blind.
4. The picture takes its card's place in the reel. The reel waits for each
   picture to be checked, 20 seconds at most, about when Peter's first line is ready:
   known without its name, or else drawn again, told what it was taken for. Nobody watching
   is shown a drawing before then. A drawing known at its first go takes about 15 seconds;
   one drawn again often takes longer, and comes in the finished reel. It used to be played as soon as each picture had been
   drawn once, and an ion taken for "a lion" was shown as a lion until the finished reel had
   the one drawn again (flow round 1216c, 16 Dec 2026). A drawing nobody knew even the last
   time still goes in: a fresh reader took a plain card moving in its place for a broken
   picture (the same round). It waits only so long: after that, a picture still being checked
   keeps its card until the finished reel, which has it. One not drawn at all keeps its card.
   Once the reel stops waiting it is not drawn again: the best drawing so far goes in the
   finished reel (a message was drawn twice more, about 4 cents, after its reel had played
   on without it, 16 Dec 2026).

A drawing is often wider than its card, so two cards that stood side by side may no longer
fit. Before anything is drawn, the service works out how wide each new thing may be where it
stands (`roomFor` in `service/layout.mjs`): in each scene the new things share the room alike,
at whatever spots the service could step them into, and a thing has the least room any of its
scenes gives it. The drawer is told it ("Draw it at most 19 letters across, to fit beside the
other things in its scene"), so a thing in a crowded scene is drawn for its spot. A drawing
that still comes in too wide (the drawer counted wrong, or the critic moved things) goes in
only if the reel still plays: with what stands too close to it stepped a spot or two aside,
in the order they stood, if that mends it (`service/layout.mjs`, which mends the writer's own
slips in where things stand too), and otherwise drawn narrower, a letter at a time, until it
fits (`shrunk` and `withPicturesThatFit` in `service/bank.mjs`; the service's log says which).
It stays at the one pixel size, only with fewer pixels: a few lines less (a seventh at most)
are taken out whole, those most like the line beside them, so nothing is blended; more than
that, it is drawn again from what most of each patch of it is, its outline kept. The bank keeps
the drawing as it was drawn. One wide drawing never costs a whole reel, nor its own picture.
In the effort lab of 15 Dec 2026 seven drawings were left out as too wide in 27 reels; every
one of them now goes in (`test/fixtures/white-cards.json`).

A picture that was known without its name is kept for every later reel, in the store beside
the reels (`bank/drawn/<name>.json`), kept for good.
Only a name and a drawing are kept, never anything of the reel it was drawn for, and only a
name that somebody who was not told it said by themselves: a name that was somebody's own
(a person, a pet, a place) is never said that way, so it is never kept. A drawing nobody
knew is used in that reel and goes no further, and so is a fair picture of a thing nobody
names from a picture alone, whose looker was told its name. However many are kept, a service
that has just woken asks only which names there are, and reads a picture when a reel names it.

The drawer never draws a brand, a logo, a character or anything unfit for a child, and never
a person: a name that turns out to be one ("farmer") becomes the outline of a person, who
can be anyone, and gives its drawing place to the next thing the bank lacks, so a reel's
places go to things that are drawn (an archer took one of a castle reel's six in the effort
lab, and its trebuchet was left a card). What the library or the bank has never takes a
place: only what nobody has a picture of is drawn. Whatever the drawer will not or cannot
draw keeps its card.

Every reel is drawn the one way (`DRAW` in `service/drawer.mjs`), whoever made it and however:
up to 6 missing things (a person gives its place to the next), each drawn again up to twice
if it was not known, the reel waiting for each to be checked, 20 seconds at most, about as
long as the wait for Peter's first line, at about 7 US cents a picture. Nobody chooses how
much is drawn. A visitor once could, under the box beside a reel (Drawing: Low, Medium or
High), and all five visitors of a usability test stopped on it, four asking whether the most
cost money (12 Dec 2026); High drew each thing for its scene, and so kept none of them in the
bank. With the bank, and a blind test that said how hard to draw, the choice was taken away
(16 Dec 2026): what the library or the bank has is used, and what it lacks is drawn and kept
for the next reel. An `effort` sent to `/try` by a page or a button from before then is
ignored.

Tried on the real service on 11 Dec 2026: "How does a submarine dive?" had its submarine
and its gas cylinder drawn and was played 16 seconds after it was asked for, 2 seconds after
Peter's first line was ready; and the wind turbine drawn for one reel was there for the next.
The same question at low could be played after 12 seconds, its submarine a plain card; at
high after 39, once its air cylinder had been drawn a third time (it was taken for a spray
can, then for a diver's tank), and the page said "Drawing 2 pictures for it" meanwhile.
By the tokens logged, the submarine, known at once, cost about 3 cents and the cylinder,
drawn three times, about 14.

Two brakes bound what it costs: the most pictures a reel (above), and the most a day
(`PIXELREEL_DRAW_PER_DAY`, 200 unless set), after which a missing thing keeps its card until
tomorrow. Having no credential for the Claude API keeps the drawer off too; the bank is used
all the same. The day book notes what each reel was missing
(its `wishes`), so the lists of names can follow what people really ask about.

## How a picture gets in

Every picture, whoever draws it, goes the same way:

1. **Drawn** in the house style from the brief, which `npm run bank -- brief` writes from the
   code itself (the palette, the size a reel may carry, the library's drawings to match), so
   it is never out of step: outlined in black, flat colours, a little shading, known from its
   shape alone, no words, never a brand, a character or a real person, and never a red cross on white
   (it is the Red Cross's own, by law: first aid is white on green, `test/red-cross.test.js`). Drawings are written
   to a tray: a file with one drawing a line, anywhere outside `bank/`.
2. **Checked for faults** (`npm run bank -- faults tray.jsonl`): rows of one length, letters
   the palette has, an outline, a size the stage can show, no empty edge.
3. **Judged with its name under it** (18 Dec 2026). A viewer never sees a picture alone: it
   stands on a stage with its name under it while Peter talks about it. So two fresh
   Claudes, Claude Sonnet and Claude Opus, are each shown the drawings as a reel shows them,
   and a drawing is kept only when both say a viewer would take it for that thing without a
   second look, with nothing in it wrong for that thing (`npm run bank-lot`, below). Each is
   told to look first and say what it would call it, then read the label, not to talk itself
   into it because of the label, and to say no when it looks more like something else, shows
   a near relative, is lost among other things, would teach something wrong, or shows a
   real-looking face or skin, or a brand. Before, a drawing was kept only when somebody told
   nothing named it, which threw good pictures away: in a test of 42 old rejects the two
   judges kept 19, and passed 2 of 12 wrong pictures planted among them, both all but the
   same thing (salami as chorizo, a pasty as an empanada). Whoever takes a lot still looks at
   its sheet first, and drops anything that shows a person, a brand or words, or plainly is
   not the thing.

   Looking without the name still works, and is how the starter bank was drawn: `npm run bank
   -- sheet tray.jsonl --blind --out look.png` draws numbered pages, somebody who has not been
   told what the drawings are says what each one is, in either spelling ("gray" names grey),
   and a drawing they did not know is drawn again, or passed by eye (`--pass`) when their
   answer was as good as right ("air conditioner" for the outdoor box of a heat pump).
4. **Taken** (`npm run bank -- take tray.jsonl --seen seen.jsonl --by "who drew them"`), with
   what it is and its words from the list of names, and what it was taken for without its
   name, if anybody said; `--fair` says the names passed were judged fair with their names
   by both judges, `--pass` alone that they were passed by eye. A drawing that was taken for
   something else is noted in `bank/tried.jsonl` (the same drawing shown twice counts once). A
   name with two of those is left out of every later brief: it is a thing that cannot be known
   at this size without its label, such as a transformer, and wants a different kind
   of picture, not another go. `brief --again` asks for them all the same, and a name that
   is taken at last leaves the file. A drawing the judges turned down is not noted there:
   only a lot's sheet of misses says why (below).

The starter bank was drawn this way in December 2026 by Claude in Claude Code sessions, on
a Claude subscription (the rule, 11 Dec 2026: the starter bank is not drawn on the
website's Claude key): one session draws a group and looks at its own sheet, another is shown
the numbered pages and says what it sees.

It stopped at 1,497 pictures of the 3,482 names (11 Dec 2026): by then fewer than
half of the names asked for in a round came back known, so another round cost more than it
added. 267 names are left out for good (`bank/tried.jsonl`), and the other 1,718 are drawn
when a visitor's reel first needs one, by the service ("When the bank has no picture").

On 16 Dec 2026 the lists took 2,071 more names, in three more groups (`gear`, `landmarks`,
`myth`), and more words for 875 names they had, from a study of what a thousand real
questions (searches, school lessons, letters and bills, the most read pages) need drawn; all of
them were taken, to be drawn most wanted first. Left out of them: 33 that are the
player's own things by another name (a television is its `tv`, a speech bubble its `speech`
icon, a bicycle its `bike`), 16 that are people or would show a person's skin (a witch, a
mermaid), and 7 that were a listed thing again, which gave it their words. Since 18 Dec 2026
the service knows other names for the player's own things too (`BUILT_IN_WORDS` in
`service/bank.mjs`: a television is its `tv`, a mobile phone its `phone`, an envelope its
`letter`), and hands a reel the player's own for them; `check` fails and `list` turns away a
name or word on the lists that is one of them. A name the lists give a picture as written
comes before the player's own by another form of it: "the heart" is the bank's human heart,
and "heart" the player's love heart; "cards" are playing cards, and "card" a bank card.

    npm run bank -- list proposed/animals-land.jsonl  # add names to the lists, or words to a listed name
    npm run bank -- todo                              # each group: listed, drawn, left
    npm run bank -- brief --group animals-land        # the brief, and the next names to draw
    npm run bank -- sheet --group animals-land --out animals.png
    npm run bank -- sheet tray.jsonl --staged --out staged.png  # places, each as a scene with things in it
    npm run bank -- gave-up engine dish-rack          # names whoever drew could not make look like themselves
    npm run bank -- check                             # everything wrong with the bank
    npm run bank -- browse                            # every picture on one page (below)

### A lot, drawn and judged

`npm run bank-lot` (`scripts/bank-lot.mjs`) does a lot from start to finish, every call on
a Claude Code login of this machine's, never an API key (`scripts/claude-login.mjs`: each
call must say it used no key, and none is made once the week's use reaches `--weekly`):

    npm run bank-lot -- draw names.jsonl --lot 1 --most 90 --out lot1/ --weekly 0.7
    npm run bank-lot -- judge tray.jsonl --out rescue/ --weekly 0.7
    npm run bank -- take lot1/pass.jsonl --seen lot1/seen.jsonl --pass "$(cat lot1/pass.txt)" --fair --by "Claude Opus 5.5 (high effort) in Claude Code"

`draw` has Claude Opus draw the names in a file the bank lacks (`{ name, says, lot? }` a
line), twelve to a call, from the bank's own brief; `judge` only looks, at old drawings or
pictures made by code, and keeps the first of a name's drawings both judges pass. Opus
draws because it did best: on 18 Dec 2026 it passed 15 of 20 test names, and 7 of 8 hard
ones that Sonnet passed 3 of, about three times as fast. Both judges look at every drawing,
eleven to a call, and a drawing they turn down is drawn once more, told why; never a third
time. It writes `pass.jsonl`, `seen.jsonl` and `pass.txt` for `take`, `sheet.png` to look at
first, and `miss.jsonl`, each drawing turned down with why, which is left alone. A call may
take 40 minutes (`CALL_MS`), as Opus drawing twelve at high effort has thought for over 15. A
call that fails (the five-hour limit, the internet) stops the lot, and the same line run again
later carries on: every reply is kept in the lot's folder, and nothing is asked twice.

On 22 Dec 2026 the two judges were themselves tested, on 16 pictures Sonnet alone had turned
down (Opus passed them), 15 the bank already had and 15 under a wrong name, mixed and blind.
Asked twice more, Sonnet passed 8 of 32 looks at the first 16 but only 18 of 30 at the pictures
already kept, so much of what it turns down is chance; no judge passed a wrong one. Asked
instead whether somebody watching would recognise the picture with its name there, Opus and
Sonnet passed all 16 and none of the wrong ones, but nearly every muddled drawing too, so that
question catches a wrong picture, not a poor one. The bar above stands. Seven of the names out
of tries went in by that question and by eye (their `seen` says passed by eye); 13 more were
drawn afresh and passed both judges.

### Flags

The `country-flags` group is every country's flag, made by code and drawn by nobody, so each is the
flag exactly (16 Dec 2026: every country's flag is needed): every
sovereign country (the 193 members of the United Nations, its two observers, Kosovo and
Taiwan), England, Scotland, Wales, Northern Ireland (the Ulster Banner, as flag sets and
sport use, though it has had no official standing since 1973), the European Union and the
United Nations. Each is `flag-<country>` ("flag-brazil"), says "the flag of Brazil", and is
found as "Brazil flag", "flag of Brazil" and "Brazilian flag" (a word two countries share,
such as "Congolese" or "Korean", finds neither).

Any colour that fills a tenth of the real flag must be in ours (`test/flags.test.js`): Ukraine's was blue and
black until 24 Dec 2026, as its yellow is named "gold" there. A reel made before a flag was put right shows it as
the bank has it now (`flagsNow` in `service/bank.mjs`).

They come from **flag-icons 7.8.0** (https://github.com/lipis/flag-icons), a dev dependency,
under the MIT licence: "Copyright (c) 2013 Panayiotis Lipiridis", its full notice in
`bank/notices.md`, and each picture's `by` names it. `scripts/flags.mjs`
(`COUNTRIES`, its words) draws each 4:3 flag on a canvas and gives each of the bank's pixels
the colour most of its patch is, one of the flag's own, so nothing is blended; then outlines
it on a pole, 24 by 23. Flags whose star, cross, crescent or crest is too fine for any
pixel to be mostly line are mended in its `SIMPLER`, by hand, in their own colours: about sixty have an emblem
drawn in `scripts/flag-emblems.mjs` (24 Dec 2026), and no two flags may come out alike. After any change, look at all of them on one sheet before taking them:

    npm run flags -- --out flags/                        # flags/flags.jsonl and flags/tray.jsonl
    npm run bank -- sheet flags/tray.jsonl --out flags.png
    npm run flags -- --take                              # lists them and takes them in, replacing the bank's

`--take` goes through the bank's own `list` and `take`, each flag passed by eye, as nothing
was drawn to be known blind. `test/flags.test.js` holds the bank to what the script makes.

### Icons and maps, made by code

Some pictures are made by code from free icons and public-domain maps, and drawn by nobody
(18 Dec 2026). Unlike the flags, each is judged as a drawing is, and only those both judges
pass are taken, each looked at by eye first:

- **Icons** from Fluent Emoji Flat 1.2.6 (Microsoft, under the MIT licence), each matched by
  hand to a name the bank lacked: each of the bank's pixels is the palette colour most of its
  patch is, outlined in black. Their `by` is "Fluent Emoji, Microsoft, MIT, by code". Yellow
  faces and hands were left out, and so was any icon with letters on it or a face in a
  person's colours (a joker, nesting dolls), as no person and no skin is in the bank.
- **Maps** of countries and continents, land in green and outlined, from Natural Earth's
  shapes (public domain) by way of the world-atlas package's 1:50 million shapes, leaving
  out small islands and far-off territories. Their `by` is "Natural Earth, by code". Borders
  are drawn as they are on the ground, which some countries dispute; but Ukraine's has Crimea,
  as the United Nations and the British government count it (24 Dec 2026). Most of those hard to
  know by their shape alone (Chile, Norway, Asia, 20 Dec 2026) are framed, as the map of
  Britain is drawn: the sea blue, the country green, the land round it pale.
- **Israel and Palestine** are on one map, and Gaza and the West Bank have one each (24 Dec 2026): Israel in
  turquoise, the West Bank and Gaza in orange, the Golan Heights pale, as the United Nations and the
  British government count them. No side has the picture to itself: `map of israel` and `map of palestine`
  both find the one of both.

**A map labelled with a place the bank has a map of is that place's map** (`kinds` in `service/bank.mjs`):
the plain `map` is a pretend one with a pin, and it stood for Gaza and Europe alike. A label with more in it,
such as "Germany, 1933", keeps the plain one, since borders move, and so does a country in a scene that
tells of a year before 1949. Continents and islands are the same shape in any year. A plain flag with a
country's whole name under it is that country's flag, unless the scene tells of a year before 1990.

The code that made them lives outside the repository, with the 3.5 MB of shapes it reads: the
pictures are kept as they are, and nothing remakes them. `bank/notices.md` holds the flags'
and the icons' licences in full, as they ask, and the website's credits page names every set.

### Bringing them home

What the service draws for visitors' reels is kept in the store (`bank/drawn/`), not in the
repository. From time to time it is brought home, so the committed bank grows where people
actually ask, and each picture is looked at once more on the way:

    gcloud storage cp 'gs://pixelreel-515501-reels/bank/drawn/*.json' kept/
    npm run bank -- home kept/ --out home/

`home/tray.jsonl` holds the ones whose name (or a word it is found by) is on a list and that
the bank lacks: look at them blind and `take` them like any tray. `home/unlisted.jsonl` holds
the names on no list: sort them into files named by group, add them with `list`, and run
`home` again. A file holds a name and a drawing and nothing of the reel it was drawn for.

## Looking through it

The bank is far too big for a list. `npm run bank -- browse` shows all of it on one page,
in a browser on this computer, and opens it: http://127.0.0.1:8077/ (the next free port if
that one is taken; `--port` picks another, `--no-open` only prints the address).

- At the top, the whole bank in numbers: how many are **drawn** (green), still **to draw**
  (grey-blue), **gave up** (red: no brief asks for them, as nobody knew two drawings of them)
  and **flagged** (orange). A press on one shows only those. Under them, the three groups
  with the most left to draw.
- Every group, each with a bar of the same colours: down the side on a computer, as a strip
  of pictures under the search on a phone. A press goes to the group.
- Every picture at a reel's own size (three screen pixels to one of its own), on the card
  the bank's sheets use, then every name still to draw as an empty frame with its name in
  it, then those given up on in red.
- **Search** finds every name, what it says it is and the words that find it ("helmet"
  shows each helmet, drawn or not, in its group).
- A press on a picture shows it large, with what it was taken for unnamed, who drew it and
  when; the arrows (and the arrow keys) step to the next one. **Flag to redraw** writes the
  picture to `bank/flags.jsonl`; **Unflag** takes it off. A flagged picture is orange
  wherever it is.

It reads the bank's own files each time the page asks, every few seconds, and draws itself
afresh when one of them changes, so it is never out of step with what `take` or `list` has
just written; there is no copy of the bank to keep. The page is the website's paper and
letters, but it is not part of the website: the server (`scripts/bank-browse.mjs`, the
page in `scripts/bank-browse/`) answers only on this computer, and `.dockerignore` keeps it
out of the image.

A flag names the drawing flagged, so it is spent once the picture is drawn again. Whoever
draws next asks for the flagged pictures, and takes them in as any tray, without
`--again`; `take` takes each one's flag off as it takes its new drawing:

    npm run bank -- brief --flagged [--group animals-land]   # the flagged ones, each said to have been flagged
    npm run bank -- take tray.jsonl --seen seen.jsonl --by "who drew them"

`bank/flags.jsonl` is part of the bank like the rest of it: commit it with the flags in it,
so whoever draws them next has them, and with the new drawings, when the flags are gone.

### Coverage

How much of what reels may ask for the bank covers is worked out elsewhere (a list of
everyday things, the things reels asked for). Its figures go in `bank/coverage.json`, and
the page shows them at the top, and a group's beside its name; with no file it shows none.
`readCoverage` in `scripts/bank.mjs` reads it, and `check` says what is wrong with it; a
file with any fault is not shown at all, so nothing half right is.

    {
      "day": "2026-12-15",
      "about": "Of the things reels asked for in a month, and a list of everyday nouns",
      "figures": [
        { "label": "Things reels asked for", "have": 812, "of": 1040 },
        { "label": "Everyday nouns", "have": 1497, "of": 5000 }
      ],
      "groups": { "animals-land": { "have": 88, "of": 140 } }
    }

`figures` is 1 to 6 figures, each a `label` of 40 letters at most and whole numbers `have`
of `of` (`of` at least 1). `groups`, `day` and `about` (a line of 120 letters at most) may
be left out. Anything else in the file is left alone, and nothing reads it but the page.

## On the website

Anyone can play with the bank and look through it at `/bank` on the website (the Picture bank,
at the foot of every page). The box to find a picture is first, and what it finds takes the
place of the rest of the page.

The box finds what has all of what was typed, together; then, of several words, what is any of them ("cats and dogs"); and it
reads a word nothing is found by as the nearest that something is ("elefant", "fone", "icecream"), by its letters or its sound,
saying so: "Did you mean elephant?" (`searchIn` in `site/js/bank.js`; 25 Dec 2026). Where nothing is near it guesses at nothing.

Then the cartoon machine (`site/js/daft.js`): a sentence cut in four like a child's flap book
("A penguin / eats / a double-decker bus / on Mars"), and the player acting it out. Any line
pressed turns over. Who, what and where are on its lists (`site/js/daft-list.js`), each a
picture of the bank's or the player's own; a test holds every one to be drawn, and every thing
done to be one the player can show. To add one, add it there. A cartoon's address says what is
in it (`/bank?cartoon=penguin.eats.double-decker-bus.mars`): the service writes that cartoon
into the page before any script runs, and draws the card its link shows
(`/bank/cartoon/<address>.png`, `service/daft.mjs`), only ever one on the lists. The pictures
the lists can use come in one file, `/bank/cartoon.json`.

**Who turns up on Your reels.** With no reels in it, that page is a picture house with nothing on: Reelie asleep in the front row, and
the longer it is looked at the more of the bank's pictures come in and sit down (`site/js/seats.js`, a scene of `site/js/scenery.js`). Who
sits where is `SITS` there, by the bank's names, and their pictures come in one small file, `/bank/seats.json`; `test/seats.test.js` holds
every one to be drawn. It is the same for everybody, and knows nothing of what anybody made: a seat could tell on a reel that is on no list.

Under it is every picture drawn so far, on shelves, one a group, slid along sideways or opened
out, under names a visitor reads ("Birds,
bugs and sea life" is `animals-air-water`: `GROUP_TITLES` in `service/shelf.mjs`, which a test
holds to have every group), found by any word that finds it, and shown large with a press. The
player's own drawings, which no bank file has (a dog, the sun, a house), stand among them
(`OWN_SHELVES`; 25 Dec 2026): a new one needs a shelf there, as a test says. It
shows nothing a visitor need not see: no names still to draw, none given up on, nobody who
drew a picture and nothing a reader took it for. `npm run bank -- browse` is for that (above).

The bank is large, so the page is sent it in three goes (`site/js/bank.js`): `/bank/names.json`,
every group and every picture's name, at once; `/bank/words.json`, the words that find each
picture besides its name, once a visitor goes to search; and `/bank/<group>.json`, a group's
pictures, with what each is and its other words for the picture large, only as the page comes
near that shelf. The first holds names only, about 13 letters a picture, and a test holds it
under 200,000: with the words too it passed 400,000 at 5,360 pictures (20 Dec 2026). No group
may be called `names` or `words`. The service reads them from the bank's files once, as it
starts serving them: a picture taken into the bank shows there once it is deployed.

A way to send in pixel art comes later, with accounts (16 Dec 2026), so the page asks
for no email.

## The bank and the library

The library stays as it is: the people (who take any skin and hair), the places, and the
things the player can draw with nothing handed to it, which the skill and hand-written reels
rely on. The bank is for everything a question might need beyond that. A picture does not
have to move from one to the other to be used.
