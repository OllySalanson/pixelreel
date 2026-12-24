// The chat on Add to Claude (site/pages/claude.html): what somebody asks, and the reel that comes back, a real one of ours to
// play there. It comes as Claude's answers do, a wall of words, until Reelie has rolled over them (claude.css). The first is
// there with no scripts at all; its box asks the others, one press each (site/js/chat.js).

/** What is asked, the reel it gets, the scene its picture rests on, and what Claude says with it. */
export const ASKED = [
  { ask: 'Why is the sky blue? Make it a pixel reel.', reel: 'blue-sky', scene: 2, says: 'Here it is. Press play.' },
  { ask: 'What does this pension letter want? Pixel reel.', reel: 'pension-letter', scene: 2, says: 'Less than it looks. Press play.' },
  { ask: 'How do I read my gas meter? Pixel reel, please.', reel: 'gas-meter', scene: 3, says: 'It takes a minute. Press play.' },
  { ask: 'Explain offside to me. Pixel reel. Slowly.', reel: 'offside-rule', scene: 4, says: 'Deep breath. Press play.' }
];

/** Every question and its reel, all but the first waiting; `titleOf` gives a reel's own name, `safe` makes words fit for a page, and `ball` is Reelie drawn. */
export const chatHtml = (titleOf, safe, ball = '') => `<div class="chat-in" aria-live="polite">${ASKED.map(({ ask, reel, scene, says }, i) => `
        <div class="chat-one" data-chat-one="${safe(ask)}"${i ? ' hidden' : ''}>
          <p class="chat-you"><span class="sr-only">You ask: </span>${safe(ask)}</p>
          <div class="chat-it">
            <p><span class="sr-only">Claude says: </span>${safe(says)}</p>
            <div class="chat-reel">
            <button class="poster" type="button" data-reel="${reel}" data-kicker="In a chat with Claude" aria-label="${safe(`Play ${titleOf(reel)}. About a minute`)}">
              <canvas class="shot" data-reel="${reel}" data-scene="${scene}" data-whole width="960" height="540" aria-hidden="true"></canvas>
              <span class="poster-title">${safe(titleOf(reel))}</span>
              <span class="poster-meta"><span class="poster-length" data-length="${reel}">About a minute</span></span>
            </button>
            <span class="chat-wall" aria-hidden="true">${'<i></i>'.repeat(9)}</span><span class="chat-ball" aria-hidden="true">${ball}</span>
            </div>
          </div>
        </div>`).join('')}
      </div>`;
