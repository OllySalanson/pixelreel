// No pattern repeats a group that knows one word twice, as `(?:on|at|on)*` does: every "on" in a line could then be read two ways, and the time a line takes doubles with each one more.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const FOLDERS = ['site/js', 'service', 'src', 'scripts'], MOST_WAYS = 4000, at = (path) => new URL(`../${path}`, import.meta.url);

/** Where the bracket that opens at `from` in `text` shuts, past any inside it, or -1. */
function shutOf(text, from) {
  for (let i = from, deep = 0; i < text.length; i++) {
    if (text[i] === '\\') i++;
    else if (text[i] === '(') deep++;
    else if (text[i] === ')' && --deep === 0) return i;
  }
  return -1;
}

/** The parts of `body` between its own bars, not those of a group or a set inside it. */
function partsOf(body) {
  const parts = [''];
  let deep = 0, set = false;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c === '\\') { parts[parts.length - 1] += c + (body[++i] ?? ''); continue; }
    if (c === '[') set = true; else if (c === ']') set = false; else if (!set && c === '(') deep++; else if (!set && c === ')') deep--;
    if (c === '|' && !set && !deep) parts.push(''); else parts[parts.length - 1] += c;
  }
  return parts;
}

/** Every plain way to read `part`, with "s?" and "(?:es)?" there and not there. What has too many ways is left as it is written. */
function waysOf(part) {
  let ways = [''];
  for (let i = 0; i < part.length; i++) {
    let step = [part[i]];
    if (part[i] === '\\') step = [part.slice(i, ++i + 1)];
    else if (part[i] === '[') { const end = part.indexOf(']', i); step = [part.slice(i, end + 1)]; i = end; }
    else if (part[i] === '(') { const end = shutOf(part, i), inside = part.slice(i + 1, end); if (end < 0 || /^\?<?[=!]/.test(inside)) return [part]; step = partsOf(inside.replace(/^\?:/, '')).flatMap(waysOf); i = end; }
    if (part[i + 1] === '?') { step = [...step, '']; i++; }
    ways = ways.flatMap((way) => step.map((one) => way + one));
    if (ways.length > MOST_WAYS) return [part];
  }
  return ways;
}

/** The words that a group repeated without end knows twice, in `code`: [{ line, words }]. */
export function twiceIn(code) {
  const found = [];
  for (const { index } of code.matchAll(/\(\?:/g)) {
    const end = shutOf(code, index), body = code.slice(index + 3, end);
    if (end < 0 || !/^(?:[*+]|\{\d+,\})/.test(code.slice(end + 1, end + 8)) || body.includes('\n')) continue;
    const ways = partsOf(body).flatMap(waysOf), words = [...new Set(ways.filter((way, i) => ways.indexOf(way) !== i))];
    if (words.length) found.push({ line: code.slice(0, index).split('\n').length, words });
  }
  return found;
}

describe('a pattern that repeats a group', () => {
  it('has no word in it twice', () => {
    const wrong = FOLDERS.flatMap((folder) => readdirSync(at(folder)).filter((name) => /\.m?js$/.test(name)).flatMap((name) => twiceIn(readFileSync(at(`${folder}/${name}`), 'utf8')).map(({ line, words }) => `${folder}/${name}:${line} has ${words.map((word) => `"${word}"`).join(', ')} twice`)));
    assert.deepEqual(wrong, []);
  });
  it('is seen where it has one, however it is written', () => {
    for (const code of ['/^(?:(?:on|at|on) )*me$/', '/(?:boys?|girl|boy)+x/', '/(?:(?:the )?bus|the bus|car){2,}/', '`^(?:a|b|a )*(?:${X}|of|in|of)*$`']) assert.equal(twiceIn(code).length, 1, code);
  });
  it('is let be where no word can be read two ways, or it is not repeated', () => {
    for (const code of ['/^(?:(?:on|at) )*(?:on|in)$/', '/(?:on|at|on) me/', '/(?:boys?|girls?)+/', '/(?:[a|b]|c)*/']) assert.deepEqual(twiceIn(code), [], code);
  });
});
