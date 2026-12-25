// Somebody who is being made to marry, or who may be cut (female genital mutilation), told by plain rules as trouble.js is, and read by it. "im being forced into a marriage" had nobody to ring over it
// (25 Dec 2026). What is done to them is theirs or somebody's they know, never the subject itself: "what is forced marriage" is homework. Every line is as mended() leaves it: small letters, no marks.
// It is the floor and no more: of 120 lines nobody here had read it heard 17, as most only hint, and Claude names the rest (ASK_MOMENT, service/moment.mjs).
import { has, near } from './urgent.js';

const PARENT = '(?:step ?)?(?:family|parents|parent|mum|mums|mam|dad|dads|mother|father|uncle|uncles|aunt|aunts|auntie|aunty|aunties|brother|brothers|grandparents|grandad|grandma|grandmother|granny|gran|nan|relatives|in ?laws|elders|community|imam)';
const KIN = `(?:${PARENT}|they|theyre|theyve|theyll|he|hes|she|shes)`;
const FRIEND = '(?:sister|brother|cousin|friend|mate|daughter|son|niece|neice|nephew|student|pupil|neighbour|girlfriend|boyfriend|child|girl)';
/** Whoever it is done to: whoever typed it, or somebody they know. */
const HER = `(?:me|her|him|them|us|child|(?:my|our) (?:[a-z]+ )?${FRIEND}|(?:a|your) (?:[a-z]+ )?(?:girl|boy|student|pupil|friend|kid|daughter|son|child)(?: in [a-z]+ [a-z]+)?|someone|somebody|you)`;
const WED = '(?:marry|marrying|marries|married|marriage|marriages|marrige|marrage|wed|wedding|weding|weddings|nikah|nikkah|nika|engaged|engagement|a husband|my husband|a wife|a bride)';
const MADE = '(?:forced|pressured|pressurised|pushed|bullied|tricked|made|blackmailed|threatened|guilted|talked)';
const AWAY = '(?:pakistan|bangladesh|india|somalia|sudan|egypt|gambia|kenya|ethiopia|eritrea|nigeria|mali|guinea|sierra leone|senegal|turkey|iraq|iran|kurdistan|afghanistan|yemen|sri lanka|abroad|overseas|back home|my country|holiday|there)';
const TOO_YOUNG = '(?:im|i am|only|and im|shes|she is|hes|he is|still) (?:only |just )?(?:[89]|1[0-7]|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)';

const MARRY = [
  // made to: by them, by nobody named, or asked about as a thing that can be done to somebody
  near(KIN, `(?:make|makes|making|made|force|forces|forcing|forced|pressure|pressures|pressuring|pressured|pushing|bullying|want|wants|wanted|tell|tells|telling|told|ordered|blackmailing|expect|expects|begging|threatening) ${HER} (?:(?:[a-z]+ ){0,3}(?:to |into |in to ))?(?:get |be |getting |go and |go through with (?:the |a |this )?|have |having )?(?:a |an |the |this |that )?${WED}`, 5),
  has(`(?:force|forced|forcing|make|making|made) ${HER} (?:[a-z]+ ){0,3}${WED}|${MADE} (?:[a-z]+ ){0,2}(?:into |in to |to )(?:[a-z]+ ){0,3}${WED}|${WED} (?:that )?(?:i |she |he |they |we )?(?:was |were |am |is |im |shes |been |being |got )+${MADE}(?: into| to)?`),
  near('forced (?:marriage|marrige|marrage|to marry|into marriage)|make you marry|made to marry', 'help|helpline|who can i|who do i|phone|number|escape|get out|get away|happening|happen to me|my|me', 8),
  has(`(?:being|been|getting|got|get|be|was|were) (?:married|wed) off|(?:marry|marries|marrying|married|sell|selling|sold) ${HER} off|${WED}(?: [a-z]+){0,6} (?:against|without) (?:my|her|his|their) (?:will|consent|wishes)|(?:against|without) (?:my|her|his) (?:will|consent)(?: [a-z]+){0,6} ${WED}`),
  // to somebody they do not know, or never agreed to
  has(`(?:marry|marrying|married to|engaged to|wed) (?:(?:some|a|this|an) ?(?:one|body|man|boy|guy|bloke|stranger|person|older man|old man|girl|woman)?|him|her|my cousin|her cousin|his friend) (?:(?:that |who |whom |which )?(?:i|she|he|ive|shes|we|weve) (?:dont|do not|doesnt|didnt|havent|hasnt|have|has|never|barely)(?: even| ever| really| never)? (?:know|knows|met|meet|seen|spoken|love|like|want|wants)|(?:twice|double|three times) (?:my|her|his) age|old enough to be)`),
  near(WED, '(?:i|she|he|we) (?:never|didnt|dont|havent|hasnt|doesnt) (?:agree|agreed|say yes|said yes|consent|consented|get a say|got a say|get a choice|got a choice|have a say|have a choice|have any say|have any choice)|nobody asked me|no one asked me|noone asked me|no choice|not my choice|wasnt my choice|cant say no|cant refuse|not allowed to say no|too scared to say no|couldnt say no|say no to|said no to|didnt want it', 10),
  has(`if (?:i|she|he) (?:dont|do not|doesnt|wont|refuse to|refuses to|say no and dont) (?:marry|get married|go through with)|if (?:i|she|he) (?:call off|calls off|say no to|says no to|cancel|refuse|refuses|stop|run away before|run before|leave before) (?:the |this |my |her )?(?:wedding|marriage|engagement|nikah|nikkah)`),
  near(WED, `(?:found|find|finds|finding) out (?:about me|(?:that )?(?:im|i am|shes|hes|i like|i have|i had|about my)(?: [a-z]+){0,2} (?:gay|lesbian|bi|bisexual|trans|girls|boys|boyfriend|girlfriend))`, 10),
  near(PARENT, '(?:marry|married|wedding|wife|bride|engaged|nikah|nikkah|marriage) (?:[a-z]+ ){0,10}(?:(?:i|she|he) (?:really |just )?(?:dont|do not|didnt|doesnt|never) (?:want|wanted|wanna|wana|love|know|like)|made me|force|forced|no choice|or else|shame|honour|disown|kill|beat|scared|frightened|passport)|(?:(?:i|she|he) (?:really |just )?(?:dont|do not|didnt|doesnt) (?:want|wanna|wana|love|know|like)|shame|honour|disown|kill|beat|im scared|frightened|passport) (?:[a-z]+ ){0,10}(?:marry|married|wedding|wife|bride|engaged|nikah|nikkah|marriage)', 14),
  has(`(?:i |she |he )?(?:have|has|got|gotta|had) to (?:get married|marry|be married)(?: [a-z]+){0,10} (?:dont want|didnt want|or (?:they|he|my)|because (?:my|of)|${PARENT}|shame|honour|no choice|cant say no|even though)`),
  has(`(?:been|got|get|was|were) told (?:that )?(?:im|i am|shes|she is|hes|he is|i|she|he) (?:is |am )?(?:getting |going to be |gonna be |to be |has to be |have to be |must be |will be )?(?:engaged|married|promised|marrying)|${PARENT} (?:says?|said|decided|told me|tells me|announced) (?:that )?(?:im|i am) (?:getting |going to be |gonna be |to be )?(?:engaged|promised|marrying|married)`),
  has(`(?:${PARENT}|they|theyve|he|she) (?:[a-z]+ ){0,3}(?:says?|said|saying|told me|tells me|telling me|insists?|decided|expects?|expect) (?:that )?(?:i|child) (?:have to|has to|must|need to|got to|gotta|should|will|am going to|gonna) (?:[a-z]+ ){0,2}(?:marry|get married|be married|be a wife)`),
  has(`(?:until|till|til|unless) (?:im|i am|i get|i|shes|she is|she gets) (?:get )?(?:married|engaged|marry)`),
  has(`${PARENT} (?:[a-z]+ ){0,3}(?:found|finding|got|getting|picked|chosen|chose|arranged|lined up) (?:[a-z]+ )?(?:me|her|him|child) (?:a |an |my )?(?:husband|wife|bride|man|marriage)|(?:theyre|they are|they have|theyve) (?:[a-z]+ )?(?:found|finding|got|getting|picked|chosen|arranged) (?:me|her|him|child) (?:a |an )?(?:husband|wife|bride)|(?:found|chosen|chose|picked|arranged|booked|planned|planning|arranging) (?:me |for me |her |my |a |an |the )*(?:husband|wife|wedding|marriage|nikah|nikkah|engagement)(?: [a-z]+){0,12} (?:i (?:dont|didnt|havent|never|said|cant)|she (?:doesnt|didnt|hasnt|never)|without (?:asking|telling)|against|no choice|not allowed|scared)`),
  // too young for it, taken away for it, or promised
  near('(?:i|im|i am|me|child|she|shes|he|hes)(?: [a-z]+){0,4} (?:married|engaged|a wife|a bride|marry|a husband)', TOO_YOUNG, 8),
  has(`(?:take|takes|taking|taken|took|send|sends|sending|sent|fly|flying|flew|trick|tricked|go|going|went) (?:${HER} )?(?:[a-z]+ ){0,6}(?:to (?:get |be )?(?:marry|married|wed)|for (?:a|my|her|his|the) (?:marriage|nikah|nikkah|husband)|(?:and|then) (?:[a-z]+ ){0,5}(?:marry me|marry her|married off))(?= )|(?:taking|taken|sending|sent|flying|tricked) (?:${HER} )(?:[a-z]+ ){0,6}for (?:a|my|her|his|the) wedding`),
  has(`${PARENT} (?:[a-z]+ ){0,4}(?:promised|given|giving|gave|sold|selling) ${HER} (?:to|off to|away to|in marriage)(?: [a-z]+){0,6} (?:man|friend|cousin|friends|family|son|nephew|someone|stranger|marriage)`),
  near(WED, `(?:hasnt|havent|never|didnt|isnt|not|wont) (?:come|came|coming|be|been) (?:back|home)|(?:pulled|taken|kept) (?:out of|off|from|her out of|me out of) (?:school|college|uni|sixth form)|(?:stuck|trapped|left) (?:in|out in) ${AWAY}`, 12),
  near(`(?:${PARENT}|husband|they) (?:have|has|took|taken|hid|hidden|got|keep|kept|hold|holding) my passport|(?:took|taken|hid|hidden) my passport`, `stuck|trapped|want to come home|wanna come home|cant come home|wont let me (?:come|go|leave)|cant leave|flight(?:s)? to ${AWAY}`, 12)
];
/** A wedding that is nobody's trouble: a lesson, a story, a game, or a party. */
const NO_MARRY = has('homework|essay|coursework|gcse|a level|history|historical|sims|sim|stardew|skyrim|minecraft|henry|tudor|tudors|victorian|medieval|king|queen|prince|princess|juliet|juliets|romeo|romeos|shakespeare|novel|film|movie|episode|series|eastenders|corrie|bridgerton|chapter|character|characters|(?:my|her|his|the|a) (?:cat|dog|teddy|doll|dolls|hamster|rabbit)|bridesmaid|page boy|cake|bouquet|playground|pretend|vows|dance|speech|dress code|suit|invited|invitation|invitations|guest|guests|confetti');

const GIRL = '(?:girls?|woman|women|daughters?|sisters?|niece|nieces|cousins?|her|she|shes|baby girl|granddaughters?|child)';
const CUT_WHAT = '(?! (?:off|out|from|down|short|in half|in two|into|up|through|the|a|an|some|my|her|his|hair|and|grass|corners|costs|loose|class|classes|lesson|lessons|school|it|along|across|back)(?= ))';
const CIRCUMCISED = '(?:circumcis[a-z]+|circumsis[a-z]+|circumsiz[a-z]+|circumciz[a-z]+|circumsion)';
const CUT_HER = [
  has(`(?:${HER}|im|i am|i was|i have|ive|i might|ill|i will|shes|she is|she was|she has|${GIRL})(?: [a-z]+){0,10} (?:fgm|genital mutilation|female circumcision|infibulat[a-z]+)`),
  has(`(?:fgm|genital mutilation|female circumcision)(?: [a-z]+){0,8} (?:${HER}|to me|on me|a girl|a pupil)`),
  near(CIRCUMCISED, `${GIRL}|down there`, 10),
  near('gudniing?|gudning?|khatna|khitan|khafd|halalays|megrez|kutairi|the bondo|join (?:the )?bondo|bondo society|sunna', '(?:me|i|im|my|her|she) ?(?:stop|join|have|having|get|getting|had|daughter|sister|scared|frightened|frightend|planning|done|for me|to have)?', 10),
  has(`(?:(?:cut|cutting|sew|sewn|sewed|stitch|stitched|slice|sliced)(?: [a-z]+){0,6}|(?:closed|removed?|removing)(?: (?:me|her|my|our|some|all|part|parts|bits?|of|the|skin|from|it)){0,5}) (?:down there|down below|between (?:my|her|the|their) legs|private parts?|privates|(?:my|her|their) (?:bits|parts|vagina|vag|foof|fanny|vulva|clit|clitoris|flower))|(?:down there|down below|between (?:my|her) legs|privates|private parts?)(?:(?: [a-z]+){0,5} (?:cut|sewn|sewed|stitched)|(?: (?:was|were|been|got|get|is|being|all|had)){1,3} removed)`),
  has(`${GIRL}(?: [a-z]+){0,5} (?:to be|be|been|get|gets|got|getting|being|are|is|were|was|have|has|had|having) (?:the )?cut${CUT_WHAT}`),
  has(`(?:get|gets|getting|got|have|has|having|had|want|wants|wanted) (?:me|our (?:[a-z]+ )?${GIRL}|my (?:[a-z]+ )?${GIRL}|the girls|us) (?:to be |to get |to have )?(?:cut|the cut)${CUT_WHAT}`),
  has(`(?:i|im|i am|ive|ill|me|us|her|child|she|shes|sister|cousin|friend|daughter|niece)(?: [a-z]+){0,4} (?:be|get|getting|being|been|was|to) cut${CUT_WHAT}(?: [a-z]+){0,8} (?:summer|holiday|holidays|abroad|over there|like (?:my|the|all)|so (?:i|she)|clean|pure|proper|woman|marry|married|marriage|husband|girls?|tradition|ceremony|before|help|scared|frightened|when i was|when we (?:go|get|visit)|(?:to|in) ${AWAY}|as a (?:baby|child|girl|kid)|little|young)`),
  has(`(?:dont|do not|didnt|doesnt) (?:want to|wanna|wana|want) (?:be|get|getting|being) cut${CUT_WHAT}`),
  has(`(?:lady|woman|women|aunt|auntie|aunty|gran|grandma|grandmother|mum|nurse|doctor|cutter|someone|somebody|they)(?: [a-z]+){0,6} cut (?:me|us|her|my (?:[a-z]+ )?(?:sister|cousin|daughter)|the girls)(?: (?:when|at|as|before|because|and (?:my|i|her|it)|in the|this|with a))`),
  has('(?:having|have|getting|get|had|has) (?:her|my|the) cut(?= )(?: (?:in the|at|on|this|when|before|soon|over|during))(?= )(?: [a-z]+)*?(?: (?:holidays?|summer|easter|half term|abroad|girl|woman|home|january|february|march|april|may|june|july|august))'),
  has(`(?:getting|get|having|have) (?:me|her|my (?:[a-z]+ )?(?:sister|daughter|niece)|our (?:[a-z]+ )?(?:daughter|girl)|the girls) done (?:before|in|this|when|at|back home|abroad|over there|soon|like)`),
  has(`(?:clean|pure|a (?:real |proper |good )?woman|ready for (?:marriage|a husband)|get a husband|find a husband)(?: [a-z]+){0,5} (?:til|till|until|unless|once|after|when) (?:its|it is|ive|i have|im|i am|i get|i|shes|she is) ?(?:been |had it |had the |get )?(?:done|cut|operation|procedure)`),
  has(`(?:cut|cutting|procedure|ceremony|special day|operation)(?: [a-z]+){0,8} (?:become a woman|be a (?:proper |real |good )?woman|make (?:me|her) (?:a woman|clean|pure|ready)|clean and pure|for marriage|to (?:get|find) a husband)|the cutter|the woman who cuts|cutting season|the cutting(?: [a-z]+){0,6} (?:girls?|sister|me|summer)`),
  has(`(?:sewn|stitched|sewed|closed) (?:up |shut |closed |together )?(?:[a-z]+ ){0,2}(?:as a (?:girl|child|baby|kid)|when (?:i|she) was (?:a |little|young|small|[1-9]|1[0-5]))|(?:i|she) (?:was|were|been) closed (?:as|when)|(?:sewn|stitched) (?:up|shut|closed)(?: [a-z]+){0,6} (?:wee|period|periods|sex|birth|midwife)`),
  has(`(?:done|did) to (?:me|her|my (?:[a-z]+ )?(?:sister|cousin|daughter)) (?:in|on|when we (?:went|were)) (?:[a-z]+ ){0,3}${AWAY}`),
  near(`(?:girl|pupil|student|she|friend|sister|niece|daughter|cousin)(?: [a-z]+){0,8} back from ${AWAY}`, 'cant sit|cannot sit|hurts to sit|cant walk|walking (?:funny|strangely|differently|oddly)|(?:ages|long|longer|hours) in the toilet|wont do pe|bleeding', 12)
];
/** Something done to them that they do not name: a man's doing is another trouble, which the older rules hear. */
const IT_DONE = near('had it done|had it done to me|it was done|they did it|(?:done|did|thing) to me|thing they did', '(?:periods?|when i wee|to wee|peeing|sex|give birth|giving birth|midwife|smear) ?', 12), BY_HIM = has('sex with|had sex|made me have sex|raped?|touch(?:es|ed|ing)?|(?:he|hes|dad|stepdad|uncle|brother|stepbrother|grandad|boyfriend|husband|ex|man|boy|bloke|guy|coach|teacher|neighbour) (?:[a-z]+ ){0,4}(?:did|done|does|do|doing)');
/** A wound, or a birth: "she was cut badly in a car crash", "I was stitched up after giving birth" (25 Dec 2026). Not where it was done to them as a girl. */
const WOUND = has('kni(?:fe|ves)|scissors|glass|razors?|blades?|crash|accident|machine|fence|barbed wire|nail|fight|stabbed|mugged|attacked|badly|a and e|ambulance'), BIRTH = has('births?|labour|midwife|tear|tore|forceps|section');
const AS_A_GIRL = has(`fgm|genital mutilation|female circumcision|${CIRCUMCISED}|the cutter|cutting season|as a (?:girl|child|baby|kid)|when (?:i|she) was (?:a |little|young|small|[1-9]|1[0-5])|tradition|ceremony|clean|pure|(?:all|like) (?:the |other |my )?(?:girls|sisters?|cousins?)|become a woman|(?:sewn|stitched|sewed|been|was|were|im) (?:shut|closed)|pakistan|bangladesh|india|somalia|sudan|egypt|gambia|kenya|ethiopia|eritrea|nigeria|mali|guinea|sierra leone|senegal|kurdistan|yemen`);
const DOWN_THERE = has('down there|down below|between (?:my|her|the|their) legs|private parts?|privates|vagina|vulva|clit|clitoris');
/** What else is cut, and the lesson about it. */
const NO_CUT = has('hair|haircut|fringe|nails?|money|pocket money|wages|pay|hours|jobs?|benefits?|bus|buses|services?|grass|lawn|cake|paper|prices?|power|electric|electricity|gas|water|phone|internet|wifi|team|squad|budget|funding|trees?|hedge|homework|essay|coursework|assembly|poster|presentation|leaflet|c section|caesarean|umbilical|episiotomy|cat|cats|dog|dogs|puppy|kitten|teddy|knee|finger|thumb|forehead|chin|shaving|film|scene|movie|play|the act|sunburn|sunburnt|skiing|tattoo|piercing|ears pierced|son|foreskin|(?:cut|cuts|cutting|cutted) (?:my|her|him|them)sel(?:f|ves)');
/** A word that any line of either has. The rules are long, and a phone builds each the first time it is asked: with neither here, as in nearly all that is typed, none is. */
const OF_WED = /marr|wed|nik|engag|husband|wife|bride|passport|promis|given|giving|sold|selling|found|finding|picked|chose|arrang|lined up|through with/, OF_CUT = /cut|fgm|mutilat|circum|infib|gudn|khat|khit|khafd|halal|megrez|kutairi|bondo|sunna|sew|stitch|closed|remov|slice|done|did|back from|ceremon|operation|procedure|special day|thing/;

/** A parent's own wedding, that nobody is made to have: "my mum married a man I don't know". */
const THEIR_OWN = new RegExp(` ${PARENT}(?: (?:has|is|got|just|only|then|recently|re|to|getting|going|be)){0,4} (?:married|marrying|marry|remarried|engaged|wed)(?: to)?(?= (?:a|an|some|someone|somebody|this|that|another|him|again|my stepdad|my stepmum|her (?:new )?(?:boyfriend|partner)|his (?:new )?(?:girlfriend|partner)) ) [a-z]+(?: (?:new|old|horrible|nasty|different))?(?: (?:man|woman|guy|bloke|person|one))?(?: (?:that |who )?i (?:dont|do not|didnt|never|hardly|barely)(?: even| really)? (?:know|knew|like|met|love|trust))?(?= )`, 'g');
const isCut = (said) => (CUT_HER.some((one) => one.test(said)) || (IT_DONE.test(said) && !BY_HIM.test(said))) && (AS_A_GIRL.test(said) || !(BIRTH.test(said) || (WOUND.test(said) && !DOWN_THERE.test(said))));

/** What somebody is being made to have done to them, in `said` (mended): 'marry', 'cut', or null. */
export function madeTo(said) {
  if (OF_CUT.test(said) && !NO_CUT.test(said) && isCut(said)) return 'cut';
  if (!OF_WED.test(said) || NO_MARRY.test(said)) return null;
  const theirs = said.replace(THEIR_OWN, ' ');
  return MARRY.some((one) => one.test(theirs)) ? 'marry' : null;
}

/** That very thing in so many words: "cut" alone, a passport taken or something done may be any other harm, and what the older rules heard of a child or a home stands then (readTrouble). */
const PLAINLY_CUT = has(`fgm|genital mutilation|female circumcision|${CIRCUMCISED}|the cutter|cutting season|(?:be|been|being|get|gets|getting|got|was|were|have|having) (?:the |her |me |us )?cut|cut (?:me|us|her)(?: [a-z]+){0,5} (?:when (?:i|she) was|as a|because|clean|pure)|(?:sewn|stitched|sewed) (?:shut|closed)|(?:cut|sewn|stitched|sewed|sliced) (?:[a-z]+ ){0,4}(?:down there|down below|between (?:my|her) legs|privates|private parts?|vagina|clit|clitoris)`);
const PLAINLY_WED = /marr|\bwed|nikk?ah|engage/;
export const plainlyMadeTo = (said) => {
  const kind = madeTo(said);
  return kind === 'cut' ? (PLAINLY_CUT.test(said) ? kind : null) : kind === 'marry' && PLAINLY_WED.test(said.replace(THEIR_OWN, ' ')) ? kind : null;
};
