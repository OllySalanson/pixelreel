#!/usr/bin/env node
// Draws the wall of small pictures on the prices page (plansHtml, service/member.mjs), one for each new reel somebody would get:
//   node scripts/plan-wall.mjs            writes site/art/plan-wall.png
// Every picture is one from the picture bank (bank/pictures), stood in the middle of a small night-time screen of its own, in the
// order named here. Edit the names and run it again; never the picture.
import { createCanvas } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PALETTE } from '../src/palette.js';
import { readPictures } from '../service/bank.mjs';
import { PLAN_WALL } from '../service/member.mjs';

const SKIES = ['#1b2745', '#24345c', '#17324a', '#2b2a52', '#1d3b46'];

export const WALL = `earth puppy volcano hot-air-balloon human-heart cup-of-tea crescent-moon love-letter robin toy-rocket
goldfish beach-umbrella cheeseburger penguin sunflower double-decker-bus coin eyeball owl deckchair
typewriter strawberry snail old-telephone football-boot treasure-chest cactus toaster bee sailing-boat
trumpet lemon hedgehog traffic-light violin snowball frog steam-train chess-knight birthday-cake
ghost magnet kitten fire-engine mushroom crown jellyfish alarm-clock ice-cream-van panda
brain watering-can duck hammer doughnut shooting-star rabbit old-key cinema coconut
dartboard koala bread-loaf gramophone butterfly jigsaw-piece lifebuoy ladybird saxophone tulip
pizza-slice basketball pirate-flag sheep neptune paintbox pear scooter knights-helmet comet
smart-meter pumpkin bird safe parrot chips medal compass toucan daffodil
grand-piano mailbox carrier-bag tractor cherries skull monkey teaspoon sandcastle spider
abacus dove canine-tooth iceberg calculator orange boiled-egg chequered-flag anchor lion-cub
armchair mars banana samba-drum cassette-tape blackbird teacup log-cabin snowman turtle
pyramid atom acorn chef-hat shell motorbike palette bowling-ball piglet lamp
clapperboard bench avocado fish medicine-bottle kitchen-timer fountain astronaut-helmet grapes fennec-fox
first-aid-kit chick campfire microscope watermelon gorilla christmas-stocking microchip pine-tree beach-ball
diamond full-moon baseball garlic magic-wand horseshoe kite aubergine train-engine squid
notebook meerkat hard-hat pie grey-cloud chestnut stethoscope castle-gate puffin rose
coffee-machine lizard golden-ticket game-menu-screen vinyl-record broccoli foal wheel gift-bow sundial
stopcock peach lantern swan rainbow boxing-glove guava cello beehive snowdrop
ice-skate food-parcel kingfisher cupcake police-car carrot film-projector zoetrope jupiter juggling-balls`.split(/\s+/);

if (process.argv[1] === import.meta.filename) {
  const bank = new Map(readPictures().map((one) => [one.name, one])), { across, wide, high, gap, there } = PLAN_WALL;
  const missed = WALL.filter((name) => !bank.has(name)), names = WALL.filter((name) => bank.has(name)).slice(0, there);
  if (missed.length || names.length < there) throw new Error(`${names.length} pictures for ${there} places. Not in the bank: ${missed.join(' ') || 'none'}`);
  const canvas = createCanvas(across * (wide + gap) - gap, there / across * (high + gap) - gap), at = canvas.getContext('2d');
  names.forEach((name, i) => {
    const { rows, colours = {} } = bank.get(name), left = (i % across) * (wide + gap), top = Math.floor(i / across) * (high + gap);
    const broad = Math.max(...rows.map((row) => row.length)), x0 = left + Math.floor((wide - broad) / 2), y0 = top + Math.floor((high - rows.length) / 2);
    if (broad > wide || rows.length > high) throw new Error(`${name} is ${broad} by ${rows.length}: too big for its place`);
    at.fillStyle = SKIES[(i * 3 + Math.floor(i / across)) % SKIES.length];
    at.fillRect(left, top, wide, high);
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.' && ch !== ' ') { at.fillStyle = colours[ch] ?? PALETTE[ch]; at.fillRect(x0 + x, y0 + y, 1, 1); } }));
  });
  writeFileSync(join(import.meta.dirname, '..', 'site', 'art', 'plan-wall.png'), await canvas.encode('png'));
}
