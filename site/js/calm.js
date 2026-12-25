// Whether to hold pictures still: when "Still" is chosen in Easier reading, or when the device asks for less motion and "Moving" is not chosen there.
// (Until 25 Dec 2026 the device had the last word, so there Moving was ticked, did nothing, and nothing said why.) Nothing here touches the page until it is asked, so Node can
// load the scripts that use it.
let asked = null;
const device = () => (asked ??= matchMedia('(prefers-reduced-motion: reduce)'));

/** Whether the device asks for less motion. */
export const asksStill = () => Boolean(globalThis.matchMedia) && device().matches;

export const calm = () => { const { motion } = document.documentElement.dataset; return motion === 'off' || (motion !== 'on' && device().matches); };

/** Calls `fn` whenever the answer may have changed (or any other comfort setting has). */
export function onComfortChange(fn) {
  device().addEventListener('change', fn);
  addEventListener('comfort', fn);
}
