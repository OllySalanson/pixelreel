// What else is on, for whoever moves the aerial on the page for no internet (aerial.js): each a still life with one joke in it, drawn
// by the player's own stage from what is written here, so it needs nothing from anywhere. The drawings are the picture bank's own
// (bank/pictures), copied, and test/app.test.js holds them to it.
export const DRAWINGS = {
  "snail": {"rows":[".k.k.......kkkk.....",".k.k.....kkooookk...",".k.k....kooooooook..",".k.k...koooNNNNoook.",".kkk...kooNooooNook.","ksksk..kooNoNNoNook.","ksssk..kooNoNooNook.","kssssk.koooooNNoook.",".kssssskkooooooook..",".kssssssskkooookkkk.",".kssssssssskkkkssssk","..ksssssssssssssssk.","...kkkkkkkkkkkkkkk.."]},
  "finish-line": {"rows":["kk..................kk","kek................kek","kek................kek","kekkkkkkkkkkkkkkkkkkek","kerrrrrrrrrrrrrrrrrrek","kekkkkkkkkkkkkkkkkkkek","kek................kek","kek................kek","kek................kek","kek................kek","kkkkkkkkkkkkkkkkkkkkkk","kwkkwwkkwwkkwwkkwwkkwk","kkwwkkwwkkwwkkwwkkwwkk","kkkkkkkkkkkkkkkkkkkkkk"]},
  "sheep": {"rows":[".......kkk..kkk..kkk..","......kwwwkkwwwkkwwwk.",".....kwwwwwwwwwwwwwwwk","..kkkkkwwwwwwwwwwwwwwk",".khhhhhkwwwcwwwwwcwwwk","khwhhhhkwwwwwwwwwwwwk.","khhhhhhkwwwwcwwwwwwcwk","khhhhhkwwwwwwwwwwwwwwk",".kkkkkwwwcwwwwwwcwwwwk",".....kwwwwwwwwwwwwwwk.","......kwwwwwwwwwwwwwk.",".......khkhkkkkkhkhk..",".......khkhk...khkhk..",".......khkhk...khkhk..",".......kkkkk...kkkkk.."],"colours":{"h":"#4a4f5a"}},
  "paint-tin": {"rows":["...........kkkkkkkkkk...",".kkkkkkkkkkeeeccccrrrk..","kSSSSSSSSSkehecccSrrrrk.","kdddddddddkeheccccrrrrrk",".kkkkkkkkkkhhhcScrrrrrRk","....keerrrrkkkkkkkkkkkk.","....kerrwwrrrrrrrrek....","....keerrrrrrrrrreek....","....kkkerreeeeeeekkk....","....keekrrkkkkkkkeek....","....keeerreeeeeeeehk....","..kkkweerreeeeeeeehkkk..",".khhkweeeeeeeeeeeewkhhk.","..kkkwrrrrrrrrrrrrwkkk..","....krwrrrrrrrrrrwRk....","....krrwrrrrrrrrwRRk....","....krrrwwrrrrwwrRRk....","....krrrrrwwwwrrrRRk....","....krrrrrrrrrrrrRRk....","....kweeeeeeeeeeehhk....","....kkeeeeeeeeeehhkk....","......kkkkkkkkkkkk......"],"colours":{"h":"#6f8296"}},
  "weather-map": {"rows":["kkkkkkkkkkkkkkkkkkkkkkkk","kgygygyggbbbbbbbbbbbbbbk","kggkkkggggbbbbbbbbbbbbbk","kgkyyykggggbbbrrbbrrbbbk","kykyyykyggggbrrrrrrrrrrk","kgkyyykggggbbbbbbbbbbbbk","kggkkkggggggbbbbbbbbbbbk","kgygygyggggggbbbbbbbbbbk","kgggggggggggggbbbbbbbbbk","kggggggkkkgggggbbbbbbbbk","kgggggkwwwkkkgggbbbbbbbk","kggggkwwwwwwwkgggbbbbbbk","kggggkeeeeeeekggggbbbbbk","kgggggkkkkkkkggggggbbbbk","kggggggbggbgggggggggbbbk","kgggggbggbggggggggggbbbk","kggggggggggggggggggggbbk","kkkkkkkkkkkkkkkkkkkkkkkk"]},
  "goose": {"rows":["....kkkk.............","...kwwwwk............",".kkkwkwwk............","kooowwwwk............","koookwwwk............",".kkk.kwwk............",".....kwwk............",".....kwwk............",".....kwwk............",".....kwwk............",".....kwwwk....kkkk...","....kwwwwwkkkkwwwwkk.","....kwwwwwwwwwwwwwwwk","....kwwwwwwwcccwwwwwk","....kwwwwwwcccccwwwk.",".....kwwwwwwwwwwwwk..","......kkwwwwwwwkkk...","........kkkkkkk......",".........kok..kok....",".......koook.kook....",".......kkkkk.kkkk...."]}
};

/** What is on, by where the aerial finds it, in hundredths of the way along. The first is where it starts: the page's own cartoon. */
export const CHANNELS = [
  { spot: 8 },
  {
    spot: 32, says: 'Snail racing. Day 4.',
    picture: { type: 'stage', place: 'outside', things: [
      { id: 'end', is: 'finish-line', spot: 'far-left', size: 'big' }, { id: 'a', is: 'snail', spot: 'middle' }, { id: 'b', is: 'snail', spot: 'far-right' }
    ], moves: [{ do: 'say', who: 'b', text: 'Slow down' }] }
  },
  {
    spot: 54, says: 'The news, read by a sheep.',
    picture: { type: 'stage', place: 'office', things: [
      { id: 'mic', is: 'microphone', spot: 'left' }, { id: 'sheep', is: 'sheep', spot: 'middle', size: 'big' }
    ], moves: [{ do: 'say', who: 'sheep', text: 'Grass is up' }] }
  },
  {
    spot: 74, says: 'Paint drying. The final.',
    picture: { type: 'stage', place: 'home', things: [
      { id: 'tin', is: 'paint-tin', spot: 'left', size: 'big' }, { id: 'cat', is: 'cat', spot: 'right' }
    ], moves: [{ do: 'say', who: 'cat', text: 'Any minute now' }] }
  },
  {
    spot: 94, says: 'The weather. There will be some.',
    picture: { type: 'stage', place: 'office', things: [
      { id: 'map', is: 'weather-map', spot: 'middle', size: 'big' }, { id: 'goose', is: 'goose', spot: 'far-right' }
    ], moves: [{ do: 'say', who: 'goose', text: 'Take a coat' }] }
  }
];
