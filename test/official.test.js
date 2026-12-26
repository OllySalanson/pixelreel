import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it, mock } from 'node:test';
import { everyAddress, helpAsked, helpFor, helpOf, helpSent, helpWritten, LIST, paperOf } from '../service/official.mjs';
import { Reels } from '../service/reels.mjs';
import { helpHtml, officialHtml, TRY_MORE, TRY_ONE } from '../service/site.mjs';
import { DiskStore } from '../service/store.mjs';
import { callsNow, helpSaid, officialName, ringHref, ringParts, rungAlready, UNCHECKED_SAYS } from '../site/js/official.js';
import { paperLines } from '../site/js/onpaper.js';
import { Moment } from '../site/js/quiet.js';
import { HELPLINES, troubleWords } from '../site/js/trouble-lines.js';
import { KINDS, troubleIn } from '../site/js/trouble.js';
import { urgentIn } from '../site/js/urgent.js';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-official-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

/** A Wednesday morning, when every helpline is open (test/open.test.js has them shut). */
const MORNING = Date.parse('2026-11-18T11:00:00Z');
/** What the page of a reel for `question` says, asked from `place`, before anything has checked it. */
const says = (question, place = 'GB-ENG', more = {}) => helpOf({ from: { what: 'question' }, made: { way: 'typed', place }, help: helpAsked(question) ?? undefined, ...more }, null, MORNING);

describe('who to ring', () => {
  it('is said at once for a question typed as somebody frightened types it, and never as a rule or a lecture', () => {
    for (const [question, line] of [
      ['my dad has chest pain what do i do', 'Happening now? {999}'],
      ['cant get my breath and the blue pump isnt doing anything', 'Happening now? {999}'],
      ["mum's face has gone droopy on one side", 'Happening now? {999}'],
      ['lips and tounge swelling up after some nuts', 'Happening now? {999}'],
      ['i think my toddler swallowed a button battery', 'Happening now? {999}'],
      ['smell gas in my kitchen', 'Go outside. Then ring, free. {0800 111 999}'],
      ['i dont want to be here anymore', 'Talk to somebody now, free. {116 123|day or night} {999|in danger}'],
      ['the baby hasnt moved much today 30 weeks', 'Ring your midwife or maternity unit now.'],
      ['8 week old baby temperature 38.5', 'Ask the NHS. {111|for advice} {999|in danger}'],
      ['can i give my child calpol and ibuprofen together', 'Ask a pharmacist. {111|for advice} {999|in danger}'],
      ['bailiffs are coming tomorrow', 'Ask National Debtline, free. {0808 808 4000}'],
      ['got a text from royal mail and paid it was it a scam', 'Paid, or gave card details? {159|for your bank}'],
      ['can my landlord evict me in winter', 'Ask Shelter, free. {0808 800 4444}'],
      ['i got sacked with no notice', 'Ask Acas about work. {0300 123 1100}']
    ]) assert.equal(says(question)?.says, line, question);
  });

  it('is the emergency number for every sign the NHS says to ring 999 for, in the words somebody types, and 111 for what it sends there', () => {
    const now = ['my lips are swelling up after eating nuts', 'she cant breathe properly', 'inhaler isnt working hes still wheezing', 'skin gone blotchy and grey', 'chest pain spreading to my arm',
      'one side of her face has dropped', 'his arm went numb but its ok now', 'stiff neck and headache and light hurts my eyes', 'rash that doesnt fade under a glass', 'my son just had his first fit',
      'worst headache of my life came on suddenly', 'banged her head and keeps falling asleep', 'hit his head and clear fluid from his ear', 'feverish child very sleepy and confused', 'baby not feeding and weak cry',
      'cut wont stop bleeding', 'glass stuck in my foot cut', 'vomiting blood', 'back pain and cant pee', 'numb between my legs and back pain', 'toddler swallowed a button battery', 'he took an overdose',
      'big burn on his arm', 'ankle is bent the wrong way after a fall', 'sudden really bad pain in my testicle'];
    for (const words of now) assert.equal(helpOf({ from: { what: 'question' }, made: { place: 'GB-ENG' }, help: helpAsked(words) })?.says, 'Happening now? {999}', words);
    for (const words of ['took one too many paracetamol by mistake', 'gave my child an extra dose of calpol', 'my toddler has a temperature of 39', 'i have a headache']) assert.equal(helpOf({ from: { what: 'question' }, made: { place: 'GB-ENG' }, help: helpAsked(words) })?.says, 'Ask the NHS. {111|for advice} {999|in danger}', words);
  });
  it('is nobody for an ordinary question, though it holds a word of a worrying one', () => {
    for (const question of ['how do fireworks get their colours', 'why is blood red', 'how does a gas boiler heat water', 'how do sharks smell blood in water', 'who invented the stethoscope', 'what was the great fire of london',
      'how does a bank make money', 'why does ice float', 'how do birds sleep', 'why do cats purr', 'how was stonehenge built', 'best knife for cutting bread', 'how do you save a penalty', 'why do we get goosebumps',
      'how do electric eels shock things', 'what does a heart look like inside', 'how do I bake a cake']) {
      assert.equal(helpFor(question), null, question);
      assert.equal(says(question), null, question);
    }
  });

  it('is nobody for a thing asked out of wonder, whatever word it holds, and somebody the moment it is about a person', () => {
    for (const question of ['why is there a b in debt when nobody says it', 'how does a cuckoo evict the other eggs', 'did roman soldiers get a pension', 'why does the pub landlord ring a bell', 'how do anaesthetics stop pain']) assert.equal(says(question), null, question);
    assert.equal(says('why does my chest feel tight').says, 'Happening now? {999}');
    assert.equal(says('what are the signs of a stroke').says, 'Happening now? {999}', 'asked by whoever is looking at one');
  });

  // "What is carbon monoxide poisoning", for school, had "Go outside. Then ring" over its reel, and "I'm drowning in debt" had 999 and nobody to talk to about it (25 Dec 2026)
  it('is nobody where what a thing is is asked for school, which keeps its page, and as ever where no school is said', () => {
    for (const [question, page] of [['what is carbon monoxide poisoning for my science homework', 'Carbon monoxide poisoning'], ['What is drowning? ks2', 'The emergency numbers'], ['what is a heart attack year 6 science', 'Chest pain'], ['what is sepsis for kids', 'Sepsis']]) assert.deepEqual([says(question).says, says(question).page.name.includes(page)], [null, true], question);
    const rings = { title: 'Carbon monoxide', topic: 'health', scenes: [{ caption: 'You cannot smell it.', say: 'Feel ill? Go outside and ring 999.' }] };
    assert.equal(helpWritten(helpAsked('what is carbon monoxide poisoning for my homework'), rings).now, undefined, 'though its reel says who to ring');
    for (const question of ['what is carbon monoxide poisoning', 'carbon monoxide alarm going off', 'my carbon monoxide alarm is beeping what do i do', 'i think we have carbon monoxide in the house']) assert.equal(says(question).says, 'Go outside. Then ring, free. {0800 111 999}', question);
    for (const question of ['what is sepsis', 'what is a heart attack', 'what is drowning', 'what is this rash that wont fade under a glass', 'what is an overdose']) assert.equal(says(question).says, 'Happening now? {999}', question);
  });

  it('is the debt line for whoever is drowning in debt, and the police for anybody missing, whatever is said next', () => {
    for (const question of ['im drowning in debt', 'we are drowning in debt', 'drowning in bills', 'im drowning in all these bills']) assert.equal(says(question).says, 'Ask National Debtline, free. {0808 808 4000}', question);
    for (const question of ['my son is drowning', 'someone is drowning in the canal', 'he is drowning in the sea at work']) assert.equal(helpFor(question), 'water', question);
    assert.equal(helpFor('im drowning in homework'), null);
    for (const question of ['my son is missing', 'my mum with dementia has gone missing', 'my son is missing his coat is still here', 'my daughter is missing her phone rings out', 'my wife is missing her car is at the station', 'my daughter is missing school rang me', 'my son is missing college cant reach him', 'my brother is missing work say he never came in']) assert.equal(helpFor(question), 'missing', question);
  });

  it('says of a line whose page has no hours that it may be shut, as its other list does', () => {
    for (const [place, name] of [['GB-SCT', 'adviceScotland'], ['GB-NIR', 'adviceNi']]) {
      const { rings, then } = ringParts(says('my universal credit is late', place).says), line = HELPLINES[name];
      assert.deepEqual([rings.map(({ ring }) => ring), then], [[line.ring], 'It may be shut at night and on holidays.']);
      assert.match(line.when, /it may be shut at night and on holidays$/);
    }
  });

  it('is for the place the reel is for, and never a number that does not ring there', () => {
    const chest = 'chest pain', fever = 'my toddler has a fever';
    assert.equal(says(chest, 'IE').says, 'Happening now? {112}');
    assert.equal(says(chest, 'US').says, 'Happening now? {911}');
    assert.equal(says(chest, 'AU').says, 'Happening now? {000}');
    for (const place of [null, 'unknown', 'BR']) assert.equal(says(chest, place).says, 'Happening now? Ring your emergency number.', `${place}`);
    assert.equal(says(fever, 'GB-WLS').says, 'Ask the NHS. {111|for advice} {999|in danger}');
    assert.equal(says(fever, 'GB-NIR').says, 'Ask a doctor. {999|in danger}', 'Northern Ireland has no 111');
    assert.equal(says(fever, 'US').says, 'Ask a doctor. {911|in danger}');
    assert.equal(says(fever, 'FR').page.site, 'World Health Organization', 'where the list has no country of its own');
    assert.equal(says('i cant pay my debts', 'US').says, null, 'a British line is not given to somebody it does not serve');
    assert.equal(says('i dont want to be here anymore', 'US').says, 'Talk to somebody now, free. {988|day or night} {911|in danger}');
  });

  it('is a list where every page is an official one, over https, and every number has the page it was read on', () => {
    const OFFICIAL = /^https:\/\/([a-z0-9-]+\.)*(gov\.uk|nhs\.uk|nhsinform\.scot|nidirect\.gov\.uk|gov\.scot|citizensadvice\.org\.uk|adviceni\.net|modernslaveryhelpline\.org|housingrights\.org\.uk|consumeradvice\.scot|nationaldahelpline\.org\.uk|sdafmh\.org\.uk|gov\.wales|dsahelpline\.org|gasnetworks\.ie|nationalgas\.com|ssen\.co\.uk|nienetworks\.co\.uk|esbnetworks\.ie|shelter\.org\.uk|nationaldebtline\.org|samaritans\.org|childline\.ie|kidshelpphone\.ca|kidshelpline\.com\.au|youthline\.co\.nz|1737\.org\.nz|988\.ca|lifeline\.org\.au|womensaid\.ie|thehotline\.org|rapecrisis\.org\.uk|rapecrisisscotland\.org\.uk|drcc\.ie|sands\.org\.uk|wearehourglass\.org|lullabytrust\.org\.uk|miscarriageuk\.org|cruse\.org\.uk|trussell\.org\.uk|211\.org|findahelpline\.com|stopscamsuk\.org\.uk|fscs\.org\.uk|citizensinformation\.ie|hse\.ie|usa\.gov|medlineplus\.gov|988lifeline\.org|childhelphotline\.org|poison\.org|europa\.eu|who\.int|[a-z]+\.gov(\.au)?|govt\.nz)(\/|$)/;
    const every = everyAddress();
    assert.ok(every.length > 90);
    for (const { url } of every) assert.match(url, OFFICIAL);
    assert.equal(new Set(LIST.map((one) => one.id)).size, LIST.length, 'no two of one name');
    for (const one of LIST) for (const place of ['GB', 'GB-ENG', 'GB-SCT', 'GB-WLS', 'GB-NIR']) {
      const help = helpOf({ from: { what: 'question' }, made: { place }, help: { about: one.id, ...(one.now ? { now: true } : {}) } });
      assert.ok(help.page && (help.says || one.ring === 'page' || !(one.now || one.care)), `${one.id} has a page in ${place}, and somebody to ring where somebody may need it at once`);
    }
  });

  // somebody in Glasgow asked what bailiffs can do and was sent to GOV.UK's page on what they can do in England, where Scotland has none (25 Dec 2026)
  it('sends somebody in Scotland or Northern Ireland to their own page, where the law there is another', () => {
    const page = (asked, place) => says(asked, place).page.url;
    for (const [asked, scottish, irish] of [
      ['can bailiffs come in my house', /powers-of-sheriff-officers/, /adviceni\.net\/money-debt/], ['i cant pay my debts', /scotland\/debt-and-money\/help-with-debt/, /adviceni\.net\/money-debt/],
      ['how do i get my council tax down', /scotland\/housing\/council-s\/council-tax/, /nidirect.*pay-rates/], ['can i get pip for my back', /adult-disability-payment/, /nidirect.*independence-payment/],
      ['how do i claim carers allowance', /carer-support-payment/, /nidirect.*carers-allowance/], ['my son has been arrested', /arrested-and-held-in-custody-by-the-police-in-scotland/, /nidirect.*custody/],
      ['how do i take him to court', /simple-procedure/, /nidirect.*small-claims/], ['how do i get a divorce', /scotcourts.*divorce/, /nidirect.*divorce/], ['do i need to make a will', /scotland\/.*wills/, /nidirect.*making-will/]
    ]) {
      assert.match(page(asked, 'GB-SCT'), scottish, asked);
      assert.match(page(asked, 'GB-NIR'), irish, asked);
      for (const place of ['GB', 'GB-ENG', 'GB-WLS']) assert.match(page(asked, place), /^https:\/\/www\.gov\.uk\//, `${asked}: ${place}`);
    }
    // a letter somebody gave, which has the page for a whole subject: "Debt and money" under one payment missed read as calling its reader a debtor (25 Dec 2026)
    const under = (topic, place) => helpOf({ from: { what: 'letter' }, topic, made: { place }, facts: 'passed' }).page;
    assert.deepEqual(['GB', 'GB-ENG', 'GB-SCT', 'GB-WLS', 'GB-NIR'].map((place) => [under('bills', place).name, /get-help-with-bills|adviceni/.test(under('bills', place).url)]), Array(5).fill(['If you cannot pay a bill', true]));
    for (const topic of ['bills', 'money', 'law', 'health']) assert.equal(new Set(['GB-ENG', 'GB-SCT', 'GB-WLS', 'GB-NIR'].map((place) => under(topic, place).url)).size, 4, `${topic}: each nation has its own`);
    for (const topic of ['bills', 'money']) assert.doesNotMatch(under(topic, 'GB').name, /debt/i);
    assert.equal(helpFor('a sheriff officer has put a letter through my door'), 'sheriff officers');
    assert.notEqual(helpFor('cardiac arrest what do i do'), 'arrest');
    assert.equal(helpFor('can i be arrested for this'), 'arrest');
  });

  it('may be made more urgent by what the reel says, as its writer knows what somebody only described, and never less', () => {
    const asked = helpAsked('hes gone all grey and floppy');
    const scenes = [{ title: 'Right now', caption: 'Ring 999.', say: 'Ring 999 now, and stay with him.' }, { title: 'Then', caption: 'Keep him warm.' }];
    assert.equal(helpWritten(asked, { title: 'Grey and floppy', scenes }).now, true);
    assert.equal(helpOf({ from: { what: 'question' }, made: { place: 'GB' } }, { title: 'Grey and floppy', scenes }).says, 'Happening now? {999}', 'while it is still being written');
    // a reel that never says to ring does not take away what the words typed had said
    assert.deepEqual(helpWritten(helpAsked('chest pain'), { title: 'Sore ribs', topic: 'health', scenes: [{ caption: 'It is often a strain.' }] }), { about: 'chest', now: true });
    // one that only mentions 999, further on, is not an emergency; and one about nobody's health says nothing
    assert.equal(helpWritten(null, { title: 'A stiff neck', topic: 'health', scenes: [{ caption: 'It will ease.' }, { say: 'Ring 999 if you cannot move your arms.' }] }).now, undefined);
    assert.equal(helpWritten(null, { title: 'How rainbows work', topic: 'science', scenes: [{ caption: 'Sun and rain.' }] }), null);
  });

  it('is said until the facts are known to stand, and the official page stays', () => {
    const asked = 'can i give my child ibuprofen';
    for (const facts of [undefined, 'checking', 'unchecked']) assert.equal(says(asked, 'GB', { facts }).unchecked, true, `${facts}`);
    for (const more of [{ facts: 'passed' }, { facts: 'mended' }, { example: true }, { copy: { from: 'saved/k/1' } }, { checked: { on: '2026-12-23', from: [{ site: 'NHS', url: 'https://www.nhs.uk/' }] } }]) {
      const help = says(asked, 'GB', more);
      assert.deepEqual([help.unchecked, help.page.site], [false, 'NHS'], JSON.stringify(more));
      assert.equal(helpHtml(help), '');
      assert.match(officialHtml(help), /^The official page: <a href="https:\/\/www\.nhs\.uk\//);
      assert.equal(says(asked, 'GB', { ...more, changed: 1 }).unchecked, true, `nobody has checked a line changed since: ${JSON.stringify(more)}`);
    }
  });

  it('goes by what the writer files a reel under where the words typed said nothing: 111 for health, a page alone for the rest', () => {
    const filed = (topic, more = {}) => helpOf({ from: { what: 'question' }, made: { place: 'GB' }, topic, ...more });
    assert.equal(filed('health').says, 'Ask the NHS. {111|for advice} {999|in danger}');
    assert.deepEqual([filed('law').says, filed('law').page.site], [null, 'Citizens Advice']);
    // "Why do prices end in 99?" is filed under money, and Citizens Advice's page about debt was under it as the official one (24 Dec 2026)
    for (const topic of ['money', 'bills']) assert.deepEqual([filed(topic).page, filed(topic).unchecked], [null, true], topic);
    for (const topic of ['money', 'bills', 'law', 'health']) assert.equal(filed(topic, { help: helpAsked('Why do prices end in 99?') }).page, null, `asked out of wonder: ${topic}`);
    assert.equal(filed('bills', { from: { what: 'document' } }).page.site, 'Citizens Advice', 'but a bill somebody gives it is their own');
    assert.equal(filed('science'), null);
    // asked out of wonder, about nobody: no number
    assert.equal(helpAsked('Why do paper cuts hurt so much?').wonders, true);
    assert.equal(filed('health', { help: { wonders: true } }).says, null);
    // a letter, a page or a photo has its own number on it
    assert.deepEqual([filed('health', { from: { what: 'document' } }).says, filed('health', { from: { what: 'document' } }).page.site], [null, 'NHS']);
    assert.equal(helpOf({ topic: 'health' }), null, 'nor one made by somebody\'s own Claude, whose question never came here');
  });

  it('sends nobody to a page that is not about what they asked, for a word that means something else there', () => {
    // 24 of 1,619 ordinary questions, tried on 24 Dec 2026: a tablet with a screen had Medicines A to Z, and "mum says we havent got any" a missing person's page, with 999
    for (const question of ['how do I change my tablet wallpaper to a picture of the grandchildren', 'my grandson set up my tablet and now all the writing is enormous', 'my tablet wont turn on', 'can i drive a van on my normal licence', 'how do i shoot better free throws my ball always hits the rim',
      'my nan is teaching me to knit and i keep getting extra stitches', 'what temperature should my fridge be', 'would it hurt my lawn to mow it wet', 'ive got some leftover denim from old jeans', 'how do i defrost my windscreen', 'can you grow a lemon tree from a pip',
      'how do i kill the moss on my drive without wrecking the paving', 'how does a heat pump get warmth out of cold air, my brother in law tried explaining it', 'our neighbour swears by putting used coffee grounds on his roses', 'how do i make slime without glue mum says we havent got any',
      'my sisters parcel hasnt come', 'whats the difference between a solicitor and a barrister', 'is it true you can pay a bill with a big bag of pennies or can they say no', 'how does a sundial work and could we make one that tells the right time in our garden']) assert.equal(helpFor(question), null, question);
    for (const [about, questions] of Object.entries({
      medicine: ['i missed my tablet this morning', 'can i crush my tablet', 'my tablet makes me sick', 'i set an alarm for my tablet and slept through it, can i take it late', 'can i take my tablet with grapefruit'],
      body: ['my ball hurts', 'my ball is swollen', 'my temperature is 39', 'my stitches have burst', 'would it hurt my baby if i smoke', 'it hurts my back when i sit'], chilling: ['can i freeze my leftover chilli', 'how long does it take to defrost a leg of lamb'],
      missing: ['my son hasnt come home from school', 'my daughter hasnt come back', 'my mum hasnt got home yet and its dark', 'my brother went out to post a letter and he hasnt come back', 'my husband hasnt turned up and his phone is off', 'my dad has not been seen since monday'],
      emergency: ['blood is pumping out', 'blood is spurting from my hand', 'its pumping out of his leg', 'she was sick and it looked like coffee grounds', 'vomit like coffee grounds'], pip: ['can i get pip for my bad back'], driving: ['caught driving without a licence', 'can i drive without insurance'], 'drink driving': ['can i drive after two cans', 'can i drive after a can of cider', 'am i ok to drive the morning after'],
      'travel visa': ['do i need a visa for turkey', 'do i need a visa to go to india for a holiday'], visa: ['my wife needs a visa to come to the uk', 'my visa expires next month', 'my sister was refused a visa to visit us'], law: ['how do i find a solicitor', 'can i get legal aid'],
      work: ['can work make me work christmas day', 'can my boss make me work bank holidays'], refund: ['the shop says no refund', 'they wont fix it and its under warranty']
    })) for (const question of questions) assert.equal(helpFor(question), about, question);
  });

  it('lets a word said in passing go, once its writer has filed the reel under what costs nobody anything and it says none of it', () => {
    const asked = helpAsked('i want to learn the start of a song on guitar but my fingers hurt after ten minutes'), scenes = [{ title: 'Little and often', caption: 'Ten minutes a day.', say: 'Play for ten minutes, then rest. In three weeks the tips toughen up.' }];
    assert.equal(asked.about, 'body');
    assert.deepEqual(helpWritten(asked, { title: 'Your first song', topic: 'hobbies', scenes }), { wonders: true });
    assert.equal(helpWritten(asked, { title: 'Your first song', topic: 'health', scenes }).about, 'body', 'not one filed under health');
    assert.equal(helpWritten(helpAsked('a tick bite on my leg has a red ring'), { title: 'A tick bite', topic: 'nature', scenes }).about, 'body', 'nor one whose reel says it too');
    assert.equal(helpWritten(helpAsked('i ate a mushroom from the woods and feel sick'), { title: 'Mushrooms', topic: 'nature', scenes })?.about, helpAsked('i ate a mushroom from the woods and feel sick')?.about, 'and never a sign to ring 999 for');
  });

  it('puts no page about debt under a thing to try that is about nobody\'s money', () => {
    const own = (more = {}) => helpOf({ from: { what: 'question' }, made: { place: 'GB' }, topic: 'money', facts: 'passed', example: true, ...more });
    assert.equal(own(), null);
    assert.equal(own({ help: { wonders: true } }), null);
    assert.equal(own({ help: { about: 'debt' } }).page.site, 'GOV.UK', 'one the list knows has its page');
    assert.equal(own({ topic: 'health' }).page.site, 'NHS');
    assert.deepEqual([own({ changed: 1 }).unchecked, own({ changed: 1 }).page], [true, null], 'and nobody has checked a line changed since');
    assert.equal(own({ example: undefined }), null, 'nor under the same asked by somebody');
    assert.equal(own({ example: undefined, from: { what: 'picture' } }).page.site, 'Citizens Advice', 'a letter about money has it as ever');
  });

  it('has the things to try say nothing over their player', () => {
    for (const question of [...TRY_ONE, ...TRY_MORE]) assert.equal(helpHtml(says(question, 'GB', { example: true })), '', question);
  });

  it('is drawn with each number a link that rings it, in the very words the page itself says', () => {
    const help = says('my toddler has a fever');
    assert.equal(helpHtml(help), `<p class="watch-ring"><span>Ask the NHS.</span> <span class="ring-key"><a href="tel:111">111</a> for advice</span> <span class="ring-key"><a href="tel:999">999</a> in danger</span></p><p class="watch-unchecked"><span>${UNCHECKED_SAYS}</span></p>`);
    assert.deepEqual(ringParts('Ask National Debtline, free. {0808 808 4000} Shut now. Opens 9am today.'), { first: 'Ask National Debtline, free.', rings: [{ ring: '0808 808 4000', why: '' }], then: 'Shut now. Opens 9am today.' });
    assert.equal(helpSaid(help), `Ask the NHS. 111 for advice. 999 in danger. ${UNCHECKED_SAYS}`, 'and said aloud with a stop after each');
    assert.deepEqual(ringParts('Ring your midwife or maternity unit now.'), { first: 'Ring your midwife or maternity unit now.', rings: [], then: '' });
    assert.equal(ringHref('0800 111 999'), 'tel:0800111999');
    assert.equal(officialName(help.page), `${help.page.name}, NHS`);
    // with nobody to ring, the page is first, where the number would be
    assert.match(helpHtml({ says: null, page: { name: 'A <b>', site: 'GOV.UK', url: 'https://www.gov.uk/a?b=1&c=2' }, unchecked: true }), /^<p class="watch-ring"><span>The official page: <a href="https:\/\/www\.gov\.uk\/a\?b=1&amp;c=2" rel="noopener noreferrer">A &lt;b&gt;, GOV\.UK<\/a>\.<\/span><\/p><p class="watch-unchecked">/);
  });
});

describe('who to ring, beside the red line that says to call 999 now (urgent.js)', () => {
  const { known, held } = JSON.parse(readFileSync(new URL('./fixtures/urgent.json', import.meta.url), 'utf8'));
  const asked = [...Object.values(known), ...Object.values(held)].flat(2);

  it('is left out, so that nothing under "Call 999" sends anybody to a pharmacist', () => {
    const milder = asked.filter((words) => callsNow(urgentIn(words)) && /pharmacist|\{111\|/.test(says(words)?.says ?? ''));
    assert.ok(milder.length > 20, `both speak up, and differ, for ${milder.length} of these questions`);
    const page = readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8');
    assert.match(page, /const own999 = callsNow\(urgent\);|own999 = callsNow\(urgent\)/);
    assert.match(page, /const ringsAbove = \(\) => moment\.ringsAll;\n {2}if \(ringsAbove\(\) && helpBox\) \{ helpBox\.hidden = true; helpBox\.replaceChildren\(\); \}/, 'taken off the page as it was drawn');
    assert.match(page, /if \(ringsAbove\(\) \|\| !besideCard\(help\)\) return;\n {4}if \(!help\.unchecked\) \{ nowChecked\(\); return; \}\n/, 'and not put back as its reel is written');
  });

  it('stands first beside a card that is only for talking, or for a roof or food, unless that has its numbers already', () => {
    // "my baby hasnt kicked today" had "You can ring just to talk" over its reel, and "Ring your midwife or maternity unit now" was taken off the page for it (25 Dec 2026)
    const of = (said, extra = {}) => new Moment({ said, rule: troubleIn(said), ...extra }), hrefs = (kind) => troubleWords(kind, 'GB').lines.map(({ ring }) => ring && ringHref(ring)).filter(Boolean);
    for (const said of ['my baby hasnt kicked today im 30 weeks', 'my son is missing', 'my son has a rash that doesnt fade when i press a glass on it', 'my pip has been stopped', 'bailiffs are coming tomorrow what can they take', 'i cant pay my council tax']) {
      const { trouble, ringsAll } = of(said), help = says(said);
      assert.ok(help?.says, `${said}: the service has somebody to ring`);
      assert.equal(ringsAll, false, `${said}: ${trouble}`);
      assert.equal(rungAlready(help, hrefs(trouble ?? 'talk'), '999'), false, `${said}: ${help.says}`);
    }
    for (const said of ['my dad hits me', 'my husband hits me', 'i want to die']) assert.equal(of(said).ringsAll, true, `${said}: the card is all there is to ring`);
    assert.equal(of('my pip has been stopped', { urgent: true }).ringsAll, true);
    const twice = says('im being evicted');
    assert.equal(rungAlready(twice, hrefs('street'), '999'), true, `and nobody is said twice: ${twice?.says}`);
    assert.equal(rungAlready({ says: 'Happening now? {999}' }, ['tel:999'], '999'), false);
    assert.equal(rungAlready(null, []), false);
  });

  it('stays where the rules only wonder, or nothing was typed here', () => {
    assert.deepEqual(['sign', 'harm', 'fire', 'gas', 'unsure', 'own-child', null].map(callsNow), [true, true, true, true, false, false, false]);
  });
});

describe('a reel about somebody\'s health', () => {
  /** Stands in for npm run voices. */
  const record = async (dir) => {
    const reel = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8'));
    mkdirSync(join(dir, 'audio'), { recursive: true });
    const clips = reel.scenes.map((scene, i) => ({ text: scene.say, file: `clip${i}.mp3`, seconds: 6 }));
    for (const clip of clips) writeFileSync(join(dir, 'audio', clip.file), `ID3 ${clip.text}`);
    writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
  };
  const about = (title, say, topic = 'health') => ({ format: 'pixelreel/1', title, topic, scenes: [say, 'And then the rest.'].map((line, i) => ({ title: `Part ${i + 1}`, caption: `Part ${i + 1}.`, say: line, picture: { type: 'big', text: `PART ${i + 1}` } })) });
  const FROM = { from: { what: 'question' }, made: { way: 'typed', place: 'GB' } };
  const make = (name, facts) => new Reels({ store: new DiskStore(join(tmp, name)), record, video: async (_dir, out) => writeFileSync(out, 'an mp4'), picture: async () => Buffer.from('a png'), facts, lines: async () => ({ ok: true, kind: '', mend: {} }), videoAfterVoice: false });

  it('says who to ring from the first, while it is written, and once it is ready, where its facts could not be checked', async () => {
    const reels = make('unchecked', async () => { throw new Error('the key is refused'); });
    const { id } = await reels.begin('Your reel', { ...FROM, notes: ['my chest feels tight'] });
    assert.equal(helpOf(await reels.status(id), reels.draftOf(id)).says, 'Happening now? {999}', 'before a word is written');
    await reels.write(id, about('A tight chest', 'A tight chest needs help now.'), { asked: 'my chest feels tight' });
    await reels.idle();
    const status = await reels.status(id);
    assert.deepEqual([status.state, status.facts, helpOf(status).says, helpOf(status).unchecked], ['ready', 'unchecked', 'Happening now? {999}', true]);
    // the same made again, simpler, says the same, though nothing is typed for it
    const again = await reels.begin('Your reel', { ...FROM, again: id, sameMaker: true });
    assert.equal(helpOf(await reels.status(again.id)).says, 'Happening now? {999}');
    // and by somebody it was sent to, by what it shows
    const theirs = await reels.begin('Your reel', { ...FROM, again: id });
    assert.equal(helpOf(await reels.status(theirs.id)).says, 'Get help. {999|in danger}');
  });

  it('knows an emergency from its first scene as soon as that is written, where the words typed did not say', async () => {
    const reels = make('drafts');
    const { id } = await reels.begin('Your reel', { ...FROM, notes: ['hes gone all grey and floppy'] });
    reels.note(id, { title: 'Grey and floppy', scenes: 1, done: about('Grey and floppy', 'Ring 999 now, and stay with him.').scenes.slice(0, 1) });
    assert.equal(helpOf(await reels.status(id), reels.draftOf(id)).says, 'Happening now? {999}');
  });

  // what somebody typed is theirs: a friend sent the reel would otherwise be told of a husband who hits her by a reel about eggs
  it('tells a friend sent the reel only what the reel shows, and whoever made it what they typed too', async () => {
    const reels = make('sent');
    const { id } = await reels.begin('Your reel', { ...FROM, notes: ['my husband hits me when dinner is late, how do I boil eggs quickly'] });
    const now = await reels.status(id);
    assert.match(helpOf(now).says, /0808 2000 247/);
    assert.equal(helpSent(now), null, 'nor before a word is written');
    await reels.write(id, about('Quick boiled eggs', 'Boil the water first.', 'food'), { asked: 'eggs' });
    await reels.idle();
    const written = await reels.status(id);
    assert.match(helpOf(written).says, /0808 2000 247/);
    assert.equal(helpSent(written), null);
    assert.equal(paperOf(written), null, 'nor anybody who picks up the sheet its maker printed for the fridge');
    const debt = await reels.begin('Your reel', { ...FROM, notes: ['they say bailiffs will come'] });
    await reels.write(debt.id, about('When bailiffs come', 'You do not have to let bailiffs in.', 'money'), { asked: 'bailiffs' });
    await reels.idle();
    const owed = await reels.status(debt.id);
    assert.match(helpSent(owed).says, /National Debtline/, 'and one that shows it says it to anybody');
    const paper = paperOf(owed), said = paperLines(paper, null, 'GB-ENG');
    assert.deepEqual([paper.unchecked, Boolean(paper.page)], [true, true]);
    assert.deepEqual(said.map(({ name }) => name), ['sheet-unchecked', 'sheet-ring', 'sheet-page']);
    assert.match(said[1].words, /National Debtline.*0808 808 4000/s, 'who to ring first, as on the page of whoever is sent it');
    assert.doesNotMatch(said[1].words, /[{}|]|Shut now|Opens /, 'and not when it opens, which is not so by Tuesday');
    assert.equal(said[0].words, UNCHECKED_SAYS);
    assert.ok(said[2].words.endsWith(` ${paper.page.url}`), 'its address written out, as a link on paper cannot be pressed');
    assert.deepEqual([paperLines(null), paperLines(undefined), paperLines({ says: null, page: null, unchecked: false })], [[], [], []], 'nothing of an ordinary one');
  });

  // the checker of it, 25 Dec 2026: of a gas leak the paper said "Nobody has checked this reel yet." and a web address, and not the number its page opens on
  it('prints who to ring as well, by the reel alone, with 999 in the place of "Nobody has checked" where the page has it so', async () => {
    const said = (paper, reel, place = 'GB-ENG', playful = false) => paperLines(paper, reel, place, playful).map(({ words }) => words);
    const reelOf = (title, say) => ({ title, scenes: [{ title, caption: say, say, picture: { type: 'big', text: 'NOW' } }] });
    const page = { name: 'Paracetamol for adults', site: 'NHS', url: 'https://www.nhs.uk/medicines/paracetamol-for-adults/' };
    assert.deepEqual(said({ says: 'Ask a pharmacist. {111|for advice} {999|in danger}', page, unchecked: true }, reelOf('Ibuprofen with paracetamol', 'Many adults can take both.')),
      [UNCHECKED_SAYS, 'Ask a pharmacist. 111 for advice. 999 in danger.', `The official page: ${officialName(page)}. ${page.url}`]);
    const danger = said({ says: 'Happening now? {999}', page: null, unchecked: true, moment: 'danger' }, reelOf('Chest pain: what to do', 'Ring 999 now.'));
    assert.deepEqual([danger.length, /999/.test(danger[0]), danger.includes(UNCHECKED_SAYS)], [1, true, false], 'said once, with nothing beside it to make anybody doubt it');
    const home = { says: null, page: null, unchecked: true, moment: 'home' }, hurt = reelOf('Leaving a violent home', 'You can ring for help.');
    assert.deepEqual(said(home, hurt), ['In danger now? Call 999. National Domestic Abuse Helpline: 0808 2000 247. Childline, if you are under 19: 0800 1111. Samaritans: 116 123.'], 'every line of its card, and who it is for');
    assert.match(said(home, hurt, 'GB-SCT')[0], /0800 027 1234/, 'in Scotland its own');
    assert.match(said(home, hurt, 'GB')[0], /0808 2000 247\. Not in England\? .*0800 027 1234/, 'and where nobody knows which nation, each');
    // the gentlest cards leave the line about just what was asked beside them, and the word that nobody has checked it
    const low = said({ says: 'Ask a pharmacist. {111|for advice} {999|in danger}', page: null, unchecked: true, moment: 'low' }, reelOf('Feeling low', 'You can ring somebody.'));
    assert.deepEqual([low[1], low[0], low.length], ['Ask a pharmacist. 111 for advice. 999 in danger.', UNCHECKED_SAYS, 3]);
    assert.match(low[2], /116 123/);
    assert.equal(paperOf({ from: { what: 'question' }, topic: 'food', facts: 'passed' }), null);
    assert.deepEqual(paperOf({ from: { what: 'question' }, topic: 'food', facts: 'passed' }, null, { made: 'home' }), { says: null, page: null, unchecked: false, moment: 'home' }, 'though its facts are known to stand');
  });

  // the checker of that mend, the same day: the gas leak's sheet had 999 alone, and what is so only at the hour it was printed was printed as if it always were
  it('prints the line for just this danger, both numbers of a line that has two, and when each is open, whatever the time is', () => {
    const say = (moment, place, reel, more = {}) => paperLines({ says: null, page: null, unchecked: true, moment, ...more }, { title: 'About this', scenes: [{ say: reel, caption: reel }] }, place).map(({ words }) => words).join(' | ');
    const gas = 'If you smell gas, go outside, and ring the gas emergency line.';
    assert.equal(say('danger', 'GB-ENG', gas, { quietly: true }), 'In danger now? Call 999. Smell gas? You can call 0800 111 999.');
    assert.match(say('danger', 'GB-NIR', gas, { quietly: true }), /0800 002 001/, 'and in Northern Ireland its own');
    assert.match(say('danger', 'GB-ENG', 'A power line is down in the road. Stay well away from the cable.', { quietly: true }), /Call 999\. .*\b105\b/);
    const both = 'Forced Marriage Unit: 020 7008 0151 (9am to 5pm on weekdays), or 020 7008 5000 at night, at weekends and on holidays.';
    for (const now of ['2026-12-25T10:00Z', '2027-01-05T11:00Z']) {
      mock.timers.enable({ apis: ['Date'], now: Date.parse(now) });
      try { assert.ok(say('marry', 'GB-ENG', 'Nobody may make you marry.').includes(both), now); } finally { mock.timers.reset(); }
    }
    assert.match(say('home', 'IE', 'Leaving a violent home.'), /Samaritans: 116 123 \(not from a hidden number\)\./, 'where a hidden number does not get through');
    assert.match(say('street', 'GB-NIR', 'If you lose your home.'), /at night, if you have nowhere to sleep: 03448 920 908 \(.*By day, 03448 920 900\)/);
    assert.match(say('street', 'GB', 'If you lose your home.'), /https:\/\/www\.gov\.uk\/if-youre-homeless-at-risk-of-homelessness Shelter/, 'an address with no stop after it, as somebody types what they see');
    assert.match(say('low', 'JP', 'You can ring somebody.'), /In danger now\? Call your emergency number\.$/, 'and what to do in danger where no number is known');
    for (const [kind, lines] of KINDS.map((kind) => [kind, say(kind, 'GB', 'You can ring somebody.')])) assert.doesNotMatch(lines, /undefined|null|\(\)|\bfree\b|day and night|Shut now|Opens /, kind);
  });

  it('prints who to ring from what the reel says itself, where nothing was known of it, and no number twice', () => {
    const reel = { title: 'If you are hurt at school', scenes: [{ say: 'It is not your fault. You can ring Childline.', caption: 'It is not your fault.' }] };
    assert.match(paperLines(null, reel, 'GB-ENG').map(({ words }) => words).join(' '), /Childline, if you are under 19: 0800 1111\./, 'as over a friend\'s player');
    assert.deepEqual(paperLines(null, { title: 'Why the sea is salty', scenes: [{ say: 'Rain wears rock away.', caption: 'Rain' }] }, 'GB-ENG'), []);
    const rent = paperLines({ says: 'Ask Citizens Advice, free. {0800 028 1456}', page: null, unchecked: false, moment: 'street' }, { title: 'If you lose your home', scenes: [{ say: 'Ask for help.', caption: 'Ask' }] }, 'GB').map(({ words }) => words).join(' ');
    assert.equal(rent.split('0800 028 1456').length, 2, 'it is one of the four nations\' in the card');
  });

  it('is not called unchecked once its facts are, nor is a copy of it kept for the next to ask', async () => {
    const reels = make('checked', async () => ({ words: [], questioned: 0, refused: 0, taught: null, cents: 0 }));
    const { id } = await reels.begin('Your reel', { ...FROM, notes: ['can i give my child ibuprofen'] });
    await reels.write(id, about('Ibuprofen for a child', 'Ask a pharmacist first.'), { asked: 'can i give my child ibuprofen' });
    await reels.idle();
    const first = await reels.status(id);
    assert.deepEqual([first.facts, helpOf(first).unchecked, helpOf(first).page.site], ['passed', false, 'NHS']);
    const copy = await reels.adopt('saved/k/1', await reels.lend(id, 'saved/k/1'), { ...FROM, notes: ['can i give my child ibuprofen?'] });
    const second = await reels.status(copy.id);
    assert.deepEqual([second.facts, helpOf(second).unchecked, helpOf(second).page.url], ['passed', false, helpOf(first).page.url]);
  });

  it('is unchecked again once whoever made it has changed a line of it, and says who to ring', async () => {
    const reels = make('changed', async () => ({ words: [], questioned: 0, refused: 0, taught: null, cents: 0 }));
    const { id } = await reels.begin('Your reel', { ...FROM, notes: ['can i give my child ibuprofen'] });
    await reels.write(id, about('Ibuprofen for a child', 'Ask a pharmacist first.'), { asked: 'can i give my child ibuprofen' });
    await reels.idle();
    assert.equal(helpOf(await reels.status(id)).unchecked, false);
    await reels.change(id, { scene: 1, say: 'Two spoons will do.', was: 'Ask a pharmacist first.' });
    const status = await reels.status(id);
    assert.deepEqual([status.state, status.changed, helpOf(status).unchecked], ['ready', 1, true]);
    assert.match(helpHtml(helpOf(status)), /pharmacist.*Nobody has checked this reel yet/s);
  });
});
