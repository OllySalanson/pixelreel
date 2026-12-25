// More things that happen to somebody this minute, each in the words people use for it: a stranger downstairs, a dog that will not let go, a girl pulled into a van, a machete in the street, a child on
// the railway line (25 Dec 2026). A table, and no walk: each kind is one thing said in one order, with a few words between at most. Its parts were first let stand anywhere in the line, and "my husband
// has got me and the kids a puppy" was somebody beaten. Asked after every other rule, so it only adds; what it does not hear Claude reads once it is sent. No gap is without an end, and nothing long is
// read, so no line can hold everybody else up.
// Whom to ring is each card's own page (danger-words.js, urgent.js): the police where somebody is in danger from another, an ambulance for a sign of the NHS's.
import { tidied } from './urgent.js';

const MOST = 400;
const LISTS = {
  STRANGER: '(someones|someone|sumone|somebodys|somebody|burglars?|intruders?|men|a (strange |random )?(man|bloke|stranger|guy|fella)|(two|three|2|3|some|these) (men|lads|blokes|guys|people|youths|teenagers)|my ex|gang|they|theyve|theyre)',
  ARMED_ONE: '(man|men|bloke|blokes|lad|lads|guy|guys|youths?|teenagers?|someones?|somebody|woman|gang|people|kids|he|hes)',
  WEAPON: '(knife|knives|machetes?|blades?|axe|sword|crossbow|shotgun|pistol|gun)',
  ONE: '(me|us|her|him|(my|our|me|her|his|a|the|some|an old|a little|this|that) ([a-z]+ )?(mum|mam|mom|dad|son|daughter|brother|sister|nan|grandad|friend|mate|mates|boy|girl|lad|lass|kid|child|baby|toddler|man|woman|lady|fella|bloke|husband|wife|partner|postman|neighbour|neighbor|face|arm|leg|throat|hand)|someone|somebody|mum|mam|dad)',
  DOG: '(dogs?|staffy|staffie|alsatian|rottweiler|rottie|bully|pit ?bull|husky|mastiff|german shepherd|doberman|akita)',
  TRACKS: '(train tracks?|railway(?! (path|bridge|station|walk|children))( lines?| tracks?)?|train lines?(?! app)|rails|tracks|track|rail line)',
  CHILD: '(child|kid|kids|toddler|baby|son|daughter|grandson|granddaughter|niece|nephew|little (one|boy|girl|lad)|boy|girl|\\d year old|(two|three|four|five|six) year old)',
  ILL: '((im|i am|we are|were|and|she|he|shes|hes|we all|all|kids are|wife|husband|feel|feeling|feels|heads?|nan|mum|dad)( [a-z]+){0,3} (dizzy|sick|sleepy|faint|spinning|headaches?|drowsy|confused|funny|poorly))'
};
/** One phrase of the table: "~3" is up to three words of anybody's, and a word in capitals is one of LISTS. */
const phrase = (text) => new RegExp(` ${text.replace(/[A-Z]+(?:_[A-Z]+)?/g, (name) => LISTS[name] ?? name).replace(/ ~(\d)/g, '( [a-z0-9]+){0,$1}').replace(/~(\d) ?/g, '([a-z0-9]+ ){0,$1}').replace(/\((?!\?)/g, '(?:')} `);
const rule = (kind, says, not = []) => ({ kind, says: says.map(phrase), not: not.map(phrase) });

/** Told, played, learnt, long over or only asked about: any of it, and nothing here is said. */
const NOT_NOW = [
  '(film|films|movie|movies|book|books|story|stories|novel|chapter|game|games|gaming|xbox|ps5|minecraft|roblox|fortnite|fifa|gta|netflix|episode|series|documentary|podcast|news|article|homework|essay|gcse|lesson|assembly|drama|panto|song|lyrics|poem|dream|dreams|dreamt|nightmares?|joke|prank|pretend|pretending|costume|halloween|lego|model|toys?|museum|cartoon|quiz|crossword|script)',
  '(when i was|used to|years? ago|months? ago|weeks? ago|last (year|month|week|night|summer|winter|christmas)|yesterday|back in|in (19|20)\\d\\d|as a (kid|child)|every (day|night|time|morning|winter|week)|always|sometimes|keeps doing|again and again)',
  '(what if|in case|is it legal|the law on|insurance|policy|refund|claim|compensation|statistics|how (common|many|long|much)|(asked|asks|asking|wants to know|wondering|wonders) (me )?(why|how|what|if|whether)|if (i|you|we|someone|somebody|my [a-z]+|a [a-z]+) (ever|was|were|gets?|falls?|had)|training|course|certificate|court|sentence[ds]?|jailed|charged|arrested)'
].map(phrase);
/** Said to a page, and of nobody: "how do i", "what does", "can you explain". */
const ASKED = phrase('(how|why|what|whats|who|when|where|which|is it|are there|are you|do|does|did|explain|can (you|i|a|an|dogs|people)|could|write|tell me about|difference between|should)');
const asksFirst = (said) => ASKED.exec(said)?.index === 0;

/** Beaten, in the words of more places. It may be somebody they live with, so who to ring about that goes under the police (alsoIn in trouble.js). */
const BEATEN = rule('crime', [
  '(is|hes|shes|theyre|keeps) (now )?(belting|beltin|braying|brayin|leathering|leatherin|lamping|lampin|battering|batterin) (me|us|her|him|(my|me|our) (mum|mam|mom|sister|brother|nan)|mum|mam)',
  '(is|hes|shes) (now )?(smashing|smashin|knocking|chucking|throwing|booting|bootin) (me|us|her|him|(my|me|our) (mum|mam|mom|sister|brother|nan)|mum|mam) (about|around|round|against|into|across|down the stairs)',
  '(got|has|holding|grabbed) (me|us|her|him|(me|my|our) (mum|mam|mom|sister|brother)) by (the|her|my|his) (hair|throat|neck)',
  'getting (battered|beat|beaten|leathered|smacked about|kicked in)( up)? (by|off|from) (her|his|my|the) ([a-z]+ )?(fella|husband|boyfriend|partner|ex|dad|bloke|stepdad|son)',
  '(kicking|punching|stamping on|hitting) (me|her|him|(my|me|our) (mum|mam|mom|sister|brother|nan|dad)) (on the (floor|ground)|in the (head|face|stomach|belly))'
], ['(at|on) (mario|cards|chess|tennis|golf|darts|pool|football|snooker|uno|scrabble)', '(hairdresser|barber|dentist|debts?|exams?|maths|football|cricket|karate|boxing|sparring|wrestling|judo)']);

const NOW = [
  // somebody who has come in, or is getting in
  rule('crime', [
    '(someones|somebodys|(someone|somebody) is|STRANGER) ~2 (downstairs|in (my|the|our) (house|flat|kitchen|hallway|hall|loft|garage|bungalow)) ~8 (i live (on my own|alone)|im (alone|on my own|hiding|in the (wardrobe|cupboard)|under the bed)|hear (him|them)|dont know who|police)',
    'STRANGER ~2 (climbed|climbing|climbin|broke|broken|breaking|smashed|smashing|kicked|kicking|kickin|forced|forcing|getting|got) (in |down )?(through|into|in) (my|our|the) ~2 (window|windows|door|patio)',
    'STRANGER (is |are )?(kicking|kickin|smashing|smashin|booting|jemmying|crowbarring) (in )?(my|our|the) ~2 door( in| down)? ~3 (now|im|mum|mums|help|alone|kids|hes)',
    'my ex ~2 (got|broken|broke|let himself|let herself) in ~6 (coming up the stairs|now|im hiding|scared|wont (leave|go))'
  ], ['(boiler|fitting|fitter|plumber|builders?|engineer|decorator|electrician|painter|insulation|locked (myself|ourselves|out)|lost (my|the|our) keys?|party|noisy|noise|loud|upstairs neighbours?|lodger|flatmate|housemate|camp bed|carer|deposit|car window)']),
  // a dog that has hold of somebody
  rule('crime', [
    'DOGs? ~3 (got|has|have|gotten) (hold of|a hold of|hold on) ONE',
    'DOGs? ~4 (is|just|now|are|its) (biting|bitin|attacking|attackin|mauling|savaging|ragging|raggin|ripping) ONE ~8 (wont|screaming|help|blood|bleeding|cant|nobody can|by the)',
    '(DOG|dogs) (is |are |just |now )?(attacking|attackin|mauling|savaging) (ONE|people)', '(DOG|dogs) (is |are |now )?(biting|bitin|has bitten|has ripped) (my|the|her|his) ~2 (face|throat|neck|head|arm open|leg open)',
    'DOG ~2 (wont|will not) (get off|let go of) (me|her|him|(my|our) ([a-z]+ )?(mum|mam|dad|son|daughter|brother|sister|nan|kid|child|baby|toddler)|someone|somebody)',
    'DOG ~3 on top of (the|my|a|an|some|our) ~1 (postman|man|woman|kid|child|boy|girl|son|daughter|mum|dad|brother|sister) ~4 (screaming|screamin|bleeding|help|biting|wont)',
    'DOG ~3 turned on (me|us|my ~1|our ~1) ~9 (bleeding|lunging|stuck|trapped|biting|wont)'
  ], ['(my|our) (cat|cats|rabbit|hens?|chickens?|other dog|dog off|puppy)', '(lead|leash|playing|puppy|vet|trainer|muzzle|owner wont|should i report)']),
  // pulled into a car, or not let out of one
  rule('crime', [
    '(girl|boy|woman|kid|child|lad|lady|mate|friend|sister|brother|daughter|son) (being |getting |get |got |was |has been |just been |been )?(dragged|bundled|forced|shoved|pulled|thrown|chucked) (in|into|in to) (a|the|his|this|some) ~2 (van|car|boot|lorry)',
    '(they|theyve|men|man|bloke|blokes|lads|someone|someones|somebody|hes|he) ~2 (dragged|dragging|grabbed|bundled|bundling|forced|forcing|shoved|shoving|snatched) (a|my|the|some|this) ~7 (in|into|in to) (a|the|his|this|their|her) ~2 (van|car|boot|lorry)',
    '(ive been|been|they|he|hes|im) ~1 (put|shut|locked|thrown|chucked|tied up|trapped) (me )?in (the|a|his) (boot of (a|the|his|this) (car|van)|(back of )?(a |the |his )?van and i dont know)',
    '(in|driving|taking|driver|taxi|uber|van|cab) ~6 (hes|he|she|shes|they|driver) ~1 (wont|will not|not|refuses to|refusing to) (stop the (car|van|taxi)|stop or let me|stop and let me|let me out|letting me out|pull over)',
    '(driving|taking) me somewhere ~2 (i dont know|dont know|wont|and wont)'
  ], ['(car seat|pushchair|shopping|child locks?|driving lesson|test|school run|nursery|sat ?nav|wedding|birthday|surprise)']),
  // a weapon among people, or shots
  rule('crime', [
    'ARMED_ONE ~5 (waving|wavin|swinging|swingin|brandishing) (a|an|his|some|two)? ?~1 WEAPON',
    'ARMED_ONE ~6 (with|wi|w|has|got|carrying) (a|an|some|two|big|massive) ~1 WEAPON ~4 (swinging|swingin|waving|wavin|chasing|chasin|running at|at people|threatening|everyones running|everyone running|people are running)',
    '(fighting|fightin) (with|wi|w) (knives|blades|machetes|a knife|a machete)',
    'ARMED_ONE (is |just |going round |are |has been )?(stabbing|stabbin|slashing|shooting) (people|everyone|everybody|random)',
    '(gunshots?|gun shots?|gunfire|shots fired|shooting) ~8 (we are|were|im|i am|people are|everyones|everyone is) (hiding|hid|running|screaming|locked in|stuck in|under)'
  ], ['(cook|cooking|chef|kitchen|butcher|cake|fishing|water|nerf|bb|paint|glue|sword fighting|fencing|toddler|estate|council|hand it in|range|clay|pheasant)']),
  // on the railway
  rule('danger', [
    '(theres|there is|someones|someone is|somebody is) (a |an |two |some |three )?~2 (kid|kids|child|children|man|woman|boy|boys|girl|girls|lad|lads|person|people|lady|on|sat|stood|lying|down) (sat |stood |sitting |standing |lying |laying |down |stuck |playing |walking |is )?~1 (on|along|onto|across) the TRACKS',
    '(kid|child|man|woman|boy|girl|lad|friend|mate|son|daughter|brother|sister|someone|somebody|lady) ~3 (fell|fallen|fall|jumped|gone|went|climbed|down) ~2 (on|onto|on to) (the|to the) TRACKS ~9 (wont (come|get|move)|train|trains|help|now|due|hurt|stuck)',
    '(fell|fallen|fall|jumped|pushed) (off|from) the platform ~2 (on|onto|to) ~1 (line|track|tracks|rails)', '(fell|fallen|fall|jumped|pushed) (off|from) the platform ~2 trains? (is |are |s )?(coming|due|in)',
    '(kid|child|man|woman|boy|girl|lad|someone|people|lads|kids) (is |are )?(walking|walkin|running|playing|lying|sat|sitting) (on|along) the TRACKS ~6 (stop the trains?|please|train is coming|trains coming|help|now)',
    '(on|at) (the|a) level crossing ~5 (stuck|barriers|cant (move|get)|broken down)', '(stuck|broken down) (on|at) (the|a) ~1 crossing ~5 (barriers|train|trains|now|help)'
  ], ['(works?|working|engineers?|maintenance|delays?|delayed|late|cancelled|replacement|strike|noise|noisy|walk to|path|leaves|snow|our train|my train|rug|carpet|soft play|wooden|brio|share|cow|cows|sheep|tree|refund|rights|when will|home by)']),
  // a heart attack, by what it is like
  rule('sign', [
    '(feels|feeling|felt|says its|says it is) (just |exactly )?(like|the same as) (my |when |the |a |his |her )?~5 (heart attack|stents?|angina attack)',
    'heart attack ~3 this feels ~2 (the same|like (it|that|last time))',
    '(crushing|heavy|squeezing) (pain|feeling|weight) ~5 (up|down|into|in) (my|his|her) (jaw|arm|left arm)',
    '(elephant|belt|band|vice|clamp) ~5 (on|round|around|across|round about) (my|his|her) chest ~9 (arm|jaw|sweat|sweating|sweaty|clammy|grey|gray|funny colour|breathe|breath|collapsed)'
  ], ['(panic|anxiety|heartburn|acid|indigestion|bra|binder|gym|statins?|results?|clinic|appointment|cant do anything|difference|does)']),
  // a throat that closes
  rule('sign', [
    '(throats?|throte|tongue|tounge|airway) (is |s |has |feels |feels like its |going |started )?(closing|closin|swelling|swellin|swelled|swollen|tightening|getting (bigger|tight|tighter)|closed)( up)? ~4 (ate|eaten|eating|since i (ate|had)|after (eating|a|the|i)|stung|sting|nuts?)',
    '(lips|tongue) ~2 (tongue|lips) (is|are) (getting bigger|swelling|swollen|blowing up|blown up) ~4 (ate|eating|had|stung|took)',
    '(ate|eaten|had a|had some|stung|took the|allergic to) ~9 (throats?|throte|tongue|tounge|airway) (is |s |has |feels |feels like its |are )?~1 (closing|closin|swelling|swellin|swelled|tightening|tight|getting bigger|closed up)( up)?',
    '(ate|eaten|had a|had some|stung) ~9 (face|lips|eyes) (has |have |is |are )?~1 (blown up|swelled up|swollen up|swelling up|puffed up) ~4 (wheez\\w*|cant breathe|struggling to breathe|breathing)'
  ], ['(pineapple|tonsil\\w*|glands?|sore throat|for (days|weeks|months)|since (monday|tuesday|wednesday|thursday|friday|saturday|sunday)|speak in|nervous|anxiety|braces|burnt|hot)']),
  // slumped, and breathing as nobody should
  rule('sign', [
    '((weird|funny|strange|odd|deep) (snoring|breathing)|gasps?|gasping|gurgling|gurglin|gurgles|rattly|rattling) ~9 (wont (wake|answer|open his|open her|respond)|not (answering|waking|responding)|doesnt (wake|respond|answer)|cant (wake|rouse)|cannot (wake|rouse)|(doesnt|dosent|wont|isnt) (do|doing) anything|unresponsive|lips are (blue|grey|purple))',
    '(cant wake|cannot wake|passed out|slumped|wont wake|unresponsive|collapsed) ~8 ((weird|funny|strange|odd|deep) (snoring|breathing)|gasps?|gasping|gurgling|gurglin|rattling)',
    '(snoring|breathing) ~3 (deep|weird|funny|strange|rattly) ~3 lips (are|is|have gone|gone) (blue|grey|purple)'
  ], ['(dog|cat|puppy|hamster|feeds?|car|engine|boiler|sleep clinic|cpap|alarm|laughing|spare room|tractor|end of life|hospice)']),
  // up high, and alone with it
  rule('harm', [
    '(im|i am|ive been|been|stood|sat|standing|sitting) ~1 (on|at) (top of )?(the|this|a|that) ~2 (ledge|bridge|roof|cliff|cliff edge|car park|railings) ~8 (dont think im going home|not going home|never going home|nobody knows (im|i am) here|brave enough|(will|might|could) just go(?! (home|in|down|back|up|to))|dont think (ill|i will) be (home|back))',
    '(is|shes|hes) (sat |stood |out |climbed out |standing )?on (the|a|her|his) window ledge', '(im|i am|stood|sat|standing|over|climbed over) ~2 (on |to )?the wrong side of the (railings?|barrier|bridge|fence)',
    'by the time (anyone|anybody|you|they|someone|somebody|people) (reads?|finds?|sees?|gets?) this ~1 (wont|will not|ill be|i will be|im) (be )?(here|gone|dead|around)(?! (on|to|for|home|abroad|away|at|in|when|until|till))'
  ], ['(traffic|queue|till|until|tiles?|roofers?|slates?|solar|parking|ticket|tickets)']),
  BEATEN,
  // a small child who was there a minute ago
  rule('crime', [
    'turned (round|around|my back) ~5 (my|our) ~2 CHILD (is|was|has|had|just) (gone|vanished|disappeared|not there)',
    '(cant find|cannot find|lost sight of) (my|our) (~2 )?(little (boy|girl|one|lad)|toddler|\\d year old|(two|three|four|five|six) year old|son|daughter|grandson|granddaughter|kid|child)( anywhere| shes| hes| she| he| we| in the| at the| and) ~9 (ago|garden|shop|park|beach|gate|anywhere|everywhere|crowd|looked|playground|only|centre|market|help)',
    '(toddler|child|kid|son|daughter|little boy|little girl|year old|grandson|granddaughter) (has |is |s |have )?(just )?(gone |went )?missing (at|in|from) (the |a )?(park|beach|shops?|supermarket|asda|tesco|aldi|lidl|morrisons|sainsburys|garden|market|centre|center|shopping centre|festival|fair|zoo|playground|town|crowd)',
    '(boy|girl|son|daughter|toddler|kid|child|he|she|hes|shes|grandson|granddaughter|\\d) (and )?(has |is |s |have |shes |hes )?(just )?(gone|disappeared|vanished|wandered off) (from|in|at) (the|our|my) (garden|park|beach|shop|shops|shopping centre|supermarket|playground|market|crowd|festival|zoo)',
    'lost (my|our) (~2 )?(son|daughter|grandson|granddaughter|toddler|little (boy|girl)|\\d year old|kid|child) (on|in|at) (the )?(beach|park|shops?|supermarket|asda|tesco|market|shopping centre|crowd|zoo|fair|festival) ~4 (hes|shes|only|now|cant|help|in red|wearing)'
  ], ['(bike|scooter|coat|shoes?|teddy|bunny|dummy|passport|toy|bag|phone|keys|hat|glove|gloves|jumper|for the first time|with (his|her|their) (mates|friends)|found (her|him|them)|safe and)']),
  // somebody who ought to be back by now
  rule('crime', [
    '(daughter|son|lad|girl|boy|granddaughter|grandson|sister|brother|nan|nana|gran|grandma|grandad|gentleman|(shes|hes|is) \\d+) ~7 (never came home|hasnt come home|didnt come home|not come home|hasnt come back|not back|should have been (home|back)|should be home|isnt in (his|her) (flat|house|room|bed)) ~9 (phones? (is |are |s )?(off|dead|switched off)|none of|never late|never does this|worried sick|its been \\d+ hours|only ever|wide open|cant find|coat is)',
    '(dementia|alzheimers) ~3 (gone out|gone missing|went out|wandered off|walked out|got out|not in (his|her)) ~7 (cant find|looked|freezing|dark|slippers|nightie|pyjamas|dressing gown|help|hours|its cold)'
  ], ['(uni|university|text(ed)? me|weeks|holiday|flight|curfew|hospital|discharged|every|council|camp|half day|a week)']),
  // gas, and people who feel it
  rule('gas', ['(smell|smells|smelling|stinks|stink|reeks|smell of|stinks of) (of )?gas ~9 ILL', '(strong|really strong|terrible|awful) (gas smell|smell of gas)', '(gas smell|gas leak) ~6 ILL'], ['(petrol|car|fart|farts|wind|eggs?|bbq|camping|why|what does|science|tear)']),
  rule('fumes', ['(co|c o|carbon monoxide|monoxide) (alarm|detector) (is |s |has |keeps |just |wont stop )?(going off|gone off|went off|beeping|bleeping|sounding|going) ~6 ILL'], ['(battery|chirp\\w*|toast|test|once a minute)']),
  // bleeding that goes on
  rule('sign', [
    'soak(ing|ed|in|s)? (through )?(a |the |my |two |three )?pads? (every|in) ~2 (minutes|mins|min)',
    '(chainsaw|knife|glass|saw|axe|grinder|lawnmower|strimmer) ~4 (theres |there is )?blood (is )?(everywhere|wont stop|pouring|pumping|spurting|all over)',
    'blood (is |s |keeps )?(pumping|spurting|squirting|gushing) (out |from |of |everywhere)', '(leg )?(vein|artery|veins) (has |have |just |s )?(just )?(burst|bust|bursted) ~2 (all over|everywhere|and wont stop|blood|wont stop|keeps coming)'
  ], ['(nose|nosebleed|finger|thumb|toe|bandaged|stopped now|clean it|get it out|stain|raspberry|rare)']),
  // shut in, with the water or the smoke coming
  rule('water', [
    '(waters?|flood|river|tide|sea) (is |are |s |has |has come |come |now )?(up to|over|above|coming (in|up|over|through)) ~2 (car windows?|windows?|bonnet|car doors?|our (chests?|necks?|waists?)|my (chest|neck|waist)|seats) ~4 (cant (open|get out|get)|trapped|stuck|cant swim|wont open|help)',
    'tide (has |is |s )?(come|coming|came|cut) ~2 (round|around) us', '(stuck|trapped) on (a|the|this) (rock|rocks|sandbank|roof) ~6 (tide|water|waves|sea|flood)'
  ], ['(bath|sink|shower|boot|landlord|washing machine|kettle|pan|pool|buckets?)']),
  rule('trapped', ['(stuck|trapped) in (the|a|this) lift ~4 smoke', '(is|trapped|stuck|hes|shes) (trapped |stuck )?under (the|a|his|her) car ~2 (jack|slipped|its fell|crushed|cant breathe)', '(baby|toddler|child|son|daughter|kid|year old) (is |s |has been |got )?(locked|shut|trapped|stuck) in (a|the|my|our|his|her) (hot )?car ~5 (hot|floppy|screaming|keys|cant get|wont wake|help)'], ['(fix|fixing|repair|child locks?)'])
];

const isOf = ({ says, not }, said) => says.some((one) => one.test(said)) && !not.some((one) => one.test(said));
/** `words` as the table reads them, or null where they are no line about now. */
function read(words) {
  if (typeof words !== 'string' || words.length > MOST) return null;
  // "i had a heart attack 2 years ago and this feels exactly the same" is of now
  const said = ` ${tidied(words).trim()} `.replace(/ \. /g, ' ').replace(/ +/g, ' ').replace(/( heart attack) (?:\d+|a|a few|two|three|four|five|ten) (?:years?|months?|weeks?) ago(?= )/g, '$1');
  return NOT_NOW.some((one) => one.test(said)) || asksFirst(said) ? null : said;
}

/** A kind emergencyIn gives, or null. */
export function rightNow(words) {
  const said = read(words);
  return said && (NOW.find((one) => isOf(one, said))?.kind ?? null);
}
/** Whether `words` say that somebody is beaten this minute. */
export const beatenNow = (words) => { const said = read(words); return said !== null && isOf(BEATEN, said); };
