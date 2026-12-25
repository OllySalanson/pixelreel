// What became of the emails the site sends (letters.mjs), for its owner's numbers (numbers.mjs): how many arrived, came back, or were marked as spam, of each kind.
// Resend tells of each at MAILED_PATH, signed, by the kind it was sent with (signInSender's `tag`). Nothing else of what it tells is kept, but that the next would be
// held back, with the sign-in asked for there (SignIns.became), and nothing is written in the log: not who it was to, nor what it said.
import { readBody } from './body.mjs';
import { isSigned } from './hello.mjs';
import { LETTERS } from './numbers.mjs';

/** Where Resend tells of them. Its webhook asks for email.delivered, email.bounced, email.suppressed and email.complained. */
export const MAILED_PATH = '/mailed/resend';

/** What each says became of the email. One held back, as its address sent another back before, never came either. */
const BECAME = { 'email.delivered': 'here', 'email.bounced': 'back', 'email.suppressed': 'back', 'email.complained': 'spam' };

/**
 * Whether Resend holds back every email to that address from then on, though it answers each as sent: once one came back for good (its `bounce` is Permanent), was marked as spam, or was held back itself.
 * A full inbox, or a mail server that was busy, is none of these (resend.com/docs/dashboard/emails/email-suppressions, read 25 Dec 2026).
 */
const holdsBack = ({ type, data }) => ['email.suppressed', 'email.complained'].includes(type) || (type === 'email.bounced' && data.bounce?.type === 'Permanent');

/** How many of the messages told of last are remembered, as Resend tells of one again where the answer was lost. */
const HEARD = 1000;

/** Hears of them: { path, handle(req, res) }. `hook` is the webhook's signing secret (whsec_...), and `tell(kind, became, to, held)` counts one, `to` who it was sent to, `held` whether every other to them is held back from then on. Throws where `hook` is no such secret. */
export function createMailed({ hook, tell, now = () => Date.now() }) {
  if (Buffer.from(String(hook).replace(/^whsec_/, ''), 'base64').length < 16) throw new Error('PIXELREEL_MAILED_HOOK is not a signing secret (whsec_...)');
  const heard = new Set();
  return {
    path: MAILED_PATH,
    async handle(req, res) {
      const say = (status, words) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(words)); };
      const body = await readBody(req, 64 * 1024);
      if (body === null || !isSigned(req.headers, body, hook, now())) { say(400, { error: 'That is not signed.' }); return; }
      let event;
      try { event = JSON.parse(body); } catch { event = null; }
      const id = req.headers['svix-id'], became = Object.hasOwn(BECAME, event?.type) ? BECAME[event.type] : null, kind = event?.data?.tags?.kind;
      if (became && Object.hasOwn(LETTERS, kind) && !heard.has(id)) {
        heard.add(id);
        if (heard.size > HEARD) heard.delete(heard.values().next().value);
        tell(kind, became, [event.data.to].flat()[0], holdsBack(event));
      }
      say(200, { ok: true });
    }
  };
}
