// A gas bill told on a stage, for tests that need a whole reel made of the player's own places and things: the example Claude is shown (service/mcp.mjs) has some of the bank's.
import { readFileSync } from 'node:fs';

export const GAS_BILL = JSON.parse(readFileSync(new URL('./fixtures/gas-bill-on-a-stage.json', import.meta.url), 'utf8'));
