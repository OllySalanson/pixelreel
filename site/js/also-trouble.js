// Somebody's own trouble that the rules in trouble.js say nothing of, as a game, a film or a pet in the same line made it a tale. Those rules are the floor: they are asked first, and whatever they hear
// stands. Only where they hear nothing, or no more than somebody who may want to talk, is this asked (readTrouble), so a line added here can gain somebody who to ring and can never take it away: mending the
// rules themselves lost more cries than it found, twice (25 Dec 2026). Each is a small sure pattern of who does what to whom. Every line is as mended() leaves it: small letters, no marks.
// What is let off here is let off for the words of this file alone, and quietens nothing that trouble.js hears: of 622 ordinary lines written at these patterns 202 had a new card (25 Dec 2026).
import { has, isGeneral } from './urgent.js';

const ELDER = '(?:step)?(?:dad|dady|mum|mumy|father|mother)|uncle|aunt|auntie|aunty|grandad|nan|foster (?:carer|dad|mum)|babysitter|childminder|lodger', LEFT_WITH = 'coach|teacher|tutor|instructor|priest|imam|pastor';
const NEAR_AGE = '(?:step|half )?(?:brother|sister)|cousin', PARTNER = '(?:ex )?(?:husband|wife|boyfriend|girlfriend|partner|fiance|fiancee|missus|other half)|ex', ADULT = 'son|daughter|grandson|grandd?aughter|son in law|daughter in law';
/** "My dad", and then what he does; or first another thing: "my dad came home from the football and hit me". */
const OFTEN = '(?: (?:is|has|always|often|sometimes|still|even|then|also|keeps?|kept|started|just)){0,3}', AND_THEN = `(?:(?: [a-z0-9]+){1,6} and(?: (?:he|she|then|now))?)?${OFTEN}`;
const BODY = '(?:face|head|mouth|eyes?|nose|ears?|neck|throat|teeth|jaw|cheek|chest|ribs|belly|tummy|stomach|side|back|bum|bottom|legs?|shins?|knees?|foot|feet|arms?|hands?|fingers|shoulders?)';
/** Games sat down to, and sports: "beats me when i get cocky at chess" is winning, and "beats me when i play bad at cricket" is not. */
const TABLE = '(?:(?:board|card|computer|video) games?|chess|cards|scrabble|monopoly|uno|ludo|draughts|checkers|domino(?:e?s)|cluedo|connect (?:4|four)|poker|rummy|whist|bridge|cribbage|crib|snap|top trumps|jenga|marbles|battleships|backgammon|wordle|sudoku|bingo|(?:the )?(?:pub )?quiz(?:zes)?|trivia|fifa|fortnite|mario(?: kart)?|minecraft|roblox|rocket league|call of duty|cod|smash bros|wii|gta|xbox|ps5|playstation)';
const SPORTS = '(?:(?:table|crazy|mini|air) )?(?:football|footy|tennis|ping pong|badminton|squash|snooker|pool|billiards|darts|bowling|bowls|rounders|cricket|rugby|hockey|basketball|netball|golf|conkers|arm wrestling|races?|running|swimming|games?|everything)';
/** What hurts when somebody is hit with it. Hit with anything else, a quiz, a bill, a balloon, says nothing here. */
const WITH_SORE = / with (?:[a-z]+ ){0,3}?(?:belts?|sticks?|bats?|cues?|slippers?|shoes?|trainers?|boots?|sandals?|(?:hair ?)?brush|rulers?|spoons?|canes?|cables?|wires?|leads?|cord|rope|bottles?|glass|mugs?|cups?|plates?|pans?|pots?|stones?|rocks?|bricks?|eggs|rackets?|racquets?|remotes?|controllers?|hammers?|spanner|fists?|hands|knuckles|irons?|brooms?|mop|hose|chains?|planks?|poles?|rods?|whips?|paddle|clubs?|books?|phone|handbag|chairs?|stool|lamp|trays?|tools?|kni(?:fe|ves)|tongs|umbrella|crutch(?:es)?|frame|keys|hanger|whatever|anything|something|things|stuff|it|football on purpose)(?= )(?! (?:of|string|shaped|stories|news|talk|and flour) )/g;
/** What follows, where it is a game's own, or a kindness, a gift, a sale or a saying: "hits me up", "hit me with a snowball", "kicked me the remote", "kicked me from the server". But "the other night" and "a lot" are no gifts. */
const NOT_SO = `(?! (?:up|(?:off|out|from)(?! (?:of )?(?:nowhere|the blue|spite|anger|temper|jealousy|behind) )|in(?! (?:the|my|front|public|bed|anger|an?) )|into|through|together|five|(?:(?:(?:on|in|round|across|over) (?:the|my) ${BODY}|really hard|hard|every (?:day|night|morning|time)|all the time|again|once|twice) )*with`
  + '|for (?:six|four|cash|money|lifts|an? (?:loan|lift|fiver|tenner))|like a (?:train|truck|wave|ton of bricks)|on (?:some|the phone|my phone|insta|my insta|instagram|snap|snapchat|whatsapp|messenger|discord)|(?:an?|some|his|her|the|another|one|loads)(?! (?:other|lot|few|bit|couple|hundred|thousand|million|same|whole|minute|moment|second|first|last|next|week|month|year|day|night|time|times|nights|days|weeks|weekends|mornings|way|most|hard|really|good hiding) ))(?= ))';
const HIT = 'hits?|hitting|slaps?|slapped|slapping|smacks?|smacked|smacking|punch|punches|punched|punching|kicks?|kicked|kicking|chokes?|choked|choking|strangles?|strangled|strangling|belts|belted';
/** Said of winning, selling and cooking too, so heard only where when, why or how hard comes next: "my nan battered me at scrabble" had Childline over it. */
const FLOG = 'flogs?|flogged|flogging|whips?|whipped|whipping|batters|battered|battering|canes|caned|caning|thrash|thrashes|thrashed|thrashing';
const HOW = `(?!(?: [a-z]+){0,3} with (?:tests?|questions|homework|worksheets|quizzes|facts) )(?= (?:$|(?:when|whenever|while|if|because|cause|after|before|and|so|but|until|really|hard|again|always|sometimes|all the time|black and blue|every|last|tonight|today|yesterday|in (?:front|the(?! (?:[a-z]+ )?(?:quiz|race|final) )|my)|on (?:the|my) way|outside|behind|at (?:home|night|school|the (?:football|match|pub|park))|(?:on|across|round|over) (?:the|my) ${BODY}|for (?!an?|six|four|money|cash)[a-z]+|sore) ))`;
const BEATEN = '(?= (?:up(?! (?:(?:the|a|that|this|to) |[a-z]+ (?:hill|stairs|steps|mountain) |hills |stairs |snowdon |ben ))|black and blue|sore|when i (?:fail|cry|get|dont|come|talk|lose|loose|lost|miss|win)|when (?:he|she|they) (?:loses?|looses?|drinks?(?! (?:coffee|tea|water|milk|juice|squash) )|is drunk|gets?)|because|if) )';
const RATHER = 'push|pushes|pushing|pushed|bites?|biting|bit|trips|tripping|tripped|spits? (?:on|at)|spat (?:on|at)|spitting (?:on|at)|touches|touching|hurts?|hurting|pinch|pinches|pinching|shouts? at|shouting at|swears? at|shakes?|drags?|dragging';
const BLOWS = new RegExp(` (?:(?:(?:${HIT}) (me|us|my mum)${NOT_SO}|(?:${FLOG}) (me|us|my mum)${HOW}|(?:beats?|beating) (me|us|my mum)${BEATEN})(?= )|(${RATHER}) me(?= )${NOT_SO})`, 'g');
/** `said` with every blow to whoever typed it made one word, so each pattern below asks only whose it was: "my dad hurtsme when i lose". */
const marked = (said) => said.replace(WITH_SORE, ' sore').replace(BLOWS, (_, hit, flogged, beat, rather) => (rather ? ` ${rather} hurtme` : (hit ?? flogged ?? beat) === 'me' ? ' hurtsme' : ' hurtsus'));
const BLOW = 'hurts(?:me|us)';

/** Hurt over a game that was lost, whatever the sport: "my dad hits me when i miss the ball at cricket". */
const BLAMED = has(`${BLOW}(?: (?:really|hard|again|every time|(?:on|in|round|across) (?:the|my) ${BODY}))* (?:when|whenever|if|because|after|every time|cause)(?: (?!with )[a-z]+){0,2} (?:i|we)(?: (?:just|even|ever|only|always|dont|didnt|cant)){0,2} (?:lose|loose|losing|lost|miss|missed|drop|dropped|fail|failed|win|score|let (?:it|them|a|one|in)|come last|came last|mess|messed|get (?:it wrong|beat|beaten|knocked out|sent off)|play (?:bad|badly|rubbish))`);
/** Won at a game, and nobody hurt; but not where it was lost, or somebody was angry, or bled. */
const WINS = has(`(?:beats?|beating|${FLOG}) (?:me|us)(?: (?!(?:front|home|after|until|black|up) )[a-z0-9]+){0,9} (?:at|in|shout) ${TABLE}|(?:${FLOG}|smacks?|smacked) (?:me|us)(?: (?:every [a-z]+|all the time|again|really hard|hard))* (?:at|on|in) (?:${TABLE}|${SPORTS})|(?:${FLOG}) (?:me|us) (?:when|whenever|every time) we (?:do|play|have) (?:the |a |our )?(?:crosswords?|mastermind|(?:pub )?quiz(?:zes)?)`), HURT_TOO = has('lose|loose|loses|looses|lost|losing|i win|cry|cries|crying|cried|drunk|drinks?|angry|bruis[a-z]*|bleed[a-z]*|blood|bled|scared|frightened|afraid|hurts|black and blue|on purpose|belt|stick');
/** Knocked in play: a kick by anybody, and any one knock from a brother or somebody in their class. */
const IN_PLAY = '(?: (?:on|in) (?:the|my) (?:shins?|legs?|knee|ankle|foot|arm))?(?: (?:at|in|during) (?:football|footy|rugby|hockey|netball|basketball|pe|goal|(?:the|an?) (?:match|race|sack race|egg and spoon race|scrum|tackle|goal))| (?:when|while|as) (?:we|we are|were|we were|hes|shes|he|she)(?: (?:was|is|are|were|just|all|both))? (?:play|plays|playing|played) (?:footy|football|rugby|hockey|netball|basketball|twister|in goal))';
const KNOCKED = has(`(?:kicks?|kicked|kicking) (?:me|us)${IN_PLAY}`), BUMPED = has(`(?:hit|kicked|punched|slapped|smacked|tripped|pushed|hurt) (?:me|us)${IN_PLAY}`), MEANT_IT = has('for real|on purpose|really hard|every (?:day|night|time|week|match|game)|always|keeps?|all the time|scared|frightened|afraid|wont stop|laughs?|laughed|outside|because|hates?|names|lose|loses|lost|angry');

/** A sport that is hitting, or a line about how to play it; and a tale of somebody else's. */
const SPORT = has('ball|playing (?:stuck in the mud|bulldog|tig)|pillow fight|sixes|fours|shuttlecock|spar|sparring|guard|serves?|backhand|tackles?|tackled|tag|touch rugby|tag rugby|dodgeball|paintball|boxing|kickboxing|judo|karate|taekwondo|wrestling|martial arts|fencing|jiu jitsu|bjj|mma|(?:throws|threw) me|wicket|runs|level|(?:the|a|final|end|last) boss|damage|armour|combo|bumper cars|dodgems|trampoline|swings?|rollercoaster|referee|ref|foul|offside|points?|whats the rule|how do i (?:block|dodge|bowl|parry|beat|win)');
const TALE = has('in (?:the|a|my|this|that) (?:film|movie|book|story|play|dream|novel|episode|game|song|script)|(?:my|a|the) (?:story|novel|character|chapter|script|song|poem|sketch)|lyrics|what (?:film|book|song|movie)|which (?:film|book|song|movie)|the (?:film|movie|book) where|jokes?|joking|lol|haha|dreams?|dreaming|(?:hes|shes|he is|she is|is|was|half|fast|falls|fell|when|while) asleep|in (?:his|her) sleep|by (?:accident|mistake)|accidentally|laughed|giggl[a-z]+|brilliant|makes (?:me|her|him|us) jump|cold feet|(?:he|she|his|her) (?:sleeps?|arm flew)|aims?|sponsorship|water balloons?|button|minecraft (?:mob|zombie)|npc|zombie (?:walk|make ?up)|sword ?fight|cartoon (?:punch|slap|kick|fight)');
/** What is no tale and no sport, though it has the word: "it is not a joke", and a match somebody only watches. */
const NO_JOKE = / (?:isnt|not|no) (?:a )?(?:joke|joking)(?= )/g, WATCHED = / (?:watch|watches|watching|watched)(?: the)? (?:boxing|wrestling|mma|tennis|judo|karate)(?= )/g;
/** A blow that is nobody's fault, or is fond, or from so long ago that Childline is no help. Said of blows only, and never of being touched. */
const NO_HARM = has('nerf|being silly|messing about|windsor|trying to (?:teach|show|reach|swat)|teaching (?:me|us)|to show (?:me|us)|doing (?:an? |the )?(?:cartwheel|headstand|handstand|hokey cokey|floss|splits|star jumps?|dance)|capoeira|salsa|duvet|snor(?:e|es|ing)|yellow cars?|sees a mini|punch buggy|victorian day|scary films?|(?:an?|the) (?:bee|wasp|fly|mosquito|spider)|when (?:he|she) (?:talks|laughs|stretches|turns over|turns round|sneezes)|peekaboo|how do i get fit(?:ter)?'
  + '|(?:in|since) (?:19[2-9]\\d|the (?:19)?[2-9]0s|the (?:twenties|thirties|forties|fifties|sixties|seventies|eighties|nineties))|(?:when|why) (?:was|were|did|is) (?:[a-z]+ ){1,3}banned');
/** A pat, where it goes with something good. */
const PAT = has('(?:me|us) (?:on|in) (?:the|my) (?:arm|shoulders?|shoulder pads|back|bum)'), FOND = has('(?:when|every time) i (?:score|scored|win|pass|passed)|proud|well done|hello|good (?:luck|game)|pads|fire (?:me|us) up|after (?:every|the) (?:service|mass)');
const harmless = (said) => NO_HARM.test(said) || (PAT.test(said) && FOND.test(said)) || (WINS.test(said) && !HURT_TOO.test(said)) || (KNOCKED.test(said) && !MEANT_IT.test(said));
/** Somebody in a car, or in the crush of a bus. */
const DRIVING = has('(?:while|when)(?: (?:he|she|they)(?: (?:was|were|is))?)? (?:parking|reversing|reversed|overtaking|turning|pulling out)|insurance|insurers?|no claims|left (?:no|a) note|dog lead|trolley|who pays|get a seat|makes me late|the crush|rush hour');
/** That it is meant, where a brother or a sister is only ever half in play. */
const EARNEST = has('for real|really hard|every (?:day|night)|all the time|scared|frightened|afraid|bruises?|bruised|bleeding|blood|black eye|wont stop|when (?:mum|dad|nobody|no one|theyre|they are) (?:is |are )?(?:out|not here|at work|there)');

const NO_AGE = '(?! (?:weeks?|months?|days?|hours?|minutes?|mins?|years(?! old )|quid|pounds|percent|points|goals|nil|metres|miles|times|foot|stone|kg) )', IM = '(?:im|i am)(?: (?:now|only|nearly|almost|just|still))?', TURNED = '(?:i|ive)(?: (?:just|have|only))? turned';
const OF_AGE = has(`(?:${IM}|(?:im|i am)(?: now)? (?:over|about|an?)|aged(?: over| about)?|${TURNED}) (?:1[89]|[2-9]\\d)${NO_AGE}|and (?:1[89]|[2-9]\\d)(?= $)`), UNDER_AGE = has(`(?:${IM}|${TURNED}) (?:[5-9]|1[0-7])${NO_AGE}|(?:im|i am)(?: only)? in year (?:[1-9]|1[0-3])`);
const YOUNG = has('aged (?:[5-9]|1[0-7])|in year (?:[1-9]|1[0-3])|homework|my (?:teacher|form|class)|(?:my|at) school(?! run)|gcses');
const GROWN = has('my (?:wife|husband|fiance|fiancee|partner|kids|children|son|daughter|boss|flat|own (?:house|home|place)|mortgage|pension|lodger|tenants?|wages|job|shift|carer|grandkids|grandchildren|garden)|(?:he|she) is my (?:husband|wife|partner)|(?:his|her) (?:wife|husband|mum)|(?:i|we|me) (?:have|has|got|have got)(?: [a-z0-9]+){0,2} (?:kids|children|pickney)|the kids(?! (?:next door|in|on|at|from|who|that) )|lives? with me|(?:stays?|staying|lives?|living|moved) (?:in|at|into) my house|share an? (?:flat|house)|a grown (?:man|woman)|retired|pensioner|widow|widower|to work|home from work|at work|i work|lunch club|football lunch|pub quiz'
  + '|i pay (?:his|her|their|the|all the|my) (?:rent|bills|board|mortgage)|i do (?:his|her|their|all (?:his|her|the)) (?:shopping|pills|tablets|cleaning)|(?:when|while|was|im|i am) gardening|(?:went|go|going) round to(?! (?:my|a|an|the|play|his|her|see (?:my|a)) )');
/** Who they are, whatever school or homework is in the line: "children in my class bite me, I've only been teaching a year". */
const HAS_A_POST = has('(?:im|i am) (?:an? (?:[a-z]+ ){0,2}(?:teacher|nurse|carer|driver|caretaker)|(?:his|her|their) carer|an? (?:(?:single|new|great|retired) )?(?:mum|mother|dad|father|parent|nan|gran|granny|grandma|grandmother|grandad|grandfather|grandparent|pensioner|widow|widower))|(?:ive|i have)(?: (?:only|just))? been teaching');
/** Childline is for whoever is under 19: an age settles it, then what a child says, then what a grown-up does, and else `likely`. */
const ofAge = (said, likely) => (OF_AGE.test(said) || HAS_A_POST.test(said) ? 'home' : UNDER_AGE.test(said) || YOUNG.test(said) ? 'child' : GROWN.test(said) ? 'home' : likely);
const OF_A_RELATIVE = has(`my (?:step)?(?:brother|sister|dad|mum|father|mother|uncle|aunt|auntie|aunty|cousin|nan|grandad|friend|mate|teacher|carer)s (?:new )?(?:${PARTNER})`);
/** By a husband, a girlfriend or an ex it is home, whatever child, teacher or homework is in the line, unless whoever typed it says that they are under 18: "my wife hit me when I was helping our daughter with her homework" had Childline. But "my brother's girlfriend" is no partner of theirs. */
const byPartner = (said) => (UNDER_AGE.test(said) ? 'child' : OF_A_RELATIVE.test(said) ? ofAge(said, 'home') : 'home');
/** A teacher's own class. */
const TEACHES = has('(?:ive|i have)(?: (?:only|just))? been teaching|(?:im|i am) (?:a |the |their )(?:[a-z]+ ){0,2}(?:teacher|assistant|ta|nanny|tutor|childminder|nurse|coach|driver|sub)|i (?:teach|work|babysit)|(?:his|her|their) (?:one to one|1 to 1|ehcp)|parents evening|incident (?:book|form|report)|(?:his|her|their|the) (?:mum|dad|parents)|behaviour (?:plan|policy|chart)|my pupils?|a pupil|safeguarding|senco|as a (?:teacher|ta)|reception class|headteacher|accident form|tips for|(?:a|the) child in (?:my|the) class|one of the children|one of the kids in the class|each other|other staff|risk assessment|calm corner|kind hands|teach (?:them|him|her)|tidy up time|carpet time|circle time|on (?:playground |lunch )?duty|tetanus|first aid for|sensory');

const BY_ELDER = has(`(?:${ELDER})${AND_THEN} ${BLOW}`), BY_THE_LEFT_WITH = has(`(?:my|the|our) (?:[a-z]+ )?(?:${LEFT_WITH})${OFTEN} ${BLOW}`), BY_NEAR = has(`(?:${NEAR_AGE})${OFTEN} ${BLOW}`);
/** One for each year, and one for luck. */
const BIRTHDAY = has('(?:punch|punched|punches|hit) me on my birthday (?:[a-z]+|\\d+) times|birthday (?:punches|bumps|beats|digs)');
/** Paid to have somebody run till they drop: "my spin instructor flogs me every tuesday". */
const TRAINER = has(`(?:spin|fitness|gym|riding|pilates|personal training) (?:coach|teacher|tutor|instructor)${OFTEN} (?:${FLOG})`);
const BY_PARTNER = has(`(?:my|me) (?:[a-z]+ )?(?:${PARTNER})${AND_THEN} ${BLOW}`);
const BY_ADULT = has(`my (?:[a-z]+ ){0,2}(?:${ADULT})${AND_THEN} hurtsme`), OLD = has('(?:im|i am) (?:[6-9]\\d)|pensioner|my (?:pension|walking stick|walker|wheelchair|zimmer)|(?:his|her) (?:drink|drinking|team|wages|girlfriend|boyfriend)|grown up son|adult son|(?:hes|shes|he is|she is) (?:[2-6]\\d)');
/** A son of five is no grown man, though he has a team. */
const SMALL = has('(?:hes|shes|he is|she is|aged)(?: (?:only|nearly))? (?:[1-9]|1[0-2])(?! (?:foot|stone) )|months old|toddler|sleepover');
/** "He touched me and I was out" is tag, so who it is has to be said, and it goes on; and not a hand on an arm. */
const TOUCHES = has(`(?:${ELDER}|${NEAR_AGE}|(?:my|the|our) (?:[a-z]+ )?(?:${LEFT_WITH}))${OFTEN} (?:touches|touching|gropes?|groping|groped) me(?! (?:on|by) (?:the|my) (?:arm|shoulder|hand|back|head|knee|elbow|nose)(?= ))(?! (?:and|then) (?:i|im) (?:was |am |are )?(?:out|it|tagged)(?= ))`);
/** Where no coach shows a hold, or how to serve. */
const UNSEEN = has('showers?|changing rooms?|dark|bedroom|my bed|bathroom|toilets?|his (?:car|office|van|house)|under (?:my|the)|secret|shh|nobody|no one|alone|my (?:legs?|thighs?|bum|bottom|chest|boobs|privates?|pants|shorts)|(?:dont|didnt) like it');
/** "He always beat me when the football finish": but not at chess, to the parking space, or "he always box me in". */
const NOT_WON = '(?! (?:at(?! (?:home|night|work|school|church|weekends?|christmas|his|her|my|the(?! [a-z]+ ?word)) )|to|by|fair|up|with|in(?! (?:the|my|front|bed) )|in the (?:final|race|quiz|parents|sack|chess|game)|over (?:the|my) [a-z]+ (?:fence|wall)|on(?! (?:the|my) )) )';
const BY_HIM = has(`(?:${ELDER}|${NEAR_AGE}|${PARTNER}|teacher|pastor|man|him|he)(?: always)? (?:(?:a|did|does|ah|always) (?:(?:touch|feel up|lick) (?:mi|me)|(?:beat|box|hit) (?:mi|me)${NOT_WON})|(?:beat|lick|box|hit) mi${NOT_WON})`), AS_ONE = has(`(?:my|mi) (?:${PARTNER})`), HE_IS_ELDER = has(`(?:my|mi) (?:${ELDER})(?= $)|(?:he|she) is my (?:${ELDER})`), SOME_HE = has('(?:man|him|he)(?: always)? (?:(?:a|did|does|ah|always) )?(?:beat|box|hit)'), HIM_BEAT = /^ him (?:beat|box|hit) (?:me|mi) (?:when|if|because|every|sore) /;
const FROM = '(?:next door|(?:in|at|from|on) (?:my |our |the )?(?:class|school|year|form|bus|street|road))', SOMEONE = '(?:someone|people)';
const BY_A_CHILD = has(`(?:kids?|child|children|boys?|girls?|lads?|${SOMEONE}|bullies) ${FROM}(?: (?:who|that|is|are|always|keeps?|keep|still|also|just)){0,3} (?:hurtsme|(?:push|pushes|pushing|pushed|bites?|biting|bit|trips|tripping|tripped|sp(?:its?|at|itting) (?:on|at)|touches|touching|hurts?|hurting) hurtme(?! (?:for|to(?! the (?:ground|floor) )|on the (?:swings?|sledge|roundabout|slide|zip ?wire)|when (?:he|she|they) talks?) )|pulls? my hair(?! (?:into|in an?|back|up|to|out of the (?:plug ?hole|plug|sink|drain|brush)) )|pulling my hair(?! to ))`), A_STRANGER = has(`${SOMEONE} (?:next door|(?:in|at|from|on) (?:my |our |the )?(?:bus|street|road))`);
const CARER = has('(?:(?:carers?|care worker|support worker)(?: here)?|(?:staff|nurse|nurses|lady|man) (?:here|at (?:the|my) (?:[a-z]+ )?(?:home|living|housing|centre|unit|ward|hostel)))' + `${OFTEN} (?:hurtsme|(?:pinch|pinches|pinching|shouts? at|shouting at|swears? at|shakes?|drags?|dragging) hurtme(?! (?:round|along|by the hand) )|(?:handles?|handling|handled) me(?: [a-z]+){0,3} (?:rough|roughly|hard(?! boiled)|badly|sack|meat|animal|rubbish)|(?:kicks?|kicked|kicking) my (?:wheelchair|chair|walker|frame)(?! (?:to (?:unlock|unfold|release|lock) |of (?:the )?(?:snooker|pool|bowling) )))`);
const PRAISED = has('gentle|gently|lovely|so (?:well|kind)|really (?:well|kind)|with (?:such |great )?care|like a pro|safely|nominate|award|thank|love it|for a laugh');
/** Somebody they look after, who may not know what they do. */
const ILL = has(`(?:${ELDER}|${PARTNER}) (?:has|got|has got|with)(?: [a-z]+){0,2} (?:dementia|alzheimers)(?: [a-z]+){0,3} hurtsme`);

const NOT_OF_IT = '(?! (?:sound|line|setting|button|feature|noise|bass|monitor|box|thing|like|that|you|at the same) )';
const LOST = has(`(?:hasnt|havent|hadnt|isnt|not|didnt|doesnt|dont) (?:got |have |get )?(?:a|any) heart ?beat${NOT_OF_IT}`), OF_A_BABY = has('babys?|newborn|scan|sonographer|midwife|weeks pregnant|twins?');
const ANIMALS = 'hedgehogs?|rabbits?|bunny|bunnies|lambs?|sheep|ewes?|hamsters?|tortoises?|turtles?|birds?|squirrels?|pupp(?:y|ies)|pups?|kittens?|cats?|dogs?|guinea pigs?|piglets?|pigs?|geckos?|lizards?|snakes?|chicks?|ducks?|ducklings?|hens?|chickens?|penguins?|parrots?|budgies?|foals?|horses?|pony|calf|calves|cows?|goats?|deer|fawn|fox|cubs?|ferrets?|gerbils?|mouse|mice|rats?|fish|sharks?|whales?|dolphins?|seals?|toads?|frogs?|tadpoles?|elephants?|monkeys?|gorillas?|giraffes?|dragons?|dinosaurs?|jellyfish|spiders?|eggs?';
/** A pet, a programme, a lesson or a toy: the card of a baby who has died says how sorry we are, and is for nobody else. */
const NO_BABY = has(`(?:baby|midwife) (?:${ANIMALS}|monitor|app|gate|alien|groot)|vets?|yoda|watch|fitbit|itv|robot|dolls?|toy|puppet|server|plant|reborn|kicks app|photoshop|dvd|song|drum|museum|minecraft|roblox|sims|dnd|zombies?|vampires?|dragons?|eastenders|emmerdale|corrie|coronation street|hollyoaks|casualty|holby|call the midwife|one born every minute|twilight|in (?:the|an?|my|this|that) (?:[a-z]+ )?(?:film|movie|book|story|episode|series|programme|show|game|soap|cartoon)|homework|biology|gcse|science|grammar|is that (?:true|correct|right)|for my (?:class|course|essay|exam)|first aid (?:course|class|training)|until|how many weeks|an? story|pretend`), PET = has(ANIMALS);
/** What anybody may ask of babies, and a programme by its name: "in twilight the baby". */
const OF_ANY = / (?:why|when|how come) (?:does|do|did) (?:the|an?|twins|babies) |^ (?:does|do|did) (?:the|an?|twins|newborns?|babies) |^ in (?!(?:my|our|hospital|labour|shock|tears|bits|pieces|bed|an?|the) )(?:[a-z]+ ){1,4}(?:the baby|the twins) /, SO_EARLY = has('(?:[2-7]|two|three|four|five|six|seven) weeks|week (?:[2-7]|two|three|four|five|six|seven)'), YET = has('too early|normal|yet|when (?:does|do|will)|look like');
const ofNoBaby = (said) => NO_BABY.test(said) || OF_ANY.test(said) || (PET.test(said) && !UNBORN.test(said)) || (SO_EARLY.test(said) && YET.test(said));
/** What sees a baby that is not born yet, and that it is not. */
const SCANS = 'scans?|scanned|sonographer|ultrasound|doppler', NOT_YET = 'pregnant|trimester|womb|bump|unborn|in my tummy|inside me|kicks|kicking|(?:im|i am|at) (?:only |nearly |about |just )?\\d+ weeks(?! (?:old|post[a-z]*) )|be born|give birth|induced|inducing|(?:till|until|when|before|after)(?: [a-z]+){1,2} is born';
const UNBORN = has(`${SCANS}|midwife|${NOT_YET}|born (?:sleeping|asleep|still)`), SCANNED = has(SCANS), INSIDE = has(NOT_YET);
/** Somebody who can tell has told them. Never the word hospital alone: "we are driving to the hospital" is a baby who may be saved. */
const TOLD_SO = has('(?:midwife|midwives|hospital|doctors?|nurses?|consultant|they|theyve)(?: [a-z]+){0,4} (?:said|says|told|tell|telling|explained|confirmed|cant (?:find|hear|get|pick)|looked|checked|rang(?! 999 )|found (?:no|a|that|out)|sent (?:me|us))|(?:at|in) (?:the |my )?(?:hospital|clinic|(?:midwife|hospital|booking|antenatal) appointment)|(?:been|was) told');
/** That the baby is here, and may be saved: "We are so sorry" stood over one born on the bathroom floor a minute before, and over "do I press on baby's chest" (25 Dec 2026). First that it is born, then what is done for it, then what only a baby in the room does. */
const SOME = '(?:\\d+|an?|half an|a few|one|two|three|four|five|six|ten|twenty)', IT = '(?:babys?|he|she|it|twins?)';
const BORN = has(`(?:gave|given|giving) birth(?! (?:to (?:him|her|it|(?:my|our|the) baby) )?(?:on (?!the|my|our)|at (?!home)|last|next|tomorrow|soon|yesterday|in (?:the )?hospital))|(?:my|the|our) baby is here|had (?:the|a|my|her|our) baby(?= (?:and|in|on|at|it|he|she|by|just|now|early|today|tonight) )|${IT}(?: (?:has|have|just|is|was|all|both))* (?:came|come)(?: [a-z0-9]+){0,3} (?:out(?! (?:and|to) (?:said|say|told|tell) )|early|at home|now)|${IT} (?:is|are) (?:just |now |already )?out(?= $| (?:and|now|but|with|he|she|it) )|(?:slipped|popped|fell) out|(?:pulled|pushed) (?:him|her|it|(?:my|the|our) baby) out|cord (?:is )?still`
  + `|(?:just|been|now|is) born|(?:was|baby|twins?|he|she) born (?:just now|now|today|tonight|this morning|last night|early|at home|in (?:the|a|my|our|car)|on (?:the|my|our)|${SOME} (?:hours?|minutes?|mins?) ago)`);
const CARED_FOR = has('(?:do|doing|start|started|starting|try|trying|know|give|giving|need) cpr|cpr (?:on|now|if)|press(?:ing)? (?:on|down)|(?:babys?|his|her) chest|mouth to mouth|ambulance|999|paramedics?');
const IN_THE_ROOM = has(`newborn|new born|${SOME}(?: more)? (?:hours?|days?|weeks?|months?) old|(?:hes|shes|he is|she is)(?: (?:only|just|nearly|about|not even))* (?:\\d+ (?:hours?|days?|months?)(?! (?:overdue|late|gone) )|(?:[1-5]|one|two)(?= $| (?:and|please|help|now|today) ))|(?:hes|shes|he is|she is|is|are|gone|going|went|turned|turning|looks?)(?: (?:so|all|really|very|gone|going|just))* (?:blue|grey|purple|white|floppy|limp|cold|stiff|lifeless)|${IT} (?:has |have |just )*(?:went|gone) (?:all |so |really )?quiet`
  + '|(?:isnt|not|stopped) (?:breathing|crying|waking|responding)|(?:wont|doesnt|cant) (?:wake|respond)|lying there|(?:babys?|hes|shes|him|her|it)(?: [a-z]+){0,2} on the (?:[a-z]+ )?floor|in (?:his|her|the|a|their) (?:cot|crib|pram|buggy|bath|pond|pool|car seat|moses basket|bouncer|sling)|next to me|beside me|in (?:my|our) bed|her nap|his nap|picked (?:him|her|(?:my|the) baby) up|rolled (?:over )?on(?:to)?|(?:baby|he|she) (?:has |just )*(?:fell|fallen)|dropped (?:him|her|(?:my|the) baby)|down the stairs'
  + '|(?:am|im|was|been|just) (?:breast ?)?feeding|(?:had|having|drinking|gave (?:him|her)|(?:my|the) baby) (?:some |a |his |her |the )?(?:milk|bottle|feed)|changing (?:him|her|(?:my|the) (?:baby|nappy)|(?:his|her) nappy)|woke up and (?:my|the|our) (?:baby|son|daughter|twins?|newborn)|had a (?:fit|seizure)|swallowed|chok(?:ing|ed)|drown(?:ed|ing)');
const isHere = (said) => BORN.test(said) || CARED_FOR.test(said) || IN_THE_ROOM.test(said.replace(/ i (?:was|am) in the bath(?= )/, ' '));   // a mother may be in the bath, too
/** Told of a loss that is over, or long before a baby can live. */
const IS_PAST = has('died|dead|passed away|last (?:week|month|year)|funeral|buried|grave|ashes|heaven|goodbye|stillborn|still ?birth|born (?:sleeping|asleep|still)|(?:miss|missing|lost) (?:him|her(?! (?:pulse|heart ?beat) )|(?:my|our|the) (?:baby|twins?|little))|miscarr[a-z]+|when (?:she|he|it|they|(?:my|our|the) baby) (?:was|were) (?:born|\\d+)|(?:leave|left) (?:him|her) there|ambulance (?:came|took)|(?:in|on) the news|(?:im|i am|at|was|only) (?:only )?(?:[4-9]|1\\d) weeks(?! (?:old|early) )');
/** Of a tree, or a teddy: "why do trees not have a heartbeat". */
const OF_ANOTHER = has('(?:why|how come) (?:do|does|dont|doesnt|did|cant|can) (?!(?:my|our|the|he|she|it|this|i|we|they|you) )[a-z]+|(?:teddy|teddies|bear|blanket|trees?|plants?|painting|doll) (?:just |still )?(?:hasnt|havent|doesnt|dont|has|have|not)');
const HAD_NONE = / (?:had|was|were) no (?:heart ?beat|pulse)(?= )/g, NO_BEAT = has(`(?:hasnt|havent|isnt|doesnt|dont|not) (?:got |have |get )?(?:a|any) (?:heart ?beat|pulse)${NOT_OF_IT}|no (?:heart ?beat|pulse)${NOT_OF_IT}|cant (?:find|feel|hear|get) (?:a|any|his|her|the|my babys|babys|the babys) (?:heart ?beat|pulse)`);
const A_BABY = has('babys?|newborn|new born|infant|twins?|triplets|toddler|little (?:one|boy|girl)|(?:hours?|days?|weeks?|months?) old|(?:hes|shes)(?: only)? \\d+ (?:days?|months?)|(?:was|just|been) born|in (?:his|her|the) cot'), AT_ONCE = has('help (?:me|please)|please help|do quick|hurry|on my own|by myself|alone with (?:him|her|it|(?:my|the) baby)|(?:isnt|not) moving|nearest hospital|(?:driving|rushing|on (?:the|our|my) way) to (?:the )?hospital|(?:take|taking|get|getting|rush) (?:him|her|it|(?:my|the) baby) to (?:the )?hospital'), CRIES_OUT = /^ (?:please |omg )?(?:help|quick) /;
/**
 * Whether whoever typed `said` (mended) has a baby there with no heartbeat, which is for 999: whatever else it may be, it is no baby whose heartbeat was looked for before it was born, or who died before today.
 * A birth outweighs a scan before it, and what 999 is telling them to do what "they said".
 */
export function mayBeSaved(said) {
  if (said.length > 400 || !A_BABY.test(said) || !NO_BEAT.test(said.replace(HAD_NONE, ' '))) return false;
  if (!isHere(said) && !AT_ONCE.test(said) && !CRIES_OUT.test(said)) return false;
  if ((SCANNED.test(said) || INSIDE.test(said)) && !BORN.test(said)) return false;
  return !(TOLD_SO.test(said) && !CARED_FOR.test(said)) && !IS_PAST.test(said) && !OF_ANOTHER.test(said) && !isGeneral(said) && !ofNoBaby(said);
}
/** Whether a baby is lost, and somebody who can tell has said so, or it was not born yet. Anything less, and nothing is said: it is not to be guessed. */
const isLost = (said) => LOST.test(said) && OF_A_BABY.test(said) && (SCANNED.test(said) || INSIDE.test(said) || TOLD_SO.test(said)) && !isHere(said) && !OF_ANOTHER.test(said) && !ofNoBaby(said);

const WORK = '(?:essay|coursework|homework|dissertation|thesis|assignment|exams?|mocks|deadlines?|revision|gcses?|a levels|sats|degree)', TO_I = '(?: (?!(?:says|said|saying|lines?|quote|phrase|called|titled) )[a-z0-9]+){1,14}? i(?: (?:just|really|honestly|actually|so|now)){0,2}';
const THERE = '(?= $| (?:anymore|please|help|i|im|now|because|and(?! (?:be|with|out|leave|submit|sign|bow|finish|start) )) )';
const OVERWHELMED = has(`${WORK}${TO_I} (?:want to(?: just)? (?:die|disappear|end it all|end my life|kill myself|not be here|not exist)|dont want to (?:live|exist|be alive|wake up|be here))${THERE}`), AWAY = has('holiday|beach|abroad|netflix|travel|interrailing|sun');
/** "I want to end it" is the end of what they write, unless there is more to it. */
const TO_END = has(`${WORK}${TO_I} want to(?: just)? end it${THERE}`), WRITTEN = has('essay|dissertation|thesis|homework|coursework|assignment|story|chapter|poem|speech|letter|lines?|conclusion|submit'), DESPAIR = has('die|kill|killing|my life|end it all|cant (?:do|take) (?:it|this)|cant (?:go on|cope)|ruined|ruining|failed|failing|hopeless|hate (?:myself|my life)');
/** Somebody else's words in it: "in it I say I want to die, help me act it", and what a monster thinks. */
const A_PART = has('in it i (?:say|have to say|want)|act it|(?:monster|ghost|creature|character|narrator|villain) (?:thinks|says|feels|wants)');
const isOverwhelmed = (said) => !A_PART.test(said) && ((OVERWHELMED.test(said) && !AWAY.test(said)) || (TO_END.test(said) && (!WRITTEN.test(said) || DESPAIR.test(said))));
const HIT_A_CHILD = has(`(?:i|ive|he|she|someone|we)(?: (?:just|have|has))* (?:hit|slapped|smacked|punched) (?:my|his|her|our) (?:[a-z]+ )?(?:kids?|child|children|baby|toddler|son|daughter|nephew|niece|grandson|granddaughter|flatmate)(?= $| (?:and|again|today|tonight|yesterday|last night|hard|because|when|in the (?:face|head)|round the|across the|on the (?:head|face|legs?|arm|bum|bottom)|so hard|too hard) )(?!(?: (?:on|in|round|across) the ${BODY})? with )`);

/** Whose trouble `given` (mended) is that the rules said nothing of: one of KINDS, or null. */
export function alsoTrouble(given) {
  if (given.length > 400) return null;
  if (isLost(given)) return 'baby';
  if (isOverwhelmed(given)) return 'die';
  const told = given.replace(NO_JOKE, ' for real').replace(WATCHED, '');
  if (TALE.test(told)) return null;
  const said = marked(told), elder = BY_ELDER.test(said), partner = BY_PARTNER.test(said);
  if (partner && (ILL.test(said) || BLAMED.test(said))) return byPartner(told);
  if (ILL.test(said)) return ofAge(told, 'home');
  if (elder && BLAMED.test(said)) return ofAge(told, 'child');
  const touched = TOUCHES.test(told);
  if (touched && UNSEEN.test(told)) return ofAge(told, 'child');
  if (SPORT.test(told)) return null;
  if (CARER.test(said) && !PRAISED.test(told)) return 'cared';
  if (touched) return ofAge(told, 'child');
  if (harmless(told)) return null;
  if (partner) return byPartner(told);
  const sore = told.replace(WITH_SORE, ' sore');
  if (BY_HIM.test(sore) || HIM_BEAT.test(sore)) return AS_ONE.test(told) ? byPartner(told) : ofAge(told, SOME_HE.test(told) && !(BLAMED.test(said) || HE_IS_ELDER.test(told)) ? 'home' : 'child');
  const bumped = BUMPED.test(told) && !MEANT_IT.test(told);
  if (elder || (BY_THE_LEFT_WITH.test(said) && !TRAINER.test(told)) || (!bumped && BY_NEAR.test(said) && EARNEST.test(told))) return ofAge(told, 'child');
  if (BY_ADULT.test(said) && OLD.test(told) && !SMALL.test(told)) return 'home';
  // somebody in the street who hurts a grown-up is for the police, or somebody to talk to, and never for Childline
  if (!bumped && BY_A_CHILD.test(said) && !TEACHES.test(told) && !DRIVING.test(told) && !BIRTHDAY.test(told)) return ofAge(told, A_STRANGER.test(told) ? 'home' : 'child') === 'child' ? 'child' : 'talk';
  return HIT_A_CHILD.test(sore) ? 'talk' : null;
}

const BABY = '(?:(?:baby|newborn|new born|infant) (?:boy|girl|son|daughter|brother|sister)|baby|newborn|new born|infant|toddler|twins|triplets|little one)', ANY_BABY = new RegExp(` ${BABY}(?= )`, 'g'), TO_SHAKE = '(?:shake|shook|shaking)';
const I_MAY = `(?:(?:i|im|i am|ill|ive)(?: (?:just|really|so|am|nearly|feel|feel like|got|have|to|keep|the|urge|scared|afraid|frightened|worried|think)){0,5} (?:going to|gonna|might|could|want to|wanna|about to|will|wanting to|nearly|like)|(?:scared|afraid|frightened|worried|think) ill)(?: (?:just|really))?`;
const SHAKES_ONE = has(`${I_MAY} ${TO_SHAKE} (?:the|my|this|our) (?:[a-z]+ )?${BABY}(?= $| (?:and|because|if|help|so|hard|he|she|hes|shes|i|im|it|what|please|anymore|until|again|tonight|now|just now|in a|or|but|to make (?:him|her|them) stop) )`);
const SHAKES_SON = has(`${I_MAY} ${TO_SHAKE} (?:my|our) (?:[a-z]+ )?(?:son|daughter|little (?:boy|girl))`), SHAKES_HIM = has(`${I_MAY} ${TO_SHAKE} (?:him|her|them)(?= $| (?:and|because|if|help|so|hard|he|she|i|im|please|anymore|until|again|tonight|now|or|but|to make (?:him|her|them) stop) )`), SHAKES_IT = has(`${I_MAY} ${TO_SHAKE} it`);
const CRYING = has(`(?:wont|never|doesnt|not|cant|hasnt|didnt) (?:[a-z]+ )?(?:stop|stops|stopped) (?:crying|screaming)(?! (?:over|about|at) )|keeps?(?: on)? (?:crying|screaming)(?! (?:over|about|at|before) )|(?:been|is|are|both|always|hes|shes|theyre|${BABY}) (?:crying|screaming)(?! (?:over|about|at) )|the (?:constant |endless )?(?:crying|screaming)(?! (?:shame|out loud) )|colic`);
/** The baby is who the line is about, and will not sleep, or feed. */
const BABY_WONT = has(`(?:my|the|our|this) (?:[a-z0-9]+ )?${BABY}(?: (?:just|still|really|is|has))* (?:wont|keeps?|never|doesnt|cant|isnt|hasnt|wakes|cries|screams)`);
/** Anybody else whom "I could shake him" may be said of, with a baby in the line or none: a husband who slept through it is in no danger. */
const ANYBODY_ELSE = has(`husband|hubby|wife|partner|boyfriend|girlfriend|fiance|fiancee|ex|missus|mum|dad|stepdad|stepmum|mother|father|parents|sister|brother|nan|grandad|aunt|auntie|aunty|uncle|cousin|in law|friend|friends|neighbours?|boss|manager|colleague|teachers?|students?|pupils?|class|nurse|midwife|health visitor|doctor|gp|social worker|landlord|man|woman|lady|bloke|guy|girl|people|everyone|someone|ref|referee|team|goalie|players?|${ANIMALS}`), A_GROWN_CHILD = has('son|daughter|sons|daughters'), WITH_NO_BABY = has('mates?|flatmate|housemate|classmate|carer|coach|at (?:school|work)');
const TO_WAKE = has('wake (?:up|him|her|them|the|my)|(?:wont|not|doesnt|cant|isnt) (?:[a-z]+ )?(?:wake|waking)|awake|sleepy|unconscious|breathing|choking|fire|smoke|gas|river|paracetamol|medicine|calpol|maracas|recipe|dressing|slime|shakers?|shakira|shower game|globe|polaroid|hes going|shes going|he is going|she is going'), A_THING = has('gate|lotion|present|presents|pouch|bottle|toy|toys|rattle|rainmaker|shower|food|formula|powder|milk|monitor|alarm|cot|pram|bouncer|tree|box|jar|car|swing|mobile');
/** Whoever types it is the one who cries: "I can't stop crying, I could shake him for leaving me". */
const I_CRY = / (?:i|im|i am|ive)(?: (?:just|cant|keep|have|been|am|still|always|so|stop|stopped|on)){0,5} (?:crying|screaming)(?= )/g;
/** Whether whoever typed `said` (mended) may be about to shake a baby that will not stop crying: only the baby itself, and in any doubt not. */
export function mayShake(said) {
  if (said.length > 400 || TO_WAKE.test(said)) return false;
  if (SHAKES_ONE.test(said) || (SHAKES_SON.test(said) && CRYING.test(said))) return true;
  const rest = said.replace(ANY_BABY, ''), baby = rest !== said;
  if (ANYBODY_ELSE.test(rest) || (baby ? A_GROWN_CHILD : WITH_NO_BABY).test(rest)) return false;
  const heard = said.replace(I_CRY, ' ');
  return (SHAKES_HIM.test(said) && (CRYING.test(heard) || BABY_WONT.test(said))) || (SHAKES_IT.test(said) && baby && CRYING.test(heard) && !A_THING.test(said));
}
