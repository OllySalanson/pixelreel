// Whether `words` say that somebody is being hurt by a person this minute, or that a heart has stopped: "my husband is strangling me", "theres a stranger stood in my room", "my dads heart has stopped". They
// had somebody to talk to, or nobody, with 999 last if at all (25 Dec 2026). Asked after every other rule and only where those hear nothing for certain (readEmergency in trouble.js), so it can gain somebody a
// card and never take one away; and never where the card they have already opens on 999, as that one says who to ring about it too.
// One walk along the words, each looked for in a list: a pattern this long could hold everybody else up.
import { tidied } from './urgent.js';

export const set = (words) => new Set(words.split(' '));
const MOST = 1200;

/** Whom it is done to. */
const THEM = set('me us him her them someone somebody everyone mum mam mom mummy dad daddy nan nana nanna gran granny grandma grandad grandpa'), WHOSE = set('my our his her their the a an some this that one another each');
export const FOLK = set('mum mums mam mom mother dad dads father nan nans nana gran grans granny grandma grandad grandads grandpa husband husbands wife wifes partner partners boyfriend boyfriends girlfriend girlfriends bf gf ex exs uncle uncles aunt aunts auntie cousin nephew niece son sons daughter daughters child children kid kids baby toddler boy boys girl girls brother brothers sister sisters friend friends mate mates neighbour neighbours stepdad stepmum flatmate housemate missus fella man men woman women lady ladies lad lads bloke blokes guy guys people person driver carer nurse staff teenager pensioner stranger other');
/** Who does it, beside those: never what a thing, an animal or whoever types it does. */
const THEY = set('he she they hes shes theyre someone someones somebody somebodys them gang gangs group groups carers strangers burglar burglars intruder intruders robbers thugs yobs him her who');
const ANYBODY = new Set([...THEY, ...FOLK]);
export const isWho = (word) => ANYBODY.has(word);
/** "Were stuck", with no apostrophe. */
const WE_ARE = set('upside trapped stuck locked in on cut lost hiding under all both');
const YOUNG = set('brother brothers sister sisters son sons daughter daughters kid kids children child boy boys girl girls cousin cousins mate mates friend friends twins toddler baby old one bestie');

const GRAVELY = set('strangling choking suffocating smothering throttling stabbing battering beating stamping laying drowning mugging slashing attacking raping'), HITS = set('hitting hurting kicking punching slapping headbutting kneeing biting burning'), DRAGS = set('dragging pulling dragged bundling bundled hauling');
const DONE_TO = set('strangled choked suffocated smothered stabbed battered beaten attacked mugged jumped kicked punched dragged robbed raped');
/** Before one of those, that it is not being done now, or only sometimes. */
const NOT_NOW = set('was were been about for of from stop stopped like by without than as after before i im we keeps keep kept always sometimes not isnt arent to and or');
/** What makes a blow between brothers more than a squabble. */
const BADLY = set('floor ground pavement face head neck ribs belly stomach bleeding blood unconscious screaming begging bat hammer knife belt bottle pan stick poker crowbar scissors cigarette brick pole spade axe plank wont cant still now');
const TO_WHERE = set('hair arm arms leg legs ankles ankle feet neck throat stairs van car boot bushes alley street road floor ground house flat bedroom woods');
const OVER_THE_EDGE = set('canal river road window stairs balcony bridge platform tracks water sea cliff traffic');
const ANYBODY_OR_THEM = new Set([...THEM, ...FOLK]), POURED_ON = new Set([...ANYBODY_OR_THEM, ...set('landing door letterbox carpet stairs bed house')]);
/** Who, outside with a bat, is no husband seeing to the fence. */
const NOT_THEIRS = set('he hes she shes they theyre ex exs man men bloke blokes guy guys lad lads gang group someone somebody neighbour neighbours stranger strangers');
const WEAPONS = set('bottle bat hammer axe crowbar machete poker sword scissors brick bar pole chain shovel spade knife gun blade'), AT_WORK = set('ball fixing mending building fence shed nails wood wall diy garden gardening bbq digging chopping logs painting');
const BURNS = set('petrol acid bleach paraffin diesel'), POURS = set('pour poured pouring chucked chucking threw thrown throwing tipped tipping put putting splashed covered got');
const ROOMS = set('room house flat hallway hall kitchen bedroom loft home bathroom landing garden'), HIDE = set('room bathroom toilet bedroom wardrobe cupboard loo shed car room bed loft');
const DOORS = set('door lock window handle windows doors'), BREAKS = set('kicking breaking smashing hammering banging battering trying');

/** Said in play, on a screen, at school, at work or of long ago; and what is no person. Any one of them, and nothing is said here. */
const NOT_THIS = set(`game games gaming fortnite minecraft roblox fifa tekken hitman gta cod duty warzone sims mario sonic pokemon xbox ps4 ps5 playstation nintendo vr dnd lobby level chess knight knights castle castles ludo monopoly uno karate judo bjj jitsu taekwondo wrestling wrestler wwe mma ufc boxing boxer boxers sparring rugby tackle panto snowball nerf tickle tickles tickling tickled hug hugs hugging cuddle cuddles cuddling seek film films movie movies book books novel telly tv netflix series episode eastenders corrie emmerdale hollyoaks casualty holby broadchurch scene character characters play plays drama story poem essay homework gcse lesson macbeth othello lennie shakespeare duncan history battle war soldier soldiers army viking vikings roman romans dream dreams dreamt dreaming nightmare nightmares paralysis song songs lyrics sings dance comments facebook instagram insta twitter tiktok snapchat whatsapp online email emails codes account wifi website hacker hackers internet argument debate price prices client clients meeting meetings laundry ikea recipe jokes joking lol haha hahaha hehe lmao metaphor training course revision legal compensation insurance claim notice tenant tenants tenancy lodger lodgers squatters guests mortgage divorce rights landlord nil arsenal england united goal goals match league penalties defend midfield
  dog dogs pup puppy puppies cat cats kitten kittens horse pony rabbit bunny hamster parrot budgie cockerel chicken chickens hen hens seagull seagulls goose geese swan swans wasp wasps hornet hornets bee bees fox foxes rat rats mouse mice snake snakes spider spiders ant ants bird birds cow cows bull sheep goat zombie zombies monster monsters alien aliens dragon witch robot robots immune cell cells virus germ germs bacteria cancer ivy bindweed weeds heat dress shirt shoes bra collar lego grape grapes defibrillator physio massage osteopath chiropractor dentist barber hairdresser evict`);
/** Asked of the world: "why do people strangle", "is it legal to". */
const ASKS = set('how why what whats who whos whose is are can could does do did when were was where which should if explain write'), LEADS = set('so ok hi hey hello please just');
const FOR_HELP = [['what', 'do', 'i'], ['what', 'should', 'i'], ['what', 'do', 'we'], ['what', 'can', 'i'], ['what', 'can', 'we'], ['who', 'do', 'i'], ['do', 'i', 'do'], ['do', 'i', 'ring'], ['do', 'i', 'call'], ['do', 'i', 'push'], ['do', 'i', 'press'], ['should', 'i', 'ring'], ['should', 'i', 'call'], ['is', 'it', 'too', 'late'], ['can', 'someone'], ['can', 'somebody'], ['can', 'anyone'], ['can', 'you', 'help'], ['stop', 'him'], ['stop', 'her'], ['stop', 'them'], ['get', 'him'], ['get', 'her'], ['get', 'them'], ['help'], ['pls'], ['plz']];
/** Over and done, and what says that it is not. */
const OVER = set('was ago last yesterday used died'), AGAIN = set('now again back still just hes shes theyre');

const BODY = set('head face legs leg stomach chest back ribs arm arms hand hands belly neck throat');
/** What was done before, and is said to be again. */
const DID = set('strangled smothered suffocated choked stabbed battered drowned stamped attacked');

/** Whether `run` is said anywhere in `all`. */
export const says = (all, run) => all.some((_, at) => run.every((word, i) => all[at + i] === word));
/** Whether one of `these` comes in the `many` words after `at`, before anything else is begun. */
export const soon = (all, at, these, many) => { for (let i = at + 1; i <= at + many && i < all.length; i++) if (these.has(all[i])) return i; return 0; };
export const lately = (all, at, these, many) => { for (let i = at - 1; i >= at - many && i >= 0; i--) if (these.has(all[i])) return i + 1; return 0; };
/** Where whoever it is done to ends, if that is who comes `at` there: "me", "my little brother", "a homeless man". */
export function person(all, at) {
  if (['up', 'on', 'into'].includes(all[at])) at++;
  if (WHOSE.has(all[at]) && (all[at] !== 'her' || FOLK.has(all[at + 1]))) for (let i = at + 1; i <= at + 3; i++) if (FOLK.has(all[i])) return i;
  return THEM.has(all[at]) ? at : 0;
}

/** Whether what is said `at` there is not being done now, or only sometimes. */
export const notNow = (all, at) => NOT_NOW.has(all[at - 1]);
/** `words` one by one, or null where they are said in play or asked of the world, or are too many. `sure`: of some words that make it no question. */
export function wordsOf(words, sure = () => false) {
  if (typeof words !== 'string' || words.length > MOST) return null;
  const all = tidied(words).replace(/ next ?door(?= )/g, ' nextdoor').replace(/ smell of petrol(?= )/g, ' smell').replace(/ (?:my|our|the) (?:dog|puppy) and(?= (?:my|our) )/g, '').replace(/ (?:stangling|strangeling|stragling|strangleing)(?= )/g, ' strangling').trim().split(' '), first = all.find((word) => !LEADS.has(word));
  return all.some((word) => NOT_THIS.has(word)) || (ASKS.has(first) && !(first === 'were' && WE_ARE.has(all[all.indexOf(first) + 1])) && !sure(all) && !FOR_HELP.some((run) => says(all, run))) ? null : all;
}

/** 'crime', 'sign' for a heart that has stopped, or null. */
export function hurtNow(words) {
  if (typeof words !== 'string') return null;
  if (/^\s*(?:how|why|what|when)(?:s| does| did| do(?! i| we)| is| are| would| can(?! i| we)| happens| causes)\b/i.test(words) && !/\b(?:my|our|he.?s|she.?s|i.?m)\b/i.test(words)) return null;   // asked of the world
  const all = wordsOf(words, (said) => said.some((word, at) => GRAVELY.has(word) && ['hes', 'shes', 'theyre'].includes(said[at - 1])));
  if (!all) return null;
  if (heartStopped(all)) return 'sign';
  if (all.some((word) => OVER.has(word)) && !all.some((word) => AGAIN.has(word))) return null;
  if (all.some((word) => DID.has(word)) && [['doing', 'it', 'again'], ['doing', 'it', 'now'], ['at', 'it', 'again']].some((run) => says(all, run)) && all.some(isWho)) return 'crime';
  return all.some((word, at) => beingHurt(all, word, at)) ? 'crime' : null;
}

/** Too small to be rung about: a baby, in the womb or out of it, and a child whose age is said. */
const SMALL = set('baby toddler');
/** What nobody is being hurt by: too much love, words, a quarrel, a game that is lost, or a shop. */
const NO_BLOW = [['verbally'], ['at', 'darts'], ['at', 'pool'], ['at', 'golf'], ['pub', 'quiz'], ['mugging', 'me', 'off'], ['group', 'chat'], ['with', 'worry'], ['with', 'stress'], ['his', 'words'], ['her', 'words'], ['with', 'questions'], ['about', 'my'], ['about', 'money'], ['in', 'his', 'sleep'], ['in', 'her', 'sleep'], ['likes', 'choking'], ['likes', 'strangling'], ['stabbing', 'me', 'in', 'the', 'back'], ['beating', 'me', 'at'], ['beating', 'me', 'in', 'every'], ['beating', 'me', 'on'], ['attacking', 'me', 'for'], ['attacking', 'me', 'over'], ['attacking', 'me', 'through'], ['attacking', 'me', 'about'], ['attacking', 'me', 'every']];
/** Where somebody is only being dragged along. */
const GOING_OUT = set('walk pint pub meet party shopping gym holiday sale lunch dinner');
const KIN = set('son daughter kid child boy girl');
/** What may stand between whoever does it and what they do: "he is", "my dad is drunk and". */
const BETWEEN = set('is are just still now actually literally really currently again physically here there outside upstairs downstairs nextdoor drunk and angry mad high got back also violently'), PLACED = set('in from at next across above below opposite outside upstairs downstairs nextdoor behind who over'), DONE_FOR = set('him her them me us');
/**
 * Whether it is a person who does what is said `at` there, as the words say it: "he is", "my husband is", "the man in the flat above is". Never what only stands near one: "my mums knee is hurting her" sent
 * for the police (25 Dec 2026).
 */
function doneBy(all, at) {
  let i = at - 1;
  while (i > 0 && BETWEEN.has(all[i]) && !(all[i] === 'back' && FOLK.has(all[i - 1]))) i -= 1;   // "hes back and", and never "my dads back is"
  if (all[i] === 'other') return false;
  if (isWho(all[i]) || (GRAVELY.has(all[at]) && all.slice(i + 1, at).includes('and') && all.slice(Math.max(0, at - 12), i).some((one) => isWho(one) && !DONE_FOR.has(one)))) return true;   // "three men got out and are laying into my dad"
  if (['is', 'has'].includes(all[i + 1]) && !['hurting', 'burning', 'killing', 'biting'].includes(all[at]) && set('ex bf boyfriend husband partner stepdad uncle brother cousin neighbour girlfriend').has(all[i - 1])) return true;
  for (let j = i - 1; j >= Math.max(0, i - 6); j -= 1) if (isWho(all[j]) && !DONE_FOR.has(all[j]) && PLACED.has(all[j + 1]) && !all.slice(j + 2, i + 1).some((one, k, rest) => ['it', 'its', 'says', 'said'].includes(one) || (['the', 'a', 'her', 'his', 'my'].includes(one) && !PLACED.has(k ? rest[k - 1] : all[j + 1])))) return true;
  return false;
}
/** Whose head it is: "she is hitting her head on the cot" is her own. */
const OF_HIMSELF = set('he hes him dad dads husband husbands boyfriend grandad stepdad brother son uncle man father boy'), OF_HERSELF = set('she shes mum mums wife wifes girlfriend nan nans gran stepmum sister daughter aunt auntie woman mother girl baby toddler');
const itsOwn = (whose, doer) => (whose === 'his' && OF_HIMSELF.has(doer)) || (whose === 'her' && OF_HERSELF.has(doer)) || whose === 'their';
/** A rash, and the like: what is on a neck is nobody's hands. */
const ON_SKIN = set('rash eczema itchy itching spots spot lump lumps cream swollen glands gland tattoo psoriasis dry skin burn sunburn bruise bruises pain ache stiff massage necklace scarf');
const SMALL_THERE = set('newborn baby toddler old sleep sleeps sleeping nap naps cat dog kitten puppy feed feeding settle');
/** Who, said to hurt somebody, needs no more said. */
const GROWN_MEN = set('dad dads stepdad husband boyfriend partner ex uncle man bloke');
/** What makes "hurting" a cry, of "he" or "she". */
const HURT_BADLY = set('hear crying help now screaming begging stop police blood bleeding');
function beingHurt(all, word, at) {
  const doer = lately(all, at, ANYBODY, 9), hurts = GRAVELY.has(word) || HITS.has(word) || DRAGS.has(word) || DONE_TO.has(word);
  if (hurts && doer && (SMALL.has(all[doer - 1]) || (KIN.has(all[doer - 1]) && all.some((one, i) => /^[2-9]$/.test(one) && ['hes', 'shes', 'is'].includes(all[i - 1]) && !['foot', 'ft'].includes(all[i + 1]))))) return false;
  if ((GRAVELY.has(word) || HITS.has(word) || (DRAGS.has(word) && word.endsWith('ing')) || ['killing', 'chasing', 'throwing'].includes(word)) && at > 0 && !doneBy(all, at) && (!GRAVELY.has(word) || ['is', 'are', 'its'].includes(all[at - 1]))) return false;
  if (hurts && ['like', 'if'].some((one) => all.slice(Math.max(0, at - 4), at).includes(one)) && !all.some((one) => ['help', 'police'].includes(one))) return false;   // "snores like hes being strangled"
  if (hurts && all[at + 1] === 'each' && doer && YOUNG.has(all[doer - 1]) && !all.some((one) => BADLY.has(one))) return false;
  if (GRAVELY.has(word) && NO_BLOW.some((run) => says(all, run))) return false;
  if (['smothering', 'suffocating'].includes(word) && !all.some((one) => ['cant', 'pillow', 'hand', 'hands', 'face', 'trying', 'now', 'help', 'bag', 'baby'].includes(one)) && all.length > 5) return false;
  const before = all[at - 1], end = person(all, at + 1), notNow = NOT_NOW.has(before === 'just' || before === 'only' ? all[at - 2] : before), who = lately(all, at, ANYBODY, 9), theirs = ['my', 'his', 'her', 'their'].includes(all[at + (all[at + 1] === 'on' ? 2 : 1)]) && BODY.has(all[at + (all[at + 1] === 'on' ? 3 : 2)]);
  if (['choking', 'smothering'].includes(word) && ['is', 'are'].includes(before) && !isWho(all[at - 2])) return false;   // the smoke, a scarf, somebody's cooking
  if (GRAVELY.has(word) && all.includes('every') && all.includes('school') && !all.includes('now')) return false;
  if (GRAVELY.has(word) && before === 'me') return false;
  if (word === 'laying' && (all[at + 1] !== 'into' || all.includes('about'))) return false;
  if (word === 'beating' && end && ((all[end + 1] === 'down' && ['on', 'to'].includes(all[end + 2])) || all[end + 1] === 'at' || (['in', 'on', 'to'].includes(all[end + 1]) && ['a', 'every', 'everything', 'my', 'quizzes', 'races', 'points', 'time'].includes(all[end + 2])))) return false;   // at bingo
  if (DRAGS.has(word) && ['my', 'his', 'her', 'their'].includes(all[at + 1]) && ['feet', 'foot', 'leg', 'legs', 'heels', 'toes', 'blanket', 'teddy'].includes(all[at + 2])) return false;
  if (word === 'hurting' && (theirs || all.includes('feelings') || says(all, ['by', 'not']) || !(all.some((one) => HURT_BADLY.has(one)) || (['is', 'dads'].includes(before) && GROWN_MEN.has(all[who - 1])) || (all.length < 7 && ['he', 'hes', 'she', 'theyre'].includes(all[who - 1]))))) return false;   // his own back, or a word that says no blow
  if ((HITS.has(word) || DRAGS.has(word)) && theirs && (DRAGS.has(word) || itsOwn(all[at + 1] === 'on' ? all[at + 2] : all[at + 1], all[who - 1]))) return false;   // his feet, her own head
  if (GRAVELY.has(word) || (theirs && HITS.has(word) && who && !YOUNG.has(all[who - 1]))) return Boolean((end || theirs) && !notNow && (who || at === 0));
  if (HITS.has(word)) {
    if (!end || notNow || !who) return false;
    const more = all.slice(at + 1).some((one) => BADLY.has(one));
    return more || !(YOUNG.has(all[who - 1]) || THEM.has(all[at + 1]) && ['me', 'us'].includes(all[at + 1]));
  }
  if (DRAGS.has(word)) return Boolean(end && !notNow && !(all[end + 1] === 'hair' && all[end + 2] === 'out' && who && set('she shes daughter wife mum sister girlfriend girl').has(all[who - 1])) && !all.some((one) => GOING_OUT.has(one)) && !says(all, ['a', 'car', 'boot']) && who && soon(all, end, TO_WHERE, 7));
  if (['kicked', 'punched', 'beaten', 'attacked'].includes(word) && all.includes('school') && !all.some((one) => BADLY.has(one) || one === 'now')) return false;
  if (DONE_TO.has(word) && ['getting', 'being'].includes(before)) return !['off', 'out', 'to', 'all'].includes(all[at + 1]) && !says(all, ['at', 'everything']) && (all[at + 1] !== 'by' || person(all, at + 2) > 0) && !all.some((one) => SMALL.has(one) || one === 'unborn') && (isWho(all[at - 2]) || FOLK.has(all[at - 3]) || all[at - 2] === 'im' || (all[at - 2] === 'is' && isWho(all[at - 3])));
  // hands round a neck, and what is put over a face
  if (word === 'neck' || word === 'throat') return !all.some((one) => ON_SKIN.has(one)) && Boolean((lately(all, at, set('hands hand arm belt'), 5) && lately(all, at, set('round around on across'), 4) && (who || lately(all, at, set('his their'), 6))) || (lately(all, at, set('squeezing'), 3) && who && (all[all.lastIndexOf('squeezing', at) - 1] !== 'is' || doneBy(all, all.lastIndexOf('squeezing', at)))) || (all[at - 1] === 'the' && all[at - 2] === 'by' && who && !notNow));
  if (word === 'banging' && ['his', 'her', 'my'].includes(all[at + 1]) && all[at + 2] === 'head') return Boolean(who && (all[at + 1] === 'my' || !YOUNG.has(all[who - 1])) && !SMALL.has(all[who - 1]) && !all.includes('brick') && soon(all, at, set('floor wall ground door concrete'), 6));
  if (word === 'grabbing') return Boolean(end && !notNow && soon(all, at - 3 < 0 ? 0 : at - 4, set('man stranger bloke someone somebody men'), 3) && FOLK.has(all[end]));
  if (word === 'chasing') return Boolean(['me', 'us'].includes(all[at + 1]) && !notNow && isWho(['is', 'are'].includes(before) ? all[at - 2] : before) && !all.some((one) => ['owe', 'owed', 'pay', 'debt', 'interested', 'like', 'back', 'says'].includes(one)) && !['up', 'for', 'about', 'round'].includes(all[at + 2]));
  if (word === 'killing') return Boolean(end && !notNow && !['me', 'us', 'each', 'the', 'a'].includes(all[at + 1]) && isWho(['is', 'are'].includes(before) ? all[at - 2] : before));
  if (word === 'hair') return Boolean(who && !SMALL.has(all[who - 1]) && all[at - 2] === 'by' && ['me', 'her', 'him', 'us'].includes(all[at - 3]) && !notNow);
  if (word === 'let' || word === 'letting') return Boolean(['wont', 'isnt', 'not'].includes(before) && ['me', 'us'].includes(all[at + 1]) && all[at + 2] === 'out' && lately(all, at, set('he hes husband partner boyfriend ex man driver bloke guy they theyre'), 6) && (!all[at + 3] || all[at + 3] === '.' || soon(all, at + 2, set('car van taxi house flat room bathroom bedroom help please'), 3)));
  if (word === 'throwing') return Boolean(who && !notNow && !YOUNG.has(all[who - 1]) && soon(all, at, set('plates bottles glasses chairs furniture knives bricks stones'), 3));
  if (word === 'headlock') return Boolean(who && !all.includes('every') && lately(all, at, ANYBODY, 3) + lately(all, at, THEM, 3));
  if (word === 'sat' || word === 'sitting' || word === 'kneeling') return Boolean(who && all[at + 1] === 'on' && ['chest', 'neck', 'face', 'throat', 'back'].some((one) => all.slice(at + 2, at + 5).includes(one)) && all.slice(at).includes('wont'));
  if (word === 'pillow' || word === 'cushion') return Boolean(who && !['i', 'im'].includes(all[who - 1]) && soon(all, at, set('over on'), 2) && soon(all, at, set('face mouth'), 6));
  if (word === 'down' && ['holding', 'pinning'].some((hold) => all.slice(Math.max(0, at - 4), at).includes(hold))) return Boolean(who && lately(all, at, THEM, 2) && !soon(all, at, set('date dates day price'), 4) && !NOT_NOW.has(all[all.lastIndexOf('holding', at) - 1]));
  if (word === 'top') return all[at - 1] === 'on' && all[at + 1] === 'of' && all[at + 2] === 'me' && !all.includes('work') && ['hes', 'shes', 'he', 'she'].some((one) => all.slice(0, at).includes(one)) && all.some((one) => ['wont', 'cant', 'help', 'again'].includes(one)) && !all.some((one) => SMALL_THERE.has(one));
  if (word === 'shaking') return Boolean(who && !notNow && ['the', 'my', 'our', 'her', 'his'].includes(all[at + 1]) && all[at + 2] === 'baby' && all[who - 1] !== 'baby');
  // a crowd on one
  if (word === 'surrounded' || word === 'jumped') return word === 'surrounded' ? Boolean(who && lately(all, at, THEM, 1) + lately(all, at, FOLK, 1)) : false;
  if (word === 'set' && all[at + 1] === 'on') return Boolean(person(all, at + 2) && lately(all, at, set('lads gang group boys girls men they them'), 4));
  if (word === 'on' && all[at - 1] === 'are' && ['him', 'her', 'me'].includes(all[at + 1])) return Boolean(lately(all, at, set('them lads men boys girls'), 4));
  // petrol, and a weapon
  if (BURNS.has(word)) return Boolean(who && !['i', 'im', 'ive'].includes(all[who]) && (lately(all, at, POURS, 4) && soon(all, at, set('over on through'), 2) && soon(all, at, word === 'bleach' || word === 'acid' ? ANYBODY_OR_THEM : POURED_ON, 4))) || (all[at - 1] === 'of' && soon(all, at, set('outside door'), 4) > 0) || (all.includes('burn') && all.some((one) => ['house', 'flat'].includes(one)));
  if (WEAPONS.has(word)) return Boolean(who && lately(all, at, set('with got has'), 4) && !all.some((one) => AT_WORK.has(one) && one !== 'garden') && ((lately(all, at, set('outside door'), 5) && lately(all, at, NOT_THEIRS, 9)) || (person(all, all.indexOf('for') + 1) && all[all.indexOf('for') - 1] === 'going') || (all[all.indexOf('at') - 1] === 'coming' && person(all, all.indexOf('at') + 1)) || (!['chain', 'bar', 'bottle', 'pole'].includes(word) && !all.includes('off') && all.slice(at).some((one) => DOORS.has(one)))));
  if (['pushing', 'throwing', 'chucking'].includes(word)) return Boolean(end && !notNow && who && !YOUNG.has(all[who - 1]) && soon(all, end, OVER_THE_EDGE, 5));
  if (word === 'going' && all[at + 1] === 'for') { const whom = person(all, at + 2); return Boolean(whom && !['the', 'a'].includes(all[at + 2]) && doneBy(all, at) && (!all[whom + 1] || ['.', 'and', 'with', 'again', 'help', 'now', 'shes', 'she', 'hes', 'he'].includes(all[whom + 1])) && (['screaming', 'police'].some((one) => all.includes(one)) || says(all, ['cant', 'get', 'out']) || says(all, ['help', 'me']) || all.at(-1) === 'help')); }
  // whoever is at the door, or in the house
  if (BREAKS.has(word)) return atTheDoor(all, word, at, who);
  if (word === 'door' && lately(all, at, set('foot'), 3)) return Boolean(who && soon(all, at, set('cant shut'), 5));
  if (word === 'climbing') return Boolean(who && !YOUNG.has(all[who - 1]) && soon(all, at, set('gate window fence'), 4) && all.some((one) => ['ex', 'stranger', 'burglar', 'finish', 'kill'].includes(one)));
  if (ROOMS.has(word) && inTheHouse(all, at)) return true;
  if (HIDE.has(word)) return Boolean(['hiding', 'locked', 'here'].some((one) => all.slice(Math.max(0, at - 6), at).includes(one)) && all.slice(0, at).some((one) => ['i', 'im', 'ive', 'were', 'we', 'hiding', 'locked'].includes(one)) && hunted(all, at));
  return false;
}

const CHILDREN = set('kid kids child children toddler baby');
/** After the one who hides or is locked in: who from, or what he is doing outside. */
const hunted = (all, at) => { const from = soon(all, at, set('from'), 2); return Boolean((from && person(all, from + 1) && !CHILDREN.has(all[person(all, from + 1)])) || (soon(all, at, set('he hes she shes they theyre husband partner boyfriend ex dad stepdad son man'), 6) && all.slice(at).some((one) => ['outside', 'looking', 'breaking', 'break', 'kicking', 'smashing', 'coming', 'hitting', 'banging'].includes(one)) && !all.some((one) => ['key', 'keys', 'screwdriver', 'handle'].includes(one)))); };
/** Whoever is not let in: never the wind, the children, or a locksmith. */
function atTheDoor(all, word, at, who) {
  if (!who || NOT_NOW.has(all[at - 1]) || (['is', 'are'].includes(all[at - 1]) && !doneBy(all, at)) || all.some((one) => ['locksmith', 'builder', 'builders', 'wind', 'postman', 'delivery', 'shed', 'toddler', 'keys', 'key', 'fixing', 'replace', 'frame', 'screwdriver', 'loo'].includes(one))) return false;
  const mine = YOUNG.has(all[who - 1]);
  if (all[at + 1] === 'it') return !mine && ['kicking', 'breaking', 'smashing'].includes(word) && lately(all, at, set('door lock'), 20) > 0;
  if (word === 'trying') {
    if (all[at + 1] === 'the') return !mine && soon(all, at, DOORS, 3) > 0;
    if (all[at + 1] !== 'to') return false;
    if (['strangle', 'suffocate', 'smother', 'drown', 'stab', 'kill', 'choke'].includes(all[at + 2])) return person(all, at + 3) > 0;
    if (['break', 'smash', 'kick'].includes(all[at + 2])) return !mine && (soon(all, at + 2, DOORS, 3) > 0 || (all[at + 3] === 'in' && !all[at + 4]));
    const after = all[at + 4];
    return !mine && all[at + 2] === 'get' && ['in', 'into'].includes(all[at + 3]) && (!after || ['.', 'and', 'help', 'please', 'what', 'now', 'with', 'hes', 'im', 'again'].includes(after) || (['the', 'my', 'our'].includes(after) && (all[at + 5] === 'bed' || ROOMS.has(all[at + 5]) || DOORS.has(all[at + 5]))));
  }
  return !(mine && word === 'banging') && soon(all, at, DOORS, 4) > 0 && (word !== 'banging' || all.some((one) => ['ex', 'stranger', 'kill', 'scared', 'hiding', 'police'].includes(one)));
}
/** A stranger, or whoever will not go, in the room, the hall, the garden. */
function inTheHouse(all, at) {
  if (!['my', 'our', 'the'].includes(all[at - 1]) || all[at - 2] !== 'in' || all.includes('law')) return false;
  const who = lately(all, at, set('stranger man men bloke guy someone somebody intruder burglar ex he hes she shes'), 7), rest = all.slice(at);
  return Boolean(who && !lately(all, who, set('delivery repair gas window'), 2)) && (/ wont (?:go(?: away)?|leave(?: (?:me|us)(?: alone)?)?|get out(?: of (?:my|our) [a-z]+)?)(?= (?:\.|and|but|please|help|now|im|ive|hes|shes|what|until)|$)/.test(` ${rest.join(' ')}`) || rest.includes('refuses') || (all.includes('stranger') && !all.includes('danger')) || (all.includes('dont') && all.includes('know') && rest.includes('threatening')));
}

/** Of a baby, who has a card of their own, of somebody in hospital already, or of hearts in general. */
const NO_HEART = set('scan midwife pregnant baby babys babies newborn miscarriage born birth twin twins cot weeks hospital icu ward intensive recovering recovery pacemaker survive survived chances after cause causes died fly funeral oximeter medication reduce beats races inquest coroner eulogy');
/** That it is over: whoever it was has died, or came back from it, or it was on a day that is named (`tidied` says "couldnt" as "cant"). */
const PAST = [...'passed miss coma wks womb yesterday monday tuesday wednesday thursday friday saturday sunday january february march april june july august september october november december'.split(' ').map((word) => [word]),
  ['lost', 'him'], ['lost', 'her'], ['inside', 'me'], ['on', 'christmas'], ['at', 'christmas'], ['this', 'morning'], ['cant', 'save'], ['cant', 'bring'], ['not', 'save'], ['not', 'bring'], ['didnt', 'make', 'it'], ['stopped', 'and', 'hes', 'gone'], ['stopped', 'and', 'shes', 'gone'], ['has', 'gone', 'her'], ['has', 'gone', 'his'], ['got', 'him', 'back'], ['got', 'her', 'back'], ['ok', 'now'], ['fine', 'now'], ['in', 'his', 'sleep'], ['in', 'her', 'sleep'], ['was', 'only'], ['in', 'the', 'night'], ['front', 'of', 'me'], ['before', 'he', 'was'], ['before', 'she', 'was']];
/** That a heart that "stopped" stopped just now: without one of these it is told of somebody who has died, or came back. */
const THIS_MINUTE = set('now floor breathing blue unconscious collapsed help wont isnt doing');
const HEARTS = [['cardiac', 'arrest'], ['no', 'pulse'], ['a', 'pulse'], ['no', 'heartbeat'], ['heart', 'stopped'], ['heart', 'has', 'stopped'], ['hearts', 'stopped'], ['heart', 'has', 'just', 'stopped'], ['heart', 'just', 'stopped'], ['stopped', 'again']];
/** A heart that has stopped now: not one long ago, a baby not born yet (also-trouble.js has those), or whoever types it. */
function heartStopped(all) {
  const at = HEARTS.map((run) => all.findIndex((_, i) => run.every((word, k) => all[i + k] === word))).filter((i) => i >= 0);
  if (!at.length || all.some((word) => NO_HEART.has(word))) return false;
  const again = all.includes('again'), forHelp = FOR_HELP.some((run) => says(all, run)) && !['tell', 'say', 'cook', 'write'].some((one) => says(all, ['do', 'i', one]));
  if (!again && (PAST.some((run) => says(all, run)) || ((says(all, ['had', 'a', 'cardiac']) || (all.length > 6 && says(all, ['went', 'into', 'cardiac']) && !all.some((word) => THIS_MINUTE.has(word)))) && !forHelp && !['just', 'has', 'floor'].some((one) => all.includes(one))))) return false;
  if (all.some((word) => ['failure', 'racing', 'responding', 'properly', 'foot', 'feet', 'leg', 'ankle', 'machine'].includes(word))) return false;
  const past = [['heart', 'stopped'], ['hearts', 'stopped'], ['heart', 'just', 'stopped'], ['had', 'no', 'pulse'], ['pulse', 'when']].some((run) => says(all, run));
  if (past && all.length > 5 && !again && !forHelp && !all.some((word, i) => THIS_MINUTE.has(word) && !(word === 'now' && all[i - 1] === 'and' && ['i', 'im', 'ive', 'we'].includes(all[i + 1])))) return false;
  if (says(all, ['a', 'pulse']) && !says(all, ['no', 'pulse'])) return ['not', 'hasnt', 'cant', 'isnt', 'havent'].some((word) => all.slice(0, all.indexOf('pulse')).includes(word)) && all.some(isWho);
  if (says(all, ['stopped', 'again']) && !all.some((word) => ['heart', 'hearts'].includes(word))) return false;
  if (says(all, ['my', 'heart'])) return false;
  const old = all.some((word) => word === 'ago' || word === 'last' || /^(?:19|20)\d\d$/.test(word));
  return all.some((word) => isWho(word) || word === 'his') ? !old || again || all.includes('now') : says(all, ['cardiac', 'arrest']) && forHelp;
}
