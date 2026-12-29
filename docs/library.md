# The library, and how it grows

The stage (`src/stage.js`) draws its people, things and places from the library
(`src/library.js`): people who take any skin and hair and wear what says what they do, about
ninety things, and sixteen places. `npm run library -- sheet` draws all of it on one page.

The library is what the player can draw with nothing handed to it. Everything else a question
might need (a bee, a tea bag, a wind turbine) is in the picture bank, which a reel carries its
pictures from: [bank.md](bank.md).

Whoever writes a reel is shown the library's things by name, and a thing the player draws only
one kind of has a note saying which (`ONLY` in `service/mcp.mjs`): "keyboard (a piano's)",
"letter (in its envelope)", "mast (a phone mast)". A name the player draws is never looked up
in the bank or looked at, so only the writer can choose another kind, by naming it plainly
("computer keyboard", "letter A", "ship's mast"). On 21 Dec 2026, shown bare names, the writer
put a piano's keys under "Nearby keys" in a reel on autocorrect and a phone mast in one on
sails; with the notes, on the same twelve questions, it named the computer keyboard, the
ship's mast, the letter A, the tectonic plate and the river bank. Give any new thing whose
name means two things a note.

## Real people and grave subjects

Since 24 Dec 2026, in every reel however it was made (the website, Claude, the skill, a kept one), as `normalizeReel` reads it (`src/grave.js`):

- **The dress of one people brings a look that goes with it, and so does a label that names one** (`usualLook` in `src/library.js`, 24 Dec
  2026): somebody in a sari or a Maasai shuka, or called "Egyptian baker", who is given no skin or hair looks as most of them do, not as
  chance has it. Whoever is described is
  drawn as described, and a new outfit of one people goes in that list.
- **A real person is a plain grey figure with their name**, never given a skin, hair or face by chance. A label is taken for a
  name when it is no word for anybody at all (`ANYBODY`: a shopkeeper, your daughter) and is nowhere in the reel in small
  letters; a country in a reel of long ago counts too. A first name alone is somebody's own ("Maya has been picked for the
  gala") and drawn as anybody is, unless the reel also gives it with a surname or a title, tells of a year before 2000 (and
  not of "your nan"), or it is one everybody knows (`FAMOUS`). Nobody in somebody's
  own letter is (`LETTER`): their doctor, their landlord, Mr Patel at the school. Nor is an office or a firm (`OFFICES`: Citizens Advice, Parkwell Solutions). Whoever is
  beside a real person, but You, has no skin or face by chance either: they wear what they are told to (`wears`), over a plain grey head with
  eyes, inside a helmet or a hood too (`beside`, `samePeople` in `src/pictures.js`, 26 Dec 2026: all grey, a film about the Romans that named one emperor was seven scenes of
  blank people). So has whoever attacks somebody (`FOES`: invaders,
  raiders, a Goth warrior, and a lone Hun where the film is of long ago), whoever else is there, as a skin picked by chance made every invader of one film black, and whoever may be somebody real where
  nobody can say (`PERHAPS` and `CROWD`, `named.unsure`: Henry VIII's children, a Painter), and whoever is with them. In a reel told calmly from end to end all this is as it was:
  whoever is beside a real person is grey all over, as he is, and an outline has no face; only an office named in one makes nobody grey now. Somebody whose
  skin **and** hair are both told is drawn so. A role that comes out grey wants its word in `ANYBODY`, or in `PERHAPS` where it is a surname or a people too (Painter, Goth).
- **Somebody we have drawn by hand is shown so instead**, as something made of them long ago (`src/busts.js`: Julius Caesar is a marble
  bust in his wreath). One goes in there only from what was made of them in their own time or soon after, with where it is said
  beside it, once it has been looked at big: nobody living, and never the Prophet Muhammad.
- **A reel may say both itself**: `real` lists the labels in it that name somebody real (an empty list: everybody in it is somebody's own, and nobody famous), and `tone` is `plain`, `calm` or `grave`. What it
  says goes before the rules here, but for an atrocity, which is grave whatever it says (`moods`, `namesOf`). Where it says it is calm, only
  a scene where somebody was killed in living memory goes dark: what to do when your dad dies keeps its register office, and why we wear
  poppies keeps its red ones.
- **A reel is grave, calm or as it is** (`moods`), scene by scene, by what its words tell of and how long ago it was:
  - **Grave** is an atrocity whenever it was (genocide, slavery, a massacre, a famine, terror) and a death since 1930
    (`REMEMBERED`), the dead of the world wars too. It has one dark backdrop and still pictures that only fade in (a candle,
    names, a date, a map, a railway line, a thing or a building of any faith: `QUIET`), people as grey figures, anything else as its
    words alone; so a later look at its pictures (the swapper, the critic) never takes a still one out of it (`stillKept`). A number the scene counts
    stands over whoever it counts, each side's the same size, and nobody with a name is left out for it (`quietPicture`). Where a reel
    about something else tells of one real person's death, that scene is their name beside a candle (`mourned`).
  - **Calm** is older history (Henry VIII, the Black Death, the Titanic), and Nelson Mandela and the Blitz: its own scenery and
    drawings, with nothing ticked or crossed, nobody cheering, no confetti, no Reelie, and nothing bursting but a volcano
    (`calmPicture`), no smiling face or party thing (`JOLLY`), and no "zzz" or "ha ha" in a bubble. Slavery is calm where it is part of somebody's life story, or of the ancient world's.
  - The whole reel is so where its name or two scenes tell of it, or it opens on the death of whoever it is named for; else only the scene that does, and the
    rest of it is calm: nobody cheers either side of the dead. Every word
    said stays as it is. `HARMLESS` is what sounds so and is not (a flame dies, soap kills germs): add to it only what was
    seen to go wrong. A murder of crows, and what was shot with a camera, are told by the rest of the reel (`unharmed`).
- **The Prophet Muhammad is never drawn**, not even as an outline: a reel that tells of him keeps its places and things (Mecca, a
  camel, a cave) with nobody in them, nor a statue, nor anything the reel drew for itself (`drawsNobody`, `nobodyIn`).

- **What stands round it is as quiet** (`toldAs`). While a grave reel is made its page shows the night sky and what was asked, and
  nobody; a calm one's pictures are drawn with no Reelie beside them (`Moment.waits` in `site/js/quiet.js`). Reelie comes up only once it is
  known that nothing in a reel is told quietly, and so is never there and then taken away. The page is not given a reel's words while it is
  made, so the service says how each scene is told and who in it is real (`sketchOf`, `service/reels.mjs`). Neither kind's film ends on
  Reelie, nor is its story wound back on to its reel (`told`, `scripts/video.mjs`).

`test/grave.test.js` and `test/waits.test.js` hold reels to these, and hold the site's own reels to not being touched by them.

## What people wear

A person's `wears` (312 outfits, from a doctor's coat to a spacesuit, a judge's robe and wig, a
referee's stripes, a cowboy's hat and a sari) is `WEARS` in `src/library.js`. An outfit is not a drawing of its own:
nobody in the bank is a person, so each is a list of small parts (`add`: trousers, a robe, a
helmet the face shows through, a wig) and a hat, laid in a fixed order over the rows of
whichever person wears it (`personRows`). So a new outfit fits every person, a child, an older
person and the plain outline too (`person`, anybody at all: one colour all over, with eyes and a mouth since 26 Dec 2026, `FACED`), and their own skin, hair and face stay theirs. Where men and
boys, women and girls, or one of them (a baby, a boy) wear something else, its `men`, `women`,
`baby` or `boy` says what is different on them (`outfitOn`). Each says whom it is for (`says`, in the writer's guide) and the words for them
(`who`).

`npm run library -- outfits` draws them as numbered pages, two people to an outfit and no names,
and with `--look` shows those pages to Claude Sonnet and Claude Opus on a Claude Code login (never
the website's key, and no call once the login's weekly use reaches `--weekly`), which each say who
each person is; an outfit is known when both answers name it or one of its `who` words, as a bank
picture is kept (since 21 Dec 2026; before, Sonnet alone looked). `--only spacesuit,judge` and `--people older-woman,boy` choose
which. On 16 Dec 2026 all 45 were known on a woman and a man, 43 on an older woman and a boy,
and 39 on the outline and a girl, where most misses were a child in a grown-up's job; a run
differs from the last by two or three. Look at the pages too: a reader who knows an outfit can
still miss a fault in it, and a fresh reader of whole reels found one no blind look could (the
judge and the barristers were one black figure on the outline, so the judge is in red).

From 21 Dec 2026 new outfits come from the outfits the study of real questions found people
needed (a sari, a thobe, a sailor, a mayor), each known by both readers on a woman and a man, an
older woman and a boy, and the outline and a girl before it goes in. The cowboy, magician and
wetsuit were known on all three pairs at once; the sailor's first cap was read as a boater
(a gangster, a barbershop singer) until it was rounder, and the mayor's chain as a priest's cross
or a rapper's chain until it lay broad over the shoulders with an enamelled badge (Sonnet still
misses it on the outline and a girl). World dress is drawn plainly, as it is worn: the sari with
its pallu over one shoulder, the thobe with a checked ghutra and its black agal, the hijab round
the face and over the neck, the kimono crossed at the collar under an obi. A turban was held
back: worn with everyday clothes it was read as a beanie, a clown's wig or hair, never named. A
kilt alone was read as a school uniform; with a tam it is known on most pairs (a short body shows
little tartan, and then it can pass for a soldier's dress), and the piper's bagpipes, a tartan bag
and three drones over the shoulder, are known on every pair. A rabbi in a black hat and coat was
read as a gangster, a kurta as an office shirt and a red tang jacket as a nutcracker soldier: the
first two are not drawn yet. A boxer in a red headguard was read as Red Riding Hood, and is known by
big gloves at the hands instead; a Viking with a round shield, an axe and a nose-guarded helmet was
named by Opus but read by Sonnet as a medieval foot soldier, and is held back; drawn again with a
bigger painted shield, it was read so again. A redcoat in a closed coat was read as a royal guard,
and is known in an open one over a white waistcoat; a detective in a trench coat was read as a
safari explorer (one in a deerstalker and a short cape, with a magnifying glass, is known), a
fighter pilot as an astronaut, a Maasai shuka and beaded collar as Andean dress, a chaniya choli as
a flamenco dancer's, and a rabbi with a prayer shawl over the head as a nun: those are held back
too. A maid in a big white cap was read as a nun, and is known in a small frilled one with a feather
duster; a fisherman in oilskins was read as dressed for rain until given a fish to hold. Held back
as well: a Tudor (read as a pirate, then as Bavarian), a dirndl (known only beside lederhosen), a
white kurta, Nehru jacket and Gandhi cap (read as a sailor) and a red Chinese jacket with a lantern
(read as a bellhop or a bandsman). So are a hippie, a flapper, a cheerleader with pom-poms and a
lifeguard with a red float, each known on one pair of three at most. A ringmaster in a closed red
coat with gold braid was read as a toy soldier or a guard, and is known in an open one over a white
shirt and a bow tie. Held back too: an evacuee with a luggage label and a gas mask's box (read as a
mail carrier) and a hanbok, known on two pairs of three, then on one when drawn again with striped
sleeves. The Chinese jacket is known in red with gold flowers, a band collar and knotted buttons, as
worn at Lunar New Year; a dragon dancer holds the dragon's head up on a pole. Held back as well: a
dhoti with a shawl and a sacred thread (read as wedding dress, and on a woman as a sari), a qipao
(read as a sari or a bride's dress), a gele with a wax print and an agbada (read as festival dress
and a uniform), a climber with a rope across the chest (read as a sash), a gangster in a fedora
(read as a jazz musician), a rabbi with a Torah scroll (the scroll read as a violin), an imam in a
bisht and a white turban (read as a merchant or one of the wise men), a garba dancer with dandiya
sticks (read as a flamenco or folk dancer) and a kurta (read as a monk's robe). A star boy's white
robe and tall white pointed hat is never drawn: at this size it could be taken for a Ku Klux Klan
hood. A butler with a silver tray was read as a waiter, and is drawn as the waiter; a tennis
player's red racket was read as an Olympic torch, and is known as a blue one with a ball in the
other hand. Held back too: a Mexican revolutionary with bandoliers (read as a cowboy or a safari
explorer), a hooded medieval peasant (read as a forest ranger) and a suffragette in a sash of
purple, white and green (read as a witch beside one, and in a straw hat as dressed for the races). A
conductor with only a baton was read as a magician, and is known with a musical note in the air
beside the head. Held back as well: a reporter (in a trench coat and a fedora with a press card,
read as a detective; in shirtsleeves and a waistcoat, known by only one reader) and a photographer
(a camera at the chest read as a bow tie, and held up to the eye as a diver's mask or a welder's). A
fairy's bright wings low beside the arms were read as a cheerleader's pom-poms, and are known pale,
rising beside the head; an ice hockey player in a red and white striped jersey and a white helmet
was read as a sailor or a gondolier, and is known in blue with a black helmet. Held back too: a
Viking with a round shield and an axe (one reader saw a medieval knight), a Maasai shuka with a
beaded collar (known by one reader; the other read Scottish tartan), a Sami gákti (read as Andean or
Mexican dress), a baseball player (in pinstripes read as a referee, in plain whites as a cricketer)
and a flight attendant (read as a police or military officer). A gondolier in a navy striped top was
read by one reader as a mime, and is known with a red ribbon on the boater and a red neckerchief.
Held back as well: a sports coach in a tracksuit with a whistle and a clipboard (read as a sailor, a
referee or a firefighter), a marching band drummer (read as a toy soldier, a royal guard or a police
officer) and an Orthodox priest in a kamilavka (read as a priest, a Victorian undertaker or a
graduate). So were a dashiki and kufi (read as flamenco dress, then as kente cloth), a wise man of
the nativity with a crown and a gift (read as a king or a queen), a Sikh dastar (read as a pumpkin
costume in orange and as a surgeon's cap in blue) and a Jewish prayer shawl and kippah (read as
ancient Egyptian dress or a sailor's). A golfer with a club and a bag of clubs was read as a skier
or Nordic walking, and in a flat cap, an argyle sweater and plus-fours as a cowboy; one with a
single club and a ball is known. A butcher in a boater was read as a barbershop singer, and is known
with a string of sausages instead. Held back too: a singer at a microphone stand (in red sequins
read as a tourist in a Hawaiian shirt, fishing; in black with silver sequins and a musical note, as
a musician or a performer, not a singer), a hairdresser with scissors and a hairdryer (read as a
magician in black, a painter in teal), a skateboarder with the board upright at the side (read as an
archer), a juggler (read as a jester), a saxophonist (read as a musician, not more), a tailor with a
tape measure round the neck (read as a waiter or a bandleader), a gymnast with a ribbon (read as
holding a sparkler) and a teacher in a cardigan with a book and a pointer (read as an explorer with
a torch). A lion costume with ears on its hood was read as a reindeer, and is known without them,
its mane bigger. A rice farmer holding a sheaf of rice was counted known by a reading of a
Vietnamese street vendor, which names no role, and when looked at again it was read as a party guest
with a drink, its tall conical hat as a witch's: it is known with a bundle of rice seedlings, the
paddy's water round its feet and a wide, shallow conical hat, and its words no longer name a
nationality. Held back too: a runner with a race number (read as dressed for every day), a cyclist
in a vented helmet (read as in festival dress), a life jacket (read as a worker's hi-vis) and the
Pope in white with a skullcap (read as a nun or a child at First Communion). A dinner jacket is
named for itself, not as a groom's, so the outfit is black tie; with a grey bow tie it was read as a
business suit. A decorator spattered all over was read as a surgeon or as blue and white china, and
is known with a few spots and a roller on a long handle. Held back as well: Mrs Claus in a red dress
trimmed with white and a mob cap (read as Santa Claus), a bear costume (read as a reindeer) and a
swimmer in a yellow cap (read as a construction worker in a hard hat). Held back too: a star costume
with its points round the face (read as a banana), a town crier in a red coat and a tricorn with a
bell and a scroll (read as a bellhop, a drum major or a ringmaster), an ice cream seller in pink
stripes and a paper hat (read as a barbershop singer or a candy striper), a snooker player with a
cue (read as a butler or a chimney sweep), a welder with a torch and a leather apron (read as a
blacksmith), a traffic warden (read as a burglar or a chef), a milkman with a crate of bottles (read
as a baker with a cake), a food delivery rider with a big box on the back (read as in an orange
hood) and a florist with a bunch of flowers (read as a gardener). So are an elephant costume with
big ears and a trunk (read as a mouse), a bat costume with purple-grey wings (read as a spider), a
crocodile costume with teeth along its brow (read as a dinosaur) and a koala costume with round
fluffy ears (read by one reader as a mouse). Roles that only a prop or a colour tells apart are held
back too: a Viking in a helmet with a nose guard, with a round shield and an axe (read as a medieval
knight), a plague doctor in a beaked mask and a wide hat (read as a Victorian gentleman), a
suffragette in white with a purple, white and green sash (read as a pageant queen or a bride), a
lifeguard in red and yellow with a rescue float (read as a holidaymaker or an athlete), an old-time
deep-sea diver in a brass helmet (read as a beekeeper or a knight), a skateboarder holding a board
(read as an archer), a reporter with a microphone (read as someone holding a drink) and a scientist
in safety goggles with a flask (read as a masked burglar). Of food, a doughnut costume with a pink
iced ring on the chest (read as a gingerbread person), a broccoli costume (read as a pineapple), and
of animals a crab costume with claws in its hands (read as a red devil), a kangaroo costume with a
joey in its pouch (read as a reindeer) and an octopus costume with arms spreading to the floor (read
as a purple dragon) are held back too, as are a polar bear costume (read as a panda), a beaver
costume with two big front teeth and a flat tail (read by one reader as a raccoon), a wolf costume
with pointed ears and a bushy tail (read by one reader as a grey cat or a raccoon) and a sloth
costume with a dark stripe back from each eye (read as a monkey or a mole). So are a rhino costume
with a pale horn on the brow (read as a badger), a horse costume with a white blaze and a dark mane
(read as a skunk), a flamingo costume with a curved beak and pink wings (read as a pink bunny) and a
hamster costume with white cheeks (read as a puppy), as are a whale costume with a spout on top
(read as a blue dragon), a toucan costume with a big beak reaching past its hood (read as a ninja),
a turtle costume with a yellow belly and the shell's rim at its sides (read as a dinosaur) and a
robin costume with a red breast (read as a bear). Held back too are a cheese costume with round
holes (read as a giraffe), a snail costume with its shell above the head (read by one reader as a
sloth), a jellyfish costume with streamers and an Easter egg costume painted in bands (both read as
pyjamas), a crayon costume (read as a red ninja), a rocket costume with a nose cone and fins (read
as an astronaut) and a traffic light costume (read by one reader as a reggae fan). Of other roles, a
matador in a suit of lights with a red cape (read as a toy soldier), a flight attendant with a
pillbox hat and a suitcase (read as a pilot or a conductor), an ice skater in a short sparkling
dress (read as pyjamas) and a medieval lady in a tall pointed hennin (read as a witch) are held back
as well, and so are a duck costume with a wide orange bill (read as a beekeeper, a ghost or a chef),
a wrapped sweet costume (read as pink pyjamas), a light bulb costume glowing round the head (read as
a dandelion clock), a playing card costume with a red heart (its red corner marks taken for blood),
a pea pod costume (read as a dinosaur) and a lemon costume (read as a pineapple). The photographer
held back above, drawn again with a smaller camera hanging at the chest, is named a tourist by both
readers on two pairs of three, and is kept as the tourist. A Mrs Claus in a red dress with white fur
and a white apron (read as the Queen of Hearts) and a hippie in a tie-dyed top with a headband and a
peace sign (read as dressed in the 1980s) are held back too. So are a Pope in a white cassock and
skullcap (read as a nun, a child at First Communion, an altar server or a bishop), a taco costume
(read as a carnival or a jungle costume), a sushi costume (read as a mummy), a Korean hanbok (read
as a ball gown) and Welsh traditional dress (read as a Pilgrim or a witch). So are a Sikh turban
(read as an afro or a head wrap), a baseball player (read as doing karate or as a cricketer), a
runner with a race number (read as a sports fan), a Greek Evzone (named by both on one pair,
otherwise a cheerleader or a majorette) and a Pearly King (read as a prisoner). So are a pencil
costume (read as a candle, an ice cream cone or candy corn), a Saturn costume with its ring (read as
a golden knight with a sword), a moose costume (read as a reindeer) and Hermes in his winged helmet
and sandals with his staff (read as a Valkyrie or Athena). So are costumes of a clock (read as a
bear), a phone (read as a Christmas jumper), a volcano (read as a flaming Christmas pudding), a
virus (read as a cactus), a lighthouse (read as an elf or a candy cane), a paintbrush (read as a
bobble hat), a toothbrush (read as a sailor), a trophy (read as a reindeer), a bowling pin (read as
a winter parka) and a lollipop (read as a peppermint), and Athena with her helmet, shield and owl
(read as a hoplite), Ra with a falcon's hood and the sun on his head (read as a hula dancer) and a
Valkyrie (read as a Viking). Held back too are costumes of a battery (read as a police officer or an
astronaut) and a rain cloud (read as an astronaut), Peter Rabbit in his blue jacket (read as the
Easter Bunny), Atlas with the world on his head (read as Mother Earth), Lady Justice with her scales
and sword (read as a Greek goddess), Krampus with his horns, chains and birch twigs (read as a
Viking) and Mother Nature in a gown of leaves and flowers (read as a spring flower maiden). So are
Rapunzel with her long golden braid (read as a princess), Odin with his eye patch, spear and ravens
(read as a wizard), Scrooge in his nightcap and gown with a candle (read as someone going to bed),
King Arthur in his crown beside the sword in the stone (read as a king), Jack Frost in icy blue with
snowflakes (read as someone in pyjamas), Cinderella in a pale blue gown with a glass slipper (read
as a bride or Ophelia) and Frankenstein's monster with a flat top and bolts in the neck (read as
someone dressed in black). So are Captain Hook in his red coat with a hook for a hand (read as a
pirate or a musketeer), Little Bo Peep in her bonnet with a crook (read as a shepherdess), the Pied
Piper in his coat of two colours with a pipe and a rat (read as a jester), Humpty Dumpty as an egg
on a brick wall (read as someone in a parka by an igloo), Thor with his hammer and winged helmet
(read as a Viking), Hercules in a lion's skin with a club (read as a caveman), Artemis with her bow
and a crescent moon (read as an archer), and costumes of a tomato (read as a strawberry) and a die
(read as a polar bear or a Dalmatian).

Six held back above were drawn again, each changed where its readers went wrong, and are known now.
A lifeguard in yellow and red holds an orange and white ring and wears a whistle (a red and white
ring was read as a candy cane). A snooker player's cue is pale with a dark butt, and the other hand
holds a red ball (a dark cue was read as a chimney sweep's brush). A baseball player wears grey
trousers, blue sleeves and a batting helmet, with a thin dark bat and a glove with a ball in it (in a cap
with a pale bat, a cricketer). A hanbok's short pale jacket has a white collar band and a long
red ribbon, over a pink skirt from high on the chest (a gold collar over a red gown was read as a
ball gown). An Evzone has a black pompom on each red shoe (without them, a majorette).
A hippie wears a fringed suede waistcoat over the tie-dye, flared jeans and flowers in the hair (in
round orange glasses, a clown). Drawn twice more and still held back: a welder with the mask down
and sparks from the torch (named by one reader every time; the other read the mask as a hood, a
hijab or a sorcerer's), the Pope in a red mozzetta over white (read as a bishop or a priest, with
the staff or without it), a town crier with a handbell and a long scroll (in a black tricorn, a
pirate captain), a Maasai in a red shuka with a bead collar and a staff (read as a shepherd, a monk
or a nativity play's Mary), a florist with a wrapped bouquet and a bucket of flowers (read as a
wedding guest or a gardener), a dirndl (in green and red, a Christmas elf; with a black bodice, a
school uniform) and a milkman with a crate of bottles (read as a waiter with beer steins). Mrs
Claus is known in a red dress to the ankles with a white apron, her grey hair in a bun with a sprig
of holly, and little gold-rimmed glasses (in a long gown trimmed with white fur, a queen or the
Queen of Hearts).

On 22 Dec 2026 more of those held back were drawn again, each beside or holding the one thing only
they have, and are known now. A traffic warden stands by a parking meter with a ticket. A cyclist
has a whole bicycle in front of the legs (with a wheel at either side, it looked like a wheelchair),
and a food delivery rider the same bicycle with a big box on its back, a burger painted on it (with
the box worn on the back, only a cyclist). A swimmer in a white cap and goggles stands in the water.
An ice cream seller has a pink cart as well as a cone. An ice skater has one arm out and one up, on
white skates with their blades showing (in a spotted dress with the arms down, it looked like
pyjamas).

The same day a second lot went in. A runner is breaking the finishing tape with both arms up and one
foot off the ground, a number on their vest (in only a vest and shorts, a referee or a basketball
player). A matador has a red cape on one side and a bull on the other. The full banded skirt of a
chaniya choli is danced in, arms up, a stick in each hand: the readers name it as Indian dance and
festival dress, not as garba. A white Gandhi cap, a kurta and a brown waistcoat go with a small flag
of India, and are read as Independence Day. A medieval lady wears a tall pointed hat with a long
veil and hanging sleeves. Left out after two tries each: a flight attendant (in a pale blue uniform
with a scarf and a wheeled case, known on a woman and a man both times, but on others a traveller, a
shopper, a paramedic or a pharaoh), and a Sikh turban with a kurta (a chef, a clown in a wig, a
martial artist).

The last lot that day: Welsh national dress is a tall black hat over a white frilled cap, a red
shawl and a white apron, and needs the flag of Wales to be known (with a daffodil, it was read as
the Day of the Dead or a Victorian flower seller). A town crier has a scroll in one hand and a bell
in the other. A florist stands behind buckets of flowers with a bouquet. Left out after two tries: a
rabbi (first a musketeer, then, with a menorah, somebody at Hanukkah), a Viking (the dragon on the
ship's prow is read as a horse), a Tudor (a musketeer, then folk dress) and a wartime evacuee (a
traveller with a cat, then, holding a gas mask, the Day of the Dead). Left out after one more try: a
welder, the Pope (known on one pair in three), a Maasai, a dirndl and a milkman.

Later on 22 Dec 2026 six of those left out were drawn again, each with one big thing standing in
front of the legs that only they go with (`before` in `src/library.js`), and are known now. Cabin
crew have a white jet in front (with a drinks trolley, an airline's check-in desk). A Viking has a
whole longship under a red and white striped sail (with shields alone, a medieval knight). A dirndl
goes with an Alpine hat and a great salted pretzel, a welder with sparks flying off a steel girder,
and the Pope stands in the popemobile (with the flag of the Vatican, a bishop). A Maasai shuka, bead
collar and staff go with the flag of Kenya (with a cow, a shepherd). The five still out were tried
up to six ways each: a rabbi (with a Torah scroll and a Star of David, somebody at a rally; with a
menorah, Hanukkah), a Sikh turban and kurta (with the flag, a knight with a shield; with the khanda,
a bonfire), a Tudor (with a rose, the Day of the Dead; with a timbered house, a king or queen), an
evacuee (a traveller with luggage; with a gas mask, a robot) and a milkman (a sailor, a farmer or
blue and white china).

Seven more were drawn that night for the names reels asked for most. A rabbi has a black hat, a
striped prayer shawl and an open Torah scroll on a desk. A barong goes with the flag of the
Philippines. Folk dress, a security guard behind a velvet rope and a pop star in gold sequins at a
microphone need nothing more. Each was named by both readers on at least two of three pairs of
people; what counts as naming it is its `who`, where a country counts for its clothes, as it does
for a sari. The same drawing is not always read the same way twice, so an outfit that only passed
now and then was left out: a dhoti (a Roman, a sari, Diwali), a shalwar kameez (with the flag of
Pakistan, only somebody carrying a flag), Zulu dress (named by one reader nearly every time, a
tribal warrior to the other) and a rescue worker (with a lifeboat, a festival float; with a search
dog, somebody on a horse).

**True first, then named.** What people wear for who they are must be right on everybody who wears
it, so nothing is added to an outfit to make it easier to name unless everybody who wears it would
have it. Where men and boys, or a baby, wear something else, the outfit says so (`men`, `women` and
`baby` in `WEARS`), and one that cannot be both true and named is left out:

- `qipao` is a woman's dress. Women and girls have it in red and gold, with no fan or lantern; men
  and boys have the red tang suit (`tang-suit`), and a baby a red jacket.
- `native-american-dress` is Lakota, one people of the Great Plains, not a mixture of many. The
  woman's hide dress, hanging straight, with its yoke of blue beads and its fringe, is after one of
  about 1880 in the [Buffalo Bill Center of the West](https://centerofthewest.org/2014/03/07/art-cultural-survival/);
  the man's leggings, with strips of blue beads down the outside, after a pair of about 1870 in the
  [Speed Art Museum](https://www.speedmuseum.org/?p=1213), with a hide shirt to match; the two long
  braids after a photograph of Sitting Bull and his family. These were best clothes: in that
  photograph the family are in cloth. Nobody has a feather, which was an honour to be earned, or a
  drum, and a baby has a plain wrap.
- A kurta is left out. It passed only with a red dot on the forehead, which most who wear one do
  not have. Of seven drawn without it, plain ones and ones with a scarf or a waistcoat, both readers
  together knew none: a palace servant, a marching band, a folk dancer.
- A kippah is left out. It is a small round cap worn with ordinary clothes, and drawn so, no reader
  saw it (a sailor, a casual outing); it had passed only with a prayer shawl and a star. The bank's
  own picture of a kippah is shown for the word.
- `folk-dress` on a man or a boy is an embroidered waistcoat, a white shirt, a sash and dark
  trousers. The flower crown and the full skirt are for women and girls; a baby has neither.
- `gele` and `agbada` are one pair, Yoruba clothes for best from Nigeria: the gele, a great folded
  headwrap, with a blouse and a printed wrapper on women and girls, the agbada, a wide robe stitched
  in gold, with a cap on men and boys, whichever of the two is asked for. Without a small flag of
  Nigeria they were a Brazilian baiana and a Colombian fruit seller.
- `galabeya` is worn by men and women in Egypt. A man's is striped, with a turban; a woman's is
  bright and printed, with none; a boy has no turban either. It goes with a small flag of Egypt.
- `xhosa-dress` is ochre cloth banded in black, beads and a headwrap on a woman, and on a man a white
  wrap to the knee, a cloth over the left shoulder, both edged in black, and beads. It goes with a
  small flag of South Africa, which has to be big enough to show its green Y (smaller, Hungary's).
- `catrina` on a man or a boy is her partner, a Catrín in a black suit and top hat. The skull is
  painted inside the edges of the face, so whose face it is still shows.
- `marching-band` is a drummer with music notes on the drum (with a star, Captain America).
- Left out of the same lot, each after two to seven blind looks: a climber (known once in seven
  looks; miners, a ski patrol, an astronaut), a hairdresser (a marching band drummer), Sami gakti
  (a jester riding a reindeer), an Amazon feather headdress (a carnival costume), a dashiki (a
  reggae drummer, a Latin American folk dancer) and Kathakali (a Thai dancer).

## What happens

The events a stage can show (rain falling, a tree growing, a volcano erupting, a rocket lifting
off, a house on fire, a glass breaking, a car crash, a heart beating, people cheering, two sides
fighting, a caterpillar turning into a butterfly, a cow eating, tea poured, the Moon going round, a hat put on, two batteries joined:
`fall`, `rise`, `grow`, `shrink`, `burst`, `launch`, `burn`, `break`, `shake`, `crash`, `glow`,
`spin`, `beat`, `cheer`, `fight`, `change`, `eat`, `pour`, `orbit`, `put` and `join` in `MOVES`,
`src/stage.js`) are moves, not drawings: each is drawn by the
player on whatever thing it happens to, so the library's and the bank's pictures all burn,
break and spin, and the writer names them as it names any move ([scenes.md](scenes.md)).

A thing that shrinks goes away to nothing, unless it is the last on the stage: that one stays, at two pixels to a letter
as what falls is, with its label (`lastLeft`, 23 Dec 2026). Of 2,120 stages written in tests, 7 were left an empty place
for the rest of their line, each by its only thing shrinking: a battery losing a little, meat drying, a throat narrowing.

A blind look at one still cannot tell what is happening, so `npm run library -- moves` draws
each in the uses the bank coverage study found most (`MOVE_LOOKS` in `scripts/library.mjs`: rain,
snow and leaves falling, a kettle steaming, a firework and a volcano bursting, a plane and a
rocket taking off) as a strip of four moments, on numbered pages with no labels, and with
`--look` asks Claude Sonnet on a Claude Code login what is happening in each; one is known when the
answer says one of its words. On 16 Dec 2026 all 20 were known. `--only fall,burst` chooses
which. `--still` draws each as one picture instead, held as it is before Play or for somebody whose
device asks for less motion. On 22 Dec 2026 the nine of `fight`, `change`, `eat`, `pour` and `orbit`
were all known both ways. On 23 Dec 2026 `put` and `join` were looked at too: somebody put into bed,
jump leads and a mooring rope were known both ways every time. A cloth put on a stain was seen to land on
a rug, but taken for a pillow, as the bank's `cleaning-cloth` is checked like one.

## Every day: the day book

Every reel made, by the connector or the website, gets a line in the day book
(`service/daybook.mjs`, kept under `daybook/` in the reels' store): its title cut to a few
words, how many scenes and of what kind, which drawings it used, which things it named that
neither the library nor the picture bank had a picture of, and what the critic made of it.
Never what was said, nor anything the visitor gave.

The day's summary says how many reels were made, which had the right drawings (nothing wished
for, nothing drawn by hand, nothing the critic could not mend), and the drawings to make, most
wanted first. Whoever holds the admin key (`PIXELREEL_BOTTLE_READER`) reads it:

    curl -H "Authorization: Bearer $KEY" https://pixelreel.pro/day            # today, as a page
    curl -H "Authorization: Bearer $KEY" https://pixelreel.pro/day/2026-11-26.json
    curl -H "Authorization: Bearer $KEY" https://pixelreel.pro/day/wanted?days=7
    curl -X POST -H "Authorization: Bearer $KEY" https://pixelreel.pro/day/send   # email it, once

The key is never taken from the address, which is kept in logs. The service emails the summary
to the owner itself each evening after 21:00 UTC once it can send email: that needs
`PIXELREEL_RESEND_KEY` and `PIXELREEL_BOTTLE_MAIL_FROM` (a Resend account with pixelreel.pro as
its sending domain) and `PIXELREEL_BOTTLE_REPLY_TO`, the owner's address. None of these were set on
26 Nov 2026, so until then `/day` is fetched by hand each evening and passed on. The service
sleeps when nobody uses it, so a schedule calling `POST /day/send` is surer than its own clock.

Where the owner has a page of their own (`PIXELREEL_OWNER`), that decides: the summary is part of what they are told once a day by
email, and this one is not sent ([service.md](service.md#the-owners-page)).

## Every week: the sheet

1. `npm run library -- wanted` lists what the reels wished for over the last week.
2. `ANTHROPIC_API_KEY=... npm run library -- week` has Opus draw the most wanted things (eight at
   most) in the library's style. A second Claude is shown each drawing without its name and says
   what it sees; one it does not know is outlined in orange on the sheet. It writes
   `library-week.json` and `library-week.html`. About 4 US cents a drawing.
3. Open the sheet in a browser for the owner, who says yes, or gives the names to leave out or draw again.
4. `npm run library -- add library-week.json --skip violin` writes the drawings said yes to into
   `src/library.js`. Then `npm run skill`, the tests, a pull request, and a deploy: the next reels
   can use them, and Claude is told of them by the guide, which is built from the library.

`--names "a,b"` draws names given by hand instead, such as something drawn well for one of
the project's own reels.
