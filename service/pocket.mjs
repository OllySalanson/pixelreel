// The home screen on the app page (/app): the apps everybody has, what each one sends you, and a gap among them (24 Dec 2026).
import { readShelf } from './shelf.mjs';

/** Each app: the bank's picture on it (none for Pixel Reel's own), the colour behind, its name, and what it sends. */
export const APPS = [
  ['storm-cloud', '#8fd0f5', 'Weather', 'Rain.'], ['', '', 'Pixel Reel', 'Room for a little one? I never send these.'], ['bank-book', '#e8b84a', 'Bank', 'Best not look.'],
  ['dumbbell', '#c4453d', 'Gym', 'You last opened this on 2 January.'], ['alarm-clock', '#574f64', 'Alarm', 'Five more minutes?'], ['salad', '#a7d3a8', 'Diet', 'Starts Monday.'],
  ['shoe', '#8be5d3', 'Steps', '41 today. Mostly to the fridge.'], ['croissant', '#2b6cb0', 'French', 'You left off at "bonjour".'], ['torch', '#21605b', 'Torch', 'On since Tuesday.'],
  ['sticky-note', '#fff6d6', 'Notes', '"Milk."'], ['film-camera', '#e58ca8', 'Photos', '9,214. Mostly of the cat.'], ['compass', '#6d333d', 'Compass', 'North is that way.']
];
let pictures = null;
export function drawing(name) {
  pictures ??= Object.assign({}, ...readShelf().groups.map((group) => group.pictures));
  return pictures[name];
}
