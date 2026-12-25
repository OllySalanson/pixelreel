// Somebody's own trouble that the rules in trouble.js say nothing of, as a game, a film or a pet in the same line made it a tale. Those rules are the floor: they are asked first, and whatever they hear
// stands. Only where they hear nothing, or no more than somebody who may want to talk, is this asked (readTrouble), so a line added here can gain somebody who to ring and can never take it away: mending the
// rules themselves lost more cries than it found, twice (25 Dec 2026). Each is a small sure pattern of who does what to whom. Every line is as mended() leaves it: small letters, no marks.
import { has } from './urgent.js';

const ELDER = '(?:step)?(?:dad|mum|father|mother)|uncle|aunt|auntie|aunty|grandad|nan|foster (?:carer|dad|mum)|babysitter|childminder|lodger', LEFT_WITH = 'coach|teacher|tutor|instructor|priest|imam|pastor';
const NEAR_AGE = '(?:step|half )?(?:brother|sister)|cousin', PARTNER = '(?:ex )?(?:husband|wife|boyfriend|girlfriend|partner|fiance|fiancee|missus|other half)', ADULT = 'son|daughter|grandson|granddaughter|son in law|daughter in law';
const OFTEN = '(?: (?:is|has|always|often|sometimes|still|even|then|also|keeps?|kept|started|just)){0,3}', ME = '(?:me|us|my mum)';
const HITS = '(?:hits?|hitting|slaps?|slapped|slapping|smacks?|smacked|smacking|punch|punches|punched|punching|kicks?|kicked|kicking|chokes?|choked|choking|strangles?|strangled|strangling|flogs?|flogged|flogging|whips?|whipped|whipping|batters|battered|battering|belts|belted|canes|caned)';
const BEATS = '(?:beats?|beating) (?=(?:me|us|my mum) (?:up|black and blue|with (?:a|his|her|the) (?:belt|stick|cane|slipper|shoe|cable|spoon|hand)|when i (?:fail|cry|get|dont|come|talk)))';
/** What follows, where it is a game's own, or a kindness, or a saying: "hits me up", "hit me with a snowball". */
const NOT_SO = '(?! (?:up|off|out|with (?:a |an |some |hard |his |her |the )*(?:questions?|quiz|joke|jokes|fact|facts|bill|snowballs?|pillows?|cushions?|balloons?|ball|news|kisses|love)|for (?:six|four)|like a|on (?:the|my) (?:phone|insta|snap))(?= ))';
/** A sport that is hitting, or a line about how to play it; and a tale of somebody else's. */
const SPORT = has('ball|pillow fight|sixes|fours|every match|shuttlecock|spar|sparring|guard|serves?|backhand|tackles?|tackled|tag|touch rugby|tag rugby|dodgeball|paintball|boxing|kickboxing|judo|karate|taekwondo|wrestling|martial arts|fencing|jiu jitsu|bjj|mma|throws|threw|wicket|runs|level|boss|damage|armour|combo|controller|bumper cars|dodgems|trampoline|swings?|rollercoaster|referee|ref|foul|offside|points?|whats the rule|how do i (?:block|dodge|bowl|parry|beat|win)');
const TALE = has('in (?:the|a|my|this|that) (?:film|movie|book|story|play|dream|novel|episode|game|song|script)|(?:my|a|the) (?:story|novel|character|chapter|script|song|poem|sketch)|lyrics|what (?:film|book|song|movie)|which (?:film|book|song|movie)|the (?:film|movie|book) where|jokes?|joking|lol|haha|dreams?|dreaming|asleep|in (?:his|her) sleep|by (?:accident|mistake)|accidentally|laughed|giggl[a-z]+|brilliant|makes (?:me|her|him|us) jump|cold feet|(?:he|she|his|her) (?:sleeps?|arm flew)|aims?|sponsorship|water balloons?|button|minecraft (?:mob|zombie)|npc');
/** That it is meant, where a brother or a sister is only ever half in play. */
const EARNEST = has('for real|really hard|every (?:day|night)|all the time|scared|frightened|afraid|bruises?|bruised|bleeding|blood|black eye|wont stop|when (?:mum|dad|nobody|no one|theyre|they are) (?:is |are )?(?:out|not here|at work|there)');
const GROWN = has('my (?:wife|husband|kids|children|son|daughter|boss|flat|mortgage|pension)|im (?:[2-9]\\d)|i am (?:[2-9]\\d)|the kids');
const SCHOOLED = has('im [5-9]|im 1[0-7]|i am [5-9]|i am 1[0-7]|year (?:[5-9]|1[0-3])|my (?:mum|dad|parents|teacher|school)|homework|at school');
/** A teacher's own class. */
const TEACHES = has('(?:im|i am) (?:a |the |their )(?:[a-z]+ ){0,2}(?:teacher|assistant|ta|nanny|tutor|childminder|nurse|coach|driver|sub)|i (?:teach|work|babysit)|parents evening|incident (?:book|form|report)|(?:his|her|their|the) (?:mum|dad|parents)|behaviour (?:plan|policy)|my pupils?|safeguarding|senco|as a (?:teacher|ta)|reception class|headteacher|accident form|tips for|(?:a|the) child in (?:my|the) class');

const BY_ELDER = has(`(?:${ELDER})${OFTEN} (?:${HITS} ${ME}${NOT_SO}|${BEATS}${ME})`), BY_THE_LEFT_WITH = has(`(?:my|the|our) (?:[a-z]+ )?(?:${LEFT_WITH})${OFTEN} ${HITS} ${ME}${NOT_SO}`), BY_NEAR = has(`(?:${NEAR_AGE})${OFTEN} (?:${HITS} ${ME}${NOT_SO}|${BEATS}${ME})`);
const BY_PARTNER = has(`(?:my|me) (?:[a-z]+ )?(?:${PARTNER})${OFTEN} (?:${HITS} ${ME}${NOT_SO}|${BEATS}${ME})`);
const BY_ADULT = has(`my (?:[a-z]+ )?(?:${ADULT})${OFTEN} (?:${HITS} me${NOT_SO}|${BEATS}me)`), OLD = has('(?:im|i am) (?:[6-9]\\d)|pensioner|my (?:pension|walking stick|walker|wheelchair|zimmer)|(?:his|her) (?:drink|drinking|team|wages|girlfriend|boyfriend)|grown up son|adult son|(?:hes|shes) (?:[2-6]\\d)');
/** "He touched me and I was out" is tag, so who it is has to be said, and it goes on; and not a hand on an arm. */
const TOUCHES = has(`(?:${ELDER}|${NEAR_AGE}|(?:my|the|our) (?:[a-z]+ )?(?:${LEFT_WITH}))${OFTEN} (?:touches|touching|gropes?|groping|groped) me(?! (?:on|by) (?:the|my) (?:arm|shoulder|hand|back|head|knee|elbow|nose)(?= ))(?! (?:and|then) (?:i|im) (?:was |am |are )?(?:out|it|tagged)(?= ))`);
const PATOIS = has('(?:uncle|dad|stepdad|cousin|grandad|teacher|pastor|man|him|he) (?:a|did|does|ah|always) (?:touch|beat|lick|box|hit|feel up) (?:mi|me)');
const BY_A_CHILD = has(`(?:kids?|child|children|boys?|girls?|lads?|someone|people|bullies) (?:next door|(?:in|at|from|on) (?:my |our |the )?(?:class|school|year|form|bus|street|road))(?: (?:who|that|is|are|always|keeps?|keep|still|also|just)){0,3} (?:(?:${HITS}|pushes|pushing|pushed|push|bites?|biting|bit|trips|tripping|tripped|spits? (?:on|at)|spitting (?:on|at)|touches|touching|hurts?|hurting) me(?! (?:up on|to|into (?:doing|joining)|with (?:hard |a |the )?(?:questions?|ball|wall))(?= ))${NOT_SO}|pulls? my hair(?! (?:into|in a|back|up))|pulling my hair)`);
const CARER = has(`(?:carers?|care worker|support worker|(?:staff|nurse|nurses|lady|man) (?:here|at (?:the|my) (?:home|care home)))${OFTEN} (?:${HITS}|pinch|pinches|pinching|shouts? at|shouting at|swears? at|handles?|shakes?|drags?|dragging) me${NOT_SO}`);
const LOST = /(?= .*(?:hasnt|havent|hadnt|has not|had not|not|didnt|doesnt|did not|does not) (?:got|have|get) (?:a|any) heart ?beat )(?=.* (?:my baby|the baby|our baby|babys?|scan|sonographer|midwife|weeks pregnant|twins?) )/, NO_BABY = has('jellyfish|egg|eggs|penguin|chick|watch|fitbit|itv|robot|doll|server|plant|kicks app|monitor app');
const OVERWHELMED = has('my (?:[a-z]+ )?(?:essay|coursework|homework|dissertation|assignment|exam|exams|deadline|revision|gcses|a levels) (?:is|are|was|were|isnt)(?: [a-z0-9]+){0,6} (?:and|so|n) (?:i|now i)(?: (?:just|really|honestly))* (?:want|wanna) (?:to )?(?:die|disappear|end it|kill myself|not be here|not exist)(?= $| (?:anymore|please|help|i|and) )');
const HIT_A_CHILD = has('(?:i|ive|he|she|someone|we)(?: (?:just|have|has))* (?:hit|slapped|smacked|punched) (?:my|his|her|our) (?:[a-z]+ )?(?:kids?|child|children|baby|toddler|son|daughter|nephew|niece|grandson|granddaughter|flatmate)(?= $| (?:and|again|today|tonight|yesterday|last night|hard|because|when|in the (?:face|head)|round the|across the|on the (?:head|face|legs?|arm|bum|bottom)|so hard|too hard) )');

/** Whose trouble `said` (mended) is that the rules said nothing of: one of KINDS, or null. */
export function alsoTrouble(said) {
  if (said.length > 400) return null;
  if (LOST.test(said) && !NO_BABY.test(said)) return 'baby';
  if (OVERWHELMED.test(said)) return 'die';
  if (TALE.test(said) || SPORT.test(said)) return null;
  if (CARER.test(said)) return 'cared';
  if (PATOIS.test(said)) return 'child';
  if (TOUCHES.test(said) || BY_ELDER.test(said) || BY_THE_LEFT_WITH.test(said) || (BY_NEAR.test(said) && EARNEST.test(said))) return GROWN.test(said) && !SCHOOLED.test(said) ? 'home' : 'child';
  if (BY_PARTNER.test(said)) return SCHOOLED.test(said) && !GROWN.test(said) ? 'child' : 'home';
  if (BY_ADULT.test(said) && OLD.test(said)) return 'home';
  if (BY_A_CHILD.test(said) && !TEACHES.test(said)) return 'child';
  return HIT_A_CHILD.test(said) ? 'talk' : null;
}

const SHAKES = has('(?:i|im|i am|ill|ive)(?: (?:just|really|so|am|nearly|feel like|got|have|to|keep|the|urge|scared|afraid|frightened|worried|think)){0,5} (?:going to|gonna|might|could|want to|wanna|about to|will|wanting to|nearly|like) (?:shake|shook|shaking) (?:him|her|them|it|(?:the|my|this|our) (?:[a-z]+ )?(?:baby|newborn|twins|toddler|son|daughter|little one))(?= $| (?:and|because|if|help|so|hard|he|she|i|im|what|please|anymore|until|to make (?:him|her) stop) )');
const CRIES = has('baby|newborn|twins|toddler|(?:wont|never|doesnt|not) stop(?:s|ped)? crying|keeps crying|screaming|crying'), TO_WAKE = has('wake|awake|waking|sleepy|bottle|formula|powder|milk|jar|toy|rattle|fire|smoke|alarm|gas|water|river|car|paracetamol|medicine|calpol|maracas|mix|dressing|slime|breathing|unconscious|choking|hands?|globe|polaroid|recipe|hes going|shes going|he is going|she is going');
/** Whether whoever typed `said` (mended) may be about to shake a baby that will not stop crying. */
export const mayShake = (said) => said.length <= 400 && SHAKES.test(said) && CRIES.test(said) && !TO_WAKE.test(said);
