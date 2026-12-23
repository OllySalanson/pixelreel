import { askAll } from './vs.mjs';
await askAll([
  ['git', 'what is the difference between git merge and git rebase'],
  ['race', 'what is a race condition'],
  ['incident', 'Explain this to my boss, who is not technical. On Tuesday at 09:12 the checkout service began returning 503s for about 14% of requests. Root cause: a deploy raised the connection pool limit per pod from 10 to 50, so 24 pods exhausted the database cap of 500 connections. Retries without backoff made it worse. Mitigated at 09:41 by rolling back. Follow-ups: put a connection pooler in front of the database, add exponential backoff with jitter, and alert on connections above 80%.']
]);
