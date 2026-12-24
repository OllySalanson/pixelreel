// When not to play. A question about somebody dying, an illness, a body, a home or a job lost, the law or a war is answered as any
// other is, but nothing beside it asks which person you are (which.js), and no cheerful you walks about in it: all eight people
// shown the question said so, unasked (24 Dec 2026). By plain rules, here on the device, and wide on purpose: a question wrongly
// thought sad loses a bit of fun ("Why do stars die?"), and one wrongly thought fun hurts somebody. DOM-free, so test/ reads it.

/** What says so, by what it is about: whole words, and with a star any that begin so ("bereave*" is bereaved and bereavement). */
const SAD = {
  death: 'die, died, dies, dying, dead, death*, funeral*, coffin*, buried, cremat*, bereave*, grief, griev*, mourn*, widow*, orphan*, suicid*, self harm*, self-harm*, overdose*, last words, passed away',
  illness: `cancer*, tumour*, tumor*, lump, lumps, chemo*, radiotherapy, leukaemia, leukemia, lymphoma, melanoma, stroke, strokes, dementia, alzheimer*, parkinson*, motor neurone, sclerosis, hiv, aids, sepsis,
    seizure*, epilep*, heart attack*, heart failure, heart disease, heart stop*, coma, life support, intensive care, transplant*, amputat*, paralys*, disab*, wheelchair*, autis*, adhd, infect*, sick, sickness, ill, illness*,
    disease*, symptom*, diagnos*, terminal*, palliative, hospice*, hospital*, surgery, operation, operations, biops*, scan results, test results, tablets, pills, dose, doses, side effects, pain, pains, painful, hurt, hurts,
    bleed*, blood, rash, wound*, fracture*, broken bone*, scar, scars, burns, bald, baldness, hair loss, hair fall*, losing my*, medicine*, medication*, vaccin*, doctor*, gp`,
  body: 'sex, sexual*, penis, vagina*, erection*, testic*, breast*, smear, menopaus*, puberty, periods, my period, piles, haemorrhoid*, incontinen*, thrush, obes*, overweight, lose weight, pregnan*, miscarr*, stillb*, abortion*, infertil*, ivf, premature',
  mind: 'depress*, anxi*, panic attack*, ptsd, psychos*, schizo*, bipolar, eating disorder*, anorex*, bulimi*, addict*, alcoholi*, rehab, lonel*, cry, crying, sad, sadness, scared, frighten*, afraid, worried, ashamed, sorry',
  harm: 'abus*, assault*, rape*, attacked, violen*, stalk*, bully*, bullie*, groom*, racis*, racist*, hate crime*, murder*, kill*, stabb*, shooting*, crash*, accident*, drown*, poison*, missing person*, missing child*',
  trouble: 'divorc*, separated, custody, evict*, homeless*, bailiff*, debt*, bankrupt*, redundan*, sacked, fired, lost my*, unemploy*, food bank*, foodbank*, universal credit, benefits, prison*, jail*, arrest*, police, court, courts, solicitor*, a fine, fined, fines, parking fine*, penalty',
  war: 'war, wars, bomb*, genocid*, holocaust, slave*, terroris*, refugee*, asylum, deport*, visa refus*'
};
const words = Object.values(SAD).flatMap((list) => list.split(',')).map((one) => one.trim()).map((one) => (one.endsWith('*') ? one.slice(0, -1) : `${one}(?!\\p{L})`).replaceAll(' ', "[\\s']+"));
const RULE = new RegExp(`(?:^|[^\\p{L}])(?:${words.join('|')})`, 'iu');

/**
 * What only sounds like it, taken out before the rest is read: dead good, an hour to kill, a phone that died, a dragon in a game. Told
 * without looking behind (`(?<=`), which an iPhone from before 2023 cannot read, and a script it cannot read is a page that does nothing.
 */
const ONLY_SAYS = [
  /(^|[^\p{L}])dead (?=(?:good|easy|excited|funny|close|nice|slow|cool|chuffed|simple|cheap|useful|quick|lift|line|heading)(?!\p{L}))/giu,
  /(^|[^\p{L}])kill(?:s|ing)? (?=(?:some |the |my |off )*(?:time|weeds?|aphids|slugs|moss|ants|mould|mood|lights?|engine|boss|(?:ender ?)?dragons?|zombies?)(?!\p{L}))/giu,
  /((?:hours?|minutes|time|day) to )kill(?!\p{L})/giu,
  /(^|[^\p{L}])(?:killer whales?|the dead sea|dead sea|(?:play|plays|playing) dead|scared stiff|dying to (?=(?:see|try|know|go|play|watch|meet|tell|eat)(?!\p{L}))|kills? me at)/giu,
  /((?:phone|battery|laptop|tablet|console|controller|car|wifi|telly|tv|torch|tamagotchi|plants?|sourdough|starter|cactus|basil)(?:'s)? (?:has |have |just |keeps |is |might |will |always |suddenly )*)(?:died|dies|die|dead|dying)(?!\p{L})/giu
];
/** And dying in a game, where every one of them does. */
const IN_A_GAME = /((?:^|[^\p{L}])(?:die|dying|killed|kills|killing) (?:[\p{L}']+ ){0,3}(?:in|on) )(?=(?:the )?(?:[\p{L}]+ )?(?:fortnite|minecraft|roblox|mario|zelda|cod|warzone|game|level)(?!\p{L}))/giu;

/** Whether `said`, a question or a reel's name, is no moment to play. */
export const sad = (said) => RULE.test(ONLY_SAYS.reduce((words, only) => words.replace(only, '$1'), String(said ?? '').replaceAll('\u2019', "'").replace(IN_A_GAME, ' ')));
