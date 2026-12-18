// Stand-ins for npm run ready's tests (test/ready.test.js, test/ready-exits.js): claude -p,
// a Claude login, the voice and the video.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readCall } from '../scripts/claude-login.mjs';

/**
 * Eight things to try, for the tests that make every one of them: the site has over a hundred (TRY_ONE and TRY_MORE in
 * site.mjs), and what is tested is the keeping, whatever they ask.
 */
export const TRY_ONE = ['Why do cats knead blankets?', 'How does a plane stay up?', 'Why is yawning catching?', 'How do bees make honey?'];
export const TRY_MORE = ['Why is the sea salty?', 'How do fireflies glow?', 'Why do onions make you cry?', 'How does a fridge keep cold?'];
export const EIGHT = [...TRY_ONE, ...TRY_MORE];

/** Stands in for npm run voices. */
export async function fakeRecord(dir) {
  const reel = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8'));
  mkdirSync(join(dir, 'audio'), { recursive: true });
  const clips = reel.scenes.map((s, i) => ({ text: s.say, file: `clip${i}.mp3`, seconds: 6 }));
  clips.forEach((c) => writeFileSync(join(dir, 'audio', c.file), `ID3 ${c.text}`));
  writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
}
export const fakeVideo = async (dir, out) => writeFile(out, 'an mp4');
export const fakePicture = async () => Buffer.from('a png');

/** A Claude login's folder in `under`, with a credentials file on `plan`. */
export function fakeHome(under, plan = 'max') {
  const dir = mkdtempSync(join(under, 'home-'));
  writeFileSync(join(dir, '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'never read', subscriptionType: plan, rateLimitTier: `default_claude_${plan}` } }));
  return dir;
}

/** What claude -p writes for one call: its start, the login's weekly use, and the reply. */
export const written = (text, { keySource = 'none', weekly = 0.3, model = 'claude-sonnet-5-5' } = {}) => [
  { type: 'system', subtype: 'init', apiKeySource: keySource, model },
  ...(weekly === null ? [] : [{ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'seven_day', unifiedWindows: { seven_day: { utilization: weekly } } } }]),
  { type: 'result', subtype: 'success', is_error: false, result: text, stop_reason: 'end_turn', usage: { input_tokens: 10, cache_read_input_tokens: 5, cache_creation_input_tokens: 0, output_tokens: 20 } }
].map((line) => JSON.stringify(line)).join('\n');

/**
 * Stands in for claude -p: answers the writer with a reel about the question that opens on its answer (never the question
 * said back, which padding in service/depth.mjs sends back to be written again), the critic with
 * nothing wrong, and the check with ok, by what each is told. Notes every call.
 */
export function fakeClaude({ keySource = 'none', weekly = () => 0.3 } = {}) {
  const calls = [];
  const run = async (call) => {
    const system = readFileSync(call.args[call.args.indexOf('--system-prompt-file') + 1], 'utf8');
    const asked = JSON.parse(call.input).message.content;
    calls.push({ ...call, system, asked });
    const words = asked.filter((b) => b.type === 'text').map((b) => b.text).join('');
    let text = 'ok';
    if (system.startsWith('You write pixel reels')) {
      const question = EIGHT.find((q) => words.includes(q)) ?? 'Something';
      text = JSON.stringify({
        format: 'pixelreel/1', title: question.replace(/\?$/, ''), topic: 'science', general: true,
        scenes: [
          { title: 'One', caption: 'First.', say: `The answer to "${question}" comes first.${' So it goes on, and that is why.'.repeat(7)}`, picture: { type: 'big', text: 'ONE' } },
          { title: 'Two', caption: 'Then.', say: `And then the rest.${' So it goes on, and that is why.'.repeat(7)}`, picture: { type: 'big', text: 'TWO' } }
        ]
      });
    } else if (system.startsWith('You are the critic')) text = '{"faults": [], "pictures": [], "wishes": []}';
    else if (system.startsWith('You check the facts') || system.startsWith('You have the last word')) text = '{"lines": []}';
    return readCall(written(text, { keySource, weekly: weekly(calls.length) }), 0);
  };
  return { calls, run };
}
