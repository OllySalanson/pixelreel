import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { everyAddress, helpAsked, helpFor, helpOf, helpSent, helpWritten, LIST } from '../service/official.mjs';
import { Reels } from '../service/reels.mjs';
import { helpHtml, officialHtml, TRY_MORE, TRY_ONE } from '../service/site.mjs';
import { DiskStore } from '../service/store.mjs';
import { callsNow, helpSaid, officialName, ringHref, ringParts, UNCHECKED_SAYS } from '../site/js/official.js';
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
    const OFFICIAL = /^https:\/\/([a-z0-9-]+\.)*(gov\.uk|nhs\.uk|nhsinform\.scot|nidirect\.gov\.uk|gov\.scot|citizensadvice\.org\.uk|adviceni\.net|modernslaveryhelpline\.org|housingrights\.org\.uk|consumeradvice\.scot|nationaldahelpline\.org\.uk|sdafmh\.org\.uk|gov\.wales|dsahelpline\.org|gasnetworks\.ie|nationalgas\.com|ssen\.co\.uk|nienetworks\.co\.uk|esbnetworks\.ie|shelter\.org\.uk|nationaldebtline\.org|samaritans\.org|childline\.ie|kidshelpphone\.ca|kidshelpline\.com\.au|youthline\.co\.nz|1737\.org\.nz|988\.ca|lifeline\.org\.au|womensaid\.ie|thehotline\.org|rapecrisis\.org\.uk|rapecrisisscotland\.org\.uk|drcc\.ie|sands\.org\.uk|miscarriageuk\.org|cruse\.org\.uk|trussell\.org\.uk|211\.org|findahelpline\.com|stopscamsuk\.org\.uk|fscs\.org\.uk|citizensinformation\.ie|hse\.ie|usa\.gov|medlineplus\.gov|988lifeline\.org|childhelphotline\.org|poison\.org|europa\.eu|who\.int|[a-z]+\.gov(\.au)?|govt\.nz)(\/|$)/;
    const every = everyAddress();
    assert.ok(every.length > 90);
    for (const { url } of every) assert.match(url, OFFICIAL);
    assert.equal(new Set(LIST.map((one) => one.id)).size, LIST.length, 'no two of one name');
    for (const one of LIST) for (const place of ['GB', 'GB-ENG', 'GB-SCT', 'GB-WLS', 'GB-NIR']) {
      const help = helpOf({ from: { what: 'question' }, made: { place }, help: { about: one.id, ...(one.now ? { now: true } : {}) } });
      assert.ok(help.page && (help.says || one.ring === 'page' || !(one.now || one.care)), `${one.id} has a page in ${place}, and somebody to ring where somebody may need it at once`);
    }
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
    assert.deepEqual([filed('money').says, filed('money').page.site, filed('law').page.site], [null, 'Citizens Advice', 'Citizens Advice']);
    assert.equal(filed('science'), null);
    // asked out of wonder, about nobody: the page, and no number
    assert.equal(helpAsked('Why do paper cuts hurt so much?').wonders, true);
    assert.equal(filed('health', { help: { wonders: true } }).says, null);
    // a letter, a page or a photo has its own number on it
    assert.deepEqual([filed('health', { from: { what: 'document' } }).says, filed('health', { from: { what: 'document' } }).page.site], [null, 'NHS']);
    assert.equal(helpOf({ topic: 'health' }), null, 'nor one made by somebody\'s own Claude, whose question never came here');
  });

  it('puts no page about debt under a thing to try that is about nobody\'s money', () => {
    const own = (more = {}) => helpOf({ from: { what: 'question' }, made: { place: 'GB' }, topic: 'money', facts: 'passed', example: true, ...more });
    assert.equal(own(), null);
    assert.equal(own({ help: { wonders: true } }), null);
    assert.equal(own({ help: { about: 'debt' } }).page.site, 'GOV.UK', 'one the list knows has its page');
    assert.equal(own({ topic: 'health' }).page.site, 'NHS');
    assert.deepEqual([own({ changed: 1 }).unchecked, own({ changed: 1 }).page], [true, null], 'and nobody has checked a line changed since');
    assert.equal(own({ example: undefined }).page.site, 'Citizens Advice', 'the same asked by somebody has it as ever');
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
    assert.match(page, /const ringsAbove = \(\) => own999 \|\| Boolean\(\(moment\.trouble && !moment\.quietly\) \|\| moment\.danger\);\n {2}if \(ringsAbove\(\) && helpBox\) \{ helpBox\.hidden = true; helpBox\.replaceChildren\(\); \}/, 'taken off the page as it was drawn');
    assert.match(page, /if \(ringsAbove\(\)\) return;\n {4}const unchecked = /, 'and not put back as its reel is written');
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
    const debt = await reels.begin('Your reel', { ...FROM, notes: ['they say bailiffs will come'] });
    await reels.write(debt.id, about('When bailiffs come', 'You do not have to let bailiffs in.', 'money'), { asked: 'bailiffs' });
    await reels.idle();
    assert.match(helpSent(await reels.status(debt.id)).says, /National Debtline/, 'and one that shows it says it to anybody');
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
