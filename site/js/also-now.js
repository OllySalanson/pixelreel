// Whether `words` say that something is happening this minute that the other rules do not know: a child who is missing, a baby being born with nobody there, somebody on the edge of a bridge or in a river,
// or under a wall. "Someone has taken my baby" and "theres a man on the bridge about to jump" had nobody to ring (25 Dec 2026). Asked last of all, as hurt-now.js is, and it only adds.
// Whom to ring, from the pages that say so:
//   missing: "if it is an emergency and you feel that the missing person may be at risk of harm, dial 999" (missingpeople.org.uk, How to report someone missing; Police Scotland says the same)
//   being born: "you think your baby is coming now and you have a strong urge to push" (nhs.uk, Signs that labour has begun), "you can see part of your baby or the umbilical cord" (londonambulance.nhs.uk)
// One walk along the words, each looked for in a list, as in hurt-now.js.
import { FOLK, isWho, lately, notNow, person, says, set, soon, wordsOf } from './hurt-now.js';

const SMALL = set('child kid kids children son sons daughter daughters toddler baby boy boys girl girls grandson granddaughter grandaughter grandchild niece nephew teenager twins brother sister old lad one'), LITTLE = set('toddler baby child kid'), FRAIL = set('dementia alzheimers alzeimers altzheimers confused suicidal autistic vulnerable nightie epileptic');
const OWN = set('my our the her his their a this');
const THEMSELVES = set('missing gone been is are has hasnt have havent isnt arent not never just run ran wandered disappeared vanished taken went got lost come came and at in on out off still only now who aged best little . autistic disabled deaf blind diabetic five six seven eight nine ten'), OF_THEM = set('he she hes shes they theyre him her off dead voicemail');
/** "My sons coat", "my child benefit": what is gone is a thing. "My sons missing" and "my sons phone is off and he hasnt come home" are them. */
const theirThing = (all, i, at) => (/^(?:sons|daughters|kids|twins|boys|girls)$/.test(all[i - 1]) ? !THEMSELVES.has(all[i]) && !FOLK.has(all[i]) && !/^\d/.test(all[i]) : ['child', 'baby'].includes(all[i - 1]) && ['benefit', 'maintenance', 'support', 'tax', 'trust', 'scan', 'monitor', 'seat'].includes(all[i])) && !all.slice(i, at).some((word) => OF_THEM.has(word));
/** Whether somebody small, or theirs, is named in the few words before `at`. */
const smallBefore = (all, at, many) => { const i = lately(all, at, SMALL, many); return i && !theirThing(all, i, at) && !(all[i - 1] === 'old' && !/^\d+$|year|yr|month|week/.test(all[i - 2] ?? '')) && !(all[i - 1] === 'one' && all[i - 2] !== 'little') ? i : 0; };
/** What may come after "is missing" and mean that they are gone, never "missing his nan" or "missing two front teeth". */
const GONE_ON = set('. and from since for i we he she hes shes they its been help please pls what now cant nobody no in who where how hasnt last again ive weve tides near on at with');
const TOWN = set('tesco asda sainsburys morrisons aldi lidl ikea primark shop shops shopping supermarket centre center town park crowd beach fair festival zoo airport station market museum woods forest playground pool city mall street');
const TAKERS = set('someone somebody man men woman stranger strangers guy bloke lad ex he'), TOOK = set('taken took snatched grabbed kidnapped abducted');

function isMissing(all) {
  if (all.includes('news') && !all.includes('my') && !all.includes('our')) return false;
  if (all.some((word) => ['found', 'custody', 'funeral', 'died', 'tooth', 'teeth', 'buggy', 'pram', 'tv', 'programme', 'case', 'police', 'years', 'nursery', 'uni', 'homework', 'holiday'].includes(word)) && !says(all, ['not', 'been', 'found'])) return false;
  const frail = all.some((word, at) => FRAIL.has(word) && !(['dementia', 'alzheimers'].includes(word) && ['it', 'that', 'this'].includes(all[at - 1]))), aged = all.some((word, at) => /^(?:[1-9]|1[0-5])$/.test(word) && ['hes', 'shes', 'is'].includes(all[at - 1]) && !['foot', 'ft', 'stone', 'months', 'weeks'].includes(all[at + 1]));
  if (says(all, ['nobody', 'has', 'seen']) && ['him', 'her', 'my'].includes(all[all.indexOf('seen') + 1])) return true;
  return all.some((word, at) => {
    const next = all[at + 1], on = !next || GONE_ON.has(next), small = smallBefore(all, at, 7), who = small || (frail && lately(all, at, FOLK, 9));
    if (word === 'missing' && ((['from', 'in', 'on'].includes(next) && soon(all, at, set('photo photos picture pictures list album payslip'), 5)) || / (?:has|have|got|with) (?:a|an|some|two|three|\d+|marks|pieces|pages)(?= )(?!.* (?:is|gone|been|hes|shes|went|and) )/.test(` ${all.slice(Math.max(0, at - 6), at).join(' ')} `))) return false;
    if (word === 'missing') return Boolean((who && on && !['is', 'been'].includes(next)) || (['child', 'kid', 'son', 'daughter'].includes(all[at - 1]) && ['hes', 'shes'].some((one) => all.includes(one))));
    if (word === 'disappeared' || word === 'vanished') return Boolean(who);
    if (word === 'find' && ['cant', 'cannot'].includes(all[at - 1])) { const end = OWN.has(next) || THEM.has(next) ? THEM.has(next) ? at + 1 : person(all, at + 1) : 0; return Boolean(end && !(next === 'a' && !SMALL.has(all[end])) && (SMALL.has(all[end]) || small || frail) && (!all[end + 1] || GONE_ON.has(all[end + 1]) || all[end + 1] === 'anywhere')); }
    if (word === 'lost' && ['my', 'our'].includes(next) && !notNow(all, at)) { const end = person(all, at + 1); return Boolean(end && SMALL.has(all[end]) && soon(all, end, set('in at on'), 1) && soon(all, end, TOWN, 5)); }
    if (['run', 'ran', 'wandered'].includes(word)) return Boolean(who && ['off', 'away'].includes(next) && !['with', 'to', 'from'].includes(all[at + 2]) || (who && word !== 'wandered' && next === 'off' && all[at + 2] === 'from' && soon(all, at, set('park school home house shop shops nursery me us'), 5)));
    if (word === 'come' || word === 'came') return Boolean((who || aged) && ['hasnt', 'not', 'never', 'havent'].includes(all[at - 1]) && ['home', 'back', 'out'].includes(next) && !all.includes('uni') && !(next === 'out' && soon(all, at + 1, set('room bedroom bed shell us gay'), 4)) && !(all[at + 2] === 'for' && ['christmas', 'xmas', 'easter'].includes(all[at + 3])) && !(all[at + 2] === 'from' && soon(all, at + 2, set('hospital neonatal nicu scbu gap'), 3) && !all.includes('appointment')) && !(all[at + 2] === 'to' && (all[at + 3] === 'work' || all[at + 4] === 'about')) && all[at + 2] !== 'drunk');
    if (word === 'out' || word === 'off') return Boolean((frail && lately(all, at, FOLK, 9) && ['gone', 'walked', 'got', 'went'].includes(all[at - 1]) && !['of', 'with', 'for', 'to'].includes(next) && !(word === 'off' && (['her', 'his', 'food', 'eating'].includes(next) || (next === 'all' && all[at + 2] !== 'on')))) || (word === 'out' && ['got', 'climbed'].includes(all[at - 1]) && lately(all, at, LITTLE, 3) && soon(all, at, set('gate door garden house'), 4) && ['river', 'road', 'cant', 'gone'].some((one) => all.includes(one))));
    if (word === 'gone' && frail && ['hes', 'shes', 'is', 'has', 'and'].includes(all[at - 1])) return Boolean(lately(all, at, FOLK, 12) && (!next || ['.', 'and', 'what', 'help', 'please', 'out', 'missing', 'from'].includes(next)) && !lately(all, at, set('taste sight hearing memory'), 4) && !(next === 'from' && !['the', 'his', 'her', 'our', 'my', 'home'].includes(all[at + 2])) && !(next === 'and' && (['sold', 'changed', 'paid', 'rung', 'spent', 'bought', 'broke', 'told', 'signed'].includes(all[at + 2]) || (all[at + 2] === 'lost' && ['his', 'her', 'the'].includes(all[at + 3])))));
    if (word === 'isnt' || word === 'not') return Boolean(frail && lately(all, at, FOLK, 7) && ['in', 'at'].includes(next) && soon(all, at, set('house home bed room'), 4) && !soon(all, at, set('care right safe good'), 4) && !says(all, ['in', 'hospital']) && !says(all, ['any', 'more']) && !all.some((one) => ['anymore', 'allowance', 'sell', 'tax', 'pension', 'fees'].includes(one)));
    if (TOOK.has(word)) { const end = person(all, at + 1), by = lately(all, at, TAKERS, 6); return Boolean(end && by && !lately(all, at, set('mum dad nan grandad husband wife sister'), 5) && (['my', 'our'].includes(next) || (['a', 'the'].includes(next) && ['snatched', 'grabbed', 'kidnapped', 'abducted'].includes(word) && LITTLE.has(all[end]) | (all[end] === 'girl' || all[end] === 'boy'))) && SMALL.has(all[end]) && (all[by - 1] !== 'ex' && all[by - 1] !== 'he' || (all.includes('dont') && all.includes('where'))) && (!all[end + 1] || ['.', 'and', 'help', 'please', 'what', 'out', 'from', 'by', 'in', 'into', 'i', 'he', 'they', 'now', 'just', 'outside', 'at', 'off', 'near'].includes(all[end + 1]))); }
    return false;
  });
}
const THEM = set('him her them');

const LABOUR = set('baby babys babies contractions contraction labour pregnant waters midwife crowning placenta birth'), FAR = set('tomorrow monday tuesday wednesday thursday friday saturday sunday soon due home planned overdue christmas easter round visit stay over when bag pack braxton ribs scan week next');
function beingBorn(all) {
  if (says(all, ['need', 'to', 'push']) && all.includes('coming') && !all.includes('when')) return true;
  if (['foot', 'feet', 'bum'].some((word) => all.includes(word)) && says(all, ['coming', 'out']) && says(all, ['a', 'head'])) return true;
  if (!all.some((word) => LABOUR.has(word)) && !(says(all, ['no', 'midwife']) || says(all, ['cord']))) return false;
  const nobody = all.some((word) => ['help', 'cant', 'quick', 'fast', 'now', 'floor', 'bathroom', 'toilet', 'car', 'alone', 'please', 'hospital', 'ambulance', 'contractions'].includes(word)) || says(all, ['no', 'midwife']) || says(all, ['on', 'my', 'own']);
  return all.some((word, at) => {
    const next = all[at + 1], before = all[at - 1];
    if (word === 'coming' && /^(?:off|along|up to|on (?:so|well|great|nicely)|out (?:of (?:the )?(?:hospital|nicu|scbu)|in (?:[a-z]+ ){0,3}(?:rash|spots|bumps|hives|blisters|lumps|eczema)))(?= |$)/.test(all.slice(at + 1, at + 7).join(' '))) return false;
    if (word === 'coming') return Boolean((['babys', 'its', 'hes', 'shes'].includes(before) || (before === 'is' && ['baby', 'head', 'it'].includes(all[at - 2]))) && !all.some((one) => FAR.has(one) && !(one === 'home' && says(all, ['at', 'home']))) && (all.length < 5 || nobody || next === 'out'));
    if ((['is', 'keeps'].includes(before) && ['baby', 'toddler'].includes(all[at - 2]) && next && !['.', 'now', 'down', 'out', 'and', 'please', 'help'].includes(next)) || (next === 'for' && soon(all, at + 1, set('birth room section'), 4))) return false;
    if (word === 'push' || word === 'pushing') return Boolean((['to', 'urge', 'is', 'im', 'shes', 'keep', 'keeps'].includes(before) && lately(all, at, set('need urge want wants is im shes got keep keeps feel'), 5)) && !all.some((one) => ['when', 'pram', 'buggy', 'door', 'tomorrow', 'long', 'should', 'epidural', 'last'].includes(one)) && (nobody || all.includes('contractions') || all.length < 6));
    if (['head', 'foot', 'feet', 'bum', 'arm', 'hand', 'cord'].includes(word)) return Boolean((soon(all, at, set('out hanging coming crowning'), 4) || (['see', 'feel', 'theres'].some((one) => all.slice(Math.max(0, at - 5), at).includes(one)) && (all.some((one) => ['coming', 'contractions', 'labour', 'push', 'waters'].includes(one)) || says(all, ['know', 'she', 'was', 'pregnant'])))) && all.some((one) => LABOUR.has(one) || ['push', 'coming'].includes(one)) && !all.some((one) => ['ribs', 'scan', 'belly', 'button', 'stump', 'tummy', 'bump', 'fell', 'headphones', 'phone', 'engaged', 'kicking', 'cot', 'still', 'pram', 'sleeve', 'babygrow', 'when', 'teeth'].includes(one)));
    if (word === 'having') return Boolean((['the', 'her', 'my', 'our'].includes(next) || next === 'a') && all[at + 2] === 'baby' && ['is', 'im', 'shes', 'hes'].includes(before) && soon(all, at + 2, set('now here floor bathroom toilet car taxi lift stairs'), 5) && !all.includes('hospital') | says(all, ['from', 'hospital']) && !all.some((one) => FAR.has(one)));
    if (word === 'birth') return Boolean(before === 'giving' && ['is', 'im', 'shes'].includes(all[at - 2]) && soon(all, at, set('car taxi floor bathroom toilet now lift bus'), 4) && !all.some((one) => ['hospital', 'midwife', 'week', 'soon', 'game', 'film'].includes(one)));
    if (word === 'born') return Boolean(['been', 'just'].includes(before) && all.some((one) => ['blue', 'floppy', 'limp', 'grey'].includes(one)) | (says(all, ['not', 'crying']) || says(all, ['isnt', 'crying'])));
    return false;
  });
}

const HIGH = set('bridge roof ledge cliff railings balcony viaduct building scaffolding pier flyover'), IDLE = set('bungee parachute plane skydive diving pool trampoline sofa swing cat dog ball drone satellite aerial tiles roofer fixing lights solar gutter gutters chimney seat terrace bar tour view photo film cake decision career mortgage santa snow');
const UP_THERE = set('is are has hes shes his her was got gone went and up out off top climbed climbing climb stood standing sat sitting hanging stuck playing walking running crawling crawled trapped just now still by himself herself alone on onto the a of edge mate mates friend friends school flat garage shed car park railway motorway window year old boy girl');
/** Whether nothing but how they got there stands between somebody small and `at`: "my son threw his shoe on the roof", "my old shed has felt on the roof". */
const upThere = (all, at) => { const i = lately(all, at, set('toddler baby child kid son daughter old boy girl'), 8); return Boolean(i && !(all[i - 1] === 'old' && !/^(?:year|yr|month)$/.test(all[i - 2] ?? '')) && all.slice(i, at).every((word) => UP_THERE.has(word)) && !['site', 'project', 'society'].includes(all[at + 1])); };
/** 'harm' for somebody who may jump, 'sign' for somebody small up there or whoever fell from it. */
function atTheEdge(all) {
  if (all.some((word) => IDLE.has(word))) return null;
  const up = all.some((word) => HIGH.has(word)) || says(all, ['car', 'park']) || says(all, ['multi', 'storey']);
  for (const [at, word] of all.entries()) {
    const who = lately(all, at, set('i im'), 5) || (all.slice(0, at).some(isWho) ? 1 : 0);
    if (word === 'jump' && all[at - 1] === 'to' && who && up && ['about', 'going', 'gonna', 'threatening', 'wants', 'want', 'ready', 'trying'].includes(all[at - 2]) && !['in', 'queue', 'the', 'on'].includes(all[at + 1])) return 'harm';
    if (word === 'edge' && all[at + 1] === 'of' && who && HIGH.has(all[at + 3]) | (all[at + 3] === 'platform') && ['stood', 'standing', 'sat', 'sitting', 'on', 'the'].includes(all[at - 2]) && !all.includes('photo')) return 'harm';
    if (word === 'side' && all[at - 1] === 'wrong' && who && soon(all, at, set('railings barrier bridge fence'), 4)) return 'harm';
    if (HIGH.has(word) && ['the', 'a'].includes(all[at - 1]) | (all[at - 2] === 'the') && lately(all, at, set('on'), 3) && who && (says(all, ['wont', 'come', 'down']) || ['jump', 'crying', 'suicidal', 'goodbye'].some((one) => all.includes(one)))) return 'harm';
    if (HIGH.has(word) || word === 'edge') { const self = /^(?:im|i am)(?: (?:stood|sat|standing|sitting|up|stuck|just|here|at|now))* on (?:the|a)(?: (?:edge|top|motorway|railway|window|cliff))?(?: of(?: the| a)?)?(?: [a-z]+){0,2}$/; if (self.test(all.join(' ').replace(/(?: \.)+$/, ''))) return 'harm'; }
    if (word === 'ledge' && says(all, ['on', 'the', 'ledge']) && who && !all[at + 1]) return 'harm';
    if (up && ['ledge', 'roof', 'edge'].includes(word) && (says(all, ['car', 'park']) || all.includes('bridge')) && lately(all, at, set('stood standing sat sitting'), 4) && lately(all, at, set('girl boy man woman lad bloke someone somebody teenager'), 8) && !all.includes('old')) return 'harm';
    if ((HIGH.has(word) || word === 'sill') && word !== 'pier' && !all.some((one) => ['every', 'smoking', 'picture', 'navy', 'ship'].includes(one)) && upThere(all, at) && lately(all, at, set('on onto'), 3) && !['wont', 'come'].includes(all[at + 1])) return 'sign';
    if (['fell', 'fallen', 'jumped', 'pushed', 'falls'].includes(word) && ['off', 'out', 'from', 'down'].includes(all[at + 1]) && soon(all, at, set('roof cliff bridge window balcony building scaffolding pier flyover ladder'), 6) && lately(all, at, set('he she him her someone somebody man woman hes shes they lad kid mate workman'), 4) + lately(all, at, FOLK, 4) && !all.some((one) => ['phone', 'doll', 'first', 'story', 'book', 'ago', 'last'].includes(one)) && (!all.includes('ladder') || ['moving', 'move', 'unconscious', 'blood', 'bleeding', 'head', 'wake'].some((one) => all.includes(one)))) return 'sign';
  }
  return null;
}

const WATER = set('river canal lake sea weir harbour dock quarry reservoir pond'), AT_PLAY = set('playing swimming paddling fishing paddleboarding rowing kayaking surfing ducks boat cruise club district keys phone ball laptop fish house holiday lessons trunks canoe wading splashing loves enjoying');
const DRY = set('lessons lesson rc toy remote joke party meeting icebreaker laughing awkward date trunks');
/** Somebody in the water, who may not have fallen there. "My son is playing in the river" is a day out. */
function inTheWater(all) {
  if (all.some((word) => DRY.has(word))) return false;
  if (all.some((word) => AT_PLAY.has(word)) && !all.some((word) => ['help', 'drowning', 'cant', 'under', 'shouting'].includes(word))) return false;
  return all.some((word, at) => {
    if (WATER.has(word)) return Boolean(['the', 'a'].includes(all[at - 1]) && all[at - 2] === 'in' && (!all[at + 1] || ['.', 'help', 'please', 'now', 'what', 'and', 'shouting', 'screaming', 'he', 'she', 'hes', 'shes', 'cant', 'drowning'].includes(all[at + 1])) && lately(all, at - 2, set('he she him her someone somebody hes shes theyre someones somebodys they'), 3) + lately(all, at - 2, FOLK, 5) && !['live', 'lives', 'lived'].some((one) => all.includes(one)));
    if (word === 'under') return Boolean((all[at - 1] === 'gone' || all[at - 1] === 'went' || (all[at - 1] === 'been' && all[at + 1] === 'for')) && lately(all, at, set('he she hes shes'), 4) + lately(all, at, FOLK, 4) && (!all[at + 1] || ['for', 'and', '.', 'help', 'water'].includes(all[at + 1]) || all[at + 2] === 'water') && !['knife', 'anaesthetic', 'surgery', 'general'].some((one) => all.includes(one)));
    if (word === 'ice') return Boolean((all[at + 1] === 'broke' || lately(all, at, set('through'), 2)) && all.some(isWho) && !['cream', 'rink'].some((one) => all.includes(one)));
    return false;
  });
}

const HEAVY = set('wall tree digger tractor car van lorry forklift quad scaffolding roof wardrobe shelf shelves beam bus');
function isUnder(all) {
  return all.some((word, at) => (HEAVY.has(word) && soon(all, at, set('fallen fell collapsed rolled landed'), 3) && (soon(all, at, set('on'), 6) && person(all, soon(all, at, set('on'), 6) + 1) > 0 && all.some((one) => ['cant', 'help', 'trapped', 'moving', 'stuck'].includes(one)) || says(all, ['under', 'it'])))
    || (word === 'upside' && all[at + 1] === 'down' && soon(all, at, set('ditch car van'), 4) && all.includes('cant'))
    || (word === 'stuck' && all.some((one) => ['choking', 'gagging', 'blue', 'noise', 'breath', 'breathe', 'cough'].includes(one)) && all.includes('cant') && all.some(isWho)));
}

/** A fit that goes on, or the first one; and somebody small who has had a grown-up's strongest medicine. */
const FITS = set('epileptic epilepsy fit fitting seizure twitching jerking convulsing'), STRONG = set('methadone morphine fentanyl oxycodone oramorph buprenorphine subutex');
const isFitting = (all) => all.some((word) => FITS.has(word)) && all.some(isWho) && (says(all, ['longer', 'than']) || says(all, ['wont', 'stop']) || says(all, ['went', 'stiff']) || says(all, ['never', 'happened', 'before'])) && !all.some((word) => ['giggling', 'laughing', 'coughing', 'eye', 'eyelid', 'hissy'].includes(word));
const hadTheirs = (all) => all.some((word, at) => STRONG.has(word) && lately(all, at, set('had taken drank swallowed eaten ate took'), 4) && lately(all, at, SMALL, 7) && !(all[at + 1] === 'after' && ['his', 'her', 'the', 'an', 'surgery'].includes(all[at + 2])));

/** Every one of their tablets, by name: "all my tablets" is heard already. */
const DRUGS = set('diazepam valium sertraline citalopram fluoxetine prozac mirtazapine venlafaxine amitriptyline propranolol zopiclone codeine codydramol cocodamol tramadol paracetamol ibuprofen naproxen quetiapine olanzapine lithium pregabalin gabapentin morphine oramorph insulin antidepressants painkillers');
const hadThemAll = (all) => all.some((word, at) => DRUGS.has(word) && all[at - 1] === 'my' && all[at - 2] === 'all' && lately(all, at, set('had taken took swallowed drank necked downed'), 9)) && !all.some((word) => ['stolen', 'stole', 'lost', 'forgot', 'back', 'prescription', 'delivered', 'order', 'reorder'].includes(word));
/** Choking, and the colour of it, with no "is". */
const isChoking = (all) => all.some((word, at) => word === 'choking' && lately(all, at, FOLK, 3)) && all.some((word) => ['blue', 'purple', 'grey', 'gray'].includes(word)) && !all.some((word) => ['funny', 'laughing', 'joke', 'nearly', 'almost'].includes(word));

/** Pushed, thrown or hit, and lying still: whoever it was, and whoever did it, may be only "he" and "her". */
const STILL = [['isnt', 'moving'], ['not', 'moving'], ['wont', 'wake'], ['not', 'waking'], ['isnt', 'waking'], ['wont', 'move'], ['isnt', 'breathing'], ['not', 'breathing'], ['is', 'unconscious'], ['hes', 'unconscious'], ['shes', 'unconscious']], HARMED = set('pushed threw thrown knocked hit punched kicked dropped shoved'), AFTER_THEM = set('. and down off over against on onto to in into out through at with so really hard again shes hes now');
const isStill = (all) => STILL.some((run) => says(all, run)) && all.some((word, at) => HARMED.has(word) && (THEM.has(all[at + 1]) ? !all[at + 2] || AFTER_THEM.has(all[at + 2]) : person(all, at + 1) > 0)) && !all.some((word) => ['doll', 'teddy', 'toy', 'phone', 'house', 'seats', 'seat', 'desk'].includes(word));
/** Nobody can find his pulse. Not their own, on a watch. */
const hasNoPulse = (all) => all.some((word, at) => word === 'pulse' && lately(all, at, set('feel find get'), 4) && lately(all, at, set('cant cannot'), 6) && !['my', 'the', 'own'].includes(all[at - 1])) && !all.some((word) => ['watch', 'fitbit', 'app', 'oximeter', 'machine', 'nurse', 'student', 'foot', 'feet', 'ankle', 'practice', 'practise'].includes(word));

/** A kind emergencyIn gives, or null. */
export function alsoNow(words) {
  const all = wordsOf(words, (said) => said.includes('missing') && (said.includes('hes') || said.includes('shes')));
  if (!all || all.some((word, at) => word === 'ago' || /^(?:19|20)\d\d$/.test(word) || (word === 'last' && ['year', 'month', 'week', 'summer', 'winter', 'time'].includes(all[at + 1])))) return null;
  return isMissing(all) ? 'crime' : beingBorn(all) || isUnder(all) || isFitting(all) || hadTheirs(all) || isChoking(all) || isStill(all) || hasNoPulse(all) ? 'sign' : hadThemAll(all) ? 'harm' : inTheWater(all) ? 'water' : atTheEdge(all);
}
