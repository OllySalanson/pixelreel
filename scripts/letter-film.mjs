// The picture beside "What does this letter want?", the first of the home page's things to try on a phone (npm run films): somebody holds up an official
// letter, its red heading first, with a yellow note stuck on it. On the grid the drawn answers are drawn on (answers/grid.mjs), in their manner.
export function drawLetter(scene, t, px) {
  const WALL = '#4b7d92', WALL1 = '#5a8fa3', WH = '#fffdf4', SH = '#dcd6c6', SH2 = '#b9b2a0', RED = '#d8433e', RED1 = '#ee7467', RED2 = '#a82c2f', GY = '#9aa3ad', GO = '#ffd84f', GO1 = '#fff0b0', S = '#c98d5c', S1 = '#e3ae7e', S2 = '#9c6238', CO = '#7a4bb0', CO1 = '#9a6fd0', CO2 = '#5a3389';
  px.rect(0, 0, 107, 61, WALL); px.ellipse(46, 24, 48, 34, WALL1);
  // the fingers behind it, and then the paper, tipped a little, light from the upper left
  px.outlined(() => { for (let i = 0; i < 4; i++) px.ellipse(82 + i * 1.5, 30 + i * 7, 9, 4, i % 2 ? S : S1); });
  px.outlined(() => px.poly([[17, 7], [72, 2], [80, 66], [24, 70]], WH)); px.poly([[66, 3], [72, 2], [80, 66], [73, 66]], SH); px.line(67, 4, 74, 62, SH2);
  px.poly([[21, 11], [65, 7], [66, 17], [22, 21]], RED); px.poly([[21, 11], [65, 7], [65, 9], [21, 13]], RED1); px.poly([[22, 19], [66, 15], [66, 17], [22, 21]], RED2);
  for (const [a, w] of [[25, 11], [39, 7], [49, 12]]) px.poly([[a, 17 - (a - 21) * 0.09 - 2], [a + w, 17 - (a + w - 21) * 0.09 - 2], [a + w, 17 - (a + w - 21) * 0.09 + 0.6], [a, 17 - (a - 21) * 0.09 + 0.6]], WH);
  for (let i = 0; i < 6; i++) { const y = 27 + i * 5.6, x = 24 + i * 0.5, w = [40, 34, 41, 22, 39, 30][i]; px.line(x, y, x + w, y - w * 0.09, i === 3 ? RED : GY, i === 3 ? 2 : 1); }
  // whose it is, stuck on it: a yellow note with a smile
  px.outlined(() => px.poly([[8, 28], [27, 25], [30, 43], [11, 46]], GO)); px.poly([[8, 28], [27, 25], [27, 27], [9, 30]], GO1); px.rect(15, 33, 2, 3, '#1a1a24'); px.rect(22, 32, 2, 3, '#1a1a24'); px.line(15, 39, 18, 41, '#1a1a24'); px.line(18, 41, 23, 40, '#1a1a24'); px.line(23, 40, 25, 37, '#1a1a24');
  // the thumb in front, the hand and its sleeve off the edge
  px.outlined(() => { px.poly([[74, 40], [92, 28], [107, 34], [107, 61], [88, 61], [80, 54]], S); px.poly([[96, 24], [110, 20], [110, 64], [94, 64]], CO); }); px.poly([[96, 24], [110, 20], [110, 24], [96, 28]], CO1); px.poly([[94, 58], [110, 54], [110, 64], [94, 64]], CO2); px.line(96, 26, 94, 60, CO2);
  px.outlined(() => px.poly([[58, 40], [62, 36], [78, 38], [88, 36], [90, 48], [76, 47], [61, 45]], S1)); px.rect(59, 39, 6, 4, '#f6d3b0'); px.line(66, 45, 78, 46, S2); px.line(82, 50, 92, 46, S2);
}
