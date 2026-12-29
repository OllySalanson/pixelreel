// Lines put right in reels kept ready (saved.mjs), each by the exact words it is said in place of. What is kept in the store is
// never changed, as every reel handed out so far plays from it, in its own voice and words: a reel handed out from now on is said
// as it is here, read once by each voice as anybody first asks for it in that voice, and that reading kept (Saved.hand). Its scene's
// `title` and `caption` change with it where they are wrong too.
// One put right a second time keeps what it said in between, in `since`: a reel handed out in those days is said so still, and has the drawing of the
// line as it is now only by it (answers.mjs), or that one scene goes back to the picture it was first made with (25 Dec 2026).
// A line with a caption or a title and no `say` has only the words over or under its picture put right, which nobody has to read: those are right in every reel.
// Each fact was looked up before it was changed. A reel made again (npm run ready -- make) is in its writer's new words, so its
// lines here do nothing then, and may go.
import { createHash } from 'node:crypto';
import { leftBehind, withLine } from '../src/line.js';

export const MENDS = [
  // how does wi-fi get through walls: its first line said the question again
  { was: 'Wi-Fi passes through walls because radio waves go through many materials. They arrive weaker, especially through thick or solid walls.',
    say: 'Wi-Fi is radio waves, and most walls stop only part of them. A wall soaks up some and bounces some back, and the rest comes out the other side, weaker.' },

  // why do kettles go quiet before they boil: its first line never said that the collapsing is the noise
  { was: 'Kettles go quiet just before boiling because bubbles stop collapsing as they rise. They survive and reach the top.',
    say: 'The noise is bubbles collapsing in cooler water. Just before a kettle boils, the water is hot all through, so they reach the top instead, and it goes quiet.' },

  // how do you open a stuck jar: levered, the glass can chip into what is in it
  { was: 'Still tight? Warm the lid with warm water, then lift one edge gently with a spoon. Air hisses in and pressure equalises.',
    say: 'Still tight? Warm the lid with warm water, then lift one edge gently with a spoon until air hisses in. If the glass chips, throw it all away.' },

  // why do wheels spin backwards in films: under a flickering light a real one can seem to, with no camera there
  { was: 'Watch the real wheel and it turns forwards all along. Next time one looks backwards, remember the camera only showed you snapshots.',
    say: 'The real wheel turns forwards all along. In a film, the camera only showed you snapshots of it. A flickering light can fool your eyes the same way.' },

  // why don't microwaves heat the plate: usually, as the next scene tells of plates that heat up by themselves
  { was: 'So if the plate feels warm afterwards, that heat has travelled across from the food. It did not come from the microwaves themselves.',
    say: 'So if the plate feels warm afterwards, that heat has usually travelled across from the food. It didn\'t come straight from the microwaves.' },

  // why do kettles go quiet before they boil: bubbles that burst at the top make a softer sound than those that shut under it, never a second loud one
  { was: 'At a rolling boil, big bubbles burst at the surface and steam escapes. So it gets noisy again, just not in the same way.',
    say: 'At a rolling boil, big bubbles burst at the surface and steam escapes. You can still hear that, but it\'s a much softer sound.' },

  // what actually is a hiccup
  { was: 'Fizzy drinks, laughing, or a sudden chill can set it off too. Usually the irritation fades, so the hiccups stop by themselves.',
    caption: 'Fizz, laughter or a chill can set it off.' },

  // how do you open a stuck jar: no air leaves a shut jar; what is left in it pushes less, and the air outside does the rest
  { was: 'As food cools, air inside shrinks, leaving lower pressure than outside. That outside air presses the lid down tight.',
    caption: 'As the food cools, outside air presses the lid tight.' },

  // how do touchscreens feel your finger: glass lets no charge through, and a finger is felt by its pull on the charge beneath
  { was: 'Your body carries electricity easily, unlike dry air, so it offers charge an easier way out. It inches closer.',
    say: 'Your body carries electricity easily, unlike dry air. So as your finger comes close, the charge under the glass feels its pull.',
    title: 'Getting close', caption: 'The charge feels your finger coming.' },
  { was: 'On touching, a little charge flows into your finger, like a crowd edging through one open door. That spot dips slightly.',
    say: 'Touch the glass, and your finger pulls hardest, straight through it, like a magnet through paper. The charge at that spot dips slightly.',
    title: 'A tiny pull', caption: 'Your finger pulls on the charge through the glass.' },
  { was: "That's why thick gloves fail, blocking your charge from the glass. A special stylus lets a little through instead.",
    say: "Thick gloves don't work, because they hold your finger too far away to pull on the charge. A special stylus pulls just as a finger does.",
    title: 'Gloves in the way', caption: 'Thick gloves hold your finger too far away.' },
  { was: 'So every tap borrows a tiny charge through you at one spot. The screen simply reports where it went.',
    say: 'So every tap pulls on a tiny charge at one spot. The screen simply reports where that was.',
    caption: 'Every tap pulls on a tiny charge at one spot.' },

  // how does a QR code still work when torn: it holds no copies, but numbers worked out from the message, from which lost ones are worked out again; and a third is what the toughest can lose, not what they carry over
  { was: 'A torn QR code can still work because it hides spare copies inside. So a scanner can rebuild the bits that are missing.',
    say: 'A torn QR code can still work because it hides spare clues inside. So a scanner can rebuild the bits that are missing.',
    caption: 'Spare clues let a scanner rebuild the missing bits.' },
  { was: 'The information isn\'t stored in just one place in that square. It\'s spread out, with safety copies tucked among the black and white blocks.',
    say: 'The information isn\'t stored in just one place in that square. It\'s spread out, with spare clues tucked among the black and white blocks.',
    title: 'Clues everywhere' },
  { was: 'The spare copies let it work out the gaps, like guessing a word you half-heard across a noisy room. It fills in the missing bits.',
    say: 'The spare clues let it work out the gaps, like guessing a word you half-heard across a noisy room. It fills in the missing bits.' },
  { was: 'Some QR codes carry more spares than others, up to about a third extra. Those tougher ones survive a bigger tear, but look more crowded.',
    say: 'Some QR codes carry more spares than others. The toughest can lose nearly a third of their pattern and still work, but they look more crowded.' },
  { was: 'But a tear can still beat it if too much data is gone. Rip off a corner block or half the square, and there\'s nothing left to rebuild from.',
    since: 'But a tear can still beat the spares if too much is gone. Rip off half the square and a big corner goes too, leaving too little to rebuild from.',
    say: 'But the spares can\'t help if too much is gone. Rip off just one big corner, and many scanners can\'t even find their bearings.' },

  // what does a candle flame actually burn: its soot glows yellow, and a breath carries the vapour off
  { was: 'The yellow glow mostly comes from tiny soot heated white-hot in the flame. Cover it, and that vapour escapes as smoke.',
    say: 'The yellow glow mostly comes from tiny specks of soot, so hot that they shine. Snuff out the flame, and the last vapour drifts off as smoke.' },
  { was: 'Blowing it out cuts off the vapour, so the flame dies and the wick smoulders. Relight it, and melted wax starts the flow again.',
    say: 'Blowing sweeps the hot vapour away, so the flame dies and the wick smoulders. Relight it, and the heat gets the wax flowing again.',
    caption: 'Blowing sweeps the vapour away, so the flame dies.' },

  // why do bananas ripen everything near them: most of the gas comes as they start to ripen, and an avocado gets softer, not sweeter
  { was: 'Bananas give off ethylene, a gas that tells nearby fruit to ripen. Riper bananas make even more of it.',
    say: 'Bananas give off ethylene, a gas that tells nearby fruit to ripen. They make much more once they start ripening themselves.' },
  { was: 'Apples, avocados and tomatoes listen out for that same gas. When it reaches them, they start softening and sweetening too.',
    say: 'Apples, avocados and tomatoes listen out for that same gas. When it reaches them, they start softening and ripening too.', caption: 'Nearby fruit picks up the gas and responds.' },

  // why do flamingos stand on one leg: nothing locks; the bird's weight, above its bent knee, holds the leg as it is
  { was: "It looks unsteady, but a flamingo's knee joints lock quite neatly. So standing on one straight leg is surprisingly stable.",
    say: "It looks unsteady, but the flamingo's own weight settles its hip and knee in place. So standing on one leg takes hardly any effort.",
    caption: 'Its own weight holds that one leg steady.' },

  // how does a video call cross the ocean: it is the phone that cuts it up, not the camera; a wire takes it from home on, not from the phone; and out at sea a cable is only as wide as a garden hose
  { was: 'Your camera and mic cut your voice and face into packets. Each carries a tiny piece of sound and picture.',
    say: 'Your camera and mic catch your face and voice, and your phone cuts them into packets. Each carries a tiny piece of sound or picture.' },
  { was: 'The packets run by wire to a hub, then into a thick cable on the ocean floor. Inside are hair-thin glass fibres.',
    say: 'From your home the packets run by wire to a hub, then into a cable on the ocean floor, only as wide as a garden hose. Inside are hair-thin glass fibres.' },

  // how do they get the caffeine out of coffee: beans in water already full of flavour lose only caffeine; the gas is squeezed until it flows; and roasting drives off the washing liquid, not the caffeine
  { was: 'Swiss Water passes it through charcoal trapping caffeine, letting flavour through. Beans soak the flavour back up.',
    since: 'The Swiss Water way runs that water through charcoal, which traps the caffeine but lets the flavour stay. Fresh beans soaked in it lose little but their caffeine.',
    say: 'The Swiss Water way runs that water through charcoal, which traps the caffeine but lets the flavour stay. Fresh beans soaked in that water lose little but their caffeine.', caption: 'Charcoal traps the caffeine and lets the flavour stay.' },
  { was: 'With carbon dioxide, liquid gas under pressure draws caffeine out instead. Releasing pressure sends the gas, and caffeine, away.',
    say: 'Another way squeezes carbon dioxide gas until it flows like a liquid, and pulls the caffeine out. Let the pressure go, and the gas lets go of the caffeine.',
    caption: 'Squeezed gas pulls the caffeine out.' },
  { was: 'Some makers wash beans repeatedly with a solvent that grabs caffeine, then steam them clean again. Roasting removes any last traces.',
    say: 'Some makers wash the beans again and again with a liquid that grabs caffeine, then steam them clean. Roasting drives off nearly all that is left of that liquid.',
    caption: 'Washing grabs the caffeine, and steam cleans the beans.' },

  // why is a banknote worth anything: a note is plastic, and costs 7 to 8 pence to make; nobody swaps notes for gold now; tax is paid in the money, not in notes; and a central bank prints the notes people ask for, but watches how much money there is
  { was: 'A banknote works because everyone expects others to accept it. Governments back that trust, though the paper is nearly worthless.',
    since: 'A banknote works because everyone expects others to accept it. Governments back that trust, though the note itself costs only pennies to make.',
    say: 'A banknote works because everyone trusts that others will accept it. It is the job of a country\'s central bank to look after that trust.', caption: 'Everyone trusts that others will take it.' },
  { was: 'Today, most notes cannot be swapped for gold. Governments declare them legal tender, and you must pay taxes with them.',
    say: 'Today, notes cannot be swapped for gold. But the government says they are money, and your taxes must be paid in that same money.',
    caption: 'Taxes must be paid in the same money.' },
  { was: 'Taxes mean everyone needs notes, rather like bus tokens needed for a ride. So people keep earning and spending them.',
    say: 'Taxes mean everyone needs this money, rather like bus tokens needed for a ride. So people keep earning and spending it.',
    caption: 'Needing the money keeps it moving.' },
  { was: 'A central bank limits how many notes are printed. Print too many, and people lose faith while prices rise.',
    say: 'A central bank keeps watch on how much money there is. Make far too much of it, and people lose faith while prices rise.',
    caption: 'Too much money can push prices up.' },

  // why don't spiders stick to their own webs: the sticky spiral goes round the dry spokes, and glue does touch a leg, but slides off
  { was: 'Spiders don\'t stick because they mostly walk on the dry frame threads, not the sticky catching spiral in the middle.',
    since: 'Spiders don\'t stick because they mostly walk on the dry spokes of the web, not the sticky spiral wound round them.',
    say: 'Spiders don\'t stick because they mostly walk on the dry spokes of the web, and their hairy legs barely catch on the sticky spiral.', title: 'Dry threads' },
  { was: 'Even crossing the sticky spiral, it steps between the glue droplets. Its raised, hairy legs touch as little as possible, so it slips free.',
    since: 'If it must cross the sticky spiral, its hairy legs touch as little as possible. Any glue they meet slides to the hair tips and slips off.',
    say: 'When it builds, though, it must touch the sticky spiral. Its hairy legs touch as little as they can, and any glue slides to the hair tips and drips off.', title: 'Glue slides off', caption: 'On the sticky spiral, its hairy legs barely touch the glue.' },

  // why do plane windows have a tiny hole: the air goes through the middle pane, not to it, and that is what leaves the push to the outer one
  { was: 'Planes have a tiny hole to let cabin pressure reach the middle window pane. It stops pressure building up there.',
    say: 'The tiny hole lets cabin air through the middle pane, so only the outer pane takes the push. The middle one rests, as a spare.',
    caption: 'The tiny hole lets the middle pane rest.' },
  { was: 'Tiny hole sits in that middle pane. Air slips through it, so pressure on both sides stays almost the same.',
    say: 'The tiny hole sits in that middle pane. Air slips through it, so pressure on both sides stays almost the same.' },

  // why does cling film cling: it holds another layer, or a bowl; the two sides of one sheet do not hold each other through it
  { was: 'When you pull it, the film stretches very thin. Its two smooth sides then sit close enough to hold each other.',
    since: 'When you pull it, the film stretches very thin. Two smooth layers of it can then sit close enough to hold each other.',
    say: 'The film is made very thin, smooth and bendy. So two layers of it can sit close enough to hold each other.' },

  // how does a heavy ship float: no water lies on top of a ship to press it down; it is the water round and under it that holds it up, not the water that has gone
  { was: 'A ship floats because the water it pushes aside weighs as much as it does. That water lifts it.',
    say: 'A ship floats because it pushes aside as much water as it weighs. The water around it pushes back, and holds it up.',
    caption: 'The water pushes back, and holds the ship up.' },
  { was: 'Water underneath presses up harder than water on top presses down, because it is squeezed by all above it. So upward push wins.',
    since: 'The deeper the water, the harder it presses. Under the ship it presses up hard enough to hold its whole weight.',
    say: 'Water presses harder the further down you go. Under the ship it presses up hard enough to hold its whole weight.', caption: 'Further down, water presses harder, and holds the ship up.' },

  // how does non-stick stick to the pan: the pits are in the metal and stay there; it is the coats that melt into one, and hold on in the pits
  { was: 'More coats are sprayed on and heated until they melt together. Primer, pits and top layers become one skin.',
    say: 'More coats are sprayed on and heated until they melt together. Primer and top layers become one skin, locked into the pits.' },

  // why do old books smell so good: most paper made now for books has had its lignin taken out; it is the paper of old books that was full of it
  { was: 'Most paper starts as wood pulp, full of lignin. In new paper, that lignin stays locked tight inside.',
    since: 'Much of the paper in old books was made from wood pulp, full of lignin. In new paper, that lignin stays locked tight inside.',
    say: 'Much of the paper in old books was made from wood pulp, full of lignin. A lot of today\'s book paper has had most of that taken out.',
    caption: 'Old paper is often full of lignin, from wood.' },

  // how do you keep cut flowers alive longer: most cut stems drink lukewarm water best, as growers and flower schools say; it is the room that should be cool
  { was: 'Cut the stems under water, strip off any leaves that would sit below the water line, and put them straight into clean, cold water.',
    say: 'Cut the stems under water, strip off any leaves that would sit below the water line, and put them straight into clean water.' },
  { was: 'So wash the vase well first, fill it with fresh cold water, and add flower food if you have some.',
    say: 'So wash the vase well first, fill it with fresh, lukewarm water, and add flower food if you have some.' },

  // how does a whole song fit in a phone: it is a run of loudnesses that is written down, tens of thousands a second, and not a list for each note

  // why does mint taste cold: a slip of the pen; a bell the wind cannot press; and foam that is not cold
  { was: 'Mint tastes cold because menthol ticks the cold sensors in your mouth. Your brain then reads that signal as cold.',
    say: 'Mint tastes cold because menthol tricks the cold sensors in your mouth. Your brain then reads that signal as cold.' },
  { was: "It's like a doorbell pressed by a visitor, not by wind. The bell still rings, and you go to answer.",
    say: "It's like a cat leaning on your doorbell. There's no visitor, but the bell still rings, and you go to answer.",
    caption: 'The bell rings, though no visitor came.' },
  { was: "That's why mint feels even colder with ice, or in toothpaste foam. Cold and menthol both push those same sensors harder.",
    say: "That's why cold water feels icy after a mint. The cold and the menthol push those same sensors together." },

  // how does a toilet flush with no power: the flap drops as the tank empties, and waits for no air; and most British ones have no siphon for air to break
  { was: 'Air rushes in, breaks the siphon, and the flow stops. Then the flap drops shut, ready for the next flush.',
    since: 'Air rushes in, breaks the siphon, and the flow stops. By now the flap has dropped shut, ready for the next flush.',
    say: 'When the tank is empty, the flow stops. By now the flap has dropped shut, ready for the next flush.',
    caption: 'The tank is empty, and the flow stops.' },

  // how does a fridge keep cold: past the tiny hole it is a cold spray, most of which dries into gas in the coils after that
  { was: 'Through a tiny hole, the liquid spreads into cold gas. Evaporating, it soaks up heat, like water drying off skin.',
    say: 'Through a tiny hole, the liquid sprays out and turns very cold. Then it soaks up heat and dries into gas, like water drying off skin.',
    caption: 'The liquid sprays through a tiny hole and turns cold.' },

  // how does a plane stay up: a hand out of a car window goes up because it turns the wind down, not because of fast air over it, and it is no thing to tell a child to do
  { was: "That hurry matters, because fast-moving air presses less than slow air below it. It's like your hand out of a car window tilting up in the wind.",
    say: 'That hurry matters, because fast air on top presses less than the slower air below. The tilt pushes air downwards too, and lifts like a kite.' },

  // why do cut apples go brown: an apple's skin is no sealed coat, as it breathes a little through it; it stays pale as its cells are shut, and the skin lets little air in
  { was: 'Inside the whole apple, the skin acts like a sealed coat. It keeps the air out, so the flesh stays pale and crisp.',
    since: 'Inside a whole apple, every tiny cell is shut, and the skin keeps most of the air out. So the flesh stays pale and crisp.',
    say: 'Inside a whole apple, every tiny cell is shut, and the things that make brown are kept apart. So the flesh stays pale and crisp.', caption: 'Shut cells keep the makings of brown apart.' },

  // why do onions make you cry: the knife lets the juices mix, and the enzymes then turn them into the gas
  { was: 'Once broken, enzymes mix the juices and make a strong gas. It drifts up into the air.',
    say: 'Once broken, the juices mix, and enzymes turn them into a strong gas. It drifts up into the air.' },

  // why don't satellites fall down: calls across an ocean go by cables on its bed, nearly all of them; it is ships and far-off places that need a satellite
  { was: "That's how weather cameras watch the same clouds, and phones talk across oceans. They're falling forever, and missing forever.",
    say: "That's how weather cameras watch the same clouds, and ships far out at sea can phone home. They are always falling, and always missing." },

  // why is the sea salty: the crust in a pan is salt only where the water was salty; most salt that leaves the sea does so in beds left where shallow seas dried up, and shells are built of other minerals; and rain does not taste sweet
  { was: "Warmth lifts clean water from the surface as vapour, leaving dissolved salt behind. It's like white crust left in a pan when boiled water vanishes.",
    say: "Warmth lifts clean water from the surface as vapour, leaving dissolved salt behind. It's like the white crust left in a pan when salty water boils away." },
  { was: 'Some salt does leave, settling into seabed mud and the shells of sea creatures. Sea spray also carries tiny amounts onto the land.',
    say: 'Some salt does leave, in thick beds where shallow seas dry up. Shells use up other minerals, and sea spray carries tiny amounts onto the land.',
    caption: 'Some salt dries into beds, and some blows ashore.' },
  { was: 'That evaporated water falls back as fresh rain, ready to dissolve more rock. So the sea stays salty, and the rain stays sweet.',
    say: 'That evaporated water falls back as fresh rain, ready to dissolve more rock. So the sea stays salty, and the rain stays fresh.' },

  // how does your phone know which way is up: it is the phone that feels the pull, not gravity that feels the phone
  { was: 'Hold it upright and gravity pulls along the screen, toward its bottom edge. Lay it flat and the pull points through the screen.',
    caption: 'Upright or flat, the phone feels a different pull.' },

  // why do your feet get pins and needles: feeling comes back over a minute or so, some of the nerve sooner than the rest
  { was: 'When you move and the pressure lifts, the nerve starts again all at once. Recovering nerves misfire, and your brain reads that as pricking.',
    say: 'When you move and the pressure lifts, the nerve wakes up again, bit by bit. Recovering nerves misfire, and your brain reads that as pricking.' },

  // why do eggs go hard when you boil them: it is the joined-up proteins that look white, not the water between them; and a yolk boiled in its shell hardly dries
  { was: "That's why the clear white turns white and firm. Trapped water can't flow, so the whole thing slices like solid jelly.",
    caption: 'Proteins joined up make the white firm and white.' },
  { was: 'The yolk firms the same way, because it holds proteins too, mixed with fat. Cooked longer, it crumbles as it dries out.',
    say: 'The yolk firms the same way, because it holds proteins too, mixed with fat. Cooked longer, it sets so firm that it crumbles.' },

  // why does ice cream give you brain freeze: it is the vessels in the mouth and throat that tighten and spring open, as most who study it hold; the brain is not cold
  { was: 'Brain freeze starts when sudden cold hits the back of your throat. Your brain then narrows its blood vessels to protect itself.',
    since: 'Brain freeze starts when sudden cold hits the back of your mouth. Scientists think blood vessels there squeeze tight, then spring wide open.',
    say: 'Brain freeze starts when something cold hits the roof of your mouth or the back of your throat. Scientists think blood vessels there squeeze tight, then spring open again.' },
  { was: 'So your brain thinks it may be freezing. It squeezes the blood vessels, like turning a tap down, to keep warm blood safely in.',
    say: "The cold makes small blood vessels there squeeze tight, like turning a tap down, to keep your body's warmth in.",
    caption: 'Small blood vessels squeeze tight to keep warmth in.' },

  // why don't microwaves heat the plate: alone at the top of its page, over the name of an office whose own page says a plate can get hot from the food, "your plate stays cool" could burn somebody
  { was: 'Your plate stays cool because microwaves pass straight through it. They heat the water in your food instead of the dish itself.',
    since: 'Microwaves pass straight through most plates. They heat the water in your food, and the plate only gets warm from the food.',
    say: 'Microwaves pass straight through most plates. They heat the water in your food, but hot food can still make the plate hot.', title: 'Hot food', caption: 'Microwaves pass through most plates.' },
  // why don't microwaves heat the plate: it is not rubbing, but turning water molecules knocking into their neighbours and shaking them; and the mug's own heat never was why the food is ready first
  { was: 'Each water molecule has two ends, positive and negative. The waves flip them back and forth, so billions spin and rub until hot.',
    say: 'Each water molecule has two ends, positive and negative. The waves flip them back and forth, so billions twist and knock into each other until hot.',
    title: 'Twisting molecules', caption: 'Twisting molecules knock together and heat up.' },
  { was: 'And that tells you something useful. A hot mug may just have borrowed heat from its drink, which is why the food is ready before the plate.',
    say: 'So here\'s a useful test. A mug no hotter than its drink was warmed by the drink. One that\'s much hotter soaked up the microwaves itself, so use another.',
    since: 'And that tells you something useful. A hot mug may just have borrowed heat from its drink. The drink heats first, and the mug follows.' },

  // why does chilli feel hot: it builds up as the fruit grows and is at its most about when it is full size, then stays or falls as it ripens
  { was: 'Most capsaicin sits in the pale ribs holding the seeds, not in the pepper\'s flesh. Ripe chillies make more of it.',
    say: 'Most capsaicin sits in the pale ribs holding the seeds, not in the pepper\'s flesh. It builds up as the chilli grows.' },

  // why do zebras have stripes: the coats were put on real horses, not on make-believe ones; that a running herd blurs is a guess with little behind it, and the flies decide where the stripes are boldest, not where zebras do well
  { was: 'Scientists tested fake animals covered in cloth. Striped ones got far fewer flies than plain dark ones did.',
    say: 'Scientists dressed horses in coats. Far fewer flies landed on the striped coats than on the plain dark ones.',
    title: 'The coat test', caption: 'Striped coats got far fewer flies.' },
  { was: 'When a herd runs, all those stripes blur together. It can be harder for a hunter to pick out one zebra.',
    say: 'When a herd runs, all those stripes may blur together. That might make it harder for a hunter to pick out one zebra.',
    caption: 'Moving stripes may blur together in a herd.' },
  { was: 'That\'s why zebras thrive where biting flies are worst. Their coats aren\'t decoration. They\'re quiet, daily protection.',
    since: 'That may be why stripes are boldest where biting flies are worst. Their coats aren\'t decoration. They\'re quiet, daily protection.',
    say: 'Stripes are also boldest where biting flies are worst, which fits. A zebra\'s coat may be more than decoration: quiet, daily protection.' },

  // what if you fell into a black hole: until the edge you could still call out, and into a very big hole you would cross it in one piece; it is after it that nothing comes back
  { was: 'You\'d be stretched and squashed apart by gravity before you could ever escape or tell anyone.',
    say: 'You\'d be stretched long and thin by gravity, and once past its edge you could never get out or tell anyone.' },

  // why does the tower of Pisa lean: it began to lean only as the third floor went on, and the work stood still for wars, nearly a hundred years the first time
  { was: 'Soon the south side began sinking into soft clay and sand. It\'s like a heavy wardrobe sinking slowly into a soggy lawn.',
    say: 'As it grew, the south side began sinking into soft clay and sand. It\'s like a heavy wardrobe sinking slowly into a soggy lawn.' },
  { was: 'Builders kept going for nearly two hundred years, trying to correct the tilt. That extra weight sadly made the soft ground settle more.',
    say: 'Building stopped for wars and started again, for nearly two hundred years. Builders tried to correct the tilt, but each new floor made the soft ground settle more.' },

  // how does a phone know it's your face: only some phones map it in depth, others use the plain camera; and it is a face's look that changes from day to day
  { was: 'Your phone maps your face in depth, then checks it against the face you saved when you set it up.',
    say: 'Some phones map your face in depth, then check it against the face you saved when you set them up.',
    caption: 'Some phones map your face in depth.' },
  { was: 'At setup, it spreads thousands of tiny infrared dots over your face. Together, they show your nose, eyes and chin in depth.',
    say: 'At setup, the phone spreads thousands of tiny infrared dots over your face. Together, they show your nose, eyes and chin in depth.' },
  { was: 'Your face moves a little every day, so the match need not be perfect. Glasses, a beard or a slight turn can still pass.',
    say: 'Your face changes a little every day, so the match need not be perfect. Glasses, a beard or a slight turn can still pass.' },

  // why do wheels spin backwards in films: the answer said it was only on film before it said what is true, that they turn forwards; and in time with the camera they look still
  { was: 'They only look backwards on film. This happens because the camera quietly misses most of the real spin.',
    say: 'They are really turning forwards. They look backwards because the camera quietly misses most of the spin.',
    caption: 'The camera misses most of the spin.' },
  { was: 'A little faster looks forwards, and exactly in time it can look still. Helicopter rotors do the same trick on film.',
    caption: 'At some speeds it looks still.' },

  // why do boomerangs come back: thrown upright, its arms push sideways, to their curved side, and that turns it round; and the ones made for hunting were never meant to come back
  { was: 'Each arm is shaped like a small aeroplane wing, curved on top and flatter underneath. Air rushing over it pushes that arm upwards.',
    say: 'Each arm is shaped like a small aeroplane wing, curved on top and flatter underneath. Air rushing over it pushes that arm towards its curved side.' },
  { was: 'So the unequal lift tilts the boomerang\'s spinning plane a little. That tilt aims the lift sideways, curving the path right round.',
    say: 'So the unequal lift keeps turning the boomerang to face a little further round. Its pull always points in towards the middle, curving the path right round.',
    caption: 'The pull points inwards, so it goes round.' },
  { was: 'Throw it upright, spinning fast, and it circles back to your feet. Throw it badly, and it just drops, which is why some boomerangs never return.',
    since: 'Throw it upright, spinning fast, and it circles back to your feet. Throw it badly, and it just drops. And some boomerangs are made to fly straight on.',
    say: 'Throw it almost upright, spinning fast, and it circles back towards you. Throw it flat, and it can shoot up and crash down. And some boomerangs are made to fly straight on.' },

  // how do pigeons find their way home: good memory for places is part of it
  { was: 'Pigeons find home because they carry several compasses inside them. It really is built in, not just very good memory.',
    say: 'Pigeons can tell direction in more than one way, as if they carried compasses inside them. And they learn the places around home.',
    caption: 'Pigeons can tell direction in several ways.' },

  // how do pigeons find their way home: smell has the best evidence, and how they know where they are is still argued about
  { was: 'So a pigeon heading home is using sun, magnetism and landmarks together. They have a map sense, and compasses built in.',
    say: 'So a pigeon heading home uses the Sun, magnetism, smell and landmarks together. Just how it knows where it started from, scientists still argue about.',
    title: 'All of them together', caption: 'Sun, magnetism, smell and landmarks.' },

  // how do supermarkets get you to buy more: the cold store is at the back too
  { was: 'Milk sits at the far end, so you walk past everything else to reach it. Plenty else catches your eye on the way.',
    say: 'Milk often sits at the far end, so you walk past everything else to reach it. That is partly because the cold store is at the back.' },

  // how do you make a strong password: the line did not hold together; three random words is the official advice (NCSC)
  { was: 'Make it long and random, and different everywhere, so a password manager remembers four odd words joined together.',
    since: 'Make it long, and different everywhere. Three or four odd words joined together are strong, and a password manager can remember them all.',
    say: 'Make it long, and different everywhere. Three or more random words joined together are strong enough for many uses, and a password manager can remember them all.', caption: 'Long, and different everywhere.' },

  // how do you stop a door squeaking: with more than one pin out a door can drop
  { was: 'Tap the hinge pin up using a hammer and screwdriver. Coat it with oil, then slide it back in.',
    say: 'Shut the door and do one hinge at a time. Tap its pin up with a hammer and screwdriver, oil it, then slide it back in.',
    title: 'One hinge at a time', caption: 'Door shut, one hinge at a time.' },

  // how does a phone know its your face: bright sun is no reason: it is made to work outdoors
  { was: 'If it cannot match you, perhaps in bright sun or with your face covered, it stays locked. Then your PIN is the backup, and that is why it\'s there.',
    say: 'If it cannot match you, perhaps because your face is covered, it stays locked. Then your PIN is the backup, and that is why it\'s there.' },

  // how does a toilet flush with no power: most British ones do not siphon: the rush of water washes it through
  { was: 'Once it pours over that bend, flowing water pulls the rest behind it. The bowl empties quickly, with a gulp.',
    say: 'In some toilets, water pouring over that bend pulls the rest behind it, with a gulp. In most British ones, the rush alone washes it through.',
    title: 'Over the bend', caption: 'The water rushes over the bend and away.' },

  // how does the moon move the sea: the Sun's pull on the tides is about half the Moon's, not a little
  { was: 'The Sun helps a little too, making bigger tides when it lines up with the Moon. But the two bulges are why most coasts get two high tides a day.',
    say: 'The Sun helps too, about half as strongly, making bigger tides when it lines up with the Moon. But the two bulges are why most coasts get two high tides a day.' },

  // why cant you tickle yourself: the tickle that makes us laugh is the firmer kind; and the ticklish places are not the ones with the most feeling (448 people asked, 2026)
  { was: 'Tickling needs a light touch your body cannot quite place. That small surprise is what makes you squirm and laugh.',
    since: 'Tickling needs a touch your body cannot quite predict. That small surprise is what makes you squirm and laugh.',
    say: 'Tickling works best with a touch your own body didn\'t plan. That comes through at full strength, and can make you squirm and laugh.', title: 'Not your own plan', caption: 'A touch you didn\'t plan comes through at full strength.' },
  { was: 'Delay your own touch with a machine, even briefly, and it feels strange. Then you can tickle yourself, because timing seems wrong.',
    since: 'Let a machine delay your own touch, even briefly, and it starts to feel tickly. The longer the delay, the more it tickles, because the timing seems wrong.',
    say: 'Let a machine delay your own touch by just a fifth of a second, and it feels tickly. It no longer matches your plan, so it tickles like somebody else\'s touch.', title: 'Delay makes it tickle', caption: 'A small delay makes your own touch tickle.' },
  { was: 'Your ribs and feet have especially sensitive skin, full of nerves. Even there, tickling needs surprise before it sets you off.',
    since: 'Your sides, armpits and feet are the most ticklish places, and nobody is quite sure why. Even there, tickling needs surprise before it sets you off.',
    say: 'Your sides, armpits and feet are the most ticklish places, and nobody is quite sure why. Even there, your own fingers hardly ever set you off.', title: 'The ticklish places', caption: 'Even there, your own fingers hardly ever do it.' },

  // why do bananas ripen everything near them: grapes and strawberries do not ripen that way
  { was: 'Trapped in a bowl or paper bag, the gas hangs around the fruit instead of drifting away. So everything ripens faster together.',
    say: 'Trapped in a bowl or paper bag, the gas hangs around the fruit instead of drifting away. So those all ripen faster together, though grapes and strawberries don\'t.' },

  // why do flamingos stand on one leg: the clue to heat is that they do it less as it warms, not the swapping of legs, and it is not settled
  { was: 'Flamingos stand on one leg to keep warm in cold water. Tucking one leg up stops heat escaping so quickly.',
    since: 'Scientists think flamingos stand on one leg mostly to keep warm in cool water. Tucking one leg up stops heat escaping so quickly.',
    say: 'Scientists think flamingos stand on one leg partly to keep warm in the water. Tucking one leg up stops heat escaping so quickly.', caption: 'One leg tucked away may save heat.' },
  { was: 'Next time you see a flock at dawn, look for the swapped legs. That steady swapping is the clue they are saving heat.',
    say: 'One clue is the weather. When it is warmer, flamingos stand on one leg less often. That fits with a bird that is saving heat.',
    title: 'Warmer days', caption: 'On warmer days they do it less.' },

  // why does cling film cling: many kinds have a sticky helper mixed in
  { was: 'Cling film clings because tiny electric attractions pull its smooth plastic tight against itself. It\'s not glue at all.',
    since: 'Cling film clings because tiny electric attractions pull its smooth plastic tight against itself. Many kinds have a little something sticky mixed in to help.',
    say: 'Cling film sticks to itself because tiny chains in its plastic hold each other tight. Many kinds have something sticky mixed in, so they grip bowls too.', title: 'Why it clings', caption: 'Tiny chains in the plastic hold each other.' },

  // why does honey never go off: about 17 parts water in 100, little of it free for germs; nobody has a record of the tomb honey, or of anyone tasting it; and it is never for a baby under one (NHS: infant botulism)
  { was: 'Honey hardly ever goes off because it has almost no water. Without water, germs can\'t grow, and that\'s what spoils food.',
    say: 'Honey hardly ever goes off because it is mostly sugar, with little water. Germs need water to grow, and honey leaves them almost none they can use.',
    title: 'Mostly sugar', caption: 'Honey leaves germs hardly any water to use.' },
  { was: 'That\'s why honey found in old Egyptian tombs had not rotted. Thousands of years old, and still too dry for germs to use.',
    since: 'You may hear of honey from Egyptian tombs that was still good to eat. Nobody has a record of anyone tasting it, but honey does keep for years and years.',
    say: 'You may hear of honey from Egyptian tombs that was still good to eat. Nobody has good proof that anyone tasted it, but honey does keep for years and years.', title: 'Honey in tombs', caption: 'The story of tasty tomb honey has no proof.' },
  { was: 'So keep the lid tight and use a dry spoon. Do that, and your honey will stay good long after you will.',
    say: 'So keep the lid tight and use a dry spoon. One warning: never give honey to a baby under one. It can hold germs that make them very ill.',
    title: 'Not for babies', caption: 'Never give honey to a baby under one.' },

  // why does toothpaste ruin orange juice: juice softens teeth, and brushing straight after wears them: wait an hour (Oral Health Foundation)
  { was: 'So drink your juice before cleaning your teeth, or wait a while after. Sweetness works again, and the juice tastes right.',
    say: 'So give it a little while after brushing, and the juice tastes right again. If you have your juice first, wait an hour before you brush, as its acid softens your teeth.',
    title: 'Wait a while', caption: 'Juice first? Wait an hour before you brush.' },

  // how does a whole song fit in a phone: it is the chip that has billions of switches; a song is a few million bytes
  { was: 'The squeezed file sits in a flash chip, with billions of tiny switches and no moving parts. That is why it is so small and sturdy.',
    caption: 'A chip of tiny switches holds the song.' },

  // why can you hear the sea in a shell: its heading was no sentence
  { was: 'The shell favours low sounds, much as a hollow cup does. Bigger shells sound lower, smaller ones sound higher.',
    title: 'Low sounds win' },

  // why don't spiders stick to their own webs: its headings had a capital on every word, as no other reel has
  { was: 'A spider knows its web by touch through its legs. Each vibration tells it where something has landed or moved.',
    title: 'Feeling the threads' },
  { was: 'The web has two sorts of threads, doing different jobs. Dry threads hold it up, while the spiral carries glue.',
    say: 'A garden spider\'s round web has two sorts of threads, doing different jobs. Dry threads hold it up, while the spiral carries glue.',
    title: 'Two kinds of thread' },
  { was: 'Its feet have claws and fine hairs that grip dry threads. They lift cleanly away, without catching on the glue.',
    say: 'The spider\'s feet have claws and fine hairs that grip dry threads. They lift cleanly away, without catching on the glue.',
    title: 'Special feet' },
  { was: 'It places each foot carefully, like stepping stones over mud. It grips a dry thread, lifts, and steps again without touching glue.',
    title: 'Careful steps' },
  { was: 'So a fly gets trapped in glue meant for it, while the spider runs safely across. The trap was made only for its dinner.',
    title: 'Safe for dinner' },

  // why don't satellites fall down: two captions that were no sentences
  { was: 'Go too slowly and it spirals down and burns up. Go fast enough, and the same loop keeps repeating for years.',
    caption: 'Too slow, and it spirals down and burns.' },
  { was: 'Gravity pulls on everything, just as it pulls a stone you throw. A satellite is pulled toward Earth all the time.',
    caption: 'Gravity is always pulling them towards Earth.' },

  // why do onions make you cry: the words under it were not about its heading
  { was: 'Those tears do the job and carry the irritant away. Sweet onions still sting because they still make some gas, though they taste milder.',
    caption: 'Tears carry the gas away. Sweet onions sting too.' },

  // why does ice cream give you brain freeze: the line says the roof of the mouth, not the throat, and nothing is proven to stop one that has begun
  { was: 'Eating slower usually stops it happening. If it starts, pressing your warm tongue to the roof of your mouth helps the vessels settle.',
    say: 'Eating slower usually stops it happening. If it starts, try pressing your warm tongue to the roof of your mouth. It may help, though nobody has proved it.',
    caption: 'Slow down, or press your tongue to the roof of your mouth.' },

  // what is the cloud: in the old drawings the computers stood outside the cloud, joined to it; the cloud was for the part nobody needed to see
  { was: 'Early diagrams drew the internet as a cloud, with computers inside. The name stuck, even though the machines are firmly on the ground.',
    say: 'Early diagrams drew the internet as a cloud, because what went on inside it didn\'t matter. The name stuck, even though the machines are firmly on the ground.' },

  // how does insurance make any money: what is left has to pay its running costs first; claiming is rare in a year, not for ever, and only with some kinds of cover; and a premium buys a promise, not a slice of the pot
  { was: 'Insurance makes money because it collects more in premiums than it pays out in claims. The difference is its profit.',
    since: 'Insurance mostly makes money by collecting more in premiums than it pays out in claims. After its running costs, what is left is profit.',
    say: 'An insurer charges everybody a little, pays the few who claim, and invests the rest while it waits. What is left after its costs is profit.', caption: 'Many pay a little. A few claim.' },
  { was: 'In any year, most people never make a claim at all. So the pot grows faster than it shrinks.',
    since: 'In any year, most people with home or car insurance make no claim at all. So in most years, more goes into the pot than comes out.',
    say: 'In any year, most people with home or car insurance make no claim at all. So a small payment from everybody covers the few big bills.', title: 'Few people claim', caption: 'Most people make no claim in a year.' },
  { was: 'When somebody crashes a car or floods a kitchen, the company pays their bill from that shared pot. Everyone helped pay.',
    say: 'When somebody crashes a car or floods a kitchen, the bill is paid from that shared pot. They pay the first part themselves, called the excess.', caption: 'The pot pays, after the excess.' },
  { was: 'Insurers also invest premiums while they wait, and charge riskier people more. That extra helps top up the pot further.',
    say: 'Insurers also invest the pot while they wait, which tops it up. And people who are more likely to claim pay more to begin with.' },
  { was: 'So your premium is not saving for your claim alone. It buys your share of everyone\'s pot, in case.',
    since: 'So your premium is not money saved up for you. It buys a promise: if something it covers goes wrong, everyone\'s pot will help you.',
    say: 'So your premium is not money saved up for you. It buys a promise, but only for what your policy covers, so read what it leaves out.', title: 'A promise', caption: 'A promise, but only for what it covers.' },

  // how does a phone charge with no wire: water turns a wheel one way, and this goes back and forth; and the link is not wider than a cable, it loses more on the way
  { was: 'Your phone has a coil too. The changing field, washing over it like water over a wheel, pushes electricity round it.',
    say: 'A phone made for this has a coil too. Each time the field changes, it pushes electricity round that coil, one way and then the other.' },
  { was: 'That\'s why wireless pads work through a case, but are usually slower than a cable. No worn socket, just a weaker, wider link.',
    say: 'That\'s why a wireless pad works through a thin case, but is usually slower than a cable. Some of the power is lost on the way, as heat.',
    caption: 'Through a thin case, but slower than a cable.' },

  // how do you spot a fake email: hurry is one of five signs; and what to do after a click is to change the password too, and to report it (NCSC, Citizens Advice)
  { was: 'A fake email rushes you before you check who sent it. That rush is the biggest warning sign.',
    since: 'A fake email rushes you before you check who sent it. That rush is one of the surest warning signs.',
    say: 'A fake email often tries to rush you into acting without thinking. That rush is a warning sign.', caption: 'Fake emails rush you so you don\'t think.' },
  { was: 'If you already clicked or paid, contact your bank or card provider straight away. Otherwise, delete it, and warn anyone it pretended to be.',
    say: 'If you already paid or typed in your details, ring your bank straight away, change any password you typed, and report it. If not, still report it, then delete it.', title: 'If it caught you',
    caption: 'Paid or gave details? Ring your bank.' },

  // why do you walk in and forget why: most people, now and then; whoever keeps having trouble with their memory is told whom to ask (NHS)
  { was: 'It\'s normal, and it happens to everyone every day. If you need the errand, say it aloud, or carry something as a cue.',
    say: 'Most people do it now and then. Saying your errand aloud can help. If you keep having trouble with your memory, talk to your doctor.',
    title: 'Most people do it', caption: 'Saying your errand aloud can help.' },

  // why does time speed up as you get older: one idea of several, and none is settled
  { was: 'Time feels faster as each year becomes a smaller part of your life. At ten it\'s a tenth; at fifty, a fiftieth.',
    say: 'Nobody is certain why. One idea is that each year becomes a smaller part of your life. At ten it\'s a tenth; at fifty, a fiftieth.',
    caption: 'One idea: each year is a smaller part of your life.' },
  // and its doorway is one idea, which a later study hardly found; going back did not bring it back when the people who found it tested that (the British Psychological Society)
  { was: 'That\'s why walking back makes it rush back at once. The old room brings the old place, and its story, back with it.',
    since: 'You can walk back to where you were, and look at what you were doing. But when scientists tested that, going back did not bring it back.',
    say: 'So people often walk back to where they had the thought. It feels as if that should work, but when it was tested, going back didn\'t help much at all.', title: 'Walk back?', caption: 'Going back did not help, when it was tested.' },
  { was: 'You forget because a doorway tells your brain one event is ending. The errand belonged back there, not in this new room.',
    say: 'One idea is that a doorway tells your brain one event is ending. The errand belonged back there, not in this new room.', title: 'The doorway', caption: 'A doorway may close the last errand.' },
  { was: 'Your short memory can only hold a few things. So a cup of tea, a noise, or a step can push it out.',
    say: 'Your short-term memory can only hold a few things. So a cup of tea, a noise, or a new room can push your errand out.',
    title: 'Short memory', caption: 'Short-term memory holds only a few things.' },
  // why do you jolt awake as you fall asleep: it comes as you drift off, and nobody says "ignorable"
  { was: 'Your brain keeps checking those signals, because sudden stillness could mean you\'ve fallen, been knocked over, or lost your balance.',
    say: 'Nobody is certain why, but one idea is that your brain keeps checking on you, as going suddenly limp could mean you\'ve fallen, or lost your balance.', caption: 'One idea is that your brain checks you are safe.' },
  { was: 'You jolt awake because your brain may think you\'re falling as you drift off, and orders your muscles to catch you.',
    caption: 'Your brain may think you are falling as you drift off.' },
  { was: 'Once you\'re properly asleep, that checking goes quiet, which is why jerks strike only at the edge, not through the night.',
    say: 'Once you\'re properly asleep, that checking goes quiet, which may be why jerks strike only at the edge, not through the night.', title: 'Only at the edge', caption: 'Deeper sleep may switch the checking off.' },
  { was: 'An occasional jerk is harmless, so knowing it\'s a false alarm, you can relax and drift back to sleep.',
    title: 'Nothing to worry about', caption: 'A jolt now and then is harmless.' },
  // why is space dark: there is a little dust
  { was: 'In space there\'s next to no air, and no dust hanging about either. So sunlight just travels straight, instead of spreading out.',
    since: 'In space there\'s next to no air, and hardly any dust either. So sunlight just travels straight, instead of spreading out.',
    say: 'In space there\'s next to no air, and hardly any dust either. So sunlight just travels straight on, instead of spreading out.' },
  // how did people wake before alarm clocks: a cockerel, as it is told here, and cheap clocks took until the 1940s to put the knockers out of work (Live Science, the BBC)
  { was: 'Winter mornings were darker, so towns relied on church and factory bells. Farm animals, especially roosters, also woke households early.',
    say: 'Winter mornings were darker, so towns relied on church and factory bells. Farm animals, especially cockerels, also woke households early.', title: 'Bells and cockerels' },
  { was: 'Cheap mechanical alarm clocks arrived in the late eighteen hundreds and spread widely. They rang reliably, without anyone standing by.',
    say: 'Cheap wind-up alarm clocks came in from the late eighteen hundreds. By the nineteen forties they had put most of the knockers out of work.', caption: 'Cheap alarm clocks came in from the late 1800s.' },
  // how do vending machines know a coin: a few do look at its picture, one that is the wrong size falls through, and now and then a foreign one of the same size and metal gets by
  { was: 'It doesn\'t recognise a coin by its picture. Vending machines measure its size and metal, checking them against a genuine coin.',
    since: 'Most machines don\'t go by the picture on a coin. They measure its size and metal, and check that they fit a genuine coin.',
    say: 'Most machines measure a coin\'s size and metal, then match them to the coins they know. So they can tell a pound from a 10p without looking at the picture.' },
  { was: 'Narrow guides feel the coin as it drops in. Too wide, too thick or too small, and it is pushed straight back out.',
    say: 'A coin too wide or too thick won\'t fit the slot, and one too small can drop straight to the return cup. The right size rolls on.' },
  { was: 'That\'s why a washer or foreign coin is rejected, even when the slot fits. Looking right isn\'t enough; it has to measure right too.',
    say: 'That\'s why a washer or foreign coin is nearly always turned down, even when the slot fits. Looking right isn\'t enough; it has to measure right too.', caption: 'Most washers and foreign coins fail the test.' },
  // how does a video call cross the ocean: a very few go by satellite (TeleGeography)
  { was: 'So you can chat live across the world, with only a tiny delay. It didn\'t fly through the sky; it flashed under the sea.',
    say: 'So you can chat live across the world, with only a tiny delay. It hardly ever flies through the sky; it flashes under the sea.', caption: 'It flashes under the sea, with a tiny delay.' },
  // how do banks make money from savings: the gap pays the costs first, and a bank does not hand its savers' money on: it makes new money when it lends (the Bank of England)
  { was: 'Banks lend savers\' money out for more interest than they pay savers. They keep the difference as profit.',
    say: 'Banks charge borrowers more interest than they pay savers. That gap pays the bank\'s costs, and what is left is profit.', caption: 'The gap pays the costs. The rest is profit.' },
  { was: 'Your deposit doesn\'t just sit in a vault. The bank keeps some handy, then lends out most of the rest to earn money.',
    say: 'Your money doesn\'t just sit in a vault. The bank keeps some handy, and the rest helps it to lend.', caption: 'Savings help the bank to lend.' },
  // what actually is the cloud: not everybody keeps more than one copy
  { was: 'It isn\'t saved just once. Firms copy it onto several machines, so if one breaks, another still has it.',
    say: 'It isn\'t usually saved just once. Most firms keep copies on several machines, so if one breaks, another still has it.' },
  // how does a small debt grow so big: a minimum payment does take a little off it, a penalty rate is American, and help is free (Citizens Advice, StepChange)
  { was: 'Paying only the minimum covers interest first, not the debt itself. So the balance falls very slowly, month after month.',
    say: 'Pay only the minimum, and most of it goes on interest, with only a little off the debt. So the balance falls very slowly, month after month.', caption: 'Most of the minimum goes on interest.' },
  { was: 'Fall behind, and you may lose a cheap rate. A higher penalty rate then makes every month cost more.',
    say: 'Fall behind, and you may lose a cheap rate. The card\'s usual rate, often far higher, then makes every month cost more.', title: 'A higher rate', caption: 'Fall behind, and the cheap rate can go.' },
  { was: 'Pay more than the minimum, pay on time, and ask early for help. Then the balance falls instead of growing.',
    say: 'If you can, pay more than the minimum, and on time. If you can\'t, a debt charity will help you for free, and the sooner you ask, the easier it is.', caption: 'Can\'t pay? A debt charity helps for free.' },
  // decaf's third line as it was put right first: somebody's copy of the reel may say it so
  { was: 'The Swiss Water way runs that water through charcoal, which traps the caffeine but lets the flavour stay. Fresh beans soaked in it lose only their caffeine.',
    since: 'The Swiss Water way runs that water through charcoal, which traps the caffeine but lets the flavour stay. Fresh beans soaked in it lose little but their caffeine.',
    say: 'The Swiss Water way runs that water through charcoal, which traps the caffeine but lets the flavour stay. Fresh beans soaked in that water lose little but their caffeine.' },

  // how do you spot a fake email: the whole address can be made up too (Which?), and it is whoever lost money who is asked first of all to report it (NCSC)
  { was: 'Check the sender\'s full address, not just the friendly name. Odd letters at the end, like a forged return address, give it away.',
    say: 'Check the sender\'s full address, not just the friendly name. Odd letters at the end are a bad sign, but even an address that looks right can be faked.', caption: 'The friendly name can hide the real address.' },
  { was: 'If you already clicked or paid, ring your bank straight away, and change any password you typed. If not, report it, then delete it.',
    say: 'If you already paid or typed in your details, ring your bank straight away, change any password you typed, and report it. If not, still report it, then delete it.', title: 'If it caught you', caption: 'Paid or gave details? Ring your bank.' },

  // how do vending machines know a coin: one too big never goes in, and only one too small drops through (US patents 4,726,457 and 4,126,217)
  { was: 'Most don\'t go by the picture on a coin. They measure its size and metal, and check them against a genuine coin.',
    since: 'Most machines don\'t go by the picture on a coin. They measure its size and metal, and check that they fit a genuine coin.',
    say: 'Most machines measure a coin\'s size and metal, then match them to the coins they know. So they can tell a pound from a 10p without looking at the picture.' },
  { was: 'The machine compares that pattern with its stored pattern for each coin it accepts. A close match means the size and metal are right together.',
    say: 'The machine compares those currents with the pattern it has stored for each coin it accepts. A close match means the size and metal are right together.' },
  { was: 'If they match, it adds the value and unlocks your drink. If they don\'t, it drops the coin into the return cup below.',
    say: 'If all is right, it adds the coin\'s value towards your drink. If not, it drops the coin into the return cup below.', caption: 'A good coin counts; a bad one comes back.' },
  { was: 'Narrow guides feel the coin as it drops in. Too wide, too thick or too small, and it falls straight through to the tray.',
    say: 'A coin too wide or too thick won\'t fit the slot, and one too small can drop straight to the return cup. The right size rolls on.', caption: 'Its size is checked first.' },

  // how do touchscreens feel your finger: a phone has a grid of wires, read over and over, and not one still layer (Wikipedia, on capacitive sensing)
  { was: 'Just under the glass, a layer holds a faint charge spread evenly across the screen. Nothing moves until you arrive.',
    say: 'Just under the glass, a grid of see-through wires holds a faint charge. The phone checks it again and again, many times a second.', caption: 'A grid of wires sits under the glass.' },
  { was: 'Tiny wires read that dip across the layer and pinpoint the spot. So the phone knows exactly where you touched.',
    say: 'A tiny chip reads that dip across the grid and pinpoints the spot. So the phone knows exactly where you touched.', caption: 'A chip pinpoints exactly where you touched.' },

  // how do the holes get into Swiss cheese: most of the gas gets out, and what stays gathers at specks of hay (Agroscope, the Swiss government's food scientists)
  { was: 'When cheese is made, soft curds are pressed into a big wheel. Tiny bacteria are already mixed through the milk.',
    say: 'When cheese is made, soft curds are pressed into a big wheel. Tiny bacteria were mixed into the milk before that.', caption: 'Bacteria were mixed into the milk.' },
  { was: 'Those bacteria also give Swiss cheese its nutty taste. So the holes show flavour being made inside, not just gaps.',
    say: 'The bacteria that made the gas also give Swiss cheese its nutty taste. So the holes aren\'t just gaps: they show flavour was made inside.' },
  { was: 'Bacteria feed on the cheese as it rests, giving off carbon dioxide gas. That gas has nowhere to go.',
    say: 'Bacteria feed on the cheese as it rests, giving off carbon dioxide gas. Some of it leaks out, but a lot stays inside.' },
  { was: 'Small pockets of gas form, like bubbles rising in bread dough. Inside the firm wheel, they cannot drift away.',
    say: 'Small pockets of gas grow around tiny specks left from the milk, such as hay dust. More specks make more holes.', title: 'Tiny specks', caption: 'Gas gathers around tiny specks from the milk.' },
  // seventeen answers more, read against the web by one reader and tried by a second (25 Dec 2026)
  { was: 'That\'s why birds carried miles away in baskets still turned straight for home. Messages were even tied to them in wartime.',
    say: 'That\'s why birds carried miles away in baskets could still find their way home. Messages were even tied to them in wartime.', caption: 'Let go miles away, they still found home.' },
  { was: 'First they steam the green beans, then soak them in hot water. Caffeine dissolves out, like colour from tea.',
    say: 'First they wet the green beans with steam or hot water. In a long hot soak, caffeine dissolves out, like colour from tea.' },
  { was: 'Each added character multiplies the trials, like another dial on a safe lock, far beyond what eight chosen letters can offer.',
    say: 'Each extra random word multiplies the guesses, like another dial on a safe lock. So a four-word password goes far beyond eight chosen letters.', title: 'Each word multiplies', caption: 'One more random word means far more guesses.' },
  { was: 'That\'s why compasses misbehave near steel bridges, power lines and iron, and wander off near the pole. Use one away from metal, with a map.',
    say: 'Iron and steel nearby pull the needle too, so a bridge or a car can send it wrong. Use a compass away from metal, with a map.' },
  { was: 'A flat photo fails because the dots land evenly, with no nose or eye sockets to measure. That depth is what makes copying hard.',
    say: 'Phones with only a plain camera can often be fooled by a printed photo. The dots can\'t, as a flat photo has no real nose or eye sockets to measure.' },
  { was: 'So it\'s always worth trying to scan a damaged code. The spares doing the quiet rebuilding might be exactly enough to save it.',
    say: 'Still, a torn code is often worth a try, if you\'re sure who put it there. The spares doing the quiet rebuilding might be exactly enough to save it.', title: 'Often worth a try' },
  { was: 'A toilet flushes without power because water high in its tank falls by gravity. No motor or electricity is needed.',
    say: 'Most toilets flush without power because water high in the tank falls by gravity. No motor or electricity is needed.' },
  { was: 'Pressing the handle lifts a flap at the tank\'s bottom. It\'s like pulling the plug from a full bath.',
    say: 'In many toilets, pressing the handle lifts a flap at the tank\'s bottom, like pulling a bath plug. In older British ones, it heaves the water up and over into a pipe instead.' },
  { was: 'So in a power cut, that toilet can still flush again. It only needs water pressure to refill its tank.',
    say: 'So in a power cut, that toilet can flush again if water still refills it. One with an electric pump won\'t work, so leave it until the power is back.' },
  { was: 'When a song is recorded, a microphone listens thousands of times every second. Each time, it notes how loud the sound is then.',
    say: 'When a song is recorded, the air shakes a microphone. Thousands of times every second, a chip measures how hard the air is pushing at that moment.',
    caption: 'A chip measures the sound thousands of times a second.' },
  { was: 'Those loudness notes become a long list of numbers. The phone stores each number as tiny switches, on or off.',
    say: 'Those measurements become a long list of numbers. The phone stores each number as tiny switches, on or off.', caption: 'The sound becomes a long list of numbers.' },
  { was: 'When you press play, the phone unsqueezes the numbers and turns them back into changing loudness. A tiny speaker vibrates the air, and you hear the song.',
    say: 'When you press play, the phone unsqueezes the numbers and uses them to push a tiny speaker in and out. That shakes the air, and you hear the song.' },
  // and three more, the same way
  { was: 'Think of a market stall with queues at every loaf. When everyone wants the same bread, the price rises.',
    say: 'Think of a market where every stall has a queue like this one. When everyone tries to buy more than there is, prices rise all round.', title: 'Queues at every stall', caption: 'Too many buyers for too few things push prices up.' },
  { was: 'Saving a photo sends it over the internet to a server room. Powerful computers there store it safely, day or night.',
    say: 'Saving a photo to the cloud sends it over the internet to a server room. Powerful computers there store it safely, day or night.' },
  { was: 'Some energy is lost in the wall as waves pass through. Dry walls let most through, damp brick far less.',
    say: 'Some energy is lost in the wall as waves pass through. Thin hollow walls let plenty through, solid brick far less.' },
  // and ten more a whole reading found: a "that is why" with the wrong why before it, and a repeat that is no chorus
  { was: 'Young birds learn smells carried home on the wind. Together, sun, magnetism and sight mean they rarely rely on just one.',
    say: 'Young birds learn smells carried home on the wind. Add sun, magnetism and sight, and they rarely rely on just one.' },
  { was: 'Never reuse it, because after one site leaks it, criminals try that same password on your email, bank, and everywhere else.',
    caption: 'One leak, and thieves try it everywhere.' },
  { was: 'Random words beat clever patterns, because guessing means knowing which words, in which order, not your birthday or pet\'s name.',
    say: 'Random words beat clever patterns, because nobody can guess them from your birthday or your pet\'s name.' },
  { was: 'That\'s why a leaked password from a forgotten old forum can still explain a break-in months later, unless yours was unique there.',
    say: 'Reuse a password, and a leak from a forgotten old forum can still explain a break-in months later. So give every account its own.' },
  { was: 'Deep below us, hot liquid iron swirls in Earth\'s core as the planet turns. That moving iron creates the magnetic field we feel.',
    say: 'Deep below us, hot liquid iron swirls in Earth\'s core as the planet turns. That moving iron creates the magnetic field your needle feels.' },
  { was: 'So Earth acts like a huge magnet buried deep inside it. Its field spreads out into space and comes back in near the poles.',
    say: 'So Earth acts as if a huge magnet were buried deep inside it. Its field spreads out near one pole and comes back in near the other.' },
  { was: 'Fresh water enters through a valve, pushed by mains pressure. A float rises and switches it off at the level.',
    say: 'Fresh water enters through a valve, pushed by mains pressure. A float rises and switches it off at the right level.' },
  { was: 'Then the file is squeezed, dropping repeats and sounds your ears barely notice, rather like rolling clothes to pack a suitcase tight. That shrinks it a lot.',
    say: 'Then the file is squeezed, dropping sounds your ears barely notice, rather like rolling clothes to pack a suitcase tight. That shrinks it a lot.' },
  { was: 'So a three-minute song may take only a few million bytes. Thousands can fit inside, and each still sounds whole to your ears.',
    say: 'So a three-minute song may take only a few million bytes. Thousands of songs can fit in a phone, and each still sounds whole to your ears.' },
  // nine more: a boomerang thrown flat does not just drop, a tickle needs no surprise, and nobody is certain about flamingos
  { was: 'Another person\'s fingers wobble and wander in ways you cannot forecast. The mismatch slips past that filter, so it feels new.',
    say: 'Another person\'s fingers follow their plan, not yours. Your brain has no copy of it, so their touch slips past that filter.', title: 'Somebody else\'s plan', caption: 'Your brain has no copy of their plan.' },
  { was: 'A loop is like a kink in a garden hose. Fling it in a drawer and the kink flips one end over.',
    say: 'A loop is like one coil of a garden hose. Fling the cable in a drawer, and a loose end can flop over a loop.', title: 'The loose end', caption: 'A loose end can flop over a loop.' },
  // and four slips the last reading found
  { was: 'Shake it again, and another end may pass through another loop. Friction grips each crossing, so the knot will not simply fall open.',
    say: 'Shake it again, and an end may weave through the loop. Friction grips each crossing, so the knot will not simply fall open.' },
  { was: 'So brown flesh is not mould or rot, just the effect of air after cutting. Keep the air off, and the apple stays pale longer.',
    say: 'So this browning is not mould or rot, just the effect of air after cutting. Keep the air off, and the apple stays pale longer.', caption: 'This brown just means air touched it.' },
  { was: 'Your router sends Wi-Fi out in every direction, not one device. It is like a lamp shining through frosted glass.',
    say: 'Your router sends Wi-Fi out in every direction, not just to one device. It is like a lamp shining through frosted glass.' },
  { was: 'Each wall takes a bite, and distance spreads it thin. A bedroom two rooms away often gets a faint remainder.',
    say: 'Each wall takes a bite out of the signal, and distance spreads it thin. A bedroom two rooms away often gets a faint remainder.' },
  // a cut finger, a song and a doorway, read against the web (25 Dec 2026)
  { was: 'When you hear music, your brain is always guessing the next note, so each tune gets rehearsed.',
    say: 'When you know a song, your brain guesses the next bit before it comes. So when the music stops, your brain can carry on by itself.' },
  // a foot, a zebra, cling film and honey, read against the web (25 Dec 2026)
  { was: 'So shake your foot gently and move about until feeling returns. If pins and needles keep happening without pressure, get medical advice.',
    say: 'So shake your foot gently, and wait until feeling returns before you stand on it. If pins and needles last a long time or keep coming back, see a doctor.', caption: 'Stand on it once the feeling is back.' },
  { was: 'So the stripes probably help in more than one small way. Blurring in a herd may be one extra benefit.',
    say: 'Nobody has shown yet that blurring really saves zebras. Keeping flies off is still the job we have the best proof for.', title: 'The best proof', caption: 'Keeping flies off has the best proof.' },
  { was: 'Stretching can also leave the surface electrically charged. That charge helps it stick to a clean bowl, or to itself.',
    say: 'Pulling the film off the roll can also leave it electrically charged. That can pull it to a bowl, but not everybody agrees how much it helps.', caption: 'Unrolling it can leave it charged.' },
  // shaken cola, a spider's web and eyes in space, read against the web (25 Dec 2026)
  { was: 'Shaken cola bursts out because shaking forces its dissolved gas into bubbles, and opening lets those bubbles rush up fast.',
    say: 'Shaken cola bursts out because shaking mixes in tiny gas bubbles, and opening lets them swell and rush up fast.', caption: 'Trapped gas expands and rushes out.' },
  { was: 'Your eyes work like a camera out there, catching light only from what it hits. If nothing bright is in view, you see darkness, even in sunshine.',
    say: 'Your eyes work like a camera out there, catching only the light that comes into them. If nothing bright is in view, you see darkness, even in sunshine.' },
  // Shut down on Windows, a childhood's days, toothpaste and a microwave's plate, read against the web (25 Dec 2026)
  { was: 'Switching off cuts the power, so that temporary memory empties at once. When it starts again, programs rebuild it from scratch, cleanly.',
    say: 'Switching off clears that temporary memory, though it can take a few seconds. On a Windows computer, choose Restart instead, because Shut down can keep some of the old muddle.', title: 'The memory clears', caption: 'On a Windows computer, choose Restart.' },
  { was: 'When you\'re young, nearly everything is new, so each day is stored in detail. That\'s why a childhood summer can feel huge, though it lasted weeks.',
    say: 'When you\'re young, lots of things are new, and new things stick better. That may be why a childhood summer can feel huge, though it only lasted weeks.', caption: 'When you\'re young, lots of things are new.' },
  { was: 'Toothpaste ruins orange juice because it blocks your sweet taste, so the sour and bitter flavours suddenly shout out instead.',
    say: 'Toothpaste ruins orange juice because it dulls the sweet taste a little and adds a bitter taste to the sour one.', title: 'A bitter taste joins in', caption: 'It dulls the sweet taste and adds a bitter one.' },
  { was: 'Your tongue has buds that notice sweetness, and a foamy toothpaste ingredient coats them. They go quiet for a while.',
    say: 'Your tongue has buds that notice sweetness, and a foamy toothpaste ingredient upsets them. They go a bit quiet for a while.', title: 'Sweet buds quiet', caption: 'A foamy ingredient quietens the sweet taste buds.' },
  { was: 'That ingredient also strips your tongue\'s protective coating, like washing-up liquid on hands. Bitter buds are left bare and sensitive.',
    say: 'That ingredient may also wash away fatty stuff on your tongue, like washing-up liquid on a greasy plate. Some scientists think that fat helps hold some bitter tastes back.', title: 'Bitter let loose', caption: 'Fat on the tongue may hold bitter tastes back.' },
  { was: 'Orange juice has acid and bitterness, but sugar normally balances them. Without sweetness, the sour, bitter tastes take over.',
    say: 'Orange juice is sour, but its sugar normally balances that. After brushing, a bitter taste joins the sour one and takes over.', caption: 'A bitter taste joins the sour one.' },
  { was: 'A glass or ceramic plate holds hardly any water, so the waves have almost nothing to grab. Because they cannot set it spinning, they pass through.',
    say: 'A glass or ceramic plate holds hardly any water, so the waves have almost nothing to grab. With so little water to flip about, most of them pass through.' },
  // fifteen lines a whole reading found: each it and so points at what was just said (25 Dec 2026)
  { was: 'It works a bit like turning a page in a book. The old page closes cleanly, and what was written there fades fast.',
    say: 'If the doorway idea is right, a new room is like turning a page in a book. The old page closes, and what was written there fades fast.' },
  { was: 'Saliva rinses it away, so sweet taste returns in minutes. The juice hasn\'t changed, but your tongue has changed back.',
    say: 'Saliva rinses the toothpaste away, so sweet taste returns in minutes. The juice hasn\'t changed, but your tongue has changed back.' },
  { was: 'You\'re also paying less attention than you did. A child notices every bus ride, while an adult is lost in thought, so time slips past.',
    say: 'Grown-ups also pay less attention. A child notices every bus ride, while an adult is lost in thought, so time slips past.' },
  { was: 'Gas collects on rough tiny spots, like bubbles clinging to ice in lemonade. Each bubble becomes a growing pocket.',
    say: 'Gas finds it easiest to join a bubble that is already there. So each tiny bubble is ready to become a growing pocket.' },
  { was: 'So darkness in space doesn\'t mean there\'s no sunlight. It just means there\'s nothing between you and the Sun to scatter that light toward you.',
    say: 'So darkness in space doesn\'t mean there\'s no sunlight. It just means there\'s nothing in that dark part to bounce the light to you.' },

  // the first words of the answers with a page of their own, which name the page they are from: each held to that very page, line by line, by two readers (25 Dec 2026)
  { was: 'A hiccup is a sudden spasm of your diaphragm, under your lungs. Air rushes in, then your voice box snaps shut.',
    say: 'A hiccup is a sudden spasm of your diaphragm, under your lungs. Air rushes in, then your vocal cords snap shut.' },
  { was: 'Paper cuts hurt so much because paper tears your skin, rather than slicing it cleanly, and your fingertips are full of nerves.',
    say: 'Paper cuts hurt so much because paper\'s edge is rough, not clean like a blade, and your fingers are full of nerves.', caption: 'Paper\'s edge is rough, and fingers are full of nerves.' },
  { was: 'On a busy road, one driver touching the brakes can be enough to start a whole traffic jam.',
    say: 'On a busy road, one driver braking too hard can be enough to start a whole traffic jam.', caption: 'One driver braking too hard can start it.' },
  { was: 'The driver behind takes a moment to notice. By then they\'re closer, so they have to brake harder.',
    title: 'Braking harder' },
  { was: 'Zebras have stripes mainly to keep biting flies off. The pattern makes it hard for them to land properly.',
    say: 'Zebras may have stripes to keep biting flies off. The pattern makes it hard for flies to land.', caption: 'Stripes may keep biting flies off.' },
  { was: 'Cables tangle because shaking makes loops, and a loose end slips through one. That passing through makes a knot.',
    say: 'Cables tangle because shaking makes messy coils, and a loose end weaves over and under them. That weaving makes a knot.', title: 'Messy coils make knots', caption: 'Shaking makes messy coils, and an end weaves through.' },
  { was: 'A song sticks because your brain learns a catchy bit so well that it keeps replaying it.',
    say: 'A song sticks because its catchy bit repeats, and you know it so well that your brain keeps replaying it.', caption: 'A catchy bit repeats, and your brain keeps replaying it.' },
  { was: 'A cut apple turns brown because air reaches the pale flesh inside. The flesh is fine to eat, it has just changed colour.',
    say: 'A cut apple turns brown because air reaches the pale flesh inside. The browning is harmless, though the apple may lose some of its crunch.' },
  { was: 'Space looks dark even though sunlight passes through it, because there\'s almost nothing there for light to bounce off. The light itself is bright.',
    say: 'Space looks dark even though sunlight passes through it, because there\'s almost nothing there for light to bounce off. So that light never reaches your eyes.' },
  { was: 'Your call isn\'t sent as sound. It is turned into tiny pieces of data and sent as light.',
    say: 'Your call isn\'t sent as sound. It is turned into data and sent as light, through cables on the sea floor.' },

  // what the lines after a mended one still said of the thing it no longer says
  { was: 'That gas is squeezed into the cola under high pressure. A sealed can keeps it dissolved, almost invisible.',
    say: 'Cola has gas squeezed into it under high pressure. A sealed can keeps it dissolved, almost invisible.' },
  { was: 'Water, grease or crumbs block those tiny pulls. So on wet or rough surfaces, it soon slips off.',
    say: 'Water, grease or crumbs get in between. So on wet or rough surfaces, it soon slips off.' },
  { was: 'So keep rims clean and dry, and press edges firmly down. Smooth dry contact gives tiny pulls their best chance.',
    say: 'So keep rims clean and dry, and press edges firmly down. Smooth dry contact gives the film its best chance.' },

  // why do kettles go quiet before they boil: the words were right, and Peter read them as 2012 Fahrenheit; he is given the number in words now (as-read.mjs)
  { was: 'As more water warms, bubbles rise farther before collapsing. Soon almost all the water is near 100 Celsius, or 212 Fahrenheit.',
    say: 'As more water warms, bubbles rise farther before collapsing. Soon almost all the water is near 100 Celsius, which is 212 Fahrenheit.' }
];

const saidIn = (scene) => String(scene?.say ?? scene?.caption ?? '').trim();

/** What puts lines right as `list` says. */
export function mends(list = MENDS) {
  const by = new Map(list.map((one) => [one.was, one])), between = new Map(list.flatMap(({ since, say }) => (since ? [[since, say]] : [])));
  /** `raw` with each scene `to` gives another for, or `raw` itself where it gives none. */
  const each = (raw, to) => {
    let any = false;
    const scenes = (Array.isArray(raw?.scenes) ? raw.scenes : []).map((scene) => {
      const mend = by.get(saidIn(scene)), now = mend && to(scene, mend);
      if (now) any = true;
      return now || scene;
    });
    return any ? { ...raw, scenes } : raw;
  };
  return {
    /** What `line` is now: itself, but where it is put right. */
    now: (line) => by.get(line)?.say ?? between.get(line) ?? line,
    /** reel.json `raw` with the words put right that nobody has to read. */
    captioned: (raw) => each(raw, (scene, { say, title = scene.title, caption = scene.caption }) => (say === undefined && (scene.caption !== caption || scene.title !== title) ? { ...scene, title, caption } : null)),
    /** reel.json `raw` as it is to be read afresh, each line put right and what the scene shows following it; `raw` itself where none is. */
    respoken: (raw) => each(raw, (scene, { say, title, caption }) => (say === undefined ? null : { ...withLine(scene, say).scene, title: title ?? scene.title, caption: caption ?? scene.caption })),
    /** What reel.json `raw`, as it was, is known to have taught (`taught`), or null where that is what a line put right said before. */
    taught: (raw, taught) => (taught && (raw.scenes ?? []).some((scene) => { const say = by.get(saidIn(scene))?.say; return say && leftBehind(taught, saidIn(scene), say); }) ? null : taught),
    /** A mark of the lines put right in `raw`, for a reading of it to be kept under: '' where none is. */
    mark: (raw) => {
      const lines = (raw?.scenes ?? []).map((scene) => by.get(saidIn(scene))).filter((one) => one?.say !== undefined);
      return lines.length ? `-${createHash('sha256').update(JSON.stringify(lines.map(({ say, title = null, caption = null }) => [say, title, caption]))).digest('hex').slice(0, 8)}` : '';
    }
  };
}
