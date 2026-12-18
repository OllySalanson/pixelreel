#!/usr/bin/env node
// The throwaway email addresses an account may not be made with (service/accounts.mjs): brings service/throwaway.txt
// up to date from the list kept by the disposable-email-domains project, which is in the public domain (CC0).
//   npm run throwaway                    fetches the list
//   npm run throwaway -- --from <file>   takes it from a file already fetched
// Each line must be a plain domain, and none may be one of the everyday ones people really use (EVERYDAY), or nothing changes.
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

const SOURCE = 'https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/main/disposable_email_blocklist.conf';
const DOMAIN = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;
/** Email that real people use, which a list gone wrong must never refuse. */
export const EVERYDAY = ['gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'hotmail.co.uk', 'live.com', 'live.co.uk', 'msn.com', 'yahoo.com', 'yahoo.co.uk', 'icloud.com', 'me.com', 'mac.com', 'aol.com', 'proton.me', 'protonmail.com', 'btinternet.com', 'sky.com', 'virginmedia.com', 'talktalk.net', 'gmx.com', 'gmx.co.uk', 'zoho.com', 'fastmail.com', 'mail.com', 'comcast.net', 'verizon.net', 'att.net'];

const { values } = parseArgs({ options: { from: { type: 'string' } } });
const text = values.from ? await readFile(values.from, 'utf8') : await (async () => {
  const res = await fetch(SOURCE);
  if (!res.ok) throw new Error(`the list could not be fetched: ${res.status}`);
  return res.text();
})();
const domains = [...new Set(text.split('\n').map((line) => line.trim().toLowerCase()).filter((line) => line && !line.startsWith('#')))].sort();
const odd = domains.filter((domain) => !DOMAIN.test(domain));
if (odd.length) throw new Error(`${odd.length} lines are not domains, such as "${odd[0].slice(0, 60)}": nothing changed`);
const everyday = domains.filter((domain) => EVERYDAY.includes(domain));
if (everyday.length) throw new Error(`the list names ${everyday.join(', ')}, which real people use: nothing changed`);
if (domains.length < 1000) throw new Error(`only ${domains.length} domains: nothing changed`);
const out = new URL('../service/throwaway.txt', import.meta.url);
await writeFile(out, `# Throwaway email domains, refused for accounts (service/accounts.mjs). From ${SOURCE}, in the public domain (CC0 1.0). Remade by npm run throwaway.\n${domains.join('\n')}\n`);
console.log(`${domains.length} throwaway domains in service/throwaway.txt`);
