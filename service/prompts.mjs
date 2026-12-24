// Ready-made things to ask for: MCP prompts, which Claude shows in its own menu under Pixel
// Reel, so someone who finds writing hard work can pick "A reel of this letter" instead of
// working out what to type. Each is the words a person would say, with what makes a good
// reel of that kind of thing; the same advice is in the guide (WHAT_TO_PUT_IN), for when the
// person asks in their own words.

/**
 * What goes into a reel that answers a question, which most do: the first line of what to put in (WHAT_TO_PUT_IN) wherever
 * the stage is told of, and not with the cards, which are told what they always were.
 */
export const QUESTION = 'A question, or how something works: the first scene is the answer, from its first word, never the question said back or word of what the reel will do ("Here\'s the answer"), and no later scene says that answer, or its number, again. Then say why, one step a scene, each step making the next one happen ("because", "so"), until someone who knew nothing could tell a friend how it works. Make the hardest step easy to see with one everyday thing they have seen or felt that works the same way, told inside that step in words of its own, not as a scene of its own that starts "It is like". People carry home the answer, and after it only what surprised them, what is like something they know, and what they can do: a plain step is gone by morning. So before you write, find the one true thing about it that makes a grown-up say "really?" and can be said to a friend in one breath. Choose one that is part of the answer, so that whoever repeats it has explained it ("The jam creeps backwards, while every car in it goes forwards"; "It isn\'t the sea you hear, it\'s your own room"), never a side fact that would be remembered in its place. Give it a scene of its own, wherever it belongs, with the picture showing exactly that. That scene opens on the thing itself, as every other scene does, with nothing said in front of it to tell them a surprise is coming. Then see that every other scene after the first holds something to hold on to as well as its step: the everyday thing it is like, a figure they can picture, what most people wrongly think, or something to do. End on something they can do, try or notice for themselves that shows the answer, so exact that they could do it today, the line opening on the doing itself ("Count the seconds from the flash to the thunder and divide by five: that is how many miles away it is"), where there is something worth the doing; where there is not, on something surprising it explains. Never end on the answer said again. Say only what is well known and you are sure of. Where you are not sure which way round a thing goes, or of a detail, a name or a number, say it more simply or leave it out: one true cause told well is better than three.';

/**
 * What a reel about somebody's own case may never do: promise how it will turn out. Asked "is this legal?" of a landlord's letter,
 * or "will I lose my job?" of an expired residence card, the writer opened on a promise ("You won't be on the street next week",
 * "Your job is not lost"), as the first scene is the answer (QUESTION), and the fact check passed both: a lodger can be asked to
 * leave with no court, and somebody whose permission has ended can lose their job (people hunt F1, 18 Dec 2026). Part of what
 * makes a good reel, wherever the stage is told of (formatGuide).
 */
export const OWN_CASE = 'About somebody\'s own case (their job, home, health, money or right to stay), never promise how it will turn out, not even in the first scene: nobody can know that from a question or a letter, and somebody it is not true for may act on it. Not "Your job is safe" or "You won\'t be on the street", but what usually happens, what it depends on (such as which kind of renter they are) and who can tell them for sure. Never tell a rule as true for everybody where it depends on their kind of case. Say it calmly and kindly: they may be frightened.';

/** What goes into a reel, by what the person hands over. Each is one line of the guide. */
export const WHAT_TO_PUT_IN = {
  letter: 'A letter, bill or form: who it is from and what it is about; what the person has to do, if anything; by when; what happens if they do not; and who to ring. Use its real amounts and dates.',
  document: 'A document or web page: the few things that matter most to someone reading it for the first time. Stick to what it says, and add no facts of your own.',
  chat: 'A chat: what was worked out, what was decided and what happens next, not the back and forth.',
  howTo: 'How to do something: the steps in order, one a scene, and the mistake people usually make.'
};

const PRIVATE = 'Leave out names, addresses, and account or reference numbers: anyone with the link can watch.';

/** The prompts, as prompts/list shows them, each with `words(args)`: what choosing it asks Claude. */
export const PROMPTS = [
  {
    name: 'reel_about',
    title: 'A reel about...',
    description: 'A pixel reel that explains whatever you name: how something works, how to do something, or a question you have.',
    arguments: [{ name: 'about', description: 'What you want explained, in a few words.', required: true }],
    words: ({ about }) => `Make me a pixel reel about this: ${about}`
  },
  {
    name: 'reel_of_a_letter',
    title: 'A reel of a letter or bill',
    description: 'A pixel reel of a letter, bill or form you have pasted, attached or photographed: what it says, what to do, and by when.',
    arguments: [],
    words: () => 'Make me a pixel reel of the letter I have given you in this chat: pasted, attached, or in a photo. ' +
      'If I have not given you one yet, ask me for it in one short sentence, and wait.\n' +
      'I find letters hard to read. Tell me, in this order: who it is from and what it is about; what I have to do, if anything; by when; what happens if I do not; and who to ring if I am stuck. ' +
      `Use its real amounts and dates. ${PRIVATE} If part of it is unclear, say so plainly, do not guess.`
  },
  {
    name: 'reel_of_a_document',
    title: 'A reel of a document or web page',
    description: 'A pixel reel of something long: a document you have attached, or a web page you give the address of.',
    arguments: [{ name: 'link', description: 'The web address, if it is a web page. Leave it empty for a document you have attached.', required: false }],
    words: ({ link }) => `Make me a pixel reel of ${link ? `the web page at ${link}` : 'the document I have given you in this chat'}. ` +
      `${link ? 'If you cannot read it, tell me so in one short sentence.' : 'If I have not given you one yet, ask me for it in one short sentence, and wait.'}\n` +
      'Pick out the few things that matter most to someone reading it for the first time, and say them in plain words. Stick to what it says: add no facts of your own.'
  },
  {
    name: 'reel_of_this_chat',
    title: 'A reel of this chat',
    description: 'A pixel reel of the conversation so far: what was worked out, what was decided, and what happens next.',
    arguments: [],
    words: () => 'Make me a pixel reel of our chat so far. Not the back and forth: what we worked out, what was decided, and what happens next. ' +
      `Start by saying what it is about, so it makes sense to someone who was not here. ${PRIVATE}`
  }
];

const named = (word) => word[0].toUpperCase() + word.slice(1);
const listed = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} or ${words.at(-1)}` : words[0]);

/**
 * The choices every prompt offers besides its own, where the service has them to offer:
 * who reads the reel (`narrators`, besides Peter; `usual` reads unless another is asked for) and the language it is in (`languages`,
 * besides English). A person picking a prompt sees them as boxes to fill in or leave empty.
 */
function choices({ narrators = [], languages = [], usual = 'peter' } = {}) {
  return [
    ...(narrators.length ? [{
      name: 'voice',
      description: `Who reads it aloud: ${listed([...new Set([usual, ...narrators, 'peter'])].map(named))}. Leave it empty for ${named(usual)}.`,
      required: false,
      words: (voice) => ` Have it read by ${voice}.`
    }] : []),
    ...(languages.length ? [{
      name: 'language',
      description: `The language to make it in: ${listed(['English', ...languages.map(named)])}. Leave it empty for English.`,
      required: false,
      words: (language) => ` Make it in ${language}.`
    }] : [])
  ];
}

/** The prompts without their words, for prompts/list. `offered` is { narrators, languages }: what the service can do besides Peter and English. */
export function promptList(offered) {
  const extra = choices(offered).map(({ words: _words, ...choice }) => choice);
  return PROMPTS.map(({ words: _words, ...prompt }) => ({ ...prompt, arguments: [...prompt.arguments, ...extra] }));
}

/**
 * What choosing the prompt `name` asks, as prompts/get answers: one message from the person.
 * What they typed is kept to one line, and whole: cut at 600 letters, a long link led nowhere and a pasted letter lost its end, and
 * nobody was told (24 Dec 2026). A voice or a language is a name, and is kept short. Null if there is no such prompt;
 * throws if something it needs was not given. `offered` as for promptList: a voice or a
 * language that was asked for is added to the words, for Claude to set on the reel.
 */
export function promptMessages(name, given = {}, offered = {}) {
  const prompt = PROMPTS.find((p) => p.name === name);
  if (!prompt) return null;
  const tidy = (key, most = Infinity) => String(given?.[key] ?? '').replace(/\s+/g, ' ').trim().slice(0, most);
  const args = {};
  for (const { name: key, required } of prompt.arguments) {
    args[key] = tidy(key);
    if (required && !args[key]) throw new Error(`"${prompt.title}" needs ${key}.`);
  }
  const asked = choices(offered).map((choice) => [choice, tidy(choice.name, 40)]).filter(([, value]) => value).map(([choice, value]) => choice.words(value)).join('');
  const text = asked ? `${prompt.words(args)}\n${asked.trim()}` : prompt.words(args);
  return { description: prompt.description, messages: [{ role: 'user', content: { type: 'text', text } }] };
}
