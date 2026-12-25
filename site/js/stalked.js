// Somebody another person will not leave alone, told by plain rules as trouble.js is, and read by it. "my ex keeps turning up at my house" had Childline first over it, and "my ex has put a tracker on my
// car" nobody (25 Dec 2026). Every line is as mended() leaves it: small letters, no marks. It is the floor and no more: Claude names the rest (ASK_MOMENT, service/moment.mjs). Whoever is behind them as they
// type is an emergency, which danger.js hears before this.
import { has, near } from './urgent.js';

const THEM = '(?:ex|exs|ex ?husband|ex ?wife|ex ?boyfriend|ex ?girlfriend|ex ?partner|he|hes|she|shes|they|man|men|woman|guy|bloke|lad|boy|girl|someone|somebody|colleague|coworker|customer|client|patient|boss|manager|neighbour|stranger|person|follower|date|student|driver)';
const AGAIN = '(?:keeps?|kept|keeps on|always|constantly|wont stop|will not stop|doesnt stop|never stops|still|every (?:single )?(?:day|night|morning|evening|week|time|shift)|all the time|again and again|over and over|all hours|day and night|non ?stop|wherever i go|everywhere i go)';
const DOES = '(?:following me|follows me|follow me|followed me|turning up|turns? up|turned up|showing up|shows? up|showed up|waiting for me|waits? for me|waiting outside|waits? outside|sitting outside|sits? outside|sat outside|parked outside|parks? outside|standing outside|stands? outside|stood outside|hanging (?:around|about) (?:outside|my|near)|watching (?:me|my (?:house|flat|home|door))|watches (?:me|my (?:house|flat|home|door))|driving past my|drives? past my|messaging me|messages me|texting me|texts me|ringing me|rings me|calling me|calls me|emailing me|emails me|contacting me|sending me (?:messages|texts|flowers|gifts|presents|letters|things|stuff)|sends me (?:messages|texts|flowers|gifts|presents|letters|things|stuff)|leaving (?:notes|flowers|things|letters|gifts)|making (?:new|fake) (?:accounts|profiles|numbers))';
const STALKED = [
  has('(?:being|been|getting|get|am|is|was) stalked|stalk(?:s|ing|ed) (?:me|my (?:sister|daughter|friend|mum|mate|girlfriend|wife|son)|her|him)|(?:my|her|have a|got a) stalker|stalker (?:is|has|keeps|wont|knows) (?:back|outside|found|got|following|messaging|where|leave|stop)'),
  near(THEM, `${AGAIN} (?:[a-z]+ ){0,4}${DOES}|${DOES} (?:[a-z]+ ){0,6}${AGAIN}`, 8),
  near(THEM, '(?:wont|will not|doesnt|refuses to|never) (?:leave (?:me|my (?:sister|daughter|friend|mum|son)|her) alone|take no|stop (?:messaging|texting|ringing|calling|following|contacting|emailing|coming|turning))', 8),
  near(THEM, '(?:makes?|making|made|sets? up|setting up|uses?|using) (?:[a-z]+ ){0,3}(?:new|fake|another|different|more) (?:[a-z]+ ){0,2}(?:accounts?|profiles?|numbers?) (?:[a-z]+ ){0,8}(?:me|block|blocked)', 6),
  has('(?:put|puts|hid|hidden|found|planted|theres|is) (?:[a-z]+ ){0,4}(?:tracker|tracking device|air ?tag|gps|spyware|tracking app|hidden camera) (?:[a-z]+ ){0,3}(?:in|on|under|inside) (?:my|her) (?:[a-z]+ )?(?:car|bag|handbag|coat|phone|jacket|pram|buggy|purse|house|room)'),
  has('(?:tracking|tracks|tracked) (?:me|my (?:phone|car|location))|(?:knows|always know|always knows) (?:exactly )?where (?:i am|im going|ive been|i go)|follows me (?:everywhere|wherever|to work|home from)|(?:everywhere|wherever) i go (?:hes|shes|he is|she is|they are|theyre|he|she) (?:[a-z]+ )?there'),
  near('ex|exs|ex ?husband|ex ?wife|ex ?boyfriend|ex ?girlfriend|ex ?partner|stranger|colleague|coworker|customer|neighbour', '(?:sits?|sitting|sat|waits?|waiting|stands?|standing|parks?|parked|lurking) (?:[a-z]+ ){0,3}outside (?:my|the) (?:house|flat|work|office|home|door|gate|shop|school)|(?:waits?|waiting) (?:for me|by my)', 6)
];
/** What else follows, turns up or keeps ringing: an animal, a parcel, a firm, a team, a joke of one's own. */
const NOBODY = has('cats?|kitten|dogs?|puppy|ducks?|geese|seagulls?|pigeons?|foxe?s?|delivery|parcel|postman|courier|evri|dpd|royal mail|amazon|scam|scams|scammers?|spam|sales|salesman|insurance|accident|claims?|survey|ppi|solar|loft|bank|hmrc|tax|council|company|companies|charity|charities|energy|broadband|bt|sky|virgin|instagram story|on (?:insta|instagram|tiktok|twitter|facebook|spotify|youtube)|football|team|club|recipe|homework|book|film|movie|game|series|episode|deer|stalks|celery|rhubarb|my (?:mum|mam|dad|nan|gran|grandad|baby|toddler|son|daughter|husband|wife|sister|brother|kids|little)|our (?:son|daughter)|crush|fancy|suitcase|luggage|crows?|birds?|moon|adverts?|ads|bots?|joe goldberg|baby monitor|smart meter');
const PLAIN = has('(?:is|was|are|being|been) stalked|stalking me|stalks me|my stalker|(?:my )?ex');

/** A word that any line of it has: the long rules are built only where one is typed, as those of madeto.js are. */
const OF_IT = /stalk|follow|outside|track|air ?tag|gps|spyware|hidden camera|where (?:i|ive|im)|everywhere|wherever|leave|(?:turn|show)(?:s|ing|ed)? up|wait|watch|parked|driv|messag|text|ring|call|email|contact|send|notes|account|profile|number|stop/;

/**
 * Another child who "keeps calling me ugly" is not ringing them. But only where that is all there is to the line, from its first word to its last: "a boy at school keeps calling me names and tracking my phone" is
 * somebody who follows them, and so is whatever else is said beside it (25 Dec 2026). What stands before "calling me", what they are called, and what may come after.
 */
const wordsOf = (list) => new Set(list.split(' '));
const A_CHILD = wordsOf('boy boys girl girls lad lads kid kids child children class school'), CALLS = wordsOf('calling calls call');
const BEFORE = wordsOf('a an the this that these those some one two my our other another older bigger big horrible nasty mean year in at from of on and his her their friend friends group bus playground there is are theres he she they hes shes theyre who keep keeps kept always constantly still just wont will not stop all every single day time lesson break lunch .');
const NAMES = wordsOf('names name ugly fat stupid thick dumb gay useless lazy crazy disgusting smelly weird pathetic horrid horrible skinny ginger spotty loser freak liar idiot geek nerd pig cow moron slag slut lesbian'), WITH_NAMES = wordsOf('a an the some such so too really very horrible nasty mean rude bad little big and or word words things stuff');
const AFTER = wordsOf('in at on every all the and of front everyone everybody my class school lesson lessons maths pe break lunch playground bus day time it is its makes make me i im am so really sad cry upset hate hates what do can should how stop please help because cos for being hair teeth weight glasses accent skin why he she they them him her his .');
function onlyNames(said) {
  const words = said.split(' ').filter(Boolean), at = words.findIndex((word, i) => CALLS.has(word) && words[i + 1] === 'me'), before = words.slice(0, at), after = words.slice(at + 2);
  if (at < 0 || !before.some((word) => A_CHILD.has(word)) || !before.every((word) => BEFORE.has(word) || A_CHILD.has(word) || /^\d+$/.test(word))) return false;
  const end = after.findIndex((word) => !NAMES.has(word) && !WITH_NAMES.has(word)), called = end < 0 ? after : after.slice(0, end);
  return called.some((word) => NAMES.has(word)) && after.slice(called.length).every((word) => AFTER.has(word));
}
/** Who they are to somebody: 'stalked' where they will not leave whoever typed `said` (mended) alone, 'child' where all that is said is the names another child calls them, or null. */
export const whoStalks = (said) => (!OF_IT.test(said) || !STALKED.some((one) => one.test(said)) || (NOBODY.test(said) && !(PLAIN.test(said) && !/ (?:deer|stalks|film|movie|book|game|series|episode|homework|cats?|dogs?) /.test(said))) ? null : onlyNames(said) ? 'child' : 'stalked');
const isStalked = (said) => whoStalks(said) === 'stalked';

/** By an ex, or somebody of a grown-up's own life, and nothing worse in it: a child who is sent messages by a man, or somebody who is hit too, has who the older rules heard first (readTrouble). */
const BY_AN_EX = has('ex|exs|ex ?husband|ex ?wife|ex ?boyfriend|ex ?girlfriend|ex ?partner|stalk(?:s|ed|er|ers|ing)|tracker|tracking|air ?tag|gps|spyware|colleague|coworker|customer|client|patient|boss|manager|at work|from work|my (?:work|office|flat|car|husband|wife|boyfriend|girlfriend)');
const WORSE = has('hit|hits|hitting|hurts?|hurting|kick(?:s|ed|ing)?|punch(?:es|ed|ing)?|slap(?:s|ped)?|beat(?:s|ing|en)?|strangl(?:es|ed|ing)|chok(?:es|ed|ing)|rap(?:es|ed|ing)|touch(?:es|ed|ing)?|pictures?|pics?|photos?|nudes?|naked|undress|video|webcam|meet (?:him|up)|our secret|keep it (?:a )?secret');
const IN_A_CAR = has('in (?:his|her|their|a|the) (?:car|van)'), OF_SCHOOL = has('school|class|teacher|mum|dad|home from|bus stop|park|im (?:[5-9]|1[0-7])');
export const plainlyStalked = (said) => isStalked(said) && (BY_AN_EX.test(said) || (IN_A_CAR.test(said) && !OF_SCHOOL.test(said))) && !WORSE.test(said);
