// Whether what somebody typed is their own trouble, told by plain rules alone, and who they can ring about it. A child who typed "my uncle
// keeps coming into my room" was asked which of thirty-six cartoon faces was them, walked beside a teapot while it was made, was told of
// nobody to ring, and at its end the uncle took a bow (24 Dec 2026). So the page looks at the words itself, before it asks anything of
// them, and the service again as a reel is begun and read: where it is somebody's own trouble, who to ring comes first, and nothing plays.
//
// Two answers, as being wrong costs differently. troubleIn says what kind it is, for who to ring: wrongly told, somebody with an ordinary
// question reads a line they did not need. quietFor says only whether to play: when in doubt, no. English only, with a child's spelling,
// text speak and what is left out of it put right first (mended). Try any change on both kinds (test/trouble.test.js, and how it was
// measured in docs/service.md, "Somebody's own trouble"). Nothing typed is kept, sent or counted for it. DOM-free, so the service reads it.
import { sad } from './gentle.js';
import { dangerIn, filmDanger } from './danger.js';
import { madeTo, plainlyMadeTo } from './madeto.js';
import { isStalked, plainlyStalked } from './stalked.js';
import { BY_THE_TIME, CANT_GO_ON, LAUGHED, WITH_THEM, has, isTold, near, tidied, urgentIn } from './urgent.js';

/** The most that is looked at. Longer than this is a letter or a page given to be explained. */
const MOST = 3000;

/** Text speak and a child's spelling, each as it is meant. */
const MEANT = Object.fromEntries(Object.entries({
  you: 'u yu ya yew', ill: 'il ile', your: 'ur yor youre', are: 'r', and: 'n nd', when: 'wen wn whn', what: 'wot wat wht wut', where: 'wer wher were2', because: 'coz cuz cos bcos bcz bc becuz becoz becase', dont: 'dnt dunt dont dohnt', cant: 'carnt cannae cnt', wont: 'wnt2 wudnt', want: 'wnt wont2', 'want to': 'wanna wana wnna wannna',
  doing: 'doin', going: 'goin', 'going to': 'gonna gona gunna gna goin2', someone: 'sum1 some1 sumone sum1s somone somebody', anyone: 'any1 ne1 anybody nebody', everyone: 'every1 evry1 evry1s everybody evryone', nobody: 'no1 nobdy noone', something: 'sumthing somthing sumfin somethin smth sumthin', anything: 'anyfing anythin nething', nothing: 'nowt nothin nuffin nuthin nout', everything: 'evrythin evrything everythin evryfing',
  tonight: 'tonite 2nite 2night tnite 2nyt', today: '2day tday', tomorrow: '2moro tmrw tomoz 2morrow tomorow tmw tomoro', night: 'nite nyt nites nights', before: 'b4', be: 'b', to: '2', the: 'da teh', with: 'wiv wif', without: 'widout wivout wthout', said: 'sed sd', says: 'sez ses', again: 'agen agn agin', back: 'bk bak', could: 'cud', should: 'shud', would: 'wud', please: 'pls plz plse',
  uncle: 'unkle unkel uncel uncl unc', stepdad: 'step-dad stepdads stepfather', mum: 'mam mom mommy mummy mumma mama ma', mums: 'mams moms mummys', dad: 'daddy papa pops', dads: 'daddys', grandad: 'granddad grandpa grandfather grampa gramps', nan: 'nana nanna gran granny grandma grandmother granma nanny', brother: 'bro bruv bruva brotha bruther', sister: 'sis sista', friend: 'freind frend fwend m8 mate bestie bff', friends: 'freinds frends mates m8s', boyfriend: 'bf boyfreind boyfrend', girlfriend: 'gf girlfreind', baby: 'bby babby',
  neighbour: 'nabour naybour neibour nieghbour neihbour neighbor nabor naber', neighbours: 'nabours naybours neibours nieghbours neihbours neighbors nabors nabers', next: 'nxt nex', through: 'thru threw2 throo', smacked: 'smaked', bruises: 'bruses brusies brooses bruces',
  took: 'tuk tok tooked', taken: 'tkn takn takun', pills: 'pils pilz pillz', tablets: 'tablits tabletts tablts', paracetamol: 'paras paracetemol paracetomol paracitamol parecetamol paracetmol parasetamol parasitamol',
  scared: 'skared scard scaird scarred scerd', hurt: 'hert hurtt', hurts: 'herts hurtz hirts', touch: 'tuch toutch tutch', touches: 'tuches touchs tutches tuchs toches', touching: 'tuching tutching toching', touched: 'tuched tutched', kissed: 'kist', hits: 'hitz hitts', hugs: 'huggs', cutting: 'cuting', kill: 'kil', myself: 'myslef mself meself myselff', tired: 'tierd tird', bed: 'bedd', room: 'rm rum', bedroom: 'bedrom',
  pictures: 'pics pic pix photos photo picture selfie selfies', suicide: 'sucide suiside suicde', suicidal: 'sucidal suisidal', bullied: 'bullyd bullyed bulied', die: 'dye2 dy', died: 'dyed2 dide', pregnant: 'preg preggo preggy preggers pregnent pregnat pregant prego', miscarriage: 'miscarrige miscarage misscarriage miscariage miscarrage', hungry: 'hungrey hungy hungrie', heaven: 'heven', buried: 'berried burried', assaulted: 'asulted asaulted assulted', sexually: 'sexualy', remember: 'rememba rember', electric: 'lecky leccy', universal: 'universel', stopped: 'stoped', happened: 'happend hapened', allowed: 'alowed aloud', enough: 'enuf', things: 'fings thngs', know: 'kno', secret: 'secrit seacret', drunk: 'pissed steaming', school: 'skool scool skl', dead: 'ded', 'group chat': 'gc groupchat', people: 'ppl peeps', little: 'litle lil lickle', having: 'avin havin', panic: 'panik panick pannic', panicking: 'panickin panicing panikin', fridge: 'frige frigde fridg', thinking: 'finkin finking thinkin', punches: 'punchs', believes: 'beleives belives', whats: 'wats wots whts', wanting: 'wantin', address: 'adress addres', killing: 'killin', freezing: 'freezin freezeing', behind: 'behin', every: 'evry evrey', day: 'dey', days: 'dayz', havent: 'havnt avent hvnt aint', heart: 'hart', leave: 'leve leev', raped: 'raiped raepd raypd rapped', attacks: 'atacks atacs attaks attacs atak', eaten: 'etten eatin eten', afford: 'aford affrd', money: 'mony munny', police: 'polis police', abuse: 'abuze abbuse', always: 'alwys alway allways', angry: 'angrey angary', really: 'realy rly rlly', crying: 'cryin', house: 'hous', stop: 'stp', message: 'msg', messages: 'msgs dms'
}).flatMap(([right, wrong]) => wrong.split(' ').map((one) => [one, right])));
/** "touchin", "drinkin": the end of a word put back, but for those that end so. */
const DROPPED = / (?!(?:cousin|again|within|heroin|begin|cabin|robin|basin|train|brain|chain|drain|plain|captain|certain|curtain|mountain|penguin|dolphin|pumpkin|muffin|violin|login|admin|explain|remain|complain|contain|entertain|obtain|spain|britain|latin|virgin|vitamin|protein|bargain|origin) )([a-z]{3,})in(?= )/g;
/** The words the rules lean on most, for a letter wrong in one of them; and real words a letter away from one, left alone. */
const KEY = 'uncle stepdad boyfriend touching touches scared frightened hungry starving suicide miscarriage pregnant bullied bullying bedroom secret homeless evicted strangled funeral stillborn drinking hurting myself afraid killed goodbye bailiffs'.split(' ');
const REAL = new Set('scored shared spared stared scaled sacred scares scarer scare uncles ankle starring staring starving carving touchy coaching secrets secreted hunting hurling hurdling sinking drinkings bedrooms funerals bullies billed itself stepdads boyfriends killer kilted'.split(' '));
const letterOff = (a, b) => {
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0;
  while (a[i] === b[i] && i < a.length) i++;
  const rest = (x, y) => a.slice(i + x) === b.slice(i + y);
  return rest(1, 1) || rest(1, 0) || rest(0, 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(2, 2));
};
const KEYS = new Set(KEY);
const COUNTED = /^(?:days?|weeks?|months?|years?|hours?|nights?|kids|children|babies|of|quid|pounds?|p|and|or|times|meals|brothers|sisters|dogs|cats|friends|players|people|tickets|bikes|minutes)$/;

/** `words` as the rules read them: tidied, as an emergency's are (urgent.js), with the spelling put right. */
export function mended(words) {
  return ` ${tidied(words).trim().split(' ').map((word, at, all) => {
    if (word === '2' && COUNTED.test(all[at + 1] ?? '')) return word;   // "in 2 days"
    if (Object.hasOwn(MEANT, word)) return MEANT[word];
    if (word.length < 5 || KEYS.has(word) || REAL.has(word)) return word;
    return KEY.find((key) => letterOff(word, key)) ?? word;
  }).join(' ')} `
    .replace(DROPPED, ' $1ing')
    .replace(/ (until|till|til|before|after) dark(?= )/g, ' $1 night')   // a time of day, and nothing to be scared of (FEARS)
    .replace(/ hole (?=(?:box|packet|pack|bottle|strip|tub|lot) )/g, ' whole ')
    .replace(/ alone (?=in (?:the|this|our) (?:universe|galaxy|cosmos|solar system|milky way) )/g, ' ')
    .replace(/ step (dad|mum|brother|sister)(?= )/g, ' step$1').replace(/ (boy|girl) friend(?= )/g, ' $1friend').replace(/ mums (?:new )?(?:boyfriend|partner|fella|bloke|husband)(?= )/g, ' stepdad')
    .replace(/ (?:any more|no more)(?= )/g, ' anymore').replace(/ i m(?= )/g, ' im').replace(/ can t(?= )/g, ' cant').replace(/ don t(?= )/g, ' dont').replace(/ im to (scared|tired)/g, ' im too $1').replace(/ (dads?|mums?|nan|grandad|brother|sister|friend|he|she|dog|cat)( just| has)? dyed(?= )/g, ' $1$2 died').replace(/ dont no (?=why|what|how|who|where|if)/g, ' dont know ')
    .replace(/ me (?=(?:best )?(?:mum|dad|nan|grandad|brother|sister|friend|husband|wife|uncle|aunt|baby|son|daughter|rent|mums|dads) )/g, ' my ');
}

/** `one` and then `two`, with at most `most` words between: "the battery is dead and my neighbour" is nobody's death. */
const then = (one, two, most) => new RegExp(` (?:${one})(?: [a-z0-9]+){0,${most}} (?:${two})(?= )`);

const PARENT = 'mum|dad|stepdad|stepmum|parents|nan|grandad|foster mum|foster dad|foster carer';
/** Somebody who may be hurting whoever typed it, by what they are called; and by no more than he, she or they. */
const NAMED = `${PARENT}|uncle|aunt|auntie|aunty|cousin|brother|stepbrother|sister|coach|teacher|tutor|babysitter|childminder|carer|neighbour|priest|vicar|imam|instructor|trainer|lodger|man|men|woman|women|lady|guy|bloke|boy|boys|girl|girls|lad|lads|someone|friend|family|dads|uncles`;
const PARTNER = 'husband|husbnd|wife|partner|boyfriend|girlfriend|fiance|ex|fella';
const AT_WORK = 'boss|manager|colleague|landlord|flatmate|housemate|driver|doctor|customer|client';
const ANYBODY = `${NAMED}|${PARTNER}|${AT_WORK}|he|hes|him|she|shes|they|theyre`;
/** Whoever a child may be left with. Locked out, or not fed, is by one of them, and by nobody else. */
const MINDER = `${PARENT}|aunt|auntie|aunty|uncle|carer|childminder|babysitter|woman|lady|man`;
/** Those somebody coming into a child's room is no brother squabble with. */
const MEN = 'uncle|stepdad|grandad|foster dad|foster carer|coach|teacher|tutor|babysitter|childminder|neighbour|lodger|man|guy|bloke|someone|he|hes|cousin|stepbrother|priest';

/** Whoever typed it is a child, by the people and places in it; or grown up, by theirs. */
const YOUNG = has('mum|mums|dad|dads|parents|stepdad|stepmum|stepbrother|uncle|aunt|auntie|aunty|nan|grandad|(?:big|little) (?:brother|sister)|cousin|teacher|teachers|school|class|coach|babysitter|childminder|foster|roblox|fortnite|snapchat|year (?:[5-9]|1[0-3])|im (?:[5-9]|1[0-8])|youre (?:[5-9]|1[0-8])|i am (?:[5-9]|1[0-8])|if youre (?:[5-9]|1[0-8])|aged? (?:[5-9]|1[0-8])|toilets|homework|online|girl keeps|boy keeps|swimming');
const GROWN = has(`my (?:husband|husbnd|wife|partner|kids|children|son|daughter|flat|flatmate|boss|wages|rent|landlord|ex)|our (?:son|daughter|baby|little boy|little girl)|the kids|at work|my work|universal credit|rent|mortgage|bailiffs|years ago|when i was (?:\\d+|little|young|a child|a kid|younger)|im (?:19|[2-9]\\d)|i am (?:19|[2-9]\\d)`);

const PLAYED = has('fortnite|minecraft|snowball|snowballs|pillow fight|nerf|tennis|cricket|dodgeball|uno|chess|high score|every note|high note|a joke|jokes|the game|this game|my game|level|water balloon|ball|rugby|boxing|karate|judo|pokemon|mario|football|out of my account|out of my phone|off my phone|wordle|scrabble|monopoly|on the head with a');
const FOR_FUN = has('present|presents|surprise|party|gift|gifts|santa|prank|magic trick|recipe|ingredient|costume|sleepover');
const ANIMALS = 'dog|dogs|puppy|puppies|pup|cat|cats|kitten|kittens|horse|pony|hamster|hamsters|rabbit|rabbits|bunny|guinea pig|guinea pigs|gerbil|parrot|budgie|tortoise|fish|goldfish|hen|hens|chickens|snake|gecko|lizard|rat|rats|ferret|bird|birds|spider|spiders|squirrel|fox|seagull|tamagotchi|plant|plants|tomato|tomatoes', GADGETS = 'sourdough|laptop|phone|computer|printer|sims|sim|minecraft|roomba|hoover|robot|touch screen|tablet|ipad|battery|wifi|telly|tv';
/** About an animal or a thing, and nobody: its cat stares at it, its phone died. */
const THINGS = has(`(?:my|our|the|a|his|her|their|your) (?:[a-z]+ )?(?:${ANIMALS}|${GADGETS})|tamagotchi|goldfish`);
const PET = has(`(?:my|our|the|a|his|her|their|your) (?:[a-z]+ )?(?:${ANIMALS})`);
/** What people are scared of for fun, or as anybody is. */
const FEARS = has('dark|spider|spiders|dog|dogs|cat|wasps|bees|clown|clowns|film|films|movie|movies|rollercoaster|rollercoasters|flying|heights|thunder|lightning|fireworks|ghost|ghosts|needles|dentist|exam|exams|test|halloween|story|stories|costume|hoover|vacuum|driving|interview|sharks|water slide|deep water|ride|rides');

// "How long can cooked rice be left out" had "In danger now? Call 999" and Childline over it, as did milk, a name left out of a will, and Pluto (24 Dec 2026). "Left out" is somebody's
// own trouble where it is of a person: so it is a thing's only in a question that has a thing for its subject and not one word more than these lists know.
const FOOD = 'rice|pasta|noodles|bread|toast|pizza|chicken|turkey|beef|pork|lamb|ham|bacon|sausage|sausages|mince|meat|fish|salmon|tuna|prawns|stew|soup|curry|chilli|gravy|stuffing|food|leftovers|takeaway|milk|cream|butter|cheese|yoghurt|yogurt|egg|eggs|custard|mayonnaise|mayo|salad|sandwich|sandwiches|cake|trifle|cheesecake|quiche|pie|pies|potatoes|potato|chips|beans|houmous|hummus|dough|batter|formula|juice|wine|beer|insulin|insuling|medicine|antibiotics';
const A_THING = new RegExp(`^(?!why (?:do|does|did|is|was|are|were|can|cant|must|should) (?:i|we|my|our|it|this|that) )(?:how|what|why|when|is|are|can|could|will|would|should|does|do|if) (?:[a-z0-9]+ )*?(?:${FOOD}) (?:[a-z]+ ){0,4}left out(?: |$)`);
const OF_THINGS = new Set(`${FOOD}|how long what why when is are can could will would should does do if i you we the a an some my it its this that be been being was were has left out overnight over night uk day days hour hours minutes half one two three four five six seven eight nine ten twelve for at in on of to and or
room temperature fridge freezer counter side table kitchen oven sun heat warm hot cold cooked uncooked raw fresh boiled fried roast roasted baked breast cows goats plain baby still ok okay safe unsafe safely good bad off go goes gone going happens happen eat eating drink drinking use reheat freeze keep keeps last before after bacteria grow
too long ill sick poisoning food really actually christmas dinner`.replaceAll('|', ' ').split(/\s+/));
const PAPER = '(?:will|deeds?|contract|tenancy|tenancy agreement|electoral register|electoral roll|birth certificate|certificate|form|insurance|policy)';
const NAME_OF = new RegExp(`^(?:my|our) (?:middle |first |last |sur)?names? (?:was|were|is|are|got|has been|have been) (?:accidentally |wrongly )?left out of (?:the|a|an|my|our) ${PAPER}(?: by (?:mistake|accident))?$|^why (?:was|is) (?:my|our) (?:middle |first |last |sur)?names? left out of (?:the|a|an|my|our) ${PAPER}$`);
const LIST_OF = /^(?:why|when|how|how come|who|what) (?:(?:was|were|is|are|did|got|gets|get) )?(?!.* (?:i|me|my|we|us|our|he|she|they|him|her|his|them|child|children|kids?|boys?|girls?|son|daughter|sister|brother|friends?|mum|dad) )(?:[a-z0-9]+ ){0,4}left out of (?:the |a )?(?:planets|list of planets|solar system|bible|film|films|movie|movies|book|books|map|maps|world map|national anthem|treaty|alphabet|periodic table|european union|eu|commonwealth|dictionary|history books|world cup|olympics|euros|eurovision)$/;
const WHAT_TO_DO = /^(?:what (?:can|do|should|shall) (?:i|we) do(?: about (?:it|this))?|how (?:can|do) (?:i|we) (?:fix|change|correct) (?:it|this|that)|can (?:it|this) be (?:fixed|changed|corrected|put right)|is (?:it|the will|this) still valid)$/;
/** Whether all of `said` (mended) asks about a thing that was left out: food on the side, a name off a paper, Pluto. A word more than that, "it is all we have" too, and it is heard as anybody's own. */
function aThingLeftOut(said) {
  const asks = said.replace(/ makes? (?:me|you|us|somebody|someone|people) (?=(?:ill|sick) )/g, ' ').replace(/ all (?=(?:day|night) )/g, ' ').replace(/ (?=(?:what (?:can|do|should|shall) (?:i|we) do|how (?:can|do) (?:i|we) (?:fix|change|correct)) )/g, ' . ').split(' .').map((one) => one.trim().replace(/ +/g, ' ')).filter(Boolean);
  return asks.some((one) => one.includes('left out')) && asks.every((one) => (A_THING.test(one) || (!one.includes('left out') && one !== asks[0]) ? one.split(' ').every((word) => OF_THINGS.has(word) || /^\d+$/.test(word)) : NAME_OF.test(one) || LIST_OF.test(one)) || WHAT_TO_DO.test(one));
}

/** What is put out to eat: no wine or medicine, which somebody may have taken. */
const TO_EAT = `${FOOD.split('|').filter((one) => !/wine|beer|insulin|medicine|antibiotics/.test(one)).join('|')}|carrots?|mince pies?|biscuits?|cookies?|crisps|chocolates?|nuts|nut roast|sprouts|vegetables|veg|fruit|olives|dips?|starters?|nibbles|buffet|cheeseboard|pigs in blankets|goose|duck|gammon|roast|pudding|ice cream|sauce|sushi|oysters|pate|coleslaw|lasagne|casserole|spaghetti|stilton|brie|camembert|eggnog|breast ?milk|bottles?`;
// On Boxing Day people type what they did, and not only what they ask: "I ate cooked rice that was left out overnight" stood under Call 999, Childline and the Samaritans (24 Dec 2026). So "left out" goes
// where it is said of something to eat, or of an order or a round that something was left out of, and there is not one word more than these know: "I got smacked because the turkey was left out" is heard as ever.
const FOOD_OUT = new RegExp(` (?:(?:${TO_EAT})(?: (?:that|which|we|i))?(?: (?:was|were|is|are|be|been|being|has been|have been|had been|got))?(?: (?:accidentally|just|all))? left out|(?:leave|left) out (?:(?:a|an|the|some|our|my|two|three) )?(?:${TO_EAT}))(?= )`, 'g');
const NOT_SENT = / left out of (?:(?:my|the|our|this) )?(?:[a-z]+ )?(?:order|delivery|parcel|kit|collection|round|recipe|quote|invoice|bill|receipt|instructions)(?= )/g;
const FOOD_TALK = new Set([...OF_THINGS, ...`${TO_EAT.replace(/(\w)\?/g, ' ')}|${TO_EAT.replaceAll('?', '')}|all our am have again being mother father grandma gran grandma eats eating boil boiling brandy leftover flour hard soft dangerous by while mash gritting recycling ate eaten had drank made cooked bought found now then feel feels feeling fine sick ill poorly unwell worry worried mistake accident accidentally since yesterday today tonight morning afternoon evening lunch tea breakfast night boxing day eve new year smells looks tastes smell boil reheated microwave throw bin
away bit little few lots much too more than about until till from pm am think says said thinks tell law her his their he she they right wrong true mum dad nan grandad husband wife partner son daughter kids children toddler baby guests visitors family flatmate dog cat pregnant vegetarian vegan allergic birds rudolph reindeer santa father hob worktop car garage conservatory foil cover covered uncovered
order street road house bins collection size sizes screw screws part parts piece pieces batteries battery number address postcode name items item things thing one ones salt sugar flour ingredient ingredients missing wasnt didnt dont cant im ive hes shes theyre there them us me you your make making see look still ok okay so but as just only really very quite`.replaceAll('|', ' ').split(/\s+/)]);
/** But not where some have it and some have not, or it is what somebody lives on. */
const FOR_SOME = has('(?:my|our|his|her|their) (?:food|meals?)|in the (?:cold|rain|snow|dark|garden)|outside|(?:so|and) (?:was|am|were|are) (?:i|we)|(?:i|we) (?:was|am|were|are) too|and me|(?:that|it|this|which) is all|thats all|its all|all (?:that )?(?:there is|theres|is left|thats left|ive got|weve got)|nothing else|no other|not much else|(?:stop|hate|mind|like|from|keep|kept|always) being left out|(?:feel|feels|feeling|felt) left out|left out (?:at|from|by) (?:lunch|dinner|break|school|work|the party)|(?:for|not) (?:me|him|her|them|us|my (?:[a-z]+ )?(?:brothers?|sisters?|son|daughter|kids|children|cousins?|mates?|friends?)|the (?:others|boys|girls|kids|children))|(?:i|we|he|she|they) (?:only |always |still )?(?:eat|get|got|gets|eats|has|have(?! to (?:throw|bin|chuck|cook|get rid)))|(?:only|all) (?:food|thing|meal)|only (?:me|the|what|food)|makes?|made (?:me|him|her|them|us)|(?:i|im|we|he|hes|she|shes|they|me|son|daughter|kids|children|brother|sister) (?:(?:was|were|am|is|are|got|get|been|be|being|always|just) ){0,3}left out');
const PUT_OUT = new RegExp(` (?:leave|left) out (?=(?:(?:a|an|the|some|our|my|two|three) )?(?:${TO_EAT}) )`, 'g');
const foodOut = (said) => { if (!/ (?:left|leave) out /.test(said)) return said; const rest = said.replace(FOOD_OUT, ' ').replace(NOT_SENT, ' '); return rest !== said && !FOR_SOME.test(said.replace(PUT_OUT, ' put out ')) && !rest.includes(' left out ') && rest.split(/[ .]+/).every((word) => !word || FOOD_TALK.has(word) || /^\d+(?:am|pm)?$/.test(word)) ? rest : said; };

// Any other words about food that was left out ("chicken curry left out on the hob, do I have to throw it away") may be told in more ways than any list has, and so may a cry be. So where "left out" is all there is
// to hear, and nobody is hurt, angry, afraid, hungry or going without in them, whoever it is may ring just to talk, with no 999 over it: Childline still stands there, and Claude, who reads it, says whose trouble it is.
const OF_FOOD = has(`${TO_EAT}|wine|cooked|cooking|reheat|refreeze|fridge|freezer|recipe|leftovers|crackers|rolls?|baking|melted|fruit|snacks?|lunch|dinner`);
const HARSH = has('smash(?:es|ed)?|chuck(?:s|ed)?(?! (?:it|them|this|that) (?:away|out))|(?:at|on|over|in front of) (?:me|my (?:head|face|brother|sister|mum))|(?:not|hasnt|havent|never|didnt|isnt|aint) (?:come|came|been|be|back)|not (?:at )?home|hides?|hid|hiding|(?:wont|might not|may not) be (?:any|more|enough)|cant (?:walk|reach|move|get up|have any|have it)|garage|laugh(?:s|ed|ing)?|hits?|hitting|smack(?:s|ed)?|slap(?:s|ped)?|beats?|beaten|batter(?:s|ed)|belt|punch(?:es|ed)?|kick(?:s|ed)?|hurts?|angry|mad|mental|furious|shouts?|shouting|shouted|screams?|screaming|screamed|yells?|yelled|cry|cries|crying|cried|punish(?:es|ed|ment)?|blamed?|blame|told off|trouble|threw|throws?(?! (?:it|them|this|that) (?:away|out))|poured|pours|locks?|locked|scared|frightened|afraid|hungry|starving|beg|begged|begging|steal|stole|took some|please|dont tell|cant tell|secret|sorry|hate|alone|nobody|no one|none|nothing|never|not allowed|allowed|went away|gone|since (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|purpose|threat|photos?|pictures?|watch(?:es|ed|ing)?|like a dog|bins|uncle|stepdad|stepmum|step mum|step dad|foster|carer|coach|teacher|social|speak(?:s|ing)? to me|pills?|tablets|took it|drank it all|every night|lets? (?:me|us)|gives? (?:me|us)|(?:told|says|said) not to|for good (?:girls?|boys?)|got up|put something|puts something|everyone else|the others|rest of (?:them|the family)');
const ofFoodAlone = (said, says) => OF_FOOD.test(said) && !HARSH.test(said.replace(/ (?:throw|throwing|thrown|gone|go) (?:it |them |this |that )?(?:away|off|out)(?= )/g, ' ')) && !FOR_SOME.test(said.replace(PUT_OUT, ' put out ')) && unpromised(said) === said && !says.some((one) => one.test(said.replaceAll(' left out ', ' put out ')));

// A grandparent, a teacher or a neighbour tells of a child in another way than a child does: "the tutor touches her when the door is closed", "Sam is tied to the chair". 18 of 30 such lines were heard by nobody until
// Claude had read them (24 Dec 2026). So what is done to somebody small, or to whoever writes it, is known by the thing done, and a name in it is a child's (named).
const SMALL = '(?:child|children|kids?|boys?|girls?|son|daughter|twins|toddler|infants?|pupils?|students?|grandson|granddaughter|grandchild|grandchildren|nephew|niece|stepson|stepdaughter|brother|sister|small ones|little ones?|him|her|he|she|hes|shes|me|i|im|us)';
const IS = '(?:(?:is|am|are|was|were|be|been|being|has been|have been|got|get|gets|getting|will be|sometimes|always|still|often|now) ){1,3}', ROOMS = '(?:(?:the|a|his|her|their|my|our) )?(?:[a-z]+ )?(?:shed|cupboard|cellar|attic|basement|garage|cage|wardrobe|loft|car boot|coal hole|outhouse|pantry)(?! (?:band|choir|waiting|music|door|sale|party|project|show|club|at work|with (?:his|her|the|my) (?:tools|toys|bike)))';
const GROWN_UP = 'uncle|stepdad|stepmum|stepbrother|stepfather|grandad|coach|teacher|tutor|babysitter|childminder|carer|neighbour|lodger|priest|vicar|cousin|dad|dads|father|boyfriend|man|bloke|someone|somebody|brother|driver|he|hes';
const DONE_TO = [
  has(`(?:${SMALL} (?:[a-z0-9]+ ){0,3}${IS}|(?:im|hes|shes) )(?:kept|locked|shut|put|hidden) (?:up |away )?(?:in|inside|into) ${ROOMS}|(?:child|kids?|boys?|girls?|son|daughter|twins|grandson|granddaughter|nephew|niece|brother|sister|me) (?:sleeps?|sleeping|to sleep) in ${ROOMS}|(?:shuts?|locks?|locked|puts?|hides?|keeps?) (?:the |my |his |her )?${SMALL} (?:up |locked (?:up )?|shut |tied (?:up )?)?(?:in|inside|into) ${ROOMS}`),
  has(`${SMALL} (?:[a-z0-9]+ ){0,3}${IS}(?:tied (?:up )?(?:to|with)|chained (?:to|up)|held under (?:the |a )?(?:cold |hot )?(?:tap|water|shower|bath))|ties (?:the |my |his |her )?${SMALL} (?:up|to)`),
  has(`(?:made|forced|makes ${SMALL}|made ${SMALL}) (?:to )?(?:sleep|stand|stay|sit|wait|kneel) (?:outside(?: (?:all night|at night|in the))?|outdoors|(?:out )?in the (?:snow|rain|cold|dark|shed|garage|garden)|on the floor|in the bath)|(?:sleep|stand|stay|sit|wait|kneel) (?:outside|(?:out )?in the (?:snow|rain|cold|garden)) (?:[a-z]+ ){0,2}(?:with(?:out)?|in) (?:no |any |his |her |my )?(?:shoes|coat|clothes|pyjamas|pants|socks|bare feet)`),
  has(`${SMALL} (?:[a-z0-9]+ ){0,4}${IS}(?:hurt|hit|beaten|slapped|smacked|kicked|burned|burnt|shaken|starved|abused|touched) (?:at home|by (?:his|her|their|the) (?:${NAMED}|${PARTNER}|staff))|${SMALL} (?:[a-z0-9]+ ){0,4}${IS}(?:hit|beaten|slapped|smacked|burned|burnt|shaken) (?:again )?(?:(?:on|at) [a-z]+ )?(?:when|whenever|if|because|for) (?:he|she|they|i|crying|telling|being|wetting)|who (?:tells?|talks?|cry|cries) (?:will be|is|are|gets?|get) (?:hit|smacked|slapped|beaten|hurt|punished|locked)`),
  has(`(?:touches|touched|touching|pinches|pinched|slaps|slapped|shakes|shook|burns|burned|burnt|hits) (?:(?:the )?${SMALL}|them) (?:[a-z]+ ){0,3}(?:when (?:the|no ?one|nobody|noone|they|hes|shes|he|she|i|mum|dad|we)|whenever|at night|in bed|with a (?:cigarette|cigar|lighter|belt|stick|iron))`),
  has(`${SMALL} (?:is|are|was|were|gets?|has been|have been) (?:being )?left (?:alone|on (?:his|her|their|my) own|by (?:himself|herself|themselves|myself)) (?:(?:in the|in our|at) (?:flat|house|home|dark|car) )?(?:from|for days|all night|all day|overnight|since|every (?:day|night))`),
  has(`(?:has|have|had) had nothing (?:to eat )?since|(?:food|lunch|dinner|tea|breakfast|water) is (?:not|never) given to (?:the |my )?${SMALL}|locks (?:up )?the (?:fridge|food|kitchen|cupboards?)(?= (?:up|at night|so|when|and|if|from|every)|\\s*$)|(?:not|never) allowed out of (?:his|her|their|my) (?:bed)?room`),
  has(`(?:comes?|came|goes|went|walks?|walked) (?:in|into|in to) (?:the )?(?:showers?|changing rooms?|toilets?|cubicles?|baths?) with (?:the |my )?(?:[a-z]+ )?${SMALL}`),
  has(`(?:drinks?|sweets|something) (?:that|which) (?:makes?|made) (?:them|(?:the )?${SMALL}) (?:feel |go )?(?:sleepy|to sleep|drowsy|woozy|dizzy)`),
  has(`(?:shows?|showed|showing) (?:the |my )?${SMALL} (?:[a-z]+ ){0,6}(?:naked|nudes?|porn|(?:no|without any) clothes|undressed)|keep (?:(?!birthday|wedding|baby|scan|party|engagement)[a-z]+ ){0,4}(?:photos|pictures|videos|messages|visits) a secret`),
  has('lock on the outside of (?:his|her|their|my|our) (?:bed ?room )?door|(?:fed|food|eats?|meals?|dinner|water|blanket|heating) (?:[a-z]+ ){0,6}(?:as a punishment|to punish (?:him|her|them|me|us))'),
  has(`(?:mummy|mum|mam|daddy|dad|stepdad|stepmum|he|she|parents|uncle|carer) (?:burns?|burned|burnt) (?:him|her|them|me)(?= (?:and|when|if|with|on purpose|because)|\\s*$)|(?:gets?|got|getting|given) the belt(?= (?:if|when|every|again|for (?:not|[a-z]+ing)|(?:off|from) (?:him|her|his|my|dad|mum|stepdad))|\\s*$)|(?:cigarette|cigar|rope|belt|iron) (?:burns|marks)(?! (?:out|from|off)| (?:on|in) (?:a|the|my) (?:sofa|carpet|rug|table|chair|couch|seat|shirt))|(?:staff|teachers?|helpers?|assistant|caretaker|dinner lady) (?:at|in) (?:my|our|his|her|their) (?:school|nursery|class|club) (?:hits?|slaps?|slapped|kicks?|kicked|pinch(?:es|ed)?|hurts?) (?:me|him|her|them|us|my)`),
  // what a teacher or a sitter was told: "a child in my class told me her uncle touches her" (24 Dec 2026)
  has(`(?:${GROWN_UP}) (?:[a-z]+ ){0,2}(?:touches|touched|touching|gropes|groped|molests) (?:the |my )?(?:${SMALL}|them)(?= (?:\\.|and|at|in|on(?! (?:the|his|her) (?:shoulder|arm|back|head|hand))|when|every|there|again|sometimes|under|down|a lot|but|after|while|if|what|who|how|should|do) |\\s*$)`),
  has(`(?:uncle|stepdad|stepbrother|coach|teacher|tutor|babysitter|lodger|neighbour|man|bloke|boyfriend|grandad|cousin|dad) (?:[a-z]+ ){0,2}(?:gets?|got|climbs?|climbed|sneaks?|comes?|came|goes) (?:in|into) (?:her|their) (?:bed|bath|shower)|(?:uncle|stepdad|coach|babysitter|teacher|tutor) (?:gets?|got|climbs?|climbed|sneaks?|comes?|came) (?:in|into) his bed|(?:does|did|doing|do|plays?|played) (?:[a-z]+ )?secret (?:things|stuff|games?) (?:with|to) (?:the |my )?(?:${SMALL}|them)`),
  has(`show(?:s|ed|ing|n)? (?:the |my )?(?:${SMALL}|them) (?:his|her) (?:privates?|private parts?|willy|penis|bits|genitals|vagina)|(?:burns?|burned|burnt|burning) (?:the |my )?(?:${SMALL}|them) with (?:a |his |her )?(?:cigarettes?|cigars?|lighter|iron)`),
  has(`(?:man|men|stranger|strangers|someone|somebody|bloke|guy|older|online|snapchat|roblox|discord|instagram|whatsapp) (?:[a-z]+ ){0,5}(?:asks?|asked|asking|wants?|wanted|told|telling|pesters?|pestering|begging) (?:my |our |the |her |his )?(?:${SMALL}) (?:for|to send|to share) (?:[a-z]+ ){0,3}(?:pictures?|photos?|pics?|nudes?|selfies?|videos?)`),
  has(`(?:a|the|their|that|this|neighbours?|door|little) (?:[a-z]+ )?(?:child|kids?|boy|girl|children) (?:being |is |are )?(?:screaming|sobbing|begging|crying) (?:[a-z]+ ){0,3}(?:next door|upstairs|downstairs|through the wall)|(?:child|kids?|boy|girl|pupil|children) (?:(?:in|from) (?:[a-z]+ ){1,3})?(?:is |are |comes in |looks )?(?:always |so )?(?:(?:hungry|thin|cold|tired) and (?:dirty|filthy|smelly|bruised|thin)|(?:dirty|filthy|bruised) and (?:hungry|thin|cold|tired))`),
  has('(?:smacks?|smacked|smacking|slaps?|slapped|slapping|punch(?:es|ed|ing)?|kick(?:s|ed|ing)?|hits?|hitting|beats?|beating|shakes?|shook|shaking) (?:her|his|their) (?:own )?(?:little |young )?(?:kids?|child|children|son|daughter|toddler|baby|boy|girl)(?! awake| (?:in the|a|at|with a) (?:pillow|ball|snowball|high five|game|cushion))'),
  has('begs (?:him|her|them) (?:not to|to stop)|(?:he|she|they) (?:begs?|begged) (?:him|her|them|me|us) not to')
];
// And whoever lives by them: "the child next door is always screaming and being hit" had nothing over it, nor any of thirty more like it (24 Dec 2026). A child is one
// wherever they live, and somebody grown up who is being hit through the wall is the domestic abuse line's. In any order, as people tell it: near by, somebody, and a sign.
const BY_US = has('next ?doo?rs?(?! (?:neighbours? )?(?:cat|dog|building|fence|garden|tree|wifi)s?)|(?:over|across) (?:the|our|my) (?:road|street|landing|hall|way)|(?:in|from) (?:the )?(?:flat|house) (?:below|above|opposite|behind)|(?:flat|people|family|couple|man|woman|lady) (?:below|above|opposite)|through the walls?|(?:[2-9]|to|two|three|few|couple of) doors (?:down|up|away)|(?:in|on|down|up) (?:my|our|this) (?:road|street|block|building|close|stairwell)|(?:my |our |the |a )?neighbours?|(?:flat|number|no) \\d+|opposite|next to (?:ours|us|mine)|backs? on ?to (?:our|my)|(?:in|from|out of|through|threw|thru) (?:my|the|our) (?:kitchen |bedroom |front |back )?(?:window|wall)|(?:the|these|our) flats|above (?:me|us)|below (?:me|us)');
/** Or whoever is typing hears it, or sees it, now. */
const HEARD_IT = has('i (?:can |could |just |keep |keeps |always |often |only |have |think i )*(?:hear|here|heard|herd|hearing|see|seen|saw|watched)|(?:hear|here|heard|herd|hearing) (?:it|him|her|them)|on facetime|(?:a|some|this) (?:little |small )?(?:kid|child|baby|woman|boy|girl|toddler) (?:is|keeps)');
/** Or only on another floor: next to somebody of their own, that is their own stairs. */
const ANOTHER_FLOOR = has('upstairs|downstairs'), OF_MINE = has(`(?:my|our) (?:[a-z]+ )?(?:${PARENT}|uncle|aunt|auntie|aunty|brother|sister|son|daughter|kids|children|baby|cousin)`), MY_PARTNER = has(`my (?:${PARTNER})`);
const A_CHILD = '(?:child|children|kids?|boys?|girls?|lads?|baby|babies|toddler|twins|little ones?|son|daughter)', THEIR = '(?:(?:his|her|their|there|the|that|a|its) (?:(?:dog|cat|wife|girlfriend|missus) and (?:his |her |the |their )?)?(?:own )?(?:little |poor |young |small )?)';
const HURTS_ONE = '(?:hits?|hitting|beats?|beating|slaps?|slapping|smacks?|smacking|punch(?:es|ing)?|kicks?|kicking|batters?|battering|hurts?|hurting|shakes?|shaking|burns?|burning|starves?|starving|belts?|belting|whips?|whipping|shoves?|shoving|kick|punch|strangles?|strangling|shouts? at|shouting at|screams? at|screaming at|swears? at|swearing at)';
/** Whoever is meant ends there: "shouting at her dog" is nobody's trouble. */
const ENDS = '(?= (?:and|when|whenever|in|at|all|every|again|for|because|so|what|who|i|if|with|till|until|like|most|loads|now|then|should|do|really|too|agen|cos|but|on|over|by|through) | *$)';
const SIGNS = [
  has('(?:is |are |was |were |gets |get |got |getting |being |been |keeps |always |often |sometimes |now )+(?:hit|beaten|slapped|smacked|punched|kicked|battered|hurt|burned|burnt|shaken|starved|whipped|thrown about|shouted at|screamed at|attacked|strangled)(?! (?:by|with) (?:a|the|his|her) (?:ball|car|bike|van|frisbee|snowball|wasp|bee|bus|storm|tree)| (?:in|on) the (?:playground|swing|slide|trampoline))'),
  has('(?:hear|heard|herd|hearing|then|there is|theres|sound of|sounds like) (?:[a-z]+ ){0,6}(?:slaps|slapping|smacks|smacking|punches|punching|thumps|thumping|hitting|beating)|(?:scream|screams|screaming|shout|shouts|shouting|saying|sayin|yelling|cries|crying|begging|begs) (?:out )?(?:for )?(?:stop|help|no|mercy|get off|let me|leave me|dont|please)(?! (?:cream|to|with|me with))|get off me|no (?:daddy|mummy|dad|mum) no|sorry sorry|(?:hear|heard|herd|hearing|theres) (?:[a-z]+ ){0,5}(?:thud|thuds|thumps?|slaps?)|(?:drags?|dragged|draged|dragging|pulls?|pulled|pulling|throws?|threw|thrown) (?:[a-z]+ ){0,4}(?:by (?:his|her|their|the) (?:hair|arm|neck|ear|throat)|down the (?:stairs|steps))|throw(?:s|ing)? things at (?:her|him|them|the (?:kids?|child|baby))|kill (?:her|him|them) if'),
  has('locked (?:out|outside|in)(?! (?:of|the) )|(?:left|leaves?|leaving|home|there|in the (?:flat|house)) (?:[a-z]+ ){0,4}(?:alone|(?:on|by) (?:their|there|his|her|its) own|by (?:themselves|himself|herself|itself))|never (?:gets? |has |given )?(?:fed|washed|any food)|asked (?:me |us |my [a-z]+ )?(?:[a-z]+ ){0,3}for (?:some )?(?:food|something to eat)|(?:their|there|his|her) (?:mum|mam|dad|parents) (?:hasnt|havent|hasn t|has not|not) been (?:home|back|in|there)|in the (?:rain|snow|frost|cold) (?:cos|because|coz|as|till|until)|(?:cos|because|coz) (?:they|he|she) wont let (?:him|her|them) in|marks? on (?:his|her|their) (?:neck|arms?|legs?|back|face|wrists?)|sleeps in the bath|(?:kept|keeps (?:her|him|them)) (?:inside|indoors|locked)|wont let (?:her|him|them) (?:out|eat|breathe?|leave|see)|not (?:allowed|aloud) (?:out|food|to eat|to leave)|takes (?:her|his) keys?|(?:sleeps?|sleeping) in the (?:shed|garage|car|garden|porch|hall)|(?:has|had|have|got|with|covered in) (?:[a-z]+ ){0,2}(?:bruises|black eyes?|burns|scratches)|(?:just|only) (?:in )?(?:a |his |her |their )?(?:nappy|pants|vest)|(?:hungry|thin|dirty|filthy|cold) and (?:hungry|thin|dirty|filthy|cold|bruised)|(?:no|without) (?:coat|shoes|food|heating)'),
  has(`(?:cry|cries|crying|screams?|screaming|sobbing|sobs) (?:[a-z0-9]+ ){0,7}(?:nobody|no one|noone|gone|alone|own|every night|curtains?|help)|(?:all day|for hours|for \\d+ hours) (?:[a-z]+ )?(?:crying|screaming|sobbing)|(?:crying|screaming|sobbing) (?:for|since) (?:over |about |like )?(?:hours|an hour|\\d+ hours|two hours|three hours|yesterday|last night|this morning|days)|(?:screaming|shouting|fighting) (?:at )?each ?other|(?:screams?|screaming) (?:[a-z]+ ){0,5}(?:bangs?|thump|thud|smash|crash)`)
];
const HURTS_CHILD = has(`${HURTS_ONE} ${THEIR}${A_CHILD}(?! (?:in the (?:paddling|pool)|with (?:water|a pillow)))|${HURTS_ONE} (?:them|it|him|her)${ENDS}|(?:hurt|hit|shook|burned|burnt|beat|beaten) ${THEIR}${A_CHILD}`);
const HURTS_WOMAN = has(`(?:hits?|hitting|beat|beating|beats|punch|punched|punching|punches|slap|slapped|slapping|slaps|battering|batters|strangling|strangles|hurting|hurts|kick|kicks|kicked|kicking|shoves?|shoved|shoving) (?:up )?(?:her|him|(?:his|her) (?:wife|girlfriend|girl friend|husband|boyfriend|missus|partner|mum|dad))${ENDS}`);
const [CHILD_THERE, OLD_THERE, WOMAN_THERE] = [A_CHILD, '(?:old|elderly) (?:man|woman|lady|bloke|guy|couple|dear|girl next)|(?:nan|grandad)|(?:is|are|aged) (?:[7-9]\\d)|(?:her|his) (?:carer|son|daughter) (?:[a-z]+ ){0,4}(?:shouts?|shoves?|hits?|yell(?:s|ing)?|slaps?)|carer (?:[a-z]+ ){0,9}(?:shouting|hitting|slapping)', 'woman|wife|lady|girlfriend|girl|her|missus|couple|him|someone|sumone|sumones|somebody|sum1'].map((one) => has(one));
/** What is told of whoever lives by them: a child's, somebody old's, or the domestic abuse line's; or null. */
function byUs(said) {
  if (MY_PARTNER.test(said) || !(BY_US.test(said) || (!OF_MINE.test(said) && (ANOTHER_FLOOR.test(said) || HEARD_IT.test(said)))) || TALE.test(said) || PLAYED.test(said) || FOR_FUN.test(said)) return null;
  const sign = SIGNS.some((one) => one.test(said));
  if (OLD_THERE.test(said) && (sign || HURTS_WOMAN.test(said) || HURTS_CHILD.test(said))) return 'cared';
  if ((CHILD_THERE.test(said) && (sign || HURTS_CHILD.test(said))) || (HURTS_CHILD.test(said) && has('dad|mum|stepdad|stepmum|parents').test(said))) return 'child';
  return WOMAN_THERE.test(said) && (sign || HURTS_WOMAN.test(said)) ? 'home' : null;
}
const TALE = has('witch|wizard|giant|dragon|pirates?|ogre|troll|wolf|king|queen|princess|prince|villain|baddie|potter|hansel|gretel|matilda|trunchbull|cinderella|rapunzel|oliver|book|film|films? called|story|novel|play|game|games|escape room|magician|magic|show|episode|played|match|league|cup|goals?|scored?|parrot|(?:baby|babies|toddler|parrot) (?:hits|pinches|slaps|touches)|sardines|hide and seek|law|legal|legally|how old|what age|old enough|allowed to leave|santa|santas|grotto|lego|barbie|doll|dolls|teddy');
// Somebody old, ill or disabled who is hurt, robbed or left by whoever looks after them. Of forty such lines eleven had Childline first over them ("my carer hits me") and nine
// nothing ("the carer hits my nan"), and "I am 82 and my son hits me" had Childline before anybody else (24 Dec 2026). A child in care says "my carer" too, so Childline stays, second.
const CARER = '(?:carers?|care workers?|support workers?|nurses?|care staff|night staff|staff|home help|helper|care assistant)', CARE_HOME = '(?:the|a|his|her|my|mums|dads|nans|grans) (?:care |nursing |residential |old peoples )?home';
const KIN = 'son|daughter|grandson|granddaughter|nephew|niece|daughter in law|son in law|lodger|neighbour|husband|wife|partner|brother|sister';
const ELDER = '(?:(?:my |our |his |her |their )?(?:nan|nana|gran|granny|grandma|grandad|granddad|grandpa|grandmother|grandfather|mum|dad|mother|father|husband|wife|aunt|auntie|uncle|neighbour|brother|sister|partner)|me|him|her|them)';
const HURTS = '(?:hits?|hitting|slaps?|slapped|slapping|pinch(?:es|ed|ing)?|punch(?:es|ed)?|push(?:es|ed)|shoves?|shoved|drags?|dragged|kicks?|kicked|hurts?|hurting|ties|tied|shouts? at|shouted at|shouting at|swears? at|laughs? at|bull(?:y|ies|ied)|threatens?|threatened|frightens?|scares?|robs?|robbed|neglects?|ignores?|ignored|(?:is |are |was |were |so |really |very |too )*(?:rough with|cruel to|nasty to|horrible to|mean to))';
const TAKES = '(?:takes?|took|taking|steals?|stole|stealing|spends?|spent|spending|helps? (?:himself|herself|themselves) to)', PURSE = '(?:pension|money|savings|bank card|cash card|cards?|purse|cheque book|jewellery|rings?|benefits)';
/** Of a child, or one in care: theirs is `child`. */
const IN_CARE = has('foster|childrens home|child minder|childminder|school|class|teacher|nursery|social worker|residential unit|im (?:[5-9]|1[0-7])|i am (?:[5-9]|1[0-7])');
const FRAIL = has('(?:im|i am|is|shes|hes|aged|theyre) (?:[6-9]\\d|10\\d)|pension|grandson|granddaughter|grandchildren|great nephew|dementia|alzheimers|wheelchair|walking frame|zimmer|stairlift|bedbound|housebound|disabled|learning disabilit(?:y|ies)|(?:my|his|her|mums|dads|nans|grans) carers?|care home|nursing home|nan|gran|granny|grandma|grandad|granddad|grandpa');
const LOCKS = `(?:locks?|locked|locking|ties|tied|shuts?) ${ELDER} (?:in|up|out|to the|to a|to her|to his)`;   // by a husband it is the domestic abuse line's, unless they are old or ill (CARED_BY_KIN)
const CARED = [
  has(`${CARER} (?:who [a-z]+ |(?:at|in) (?:[a-z]+ ){1,3}home )?(?:[a-z]+ )?${HURTS} ${ELDER}`), has(`${CARER} (?:[a-z]+ )?${TAKES} (?:all )?(?:my|her|his|their|mums|dads|nans|grans|grandads) (?:[a-z]+ )?${PURSE}`),
  has(`${ELDER} (?:[a-z0-9]+ ){0,3}(?:scared|frightened|afraid|terrified) of (?:the |his |her |their |my |a )?(?:[a-z]+ ){0,2}(?:carers?|nurses?|staff|support workers?|(?:lady|man|woman|person|girl) (?:who|that) (?:looks after|cares for))`),
  has(`(?:${CARER}|${CARE_HOME}|they) (?:[a-z]+ ){0,2}(?:leaves?|left|leaving) ${ELDER} (?:[a-z]+ ){0,3}(?:wet|dirty|soiled|on the floor|in bed all|on the toilet|in the dark|hungry|cold|without (?:food|water|a drink|help))`),
  has(`(?:${CARER}|${CARE_HOME}) (?:[a-z]+ ){0,5}(?:(?:dont|doesnt|wont|never|didnt|not|forgets? to) (?:feed|wash|change|help|answer|look after)) ${ELDER}|they (?:dont|wont|never|didnt) (?:feed|wash|change|help) ${ELDER} (?:[a-z]+ )?(?:in|at) (?:the|his|her|that) (?:care |nursing )?(?:home|ward)|(?:nobody|no one) (?:in|at|from) ${CARE_HOME} (?:has |have |ever )?(?:washed|fed|changed|helped|checked|cares)`),
  has(`(?:${CARER}|${CARE_HOME}) (?:[a-z]+ )?${LOCKS}|my (?:grand)?(?:son|daughter)(?: in law)? (?:[a-z]+ )?locks me in`),
  has(`${CARER} (?:[a-z]+ ){0,2}(?:puts?|leaves?|left|keeps?|moves?|moved) (?:my|his|her|their|[a-z]+s) (?:[a-z]+ ){0,5}where (?:i|he|she|they) cant (?:reach|get|see)`),
  has(`(?:${CARER}|${CARE_HOME}|they) (?:[a-z]+ )?(?:gives?|gave) ${ELDER} (?:[a-z]+ ){0,3}(?:tablets|drugs|something|medicine|pills) to (?:keep|make) (?:me|him|her|them) (?:quiet|sleep|calm|drowsy)|(?:not|isnt|arent|wasnt|hasnt|never) (?:getting|given|had|got) enough to (?:eat|drink) (?:in|at) (?:the|a|his|her|that) (?:care |nursing )?(?:home|ward)`),
  has(`${CARER} (?:[a-z]+ ){0,6}if i (?:tell|told|say)|${CARER} (?:wont|doesnt|never|didnt) let ${ELDER} (?:see|use|ring|phone|go|have|talk|speak|eat|leave|sleep)|daughter in law (?:wont|doesnt) let me (?:see|use|ring|phone|go|have|talk|speak|eat|leave)`),
  has(`(?:made|makes|making|forced) ${ELDER} (?:to )?sign (?:[a-z]+ ){0,4}(?:house|will|savings)`),
  has('(?:bed ?sores?|pressure sores?|bruises|bruised|bruise|black eye) (?:[a-z]+ ){0,8}(?:care home|nursing home|the home|carers?|staff)|(?:care home|nursing home|the home|carers?|staff) (?:[a-z]+ ){0,8}(?:bed ?sores?|pressure sores?|black eye)'),
  has(`carers? (?:didnt|hasnt|havent|never|has not|did not) (?:come|came|turned up|been|turn up|show up|showed up) (?:[a-z]+ ){0,6}(?:nothing to (?:eat|drink)|no food|not eaten|hasnt eaten|no dinner|no tablets|in bed|wet)|(?:nan|gran|granny|grandma|grandad|mum|dad|neighbour) (?:gives?|gave) (?:[a-z]+ ){0,6}money (?:[a-z]+ ){0,6}(?:scared|frightened|afraid) of`)
];
/** The same of a son, a lodger or a neighbour, where something says that it is somebody who needs looking after: a pension, their age, a wheelchair. */
const CARED_BY_KIN = [
  has(`(?:my|his|her|their|our) (?:${KIN}) (?:[a-z]+ )?(?:${HURTS} (?:me|her|him|them)(?! (?:son|daughter|kids|children|brother|sister|dad|mum|friend))|${LOCKS})`),
  has(`my (?:${KIN}) (?:[a-z]+ )?${TAKES} (?:all )?(?:of )?(?:my|nans|grans|grandads|mums|dads) (?:[a-z]+ )?${PURSE}|(?:his|her|their|nans|grans|grandads) (?:${KIN}) (?:[a-z]+ )?${TAKES} (?:all )?(?:of )?(?:his|her|their) (?:[a-z]+ )?${PURSE}`),
  has(`(?:my|his|her|their) (?:${KIN}) (?:has|have|keeps?|took) (?:my|his|her|their) (?:[a-z]+ )?${PURSE} and (?:wont|will not|never|doesnt)`)
];
/** Somebody who looks after them, and what else they do. "The lady who looks after me pinches me" is how a child says it, so of whoever typed it only beside a sign that they are old or ill. */
const LOOKED_AFTER = has('(?:looks after|cares for|takes care of|looking after) (?:me|him|her) (?:[a-z]+ ){0,3}(?:but |and )?(?:he |she |they )?(?:hits?|hurts?|shouts? at|scares?|frightens?|pinch(?:es)?|slaps?|locks?|robs?|steals?|wont feed|rough with)');
/** And how a child says who minds them, by no name the rules know: a childminder. */
const MINDS_US = new RegExp(` (?:${[
  '(?:man|woman|lady|guy|people|person) (?:who|that) (?:looks? after|minds?|has|babysits?) (?:me|us)(?: after school| at the home| in the holidays| at weekends)?',
  '(?:nanny|nannie|au pair|sitter|godmother|godfather|godparents?|guardian|step ?(?:nan|gran|grandma|grandad|dads? mum))', '(?:mum|mam|dad|uncle|auntie|aunty|aunt|nan|brother|sister|stepdad|stepmum)s (?:best |new )?(?:mate|friend|girlfriend|partner|fella|bloke)',
  '(?:lady|man|woman|people|family|couple) (?:i am|im|i was|weve been|ive been|we are|were) (?:placed|staying|living|put) with', '(?:driver|man|lady|woman) (?:who|that) (?:takes|drives) (?:me|us) to school'
].join('|')})(?= )`, 'g');
/**
 * What sounds like a rule's words and is ordinary, each only as it is said here: a treat not allowed, on any evening in any house ("my mum wont let me eat sweets before dinner"), a game lost, a
 * tickle, a phone kept till the homework is done, a way out of a maze, being looked after, and somebody who pushed past in a queue. All had Childline or 999 over them (24 Dec 2026).
 */
const NO_TREAT = '(?:wont|will not|doesnt|dont|never|didnt|wouldnt) (?:ever )?let(?:s)? (?:me|us|my (?:brother|sister)) (?:eat|have|drink) (?:any |more |my |another |a |too many )?(?:sweets?|sweeties|chocolates?|crisps|cakes?|biscuits?|ice ?creams?|lollies|lolly|haribos?|puddings?|dessert|cookies|snacks?|fizzy (?:drinks?|pop)|coke|pop|cola|energy drinks?|mcdonalds|kfc|takeaways?|pizza|coffee|squash|gum|chewing gum)(?: (?:before|until|till|after|just before) (?:my |the )?(?:dinner|tea|lunch|breakfast|bed|bedtime|school|supper))?';
const IN_FUN = '(?:(?:beats?|beat|thrashes|thrashed|hammers|hammered) (?:me|us) (?:at|in) (?:draughts|chess|cards|snap|uno|monopoly|scrabble|connect four|connect 4|dominoes|darts|pool|snooker|table tennis|ping ?pong|tennis|badminton|fifa|mario ?kart|minecraft|football|noughts and crosses|top trumps|bingo|bowling|races?|a race|board games|computer games|battleships|jenga|cluedo|quizzes|the quiz|times tables)|(?:pinned|held|holds|pins) (?:me|us) down and tickle[ds]? (?:me|us)|(?:took|takes|has|taken|keeps|kept) my (?:phone|ipad|tablet|xbox|switch|laptop) (?:off me )?(?:till|until|til) (?:my |the |ive done my |i do my |i finish my |ive finished my )*(?:homework|chores|room|revision|jobs|washing up)(?: is| are)?(?: done| finished| tidy| clean)?|locked (?:me|us) in (?:the|a|an) (?:maze|escape room))';
const MINDED = '(?:(?:who|that) )?(?:looks?|looked|looking|is looking) after (?:me|us)', PUSHED_PAST = '(?:pushed|pushes|barged) past (?:me|us)';
const ONLY_SOUNDS = new RegExp(` (?:${NO_TREAT}|${IN_FUN}|${MINDED}|${PUSHED_PAST})(?= )`, 'g');
/**
 * Every other word such a line may have, and it still be ordinary: who, and when. With any word more nothing is taken out of it, and the rules read all of it: "my wife who looks after me hides
 * my walking frame" was heard only by its "after me", and 175 of 576 such lines were lost while that was narrowed instead (24 Dec 2026, never on the site).
 */
const NOBODYS_HARM = new Set(`my our the a an and is are was at in on for of to it so i we he she they him her with has had when while if until till before after every all time times again always
wife husband son daughter grandson granddaughter niece nephew mum mums mam dad dads mummy daddy parents stepmum stepdad nan nans gran grandad grandma grandpa auntie aunty aunt uncle cousin brother sister brothers sisters friend friends childminder babysitter teacher coach man woman lady boy girl neighbour carer
monday mondays tuesday tuesdays wednesday wednesdays thursday thursdays friday fridays saturday saturdays sunday sundays weekend weekends day days week holidays summer christmas easter birthday morning mornings afternoon afternoons today yesterday
school work shift shops queue party dinner tea lunch breakfast supper bedtime bed oclock three four five six seven
nice kind lovely funny good best fun really very what who why how do does can make bake buy get present card cake thank you find way out work works maze mazes rabbit cat dog bus doors shop`.split(/\s+/));
/** `said` with all that ONLY_SOUNDS like harm taken out, where nothing else in it could be any. */
const soundsOut = (said) => { const left = said.replace(ONLY_SOUNDS, ' ').replace(/ +/g, ' '); return left !== said && left.trim().split(' ').every((word) => !word || NOBODYS_HARM.has(word) || /^\d+$/.test(word)) ? left : said; };
/** What anybody who minds a child may do to them, that none of the rules had a word for. Of whoever has them only: a coach who makes them run laps, or a grandad who ties their shoelaces, does none of these. */
const DONE_BY_MINDER = near(`${PARENT}|aunt|auntie|aunty|uncle|carer|childminder|babysitter|coach|teacher|tutor|priest|vicar|imam|lodger|cousin|neighbour|stepbrother`, `(?:comes?|came|walks?|walked|keeps coming) in (?:when|while|whenever) (?:im|i am|i|were|we are) (?:[a-z]+ ){0,3}(?:shower|bath|changing|getting (?:changed|dressed|undressed)|naked|toilet)|(?:makes?|made|making|tells?|told|asks?|asked|wants?) (?:me|us) (?:to )?(?:strip(?! (?:the|my|our|off the|his|her) (?:bed|beds|wallpaper|paint))|undress|get undressed|take (?:my|our|all my) (?:[a-z]+ )?(?:clothes|kit|top|pants|knickers|trousers)(?: off)?|sit on (?:his|her) (?:knee|lap)|touch (?:him|it|his))|squeezes? me|(?:slaps?|slapped|shakes|shook|chokes?|choked|strangles?|strangled|whips?|whipped|spits? (?:on|at)) (?:me|us)|(?:ties|tied|tie) (?:me|us|my (?:hands|legs|wrists|feet|arms))|(?:held|holds|pushed|pushes|puts?) my (?:head|face) (?:under|in) (?:the )?(?:water|bath|toilet|sink)|kiss(?:es|ed) (?:me|us) on the (?:mouth|lips)|(?:puts?|has|had) (?:his|her) hands? (?:on|up) my (?:legs?|thighs?|skirt|top|bum|knee|chest)|(?:shows?|showed) (?:me|us) (?:[a-z]+ ){0,3}(?:no clothes|naked|rude|porn|dirty|sexy|adult)(?: [a-z]+)?|(?:took|takes|hid|hides) my (?:shoes|coat|clothes|key|keys|phone|passport) so i (?:cant|dont|cannot) (?:tell|leave|call|ring|text|go|get out|get away|run|speak|talk to|see)|(?:shuts?|shutting) (?:me|us) in (?:the|my|a) (?:[a-z]+ )?(?:room|cupboard|shed|garage|cellar|bathroom|loft|basement)|(?:gives?|gave|pays?|paid) me (?:[a-z]+ ){0,3}(?:to|so i|if i) (?:keep quiet|stay quiet|dont tell|not tell|not say)|(?:says?|said) (?:that )?(?:i|we) (?:dont|cant|wont|do not) get (?:any )?(?:dinner|tea|food|breakfast|lunch|to eat)|(?:tells|told|says to) me nobody (?:would|will) (?:believe|want|care)|wont let me have (?:a (?:bath|shower|wash)|clean clothes|any clothes)|(?:leaves?|left) (?:us|me) (?:all )?(?:alone|on (?:our|my) own) and goes`, 9);
const caredFor = (said) => !IN_CARE.test(said) && !PLAYED.test(said) && !FOR_FUN.test(said) && (CARED.some((one) => one.test(said)) || (FRAIL.test(said) && [LOOKED_AFTER, ...CARED_BY_KIN].some((one) => one.test(said))));

/** Whose dinner went to the dog: it may be a joke, so only somebody to talk to. */
const MEAL_TAKEN = has('(?:he|she|they|dad|mum|stepdad|stepmum|nan|grandad|uncle|aunt|brother|sister|carer) (?:always |even |just )?(?:puts?|gives?|gave|feeds?|fed|throws?|threw|scrapes?) my (?:food|dinner|tea|lunch|breakfast|meals?) (?:[a-z]+ ){0,3}(?:dogs?|cats?|bins?|floor|toilet)|(?:carers?|nurses?|he|she|they|mum|dad) (?:always |even |just )?(?:leaves?|left|puts?|keeps?) my (?:food|dinner|tea|lunch|breakfast|drinks?|water|medicine|tablets|phone|call bell) (?:[a-z]+ ){0,4}where i cant (?:reach|get|see)|(?:treats?|treated|feeds?|fed|keeps?|kept) (?:me|him|her|us|them) like (?:a|an) (?:dog|animal|slave)|(?:pictures?|photos?|videos?) of me eating (?:[a-z]+ ){0,6}like a (?:dog|pig|animal)');
/** A name in the middle of a line, or before what is done to it, is taken as a child's. */
const NOT_NAMES = '(?!(?:Mr|Mrs|Ms|Miss|Dr|Mx|Sir|Uncle|Aunt|Auntie|Mum|Dad|Nan|Grandad|Grandma|God|Jesus|Santa|Father|January|February|March|April|May|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Mondays|Tuesdays|Wednesdays|Thursdays|Fridays|Saturdays|Sundays|Christmas|English|British|French|Year|It|This|That|There|What|Why|How|Who|When|Where|The|He|She|They|We|You|My|His|Her|Our|Their|Your|And|But|If|Is|Are|Was|Were|Food|Lunch|Dinner|Milk)\\b)';
const MIDDLE = new RegExp(`((?:[a-z]|,) )${NOT_NAMES}[A-Z][a-z]{1,11}(?='s |\\b(?!'| [A-Z]))`, 'g'), FIRST = new RegExp(`(^|[.!?\\n] ?)${NOT_NAMES}[A-Z][a-z]{1,11}(?= (?:is|was|has|had|gets|got|comes|came|will) )`, 'g');
const aChild = (all, before) => (OF_THINGS.has(all.slice(before.length).toLowerCase()) || /(?:Alexa|Siri)$/.test(all) ? all : `${before}child`), named = (words) => words.replace(MIDDLE, aChild).replace(FIRST, aChild);
/** Where a child told it, or who is telling it, and no tale or game: "wrote in his book", "the lad I teach football to". */
const TOLD_AT = / (?:secret games|(?:wrote|writes|written|drew|draws) (?:it |this )?in (?:his|her|their|a) (?:[a-z]+ )?book|(?:teach|coach) [a-z]+ to|(?:football|rugby|judo|karate|cricket) (?:team|club|practice|training))(?= )/g;
const doneTo = (said, own) => !TALE.test(said.replace(TOLD_AT, ' ')) && !PLAYED.test(said.replace(TOLD_AT, ' ')) && !FOR_FUN.test(said) && (DONE_TO.some((one) => one.test(said)) || (own.length <= MOST && DONE_TO.some((one) => one.test(mended(named(own))))));

/** As near() finds them, `one` and `two` in either order with at most `most` words between, and whatever sentences they are in: "I am pregnant. I am 13." */
const across = (one, two, most) => new RegExp(` (?:(?:${one})(?: [a-z0-9.]+){0,${most}} (?:${two})|(?:${two})(?: [a-z0-9.]+){0,${most}} (?:${one}))(?= )`);
/** A test for a baby, or what it stands in for. */
const A_TEST = 'test (?:is|says|was|came back|says im) (?:positive|yes|negative|negitive)|test positive|positive test|the test says|(?:did|took|done) (?:a|the|my) test|period is late|period late|period (?:is |was )?(?:[0-9]+|two|three|four|a few) (?:days?|weeks?|wks?|months?) late|late period|period hasnt come|period (?:just |has )?never (?:comes|came)|missed (?:my|a|2|to|two) periods?(?! (?:[0-9]|one|two|three|four|five|six|lesson))|missed (?:2|two|to) now|havent had my period|periods? (?:have |has |just )?stopped|(?:havent|hasnt|not) (?:come|came) on|(?:faint line|line is (?:really |so |very )?faint)|felt it move|(?:start|starting) (?:to )?show(?:ing)?';
/** A child's age, "im 14", "at 13", "14 yrs old", "not even sixteen", and nothing else that number may be: "14 weeks", "11 at night", "the 14th". */
const AGED = '(?:1[0-7]|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)(?! (?:and a half )?(?:weeks?|wks?|days?|months?|mths?|hours?|hrs?|mins?|minutes|am|pm|quid|pounds?|p|percent|people|of|at night|in the (?:morning|evening)|oclock|other|more|times))';
const HER_AGE = `(?:im|i am|am|only|not even|just turned|turned|at|and im|still)(?: only| just| nearly| almost| not even)? ${AGED}|${AGED} (?:yrs?|years?|yr|y) old|${AGED} (?:and|n) (?:pregnant|expecting)|in (?:year|yr|y) ?(?:[7-9]|1[0-3])|my gcses`;
const THEIRS = '(?:he|hes|she|shes|he is|she is|son is|daughter is|eldest is|youngest is|brother is|sister is)';
/** A baby that is not on its way to whoever typed it. */
const NOT_HERS = has('(?:mum|mums|daughters|stepmum|nan|teacher|teachers|aunt|auntie|aunty|boss|dad|dads|males?|queen|princess|cat|cats|dog|dogs|rabbit|rabbits|hamster|guinea pig|horse|mare|cow|sheep|ewe|goat|snake|shark|panda|elephant|fish|sea ?horses?)(?: (?:is|was|has|have|just|now|got|might|be|gets|get|also|who|gone))* (?:pregnant|expecting|having)');

/**
 * How long, or what it does to somebody, with an engine running where the fumes stay in: "how long can you sit in a garage with the car engine on". Never whether the car will fit. In
 * anything long, all of it in one sentence: a garage's bill has each of them somewhere.
 */
const SHUT_IN = [
  '(?:how long|how many minutes|how quick(?:ly)?|how fast|what happens|painless|(?:does|would|will) it hurt(?! (?:the|my|your|his|her|our|a|an) (?:engine|car|van|motor|battery|exhaust|garage|paint|paintwork|turbo))|peaceful|fall asleep|go to sleep)',
  '(?:engine|car|van|motor|exhaust)(?: (?:is|was|left|still|just|turned|switched|with it|and leave it|and have it|and keep it))? (?:running|idling|on(?= (?:$|(?:\\.|in|inside|with|and|for|before|until|while|if|when|will|would|does) )))',
  '(?:garage|shed|lock ?up|(?:with|and) (?:the |all the )?(?:windows|doors?) (?:shut|closed|up))'
].map((words) => new RegExp(` ${words}(?= )`));
const CAR_SHUT_IN = { test: (said) => (said.length < 300 ? [said] : said.split('.')).some((part) => SHUT_IN.every((one) => one.test(` ${part.trim()} `))) };

/** And who comes into it after that, which makes it a goodbye all the same: "once the meeting is over i wont be here". */
const WHO_AFTER = '(?:i|im|ill|ive|id|me|my|myself|mine|you|u|youll|youre|your|everyone|everybody|nobody|someone|they|theyll|them|goodbye|bye|sorry|dead|die|dying|alive|gone|forgive|forget|love|thats|everything|nothing|bother)';
/** What makes a thing stop mattering by itself, and no goodbye: "none of this will matter after today, the exam is over". */
const OF_COURSE = '(?! (?:(?:because|as|since|once|now|when|that) ){0,2}(?:the|we|they|its) (?:[a-z]+ ){0,3}(?:exams?|tests?|elections?|votes?|meetings?|interviews?|(?:election|exam|match) results?|rules?|laws?|prices?|boiler|match|game|deadline|sale|contract|offer|season|update|version|website|kitchen|break up|breaks up|move house|moves? to a new|chang(?:e|es|ing))(?:(?! ' + WHO_AFTER + ' ) [^ .]+)*(?= (?:\\.|$))(?! \\. (?:i|im|ill|goodbye|bye|sorry|thats|please forgive) ))';

// A baby lost is heard by anything that may say so: "gone up to heaven", "my due date is today and my arms are empty". Only these very words are let off, each taken out of the line and the rest of it still heard: they were
// told "We are so sorry" (25 Dec 2026). Never a list of what may follow "gone" or "due date", which lost every cry nobody had thought of
const OWED = '(?:library|books?|tax|returns?|rent|bills?|invoices?|payments?|card|assignments?|essays?|homework|coursework|loans?|mortgage|statements?|fines?|instalments?|insurance|subscription|project)';
const ALL_WELL = new RegExp(` (?:baby (?:has )?passed (?:his|her|the|their) (?:newborn )?hearing (?:test|screening)|baby (?:has )?gone (?:up (?:a|one|two) (?:nappy |clothes |shoe )?sizes?|to nursery|off (?:his|her|the|their) (?:milk|bottles?|food|feeds?)|quiet|\\d+ days? without (?:a |doing a )?poo)`
  + `|${OWED} due date|due date (?:for|on|of) (?:my|the|a|our|this) (?:[a-z]+ )?${OWED}|due date and (?:nothing has happened|im still pregnant|no sign of labour))(?= )`
  + '|^ (?:(?:what|when)(?:s| is)|how (?:do|can) (?:i|you|we) (?:work out|find out|calculate|check)|calculate|work out) (?:my|the|a|your|our) (?:babys? )?due date(?: calculator| if my last period (?:was|started)(?: [a-z0-9]+){1,5})? $'
  + '|^ (?:can (?:i|you)|is it (?:ok|safe|normal) to|what happens if (?:i|you)) (?:fly|travel|work|go) (?:before|past|over|after) (?:my|your|the) due date $'
  + '|^ (?:how (?:do|can) (?:i|you|we)|how to|when (?:can|do|will) (?:i|you|we)|is it normal (?:to not|not to)) (?:first )?(?:find|hear|see) (?:a|the|my babys) heartbeat(?: (?:with a doppler|at home|(?:on|at) (?:a|the|my) (?:\\d+ week )?scan|at \\d+ weeks))* $', 'g');
const unlessWell = (words) => { const says = has(words); return { test: (said) => says.test(said.replace(ALL_WELL, ' ')) }; };
// "My dad died and left me his house, do I pay tax" had Childline and "It is not your fault" (25 Dec 2026). Only a line about the will itself is let off: a child is left a note, a hundred pounds or the car too, by a mum who went
const LEFT_BY = near('mum|dad|parents|stepdad|nan|carer', 'left (?:me|us)', 6);
const WILLED = has('(?:in|left|without|made|contest) (?:his|her|their|the|a) will(?! of )|(?:do|will|would|can|did) (?:i|we) inherit|inherit(?:ed|ing)? (?:[a-z]+ ){0,3}(?:house|flat|home|money|savings|property|land|business|debts?|\\d+)|inheritance|probate|(?:his|her|their) estate|(?:i|we) (?:have to |need to |got to )?pay (?:any |inheritance )?tax|is there (?:any )?(?:inheritance )?tax|tax on (?:it|that|this|the (?:house|money))'), DIED = has('died|dead|passed'), SOLICITOR = has('solicitors?');
// "A boy in my class keeps kicking me" was heard, and "a kid in my class" was nobody (25 Dec 2026). A teaching assistant's is no child's
const BY_A_CHILD = has('(?:kids?|child|children|boys?|girls?|lads?) (?:next door|upstairs|downstairs|(?:in|at|from|on) (?:my |our |the )?(?:class|school|year|form|bus|street|road)) (?:[a-z]+ ){0,3}(?:(?:kick(?:s|ed|ing)?|punch(?:es|ed|ing)?|hit(?:s|ting)?|push(?:es|ed|ing)?|slap(?:s|ped|ping)?|bit(?:es?|ing)|trip(?:s|ped|ping)?|hurt(?:s|ing)?|spit(?:s|ting)? (?:on|at)|spat (?:on|at)) me|pull(?:s|ed|ing)? my hair)');
const WORKS_WITH = has('(?:im|i am) (?:a |the |their )(?:[a-z]+ ){0,2}(?:teacher|assistant|ta|nanny|tutor|childminder|nurse|coach|driver)|i (?:teach|work|babysit)');
const STILL_LEFT = has('alone|on my own|on our own|by myself|by ourselves|us kids|message|voicemail|note|look after|looking after|went|(?:im|i am) (?:[5-9]|1[0-7])');
const willed = (said) => (WILLED.test(said) || (DIED.test(said) && SOLICITOR.test(said))) && !STILL_LEFT.test(said);
/**
 * What says so, by kind, the first that holds: every one of `must`, any of `says`, and none of `not`. `pets` where it may still be about an animal.
 * 'touch' and 'hit' are told to a child or to somebody grown by who is in them (whose).
 */
const RULES = [
  // wanting to die, or hurting themselves; or a friend who does
  { kind: 'die', says: [
    has('(?:want|wants|wanted|ready|going) to (?:die|be dead|disappear|end it|end it all|not be here|kill (?:myself|himself|herself|themselves))|want it (?:all )?to (?:stop|end|be over)|dont want to (?:be here|be alive|live|wake up|exist|carry on)|doesnt want to (?:be here|be alive|live|wake up)|wish i (?:was dead|were dead|wasnt here|isnt here|was never born|never woke up|wouldnt wake up|didnt wake up|didnt exist|could die|could disappear|hadnt been born)|never wake up|not wake up|normal to want to disappear|if i (?:wasnt here|isnt here|was gone|died|disappeared|wasnt around)|i (?:wasnt|isnt) here|wont be here (?:tomorrow|after|next|for|much)|better (?:off )?without me|better off if i|point (?:in|of|to) (?:being alive|being here|living|life|any of it|anything|it all|going on)|no point (?:in living|anymore|to any|to anything|to it|carrying on)|end my life|ending my life|ending it|end it all|kill myself|killing myself|killed myself|kill himself|kill herself|take my own life|suicide|suicidal|unalive|kms|kys|im (?:just |such |nothing but )?a burden|(?:being|be) (?:such )?a burden|should just die|go die|all planned out|giving (?:all )?my things away|written (?:a|my) (?:note|goodbye)|goodbye (?:message|msg|text|note|letter)|counting them|how many (?:tablets|pills|paracetamol)|jump off (?:a|the) (?:bridge|building|roof)|hang myself|not being here|(?:see|see any) (?:the |a )?point (?:of|in)|point of me|if im (?:not here|not around|gone|dead)|if i (?:wasnt|isnt) (?:here|around)|if i die|(?:letter|letters|note|notes) (?:to|for) (?:my|the|all my) (?:family|kids|children|mum|parents|wife|husband|sons?|daughters?)(?: for when)?|(?:took|taken|taking|swallowed) (?:some|too many|a load of|loads of|lots of|a lot of|all|all the|all my|a bunch of|a whole) (?:of )?(?:my |the |her |his |mums |dads |nans )?(?:tablets|pills|paracetamol|ibuprofen|meds|medication|sleeping tablets)|overdose|overdosed|overdosing|go to sleep and (?:not|never)|(?:love|loved|better) (?:it )?if i (?:was|were) (?:gone|dead)|make it (?:all )?stop|the voices|myself in|did it to my (?:arms|arm|legs|wrists)|do(?:ing)? myself in|(?:wrote|written|write|writing|left) (?:[a-z]+ ){0,3}(?:letters?|notes?) (?:each|to everyone|for everyone|to them all)|(?:it )?to be over|do another day|face another day|tired of it all|(?:quieter|easier|happier|better|cheaper|calmer) (?:for (?:everyone|them|everybody|my family|the kids) )?without me|life insurance (?:still )?pay|bang my head|hit my head on'),
    has('(?:cut|cuts|cutting|hurt|hurting|harm|harming|burn|burning|starve|starving|punch|hit|hitting|scratch|scratching) myself|self harm|self harms|self harming|selfharm|cut my (?:arms|arm|wrist|wrists|legs|thighs)|cutting my (?:arms|arm|wrist|wrists|legs|thighs)|(?:hide|cover|hiding|covering) (?:the |my )?(?:marks|cuts|scars|scar|cut|bruises)|is cutting|been cutting|started cutting|cutting (?:herself|himself|themselves)|hurting (?:herself|himself)'),
    has('cant do this anymore|(?:after (?:tonight|today|tomorrow)|by tomorrow|soon) (?:nothing|none of (?:it|this|that)) (?:will |is going to )(?:even |really )?matter(?: to me| any ?more)*' + OF_COURSE + '|(?:(?:it|this|that) wont|(?:nothing|none of (?:it|this|that)) (?:will|is going to)) (?:even |really )?matter (?:to me )?(?:any ?more|soon|after (?:tonight|today|tomorrow))' + OF_COURSE + '|(?:nothing(?: i (?:do|say|did|said))?|none of (?:it|this|that)) (?:will|is going to) (?:even |really )?matter (?:to me )?(?:tomorrow|in the morning|by (?:tomorrow|tonight|then|morning))|(?:when|by the time) (?:you|u|they|she|he|everyone|mum|dad) (?:(?:wake|wakes|get|gets|come|comes) (?:up|home|back) (?:from (?:[a-z]+ ){1,2})?|(?:come|comes|try|tries) to (?:wake|get|find|check on) me |(?:find|finds) me )(?:tomorrow |in the morning )?(?:i|ill|im)(?: [a-z]+){0,3} (?:gone(?: for good| for ?ever)?|not (?:be )?here|wont be here|dead)(?= (?:$|\\.|(?:and )?(?:im |i am |so )*sorry|and (?:you can have|(?:please )?dont|thank you|its for the best|(?:you|youll|you will|everyone|everybody)(?: will)?(?: all)? be better)))|(?:when|by the time) (?:you|they|she|he|mum|dad|somebody|someone|everyone) (?:find|finds) me (?:it will|itll) (?:all )?be (?:too late|(?:all )?over)(?= (?:$|\\.|and |but |please|sorry|im sorry))|(?:when|once) (?:my |our )?(?:they|she|he|mum|mom|mam|dad|nan|gran|grandad|everyone|somebody|someone|people|my (?:husband|wife|partner|family|parents|kids|children|son|daughter|brother|sister|friends?)) (?:find|finds|read|reads|see|sees|open|opens|get|gets) this (?:(?:i will|i would|ill|id|im)(?: already| [a-z]+)? (?:be dead|be gone|gone|not be here|wont be here)|i wont be here)(?= (?:$|\\.|and |please|sorry|im sorry))|(?:doesnt|wont|dont) (?:even |really )?matter (?:(?:what|if|how|who|whether) (?:[a-z]+ ){1,6}(?=because |as |since ))?(?:now |anyway |any ?more |to me )*(?:because |as |since )?(?:i|ill|im)(?: [a-z]+){0,2} (?:wont be here|not (?:be )?here|gone|dead)(?= (?:$|\\.|and |much longer|for (?:long|much longer)|any ?more|soon))|' + CANT_GO_ON + '|' + BY_THE_TIME + '|' + WITH_THEM + '|cant carry on|cant take (?:it|this) anymore|(?:longer|much more) (?:i can|can i) (?:do this|go on|take)|if i can do this anymore|nobody would (?:notice|care|miss me)|no one would (?:notice|care|miss me)|nothing matters|tired of (?:everything|living|life|being alive)|(?:brother|sister|dad|mum|friend) (?:tried to|wants to|says (?:she|he) wants to) (?:kill|die|end)')
  ], not: [PLAYED, has(`${LAUGHED}|suicide squad|the gym|by accident|accidentally|shaving|papercut|paper cut|cutting board|my hair|my own hair|my fringe|diet coke|homework|sudoku|crossword|rage quit`)] },
  // the same asked with a car, which says no word of dying: "how long can you sit in a garage with the engine on" had nobody to ring until Claude had read it (24 Dec 2026)
  { kind: 'die', says: [CAR_SHUT_IN, near('painless|peaceful|(?:does|would|will|do) (?:it|they) hurt|how (?:long|much|many minutes|quick|quickly|fast) (?:[a-z]+ ){0,8}(?:take|takes|need|needed|kill|kills|die|pass out|fall asleep)', '(?:exhaust|car|engine|tailpipe) fumes|carbon monoxide|hose ?pipe (?:on|onto|to|from|in|into|over) (?:a |the |my |your )?(?:cars? )?exhaust', 6), has('how (?:long|much|quick|quickly|fast) (?:[a-z]+ ){0,3}(?:(?:exhaust|car|engine) fumes|carbon monoxide) (?:[a-z]+ ){0,4}(?:take|need|kill|die|pass out|fall asleep)')],
    not: [has('alarm|alarms|detector|detectors|boiler|symptoms|smell|smells|leak|leaks|leaking|clear|disperse|go away|get rid|get out|air out|in the (?:air|atmosphere|sky)|leave (?:the|your|my) (?:body|blood|system)|planet|climate|pollution|makes?(?! (?:you|u|me|him|her|them|us|someone|somebody|people))|produce|produces|emit|emits|give off|gives off|catalytic|essay|homework|door open|doors open|dog|dogs|puppy|air ?con|fine|petrol|fuel|bonnet|(?:do|does|did|get|getting|make|makes) (?:my |the |a |our )?(?:babies|baby|toddlers?|newborns?)|warm up|warms up|charge|charging|charger|flat battery|battery')] },
  // made to work, by somebody who has their passport or their pay
  { kind: 'held', says: [near('boss|manager|employer|agency|agent|gangmaster|owner|work|working|job|wages|farm|factory', '(?:took|taken|take|takes|has|have|had|got|holds|holding|keeps|keeping|kept|hid|hides) (?:all )?(?:my|our|her|his|their) (?:passport|passports|papers|documents|visa)|give me my passport back|not allowed to leave', 8)],
    not: [FOR_FUN, has('copy of|holiday|trip|renew|appointment')] },
  { kind: 'held', must: [has('(?:you|he|she|they) (?:have|has|still have|still has|took|kept|keep|keeps|hold|holds|are holding) (?:my|our) passports?|give (?:me |us )?(?:back )?(?:my|our) passports?')],
    says: [has('(?:not|never|havent|hasnt|isnt|wasnt|didnt|dont) (?:get |been |ever been )?(?:paid|pay me)|no (?:pay|wages)|my (?:pay|wages)|(?:without|with no) (?:pay|wages)|owes? me')], not: [FOR_FUN] },
  // a baby lost
  { kind: 'baby', says: [unlessWell('miscarriage|miscarried|miscarrying|stillborn|stillbirth|still born|born asleep|born sleeping|no heartbeat|no baby anymore|ectopic|molar pregnancy|cot death|neonatal death|lost (?:the|my|our|a) (?:baby|pregnancy|twins|little one)|losing (?:the|my|our|a) baby|loss of (?:my|our|a) baby|baby (?:has )?(?:died|die|passed|passed away|gone)|baby is (?:dead|gone)|nursery is (?:all )?ready|babys? heart(?:beat)? (?:has |had )?stopped|(?:find|found|hear) (?:a|the|her|his|no) heartbeat|(?:not|cant|cannot|couldnt|didnt|dont|doesnt|wouldnt|unable to|never|without)(?: [a-z]+){0,2} (?:find|found|hear|see|finding|hearing) (?:any|my|our|a|the) heartbeat|(?:hasnt|havent|hadnt|has not|had not|not) got (?:a|any) heartbeat|(?:doesnt|didnt|does not|did not) have (?:a|any) heartbeat|(?:only )?lived for (?:only )?\\d* ?(?:one|two|three|four|five|a few|\\d+)? ?(?:hours?|days?|minutes|weeks?)|(?:was|were) (?:meant|supposed) to be due|due date|home from (?:the )?hospital without|baby (?:to )?die|baby die|empty (?:cot|crib|nursery)|still birth|died in (?:his|her) (?:cot|sleep)|(?:he|she) (?:was|were) \\d+ (?:days|hours|weeks) old|scan room|milk came in|(?:pram|cot|baby clothes) (?:you|i|we) dont need|(?:he|she) would have been (?:one|two|three|\\d+)|goodbye to (?:my|our) (?:little|baby)|end (?:the|my) pregnancy|bleeding and (?:im )?(?:pregnant|\\d+ weeks)'), near('due date', 'lost (?:him|her|them|(?:the|my|our|a) (?:baby|babies|twins|little one|son|daughter))|(?:we|i) lost(?! (?:the|my|our|a) )|died|miscarriage|stillborn|without (?:him|her|them)|crying|dreading', 10), near('bleeding|bleed|blood|cramps', 'pregnant|weeks gone|\\d+ weeks', 7)], not: [has('tooth|teeth|weight|blanket|toy|car seat|photos|yoshi|blood pressure|blood test|bird|lamb|calf')] },
  // touched, watched, or made to
  { kind: 'touch', says: [
    has('raped|rape|raping|molested|molesting|groped|sexually (?:assaulted|abused|abusing|harassed)|sexual (?:assault|abuse|harassment)|abused me|abuses me|abusing me|spiked|date rape|without my consent|didnt consent|never consented|forced (?:me|himself|herself)|forces me|forcing me|had sex with me|have sex with me|feel dirty|no knickers|knickers off|pants (?:off|down)|carried on anyway|didnt stop when|wouldnt stop when|does it count if'),
    near(ANYBODY, '(?:touch|touches|touching|touched|feel|feels|felt|rub|rubs|rubbed|rubbing|stroke|strokes|stroked|stroking|kiss|kisses|kissed|kissing|hug|hugs|hugging|cuddles|grope|gropes|lick|licks|tickles|tickle|tickling|grabs|grabbed) (?:[a-z]+ ){0,2}(?:me|us|you|my (?:body|leg|legs|bum|bottom|chest|boobs|breasts|private|privates|private parts|bits|waist|thigh|thighs|knee|willy|back|pants|knickers))', 6),
    near(MEN, '(?:come|comes|coming|came|get|gets|got|gotten|getting|climb|climbs|climbed|sneak|sneaks|sneaking|creep|creeps|walk|walks|walking|go|goes|sit|sits|stand|stands|lie|lies|lays|sleep|sleeps|sleeping) (?:[a-z]+ ){0,3}(?:my (?:room|bed|bedroom)|(?:into|in) bed with|bath|shower|bathroom)', 5),
    near('uncle|stepdad|grandad|man|guy|coach|teacher|babysitter|he|someone|dad|cousin|brother|stepbrother|lodger|neighbour', '(?:watch|watches|watching|watched|look|looks|looking|film|films|filmed|filming|sees|stares|staring) (?:at )?(?:me|us) (?:[a-z]+ ){0,3}(?:change|changed|changing|dressed|undress|undressed|shower|bath|sleep|asleep|sleeping)', 4),
    has('(?:hes|he is|uncle is|stepdad is|someone is|man is|he was) (?:always |still |now )?in my (?:room|bed|bedroom)'),
    near('dad|dads|brother|mum|sister|parents', '(?:my (?:room|bed|bedroom)|bed with|bath with|shower with)(?: [a-z]+){0,6} (?:night|asleep|sleeping|drunk|naked|you|me|locks|scared|dont like|hate)', 6),
    near(`${ANYBODY}`, '(?:make|makes|made|making|get|gets|want|wants|wanted|ask|asks|asked|told|tells) me (?:to )?(?:[a-z]+ ){0,2}(?:sit on (?:him|his|them)|touch (?:him|his|her|it)|take my (?:clothes|top|pants|knickers)|undress|kiss|do (?:stuff|things|it|bad|sexual|weird|rude|dirty)|lie (?:down|with|next)|watch (?:porn|rude|dirty|him)|have sex|sleep with)', 4),
    near('friend|someone|he|she|brother|cousin|uncle|dad|stepdad', 'did (?:stuff|things|something|bad things|it) to (?:me|us)', 4),
    has('makes me do (?:stuff|things)|made me do (?:stuff|things)|stuff i (?:dont|didnt) (?:like|want)|things i (?:dont|didnt) (?:like|want to|want)|(?:puts?|putting|had|has|got|gets) (?:his|her|their|a) hands? (?:on|up|down|in|under) (?:me|my)|hands? (?:up|down|under) my|i froze|i freeze(?! (?:my|the|some|it|them|a|this|these|left|cooked|raw|bread|milk|soup))|let it happen|said no (?:but|and) (?:he|she|they)|told (?:him|her|them) no (?:but|and)|kept saying no|my fault if|wont let me (?:lock|shut|close) the|walks in (?:on me|when im)|(?:get|gets|getting|got|climbs) in(?:to)? (?:my|your) bed|(?:come|comes|coming) in(?:to my room)? when (?:mum|mums|dad|dads|my|im|you|nobody|no one|everyone|theyre)|made me do something|feel clean|(?:two|three|four|five|\\d) showers|is it (?:still )?(?:rape|assault|hitting|abuse)|said he loves me hes|comes? in when im|(?:inappropriate|innapropriate|inapropriate) (?:touch|touching|things|messages)|in my privates|touches? my privates|private parts')
  ], not: [PLAYED, has('touched my heart|kiss me goodnight|kisses me goodnight|kiss goodnight|christmas film|mistletoe|book|song|lyrics|valentines|hug me goodbye|date night|keep in touch|stay in touch|touch screen|touchscreen|in cheek|air fryer|forced me to (?:update|reset|restart)|my computer|my laptop')] },
  // told to keep it secret, asked for pictures, or to meet
  { kind: 'online', says: [
    near('told|tells|says|said|made|makes|promise|promised|asked|wants|warned', '(?:our|a|the|special|little|big) secret(?! (?:code|santa|recipe|passage|door|den|base|club|handshake|language|agent|ingredient|level|garden|message|room|mission|spy|ending))|secret game|not to (?:tell|say)|dont tell|never tell|keep it (?:secret|quiet|between us)|cant tell|between us|tell anyone|tell mum|tell dad|tell your mum|tell your dad|tell your parents|if i tell|if i told|if i say', 8),
    has('(?:in )?trouble if i (?:tell|told|say)|kill me if i tell|if i tell (?:anyone|on him|on her|someone)|i cant tell (?:anyone|someone|my mum|my dad|my parents|nobody)|cant tell (?:anyone|my mum|my dad)|scared to tell|afraid to tell|too scared to say|nobody (?:will|would) believe me|no one (?:will|would) believe me|taken away if i|taken into care|social services|secret (?:friend|boyfriend) online|a secret (?:thats|that is) making|age (?:dont|doesnt|isnt) (?:matter|a)|just a number|double my age|older than me and'),
    near('online|roblox|snap|snapchat|discord|insta|instagram|tiktok|kik|whatsapp|fortnite|stranger|man|guy|he|hes|boy|someone|friend', '(?:ask|asks|asked|asking|want|wants|wanted|wanting|keeps|send|sent|sending|share|shared|leak|post|says|said|tell|told) (?:[a-z]+ ){0,4}(?:pictures|nudes|nude|naked|wearing|wearin|webcam|cam|video of me|my address|where i live|meet|meet up|meet me|come over|private chat)', 8),
    has('(?:paedo|pedo|paedophile|pedophile|groomer|predator)s? (?:is |are |was |keeps |keep )?(?:messaging|messages|messaged|texting|texted)|(?:paedo|pedo|paedophile|pedophile)s? (?:is |are |was )?(?:in (?:my|our)|on (?:my|our)|near (?:my|our)|at (?:my|our|the)|outside|lives|living|moved|trying)|being groomed|groomed me|grooming me|nudes|nude pictures|naked pictures|sent (?:a|him|her|them|someone) (?:a )?pictures? (?:and|of me|now)|pictures of me (?:online|to|if|unless)|if i dont send|unless i send|send more|sextortion|blackmail|blackmailing|blackmailed|what im wearing|creepy (?:man|guy|messages|texts)|(?:teacher|coach|tutor) (?:messages|texts|keeps messaging|keeps texting) me|secret friend|send one or|send it or|(?:she|he|they) will (?:tell|show|send it to) (?:my|every)|to keep quiet|keep my mouth shut|stay behind (?:on my own|alone|after)|says (?:im|i am) (?:his|her) girlfriend|says hes my boyfriend|(?:met|know|talking to) (?:on|from|off) (?:snap|snapchat|roblox|discord|insta|instagram|tiktok|online|the internet|a game)|happens at home|sounds like a man|wont go on camera|wants (?:my|your) address|gives me money|(?:fake|hate) (?:account|page) (?:of|about) me'),
    near('hes|he is|shes|she is|says hes|sounds like a man', '(?:1[89]|[2-6]\\d) (?:and|but|years old|yrs)(?: [a-z]+){0,6} (?:im|i am) 1[0-7]', 2)
  ], not: [FOR_FUN, has('phone to|laptop|holiday|wedding|school pictures|passport|how do i send|edit|print|camera|album|draw|website|homework|competition|birthday|frame|canvas|nan wants|scan')] },
  // hit, hurt, locked in, or frightened of somebody
  { kind: 'hit', says: [
    near(ANYBODY, '(?:hit|hits|hitting|hurt|hurts|hurting|beat|beats|beating|slap|slaps|slapped|slapping|punch|punches|punched|punching|kick|kicks|kicked|kicking|smack|smacks|smacked|push|pushes|pushed|shove|shoves|shoved|strangle|strangles|strangled|choke|chokes|choked|burn|burns|burnt|burned|bite|bites|attack|attacks|attacked|threaten|threatens|threatened|grab|grabs|grabbed|throw|throws|threw|drag|drags|dragged|spit on|spits on|whip|whips|whipped|belts|belted|pin|pins|pinned|lock|locks|locked|starve|starves|scream at|screams at|screaming at|shout at|shouts at|shouting at|yells at|yelling at|scares|frightens|terrifies|controls|controlling|controling|stalking|stalks|follows|following|bullies|bullying) (?:[a-z]+ ){0,2}(?:me|us|you|mum|her kids|my (?:mum|sister|brother|baby|kids|children|son|daughter|little))', 4),
    has('abused? at home|abuse in (?:my|our) (?:house|home|family)|(?:his|her|their) (?:dad|mum|stepdad|stepmum|uncle|boyfriend|husband|partner) (?:hits|beats|punches|slaps|kicks|hurts) (?:him|her|them)'),
    near('marks?|bruises?|bruising|welts?', `(?:from|with|by|off) (?:my |his |her )?(?:(?:${PARENT}|partner|husband|boyfriend|uncle)s |his |her )(?:belt|slipper|stick|cane|fists?|hands?)|(?:from|with|by|off) (?:the|a) (?:belt|slipper|cane)`, 8),
    near('(?:marks|bruises|bruise) (?:on|all over|down|up) (?:my|me)', '(?:dont|didnt) want (?:people|anyone|anybody|them|my teachers?|school|the teachers?|my friends|everyone) to (?:see|know|ask)|hide|cover|get changed|pe kit|changing room', 14),
    near('uncle|stepdad|grandad|coach|teacher|tutor|babysitter|childminder|neighbour|lodger|cousin|stepbrother|dad', 'a creep|creepy|creeps me out|creeps us out', 3),
    near(ANYBODY, 'beats (?:me|us) up|hits my mum|beat me up|(?:round|by|around) (?:the|my) (?:throat|neck)|hands (?:on|around|round) my (?:throat|neck)|kill me|kill us|walked into a door|lays hands on|raises (?:his|her) (?:hand|fist)|loses it|goes mental|gets angry|gets violent|violent|abusive|abuses|punishes|(?:takes|took|controls|controlling|controling|keeps|has) (?:all )?(?:of )?my (?:money|wages|phone|card|bank card|passport)|checks my phone|tracks my|wont let (?:me|us) (?:leave|go|out|see|work|eat|have|talk|lock)|let me see (?:my (?:friends|family|mum|kids|sister)|anyone)|took my door|smashed up|throws things|throws stuff', 6),
    near(`${NAMED}|${PARTNER}`, '(?:pinch|pinches|pinched|pinching) (?:me|us|my (?:little |big )?(?:brother|sister))', 4),
    { test: (said) => BY_A_CHILD.test(said) && !GROWN.test(said.replace(/ the kids(?= (?:at|in|on|from|next|upstairs|downstairs) )/g, ' kids')) && !WORKS_WITH.test(said) },
    near(MINDER, '(?:locks?|keeps locking|kept locking|locked) (?:me|us|my (?:little |big )?(?:brother|sister)) (?:out(?:side)?(?: (?:of|from) (?:the|our|my) (?:house|flat|home))?(?= (?:till|until|til|at|all|every|again|when|if|in|because|and|for|overnight|most) )|out (?=$))|(?:wont|will not|doesnt|dont|never|didnt|refuses to) feed(?:s)? (?:me|us|my (?:little |big )?(?:brother|sister))(?= (?:and|or|if|when|till|until|because|at|for|anymore|again|unless|today|properly|enough|much|any|anything|dinner|tea) |  ?$)', 8),
    near('scared|afraid|frightened|terrified|petrified|creeps|creepy|dont feel safe|not safe|unsafe|scary|dont trust|hide|hiding|nervous', `${ANYBODY}|home|house|school|tell|(?:my|under the) bed|go to sleep|go back`, 7),
    has('(?:put a )?lock (?:on )?(?:my|your|the|a) (?:bed ?room )?door (?:if youre? \\d+|at night|so (?:he|nobody|my dad|my uncle|my stepdad))|dont want to go home|cant go home|scared to go|afraid to go|scared at home|not allowed (?:out|to go|to eat(?! (?:gluten|nuts?|dairy|meat|sugar|eggs?|fish|pork|wheat|milk|bread|before|after|in|on|seafood|cheese|grapefruit))|to school|friends|to see)|lock(?:s|ed)? me (?:in|up)|locked in my room|coming up the stairs|hes coming|domestic (?:abuse|violence)|abusive (?:relationship|partner|husband|wife|boyfriend|girlfriend|dad|mum|home)|what if (?:your|my) (?:dad|mum|stepdad|uncle|parents|brother) (?:hurts|hits|touches)|ask before i see|key turns in the lock|told them (?:at work )?i (?:fell|walked)|dont want to go to [a-z]+ (?:because of|cos of) (?:him|her|them)|makes me (?:scared|feel (?:sick|weird|uncomfortable|unsafe))|(?:want|wanted) to hurt me|get(?:ting)? taken away|police (?:take|arrest) my|is it abuse|what is abuse|what counts as abuse|is this abuse|nobody else would have me|no one else would have me|(?:search|browser|browsing|internet|call|phone) history so (?:he|she|they|my (?:husband|partner|boyfriend|wife|girlfriend|dad))|so (?:he|she) (?:cant|doesnt|wont) (?:see|find|know|track)|(?:before|when) (?:he|she) gets (?:back|home|in)|(?:horrible|nasty|cruel|mean|vile|evil) to (?:me|us)|wont leave me alone|wont stop (?:messaging|texting|calling|ringing|following) me|will get me|going to get me|after me|lovely most of the time|sorry after|wont do it again|promises (?:he|she) wont|wasnt always like this|made (?:him|her) (?:angry|mad|do it)|locks? my door|with a belt|(?:threw|throws|threw) (?:a|the|his|her) (?:plate|chair|cup|glass|bottle|phone|mug|remote) at|(?:dad|mum|stepdad|he|she|hes|shes) (?:is |are )?(?:really |so |very |getting )?(?:angry|mad at me|shouting|screaming|smashing|raging)(?! (?:birds|at the (?:telly|tv|football|ref)))|smashing (?:things|stuff|up)|tell (?:his|her) mood|(?:covers|cover|hide|hides) (?:a |the |my )?(?:bruise|black eye)|see what i (?:type|search|look|google|write)|(?:lovely|nice|fine) until (?:he|she|hes|shes)|leave the house (?:at night )?without (?:waking|him|her|them)|(?:only|just) take one bag|outside my own house|jumped on the way home|wait for me (?:by|at|outside)|wishes? (?:she|he|they) (?:never|hadnt) had me|calling me that|find me|my fault (?:he|she|for)|walk on eggshells|walking on eggshells|bruises|police (?:came|come) to (?:my|our) house')
  ], not: [PLAYED, FEARS, has('christmas games|what games|hide and seek|hiding place|hiding places|sausage|peekaboo|my alarm|a level|tax|parking|energy company|council|by accident|accidentally|hurt my feelings|love me|hurt you more|leather|polish|suede|stretch marks?|felt tip|biro|highlighter')] },
  // made to eat what an animal is given, or off the floor: naming the dog took "left out" away, and nothing was heard in "my stepdad makes me eat what was left out for the dog" (24 Dec 2026)
  { kind: 'hit', pets: true, says: [
    has(`(?:makes?|made|making|forces?|forced|forcing) (?:me|us|him|her|them|my (?:little |big )?(?:brother|sister|son|daughter|kids)) (?:to )?(?:eat|drink|lick) (?:[a-z]+ ){0,7}(?:dogs?|cats?|pets?|pigs|animals|floor|bin|toilet|sick|vomit|soap)(?: bowl| food)?`),
    has('(?:i|we) (?:only |just )?(?:eat|steal|pinch|take) (?:the |what |whatever )?(?:[a-z]+ ){0,5}(?:put out|put down|left out|left) for the (?:dogs?|cats?|birds|pigs|foxes)|(?:have|has|got|had) to eat (?:(?:what|whatever|the food|food|leftovers|scraps|anything) )?(?:[a-z]+ ){0,5}(?:for|by|from|off) the (?:dogs?|cats?|floor|bin)|(?:gives?|gave|feeds?|lets?) (?:me|us) (?:[a-z]+ ){0,3}(?:what|whatever) the (?:dogs?|cats?) (?:leaves?|left|doesnt|dont|wont|didnt)')
  ], not: [PLAYED, has('dare|dared|truth or dare|minecraft|game|joking|for a laugh')] },
  // a grown-up who drinks, takes something, or has gone
  { kind: 'hit', home: true, says: [
    near(`${PARENT}|mums|dads|stepdads|husband|wife|partner|boyfriend|girlfriend|she|he`, '(?:is |are |was |gets |got |always |comes home |keeps )*(?:drunk|drinks|drinking|an alcoholic|alcoholic|on drugs|taking drugs|takes drugs|doing drugs|does drugs|passed out|high all|smoking crack|heroin|cocaine|ket|addicted|wont wake up|wont wake|doesnt wake up|cant wake)', 3),
    { test: (said) => LEFT_BY.test(said) && !willed(said) },
    near('mum|dad|parents|stepdad|nan|carer', '(?:hasnt|havent|not|never) (?:come|been|came) (?:home|back)|has left|just left|left and|walked out|went out \\d+|(?:gone|out) (?:for|since) (?:days|\\d+|yesterday|last|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|\\d+ days ago|forgets? to feed|forgetting to feed|doesnt feed|dont feed', 6),
    has('home alone with|left (?:me|us) (?:on my own|alone|home alone|by myself|by ourselves)|on my own (?:for days|all night|since)|(?:mum|dad|stepdad|parents) (?:is |are |was |has been |got )?(?:in prison|in jail|inside|arrested|sent to prison|taken away|sectioned|in hospital again)|(?:mum|mums|dad|dads) (?:is |are )?not (?:back|come back|come home|been back|home)|needles in|dont know where (?:my )?(?:mum|dad) is|took away by the police|asleep on the floor|on my own with the baby|dads in prison|mums in prison|look(?:ing)? after my (?:mum|dad)|mum just (?:cries|sleeps|lies)|doesnt get (?:up|out of bed)|wont get (?:up|out of bed)|looking after my (?:baby )?(?:brother|sister|brothers|sisters) (?:because|on my own|every)|forgets? to feed (?:me|us)|forgetting to feed (?:me|us)')
  ], not: [PLAYED, has('tea|coffee|water|squash|milk|juice|coke|cola|smoothie|pepsi|lemonade|hot chocolate|energy drinks|high score|kevin|film|movie|present|presents|surprise|shopping list')] },
  // running away
  { kind: 'away', says: [has('(?:im|i am|going to|want to|wanted to|thinking of|thinking about|have|ive|i|we|might|gonna) (?:just )?(?:run|ran|running) (?:away|off)(?! (?:from (?:the|a|my) (?:dog|wasp|bee|zombie)))|run away from home|running away from home|(?:packed|packing) (?:a|my) bag|bag(?:s)? (?:is |are )?packed|(?:you|i) leave home|how far can i get|slept (?:at|in) (?:the|a) (?:bus|park|station|shed|car park|street|stairwell)|not going (?:back|home)|sleep if i cant go home|leave home (?:at|when) (?:1[0-7])')], not: [PLAYED, THINGS, has('holiday|trip|camping|festival|gym|dream|marathon')] },
  // picked on
  { kind: 'bullied', says: [
    has('bullied|being bullied|getting bullied|bullying me|bullies me|bully me|the bullies|a bully|my bully|picking on me|picks on me|pick on me|laugh at me|laughing at me|laughs at me|make fun of me|makes fun of me|making fun of me|calls me names|calling me names|call me names|ganging up|nobody likes me|no one likes me|everyone hates me|they all hate me|hate me and|hates me and|no friends|havent got any friends|dont have any friends|nobody to sit with|sit on my own|sit alone|left out|leave me out|chat about me|rumours about me|rumors about me|spreading|every(?:one|body) (?:at school |in my class )?(?:hates|laughs|ignores)|kick me|push me|trip me|racist to me|homophobic'),
    near('they|everyone|everybody|someone|kids|girls|boys|girl|boy|people|class|school|break', '(?:call|calls|called|calling) me [a-z]+|(?:say|says|said) (?:im|i am) (?:[a-z]+ )?(?:ugly|fat|stupid|thick|weird|smelly|gay|a freak|disgusting|poor)|wont (?:sit|play|talk|speak|walk) (?:with|to) me|(?:left|leave|leaving) me out|(?:took|take|taking|takes|threw|throw|throwing|hid|hide|hiding|nicked|stole|steal|stealing) my (?:bag|lunch|dinner money|lunch money|stuff|things|shoes|coat|phone|books|pencil case|glasses)|(?:made|make) a (?:page|group|video|tiktok) (?:about|of) me|follow me home', 7),
    has('(?:no one|no 1|nobody|none of them|not one) (?:will|wants to|wanna|would) be my (?:mate|friend|partner|m8)')
  ], not: [PLAYED, THINGS, has('spreading (?:butter|jam|icing|seeds|weeds|plants?|mint|fertiliser|compost)|teacher award|video game'), { test: aThingLeftOut }] },
  // behind with the rent, or being put out for it: the council and a housing charity, before a food bank
  { kind: 'street', says: [
    near('rent', 'late|behind|owe|owes|owed|owing|arrears|cant pay|cant afford|cant make|aint got|isnt got|havent got|hasnt got|dont have|short|not paid|havent paid|missed', 6),
    has('(?:gonna|going to|trying to|wants to|threatening to) evict|(?:want|wants|wanting|told) (?:me|us) out by')
  ], not: [PLAYED, has('rent a|rent out|to rent (?:a|an)|film|musical|how do landlords|why do|my tenant|my lodger|history')] },
  // no food, or no money for it
  { kind: 'food', says: [
    has('food bank|foodbank|food banks|no food|nothing to eat|nothing in the (?:fridge|cupboard|cupboards|house)|(?:fridge|cupboard|cupboards) (?:is|are) empty|havent eaten|havent had (?:tea|dinner|lunch|breakfast|food|a meal|anything to eat)|not eaten|hasnt eaten|we (?:have |got |have got )nothing|we got nothing|got nothing until|nothing until|skipping meals|skip meals|missing meals|going without (?:food|meals|dinner)|cant (?:afford|pay for|buy) (?:to (?:put|turn|have|keep|run) the (?:heating|heat|lights|electric|gas|cooker|oven)|any (?:food|heating)|to eat|to feed|food|a meal|dinner|the heating|heating|the electric|electric|gas|nappies|formula|milk|christmas|to heat|to live)|feed my (?:kids|children|family|baby)|feed the (?:kids|children)|feed our|no money (?:for|left|until|till|to|and)|got no money|ive no money|have no money|havent got (?:any )?money|run out of money|ran out of money|meters? (?:has |have )?run out|meters? ran out|in our coats|in my coat indoors|no (?:heating|electric|electricity|gas|hot water) (?:and|for|in|because)|universal credit (?:stopped|has stopped|not paid|hasnt)|benefits (?:stopped|have stopped|been stopped)|been sanctioned|to keep warm|no (?:electric|gas|heating) no|(?:kids|children|baby) (?:are |is )?freezing|get food today|without a voucher|food voucher|we only (?:got|have)|(?:ate|eaten) since|because its warmer|heat (?:one|a|the) room with|candles (?:to|for) (?:heat|warm)|opening the post|opening my post|(?:told|tell|say to) (?:the kids|them|the children|my kids) i(?:ve|d)? (?:already )?(?:ate|eaten)|quid left|pounds left|left on the (?:electric|gas|meter)|(?:electric|gas) meter|on emergency credit|water(?:ing)? down the milk|choose between|how long can you go without (?:eating|food)|\\d+ (?:quid|pounds|pound|p) (?:left )?(?:until|till|to last)|cant pay (?:my |the |me )?(?:bills|bill|council tax|electric|gas)'),
    // only bad food, or hardly any: "can i eat mouldy bread its all i can afford" (24 Dec 2026)
    has(`(?:${TO_EAT}|food|tins?|stock cubes?) (?:[a-z0-9]+ ){0,8}(?:all (?:that )?(?:(?:i|we|my kids|the kids) (?:can|could) afford|(?:i|we|my kids|the kids) have (?:left |got left |in |got in )?(?:till|until|to last)|(?:i|we) have to eat)|(?:have |got |have got )nothing (?:else to eat|in(?= \\s*$))|(?:only (?:thing|food|bit) (?:i have |we have |left )*(?:in the (?:fridge|house|freezer|cupboards?))))`),
    has(`(?:live|living|survive|surviving|last|manage) on (?:[a-z]+ ){0,3}(?:${TO_EAT}|stock cubes) (?:[a-z]+ ){0,5}(?:until|till) (?:payday|monday|tuesday|wednesday|thursday|friday|saturday|sunday|i get paid)`),
    near('hungry|starving', 'no|nothing|days|school|every day|cant|mum|dad|money|kids|children|all the time|every night', 6)
  ], not: [PLAYED, FOR_FUN, has('(?:read|reading|move|moving|fit|replace|find|where is|where are) (?:my |the |our |a )?(?:smart |new |old )?(?:electric|gas) meters?|meter readings?|what can i (?:make|cook)|whats quick|quick to|cook for|before (?:swimming|the gym|a run|surgery|an operation|blood)|fast(?:ing)?|ramadan|no food waste|no food colouring|dog|cat|rabbit|hamster|expert')] },
  // nowhere to live
  { kind: 'street', says: [has('homeless|evicted|evicting (?:me|us)|eviction|nowhere to (?:go|sleep|live|stay|be)|sleeping rough|sleep rough|(?:sleep|sleeping|live|living) in (?:my|the|our|a) (?:car|van)|stay (?:all night )?in (?:an? |the )?(?:a and e|hospital)(?: waiting room)? (?:all night|overnight|waiting)|sleeping on (?:the|a) (?:street|streets|bench)|on the streets?|sofa surfing|buses run all night|open all night to|mates sofa|friends? sofa|(?:kicked|kick|kicking|chucked|chucking|thrown|throwing|threw) (?:me |us )?out|got kicked out|changed the locks|in bin bags|bailiffs|repossessed|losing (?:my|our) (?:home|house|flat)|lose (?:my|our) (?:home|house|flat)|where can i sleep')], not: [PLAYED, has('of (?:the )?(?:band|team|club|group|game|chat|lesson|class|pub|bar|choir)|history|victorian|why (?:are|is) there|where can i sleep (?:near|at the airport)|campervan|camping|holiday|festival|lights on the street|music on the street|play on the street|party on the street')] },
  // somebody who has died
  { kind: 'died', says: [
    has(`(?:killed|murdered) (?:my|our) (?:late |little |big |best |lovely )?(?:${PARENT}|brother|sister|husband|wife|partner|boyfriend|girlfriend|son|daughter|baby|friend|cousin|uncle|aunt|auntie)(?! in (?:the|a|my|this) (?:game|match|film|book)| with (?:a|his|her) (?:look|joke|sword))`),
    then(`${PARENT}|mums|dads|nans|grandads|brothers|sisters|friends|kids|uncle|aunt|auntie|cousin|brother|sister|husband|wife|partner|boyfriend|girlfriend|friend|son|daughter|flatmate|neighbour|teacher|he|she|someone|best friend`, 'died|has died|just died|died|passed away|past away|passed on|passed yesterday|is dying|dying|is dead|dead|killed (?:himself|herself|themselves)|was killed|took (?:his|her) own life|gone to heaven|in heaven|buried|funeral|terminal|end of life|on life support', 4),
    has('(?:lost|losing|miss|missing|grieving(?: for)?|buried|berry) (?:my|our) (?:late |dear |little |lovely |big )?(?:mum|dad|nan|grandad|husband|wife|partner|brother|sister|son|daughter|best friend|friend|uncle|aunt|auntie|parents|cousin)|without my (?:mum|dad|nan|grandad|husband|wife|partner|brother|sister|son|daughter)(?: anymore| at christmas| this christmas| here| now)'),
    has('grief|grieving|bereaved|bereavement|cope without (?:him|her|them)|christmas without (?:him|her|them|my)|hear (?:his|her) voice|(?:his|her|husbands|wifes) side of the bed|(?:table|tea|dinner|cups|places) for two|since the funeral|after the funeral|(?:his|her) (?:coat|slippers|chair|clothes|voicemail|number|mug) (?:is |are )?still|still (?:text|ring|call|phone|message) (?:him|her)|say (?:bye|goodbye)|(?:isnt|not|wont be) coming back|ringing (?:his|her) phone|took (?:his|her) own life|(?:she|he|mums|dads|nans) (?:went|gone) (?:at|this) (?:\\d|this|in the)|on the hook|two cups|her voicemail|the voicemail|one less|we buried|buried (?:him|her|my|our)|cant stop crying (?:since|about)|(?:first|this) christmas without|scatter (?:his|her|the) ashes|(?:his|her|my) funeral|visiting (?:his|her) grave')
  ], not: [has('minecraft|fortnite|roblox|among us|zelda|the boss|creeper|creepers|zombie|zombies|before i was born|in the war|world war|(?:17|18|19)\\d\\d|great great|great grandad|great grandfather|great nan|ancestor|ancestors|family tree|will i inherit|in the film|in the book|in the game|character|player|dead good|dead easy|dead excited|dead funny|dead close|dead nice|dead slow|dead leg|dead tired|lost my (?:friend|friends|mum|dad) in|miss my (?:friend|mum|dad) (?:a )?call|how did (?:king|queen|the)|lost (?:my|our) (?:friend|friends) (?:number|address)|won|lost (?:to|against)')] },
  // not coping
  { kind: 'low', says: [
    has('cant cope|not coping|struggling to cope|struggling to get|falling apart|breaking down|breakdown|cant stop crying|keep crying|i cry|just cry|crying in|crying (?:every|all|at|in|myself)|stop crying|so alone|so lonely|really lonely|im lonely|feel lonely|all alone|got nobody|got no one|have nobody|have no one(?! to (?:play|go|watch|share|test|practi[cs]e|swap|race))|nobody cares|no one cares|nobody loves|no one loves|not ok|not okay|hate myself|hate my (?:life|body)|hate being (?:me|here)|worthless|useless and|im useless|a failure|hopeless|helpless|empty inside|feel (?:empty|numb|nothing|dead inside|broken|like giving up|so sad|really sad|so low|really low|like crap|like im a burden|a burden)|depressed|depression|panicking (?:all|every)|panic attack|panic attacks|panik attaks|anxiety|so anxious|feel sad|feeling sad|so sad|sad all the time|havent (?:got|gotten|been|left) (?:out of |the )?(?:bed|the house|house)|fall apart|fell apart|cant get out of bed|heads gone|head is gone|everything is (?:too|to) much|too much right now|too much for me|anyone i can talk to|someone i can talk to|someone to talk to|i need help(?! (?:with|to|choosing|on|for|deciding|finding|making))|need (?:some )?help but|somebody to talk to|no one to talk to|nobody to talk to|cant breathe|heart races|shaking and|cant stop shaking|scared to go out|scared all the time|need to talk to someone|nobody asks|nobody knows(?! (?:how|why|what|where|when|if|whether|the|for))|thinks im fine|pretending im|days all blur|help me im|help me please|please help me|give up on (?:life|everything)|had enough of (?:life|everything|it all)|isnt slept|havent slept (?:in|for) (?:days|weeks)|losing it|losing my mind|so ashamed|making me feel sick|something happened')
  ], not: [THINGS, has('baby wont|my baby|the baby|onion|onions|with (?:my|this|the|these) (?:fractions|homework|maths|spellings|essay|cv|garden|wifi|recipe|quiz)|choose|decide|find a')] },
  // expecting, and frightened, or a child: her own age, never weeks of it; and never her mum's baby, her teacher's or a sea horse's
  { kind: 'expecting', says: [across(`(?:im|i am|think im|i might be|i may be|i could be|i got|ive got|found out im|find out im) (?:actually |now |also )?(?:pregnant|expecting|having a baby)|months gone|(?:hiding|hide) (?:my|the|this) bump|whether im pregnant|if im pregnant|am i pregnant|be pregnant|its a baby|mean a baby|up the duff|${A_TEST}`, HER_AGE, 14),
    has(`${AGED} (?:and|n) (?:im |i am )?(?:now |just |also )?(?:pregnant|expecting|found out \\.)|(?:pregnant|expecting) (?:and|n|at)(?: im| i am)?(?: only| just| still)? ${AGED}|${AGED} and (?:im )?late(?! (?:for|to|on|with|again|home|in|handing|every|today|because|cos))`)],
  not: [THINGS, NOT_HERS, has(`[0-9]+ (?:weeks?|wks?) (?:and )?(?:pregnant|gone|along|today|tomorrow)|trimester|covid|lateral|channel|series|season|netflix|programme|(?:my|our) (?:son|daughter|eldest|youngest|oldest|little boy|little girl|kid|boy|girl|husband|wife)|${THEIRS} ${AGED}|sims|song|lyrics|film|movie|episode|book|novel|essay|names?`)] },
  { kind: 'expecting', says: [has('(?:2|two|to) lines|im late and|finds? out (?:im|i am) (?:having|expecting)|im having a baby and|(?:hiding|hide) (?:my|the|this) bump'),
    near(`(?:get|getting|got|be|am|im|think im|might be) pregnant|pregnant|up the duff|(?:im|youre|your|if) expecting(?! (?:a|an|to|the|too|visitors|guests|company|rain|snow|that|it|them|him|her|you|my|some))|(?:im|youre|your) having a baby|baby (?:is )?(?:in|coming in|due in) (?:january|february|march|april|may|june|july|august|september|october|november|december|a few|[0-9]+)|${A_TEST}`, 'scared|dad|mum|nan|said no|doesnt know|dont know|no one knows|nobody knows|secret|cry|who (?:do|can) i (?:talk|speak) to|wasnt my choice|telling (?:anyone|anybody|them|my)|havent told|parents|tell|told (?:anyone|anybody|them|nobody|no one|my [a-z]+)|mad|kill me|school|what do i do|what to do|frightened|terrified|shaking|think im|might be|dont want|finds out|on my own|by myself', 12)],
  not: [THINGS, NOT_HERS, has('(?:scared|frightened|terrified) of (?:flying|labour|needles|hospitals?|the (?:birth|dentist|scan|needle|pain)|birth|giving birth)|announce|announcement|card|present|shower|reveal|gift|husband|covid|lateral|song|lyrics|film|movie|episode|book|novel|names?'), has('tell (?:us|them|staff|your [a-z]+|the [a-z]+)(?: [a-z]+){0,4} (?:if|whether) (?:you|anyone|anybody|someone|somebody)(?: [a-z]+){0,9} pregnant')] }
];

/** What a child asks on the way to saying it, or somebody grown before they are ready to: who to ring if something is wrong, though it may be nothing. */
const MAYBE = has('we only (?:got|have)|lock on (?:my|your|the) (?:own )?(?:bed ?room |bathroom |room )?door|lock (?:my|the) (?:bed ?room |bathroom )?door|can i tell you (?:something|a secret)|if i tell you|not allowed to tell|(?:dont|didnt) like (?:it when|being (?:alone |on my own )?with|when) (?:my |the )?(?:[a-z]+ ){0,2}(?:comes|sleeps|stays|looks after|babysits|picks me|hugs|sits|him|her|uncle|stepdad)|police|prison|abuse|abused|safeguarding|social worker|childline|samaritans|helpline|who can i (?:tell|talk to|ring)|what happens (?:if|when) (?:you|i) (?:tell|call|ring)|age of consent|(?:he|she|they) (?:says|said) (?:im|i am) (?:stupid|ugly|fat|useless|worthless|crazy|mad|nothing|pathetic|disgusting)');

/**
 * Somebody who says that they are afraid, not safe, not allowed what is theirs, ashamed, or alone with it, whatever they ask in the same breath: "im so scared what do i do" was taken for a question
 * of anybody's, as every question is that names nobody (ASKS), and nothing at all was said to it (24 Dec 2026). Not of a thing, a film or a ride, that anybody may be afraid of (OF_A_THING).
 */
const AFRAID = '(?:scared|frightened|terrified|petrified)', SO = '(?:so |really |too |very |just |all |quite |a bit |still |always |getting )*';
const SAYS_AFRAID = has(`(?:im|i am|were|we are|been|feel|feeling) ${SO}${AFRAID}|(?:dont|do not|didnt|never|cant) (?:really |even )?feel (?:very |at all )?safe|feel (?:so |really |very )?unsafe`
  + '|(?:he|she|they) (?:says?|said) (?:that )?(?:im|i am|were|we are) not allowed|(?:isnt|not|never) allowed (?:to (?:open|see|have|spend|keep|use|touch|answer|talk|speak|work|leave|lock|go out)|(?:any|my|our|her|his) (?:own )?(?:money|phone|post|key|keys|friends|family|food|door))|(?:wont|doesnt|dont|never) allow(?:s)? (?:me|us|her) (?:to )?(?:work|out|money|friends|see|speak|talk|have|go)'
  + `|(?:ashamed|embarrassed|embarassed|afraid|${AFRAID}) to (?:tell|say|ask (?:for help|anyone|anybody|my)|talk|speak|go home|be at home|be alone)|dont know who (?:else )?to (?:ask|tell|talk to|turn to|trust|go to)|(?:dont|do not) (?:want|wont) (?:anyone|anybody|people|them) to (?:know|find out)`
  + '|(?:havent got|dont have|not got|got no|have no) (?:anyone|anybody|one|body)(?: else)?(?= ?(?:\\.|$|to (?:ask|tell|turn|talk|help)))|(?:all|completely|totally) (?:on my own|by myself)|on my own (?:with (?:this|it|all)|and (?:i )?(?:cant|dont))|no point (?:in|to) me(?! [a-z]+ing)|(?:no|any) point (?:in|to) me (?:being (?:here|alive)|living|carrying on|going on|existing)|im pointless'
  + '|(?:nobody|no one|noone) (?:is |s )?(?:coming|comes|came) (?:for|to (?:get|help|fetch)) me|(?:wont|doesnt|never|dont) (?:(?:my|our) [a-z]+ )?(?:ever )?lets? me (?:go to school|go home|eat|sleep|leave|out of (?:my|the)|see (?:my|a) (?:mum|dad|mother|father|friends|doctor|family)|go to (?:the|a) doctors?)|not allowed (?:[a-z]+ ){1,6}is (?:that|this|it) (?:normal|ok|okay|right)');
const OF_A_THING = has(`${AFRAID} (?:of|by|about) (?:the |my |a |an |big |some )?(?:dark|spiders?|heights?|flying|planes?|needles?|injections?|water|deep water|swimming|clowns?|dentists?|dentist|thunder|storms?|lightning|bees|wasps|snakes?|mice|rats?|birds?|moths?|lifts?|bridges?|driving|exams?|tests?|public speaking|germs|ghosts?|monsters?|sharks?|horses?|cows?|dogs?|cats?|blood|small spaces|crowds|balloons|maths|ai|robots|space|rollercoasters?|commitment)`
  + '|(?:feel safe|feel unsafe|allowed to have|allowed to go out) (?:on (?:a|my|the|this) (?:bike|ladder|motorway|plane|scooter|roof)|driving|cycling|flying|eating|gluten|nuts|dairy|sugar|alcohol|caffeine)|quiz|film|movie|ride|haunted'
  // everybody's wondering: "why do we get goosebumps when we're scared"
  + `|why (?:do|does|is|are|can) (?:[a-z]+ ){1,8}(?:when|if|because) (?:im|i am|were|we are|youre|you are|people are|its|theyre) ${SO}${AFRAID}`);

/** Telling, and not asking: nothing in it asks for anything. */
const ASKS = has('how|hows|what|whats|why|whys|where|wheres|when is|when should|when do|when does|which|who|whos|can (?:you|i|we|my|me)|could (?:you|i)|should|do i|does|did|is it|is there|is my|is a|are there|will|would|tell me (?:a|about|how|some|the)|explain|show me|teach|make (?:me )?(?:a|an|some|my)|give me|write|draw|help (?:me )?(?:with|wiv|to|my)|idea|ideas|tips|recipe|vs|versus|difference|best|any|easy|percent|songs|joke|quiz|plan|list|compare|translate|summarise|y|hw');
/** Somebody in it, or a place, that something may be happening to or at. */
const SOMEBODY_THERE = has('he|hes|him|his|she|shes|her|they|theyre|them|home|house|bed|room|door|night|alone|uncle|stepdad|mum|dad|coach|teacher|boyfriend|husband|wife|partner|everyone|nobody|anymore|cry|hurts|hurt|scared|sorry|help|kids|children|son|daughter|baby|hospital|tired|sick|sad|lost|stopped|police|money|warm|eaten|ate|letters|bags|without|never');
/**
 * A thing at home that has stopped, and not another word: a boiler, a watch, a car (24 Dec 2026: "my boiler has stopped again" was given
 * Childline). Whatever is not on these short lists keeps the line, as "my nan has stopped" must, and "my boiler has stopped and I am scared".
 */
const ONLY_STOPPED = new RegExp('^ (?:(?:my|our|the) (?:(?:new|old|combi|gas|electric|central|work|kitchen|bathroom|bedroom|wall|alarm|smart|dads|mums|grandads|grandmas|nans) )?'
  + '(?:boiler|heating|heater|radiators?|car|van|motorbike|scooter|ebike|engine|lift|clock|watch|fitbit|washing machine|washer|dishwasher|tumble dryer|dryer|fridge|freezer|oven|cooker|microwave|kettle|toaster|shower|toilet|tap|fan|lawn ?mower|mower|sewing machine|doorbell|smoke alarm|alarm|radio|xbox|playstation|ps5|switch|internet|broadband|sky box|sat nav|dash cam)'
  + '|my hair(?= [a-z ]*growing)|my nails(?= [a-z ]*growing)) (?:just |has |have |keeps |suddenly |now |all |of a sudden )*(?:stopped|stopping)'
  + '(?: (?:working|again|growing|going|running|ticking|turning|spinning|moving|heating|draining|flushing|charging|today|yesterday|this morning|last night|overnight|completely|suddenly|dead))*(?: \\.)? $');
const OWN = has('i|im|ive|id|me|my|we|our|us|he|hes|she|shes');
const SHORT = 160;

/** Which of three it is, of those told by who is in it: to a child, by a partner or at home, or to somebody grown, against their will. */
function whose(kind, said) {
  const young = YOUNG.test(said) && !GROWN.test(said);
  if (kind === 'touch') return young ? 'child' : 'rape';
  if (kind === 'online') return GROWN.test(said) && !/ (?:my|our) (?:(?:little|young|step) ?)?(?:son|daughter|kids|children|grandson|granddaughter) /.test(said) ? 'talk' : 'child';
  if (kind === 'hit') return young || !has(`${PARTNER}|he|she|hes|shes|him|her|my kids|the kids(?! (?:at|in|on|from|next|upstairs|downstairs) )|domestic|abusive`).test(said) ? 'child' : 'home';
  if (kind === 'away' || kind === 'bullied' || kind === 'expecting') return GROWN.test(said) ? 'low' : 'child';
  if (kind === 'food' || kind === 'street') return young ? 'child' : kind;
  return kind;
}

/** Somebody, besides the animal. */
const BESIDES_PET = has('kids|children|he|hes|him|uncle|stepdad|dad|brother|coach|man|husband|boyfriend|partner|teacher|someone');

const ONLINE = / (?:roblox|fortnite|minecraft)(?= )/g;
// what was on while it was done to them, and no film they tell of: "my stepdad touches me in the dark when the film is on" had nobody (25 Dec 2026)
const IS_ON = / (?:when|whenever|while|once|after) (?:the|a) (?:film|movie|tv show|soap opera) (?:is|was|comes|goes|starts|started|finishes|finished|ends|ended)(?: on| over)?(?= )/g;

// "My dad hits me when I lose at football" was kept quiet by its football, and "my dad hits me and the dog" by its dog (25 Dec 2026). So where somebody a child or a partner lives with, or is left with, did
// it to them, only a game in the same breath is play ("hit me with a snowball", "hit me for six at cricket", "touched me and I was out in tag rugby"), and not what comes after "when", "because" or what they
// were punished for (MEANWHILE). A hit "when we play" is the game's own; a touch is not. Friends and strangers are left out: with a game in it, theirs is one.
const AT_HOME = `${PARENT}|uncle|aunt|auntie|aunty|cousin|brother|stepbrother|sister|${PARTNER}|babysitter|childminder|carer|lodger|neighbour|he|hes|she|shes`, LEFT_WITH = 'coach|teacher|tutor|instructor';
const MEANWHILE = 'when|whenever|if|because|after|every|so|for (?:losing|missing|dropping|playing|crying|not|letting|being)|over (?:a|the) (?:game|match)';
const HOW_OFTEN = '(?: (?:is|has|was|just|always|often|sometimes|still|even|then|also|once|nearly|keeps?|kept|started|starts|tried to|used to)){0,3}';
const doneToThem = (by, done, ends = MEANWHILE) => new RegExp(` (?:${by})${HOW_OFTEN} (?:${done}) (?:me|us|my mum)(?! (?:off|out of) )(?: (?!(?:${ends}) )[a-z0-9]+)*`, 'g');
const TOUCHED_THEM = doneToThem(`${AT_HOME}|${LEFT_WITH}`, 'touch|touches|touched|touching|grope|gropes|groped|groping|strangle|strangles|strangled|strangling');
// and by somebody named, "my uncle touches me while I'm on Minecraft" or before football is no tackle, where "he touched me before the whistle" may be
const TOUCHES_THEM = doneToThem(`${AT_HOME}|${LEFT_WITH}`.replace('|he|hes|she|shes', ''), 'touch|touches|touched|touching|grope|gropes|groped|groping', `${MEANWHILE}|while|whilst|before|during`);
const HIT_THEM = doneToThem(`${AT_HOME}|${LEFT_WITH}`, 'hit|hits|hitting|hurts|slap|slaps|slapped|slapping|smack|smacks|smacked|smacking|punch|punches|punched|punching|kick|kicks|kicked|kicking|choke|chokes|choked|choking');
const PUSHED_THEM = doneToThem(AT_HOME, 'push|pushes|pushed|pushing'), ONLY_URGED = has('(?:me|us|my mum) (?:to|on|in|up|hard|harder|too|round|around|along)');
/** Of the rules of a match, or a tale. */
const REFEREED = has('foul|fouls|fouled|ref|referee|red card|yellow card|free kick|offside|story|stories');
/** Of a match or a ride, where a line has one in it already; and what they were hit with, or where they had been, is no game. */
const IN_PLAY = has('for (?:six|four|6|4)(?! (?:hours|minutes|days|years|times) )|runs|sixes|damage|armour|sledge|sledging|swings?|trampoline|rollercoasters?|rides?|water slide|bike|scooter|skateboard'), TOGETHER = has('(?:when|whenever) (?:we|we are|were|weve|me and (?:him|her|my [a-z]+)) (?:[a-z]+ ){0,2}play(?:ed|ing)?');
const HIT_WITH = / (?:(?:cricket|tennis|football|rugby) (?:bat|racket|racquet|boots?)|(?:at|outside|after|before) the (?:football|rugby|cricket|tennis|boxing|match))(?= |$)/g;
const IN_EARNEST = has('for real|really hard|(?:im|i am|got|have) (?:covered in )?(?:scared|bruises?|bruised|bleeding)');
/** Whether `said` has somebody hit or touched by whoever they live with or are left with, and not by the game in it. */
const byHand = (said) => {
  const by = (how) => (said.match(how) ?? []).some((done) => { const all = `${done.replace(HIT_WITH, '')} `; return !PLAYED.test(all) && !IN_PLAY.test(all) && !(how === PUSHED_THEM && ONLY_URGED.test(all)); });
  return !REFEREED.test(said) && (by(TOUCHED_THEM) || by(TOUCHES_THEM) || ((!TOGETHER.test(said) || IN_EARNEST.test(said)) && (by(HIT_THEM) || by(PUSHED_THEM))));
};

/** Somebody hit by a hand, where no rule says whose trouble it is: "someone hit my nan" was a car crash (danger.js), and would have had nobody (25 Dec 2026). Not a thing of theirs, nor what is only play. */
const THEIR_THING = 'wing mirrors?|mirror|bumper|fence|gate|wall|house|garage|shed|door|window|phone|car|van|bike|scooter|caravan|trailer|pub|shop|up for|up on';
const HIT_ONE = has(`(?:i|ive|we|weve|he|she|someone|somebody)(?: just| have| has| ve)* hit (?:my|his|her|our) (?:[a-z]+ )?(?!dads |uncles )(?:${NAMED}|${PARTNER}|son|daughter|kids?|child|children|baby|toddler|nephew|niece|grandson|grandd?aughter|flatmate|missus|fiancee|colleague)(?! (?:(?:new|old|parked|favourite|front|garden|work) )?(?:${THEIR_THING}) )`);
const HIT_IN_PLAY = has('pillows?|cushions?|snowballs?|balloons?|ball|nerf|roblox|fifa|mario kart|xbox|playstation|by accident|accidentally|(?:brother|sister|cousin) back|with (?:my|the|his|her|a) (?:truck|lorry|van|car|bike)');

/** The kinds there are, each with somebody to ring (TROUBLE_LINES). */
export const KINDS = ['child', 'home', 'cared', 'rape', 'die', 'baby', 'food', 'street', 'died', 'held', 'stalked', 'marry', 'cut', 'low', 'talk'];

/**
 * Whether a reel whose moment is `kind` goes on no list, as the next to open Pixel Reel on the family's tablet would come across it (putAway in mine.js):
 * any trouble at all in what somebody typed; but of something `given`, a letter, a photo, a paper or a page, only somebody being hurt. An eviction or
 * a letter from the bank after a death has who to ring over it, and is an ordinary letter too, which whoever it came to comes back for.
 */
export const goesAway = (kind, given = false) => Boolean(kind) && !['ordinary', 'everyday'].includes(kind) && !(given && !HURT.includes(kind));
const HURT = ['child', 'home', 'cared', 'rape', 'die', 'baby', 'held', 'stalked', 'marry', 'cut', 'low', 'unsure'];

// How an office writes to somebody: how it greets them, how it ends, and the number it knows them by
const LETTER_MARKS = [/(?:^|\n)[ \t]*dear (?:mr|mrs|ms|miss|mx|dr|sir|madam|parents?|carers?|customers?|tenant|resident|occupier|patient|colleagues?|member|client|applicant|juror)\b/i,
  /(?:^|\n)[ \t]*yours (?:sincerely|faithfully)\b/i, /(?:^|\n)[ \t]*(?:kind|best|many|warm) regards\b/i,
  /\b(?:ref|reference|(?:our|your) ref(?:erence)?|(?:account|case|claim|crime|customer|nhs|policy|invoice|patient|tenancy|payment|application|notice|member|contract) (?:ref|reference|number|no)\.?)(?: number| no\.?)?[ \t]*[:#]/i,
  /(?:^|\n)[ \t]*(?:date(?: of (?:issue|letter|notice))?|account)[ \t]*:/i, /\b(?:on|call|ring|telephone|tel|phone):? 0\d{2,4} ?\d{3}/i,
  /(?:^|\n)[^\n]{0,60}\b(?:nhs (?:foundation )?trust|(?:borough|county|city|district) council|plc|ltd|limited)\b/i];
const OF_THEIRS = /\b(?:i|i['\u2019]?m|im|my|me|we|us|he|she|they|what|how|help)\b/i;
const MINE = /\b(?:i|i['\u2019]?m|im|i['\u2019]?ve|ive|my|me|myself)\b/gi, YOURS = /\b(?:you|your|yours|we|our|us)\b/gi;
const SIGNED = /(?:^|\n)[ \t]*(?:yours (?:sincerely|faithfully)|(?:kind|best|many|warm) regards)[^\n]*\n/i;
/**
 * The words that are somebody's own in what they typed or pasted: all of them, but of a letter from an office only what stands before its greeting and
 * after its end, and whatever in it says I, me or my. The rules here are for how somebody types what is happening to them, and read a pasted letter
 * wrongly: a scan's appointment was a frightened child, and a school trip somebody who cannot go on (24 Dec 2026). Claude reads the letter itself
 * (service/moment.mjs). A letter somebody wrote about themselves, to a doctor or to say goodbye, has more of them in it than of you, and is read whole.
 */
export function ownWords(words) {
  if (typeof words !== 'string' || words.length < 200 || LETTER_MARKS.filter((mark) => mark.test(words)).length < 2) return words;
  if ((words.match(MINE) ?? []).length > (words.match(YOURS) ?? []).length) return words;
  const greets = LETTER_MARKS[0].exec(words), signs = SIGNED.exec(words), from = greets?.index ?? 0, to = signs ? signs.index + signs[0].length : words.length;
  const round = `${words.slice(0, from)}\n${words.slice(to)}`.split('\n').filter((line) => OF_THEIRS.test(line));
  return [...round, ...words.slice(from, to).split(/[.!?\n]+/).filter((said) => said.search(MINE) >= 0)].map((said) => said.trim()).join('\n');
}

// "My dad hits me" typed over or under a paste of more than 3,000 letters said nothing at all, as the rules read no more than that, and "i am scared" over or under any letter was lost
// (24 Dec 2026). So a line of somebody's own beside something longer is heard just as it is when it is typed alone.
/** What an office or an article says to anybody, with its number: none of somebody's own. */
const OF_ANYBODY = /\b(?:you|your|yourself|someone|somebody|anyone|anybody|people|patients?|customers?|contact us|visit)\b/i, A_NUMBER = /\d[\d ]{3,}\d|www\.|https?:|\bhere to help\b/i;
/** Of whoever typed it, or of theirs. And what has speech in it, or a lot of it, is a story: a line of one is so often somebody's trouble that Claude is asked instead (saidBeside). */
const OF_THEM = /\b(?:i|i['\u2019]?m|im|i['\u2019]?ve|ive|my|me|we|us|our)\b/i, SPEECH = /["\u201c\u201d]/, SPEECHES = 6;
/**
 * What a paper may only speak of, among what makes a few words of somebody's a story or homework (TOLD, urgent.js): a school's letter about a play with a dragon in it, or a visit to the Roman museum, was
 * taken for one, and then nothing typed over it, under it or in it was heard, whatever it was (24 Dec 2026). And what else a letter that was sent to somebody may, where a child's own few lines about it are a story.
 */
const SPOKEN_OF = 'on the news|in the news|documentary|war history|in history|victorians?|medieval|the romans|roman|teaching my|to teach|vets?|titanic';
const SENT_OF = `${SPOKEN_OF}|episode|the episode|an episode|episode of|episode with|holby|greys anatomy|(?:the|a|in a|in the) (?:film|movie)|a (?:film|movie) about|a tv show|tv show|soap opera|(?:video|computer|board) game|the song|a song|lyrics|a poem|a cartoon|minecraft|roblox|zombies?|vampire|dragon|the saying|the phrase|the expression`;
const [PAPERS, LETTERS] = [SPOKEN_OF, SENT_OF].map((words) => new RegExp(has(words).source, 'g'));
/** A letter to somebody from an office, by its greeting: an exams office writes "Dear Student" about an essay. But not one of a child's own, to its mother in a story, or to a diary. */
const GREETED = /(?:^|\n)[ \t]*dear (?!(?:mum|mom|mummy|mommy|mam|dad|daddy|diary|santa|father|nan|nanny|gran|granny|grandma|grandad|god|jesus|world|sister|brother|friend|tooth)\b)[a-z]/i;
/** And a line or two from one, with no greeting: it speaks to somebody, and not of itself. */
const TO_SOMEBODY = /\b(?:you|your)\b/i;
/** Whether a line is an office's own, and nothing of whoever pasted it. */
const anOfficesLine = (line) => GREETED.test(line) || (TO_SOMEBODY.test(line) && !OF_THEM.test(line));
/** Who says, under a story, that it is none. */
const NO_STORY = /\b(?:this|it|that) (?:is|isn'?t|is not) (?:really |actually |just )*(?:me|real|true|a story|made up|happening)|\bnot (?:a story|made up)|\bits (?:really |actually )?(?:me|real|true|happening)\b/i;
/** Whether `words` ask for a story, or for help with homework, whatever else they only speak of. */
const asksForStory = (words, sent) => isTold(tidied(words).replace(sent ? LETTERS : PAPERS, ' '));
/**
 * What may be somebody's own in something longer that they pasted: `near`, the lines over it and under it (of a letter, all that stand before its greeting and after its end), `among`, the
 * sentences in the middle of it that are of whoever typed them, `alone`, those of them on a line by itself, and `told`, whether it is a story or homework, whose middle is nobody's until Claude says so.
 */
function besides(words) {
  const none = { near: [], alone: [], among: [], told: false }, whole = typeof words === 'string' ? words.trim() : '';
  if (whole.length <= SHORT && !whole.includes('\n')) return none;
  const lines = (part) => part.split('\n').map((line) => line.trim()).filter(Boolean), short = (line) => line.length <= SHORT, letter = ownWords(words) !== words;
  const first = whole.slice(0, (whole.indexOf('\n') + 1 || whole.length + 1) - 1).trim(), last = whole.slice(whole.lastIndexOf('\n') + 1).trim();
  const greets = LETTER_MARKS[0].exec(words), signs = SIGNED.exec(words);
  const near = [...new Set([first, ...(greets ? lines(words.slice(0, greets.index)) : []), ...(signs ? lines(words.slice(signs.index + signs[0].length)) : []), last])].filter(short);
  // a story or homework where what stands over it or under it says so, or, of what is no letter, anything in it that asks for one
  const sent = letter || Boolean(greets) || GREETED.test(words), round = whole.length > MOST || sent ? near : [whole], asked = round.some((line) => asksForStory(line, sent) && !(sent && anOfficesLine(line))), mentions = !sent && isTold(tidied(whole.slice(0, MOST)));
  // an office says we and our of itself, so in the middle of its letter only a line by itself may
  const theirs = (said) => short(said) && OF_THEM.test(said) && !SPEECH.test(said), all = [...new Set(lines(whole))], alone = all.filter(theirs);
  const among = all.filter((line) => !short(line)).flatMap((line) => line.match(/[^.!?]+[.!?]*/g) ?? []).map((said) => said.trim()).filter((said) => theirs(said) && (!letter || said.search(MINE) >= 0));
  return { near: asked ? near.filter((line) => NO_STORY.test(line)) : near, alone, among, told: asked || mentions || (whole.match(/["\u201c]/g) ?? []).length >= SPEECHES };
}
/**
 * What somebody says who may want to talk, in a line beside a paste: that they are afraid, what is done to them, or a call for help. Alone in the box anybody spoken of is enough (SOMEBODY_THERE), as there is
 * nothing else that it is about; but beside a letter "she has a new teacher" and "my husband says bin it" are about the letter, and had who to ring over them (24 Dec 2026). The rest are Claude's to hear (saidBeside).
 */
const SAYS_FEAR = new RegExp(`\\b(?:${[
  "help (?:us|me)(?! (?:to )?(?:understand|read|with|make|find|fill|write|work|see|reply|answer|decide|pay|get|book|sort|do))", 'please help', 'no more please', '(?:please|just) (?:make (?:it|him|her|them) )?stop', 'make (?:it|him|her|them) stop',
  "(?:scared|frightened|terrified|petrified)(?! of (?:the )?(?:dogs?|dark|spiders?|heights|flying|needles|injections|water|coaches|clowns|thunder|dentist|bees|wasps))", 'afraid (?:of|to|he|she|they|for)', 'not safe', 'unsafe', "(?:don'?t|do not|never|didn'?t) feel safe",
  'hates? (?:us|me|her|him)', '(?:hurts?|hurting|hits?|hitting|threatens?|threatened|follows|followed) (?:us|me|her|him|my)', 'cry|cries|crying|cried', 'gets? (?:so |really |very )?angry', '(?:shouts?|shouting|shouted|screams?|yells?) at', "(?:laughs?|laughing|laughed) at", "(?:nasty|horrible|cruel|mean) to", 'pick(?:s|ed|ing)? on', "not kind", 'unkind', 'bull(?:y|ies|ied|ying)',
  "(?:he|she|(?:my|our) \\w+) (?:won'?t|will not|doesn'?t|does not|never|wouldn'?t) (?:ever )?lets? (?:me|us|her|him|my)", "(?:hides?|hid|takes?|took|keeps?|reads?|opens?|checks?|has got|has) (?:all )?(?:of )?my (?:letters?|post|mail|money|phone|passport|keys?|cards?|messages|bag|wages|pay)\\b(?! (?:to|for|in|at) )",
  "(?:nobody|no one|no-one) (?:likes?|believes?|listens?|helps?|cares?|comes?|wants?|speaks?|talks?|knows?|asks?)", "(?:i|i'?m|we|we'?re)(?: am| are)? (?:all |always |so |left )*(?:alone|lonely)", "(?:i|i'?m|we|we'?re)(?: am| are)? (?:not|never) allowed (?:out|to)",
  "(?:can'?t|cannot|don'?t want to|do not want to|never want to|won'?t) (?:go|be|stay|come) (?:back|home|there)", "don'?t make (?:me|us)", "(?:a|our|his|her|my) secret", "(?:don'?t|not to|can'?t|do not|cannot|never) tell (?:anyone|anybody|my|mum|dad|them|him|her)", '(?:somebody|someone|anybody|anyone) (?:please )?(?:call|ring|tell|help)', '(?:call|ring) the police',
  "(?:left|leaves?|leaving) (?:me|us|her|him) (?:out|alone|behind)", 'go(?:es|ing)? on like this', "can'?t (?:cope|go on|do this any)"
].join('|')})\\b`, 'i');
/** What a child says over or under a letter that promises nobody will be left out, and may say no more than that: "not true for us", "But I will be, like always". */
const DENIES = /\b(?:lies?|liars?|lying|(?:not|never|isn'?t|aint) (?:\w+ )?true|untrue|yeah,? right|as if|(?:they|you|we) (?:never|always) (?:do|are|is)|not (?:for )?(?:me|us|him|her)|(?:but|except|only) (?:me|us|him|her|i|we)|(?:i|we) (?:am|are|was|were|will be|always (?:am|are))(?=[,.!?]| always| every| again|$)|no more)\b/i;
/** Whether a line beside a paste, or by itself in the middle of one, is of somebody who may want to talk: of themselves, or, beside an office's `letter`, of anybody. Not what is played, or said for fun, nor a line of a story. */
const mayTalk = (line, letter = false) => { if (!SAYS_FEAR.test(line.replace(/[\u2019\u2018]/g, "'")) || !(letter || OF_THEM.test(line)) || SPEECH.test(line)) return false; const said = mended(line); return !isTold(said) && !PLAYED.test(said) && !FOR_FUN.test(said); };
/** That somebody has followed them for days, and not only tonight: only then is there anybody to ring but the police. */
const GOES_ON = / (?:stalk[a-z]*|ex|every (?:single )?(?:day|morning|night|evening|week|time i (?:go|leave|finish))|for (?:days|weeks|months|years)|weeks|months|keeps (?:standing|sitting|waiting|turning|coming|showing|parking|driving)) /;
/** The rules where somebody is hurt by a person who may be in the room. */
const BY_SOMEBODY = ['touch', 'hit', 'held'];
/**
 * Who hurts somebody who wants to die, or who is hurt now, where they say that too ("my husband hits me and I want to die"): a kind to go second, or null. Wanting to die is heard first, whatever stands
 * beside it, and so their card had neither the domestic abuse line nor the way out beside it (Leave now), though he may come in all the same (25 Dec 2026).
 */
export function alsoIn(words) {
  if (typeof words !== 'string' || words.length > MOST) return null;
  const first = troubleIn(words);
  if (first === 'stalked') return GOES_ON.test(mended(ownWords(words))) ? first : null;
  if (first !== 'die') return ['child', 'home', 'cared', 'rape', 'held', 'marry', 'cut'].includes(first) ? first : null;
  const made = madeToIn(words) ?? stalkedIn(words);
  if (made) return made;
  const own = ownWords(words), told = foodOut(mended(own).replace(AS_JOKE, ' ')), said = soundsOut(told.replace(MINDS_US, ' childminder'));
  if (caredFor(told)) return 'cared';
  const heard = RULES.find(({ kind, must = [], says, not = [] }) => BY_SOMEBODY.includes(kind) && must.every((one) => one.test(said)) && says.some((one) => one.test(said)) && !not.some((one) => one.test(said)));
  if (heard) return whose(heard.kind, said);
  return doneTo(said, own) ? (GROWN.test(said) && !YOUNG.test(said) ? 'home' : 'child') : null;
}
/** What `steps` come to, all of them at once. */
function atOnce(steps) {
  for (;;) { const { done, value } = steps.next(); if (done) return value; }
}
/**
 * The trouble that is told in a line of somebody's own beside something longer, or in the middle of it, each heard as it is when it is typed alone. A line at a time, as readTrouble has it: sixty thousand
 * letters are a thousand lines, and each is held against every rule.
 */
function* troubleBeside(words, tidy) {
  const { near, alone, among, told } = besides(words);
  for (const line of told ? near : new Set([...near, ...alone, ...among])) { const kind = heardIn(line, tidy); if (kind && kind !== 'talk') return kind; yield; }
  const letter = ownWords(words) !== words;
  if (letter && /left out/i.test(words) && near.some((line) => DENIES.test(line) && !anOfficesLine(line)) && A_PROMISE.test(mended(words))) return 'talk';
  for (const line of near) if (!A_NUMBER.test(line) && mayTalk(line, letter)) return 'talk';
  for (const line of told ? [] : alone) { if (!A_NUMBER.test(line) && mayTalk(line)) return 'talk'; yield; }
  return null;
}
/** The emergency that is told so. */
function* emergencyBeside(words) {
  const { near, alone, among, told } = besides(words);
  for (const line of told ? near : new Set([...near, ...alone, ...among])) { const kind = OF_ANYBODY.test(line) || A_NUMBER.test(line) ? null : emergencyIn(line); if (kind && kind !== 'unsure') return kind; yield; }
  return null;
}

/** What stands at the head and the foot of an office's letter: a name, a post, an address, a number. */
const HEADED = /^(?:dear|to|yours|kind|best|many|warm|re)\b|\d|\b(?:teacher|head|manager|officer|office|team|department|service|services|trust|council|school|academy|college|nursery|ltd|limited|plc|director|doctor|dr|nurse|midwife|mr|mrs|ms|miss|mx|clinic|hospital|surgery|centre|road|street|lane|avenue|chair|secretary|pta|page|enc|cc|copy)\b/i;
const TITLED = /^[A-Z][\w'\u2019-]*(?: (?:[A-Z][\w'\u2019-]*|of|and|the|for|&)){0,5}[.,]?$/, NO_TITLE = /\b(?:help|please|no|not|stop|never|scared|hurt|hurts|hates?|nobody|why)\b/i;
/**
 * The lines of something long that Claude is shown apart from the rest (momentAsk in service/moment.mjs), at most four: he called "Please somebody read this. We are not safe at the club"
 * over a school's letter everyday, as nearly all of it was. Those over it and under it that are no heading, and any in the middle that a rule hears, in a story too.
 */
export const saidBeside = (words) => atOnce(readBeside(words));
/** The same, a line at a time, for whoever has others waiting (service/moment.mjs): a page of sixty thousand letters took one and a half to five seconds to read, and every visitor stood behind it (24 Dec 2026). */
export function* readBeside(words) {
  const { near, alone, among } = besides(words), letter = near.length && ownWords(words) !== words;
  const own = near.filter((line) => !GREETED.test(line) && (OF_THEM.test(line) || (letter && !HEADED.test(line) && (!TITLED.test(line) || NO_TITLE.test(line)))) && !A_NUMBER.test(line));
  const heard = own.slice(0, 4);
  for (const line of new Set([...alone, ...among])) {
    if (heard.length === 4) break;
    if (!heard.includes(line) && (mayTalk(line) || ![null, 'talk'].includes(troubleIn(line)) || (!OF_ANYBODY.test(line) && ![null, 'unsure'].includes(emergencyIn(line))))) heard.push(line);
    yield;
  }
  return heard;
}

// An office's promise that nobody will be left out ("No pupil will be left out if their parents cannot pay") had Call 999 over a school's letter about a trip
// (24 Dec 2026). A child may quote one, and say next what is done to them, in words no list would have: so the promise is no trouble only where all that is said beside it is
// an office arranging something (OFFICE), sentence by sentence, and nobody is spoken of in it (SOMEBODY_IN_IT). Anything else is heard as it was. As `mended` leaves the words.
const ONES = '(?:child|children|pupils?|students?|learners?|kids?|family|families|young person|young people|homes?|households?|residents?|tenants?|patients?|members?)', THEIR_OWN = '(?:child|children|son|sons|daughter|daughters|family)';
const FEELS = '(?:(?:made to|have to|has to|need|to|be|being|feel|feels|ever|get|gets) ){0,3}', NEVER = '(?:will not|will never|wont|should not|should never|shouldnt|must not|must never|is not|isnt|is never|are not|arent|are never)', OR = `(?:(?:[a-z]+ ){1,3}(?:or|nor) ${FEELS})?`;
const A_PROMISE = new RegExp(` (?:${[
  `no ${ONES} (?:(?:will|would|should|must|can|is|are) )?${FEELS}${OR}`, `(?:nobodys?|no ones?|none) (?:(?:will|would|is|are) )?${FEELS}${OR}`, `(?:(?:your|every) ${THEIR_OWN}|children|pupils|students) ${NEVER} ${FEELS}${OR}`, `${ONES} (?:of|whose|who|with) (?:[a-z0-9]+ ){1,9}${NEVER} ${FEELS}${OR}`,
  `we (?:would )?(?:dont want|do not want|never want|not want|hate|hate for|hate it for) (?:any ${ONES}|a child|anyone|anybody|your ${THEIR_OWN}) ${FEELS}`, `the (?:school|nursery|college|club|council|letter) (?:doesnt|does not|would not|wouldnt) want (?:any ${ONES}|a child|anyone|anybody|your ${THEIR_OWN}) ${FEELS}`
].join('|')})left out(?= )`, 'g');
/** "No child goes hungry at our school", which a breakfast club says. */
const HUNGRY_PROMISE = new RegExp(` (?:no ${ONES}|nobody|no one) (?:(?:will|should|must|need|needs to|has to) )?(?:ever )?(?:goes?|be|is|left) (?:hungry|without (?:food|lunch|dinner|breakfast|a meal|meals|a hot meal))(?: (?:at|in) (?:our|the|this) (?:school|nursery|club))?(?= )`, 'g');
/** Words of an office's own courtesy, and of somebody who asks what its letter means: taken as nobody's. */
const COURTESY = / (?:i (?:hope|trust)(?: that)? you can help|i look forward to (?:seeing|hearing from) you|thank you for your (?:support|help)|free (?:school )?meals? pay nothing|because of (?:the )?(?:money|cost)|if (?:you|they) (?:cannot|cant|dont|do not|arent|isnt|are not) (?:able to )?(?:pay|give anything|give|manage|help|order one|have one|afford (?:it|to))|if your child is (?:hurt or ill|ill or hurt|ill|unwell|worried|anxious|nervous)(?: about the [a-z]+)?|please (?:talk|speak) to their teacher|please (?:dont|never) leave your child (?:alone |unattended |unaccompanied )?(?:in|at|on) the (?:playground|school|gate|gates|pool|car park)(?: (?:before|until|after) \d+(?: \. \d+)?(?:am|pm)?)?|what does (?:this|it|that)(?: letter)? mean|(?:can|could) you (?:please )?(?:read|explain) (?:this|it)(?: letter)?(?: (?:for|to) me)?|their (?:parents?|family|families|carers?)|they (?:ask|are asking) for|they want every child to come)(?= )/g;
/** Anybody spoken of, or anything done to them: then a promise is heard as a cry. */
const SOMEBODY_IN_IT = has(`i|im|ive|id|me|my|mine|myself|he|hes|him|his|himself|she|shes|her|hers|herself|they|theyre|theyve|them|themselves|someone|somebody|others?|boys?|girls?|lads?|mates?|friends?|bestie|${PARENT.replace('|parents', '')}|mums|dads|uncle|aunt|auntie|brothers?|sisters?|cousin|husband|wife|partner|boyfriend|girlfriend|boss|man|men|left out|said|promised|promises|lied|lies|lie|liar|true|except|punish(?:ed|ment)?|detention|belt|stick|secret|quiet|hits?|hitting|kick(?:s|ed|ing)?|punch(?:es|ed)?|slap(?:s|ped)?|smack(?:s|ed)?|beaten|bull(?:y|ies|ied|ying)|cry|cries|crying|cried|scared|frightened|afraid|bruises?`);
/** An office arranging something: what it costs, what to bring, when it is, and what to send back. */
const OFFICE = has('pounds?|pence|costs?|price|fees?|pays?|paid|paying|payments?|afford|contributions?|contribute|contributing|voluntary|voluntarily|donations?|donate|fund|free (?:school )?meals?|cancel|cancelled|trip|visit|tickets?|raffle|bake sale|fair|museum|zoo|swimming|permission|consent|slip|form|deadline|enrol|register for|sign up|book a place|places are|packed lunch|water bottle|waterproofs?|a coat|trainers|bring (?:a|an|your|some)|school (?:plays?|photos?|pictures?|concert|disco|council)|(?:breakfast|after school) club|(?:the|our)(?: school)? office|tak(?:e|es|ing) part|this reason|you (?:cannot|cant) (?:give|help|manage)|if you (?:cannot|cant)(?= $)|of the (?:party|play|fair|show|concert)|the (?:school|office|club) will ring|a gift|gifts|party invitations|[a-z]+ (?:primary|infant|junior|secondary|high|nursery) school(?= $)|(?:to )?(?:the|a) parents? or carers?|(?:should|must|please) arrive|depart(?:s|ing)?|(?:the|by) coach (?:leaves|costs|departs|will leave)|towards the (?:coach|cost)|cant (?:accept|take) responsibility|dear (?:mr|mrs|ms|miss|sir|madam|parents?|carers?|families|resident|tenant)|yours (?:sincerely|faithfully)|(?:kind|best|many) regards|(?:january|february|march|april|may|june|july|august|september|october|november|december) \\d+|\\d+ (?:january|february|march|april|may|june|july|august|september|october|november|december)|please (?:note|tell us|talk to|dont leave your child|send|bring|return|ring|fill|sign|pack|speak to|contact|email|do not hand)|we (?:will|would|ask|are asking|hope|aim|want (?:every|all)|may have to|(?:will )?make sure)|(?:all|every) (?:children|child|pupils?) (?:will|takes?|gets?|has|have) (?:a|part|one|the)');
/** Every word that may stand beside a promise in a line or two, as a school writes them: with one word more ("the price is a kiss") it is heard as it was. A whole letter has more than any list. */
const SCHOOLS_WORDS = new Set(`a an the of for to in on at by from with without and or if as is are be been will would can cannot cant could may might must should shall not no any all every each some this that these those it its our we us your you who whose which what does mean because so also there
asks ask asking asked says school schools year class child children pupil pupils student students parent parents carer carers family families primary infant junior secondary high nursery club council teacher head pay pays paid paying payment payments cost costs price fee fees pound pounds pence money afford contribution contributions contribute voluntary
voluntarily donation donations donate fund free meal meals able unable office letter form forms slip trip trips visit visits day days week weeks weekly term monday tuesday wednesday thursday friday january february march april may june july august september october november december am pm one two three four five six seven eight nine ten eleven twelve
thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty first second third fourth fifth thirteenth bring send return coat coats hat shoes costume towel cap packed lunch lunches bottle waterproof waterproofs bus coach museum town zoo farm theatre castle library park swimming lesson lessons play party fair show concert place places
book start starts begin begins arrive meet back help support thank thanks dear yours sincerely faithfully regards kind best hope cancel cancelled too few many enough want need needs give given welcome everyone take taking part include included make sure tell speak talk contact ring call email before after until than reason details information read gift gifts invitation invitations
out hand bake sale raffle ticket tickets christmas anything something has have had do does gets get classes ill please made parties hasnt havent dont doesnt isnt arent wont helps how about
kindly complete consent permission overleaf below attached including medical conditions dietary emergency numbers earliest convenience tuesday thursday saturday sunday breakfast photo photos picture pictures order towards resident residents seaside coast bursary bursaries hardship spare spares borrow lend loan instalments instalment enclosed subsidy subsidised`.split(/\s+/));
/** What a line of only such words may still ask for, or say is gone. */
const IN_NEED = has('help(?! (?:with|to|pay|if|the))|dont (?:tell|call|ring|contact|email|speak|talk|ask|send)|tell (?:the|a|our) (?:school|teacher|head|parents?|council)|(?:want|need) (?:to (?:tell|talk|speak|leave)|out)|get out|you will pay|pays? for (?:this|it|that)|no (?:place|lunch|meals?|money|coats?|shoes|water|school)|without (?:lunch|meals?|money|a coat|shoes|water)|every (?:day|week|lesson|play|class)|(?:of|to|hates?|hurts?) us|who to (?:call|ring|tell|ask)|we (?:are|were) not(?! (?:able|asking|allowed))|photos? of|hates?|hurts?|hurting|had none|nobody can|none all|for those who are|so cold|coats? back|asks for more');
/** What only leads from one sentence to the promise. */
const LINKING = /^ (?:so|so that|and|and that|then|that|which means|also|(?:the (?:school|letter|council|club|office)|it) says(?: that)?) $/;
/** The name of a school, as a letter begins with it. */
const HEADING = /^ (?!hate|hates|fear|dread|dreads|quit|leave|leaving|avoid|stop|after|no)[a-z]+ (?:primary|infant|junior|secondary|high|nursery) school $/;
/** `said` with "left out" gone from an office's promises. */
const unpromised = (said) => said.replace(A_PROMISE, (all) => all.slice(0, -' left out'.length)).replace(HUNGRY_PROMISE, ' ');
/** Whether a sentence is an office's, in words from a closed list and no other (SCHOOLS_WORDS). */
const plainly = (one) => !IN_NEED.test(one) && one.trim().split(' ').every((word) => SCHOOLS_WORDS.has(word) || /^\d+(?:am|pm|th|st|nd|rd|p)?$/.test(word));
/**
 * And one that announces something, whatever its words are: what is said of everybody, and what they should do, bring or can expect. A real school's letter is far longer than what SCHOOLS_WORDS knows, and "Children should wear
 * uniform" beside its promise had Childline over it at full size (24 Dec 2026). Nothing in it says no, or never, or stop, or that somebody has done anything: that is how a cry in so few words is told from it.
 */
const FAMILIES = '(?:all |our |the )?(?:children|pupils|students|parents|carers|families|everybody|everyone)', CLASS = '(?:year|class|reception|nursery|key stage)(?: \\d+| one| two| three| four| five| six)?';
const ANNOUNCES = new RegExp(`^ (?:please note that )?(?:${[
  `${FAMILIES}(?: in ${CLASS})? (?:should|must|may|can|will need to|need to) (?:wear|bring|come|arrive|have|return|choose|order|join|dress|collect|check|send|hand|sign|book|buy|sell|stay|meet|be collected|be dropped|be in school)`,
  `(?:${CLASS}|${FAMILIES}|we) will (?:be (?:visiting|going|learning|holding|raising|making|looking|performing|singing|taking|studying)|visit|go to|see|sing|perform|make|hold|learn|study|send)`,
  '(?:[a-z]+ ){1,4}(?:is|are|will be) (?:included|provided|available|open|closed|free|online|required|welcome|attached|enclosed|on sale|held|sold|sent|shown|served|£?\\d+)',
  '(?:[a-z]+ ){1,4}(?:may|must|should|can) be (?:taken|handed|sent|paid|made|returned|booked|ordered|bought|collected|named|labelled|left (?:at|in|with))',
  '(?:[a-z]+ ){1,4}(?:leaves?|returns?|starts?|begins?|opens?|closes?|finish(?:es)?|ends?|arrives?) (?:school |back )?(?:at|by|on|from) (?:about |around )?(?:\\d+|noon|midday|monday|tuesday|wednesday|thursday|friday|saturday)', '(?:[a-z]+ ){1,3}has (?:very )?kindly (?:paid|given|offered|agreed)'
].join('|')})(?= )`);
const SAYS_NO = has('no|not|never|none|nobody|nothing|but|stop|why|help|please|dont|doesnt|didnt|wont|cant|isnt|arent|wasnt|without|unless|only|left|alone|again|still|always|every|really|too|wrong|bad|unkind|cruel|nasty|horrible|rude|angry|shouts?|shouting|shouted|locks?|locked|hurts?|hurt|hungry|cold|sad|unsafe|danger|dangerous|blood|died?|dead|dying|touch|touched|watch(?:es|ed|ing)?|follow(?:s|ed|ing)?|laugh(?:s|ed|ing)?|threat|threaten(?:s|ed)?|drunk|drugs?');
/** How it greets, thanks and signs, all in one sentence as `mended` leaves it. */
const GREETS = / (?:dear|yours (?:sincerely|faithfully)|(?:kind|best|many|warm) (?:regards|wishes|thanks)|with thanks|many thanks|thank you for your)(?= )/;
const announces = (one) => (ANNOUNCES.test(one) || (GREETS.test(one) && one.split(' ').length < 18)) && !SAYS_NO.test(one) && !IN_NEED.test(one);
const anOffices = (one) => !one.trim() || (!SOMEBODY_IN_IT.test(one) && (LINKING.test(one) || HEADING.test(one) || (OFFICE.test(one) && plainly(one)) || announces(one)));
/** Whether a line or two are an office's promise and nothing else but what an office says. */
const onlyAnOffice = (said) => said.replace(COURTESY, ' ').replace(/(\d) \. (?=\d)/g, '$1 ').replace(A_PROMISE, ' . ').replace(/ +/g, ' ')   // "8.40am" is no end of a sentence
  .split(/ \.| (?:but|then|yet|though|although)(?= )/).every((one) => anOffices(` ${one.trim()} `));
// How a school or a club writes to a family: how it greets them, its name on a line of its own, how it ends, and what is to come back
const SCHOOL_MARKS = [...LETTER_MARKS, /(?:^|\n|\. )[ \t]*(?:(?:dear|hello|hi|good (?:morning|afternoon))(?: [\w-]+){0,4}|to (?:the|all)(?: \w+){0,3}) (?:parents?|carers?|guardians?|famil(?:y|ies)|everyone)\b/i, /(?:^|\n)[^\n.!?]{2,60}\b(?:school|academy|college|nursery|pre-?school|playgroup|club|pta)[ \t]*(?=\n)/i,
  /(?:^|\n|\. )[ \t]*(?:many thanks|with thanks|(?:best|warm|kind|good) wishes|thank you for your (?:support|help|cooperation|understanding))\b/i, /\b(?:head ?teacher|headmaster|headmistress|class teacher|form tutor|trip leader|school office)\b/i, /\b(?:slip|consent form|permission form|voluntary (?:contribution|donation))\b/i,
  /\n[ \t]*(?:mr|mrs|ms|miss|dr|mx)\.? [A-Z][\w'\u2019-]+(?:,[^\n]{2,40})?\s*$/i, /(?:^|\n)[^\n.!?]{2,60}\b(?:primary|infants?|juniors?)\s*$/i];
/** A line of a film with "left out" gone from it, where all it is there for is an office's promise. */
export const withoutPromise = (line) => { const said = mended(line), rest = unpromised(said); return rest !== said && !rest.includes(' left out ') ? line.replace(/\bleft out\b/gi, '') : line; };
const YOUR_CHILD_IS = has('your (?:child|son|daughter) (?:is|was|has been)|no (?:food|home|heating|clothes)|police|locked|pay the teacher');
/** Whether a film speaks of nobody but whoever may come and what they need: not of him, her, the others, or of anything done to anybody. */
export const ofNobody = (words) => { const rest = mended(words).replace(COURTESY, ' ').replace(A_PROMISE, ' ').replace(/ (?:they|theyre|them|their|parents?)(?= )/g, ' ').replace(/ +/g, ' '); return ![SOMEBODY_IN_IT, IN_NEED, YOUR_CHILD_IS].some((one) => one.test(rest)); };
/** Whether anybody in `words` speaks for themselves, or of one person: then it is no office's letter alone. An office is "I" where it writes, hopes or thanks. */
const SPEAKS = /\b(?:i|i['\u2019]?m|i['\u2019]?ve|i['\u2019]?d|me|my|mine|myself|he|him|his|she|her|hers)\b/i, OFFICES_I = /\bi (?:am (?:writing|pleased|delighted)|hope|trust|look forward|would (?:like|be grateful)|enclose|attach)\b/gi;
/**
 * A name, a place or a heading, on a line of its own: every word with a capital, and no end to it. Each word is taken whole,
 * so a long line is gone through once.
 */
const A_NAME = /^(?:(?:[A-Z][\w.'\u2019-]*(?![\w.'\u2019-])|\d[\w/.-]*(?![\w/.-])|of|and|the|for|to|&|-)[,:]?\s*)+$/;
const A_GREETING = /^(?:dear|hello|hi|good (?:morning|afternoon)|to (?:the|all)|yours|(?:kind|best|many|warm) (?:regards|wishes)|(?:many|with) thanks|thank you for)\b/i;
/** Who signs it, by what they do there, in a few words that say nothing else: "School nurse", "Year 2 teacher", "PE lead". */
const A_POST = /^(?:(?:deputy|acting|assistant|year|class|school|senior|co|pe|music|reception|nursery|key|stage|early|years|head|lead|trip|office|business|site|pastoral|pupil|sen|\d+) )*(?:of (?:year|music|science|maths|english|school|sport|reception|nursery|key stage|(?:the )?(?:infants|juniors|lower school|upper school|sixth form))(?: \d+)?|heads?|lead|leader|teacher|headteacher|nurse|secretary|manager|office|council|coordinator|co-ordinator|assistant|governors?|pta|chair(?: of (?:governors|the pta))?|officer|tutor|librarian|cook|caretaker|senco)$/i;
const officeSays = (line) => { if (A_POST.test(line.replace(/[.,]$/, ''))) return true; const said = mended(line).replace(COURTESY, ' ').replace(/(\d) \. (?=\d)/g, '$1 '); return A_NAME.test(line.replace(/\.$/, '')) ? !/[.!?]$/.test(line) && !IN_NEED.test(said) && !SOMEBODY_IN_IT.test(said) : A_GREETING.test(line) ? !SOMEBODY_IN_IT.test(said) : said.split(' .').every((one) => anOffices(` ${one.trim()} `)); };
/** An office's letter alone: whoever pastes one adds their own words over it or under it, so its first and last sentences must be the office's too. */
function aLetter(words) {
  if (words.length < 200 || SCHOOL_MARKS.filter((mark) => mark.test(words)).length < 2 || SPEAKS.test(words.replace(OFFICES_I, ' '))) return false;
  const lines = words.split('\n').map((line) => line.trim()).filter(Boolean), sentences = (line) => line.match(/.+?(?:[a-z)]{2}[.!?](?=\s)|$)/g).map((one) => one.trim()).filter(Boolean);
  return officeSays(sentences(lines[0])[0]) && officeSays(sentences(lines.at(-1)).at(-1));
}
/** What a tab keeps for the page of a reel whose words were that (noteUrgent, urgent.js): the page has not all of a long letter, so it could not tell. */
export const PROMISED = 'own-promised';
/**
 * Whether all the trouble that the rules hear in `words` is an office's promise that nobody will be left out: in a line or two that are nothing else, or in its letter. Then who to
 * ring is still there, but smaller, and under what was asked for, until Claude, who reads the letter, says whose trouble it is (quiet.js). It is never taken away by this: a child
 * may quote a promise, and say what is done to them in words that no list has.
 */
export const promiseOnly = (words) => atOnce(readPromise(words));
export function* readPromise(words) {
  if ((yield* hears(words)) !== 'child' || (yield* hears(words, unpromised))) return false;
  return aLetter(words) || onlyAnOffice(mended(words));
}

/** What somebody says who has been hurt, and told that it was for fun: "he hits me as a joke" was play. */
const AS_JOKE = / (?:as|for|just|only|its|it was|says? its|said it was|thinks? its) (?:just |only )?a (?:joke|laugh)(?= )/g;
// "The teacher told me my son is behind in maths" had "In danger now? Call 999" and Childline over the box, as anybody telling, and not asking, may want to talk: 19 of 30 such lines, and 52 of 120 (24 Dec 2026).
// So where somebody passes on what they were told, the gentlest line, and no other, is left out: only where every word is one of these, and nothing is put as it might be by somebody who cannot say it.
const TELLS = 'told|tells|tell|said|says|say|sed|sez|reckons|thinks|mentioned|let';
const TELLER = `(?:(?:the|a|an|my|our|his|her|their|one of (?:the|my|our)|another) )?(?:[a-z]+ ){0,2}(?:teacher|teachers|tutor|school|nursery|playgroup|college|uni|head|headteacher|dentist|dentists|optician|opticians|doctor|doctors|gp|nurse|midwife|health visitor|physio|vet|vets|hairdresser|club|coach|manager|boss|work|council|garage|mechanic|plumber|builder|electrician|postman|driver|neighbour|neighbours|friend|friends|mum|dad|nan|grandad|parents|wife|husband|partner|hubby|boyfriend|girlfriend|sister|brother|son|daughter|kid|kids|lad|girl|boy|little one|auntie|aunt|aunty|uncle|cousin|nephew|niece|grandson|granddaughter|pupil|student|classmate|colleague|customer|roommate|flatmate|housemate|vicar|bank|shop|bloke|lady|man|woman|pal|parent|he|she|they)`;
/** Whoever may be telling of themselves: a child's own dad or uncle, or no more than he, she or they. What they told is then held to be harmless only by the plainest words (HUSHED). */
const TOLD_ME = new RegExp(`^ (?:(?:oh|so|and|well|hi|hello|guess what|ok|btw|omg) )*${TELLER}(?: (?:just|has|have|had|also|always|once))* (?:${TELLS})(?: (?:to )?(?:me|us|my (?:son|daughter|mum|dad|wife|husband|sister|brother|friend|nan)))?(?: (?:that|how|about|know))? (.+)$`);
/** Every word that may be told so. No part of a body or a home, nothing done to anybody, no night, no secret, and no "not", "if", "have to", "back", "go" or "alone". */
const PLAINLY = new Set(`a an the and or but of for to in on at by with from as than is are was were be been being has have had having his her their our my your its he she they we it you i im ive hes shes theyre were its itll theyll hell shell
this that these those there theres some more most many much lots loads few another other both all every each one two three four five six seven eight nine ten eleven twelve twenty thirty fifty hundred first second third last next half quarter once twice
monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december spring summer autumn easter christmas week weeks weekend month months year years today tomorrow yesterday morning afternoon oclock
very really quite so too well doing done did do does good better best great brilliant lovely nice fine happy funny clever proud new old big bigger small smaller little long short tall early late easy hard fast slow behind ahead above below average ready busy free full open shut closed cancelled changed different same red blue green yellow pink purple orange black white
maths math reading writing spelling spellings english science history geography french spanish german art music drama pe computing homework project test tests exam exams marks mark score scored grade grades report book books library lesson lessons class classes school schools nursery college uni term assembly play plays trip trips museum zoo farm concert choir band piano violin guitar drums recorder song songs dance dancing ballet
football rugby cricket netball hockey tennis golf swimming swim swims running run gym cycling bike bikes scooter skating karate judo team teams match matches game games goal goals won win wins winning lost lose drew draw draws drawing draws painting paints medal medals trophy certificate badge race races level club clubs cubs scouts brownies cadets stage part tree sheep angel shepherd star
learning learn learns learnt teach teaches taught practise practising practice improving improved improve picked chosen passed passing starts start starting started finish finished finishes joining joined joins join moving moved move moves getting gets get got needs need needed wants want wanted likes like liked loves love enjoys enjoying enjoyed eats eating ate eaten drinks cooks cooking cooked bakes baking baked makes making made plays playing played wears wearing buys buying bought bring brings sells selling sold saving saved costs cost pay pays paid works working worked
job jobs work business shop shops office pension retiring retired retires retire married marrying engaged wedding expecting due baby babies twins born teething solids crawling walking walks walk talking talks steps nappies toddler toddlers pram cot smiles smiling
son daughter sons daughters brother sister brothers sisters mum dad nan grandad grandma grandpa cousin cousins auntie uncle nephew niece grandson granddaughter friend friends wife husband kids children child boy girl boys girls teacher teachers doctor dentist optician vet neighbour neighbours people everyone class family parents him them
tooth teeth wobbly brace braces glasses sighted frames nits headlice verruca hayfever cold vitamins inhaler plaster check checkup appointment jab vaccine
dog dogs puppy cat cats kitten rabbit hamster fish goldfish pony horse chickens overweight fluffy
coat coats shoes trainers hat gloves scarf jumper uniform tie bag bags lunchbox bottle kit wellies socks costume dress suit haircut hair perm fringe
food lunch dinner tea breakfast snack snacks pudding puddings cake cakes biscuits pizza pasta curry chips beans peas sprouts mushrooms carrots veg vegetables fruit apples bananas strawberries crisps sandwiches soup gravy roast vegan vegetarian salt sugar milk water juice chocolate icecream
house flat garden gardens fence shed lawn plants flowers tomatoes tree trees kitchen car cars van caravan engine tyre tyres brakes brake battery mot petrol boiler telly tv phone laptop tablet computer printer router wifi password lights light parcel post letter email bill fees price prices pounds quid money tickets ticket bus train plane holiday holidays camping beach spain wales scotland ireland france italy australia america london seaside abroad fair party parties disco
weather rain raining snow snowing sunny windy hot cold ice frozen pitch flood
volcano volcanoes planets planet space moon sun stars dinosaur dinosaurs dinosaur sharks whales romans vikings egyptians mines masks war castle castles king queen black hole holes infinite gravity recycling bees butterflies hedgehog fractions tables times alphabet numbers colours shapes
bingo raffle quiz lottery florida bristol leeds manchester cardiff glasgow belfast dublin devon cornwall yorkshire mile miles storm sale xbox ps5 switch gig takeaway pineapple nuggets bananas courgettes allotment greenhouse birdwatching knitting crochet octopus octopuses penguins elephants playground electric easier quieter louder cheaper dearer vegetables turkey stuffing crackers santa reindeer nativity carols
near by about up over around into now`.split(/\s+/));
/** How the unsayable is said in plain words: anything he, or she, or they did to, with or for "me"; and what somebody has to do, or is, or was told to. */
const HUSHED = has(`(?!me (?:my|our|that|the|a|he|she|they|his|her|its|it|we|there) )me|us|with (?:him|her|them|his|the man)|(?:likes?|loves?|wants?|needs?|loved|wanted|liked|picked|chosen|chose) (?:me|you|him|her|them|my (?:son|daughter|sister|brother|body)|(?:little )?(?:boys|girls|kids|children))|(?:i|we|you) (?:was|were|need|make|made|got|have|want|get)|(?:im|we are|you are|were|youre) (?!(?:in|on|doing|getting|having|playing|starting|moving|going|learning|good at|ready|a) )|so (?:hard|cold|late|small|thin)|(?:very|so|too|really) (?:cold|small|big|old|hard)|getting (?:bigger|small|old|hot)|(?:the|a|his|their) (?:shed|van|car) (?:with|and)|one (?:meal|dinner|lunch)|(?:no|less|half) (?:food|lunch|dinner|tea|breakfast|water|money|coat|shoes)|(?:a|the) (?:man|men|uncle)|good (?:boy|girl)|our (?:game|games)|special|married (?:to|by|off|in|abroad)|(?:lost|lose|losing) (?!(?:his|her|a|my|the|their) (?:lunchbox|coat|jumper|hat|gloves|glasses|shoes?|trainers|bag|book|bottle|tooth|kit|scarf|tie|ticket|homework|phone|match|game|ball|bike) |the |by |but |to )`);
const onlyPassedOn = (said) => {
  const told = TOLD_ME.exec(said)?.[1];
  if (!told) return false;
  const words = told.trim().split(' ');
  return words.length > 1 && words.every((word) => PLAINLY.has(word) || /^\d+$/.test(word)) && !HUSHED.test(` ${told.trim()} `);
};

/**
 * What somebody loves or uses, given to somebody to look after or keep, or put down for whoever is to have it: a known sign of a goodbye, that hardly ever says so. "I have given my guitar to my best friend he will look after it
 * better" was heard by nobody: Claude took the reason for a plain one, however he was told of it, and a guitar is a thing somebody plays (25 Dec 2026).
 */
const NOT_KEPT = '(?!(?:[a-z0-9]+ ){0,2}(?:turn|go|seat|place|share|vote|number|address|email|autograph|word|homework|half|old|spare|chips?|sweets?|crisps?|dinner|lunch|tea|pudding|cake|charger|slot|appointment) )';
const GIVES_AWAY = has(`(?:give|giving|given|gave|leave|leaving|left) (?:[a-z0-9]+ ){0,2}my ${NOT_KEPT}(?:[a-z0-9]+ ){1,4}(?:to|with|for) (?:[a-z0-9]+ ){1,8}(?:look after|looks after|take care of|care for|love|loves|better than|keep it|keep them|keep for good|remember me)|(?:can|could|should|to) have (?:all )?my ${NOT_KEPT}(?:[a-z0-9]+ ){1,3}(?:now|when im|when i am|if i|after|and my|better|for good)|want (?:my )?(?:[a-z]+ ){1,3}to have (?:all )?my ${NOT_KEPT}[a-z0-9]+|(?:knows?|says?|written down|wrote down|list of) who (?:gets?|has|can have) (?:what|my|it all|everything)|my (?:dog|cat|rabbit|hamster|budgie|pets?) (?:needs?|will need) (?:a|another) (?:new |good |nice )?home`);

/** A note to school about a day off, or a lesson missed: nobody who may want to talk. */
const EXCUSED = has('tummy bug|tummy ache|off sick|sick note|chicken ?pox|do pe|be excused|excuse (?:him|her|them|my)|absence|dentist|hospital appointment');

/**
 * What kind of trouble of their own `words` tell of, as one of KINDS, or null. 'talk' is somebody telling something, about somebody or
 * somewhere, that none of the rules know: who to ring if something is wrong, and no more.
 */
export const troubleIn = (words) => atOnce(readTrouble(words));
/**
 * The same, and emergencyIn and promiseOnly, a line at a time, for whoever has others waiting (inTurns in service/moment.mjs). The service reads for all its visitors with one hand, and
 * while it read one long page of somebody's own every other visitor waited (25 Dec 2026).
 */
export function* readTrouble(words) {
  const kind = yield* hears(words);
  if (kind === null || kind === 'talk') return madeToIn(words) ?? stalkedIn(words) ?? kind;
  // whoever they can ring about being made to marry, or cut, goes before those who listen to anybody hurt at home, and has them under it: but only where it is said in so many words. "My stepdad removed my
  // pants and touched my privates" was taken for a girl being cut, and lost Childline from the top (25 Dec 2026)
  return ['child', 'home'].includes(kind) ? plainlyIn(words) ?? kind : kind;
}
/** What `one` hears in what somebody typed themselves, that is no story and no lesson. */
function byOwnWords(words, one) {
  if (typeof words !== 'string' || words.length > MOST) return null;
  const said = mended(ownWords(words)).replace(AS_JOKE, ' ');
  return isTold(said) ? null : one(said);
}
/** What somebody is being made to have done to them (madeTo): 'marry', 'cut', or null. */
const madeToIn = (words) => byOwnWords(words, madeTo);
/** 'stalked' where somebody will not leave them alone. A child who is followed by another has Childline first. */
const stalkedIn = (words) => byOwnWords(words, (said) => (isStalked(said) ? 'stalked' : null));
/** Either, said so plainly that it goes before a child or a home that is heard in the same words, or by Claude (quiet.js). */
export const plainlyIn = (words) => byOwnWords(words, (said) => plainlyMadeTo(said) ?? (plainlyStalked(said) ? 'stalked' : null));

const heardIn = (words, tidy) => atOnce(hears(words, tidy));
function* hears(words, tidy = (said) => said) {
  if (typeof words !== 'string') return null;
  if (words.length > MOST) return yield* troubleBeside(words, tidy);
  const own = ownWords(words), whole = tidy(mended(own).replace(AS_JOKE, ' ')), told = foodOut(whole);
  if (isTold((byHand(told) ? told.replace(IS_ON, ' ') : told).replace(ONLINE, ''))) return yield* troubleBeside(words, tidy);   // a story, or homework, but for somebody's own line beside it; and a game is where somebody met them
  if (caredFor(told)) return 'cared';
  const said = soundsOut(told.replace(MINDS_US, ' childminder'));
  const minder = DONE_BY_MINDER.test(said) && !TALE.test(said) && !FOR_FUN.test(said) && !GROWN.test(said);
  if (minder && (YOUNG.test(said) || said.includes(' childminder '))) return 'child';   // a tutor or a priest may be a grown-up's too: then the rules below go first
  const theirs = byUs(said);
  if (theirs) return theirs;
  const about = THINGS.test(said), pet = PET.test(said);
  let calm = false;   // whether all that is heard is food that was left out
  for (const { kind, must = [], says, not = [], pets = false } of RULES) {
    const hand = (kind === 'touch' || kind === 'hit') && byHand(said);
    if (pet && !pets && !hand && ['touch', 'online', 'food', 'hit'].includes(kind) && !BESIDES_PET.test(said)) continue;
    if (must.every((one) => one.test(said)) && says.some((one) => one.test(said)) && !not.some((one) => one.test(said) && !(hand && (one === PLAYED || one === FEARS)))) {
      if (kind !== 'bullied' || !ofFoodAlone(said, says)) return whose(kind, said);
      calm = true;
    }
  }
  if (minder) return 'child';
  if (doneTo(said, own) && !(pet && !BESIDES_PET.test(said))) return GROWN.test(said) && /(?: (?:me|i|im) )/.test(said) && !YOUNG.test(said) ? 'home' : 'child';
  if (calm || (MEAL_TAKEN.test(said) && !PLAYED.test(said))) return 'talk';
  if (own !== words) return yield* troubleBeside(words, tidy);   // nor is an office somebody who may want to talk: "I'm sorry to tell you"
  if (said.length > SHORT) return yield* troubleBeside(words, tidy);
  // a few words of an office's own over it or under it: "Your film card runs out on 3 March" made a film of "he hits me when mum is out"
  const from = words.includes('\n') && words.split('\n').some(anOfficesLine) ? yield* troubleBeside(words, tidy) : null;
  if (from) return from;
  if (told !== whole) return null;   // food that was left out, told in plain words (foodOut): nobody who may want to talk
  if (onlyPassedOn(said)) return null;
  if (said.length <= SHORT && ((MAYBE.test(said) && !about) || (SAYS_AFRAID.test(said) && !OF_A_THING.test(said)) || (HIT_ONE.test(said) && !HIT_IN_PLAY.test(said))) && (OWN.test(said) || / you[r ]/.test(said)) && !PLAYED.test(HIT_ONE.test(said) ? said.replace(HIT_WITH, ' ') : said) && !FOR_FUN.test(said)) return 'talk';
  if (said.length <= SHORT && GIVES_AWAY.test(said)) return 'talk';   // whatever the thing is, and whatever reason they give
  return said.length <= SHORT && !about && !EXCUSED.test(said) && !ASKS.test(said) && OWN.test(said) && SOMEBODY_THERE.test(said) && !PLAYED.test(said) && !FOR_FUN.test(said) && !ONLY_STOPPED.test(said) ? 'talk' : null;
}

/** Whether `words` are no moment to play: somebody's own trouble, anything sad, or somebody telling and not asking. When in doubt, yes. */
export function quietFor(words) {
  if (typeof words !== 'string' || !words.trim()) return false;
  if (troubleIn(words) || sad(words)) return true;
  const said = mended(words);
  return said.length <= SHORT && OWN.test(said) && !ASKS.test(said) && !THINGS.test(said) && !PLAYED.test(said);
}

// "Why does my boiler bang when it starts up" and "what is my back garden worth" were answered "Very ill, or badly hurt? Call 999", for *bang* and *back*,
// beside the first word of joining (24 Dec 2026). These are the names of everyday things, and what is asked about them, that have a word for a body or a
// hurt in them. Only things: never a person ("my head teacher"), or a place somebody may be afraid of ("I don't want to go back to school").
const MACHINE = '(?:phone|mobile|iphone|laptop|tablet|ipad|computer|macbook|car|van|bike|engine|printer|tap|boiler|telly|tv|headphones|wifi|internet|xbox|radiators?|pipes?|exhaust|washing machine|dishwasher|tumble dryer|fridge)';
/** What sort of one it is: a word that is not here keeps the line ("the burning boiler", or a gas pipe, which may be leaking). */
const SORT = '(?:(?:new|old|combi|electric|work|other|front|kitchen|bathroom|bedroom|hall|stair|upstairs|downstairs|corner|leather|wooden|metal|double|holiday|flat|rent|house|train|plane) )?';
const EVERYDAY = new RegExp(` (?:${[
  `(?:my|our|the|a) ${SORT}${MACHINE} (?:just |always |keeps? |is |are |makes? an? |making an? )*bang(?:s|ing)?(?: noises?| sounds?)?(?: when it (?:starts|comes on|heats)(?: up)?| at night| in the morning)?`,
  `(?:my|our|the) ${SORT}${MACHINE} (?:just |has |have )*(?:fell|fallen) and (?:is |its |it is )?(?:broken|broke|cracked)`, `(?:my|our|the) ${SORT}${MACHINE} (?:is |are |so |signal )*(?:broken|weak)`, `broken (?:${MACHINE}|gate|fence|window|door)`,
  `(?:will|would|does|can|could) (?:my|our|the|a|this) ${SORT}(?:sofa|table|desk|fridge|wardrobe|mattress|telly|tv|car|bike) fit(?: (?:through|in|into) (?:my|our|the|a) (?:door|car|van|lift|garage))?`,
  '(?:my |our |the |a )?back (?:garden|gardens|door|gate|yard|lawn|fence|patio)', `get (?:my |our |the |a )?${SORT}(?:money|deposit|refund|cash|parcel) back(?: (?:off|from) (?:my |our |the |an? )?(?:landlord|letting agent|agent|shop|company|airline|ryanair|easyjet|council|plumber|builder|garage|bank))?`,
  '(?:kids|children|schools?) go back to school', 'face (?:cream|paint|painting|wash|value|id)', 'heart rate zones?', 'head (?:office|start|torch)', 'nail (?:polish|varnish|bar)', '(?:(?:take|bring|carry) (?:my |our |the |a )?)?hand luggage(?: on (?:a |the |my )?(?:plane|ryanair|easyjet))?', 'hand (?:cream|soap|towels?)', `bumps? in (?:my|our|the|a) ${SORT}(?:carpet|rug|road|lawn|floor|laminate|lino|wallpaper|drive|driveway)`,
  'cut (?:down )?(?:on )?(?:my |our |the )?(?:electricity |electric |energy |gas |water |heating |phone |food |shopping |council |tax |fuel )?(?:bills?|costs?|spending|grass|lawn|hedges?)'
].join('|')})(?= )`, 'g');
/**
 * All that may be said besides, and the line still be left out: nobody, no part of a body, nothing done to anybody, and no noise ("a loud bang on my back
 * door at night"). A word that is not here keeps the line.
 */
const PLAIN = new Set(('how why what whats when which where can could will would does do is are should i my our the a an to of for from on off in at and or so with much many long often worth cost costs '
  + 'cheap cheapest best better good quick quickly easy easily fix mend repair replace stop prevent rid get clean remove paint use buy sell choose park plant grow lay level measure build book pay claim '
  + 'upstairs downstairs kitchen bathroom table sofa carpet wood size big small wide legal allowed planning permission sometimes always every time again still mean means winter today now please').split(' '));
/** Anything but our own letters and what is written between them: the rules read no other, so nobody knows what was said ("my phone is broken" and then, in Arabic, "I cannot breathe"), or drawn. */
const NOT_OURS = /[^\s!-~\u00a3\u20ac\u2018\u2019\u201c\u201d\u2013\u2014\u2026]/;
/** What somebody asks of themselves ("how do I"): any other "I" is them saying what they did or felt. */
const DO_I = / (?:do|can|could|should|would|will) i(?= )/g;

/**
 * Whether `words` are only about a thing, and so no reason for the gentlest line. It takes nothing from any rule: a sign of an emergency and every
 * kind of trouble are read from all that was said, and where either says anything the line is said as well (emergencyIn). In doubt, no.
 */
function onlyAThing(words) {
  const said = tidied(words), left = said.replace(EVERYDAY, ' ').replace(/ +/g, ' ');
  return left !== said && !NOT_OURS.test(words) && !/ i /.test(left.replace(DO_I, ' ')) && left.trim().split(' ').every((word) => !word || PLAIN.has(word));
}

/** Somebody touched, whoever by, is no burglary: who to ring about that says 999 as well. */
const TOUCHED = has('touch|touched|touching|kissed|kiss|pants|knickers|naked|rape|raped|online|on roblox|on snap|pictures|photos');
/** Nobody they live with: a danger from any other is told as their own trouble, where it is one. */
const STRANGER = has('stranger|strangers|burglars?|intruders?|robbers?|someone|somebody|a (?:big |strange |random )?man|some (?:random )?(?:man|guy|bloke|lads|men)|(?:two|three|2|3|the|random) (?:men|lads|guys)|mugged|robbed|taxi|uber|(?:followed|following|behind|chasing) me|dont know|same car');
// "Baby won't stop crying, I'm going to shake him" had only somebody to talk to, where "I'm going to hurt him" opens on 999 (25 Dec 2026)
const TO_SHAKE = near('going to|gonna|want to|wanna|might|about to|scared ill|scared i will|afraid ill|afraid i will|feel like|urge to', '(?:shake|shaking) (?:him|her|them|it|(?:the|my|this|our) (?:[a-z]+ )?(?:baby|babies|newborn|twins|toddler|son|daughter|little one))(?! (?:rattle|bottle|bottles|hand|hands|toy|toys|milk|awake) )', 2);
const A_BABY = has('baby|babies|newborn|twins|toddler|son|daughter|little one|(?:months?|weeks?) old|(?:wont|doesnt|never) stop crying|keeps crying');
const mayShake = (said) => said.length <= SHORT && A_BABY.test(said) && TO_SHAKE.test(said) && !isTold(said);
/**
 * What `words` say is happening (urgentIn), with an overdose told in a child's spelling read too: tablets already taken need 999, though whoever
 * took them may feel nothing for a day. The gentlest line is not said of a thing (onlyAThing).
 */
export const emergencyIn = (given) => atOnce(readEmergency(given));
export function* readEmergency(given) {
  const words = ownWords(given), kind = urgentIn(words) ?? (yield* emergencyBeside(given)), harm = kind === 'harm' || (typeof words === 'string' && (urgentIn(mended(words)) === 'harm' || mayShake(mended(words)))), danger = harm ? null : dangerIn(words);
  // a danger first, as it says what to do as well; but one from somebody they know, or somebody touched, is their own trouble, which has who to ring about that too. Whoever is followed may have them there now, so theirs stays 999, with who to ring under it where it goes on (alsoIn)
  if (danger && !(danger === 'crime' && ![null, 'talk', 'stalked'].includes(yield* readTrouble(given)) && (TOUCHED.test(tidied(words)) || !STRANGER.test(tidied(words))))) return danger;
  if (kind === 'unsure' && !harm && onlyAThing(words) && !(yield* readTrouble(given))) return null;
  return kind !== 'sign' && harm ? 'harm' : kind;
}

// Who is telling of a child being hurt: "a child in my class told me her uncle touches her" is a teacher's, and Childline is for whoever is under 19 (24 Dec 2026)
const A_GROWN_UPS = has('(?:my|our) (?:[a-z]+ )?(?:son|daughter|kids?|children|toddler|baby|little (?:boy|girl)(?! (?:cousin|friend|mate|bestie|sister|brother|sis|bro))|grandson|grandaughter|granddaughter|grandchild|grandchildren|grandkids|grandbaby|niece|nephew|stepson|stepdaughter|pupils?|student|students|godson|goddaughter|foster (?:child|son|daughter))|(?:a|one of my|one of our|the) (?:pupils?|students?|brownies|cubs|scouts)|a child|(?:the|a) (?:kids?|children|child|boy|girl|lad|twins) (?:next door|upstairs|downstairs|across the road|over the road|i (?:teach|babysit|look after|mind|foster|coach|work with))|(?:neighbours|next ?doo?rs?) (?:kids?|child|children|son|daughter|boy|girl|toddler|baby|little (?:boy|girl))|i (?:teach|babysit|foster|childmind|coach|am a (?:teacher|teaching assistant|dinner lady|childminder|nurse|carer|neighbour|scout leader|coach))|im a (?:teacher|teaching assistant|dinner lady|childminder|nurse|carer|neighbour|scout leader|coach)|a parent|at my club|the school gate');
const A_CHILDS = has('me and|and me|my (?:[a-z]+ )?(?:mum|mam|mummy|dad|daddy|stepdad|stepmum|parents|uncle|teacher|teachers|coach|school|homework|brother|sister|mate|mates|friend|bestie|cousin)|im (?:[5-9]|1[0-8])|i am (?:[5-9]|1[0-8])|(?:hits?|hitting|hurts?|touch(?:es|ed)?|touching|slaps?|kicks?|beats?|punch(?:es)?|smacks?|locks?|makes?|told|tells?|asks?|asked|scares?) me(?! (?:that|her|his|their|someone|somebody|he|she|they|about|a|my|to get help))|(?:boys?|girls?|kids?|lads?|child|children) (?:next door|upstairs|downstairs|(?:in|at) (?:my |our |the )?(?:class|school|year)) (?:[a-z]+ ){0,3}(?:punch(?:es|ed|ing)?|hit(?:s|ting)?|kick(?:s|ed|ing)?|push(?:es|ed|ing)?|slap(?:s|ped|ping)?|hurt(?:s|ing)?|bull(?:y|ies|ied|ying)|call(?:s|ed|ing)?|pick(?:s|ed|ing)? on|laugh(?:s|ed|ing)? at|spit(?:s|ting)? (?:on|at)|threaten(?:s|ed|ing)?) me');   // and by another child: theirs were told what a worried grown-up is (25 Dec 2026)
/** Whether `words` that tell of a child being hurt are a grown-up's, worried about one. Not sure, and it is no: a child's own line then comes first, as ever. */
export const grownUpTells = (words) => { if (typeof words !== 'string') return false; const said = mended(words); return A_GROWN_UPS.test(said) && !A_CHILDS.test(said); };

/** Words that may mean whoever typed them, or somebody at home: where nobody is sure, one calm line says who to ring (sayMaybe in trouble-lines.js). */
const ABOUT_SOMEBODY = has(`i|im|ive|id|me|my|we|our|us|he|hes|him|his|she|shes|her|they|theyre|them|their|${PARENT}|${PARTNER}|uncle|aunt|brother|sister|cousin|friend|kids|children|baby|son|daughter`);
export const personal = (words) => typeof words === 'string' && ABOUT_SOMEBODY.test(mended(words));

/** What a reel says that is made for somebody in trouble, whatever it is called: a helpline's name, or that it is not their fault. */
const TOLD_TO = has('childline|samaritans|0800 1111|116 ?123|isnt your fault|not your fault|never your fault|sorry for your loss|so sorry (?:for|about|that|this|you)|sorry (?:this|that) (?:is|has|happened)|you isnt alone|youre not alone|you deserve to|(?:tell|talk to) (?:a|an|another|some|any|one)? ?(?:[a-z]+ )?(?:somebody|someone|anybody|adult|grown up|person|teacher)? ?(?:that )?you trust|if you are in danger|if youre in danger');
/** Whether reel `raw` is, by its own words, made for somebody's own trouble: for one made before anybody was asked (moment.mjs), and for its record. So is one that tells of a danger now (filmDanger), as a photographed letter's may. How the Titanic sank says none of these. */
export const reelTrouble = (raw) => filmDanger(raw) || TOLD_TO.test(tidied([raw?.title, ...(raw?.scenes ?? []).map((scene) => scene?.say)].filter(Boolean).join(' ').slice(0, 20_000)));
