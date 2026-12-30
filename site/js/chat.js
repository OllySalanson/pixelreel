// Opens the question a link leads to (#its-id), shut or not: on Add to Claude (site/pages/claude.html), and on a letter's page (besidesHtml in service/site.mjs).
const open = () => { const one = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (one && one.matches('details')) one.open = true; };
addEventListener('hashchange', open);
document.addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest('a[href^="#"]')) setTimeout(open); });
open();
