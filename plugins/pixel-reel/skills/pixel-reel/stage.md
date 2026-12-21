# The stage

A `stage` picture shows something happening, not a sign for it: a place, the people and things in it, and moves between them. For each scene ask what is happening, and show that.

```json
{ "type": "stage", "place": "street",
  "things": [{ "id": "home", "is": "house", "spot": "left", "label": "Your home" }, { "id": "bank", "is": "bank", "spot": "right", "label": "The bank" }],
  "moves": [{ "do": "send", "what": "letter", "from": "bank", "to": "home" }, { "do": "pile", "on": "bank", "count": 5 }] }
```

## place

- `home`: Indoors at home: a wall, a window and a wooden floor.
- `office`: An office: a big window over the town, and a carpet.
- `surgery`: A doctors’ surgery or a hospital: a pale wall with a red cross, and a clean floor.
- `shop`: Inside a shop: shelves of goods along the back.
- `school`: A classroom: a blackboard and a wooden floor.
- `kitchen`: A kitchen: tiles, cupboards and a worktop along the back.
- `bedroom`: A bedroom at night: a window with the moon, and a rug.
- `cafe`: A cafe: a counter, a menu board and a striped awning.
- `park`: A park: trees, a path and a bench along the back.
- `festival`: A festival field: tents, flags and a stage far off, at dusk.
- `station`: A railway station: the platform edge, a clock and a train shelter.
- `outside`: Outdoors by day: sky, sun and green hills.
- `street`: A street by day: houses along the back and a pavement.
- `night`: Outdoors at night: stars, a moon and dark hills.
- `sea`: The seaside: sky, a strip of sand and the sea.
- `plain`: A plain dark blue, for things that have no place.

## things

1 to 6, each `{ "id", "is", "spot" }`: `id` is a short name of its own, for the moves; `spot` is one of `far-left`, `left`, `middle`, `right`, `far-right`, one thing to a spot on the ground, and one more in the air above it with `"up": true` (a cloud, a plane). Optional: `label` (3 words at most, under it), `"size": "big"` (needs the spots either side clear, and not at either end) and `"flip": true` to face the other way.

`is` is `reelie` (the film reel who presents Pixel Reel: only ever Reelie, at the side), a person, a thing from the library below, or any icon from SKILL.md.

People: `woman`, `man`, `girl`, `boy`, `baby`, `older-woman`, `older-man`, `person` (`person` is an outline: anyone at all). A person takes `skin` (`light`, `medium`, `deep`), `hair` (`black`, `brown`, `blonde`, `ginger`, `grey`) and `wears`, which says what they do: `doctor-coat` (a doctor or a scientist), `nurse` (a nurse), `scrubs` (anyone working at a hospital, a dentist or a vet), `hi-vis` (someone working by a road or a railway, a steward), `builder` (a builder or an engineer on a site), `suit` (someone at work in an office, a bank or a council), `chef` (a chef or a cook), `apron` (someone serving in a shop, a cafe or a kitchen), `overalls` (a mechanic, a farmer, a plumber, someone doing a job with their hands), `police` (a police officer), `firefighter` (a firefighter), `postie` (someone delivering the post or parcels), `school-uniform` (a pupil at school), `winter-coat` (someone out in the cold), `sports-kit` (someone playing sport, in red), `cap` (everyday clothes and a cap), `sun-hat` (everyday clothes and a sun hat: summer, a festival, the beach), `spacesuit` (an astronaut), `camouflage` (a soldier), `royal-robe` (a king or a queen), `armour` (a knight, or a soldier long ago), `judge` (a judge), `barrister` (a barrister in court, for the prosecution or the defence), `officer` (a pilot, a ship’s captain or an officer in uniform), `habit` (a monk or a nun), `referee` (a referee), `ball-gown` (someone dressed for a ball or a red carpet), `period-coat` (someone from the 1700s), `clergy` (a vicar or a priest), `ancient-robe` (someone in ancient or Bible times), `racing-suit` (a racing driver), `superhero` (a superhero), `period-dress` (someone from long ago, such as the 1800s, in a long dress), `graduate` (a graduate), `wizard` (a witch or a wizard), `prisoner` (a prisoner), `paramedic` (a paramedic), `toga` (an ancient Roman or Greek), `protective-suit` (someone kept safe from chemicals or germs), `hospital-gown` (a patient in hospital), `wedding-dress` (a bride), `pyjamas` (someone ready for bed), `american-football` (an American football player), `goalkeeper` (a goalkeeper), `away-kit` (someone playing sport for the other team, in blue), `cowboy` (a cowboy or a cowgirl: a rancher, the Wild West, a rodeo), `sailor` (a sailor in the navy), `magician` (a magician doing tricks on a stage), `mayor` (a mayor, or anyone wearing a chain of office), `wetsuit` (a diver, a snorkeller or a surfer in a wetsuit), `sari` (a woman or a girl in a sari), `thobe` (a man in a white thobe and headscarf, as worn in the Gulf), `hijab` (a woman or a girl in a hijab and a long dress), `kimono` (someone in a Japanese kimono), `santa-suit` (Father Christmas, or anyone dressed as him), `monk-robe` (a Buddhist monk or nun, in a saffron robe), `angel` (an angel, with wings and a halo), `lucia` (St Lucia, in a white gown, a red sash and a crown of candles), `pharaoh` (a pharaoh of ancient Egypt), `kilt` (someone in a Scottish kilt and bonnet), `piper` (a piper in a kilt, playing the bagpipes), `roman-soldier` (a Roman soldier), `samurai` (a samurai in armour), `cricketer` (a cricketer, in whites with pads and a bat), `boxer` (a boxer), `napoleonic` (a soldier or a general of Napoleon’s time), `bishop` (a bishop, in a mitre with a crozier), `judo-gi` (someone in a white judo or karate suit with a black belt), `redcoat` (a British soldier of the 1700s, in a red coat), `farmer` (a farmer, in a flat cap, a checked shirt, dungarees and wellies), `ww1-soldier` (a soldier of the First World War), `union-soldier` (a Union soldier of the American Civil War, in blue), `confederate-soldier` (a Confederate soldier of the American Civil War, in grey), `mountie` (a Mountie, of the Royal Canadian Mounted Police), `park-ranger` (a park ranger), `pirate` (a pirate), `elf` (a Christmas elf), `lederhosen` (someone in Bavarian lederhosen and an Alpine hat), `maid` (a maid or a servant in a big house, as in Victorian times), `soviet-soldier` (a Soviet soldier, in a greatcoat and a fur hat with a red star), `explorer` (an explorer, in a pith helmet with binoculars), `fisherman` (someone who fishes at sea, in oilskins with a fish), `guardsman` (a royal guard, in a red tunic and a tall bearskin hat), `beefeater` (a Beefeater, a Yeoman Warder of the Tower of London), `chimney-sweep` (a chimney sweep, with a brush on a pole), `stone-age` (someone from the Stone Age, in an animal skin with a club), `jester` (a court jester), `hoplite` (a soldier of ancient Greece, such as a Spartan), `beekeeper` (a beekeeper, in a veil with a frame of honeycomb), `ballet` (a ballet dancer, in a tutu), `mariachi` (a mariachi musician, in a sombrero with a guitar), `lumberjack` (a lumberjack, in a checked shirt with an axe), `victorian-gent` (a Victorian gentleman, in a top hat with a cane), `pilgrim` (a Pilgrim of the 1600s, in a tall hat and a white collar), `archer` (an archer of the Middle Ages, such as Robin Hood), `aviator` (an early pilot, in a leather flying helmet and goggles), `miner` (a coal miner, in a helmet with a lamp), `artist` (a painter, in a beret with a palette), `detective` (a detective in a deerstalker, such as Sherlock Holmes), `ringmaster` (a circus ringmaster), `lion-dance` (a lion dancer, for Chinese or Lunar New Year), `dragon-dance` (a dragon dancer, holding up a Chinese dragon on a pole), `tang-suit` (someone in a red Chinese jacket for Lunar New Year), `kente` (someone in kente cloth from Ghana), `rice-farmer` (a rice farmer in a paddy field, in a conical hat), `samba` (a samba dancer at a carnival, in a feathered headdress), `ancient-egyptian` (someone from ancient Egypt, in white linen and a broad collar), `waiter` (a waiter or a waitress, carrying a tray), `scout` (a scout or a guide, in a neckerchief and a sash of badges), `witch` (a witch from a story or at Halloween, with a broomstick), `friar` (a monk or a friar of the Middle Ages, in a brown habit), `tennis` (a tennis player, with a racket), `ninja` (a ninja of old Japan, all in black), `clown` (a circus clown, with a red nose), `jockey` (a jockey in racing silks, for a horse race), `conductor` (the conductor of an orchestra, with a baton), `skier` (a skier, with goggles and ski poles), `hiker` (a hiker or a walker, with a rucksack and a walking pole), `fairy` (a fairy from a story, with wings and a wand), `vampire` (a vampire, in a black cape with a high collar), `basketball` (a basketball player, with the ball), `trench-coat` (a private detective or a spy, in a trench coat and a fedora), `ice-hockey` (an ice hockey player, with a stick), `chinese-emperor` (an emperor of China in the Qing dynasty, in a yellow dragon robe), `burglar` (a burglar or a robber, as in a cartoon, with a bag of loot), `thai-dance` (a Thai classical dancer, in a golden crown), `bellhop` (a hotel bellhop or porter, carrying a suitcase), `gondolier` (a gondolier in Venice, with an oar), `janitor` (a school caretaker, a janitor or a cleaner, with a mop and a bucket), `rock-star` (a rock star or a guitarist in a band, with an electric guitar), `violinist` (a violinist or a fiddler, in concert black), `sheriff` (a sheriff or a marshal in the Wild West, with a star badge), `shepherd` (a shepherd, as in a nativity play, with a crook and a lamb), `skeleton` (someone in a skeleton costume, for Halloween), `mummy` (a mummy wrapped in bandages, from a story or as a Halloween costume), `mermaid` (a mermaid or a merman, with a fish’s tail), `weightlifter` (a weightlifter, holding a barbell), `rugby` (a rugby player, in a hooped shirt with the ball), `blacksmith` (a blacksmith at the forge, with a hammer and a red-hot horseshoe), `gardener` (a gardener, in a straw hat with a watering can), `golfer` (a golfer, with a club and a ball), `butcher` (a butcher, in a striped apron with a cleaver and sausages), `robot-costume` (someone dressed as a robot, in a silver costume with an antenna), `pumpkin-costume` (someone in a pumpkin costume, for Halloween), `reindeer-costume` (someone in a reindeer costume, with antlers and a red nose), `bee-costume` (someone in a bee costume, with wings and antennae), `cat-costume` (someone in a black cat costume, with ears and a tail), `dinosaur-costume` (someone in a dinosaur costume, its hood spiked), `snowman-costume` (someone dressed as a snowman, in a top hat and a scarf), `gingerbread-costume` (someone in a gingerbread costume, iced and buttoned with sweets), `christmas-tree-costume` (someone dressed as a Christmas tree, with baubles and a star), `lion-costume` (someone in a lion costume, with a mane round the face), `unicorn-costume` (someone in a unicorn costume, with a horn and a rainbow mane), `shark-costume` (someone in a shark costume, a fin and teeth on its hood), `bunny-costume` (someone in a bunny costume, with long ears), `tiger-costume` (someone in a striped tiger costume), `scarecrow` (someone dressed as a scarecrow, patched, with straw at the cuffs), `dj` (a DJ, in headphones with a record), `gamer` (a gamer, in a headset with a controller), `flamenco` (a flamenco dancer, in a red dress with white spots and frills), `crossing-patrol` (a school crossing patrol, holding up a lollipop sign), `black-tie` (someone in black tie: a groom, or a guest at a dinner or an awards night), `decorator` (a painter and decorator, with a roller and a tin of paint), `christmas-jumper` (someone in a Christmas jumper), `nutcracker` (someone dressed as a nutcracker, a toy soldier), `penguin-costume` (someone in a penguin costume), `panda-costume` (someone in a panda costume), `ladybird-costume` (someone in a ladybird costume, red with black spots), `fencer` (a fencer, in white with a foil and a mask), `musketeer` (a musketeer, in a plumed hat and a tabard with a cross), `morris-dancer` (a Morris dancer, with bells and handkerchiefs), `pudding-costume` (someone in a Christmas pudding costume), `present-costume` (someone dressed as a wrapped present), `candy-cane-costume` (someone in a candy cane costume), `punk` (a punk, with a mohawk and a studded jacket), `dalmatian-costume` (someone in a dalmatian costume, white with black spots), `fox-costume` (someone in a fox costume), `cow-costume` (someone in a cow costume), `sheep-costume` (someone in a sheep costume, as in a nativity play), `frog-costume` (someone in a frog costume), `pig-costume` (someone in a pig costume), `chicken-costume` (someone in a chicken costume), `mouse-costume` (someone in a mouse costume), `butterfly-costume` (someone dressed as a butterfly, with big orange wings), `owl-costume` (someone in an owl costume), `giraffe-costume` (someone in a giraffe costume), `cheerleader` (a cheerleader, with pom-poms), `donkey-costume` (someone in a donkey costume, as in a nativity play), `zebra-costume` (someone in a zebra costume), `ghost-costume` (someone dressed as a ghost, in a white sheet), `spider-costume` (someone in a spider costume), `alien-costume` (someone in an alien costume, green with antennae), `monkey-costume` (someone in a monkey costume). Set skin and hair only from what you were told; left out, each person gets a look of their own, the same in every scene for the same label.

The library, by what things are about:

- **Post and paperwork:** `letter` (in its envelope), `document`, `bill` (to pay), `parcel`, `postbox`, `form`, `passport`
- **Money:** `banknote`, `wallet`, `card` (a bank card), `piggy-bank`, `cashpoint`, `receipt`
- **Energy and the home:** `gas-meter`, `electric-meter`, `boiler`, `radiator`, `socket` (for a plug)
- **At home:** `house`, `flats`, `door`, `sofa`, `kettle`, `tv`, `desk`
- **Computers and phones:** `laptop`, `phone`, `computer`, `router`, `server` (a computer), `printer` (an office printer), `padlock`, `mast` (a phone mast)
- **Health:** `pills`, `ambulance`, `hospital`, `bed` (to sleep in)
- **Out and about:** `bank` (for money), `shop`, `school`, `town-hall`, `van`, `car`, `bus`
- **Time:** `clock`, `calendar`
- **Music and festivals:** `guitar`, `drums`, `keyboard` (a piano's), `microphone`, `speaker` (a loudspeaker), `headphones`, `tent`, `festival-stage`, `wristband`, `bunting`, `ticket`
- **Food and drink:** `plate` (of food), `mug`, `pizza`, `burger`, `cake`, `ice-cream`
- **In the kitchen:** `fridge`, `cooker`, `washing-machine`
- **Work and tools:** `briefcase`, `toolbox`, `spanner`, `ladder`
- **Travel:** `suitcase`, `bike`, `train`, `taxi`, `plane`
- **Sport and play:** `football`, `games-controller`, `goal` (a football goal)
- **Nature and the garden:** `tree`, `flowers`, `plant-pot`, `umbrella`
- **School:** `backpack`, `books`
- **Celebrations:** `balloons`

A thing with a note is only that: a computer keyboard, the letter A or a ship's mast is not in the library. If nothing there is the thing, draw your own: `rows` (and `colours`) instead of `is`, as a sprite's, at most 24 across and 24 down, outlined in `k`.

A drawing of your own that more than one scene needs, or that a move sends, is drawn once: put it in the reel's `"drawings"`, beside `"scenes"`, as `{ "bee": { "rows": [...], "colours": { ... } } }` (a name in small letters, numbers and dashes; at most 30 across and 26 down), then name it in `is` or `what`.

## moves

1 to 6, in the order they happen, each `{ "do", ... }`:

- `arrive` (`who`): a thing drops in: it is not there until now.
- `send` (`what`, `from`, `to`): something small flies from one thing to another: a letter, money, a message (again: true sends it again and again).
- `flow` (`from`, `to`): a steady stream of dots from one thing to another: power, data or money moving all the time.
- `wave` (`from`, `to`): a sound wave from one thing to another: a voice, a call.
- `block` (`from`, `to`): a red barrier rises between two things: nothing passes, and anything sent between them bounces back.
- `pile` (`on`, `count`): coins pile up beside a thing, as many as count (1 to 10): what it costs, small or tall.
- `meter` (`on`): a bar over a thing fills to `to` (0 to 1): waiting, progress, how full.
- `count` (`on`, `to`): a number over a thing counts up to `to`, with `before` (such as £) and `after` (such as " days").
- `mark` (`on`, `with`): a badge pops up on a thing: tick, cross, question, warning, lock, clock, heart or star.
- `pulse` (`on`): rings spread out from a thing: it is ringing, working, switched on.
- `say` (`who`, `text`): a speech bubble over a thing, four words at most.
- `walk` (`who`, `to`): a thing walks to a free spot (or one whose thing has left).
- `leave` (`who`): a thing fades away.
- `fall` (`what`): many of `what` fall from the sky, or from `on` (a cloud, a tree), until the scene ends: rain, snow or confetti (what: rain, snow, confetti), leaves (leaf), money (banknote).
- `rise` (`on`): puffs of steam or smoke rise from a thing until the scene ends: a kettle boils, a chimney smokes, water evaporates; with `what`, that rises instead (bubble, music note).
- `grow` (`who`): a thing grows up from nothing to its full size: a plant, a tree, a new building (it is not there until now).
- `shrink` (`who`): a thing shrinks away to nothing: ice melting, a candle burning down, savings running out.
- `burst` (`on`): a thing bursts with a flash and a bang: a firework, a volcano erupting, an explosion; with `what`, it throws that out (water drops for a splash); again: true for one burst after another.
- `launch` (`who`): a thing lifts off and flies up out of the picture: a rocket on its fire and smoke, a plane taking off.
- `burn` (`on`): flames catch on a thing and burn until the scene ends: a house on fire, paper catching light, a campfire.
- `break` (`who`): a thing cracks and falls to pieces: a glass smashing, a window breaking, a screen cracking.
- `shake` (`who`): a thing shakes hard: an earthquake, a sneeze, a cough, a phone buzzing; again: true shakes it again and again.
- `crash` (`who`, `to`): a thing rushes into another with a bang, and both shake: a car crash, a collision, a tackle.
- `glow` (`on`): a thing lights up and shines until the scene ends: a bulb coming on, a lamp, a bright idea.
- `spin` (`who`): a thing turns round and round until the scene ends: a wheel, a gear, a fan, the Earth.
- `beat` (`who`): a thing throbs, bigger and smaller, until the scene ends: a heart beating.
- `cheer` (): a thing jumps for joy, with stars over it, until the scene ends: someone winning, a crowd cheering (leave out who and every person on the stage cheers).

`who`, `on` and `from` are a thing's `id`; `to` is a thing's `id` (a spot for `walk`, a number for `count`, 0 to 1 for `meter`); `what` is a thing from the library, an icon or one of the reel's `drawings` (or, for `fall`, `rain`, `snow`, `confetti`, drawn as the weather); `with` is `tick`, `cross`, `question`, `warning`, `lock`, `clock`, `heart`, `star`.

The moves come one after another. To land one on the words, give it `at`: the seconds into the scene when it happens.
