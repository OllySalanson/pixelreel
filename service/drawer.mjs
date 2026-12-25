// Draws the pictures a reel names that nobody has yet, while Peter records (docs/bank.md), only
// where PIXELREEL_DRAW=1 asks for it: since 16 Dec 2026 nothing is drawn while a visitor waits,
// and a thing the bank lacks is a fair stand-in or a plain card and goes on the list of pictures
// wanted (wanted.mjs). As it was, a thing the bank lacked was drawn then and there:
// Claude draws it in the house style, a second Claude is shown it without its name and says
// what it is, and one that was not known is drawn again, told what it was taken for. A thing
// nobody could name from a picture alone (an ion, an idea) is shown to the second Claude with
// its name instead, to say whether it is a fair picture of it. A picture that was known
// without its name joins the bank for every later reel (keptBank in bank.mjs). It costs
// a few cents a picture on the service's Claude key, so it is bounded twice: so many pictures
// a reel (DRAW), and so many a day (perDay).
import { THINGS } from '../src/library.js';
import { PALETTE } from '../src/palette.js';
import { DRAWN_MAX } from '../src/stage.js';
import { namesIt, pictureFaults, trimmed } from './bank.mjs';
import { keptSays, keptToHand, tokensIn } from './cached.mjs';
import { askWhole, centsOf } from './costs.mjs';
import { claudeClient } from './libraries.mjs';
import { replyJson } from './try.mjs';
import { DayCap } from './limits.mjs';

/**
 * How every reel's missing pictures are drawn: one way, chosen by nobody (16 Dec 2026: with
 * the bank, and the blind test saying how hard to draw, there is no Low, Medium or High). How
 * hard Claude thinks over a drawing (`effort`), how many times one nobody knew is drawn again
 * (`again`), how many pictures one reel may have drawn (`most`), and how long a reel waits for
 * them before it may be played (`wait`, in seconds): each picture once it is checked, known by
 * somebody shown it without its name or else drawn again, told what it was taken for, so a
 * picture still being checked when the wait is up keeps its card until the finished reel (an
 * ion once shown before its check was taken for "a lion", flow round 1216c). Claude Sonnet
 * thinking hard, with two more goes, drew what was liked best in a blind test of nine ways to
 * draw (the effort lab, 15 Dec 2026): more goes mattered more than more thought, and one go more
 * was too few. Every picture that is known is kept in the bank for the next reel.
 */
export const DRAW = { effort: 'high', again: 2, most: 6, wait: 20 };

/** What the drawer is told of a thing with less room where it stands than the widest drawing may take (roomFor in layout.mjs). */
const ROOM = 'Draw it at most {room} letters across, to fit beside the other things in its scene.';

/** The most other names the drawer may give a thing it draws ("also"), each of at most so many words. */
const ALSO_MAX = 4, ALSO_WORDS = 3;

/** Words that say what any drawing is, not what it shows: another name made of only these names nothing ("blue icon"). */
const VAGUE = new Set(['icon', 'symbol', 'sign', 'picture', 'image', 'drawing', 'pixel', 'art', 'thing', 'object', 'shape', 'logo', 'emoji', 'graphic', 'illustration', 'cartoon', 'item', 'a', 'an', 'the', 'of', 'with', 'and',
  'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'brown', 'black', 'white', 'grey', 'gray', 'gold', 'golden', 'silver', 'big', 'small', 'little', 'round', 'square']);

/**
 * The other names the drawer gave a thing ("also"): plain, each of a few words, at most
 * ALSO_MAX, and none made only of words any drawing could be called (VAGUE), so that a look
 * that says "a blue icon" names nothing.
 */
export function alsoNames(also) {
  if (!Array.isArray(also)) return [];
  const plain = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(an?|the) /, '');
  const names = also.filter((one) => typeof one === 'string').map(plain)
    .filter((one) => one && one.split(' ').length <= ALSO_WORDS && one.split(' ').some((word) => !VAGUE.has(word)));
  return [...new Set(names)].slice(0, ALSO_MAX);
}

/** The library's drawings the drawer is shown, to match. */
const EXAMPLES = ['letter', 'kettle', 'guitar', 'gas-meter', 'laptop', 'tree', 'piggy-bank'];

/** What the drawer is told: the palette, the style and the library's drawings. The same for every picture, so the Claude API can keep it to hand. */
export function drawerSystem() {
  const examples = EXAMPLES.map((name) => `${name}: ${JSON.stringify({ rows: THINGS[name].rows, ...(THINGS[name].colours ? { colours: THINGS[name].colours } : {}) })}`);
  return `You draw pixel art for Pixel Reel: things that stand on a little stage in short explainer cartoons, each shown with a short label under it. A drawing is rows of letters, one letter a pixel, drawn three screen pixels to one of its own.

The letters: ${Object.entries(PALETTE).map(([k, v]) => `${k} ${v}`).join(', ')}, and "." for see-through. For a colour the palette lacks, add "colours": { "letter": "#rrggbb" }, under a letter the palette does not use, four at most.

The style, the same for every drawing:
- Outlined in k (black), one pixel thick, all the way round, with flat colours inside and a little shading in the darker shade of the same colour.
- Known at a glance from its shape alone: seen from the side or the front, the way a child's picture book would draw it.
- Big and simple: 14 to 24 letters across and 10 to 22 down for most things, up to ${DRAWN_MAX.cols} by ${DRAWN_MAX.rows} for something long or tall, never smaller than 8 by 8. Few clear parts, not fine detail.
- Every row the same length, standing on its bottom row, with no empty row or column at any edge.
- No words, letters or numbers in it, and no face on a thing that has none. An animal has an eye and faces left.

Some of the library's drawings, to match:
${examples.join('\n')}

Reply with one JSON object and nothing else: { "rows": [...], "colours": { } (only if you added letters), "says": "what it is, in a few plain words", "also": ["another name", ...], "named": true or false }. "named" says whether somebody shown a good drawing of the thing, and not told what it is, would say its name: true for a kettle, a fox or a volcano; false for a thing a drawing can only stand for, such as an ion, an atom's charge, a feeling or an idea. "also" is up to ${ALSO_MAX} other things, in a word or two each, that somebody shown a good drawing of it might fairly call it instead: another name for the same thing, or the picture everybody draws for it (for a message: speech bubble, envelope; for a sofa: couch). Never a word for any drawing, such as icon, symbol or shape, nor a near thing that is not it. [] when there are none.

Draw only plain, generic things. If you are asked for a brand, a logo, a product by its maker's name, a character from a film, game, book or cartoon, or anything cruel or not fit for a child to see, draw nothing and reply { "no": "why not, in a few words" }.
People are never drawn here, because Pixel Reel draws each person as who they are. If you are asked for a person of any kind (a farmer, a king, a child, somebody by name), draw nothing and reply { "no": "person" }. A figure that is not a person (a statue, a scarecrow, a snowman, an astronaut in a suit) is drawn so that no skin shows.`;
}

/** What whoever looks at a drawing without its name is asked. */
const ASK_BLIND = 'What is this pixel-art drawing of? Answer in four words at most, and nothing else.';

/**
 * What whoever looks at a drawing of a thing nobody could name from a picture alone is asked, told what it is (`{what}`):
 * asked "what is this?", a looker took a fair drawing of an ion for a coin, and the drawing made again, told so, was marked
 * worse than the first (flow round 1216d).
 */
const ASK_FAIR = 'Is this pixel-art drawing a fair picture of {what}? Answer yes, or no and what is wrong with it, in ten words at most, and nothing else.';

/** A drawing as a PNG, big, on a pale card, for the look without its name. */
async function png(picture, scale = 6) {
  const { createCanvas } = await import('@napi-rs/canvas');
  const cols = picture.rows[0].length, c = createCanvas(cols * scale + 40, picture.rows.length * scale + 40), g = c.getContext('2d');
  g.fillStyle = '#dfe7ee';
  g.fillRect(0, 0, c.width, c.height);
  picture.rows.forEach((row, j) => [...row].forEach((letter, i) => {
    if (letter === '.') return;
    g.fillStyle = picture.colours?.[letter] ?? PALETTE[letter];
    g.fillRect(20 + i * scale, 20 + j * scale, scale, scale);
  }));
  return c.toBuffer('image/png');
}

/**
 * A drawer: draw(name, { room }) resolves to { picture, known, seen, fair? } for a thing
 * called `name` ("honey-jar"), which `listed(name)` may say more of from the bank's lists
 * ({ says, words }: what it is, to draw it by, and the words that name it, to know it by); to { person: true } when the name is a person, whom Pixel
 * Reel draws its own way; or to null when it will not or cannot be drawn (a brand, a fault
 * it could not mend, the day's pictures all used, Claude not to be reached). It never
 * throws. `picture` is { name, says, rows, colours? }; `known` says whether a second Claude,
 * shown it without its name, knew what it was, and `seen` what it said. For a thing the drawer
 * says nobody could name from a picture alone (`named`: false, said with its first sound drawing
 * and kept from then on, so a drawing made again cannot choose its own check), `fair` is true:
 * the second Claude was told its name, `known` says whether it called it a fair picture of one,
 * and `seen` is what it said. `room` is the most letters across it may be to fit where it
 * stands, which it is asked to keep to. Once `given()` is true (its reel has stopped waiting
 * for it) it is not drawn again: the best drawing so far is handed over.
 */
export function createDrawer({ client = claudeClient({ timeout: 120_000, maxRetries: 1 }), model = 'claude-sonnet-5-5', looker = 'claude-sonnet-5-5', perDay = 200, listed = () => null, spend = () => {}, counter = null, now = () => Date.now(), log = () => {} } = {}) {
  const cap = new DayCap({ perDay, counter, now }), system = drawerSystem();   // counted in `counter` (a Tally's, tally.mjs)
  const text = (response) => response.content.filter((block) => block.type === 'text').map((block) => block.text).join('');

  /** One go at the drawing: the picture, or { no } when Claude will not, or { faults } when it would not do. */
  async function attempt(name, messages, effort) {
    const response = await askWhole({ messages: client.beta.messages, maxRetries: client.maxRetries, timeout: client.timeout }, {
      model, max_tokens: 8000, output_config: { effort },
      // a request declined on safety grounds is offered to a fallback model before it is given up on
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      // the same words for every picture, marked so the API may keep them to hand between pictures
      system: keptToHand(system),
      messages
    }, spend);
    // what the model was told is the same every time, so the API keeps it to hand, and reading it back costs a fortieth
    spend(centsOf(response.usage, model));   // for the front door's money (money.mjs)
    log(`drawer: ${name}, ${tokensIn(response.usage)} tokens in, ${response.usage.output_tokens} out (${response.model})${keptSays(response.usage)}`);
    if (response.stop_reason === 'refusal') return { no: 'Claude would not draw it' };
    const said = text(response);
    let reply;
    try { reply = replyJson(said); } catch { return { said, faults: ['reply with one JSON object and nothing else'] }; }
    if (typeof reply?.no === 'string') return { no: reply.no.trim().slice(0, 80) || 'no reason given' };
    const picture = Array.isArray(reply?.rows) && reply.rows.length && reply.rows.every((row) => typeof row === 'string') ? trimmed({ name, rows: reply.rows, ...(reply.colours && Object.keys(reply.colours).length ? { colours: reply.colours } : {}) }) : { name, rows: reply?.rows };
    const faults = pictureFaults(picture).filter((fault) => !fault.includes('built in already'));
    return faults.length ? { said, faults } : { said, named: reply.named !== false, also: alsoNames(reply.also), picture: { ...picture, says: typeof reply.says === 'string' && reply.says.trim() ? reply.says.trim().slice(0, 80) : `a ${name.replace(/-/g, ' ')}` } };
  }

  /** What a second Claude, shown the drawing without its name, says it is; or, told what it is (`what`), whether it is a fair picture of it. */
  async function look(name, picture, what = null) {
    const response = await askWhole(client, {
      model: looker, max_tokens: 200, output_config: { effort: 'low' },
      messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: (await png(picture)).toString('base64') } }, { type: 'text', text: what ? ASK_FAIR.replace('{what}', what) : ASK_BLIND }] }]
    }, spend);
    spend(centsOf(response.usage, looker));
    log(`drawer: a look at ${name}, ${response.usage.input_tokens} tokens in, ${response.usage.output_tokens} out (${response.model})`);
    return text(response).trim().replace(/[.\n]+$/, '').replace(/\s+/g, ' ').slice(0, 80);
  }

  async function draw(name, { room = null, given = () => false } = {}) {
    const how = DRAW;
    if (!cap.take()) { log(`drawer: ${name} not drawn: ${perDay} pictures today already`); return null; }
    try {
      // what the bank's lists say the thing is, when it is on them: "pylon" is "an electricity pylon carrying power lines"
      const entry = listed(name), called = name.replace(/-/g, ' '), bare = (says) => String(says ?? '').replace(/^(an?|the) /i, '');
      const fits = Number.isInteger(room) && room > 0 && room < DRAWN_MAX.cols ? ` ${ROOM.replace('{room}', room)}` : '';
      const messages = [{ role: 'user', content: `Draw a ${called}${entry?.says && bare(entry.says) !== called ? `: ${entry.says}` : ''}.${fits}` }];
      // what a look without its name must say for the drawing to be known, fixed with its first sound drawing so a drawing made
      // again cannot choose its own check: the thing's name; the lists' words for it and what they say it is, or, for a thing on
      // no list, what the drawer said it drew; and the other names the drawer said it fairly goes by, given before anybody looked
      // (a speech bubble or an envelope is a fair picture of a message, which was drawn three times over for want of them, 16 Dec 2026)
      let best = null, named = null, words = null;
      for (let go = 0; go <= how.again + 1; go++) {
        // a reel that has stopped waiting plays on without the picture, so it is not paid for again: the best so far is handed over
        // (a message was drawn twice more after its reel had given up on it, 16 Dec 2026)
        if (go > 0 && given()) { log(`drawer: ${name} is not drawn again: its reel has stopped waiting for it`); break; }
        const made = await attempt(name, messages, how.effort);
        if (made.no) { log(`drawer: ${name} not drawn: ${made.no}`); return /^(a )?person\b/i.test(made.no) ? { person: true } : null; }
        if (made.faults) {
          if (go > how.again) break;
          messages.push({ role: 'assistant', content: made.said }, { role: 'user', content: `That drawing has faults. Mend every one and reply with the whole JSON again:\n- ${made.faults.join('\n- ')}` });
          continue;
        }
        const picture = entry?.says ? { ...made.picture, says: entry.says } : made.picture;
        // whether anybody could name it from a picture alone, as the drawer said with its first sound drawing
        if (named === null) {
          named = made.named;
          if (!named) log(`drawer: ${name} is a thing nobody names from a picture alone, so it is looked at told what it is`);
          words = [...(entry ? [...(entry.words ?? []), bare(entry.says)] : [bare(made.picture.says)]), ...made.also];
          if (named && made.also.length) log(`drawer: ${name} is known by what it is drawn as, or as ${made.also.map((one) => `"${one}"`).join(', ')}`);
        }
        if (!named) {
          // a fair picture, as whoever is told what it is says
          const one = `${/^[aeio]/i.test(called) ? 'an' : 'a'} ${called}`, what = `${one}${bare(picture.says) && bare(picture.says) !== called ? ` (${picture.says})` : ''}`;
          const seen = await look(name, picture, what), known = /^yes\b/i.test(seen);
          best = { picture, known, seen, fair: true };
          if (!known) log(`drawer: ${name} was not called a fair picture: "${seen}"${go < how.again && !given() ? ', so it is drawn again' : ''}`);
          if (known || go >= how.again) break;
          messages.push({ role: 'assistant', content: made.said }, { role: 'user', content: `Somebody told that drawing is ${one} said it is not a fair picture of one: "${seen}". Draw it again so that it is: the parts anybody who knows what ${one} is would expect, clear and simple. Reply with the whole JSON again.` });
          continue;
        }
        // it is known if whoever looked named it: by its name, or by one of the words fixed with its first sound drawing
        const seen = await look(name, picture), known = namesIt({ name, words }, seen);
        best = { picture, known, seen };
        if (!known) log(`drawer: ${name} was taken for "${seen}"${go < how.again && !given() ? ', so it is drawn again' : ''}`);
        if (known || go >= how.again) break;
        messages.push({ role: 'assistant', content: made.said }, { role: 'user', content: `Somebody shown that drawing without its name said it was "${seen}". Draw it again so that anyone would know it is a ${called} at a glance: a clearer shape, the view everybody knows. Reply with the whole JSON again.` });
      }
      return best;
    } catch (err) {
      log(`drawer: ${name} could not be drawn: ${err.message}`);
      return null;
    }
  }
  // what decides how a picture it draws comes out (saved.mjs)
  draw.made = { told: drawerSystem(), room: ROOM, model, looker, how: DRAW, ask: [ASK_BLIND, ASK_FAIR] };
  return draw;
}
