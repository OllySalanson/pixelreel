// Add to Claude (site/pages/claude.html): the chat's box asks the next question, and its reel comes; and a link to one of the
// questions at the foot of the page opens it.

/** What the box holds once `at` of `asks` has been asked: the next question, or null when it is the reader's own turn. */
export const nextAsk = (asks, at) => asks[at + 1] ?? null;

function startChat(chat) {
  const ones = [...chat.querySelectorAll('[data-chat-one]')], next = chat.querySelector('[data-chat-next]'), yours = chat.querySelector('[data-chat-yours]');
  const asks = ones.map((one) => one.dataset.chatOne);
  // every question waits in the box from the start, one over the other, so the box is always as tall as the longest
  const lines = asks.map((ask) => { const line = document.createElement('span'); line.textContent = ask; return line; });
  chat.querySelector('[data-chat-asks]').replaceChildren(...lines.slice(1));
  let at = 0;
  const box = () => {
    const ask = nextAsk(asks, at);
    lines.forEach((line) => { line.classList.toggle('is-off', line.textContent !== ask); });
    next.classList.toggle('is-off', ask === null);
    yours.classList.toggle('is-off', ask !== null);
  };
  next.addEventListener('click', () => {
    const held = document.activeElement === next;
    ones[at].classList.add('is-off');
    at += 1;
    ones[at].classList.remove('is-off');
    box();
    if (held && nextAsk(asks, at) === null) yours.focus();
  });
  // from here on what waits is out of sight but takes its room, so nothing moves as it comes (claude.css)
  ones.slice(1).forEach((one) => { one.classList.add('is-off'); one.hidden = false; });
  chat.querySelector('[data-chat-foot]').hidden = false;
  // lower down than the first screen, as on a phone, the first answer waits to be seen before Reelie rolls over it
  const first = chat.querySelector('.chat-reel');
  if (first && typeof IntersectionObserver === 'function' && first.getBoundingClientRect().top > innerHeight) {
    chat.classList.add('is-early');
    const seen = new IntersectionObserver((all) => { if (all.some((one) => one.isIntersecting)) { chat.classList.remove('is-early'); seen.disconnect(); } }, { threshold: 0.5 });
    seen.observe(first);
  }
  box();
}

if (typeof document !== 'undefined') {
  for (const chat of document.querySelectorAll('[data-chat]')) startChat(chat);
  const open = () => { const one = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (one && one.matches('details')) one.open = true; };
  addEventListener('hashchange', open);
  document.addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest('a[href^="#"]')) setTimeout(open); });
  open();
}
