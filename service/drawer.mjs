// Draws the pictures a reel names that nobody has yet, while Peter records (docs/bank.md).
// The picture bank cannot hold everything, so a thing it lacks is drawn then and there:
// Claude draws it in the house style, a second Claude is shown it without its name and says
// what it is, and one that was not known is drawn again, told what it was taken for. A
// picture that was known joins the bank for every later reel (keptBank in bank.mjs). It costs
// a few cents a picture on the service's Claude key, so it is bounded twice: so many pictures
// a reel (DRAWS), and so many a day (perDay).
import Anthropic from '@anthropic-ai/sdk';
import { THINGS } from '../src/library.js';
import { PALETTE } from '../src/palette.js';
import { DRAWN_MAX } from '../src/stage.js';
import { EFFORTS } from '../site/js/given.js';
import { namesIt, pictureFaults, trimmed } from './bank.mjs';
import { keptSays, keptToHand, tokensIn } from './cached.mjs';
import { replyJson } from './try.mjs';

/** How much drawing a reel is given: none (only pictures there are already), quick, or careful. The page that offers the choice reads the same list (site/js/given.js). */
export { EFFORTS };

/**
 * What each effort means: how hard Claude thinks over a drawing (`effort`), how many times
 * one nobody knew is drawn again (`again`), how many pictures one reel may have drawn
 * (`most`), and what a reel waits for before it may be played (`waits`), for `wait` seconds
 * at most: each picture once it is 'checked', known by somebody shown it without its name or
 * else drawn again, told what it was taken for, a picture still being checked when the wait
 * is up keeping its card until the finished reel; or the 'last' and best of each, a picture
 * still being drawn when the wait is up going in as it was first drawn. Medium used to wait
 * only for each picture's first drawing, and an ion taken for "a lion" was shown as one until
 * the finished reel (flow round 1216c). Low draws nothing. Claude Sonnet thinking hard, with
 * two more goes, drew what Olly liked best in a blind test of nine ways to draw (the effort lab,
 * 15 Dec 2026): more goes mattered more than more thought, and one go more was too few.
 */
export const DRAWS = {
  medium: { effort: 'high', again: 2, most: 6, waits: 'checked', wait: 20 },
  high: { effort: 'high', again: 3, most: 10, waits: 'last', wait: 90 }
};

/** What the drawer is told of a thing with less room where it stands than the widest drawing may take (roomFor in layout.mjs). */
const ROOM = 'Draw it at most {room} letters across, to fit beside the other things in its scene.';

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

Reply with one JSON object and nothing else: { "rows": [...], "colours": { } (only if you added letters), "says": "what it is, in a few plain words" }.

Draw only plain, generic things. If you are asked for a brand, a logo, a product by its maker's name, a character from a film, game, book or cartoon, or anything cruel or not fit for a child to see, draw nothing and reply { "no": "why not, in a few words" }.
People are never drawn here, because Pixel Reel draws each person as who they are. If you are asked for a person of any kind (a farmer, a king, a child, somebody by name), draw nothing and reply { "no": "person" }. A figure that is not a person (a statue, a scarecrow, a snowman, an astronaut in a suit) is drawn so that no skin shows.`;
}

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
 * A drawer: draw(name, { effort, about, room, onDraft }) resolves to { picture, known, seen } for a thing
 * called `name` ("honey-jar"), which `listed(name)` may say more of from the bank's lists
 * ({ says, words }: what it is, to draw it by, and the words that name it, to know it by); to { person: true } when the name is a person, whom Pixel
 * Reel draws its own way; or to null when it will not or cannot be drawn (a brand, a fault
 * it could not mend, the day's pictures all used, Claude not to be reached). It never
 * throws. `picture` is { name, says, rows, colours? }; `known` says whether a second Claude,
 * shown it without its name, knew what it was, and `seen` what it said. `about` is a few
 * words on what the reel needs it for, given at high effort, and `room` the most letters across it
 * may be to fit where it stands, which it is asked to keep to. `onDraft(picture)` is handed
 * each drawing that has no faults as soon as it is made, before anybody has looked at it:
 * the best there is so far, for whoever cannot wait for the last.
 */
export function createDrawer({ client = new Anthropic({ timeout: 120_000, maxRetries: 1 }), model = 'claude-sonnet-5-5', looker = 'claude-sonnet-5-5', perDay = 200, listed = () => null, now = () => Date.now(), log = () => {} } = {}) {
  const used = { day: '', count: 0 }, system = drawerSystem();
  const text = (response) => response.content.filter((block) => block.type === 'text').map((block) => block.text).join('');

  /** One go at the drawing: the picture, or { no } when Claude will not, or { faults } when it would not do. */
  async function attempt(name, messages, effort) {
    const response = await client.beta.messages.create({
      model, max_tokens: 8000, output_config: { effort },
      // a request declined on safety grounds is offered to a fallback model before it is given up on
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      // the same words for every picture, marked so the API may keep them to hand between pictures
      system: keptToHand(system),
      messages
    });
    // what the model was told is the same every time, so the API keeps it to hand, and reading it back costs a fortieth
    log(`drawer: ${name}, ${tokensIn(response.usage)} tokens in, ${response.usage.output_tokens} out (${response.model})${keptSays(response.usage)}`);
    if (response.stop_reason === 'refusal') return { no: 'Claude would not draw it' };
    const said = text(response);
    let reply;
    try { reply = replyJson(said); } catch { return { said, faults: ['reply with one JSON object and nothing else'] }; }
    if (typeof reply?.no === 'string') return { no: reply.no.trim().slice(0, 80) || 'no reason given' };
    const picture = Array.isArray(reply?.rows) && reply.rows.length && reply.rows.every((row) => typeof row === 'string') ? trimmed({ name, rows: reply.rows, ...(reply.colours && Object.keys(reply.colours).length ? { colours: reply.colours } : {}) }) : { name, rows: reply?.rows };
    const faults = pictureFaults(picture).filter((fault) => !fault.includes('built in already'));
    return faults.length ? { said, faults } : { said, picture: { ...picture, says: typeof reply.says === 'string' && reply.says.trim() ? reply.says.trim().slice(0, 80) : `a ${name.replace(/-/g, ' ')}` } };
  }

  /** What a second Claude, shown the drawing without its name, says it is. */
  async function look(name, picture) {
    const response = await client.messages.create({
      model: looker, max_tokens: 200, output_config: { effort: 'low' },
      messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: (await png(picture)).toString('base64') } }, { type: 'text', text: 'What is this pixel-art drawing of? Answer in four words at most, and nothing else.' }] }]
    });
    log(`drawer: a look at ${name}, ${response.usage.input_tokens} tokens in, ${response.usage.output_tokens} out (${response.model})`);
    return text(response).trim().replace(/[.\n]+$/, '').slice(0, 60);
  }

  async function draw(name, { effort = 'medium', about = '', room = null, onDraft = () => {} } = {}) {
    const how = DRAWS[effort];
    if (!how) return null;
    const day = new Date(now()).toISOString().slice(0, 10);
    if (used.day !== day) Object.assign(used, { day, count: 0 });
    if (used.count >= perDay) { log(`drawer: ${name} not drawn: ${perDay} pictures today already`); return null; }
    used.count++;
    try {
      // what the bank's lists say the thing is, when it is on them: "pylon" is "an electricity pylon carrying power lines"
      const entry = listed(name), called = name.replace(/-/g, ' '), bare = (says) => String(says ?? '').replace(/^(an?|the) /i, '');
      const fits = Number.isInteger(room) && room > 0 && room < DRAWN_MAX.cols ? `${about && !/[.!?]$/.test(about) ? '.' : ''} ${ROOM.replace('{room}', room)}` : '';
      const messages = [{ role: 'user', content: `Draw a ${called}${entry?.says && bare(entry.says) !== called ? `: ${entry.says}` : ''}.${about ? ` It is for a cartoon scene about this: ${about}` : ''}${fits}` }];
      let best = null;
      for (let go = 0; go <= how.again + 1; go++) {
        const made = await attempt(name, messages, how.effort);
        if (made.no) { log(`drawer: ${name} not drawn: ${made.no}`); return /^(a )?person\b/i.test(made.no) ? { person: true } : null; }
        if (made.faults) {
          if (go > how.again) break;
          messages.push({ role: 'assistant', content: made.said }, { role: 'user', content: `That drawing has faults. Mend every one and reply with the whole JSON again:\n- ${made.faults.join('\n- ')}` });
          continue;
        }
        // a drawing with no faults is handed over at once: whoever cannot wait for it to be looked at, or drawn again, has it to show
        try { onDraft(made.picture); } catch (err) { log(`drawer: ${name}: ${err.message}`); }
        // it is known if whoever looked named it: by its name, by a word the lists find it by, or by what it is said to be
        const picture = entry?.says ? { ...made.picture, says: entry.says } : made.picture;
        const seen = await look(name, picture), known = namesIt({ name, words: [...(entry?.words ?? []), bare(picture.says)] }, seen);
        best = { picture, known, seen };
        if (!known) log(`drawer: ${name} was taken for "${seen}"${go < how.again ? ', so it is drawn again' : ''}`);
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
  draw.made = { told: drawerSystem(), room: ROOM, model, looker, how: DRAWS };
  return draw;
}
