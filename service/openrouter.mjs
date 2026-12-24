// A writer that is not Claude, reached through OpenRouter (openrouter.ai), which sells many
// companies' models through one API: since 17 Dec 2026, Meta's Muse Ember 1.1 may write the
// website's reels, where PIXELREEL_WRITER says so (docs/service.md, "Another writer"). This is
// the client it is asked through: it answers the one call the writer makes of the Claude API
// (beta.messages.stream(...).on('text', ...).finalMessage()) in the same shape, so that
// writer.mjs asks it as it asks Claude, and the service's own checks, layout mend and pacing
// are the same whoever writes.
//
// What a visitor gives goes only to a host that keeps none of it as a matter of course and
// trains on none of it: every request asks OpenRouter for zero data retention and no data
// collection, and names the only hosts it may go to, with no other to fall back on (PRIVATE).
// For Muse Ember that is Google's alone, under Google's "safety retention": Google may keep words
// its safety checks flag, for up to 90 days, to look into abuse, and never trains on them (chosen
// on 17 Dec 2026; the privacy page says so). Where no such host will take a request, it
// fails and Claude writes the reel instead (eitherWriter in writer.mjs).
//
// The key is a setting (PIXELREEL_OPENROUTER_KEY, a Google secret on the live service), never
// in the code, and is never written to the log. OpenRouter's own limit on the key is what
// bounds its spending: once reached, every request is turned away, and Claude writes.
import { requestTokens } from './costs.mjs';

/** The settings that make another writer: PIXELREEL_WRITER=openrouter:<model>, such as openrouter:meta/muse-ember-1.1. */
export const WRITER_SETTING = /^openrouter:([a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._:-]*)$/i;

/** The model PIXELREEL_WRITER names, or null where it names none (Claude writes every reel). Throws if it names one wrongly. */
export function writerModel(setting) {
  if (setting === undefined || setting === null || setting === '' || setting === 'claude') return null;
  const m = WRITER_SETTING.exec(String(setting).trim());
  if (!m) throw new Error(`PIXELREEL_WRITER: "${setting}" is not "claude" or "openrouter:<maker>/<model>"`);
  return m[1];
}

/**
 * The hosts a model may run on, by OpenRouter's name for them, where any of them keeps nothing.
 * Muse Ember 1.1 runs at Meta and at Google (Vertex); only Google's is zero data retention, under
 * Google's "safety retention", which keeps nothing unless its safety checks flag it, and never
 * trains on it (OpenRouter's endpoint list, read 17 Dec 2026). It takes pictures there, and no PDF (tried 18 Dec 2026). A model not here may go to any
 * host OpenRouter says keeps nothing.
 */
export const HOSTS = { 'meta/muse-ember-1.1': ['google-vertex'] };

/**
 * What the website says of a model here: its name (How it works), and whose computers run it and what they may keep (the
 * privacy page; HOSTS). A model not here is named by its own id, as run by other companies.
 */
export const PLAINLY = {
  'meta/muse-ember-1.1': { name: 'Muse Ember', whose: 'Google', runs: "[Google](https://policies.google.com/privacy)'s computers", keeps: 'Google may keep words its safety checks flag for up to 90 days' }
};

/** What every request asks of OpenRouter's routing: only hosts that keep nothing and train on nothing, and no other if they fail. */
export const PRIVATE = (model) => ({ zdr: true, data_collection: 'deny', allow_fallbacks: false, ...(HOSTS[model] ? { only: HOSTS[model] } : {}) });

/** OpenRouter's chat API. */
export const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

/** Something OpenRouter answered with other than a reply: `status` is its HTTP status, 0 where it never answered. */
export class OpenRouterError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'OpenRouterError';
    this.status = status;
  }

  /** True if OpenRouter turned the key itself away (refused, or its spending limit reached), so that no request can be written until that is put right. */
  get turnedAway() {
    return this.status === 401 || this.status === 402 || this.status === 403;
  }
}

/** What a request's content is in OpenRouter's (OpenAI's) words: text as text, a picture as a data address, a document's words as text. */
function contentOf(content) {
  if (typeof content === 'string') return content;
  return content.map((block) => {
    if (block.type === 'text') return { type: 'text', text: block.text };
    if (block.type === 'image' && block.source?.type === 'base64') return { type: 'image_url', image_url: { url: `data:${block.source.media_type};base64,${block.source.data}` } };
    if (block.type === 'document' && block.source?.type === 'text') return { type: 'text', text: block.source.data };
    // a PDF is never sent: the host takes none, and OpenRouter would read one with services of its own, which may keep it (tried 18 Dec 2026). Its words are read here (pdf.mjs)
    throw new OpenRouterError(`a ${block.type} cannot be sent to OpenRouter`);
  });
}

/** The words of an assistant's turn: its text alone. */
const said = (content) => (typeof content === 'string' ? content : content.filter((block) => block.type === 'text').map((block) => block.text).join(''));

/**
 * The request OpenRouter is sent for one the writer would send the Claude API (`params`): the
 * system words first, the turns after, the effort as the model's reasoning effort (its thinking
 * left out of the reply), the usage with its cost asked for, and PRIVATE. What only Claude takes
 * (prompt caching's marks, betas, server-side fallbacks) is left out. Tools are never sent: a reel
 * that needs a page read or a search is Claude's to write.
 */
export function requestOf(params) {
  if (params.tools?.length) throw new OpenRouterError('tools cannot be offered through OpenRouter');
  const system = typeof params.system === 'string' ? params.system : (params.system ?? []).map((block) => block.text).join('\n');
  const messages = [
    ...(system ? [{ role: 'system', content: system }] : []),
    ...params.messages.map((m) => (m.role === 'assistant' ? { role: 'assistant', content: said(m.content) } : { role: 'user', content: contentOf(m.content) }))
  ];
  const effort = params.output_config?.effort;
  return {
    model: params.model, messages, max_tokens: params.max_tokens, stream: true,
    ...(effort ? { reasoning: { effort, exclude: true } } : {}),
    usage: { include: true },
    provider: PRIVATE(params.model)
  };
}

/** How OpenRouter says a reply ended, as the Claude API says it. */
const STOPPED = { stop: 'end_turn', length: 'max_tokens', content_filter: 'refusal', error: 'error' };

/** About what a whole reel comes to, in tokens, its thinking with it. */
const REEL_TOKENS = 2000;

/**
 * A client for the writer (writer.mjs) that asks OpenRouter with `key`: beta.messages.stream(params,
 * { signal }) streams the reply, telling each 'text' handler the text so far, and finalMessage()
 * gives back the whole reply as the Claude API would, with `usage.cost` (US dollars, as OpenRouter
 * billed it) and `host` (which of the hosts answered). `currentMessage` is the reply so far, as the Claude API's client has
 * it, for what one that breaks off cost (brokenOffCents, costs.mjs): once OpenRouter has taken the request, a whole reel's
 * worth, as Google goes on writing after nobody listens, and OpenRouter bills it. Nothing is tried again here: a failure is
 * the writer's to hand over to Claude. A request takes no longer than `timeout` ms.
 */
export function openRouterClient({ key, fetch = globalThis.fetch, timeout = 90_000, title = 'Pixel Reel' }) {
  if (!key) throw new Error('no OpenRouter key: set PIXELREEL_OPENROUTER_KEY');
  async function run(params, signal, onText, onTaken) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(new OpenRouterError(`no reply in ${timeout / 1000} s`)), timeout);
    const abort = () => stop.abort(signal.reason ?? new OpenRouterError('stopped'));
    signal?.addEventListener('abort', abort, { once: true });
    try {
      let res;
      try {
        res = await fetch(OPENROUTER_URL, {
          method: 'POST', signal: stop.signal,
          headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', 'x-title': title },
          body: JSON.stringify(requestOf(params))
        });
      } catch (err) {
        throw stop.signal.aborted ? stop.signal.reason : new OpenRouterError(`OpenRouter could not be reached: ${err.message}`);
      }
      if (!res.ok) {
        // its words say why (no host that keeps nothing, the key's limit reached), never anything of the key itself
        const why = (await res.text().catch(() => '')).slice(0, 300);
        throw new OpenRouterError(`OpenRouter answered ${res.status}: ${why}`, res.status);
      }
      let text = '', usage = null, finish = null, host = null, failed = null, buffer = '';
      // what it is counted as until its bill comes, which is with its last words
      const unbilled = { input_tokens: requestTokens(params.system ?? '') + requestTokens(params.messages), output_tokens: REEL_TOKENS };
      const billed = () => (usage ? { input_tokens: usage.prompt_tokens ?? 0, output_tokens: usage.completion_tokens ?? 0, cost: usage.cost ?? null } : unbilled);
      onTaken(() => ({ content: [{ type: 'text', text }], usage: billed() }));
      const decoder = new TextDecoder();
      try {
        for await (const chunk of res.body) {
          buffer += decoder.decode(chunk, { stream: true });
          for (let at = buffer.indexOf('\n'); at >= 0; at = buffer.indexOf('\n')) {
            const line = buffer.slice(0, at).trim();
            buffer = buffer.slice(at + 1);
            if (!line.startsWith('data:')) continue;
            const data = line.slice(5).trim();
            if (data === '[DONE]') continue;
            let piece;
            try { piece = JSON.parse(data); } catch { continue; }
            if (piece.error) { failed = piece.error; continue; }
            host ??= piece.provider ?? null;
            if (piece.usage) usage = piece.usage;
            const choice = piece.choices?.[0];
            if (choice?.finish_reason) finish = choice.finish_reason;
            const more = choice?.delta?.content;
            if (more) { text += more; onText(more, text); }
          }
        }
      } catch (err) {
        throw stop.signal.aborted ? stop.signal.reason : new OpenRouterError(`OpenRouter's reply was cut off: ${err.message}`);
      }
      if (failed) throw new OpenRouterError(`OpenRouter's reply failed: ${String(failed.message ?? JSON.stringify(failed)).slice(0, 300)}`, Number(failed.code) || 0);
      return {
        model: params.model, host, stop_reason: STOPPED[finish] ?? (finish ? finish : 'end_turn'),
        content: [{ type: 'text', text }],
        usage: billed()
      };
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
    }
  }
  const stream = (params, { signal = null } = {}) => {
    const handlers = [];
    let soFar = () => undefined;
    const self = {
      on(event, fn) { if (event === 'text') handlers.push(fn); return self; },
      get currentMessage() { return soFar(); },
      finalMessage: () => run(params, signal, (more, text) => { for (const fn of handlers) fn(more, text); }, (now) => { soFar = now; })
    };
    return self;
  };
  return { beta: { messages: { stream } } };
}
