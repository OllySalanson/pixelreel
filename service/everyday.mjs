// The everyday "we": people in general, as in "Why do we yawn?", and not whoever is asking.
//
// A question is only saved for others if it is nobody's own (impersonal in saved.mjs), and "we", "us" and "our" are most
// often somebody's own: "Why did we argue?", "Why do we have mice?". Those can look just like the general ones, and one
// saved by mistake is a private question shared, while a general one turned away only costs a reel made afresh. So nothing
// here guesses what a question is about, or looks for private words. A question is let through only if the whole of it, to
// its last word, is one of the sentences below, made of things true of every person alive: what a body does, what the
// world has, what everybody knows. One word more ("Why do we sleep in separate beds?"), or one not listed, and it is not.
//
// Before adding to a list, read the sentences it completes as a couple, a family or a firm would mean them. "Why do we get
// headaches?" and "Why can't we sleep?" are left out for that. test/everyday.test.js has both kinds.

/** One of these, each on a line or between bars: a space in them is any one space, as tidy (saved.mjs) leaves it. */
const any = (list) => `(?:${list.trim().split(/\s*\n\s*/).join('|')})`;

/** What every body does, that nobody asks of their own household in these bare words. */
const DOES = any(String.raw`
  yawn|sneeze|blink|hiccup|burp|fart|sweat|shiver|blush|cry|laugh|smile|dream|sleep|breathe|age|sleepwalk|daydream
  grow old|grow hair|walk on two legs|fall asleep|cry tears|shed skin|see colou?rs?|see in colou?r|see in 3d|hear sounds?|smell things|taste (?:food|things)|feel (?:pain|emotions?|fear|hunger|love|the cold)
  digest (?:our )?food|get (?:goosebumps|goose bumps|hiccups|pins and needles|wrinkles|brain freeze|deja vu|déjà vu|older|old|freckles|grey hair|gray hair|scabs)
  (?:have|get) butterflies in our (?:stomachs?|tumm(?:y|ies))|lose our baby teeth|kiss|hug|frown|get hungry|get thirsty|feel hungry|feel thirsty|get embarrassed|get scared in the dark|fear the dark|shiver when we feel cold|like music|love music|enjoy music|fall in love
  forget (?:our )?dreams|remember (?:our )?dreams|form memories|store memories|make memories|learn languages|crave sugar`);

/** What a body does that is asked of with "how": never what a "how do we" could want to be told how to do ("How do we fall asleep?"). */
const HOW = any(String.raw`see|hear|smell|taste|breathe|dream|age|sweat|yawn|sneeze|blink|cry|laugh|see colou?rs?|see in colou?r|see in 3d|hear sounds?|smell things|taste (?:food|things)|feel (?:pain|emotions?|the cold)|digest (?:our )?food|(?:form|store) memories|get (?:goosebumps|hiccups|older)`);

/** When a body does it. */
const WHEN = any(String.raw`
  when we(?:['’]re| are) (?:sad|happy|cold|hot|scared|frightened|nervous|embarrassed|bored|tired|hungry|excited)
  when we (?:yawn|sneeze|exercise|run|laugh|chop onions|cut onions|peel onions|get older|get cold|get hot|get scared|stand up)
  when (?:someone else|somebody else|other people|others) (?:yawns?|do|does)
  as we (?:age|get older|grow up)|at all|in the sun|in the cold`);

/** What everybody has or the whole world shares: never what one home or firm may have (mice, damp, meetings). */
const HAS = any(String.raw`
  leap years?|a leap year|leap seconds|seasons|four seasons|the seasons|time zones|different time zones|tides|day and night|night and day|months|12 months|twelve months|seven days in a week|7 days in a week|24 hours in a day|60 minutes in an hour|sixty minutes in an hour
  clouds|rain|snow|wind|weather|lightning|thunder|rainbows|earthquakes|volcanoes|hurricanes|gravity|the moon|the sun|an atmosphere|an ozone layer|continents|oceans|constellations|eclipses|calendars|weekends|weeks|a calendar|clocks|maps|governments|wars|religions|money|numbers|an alphabet|bank holidays
  eyebrows|eyelashes|eyelids|fingerprints|fingernails|toenails|nails|toes|hair|body hair|armpit hair|skin|bones|a skeleton|skeletons|teeth|baby teeth|milk teeth|wisdom teeth|tonsils|an appendix|appendixes|a spleen|a belly button|belly buttons|earlobes|ear ?wax|snot|bogeys|boogers|mucus|tears|blood|blood types|blood groups|two eyes|two ears|two nostrils|two kidneys|two lungs|five fingers|ten fingers|thumbs|a tailbone|tailbones|chins|a chin|nipples|a nose|noses|lungs|kidneys|a liver|emotions|feelings|a conscience|accents|surnames|last names|middle names|different languages|an immune system|hair on our (?:bodies|body|heads?|arms)|reflexes|taste ?buds|dreams|a dominant hand`);

/** What a body cannot do without. */
const NEEDS = any(String.raw`sleep|to sleep|oxygen|to breathe|water|to drink water|food|to eat|to eat food|vitamins|vitamin [abcdek]|iron|protein|fibre|fiber|salt|sunlight|bees|trees|rainforests|the (?:sun|moon|ozone layer|rainforests)|gravity|blood|an immune system|exercise`);

/** What people everywhere keep up. */
const CUSTOMS = any(String.raw`
  shake hands|clap|clap our hands|applaud|say (?:bless you|hello|ok|okay|goodbye|cheese|touch wood|knock on wood|break a leg)(?: when (?:someone|somebody|people) sneezes?)?|knock on wood|touch wood|cross our fingers
  celebrate (?:christmas|easter|halloween|new year|new year['’]s eve|valentine['’]s day|birthdays|diwali|hanukkah|eid)|(?:carve pumpkins|dress up|go trick or treating|wear costumes) (?:for|at|on) halloween|carve pumpkins|(?:hide|paint|have|eat) easter eggs|give (?:gifts|presents) at christmas|give easter eggs|bury our dead|wave goodbye|shake hands when we meet|say bless you when we sneeze|cross our fingers for luck|call it earth|speak different languages|eat meat|drink coffee|measure time|send rockets (?:to|into) space|kiss under (?:the )?mistletoe|have christmas trees|put up christmas trees|eat chocolate eggs at easter|blow out candles|have birthday cakes?
  wear clothes|wear shoes|wear wedding rings|cook food|cook meat|use money|use soap|count in tens|use the 24 hour clock|tell stories|bury the dead|keep pets|drive on the (?:left|right)|change the clocks|put the clocks (?:back|forward)|pay tax(?:es)?|vote|go to school|explore space|go to space|study history|learn history|dance|sing|sing songs|say please and thank you|use calendars`);

/** What nobody can do, and everybody wonders at. "Why can't we sleep?" is no such thing. */
const CANNOT = any(String.raw`
  fly|fly like birds|breathe (?:under ?water|in space)|hear (?:sounds? )?in space|see (?:in the dark|air|the air|the wind|atoms|germs|bacteria|black holes|ultraviolet|infrared|ultraviolet light|infrared light|radio waves|gravity)|tickle ourselves
  live forever|live on (?:mars|venus|the moon|jupiter)|drink (?:sea ?water|salt ?water)|eat grass|digest grass|travel (?:faster than light|at the speed of light|through time|back in time)|go faster than (?:light|the speed of light)|time travel
  (?:feel|notice) the earth (?:spin|spinning|move|moving|turn|turning|rotating)|remember (?:being (?:a baby|babies|born)|our dreams|dreams)|look at the sun|look directly at the sun|regrow (?:limbs|teeth)|see our own eyes move|sneeze with our eyes open|fall off the earth|keep our eyes open when we sneeze|divide by zero|touch the (?:moon|sun|sky)|walk through walls|stop (?:ourselves )?(?:from )?(?:sneezing|yawning|blinking)|hold our breath forever|see in total darkness`);

/** What people have found out, and how it is known. */
const KNOWN = any(String.raw`
  (?:that )?(?:the )?(?:earth|world) is (?:round|not flat|a sphere|spinning|getting warmer)|how old the (?:earth|universe|sun|moon) is|the age of the (?:earth|universe|sun)|how (?:far|far away|hot|big) (?:the )?(?:stars|sun|moon|planets|earth|universe) (?:is|are)|(?:that )?the universe is expanding|(?:that )?(?:dinosaurs|atoms|black holes|dark matter|the big bang) (?:exists?|existed|happened)
  what dinosaurs (?:looked|sounded) like|the moon (?:makes|causes|affects) (?:the )?tides|(?:that )?the earth (?:orbits|goes around|goes round) the sun|(?:that )?gravity (?:exists|is real)|the speed of light|how old (?:fossils|rocks|trees) are|what is inside the earth|what['’]s inside the earth|what (?:the )?(?:stars|sun) (?:is|are) made of|when we(?:['’]re| are) (?:full|thirsty|hungry)`);

/** What is made for everybody, not by one kitchen or firm. */
const MADE = any(String.raw`paper|glass|electricity|nuclear power`);

/** How people came to be, and what they first did. */
const DID = any(String.raw`
  evolve|evolve from (?:apes|monkeys|fish)|start (?:wearing clothes|using (?:money|fire|tools)|walking on two legs)|learn to (?:talk|speak|count|make fire|walk on two legs)|discover (?:fire|electricity|gravity|dna|penicillin|dinosaurs|america|germs|atoms)
  invent (?:the wheel|writing|money|language|numbers|time|zero)|(?:first )?(?:land on|go to|get to|walk on) the moon|lose our (?:tails|fur|body hair)|build the pyramids|create calendars|domesticate (?:dogs|cats|horses)|stop going to the moon|go back to the moon`);

const PART = any(String.raw`eyes?|ears?|noses?|brains?|minds?|hearts?|lungs?|skin|bones|muscles|blood|stomachs?|tumm(?:y|ies)|livers?|kidneys?|immune systems?|digestive systems?|nervous systems?|bod(?:y|ies)|memory|memories|senses|taste ?buds|tongues?|vocal cords|joints|lymphatic system|circulatory system|body clocks?|hair|nails`);
/** What a part of every body does when nothing is wrong with it: never hurt, ache, itch or fall out. */
const PART_DOES = any(String.raw`
  work|function|heal|see|hear|see colou?rs?|adjust to the dark|beat|pump blood|store memories|make memories|form memories|dream|grow|digest food|fight (?:germs|infections?|viruses|disease)|control (?:our|the) (?:body|bodies)|keep (?:our )?balance|make (?:blood|sounds)|(?:go )?wrinkly? in (?:the )?(?:water|bath)|wrinkle in (?:water|the bath)|go pruney in (?:water|the bath)|need sleep|need oxygen|need water
  heal (?:cuts|wounds|itself|themselves)|tan in the sun|smell|smell things|taste|taste food|sweat|(?:pop|hurt|pop and hurt) on (?:planes|a plane|aeroplanes|airplanes)|pop|rumble|growl|regulate temperature|get rid of toxins|cool down|keep warm|change colou?r in the sun|tan|repair (?:itself|themselves)|process information|use (?:energy|oxygen|sugar)`);
const SKY = any(String.raw`planet|solar system|galaxy|universe|sun|moon|atmosphere|star`);

const NOT = any(String.raw`can['’]?t|cannot`);
/** What is done to everybody, by things of no one's own: "onions", never "the onions". */
const TO_US = any(String.raw`
  (?:do|does) (?:chopping |cutting |peeling )?(?:onions?|an onion) make us cry|does (?:spicy|hot) food make us sweat|do (?:chillies|chilies|chilli peppers) make us sweat|does (?:spicy food|chilli|chili) burn our (?:mouths?|tongues?)
  does (?:music|sad music) (?:make us (?:feel|happy|sad|emotional|cry|dance)|give us (?:goosebumps|chills))|does (?:tickling|being tickled) make us laugh|does (?:fear|being scared) make us (?:shake|sweat|shiver)|does (?:exercise|running) make us sweat|does (?:darkness|the dark) make us sleepy|does (?:bright light|sunlight) make us (?:squint|sneeze)|does spinning make us dizzy|does (?:caffeine|coffee) (?:keep us awake|wake us up)|does (?:exercise|laughing|chocolate|sunshine|sunlight) make us (?:happy|happier|feel good)|does cold (?:weather )?make us shiver
  does the moon (?:follow us|affect us|always show us the same (?:side|face))|do (?:mosquitoes|mosquitos|wasps|bees) (?:bite|sting) us|do (?:vaccines|antibodies|white blood cells) protect us|does (?:the ozone layer|the atmosphere|skin|an immune system) protect us|does (?:the sun|sunlight) (?:keep us warm|give us (?:energy|vitamin d|light)|burn us)
  do (?:trees|plants) (?:help us|help us breathe|give us oxygen)|do (?:bees|worms) help us|does gravity (?:keep us on (?:the ground|earth|the earth)|hold us down|pull us down)|do (?:germs|viruses|bacteria) make us (?:ill|sick)|does sleep help us`);

const SENTENCES = [
  // "Why do we yawn when we are tired?", "Why do we have leap years?", "How do we know the Earth is round?"
  `why do we (?:actually |really )?${DOES}(?: ${WHEN})?`,
  `how do we (?:actually |really )?${HOW}`,
  `why do we (?:actually |really )?have ${HAS}`,
  `(?:when|how often) do we have (?:leap years?|a leap year|eclipses)`,
  `why do we (?:actually |really )?${CUSTOMS}`,
  `why do we (?:actually |really )?need ${NEEDS}(?: to (?:live|survive))?`,
  `do we (?:actually |really )?(?:need (?:an appendix|sleep|bees|the moon|to sleep)|only use (?:10%|10 percent|ten percent|10 per cent|ten per cent) of our brains?)`,
  `why ${NOT} we (?:actually |really )?${CANNOT}`,
  `why don['’]?t we (?:fall off the earth|(?:feel|notice) the earth (?:spin|spinning|move|moving|turn|turning|rotating)|remember (?:being (?:a baby|babies|born)|our dreams|dreams))`,
  `(?:can|could|will) we (?:ever |really |actually )?(?:live forever|live on (?:mars|venus|the moon)|travel (?:faster than light|at the speed of light|through time|back in time)|time travel|bring back (?:dinosaurs|mammoths|the dodo|extinct animals)|live without (?:bees|the moon|the sun|sleep|water|trees))`,
  `how (?:do|did|can) we (?:actually |really |even )?know ${KNOWN}`,
  `how do we make ${MADE}`,
  `how (?:do|can) we (?:stop|slow down|slow|prevent|fight) (?:climate change|global warming|deforestation|plastic pollution|ocean pollution)`,
  `how do we (?:measure|predict|detect) (?:earthquakes|the weather|hurricanes|tornadoes|tsunamis|volcanic eruptions|eclipses|black holes|time|gravitational waves|the speed of light|the distance to (?:the )?(?:stars|moon|sun))`,
  `(?:how|when|why) did we (?:first |actually |really )?${DID}`,
  `did we (?:first |actually |really )?(?:evolve from (?:apes|monkeys|fish)|(?:land on|go to) the moon)`,
  `where (?:did|do) we (?:come from|originate)|are we (?:really )?(?:alone in the universe|living in a simulation|made of (?:stardust|star dust|atoms|stars)|still evolving|related to (?:monkeys|apes|bananas|neanderthals))`,
  `what are we made (?:of|from)|why are we (?:here on earth|ticklish|attracted to (?:sugar|music)|afraid of (?:the dark|spiders|snakes|heights)|scared of (?:the dark|spiders|snakes|heights)|taller in the morning)`,
  `how (?:many (?:bones|muscles|teeth|senses|organs|chromosomes|genes|taste ?buds|ribs|brain cells)|much (?:blood|skin)) do we have(?: in our (?:body|bodies|hands|feet|heads))?`,
  `how many hours of sleep do we need|how much (?:sleep do we need|dna do we share with (?:bananas|chimps|chimpanzees|monkeys))`,
  `how (?:many times|often|much) do we (?:blink|breathe|dream|sweat)(?: (?:in|every|per|a) (?:a )?(?:day|night|minute))?`,
  `how many (?:breaths do we take|times do our hearts beat|hairs do we lose) (?:in a|a|per|each|every) (?:day|minute)`,
  `how long can we (?:live|survive) without (?:food|water|sleep|air|oxygen)`,
  `what happens (?:to (?:our (?:${PART})|us) )?(?:when|if) we (?:sleep|dream|sneeze|yawn|blush|age|breathe|exercise|hiccup|laugh|cry|stare at the sun|look at the sun|eat too much sugar|break a bone|get (?:a fever|goosebumps|older|scared|hungry)|don['’]?t sleep|stop sleeping|don['’]?t drink water|fall asleep|go to space|hold our breath)`,
  `what would happen if we (?:stopped sleeping|never slept|had no (?:moon|sun|gravity|bees|bones|trees)|lost the (?:moon|bees|sun)|fell into a black hole)`,
  `what (?:do|does) (?:our (?:kidneys?|livers?|spleens?|appendix|lungs|brains?|hearts?|skin|immune systems?|pancreas|white blood cells) do|dreams tell us|fossils tell us|dna tell us)`,
  // "How do our eyes work?", "Why is our blood red?", "How old is our solar system?"
  `how (?:do|does) our (?:own )?${PART} ${PART_DOES}`,
  `why (?:do|does) our (?:ears pop(?: (?:on|in) (?:planes|a plane|aeroplanes|airplanes|tunnels))?|stomachs? (?:rumble|growl)|tumm(?:y|ies) (?:rumble|growl)|hearts? beat(?: faster when we(?:['’]re| are) (?:scared|nervous|excited))?|(?:fingers?|skin|toes|fingers and toes) (?:(?:go|get) wrinkly|wrinkle|prune|go pruney) in (?:water|the bath)|voices? (?:break|sound different (?:on recordings|recorded|when recorded))|bodies (?:need (?:sleep|water|salt|oxygen|food)|ache after exercise)|teeth chatter(?: in the cold| when we(?:['’]re| are) cold)?|eyes water when we yawn|brains? (?:need sleep|dream|forget)|(?:hair|nails) (?:keep growing|grow)|hair (?:go|goes|turn|turns) (?:grey|gray))`,
  `why (?:is|are) our (?:blood red|veins blue|brains? wrinkly|fingerprints unique|body temperature 37(?: degrees)?|fingers different lengths|planet (?:round|called earth|tilted)|galaxy called the milky way|solar system flat|moon (?:grey|round))`,
  `what (?:is|are) our (?:blood|bones|${SKY}|teeth|nails|hair|bodies|eyes|brains?) made (?:of|from)|what colou?r is our (?:blood|sun)`,
  `how (?:old|big|large|hot|far across|wide) is our (?:${SKY}|species)|how (?:did|was) our ${SKY} (?:form|formed|made|begin|start)|(?:where|what) is our ${SKY}|how many (?:planets|stars|moons) (?:are|are there) in our (?:solar system|galaxy|universe)|what is at the cent(?:re|er) of our (?:galaxy|planet|solar system)|what is the (?:biggest|largest|smallest|hottest|coldest) planet in our solar system`,
  `(?:why|how|what) ${TO_US}`,
  `how much of our (?:body|bodies|brains?|planet|dna) (?:is (?:made of )?water|do we use|is covered (?:by|in) water|is ocean)`
];

const EVERYDAY = new RegExp(`^(?:${SENTENCES.join('|')})$`, 'u');

/** True if every word of `question`, tidied (tidy in saved.mjs), is one of the sentences here: its "we", "us" or "our" is everybody. */
export const everyday = (question) => EVERYDAY.test(question);
