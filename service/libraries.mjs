// The two big libraries the service uses, Anthropic's (asking Claude) and the connector's (being asked by it), each loaded as it is first used. They are
// 500 of the 700 files the service was made of as it started, and no page needs either, while whoever wakes a service that sleeps waits for all it loads
// (calm.mjs; 24 Dec 2026). Import neither anywhere else in service/ (test/libraries.test.js).
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

/** Library `name`, loaded the first time it is called for, and there and then: it is the very one an import gives, so an error of its is known by its class wherever it is caught. */
const later = (name) => { let library = null; return () => (library ??= require(fileURLToPath(import.meta.resolve(name)))); };

const claude = later('@anthropic-ai/sdk');
const server = later('@modelcontextprotocol/sdk/server/index.js'), types = later('@modelcontextprotocol/sdk/types.js'), transport = later('@modelcontextprotocol/sdk/server/streamableHttp.js');

/** Anthropic's library: Anthropic().APIError and the rest. */
export const Anthropic = () => claude().default;

/** What the connector is made of: { Server, StreamableHTTPServerTransport, and each kind of request's schema }. */
export const connector = () => ({ ...types(), Server: server().Server, StreamableHTTPServerTransport: transport().StreamableHTTPServerTransport });

/** A client of the Claude API, as `new Anthropic(options)` is, made as it is first asked for anything. */
export function claudeClient(options) {
  let client = null;
  return new Proxy({}, { get: (_, key) => (client ??= new (Anthropic())(options))[key] });
}

/** Loads both, one after the other with room between them for whoever asks for something: for a moment when nobody is waiting (calm.mjs). */
export async function loadLibraries() {
  for (const load of [Anthropic, server, types, transport]) {
    load();
    await new Promise((ok) => { setImmediate(ok); });
  }
}
