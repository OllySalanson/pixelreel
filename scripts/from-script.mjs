// Turns a plain Markdown script into a reel, for npm run new my-reel -- --from notes.md
//
//   # Reel title                the reel's title, and an opening title scene
//   A line or two of intro.     said over the opening title
//   ## Scene title              starts a scene (### does too, and so does a line all in **bold**, or one underlined with ---)
//   The caption, on screen.     the first paragraph is the caption
//   > What the narrator says.   optional: otherwise the paragraphs are read out
//   - a bullet list             a list picture (1. 2. 3. for a numbered one)
//   ```sh ... ```               a terminal picture; any other ``` block is code
//   ```chat  Name: words ```    a chat picture
//   ![alt](images/x.png)        an image picture (put the file in the reel's folder)
//
// A scene with none of those gets a big title card. Release notes work as they are: a list with no heading over it is a
// scene of its own, and issue numbers, credits and web addresses are left out of the words.

const SHELLS = new Set(['sh', 'bash', 'zsh', 'shell', 'console', 'terminal', 'powershell', 'ps', 'cmd']);

/** What stands in brackets after a change in release notes and says nothing aloud: "(#7441)", "(fix #24526)", "(#20716 by @sam, #20719 by @kim)", a commit or a GHSA number. */
const REFERENCES = /\s*\((?:(?:fix(?:es)?|closes|by|and|#\d+|[\w.-]+\/[\w.-]+#\d+|GHSA(?:-\w{4}){3}|(?=[a-f]*\d)[0-9a-f]{7,40}|@[\w-]+)(?![\w-])[\s,]*)+\)/gi;
/** A heading that is only a version, or one with its date: "2.34.2 (2026-05-14)", "v3.1". */
const VERSION = /^v?\d+(?:\.\d+)+[\s\d()./,-]*$/i;

/** Plain words for the screen and the narrator: no link syntax, URLs, emphasis, issue numbers in brackets, or "by @someone in" credits. */
export function plainWords(text) {
  return String(text)
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(REFERENCES, '')
    .replace(/\s+by @[\w-]+(?:\s+in\s+\S+)?/g, '')
    .replace(/\s+(?:in|at|see)\s+https?:\/\/\S+/gi, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/(?:\s+(?:PR\s+)?(?:#\d+|GHSA(?:-\w{4}){3}))+\.?$/i, '')   // "... for routers. PR #16990."
    .replace(/(^|\s)@([\w-]+)/g, '$1$2')
    .replace(/(\*\*|__|`)/g, '')
    .replace(/(^|\s)[*_]([^*_]+)[*_](?=\s|[.,!?;:]|$)/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
}

const sentence = (s) => (/[.!?]$/.test(s) ? s : s + '.');

/**
 * Reads a script and returns { reel, warnings }: a reel object ready for normalizeReel,
 * and anything in the script that was left out.
 */
export function parseScript(markdown, { title: given } = {}) {
  const warnings = [];
  const warn = (w) => { if (!warnings.includes(w)) warnings.push(w); };
  const intro = { paras: [], say: [] };
  const scenes = [];
  let title = null, scene = null, fence = null, para = [], item = null;   // `item`: the list's last, while the lines under it may still be its own
  const images = {};

  const flush = () => {
    const words = /^[^\w[]*\[[^\]]*\]\([^)]*\)\W*$/.test(para.join(' ')) ? '' : plainWords(para.join(' '));
    // a label whose link was taken out ("Full Changelog:"), or a line that is only a link, says nothing on its own
    if (words && !words.endsWith(':')) (scene ?? intro).paras.push(words);
    para = [];
  };
  const start = (words) => {
    const version = VERSION.test(words);   // numbers say nothing aloud, and nor does a scene of nothing else
    scene = { title: version ? 'What changed' : words, version, paras: [], say: [], picture: null };
    scenes.push(scene);
  };
  // the first words of a list's item end where the item does: its lines are one, however they were wrapped
  const endItem = () => {
    if (item) item.list.items[item.at] = plainWords(item.words);
    item = null;
  };
  const picture = (p) => {
    // a list is never left out: one with no heading over it, or under another picture, is a scene of its own
    if (p.type === 'list' && !scene) start('What changed');
    else if (p.type === 'list' && scene.picture && scene.picture !== p) start(scene.title);
    if (!scene) { warn(`a ${p.type} before the first scene was left out`); return false; }
    if (scene.picture && scene.picture !== p) { warn(`scene "${scene.title}" has more than one picture; it shows the first`); return false; }
    scene.picture = p;
    return true;
  };
  const endFence = ({ lang, info, lines }) => {
    while (lines.length && !lines.at(-1).trim()) lines.pop();
    if (!lines.length) return;
    if (lang === 'chat') {
      const messages = lines.map((l) => /^\s*([^:]+):\s*(.+)$/.exec(l)).filter(Boolean).map((m) => ({ from: m[1].trim(), text: plainWords(m[2]) }));
      if (messages.length) picture({ type: 'chat', messages });
      else warn('a chat block needs lines like "Name: words"');
    } else if (SHELLS.has(lang)) {
      const prompted = lines.some((l) => l.startsWith('$ '));
      picture({ type: 'terminal', lines: lines.map((l) => (prompted ? l : '$ ' + l.trim())) });
    } else {
      picture({ type: 'code', ...(info || lang ? { title: info || `example.${lang}` } : {}), lines });
    }
  };

  for (const raw of String(markdown).replace(/\r\n?/g, '\n').split('\n')) {
    if (fence) {
      if (/^\s*```/.test(raw)) { endFence(fence); fence = null; } else fence.lines.push(raw.replace(/\t/g, '  '));
      continue;
    }
    const line = raw.trim();
    let m;
    // a list's item wrapped over lines goes on, further in than its bullet
    if (item && line && /^\s{2,}/.test(raw) && !/^(?:[-*+>#]|\d+[.)]|```)/.test(line)) { item.words += ` ${line}`; continue; }
    if (item && line) endItem();
    // a line underlined is a heading, and a rule by itself says nothing
    if (/^(?:-{3,}|={3,}|\*{3,}|_{3,})$/.test(line)) {
      const words = para.length === 1 && /^[-=]/.test(line) ? plainWords(para[0]) : '';
      if (words) { para = []; start(words); } else flush();
      continue;
    }
    // nor does a line that is only a tag ("<details>")
    if (/^(?:<\/?[a-z][^>]*>\s*)+$/i.test(line)) { flush(); continue; }
    if ((m = /^```\s*([\w-]*)\s*(.*)$/.exec(line))) { flush(); fence = { lang: m[1].toLowerCase(), info: m[2].trim(), lines: [] }; }
    else if ((m = /^#\s+(.+)$/.exec(line)) && title === null && !scene) { flush(); title = plainWords(m[1]); }
    else if ((m = /^#{1,3}\s+(.+)$/.exec(line))) { flush(); start(plainWords(m[1])); }
    else if (!para.length && (m = /^(?:\*\*|__)([^*_]+)(?:\*\*|__):?$/.exec(line)) && plainWords(m[1])) { flush(); start(plainWords(m[1]).replace(/:$/, '')); }
    else if ((m = /^>\s?(.*)$/.exec(line))) { flush(); (scene ?? intro).say.push(plainWords(m[1])); }
    else if ((m = /^(?:[-*+]|(\d+)[.)])\s+(.+)$/.exec(line))) {
      flush();
      const list = scene?.picture?.type === 'list' ? scene.picture : { type: 'list', items: [] };
      if (picture(list)) {
        list.items.push('');
        item = { list, at: list.items.length - 1, words: m[2] };
        if (m[1]) list.numbered = true;
      }
    } else if ((m = /^!\[([^\]]*)\]\(([^)\s]+)[^)]*\)$/.exec(line))) {
      flush();
      const name = (m[2].split('/').pop().replace(/\.\w+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) || 'picture';
      images[name] = m[2];
      picture({ type: 'image', name });
    } else if (!line) flush();
    else para.push(line);
  }
  flush();
  endItem();
  if (fence) endFence(fence);

  const out = [];
  const reelTitle = given || title || 'Untitled reel';
  if (given || title) {
    const words = intro.paras.join(' '), text = title || given;
    out.push({
      title: text,
      caption: words || text,
      say: intro.say.join(' ') || words || text,
      picture: { type: 'title', text, ...(words && words.length <= 140 ? { sub: words } : {}) }
    });
  }
  for (const s of scenes) {
    if (s.version && !s.picture && !s.paras.length && !s.say.length) continue;
    const told = s.paras.join(' '), items = s.picture?.type === 'list' ? s.picture.items : [];
    out.push({
      title: s.title,
      caption: s.paras[0] || s.title,
      say: s.say.join(' ') || [told || s.title, ...items].map(sentence).join(' '),
      picture: s.picture ?? { type: 'big', text: s.title }
    });
  }
  if (!out.length) throw new Error('This script has no scenes. Start each one with a heading such as "## The first scene".');
  const reel = { title: reelTitle, transition: 'dissolve', captions: 'typewriter' };
  if (Object.keys(images).length) reel.images = images;
  reel.scenes = out;
  return { reel, warnings };
}

/** A string in quotes: single ones, unless the words have an apostrophe and no double quotes. */
const quote = (s) => (s.includes("'") && !s.includes('"') ? JSON.stringify(s)
  : `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`);

/** Writes a value as tidy JavaScript: short things on one line, long things spread out. */
function literal(value, indent = '') {
  if (typeof value === 'string') return quote(value);
  if (typeof value !== 'object' || value === null) return String(value);
  const inner = indent + '  ';
  const parts = Array.isArray(value)
    ? value.map((v) => literal(v, inner))
    : Object.entries(value).map(([k, v]) => `${/^[A-Za-z_$][\w$]*$/.test(k) ? k : quote(k)}: ${literal(v, inner)}`);
  const [open, close] = Array.isArray(value) ? ['[', ']'] : ['{ ', ' }'];
  const flat = parts.length ? `${open}${parts.join(', ')}${close}` : open.trim() + close.trim();
  if (!flat.includes('\n') && indent.length + flat.length <= 96) return flat;
  return `${open.trim()}\n${parts.map((p) => inner + p).join(',\n')}\n${indent}${close.trim()}`;
}

/** The reel.js file for a reel made from a script. */
export function reelSource(reel, { from = 'a script' } = {}) {
  return `// ${reel.title.replace(/\n/g, ' ')}
// Made with npm run new from ${from}.
// Every scene is plain data: change the words, swap a picture for another, or give a scene
// a draw(t, px) function of its own. docs/scenes.md has every picture, transition and
// caption style.

export default ${literal(reel)};
`;
}
