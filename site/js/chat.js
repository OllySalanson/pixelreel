// Add to Claude (site/pages/claude.html): a link to one of the questions at the foot of the page opens it.
const open = () => { const one = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (one && one.matches('details')) one.open = true; };
addEventListener('hashchange', open);
document.addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest('a[href^="#"]')) setTimeout(open); });
open();
