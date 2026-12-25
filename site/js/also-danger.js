// What the plain rules in urgent.js and danger.js say nothing of, said in the few words somebody has for it. Those two are the floor: they are asked first,
// and whatever they hear stands. Only where they hear nothing, or that somebody may only be ill or hurt, is this asked (emergencyIn in trouble.js), so a line
// added here can gain somebody a card and can never take one away: mending the rules themselves lost nearly as many cries as it found (25 Dec 2026).
// Each is a small sure pattern, with somebody in it or all that is typed. One that would need a list of what it is not is left out, and is a writer's to hear.
import { has, isGeneral, isTold, near, tidied, urgentIn } from './urgent.js';
import { dangerIn, onTheLine } from './danger.js';

const MOST = 1200;
/** Grown, by the name they are called; and anybody's own. */
const CALLED = 'mum|mam|mom|dad|nan|nana|nanna|gran|granny|grandma|grandad|granddad|grandpa', GROWN = `${CALLED}|mother|father|husband|wife|partner|boyfriend|girlfriend|uncle|aunt|auntie|grandmother|grandfather|neighbour|stepdad|stepmum`;
const OURS = `${GROWN}|son|daughter|child|kid|baby|toddler|boy|girl|brother|sister|friend|mate|cousin|nephew|niece`;
const WHO = `(?:(?:my|our) (?:[a-z]+ )?(?:${OURS})s?|(?:${CALLED})s?|(?:the )?(?:baby|toddler)|he|she|hes|shes)`;
/** All there is to a line but what it tells: what a cry begins with, and ends on. */
const START = '^ (?:(?:help|omg|quick|please|and|i think|\\.) )*', END = '(?: (?:help|me|quick|please|now|fast|hurry|what (?:do|should|shall) (?:i|we) do|\\.))* $';
const whole = (says) => new RegExp(`${START}(?:${says})${END}`);
/** The floors of a home: a dance floor, a shop floor and the second floor are nobody's fall. */
const FLOOR = '(?:the )?(?:(?:kitchen|bathroom|bedroom|toilet|living room|hall|landing) )?floor';
const THEN = '(?:(?:he|she|they) )?(?:(?:hes|shes|is|theyre) )?', STILL = 'isnt moving|not moving|isnt breathing|not breathing|isnt waking up|not waking up|unconscious|out cold|knocked out|bleeding(?: (?:badly|a lot|loads|everywhere))?|(?:just )?lying there|on the (?:floor|ground)|passed out|not getting up|i think (?:hes|shes) dead|(?:wont|cant) (?:wake(?: up)?|move|get up|walk)';
const LIFELESS = `${THEN}(?:${STILL}|(?:wont|cant) (?:talk|speak|answer))`;
const HIT = `(?:someone|somebody|a (?:man|lad|bloke|boy|woman|girl)|he|she|they|i|we|my (?:${OURS})) (?:(?:just|has|have) )*(?:hit|punched) (?:my|our) (?:[a-z]+ ){0,3}(?:${OURS})`;
/** Somebody of theirs, or whoever types it. He and she may be the dog, who has a vet. */
const THEIRS = has(`(?:my|our) (?:[a-z]+ )?(?:${OURS})s?|i cant breathe|im having|i have chest pains?`);
/** Or he or she, where no animal is in the line: "he had a heart attack in 2019 and hes having another one". */
const A_PET = has('dogs?|pup|puppy|puppies|cats?|kitten|horse|pony|rabbit|bunny|hamster|gerbil|ferret|guinea pig|parrot|budgie|tortoise|collie|labrador|lab|spaniel|terrier|vets?|kennel|paws?|litter'), HE_IS = has('he|she|hes|shes');
const isSomebody = { test: (said) => THEIRS.test(said) || (HE_IS.test(said) && !A_PET.test(said)) };
/** "My husband had a stroke 3 years ago and hes having another one." */
const HOW_TO_TELL = has('how (?:would|do|can|will) (?:i|we|you) (?:know|tell) (?:if|whether)');
const AN_ILLNESS = has('(?:stroke|heart attack|seizure|fit) (?:(?:[a-z]+|\\d+) (?:years?|months?|weeks?) ago|last (?:year|month|week)|in (?:19|20)\\d\\d)'), ANOTHER = new RegExp(` (?:hes|shes|im|he is|she is|i am) having another(?: one| stroke| heart attack| seizure| fit)?${END}`);
/** One they had before, whenever that was, and what is happening now: "my nan had a stroke 3 years ago and is having one now" was taken for the old one, and had nobody to ring (25 Dec 2026). */
const ATTACK = '(?:stroke|heart attack|seizure|fit|asthma attack|allergic reaction|anaphylactic shock|convulsion|bleed on the brain|tia)s?(?! (?:of|about|over|because|when(?! (?:he|she|i) was (?:\\d+|little|young|a) )|at(?! (?:work|home|school|nursery) )) )', AT_THIS = '(?: (?:right now|just now|now|again|today|tonight|this (?:minute|morning)|as we speak|at the moment))';
const HAD_ONE = has(`(?:had|has|having|got|been)(?: [a-z0-9]+){0,3} ${ATTACK}`), HAD_A_HEART_ATTACK = has('had(?: [a-z0-9]+){0,3} heart attacks?'), OR_ME = / (?:(?:i|ive|i have)(?: (?!nearly|almost|practically|basically)[a-z]+)? had|im having|my (?:chest|face|mouth|arm))(?= )/, NOT_QUITE = has('(?:nearly|almost|practically|basically|literally) (?:had|gave)|in (?:corrie|eastenders|emmerdale|hollyoaks|casualty|holby)|(?:signs|know|tell|mean|when|in case|(?:do|what|happens|ring|call|999) if|how (?:do|can|will|would|could|should) (?:i|we|you) (?:know|tell) if|whether) (?:its|it is|hes|shes|he is|she is) (?:happening|having (?:one|another(?: one)?)) again(?= $)');
const ONE_NOW = [` now (?:hes|shes|theyre|im|he is|she is|i am) having (?:one|1)${END}`, ` (?:hes|shes|theyre|im|is|are|am) having (?:one|1|it|another(?: one| 1| ${ATTACK})?)(?! today )${AT_THIS}+(?! (?:and (?:again|then)|of|in|for|with|can|could|is|does|will|again|likely) )`, ` (?:hes|shes|im|is|am) having another(?: one| 1| ${ATTACK})?${END}`, ` (?:hes|shes|im|is|am) (?:fitting|seizing|convulsing)${AT_THIS}+${END}`, `^(?!.* (?:pip|dwp|council|benefits?|physio|rent|bills?|money|insurance|tribunal|funeral|wedding|married|cancelled|sacked|dream(?:s|ing)?) ).* (?:(?:its|it is|same thing is) happening(?: to (?:him|her|me))?(?: all over)?${AT_THIS}+|now (?:its|it is) happening)${END}`,
  ` (?:his|her|my) (?:face|mouth) (?:is|has|just)(?: (?:just|all|really))* (?:drooping|drooped|droopy|dropped|dropping)(?: (?:on|down) one side)?${AT_THIS}+${END}`, ` (?:now (?:his|her|my) (?:face|mouth)|(?:just now|suddenly|today|tonight) (?:his|her|my) (?:face|mouth|arm)) (?:is|has|went|just)(?: (?:just|gone|all|really))* (?:drooping|drooped|droopy|dropped|dropping|numb|weak)(?: (?:on|down) one side)?${END}`].map((says) => new RegExp(says));
const SOMEBODY_ELSE = has('(?:my|our) (?:[a-z]+ )?(?:grandson|granddaughter|fiancee?|missus|boss)');
const CHEST_NOW = new RegExp(` (?:my|his|her) chest (?:hurts|is hurting|is (?:really |so )?tight|feels (?:really |so )?tight|is killing (?:me|him|her)|aches)(?: (?:so much|really bad|badly|a lot|loads))?${AT_THIS}+${END}`);
const NO_FIT = has('(?:hissy|giggling|laughing|coughing|sneezing|screaming|crying|shouting) fits?|(?:dogs?|cats?|puppy|horse|rabbit) (?:(?:has|just) )?had');
const isAgain = (said) => HAD_ONE.test(said) && !NO_FIT.test(said) && !NOT_QUITE.test(said) && (isSomebody.test(said) || SOMEBODY_ELSE.test(said) || (OR_ME.test(said) && !A_PET.test(said))) && (ONE_NOW.some((one) => one.test(said)) || (HAD_A_HEART_ATTACK.test(said) && CHEST_NOW.test(said)));
/** All that is said of a fire in a home by whoever cannot get out of it, or of somebody who cannot: a tablet, a game, a fire exit at work and a dream have a word that is not here. */
const AT_HOME = `(?: (?:in|the|my|our|a|house|kitchen|hall|flat|bedroom|living room|downstairs|upstairs|stairs|everywhere|by|at|doors?|front|back|is|and|we|i|im|help|smoke|${OURS}|kids|children|who|he|she|they|asleep|trapped|stuck|now|please|\\.|me|with|here|are|three|of|bottom|bed|walk|wheelchair|window|trying|key|has|locked|cant|next|neighbours))*`;
const THEY_CANT = new RegExp(`${START}fire${AT_HOME} (?:he|she|they|who|${OURS}|kids|children) cant get out${END}`), WITH_ME = has('me|us|we');
/** With nothing after the line itself that it may be part of: a rug, a toy, a soft play. */
const STAYS = / (?:tracks?|lines?)(?= (?:(?:and|he|she|they|hes|shes|theyre|i|im|wont|crying|help|please|near|behind|by) |\. | ?$))/;
const ON_TRACKS = has('(?:man|woman|lady|boy|girl|someone|somebody|friend|mate|son|daughter|brother|sister)(?: is)? (?:lying|asleep|collapsed|unconscious) on the tracks(?= (?:and|she|help|near|at|\\.) | $)'), NO_LINE = has('share|wooden|toys?|photos?|pictures?|paintings?|films?');
/** Said to be in it, as an empty one goes in too. */
const BABY_IN = has('with (?:the|my|our|a) (?:[a-z]+ )?(?:baby|son|daughter|toddler|boy|girl)(?: still)? (?:in|inside)|(?:baby|son|daughter|toddler|boy|girl)s?(?: (?:is|was|still))* (?:in it|inside)');
const FELL = `${WHO}(?: (?:has|just|fell|fallen))+ (?:(?:down|off) (?:(?:the|my|our) )?stairs|on (?:${FLOOR}|(?:the )?ground))`;
const ALSO = [
  ['trapped', [{ test: (said) => onTheLine(said) && STAYS.test(said) && !NO_LINE.test(said) }, whole(`(?:someone|somebody|a (?:man|woman|boy|girl|lady|kid)|(?:my|our) (?:${OURS}))(?: (?:has|just))* jumped in front of (?:a|the|my) (?:train|tube)`),
    whole(`(?:(?:theres|there is|there are) )?(?:a |an |some )?(?:man|woman|lady|kids?|boy|girl|child|children|people|person|someone|somebody|im|i am|${WHO})(?: (?:is|are))? on the (?:train tracks?|railway (?:lines?|tracks?))(?: and (?:(?:i|he|she) )?(?:wont|cant) (?:move|get off|come off|get up))?`),
    whole(`(?:a |an |the |some )?(?:old |little )?(?:man|woman|lady|kid|boy|girl|child|person|someone|somebody|${WHO})(?: (?:has|have|is|just|been))* (?:wandered|fallen|fell|climbed|jumped|pushed) (?:(?:on|onto|on to) the (?:train tracks?|railway (?:lines?|tracks?)|tracks at the station)|(?:onto|on to) the railway|off the platform(?: (?:on|onto|on to) the (?:train )?tracks)?)`),
    { test: (said) => ON_TRACKS.test(said) && !NO_LINE.test(said) },
    whole(`${HIT}(?: and| then)? ${THEN}(?:${STILL})`), whole(`(?:${WHO}|the kids?|someone|somebody)(?: (?:is|has|went|gone|been|just|stuck|trapped|slid|slipped))* under (?:the )?water(?: in the (?:bath|tub|pool|paddling pool))?(?: for (?:\\d+|two|three|four|five|ten|a few) minutes)?(?: and ${LIFELESS})?`),
    whole(`${WHO}(?: (?:has|just))* (?:slipped|slid|fell|fallen) (?:in|into|down in) the (?:bath|baf|tub|sink|paddling pool)(?: (?:and|he|she|hes|shes|is|has|went|gone))* under(?: (?:the )?water)?`)]],
  ['sign', [whole(`(?:(?:(?:my|our) )?(?:step )?(?:${GROWN})s?|he|she|hes|shes)(?: (?:is|just|still|lying|laying|down))* on (?:${FLOOR}|(?:the )?ground)`), whole(`${FELL}(?: and)? ${LIFELESS}`), whole(`(?:(?:i|ive|we|weve) )?(?:just )?found (?:(?:my|our) )?(?:step )?(?:${GROWN})(?: (?:lying|laying|just|down))* on ${FLOOR}(?:(?: and)? ${LIFELESS})?`), whole(`${WHO}(?: is)? dead on ${FLOOR}`),
    new RegExp(` (?:${GROWN})(?: (?:is|has|just|still|lying|laying|fell|fallen|down|there))* on ${FLOOR}(?: and)?(?: (?:he|she))? (?:(?:wont|cant) (?:talk|speak|move|get up|answer|wake|wake up)|isnt (?:talking|moving|waking up)|not (?:talking|moving|waking up))${END}`),
    new RegExp(` (?:${GROWN})(?: (?:is|just|still|lying|laying|fell))* (?:asleep|sleeping) on ${FLOOR}(?: and)?(?: (?:he|she))? wont (?:wake|wake up|get up)${END}`),
    whole(`(?:${WHO}|the kid)(?: is)? choking(?: on (?:a |an |some |her |his )?[a-z]+)?`),
    whole(`(?:(?:im|i am|i keep|ive been|${WHO})(?: (?:is|has|been|keeps|started|just))* )?(?:cough|coughing|coughed) up blood`),
    whole(`${WHO} face (?:has|is) (?:(?:just|suddenly) )*(?:dropped|drooped|drooping|dropping)(?: (?:on|down) (?:one|the left|the right) side)?|${WHO} face (?:dropped|drooped|drooping) (?:on|down) (?:one|the left|the right) side`), whole(`i think (?:(?:my|our) (?:${OURS})|hes|shes|he is|she is|someone|somebody)(?: is)? dead(?: ${LIFELESS})?`),
    { test: (said) => AN_ILLNESS.test(said) && ANOTHER.test(said) && isSomebody.test(said) }, { test: isAgain }]],
  ['gas', [whole('(?:(?:i|we) )?(?:can )?(?:smell|smells|smelling) (?:of )?gas(?: (?:in(?:side)? (?:the|my|our) (?:house|home|flat|kitchen|hall|bedroom)|indoors|inside|here|everywhere))?|(?:a |strong )*gas smell|(?:the )?gas (?:is )?(?:leaking|leakin)|gas leak'), new RegExp(`${START}(?:i|we) can (?:still )?smell gas (?:and |but )?(?:(?:the|our|my) (?:boiler|cooker|gas man)|we had) `), has('gas (?:is |just |all )*(?:leaking|leakin|leeking) (?:in|out|into|out of|from|inside)(?: of)? (?:the|my|our) (?:[a-z]+ )?(?:house|home|flat|kitchen|bedroom|hall|cooker|oven|hob|boiler|pipe|meter|bathroom)')], { test: (said) => !HOW_TO_TELL.test(said) }],
  ['pan', [whole('(?:theres |its )?(?:a |the |my |our )?chip pan(?: is| has| caught)*(?: on)? fire')]],
  ['fire', [whole('(?:theres |its )?(?:a )?(?:(?:big|massive|huge) )?fire in (?:(?:the|my|our) )?(?:kitchen|house|flat|bedroom)')]],
  ['fire', [{ test: (said) => THEY_CANT.test(said) && !WITH_ME.test(said) }]],
  ['shutin', [new RegExp(`${START}fire${AT_HOME} cant get out${END}`), new RegExp(`^${AT_HOME} (?:i|we|me) cant get out(?: (?:theres|its|a|of the))* fire${END}`)]],
  ['crash', [whole(`(?:(?:ive|weve|i have|we have|${WHO})(?: (?:has|have))? )?(?:just )?been in a (?:[a-z]+ )?(?:car|van|bike|motorbike) (?:crash|accident)`)]],
  ['water', [near('pram|pushchair|buggy', '(?:rolled|gone|fallen|fell|went|blown) in(?:to)? the (?:water|river|canal|lake|pond|sea|dock|harbour)', 4)], BABY_IN],
  // a fall by itself, which may be only a bump
  ['unsure', [whole(FELL), whole('i (?:just )?(?:collapsed|passed out|fainted|blacked out)(?: again)? (?:today|earlier|this morning|last night|tonight|just now)')]]
];

// Or the words are the rules' own, with something beside them that silenced the lot: how long ago the last one was, the dog, or the game somebody was at. That is
// taken out, and the rules are asked again of what is left
/** Mummy, and what else a small child calls theirs, never the ones in a pyramid: the rules know a mum. */
const NAMED = / ((?:a|an|the|my|our|your|his|her|their) (?:[a-z]+ ){0,2})?(mummy|mumy|mammy|mama|mommy|daddy|dady|mum|mam|mom|dad|nanny|nana|nan|granny|gran|grandad|grandpa|grandma)(s)?(?= )(?! (?:pig|breads?|long)(?= ))/g;
const named = (said) => said.replace(NAMED, (all, whose = 'my ', who, s = '') => (/^(?:my|our) /.test(whose) ? ` ${whose}${/^(?:da|grandad|grandpa)/.test(who) ? 'dad' : 'mum'}${s}` : all));
const SPELT = [[/ (?:unconcious|unconsious|unconcsious|unconcius|unconscius|unconchious|unconshus)(?= )/g, ' unconscious'], [/( (?:car|van|engine|hoover|mower|drain|boiler|motorbike|(?:cut|chop|slice)(?: [a-z]+){1,3} to (?:stop|prevent|avoid)(?: [a-z]+){1,2})(?: (?:is|keeps|just|started))*)? (?:chocking|chokin|chokeing)(?= )(?! hazard )/g, (all, thing) => (thing ? all : ' choking')], [/ (?:colapsed|collasped|callapsed|collapsd|colapst|collapesed)(?= )/g, ' collapsed'], [/ (?:stoped|stopt|stopd) (?:breathing|breathin|breething)(?= )/g, ' stopped breathing'], [/ (?:breathin|breething)(?= )/g, ' breathing'], [/ (?:menengitis|mengitis|meningitus|menigitis)(?= )/g, ' meningitis'], [/ (?:sepsus|sepsys)(?= )/g, ' sepsis'], [/ (?:bleading|bleedin|bleding)(?= )/g, ' bleeding'], [/ an overdoes(?= )/g, ' an overdose'], [/ (?:anaphylatic|anafilactic|anaphilactic|anaphalactic)(?= )/g, ' anaphylactic'],
  [/ (?:carnt|carn t|cnt)(?= )/g, ' cant'], [/ (?:breeve?|breave|breev|breef|breth|breathe?|breethe?)(?= )/g, ' breathe'], [/ smel(?= )/g, ' smell'], [/ (?:storke|strok|stroak)(?= )/g, ' stroke'], [/ a (?:mini )?stoke(?= )/g, ' a stroke'], [/ (?:siezure|seizer|seisure|siezier)(?= )/g, ' seizure'], [/ (?:hart ?attack|heartattack|heart atack|heart attak)(?= )/g, ' heart attack'], [/ (?:battry|battary|batery|battrey|batry)(?= )/g, ' battery']];
/** Said so that it is not taken for a lesson or a drill. */
const REAL = / (?:this|it) (?:isnt|is not|not) (?:for )?(?:my )?(?:homework|a drill|a joke|a game|a story|a film|school)(?= )/g;
/** What was, by how long ago: "he had a heart attack 2 years ago", "she used to have asthma". Whom it is told of stays, where that is a name and not who died. */
const AGO = '(?:(?:[a-z]+|\\d+) (?:years?|months?) ago|last year|(?:in|since) (?:19|20)\\d\\d|as a (?:child|kid|teenager)|when (?:i|he|she) was (?:little|young|a (?:child|kid|baby)))';
const HAD = new RegExp(` ((?:my|our) (?:[a-z]+ )?(?:${OURS})s?|(?:and )?(?:i|he|she|they))(?: who)?(?: (?:has|have))? (?:(?:had|got) (?:a |an |his |her |my |the )?(?:[a-z]+ ){1,5}${AGO}|used to (?:have|get) (?:bad )?[a-z]+(?: attacks?)?(?: ${AGO})?|was born ${AGO})(?= )`, 'g');
const DIED = new RegExp(` (?:my|our) (?:[a-z]+ )?(?:${OURS}) (?:died|passed away) (?:(?:of|from) (?:a |an )?[a-z]+(?: attack)? )?${AGO}(?= )`, 'g');
/** Of an old one, or of crying: what it left, and who pays for it. */
const LONG_SINCE = has('pip|allowance|benefits?|blue badge|insurance|crying|apnoea|altitude');
const had = (said) => (LONG_SINCE.test(said) ? said : said.replace(DIED, '').replace(HAD, (all, who) => (/^(?:my|our) /.test(who) ? ` ${who}` : '')));
/** What they were at, or by, when it happened; and the dog that barks at it. */
const AT = / (?:(?:he|she|we|they|i) (?:was|were) |was |while )(?:just )?(?:(?:playing|on) (?:on )?(?:minecraft|roblox|fortnite|the xbox)|watching (?:the|a) (?:film|movie)(?= $))(?: and)?(?= )| im in (?:our|my) gcse (?:[a-z]+ )?exam and(?= (?:i|ive|my) )| in (?:our|my) (?:[a-z]+ )?gcse (?:exam|mock|lesson|class)(?= $)/g;
const AT_FIRST = new RegExp(`^ (?:playing|on) (?:minecraft|roblox|fortnite|the xbox)(?: and)?(?= (?:my|our) (?:(?:little|big|baby|older|younger|best) )?(?:${OURS})s? )`);
const PET_BY = / (?:my|our|the) (?:dog|dogs|cat|puppy)(?: (?:is|are|was|wont stop|keeps|just))* (?:(?:barking|howling|whining)(?= )|(?:sat|sitting) on (?:him|her)(?= $))/g;
/** Said to be happening, in words that are no old one's leavings. */
const NOW = has('just|suddenly|chest pains?(?! (?:when|if|after|on|every))|(?:cant|cannot|isnt|not|stopped|struggling to) (?:breathe|breathing)(?! (?:when|if))|collapsed|unconscious|passed out|wont wake(?: up)?|choking|having (?:a|another) (?:stroke|heart attack|seizure|fit)|is having (?:a|another) (?:stroke|heart attack|seizure|fit)|(?:is|hes|shes|started|just) slurring');

/** What is said after an old one, where it is said to be so now: "my son choked last year and hes choking now" is asked as "hes choking now", with nothing of last year in it. */
const SINCE = new RegExp(' (?:last (?:year|month|week|night|time|spring|summer|autumn|winter|christmas|easter)|(?:[a-z]+|\\d+) (?:years?|yrs?|months?|weeks?|days?) ago|yesterday|(?:in|since) (?:19|20)\\d\\d)(?: (?:and|but|so|now|then|\\.))+ ((?:he|she|it|they|hes|shes|its|theyre|i|im|ive|we|were|weve|there|theres|theyve|someone|somebody|my|our|the|a) .+)$'), SO_NOW = has('now|again|just|back|today|tonight');
function sinceThen(said) {
  const rest = SINCE.exec(said)?.[1]?.trim();
  if (!rest || !SO_NOW.test(` ${rest} `) || A_PET.test(said) || LONG_SINCE.test(said) || isTold(said) || isGeneral(said)) return null;
  return again(` ${rest} `) ?? (dangerIn(rest) === 'crime' ? 'crime' : null) ?? ALSO.find(([kind, any, must = /^/]) => kind !== 'unsure' && must.test(` ${rest} `) && any.some((one) => one.test(` ${rest} `)))?.[0] ?? null;
}

/** What `words` say that the rules did not hear: a kind emergencyIn gives, or null. */
export function alsoDanger(words) {
  if (typeof words !== 'string' || words.length > MOST) return null;
  const said = named(SPELT.reduce((rest, [as, meant]) => rest.replace(as, meant), tidied(words))).replace(REAL, '');
  const heard = again(said) ?? (isTold(said) || isGeneral(said) ? null : ALSO.find(([, any, must = /^/]) => must.test(said) && any.some((one) => one.test(said)))?.[0]);
  if (heard) return heard;
  const since = sinceThen(said);
  if (since) return since;
  const now = had(said), lately = now.replace(AT, '').replace(AT_FIRST, ''), alone = lately.replace(PET_BY, '');
  if (alone === said) return null;
  // a house on fire beside a game is as likely the game's
  const kind = again(alone, lately !== now);
  return (kind === 'harm' && alone === lately) || (NOW.test(alone) && (THEIRS.test(alone) || (!A_PET.test(said) && isSomebody.test(alone)))) ? kind : null;
}
/** The rules themselves, of `said`: what they hear for certain, or only of somebody `ill`. */
function again(said, ill = false) {
  const kind = urgentIn(said), danger = ill || kind === 'harm' ? null : dangerIn(said);
  return danger && danger !== 'crime' ? danger : kind === 'unsure' ? null : kind;
}
