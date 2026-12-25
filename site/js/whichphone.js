// Runs before the app page (/app) is drawn: which device it is on, and which button opens the way in there, so that the page
// opens on that one's own presses and nothing on it moves afterwards (24 Dec 2026). A plain script, not a module, as those wait
// for the page. It tells the devices apart as deviceOf in app.js does; test/pocket.test.js holds the two to the same answer.
//
// What each way in is, read off Apple's and Google's own help pages on 24 December 2026:
//   lines   Safari 27, the newest iPhones: three lines at the left of the address, then Share
//   dots    Safari 26: three dots at the right of the address, then Share
//   square  Safari before that, and Chrome on an iPhone: Share itself is there to press
//   more    Android, in Chrome: three dots at the right of the address, then Install and create shortcut
//   samsung Android, in Samsung Internet, the browser a Samsung phone comes with: three lines at the bottom right, Add page to, Home screen,
//           Add (Android Authority, 8 May 2025, and BrowserHow, 30 November 2026, read on 25 December). It names itself SamsungBrowser
//   fox     Android, in Firefox: three dots beside the address, More, then Add app to Home screen. It never offers to do it itself
//           (Firefox's own code, read the same day: AddToHomeScreenMenuItemProvider.kt, MoreMenuItemsProvider.kt)
{
  const root = document.documentElement, { userAgent = '', platform = '', maxTouchPoints = 0 } = navigator;
  const apple = /iPhone|iPad|iPod/.test(userAgent) || (platform === 'MacIntel' && maxTouchPoints > 1), android = !apple && /Android/.test(userAgent);
  root.dataset.phone = apple ? 'iphone' : android ? 'android' : 'computer';
  const safari = Number(/Version\/(\d+)/.exec(userAgent)?.[1] ?? 0);
  // one on somebody else's app's own page (a link pressed in Facebook) says no Safari at all, and cannot be added from there
  root.dataset.way = android ? /Firefox\//.test(userAgent) ? 'fox' : /SamsungBrowser\//.test(userAgent) ? 'samsung' : 'more' : !apple ? 'lines' : /CriOS|EdgiOS|FxiOS/.test(userAgent) || (safari && safari < 26) ? 'square' : safari === 26 ? 'dots' : 'lines';
  // and on Android it names itself, or the plain view an app shows a page in ("; wv)"): there is no Install behind its dots, and no offer comes
  if (apple ? !/Safari\//.test(userAgent) : android && /; wv\)|FB_IAB|FBAN|Instagram/.test(userAgent)) root.dataset.inside = 'yes';
}
