// The stage's library: the people, things and places a stage is built from, drawn once and
// used by every reel after. Each drawing is rows of palette letters (palette.js), drawn two
// picture pixels to one of its own, so the stage has one size of pixel throughout. A new
// drawing comes in through the weekly sheet (docs/library.md): what reels wished for, drawn,
// and said yes to before it goes in.
//
// People are drawn as who they are (26 Nov 2026): a woman, a man, a girl, a boy, a baby,
// an older woman and an older man, each taking any skin and hair, and a person, an outline that
// is anyone at all. What they wear says what they do: a doctor's coat, scrubs, a hi-vis vest, a
// suit. Pure data: no DOM.

/**
 * The people, in rows where S is skin, H hair, C their top, T their trousers or skirt and U
 * their shoes, so one drawing is anyone. `older` people are given grey or white hair when the
 * reel does not say.
 */
export const PEOPLE = {
  woman: {
    rows: [
      '.....HHHH....',
      '...HHHHHHH...',
      '..HHHHHHHHH..',
      '..HHSSSSSHH..',
      '..HSSkSkSSH..',
      '..HSSSSSSSH..',
      '..HHSSRSSHH..',
      '..HHHSSSHHH..',
      '..HHH.S.HHH..',
      '...HCCCCCH...',
      '..CCCCCCCCC..',
      '.SCCCCCCCCCS.',
      '.SCCCCCCCCCS.',
      '.S.CCCCCCC.S.',
      '.S.CCCCCCC.S.',
      '...TTTTTTT...',
      '..TTTTTTTTT..',
      '..TTTTTTTTT..',
      '.TTTTTTTTTTT.',
      '....SS.SS....',
      '....SS.SS....',
      '....SS.SS....',
      '...UUU.UUU...'
    ]
  },
  man: {
    rows: [
      '.............',
      '....HHHHH....',
      '...HHHHHHH...',
      '...HSSSSSH...',
      '...SSkSkSS...',
      '...SSSSSSS...',
      '...SSSRSSS...',
      '....SSSSS....',
      '.....SSS.....',
      '...CCCCCCC...',
      '..CCCCCCCCC..',
      '.CCCCCCCCCCC.',
      '.CCCCCCCCCCC.',
      '.SCCCCCCCCCS.',
      '.S.CCCCCCC.S.',
      '...CCCCCCC...',
      '...TTTTTTT...',
      '...TTTTTTT...',
      '...TTT.TTT...',
      '...TTT.TTT...',
      '...TTT.TTT...',
      '...TTT.TTT...',
      '..UUUU.UUUU..'
    ]
  },
  girl: {
    rows: [
      '...HHHHH...',
      '.HHHHHHHHH.',
      'HHHSSSSSHHH',
      'HHSkSSSkSHH',
      'H.SSSSSSS.H',
      '..SSSRSSS..',
      '...SSSSS...',
      '..CCCCCCC..',
      '.CCCCCCCCC.',
      'SCCCCCCCCCS',
      'S.TTTTTTT.S',
      '.TTTTTTTTT.',
      'TTTTTTTTTTT',
      '...SS.SS...',
      '...SS.SS...',
      '..UUU.UUU..'
    ]
  },
  boy: {
    rows: [
      '...HHHHH...',
      '..HHHHHHH..',
      '..HSSSSSH..',
      '..SkSSSkS..',
      '..SSSSSSS..',
      '..SSSRSSS..',
      '...SSSSS...',
      '..CCCCCCC..',
      '.CCCCCCCCC.',
      'SCCCCCCCCCS',
      'S.CCCCCCC.S',
      '..TTTTTTT..',
      '..TTT.TTT..',
      '..SSS.SSS..',
      '..SSS.SSS..',
      '.UUUU.UUUU.'
    ]
  },
  baby: {
    rows: [
      '...HHH...',
      '..SSSSS..',
      '.SkSSSkS.',
      '.SSSRSSS.',
      '..SSSSS..',
      '.CCCCCCC.',
      'SCCCCCCCS',
      '.CCCCCCC.',
      'SSCCCCCSS',
      '.SS...SS.'
    ]
  },
  'older-woman': {
    older: true,
    rows: [
      '.....HHH.....',
      '....HHHHH....',
      '...HHHHHHH...',
      '..HHSSSSSHH..',
      '..HkkSSkkSH..',
      '..HSSSSSSSH..',
      '...SSSRSSS...',
      '....SSSSS....',
      '.....SSS.....',
      '...CCCCCCC...',
      '..CCCCCCCCC..',
      '.SCCCCCCCCCS.',
      '.SCCCCCCCCCS.',
      '.S.CCCCCCC.S.',
      '...CCCCCCC...',
      '..TTTTTTTTT..',
      '..TTTTTTTTT..',
      '..TTTTTTTTT..',
      '..TTTTTTTTT..',
      '....SS.SS....',
      '....SS.SS....',
      '....SS.SS....',
      '...UUU.UUU...'
    ]
  },
  'older-man': {
    older: true,
    rows: [
      '.............',
      '.............',
      '....SSSSS....',
      '..HSSSSSSSH..',
      '..HkkSSkkSH..',
      '...SSSSSSS...',
      '...SHHHHHS...',
      '....SSSSS....',
      '.....SSS.....',
      '...CCCCCCC...',
      '..CCCCCCCCC..',
      '.CCCCCCCCCCC.',
      '.CCCCCCCCCCC.',
      '.SCCCCCCCCCS.',
      '.S.CCCCCCC.S.',
      '...CCCCCCC...',
      '...TTTTTTT...',
      '...TTTTTTT...',
      '...TTT.TTT...',
      '...TTT.TTT...',
      '...TTT.TTT...',
      '...TTT.TTT...',
      '..UUUU.UUUU..'
    ]
  },
  // F is the outline's head and T its legs: everyday, both are the colour of its top, so it is one colour all over
  person: {
    outline: true,
    rows: [
      '.....kkk.....',
      '....kFFFk....',
      '...kFFFFFk...',
      '...kFFFFFk...',
      '...kFFFFFk...',
      '....kFFFk....',
      '.....kkk.....',
      '...kkkkkkk...',
      '..kCCCCCCCk..',
      '.kCCCCCCCCCk.',
      '.kCCCCCCCCCk.',
      '.kCkCCCCCkCk.',
      '.kCkCCCCCkCk.',
      '.kCkCCCCCkCk.',
      '..kkCCCCCkk..',
      '...kTTTTTk...',
      '...kTTkTTk...',
      '...kTTkTTk...',
      '...kTTkTTk...',
      '...kTTkTTk...',
      '...kTTkTTk...',
      '...kTTkTTk...',
      '...kkk.kkk...'
    ]
  }
};

/** Somebody nobody knows the look of, beside a real person: the outline with eyes. */
export const EYED = PEOPLE.person.rows.map((row, i) => (i === 2 ? '...kFkFkFk...' : row));
/** Anybody at all, as a stage draws them: with a mouth too, and no skin or hair to make them anyone. */
export const FACED = EYED.map((row, i) => (i === 4 ? '...kFFRFFk...' : row));

/** Hats, as rows drawn over the top of a person's head: C, A and Z are the outfit's own colours. */
const HATS = {
  chef: ['.kkkkk.', 'kwwwwwk', 'kwwwwwk', 'kwwwwwk', '.kwwwk.', 'kkkkkkk'],
  'hard-hat': ['..kkkkk..', '.kyyyyyk.', 'kyyyyyyyk', 'kkkkkkkkk'],
  helmet: ['..kkkkk...', '.kyyyyyk..', 'kyyykyyyk.', 'kkkkkkkkkk'],
  peaked: ['.kkkkkkk.', 'kBBBBBBBk', 'kwkwkwkwk', 'kkkkkkkkk'],
  woolly: ['...kk...', '..kwwk..', '.kkAAkk.', 'kAAAAAAk', 'kyAyAyAk'],
  cap: ['..kkkk...', '.kAAAAk..', 'kAAAAAAkk', 'kkkkkkkkk'],
  'sun-hat': ['...kkkkk...', '..kyyyyyk..', '.kkbbbbbkk.', 'kyyyyyyyyyk', '.kkkkkkkkk.'],
  crown: ['ky.kyk.yk', 'kyykyykyk', 'kyyyyyyyk', 'kyrybyryk', 'kkkkkkkkk'],
  'army-helmet': ['..kkkkk..', '.kAAZAAk.', 'kAZAAAZAk', 'kkkkkkkkk'],
  'officer-cap': ['.kkkkkkk.', 'kwwwwwwwk', 'kBBByBBBk', 'kkkkkkkkk'],
  tricorn: ['...kkkkk...', '.kkNNNNNkk.', 'kNNNNNNNNNk', 'kkNNNNNNNkk', '.kkkkkkkkk.'],
  bonnet: ['..kkkkkk..', '.kZZZZZZk.', 'kZZZZZZZZk', 'kZAAAAAAZk', 'kk......kk'],
  nightcap: ['...kkkkkkk.', '..kAAAAAAAk', '.kAAAAkkkwk', 'kAAAAAk.kk.', 'kkkkkkk....'],
  mortarboard: ['kkkkkkkkkkk', 'keeeeeeeeek', 'kkkkkkkkkky', '..kZZZZZk.y'],
  pointed: ['....kk.....', '...kCCk....', '...kCCk....', '..kCCyCk...', '..kCyyyCk..', '.kCCCCCCk..', 'kkkkkkkkkkk'],
  wreath: ['.gGgGgGg.', 'gG.....Gg'],
  plume: ['..rr.', '.rRr.', '.rr..', '..k..'],
  'nurse-cap': ['.kkkkk.', 'kwwgwwk', 'kwgggwk', 'kkkkkkk'],
  cowboy: ['....kkkkk....', '...knnknnk...', 'k..knnnnnk..k', 'knkkNNNNNkknk', '.knnnnnnnnnk.', '..kkkkkkkkk..'],
  sailor: ['...kkkkk...', '..kwwwwwk..', '.kwwwwwwwk.', '.kwwwwwwwk.', 'kweeeeeeewk', '.kkkkkkkkk.'],
  'top-hat': ['.kkkkkkk.', '.kZZZZZk.', '.kZZZZZk.', '.kAAAAAk.', 'kZZZZZZZk', 'kkkkkkkkk'],
  santa: ['.....kkk...', '....kCCCk..', '...kCCCCCkk', '..kCCCCCkwk', '.kAAAAAAAk.', 'kAAAAAAAAAk', '.kkkkkkkkk.'],
  tam: ['.kkkkkkkkk.', 'kZZZZZZZZZk', 'kZZZZZZZZZk', '.kkkkkkkkk.', '..kTwTwTk..'],
  halo: ['.yyyyy.', 'y.....y', '.yyyyy.', '.......', '.......'],
  candles: ['..y...y...y..', '..o...o...o..', '.kwk.kwk.kwk.', '.kwk.kwk.kwk.', 'kgGgGgGgGgGgk', '.kkkkkkkkkkk.'],
  crest: ['..rRrRr..', '.rRrRrRr.', '.........'],
  kuwagata: ['y.......y', '.y.....y.', '..yyryy..', '.........'],
  bicorne: ['.....kkk.....', '..kkkkkkkkk..', 'kkkkkkbwrkkkk', '.kkkkkkkkkkk.', '.............'],
  mitre: ['....k....', '...kAk...', '..kAZAk..', '.kAZZZAk.', '.kAAZAAk.', 'kZZZZZZZk', 'kkkkkkkkk'],
  'black-tricorn': ['...kkkkkkk...', 'kkkkkkkkkkkkk', 'kAAkkkkkkkAAk', '.kAAAAAAAAAk.'],
  'flat-cap': ['..kkkkkk...', '.knnNnnnk..', 'knnnnnnnnkk', 'kkkkkkkkkkk'],
  brodie: ['....kkkkk....', '..kkZZZZZkk..', '.kZZZZZZZZZk.', 'kkkkkkkkkkkkk'],
  kepi: ['.kkkkkkk.', '.kCCCCCk.', '.kCCyCCk.', '.kCCCCCk.', 'kkkkkkkkk'],
  slouch: ['...kkkkk...', '..kNNNNNk..', '.kkNNNNNkk.', 'kNNNNNNNNNk', '.kkkkkkkkk.'],
  campaign: ['....kkk....', '...knknk...', '..knnnnnk..', 'kkNNNNNNNkk', 'knnnnnnnnnk', '.kkkkkkkkk.'],
  bandana: ['..kkkkkk...', '.kAAwAAAk..', 'kAAAAAwAAkk', 'kkkkkkkkkAk'],
  'elf-hat': ['......kyk', '.....kCk.', '....kCCk.', '...kCCCk.', '.kAAAAAAk', 'kkkkkkkkk'],
  alpine: ['...kkkkk.w.', '..kGGGGGkw.', '..krrrrrk..', 'kkGGGGGGGkk', '.kkkkkkkkk.'],
  'frill-cap': ['..kwkwk..', '.kwwwwwk.', '.kkkkkkk.'],
  'pith-helmet': ['...kkkkk...', '..kccccck..', '.kccccccck.', '.kNNNNNNNk.', 'kccccccccck', '.kkkkkkkkk.'],
  'sou-wester': ['...kkkkk...', '..kyyyyyk..', '.kyyyyyyyk.', 'kyyyyyyyyyk', 'kkkkkkkkkkk'],
  ushanka: ['..kkkkkkk..', '.kNNNrNNNk.', 'kNNrrrrrNNk', 'kNNNrrrNNNk', 'kNNNrNrNNNk', 'kNNNNNNNNNk'],
  bearskin: ['..kkkkk..', '.kekkkkk.', '.kekkkkk.', 'rkekkkkk.', 'rkkkkkkk.', '.kkkkkkk.', '.kkkkkkk.'],
  'tudor-bonnet': ['..kkkkkkk..', '.kkkkkkkkk.', 'kkrkwkbkrkk', '.kkkkkkkkk.'],
  'jester-hat': ['y...y...y', 'C..kZk..Z', 'Ck.kZk.kZ', '.CCCZZZZ.', 'kkkkkkkkk'],
  'bee-hat': ['...kkkkk...', '..kwwwwwk..', 'kkwwwwwwwkk', 'kwwwwwwwwwk', '.kkkkkkkkk.'],
  sombrero: ['....kkkkk....', '...kccccck...', '...kcycyck...', '.kkkkkkkkkkk.', 'kcycycycycyck', '.kkkkkkkkkkk.'],
  'greek-crest': ['...rRr...', '..rRrRr..', '..rRrRr..', '.........'],
  'gent-hat': ['.kkkkkkk.', '.kekkkkk.', '.kekkkkk.', '.kekkkkk.', 'kkkkkkkkk', 'kkkkkkkkk'],
  capotain: ['..kkkkk..', '.kekkkkk.', '.kekkkkk.', '.kkyyykk.', '.kkykykk.', 'kkkkkkkkk'],
  'robin-cap': ['.......r.', '..kkkkkr.', '.kCCCCCk.', 'kCCCCCCCk', '.kkkkkkk.'],
  'miner-helmet': ['..kkkkk..', '.kAAAAAk.', 'kAAywyAAk', 'kkkkkkkkk'],
  beret: ['..kkkkk...', '.kAAAAAkk.', 'kAAAAAAAAk', '.kkkkkkkk.'],
  deerstalker: ['...kkkkk...', '..kCZCZCk..', '.kZCZCZCZk.', 'kkCZCZCZCkk', 'k.kkkkkkk.k'],
  'lion-head': ['..kkkkkkk..', '.kyrryrryk.', 'krrrwrwrrrk', 'krwkrrrkwrk', 'kyrrrrrrryk', 'kwwwwwwwwwk', '.kkkkkkkkk.'],
  'dragon-head': ['.y.......y.', '.yy.....yy.', '..kgggggk..', '.kgwkgkwgk.', 'kgggggggggk', 'rgrwwwwwrgr', 'r..kkkkk..r'],
  'non-la': ['......k......', '....kkckk....', '..kkccccckk..', 'kkccccccccckk', 'kkkkkkkkkkkkk'],
  'feather-crown': ['..r.y.g.p..', '.rr.yyg.pp.', '.rryyggbpp.', '..ryygbbp..', '.kyryyybyk.', '.kkkkkkkkk.'],
  'witch-hat': ['......kk...', '.....kCk...', '....kCCk...', '...kCCCk...', '..kAAAAAk..', '.kCCCCCCCk.', 'kkkkkkkkkkk'],
  'party-hat': ['...w...', '..kZk..', '..kAk..', '.kZAZk.', 'kkkkkkk'],
  'jockey-cap': ['..kkkkk...', '.kCZCZCk..', 'kCZCZCZCk.', 'kkkkkkkkkk'],
  fedora: ['...kkkkk...', '..kZZkZZk..', '..kZZZZZk..', '..kkkkkkk..', 'kZZZZZZZZZk', '.kkkkkkkkk.'],
  'hockey-helmet': ['...kkkkk...', '..kZZZZZk..', '.kZZZwZZZk.', '.kZkkkkkZk.', '.k.......k.'],
  'qing-hat': ['....y....', '...kyk...', '..krrrk..', '.krrrrrk.', 'kZZZZZZZk', 'kkkkkkkkk'],
  chada: ['....y....', '...kyk...', '...yry...', '..kyyyk..', '..yrgry..', '.kyyyyyk.', 'kyyyyyyyk'],
  pillbox: ['..kkkkk..', '.kZZyZZk.', '.kkkkkkk.'],
  boater: ['...kkkkk...', '..kccccck..', '..krrrrrk..', 'kkcccccccck', '.kkkkkkkkk.'],
  antenna: ['....r....', '....k....', '...kek...', '.kkkkkkk.'],
  'pumpkin-stalk': ['...gg....', '..gGg.gg.', '...Gggg..', '.kkkkkkk.'],
  antlers: ['n.n.....n.n', 'nnn.....nnn', '.nn.....nn.', '..n.....n..', '.kkkkkkkkk.'],
  'bee-antennae': ['k.......k', '.k.....k.', '..k...k..', '.kkkkkkk.'],
  'cat-ears': ['.k.....k.', 'kpk...kpk', 'kCCk.kCCk'],
  'tree-star': ['...y...', '..yyy..', 'yyyyyyy', '.yyyyy.', '.y...y.'],
  'unicorn-horn': ['..y..', '..o..', '.yyy.', '.oyo.'],
  'shark-fin': ['...k...', '..kCk..', '.kCCCk.', '.kCCCk.'],
  'bunny-ears': ['.kk...kk.', 'kCAk.kCAk', 'kCAk.kCAk', 'kCAk.kCAk', 'kCCk.kCCk'],
  'tiger-ears': ['.kkk...kkk.', 'kCwCk.kCwCk'],
  shako: ['...w...', '..kwk..', '.kkkkk.', '.kAAAk.', '.kkkkk.', '.kkkkk.', 'kkkkkkk'],
  'panda-ears': ['.kk.....kk.', 'kkkk...kkkk'],
  'plumed-hat': ['.........ww..', '...kkkkk.www.', '..kkkkkkk..w.', 'kkkkkkkkkkkkk'],
  'flower-hat': ['...kkkkk...', '..kyyyyyk..', '.kryAygAyk.', 'kkkkkkkkkkk'],
  holly: ['.gg.gg.', 'gGgrgGg', '..rrr..'],
  'gift-bow': ['.kk...kk.', 'kAAk.kAAk', '.kAAkAAk.', '..kAAAk..'],
  'fox-ears': ['.k.....k.', 'kCk...kCk', 'kCCk.kCCk'],
  'cow-horns': ['c.......c', 'ck.....kc'],
  'frog-eyes': ['.kkk...kkk.', 'kwwwk.kwwwk', 'kwkwkkkwkwk'],
  'pig-ears': ['.k.....k.', 'kAk...kAk'],
  comb: ['.k.k.k.', 'kAkAkAk', 'kAAAAAk'],
  'mouse-ears': ['.kkk.....kkk.', 'kCAAk...kAACk', 'kCAAk...kAACk', '.kkk.....kkk.'],
  'owl-eyes': ['.kkk.kkk.', 'kyyykyyyk', 'kykykykyk', '.kkkokkk.'],
  'giraffe-horns': ['.N...N.', '.N...N.'],
  'donkey-ears': ['.k.....k.', 'kAk...kAk', 'kCk...kCk', 'kZk...kZk', 'kZk...kZk', 'kCk...kCk'],
  'alien-antennae': ['g.......g', 'k.......k', '.k.....k.', '..k...k..'],
  'banana-tip': ['...nn...', '...nn...', '..kCCk..', '.kCCCCk.'],
  'strawberry-leaves': ['...gg...', 'g.gGGg.g', 'gGGGGGGg'],
  'carrot-leaves': ['.g.g.g.', '.g.g.g.', '..ggg..', '..GGG..'],
  'pineapple-crown': ['g..g..g', '.g.g.g.', '.gGgGg.', '..GGG..'],
  cherry: ['..g..', '.rrr.', 'rrwrr', '.rrr.'],
  'corn-silk': ['.n.n.n.', '.nnnnn.', '..ZZZ..'],
  'chick-tuft': ['..k..', '.kCk.'],
  'raccoon-ears': ['.kk...kk.', 'kZCk.kCZk'],
  'round-ears': ['.kk.....kk.', 'kCCk...kCCk'],
  'squirrel-ears': ['.k.....k.', 'kCk...kCk'],
  'pizza-crust': ['..kkkkk..', '.kZZZZZk.', 'kZZZZZZZk'],
  'fish-fin': ['...kk..', '..kwk..', '.kCCk..', 'kCCCCk.'],
  'ice-cream-top': ['..r..', '.rwr.', '..g..'],
  'devil-horns': ['.k.....k.', 'kCk...kCk', 'kCk...kCk'],
  'cactus-flower': ['.kpk.', 'kpypk', '.kpk.'],
  'apple-stalk': ['...kGk.', '..kGGk.', '.knkk..', '..n....'],
  'dragon-spikes': ['..k.k.k..', '.kAkAkAk.'],
  antennae: ['k.....k', '.k...k.', '..k.k..'],
  'cake-candles': ['.y.y.y.', '.r.b.g.', '.r.b.g.', 'kAAAAAk'],
  'peacock-crest': ['.k.k.k.', 'kZkZkZk', '.k.k.k.'],
  'grape-stalk': ['..n..', '.GnG.', 'GG.GG'],
  'gnome-hat': ['....k....', '...krk...', '...krk...', '..krrrk..', '..krrrk..', '.krrrrrk.', 'kkkkkkkkk'],
  'liberty-crown': ['k..k..k..k', '.kAkAkAkA.', '..kAAAAAk.', '.kkkkkkkk.'],
  'uncle-sam-hat': ['.kkkkkkk.', '.kwrwrwk.', '.kwrwrwk.', '.kbwbwbk.', 'kkkkkkkkk'],
  'flapper-band': ['.......w.', '......wk.', 'kAAAAAAAk'],
  morion: ['...rrr...', '..rrrr...', '.keeeeek.', 'keeeeeeek'],
  flame: ['....y....', '...yoy...', '..yoroy..', '...yoy...', '....k....', '....k....'],
  'jackal-ears': ['.k.....k.', 'kAk...kAk', 'kAk...kAk', 'kCCk.kCCk', 'kCCCkCCCk'],
  'bull-horns': ['c.........c', 'cc.......cc', '.cc.....cc.', '..ckkkkkc..'],
  'traffic-cone': ['....k....', '...kCk...', '...kwk...', '..kCCCk..', '..kwwwk..', '.kCCCCCk.'],
  'acorn-cap': ['....n....', '....n....', '.kNnNnNk.', 'kNnNnNnNk', 'kNnNnNnNk'],
  'aubergine-cap': ['....g....', '...gGg...', '.gGgGgGg.', 'gGg.g.gGg'],
  'britannia-helm': ['..rrrrr..', '.rrrrrrr.', '.kAAAAAk.', 'kAAAAAAAk', 'kAkkkkkAk'],
  'hatter-hat': ['.kkkkkkk.', '.kNNNNNk.', '.kNNwwNk.', '.kNNwwNk.', 'kkAAAAAkk', 'kNNNNNNNk'],
  funnel: ['....k....', '....e....', '...kek...', '..keeek..', '.keeeeek.'],
  'puss-hat': ['.C.......C.ww', '.CC.kkk.CCwww', '..kkkkkkkk.w.', 'kkkkkkkkkkkkk'],
  'pan-cap': ['.....kA..', '....kCkA.', '...kCCCk.', '..kCCCCCk', '.kkkkkkk.'],
  fez: ['..kkkkk..', '..krrrk.k', '..krrrkk.', '.kkkkkkk.'],
  'batting-helmet': ['..kkkkk..', '.kAAAAAk.', 'kAAwAAAAk', 'kAAAAAAAk', 'kAkkkkkkkk'],
  farion: ['..kkkkk..', '.kAAAAAk.', 'kAAAAAAAk'],
  'warden-cap': ['.kkkkkkk.', 'kCCCyCCCk', 'kAAAAAAAk', 'kkkkkkkkk'],
  'cycle-helmet': ['..kkkkk..', '.kAkAkAk.', 'kAAkAkAAk', 'kAAkAkAAk', 'kkkkkkkkk'],
  'paper-hat': ['...kkk...', '.kkwwwkk.', '.kwwwwwk.', '.kAAAAAk.', '.kkkkkkk.'],
  montera: ['...kkkkk...', '..kkkkkkk..', '.kkkkkkkkk.', 'kkkk...kkkk', 'kkk.....kkk'],
  'gandhi-cap': ['....www....', '..wwwewww..', '.wwwwewwww.', '.wwwwewwww.'],
  hennin: ['....Zw...', '....Zww..', '...ZZZww.', '...ZAZ.w.', '..ZZZZZww', '..ZAZAZ.w', '.AAAAAAAw'],
  'welsh-hat': ['..kkkkk..', '..kkkkk..', '.kkkkkkk.', '.kkkkkkk.', '.kkkkkkk.', 'kkkkkkkkk', '.wwwwwww.'],
  spangenhelm: ['....e....', '..keeek..', '.keeyeek.', 'keeeyeeek', 'kyyyyyyyk'],
  'air-hat': ['..kkkkkk..', '.kAAAyAAk.', '.kAAAAAAk.', '..kkkkkk..'],
  'weld-visor': ['.kkkkkkkkk.', 'kZZZZZZZZZk', 'kZkkkkkkkZk', 'kZkGGGGGkZk', 'kZkGwGGGkZk', 'kZkkkkkkkZk', '.kkkkkkkkk.'],
  'flower-ribbons': ['..r.y.r.y..', '.ryrwryrwyr', 'grbrgyrgbrg'],
  'rabbi-hat': ['...kkkkk...', '..kekkkkk..', '..kkkkkkk..', '..kkkkkkk..', 'kkkkkkkkkkk'],
  'guard-cap': ['.kkkkkkk.', 'kkkkykkkk', 'kyyyyyyyk', '.kkkkkkk.'],
  gele: ['....kkkkkkk....', '..kkCACCACCkk..', '.kCCACCACCACCk.', 'kCACCACCACCACCk', 'kCCACCACACCACCk', '.kCCACACACACCk.', '..kkkkkkkkkkk..'],
  fila: ['.kkkkk....', 'kCCCCCkk..', 'kCCACCCCk.', 'kACACACACk', 'kkkkkkkkkk'],
  'catrina-hat': ['...w....rrr..w...', '..www..rryrrwww..', '.pp.w.oorrroow...', 'pppp.ooyookkkk.pp', '.pkkkkoookkkkkppp', 'kkkkkkkkkkkkkkkkk', '.kAkAkAkAkAkAkAk.'],
  'white-turban': ['...kkkkk...', '.kkwwwwwkk.', 'kwwcwwwcwwk', 'kwcwwcwwcwk', 'kwwwcwwwwwk', '.kkkkkkkkk.'],
  'xhosa-wrap': ['...kkkkkkk...', '.kkCCkkCCkkk.', 'kCCkkCCkkCCkk', 'kkkCCkkCCkkCk', 'kCCkkkCCkkCCk', '.kwkwkwkwkwk.', '..kkkkkkkkk..'],
  'band-shako': ['....www..', '...www...', '.kkkkkkk.', '.kAAyAAk.', '.kAyyyAk.', '.kyyyyyk.', 'kkkkkkkkk']
};

/** How most of one people look, for somebody a reel gives no skin or hair (usualLook). */
const DEEP = { skins: ['deep'], hairs: ['black'] }, BROWN = { skins: ['medium', 'deep'], hairs: ['black'] }, TAN = { skins: ['medium'], hairs: ['black'] }, FAIR = { skins: ['light', 'medium'], hairs: ['black'] };
/** The dress of one people. A kilt, a hijab and everyday clothes go with anybody. */
export const DRESS_LOOKS = {
  ...Object.fromEntries(['maasai', 'gele', 'agbada', 'xhosa-dress', 'kente'].map((name) => [name, DEEP])),
  ...Object.fromEntries(['sari', 'gandhi-cap', 'chaniya-choli', 'galabeya', 'thobe', 'pharaoh', 'ancient-egyptian'].map((name) => [name, BROWN])),
  ...Object.fromEntries(['barong', 'thai-dance', 'hula'].map((name) => [name, TAN])),
  ...Object.fromEntries(['kimono', 'samurai', 'hanbok', 'ao-dai', 'tang-suit', 'chinese-emperor', 'rice-farmer'].map((name) => [name, FAIR]))
};
/** The people a label names somebody as one of. Those who look every way, as the British, Romans, South Africans and Israelis do, are left to chance, and so is a girl called Maya. */
const NAMED_LOOKS = [
  [/\b(?:west indian|african|nigerian|ghanaian|kenyan|ugandan|tanzanian|ethiopian|somali|sudanese|congolese|rwandan|senegalese|zimbabwean|zulu|xhosa|yoruba|maasai|caribbean|jamaican|haitian|barbadian|windrush|aboriginal)s?\b/i, DEEP],
  [/\b(?:indian|pakistani|bengali?|bangladeshi|punjabi|tamil|sri lankan|egyptian)s?\b/i, BROWN],
  [/\b(?:nepali|nepalese|sherpa|thai|filipino|filipina|indonesian|malay|hawaiian|samoan|polynesian|m[a\u0101]ori|aztec|mayan|inca|native american)s?\b/i, TAN],
  [/\b(?:chinese|japanese|korean|mongol|mongolian|tibetan|vietnamese|inuit)s?\b/i, FAIR]
];
/**
 * The look that goes with somebody's dress or the people their label names, or null: by chance alone nearly half were pale, and a Maasai
 * herder was blond and so was an Egyptian baker (24 Dec 2026). Whoever is described is drawn as described, whatever they wear.
 */
export function usualLook({ wears, label }) {
  if (Object.hasOwn(DRESS_LOOKS, wears ?? '')) return DRESS_LOOKS[wears];
  const says = String(label ?? '').replace(/\bsouth africans?\b/gi, '');
  return NAMED_LOOKS.find(([people]) => people.test(says))?.[1] ?? null;
}

/**
 * What a person can wear, which says what they do: the colours of their top (C), trousers or
 * skirt (T), shoes (U), an accent (A) and a second (Z), the parts added (PARTS, in their own
 * order), gloves (a letter their hands are drawn in), and a hat. `says` is what the writer is
 * told it is for, and `who` the words for whom it shows, any one of which a reader shown it
 * without its name must say (npm run library -- outfits --look). Where men and boys, or a baby, wear
 * something else, `men` and `baby` say what is different on them (outfitOn). A person with no `wears`
 * is in everyday clothes.
 */
export const WEARS = {
  everyday: null,
  'doctor-coat': { C: '#f4f4ee', T: '#2b3a52', A: '#8fb8e8', add: ['coat', 'shirt', 'stethoscope'], says: 'a doctor or a scientist', who: ['doctor', 'scientist', 'surgeon', 'medic', 'lab'] },
  nurse: { C: '#2b5fa8', T: '#2b3a52', A: '#f4f4ee', add: ['collar'], hat: 'nurse-cap', says: 'a nurse', who: ['nurse'] },
  scrubs: { C: '#3aa6a0', T: '#3aa6a0', says: 'anyone working at a hospital, a dentist or a vet', who: ['nurse', 'doctor', 'surgeon', 'dentist', 'vet', 'medic', 'medical', 'hospital', 'healthcare'] },
  'hi-vis': { C: '#f2e12b', T: '#2b3a52', A: '#8a96a8', add: ['stripe'], says: 'someone working by a road or a railway, a steward', who: ['worker', 'hi vis', 'high vis', 'safety', 'steward', 'road', 'railway', 'construction'] },
  builder: { C: '#ff8c2a', T: '#4a4f5a', A: '#c9ced6', add: ['stripe'], hat: 'hard-hat', says: 'a builder or an engineer on a site', who: ['builder', 'construction', 'engineer', 'site'] },
  suit: { C: '#3a404c', T: '#3a404c', A: '#d63a3a', add: ['tie', 'lapels'], says: 'someone at work in an office, a bank or a council', who: ['business', 'businessman', 'businesswoman', 'office', 'banker', 'manager', 'executive', 'politician', 'lawyer'] },
  chef: { C: '#f4f4ee', T: '#3a3a44', hat: 'chef', says: 'a chef or a cook', who: ['chef', 'cook', 'baker'] },
  apron: { A: '#f4f4ee', add: ['apron'], says: 'someone serving in a shop, a cafe or a kitchen', who: ['shop', 'shopkeeper', 'cafe', 'waiter', 'waitress', 'barista', 'server', 'cook', 'kitchen', 'baker'] },
  overalls: { T: '#3b6fb6', add: ['straps'], says: 'a mechanic, a farmer, a plumber, someone doing a job with their hands', who: ['mechanic', 'farmer', 'plumber', 'painter', 'handyman', 'worker'] },
  police: { C: '#1f2d4a', T: '#1f2d4a', A: '#f4f4ee', add: ['collar'], hat: 'peaked', says: 'a police officer', who: ['police', 'policeman', 'policewoman', 'police officer', 'cop'] },
  firefighter: { C: '#2b2b33', T: '#2b2b33', A: '#f2e12b', add: ['stripe'], hat: 'helmet', says: 'a firefighter', who: ['firefighter', 'fireman', 'firewoman'] },
  postie: { C: '#d63a3a', T: '#1f2d4a', A: '#1f2d4a', Z: '#7a4a24', add: ['sash', 'bag'], hat: 'cap', says: 'someone delivering the post or parcels', who: ['postman', 'postwoman', 'postal', 'post', 'mail', 'delivery', 'courier'] },
  'school-uniform': { C: '#24476b', T: '#5a5f6a', A: '#d63a3a', add: ['tie'], says: 'a pupil at school', who: ['pupil', 'student', 'school', 'schoolboy', 'schoolgirl', 'schoolchild'] },
  'winter-coat': { C: '#6b7a3a', A: '#3a3a2a', Z: '#55622e', gloves: 'A', add: ['coat', 'sleeves', 'gloves', 'quilted', 'fur-hood'], says: 'someone out in the cold', who: ['winter', 'cold', 'snow', 'arctic', 'polar', 'ski', 'skier', 'parka'] },
  'sports-kit': { C: '#d63a3a', T: '#f4f4ee', add: ['shorts'], says: 'someone playing sport, in red', who: ['footballer', 'football', 'soccer', 'player', 'athlete', 'sport'] },
  cap: { A: '#1f4e9c', hat: 'cap', says: 'everyday clothes and a cap', who: ['cap', 'casual'] },
  'sun-hat': { hat: 'sun-hat', says: 'everyday clothes and a sun hat: summer, a festival, the beach', who: ['sun hat', 'summer', 'beach', 'tourist', 'holiday'] },
  spacesuit: { C: '#f4f4ee', T: '#f4f4ee', U: '#8a96a8', A: '#d63a3a', Z: '#1f4e9c', gloves: 'e', add: ['trousers', 'sleeves', 'gloves', 'panel', 'space-helmet'], says: 'an astronaut', who: ['astronaut', 'spaceman', 'spacewoman', 'cosmonaut', 'space'] },
  camouflage: { C: '#6b7a3a', T: '#6b7a3a', U: '#3a2f24', A: '#454f26', Z: '#a08f5c', add: ['trousers', 'sleeves', 'camo'], hat: 'army-helmet', says: 'a soldier', who: ['soldier', 'army', 'military', 'troops'] },
  'royal-robe': { C: '#6a2a8a', A: '#f4f4ee', add: ['robe', 'sleeves', 'ermine'], hat: 'crown', says: 'a king or a queen', who: ['king', 'queen', 'royal', 'royalty', 'monarch', 'prince', 'princess', 'emperor', 'empress'] },
  armour: { C: '#a9b3bf', T: '#a9b3bf', U: '#6f7a88', A: '#6f7a88', Z: '#d63a3a', gloves: 'A', add: ['trousers', 'sleeves', 'gloves', 'plates', 'emblem', 'helm'], hat: 'plume', says: 'a knight, or a soldier long ago', who: ['knight', 'armour', 'armor', 'medieval', 'warrior'] },
  judge: { C: '#b02a30', A: '#f4f4ee', add: ['robe', 'sleeves', 'bands', 'wig'], says: 'a judge', who: ['judge', 'justice'] },
  barrister: { C: '#24242c', T: '#3a404c', A: '#f4f4ee', add: ['coat', 'sleeves', 'bands', 'short-wig'], says: 'a barrister in court, for the prosecution or the defence', who: ['barrister', 'lawyer', 'prosecutor', 'prosecution', 'defence', 'counsel', 'advocate', 'attorney', 'solicitor'] },
  officer: { C: '#1f2d4a', T: '#1f2d4a', A: '#ffcc4d', add: ['trousers', 'sleeves', 'buttons'], hat: 'officer-cap', says: 'a pilot, a ship\u2019s captain or an officer in uniform', who: ['pilot', 'captain', 'officer', 'admiral', 'navy', 'naval', 'sailor'] },
  habit: { C: '#6b4a2a', A: '#d8c8a0', add: ['robe', 'sleeves', 'belt', 'hood'], says: 'a monk or a nun', who: ['monk', 'nun', 'friar'] },
  referee: { C: '#f4f4ee', T: '#1a1a1a', A: '#1a1a1a', add: ['stripes'], says: 'a referee', who: ['referee', 'umpire', 'ref'] },
  'ball-gown': { C: '#c2407a', add: ['gown'], says: 'someone dressed for a ball or a red carpet', who: ['gown', 'ball', 'evening dress', 'princess', 'red carpet', 'film star', 'celebrity', 'formal', 'party'] },
  'period-coat': { C: '#5a3a5a', T: '#d8c8a0', A: '#f4f4ee', Z: '#ffcc4d', add: ['breeches', 'coat', 'sleeves', 'cravat', 'buttons', 'wig'], hat: 'tricorn', says: 'someone from the 1700s', who: ['1700s', '18th century', 'colonial', 'georgian', 'founding father', 'revolution', 'historical', 'period'] },
  clergy: { C: '#2b2b33', A: '#f4f4ee', Z: '#ffcc4d', add: ['robe', 'sleeves', 'dog-collar', 'pendant'], says: 'a vicar or a priest', who: ['priest', 'vicar', 'pastor', 'minister', 'clergy', 'clergyman', 'reverend', 'preacher'] },
  'ancient-robe': { C: '#e0d2b0', A: '#9a4a2a', U: '#7a4a24', add: ['robe', 'sleeves', 'sash'], says: 'someone in ancient or Bible times', who: ['ancient', 'biblical', 'bible', 'roman', 'greek', 'shepherd', 'robe'] },
  'racing-suit': { C: '#d63a3a', T: '#d63a3a', A: '#f4f4ee', gloves: 'k', add: ['trousers', 'sleeves', 'gloves', 'stripe', 'crash-helmet'], says: 'a racing driver', who: ['racing', 'racer', 'race', 'driver', 'formula', 'f1', 'motorcyclist', 'biker'] },
  superhero: { C: '#1f4e9c', T: '#1f4e9c', U: '#d63a3a', A: '#d63a3a', Z: '#ffcc4d', gloves: 'A', add: ['trousers', 'sleeves', 'gloves', 'emblem', 'mask', 'cape'], says: 'a superhero', who: ['superhero', 'hero'] },
  'period-dress': { C: '#2f4a3a', A: '#f4f4ee', Z: '#c8a46a', add: ['gown', 'sleeves', 'collar'], hat: 'bonnet', says: 'someone from long ago, such as the 1800s, in a long dress', who: ['victorian', '1800s', '19th century', 'edwardian', 'tudor', 'pioneer', 'puritan', 'pilgrim', 'historical', 'period', 'olden', 'old-fashioned', 'noblewoman'] },
  graduate: { C: '#2b2b33', Z: '#2b2b33', add: ['robe', 'sleeves'], hat: 'mortarboard', says: 'a graduate', who: ['graduate', 'graduation', 'academic', 'professor'] },
  wizard: { C: '#4a2f8a', A: '#ffcc4d', add: ['robe', 'sleeves', 'stars'], hat: 'pointed', says: 'a witch or a wizard', who: ['wizard', 'witch', 'sorcerer', 'sorceress', 'mage', 'magician'] },
  prisoner: { C: '#ff7a1a', T: '#ff7a1a', add: ['trousers', 'patch'], says: 'a prisoner', who: ['prisoner', 'inmate', 'convict', 'prison', 'jail'] },
  paramedic: { C: '#2f6b3a', T: '#2f6b3a', A: '#e8f040', Z: '#f4f4ee', add: ['trousers', 'stripe', 'cross'], says: 'a paramedic', who: ['paramedic', 'ambulance', 'emt', 'medic', 'rescue'] },
  toga: { C: '#f4f4ee', A: '#8a2a3a', U: '#7a4a24', add: ['knee', 'sash'], hat: 'wreath', says: 'an ancient Roman or Greek', who: ['roman', 'greek', 'toga', 'ancient', 'senator', 'emperor'] },
  'protective-suit': { C: '#f2e12b', T: '#f2e12b', gloves: 'k', add: ['trousers', 'sleeves', 'gloves', 'hazmat'], says: 'someone kept safe from chemicals or germs', who: ['hazmat', 'protective', 'hazard', 'chemical', 'biohazard', 'decontamination', 'cleanroom', 'beekeeper'] },
  'hospital-gown': { C: '#a8d0e6', Z: '#5a8ab0', U: '#a8d0e6', add: ['knee', 'dots'], says: 'a patient in hospital', who: ['patient', 'hospital'] },
  'wedding-dress': { C: '#fdf6e3', add: ['gown', 'veil'], says: 'a bride', who: ['bride', 'wedding'] },
  pyjamas: { C: '#8fb8e8', T: '#8fb8e8', A: '#4a78b8', U: '#8a5a3a', add: ['trousers', 'sleeves', 'stripes'], hat: 'nightcap', says: 'someone ready for bed', who: ['pyjamas', 'pajamas', 'sleep', 'sleepy', 'bed', 'bedtime', 'sleepwear', 'nightcap', 'nightwear'] },
  'american-football': { C: '#1f4e9c', T: '#e8dcc0', A: '#c3c9d0', add: ['trousers', 'pads', 'football-helmet'], says: 'an American football player', who: ['american football', 'football player', 'quarterback', 'nfl', 'gridiron'] },
  goalkeeper: { C: '#ff8c2a', T: '#1a1a1a', gloves: 'w', add: ['shorts', 'sleeves', 'big-gloves'], says: 'a goalkeeper', who: ['goalkeeper', 'keeper', 'goalie'] },
  'away-kit': { C: '#2b6fd6', T: '#f4f4ee', add: ['shorts'], says: 'someone playing sport for the other team, in blue', who: ['footballer', 'football', 'soccer', 'player', 'athlete', 'sport'] },
  cowboy: { C: '#4a78b8', T: '#2f4a78', U: '#6b3f1f', A: '#d63a3a', Z: '#8a5a32', add: ['vest', 'cravat'], hat: 'cowboy', says: 'a cowboy or a cowgirl: a rancher, the Wild West, a rodeo', who: ['cowboy', 'cowgirl', 'rancher', 'ranch', 'wild west', 'western', 'sheriff', 'rodeo', 'cattle'] },
  sailor: { C: '#24365e', T: '#24365e', A: '#f4f4ee', Z: '#d63a3a', add: ['trousers', 'sailor-collar'], hat: 'sailor', says: 'a sailor in the navy', who: ['sailor', 'navy', 'naval', 'seaman', 'seafarer', 'crew'] },
  magician: { C: '#24242c', T: '#24242c', A: '#d63a3a', Z: '#3a3a48', add: ['trousers', 'bow-tie', 'wand'], hat: 'top-hat', says: 'a magician doing tricks on a stage', who: ['magician', 'magic', 'conjurer', 'conjuror', 'illusionist'] },
  mayor: { C: '#2b2f3a', T: '#2b2f3a', A: '#f4f4ee', Z: '#d4a017', add: ['shirt', 'lapels', 'chain'], says: 'a mayor, or anyone wearing a chain of office', who: ['mayor', 'mayoress', 'lord mayor', 'councillor', 'alderman', 'civic', 'chain of office', 'official', 'dignitary'] },
  wetsuit: { C: '#22252e', T: '#22252e', U: '#f2e12b', A: '#2bb0d6', Z: '#f2e12b', add: ['trousers', 'sleeves', 'seams', 'fins', 'dive-hood', 'dive-mask', 'snorkel'], says: 'a diver, a snorkeller or a surfer in a wetsuit', who: ['diver', 'diving', 'scuba', 'snorkel', 'snorkeller', 'snorkeler', 'snorkelling', 'snorkeling', 'wetsuit', 'surfer', 'swimmer'] },
  sari: { C: '#d6336c', A: '#f2c14e', Z: '#7a1f4a', U: '#c8a46a', add: ['robe', 'hem', 'pallu'], says: 'a woman or a girl in a sari', who: ['sari', 'saree', 'indian', 'india', 'south asian', 'hindu', 'bengali', 'tamil'] },
  thobe: { C: '#f4f4ee', A: '#f4f4ee', Z: '#c8323c', U: '#7a4a24', add: ['robe', 'sleeves', 'ghutra'], says: 'a man in a white thobe and headscarf, as worn in the Gulf', who: ['thobe', 'arab', 'arabian', 'saudi', 'emirati', 'gulf', 'sheikh', 'middle eastern', 'qatari', 'kuwaiti', 'omani', 'ghutra', 'keffiyeh', 'shemagh'] },
  hijab: { C: '#2b3a52', A: '#8e3a5a', U: '#3a2f24', add: ['robe', 'sleeves', 'hijab'], says: 'a woman or a girl in a hijab and a long dress', who: ['hijab', 'headscarf', 'head scarf', 'muslim', 'islamic', 'modest'] },
  kimono: { C: '#c8344a', A: '#f2c14e', Z: '#f4f4ee', U: '#f4f4ee', add: ['robe', 'wide-sleeves', 'kimono-collar', 'obi'], says: 'someone in a Japanese kimono', who: ['kimono', 'japanese', 'japan', 'geisha', 'yukata', 'tea ceremony'] },
  'santa-suit': { C: '#d0312d', T: '#d0312d', U: '#1a1a1a', A: '#f4f4ee', Z: '#1a1a1a', add: ['trousers', 'sleeves', 'coat', 'fur-trim', 'santa-belt', 'beard'], hat: 'santa', says: 'Father Christmas, or anyone dressed as him', who: ['santa', 'santa claus', 'father christmas', 'saint nicholas', 'st nicholas', 'kris kringle', 'christmas'] },
  'monk-robe': { C: '#e08a1f', A: '#b8650f', U: '#7a4a24', add: ['robe', 'one-sleeve', 'drape', 'shaved'], says: 'a Buddhist monk or nun, in a saffron robe', who: ['buddhist', 'monk', 'nun', 'lama', 'saffron', 'tibetan', 'theravada'] },
  angel: { C: '#f4f4ee', A: '#f2c14e', U: '#e8d9b0', Z: '#9fb8d6', add: ['robe', 'sleeves', 'belt', 'wings'], hat: 'halo', says: 'an angel, with wings and a halo', who: ['angel', 'angelic', 'heavenly', 'cherub', 'archangel', 'gabriel', 'nativity'] },
  lucia: { C: '#f4f4ee', A: '#d0312d', add: ['gown', 'sleeves', 'belt'], hat: 'candles', says: 'St Lucia, in a white gown, a red sash and a crown of candles', who: ['lucia', 'lucy', 'saint lucy', 'st lucy', 'santa lucia', 'candle crown', 'crown of candles', 'swedish', 'sweden', 'scandinavian'] },
  pharaoh: { C: '#f4f0e0', A: '#f2c14e', Z: '#1f4e9c', U: '#c8a046', add: ['knee', 'nemes', 'broad-collar', 'belt'], says: 'a pharaoh of ancient Egypt', who: ['pharaoh', 'egyptian', 'egypt', 'tutankhamun', 'ramesses', 'cleopatra', 'nefertiti', 'king tut', 'ancient egypt', 'nemes'] },
  kilt: { C: '#24242c', T: '#b8262f', U: '#1a1a1a', A: '#f4f4ee', Z: '#1f2f5a', add: ['kilt', 'sleeves', 'shirt', 'sporran'], hat: 'tam', says: 'someone in a Scottish kilt and bonnet', who: ['kilt', 'scottish', 'scotland', 'scot', 'highland', 'highlander', 'tartan', 'ceilidh', 'burns night', 'hogmanay'] },
  piper: { C: '#24242c', T: '#b8262f', U: '#1a1a1a', A: '#f4f4ee', Z: '#1f2f5a', add: ['kilt', 'sleeves', 'shirt', 'sporran', 'bagpipes'], hat: 'tam', says: 'a piper in a kilt, playing the bagpipes', who: ['piper', 'bagpipes', 'bagpipe', 'bagpiper', 'pipe band', 'pipes', 'scottish', 'scotland', 'highland', 'kilt'] },
  'roman-soldier': { C: '#c8323c', T: '#8a1f2a', U: '#7a4a24', A: '#c0c8d0', Z: '#d4a017', add: ['knee', 'segmenta', 'pteruges', 'galea', 'scutum'], hat: 'crest', says: 'a Roman soldier', who: ['roman', 'rome', 'legionary', 'legionnaire', 'legion', 'centurion', 'gladiator'] },
  samurai: { C: '#8a1f1f', T: '#2a2a3a', U: '#1a1a1a', A: '#d4a017', add: ['trousers', 'sleeves', 'sode', 'lames', 'kusazuri', 'kabuto'], hat: 'kuwagata', says: 'a samurai in armour', who: ['samurai', 'shogun', 'ronin', 'japanese warrior', 'feudal japan', 'daimyo'] },
  cricketer: { C: '#f4f4ee', T: '#f4f4ee', U: '#f4f4ee', A: '#1f2f5a', Z: '#7a1f2a', add: ['trousers', 'sleeves', 'cricket-v', 'cricket-pads', 'bat'], hat: 'cap', says: 'a cricketer, in whites with pads and a bat', who: ['cricket', 'cricketer', 'batter', 'batsman', 'batswoman', 'bowler', 'test match'] },
  boxer: { C: '#f4f4ee', T: '#1f4e9c', U: '#f4f4ee', A: '#f4f4ee', Z: '#d63a3a', add: ['shorts', 'waistband', 'bare-arms', 'boxing-gloves'], says: 'a boxer', who: ['boxer', 'boxing', 'fighter', 'prizefighter', 'pugilist'] },
  napoleonic: { C: '#1f3a7a', T: '#f4f4ee', U: '#1a1a1a', A: '#f4f4ee', Z: '#d4a017', add: ['trousers', 'sleeves', 'boots', 'cross-belts', 'epaulettes', 'buttons'], hat: 'bicorne', says: 'a soldier or a general of Napoleon\u2019s time', who: ['napoleon', 'napoleonic', 'bonaparte', 'emperor', 'general', 'french soldier', 'grenadier', 'waterloo', 'wellington', 'french revolution', 'french revolutionary', '1800s soldier', '19th century'] },
  bishop: { C: '#f4f4ee', A: '#d4a017', Z: '#c8323c', U: '#3a2f24', add: ['robe', 'sleeves', 'cope', 'crozier'], hat: 'mitre', says: 'a bishop, in a mitre with a crozier', who: ['bishop', 'archbishop', 'cardinal', 'mitre', 'crozier', 'catholic', 'anglican'] },
  'judo-gi': { C: '#f4f4ee', T: '#f4f4ee', add: ['trousers', 'sleeves', 'gi-collar', 'black-belt', 'barefoot'], says: 'someone in a white judo or karate suit with a black belt', who: ['judo', 'judoka', 'karate', 'karateka', 'martial arts', 'martial artist', 'black belt', 'taekwondo', 'jiu-jitsu', 'jujitsu', 'dojo'] },
  redcoat: { C: '#c8202a', T: '#f4f4ee', U: '#1a1a1a', A: '#f4f4ee', add: ['breeches', 'sleeves', 'boots', 'open-coat', 'cross-belts', 'musket'], hat: 'black-tricorn', says: 'a British soldier of the 1700s, in a red coat', who: ['redcoat', 'redcoats', 'british soldier', 'british army', 'grenadier', 'colonial soldier', 'revolutionary war', 'georgian soldier'] },
  farmer: { C: '#c8323c', T: '#3b6fb6', U: '#2a7a35', Z: '#f4f4ee', add: ['sleeves', 'checks', 'straps', 'wellies'], hat: 'flat-cap', says: 'a farmer, in a flat cap, a checked shirt, dungarees and wellies', who: ['farmer', 'farm', 'farmhand', 'farm worker', 'agricultural', 'rancher', 'countryside', 'rural'] },
  'ww1-soldier': { C: '#8a7a4a', T: '#8a7a4a', U: '#3a2f24', A: '#4a3a22', Z: '#6a5a32', add: ['trousers', 'sleeves', 'belt', 'cross-belts', 'puttees', 'rifle'], hat: 'brodie', says: 'a soldier of the First World War', who: ['first world war', 'world war one', 'world war 1', 'world war i', 'world war', 'ww1', 'wwi', 'great war', 'tommy', 'trenches', 'trench'] },
  'union-soldier': { C: '#1f2d5a', T: '#6a8cc0', U: '#1a1a1a', A: '#1a1a1a', Z: '#d4a017', add: ['trousers', 'sleeves', 'belt', 'buttons', 'rifle'], hat: 'kepi', says: 'a Union soldier of the American Civil War, in blue', who: ['union', 'union soldier', 'union army', 'civil war', 'american civil war', 'yankee', 'federal', 'northern'] },
  'confederate-soldier': { C: '#8a8a86', T: '#8a8a86', U: '#1a1a1a', A: '#1a1a1a', Z: '#d4a017', add: ['trousers', 'sleeves', 'belt', 'buttons', 'rifle'], hat: 'slouch', says: 'a Confederate soldier of the American Civil War, in grey', who: ['confederate', 'confederacy', 'confederate soldier', 'civil war', 'american civil war', 'rebel', 'southern'] },
  mountie: { C: '#c8202a', T: '#1a2440', U: '#5a3418', A: '#e0b030', Z: '#5a3418', add: ['trousers', 'sleeves', 'boots', 'leg-stripe', 'sam-browne'], hat: 'campaign', says: 'a Mountie, of the Royal Canadian Mounted Police', who: ['mountie', 'mounties', 'rcmp', 'royal canadian mounted police', 'mounted police', 'canadian police', 'canadian mountie'] },
  'park-ranger': { C: '#b0a07a', T: '#3a5a32', U: '#5a3418', A: '#d4a017', Z: '#3a5a32', add: ['trousers', 'sleeves', 'badge'], hat: 'campaign', says: 'a park ranger', who: ['ranger', 'park ranger', 'forest ranger', 'wildlife ranger', 'game warden', 'warden', 'national park'] },
  pirate: { C: '#f4f4ee', T: '#2a2a2a', U: '#1a1a1a', A: '#c8202a', Z: '#1a1a1a', add: ['trousers', 'sleeves', 'boots', 'hooped', 'santa-belt', 'eyepatch', 'cutlass'], hat: 'bandana', says: 'a pirate', who: ['pirate', 'pirates', 'buccaneer', 'blackbeard', 'privateer', 'corsair'] },
  elf: { C: '#2a8a3a', T: '#d63a3a', U: '#d63a3a', A: '#d63a3a', Z: '#f4f4ee', add: ['trousers', 'sleeves', 'elf-points', 'striped-legs', 'santa-belt'], hat: 'elf-hat', says: 'a Christmas elf', who: ['elf', 'elves', 'christmas elf', 'santa\u2019s elf', "santa's elf", 'santas elf', 'north pole', 'christmas'] },
  lederhosen: { C: '#f4f4ee', T: '#6a4424', U: '#3a2a1a', A: '#2a6a3a', add: ['shorts', 'knee-socks', 'braces'], hat: 'alpine', says: 'someone in Bavarian lederhosen and an Alpine hat', who: ['lederhosen', 'bavarian', 'bavaria', 'oktoberfest', 'tyrolean', 'tyrol', 'alpine', 'traditional german', 'german folk', 'german traditional', 'traditional austrian', 'austrian folk'] },
  maid: { C: '#24242c', A: '#f4f4ee', add: ['gown', 'sleeves', 'apron', 'pinafore', 'collar', 'duster'], hat: 'frill-cap', says: 'a maid or a servant in a big house, as in Victorian times', who: ['maid', 'housemaid', 'servant', 'domestic servant', 'victorian servant', 'parlourmaid', 'parlor maid', 'chambermaid', 'housekeeper', 'scullery maid'] },
  'soviet-soldier': { C: '#6a6a52', U: '#1a1a1a', A: '#1a1a1a', Z: '#d4a017', add: ['robe', 'sleeves', 'boots', 'belt', 'buttons', 'collar-tabs', 'ear-flaps'], hat: 'ushanka', says: 'a Soviet soldier, in a greatcoat and a fur hat with a red star', who: ['russian', 'soviet', 'red army', 'bolshevik', 'russian soldier', 'soviet soldier', 'russian revolution', 'ussr'] },
  explorer: { C: '#c8b48a', T: '#c8b48a', U: '#5a3418', Z: '#a8946a', add: ['trousers', 'sleeves', 'boots', 'pockets', 'binoculars'], hat: 'pith-helmet', says: 'an explorer, in a pith helmet with binoculars', who: ['explorer', 'safari', 'archaeologist', 'adventurer', 'naturalist', 'expedition', 'palaeontologist', 'paleontologist', 'victorian explorer', 'colonial explorer'] },
  fisherman: { C: '#f2c14e', T: '#1f2d4a', U: '#1a1a1a', Z: '#1a1a1a', add: ['trousers', 'coat', 'sleeves', 'wellies', 'buttons', 'fish'], hat: 'sou-wester', says: 'someone who fishes at sea, in oilskins with a fish', who: ['fisherman', 'fisherwoman', 'fisher', 'fishing', 'trawler', 'deckhand', 'lifeboat', 'oilskin', 'sou\u2019wester', "sou'wester", 'sea captain', 'angler'] },
  guardsman: { C: '#c8202a', T: '#1a1a2a', U: '#1a1a1a', A: '#f4f4ee', Z: '#d4a017', add: ['trousers', 'sleeves', 'belt', 'buttons', 'rifle'], hat: 'bearskin', says: 'a royal guard, in a red tunic and a tall bearskin hat', who: ['royal guard', 'queen\u2019s guard', "queen's guard", 'king\u2019s guard', "king's guard", 'guardsman', 'guardsmen', 'grenadier guards', 'coldstream', 'buckingham palace', 'changing of the guard', 'foot guards', 'palace guard', 'british guard'] },
  beefeater: { C: '#c8202a', T: '#c8202a', U: '#1a1a1a', A: '#d4a017', Z: '#1a1a1a', add: ['trousers', 'coat', 'sleeves', 'yeoman-bands', 'ruff', 'halberd'], hat: 'tudor-bonnet', says: 'a Beefeater, a Yeoman Warder of the Tower of London', who: ['beefeater', 'beefeaters', 'yeoman warder', 'yeoman warders', 'yeoman of the guard', 'tower of london', 'tower guard'] },
  'chimney-sweep': { C: '#3a3a40', T: '#3a3a40', U: '#1a1a1a', add: ['trousers', 'sleeves', 'soot', 'sweep-brush'], hat: 'flat-cap', says: 'a chimney sweep, with a brush on a pole', who: ['chimney sweep', 'chimney sweeps', 'sweep', 'chimney sweeper', 'victorian sweep'] },
  'stone-age': { C: '#b8864a', Z: '#6a4424', add: ['knee', 'bare-arms', 'hide', 'barefoot', 'club'], says: 'someone from the Stone Age, in an animal skin with a club', who: ['caveman', 'cavemen', 'cavewoman', 'cave man', 'cave woman', 'cave person', 'caveperson', 'cave people', 'stone age', 'prehistoric', 'neanderthal', 'early human'] },
  jester: { C: '#d63a3a', T: '#d63a3a', U: '#d63a3a', Z: '#f2c14e', A: '#1f4e9c', add: ['trousers', 'sleeves', 'motley', 'elf-points'], hat: 'jester-hat', says: 'a court jester', who: ['jester', 'court jester', 'fool', 'medieval jester', 'harlequin', 'jesters'] },
  hoplite: { C: '#c8202a', U: '#7a4a24', A: '#c8963a', Z: '#a8202a', add: ['knee', 'bare-arms', 'cuirass', 'greaves', 'cloak', 'corinthian', 'hoplon', 'spear'], hat: 'greek-crest', says: 'a soldier of ancient Greece, such as a Spartan', who: ['spartan', 'spartans', 'sparta', 'hoplite', 'hoplites', 'ancient greek', 'greek soldier', 'greek warrior', 'ancient greece', 'athenian', 'greek hoplite', 'trojan'] },
  beekeeper: { C: '#f4f4ee', T: '#f4f4ee', U: '#1a1a1a', A: '#e0c890', gloves: 'A', add: ['trousers', 'sleeves', 'gloves', 'bee-veil', 'honeycomb'], hat: 'bee-hat', says: 'a beekeeper, in a veil with a frame of honeycomb', who: ['beekeeper', 'bee keeper', 'beekeeping', 'apiarist', 'bees', 'honey'] },
  ballet: { C: '#f08ab0', T: '#f6c8d8', U: '#f08ab0', add: ['trousers', 'bare-arms', 'tutu'], says: 'a ballet dancer, in a tutu', who: ['ballerina', 'ballet dancer', 'ballet', 'tutu', 'prima ballerina', 'ballerinas'] },
  mariachi: { C: '#24242c', T: '#24242c', U: '#1a1a1a', A: '#c0c8d0', Z: '#c8202a', add: ['trousers', 'sleeves', 'leg-stripe', 'studs', 'mariachi-bow', 'guitar'], hat: 'sombrero', says: 'a mariachi musician, in a sombrero with a guitar', who: ['mariachi', 'mariachis', 'charro', 'mexican musician', 'mexican band', 'mexican folk', 'mariachi band', 'mexico', 'mexican'] },
  lumberjack: { C: '#c8202a', T: '#3a5a8a', U: '#5a3418', A: '#5a5a60', Z: '#1a1a1a', add: ['trousers', 'sleeves', 'boots', 'checks', 'axe'], hat: 'woolly', says: 'a lumberjack, in a checked shirt with an axe', who: ['lumberjack', 'lumberjacks', 'woodcutter', 'logger', 'forester', 'woodsman', 'lumberjill', 'woodcutters'] },
  'victorian-gent': { C: '#24242c', T: '#6a6a70', U: '#1a1a1a', A: '#f4f4ee', Z: '#d4a017', add: ['trousers', 'coat', 'sleeves', 'cravat', 'watch-chain', 'cane'], hat: 'gent-hat', says: 'a Victorian gentleman, in a top hat with a cane', who: ['victorian', 'victorian gentleman', 'gentleman', '1800s', '19th century', 'edwardian', 'dickens', 'dickensian', 'nineteenth century'] },
  pilgrim: { C: '#24242c', T: '#24242c', U: '#1a1a1a', add: ['breeches', 'sleeves', 'pilgrim-collar', 'shoe-buckles'], hat: 'capotain', says: 'a Pilgrim of the 1600s, in a tall hat and a white collar', who: ['pilgrim', 'pilgrims', 'puritan', 'puritans', 'mayflower', 'plymouth', 'thanksgiving', 'pilgrim fathers', 'colonist', 'colonists', 'quaker'] },
  archer: { C: '#3a6a2a', T: '#5a4a3a', U: '#5a3418', A: '#5a3418', add: ['trousers', 'sleeves', 'boots', 'belt', 'quiver', 'longbow'], hat: 'robin-cap', says: 'an archer of the Middle Ages, such as Robin Hood', who: ['archer', 'archers', 'medieval archer', 'longbowman', 'bowman', 'robin hood', 'outlaw', 'sherwood'] },
  aviator: { C: '#7a4a24', T: '#6a6248', U: '#1a1a1a', A: '#f0e8d8', Z: '#5a3418', add: ['trousers', 'sleeves', 'boots', 'fleece', 'scarf', 'flying-helmet'], says: 'an early pilot, in a leather flying helmet and goggles', who: ['pilot', 'aviator', 'raf pilot', 'ww2 pilot', 'wwii pilot', 'spitfire', 'fighter pilot', 'airman', 'aviatrix', 'amelia earhart', '1930s pilot', 'biplane pilot', 'flying ace', 'early aviator'] },
  miner: { C: '#3a3a40', T: '#3a3a40', U: '#1a1a1a', A: '#e8e8e0', add: ['trousers', 'sleeves', 'soot', 'pickaxe'], hat: 'miner-helmet', says: 'a coal miner, in a helmet with a lamp', who: ['miner', 'miners', 'coal miner', 'coal miners', 'mining', 'colliery', 'pitman', 'gold miner'] },
  artist: { C: '#f4f4ee', T: '#3a3a44', U: '#5a3418', A: '#c8202a', add: ['trousers', 'sleeves', 'splashes', 'palette'], hat: 'beret', says: 'a painter, in a beret with a palette', who: ['artist', 'artists', 'painter', 'painters', 'french artist', 'art student'] },
  detective: { C: '#b8a070', T: '#4a4a50', U: '#3a2a1a', Z: '#8a7448', add: ['trousers', 'coat', 'sleeves', 'capelet', 'magnifier'], hat: 'deerstalker', says: 'a detective in a deerstalker, such as Sherlock Holmes', who: ['detective', 'sherlock', 'sherlock holmes', 'investigator', 'private detective', 'private investigator', 'sleuth', 'inspector'] },
  ringmaster: { C: '#c8202a', T: '#f4f4ee', U: '#1a1a1a', A: '#1a1a1a', Z: '#d4a017', add: ['trousers', 'sleeves', 'boots', 'tails', 'open-coat', 'frogging', 'bow-tie', 'whip'], hat: 'gent-hat', says: 'a circus ringmaster', who: ['ringmaster', 'ring master', 'circus', 'ringleader', 'circus master', 'showman'] },
  'lion-dance': { C: '#d63a3a', T: '#d63a3a', U: '#1a1a1a', A: '#f2c14e', add: ['trousers', 'sleeves', 'lion-scales'], hat: 'lion-head', says: 'a lion dancer, for Chinese or Lunar New Year', who: ['lion dance', 'lion dancer', 'lion dancers', 'chinese lion', 'lion costume', 'chinese new year', 'lunar new year', 'spring festival'] },
  'dragon-dance': { C: '#f2c14e', T: '#d63a3a', U: '#1a1a1a', A: '#d63a3a', add: ['trousers', 'sleeves', 'sash', 'dragon-pole'], hat: 'dragon-head', says: 'a dragon dancer, holding up a Chinese dragon on a pole', who: ['dragon dance', 'dragon dancer', 'dragon dancers', 'chinese dragon', 'dragon costume', 'chinese new year', 'lunar new year', 'spring festival'] },
  'tang-suit': { C: '#c8202a', T: '#1a1a1a', U: '#1a1a1a', A: '#f2c14e', Z: '#f2c14e', add: ['trousers', 'sleeves', 'qipao-flowers', 'mandarin-collar', 'frog-buttons'], says: 'someone in a red Chinese jacket for Lunar New Year', who: ['tang suit', 'tangzhuang', 'chinese jacket', 'chinese new year', 'lunar new year', 'spring festival', 'chinese traditional', 'chinese costume', 'chinese outfit'] },
  kente: { C: '#f2c14e', A: '#1a1a1a', U: '#5a3418', add: ['robe', 'kente-cloth', 'drape'], says: 'someone in kente cloth from Ghana', who: ['kente', 'kente cloth', 'ghana', 'ghanaian', 'ashanti', 'asante', 'akan', 'west african', 'african'] },
  'rice-farmer': { C: '#d8d0b8', T: '#3a3a44', add: ['trousers', 'sleeves', 'barefoot', 'seedlings'], hat: 'non-la', says: 'a rice farmer in a paddy field, in a conical hat', who: ['rice farmer', 'rice farmers', 'rice', 'paddy', 'rice paddy', 'paddy field', 'rice grower', 'rice field'] },
  samba: { C: '#c82a8a', A: '#f2c14e', U: '#f2c14e', add: ['knee', 'bare-arms', 'sequins'], hat: 'feather-crown', says: 'a samba dancer at a carnival, in a feathered headdress', who: ['samba', 'samba dancer', 'samba dancers', 'carnival', 'rio carnival', 'carnival dancer', 'brazilian carnival', 'showgirl', 'rio'] },
  'ancient-egyptian': { C: '#f4f4ee', A: '#d4a017', Z: '#1f6ac8', U: '#c8a46a', add: ['robe', 'bare-arms', 'broad-collar', 'circlet'], says: 'someone from ancient Egypt, in white linen and a broad collar', who: ['ancient egyptian', 'ancient egyptians', 'egyptian', 'ancient egypt', 'egypt', 'scribe', 'egyptian scribe', 'nile'] },
  waiter: { C: '#24242c', T: '#24242c', U: '#1a1a1a', A: '#1a1a1a', gloves: 'w', add: ['trousers', 'sleeves', 'gloves', 'bow-tie', 'tray'], says: 'a waiter or a waitress, carrying a tray', who: ['waiter', 'waiters', 'waitress', 'waitresses', 'server', 'waiting staff', 'restaurant', 'cafe', 'butler', 'butlers'] },
  scout: { C: '#8a8a4a', T: '#5a5a3a', U: '#5a3418', A: '#c8202a', Z: '#3a6a2a', add: ['shorts', 'knee-socks', 'sleeves', 'scarf', 'badge-sash'], says: 'a scout or a guide, in a neckerchief and a sash of badges', who: ['scout', 'scouts', 'boy scout', 'boy scouts', 'girl scout', 'girl scouts', 'girl guide', 'girl guides', 'guide', 'guides', 'cub scout', 'cubs', 'brownie', 'brownies', 'scouting'] },
  witch: { C: '#3a3a4a', A: '#8e5bd6', U: '#1a1a1a', add: ['robe', 'sleeves', 'broom'], hat: 'witch-hat', says: 'a witch from a story or at Halloween, with a broomstick', who: ['witch', 'witches', 'witch costume', 'halloween witch', 'salem witch', 'sorceress'] },
  friar: { C: '#6a4a2a', T: '#6a4a2a', A: '#e8e0c8', Z: '#5a3a1a', U: '#7a4a24', add: ['robe', 'sleeves', 'rope-belt', 'cowl-down', 'tonsure'], says: 'a monk or a friar of the Middle Ages, in a brown habit', who: ['friar', 'friars', 'medieval monk', 'medieval monks', 'christian monk', 'catholic monk', 'franciscan', 'franciscans', 'benedictine', 'monastery', 'monastic', 'abbot'] },
  tennis: { C: '#f4f4ee', T: '#f4f4ee', U: '#f4f4ee', A: '#1f6ac8', add: ['shorts', 'bare-arms', 'sweatband', 'racket'], says: 'a tennis player, with a racket', who: ['tennis', 'tennis player', 'tennis players', 'wimbledon', 'tennis star', 'tennis match', 'tennis champion'] },
  ninja: { C: '#2a2a3a', T: '#2a2a3a', U: '#1a1a1a', A: '#c8202a', add: ['trousers', 'sleeves', 'belt', 'ninja-mask', 'sword-back'], says: 'a ninja of old Japan, all in black', who: ['ninja', 'ninjas', 'shinobi', 'ninja warrior'] },
  clown: { C: '#f2c14e', T: '#f2c14e', U: '#d63a3a', Z: '#d63a3a', A: '#1f6ac8', add: ['trousers', 'sleeves', 'dots', 'ruff', 'clown-nose', 'clown-shoes'], hat: 'party-hat', says: 'a circus clown, with a red nose', who: ['clown', 'clowns', 'circus clown', 'birthday clown', 'clown costume'] },
  jockey: { C: '#c8202a', Z: '#f2c14e', T: '#f4f4ee', U: '#1a1a1a', add: ['trousers', 'sleeves', 'boots', 'silks', 'crop'], hat: 'jockey-cap', says: 'a jockey in racing silks, for a horse race', who: ['jockey', 'jockeys', 'horse racing', 'horse race', 'grand national', 'kentucky derby', 'racing silks', 'horse racer'] },
  conductor: { C: '#24242c', T: '#24242c', U: '#1a1a1a', A: '#1a1a1a', add: ['trousers', 'sleeves', 'tails', 'open-coat', 'bow-tie', 'baton', 'music-note'], says: 'the conductor of an orchestra, with a baton', who: ['conductor', 'conductors', 'orchestra conductor', 'conducting', 'maestro', 'orchestra', 'symphony'] },
  skier: { C: '#d63a3a', T: '#1f2d4a', U: '#1a1a1a', A: '#1f6ac8', add: ['trousers', 'sleeves', 'gloves', 'goggles', 'ski-poles'], hat: 'woolly', says: 'a skier, with goggles and ski poles', who: ['skier', 'skiers', 'skiing', 'ski', 'ski instructor', 'winter olympics', 'slalom', 'downhill skier'] },
  hiker: { C: '#3a7a4a', T: '#6a5a4a', U: '#5a3418', Z: '#c8601e', A: '#f2c14e', add: ['trousers', 'sleeves', 'boots', 'rucksack', 'walking-pole'], says: 'a hiker or a walker, with a rucksack and a walking pole', who: ['hiker', 'hikers', 'hiking', 'walker', 'rambler', 'ramblers', 'backpacker', 'backpackers', 'trekker', 'trekking'] },
  fairy: { C: '#f08ab0', Z: '#d6336c', U: '#f08ab0', add: ['knee', 'bare-arms', 'fairy-wings', 'star-wand'], says: 'a fairy from a story, with wings and a wand', who: ['fairy', 'fairies', 'tooth fairy', 'fairy godmother', 'pixie', 'pixies', 'sprite'] },
  vampire: { C: '#1a1a1a', T: '#1a1a1a', U: '#1a1a1a', A: '#c8202a', add: ['trousers', 'sleeves', 'lapels', 'bow-tie', 'cape', 'high-collar', 'fangs'], says: 'a vampire, in a black cape with a high collar', who: ['vampire', 'vampires', 'dracula', 'count dracula', 'nosferatu', 'vampire costume'] },
  basketball: { C: '#7a3ab0', T: '#7a3ab0', U: '#f4f4ee', A: '#f2c14e', add: ['shorts', 'bare-arms', 'collar', 'basketball'], says: 'a basketball player, with the ball', who: ['basketball', 'basketball player', 'basketball players', 'nba', 'wnba', 'slam dunk'] },
  'trench-coat': { C: '#b89a64', T: '#3a3a44', U: '#1a1a1a', A: '#7a5a3a', Z: '#3a3a44', add: ['trousers', 'sleeves', 'long-coat', 'lapels', 'buttons', 'trench-belt', 'up-collar'], hat: 'fedora', says: 'a private detective or a spy, in a trench coat and a fedora', who: ['spy', 'spies', 'secret agent', 'private detective', 'private investigator', 'private eye', 'detective', 'investigator', 'film noir', 'noir', 'gumshoe', 'resistance fighter'] },
  'ice-hockey': { C: '#1f4ea0', T: '#1a1a1a', U: '#9fb3c8', A: '#f4f4ee', Z: '#1a1a1a', gloves: 'k', add: ['shorts', 'knee-socks', 'sleeves', 'stripe', 'gloves', 'hockey-stick'], hat: 'hockey-helmet', says: 'an ice hockey player, with a stick', who: ['ice hockey', 'hockey', 'hockey player', 'hockey players', 'nhl', 'stanley cup', 'ice hockey player'] },
  'chinese-emperor': { C: '#f2c14e', U: '#1a1a1a', Z: '#f2c14e', add: ['robe', 'sleeves', 'dragon-robe'], hat: 'qing-hat', says: 'an emperor of China in the Qing dynasty, in a yellow dragon robe', who: ['chinese emperor', 'emperor of china', 'qing', 'ming', 'manchu', 'qianlong', 'kangxi', 'puyi', 'forbidden city'] },
  burglar: { C: '#1a1a1a', T: '#1a1a1a', U: '#1a1a1a', A: '#f4f4ee', add: ['trousers', 'sleeves', 'top-hoops', 'mask', 'swag-bag'], hat: 'flat-cap', says: 'a burglar or a robber, as in a cartoon, with a bag of loot', who: ['burglar', 'burglars', 'robber', 'robbers', 'thief', 'thieves', 'criminal', 'crook', 'bank robber', 'cat burglar', 'bandit'] },
  'thai-dance': { C: '#d4a017', Z: '#c8202a', A: '#c8202a', U: '#d4a017', add: ['robe', 'bare-arms', 'drape', 'dots'], hat: 'chada', says: 'a Thai classical dancer, in a golden crown', who: ['thai dancer', 'thai dance', 'thai classical dance', 'thai', 'thailand', 'khon', 'lakhon', 'chut thai'] },
  bellhop: { C: '#c8202a', T: '#1a1a1a', U: '#1a1a1a', Z: '#d4a017', add: ['trousers', 'sleeves', 'buttons', 'suitcase'], hat: 'pillbox', says: 'a hotel bellhop or porter, carrying a suitcase', who: ['bellhop', 'bellboy', 'hotel porter', 'porter', 'doorman', 'hotel'] },
  gondolier: { C: '#f4f4ee', T: '#1a1a1a', U: '#1a1a1a', A: '#1f2d4a', add: ['trousers', 'sleeves', 'top-hoops', 'red-kerchief', 'oar'], hat: 'boater', says: 'a gondolier in Venice, with an oar', who: ['gondolier', 'gondoliers', 'gondola', 'venice', 'venetian'] },
  janitor: { C: '#5a6a7a', T: '#5a6a7a', U: '#1a1a1a', Z: '#3a4a5a', add: ['trousers', 'sleeves', 'pockets', 'mop'], says: 'a school caretaker, a janitor or a cleaner, with a mop and a bucket', who: ['janitor', 'janitors', 'cleaner', 'cleaners', 'caretaker', 'custodian', 'school caretaker', 'cleaning'] },
  'rock-star': { C: '#1a1a1a', T: '#2a4a7a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'lapels', 'electric-guitar'], says: 'a rock star or a guitarist in a band, with an electric guitar', who: ['rock star', 'rockstar', 'rock musician', 'guitarist', 'rock band', 'rock and roll', 'rock n roll', 'rocker'] },
  violinist: { C: '#1a1a1a', T: '#1a1a1a', U: '#1a1a1a', add: ['robe', 'sleeves', 'violin'], says: 'a violinist or a fiddler, in concert black', who: ['violinist', 'violin', 'violinists', 'fiddler', 'fiddle', 'string player'] },
  sheriff: { C: '#c8a46a', T: '#2f4a78', U: '#6b3f1f', Z: '#6a4a2a', add: ['trousers', 'sleeves', 'boots', 'vest', 'star-badge'], hat: 'cowboy', says: 'a sheriff or a marshal in the Wild West, with a star badge', who: ['sheriff', 'sheriffs', 'marshal', 'lawman', 'deputy', 'wild west sheriff', 'town sheriff'] },
  shepherd: { C: '#8a6a4a', U: '#6b3f1f', Z: '#e8dcc0', A: '#6a4a8a', add: ['robe', 'sleeves', 'belt', 'headcloth', 'crook', 'lamb'], says: 'a shepherd, as in a nativity play, with a crook and a lamb', who: ['shepherd', 'shepherds', 'shepherdess', 'nativity shepherd', 'herdsman'] },
  skeleton: { C: '#1a1a1a', T: '#1a1a1a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'bones'], says: 'someone in a skeleton costume, for Halloween', who: ['skeleton', 'skeletons', 'skeleton costume', 'bones', 'halloween'] },
  mummy: { C: '#e8dcc0', T: '#e8dcc0', U: '#e8dcc0', Z: '#a89878', add: ['trousers', 'sleeves', 'bandages'], says: 'a mummy wrapped in bandages, from a story or as a Halloween costume', who: ['mummy', 'mummies', 'mummy costume', 'egyptian mummy', 'bandaged'] },
  mermaid: { C: '#2a9a8a', Z: '#1a6a6a', A: '#5ac8b8', add: ['gown', 'bare-arms', 'mer-tail'], says: 'a mermaid or a merman, with a fish\u2019s tail', who: ['mermaid', 'mermaids', 'merman', 'mermen', 'merfolk', 'sea maiden', 'little mermaid'] },
  weightlifter: { C: '#c8202a', T: '#c8202a', U: '#f4f4ee', A: '#2a6ad0', add: ['shorts', 'bare-arms', 'barbell'], says: 'a weightlifter, holding a barbell', who: ['weightlifter', 'weightlifters', 'weightlifting', 'weight lifter', 'powerlifter', 'bodybuilder', 'strongman', 'lifter'] },
  rugby: { C: '#1f4e9c', T: '#f4f4ee', U: '#1a1a1a', A: '#f4f4ee', add: ['shorts', 'hooped', 'knee-socks', 'rugby-ball'], says: 'a rugby player, in a hooped shirt with the ball', who: ['rugby', 'rugby player', 'rugby players', 'rugby union', 'rugby league', 'rugger'] },
  blacksmith: { C: '#5a4a4a', T: '#2a2a2a', U: '#1a1a1a', A: '#7a4a24', add: ['trousers', 'bare-arms', 'apron', 'smithing'], says: 'a blacksmith at the forge, with a hammer and a red-hot horseshoe', who: ['blacksmith', 'blacksmiths', 'smith', 'farrier', 'forge', 'metalworker', 'ironworker'] },
  gardener: { C: '#e8dcc0', T: '#3a6a3a', U: '#3a6a3a', add: ['trousers', 'sleeves', 'straps', 'wellies', 'watering-can'], hat: 'sun-hat', says: 'a gardener, in a straw hat with a watering can', who: ['gardener', 'gardeners', 'gardening', 'allotment', 'horticulturist', 'groundskeeper'] },
  golfer: { C: '#e86a9a', T: '#2b3a52', U: '#f4f4ee', A: '#f4f4ee', add: ['trousers', 'golf-club'], hat: 'cap', says: 'a golfer, with a club and a ball', who: ['golfer', 'golfers', 'golf', 'golf player', 'golfing', 'pro golfer'] },
  butcher: { C: '#f4f4ee', T: '#2b3a52', U: '#1a1a1a', A: '#2a4a9a', add: ['trousers', 'sleeves', 'butcher-apron', 'cleaver', 'sausages'], says: 'a butcher, in a striped apron with a cleaver and sausages', who: ['butcher', 'butchers', 'butcher shop', 'meat', 'slaughterman'] },
  'robot-costume': { C: '#a8b0b8', T: '#a8b0b8', U: '#5a6470', Z: '#6a7480', add: ['trousers', 'sleeves', 'robot-panel'], hat: 'antenna', says: 'someone dressed as a robot, in a silver costume with an antenna', who: ['robot', 'robots', 'robot costume', 'android', 'cyborg'] },
  'pumpkin-costume': { C: '#e8781e', T: '#1a1a1a', U: '#1a1a1a', Z: '#b8520e', add: ['trousers', 'pumpkin-face'], hat: 'pumpkin-stalk', says: 'someone in a pumpkin costume, for Halloween', who: ['pumpkin', 'pumpkin costume', 'jack o lantern', "jack-o'-lantern", 'jack-o-lantern'] },
  'reindeer-costume': { C: '#8a5a3a', T: '#8a5a3a', U: '#3a2a1a', add: ['trousers', 'sleeves', 'red-nose'], hat: 'antlers', says: 'someone in a reindeer costume, with antlers and a red nose', who: ['reindeer', 'reindeer costume', 'rudolph', 'caribou'] },
  'bee-costume': { C: '#f2c14e', T: '#1a1a1a', U: '#1a1a1a', A: '#1a1a1a', Z: '#9ab0c8', add: ['trousers', 'sleeves', 'top-hoops', 'fairy-wings'], hat: 'bee-antennae', says: 'someone in a bee costume, with wings and antennae', who: ['bee', 'bees', 'bee costume', 'bumblebee', 'bumble bee', 'honeybee'] },
  'cat-costume': { C: '#1a1a1a', T: '#1a1a1a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'cat-tail'], hat: 'cat-ears', says: 'someone in a black cat costume, with ears and a tail', who: ['cat', 'cats', 'cat costume', 'black cat', 'kitty', 'kitten'] },
  'dinosaur-costume': { C: '#4a9a4a', T: '#4a9a4a', U: '#2a5a2a', A: '#f2c14e', add: ['trousers', 'sleeves', 'dino-hood'], says: 'someone in a dinosaur costume, its hood spiked', who: ['dinosaur', 'dinosaurs', 'dinosaur costume', 'dino', 't rex', 't-rex'] },
  'snowman-costume': { C: '#f4f4ee', T: '#f4f4ee', U: '#1a1a1a', A: '#c8202a', Z: '#1a1a1a', add: ['trousers', 'sleeves', 'scarf', 'snowman-buttons'], hat: 'top-hat', says: 'someone dressed as a snowman, in a top hat and a scarf', who: ['snowman', 'snowmen', 'snowman costume', 'frosty', 'snow man'] },
  'gingerbread-costume': { C: '#a0602a', T: '#a0602a', U: '#6a3a10', add: ['trousers', 'sleeves', 'icing'], says: 'someone in a gingerbread costume, iced and buttoned with sweets', who: ['gingerbread', 'gingerbread man', 'gingerbread costume', 'gingerbread person', 'gingerbread men'] },
  'christmas-tree-costume': { C: '#2a7a3a', add: ['gown', 'sleeves', 'baubles'], hat: 'tree-star', says: 'someone dressed as a Christmas tree, with baubles and a star', who: ['christmas tree', 'christmas tree costume', 'xmas tree', 'fir tree', 'tree costume'] },
  'lion-costume': { C: '#d89a3a', T: '#d89a3a', U: '#8a4a1a', A: '#a05a1a', Z: '#6a3a10', add: ['trousers', 'sleeves', 'mane'], says: 'someone in a lion costume, with a mane round the face', who: ['lion', 'lions', 'lion costume', 'lioness'] },
  'unicorn-costume': { C: '#f4f4ee', T: '#f4f4ee', U: '#c8a0d8', add: ['trousers', 'sleeves', 'unicorn-hood'], hat: 'unicorn-horn', says: 'someone in a unicorn costume, with a horn and a rainbow mane', who: ['unicorn', 'unicorns', 'unicorn costume'] },
  'shark-costume': { C: '#6a7a8a', T: '#6a7a8a', U: '#3a4a5a', add: ['trousers', 'sleeves', 'shark-hood'], hat: 'shark-fin', says: 'someone in a shark costume, a fin and teeth on its hood', who: ['shark', 'sharks', 'shark costume', 'baby shark'] },
  'bunny-costume': { C: '#f4f4ee', T: '#f4f4ee', U: '#f4f4ee', A: '#f4a0b8', add: ['trousers', 'sleeves', 'bunny-hood'], hat: 'bunny-ears', says: 'someone in a bunny costume, with long ears', who: ['bunny', 'rabbit', 'bunny costume', 'rabbit costume', 'easter bunny', 'bunnies', 'rabbits'] },
  'tiger-costume': { C: '#e8842a', T: '#e8842a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'tiger-hood', 'tiger-stripes'], hat: 'tiger-ears', says: 'someone in a striped tiger costume', who: ['tiger', 'tigers', 'tiger costume', 'tigress'] },
  scarecrow: { C: '#8a4a2a', T: '#3b6fb6', U: '#5a3418', Z: '#d8b04a', add: ['trousers', 'sleeves', 'straw'], hat: 'flat-cap', says: 'someone dressed as a scarecrow, patched, with straw at the cuffs', who: ['scarecrow', 'scarecrows', 'scarecrow costume'] },
  dj: { C: '#7a3a9a', T: '#2b3a52', U: '#f4f4ee', add: ['trousers', 'sleeves', 'dj-kit'], says: 'a DJ, in headphones with a record', who: ['dj', 'djs', 'disc jockey', 'deejay', 'club dj', 'radio dj'] },
  gamer: { C: '#2a8a8a', T: '#2b3a52', U: '#f4f4ee', A: '#3fd66b', Z: '#1f6a6a', add: ['trousers', 'sleeves', 'cowl-down', 'headset'], says: 'a gamer, in a headset with a controller', who: ['gamer', 'gamers', 'video gamer', 'gaming', 'esports', 'streamer', 'video games'] },
  flamenco: { C: '#c8202a', Z: '#f4f4ee', add: ['gown', 'sleeves', 'dots', 'frills'], says: 'a flamenco dancer, in a red dress with white spots and frills', who: ['flamenco', 'flamenco dancer', 'flamenco dancers', 'flamenco dress', 'sevillanas', 'spanish dancer'] },
  'crossing-patrol': { C: '#e8e040', T: '#2b3a52', U: '#1a1a1a', A: '#8a96a8', add: ['trousers', 'sleeves', 'stripe', 'lollipop'], says: 'a school crossing patrol, holding up a lollipop sign', who: ['lollipop lady', 'lollipop man', 'lollipop person', 'crossing guard', 'crossing patrol', 'school crossing patrol', 'school crossing guard', 'crossing warden'] },
  'black-tie': { C: '#1a1a1a', T: '#1a1a1a', U: '#1a1a1a', Z: '#f4f4ee', add: ['trousers', 'sleeves', 'dress-shirt', 'buttonhole'], says: 'someone in black tie: a groom, or a guest at a dinner or an awards night', who: ['black tie', 'tuxedo', 'tuxedos', 'tux', 'dinner jacket', 'dinner suit', 'groom', 'bridegroom'] },
  decorator: { C: '#f4f4ee', T: '#f4f4ee', U: '#5a3418', A: '#3a8ad6', add: ['trousers', 'sleeves', 'paint-drips', 'roller'], hat: 'cap', says: 'a painter and decorator, with a roller and a tin of paint', who: ['decorator', 'decorators', 'painter and decorator', 'house painter', 'painter', 'painters', 'decorating', 'paint roller'] },
  'christmas-jumper': { C: '#c8202a', T: '#2b3a52', U: '#5a3418', add: ['trousers', 'sleeves', 'snowflakes'], says: 'someone in a Christmas jumper', who: ['christmas jumper', 'christmas sweater', 'christmas jumpers', 'ugly christmas sweater', 'festive jumper', 'holiday sweater'] },
  nutcracker: { C: '#c8202a', T: '#f4f4ee', U: '#1a1a1a', A: '#e0b030', add: ['trousers', 'sleeves', 'boots', 'buttons', 'belt', 'rosy-cheeks'], hat: 'shako', says: 'someone dressed as a nutcracker, a toy soldier', who: ['nutcracker', 'nutcrackers', 'nutcracker soldier', 'toy soldier', 'toy soldiers', 'tin soldier', 'the nutcracker'] },
  'penguin-costume': { C: '#1a1a1a', T: '#1a1a1a', U: '#f08a1a', A: '#f2a01a', Z: '#f4f4ee', add: ['trousers', 'sleeves', 'penguin-hood'], says: 'someone in a penguin costume', who: ['penguin', 'penguins', 'penguin costume'] },
  'panda-costume': { C: '#f4f4ee', T: '#1a1a1a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'panda-hood'], hat: 'panda-ears', says: 'someone in a panda costume', who: ['panda', 'pandas', 'panda costume', 'giant panda', 'panda bear'] },
  'ladybird-costume': { C: '#d62a2a', T: '#1a1a1a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'ladybird-spots'], hat: 'bee-antennae', says: 'someone in a ladybird costume, red with black spots', who: ['ladybird', 'ladybug', 'ladybirds', 'ladybugs', 'ladybird costume', 'ladybug costume'] },
  fencer: { C: '#f4f4ee', T: '#f4f4ee', U: '#f4f4ee', A: '#c0c8d0', Z: '#3a3a44', add: ['breeches', 'sleeves', 'foil'], says: 'a fencer, in white with a foil and a mask', who: ['fencer', 'fencers', 'fencing', 'sabre', 'saber', 'epee', 'foil'] },
  musketeer: { C: '#2a4ab0', T: '#5a3418', U: '#1a1a1a', A: '#f4f4ee', add: ['breeches', 'sleeves', 'boots', 'tabard-cross'], hat: 'plumed-hat', says: 'a musketeer, in a plumed hat and a tabard with a cross', who: ['musketeer', 'musketeers', 'three musketeers', 'cavalier', 'cavaliers', 'royalist'] },
  'morris-dancer': { C: '#f4f4ee', T: '#f4f4ee', U: '#1a1a1a', A: '#c8202a', Z: '#2a7a3a', add: ['trousers', 'sleeves', 'cross-belts', 'morris-bells'], hat: 'flower-hat', says: 'a Morris dancer, with bells and handkerchiefs', who: ['morris dancer', 'morris dancers', 'morris dancing', 'morris men', 'morris side', 'morris'] },
  'pudding-costume': { C: '#5a3418', T: '#1a1a1a', U: '#1a1a1a', A: '#f4f4ee', add: ['trousers', 'sleeves', 'pudding-icing'], hat: 'holly', says: 'someone in a Christmas pudding costume', who: ['christmas pudding', 'plum pudding', 'figgy pudding', 'pudding costume', 'christmas pudding costume', 'pudding'] },
  'present-costume': { C: '#c8202a', T: '#1a1a1a', U: '#1a1a1a', A: '#f2d12e', add: ['trousers', 'sleeves', 'gift-ribbon'], hat: 'gift-bow', says: 'someone dressed as a wrapped present', who: ['present', 'presents', 'christmas present', 'gift', 'gift box', 'present costume', 'wrapped present', 'parcel'] },
  'candy-cane-costume': { C: '#f4f4ee', T: '#f4f4ee', U: '#c8202a', add: ['trousers', 'sleeves', 'candy-stripes'], says: 'someone in a candy cane costume', who: ['candy cane', 'candy canes', 'candy cane costume', 'peppermint', 'candy stick'] },
  punk: { C: '#1a1a1a', T: '#c8202a', U: '#1a1a1a', A: '#c0c8d0', Z: '#3fd66b', add: ['trousers', 'sleeves', 'studs', 'mohawk'], says: 'a punk, with a mohawk and a studded jacket', who: ['punk', 'punks', 'punk rocker', 'punk rock'] },
  'dalmatian-costume': { C: '#f4f4ee', T: '#f4f4ee', U: '#1a1a1a', add: ['trousers', 'sleeves', 'dalmatian-spots'], says: 'someone in a dalmatian costume, white with black spots', who: ['dalmatian', 'dalmatians', 'dalmatian costume', 'dog', 'dog costume', 'puppy', 'puppy costume', 'spotty dog'] },
  'fox-costume': { C: '#e0701a', T: '#e0701a', U: '#1a1a1a', Z: '#f4f4ee', add: ['trousers', 'sleeves', 'fox-hood'], hat: 'fox-ears', says: 'someone in a fox costume', who: ['fox', 'foxes', 'fox costume', 'vixen'] },
  'cow-costume': { C: '#f4f4ee', T: '#f4f4ee', U: '#1a1a1a', add: ['trousers', 'sleeves', 'cow-patches'], hat: 'cow-horns', says: 'someone in a cow costume', who: ['cow', 'cows', 'cow costume', 'cattle', 'calf', 'ox'] },
  'sheep-costume': { C: '#f4f4ee', T: '#1a1a1a', U: '#1a1a1a', Z: '#e0dcc8', add: ['trousers', 'sleeves', 'fleecy'], says: 'someone in a sheep costume, as in a nativity play', who: ['sheep', 'lamb', 'lambs', 'sheep costume', 'lamb costume', 'ewe'] },
  'frog-costume': { C: '#4ab04a', T: '#4ab04a', U: '#2a7a2a', Z: '#c8e07a', add: ['trousers', 'sleeves', 'frog-hood'], hat: 'frog-eyes', says: 'someone in a frog costume', who: ['frog', 'frogs', 'frog costume', 'toad', 'toads'] },
  'pig-costume': { C: '#f0a0b0', T: '#f0a0b0', U: '#c87080', A: '#d87888', add: ['trousers', 'sleeves', 'pig-hood'], hat: 'pig-ears', says: 'someone in a pig costume', who: ['pig', 'pigs', 'pig costume', 'piglet', 'hog'] },
  'chicken-costume': { C: '#f4f4ee', T: '#f4f4ee', U: '#f08a1a', A: '#d62a2a', Z: '#f2c14e', add: ['trousers', 'sleeves', 'chicken-hood'], hat: 'comb', says: 'someone in a chicken costume', who: ['chicken', 'chickens', 'chicken costume', 'hen', 'rooster', 'cockerel'] },
  'mouse-costume': { C: '#9a9aa8', T: '#9a9aa8', U: '#5a5a68', A: '#f0a0b0', add: ['trousers', 'sleeves', 'mouse-hood'], hat: 'mouse-ears', says: 'someone in a mouse costume', who: ['mouse', 'mice', 'mouse costume'] },
  'butterfly-costume': { C: '#1a1a1a', T: '#1a1a1a', U: '#1a1a1a', A: '#f08a1a', add: ['trousers', 'sleeves', 'butterfly-wings'], hat: 'bee-antennae', says: 'someone dressed as a butterfly, with big orange wings', who: ['butterfly', 'butterflies', 'butterfly costume', 'monarch butterfly'] },
  'owl-costume': { C: '#8a5a30', T: '#8a5a30', U: '#f2a01a', Z: '#e0c8a0', add: ['trousers', 'sleeves', 'owl-hood'], hat: 'owl-eyes', says: 'someone in an owl costume', who: ['owl', 'owls', 'owl costume'] },
  'giraffe-costume': { C: '#f2c14e', T: '#f2c14e', U: '#5a3418', A: '#9a5a20', add: ['trousers', 'sleeves', 'giraffe-patches'], hat: 'giraffe-horns', says: 'someone in a giraffe costume', who: ['giraffe', 'giraffes', 'giraffe costume'] },
  cheerleader: { C: '#d62a2a', U: '#f4f4ee', A: '#f4f4ee', Z: '#f2c414', add: ['bare-arms', 'cheer-skirt', 'cheer-v', 'pom-poms'], says: 'a cheerleader, with pom-poms', who: ['cheerleader', 'cheerleaders', 'cheerleading', 'cheer squad'] },
  'donkey-costume': { C: '#8a8a90', T: '#8a8a90', U: '#3a3a3a', A: '#3a3a3a', Z: '#e0e0e0', add: ['trousers', 'sleeves', 'donkey-hood'], hat: 'donkey-ears', says: 'someone in a donkey costume, as in a nativity play', who: ['donkey', 'donkeys', 'donkey costume'] },
  'zebra-costume': { C: '#f4f4ee', T: '#f4f4ee', U: '#1a1a1a', A: '#1a1a1a', add: ['trousers', 'sleeves', 'zebra-stripes'], hat: 'pig-ears', says: 'someone in a zebra costume', who: ['zebra', 'zebras', 'zebra costume'] },
  'ghost-costume': { C: '#f4f4ee', add: ['sleeves', 'gown', 'ghost-sheet'], says: 'someone dressed as a ghost, in a white sheet', who: ['ghost', 'ghosts', 'ghost costume', 'spook'] },
  'spider-costume': { C: '#2a2230', T: '#2a2230', U: '#1a1a1a', A: '#d62a2a', Z: '#8a7a9a', add: ['trousers', 'sleeves', 'spider-legs'], says: 'someone in a spider costume', who: ['spider', 'spiders', 'spider costume', 'tarantula'] },
  'alien-costume': { C: '#5ac85a', T: '#b8c0c8', U: '#8a929a', add: ['trousers', 'sleeves', 'alien-hood'], hat: 'alien-antennae', says: 'someone in an alien costume, green with antennae', who: ['alien', 'aliens', 'alien costume', 'martian', 'extraterrestrial', 'space alien'] },
  'monkey-costume': { C: '#7a4a24', T: '#7a4a24', U: '#4a2a14', Z: '#e0b890', add: ['trousers', 'sleeves', 'monkey-hood'], says: 'someone in a monkey costume', who: ['monkey', 'monkeys', 'monkey costume', 'chimpanzee', 'chimp'] },
  'banana-costume': { C: '#f2d03a', T: '#f2d03a', U: '#5a3418', A: '#c8a020', add: ['trousers', 'sleeves', 'banana-skin'], hat: 'banana-tip', says: 'someone in a banana costume', who: ['banana', 'bananas', 'banana costume'] },
  'strawberry-costume': { C: '#d62a3a', T: '#d62a3a', U: '#2a7a2a', A: '#f2e070', add: ['trousers', 'sleeves', 'strawberry-seeds'], hat: 'strawberry-leaves', says: 'someone in a strawberry costume', who: ['strawberry', 'strawberries', 'strawberry costume'] },
  'carrot-costume': { C: '#f08a1a', T: '#f08a1a', U: '#3a7a2a', A: '#c06010', add: ['trousers', 'sleeves', 'carrot-ridges'], hat: 'carrot-leaves', says: 'someone in a carrot costume', who: ['carrot', 'carrots', 'carrot costume'] },
  'pineapple-costume': { C: '#e8b830', T: '#e8b830', U: '#5a3418', A: '#8a5a20', add: ['trousers', 'sleeves', 'pineapple-skin'], hat: 'pineapple-crown', says: 'someone in a pineapple costume', who: ['pineapple', 'pineapples', 'pineapple costume'] },
  'cupcake-costume': { C: '#e8c890', T: '#e8c890', U: '#f0a0c8', A: '#f0a0c8', Z: '#c8a060', add: ['trousers', 'sleeves', 'cupcake-case'], hat: 'cherry', says: 'someone in a cupcake costume', who: ['cupcake', 'cupcakes', 'cupcake costume', 'fairy cake'] },
  'burger-costume': { C: '#d8963a', T: '#d8963a', U: '#7a4a24', A: '#6a3a1a', Z: '#4aaa3a', add: ['trousers', 'sleeves', 'burger'], says: 'someone in a burger costume', who: ['burger', 'burgers', 'hamburger', 'cheeseburger', 'burger costume'] },
  'hot-dog-costume': { C: '#e8b060', T: '#e8b060', U: '#8a5a2a', A: '#b8402a', Z: '#f2d020', add: ['trousers', 'sleeves', 'hot-dog'], says: 'someone in a hot dog costume', who: ['hot dog', 'hot dogs', 'hotdog', 'hot dog costume'] },
  'fried-egg-costume': { C: '#f4f4ee', T: '#f4f4ee', U: '#c8c8c0', A: '#f2b818', add: ['trousers', 'sleeves', 'fried-egg'], says: 'someone in a fried egg costume', who: ['fried egg', 'egg', 'eggs', 'egg costume', 'fried egg costume'] },
  'corn-costume': { C: '#f6e070', T: '#f6e070', U: '#3a7a2a', A: '#e0b830', Z: '#4a9a3a', add: ['trousers', 'sleeves', 'corn-cob'], hat: 'corn-silk', says: 'someone in a sweetcorn costume, a corn on the cob', who: ['corn', 'sweetcorn', 'corn on the cob', 'corn cob', 'maize', 'corn costume'] },
  'avocado-costume': { C: '#2f5a24', T: '#2f5a24', U: '#1f3a18', A: '#7a4a24', Z: '#c8e090', add: ['trousers', 'sleeves', 'avocado'], says: 'someone in an avocado costume', who: ['avocado', 'avocados', 'avocado costume'] },
  'chick-costume': { C: '#f2d03a', T: '#f2d03a', U: '#f08a1a', A: '#f08a1a', add: ['trousers', 'sleeves', 'chick-hood'], hat: 'chick-tuft', says: 'someone in a chick costume', who: ['chick', 'chicks', 'chick costume', 'baby chick', 'easter chick'] },
  'parrot-costume': { C: '#d62a2a', T: '#d62a2a', U: '#3a3a3a', A: '#2a6ad6', add: ['trousers', 'sleeves', 'parrot-hood'], says: 'someone in a parrot costume', who: ['parrot', 'parrots', 'parrot costume', 'macaw'] },
  'raccoon-costume': { C: '#8a8a90', T: '#8a8a90', U: '#3a3a40', A: '#3a3a40', Z: '#e8e8e8', add: ['trousers', 'sleeves', 'raccoon-hood'], hat: 'raccoon-ears', says: 'someone in a raccoon costume', who: ['raccoon', 'raccoons', 'raccoon costume'] },
  'skunk-costume': { C: '#1a1a1e', T: '#1a1a1e', U: '#1a1a1e', Z: '#f4f4ee', add: ['trousers', 'sleeves', 'skunk-tail'], hat: 'round-ears', says: 'someone in a skunk costume', who: ['skunk', 'skunks', 'skunk costume'] },
  'squirrel-costume': { C: '#b8602a', T: '#b8602a', U: '#6a3418', A: '#8a4418', Z: '#f0d8b0', add: ['trousers', 'sleeves', 'squirrel-tail'], hat: 'squirrel-ears', says: 'someone in a squirrel costume', who: ['squirrel', 'squirrels', 'squirrel costume', 'red squirrel'] },
  'badger-costume': { C: '#7a7a80', T: '#3a3a40', U: '#1a1a1e', A: '#1a1a1e', Z: '#f4f4ee', add: ['trousers', 'sleeves', 'badger-hood'], says: 'someone in a badger costume', who: ['badger', 'badgers', 'badger costume'] },
  'dog-costume': { C: '#c8904a', T: '#c8904a', U: '#6a4424', A: '#6a4424', Z: '#f0dcb8', add: ['trousers', 'sleeves', 'dog-hood'], says: 'someone in a dog costume', who: ['dog', 'dogs', 'puppy', 'dog costume', 'puppy costume'] },
  'walrus-costume': { C: '#9a7a60', T: '#9a7a60', U: '#5a4a3a', Z: '#e8d8c0', add: ['trousers', 'sleeves', 'walrus-hood'], says: 'someone in a walrus costume', who: ['walrus', 'walruses', 'walrus costume'] },
  'pizza-costume': { C: '#f2c84a', T: '#f2c84a', U: '#8a5a2a', A: '#c83a2a', Z: '#c8863a', add: ['trousers', 'sleeves', 'pizza'], hat: 'pizza-crust', says: 'someone in a pizza slice costume', who: ['pizza', 'pizzas', 'pizza slice', 'slice of pizza', 'pizza costume'] },
  'popcorn-costume': { C: '#d62a2a', T: '#d62a2a', U: '#8a1a1a', add: ['trousers', 'sleeves', 'popcorn'], says: 'someone in a popcorn costume', who: ['popcorn', 'popcorn costume', 'popcorn box', 'box of popcorn'] },
  'clownfish-costume': { C: '#f07a1a', T: '#f07a1a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'clownfish-bands'], hat: 'fish-fin', says: 'someone in a clownfish costume', who: ['clownfish', 'clown fish', 'clownfish costume', 'fish costume'] },
  'leopard-costume': { C: '#e0b040', T: '#e0b040', U: '#5a3418', A: '#3a2414', add: ['trousers', 'sleeves', 'leopard-spots'], hat: 'cat-ears', says: 'someone in a leopard costume', who: ['leopard', 'leopards', 'leopard costume'] },
  'watermelon-costume': { C: '#2a7a2a', T: '#2a7a2a', U: '#1a5a1a', A: '#e04050', Z: '#7ac85a', add: ['trousers', 'sleeves', 'watermelon'], says: 'someone in a watermelon costume', who: ['watermelon', 'watermelons', 'watermelon costume', 'melon'] },
  'ice-cream-costume': { C: '#d8a860', T: '#d8a860', U: '#8a5a2a', A: '#f0a0c8', Z: '#a8783a', add: ['trousers', 'sleeves', 'ice-cream'], hat: 'ice-cream-top', says: 'someone in an ice cream cone costume', who: ['ice cream', 'ice cream cone', 'ice-cream', 'ice cream costume', 'cornet'] },
  'bear-costume': { C: '#8a5430', T: '#8a5430', U: '#4a2a14', Z: '#e8c898', add: ['trousers', 'sleeves', 'bear-hood'], hat: 'round-ears', says: 'someone in a bear costume, a teddy bear', who: ['bear', 'bears', 'teddy bear', 'teddy', 'brown bear', 'bear costume'] },
  'devil-costume': { C: '#c8202a', T: '#c8202a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'devil-tail'], hat: 'devil-horns', says: 'someone in a little devil costume, with horns and a tail', who: ['devil', 'devils', 'devil costume', 'little devil', 'imp'] },
  'sunflower-costume': { C: '#3a8a3a', T: '#3a8a3a', U: '#2a5a2a', A: '#f2c820', Z: '#6a3a1a', add: ['trousers', 'sleeves', 'sunflower'], says: 'someone in a sunflower costume', who: ['sunflower', 'sunflowers', 'sunflower costume', 'flower costume'] },
  'cactus-costume': { C: '#3a9a4a', T: '#3a9a4a', U: '#2a6a2a', Z: '#2a7a3a', add: ['trousers', 'sleeves', 'cactus-spines'], hat: 'cactus-flower', says: 'someone in a cactus costume', who: ['cactus', 'cacti', 'cactus costume'] },
  'toadstool-costume': { C: '#f0e8d8', T: '#f0e8d8', U: '#a89880', A: '#d62a2a', add: ['trousers', 'sleeves', 'toadstool'], says: 'someone in a toadstool costume, a red mushroom with white spots', who: ['toadstool', 'toadstools', 'mushroom', 'mushrooms', 'mushroom costume', 'toadstool costume'] },
  'apple-costume': { C: '#d62a2a', T: '#d62a2a', U: '#6a1a1a', add: ['trousers', 'sleeves', 'apple-shine'], hat: 'apple-stalk', says: 'someone in an apple costume', who: ['apple', 'apples', 'apple costume', 'red apple'] },
  'dragon-costume': { C: '#7a3aa8', T: '#7a3aa8', U: '#3a1a5a', A: '#e8c040', Z: '#4ab84a', add: ['trousers', 'sleeves', 'dragon-wings'], hat: 'dragon-spikes', says: 'someone in a dragon costume, with wings', who: ['dragon', 'dragons', 'dragon costume'] },
  'eagle-costume': { C: '#5a3418', T: '#5a3418', U: '#e8b030', A: '#f2c020', Z: '#f4f4ee', add: ['trousers', 'sleeves', 'eagle-hood'], says: 'someone in a bald eagle costume', who: ['eagle', 'eagles', 'bald eagle', 'eagle costume'] },
  'caterpillar-costume': { C: '#6ac83a', T: '#6ac83a', U: '#3a7a1a', Z: '#3a9a2a', add: ['trousers', 'sleeves', 'caterpillar-segments'], hat: 'antennae', says: 'someone in a caterpillar costume', who: ['caterpillar', 'caterpillars', 'caterpillar costume'] },
  'cake-costume': { C: '#f2e0b8', T: '#f2e0b8', U: '#c89a6a', A: '#f090b8', add: ['trousers', 'sleeves', 'cake-tiers'], hat: 'cake-candles', says: 'someone in a birthday cake costume, candles on top', who: ['birthday cake', 'cake', 'cakes', 'cake costume', 'birthday cake costume'] },
  'peacock-costume': { C: '#1a5ac8', T: '#1a5ac8', U: '#0a2a6a', A: '#2a9a5a', Z: '#e8c040', add: ['trousers', 'sleeves', 'peacock-fan'], hat: 'peacock-crest', says: 'someone in a peacock costume, its tail fanned out', who: ['peacock', 'peacocks', 'peacock costume', 'peafowl'] },
  'lobster-costume': { C: '#d8402a', T: '#d8402a', U: '#8a1a10', A: '#a82a1a', add: ['trousers', 'sleeves', 'lobster-claws'], hat: 'antennae', says: 'someone in a lobster costume, a claw in each hand', who: ['lobster', 'lobsters', 'lobster costume', 'crayfish'] },
  'tree-costume': { C: '#7a4a24', T: '#7a4a24', U: '#4a2a14', A: '#3a9a3a', Z: '#2a7a2a', add: ['trousers', 'sleeves', 'tree-crown'], says: 'someone in a tree costume', who: ['tree', 'trees', 'tree costume', 'oak tree', 'oak'] },
  'rainbow-costume': { C: '#e0402a', T: '#e0402a', U: '#7a3aa8', add: ['trousers', 'sleeves', 'rainbow-bands'], says: 'someone in a rainbow costume', who: ['rainbow', 'rainbows', 'rainbow costume'] },
  'daisy-costume': { C: '#3a8a3a', T: '#3a8a3a', U: '#2a5a2a', A: '#f8f8f0', Z: '#f2c820', add: ['trousers', 'sleeves', 'daisy'], says: 'someone in a daisy costume, the face in its petals', who: ['daisy', 'daisies', 'daisy costume', 'flower', 'flowers', 'flower costume'] },
  'chips-costume': { C: '#d62a2a', T: '#d62a2a', U: '#8a1a1a', A: '#f2c84a', Z: '#e0a830', add: ['trousers', 'sleeves', 'chips-carton'], says: 'someone in a chips costume, a carton of french fries', who: ['chips', 'french fries', 'fries', 'chips costume', 'fries costume', 'portion of chips'] },
  'grapes-costume': { C: '#4a1a6a', T: '#4a1a6a', U: '#2a0a3a', A: '#9a50c8', Z: '#4a9a3a', add: ['trousers', 'sleeves', 'grape-bunch'], hat: 'grape-stalk', says: 'someone in a bunch of grapes costume', who: ['grapes', 'grape', 'bunch of grapes', 'grapes costume'] },
  tourist: { C: '#e0d8c0', T: '#3a4a6a', U: '#1a1a1a', A: '#2a2a2a', add: ['trousers', 'sleeves', 'camera'], says: 'a tourist, with a camera round the neck', who: ['tourist', 'tourists', 'sightseer', 'sightseeing', 'holidaymaker'] },
  'earth-costume': { C: '#2a6ac8', T: '#2a6ac8', U: '#1a3a7a', A: '#8a6a3a', Z: '#3aa84a', add: ['trousers', 'sleeves', 'earth-land'], says: 'someone in a costume of the Earth, a globe', who: ['earth', 'the earth', 'planet earth', 'globe', 'world', 'planet', 'earth costume', 'globe costume'] },
  gnome: { C: '#2a5ab8', T: '#7a4a24', U: '#3a2414', A: '#3a2414', add: ['trousers', 'sleeves', 'belt', 'beard'], hat: 'gnome-hat', says: 'someone dressed as a garden gnome, in a tall red hat and a white beard', who: ['gnome', 'gnomes', 'garden gnome', 'gnome costume'] },
  'statue-of-liberty': { C: '#5aa890', T: '#5aa890', U: '#3a7a68', A: '#5aa890', add: ['robe', 'sleeves', 'liberty-torch'], hat: 'liberty-crown', says: 'someone dressed as the Statue of Liberty, with its crown and torch', who: ['statue of liberty', 'lady liberty', 'liberty', 'statue of liberty costume'] },
  leprechaun: { C: '#2a8a3a', T: '#2a8a3a', U: '#1a1a1a', A: '#e8c040', Z: '#2a8a3a', add: ['trousers', 'sleeves', 'belt'], hat: 'top-hat', says: 'someone dressed as a leprechaun, all in green with a tall hat', who: ['leprechaun', 'leprechauns', 'leprechaun costume'] },
  'uncle-sam': { C: '#1f3a8a', T: '#f4f4ee', U: '#1a1a1a', A: '#d62a2a', Z: '#d62a2a', add: ['trousers', 'sleeves', 'tails', 'striped-legs', 'bow-tie'], hat: 'uncle-sam-hat', says: 'someone dressed as Uncle Sam, in a stars and stripes top hat', who: ['uncle sam', 'uncle sam costume'] },
  'grim-reaper': { C: '#1a1a1e', U: '#1a1a1e', add: ['robe', 'sleeves', 'hood', 'scythe'], says: 'the grim reaper, in a black hooded robe with a scythe', who: ['grim reaper', 'reaper', 'the reaper', 'death', 'grim reaper costume'] },
  flapper: { C: '#1a1a1e', U: '#1a1a1a', A: '#e8c040', add: ['knee', 'fringe'], hat: 'flapper-band', says: 'a flapper of the 1920s, in a fringed dress with a feather headband', who: ['flapper', 'flappers', '1920s', 'twenties', 'roaring twenties', 'charleston', 'jazz age', '20s'] },
  mime: { C: '#f4f4ee', T: '#1a1a1a', U: '#1a1a1a', A: '#1a1a1a', add: ['trousers', 'sleeves', 'mime-stripes', 'gloves'], hat: 'beret', gloves: 'w', says: 'a mime artist, in a striped top, a beret and white gloves', who: ['mime', 'mimes', 'mime artist', 'mime artists', 'street performer'] },
  'swiss-guard': { C: '#2a4aa8', U: '#1a1a1a', A: '#f2c12e', Z: '#d62a2a', add: ['trousers', 'sleeves', 'guard-stripes', 'ruff', 'gloves', 'halberd'], hat: 'morion', gloves: 'w', says: 'a Swiss Guard of the Vatican, in a striped uniform and a plumed helmet, with a halberd', who: ['swiss guard', 'swiss guards', 'papal guard', 'pontifical swiss guard', 'vatican guard'] },
  'red-riding-hood': { C: '#d62a2a', U: '#5a3418', A: '#f4f4ee', add: ['knee', 'sleeves', 'apron', 'hood', 'basket'], says: 'someone dressed as Little Red Riding Hood, in a red hood, with a basket', who: ['red riding hood', 'little red riding hood', 'riding hood'] },
  hula: { C: '#d62a2a', U: '#5a3418', A: '#ff7eb6', add: ['knee', 'bare-arms', 'grass-skirt', 'lei'], says: 'a hula dancer from Hawaii, in a skirt of leaves and a garland of flowers', who: ['hula', 'hula dancer', 'hula dancers', 'hawaiian dancer'] },
  'ao-dai': { C: '#d62a2a', T: '#f4f4ee', U: '#1a1a1a', A: '#f2c12e', add: ['trousers', 'sleeves', 'ao-dai', 'mandarin-collar'], hat: 'non-la', says: 'someone in a Vietnamese ao dai, a long tunic over trousers, and a conical hat', who: ['ao dai', 'áo dài', 'vietnamese', 'vietnam'] },
  cupid: { C: '#f4f4ee', U: '#e8d9b0', A: '#d62a4a', Z: '#9fb8d6', add: ['knee', 'sash', 'wings', 'longbow', 'heart-arrow'], says: 'Cupid, with wings and a bow and arrow', who: ['cupid', 'eros', 'cupid costume'] },
  'hedgehog-costume': { C: '#8a5a2a', T: '#8a5a2a', U: '#3a2a1a', A: '#e8d0a8', add: ['trousers', 'sleeves', 'hedgehog-hood'], says: 'someone in a hedgehog costume, its hood of brown spines', who: ['hedgehog', 'hedgehogs', 'hedgehog costume'] },
  'candle-costume': { C: '#d62a2a', T: '#d62a2a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'candle-wax'], hat: 'flame', says: 'someone in a costume of a lit candle, its flame on top', who: ['candle', 'candles', 'candle costume', 'candlestick'] },
  medusa: { C: '#f4f4ee', U: '#c8a46a', A: '#e8c040', add: ['robe', 'sleeves', 'belt', 'snake-hair'], says: 'Medusa from the Greek myths, with snakes for hair', who: ['medusa', 'gorgon', 'medusa costume'] },
  zeus: { C: '#f4f4ee', U: '#c8a46a', A: '#e8c040', add: ['robe', 'one-sleeve', 'belt', 'beard', 'thunderbolt'], hat: 'wreath', says: 'Zeus, king of the Greek gods, with a thunderbolt', who: ['zeus', 'jupiter', 'god of thunder', 'king of the gods'] },
  poseidon: { C: '#2a8a8a', U: '#c8a46a', A: '#e8c040', add: ['robe', 'sleeves', 'belt', 'beard', 'trident'], hat: 'crown', says: 'Poseidon, the Greek god of the sea, with his trident', who: ['poseidon', 'neptune', 'sea god', 'god of the sea', 'king neptune'] },
  anubis: { C: '#1a1a1e', U: '#c8a046', A: '#e8c040', Z: '#1f4e9c', add: ['knee', 'sleeves', 'anubis-hood', 'broad-collar'], hat: 'jackal-ears', says: 'Anubis, the ancient Egyptian god with the head of a jackal', who: ['anubis', 'god of the dead'] },
  minotaur: { C: '#6a3a1a', T: '#6a3a1a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'bull-hood'], hat: 'bull-horns', says: 'someone in a bull costume, or the Minotaur of the Greek myths', who: ['minotaur', 'bull', 'bulls', 'bull costume'] },
  'cone-costume': { C: '#f07020', T: '#f07020', U: '#1a1a1a', add: ['trousers', 'sleeves', 'cone-bands'], hat: 'traffic-cone', says: 'someone in a traffic cone costume', who: ['traffic cone', 'traffic cones', 'cone costume'] },
  'acorn-costume': { C: '#b8883a', T: '#b8883a', U: '#3a2a1a', add: ['trousers', 'sleeves', 'plain-hood'], hat: 'acorn-cap', says: 'someone in an acorn costume, its cap on the head', who: ['acorn', 'acorns', 'acorn costume'] },
  'aubergine-costume': { C: '#5a2a7a', T: '#5a2a7a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'aubergine-shine'], hat: 'aubergine-cap', says: 'someone in an aubergine costume', who: ['aubergine', 'eggplant', 'aubergines', 'eggplants', 'aubergine costume', 'eggplant costume'] },
  'father-time': { C: '#e8e8f0', U: '#8a6a3a', add: ['robe', 'sleeves', 'beard', 'hourglass', 'scythe'], says: 'Father Time, an old man with a long white beard, a scythe and an hourglass', who: ['father time', 'old father time'] },
  britannia: { C: '#f4f4ee', U: '#8a6a3a', A: '#d0a040', add: ['robe', 'sleeves', 'trident', 'union-shield'], hat: 'britannia-helm', says: 'Britannia, with her helmet, trident and a shield bearing the Union flag', who: ['britannia', 'rule britannia'] },
  alice: { C: '#6aa8e0', U: '#1a1a1a', A: '#f4f4ee', add: ['knee', 'sleeves', 'apron', 'alice-band'], says: 'Alice from Alice in Wonderland, in a blue dress and a white pinafore', who: ['alice', 'alice in wonderland'] },
  'white-rabbit': { C: '#f4f4ee', T: '#f4f4ee', U: '#f4f4ee', A: '#f4a0b8', Z: '#c8202a', add: ['trousers', 'sleeves', 'vest', 'bunny-hood', 'pocket-watch'], hat: 'bunny-ears', says: 'the White Rabbit from Alice in Wonderland, with his pocket watch', who: ['white rabbit', 'the white rabbit'] },
  'cheshire-cat': { C: '#c84a9a', T: '#c84a9a', U: '#1a1a1a', A: '#6a2a8a', add: ['trousers', 'sleeves', 'tiger-hood', 'hoops', 'grin'], hat: 'cat-ears', says: 'the Cheshire Cat from Alice in Wonderland, with its wide grin', who: ['cheshire cat', 'the cheshire cat'] },
  'mad-hatter': { C: '#3a7a4a', T: '#c8a050', U: '#1a1a1a', A: '#d62a2a', add: ['trousers', 'sleeves', 'bow-tie', 'teacup'], hat: 'hatter-hat', says: 'the Mad Hatter from Alice in Wonderland, in his tall hat with a teacup', who: ['mad hatter', 'the mad hatter', 'hatter', 'mad hatters'] },
  'queen-of-hearts': { C: '#c8202a', add: ['gown', 'sleeves', 'heart-dress', 'ruff', 'heart-sceptre'], hat: 'crown', says: 'the Queen of Hearts from Alice in Wonderland', who: ['queen of hearts', 'the queen of hearts', 'red queen'] },
  hamlet: { C: '#1a1a1a', T: '#1a1a1a', U: '#1a1a1a', add: ['trousers', 'sleeves', 'ruff', 'skull'], says: 'Hamlet, in black with a ruff, holding up a skull', who: ['hamlet', 'prince hamlet', 'yorick'] },
  dorothy: { C: '#4a7ac8', U: '#d01a2a', add: ['knee', 'sleeves', 'gingham', 'bunches', 'basket'], says: 'Dorothy from The Wizard of Oz, in blue gingham with a basket and red shoes', who: ['dorothy', 'dorothy gale', 'wizard of oz'] },
  'tin-man': { C: '#b8c0c8', T: '#b8c0c8', U: '#8a929a', add: ['trousers', 'sleeves', 'tin-suit', 'axe', 'oil-can'], hat: 'funnel', says: 'the Tin Man from The Wizard of Oz, with his axe and oil can', who: ['tin man', 'tin woodman', 'the tin man', 'tin woodsman'] },
  'puss-in-boots': { C: '#e0901a', T: '#e0901a', U: '#5a3418', A: '#f4f4ee', add: ['trousers', 'sleeves', 'boots', 'belt', 'plain-hood', 'whiskers', 'cutlass'], hat: 'puss-hat', says: 'Puss in Boots, the cat of the fairy tale, in boots and a feathered hat, with a sword', who: ['puss in boots', 'puss-in-boots', 'puss'] },
  'peter-pan': { C: '#3a8a3a', T: '#3a8a3a', U: '#5a3418', A: '#d62a2a', add: ['trousers', 'sleeves', 'belt', 'pointed-hem', 'dagger'], hat: 'pan-cap', says: 'Peter Pan, in green with a pointed, feathered cap', who: ['peter pan'] },
  pinocchio: { C: '#f4f4ee', T: '#d62a2a', U: '#5a3418', A: '#2a4ab0', add: ['shorts', 'sleeves', 'straps', 'bow-tie', 'long-nose'], hat: 'alpine', says: 'Pinocchio, the wooden puppet of the story, with his long nose', who: ['pinocchio'] },
  aladdin: { C: '#f4f4ee', T: '#f4f4ee', U: '#c89030', A: '#d8b040', Z: '#2a6a8a', add: ['trousers', 'sleeves', 'vest', 'belt', 'oil-lamp'], hat: 'fez', says: 'Aladdin, of the Thousand and One Nights, in a fez with his lamp', who: ['aladdin'] },
  lifeguard: { C: '#f2c414', T: '#d62a2a', add: ['shorts', 'bare-arms', 'barefoot', 'whistle', 'life-ring'], says: 'a lifeguard at the beach or a pool, with a ring to throw', who: ['lifeguard', 'lifeguards', 'life guard', 'beach lifeguard', 'pool lifeguard'] },
  'snooker-player': { C: '#1a1a1a', T: '#1a1a1a', U: '#1a1a1a', add: ['trousers', 'dress-shirt', 'shirt-sleeves', 'cue'], says: 'a snooker or pool player, with a cue', who: ['snooker player', 'snooker', 'snooker players', 'pool player', 'billiards', 'billiards player'] },
  baseball: { C: '#f4f4ee', T: '#a8acb4', U: '#1a1a1a', A: '#1f3a8a', add: ['trousers', 'sleeves', 'raglan', 'belt', 'baseball-bat', 'mitt'], hat: 'batting-helmet', says: 'a baseball or softball player, with a bat and a glove', who: ['baseball', 'baseball player', 'baseball players', 'batter', 'pitcher', 'softball'] },
  hanbok: { C: '#f6e27a', A: '#c8202a', Z: '#e0408a', add: ['gown', 'sleeves', 'hanbok'], says: 'someone in a hanbok, the traditional dress of Korea', who: ['hanbok', 'korean traditional', 'traditional korean', 'korean dress', 'korean costume', 'korean outfit'] },
  evzone: { C: '#f4f4ee', U: '#d62a2a', A: '#d62a2a', Z: '#1a2a5a', add: ['knee', 'wide-sleeves', 'vest', 'pleats', 'tassel', 'pompoms'], hat: 'farion', says: 'an Evzone, a guard of Greece in a white kilt and a red cap with a tassel', who: ['evzone', 'evzones', 'greek guard', 'greek presidential guard', 'tsolias', 'fustanella'] },
  hippie: { C: '#e8c040', T: '#4a7ac8', U: '#8a5a2a', add: ['trousers', 'sleeves', 'tie-dye', 'fringe-vest', 'peace-sign', 'flares', 'flower-band'], says: 'a hippie, as in the 1960s and 70s, with flowers in the hair', who: ['hippie', 'hippies', 'hippy', 'flower power', 'woodstock', 'flower child'] },
  'mrs-claus': { C: '#d0312d', A: '#f4f4ee', add: ['robe', 'sleeves', 'apron', 'hair-bun', 'specs', 'holly-bun'], says: 'Mrs Claus, the wife of Father Christmas', who: ['mrs claus', 'mrs santa', 'mother christmas', 'mrs santa claus', 'mrs. claus'] },
  'traffic-warden': { C: '#1f2d4a', T: '#1f2d4a', U: '#1a1a1a', A: '#f2d12e', add: ['trousers', 'sleeves', 'stripe', 'parking-meter', 'parking-ticket'], hat: 'warden-cap', says: 'a traffic warden or parking attendant, by a parking meter with a ticket', who: ['traffic warden', 'traffic wardens', 'parking', 'meter maid', 'civil enforcement officer'] },
  cyclist: { C: '#f2c414', T: '#1a1a1a', U: '#f4f4ee', A: '#f4f4ee', Z: '#d62a2a', add: ['shorts', 'bicycle'], hat: 'cycle-helmet', says: 'a cyclist in a helmet and a yellow jersey, with a bicycle', who: ['cyclist', 'cyclists', 'cycling', 'bicycle', 'bike rider', 'bike racer', 'tour de france', 'biking'] },
  'delivery-rider': { C: '#3a3f4a', T: '#2b3a52', U: '#f4f4ee', A: '#12b8a6', Z: '#d62a2a', add: ['trousers', 'sleeves', 'bicycle', 'rack-box'], hat: 'cycle-helmet', says: 'a food delivery rider, on a bicycle with a box of food on the back', who: ['delivery rider', 'delivery riders', 'food delivery', 'courier', 'delivery person', 'takeaway delivery', 'delivery cyclist', 'delivery worker', 'delivery man', 'delivery woman', 'delivery boy', 'delivery girl', 'delivery biker', 'delivery driver', 'bike delivery', 'bicycle delivery', 'pizza delivery'] },
  swimmer: { C: '#1f2d6a', T: '#1f2d6a', A: '#f4f4ee', Z: '#d62a2a', add: ['shorts', 'bare-arms', 'barefoot', 'swim-cap', 'swim-goggles', 'pool-water'], says: 'a swimmer in a cap and goggles, standing in the water', who: ['swimmer', 'swimmers', 'swimming', 'swim team'] },
  'ice-cream-seller': { C: '#f4f4ee', T: '#2b3a52', A: '#f07ab0', add: ['trousers', 'sleeves', 'big-cone', 'ice-cream-cart'], hat: 'paper-hat', says: 'an ice cream seller behind an ice cream cart, holding a cone', who: ['ice cream seller', 'ice cream man', 'ice cream vendor', 'ice cream lady', 'ice cream van', 'ice cream parlour', 'ice cream parlor', 'ice cream server', 'ice cream shop', 'ice cream cart', 'ice cream truck', 'ice cream stand', 'ice cream scooper', 'soda jerk'] },
  'ice-skater': { C: '#7a3ad0', T: '#7a3ad0', A: '#e8d0ff', add: ['sleeves', 'skate-dress', 'skater-pose', 'ice-skates'], says: 'an ice skater or figure skater, on the ice in white skates', who: ['ice skater', 'ice skaters', 'figure skater', 'figure skaters', 'ice skating', 'figure skating'] },
  runner: { C: '#2ab8e0', T: '#1a1a2a', U: '#f2c414', A: '#d62a2a', add: ['shorts', 'bare-arms', 'arms-up', 'foot-up', 'finish-tape'], says: 'a runner winning a race, breaking the finishing tape with both arms up', who: ['runner', 'runners', 'running', 'marathon', 'jogger', 'fun run', 'sprinter', 'race winner', 'race finisher', 'finish line'] },
  matador: { C: '#6a2a8a', T: '#6a2a8a', U: '#1a1a1a', A: '#e8c040', Z: '#f0a0b8', add: ['breeches', 'sleeves', 'suit-of-lights', 'muleta', 'small-bull'], hat: 'montera', says: 'a matador, with a red cape and a small bull beside them', who: ['matador', 'matadors', 'bullfighter', 'bullfighters', 'toreador', 'torero', 'bullfighting'] },
  'chaniya-choli': { C: '#d0246a', Z: '#f28a1a', add: ['gown', 'arms-up', 'garba-skirt', 'dupatta-drape', 'dandiya-sticks', 'tikka'], says: 'somebody dancing garba in a chaniya choli, a full skirt in bright bands, with a stick in each hand', who: ['chaniya choli', 'garba', 'dandiya', 'navratri', 'lehenga', 'ghagra choli', 'gujarati', 'indian dancer', 'indian folk dancer'] },
  'gandhi-cap': { C: '#f4f4ee', T: '#f4f4ee', U: '#7a4a24', A: '#8a5a34', add: ['trousers', 'sleeves', 'kurta-tail', 'nehru-waistcoat', 'india-flag'], hat: 'gandhi-cap', says: 'a white Gandhi cap, a kurta and a brown waistcoat, with a small flag of India: a leader of India\u2019s freedom movement, or Independence Day', who: ['gandhi cap', 'nehru', 'gandhi', 'indian politician', 'indian independence', 'indian freedom fighter', 'freedom fighter', 'indian leader'] },
  'medieval-lady': { C: '#2a7a5a', A: '#e8c040', Z: '#e88ab8', add: ['gown', 'sleeves', 'hanging-sleeves', 'low-belt', 'long-veil'], hat: 'hennin', says: 'a medieval lady or princess, in a tall pointed hat with a veil', who: ['medieval lady', 'medieval princess', 'medieval noblewoman', 'medieval maiden', 'medieval woman', 'noblewoman', 'damsel', 'maid marian', 'guinevere'] },
  'welsh-dress': { C: '#3a2a3a', add: ['gown', 'sleeves', 'red-shawl', 'white-apron', 'frill-bonnet', 'welsh-flag'], hat: 'welsh-hat', says: 'Welsh national dress: a tall black hat, a red shawl and a white apron, with the flag of Wales', who: ['welsh', 'st davids day', 'wales'] },
  'town-crier': { C: '#b01e2a', T: '#1a1a1a', U: '#1a1a1a', A: '#e0b030', add: ['breeches', 'sleeves', 'crier-trim', 'crier-scroll', 'ringing-bell'], hat: 'black-tricorn', says: 'a town crier, with a bell and a scroll to read from', who: ['town crier', 'town criers', 'crier', 'bellman'] },
  florist: { C: '#f4f4ee', T: '#2b3a52', A: '#3a7a4a', add: ['trousers', 'sleeves', 'apron', 'big-bouquet', 'flower-stall'], says: 'a florist or a flower seller, behind buckets of flowers', who: ['florist', 'florists', 'flower seller', 'flower shop', 'flower stall', 'flower vendor', 'flower market'] },
  'flight-attendant': { C: '#c8202a', T: '#c8202a', U: '#1a1a1a', A: '#c8202a', add: ['knee', 'sleeves', 'air-scarf', 'wings-badge', 'small-jet'], hat: 'air-hat', says: 'cabin crew on a plane: a uniform, a hat and a yellow scarf, a white jet in front', who: ['flight attendant', 'flight attendants', 'air hostess', 'stewardess', 'air steward', 'cabin crew', 'cabin attendant'] },
  viking: { C: '#a83a2a', T: '#6a5a44', Z: '#b0a080', add: ['trousers', 'sleeves', 'fur-shoulders', 'axe', 'sail-ship'], hat: 'spangenhelm', says: 'a Viking in a helmet with an axe, a longship with a striped sail and shields in front', who: ['viking', 'vikings', 'norseman', 'norsemen', 'viking warrior', 'shieldmaiden', 'norse'] },
  welder: { C: '#3a5a8a', T: '#3a5a8a', A: '#8a5a30', Z: '#5a6270', gloves: 'A', add: ['trousers', 'sleeves', 'gloves', 'apron', 'weld-pipe'], hat: 'weld-visor', says: 'a welder with the mask tipped up, sparks flying off the steel in front', who: ['welder', 'welders', 'welding', 'metalworker', 'fabricator', 'metal worker'] },
  pope: { C: '#f4f4ee', A: '#f4f4ee', Z: '#e8c040', add: ['robe', 'sleeves', 'papal-cross', 'cross-staff', 'popemobile'], hat: 'mitre', says: 'the Pope, all in white with a gold cross and a tall white hat, in the popemobile', who: ['pope', 'the pope', 'pontiff', 'holy father', 'papal', 'vatican'] },
  maasai: { C: '#d0202a', T: '#d0202a', Z: '#5a1a5a', add: ['robe', 'one-sleeve', 'shuka', 'maasai-beads', 'staff', 'kenya-flag'], says: 'someone Maasai: a red checked shuka, a bead collar and a staff, with the flag of Kenya', who: ['maasai', 'masai', 'shuka'] },
  dirndl: { C: '#1a1a1a', T: '#b01e3a', A: '#f4f4ee', Z: '#f0c8d8', add: ['gown', 'sleeves', 'dirndl', 'plaits', 'big-pretzel'], hat: 'alpine', says: 'a dirndl and an Alpine hat, as worn in Bavaria and at Oktoberfest, with a great salted pretzel', who: ['dirndl', 'dirndls', 'bavarian', 'bavaria', 'oktoberfest', 'tyrolean'] },
  qipao: {
    C: '#d0202e', U: '#e0b030', A: '#f0c040', add: ['robe', 'sleeves', 'qipao-cut', 'mandarin-collar', 'gold-sprays'], says: 'someone in Chinese dress: on a woman or a girl a red and gold qipao, on a man or a boy a red tang suit',
    who: ['qipao', 'cheongsam', 'tang suit', 'tang jacket', 'tangzhuang', 'chinese', 'lunar new year'],
    men: { T: '#1a1a1a', U: '#1a1a1a', A: '#f2c14e', Z: '#f2c14e', add: ['trousers', 'sleeves', 'qipao-flowers', 'mandarin-collar', 'frog-buttons'] }, baby: { add: ['sleeves', 'frog-buttons'] }
  },
  barong: { C: '#f0e6c8', T: '#1a1a24', U: '#1a1a1a', Z: '#c8ac70', add: ['trousers', 'sleeves', 'barong-front', 'philippine-flag'], says: 'someone in a barong, the pale embroidered shirt of the Philippines, with its flag', who: ['barong', 'filipino', 'philippine'] },
  'native-american-dress': {
    C: '#e2cc9e', T: '#e2cc9e', U: '#c8a468', A: '#3f9be0', Z: '#a8895a', add: ['robe', 'sleeves', 'hide-dress', 'two-braids'], says: 'someone Lakota, a people of the Great Plains, in their own dress: on a woman a hide dress with a blue beaded yoke, on a man a hide shirt and leggings with beaded strips',
    who: ['native american', 'lakota', 'sioux', 'plains indian', 'american indian', 'first nations', 'indigenous', 'buckskin', 'powwow', 'pow wow'],
    men: { add: ['trousers', 'sleeves', 'hide-shirt', 'two-braids'] }, baby: { add: ['swaddle'] }
  },
  'folk-dress': { C: '#f8f4ea', Z: '#d0202e', add: ['gown', 'sleeves', 'folk-stitch', 'ribbon-ends'], hat: 'flower-ribbons', says: 'someone in the folk dress of central or eastern Europe: on a woman a flower crown with ribbons, a stitched blouse and a full skirt, on a man an embroidered waistcoat, a white shirt and dark trousers', who: ['folk dress', 'folk costume', 'folk dancer', 'folk', 'traditional festival', 'traditional dress', 'traditional costume'], men: { T: '#2a3148', U: '#1a1a1a', add: ['trousers', 'sleeves', 'folk-waistcoat'], hat: null }, baby: { add: ['sleeves', 'folk-stitch'], hat: null } },
  rabbi: { C: '#24242e', T: '#24242e', U: '#1a1a1a', Z: '#e0b030', add: ['trousers', 'sleeves', 'prayer-shawl', 'grey-beard', 'torah-open'], hat: 'rabbi-hat', says: 'a rabbi in a black hat and a striped prayer shawl, reading from an open Torah scroll', who: ['rabbi', 'rabbis', 'orthodox jewish', 'jewish prayer', 'jewish man', 'tallit', 'torah', 'synagogue'] },
  'security-guard': { C: '#24262e', T: '#24262e', U: '#1a1a1a', add: ['trousers', 'sleeves', 'guard-badge', 'earpiece', 'velvet-rope'], hat: 'guard-cap', says: 'a security guard or a bouncer, in dark glasses, a cap and an earpiece, behind a velvet rope', who: ['security', 'security guard', 'bouncer', 'doorman'] },
  'sparkly-stage-outfit': { C: '#e8b020', T: '#e8b020', A: '#fff0a8', Z: '#e0388a', add: ['knee', 'sleeves', 'glitter', 'mic-stand', 'stage-lights'], says: 'a pop star or a singer in a gold sequin outfit, at a microphone on a stage', who: ['pop star', 'pop singer', 'sequin', 'sequined', 'sparkly', 'singer', 'pop concert', 'stage performer'] },
  gele: { C: '#b8287a', A: '#f08cc0', T: '#1f6a8a', Z: '#f4c840', add: ['gown', 'sleeves', 'ankara', 'nigeria-flag'], hat: 'gele', says: 'someone Yoruba, of Nigeria, dressed for best: on a woman a great folded gele round the head, a blouse and a printed wrapper, on a man an agbada and a cap', who: ['gele', 'iro', 'ankara', 'yoruba', 'nigerian', 'nigeria', 'west african'], men: { C: '#e8ecf4', A: '#c89020', T: '#e8ecf4', U: '#8a5a30', add: ['robe', 'sleeves', 'agbada-stitch', 'nigeria-flag'], hat: 'fila' }, baby: { add: ['sleeves'], hat: null } },
  agbada: { C: '#e8ecf4', A: '#c89020', T: '#e8ecf4', U: '#8a5a30', add: ['robe', 'sleeves', 'agbada-stitch', 'nigeria-flag'], hat: 'fila', says: 'someone Yoruba, of Nigeria, dressed for best: on a man an agbada, a wide robe stitched in gold, and a cap, on a woman a gele and a printed wrapper', who: ['agbada', 'fila', 'yoruba', 'nigerian', 'nigeria', 'west african'], women: { C: '#b8287a', A: '#f08cc0', T: '#1f6a8a', Z: '#f4c840', add: ['gown', 'sleeves', 'ankara', 'nigeria-flag'], hat: 'gele' }, baby: { add: ['sleeves'], hat: null } },
  catrina: { C: '#7a2a9a', A: '#e8a0e0', add: ['gown', 'sleeves', 'catrina-dress', 'skull-face', 'marigolds'], hat: 'catrina-hat', says: 'someone dressed for the Day of the Dead, a face painted as a skull, among marigolds and candles: on a woman La Catrina in a great flowered hat, on a man a Catrín in a black suit and top hat', who: ['catrina', 'la catrina', 'catrin', 'day of the dead', 'dia de los muertos', 'dia de muertos', 'calavera', 'sugar skull'], men: { C: '#24242e', T: '#24242e', U: '#1a1a1a', A: '#f07818', Z: '#24242e', add: ['trousers', 'sleeves', 'catrin-suit', 'skull-face', 'marigolds'], hat: 'top-hat' }, baby: { add: ['sleeves', 'catrina-dress'], hat: null } },
  'marching-band': { C: '#c8202a', T: '#f4f4ee', U: '#1a1a1a', A: '#1f3a8a', add: ['trousers', 'sleeves', 'band-front', 'bass-drum', 'drumsticks'], hat: 'band-shako', says: 'a drummer in a marching band, in a red jacket and a plumed hat, with a bass drum', who: ['marching band', 'marching bands', 'brass band', 'drum major', 'band uniform', 'marching drummer', 'drumline', 'band drummer', 'military band'], baby: { hat: null } },
  galabeya: { C: '#8fb4d8', A: '#5f7f9a', U: '#8a5a30', add: ['robe', 'wide-sleeves', 'galabeya-stripes', 'egypt-flag'], hat: 'white-turban', says: 'someone in a galabeya, the long loose robe of Egypt, with a small flag of Egypt: striped and with a turban on a man, brightly printed on a woman', who: ['galabeya', 'galabiya', 'jellabiya', 'egyptian', 'egypt'], women: { C: '#b0246a', A: '#f0a0c8', add: ['robe', 'wide-sleeves', 'galabeya-yoke', 'egypt-flag'], hat: null }, boy: { hat: null }, baby: { hat: null } },
  'xhosa-dress': { C: '#d8782a', U: '#8a5a30', add: ['gown', 'sleeves', 'xhosa-bands', 'south-africa-flag'], hat: 'xhosa-wrap', says: 'someone Xhosa, of South Africa, in their own dress, with a small flag of South Africa: on a woman ochre cloth banded in black, beads and a headwrap, on a man a white wrap and a cloth over one shoulder, edged in black', who: ['xhosa', 'umbhaco', 'south african', 'south africa'], men: { C: '#f4f0e2', A: '#e0d8c0', add: ['xhosa-knee', 'sleeves', 'xhosa-men', 'south-africa-flag'], hat: null }, girl: { hat: null }, baby: { add: ['sleeves'], hat: null } }
};

/** Whose clothes an outfit's `men` and `women` are: some of what people wear is not the same on both. */
const MEN = ['man', 'boy', 'older-man'], WOMEN = ['woman', 'girl', 'older-woman'];

/** Outfit `wears` as the person `name` wears it: with what it says is different on men and boys, on women and girls (`men`, `women`), or on that one person (`baby`, `boy`). */
export function outfitOn(name, wears) {
  const outfit = WEARS[wears] ?? null, theirs = outfit && [MEN.includes(name) && outfit.men, WOMEN.includes(name) && outfit.women, outfit[name]].filter(Boolean);
  return theirs?.length ? Object.assign({}, outfit, ...theirs) : outfit;
}

/** The order parts are put on in: what changes a person's shape first, then what goes over it. */
const PARTS = ['trousers', 'shorts', 'breeches', 'robe', 'gown', 'knee', 'kilt', 'cheer-skirt', 'kusazuri', 'cricket-pads', 'boots', 'barefoot', 'wellies', 'puttees', 'knee-socks', 'greaves', 'leg-stripe', 'shoe-buckles', 'tails', 'striped-legs', 'sleeves', 'one-sleeve', 'wide-sleeves', 'gloves', 'fins', 'hem', 'coat', 'vest', 'stripe', 'stripes', 'seams', 'hoops', 'camo', 'plates', 'quilted', 'stars', 'dots', 'collar', 'sailor-collar', 'kimono-collar', 'pallu', 'drape', 'tie', 'apron', 'straps',
  'big-gloves', 'lapels', 'buttons', 'belt', 'sash', 'cheer-v', 'camera', 'suit-of-lights', 'bag', 'panel', 'patch', 'emblem', 'cross', 'pendant', 'chain', 'bare-arms', 'sode', 'segmenta', 'lames', 'pteruges', 'waistband', 'cricket-v', 'cross-belts', 'sam-browne', 'epaulettes', 'cope', 'gi-collar', 'black-belt', 'open-coat', 'checks', 'hooped', 'badge', 'elf-points', 'pinafore', 'braces', 'pockets', 'binoculars', 'collar-tabs', 'hide', 'motley', 'cuirass', 'yeoman-bands', 'studs', 'mariachi-bow', 'tutu', 'watch-chain', 'pilgrim-collar', 'fleece', 'splashes', 'capelet', 'frogging', 'quiver', 'lion-scales', 'kente-cloth', 'qipao-flowers', 'mandarin-collar', 'sequins', 'frog-buttons', 'rope-belt', 'cowl-down', 'badge-sash', 'silks', 'rucksack', 'top-hoops', 'dragon-robe', 'red-kerchief', 'butcher-apron', 'robot-panel', 'pumpkin-face', 'snowman-buttons', 'icing', 'baubles', 'straw', 'snowflakes', 'frills', 'tiger-stripes', 'ladybird-spots', 'dalmatian-spots', 'cow-patches', 'fleecy', 'tabard-cross', 'pudding-icing', 'gift-ribbon', 'candy-stripes', 'paint-drips', 'dress-shirt', 'shirt-sleeves', 'buttonhole', 'bones', 'bandages', 'mer-tail', 'star-badge', 'lamb', 'trench-belt', 'long-coat', 'up-collar', 'sporran', 'obi', 'fur-trim', 'santa-belt', 'bands', 'cravat', 'bow-tie', 'dog-collar', 'shirt', 'stethoscope', 'scarf', 'ermine', 'pads', 'space-helmet', 'helm', 'hood', 'fur-hood', 'dive-hood', 'hijab', 'ghutra', 'nemes', 'broad-collar', 'galea', 'kabuto', 'hazmat', 'crash-helmet', 'football-helmet',
  'wig', 'short-wig', 'shaved', 'beard', 'eyepatch', 'ear-flaps', 'soot', 'circlet', 'tonsure', 'sweatband', 'headcloth', 'dino-hood', 'mane', 'unicorn-hood', 'bunny-hood', 'shark-hood', 'tiger-hood', 'penguin-hood', 'panda-hood', 'rosy-cheeks', 'mohawk', 'fox-hood', 'frog-hood', 'donkey-hood', 'pig-hood', 'chicken-hood', 'owl-hood', 'mouse-hood', 'giraffe-patches', 'zebra-stripes', 'ghost-sheet', 'spider-legs', 'banana-skin', 'strawberry-seeds', 'alien-hood', 'monkey-hood', 'carrot-ridges', 'pineapple-skin', 'cupcake-case', 'hot-dog', 'avocado', 'fried-egg', 'corn-cob', 'parrot-hood', 'chick-hood', 'burger', 'raccoon-hood', 'skunk-tail', 'squirrel-tail', 'badger-hood', 'walrus-hood', 'dog-hood', 'leopard-spots', 'watermelon', 'pizza', 'popcorn', 'ice-cream', 'clownfish-bands', 'bear-hood', 'devil-tail', 'sunflower', 'cactus-spines', 'toadstool', 'apple-shine', 'dragon-wings', 'eagle-hood', 'caterpillar-segments', 'cake-tiers', 'peacock-fan', 'lobster-claws', 'tree-crown', 'rainbow-bands', 'daisy', 'chips-carton', 'grape-bunch', 'earth-land', 'tie-dye', 'peace-sign', 'fringe', 'mime-stripes', 'guard-stripes', 'grass-skirt', 'lei', 'hanbok', 'white-apron', 'long-veil', 'red-shawl', 'frill-bonnet', 'nehru-waistcoat', 'tikka', 'garba-skirt', 'foot-up', 'arms-up', 'finish-tape', 'skate-dress', 'skater-pose', 'ice-skates', 'low-belt', 'hanging-sleeves', 'dupatta-drape', 'swim-goggles', 'swim-cap', 'whistle', 'holly-bun', 'fringe-vest', 'pompoms', 'specs', 'hair-bun', 'flares', 'flower-band', 'crier-trim', 'raglan', 'ao-dai', 'pleats', 'tassel', 'hedgehog-hood', 'candle-wax', 'snake-hair', 'anubis-hood', 'bull-hood', 'cone-bands', 'plain-hood', 'aubergine-shine', 'heart-dress', 'tin-suit', 'whiskers', 'alice-band', 'gingham', 'bunches', 'pointed-hem', 'kurta-tail', 'grin', 'long-nose', 'dj-kit', 'headset', 'ninja-mask', 'clown-nose', 'red-nose', 'goggles', 'fangs', 'bee-veil', 'corinthian', 'flying-helmet', 'ruff', 'guitar', 'veil', 'mask', 'dive-mask', 'snorkel', 'cape', 'high-collar', 'wings', 'bagpipes', 'scutum', 'bat', 'boxing-gloves', 'crozier', 'musket', 'rifle', 'cutlass', 'duster', 'fish', 'halberd', 'sweep-brush', 'club', 'honeycomb', 'hoplon', 'spear', 'cloak', 'axe', 'cane', 'longbow', 'pickaxe', 'palette', 'magnifier', 'whip', 'seedlings', 'dragon-pole', 'tray', 'broom', 'racket', 'crop', 'baton', 'golf-club', 'cat-tail', 'lollipop', 'pom-poms', 'muleta', 'liberty-torch', 'scythe', 'basket', 'baseball-bat', 'mitt', 'heart-arrow', 'thunderbolt', 'trident', 'heart-sceptre', 'teacup', 'oil-can', 'pocket-watch', 'dagger', 'oil-lamp', 'hourglass', 'union-shield', 'skull', 'roller', 'foil', 'cue', 'big-bouquet', 'flower-stall', 'ringing-bell', 'crier-scroll', 'welsh-flag', 'india-flag', 'small-bull', 'pool-water', 'bicycle', 'rack-box', 'parking-ticket', 'parking-meter', 'dandiya-sticks', 'big-cone', 'ice-cream-cart', 'life-ring', 'morris-bells', 'cleaver', 'sausages', 'smithing', 'watering-can', 'barbell', 'rugby-ball', 'mop', 'electric-guitar', 'violin', 'crook', 'swag-bag', 'suitcase', 'oar', 'hockey-stick', 'basketball', 'music-note', 'ski-poles', 'walking-pole', 'star-wand', 'wand', 'sword-back', 'clown-shoes', 'fairy-wings', 'butterfly-wings', 'dirndl', 'plaits', 'fur-shoulders', 'air-scarf', 'papal-cross', 'shuka', 'maasai-beads', 'staff', 'cross-staff', 'small-jet', 'kenya-flag', 'big-pretzel', 'wings-badge', 'sail-ship', 'weld-pipe', 'popemobile', 'prayer-shawl', 'grey-beard', 'torah-open', 'glitter', 'stage-lights', 'qipao-cut', 'hide-dress', 'hide-shirt', 'two-braids', 'swaddle', 'gold-sprays', 'folk-stitch', 'earpiece', 'guard-badge', 'velvet-rope', 'barong-front', 'philippine-flag', 'ribbon-ends', 'mic-stand', 'xhosa-knee', 'ankara', 'agbada-stitch', 'catrin-suit', 'catrina-dress', 'skull-face', 'band-front', 'galabeya-yoke', 'galabeya-stripes', 'xhosa-men', 'xhosa-bands', 'marigolds', 'bass-drum', 'drumsticks', 'nigeria-flag', 'egypt-flag', 'south-africa-flag', 'folk-waistcoat'];

/** The columns of `row` holding any of `letters`: [first, last], or null. */
function span(row, letters) {
  let first = -1, last = -1;
  [...row].forEach((ch, i) => { if (letters.includes(ch)) { if (first < 0) first = i; last = i; } });
  return first < 0 ? null : [first, last];
}

/** The runs of `row` holding any of `letters`, left to right: [[first, last], ...]. */
function runs(row, letters) {
  const found = [];
  [...row].forEach((ch, j) => {
    if (!letters.includes(ch)) return;
    if (found.length && found.at(-1)[1] === j - 1) found.at(-1)[1] = j;
    else found.push([j, j]);
  });
  return found;
}

/** The numbers from `a` up to, but not including, `b`. */
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k);

/**
 * Where a person's head, face, top, arms, hands, bare legs and shoes are, from their rows
 * (arrays of letters, `pad` columns and rows of room added round them).
 */
function bodyOf(rows) {
  const width = rows[0].length, mid = (width - 1) / 2;
  const top = rows.findIndex((r) => r.some((ch) => ch !== '.'));
  const torso = range(0, rows.length).filter((i) => rows[i].includes('C'));
  const firstTop = torso[0], lastTop = torso.at(-1);
  const shoes = rows.findIndex((r) => r.includes('U'));
  const end = shoes < 0 ? rows.findLastIndex((r) => r.some((ch) => ch !== '.')) : shoes;
  const lastT = rows.findLastIndex((r) => r.includes('T'));
  const clothed = Math.max(lastTop, lastT);   // bare legs are under the last row of clothes
  const arms = [], legs = [];
  for (const i of range(firstTop, end)) rows[i].forEach((ch, j) => { if (ch === 'S') (i <= clothed ? arms : legs).push([i, j]); });
  const hands = arms.filter(([i, j]) => !arms.some(([i2, j2]) => i2 > i && (j2 < mid) === (j < mid)));
  // the face: skin, eyes and mouth (or an outline's head) above the top
  const head = range(top, firstTop), faceLetters = head.some((i) => rows[i].includes('S')) ? 'SkR' : 'F';
  // an outline has eyes only beside a real person, or as anybody at all (EYED, FACED)
  const eyes = faceLetters === 'F' ? head.find((i) => /Fk+F/.test(rows[i].join(''))) : undefined, plain = eyes !== undefined;
  const eyeRow = faceLetters === 'F' ? eyes ?? head[Math.floor(head.length / 2)] : head.find((i) => rows[i].includes('k') && rows[i].includes('S'));
  const [faceL, faceR] = span(rows[eyeRow], faceLetters);
  const mouthRow = head.find((i) => rows[i].includes('R')) ?? Math.min(eyeRow + 2, firstTop - 1);
  // the waist: as wide as the top of the legs or skirt under it, without the sleeves either side
  const waist = span(rows[lastTop + 1] ?? [], 'T') ?? span(rows[firstTop], 'C');
  return { rows, width, mid, top, torso, firstTop, lastTop, shoes, end, lower: range(lastTop + 1, end), arms, hands, legs, head, faceLetters, plain, eyeRow, faceL, faceR, mouthRow, waist };
}

/** True for hair under the eyes with skin both sides of it, in its row: a moustache, which stays a person's own. */
function moustache(b, i, j) {
  const skin = span(b.rows[i], 'S');
  return b.rows[i][j] === 'H' && i > b.eyeRow && skin !== null && j > skin[0] && j < skin[1];
}

/** Sets row `i`, column `j` of `b` to `ch`, if it is in the rows and `only` (letters it may cover) allows. */
function put(b, i, j, ch, only = null) {
  const now = b.rows[i]?.[j];
  if (now === undefined || (only !== null && !only.includes(now))) return;
  b.rows[i][j] = ch;
}

/** Draws `lines` (rows of letters, '.' see-through) with their top left at row `i`, column `j`, over the letters `only` allows. */
function stamp(b, i, j, lines, only = null) {
  lines.forEach((line, r) => [...line].forEach((ch, c) => { if (ch !== '.') put(b, i + r, j + c, ch, only); }));
}

/** Fringe along `cells` ([row, column]) of a hide garment: every other one a shadow. */
function fringed(b, cells) {
  for (const [i, j] of cells) if ((i + j) % 2) put(b, i, j, 'Z', 'C');
}

/** Something big standing in front of the legs, `high` before a grown-up and `low` before a child; a baby is too small for it. */
function before(b, high, low) {
  const lines = b.lower.length >= 6 ? high : b.lower.length >= 3 ? low : null;
  if (lines) stamp(b, b.end - lines.length + 1, Math.floor((b.width - lines[0].length) / 2), lines);
}

/**
 * A helmet or a hood all round the head, the face showing through it: `shell` its letter, `rim`
 * its outline's, `glass` what is round the face in it (or the shell), `window` the face or
 * just the eyes. Hair under it is hidden.
 */
function enclose(b, { shell, rim = null, glass = null, window = 'face', hair = false }) {
  const { rows, top, firstTop, faceL, faceR, eyeRow, mouthRow, faceLetters, plain } = b;
  const edge = rim ? 1 : 0, r0 = top - 1 - edge, r1 = firstTop - 1, c0 = faceL - 1 - edge, c1 = faceR + 1 + edge;
  const w0 = window === 'eyes' ? eyeRow : eyeRow - 1, w1 = { eyes: eyeRow, face: mouthRow, chin: mouthRow + 1 }[window];
  // what shows through: skin, eyes and mouth, and a moustache under the eyes
  // (an outline with eyes shows its plain head so too)
  const shows = (i, j) => i >= w0 && i <= w1 && j >= faceL && j <= faceR && (faceLetters !== 'F' ? 'SkR'.includes(rows[i][j]) || moustache(b, i, j) : plain && 'FkR'.includes(rows[i][j]));
  const inside = (i, j) => {
    if (i < r0 || i > r1 || j < c0 || j > c1) return false;
    const fromSide = Math.min(j - c0, c1 - j), fromTop = i - r0;
    return !(fromTop === 0 && fromSide < 2) && !(fromTop === 1 && fromSide < 1);
  };
  if (!hair) for (const i of range(0, rows.length)) for (const j of range(0, b.width)) if (rows[i][j] === 'H' && !shows(i, j)) rows[i][j] = i >= firstTop ? 'C' : '.';
  for (const i of range(r0, r1 + 1)) {
    for (const j of range(c0, c1 + 1)) {
      if (!inside(i, j) || shows(i, j) || (hair && rows[i][j] === 'H')) continue;
      const face = i >= w0 && i <= w1 && j >= faceL && j <= faceR;
      const outer = rim && (!inside(i - 1, j) || !inside(i, j - 1) || !inside(i, j + 1));
      // an outline with no eyes has no face to show: what it wears shows a dark opening where its face would be, unless it has glass
      rows[i][j] = outer ? rim : face ? (glass ?? (faceLetters === 'F' ? 'k' : shell)) : shell;
    }
  }
}

/** A long garment from the waist down: `spread` columns wider each side at the hem, down to the shoes or (`floor`) over them, or to the knee. */
function skirt(b, { spread = 0, floor = false, knee = false, shorts = false, leg = 'S' } = {}) {
  const { rows, lower, lastTop, legs, shoes, mid } = b, outline = b.faceLetters === 'F';
  if (outline && (knee || shorts)) return;   // an outline has no skin to show: its legs stay as they are
  const [l, r] = span(rows[lastTop], 'C');
  const firstLeg = legs.length ? legs[0][0] : Infinity;
  // bare legs, or the legs of trousers, shown under a knee-length one: two wide, or as wide as they are
  const legRuns = (legs.length ? runs(rows[firstLeg], 'S') : runs(rows[lower.at(-1)] ?? [], 'T').map(([a, z]) => (z - a >= 2 ? (a < mid ? [a + 1, z] : [a, z - 1]) : [a, z])));
  for (const i of lower) for (const j of range(0, b.width)) if (rows[i][j] === 'T' || (rows[i][j] === 'S' && i >= firstLeg) || (outline && rows[i][j] === 'k')) rows[i][j] = '.';
  const hemRows = floor && shoes >= 0 ? [...lower, shoes] : lower, long = knee || shorts ? Math.ceil(lower.length / 2) : hemRows.length;
  hemRows.forEach((i, k) => {
    if (k >= long) { for (const [a, z] of legRuns) for (const j of range(a, z + 1)) put(b, i, j, leg, '.'); return; }
    if (shorts) {
      // shorts: the hips, then a leg each, a column wider than the leg under it
      const wide = legRuns.map(([a, z]) => [a < mid ? a - 1 : a, a < mid ? z : z + 1]);
      for (const [a, z] of k === 0 ? [[wide[0][0], wide.at(-1)[1]]] : wide) for (const j of range(a, z + 1)) put(b, i, j, 'T', '.');
      return;
    }
    const out = Math.round((spread * (k + 1)) / long);
    for (const j of range(l - out, r + out + 1)) put(b, i, j, 'C', '.U');
  });
  // an outline's garment is outlined too, as the rest of it is
  if (outline) {
    const edge = hemRows.flatMap((i) => range(0, b.width).filter((j) => rows[i][j] === '.' && [rows[i][j - 1], rows[i][j + 1], rows[i - 1]?.[j]].includes('C')).map((j) => [i, j]));
    for (const [i, j] of edge) rows[i][j] = 'k';
  }
}

/** What each part does to a person (`b`, from bodyOf) wearing outfit `o`. */
const PART = {
  // two legs of trousers to the shoes, over bare legs or a skirt
  trousers(b) {
    const { rows, legs, lower, mid } = b;
    if (!legs.length) return;
    const firstLeg = legs[0][0];
    const spans = runs(rows[firstLeg], 'S').map(([l, r]) => (r - l >= 2 ? [l, r] : l < mid ? [l - 1, r] : [l, r + 1]));
    for (const i of lower) for (const j of range(0, b.width)) if (rows[i][j] === 'T' || (rows[i][j] === 'S' && i >= firstLeg)) rows[i][j] = '.';
    const hips = Math.min(2, lower.length - 1);
    lower.forEach((i, k) => {
      for (const [l, r] of k < hips ? [[spans[0][0], spans.at(-1)[1]]] : spans) for (const j of range(l, r + 1)) put(b, i, j, 'T', '.');
    });
  },
  robe: (b) => skirt(b, { spread: 1 }),
  gown: (b) => skirt(b, { spread: 3, floor: true }),
  knee: (b) => skirt(b, { spread: 1, knee: true }),
  sleeves(b) { for (const [i, j] of b.arms) if (!b.hands.some(([hi, hj]) => hi === i && hj === j)) put(b, i, j, 'C'); },
  shorts: (b) => skirt(b, { shorts: true }),
  breeches: (b) => skirt(b, { shorts: true, leg: 'w' }),
  gloves(b, o) { for (const [i, j] of b.hands) put(b, i, j, o.gloves ?? 'A'); },
  // a goalkeeper's: the hand, the cuff above it and a thumb out to the side
  'big-gloves'(b, o) { for (const [i, j] of b.hands) { const out = j < b.mid ? -1 : 1; put(b, i, j, o.gloves); put(b, i - 1, j, o.gloves); put(b, i, j + out, o.gloves, '.'); put(b, i - 1, j + out, o.gloves, '.'); } },
  lapels(b) { const mid = Math.round(b.mid), [, i1] = b.torso; put(b, i1, mid - 1, 'w', 'C'); put(b, i1, mid + 1, 'w', 'C'); },
  coat(b) { for (const i of b.rows.map((r, i) => (r.includes('T') ? i : -1)).filter((i) => i >= 0).slice(0, 3)) b.rows[i] = b.rows[i].map((ch) => (ch === 'T' ? 'C' : ch)); },
  // a band across the middle of the top: low on a grown-up, on the last row of a child's short top
  stripe(b) { const { torso } = b; for (const i of torso.slice(Math.min(3, torso.length - 1), Math.min(3, torso.length - 1) + 2)) b.rows[i] = b.rows[i].map((ch) => (ch === 'C' ? 'A' : ch)); },
  stripes(b) { for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ((j - Math.round(b.mid)) % 2 !== 0) put(b, i, j, 'A', 'C'); },
  hoops(b) { for (const i of [...b.torso, ...b.lower]) if ((i - b.firstTop) % 2 === 1) for (const j of range(0, b.width)) put(b, i, j, 'A', 'CT'); },
  camo(b) {
    const tile = ['AA..Z.', '.A.ZZ.', '..Z..A', 'Z...AA', 'ZZ.A..', '.Z.A..'];
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) { const ch = tile[i % 6][j % 6]; if (ch !== '.') put(b, i, j, ch, 'CT'); }
  },
  quilted(b) { for (const i of [...b.torso, ...b.lower]) if ((i - b.firstTop) % 2 === 1) for (const j of range(0, b.width)) put(b, i, j, 'Z', 'C'); },
  stars(b) { for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ((i * 5 + j * 3) % 11 === 0) put(b, i, j, 'A', 'C'); },
  dots(b) { for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ((i + j) % 2 === 0 && i % 2 === 1) put(b, i, j, 'Z', 'C'); },
  plates(b) { for (const i of [...b.torso, ...b.lower]) if ((i - b.firstTop) % 3 === 2) for (const j of range(0, b.width)) put(b, i, j, 'A', 'CT'); },
  collar(b) { const { firstTop: i, mid } = b; for (const j of [mid - 1, mid, mid + 1]) put(b, i, Math.round(j), 'A'); },
  tie(b) { const { firstTop: i, torso } = b, mid = Math.round(b.mid); put(b, i, mid - 1, 'w'); put(b, i, mid + 1, 'w'); for (const t of torso.slice(0, 4)) put(b, t, mid, 'A'); },
  apron(b) { bib(b, 'apron'); },
  straps(b) { bib(b, 'straps'); },
  buttons(b, o) { const mid = Math.round(b.mid), gold = o.Z ? 'Z' : 'A'; for (const k of [1, 3, 5]) if (k < b.torso.length - 1) { put(b, b.torso[k], mid - 1, gold, 'C'); put(b, b.torso[k], mid + 1, gold, 'C'); } },
  belt(b) { for (const j of range(0, b.width)) put(b, b.lastTop, j, 'A', 'C'); },
  sash(b) { const [l] = span(b.rows[b.firstTop], 'C'); b.torso.forEach((i, k) => { put(b, i, l + k + 1, 'A', 'C'); put(b, i, l + k + 2, 'A', 'C'); }); },
  panel(b) { const mid = Math.round(b.mid), i = b.torso[2] ?? b.lastTop; put(b, i, mid - 1, 'A', 'C'); put(b, i, mid, 'Z', 'C'); put(b, i, mid + 1, 'e', 'C'); },
  patch(b) { const mid = Math.round(b.mid); for (const i of b.torso.slice(1, 3)) for (const j of [mid + 1, mid + 2]) put(b, i, j, 'w', 'C'); },
  bag(b) { const [, r] = span(b.rows[b.lastTop], 'C'); for (const i of [b.lastTop - 1, b.lastTop, b.lastTop + 1]) for (const j of [r - 1, r, r + 1]) put(b, i, j, 'Z', 'CTS.'); },
  cross(b) { const mid = Math.round(b.mid), [i0, i1, i2] = b.torso; put(b, i0, mid, 'Z', 'C'); for (const j of [mid - 1, mid, mid + 1]) put(b, i1, j, 'Z', 'C'); put(b, i2, mid, 'Z', 'C'); },
  pendant(b) { const mid = Math.round(b.mid), [, , i2, i3, i4, i5] = b.torso; for (const i of [i2, i3, i4, i5]) put(b, i, mid, 'Z', 'C'); put(b, i3, mid - 1, 'Z', 'C'); put(b, i3, mid + 1, 'Z', 'C'); },
  shirt(b) { const mid = Math.round(b.mid), [i0, i1] = b.torso; put(b, i0, mid, 'A', 'C'); put(b, i1, mid, 'A', 'C'); },
  stethoscope(b) {
    const mid = Math.round(b.mid), [i0, i1, i2, i3] = b.torso;
    for (const i of [i0, i1, i2]) put(b, i, mid - 2, 'k', 'C');
    put(b, i0, mid + 2, 'k', 'C'); put(b, i1, mid + 2, 'k', 'C');
    put(b, i3, mid - 2, 'e', 'C'); put(b, i3, mid - 1, 'e', 'C');
  },
  scarf(b) {
    const mid = Math.round(b.mid), [i0, i1, i2] = b.torso;
    for (const j of range(0, b.width)) put(b, i0, j, 'A', 'CZ');
    put(b, i1, mid - 2, 'A'); put(b, i2, mid - 2, 'A');
  },
  emblem(b) { const mid = Math.round(b.mid), [, i1, i2, i3] = b.torso; put(b, i1, mid, 'Z', 'C'); for (const j of [mid - 1, mid, mid + 1]) put(b, i2, j, 'Z', 'C'); put(b, i3, mid, 'Z', 'C'); },
  bands(b) { const mid = Math.round(b.mid), [i0, i1, i2] = b.torso; for (const j of [mid - 1, mid, mid + 1]) put(b, i0, j, 'A'); put(b, i1, mid, 'A'); put(b, i2, mid, 'A'); },
  'dog-collar'(b) { put(b, b.firstTop - 1, Math.round(b.mid), 'A', 'S'); put(b, b.firstTop, Math.round(b.mid), 'A'); },
  cravat(b) { const mid = Math.round(b.mid), [i0, i1] = b.torso; for (const j of [mid - 1, mid, mid + 1]) put(b, i0, j, 'A'); put(b, i1, mid, 'A'); },
  ermine(b) {
    const mid = Math.round(b.mid);
    for (const j of range(0, b.width)) put(b, b.firstTop, j, 'A', 'C');
    [...b.torso, ...b.lower].forEach((i, k) => put(b, i, mid, k % 3 === 1 ? 'k' : 'A', 'C'));
    const hem = b.lower.at(-1);
    if (hem !== undefined) for (const j of range(0, b.width)) put(b, hem, j, j % 3 === 1 ? 'k' : 'A', 'C');
  },
  pads(b) { for (const i of b.torso.slice(0, 2)) { const [l, r] = span(b.rows[i], 'C'); put(b, i, l - 1, 'C', '.'); put(b, i, r + 1, 'C', '.'); } },
  'space-helmet': (b) => enclose(b, { shell: 'w', rim: 'e', glass: 'B' }),
  helm(b) {
    enclose(b, { shell: 'C', rim: 'A', window: 'face' });
    for (const i of [b.eyeRow - 1, b.eyeRow, b.eyeRow + 1]) put(b, i, Math.round(b.mid), 'A');
  },
  hood: (b) => enclose(b, { shell: 'C', window: 'chin' }),
  // a hood whose fur lining rings the face: the hood's own pixels next to the face
  'fur-hood'(b) {
    const { rows } = b, face = (i, j) => 'SkR'.includes(rows[i]?.[j] ?? '.') && i < b.firstTop;
    enclose(b, { shell: 'C', window: 'chin' });
    const fur = [];
    for (const i of range(b.top - 1, b.firstTop)) for (const j of range(0, b.width)) {
      if (rows[i][j] === 'C' && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].some(([di, dj]) => face(i + di, j + dj))) fur.push([i, j]);
    }
    for (const [i, j] of fur) rows[i][j] = 'c';
  },
  hazmat: (b) => enclose(b, { shell: 'C', rim: 'k', glass: 'e', window: 'face' }),
  'crash-helmet'(b) {
    enclose(b, { shell: 'A', rim: 'k', glass: 'k', window: 'eyes' });
    for (const i of range(b.top - 1, b.eyeRow - 1)) put(b, i, Math.round(b.mid), 'C', 'A');
  },
  'football-helmet'(b) {
    const mid = Math.round(b.mid);
    enclose(b, { shell: 'C', rim: 'k', window: 'face' });
    // a stripe over the top, and a guard of bars over the mouth
    for (const i of range(b.top - 1, b.eyeRow - 1)) put(b, i, mid, 'w', 'C');
    for (const j of range(b.faceL, b.faceR + 1)) put(b, b.mouthRow, j, 'A');
    put(b, b.mouthRow - 1, mid, 'A');
  },
  veil(b) {
    if (b.faceLetters === 'F') return;   // round an outline's pale head, it is only a fringe of black and white
    for (const i of range(b.top, b.firstTop + 4)) {
      const [l, r] = span(b.rows[i], 'SkRHCFwXx');   // X and x: what somebody has on their head already (site/js/looks.js)
      put(b, i, l - 1, 'w', '.'); put(b, i, r + 1, 'w', '.');
    }
  },
  wig(b) {
    const { rows, top, firstTop, eyeRow, mouthRow, faceL, faceR } = b;
    for (const i of range(top, firstTop + 1)) for (const j of range(0, b.width)) {
      if (rows[i][j] === 'H' && !moustache(b, i, j)) rows[i][j] = 'w';
      if (i < eyeRow && (rows[i][j] === 'S' || rows[i][j] === 'F')) rows[i][j] = 'w';
    }
    for (const i of range(eyeRow - 1, mouthRow + 2)) for (const j of [faceL - 1, faceR + 1]) put(b, i, j, (i - eyeRow) % 2 === 0 ? 'e' : 'w', '.HS');
  },
  // a barrister's wig: white over the top of the head, with a grey roll at each side
  'short-wig'(b) {
    const { rows, top, eyeRow, faceL, faceR } = b;
    for (const i of range(top, eyeRow)) for (const j of range(0, b.width)) if ('HSF'.includes(rows[i][j]) && !moustache(b, i, j)) rows[i][j] = 'w';
    for (const i of [eyeRow - 1, eyeRow]) for (const j of [faceL - 1, faceR + 1]) put(b, i, j, i === eyeRow ? 'e' : 'w', '.H');
  },
  mask(b) { const { rows, eyeRow, faceL, faceR } = b; for (const j of range(faceL, faceR + 1)) rows[eyeRow][j] = rows[eyeRow][j] === 'k' ? 'w' : 'k'; },
  // a waistcoat over the body, open down the middle at the neck: the sleeves stay the top's own
  vest(b) {
    const mid = Math.round(b.mid), [l, r] = span(b.rows[b.lastTop], 'C');
    b.torso.forEach((i, k) => { for (const j of range(l, r + 1)) if (Math.abs(j - mid) > (k < 3 ? 1 : 0)) put(b, i, j, 'Z', 'C'); });
  },
  // a sailor's collar: a white-edged V from the shoulders, and the knot of a scarf where it meets
  'sailor-collar'(b) {
    const mid = Math.round(b.mid), [i0, i1, i2, i3] = b.torso;
    // the neck shows in the V: an outline's in the colour of its head, as it has no skin
    for (const j of range(0, b.width)) put(b, i0, j, Math.abs(j - mid) <= 1 ? (b.faceLetters === 'F' ? 'F' : 'S') : 'A', 'C');
    put(b, i1, mid - 1, 'A', 'C'); put(b, i1, mid + 1, 'A', 'C'); put(b, i1, mid, 'Z', 'C');
    put(b, i2, mid, 'Z', 'C'); put(b, i3, mid - 1, 'Z', 'C'); put(b, i3, mid + 1, 'Z', 'C');
  },
  // a white shirt front and a bow tie at the collar, its two wings either side of the knot
  'bow-tie'(b) {
    const mid = Math.round(b.mid), [i0, i1, i2, i3] = b.torso;
    for (const i of [i1, i2, i3]) put(b, i, mid, 'w', 'C');
    for (const j of [mid - 2, mid - 1, mid + 1, mid + 2]) put(b, i0, j, 'A', 'C');
    put(b, i0, mid, 'R', 'C'); put(b, i1, mid - 2, 'A', 'C'); put(b, i1, mid + 2, 'A', 'C');
  },
  // a chain of office: a collar of links over the shoulders, down each side, and an enamelled badge hung in the middle
  chain(b) {
    const { torso } = b, mid = Math.round(b.mid), [l] = span(b.rows[torso[1] ?? torso[0]], 'C'), out = mid - l - 1, [a, z] = span(b.rows[torso[0]], 'C');
    for (const j of range(a, z + 1)) if (Math.abs(j - mid) > 1) put(b, torso[0], j, j % 2 ? 'Z' : 'N', 'C');
    const sides = [out, out - 1, out - 2].slice(0, Math.max(1, torso.length - 4)).filter((o) => o > 0).map((o, k) => [torso[k + 1], o]);
    for (const [i, o] of sides) { put(b, i, mid - o, 'Z', 'Cw'); put(b, i, mid + o, 'Z', 'Cw'); }
    const at = torso[sides.length + 1];
    for (const i of [at, at + 1, at + 2]) for (const j of [mid - 1, mid, mid + 1]) put(b, i, j, 'Z');
    put(b, at + 1, mid, 'r');
  },
  // a border along the hem of a long garment
  hem(b) { const i = b.lower.at(-1); if (i !== undefined) for (const j of range(0, b.width)) put(b, i, j, 'A', 'C'); },
  // a sari's pallu: from the waist on one side up across the chest to the other shoulder, over a blouse, its edge bordered
  pallu(b) {
    const { torso } = b, [l, r] = span(b.rows[b.lastTop], 'C'), n = torso.length;
    for (const i of torso) for (const j of range(0, b.width)) put(b, i, j, 'Z', 'C');
    torso.forEach((i, k) => {
      const c = Math.round(r - ((r - l) * k) / Math.max(1, n - 1));
      for (const j of [c - 1, c, c + 1]) put(b, i, j, 'C', 'Z');
      put(b, i, c - 2, 'A', 'Z');
    });
    // over the shoulder and down the arm on that side
    const shoulder = b.arms.filter(([, j]) => j > b.mid);
    for (const [i, j] of shoulder) if (!b.hands.some(([hi, hj]) => hi === i && hj === j)) put(b, i, j, 'C');
  },
  // a kimono's sleeves: down over the arms, and hanging wide under them
  'wide-sleeves'(b) {
    for (const [i, j] of b.arms) if (!b.hands.some(([hi, hj]) => hi === i && hj === j)) put(b, i, j, 'C');
    for (const [i, j] of b.hands) { const out = j < b.mid ? -1 : 1; put(b, i - 1, j + out, 'C', '.'); put(b, i, j + out, 'C', '.'); }
  },
  // a kimono's collar: white lines from each shoulder, crossed left over right at the chest
  'kimono-collar'(b) {
    const mid = Math.round(b.mid), [i0, i1, i2, i3] = b.torso;
    put(b, i0, mid - 2, 'Z', 'C'); put(b, i0, mid + 2, 'Z', 'C');
    put(b, i1, mid - 1, 'Z', 'C'); put(b, i1, mid + 1, 'Z', 'C');
    put(b, i2, mid, 'Z', 'C'); put(b, i3, mid - 1, 'Z', 'C');
    for (const j of [mid - 1, mid, mid + 1]) put(b, i0, j, b.faceLetters === 'F' ? 'F' : 'S', 'C');
    put(b, i1, mid, b.faceLetters === 'F' ? 'F' : 'S', 'C');
  },
  // a wide sash round the waist, two rows deep
  obi(b) { const [l, r] = b.waist; for (const i of b.torso.slice(b.torso.length >= 5 ? -2 : -1)) for (const j of range(l, r + 1)) put(b, i, j, 'A', 'C'); },
  // a headscarf round the face, over the hair and the neck, and down onto the shoulders
  hijab(b) {
    enclose(b, { shell: 'A', window: 'face' });
    const mid = Math.round(b.mid);
    for (const i of range(b.mouthRow + 1, b.firstTop)) for (const j of range(0, b.width)) put(b, i, j, 'A', 'SH');
    const [l, r] = span(b.rows[b.firstTop], 'C');
    for (const j of range(l, r + 1)) put(b, b.firstTop, j, 'A', 'C');
    put(b, b.firstTop + 1, mid, 'A', 'C');
  },
  // a Gulf headscarf: a checked cloth over the head and down beside the face to the shoulders, held by a black cord
  ghutra(b) {
    enclose(b, { shell: 'A', window: 'chin' });
    const { rows, top, firstTop, faceL, faceR } = b;
    for (const i of range(top - 1, firstTop + 2)) for (const j of range(0, b.width)) if (rows[i][j] === 'A' && (i + j) % 2 === 0) rows[i][j] = 'Z';
    for (const i of range(b.eyeRow, firstTop + 2)) { put(b, i, faceL - 1, (i + faceL) % 2 ? 'A' : 'Z', '.SHC'); put(b, i, faceR + 1, (i + faceR) % 2 ? 'A' : 'Z', '.SHC'); }
    const [l, r] = span(rows[top], 'AZ') ?? [faceL, faceR];
    for (const j of range(l, r + 1)) put(b, top, j, 'k');
  },
  // white fur down the front of a coat, along its hem and round the cuffs
  'fur-trim'(b) {
    // the coat ends where the legs part: any of it below that is trousers again
    const mid = Math.round(b.mid), coat = b.rows.map((r, i) => (r.includes('C') ? i : -1)).filter((i) => i >= b.firstTop);
    const hem = coat.findLast((i) => runs(b.rows[i], 'C').length === 1 || i <= b.lastTop) ?? b.lastTop;
    for (const i of coat.filter((i) => i > hem)) for (const j of range(0, b.width)) put(b, i, j, 'T', 'C');
    for (const i of coat.filter((i) => i <= hem)) put(b, i, mid, 'A', 'C');
    for (const j of range(0, b.width)) put(b, hem, j, 'A', 'C');
    for (const [i, j] of b.hands) put(b, i - 1, j, 'A', 'C');
  },
  // a black belt round the waist with a gold buckle
  'santa-belt'(b) {
    const mid = Math.round(b.mid), i = b.lastTop, [l, r] = b.waist;
    for (const j of range(l, r + 1)) put(b, i, j, 'Z', 'CA');
    for (const j of [mid - 1, mid, mid + 1]) put(b, i, j, 'y');
  },
  // a long white beard: over the cheeks, the mouth and the chin, and down onto the chest
  beard(b) {
    if (b.faceLetters === 'F') return;
    const { rows, eyeRow, faceL, faceR, firstTop } = b, mid = Math.round(b.mid);
    for (const i of range(eyeRow + 1, firstTop)) for (const j of range(0, b.width)) {
      const face = 'SR'.includes(rows[i][j]) || (rows[i][j] === 'H' && j >= faceL && j <= faceR) || (rows[i][j] === '.' && i > eyeRow + 1 && j > faceL && j < faceR);
      if (i === eyeRow + 1 ? (j === faceL || j === faceR) && face : face) put(b, i, j, 'w');
    }
    for (const [k, i] of b.torso.slice(0, 2).entries()) for (const j of range(mid - 2 + k, mid + 3 - k)) put(b, i, j, 'w');
  },
  // a robe over one shoulder only: a sleeve down the left arm, the right arm bare
  'one-sleeve'(b) { for (const [i, j] of b.arms) if (j > b.mid && !b.hands.some(([hi, hj]) => hi === i && hj === j)) put(b, i, j, 'C'); },
  // a robe's fold, from the shoulder it covers across the chest to the other side
  drape(b) {
    const { torso } = b, [l, r] = span(b.rows[b.lastTop], 'C'), n = torso.length;
    torso.forEach((i, k) => put(b, i, Math.round(r - ((r - l) * k) / Math.max(1, n - 1)), 'A', 'C'));
    // the bare shoulder: skin where the robe leaves it
    put(b, torso[0], l, b.faceLetters === 'F' ? 'C' : 'S', 'C'); put(b, torso[1], l, b.faceLetters === 'F' ? 'C' : 'S', 'C');
  },
  // a head shaved: the scalp is skin and the rest of the hair is gone
  shaved(b) {
    const { rows, eyeRow, faceL, faceR, top } = b;
    for (const i of range(0, rows.length)) for (const j of range(0, b.width)) {
      if (rows[i][j] !== 'H' || moustache(b, i, j)) continue;
      rows[i][j] = i >= top && i < eyeRow && j >= faceL && j <= faceR ? 'S' : i >= b.firstTop ? 'C' : '.';
    }
  },
  // a kilt: tartan to the knee, its checks in the second colour, white socks below it
  kilt(b) {
    skirt(b, { knee: true, leg: 'w' });
    const { rows, lower } = b;
    for (const [k, i] of lower.entries()) for (const j of range(0, b.width)) {
      if (rows[i][j] !== 'C' && !(b.faceLetters === 'F' && rows[i][j] === 'T')) continue;
      rows[i][j] = (j % 3 === 1) || (k % 3 === 1) ? 'Z' : 'T';
    }
  },
  // a sporran: a leather pouch hung at the front of a kilt, two white tassels under it
  sporran(b) {
    const mid = Math.round(b.mid), i = b.lastTop + 1;
    for (const j of [mid - 1, mid, mid + 1]) put(b, i, j, 'N');
    put(b, i + 1, mid, 'N'); put(b, i + 1, mid - 1, 'w'); put(b, i + 1, mid + 1, 'w');
  },
  // bagpipes under the left arm: a tartan bag, and three drones, a column apart, up over the shoulder with white tops
  bagpipes(b) {
    const { torso } = b, [, r] = span(b.rows[torso[2]], 'C'), t = torso[0];
    for (const [k, i] of [torso[1], torso[2], torso[3]].entries()) for (const j of [r - 2, r - 1, r]) put(b, i, j, (k + j) % 3 === 0 ? 'Z' : 'T');
    [[r - 2, t - 4], [r, t - 3], [r + 2, t - 2]].forEach(([j, from]) => {
      for (const i of range(from, torso[1])) put(b, i, j, i === from ? 'w' : 'N', '.CH');
    });
  },
  // a Roman soldier's armour: iron bands round the body, a dark line between each
  segmenta(b) { for (const [k, i] of b.torso.entries()) for (const j of range(0, b.width)) if (b.rows[i][j] === 'C' && Math.abs(j - b.mid) < span(b.rows[b.lastTop], 'C')[1] - b.mid + 0.5) put(b, i, j, k % 2 ? 'e' : 'A'); },
  // leather strips hanging from the waist over the top of the tunic
  pteruges(b) { const [l, r] = span(b.rows[b.lastTop + 1], 'C') ?? [0, -1]; for (const i of b.lower.slice(0, 2)) for (const j of range(l, r + 1)) if ((j - l) % 2 === 0) put(b, i, j, 'N', 'C'); },
  // a Roman helmet: iron over the head and down the cheeks, the face showing
  galea: (b) => enclose(b, { shell: 'A', window: 'chin' }),
  // a tall shield held on the left, red with a gold rim and a gold band across its middle
  scutum(b) {
    const { torso } = b, [, r] = span(b.rows[torso[2]], 'CSAe'), rows = range(torso[1], Math.min(b.end - 1, torso[1] + 10));
    rows.forEach((i, k) => {
      for (const d of [0, 1, 2, 3]) {
        const j = r - 1 + d, edge = k === 0 || k === rows.length - 1 || d === 0 || d === 3;
        put(b, i, j, edge ? 'Z' : k === Math.floor(rows.length / 2) && (d === 1 || d === 2) ? 'Z' : 'T');
      }
    });
  },
  // a samurai's shoulder guards: plates out past each shoulder, laced across
  sode(b) {
    const { torso } = b, [l, r] = span(b.rows[torso[1]], 'C');
    for (const [k, i] of torso.slice(0, 3).entries()) for (const j of [l - 1, l, r, r + 1]) put(b, i, j, k === 1 ? 'A' : 'C', '.CS');
  },
  // lacquered plates laced in rows: a gold line of lacing across every other row
  lames(b) { for (const [k, i] of b.torso.entries()) if (k % 2 === 1) for (const j of range(0, b.width)) put(b, i, j, 'A', 'C'); },
  // a samurai's skirt of plates over the trousers, to the knee, laced like the body
  kusazuri(b) {
    const { lower } = b, [l, r] = span(b.rows[b.lastTop], 'C');
    for (const [k, i] of lower.slice(0, Math.max(2, Math.ceil(lower.length / 2) - 1)).entries()) for (const j of range(l, r + 1)) if (j !== Math.round(b.mid) || k === 0) put(b, i, j, k % 2 ? 'A' : 'C', '.TS');
  },
  // a samurai's helmet: a bowl and a neck guard flaring beside the face
  kabuto(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows, firstTop, faceL, faceR } = b;
    for (const i of [firstTop - 2, firstTop - 1]) { put(b, i, faceL - 2, 'C', '.H'); put(b, i, faceR + 2, 'C', '.H'); }
    for (let i = b.top - 1; i < firstTop; i++) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && (i - b.top) % 2 === 1 && (j < faceL || j > faceR)) rows[i][j] = 'A';
  },
  // a V of club colours at the neck of a cricket jumper
  'cricket-v'(b) {
    const { torso, mid } = b, m = Math.round(mid);
    for (const [i, d] of [[torso[0], 2], [torso[1], 1], [torso[2], 0]]) { put(b, i, m - d, 'A', 'C'); put(b, i, m + d, 'A', 'C'); put(b, i, m - d - 1, 'Z', 'C'); put(b, i, m + d + 1, 'Z', 'C'); }
    for (const [i, d] of [[torso[0], 1], [torso[1], 0]]) for (const j of range(m - d, m + d + 1)) put(b, i, j, b.faceLetters === 'F' ? 'F' : 'S', 'C');
  },
  // a batter's pads: white over the shins, wider than the legs, with lines down them
  'cricket-pads'(b) {
    const { rows, shoes } = b; if (shoes < 0) return;
    const pads = range(shoes - 4, shoes);
    for (const i of pads) for (const [l, r] of runs(rows[i], 'TS')) for (const j of range(l - (l < b.mid ? 1 : 0), r + (r > b.mid ? 2 : 1))) put(b, i, j, (j - l) % 2 ? 'e' : 'w', '.TS');
  },
  // a cricket bat held in the right hand, its blade down to the ground
  bat(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    put(b, i - 1, j - 1, 'n', '.'); put(b, i, j - 1, 'n', '.');
    for (const k of range(i + 1, b.end + 1)) { put(b, k, j - 1, 'c', '.'); put(b, k, j - 2, 'c', '.'); }
  },
  // arms bare to the shoulder, as in a vest
  'bare-arms'(b) {
    if (b.faceLetters === 'F') return;
    const [l, r] = b.waist;
    for (const [k, i] of b.torso.entries()) if (k >= 1) for (const j of range(0, b.width)) if ((j < l - (k === 1 ? 1 : 0) || j > r + (k === 1 ? 1 : 0)) && b.rows[i][j] === 'C') b.rows[i][j] = 'S';
  },
  // boxing gloves: a big round glove on each hand, a white cuff at the wrist
  'boxing-gloves'(b) {
    for (const side of ['right', 'left']) {
      const [i, j] = handOf(b, side) ?? [];
      if (i === undefined) continue;
      const out = side === 'right' ? -1 : 1;
      for (const di of [-1, 0, 1]) for (const dj of [0, out, -out]) put(b, i + di, j + dj, di === -1 ? 'w' : 'Z', di === -1 ? 'SC' : '.SCTk');
      put(b, i + 2, j, 'Z', '.'); put(b, i + 2, j + out, 'Z', '.');
    }
  },
  // a white waistband on boxing shorts
  waistband(b) { const i = b.lastTop + 1; for (const j of range(0, b.width)) put(b, i, j, 'A', 'T'); },
  // tall boots to the knee
  boots(b) { const { rows, shoes } = b; if (shoes < 0) return; for (const i of range(shoes - 3, shoes)) for (const j of range(0, b.width)) if ('TS'.includes(rows[i][j]) && i > b.lastTop + 1) rows[i][j] = 'U'; },
  // white belts crossing on the chest
  'cross-belts'(b) {
    const { torso } = b, [l, r] = span(b.rows[torso[1]], 'C'), n = torso.length;
    torso.slice(0, n - 1).forEach((i, k) => { const d = Math.round(((r - l) * k) / Math.max(1, n - 2)); put(b, i, l + 1 + Math.min(d, r - l - 2), 'A', 'C'); put(b, i, r - 1 - Math.min(d, r - l - 2), 'A', 'C'); });
  },
  // gold epaulettes on the shoulders
  epaulettes(b) { const i = b.torso[0], [l, r] = span(b.rows[b.torso[1]], 'C'); for (const j of [l, l + 1]) put(b, i, j, 'Z'); for (const j of [r - 1, r]) put(b, i, j, 'Z'); put(b, i + 1, l - 1, 'Z', '.'); put(b, i + 1, r + 1, 'Z', '.'); },
  // a bishop's cope: gold down its front edges with a band of the second colour between them, and gold along its hem
  cope(b) {
    const { rows, torso, lower } = b, m = Math.round(b.mid);
    for (const i of [...torso.slice(1), ...lower]) { put(b, i, m - 1, 'A', 'C'); put(b, i, m + 1, 'A', 'C'); put(b, i, m, 'Z', 'C'); }
    const hem = lower.findLast((i) => rows[i].includes('C'));
    if (hem !== undefined) for (const j of range(0, b.width)) put(b, hem, j, 'A', 'C');
  },
  // a crozier: a tall gold staff in the left hand, its top curled like a shepherd's crook
  crozier(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const c = j + 1, top = Math.max(0, b.firstTop - 6);
    for (const k of range(top + 2, b.end + 1)) put(b, k, c, 'y', '.CSk');
    for (const [di, dj] of [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1]]) put(b, top + di, c + dj, 'y', '.');
  },
  // a judo jacket's lapels crossing at the chest, the neck showing above them
  'gi-collar'(b) {
    const { torso, mid } = b, m = Math.round(mid), skin = b.faceLetters === 'F' ? 'F' : 'S';
    for (const [k, i] of torso.slice(0, 4).entries()) { put(b, i, m - 1 - (k < 2 ? 1 - k : 0), 'e', 'C'); put(b, i, m + 1 + (k < 2 ? 1 - k : 0), 'e', 'C'); }
    put(b, torso[0], m, skin, 'C'); put(b, torso[1], m, skin, 'C');
  },
  // a black belt tied at the front, its two ends hanging
  'black-belt'(b) {
    const m = Math.round(b.mid), [l, r] = b.waist;
    for (const j of range(l, r + 1)) put(b, b.lastTop, j, 'k', 'C');
    put(b, b.lastTop + 1, m - 1, 'k'); put(b, b.lastTop + 2, m - 1, 'k'); put(b, b.lastTop + 1, m + 1, 'k'); put(b, b.lastTop + 2, m + 2, 'k', '.CT');
  },
  // bare feet: the shoes are the person's own skin
  barefoot(b) { if (b.faceLetters === 'F' || b.shoes < 0) return; for (const j of range(0, b.width)) if (b.rows[b.shoes][j] === 'U') b.rows[b.shoes][j] = 'S'; },
  // a musket held upright at the right side, its wooden stock at the hand and its barrel up past the shoulder
  musket(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1;
    for (const k of range(b.firstTop - 4, i + 3)) put(b, k, c, k < b.firstTop + 1 ? 'k' : 'n', '.');
    put(b, b.firstTop - 5, c, 'e', '.');
  },
  // an open coat: a white waistcoat down the front between its two sides
  'open-coat'(b) {
    const m = Math.round(b.mid);
    for (const i of b.torso.slice(1)) for (const j of [m - 1, m, m + 1]) put(b, i, j, 'w', 'C');
  },
  // a checked shirt: lines of the second colour across and down, darker where they cross
  checks(b) { for (const i of b.torso) for (const j of range(0, b.width)) if (b.rows[i][j] === 'C' && (i % 2 === 0 || j % 2 === 0)) b.rows[i][j] = i % 2 === 0 && j % 2 === 0 ? 'k' : 'Z'; },
  // wellingtons: rubber boots to below the knee
  wellies(b) { const { rows, shoes } = b; if (shoes < 0) return; for (const i of range(shoes - 2, shoes)) for (const j of range(0, b.width)) if ('TS'.includes(rows[i][j]) && i > b.lastTop + 1) rows[i][j] = 'U'; },
  // puttees: cloth wound round the shins, in rings
  puttees(b) { const { rows, shoes } = b; if (shoes < 0) return; for (const [k, i] of range(shoes - 3, shoes).entries()) for (const j of range(0, b.width)) if ('TS'.includes(rows[i][j]) && i > b.lastTop + 1) rows[i][j] = k % 2 ? 'A' : 'Z'; },
  // a rifle slung over the right shoulder, its barrel up past the head
  rifle(b) {
    const { firstTop } = b, [l] = span(b.rows[b.torso[1]], 'C');
    for (const [k, i] of range(firstTop - 4, firstTop + 6).entries()) put(b, i, l - 1 + (k > 5 ? 1 : 0), k < 5 ? 'k' : 'n', '.CS');
  },
  // a stripe down the outside of each trouser leg
  'leg-stripe'(b) {
    for (const i of b.lower) { const rs = runs(b.rows[i], 'T'); if (!rs.length) continue; put(b, i, rs[0][0], 'A', 'T'); put(b, i, rs.at(-1)[1], 'A', 'T'); }
  },
  // a sword belt worn with one strap: a belt at the waist and a strap across the chest from the right shoulder
  'sam-browne'(b) {
    const { torso } = b, [l, r] = span(b.rows[torso[1]], 'C'), [wl, wr] = b.waist, n = torso.length;
    for (const j of range(wl, wr + 1)) put(b, b.lastTop, j, 'Z', 'C');
    torso.slice(0, n - 1).forEach((i, k) => { const d = Math.round(((r - l) * k) / Math.max(1, n - 2)); put(b, i, l + 1 + Math.min(d, r - l - 2), 'Z', 'C'); });
  },
  // a ranger's gold badge on the left of the chest, and a patch on the right sleeve
  badge(b) {
    const m = Math.round(b.mid), [i1, i2] = [b.torso[1], b.torso[2] ?? b.torso[1]], [l] = span(b.rows[i2], 'C');
    put(b, i1, m + 2, 'A', 'C'); put(b, i2, m + 2, 'A', 'C'); put(b, i2, m + 3, 'A', 'C');
    put(b, i1, l, 'Z', 'C'); put(b, i2, l, 'Z', 'C');
  },
  // a top in rings of the accent colour, the trousers left alone
  hooped(b) { for (const i of b.torso) if ((i - b.firstTop) % 2 === 1) for (const j of range(0, b.width)) put(b, i, j, 'A', 'C'); },
  // an elf's tunic: a collar of red points round the neck, and points at its hem
  'elf-points'(b) {
    const { torso } = b, [l, r] = span(b.rows[torso[0]], 'C');
    for (const j of range(l, r + 1)) { put(b, torso[0], j, 'A', 'C'); if ((j - l) % 2 === 0) put(b, torso[1], j, 'A', 'C'); }
    const hem = b.lastTop + 1, [hl, hr] = span(b.rows[hem], 'T') ?? [0, -1];
    for (const j of range(hl, hr + 1)) if ((j - hl) % 2 === 0) put(b, hem, j, 'C', 'T');
  },
  // striped stockings: rings of the second colour round the legs
  'striped-legs'(b) { for (const i of b.lower.slice(1)) if (i % 2 === 0) for (const j of range(0, b.width)) put(b, i, j, 'Z', 'T'); },
  // an eye patch over one eye, its strap up across the brow
  eyepatch(b) {
    const { eyeRow, faceL, faceR } = b, m = Math.round(b.mid), eye = range(faceL, faceR + 1).filter((j) => j > m && b.rows[eyeRow][j] === 'k')[0] ?? m + 1;
    for (const [i, j] of [[eyeRow, eye], [eyeRow, eye + 1], [eyeRow + 1, eye], [eyeRow + 1, eye + 1]]) put(b, i, j, 'k', 'kSF');
    for (let i = eyeRow - 1, j = eye - 1; j >= faceL - 1; i--, j--) if (b.rows[i]?.[j] !== undefined && 'SF'.includes(b.rows[i][j])) put(b, i, j, 'k'); else break;
  },
  // a cutlass held up in the left hand: a curved steel blade over a gold guard
  cutlass(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    put(b, i - 1, j + 1, 'y', '.'); put(b, i - 1, j, 'y', '.');
    for (const [di, dj] of [[-2, 1], [-3, 1], [-4, 2], [-5, 2], [-6, 3]]) put(b, i + di, j + dj, 'e', '.');
  },
  // thick socks to below the knee, the knee itself bare
  'knee-socks'(b) { const { rows, shoes } = b; if (shoes < 0) return; for (const i of range(shoes - 2, shoes)) for (const j of range(0, b.width)) if (rows[i][j] === 'S' && i > b.lastTop + 1) rows[i][j] = 'w'; },
  // braces: two straps over the shoulders joined by a band across the chest
  braces(b) {
    const { torso } = b, m = Math.round(b.mid), bar = torso[2] ?? torso.at(-1);
    for (const i of torso) { put(b, i, m - 2, 'T', 'C'); put(b, i, m + 2, 'T', 'C'); }
    for (const j of range(m - 2, m + 3)) put(b, bar, j, 'T', 'C');
    put(b, bar, m, 'A', 'T');
  },
  // a long apron down the front of a skirt
  pinafore(b) {
    const m = Math.round(b.mid), rows = b.lower.filter((i) => b.rows[i].includes('C')).slice(0, -1);
    for (const i of rows) for (const j of range(m - 2, m + 3)) put(b, i, j, 'A', 'C');
  },
  // a feather duster held up in the left hand
  duster(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const k of [1, 2, 3]) put(b, i - k, j + 1, 'n', '.');
    for (const [di, dj] of [[-4, 0], [-4, 1], [-4, 2], [-5, 0], [-5, 1], [-5, 2], [-6, 1]]) put(b, i + di, j + dj + 1, (di + dj) % 2 ? 'p' : 'e', '.');
  },
  // binoculars hung round the neck, on the chest
  binoculars(b) {
    const m = Math.round(b.mid), [i0, i1, i2, i3] = b.torso;
    put(b, i0, m - 2, 'k', 'C'); put(b, i0, m + 2, 'k', 'C'); put(b, i1, m - 2, 'k', 'C'); put(b, i1, m + 2, 'k', 'C');
    for (const i of [i2, i3]) for (const j of [m - 1, m + 1]) put(b, i, j, 'k', 'C');
    put(b, i2, m, 'k', 'C');
  },
  // two breast pockets
  pockets(b) { const m = Math.round(b.mid), [, i1, i2] = b.torso; for (const j of [m - 3, m - 2, m + 2, m + 3]) { put(b, i1, j, 'Z', 'C'); put(b, i2, j, 'Z', 'C'); } },
  // a fish held up by its tail in the left hand, hanging head down
  fish(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const c = j + 1;
    for (const [di, dj, ch] of [[1, -1, 'e'], [1, 1, 'e'], [2, 0, 'e'], [3, -1, 'e'], [3, 0, 'e'], [3, 1, 'e'], [4, -1, 'e'], [4, 0, 'w'], [4, 1, 'e'], [5, -1, 'e'], [5, 0, 'e'], [5, 1, 'e'], [6, -1, 'k'], [6, 0, 'e'], [6, 1, 'e'], [7, 0, 'e']]) put(b, i + di, c + dj, ch, '.');
  },
  // red tabs either side of the collar
  'collar-tabs'(b) { const m = Math.round(b.mid), [i0, i1] = b.torso; for (const j of [m - 2, m - 1, m + 1, m + 2]) put(b, i0, j, 'r', 'C'); put(b, i1, m - 1, 'r', 'C'); put(b, i1, m + 1, 'r', 'C'); },
  // a fur hat's ear flaps, down beside the face
  'ear-flaps'(b) {
    const { faceL, faceR, mouthRow, top } = b;
    for (const i of range(top + 1, mouthRow + 1)) { put(b, i, faceL - 1, 'N'); put(b, i, faceR + 1, 'N'); }
  },
  // a starched ruff round the neck, wider than the shoulders' start
  ruff(b) {
    const m = Math.round(b.mid), i = b.firstTop;
    for (const j of range(m - 3, m + 4)) { put(b, i - 1, j, Math.abs(j - m) % 2 ? 'e' : 'w', '.SCH'); put(b, i, j, Math.abs(j - m) % 2 ? 'w' : 'e', 'C.'); }
  },
  // bands of gold edged in black across a Yeoman's tunic, and a gold crown on the chest
  'yeoman-bands'(b) {
    const { torso } = b, m = Math.round(b.mid), hem = b.rows.map((r, i) => (r.includes('C') ? i : -1)).filter((i) => i > b.lastTop).at(-1) ?? b.lastTop;
    for (const i of [torso[1], hem]) for (const j of range(0, b.width)) put(b, i, j, 'A', 'C');
    for (const j of range(0, b.width)) put(b, b.lastTop, j, 'Z', 'C');
    const c = torso[3] ?? torso.at(-1);
    for (const [i, j] of [[c - 1, m - 1], [c - 1, m + 1], [c - 1, m], [c, m - 1], [c, m], [c, m + 1], [c - 2, m - 1], [c - 2, m + 1]]) put(b, i, j, 'A', 'C');
  },
  // a halberd: a tall staff in the right hand, a steel blade and spike at its top
  halberd(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1, top = b.firstTop - 6;
    for (const k of range(top + 2, b.end + 1)) put(b, k, c, 'n', '.CS');
    put(b, top, c, 'e', '.'); put(b, top + 1, c, 'e', '.'); put(b, top + 2, c - 1, 'e', '.'); put(b, top + 3, c - 1, 'e', '.'); put(b, top + 2, c + 1, 'e', '.');
  },
  // soot: smudges on the cheeks and on the clothes
  soot(b) {
    const { mouthRow, faceL, faceR } = b;
    put(b, mouthRow - 1, faceL, 'k', 'S'); put(b, mouthRow, faceR, 'k', 'S');
    for (const [i, j] of [[b.torso[2], Math.round(b.mid) + 2], [b.torso[4] ?? b.lastTop, Math.round(b.mid) - 2]]) put(b, i, j, 'k', 'C');
  },
  // a sweep's brush: a pole in the right hand and a round head of bristles at its top
  'sweep-brush'(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1, t = b.firstTop - 8;
    for (const k of range(t + 5, i + 2)) put(b, k, c, 'n', '.CS');
    const head = ['n.n.n', '.nNn.', 'nNNNn', '.nNn.', 'n.n.n'];
    head.forEach((line, di) => [...line].forEach((ch, dj) => { if (ch !== '.') put(b, t + di, c - 2 + dj, ch, '.'); }));
  },
  // an animal hide: spots on it, and a ragged hem
  hide(b) {
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if (b.rows[i][j] === 'C' && (i * 3 + j * 2) % 7 === 0) b.rows[i][j] = 'Z';
    const hem = b.lower.filter((i) => b.rows[i].includes('C')).at(-1);
    if (hem !== undefined) { const [l, r] = span(b.rows[hem], 'C'); for (const j of range(l, r + 1)) if ((j - l) % 3 === 1) put(b, hem, j, '.', 'CZ'); }
  },
  // a wooden club in the right hand, thick at its top
  club(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1;
    for (const k of [i - 1, i - 2, i - 3]) put(b, k, c, 'n', '.');
    for (const [di, dj] of [[-4, 0], [-4, -1], [-5, 0], [-5, -1], [-6, 0], [-6, -1], [-7, 0]]) put(b, i + di, c + dj, di === -5 && dj === 0 ? 'N' : 'n', '.');
  },
  // motley: one side of the top and the other leg in the second colour
  motley(b) {
    for (const i of b.torso) for (const j of range(0, b.width)) if (j > b.mid && b.rows[i][j] === 'C') b.rows[i][j] = 'Z';
    for (const i of b.lower) for (const j of range(0, b.width)) if (j < b.mid && b.rows[i][j] === 'T') b.rows[i][j] = 'Z';
  },
  // a beekeeper's veil: a hood of mesh round the head, the face seen through it
  'bee-veil'(b) {
    enclose(b, { shell: 'e', window: 'face' });
    const { faceL, faceR, eyeRow, mouthRow } = b, eye = range(faceL, faceR + 1).find((j) => b.rows[eyeRow][j] === 'k') ?? faceL;
    // the mesh falls on the squares the eyes are on, so the skin round each eye shows
    for (const i of range(eyeRow - 1, mouthRow + 1)) for (const j of range(faceL, faceR + 1)) if (b.rows[i][j] === 'S' && (i + j) % 2 === (eyeRow + eye) % 2) b.rows[i][j] = 'e';
  },
  // a frame of honeycomb held in the left hand
  honeycomb(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const di of [-4, -3, -2, -1]) for (const dj of [1, 2, 3]) put(b, i + di, j + dj, di === -4 || dj === 3 ? 'n' : (di + dj) % 2 ? 'y' : 'o', '.');
  },
  // a ballet dancer's tutu: a flat skirt standing out at the hips
  tutu(b) {
    const [l, r] = b.waist, i = b.lastTop + 1;
    for (const j of range(l - 2, r + 3)) put(b, i, j, 'C', '.TSk');
    for (const j of range(l - 3, r + 4)) put(b, i + 1, j, Math.abs(j - b.mid) % 2 ? 'w' : 'C', '.TSk');
  },
  // a mariachi's bow, red at the neck, over a white shirt front
  'mariachi-bow'(b) {
    const m = Math.round(b.mid), [i0, i1, i2] = b.torso;
    for (const i of [i1, i2]) put(b, i, m, 'w', 'C');
    for (const j of [m - 2, m - 1, m + 1, m + 2]) put(b, i0, j, 'Z', 'C');
    put(b, i0, m, 'R', 'C'); put(b, i1, m - 2, 'Z', 'C'); put(b, i1, m + 2, 'Z', 'C');
  },
  // silver studs down the front edges of a short jacket
  studs(b) { const m = Math.round(b.mid); for (const [k, i] of b.torso.entries()) if (k >= 1 && k % 2 === 1) { put(b, i, m - 2, 'A', 'C'); put(b, i, m + 2, 'A', 'C'); } },
  // a guitar held across the body, its neck up to the left shoulder
  guitar(b) {
    const { torso } = b, m = Math.round(b.mid), t = torso[3] ?? torso.at(-1);
    for (const di of [0, 1, 2]) for (const dj of [-3, -2, -1]) put(b, t + di, m + dj, di === 1 && dj === -2 ? 'k' : 'n', 'CTSw');
    for (const [di, dj] of [[0, 0], [-1, 1], [-2, 2], [-3, 3]]) put(b, t + di, m + dj, 'N', 'CSwZR');
  },
  // a bronze breastplate shaped to the chest
  cuirass(b) {
    const m = Math.round(b.mid), [wl, wr] = b.waist;
    for (const i of b.torso) for (const j of range(wl, wr + 1)) put(b, i, j, 'A', 'C');
    for (const i of b.torso.slice(1, 3)) put(b, i, m, 'n', 'A');
    put(b, b.torso[2] ?? b.lastTop, m - 2, 'n', 'A'); put(b, b.torso[2] ?? b.lastTop, m + 2, 'n', 'A');
  },
  // bronze greaves over the shins
  greaves(b) { const { rows, shoes } = b; if (shoes < 0) return; for (const i of range(shoes - 3, shoes)) for (const j of range(0, b.width)) if (rows[i][j] === 'S' && i > b.lastTop + 1) rows[i][j] = 'A'; },
  // a Greek helmet of bronze, the face hidden but for the eyes and a slit to the chin
  corinthian(b) { enclose(b, { shell: 'A', window: 'eyes' }); put(b, b.mouthRow, Math.round(b.mid), 'k', 'A'); put(b, b.mouthRow - 1, Math.round(b.mid), 'k', 'A'); },
  // a big round bronze shield on the left arm, a red letter on it
  hoplon(b) {
    const { torso } = b, [, r] = span(b.rows[torso[2]], 'CSA'), top = torso[1];
    const shield = ['..kkk..', '.kAAAk.', 'kAAZAAk', 'kAZAZAk', 'kZAAAZk', '.kAAAk.', '..kkk..'];
    shield.forEach((line, i) => [...line].forEach((ch, j) => { if (ch !== '.') put(b, top + i, r - 3 + j, ch); }));
  },
  // a spear upright in the right hand, its steel point above the head
  spear(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1, top = b.firstTop - 7;
    for (const k of range(top + 2, b.end + 1)) put(b, k, c, 'n', '.CS');
    put(b, top, c, 'e', '.'); put(b, top + 1, c, 'e', '.');
  },
  // a red cloak hung from the shoulders behind
  cloak(b) {
    for (const i of [...b.torso.slice(1), ...b.lower.slice(0, -1)]) {
      const [l, r] = span(b.rows[i], 'CTSAZn');
      put(b, i, l - 1, 'Z', '.'); put(b, i, r + 1, 'Z', '.');
    }
  },
  // an axe in the right hand
  axe(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const k of range(i - 5, i + 1)) put(b, k, j - 1, 'n', '.CS');
    for (const [di, dj] of [[-6, -2], [-5, -2], [-4, -2], [-5, -3], [-6, -3], [-4, -3], [-7, -3], [-3, -3]]) put(b, i + di, j + dj, 'e', '.');
  },
  // a walking cane in the right hand, a gold knob at its top
  cane(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    put(b, i - 1, j - 1, 'y', '.');
    for (const k of range(i, b.end + 1)) put(b, k, j - 1, 'k', '.');
  },
  // a watch chain across the waistcoat, gold
  'watch-chain'(b) { const m = Math.round(b.mid), i = b.torso[3] ?? b.lastTop; for (const [di, j] of [[0, m - 2], [1, m - 1], [1, m], [0, m + 1]]) put(b, i + di, j, 'Z', 'CZ'); },
  // a Pilgrim's wide white collar over the shoulders, and white cuffs
  'pilgrim-collar'(b) {
    const { torso } = b, m = Math.round(b.mid);
    for (const j of range(m - 3, m + 4)) { put(b, torso[0], j, 'w', 'C'); if (Math.abs(j - m) <= 2) put(b, torso[1], j, 'w', 'C'); }
    for (const [i, j] of b.hands) put(b, i - 1, j, 'w', 'C');
  },
  // a buckle on the shoes
  'shoe-buckles'(b) { const { rows, shoes } = b; if (shoes < 0) return; for (const [a, z] of runs(rows[shoes], 'U')) put(b, shoes, Math.round((a + z) / 2), 'y', 'U'); },
  // a longbow held upright in the left hand, its string beside it
  longbow(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const [di, dj] of [[-6, 1], [-5, 2], [-4, 2], [-3, 3], [-2, 3], [-1, 3], [0, 3], [1, 3], [2, 2], [3, 2], [4, 1]]) put(b, i + di, j + dj, 'n', '.');
    for (const di of [-5, -4, -3, -2, -1, 0, 1, 2, 3]) put(b, i + di, j + 1, 'w', '.');
  },
  // a quiver on the back: its strap across the chest and the arrows' feathers over the right shoulder
  quiver(b) {
    const [t0] = b.torso, [l, r] = span(b.rows[t0], 'C');
    b.torso.slice(0, -1).forEach((i, k) => put(b, i, r - 1 - k, 'N', 'C'));
    for (const [di, dj, ch] of [[0, -1, 'N'], [-1, -1, 'n'], [-2, -1, 'r'], [-3, -1, 'r'], [-1, -2, 'n'], [-2, -2, 'w'], [-3, -2, 'w']]) put(b, t0 + di, l + dj, ch, '.');
  },
  // a leather flying helmet round the face, goggles pushed up on the brow
  'flying-helmet'(b) {
    enclose(b, { shell: 'Z', window: 'face' });
    const { faceL, faceR, eyeRow } = b, m = Math.round(b.mid);
    for (const j of range(faceL - 1, faceR + 2)) put(b, eyeRow - 2, j, 'k');
    for (const j of [m - 2, m - 1, m + 1, m + 2]) put(b, eyeRow - 2, j, 'e');
  },
  // a fleece collar turned out over a leather jacket
  fleece(b) { const { torso } = b, m = Math.round(b.mid); for (const j of range(0, b.width)) put(b, torso[0], j, 'A', 'C'); for (const j of [m - 2, m - 1, m + 1, m + 2]) put(b, torso[1], j, 'A', 'C'); put(b, torso[2], m - 1, 'A', 'C'); put(b, torso[2], m + 1, 'A', 'C'); },
  // a pickaxe in the right hand, its iron head across the top
  pickaxe(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1;
    for (const k of range(i - 5, i + 1)) put(b, k, c, 'n', '.CS');
    for (const [di, dj] of [[-6, -2], [-6, -1], [-6, 0], [-6, 1], [-5, -3], [-5, 2]]) put(b, i + di, c + dj, 'e', '.');
  },
  // a painter's palette held in the left hand, dabs of paint on it
  palette(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const cells = [[-3, 1, 'c'], [-3, 2, 'r'], [-3, 3, 'c'], [-2, 1, 'b'], [-2, 2, 'c'], [-2, 3, 'y'], [-1, 1, 'c'], [-1, 2, 'g'], [-1, 3, 'c'], [0, 2, 'c']];
    for (const [di, dj, ch] of cells) put(b, i + di, j + dj, ch, '.');
  },
  // splashes of paint on a smock
  splashes(b) { const m = Math.round(b.mid), [, i1, i2, i3] = b.torso; put(b, i1, m + 2, 'r', 'C'); put(b, i2, m - 2, 'b', 'C'); put(b, i3, m + 1, 'y', 'C'); put(b, b.lastTop, m - 1, 'g', 'C'); },
  // a magnifying glass held up in the left hand: a ring of brass round the glass, and its handle
  magnifier(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    put(b, i - 1, j + 1, 'n', '.');
    for (const [di, dj, ch] of [[-4, 1, 'y'], [-4, 2, 'y'], [-3, 0, 'y'], [-3, 1, 'e'], [-3, 2, 'e'], [-3, 3, 'y'], [-2, 0, 'y'], [-2, 1, 'e'], [-2, 2, 'e'], [-2, 3, 'y'], [-1, 1, 'y'], [-1, 2, 'y']]) put(b, i + di, j + dj + 1, ch, '.');
  },
  // a short cape over the shoulders of a coat, in the second colour, a little wider than them
  capelet(b) {
    const { torso } = b;
    for (const i of torso.slice(0, 3)) for (const j of range(0, b.width)) if (b.rows[i][j] === 'C') b.rows[i][j] = 'Z';
    for (const i of torso.slice(1, 3)) { const [l, r] = span(b.rows[i], 'ZS'); put(b, i, l - 1, 'Z', '.'); put(b, i, r + 1, 'Z', '.'); }
  },
  // a ringmaster's whip held up in the right hand, its lash curling over
  whip(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const [di, dj] of [[-1, -1], [-2, -1], [-3, -1], [-4, -2], [-5, -2], [-6, -2], [-7, -1], [-7, 0], [-6, 1]]) put(b, i + di, j + dj, di > -3 ? 'k' : 'w', '.');
  },
  // a coat's tails: it goes on down at the sides behind the legs
  tails(b) { const { lower } = b; for (const i of lower.slice(0, Math.ceil(lower.length / 2))) { const rs = runs(b.rows[i], 'T'); if (!rs.length) continue; put(b, i, rs[0][0] - 1, 'C', '.'); put(b, i, rs.at(-1)[1] + 1, 'C', '.'); } },
  // braid in the second colour across the coat, either side of its open front
  frogging(b) { const m = Math.round(b.mid); for (const i of b.torso.slice(1, -1)) if ((i - b.firstTop) % 2) for (const j of [m - 3, m - 2, m + 2, m + 3]) put(b, i, j, 'Z', 'C'); },
  // a lion dancer's scales, gold on red, and white fur along the hem of the top
  'lion-scales'(b) {
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if (i % 2 === 0 ? j % 4 === 0 : j % 4 === 2) put(b, i, j, 'A', 'CT');
    for (const j of range(0, b.width)) if (j % 2) put(b, b.lastTop, j, 'w', 'CA');
  },
  // kente: bands of woven strips, in turn striped and plain with black marks
  'kente-cloth'(b) {
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) {
      const band = Math.floor((i - b.firstTop) / 2) % 2;
      put(b, i, j, band ? (j % 3 === 0 ? 'k' : 'y') : ['g', 'y', 'r', 'y'][j % 4], 'C');
    }
  },
  // small flowers scattered over a dress
  'qipao-flowers'(b) { for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ((i - b.firstTop) % 3 === 1 && (i + j) % 4 === 0) put(b, i, j, 'Z', 'C'); },
  // a high band collar, and the dress's opening across from it to one side, with knotted buttons
  'mandarin-collar'(b) { const m = Math.round(b.mid); for (const j of [m - 1, m, m + 1]) { put(b, b.firstTop, j, 'A'); put(b, b.firstTop - 1, j, 'A', 'S'); } },
  // sequins in the accent colour, catching the light over a dress
  sequins(b) { for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ((i + 2 * j) % 5 === 0) put(b, i, j, 'A', 'C'); },
  // knotted buttons across a Chinese jacket, in pairs, gold
  'frog-buttons'(b) { const m = Math.round(b.mid); for (const i of b.torso.slice(1, -1)) if ((i - b.firstTop) % 2) for (const j of [m - 1, m, m + 1]) put(b, i, j, j === m ? 'k' : 'A', 'CZ'); },
  // a bundle of rice seedlings in the left hand, their thin green blades fanning up from brown roots,
  // and the paddy's water rippling round the bare feet
  seedlings(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) {
      for (const di of [1, 2, 3, 4, 5, 6]) put(b, i - di, j + 1, 'g', '.CS');
      for (const [di, dj] of [[2, 0], [3, 0], [4, -1], [5, -1], [3, 2], [4, 2], [5, 2], [6, 2]]) put(b, i - di, j + dj, 'g', '.CS');
      put(b, i + 1, j, 'n', '.CTS'); put(b, i + 1, j + 1, 'n', '.');
    }
    const { end } = b;
    for (const jj of range(0, b.width)) put(b, end, jj, jj % 2 ? 'b' : 't', '.');
  },
  // a long pole held up in the right hand, for a dragon dance
  'dragon-pole'(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const k of range(b.top + 1, i + 2)) put(b, k, j - 1, 'n', '.CS');
  },
  // a rope tied round the waist, its end hanging down the front
  'rope-belt'(b) { const m = Math.round(b.mid); for (const j of range(0, b.width)) put(b, b.lastTop, j, 'A', 'C'); for (const i of b.lower.slice(0, 3)) put(b, i, m + 1, 'A', 'C'); },
  // a hood lying back on the shoulders
  'cowl-down'(b) {
    const { faceL, faceR, firstTop } = b;
    for (const j of range(0, b.width)) put(b, firstTop, j, 'Z', 'C');
    put(b, firstTop - 1, faceL - 1, 'Z', '.H'); put(b, firstTop - 1, faceR + 1, 'Z', '.H');
  },
  // a scout's sash from shoulder to hip, its badges sewn on in a line
  'badge-sash'(b) {
    const { torso } = b, [l] = span(b.rows[torso[0]], 'C'), badges = ['y', 'r', 'w', 'b'];
    torso.slice(0, -1).forEach((i, k) => { put(b, i, l + 1 + k, 'Z', 'C'); put(b, i, l + 2 + k, k % 2 ? badges[(k >> 1) % 4] : 'Z', 'C'); });
  },
  // a gold band round the brow, a blue stone at its middle
  circlet(b) { const { faceL, faceR, eyeRow } = b, m = Math.round(b.mid), i = eyeRow - 2; for (const j of range(faceL - 1, faceR + 2)) put(b, i, j, j === m ? 'Z' : 'A', 'SH'); },
  // a tonsure: the crown of the head shaved, a ring of hair left round it
  tonsure(b) { const { rows, top, faceL, faceR } = b; for (const i of [top, top + 1]) for (const j of range(faceL + 1, faceR)) if (rows[i][j] === 'H') rows[i][j] = 'S'; },
  // a sweatband round the forehead
  sweatband(b) { const { faceL, faceR, eyeRow } = b, i = eyeRow - 2; for (const j of range(faceL - 1, faceR + 2)) put(b, i, j, 'A', 'SH'); },
  // a tray held up on the left hand, a glass and a bottle on it
  tray(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const t = i - 1;
    for (const dj of [-1, 0, 1, 2, 3]) put(b, t, j + dj, 'w', '.CS');
    for (const dj of [0, 1, 2]) put(b, t - 1, j + dj, 'e', '.');
    put(b, t - 2, j + 1, 'e', '.');
  },
  // a broom held upright in the right hand, its bristles at the bottom
  broom(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1;
    for (const k of range(b.firstTop - 3, i + 3)) put(b, k, c, 'n', '.CS');
    for (const di of [3, 4, 5]) for (const dj of [-1, 0, 1]) put(b, i + di, c + dj, (di + dj) % 2 ? 'y' : 'o', '.');
  },
  // a tennis racket held up in the left hand
  racket(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const di of [-1, -2, -3]) put(b, i + di, j + 1, 'w', '.');
    const head = ['.bb.', 'bweb', 'bewb', 'bweb', '.bb.'];
    head.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, i - 8 + r, j + c, ch, '.'); }));
    // and a ball in the other hand
    const [bi, bj] = handOf(b, 'right') ?? [];
    if (bi !== undefined) put(b, bi + 1, bj, 'y', '.');
  },
  // a jockey's silks: big diamonds of the second colour over the top
  silks(b) { for (const i of b.torso) for (const j of range(0, b.width)) if (b.rows[i][j] === 'C' && ((i + j) % 4 === 0 || (i - j + 400) % 4 === 0)) b.rows[i][j] = 'Z'; },
  // a rucksack: its straps over the shoulders, its top standing up behind one shoulder
  rucksack(b) {
    const { torso, firstTop } = b, [l, r] = span(b.rows[torso[0]], 'C');
    for (const i of torso.slice(0, 4)) { put(b, i, l + 1, 'Z', 'C'); put(b, i, r - 1, 'Z', 'C'); }
    for (const di of [1, 2, 3, 4]) for (const dj of [-1, 0, 1]) put(b, firstTop - di, r + dj, 'Z', '.Hk');
    for (const dj of [-1, 0, 1]) put(b, firstTop - 5, r + dj, 'A', '.Hk');
  },
  // a ninja's hood and mask: the whole head covered but for a slit at the eyes
  'ninja-mask': (b) => enclose(b, { shell: 'C', window: 'eyes' }),
  // a clown's round red nose
  'clown-nose'(b) { const m = Math.round(b.mid); put(b, b.eyeRow + 1, m, 'r', 'S'); },
  // ski goggles pushed up on the brow, their lenses orange
  goggles(b) { const { faceL, faceR, eyeRow } = b, m = Math.round(b.mid), i = eyeRow - 2; for (const j of range(faceL - 1, faceR + 2)) put(b, i, j, 'k', 'SH'); for (const j of [m - 2, m - 1, m + 1, m + 2]) put(b, i, j, 'o', 'k'); },
  // a riding crop in the right hand
  crop(b) { const [i, j] = handOf(b, 'right') ?? []; if (i === undefined) return; for (const k of [1, 2, 3, 4]) put(b, i - k, j - 1 - (k > 2 ? 1 : 0), 'N', '.'); },
  // a conductor's baton raised in the right hand
  baton(b) { const [i, j] = handOf(b, 'right') ?? []; if (i === undefined) return; for (const k of [1, 2, 3]) put(b, i - k, j - k, 'w', '.'); },
  // a musical note in the air beside the head, on the other side from the baton
  'music-note'(b) {
    const { top, faceR } = b;
    ['.yy', '.y.', 'yy.', 'yy.'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, top + 1 + r, faceR + 2 + c, ch, '.'); }));
  },
  // a ski pole in each hand, down to the snow
  'ski-poles'(b) { for (const side of ['left', 'right']) { const [i, j] = handOf(b, side) ?? []; if (i === undefined) continue; const out = j < b.mid ? -1 : 1; for (const k of range(i + 1, b.end + 1)) put(b, k, j + out, 'e', '.'); put(b, b.end - 1, j + out * 2, 'e', '.'); } },
  // a walking pole in the right hand, down to the ground
  'walking-pole'(b) { const [i, j] = handOf(b, 'right') ?? []; if (i === undefined) return; for (const k of range(i - 2, b.end + 1)) put(b, k, j - 1, 'e', '.'); },
  // a sword's hilt standing up over the shoulder from a scabbard on the back
  'sword-back'(b) { const { firstTop } = b, [, r] = span(b.rows[firstTop], 'C'); for (const [di, dj, ch] of [[-1, 0, 'y'], [-2, 1, 'r'], [-3, 1, 'r'], [-4, 2, 'r']]) put(b, firstTop + di, r + dj, ch, '.H'); },
  // a clown's shoes: each a pixel longer, out to the side
  'clown-shoes'(b) { const { rows, shoes } = b; if (shoes < 0) return; const rs = runs(rows[shoes], 'U'); if (!rs.length) return; put(b, shoes, rs[0][0] - 1, 'U', '.'); put(b, shoes, rs.at(-1)[1] + 1, 'U', '.'); },
  // a trench coat's belt, its buckle at the front
  'trench-belt'(b) { const m = Math.round(b.mid); for (const j of range(0, b.width)) put(b, b.lastTop, j, 'A', 'C'); put(b, b.lastTop, m, 'y', 'A'); },
  // a long coat: down to the knee, the legs below it
  'long-coat'(b) { const legs = b.rows.map((r, i) => (r.includes('T') ? i : -1)).filter((i) => i >= 0); for (const i of legs.slice(0, Math.max(3, legs.length - 3))) b.rows[i] = b.rows[i].map((ch) => (ch === 'T' ? 'C' : ch)); },
  // a coat's collar turned up beside the neck
  'up-collar'(b) { const { firstTop } = b, [l, r] = span(b.rows[firstTop], 'CAZw') ?? []; if (l === undefined) return; put(b, firstTop - 1, l + 1, 'C', '.H'); put(b, firstTop - 1, r - 1, 'C', '.H'); },
  // two white fangs under the lip
  fangs(b) { if (b.faceLetters === 'F') return; const m = Math.round(b.mid); put(b, b.mouthRow + 1, m - 1, 'w', 'S'); put(b, b.mouthRow + 1, m + 1, 'w', 'S'); },
  // a vampire's high collar standing up behind the head, red inside
  'high-collar'(b) {
    const { firstTop } = b, [l, r] = span(b.rows[firstTop], 'CAk') ?? [];
    if (l === undefined) return;
    for (const di of [1, 2, 3]) { put(b, firstTop - di, l, di === 3 ? 'k' : 'A', '.H'); put(b, firstTop - di, r, di === 3 ? 'k' : 'A', '.H'); }
    for (const di of [1, 2]) { put(b, firstTop - di, l - 1, 'k', '.H'); put(b, firstTop - di, r + 1, 'k', '.H'); }
  },
  // an ice hockey stick: the shaft down from the hand, its blade along the ice, and a puck
  'hockey-stick'(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const half = Math.round((i + b.end) / 2);
    for (const k of range(i - 1, b.end)) put(b, k, k < half ? j - 1 : j - 2, 'n', '.');
    // the blade, taped white, along the ice towards the feet, and the puck beyond it
    for (const dj of [-2, -1, 0, 1]) put(b, b.end, j + dj, dj === -2 ? 'n' : 'w', '.');
    put(b, b.end, j + 3, 'k', '.');
  },
  // a basketball held in the left hand: orange, with its dark seams
  basketball(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    ['.ooo.', 'ooNoo', 'oNNNo', 'ooNoo', '.ooo.'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, i - 2 + r, j + c - 1, ch, '.'); }));
  },
  // a wand with a gold star on its tip, in the left hand
  'star-wand'(b) { const [i, j] = handOf(b, 'left') ?? []; if (i === undefined) return; put(b, i - 1, j + 1, 'w', '.'); put(b, i - 2, j + 1, 'w', '.'); for (const [di, dj] of [[-4, 1], [-3, 0], [-3, 1], [-3, 2]]) put(b, i + di, j + dj, 'y', '.'); },
  // a fairy's wings: pale, edged in the second colour, rising beside the head with a small pair below
  'fairy-wings'(b) {
    const { torso } = b, [l, r] = span(b.rows[torso[1]], 'CSAZ'), t = torso[0];
    // each row's cells from the outside in: up beside the head, clear of it, and a small pair lower down
    const shape = [[t - 5, 'Z..'], [t - 4, 'wZ.'], [t - 3, 'ewZ'], [t - 2, 'eeZ'], [t - 1, 'eZ.'], [t, 'Z..'], [t + 1, 'Z..'], [t + 2, 'wZ.'], [t + 3, 'Z..']];
    for (const [i, cells] of shape) [...cells].forEach((ch, k) => { if (ch === '.') return; put(b, i, l - 2 + k, ch, '.'); put(b, i, r + 2 - k, ch, '.'); });
  },
  // bands of the accent colour across the top only, every other row
  'top-hoops'(b) { for (const i of b.torso) if ((i - b.firstTop) % 2 === 1) for (const j of range(0, b.width)) put(b, i, j, 'A', 'C'); },
  // waves of blue and white at the hem of a Chinese emperor's robe, and a dragon on the chest
  'dragon-robe'(b) {
    const hem = b.rows.map((r, i) => (r.includes('C') ? i : -1)).filter((i) => i > b.lastTop);
    for (const [k, i] of hem.slice(-3).entries()) for (const j of range(0, b.width)) put(b, i, j, (j + k) % 3 === 0 ? 'w' : 'b', 'C');
    const m = Math.round(b.mid), [, i1, i2, i3] = b.torso;
    for (const [i, row] of [[i1, '.rr..'], [i2, 'rZZr.'], [i3, '.rZZr']]) [...row].forEach((ch, c) => { if (ch !== '.') put(b, i, m - 2 + c, ch, 'C'); });
  },
  // a red neckerchief knotted at the throat
  'red-kerchief'(b) { const m = Math.round(b.mid), [i0, i1] = b.torso; for (const j of [m - 1, m, m + 1]) put(b, i0, j, 'r'); put(b, i1, m, 'r'); put(b, i1, m + 1, 'r'); },
  // a sack of loot over the shoulder, held at its neck in the right hand
  'swag-bag'(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const k of range(b.firstTop, i)) put(b, k, j - 1, 'N', '.');
    ['.cc.', 'cccc', 'cccc', '.cc.'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, b.firstTop - 4 + r, j - 2 + c, ch, '.H'); }));
  },
  // a brown suitcase carried in the left hand, its catch gold
  suitcase(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    ['.kk.', 'NnnN', 'NnnN', 'NyyN', 'NnnN'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, i + 1 + r, j + c - 1, ch, '.'); }));
  },
  // a gondolier's long oar, upright from above the head down to the water, its blade at the foot
  oar(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const k of range(b.top - 2, b.end - 1)) put(b, k, j - 1, 'n', '.');
    for (const k of [b.end - 1, b.end]) { put(b, k, j - 1, 'N', '.'); put(b, k, j - 2, 'N', '.'); }
  },
  // a sheriff's gold star on the chest
  'star-badge'(b) { const [l] = span(b.rows[b.torso[2]], 'CZ') ?? []; if (l === undefined) return; const j = l + 2, i = b.torso[2]; put(b, i - 1, j, 'y'); put(b, i, j - 1, 'y'); put(b, i, j, 'y'); put(b, i, j + 1, 'y'); put(b, i + 1, j - 1, 'y'); put(b, i + 1, j + 1, 'y'); },
  // a white lamb held in the arms, its black face to one side
  lamb(b) {
    const m = Math.round(b.mid), i = b.torso[2] ?? b.torso.at(-1);
    ['kk.....', 'kkwcwcw', '.wwwwww', '..k..k.'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, i + r, m - 3 + c, ch); }));
  },
  // a shepherd's striped cloth over the head and shoulders, held by a band round the brow
  headcloth(b) {
    enclose(b, { shell: 'Z', window: 'face' });
    const { rows, top, firstTop } = b;
    for (const i of range(top - 1, firstTop + 1)) for (const j of range(0, b.width)) if (rows[i][j] === 'Z' && j % 3 === 0) rows[i][j] = 'A';
    const [l, r] = span(rows[top], 'ZA') ?? [];
    if (l !== undefined) for (const j of range(l, r + 1)) put(b, top + 1, j, 'k', 'ZA');
  },
  // a mop down to the floor in the right hand, and a yellow bucket beside the left
  mop(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i !== undefined) {
      for (const k of range(i - 4, b.end - 1)) put(b, k, j - 1, 'n', '.');
      for (const dj of [-2, -1, 0]) { put(b, b.end - 1, j - 1 + dj + 1, 'w', '.'); put(b, b.end, j - 1 + dj + 1, dj % 2 ? 'e' : 'w', '.'); }
    }
    const [gi, gj] = handOf(b, 'left') ?? [];
    if (gi !== undefined) ['kyyk', 'kyyk', '.kk.'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, b.end - 2 + r, gj + c, ch, '.'); }));
  },
  // an electric guitar slung across the body: a red body, a white guard, its neck up to the shoulder
  'electric-guitar'(b) {
    const { torso } = b, m = Math.round(b.mid), t = torso[3] ?? torso.at(-1);
    ['.rr..', 'rrrr.', 'rwkwr', 'rrrrr', '.rrr.'].forEach((row, di) => [...row].forEach((ch, dj) => { if (ch !== '.') put(b, t + di, m - 3 + dj, ch); }));
    for (const [di, dj] of [[0, 2], [-1, 3], [-2, 4], [-3, 5]]) put(b, t + di, m + dj, dj === 5 ? 'k' : 'c');
  },
  // a violin under the chin on the player's left shoulder, its neck out past it, and the bow drawn across it from the right hand
  violin(b) {
    const { torso } = b, [, r] = span(b.rows[torso[1]], 'CSA') ?? [];
    if (r === undefined) return;
    ['.nn.', 'nNNn', 'nnnn', '.nn.'].forEach((row, di) => [...row].forEach((ch, dj) => { if (ch !== '.') put(b, torso[0] + di, r - 3 + dj, ch); }));
    put(b, torso[0], r + 1, 'N', '.'); put(b, torso[0] - 1, r + 2, 'N', '.');
    const [i, j] = handOf(b, 'right') ?? [];
    if (i !== undefined) for (const k of [1, 2, 3, 4, 5, 6]) put(b, i - k, j + k, 'w', 'CAnN');
  },
  // a shepherd's crook: a tall staff, its top curled over
  crook(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const k of range(b.top - 1, b.end + 1)) put(b, k, j - 1, 'n', '.');
    for (const [di, dj] of [[-2, -1], [-3, 0], [-3, 1], [-2, 2], [-1, 2]]) put(b, b.top + di, j - 1 + dj, 'n', '.');
  },
  // a skeleton costume: white bones on black, ribs, spine and hips on the body and a bone down each arm and leg
  bones(b) {
    const m = Math.round(b.mid), { torso, rows } = b;
    for (const i of torso.slice(1)) put(b, i, m, 'w', 'C');
    for (const i of [torso[1], torso[3], torso[5]]) if (i !== undefined) for (const dj of [-2, -1, 1, 2]) put(b, i, m + dj, 'w', 'C');
    for (const dj of [-2, -1, 0, 1, 2]) put(b, b.lastTop, m + dj, 'w', 'CT');
    const [l, r] = b.waist;
    for (const i of torso.slice(2)) for (const j of range(0, b.width)) if ((j < l || j > r) && rows[i][j] === 'C') rows[i][j] = 'w';
    for (const i of b.lower.slice(1)) for (const [a, z] of runs(rows[i], 'T')) put(b, i, Math.round((a + z) / 2), 'w', 'T');
  },
  // a mummy's bandages wound all over, the head too, the face showing
  bandages(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (const i of range(0, b.end)) if (i % 3 === 0) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && (i + j) % 4 !== 0) rows[i][j] = 'Z';
  },
  // a mermaid's tail: a scaled skirt narrowing to the ankle, and a fin spread wide at its foot
  'mer-tail'(b) {
    const { rows, end } = b, m = Math.round(b.mid);
    for (const i of b.lower) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && (i + j) % 2 === 0) rows[i][j] = 'Z';
    const narrow = [end - 4, end - 3, end - 2];
    narrow.forEach((i, k) => { const half = k === 0 ? 2 : 1; for (const j of range(0, b.width)) if ('CZk'.includes(rows[i]?.[j] ?? '.') && Math.abs(j - m) > half) rows[i][j] = '.'; });
    for (const i of [end - 1, end]) for (const j of range(0, b.width)) if ('CZk'.includes(rows[i][j])) rows[i][j] = '.';
    ['.AAA.', 'AAAAA', 'AA.AA'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, end - 2 + r, m - 2 + c, ch); }));
    put(b, end, m - 3, 'A'); put(b, end, m + 3, 'A');
  },
  // a blacksmith's hammer raised in the right hand, and tongs in the left holding a red-hot horseshoe
  smithing(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i !== undefined) {
      for (const k of [1, 2, 3]) put(b, i - k, j, 'n', '.CS');
      for (const di of [4, 5]) for (const dj of [-1, 0, 1]) put(b, i - di, j + dj, dj === 0 && di === 4 ? 'n' : 'e', '.CS');
    }
    const [gi, gj] = handOf(b, 'left') ?? [];
    if (gi !== undefined) {
      put(b, gi + 1, gj, 'k', '.TSU'); put(b, gi + 2, gj, 'k', '.TSU');
      for (const [di, dj, ch] of [[3, -1, 'o'], [3, 1, 'o'], [4, -1, 'y'], [4, 0, 'o'], [4, 1, 'y']]) put(b, gi + di, gj + dj, ch, '.TSU');
    }
  },
  // a barbell held across in both hands, a plate in the accent colour at each end
  barbell(b) {
    const [i, j] = handOf(b, 'right') ?? [], [, gj] = handOf(b, 'left') ?? [];
    if (i === undefined || gj === undefined) return;
    for (const k of range(j - 2, gj + 3)) put(b, i, k, 'e');
    for (const di of [-2, -1, 0, 1, 2]) { put(b, i + di, j - 2, 'A'); put(b, i + di, gj + 2, 'A'); }
    for (const di of [-1, 0, 1]) { put(b, i + di, j - 1, 'A'); put(b, i + di, gj + 1, 'A'); }
  },
  // a rugby ball held at the left side, its white seam showing
  'rugby-ball'(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    ['.nn.', 'nnwn', 'nnwn', '.nn.'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, i - 2 + r, j - 1 + c, ch); }));
  },
  // a butcher's apron in blue and white stripes, down from the chest
  'butcher-apron'(b) {
    const { rows, torso } = b, legs = rows.map((r, i) => (r.includes('T') ? i : -1)).filter((i) => i >= 0);
    for (const [n, i] of [...torso, ...legs].entries()) {
      if (n < 1) continue;
      const [l, r] = span(rows[i].join(''), 'CT') ?? [0, -1];
      for (let j = l + 2; j <= r - 2; j++) if ('CT'.includes(rows[i][j])) rows[i][j] = j % 2 ? 'A' : 'w';
    }
  },
  // a robot costume's panel of lights on the chest, and darker bands round the body, arms and legs
  'robot-panel'(b) {
    const m = Math.round(b.mid), i1 = b.torso[1];
    ['kkkkk', 'krygk', 'kbkrk', 'kkkkk'].forEach((row, r) => [...row].forEach((ch, c) => put(b, i1 + r, m - 2 + c, ch, 'C')));
    for (const i of [...b.torso.slice(2), ...b.lower]) if ((i - b.firstTop) % 3 === 2) for (const j of range(0, b.width)) put(b, i, j, 'Z', 'CT');
  },
  // a jack-o'-lantern's face on a pumpkin costume, and its ribs
  'pumpkin-face'(b) {
    const m = Math.round(b.mid), { torso } = b;
    for (const i of torso) for (const j of [m - 3, m + 3]) put(b, i, j, 'Z', 'C');
    for (const [r, c] of [[1, -2], [1, 2], [2, -2], [2, -1], [2, 1], [2, 2], [4, -2], [4, 0], [4, 2], [5, -1], [5, 1]]) put(b, torso[r] ?? -1, m + c, 'k', 'CZ');
  },
  // a reindeer's red nose
  'red-nose'(b) { const m = Math.round(b.mid); put(b, b.eyeRow + 1, m, 'r', 'S'); put(b, b.eyeRow + 1, m - 1, 'r', 'S'); },
  // a golf club held in the right hand, its head on the ground, and a white ball by the left foot
  'golf-club'(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i !== undefined) {
      for (const k of range(i + 1, b.end)) put(b, k, j - 1, 'e', '.');
      for (const c of [j - 2, j - 1, j]) put(b, b.end, c, 'e', '.CTSU');
      put(b, b.end - 1, j - 2, 'e', '.');
    }
    const [gi, gj] = handOf(b, 'left') ?? [];
    if (gi !== undefined) put(b, b.end, gj + 2, 'w', '.');
  },
  // a butcher's cleaver in the right hand
  cleaver(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const [di, dj, ch] of [[-1, 0, 'n'], [-2, 0, 'n'], [-3, 0, 'e'], [-3, -1, 'e'], [-4, 0, 'e'], [-4, -1, 'e'], [-5, 0, 'e'], [-5, -1, 'e']]) put(b, i + di, j + dj, ch, '.CS');
  },
  // a string of sausages hanging from the left hand
  sausages(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const k of range(1, 8)) put(b, i + k, j + 1 + (k % 4 === 0 ? 1 : 0), k % 2 ? 'o' : 'n', '.TSU');
  },
  // a grey watering can hanging from the left hand, its spout up
  'watering-can'(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const di of [1, 2, 3]) for (const dj of [-1, 0, 1]) put(b, i + di, j + dj, 'e', '.TSU');
    put(b, i + 1, j, 'k', 'e');
    put(b, i + 2, j + 2, 'e', '.'); put(b, i + 1, j + 2, 'e', '.'); put(b, i, j + 2, 'w', '.');
  },
  // a snowman's coal buttons down the front, and a carrot for a nose
  'snowman-buttons'(b) {
    const m = Math.round(b.mid);
    for (const k of [2, 4, 6]) put(b, b.torso[k] ?? -1, m, 'k', 'C');
    put(b, b.eyeRow + 1, m, 'o', 'S'); put(b, b.eyeRow + 1, m + 1, 'o', 'S');
  },
  // a gingerbread costume's white icing at the neck, wrists and ankles, and three sweets for buttons
  icing(b) {
    const { rows, torso, lower } = b, m = Math.round(b.mid);
    for (const j of range(0, b.width)) put(b, torso[0], j, (j - m) % 2 ? 'w' : 'C', 'C');
    const [l, r] = b.waist;
    for (const j of range(0, b.width)) if ((j < l || j > r) && rows[torso.at(-1) - 1]?.[j] === 'C') put(b, torso.at(-1) - 1, j, 'w', 'C');
    const ankle = lower.at(-2);
    if (ankle !== undefined) for (const j of range(0, b.width)) put(b, ankle, j, 'w', 'C');
    for (const [k, ch] of [[2, 'r'], [3, 'g'], [4, 'y']]) put(b, torso[k] ?? -1, m, ch, 'C');
  },
  // baubles and gold tinsel over a Christmas tree costume
  baubles(b) {
    const { rows } = b;
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) {
      if (rows[i][j] !== 'C') continue;
      if ((i + j * 2) % 7 === 0) rows[i][j] = 'r';
      else if ((i * 3 + j) % 9 === 4) rows[i][j] = 'b';
      else if ((i - j + 99) % 6 === 0) rows[i][j] = 'y';
    }
  },
  // a dinosaur costume's hood, the face showing, with spikes along its top, and a tail at the left side
  'dino-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows, top } = b;
    const [l, r] = span(rows[top - 1] ?? [], 'C') ?? span(rows[top], 'C') ?? [];
    if (l !== undefined) for (let j = l; j <= r; j += 2) put(b, top - 2, j, 'A', '.');
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) for (const [di, dj, ch] of [[1, 1, 'C'], [2, 1, 'C'], [2, 2, 'A'], [3, 2, 'C'], [4, 2, 'C']]) put(b, i + di, j + dj, ch, '.');
  },
  // a cat costume's tail, curling up at the left side
  'cat-tail'(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const [di, dj] of [[2, 1], [3, 1], [3, 2], [2, 2], [1, 2], [0, 2], [-1, 2]]) put(b, i + di, j + dj, 'C', '.');
  },
  // a scarecrow's patches, and straw poking out at the neck, the wrists and the ankles
  straw(b) {
    const { rows, torso, firstTop } = b, m = Math.round(b.mid);
    for (const [r, c] of [[2, -3], [2, -2], [3, -3], [3, -2], [4, 2], [4, 3], [5, 2]]) put(b, torso[r] ?? -1, m + c, 'Z', 'C');
    for (const j of [m - 2, m, m + 2]) put(b, firstTop - 1, j, 'y', 'S.');
    for (const [i, j] of b.hands) put(b, i, j, 'y');
    const knee = b.lower.at(-3);
    if (knee !== undefined) for (const j of range(0, b.width)) if (rows[knee][j] === 'T' && (j + knee) % 3 === 0) rows[knee][j] = 'Z';
    if (b.shoes > 0) for (const j of range(0, b.width)) if (rows[b.shoes - 1][j] === 'T' && j % 2 === 0) rows[b.shoes - 1][j] = 'y';
  },
  // a tiger costume's black stripes, coming in from each edge of the body, the arms and the legs, and on the hood's brow
  'tiger-stripes'(b) {
    const { rows } = b, is = (i, j) => 'CT'.includes(rows[i]?.[j] ?? '.');
    const marks = [];
    for (const i of [...b.torso, ...b.lower]) {
      if ((i - b.firstTop) % 3 !== 1) continue;
      for (const j of range(0, b.width)) if (is(i, j) && (!is(i, j - 1) || !is(i, j - 2) || !is(i, j + 1) || !is(i, j + 2))) marks.push([i, j]);
    }
    for (const [i, j] of marks) rows[i][j] = 'k';
    const m = Math.round(b.mid);
    for (const j of [m - 1, m + 1]) put(b, b.top, j, 'k', 'C');
    put(b, b.top + 1, m, 'k', 'C');
  },
  // a lion costume's mane, big and round the face, darker at its edge, and a tail with a dark tuft at the left side
  mane(b) {
    enclose(b, { shell: 'A', rim: 'Z', window: 'face' });
    const { faceL, faceR, eyeRow, mouthRow } = b;
    for (const i of range(eyeRow - 1, mouthRow + 2)) { put(b, i, faceL - 3, 'Z', '.'); put(b, i, faceR + 3, 'Z', '.'); }
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) for (const [di, dj, ch] of [[1, 1, 'C'], [2, 1, 'C'], [3, 2, 'C'], [4, 2, 'Z'], [5, 2, 'Z']]) put(b, i + di, j + dj, ch, '.');
  },
  // a unicorn costume's hood, the face showing, with a mane in rainbow colours down one side
  'unicorn-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { top, faceR, firstTop } = b;
    [...'roygbp'].forEach((ch, k) => { if (top + k < firstTop) { put(b, top + k, faceR + 1, ch, 'C'); put(b, top + k, faceR + 2, ch, '.C'); } });
  },
  // a bunny costume's hood round the face, and a pink nose
  'bunny-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    if (b.faceLetters !== 'F') put(b, b.mouthRow - 1, Math.round(b.mid), 'A', 'S');
  },
  // a shark costume's hood: grey round the face, a row of white teeth over the brow, and a white belly
  'shark-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { faceL, faceR, eyeRow } = b;
    for (const j of range(faceL - 1, faceR + 2)) put(b, eyeRow - 2, j, (j - faceL) % 2 ? 'C' : 'w', 'C');
    const m = Math.round(b.mid);
    for (const i of b.torso.slice(1)) for (const j of [m - 1, m, m + 1]) put(b, i, j, 'w', 'C');
  },
  // a tiger costume's hood round the face, and a striped tail at the left side
  'tiger-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) for (const [di, dj, ch] of [[1, 1, 'C'], [2, 1, 'k'], [3, 2, 'C'], [4, 2, 'k'], [5, 2, 'C']]) put(b, i + di, j + dj, ch, '.');
  },
  // a flamenco dress's frills in rows down the skirt, and a red flower in the hair, where there is hair beside the brow
  frills(b) {
    const { rows } = b;
    for (const i of b.lower) if ((i - b.lastTop) % 3 === 0) for (const j of range(0, b.width)) if (rows[i][j] === 'C' || rows[i][j] === 'Z') rows[i][j] = 'k';
    for (const [i, j] of [[b.top + 1, b.faceR + 1], [b.top + 1, b.faceR + 2], [b.top + 2, b.faceR + 1], [b.top + 2, b.faceR + 2]]) put(b, i, j, 'r', 'H');
  },
  // a decorator's paint, a few spots of one colour on white overalls
  'paint-drips'(b) {
    const m = Math.round(b.mid), { torso, lower } = b;
    for (const [i, j] of [[torso[2], m - 2], [torso[3], m + 2], [lower[3], m + 2]]) put(b, i ?? -1, j, 'A', 'CT');
  },
  // a dinner jacket's white shirt front in a V, and a black bow tie at its collar
  'dress-shirt'(b) {
    const m = Math.round(b.mid), { torso } = b;
    for (const [k, row] of ['.www.', 'wkkkw', '.www.', '..w..'].entries()) [...row].forEach((ch, c) => { if (ch !== '.') put(b, torso[k] ?? -1, m - 2 + c, ch, 'C'); });
  },
  // a white flower in the buttonhole, on its green stem
  buttonhole(b) {
    const m = Math.round(b.mid), [, i1, i2] = b.torso;
    put(b, i1, m + 3, 'Z', 'C'); put(b, i1, m + 2, 'Z', 'C'); put(b, i2, m + 3, 'g', 'C');
  },
  // a DJ's headphones, a band over the head and a red cup on each ear, and a record held at the left side
  'dj-kit'(b) {
    const { top, eyeRow, faceL, faceR } = b;
    for (const j of range(faceL, faceR + 1)) put(b, top - 1, j, 'k', '.H');
    for (const i of [eyeRow - 1, eyeRow, eyeRow + 1]) { put(b, i, faceL - 1, 'r'); put(b, i, faceR + 1, 'r'); }
    for (const i of range(top, eyeRow - 1)) { put(b, i, faceL - 1, 'k', '.H'); put(b, i, faceR + 1, 'k', '.H'); }
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) ['.kkk.', 'kkkkk', 'kkrkk', 'kkkkk', '.kkk.'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, i - 2 + r, j - 2 + c, ch); }));
  },
  // a gamer's headset, a band over the head, a cup on each ear and a microphone to the mouth, and a controller held in both hands
  headset(b) {
    const { top, eyeRow, faceL, faceR, mouthRow } = b;
    for (const j of range(faceL, faceR + 1)) put(b, top - 1, j, 'k', '.H');
    for (const i of range(top, eyeRow)) { put(b, i, faceL - 1, 'k', '.H'); put(b, i, faceR + 1, 'k', '.H'); }
    for (const i of [eyeRow, eyeRow + 1]) { put(b, i, faceL - 1, 'A'); put(b, i, faceR + 1, 'A'); }
    put(b, eyeRow + 2, faceL - 1, 'k'); put(b, mouthRow, faceL, 'k', 'SH');
    const [ri, rj] = handOf(b, 'right') ?? [], [li, lj] = handOf(b, 'left') ?? [];
    if (ri === undefined || li === undefined) return;
    const i = Math.max(ri, li);
    for (const j of range(rj + 1, lj)) put(b, i - 1, j, 'e');
    for (const j of [rj + 1, rj + 2, lj - 2, lj - 1]) put(b, i, j, 'e');
    put(b, i - 1, rj + 2, 'k'); put(b, i - 1, lj - 2, 'r'); put(b, i - 1, lj - 3, 'g');
  },
  // a school crossing patrol's round sign on a pole, held up in the right hand
  lollipop(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1;
    for (const k of range(b.top + 2, i + 2)) put(b, k, c, 'w', '.CS');
    ['.rrr.', 'rwwwr', 'rwkwr', 'rwwwr', '.rrr.'].forEach((row, r) => [...row].forEach((ch, cc) => { if (ch !== '.') put(b, b.top - 3 + r, c - 1 + cc, ch, '.H'); }));
  },
  // a paint roller on a long handle held up in the right hand, wet with paint, and a tin of it in the left
  roller(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i !== undefined) {
      for (const k of [1, 2, 3, 4, 5, 6, 7]) put(b, i - k, j - 1, 'n', '.');
      for (const [di, dj, ch] of [[-8, -1, 'e'], [-8, 0, 'e'], [-9, 0, 'e'], [-10, -2, 'k'], [-10, -1, 'A'], [-10, 0, 'A'], [-10, 1, 'A'], [-10, 2, 'A'], [-10, 3, 'k'], [-11, -2, 'k'], [-11, -1, 'A'], [-11, 0, 'A'], [-11, 1, 'A'], [-11, 2, 'A'], [-11, 3, 'k']]) put(b, i + di, j + dj, ch, '.CSH');
    }
    const [i2, j2] = handOf(b, 'left') ?? [];
    if (i2 !== undefined) for (const [di, dj, ch] of [[1, 0, 'e'], [1, 1, 'e'], [1, 2, 'e'], [2, 0, 'e'], [2, 1, 'A'], [2, 2, 'e'], [3, 0, 'e'], [3, 1, 'e'], [3, 2, 'e']]) put(b, i2 + di, j2 + dj - 1, ch, '.T');
  },
  // a Christmas jumper's band of little white zigzags, like snowflakes, across the chest between green lines
  snowflakes(b) {
    const { torso } = b;
    for (const j of range(0, b.width)) { put(b, torso[1], j, 'G', 'C'); put(b, torso[4] ?? -1, j, 'G', 'C'); }
    for (const j of range(0, b.width)) { if (j % 3 === 1) { put(b, torso[2], j, 'w', 'C'); put(b, torso[3], j - 1, 'w', 'C'); put(b, torso[3], j + 1, 'w', 'C'); } }
  },
  // a ladybird costume's black spots, and the line down the middle where its wings part
  'ladybird-spots'(b) {
    const m = Math.round(b.mid), { torso } = b;
    for (const i of torso.slice(1)) put(b, i, m, 'k', 'C');
    for (const [k, d] of [[1, 2], [3, 3], [3, 2], [4, 2], [4, 3], [6, 2]]) { put(b, torso[k] ?? -1, m - d, 'k', 'C'); put(b, torso[k] ?? -1, m + d, 'k', 'C'); }
  },
  // a penguin costume's hood round the face, an orange beak over the brow, and a white front
  'penguin-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid), { eyeRow, torso } = b;
    for (const j of [m - 1, m, m + 1]) put(b, eyeRow - 2, j, 'A', 'C');
    put(b, eyeRow - 3, m, 'A', 'C');
    torso.forEach((i, k) => { if (k >= 1) for (const j of range(m - 2, m + 3)) put(b, i, j, 'Z', 'C'); });
  },
  // a panda costume's white hood, black patches either side of the face, and black shoulders and arms
  'panda-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { eyeRow, faceL, faceR, torso } = b, [l, r] = b.waist;
    for (const i of [eyeRow, eyeRow + 1]) { put(b, i, faceL - 1, 'k', 'C'); put(b, i, faceR + 1, 'k', 'C'); }
    torso.forEach((i, k) => { for (const j of range(0, b.width)) if (b.rows[i][j] === 'C' && (k === 0 || j < l || j > r)) b.rows[i][j] = 'k'; });
  },
  // a nutcracker's painted red cheeks
  'rosy-cheeks'(b) { if (b.faceLetters === 'F') return; put(b, b.eyeRow + 1, b.faceL, 'r', 'S'); put(b, b.eyeRow + 1, b.faceR, 'r', 'S'); },
  // a fencer's foil raised in the right hand, its bell guard at the hand, and the mesh mask held in the left
  foil(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i !== undefined) {
      for (const dj of [-1, 0, 1]) put(b, i - 1, j + dj, 'e', '.CS');
      for (const k of range(2, 10)) put(b, i - k, j, 'A', '.CSH');
    }
    const [i2, j2] = handOf(b, 'left') ?? [];
    if (i2 !== undefined) ['.kkk.', 'kZZZk', 'kZZZk', 'kZZZk', '.kkk.'].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') put(b, i2 - 2 + r, j2 - 1 + c, ch, '.CT'); }));
  },
  // a musketeer's tabard: a white collar, and a white cross on the chest with its arms ending in points
  'tabard-cross'(b) {
    const m = Math.round(b.mid), { torso, firstTop } = b;
    for (const j of range(0, b.width)) put(b, firstTop, j, 'w', 'C');
    for (const i of torso.slice(1, 6)) put(b, i, m, 'A', 'C');
    for (const j of [m - 2, m - 1, m + 1, m + 2]) put(b, torso[2] ?? -1, j, 'A', 'C');
    for (const j of [m - 1, m + 1]) { put(b, torso[1] ?? -1, j, 'A', 'C'); put(b, torso[5] ?? -1, j, 'A', 'C'); }
  },
  // a Christmas pudding costume: white icing poured over the top, dripping down, and fruit through the rest
  'pudding-icing'(b) {
    const { rows, torso } = b;
    for (const [k, i] of torso.entries()) for (const j of range(0, b.width)) {
      if (rows[i][j] !== 'C') continue;
      if (k < 2 || (k === 2 && j % 2 === 0) || (k === 3 && j % 4 === 1)) rows[i][j] = 'A';
      else if ((i * 3 + j * 5) % 7 === 0) rows[i][j] = 'k';
    }
  },
  // a present costume: a gold ribbon down the front and across it
  'gift-ribbon'(b) {
    const m = Math.round(b.mid), { torso } = b;
    for (const i of torso) put(b, i, m, 'A', 'C');
    const t = torso[Math.floor(torso.length / 2)];
    for (const j of range(0, b.width)) put(b, t, j, 'A', 'C');
  },
  // a candy cane costume's red stripes, running slantwise, and a candy cane held up in the right hand
  'candy-stripes'(b) {
    const { rows } = b;
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && (i + j) % 4 < 2) rows[i][j] = 'r';
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1;
    for (const k of range(1, 8)) put(b, i - k, c, k % 2 ? 'r' : 'w', '.CS');
    for (const [di, dj, ch] of [[-8, 0, 'w'], [-9, 1, 'r'], [-9, 2, 'w'], [-8, 3, 'r'], [-7, 3, 'w']]) put(b, i + di, c + dj, ch, '.CSH');
  },
  // a punk's mohawk: the hair shaved at the sides and a crest of coloured spikes along the top
  mohawk(b) {
    const { rows, top, eyeRow, faceL, faceR } = b, m = Math.round(b.mid);
    for (const i of range(0, rows.length)) for (const j of range(0, b.width)) {
      if (rows[i][j] !== 'H' || moustache(b, i, j)) continue;
      rows[i][j] = i >= eyeRow || j < faceL || j > faceR ? '.' : Math.abs(j - m) <= 1 ? 'Z' : 'S';
    }
    for (const j of [m - 1, m, m + 1]) put(b, top, j, 'Z', 'S');
    for (const [i, j] of [[top - 1, m - 1], [top - 1, m], [top - 1, m + 1], [top - 2, m], [top - 2, m - 1], [top - 3, m]]) put(b, i, j, 'Z', '.');
  },
  // a Morris dancer's bells at the shins, and a white handkerchief flying from each hand
  'morris-bells'(b) {
    const { rows, shoes } = b;
    if (shoes > 0) for (const i of [shoes - 3, shoes - 2]) for (const j of range(0, b.width)) if (rows[i][j] === 'T') rows[i][j] = (i + j) % 2 ? 'y' : 'Z';
    for (const side of ['right', 'left']) {
      const [i, j] = handOf(b, side) ?? [];
      if (i === undefined) continue;
      const out = side === 'right' ? -1 : 1;
      for (const [di, dj] of [[-1, 1], [-2, 1], [-2, 2], [-3, 2]]) put(b, i + di, j + dj * out, 'w', '.');
    }
  },
  // a dalmatian costume's hood with black ears hanging down each side, and black spots over the white
  'dalmatian-spots'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows, eyeRow, faceL, faceR } = b;
    for (const i of [eyeRow - 1, eyeRow, eyeRow + 1, eyeRow + 2]) { put(b, i, faceL - 2, 'k', 'C.'); put(b, i, faceR + 2, 'k', 'C.'); }
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && (i * 5 + j * 7) % 9 === 0) rows[i][j] = 'k';
  },
  // a cow costume's hood, and big black patches over the white
  'cow-patches'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    const blobs = [[2, -3], [3, -3], [3, -2], [2, 2], [5, 1], [5, 2], [6, 2], [6, 3], [1, 3]];
    const m = Math.round(b.mid);
    for (const [k, d] of blobs) put(b, b.torso[k] ?? -1, m + d, 'k', 'C');
    for (const i of b.lower.slice(1, 3)) for (const j of range(0, b.width)) if (rows[i][j] === 'T' && j < m) rows[i][j] = 'k';
  },
  // a sheep costume's woolly hood and body, white and cream in turn, with black ears out at the sides
  fleecy(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows, eyeRow, faceL, faceR } = b;
    for (const i of range(0, rows.length)) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && (i + j) % 2 === 0) rows[i][j] = 'Z';
    for (const j of [faceL - 2, faceL - 3]) put(b, eyeRow, j, 'k', '.CZ');
    for (const j of [faceR + 2, faceR + 3]) put(b, eyeRow, j, 'k', '.CZ');
  },
  // a fox costume's hood round the face, a white front, and a bushy tail with a white tip at the left side
  'fox-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid);
    b.torso.forEach((i, k) => { if (k >= 1) for (const j of range(m - 1, m + 2)) put(b, i, j, 'Z', 'C'); });
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) for (const [di, dj, ch] of [[0, 1, 'C'], [1, 1, 'C'], [1, 2, 'C'], [2, 1, 'C'], [2, 2, 'C'], [3, 2, 'C'], [3, 1, 'C'], [4, 2, 'Z'], [4, 1, 'Z']]) put(b, i + di, j + dj, ch, '.');
  },
  // a frog costume's green hood round the face and a pale belly
  'frog-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid);
    b.torso.forEach((i, k) => { const w = k === 0 ? -1 : k === 1 ? 1 : 2; for (const j of range(m - w, m + w + 1)) put(b, i, j, 'Z', 'C'); });
  },
  // a pig costume's hood round the face, its snout over the brow, and a curly tail at the left side
  'pig-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid), { eyeRow } = b;
    for (const [d, ch] of [[-1, 'A'], [0, 'A'], [1, 'A']]) { put(b, eyeRow - 2, m + d, ch, 'C'); put(b, eyeRow - 3, m + d, 'A', 'C'); }
    put(b, eyeRow - 2, m - 1, 'k', 'A'); put(b, eyeRow - 2, m + 1, 'k', 'A');
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) for (const [di, dj] of [[0, 1], [0, 2], [-1, 2], [-1, 1]]) put(b, i + di, j + dj, 'A', '.');
  },
  // a chicken costume's white hood round the face, a yellow beak over the brow and a red wattle under the chin
  'chicken-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid), { eyeRow, firstTop } = b;
    for (const j of [m - 1, m, m + 1]) put(b, eyeRow - 2, j, 'Z', 'C');
    put(b, eyeRow - 3, m, 'Z', 'C');
    put(b, firstTop, m, 'A', 'C'); put(b, firstTop + 1, m, 'A', 'C');
  },
  // a mouse costume's grey hood round the face, and a long thin pink tail curling at the left side
  'mouse-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) for (const [di, dj] of [[1, 1], [2, 1], [3, 2], [4, 2], [5, 2], [5, 1]]) put(b, i + di, j + dj, 'A', '.');
  },
  // a butterfly's big wings either side, over the sleeves: orange, with white spots and a black vein between the pairs
  'butterfly-wings'(b) {
    const { torso } = b, [l, r] = span(b.rows[torso[1]], 'CSAZ'), t = torso[0];
    const shape = [[t - 3, 'AA.'], [t - 2, 'wAA'], [t - 1, 'AAA'], [t, 'AwA'], [t + 1, 'AAA'], [t + 2, 'kkA'], [t + 3, 'AAA'], [t + 4, 'wAA'], [t + 5, 'AA.']];
    for (const [i, cells] of shape) [...cells].forEach((ch, k) => { if (ch === '.') return; put(b, i, l - 2 + k, ch, '.C'); put(b, i, r + 2 - k, ch, '.C'); });
  },
  // an owl costume's hood with a pale face round the face, and a speckled pale front
  'owl-hood'(b) {
    enclose(b, { shell: 'C', rim: 'Z', window: 'face' });
    const m = Math.round(b.mid);
    b.torso.forEach((i, k) => { if (k >= 1) for (const j of range(m - 2, m + 3)) put(b, i, j, (i + j) % 3 === 0 ? 'n' : 'Z', 'C'); });
  },
  // a giraffe costume's brown patches over the yellow, and its little horns on the hood
  'giraffe-patches'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && ((i % 3 === 0 && j % 3 === 1) || (i % 3 === 1 && j % 3 === 1) || (i % 3 === 1 && j % 3 === 2))) rows[i][j] = 'A';
  },
  // a cheerleader's short skirt, white at its hem
  'cheer-skirt'(b) {
    skirt(b, { knee: true });
    const hem = b.lower.filter((i) => b.rows[i].includes('C')).at(-1);
    if (hem !== undefined) for (const j of range(0, b.width)) put(b, hem, j, 'A', 'C');
  },
  // a white V on the front of a cheerleader's top
  'cheer-v'(b) { const m = Math.round(b.mid), [i0, i1, i2] = b.torso; for (const [i, d] of [[i0, 2], [i1, 1]]) { put(b, i, m - d, 'A', 'C'); put(b, i, m + d, 'A', 'C'); } put(b, i2, m, 'A', 'C'); },
  // a cheerleader's pom-poms, one in each hand
  'pom-poms'(b) {
    for (const side of ['left', 'right']) {
      const [i, j] = handOf(b, side) ?? [];
      if (i === undefined) continue;
      const out = side === 'right' ? -1 : 1;
      for (const [di, dj] of [[-1, 0], [0, 0], [1, 0], [2, 0], [0, out], [1, out], [-1, out], [0, 2 * out], [1, 2 * out], [0, -out], [1, -out]]) put(b, i + di, j + dj, 'Z', '.CS');
    }
  },
  // a donkey costume's hood round the face, a dark mane down the crown, a pale muzzle over the brow, and a pale belly
  'donkey-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid), { top, eyeRow } = b;
    for (const i of range(top - 1, eyeRow - 3)) put(b, i, m, 'A', 'C');
    for (const j of [m - 1, m, m + 1]) { put(b, eyeRow - 2, j, 'Z', 'C'); put(b, eyeRow - 3, j, 'Z', 'C'); }
    put(b, eyeRow - 2, m - 1, 'k', 'Z'); put(b, eyeRow - 2, m + 1, 'k', 'Z');
    b.torso.forEach((i, k) => { if (k >= 2) for (const j of range(m - 1, m + 2)) put(b, i, j, 'Z', 'C'); });
  },
  // a zebra costume's black stripes in chevrons down a white body, and a black mane down the crown of its hood
  'zebra-stripes'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows, top, eyeRow } = b, m = Math.round(b.mid);
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && (i + Math.abs(j - m)) % 3 === 0) rows[i][j] = 'k';
    for (const i of range(top - 1, eyeRow - 1)) put(b, i, m, 'k', 'C');
  },
  // a ghost's white sheet over the head and all: the eyes looking out of two holes, a round dark mouth, its hem in points
  'ghost-sheet'(b) {
    enclose(b, { shell: 'C', window: 'eyes' });
    const { rows, eyeRow, mouthRow, faceL, faceR } = b, m = Math.round(b.mid), outline = b.faceLetters === 'F';
    // each hole shows an eye and the skin on its outer side; the sheet covers the rest
    const eyes = range(faceL, faceR + 1).filter((j) => rows[eyeRow][j] === 'k'), holes = outline ? [] : [eyes[0] - 1, ...eyes, eyes.at(-1) + 1];
    for (const j of range(faceL, faceR + 1)) if (!holes.includes(j)) rows[eyeRow][j] = 'C';
    if (outline) { put(b, eyeRow, m - 2, 'k'); put(b, eyeRow, m + 2, 'k'); }
    for (const [i, j] of [[mouthRow, m - 1], [mouthRow, m], [mouthRow + 1, m - 1], [mouthRow + 1, m]]) put(b, i, j, 'k', 'C');
    const hem = rows.map((r, i) => (r.includes('C') ? i : -1)).filter((i) => i >= 0).at(-1);
    if (hem !== undefined) for (const j of range(0, b.width)) if (rows[hem][j] === 'C' && j % 2 === 1) rows[hem][j] = '.';
  },
  // a spider costume's hood, red eyes along its brow, and four legs out each side, bent down at the knee
  'spider-legs'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows, top, faceL, faceR } = b;
    for (const j of range(faceL, faceR + 1)) if ((j - faceL) % 2 === 0) put(b, top, j, 'A', 'C');
    for (const [k, i] of b.torso.slice(0, 4).entries()) {
      const [l, r] = span(rows[i + 1] ?? rows[i], 'CS') ?? [];
      if (l === undefined) continue;
      for (const [di, dj] of [[0, 1], [0, 2], [1, 3], [2, 3]]) { put(b, i - 1 + k + di, l - dj, 'Z', '.'); put(b, i - 1 + k + di, r + dj, 'Z', '.'); }
    }
  },
  // an alien costume's green hood, its big dark eyes on top of the head
  'alien-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { top, faceL, faceR } = b;
    for (const j of [faceL, faceL + 1, faceR - 1, faceR]) { put(b, top, j, 'k', 'C'); put(b, top + 1, j, 'k', 'C'); }
  },
  // a monkey costume's brown hood, a pale rim round the face, round ears out at the sides, a pale belly and a curling tail
  'monkey-hood'(b) {
    enclose(b, { shell: 'C', rim: 'Z', window: 'face' });
    const { eyeRow, faceL, faceR } = b, m = Math.round(b.mid);
    for (const i of [eyeRow - 1, eyeRow, eyeRow + 1]) { put(b, i, faceL - 3, 'C', '.'); put(b, i, faceR + 3, 'C', '.'); }
    put(b, eyeRow, faceL - 3, 'Z'); put(b, eyeRow, faceR + 3, 'Z');
    b.torso.forEach((i, k) => { if (k >= 2) for (const j of range(m - 1, m + 2)) put(b, i, j, 'Z', 'C'); });
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) for (const [di, dj] of [[1, 1], [2, 1], [3, 2], [2, 3], [1, 3], [0, 3]]) put(b, i + di, j + dj, 'C', '.');
  },
  // a banana costume: a yellow skin over the head and all, the face looking out, darker lines down it
  'banana-skin'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid);
    for (const i of [...b.torso, ...b.lower]) for (const j of [m - 3, m + 3]) put(b, i, j, 'A', 'CT');
  },
  // a strawberry costume: a red hood and body, pale seeds dotted over it
  'strawberry-seeds'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && (i % 2 === 0 ? j % 3 === 0 : j % 3 === 2)) rows[i][j] = 'A';
  },
  // a carrot costume: an orange hood and body, short darker ridges across it, left and right in turn
  'carrot-ridges'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (const [k, i] of [...b.torso, ...b.lower].entries()) {
      if (k % 3 !== 1) continue;
      const [l, r] = span(rows[i], 'CT') ?? [];
      if (l === undefined) continue;
      for (const j of k % 6 === 1 ? [l, l + 1, l + 2] : [r - 2, r - 1, r]) put(b, i, j, 'A', 'CT');
    }
  },
  // a pineapple costume: a golden hood and body, criss-crossed in brown
  'pineapple-skin'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && ((i + j) % 3 === 0 || (i - j + 60) % 3 === 0)) rows[i][j] = 'A';
  },
  // a cupcake costume: a hood of pink icing dripping over the shoulders, and a paper case in stripes round the body
  'cupcake-case'(b) {
    enclose(b, { shell: 'A', window: 'face' });
    const { rows } = b, [t0, t1] = b.torso;
    for (const j of range(0, b.width)) { put(b, t0, j, 'A', 'C'); if (j % 2 === 0) put(b, t1, j, 'A', 'C'); }
    for (const i of [...b.torso.slice(2), ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && j % 2 === 1) rows[i][j] = 'Z';
  },
  // a burger costume: a sesame bun for a hood, then lettuce, cheese, the burger and tomato in bands down the body, the lower bun below
  burger(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows, top, eyeRow } = b;
    for (const i of range(top - 1, eyeRow - 1)) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && (i * 2 + j) % 4 === 0) rows[i][j] = 'w';
    // on a short body the cheese and half the burger are left out
    const long = b.torso.length >= 6, bands = long ? ['Z', 'y', 'A', 'A', 'r'] : ['Z', 'A', 'r'];
    b.torso.slice(long ? 1 : 0).slice(0, bands.length).forEach((i, k) => { for (const j of range(0, b.width)) if (rows[i][j] === 'C' && !(bands[k] === 'Z' && j % 2)) rows[i][j] = bands[k]; });
  },
  // a hot dog costume: a bun round the face and body, a sausage down the front with a zigzag of mustard along it
  'hot-dog'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid);
    for (const [k, i] of [...b.torso, ...b.lower].entries()) for (const j of [m - 1, m, m + 1]) put(b, i, j, j === m - 1 + (k % 3) ? 'Z' : 'A', 'CT');
  },
  // an avocado costume: dark green skin, a pale green front, and the big brown stone in its middle
  avocado(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid), body = [...b.torso, ...b.lower.slice(0, 3)], mid = Math.floor(body.length / 2);
    body.forEach((i, k) => { const w = k === 0 || k === body.length - 1 ? 1 : 2; for (const j of range(m - w, m + w + 1)) put(b, i, j, 'Z', 'CT'); });
    for (const i of [body[mid - 1], body[mid], body[mid + 1]]) for (const j of [m - 1, m, m + 1]) put(b, i, j, 'A', 'Z');
  },
  // a fried egg costume: white all over, a round yellow yolk on the chest
  'fried-egg'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid), [, t1, t2, t3, t4] = b.torso;
    for (const [i, w] of [[t1, 1], [t2, 2], [t3, 2], [t4, 1]]) if (i !== undefined) for (const j of range(m - w, m + w + 1)) put(b, i, j, 'A', 'C');
    put(b, t2, m - 1, 'w', 'A');
  },
  // a sweetcorn costume: rows of yellow kernels, and green leaves of husk down each side
  'corn-cob'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (const i of [...b.torso, ...b.lower]) {
      for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && (i % 2 === 0 || j % 2 === 0)) rows[i][j] = 'A';
      const [l, r] = span(rows[i], 'CTA') ?? [];
      if (l !== undefined && i <= b.lower[Math.min(3, b.lower.length - 1)]) { put(b, i, l, 'Z'); put(b, i, r, 'Z'); }
    }
  },
  // a parrot costume: a red hood and body, a hooked pale beak over the brow, and wings of blue and yellow feathers at the arms
  'parrot-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { eyeRow, torso } = b, m = Math.round(b.mid), [l, r] = span(b.rows[torso[1]], 'CS'), t = torso[0];
    for (const [i, j] of [[eyeRow - 3, m - 1], [eyeRow - 3, m], [eyeRow - 2, m], [eyeRow - 2, m + 1]]) put(b, i, j, 'w', 'C');
    put(b, eyeRow - 2, m - 1, 'k', 'C');
    const shape = [[t, 'yy.'], [t + 1, 'yyy'], [t + 2, 'Ayy'], [t + 3, 'AAy'], [t + 4, 'AAA'], [t + 5, '.AA'], [t + 6, '..A']];
    for (const [i, cells] of shape) [...cells].forEach((ch, k) => { if (ch === '.') return; put(b, i, l - 1 + k, ch, '.C'); put(b, i, r + 1 - k, ch, '.C'); });
  },
  // a chick costume: a yellow hood and body, a broad orange beak over the brow
  'chick-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { eyeRow, faceL, faceR } = b;
    for (const j of range(faceL, faceR + 1)) { put(b, eyeRow - 2, j, 'A', 'C'); if (j > faceL && j < faceR) put(b, eyeRow - 3, j, 'A', 'C'); }
    put(b, eyeRow - 4, faceL + 1, 'k', 'C'); put(b, eyeRow - 4, faceR - 1, 'k', 'C');
  },
  // a raccoon costume: a grey hood, a dark mask over the eyes, a pale rim round the face, and a ringed tail at the left side
  'raccoon-hood'(b) {
    enclose(b, { shell: 'C', rim: 'Z', window: 'face' });
    const { rows, eyeRow, faceL, faceR } = b, m = Math.round(b.mid);
    for (const j of range(faceL, faceR + 1)) if (j !== m && rows[eyeRow - 1][j] === 'S') rows[eyeRow - 1][j] = 'A';
    for (const j of [faceL, faceR]) if (rows[eyeRow][j] === 'S') rows[eyeRow][j] = 'A';
    const [i, j] = handOf(b, 'left') ?? [];
    if (i !== undefined) for (const [k, [di, dj]] of [[0, 1], [1, 1], [1, 2], [2, 2], [3, 2], [3, 3], [4, 3], [5, 3]].entries()) put(b, i + di, j + dj, k % 2 ? 'A' : 'C', '.');
  },
  // a skunk costume: a black hood and body, a white stripe from the brow over the crown, and a big bushy tail edged in white up beside the left side
  'skunk-tail'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid);
    for (const i of range(b.top - 1, b.eyeRow - 1)) for (const j of [m - 1, m]) put(b, i, j, 'Z', 'C');
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const k of range(b.torso[0] - 1, i + 2)) { put(b, k, j + 1, 'C', '.'); put(b, k, j + 2, 'Z', '.'); put(b, k, j + 3, 'C', '.'); }
    for (const [di, dj] of [[-1, 2], [-1, 3], [-2, 3]]) put(b, b.torso[0] + di, j + dj, 'Z', '.');
  },
  // a squirrel costume: a red-brown hood and body, a pale belly, and a big bushy tail curling up the left side past the shoulder
  'squirrel-tail'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid);
    b.torso.forEach((i, k) => { if (k >= 1) for (const j of range(m - 1, m + 2)) put(b, i, j, 'Z', 'C'); });
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const k of range(b.top + 1, i + 2)) for (const c of [j + 1, j + 2, j + 3]) put(b, k, c, 'C', '.');
    for (const c of [j + 1, j + 2]) put(b, b.top, c, 'C', '.');
    put(b, b.top + 1, j + 1, 'A', 'C'); put(b, b.top + 2, j + 2, 'A', 'C');
  },
  // a badger costume: a grey body, and a black hood with a broad white stripe from the brow over the crown and white edges round the face
  'badger-hood'(b) {
    enclose(b, { shell: 'A', rim: 'Z', window: 'face' });
    const m = Math.round(b.mid);
    for (const i of range(b.top - 2, b.eyeRow - 1)) for (const j of [m - 1, m, m + 1]) put(b, i, j, 'Z', 'A');
  },
  // a walrus costume: a grey-brown hood, whiskers over the brow, and two long white tusks hanging down the chest
  'walrus-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { eyeRow, firstTop } = b, m = Math.round(b.mid);
    for (const j of [m - 2, m - 1, m, m + 1]) put(b, eyeRow - 2, j, 'Z', 'C');
    for (const i of range(firstTop, firstTop + 4)) for (const j of [m - 2, m + 2]) put(b, i, j, 'w', 'C');
  },
  // a dog costume: a brown hood, long floppy ears hanging at the sides, a black nose over the brow, and a pale front
  'dog-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { top, eyeRow, faceL, faceR } = b, m = Math.round(b.mid);
    for (const i of range(top, eyeRow + 4)) for (const [j, w] of [[faceL - 2, 'A'], [faceL - 3, 'A'], [faceR + 2, 'A'], [faceR + 3, 'A']]) put(b, i, j, w, '.CS');
    for (const j of [m - 1, m]) put(b, eyeRow - 2, j, 'k', 'C');
    b.torso.forEach((i, k) => { if (k >= 1) for (const j of range(m - 1, m + 2)) put(b, i, j, 'Z', 'C'); });
  },
  // a leopard costume: a golden hood and body covered in dark spots
  'leopard-spots'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (let i = b.top - 1; i <= b.end; i++) for (const j of range(0, b.width)) if ('CT'.includes(rows[i]?.[j]) && (i * 2 + j * 3) % 7 === 0) rows[i][j] = 'A';
  },
  // a watermelon costume: a green striped rind for a hood, and a red front with black seeds
  watermelon(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (let i = b.top - 1; i < b.firstTop; i++) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && j % 2 === 0) rows[i][j] = 'Z';
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j])) rows[i][j] = (i * 3 + j) % 5 === 0 && i <= b.lastTop ? 'k' : 'A';
  },
  // a pizza slice costume: a crust over the head, and cheese with round red slices of pepperoni down the front
  pizza(b) {
    enclose(b, { shell: 'Z', window: 'face' });
    const { rows } = b;
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && ((i % 4 === 1 && j % 4 === 1) || (i % 4 === 3 && j % 4 === 3))) rows[i][j] = 'A';
  },
  // a popcorn costume: a box in red and white stripes, and white popcorn heaped round the face
  popcorn(b) {
    enclose(b, { shell: 'w', window: 'face' });
    const { rows } = b;
    for (let i = b.top - 1; i < b.firstTop; i++) for (const j of range(0, b.width)) if (rows[i][j] === 'w' && (i + j) % 3 === 0) rows[i][j] = 'y';
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && j % 2 === 1) rows[i][j] = 'w';
  },
  // an ice cream costume: a pink scoop for a hood, and a wafer cone criss-crossed down the body
  'ice-cream'(b) {
    enclose(b, { shell: 'A', window: 'face' });
    const { rows } = b, [t0] = b.torso;
    for (const j of range(0, b.width)) if (rows[t0][j] === 'C' && j % 2 === 0) rows[t0][j] = 'A';
    for (const i of [...b.torso.slice(1), ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && ((i + j) % 3 === 0 || (i - j + 60) % 3 === 0)) rows[i][j] = 'Z';
  },
  // a clownfish costume: an orange hood and body with white bands edged in black, and a fin on top of the hood
  'clownfish-bands'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b, body = [...b.torso, ...b.lower], bands = [1, Math.floor(body.length / 2)];
    for (const k of bands) {
      for (const [d, ch] of [[-1, 'k'], [0, 'w'], [1, 'w'], [2, 'k']]) { const i = body[k + d]; if (i !== undefined) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j])) rows[i][j] = ch; }
    }
  },
  // a bear costume: a brown hood with round ears, a pale muzzle with a black nose over the brow, and a round pale tummy
  'bear-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { eyeRow } = b, m = Math.round(b.mid), [, t1, t2, t3, t4] = b.torso;
    for (const j of [m - 1, m]) { put(b, eyeRow - 3, j, 'Z', 'C'); put(b, eyeRow - 2, j, 'k', 'C'); }
    for (const [i, w] of [[t1, 1], [t2, 2], [t3, 2], [t4, 1]]) if (i !== undefined) for (const j of range(m - w, m + w + 1)) put(b, i, j, 'Z', 'C');
  },
  // a devil costume: a red hood and body, and a pointed tail curling up at the left side
  'devil-tail'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b, i = b.lower[1] ?? b.torso.at(-1), [, r] = span(rows[i], 'CTU') ?? [];
    if (r === undefined) return;
    for (const [di, dj, ch] of [[0, 1, 'C'], [0, 2, 'C'], [-1, 3, 'C'], [-2, 3, 'C'], [-3, 3, 'k'], [-3, 2, 'k'], [-3, 4, 'k'], [-4, 3, 'k']]) put(b, i + di, r + dj, ch, '.');
  },
  // a sunflower costume: the face in a ring of yellow petals round a brown middle, and a green stalk of a body with leaves at the arms
  sunflower(b) {
    enclose(b, { shell: 'Z', window: 'face' });
    const { top, firstTop, faceL, faceR } = b;
    const i0 = top - 2, i1 = firstTop, j0 = faceL - 3, j1 = faceR + 3;
    for (let i = i0 - 1; i <= i1 + 1; i++) for (let j = j0 - 1; j <= j1 + 1; j++) {
      if (i >= top - 1 && i <= firstTop - 1 && j >= faceL - 1 && j <= faceR + 1) continue;
      const out = i < i0 || i > i1 || j < j0 || j > j1, corner = (i <= i0 || i >= i1) && (j <= j0 || j >= j1);
      if (corner) continue;
      if (!out || (i + j) % 2 === 0) put(b, i, j, 'A', '.CTHS');
    }
    for (const i of b.torso.slice(1, 3)) { const [l, r] = span(b.rows[i], 'CS') ?? []; if (l !== undefined) { put(b, i, l - 1, 'G', '.'); put(b, i, r + 1, 'G', '.'); } }
  },
  // a cactus costume: a green hood and body with pale spines dotted over it, and a pink flower on top
  'cactus-spines'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (let i = b.top - 1; i <= b.end; i++) for (const j of range(0, b.width)) if ('CT'.includes(rows[i]?.[j]) && (i % 3 === 0) && (j % 3 === 1)) rows[i][j] = 'w';
    for (let i = b.top - 1; i <= b.end; i++) for (const j of range(0, b.width)) if ('CT'.includes(rows[i]?.[j]) && j % 3 === 2 && (i % 3 !== 0)) rows[i][j] = 'Z';
  },
  // a toadstool costume: a red cap with white spots spreading out over the head and shoulders, and a pale stalk of a body
  toadstool(b) {
    enclose(b, { shell: 'A', window: 'face' });
    const { rows, top, firstTop, faceL, faceR } = b;
    for (let i = top - 2; i <= firstTop; i++) {
      const w = Math.min(i - (top - 2), 3);
      for (let j = faceL - 2 - w; j <= faceR + 2 + w; j++) put(b, i, j, i === firstTop ? 'k' : 'A', '.CHA');
    }
    for (let i = top - 2; i < firstTop; i++) for (let j = 0; j < b.width; j++) if (rows[i]?.[j] === 'A' && (i * 2 + j) % 5 === 0) rows[i][j] = 'w';
  },
  // an apple costume: a round red body with a pale shine on one side
  'apple-shine'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid), [, t1, t2, t3] = b.torso;
    for (const [i, j] of [[t1, m - 2], [t2, m - 3], [t3, m - 3]]) put(b, i, j, 'w', 'C');
  },
  // a dragon costume: a hood spiked down the middle, a pale belly in bands, and wings spread from the shoulders
  'dragon-wings'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { torso } = b, [l, r] = span(b.rows[torso[1]], 'CS'), t = torso[0], m = Math.round(b.mid);
    const shape = [[t - 2, '..Z'], [t - 1, '.ZZ'], [t, 'ZZZ'], [t + 1, 'ZZ.'], [t + 2, 'Z..']];
    for (const [i, cells] of shape) [...cells].forEach((ch, k) => { if (ch === '.') return; put(b, i, l - 3 + k, ch, '.'); put(b, i, r + 3 - k, ch, '.'); });
    torso.forEach((i, k) => { if (k >= 1) for (const j of range(m - 1, m + 2)) put(b, i, j, k % 2 ? 'A' : 'y', 'C'); });
  },
  // an eagle costume: a white hood, a hooked yellow beak over the brow, and brown wings of feathers at the arms
  'eagle-hood'(b) {
    enclose(b, { shell: 'Z', window: 'face' });
    const { eyeRow, torso } = b, m = Math.round(b.mid), [l, r] = span(b.rows[torso[1]], 'CS'), t = torso[0];
    for (const [i, j, ch] of [[eyeRow - 3, m - 1, 'A'], [eyeRow - 3, m, 'A'], [eyeRow - 3, m + 1, 'A'], [eyeRow - 2, m, 'A'], [eyeRow - 2, m + 1, 'A'], [eyeRow - 2, m - 1, 'k']]) put(b, i, j, ch, 'Z');
    const shape = [[t, 'CC.'], [t + 1, 'CCC'], [t + 2, 'CCC'], [t + 3, '.CC'], [t + 4, '.CC'], [t + 5, '..C']];
    for (const [i, cells] of shape) [...cells].forEach((ch, k) => { if (ch === '.') return; put(b, i, l - 1 + k, ch, '.C'); put(b, i, r + 1 - k, ch, '.C'); });
  },
  // a caterpillar costume: a green body in round segments of two greens, a row of little legs down each side
  'caterpillar-segments'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b, body = [...b.torso, ...b.lower];
    body.forEach((i, k) => {
      if (Math.floor(k / 2) % 2) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j])) rows[i][j] = 'Z';
      if (k % 2 === 0 && k < b.torso.length) { const [l, r] = span(rows[i], 'CZTS') ?? []; if (l !== undefined) { put(b, i, l - 1, 'k', '.'); put(b, i, r + 1, 'k', '.'); } }
    });
  },
  // a birthday cake costume: tiers of pink icing and sponge, with drips at the top of each
  'cake-tiers'(b) {
    enclose(b, { shell: 'w', window: 'face' });
    const { rows } = b, body = [...b.torso, ...b.lower];
    body.forEach((i, k) => {
      for (const j of range(0, b.width)) {
        if (!'CT'.includes(rows[i][j])) continue;
        const band = k % 4;
        rows[i][j] = band === 0 ? 'A' : band === 1 ? (j % 2 ? 'A' : 'C') : 'C';
      }
    });
  },
  // a peacock costume: a blue hood and body, and a fan of green tail feathers with eyes behind, standing up round the shoulders
  'peacock-fan'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    // the fan runs down to the fifth row of the body, or its last on a child
    const { torso, top } = b, [l, r] = span(b.rows[torso[1]], 'CS'), low = torso[Math.min(4, torso.length - 1)], mid = torso[Math.min(2, torso.length - 1)];
    for (let i = top + 1; i <= low; i++) for (const [j0, dir] of [[l - 1, -1], [r + 1, 1]]) for (const k of [0, 1, 2]) {
      const j = j0 + dir * k;
      if (k === 2 && (i < top + 3 || i > mid)) continue;
      put(b, i, j, (i + k) % 3 === 0 ? 'Z' : 'A', '.');
    }
  },
  // a lobster costume: a red hood and body, a tail of plates down the front, and a big claw raised in each hand
  'lobster-claws'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const m = Math.round(b.mid);
    for (const [k, i] of b.torso.entries()) if (k >= 1 && k % 2 === 0) for (const j of range(m - 2, m + 3)) put(b, i, j, 'A', 'C');
    for (const side of ['left', 'right']) {
      const [i, j] = handOf(b, side) ?? [];
      if (i === undefined) continue;
      const d = side === 'left' ? 1 : -1;
      // the claw held up from the hand: a broad base, then two pincers open at the top
      for (const [di, dj] of [[0, 0], [-1, 0], [-1, d], [-2, 0], [-2, d], [-2, 2 * d], [-3, 0], [-3, 2 * d], [-4, 0], [-4, 2 * d]]) put(b, i + di, j + dj, 'C', '.CSk');
    }
  },
  // a camera held at the chest, its big round lens to the front, on a strap round the neck
  camera(b) {
    const m = Math.round(b.mid), [t0, t1] = b.torso;
    for (const [i, j] of [[t0, m - 2], [t0, m + 2], [t1, m - 2], [t1, m + 2]]) put(b, i, j, 'k', 'C');
    ['AAAAA', 'AeweA', 'AAAAA'].forEach((row, r) => [...row].forEach((ch, k) => put(b, t1 + 1 + r, m - 2 + k, ch, 'CST')));
  },
  // a tree costume: a round green crown of leaves round the face, and a brown trunk of a body with bark lines
  'tree-crown'(b) {
    enclose(b, { shell: 'A', window: 'face' });
    const { rows, top, firstTop, faceL, faceR } = b;
    for (let i = top - 3; i <= firstTop + 1; i++) {
      const edge = Math.min(i - (top - 3), firstTop + 1 - i);
      const w = Math.min(edge + 1, 3);
      for (let j = faceL - 1 - w; j <= faceR + 1 + w; j++) put(b, i, j, (i + j) % 4 === 0 ? 'Z' : 'A', '.CHA');
    }
    for (const i of [...b.torso.slice(2), ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j]) && (j + Math.floor(i / 3)) % 3 === 0) rows[i][j] = 'n';
  },
  // a rainbow costume: a hood and body in bands of the rainbow's colours, red at the top to purple at the feet
  'rainbow-bands'(b) {
    enclose(b, { shell: 'r', window: 'face' });
    const { rows } = b, body = [...b.torso, ...b.lower], bands = 'royGbp', size = Math.max(1, Math.round(body.length / 6));
    body.forEach((i, k) => { for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j])) rows[i][j] = bands[Math.min(5, Math.floor(k / size))]; });
  },
  // a daisy costume: the face in a ring of white petals round a yellow middle, and a green stalk of a body with leaves at the arms
  daisy(b) {
    enclose(b, { shell: 'Z', window: 'face' });
    const { top, firstTop, faceL, faceR } = b;
    const i0 = top - 2, i1 = firstTop, j0 = faceL - 3, j1 = faceR + 3;
    for (let i = i0 - 1; i <= i1 + 1; i++) for (let j = j0 - 1; j <= j1 + 1; j++) {
      if (i >= top - 1 && i <= firstTop - 1 && j >= faceL - 1 && j <= faceR + 1) continue;
      const out = i < i0 || i > i1 || j < j0 || j > j1, corner = (i <= i0 || i >= i1) && (j <= j0 || j >= j1);
      if (corner) continue;
      if (!out || (i + j) % 2 === 0) put(b, i, j, 'A', '.CTHS');
    }
    for (const i of b.torso.slice(1, 3)) { const [l, r] = span(b.rows[i], 'CS') ?? []; if (l !== undefined) { put(b, i, l - 1, 'G', '.'); put(b, i, r + 1, 'G', '.'); } }
  },
  // a chips costume: a red carton for a body, and golden chips standing up round the face
  'chips-carton'(b) {
    enclose(b, { shell: 'A', window: 'face' });
    const { rows, top, firstTop, faceL, faceR } = b;
    for (let i = top - 1; i < firstTop; i++) for (const j of range(0, b.width)) if (rows[i][j] === 'A' && j % 2 === 1) rows[i][j] = 'Z';
    for (let j = faceL - 1; j <= faceR + 1; j += 2) { put(b, top - 2, j, 'A', '.'); if ((j - faceL + 1) % 4 === 0) put(b, top - 3, j, 'A', '.'); }
  },
  // a bunch of grapes costume: a purple body covered in round grapes, a green hood like a stalk
  'grape-bunch'(b) {
    enclose(b, { shell: 'Z', window: 'face' });
    const { rows } = b;
    // each grape two by two, pale, the gaps between them dark
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j])) rows[i][j] = i % 3 !== 0 && (j + (Math.floor(i / 3) % 2) * 2 + 1) % 3 !== 0 ? 'A' : 'C';
  },
  // a costume of the Earth: a blue hood and body, the sea, with green and brown land on it and white at the poles
  'earth-land'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (let i = b.top - 1; i <= b.end; i++) for (const j of range(0, b.width)) {
      if (!'CT'.includes(rows[i]?.[j])) continue;
      if (i === b.top - 1) rows[i][j] = 'w';
      else if (((i >> 1) * 7 + (j >> 1) * 5) % 9 < 3) rows[i][j] = (i + j) % 5 === 0 ? 'A' : 'Z';
    }
  },
  // the Statue of Liberty's torch held up in the right hand, its flame gold and orange
  'liberty-torch'(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const di of range(0, 6)) put(b, i - di, j - 1, di < 4 ? 'A' : 'y', '.');
    put(b, i - 6, j - 1, 'o', '.'); put(b, i - 5, j - 2, 'y', '.'); put(b, i - 5, j, 'y', '.');
  },
  // a short dress with a swinging fringe of gold at its skirt, and a long string of pearls
  fringe(b) {
    const { rows } = b, m = Math.round(b.mid);
    for (const i of b.lower) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && (i + j) % 2 === 0) rows[i][j] = 'A';
    b.torso.slice(0, 4).forEach((i, k) => { put(b, i, m - 2 + Math.min(k, 2), 'w', 'CA'); put(b, i, m + 2 - Math.min(k, 2), 'w', 'CA'); });
  },
  // a mime's top in black and white stripes, white gloves, and a red scarf at the neck
  'mime-stripes'(b) {
    const { rows } = b, m = Math.round(b.mid);
    for (const i of b.torso) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && i % 2 === 1) rows[i][j] = 'k';
    for (const j of [m - 1, m, m + 1]) put(b, b.torso[0], j, 'r', 'Ck');
    put(b, b.torso[1], m + 1, 'r', 'Ck');
  },
  // a grim reaper's scythe held in the right hand: a long dark pole up past the head, its curved blade at the top
  scythe(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1, tip = Math.max(0, b.top - 2);
    for (let r = tip; r <= i + 2; r++) put(b, r, c, 'n', '.');
    for (const [r, k] of [[tip, 1], [tip, 2], [tip, 3], [tip + 1, 4], [tip + 2, 5]]) put(b, r, c + k, 'e', '.');
  },
  // the Swiss Guard's stripes: the top, the sleeves and the breeches in bands of blue, yellow and red
  'guard-stripes'(b) {
    const { rows } = b;
    for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j])) rows[i][j] = 'CCAAZ'[j % 5];
  },
  // a skirt of long green leaves to the knee: an outline has no skirt of its own, so its legs to the knee are the leaves
  'grass-skirt'(b) {
    const { rows } = b, outline = b.faceLetters === 'F', knee = b.lower.slice(0, Math.ceil(b.lower.length / 2));
    for (const i of b.lower) for (const j of range(0, b.width)) if (rows[i][j] === 'C' || (outline && knee.includes(i) && rows[i][j] === 'T')) rows[i][j] = j % 2 ? 'g' : 'G';
  },
  // a garland of flowers round the neck, and a flower behind one ear
  lei(b) {
    const m = Math.round(b.mid), [i0, i1] = b.torso, flowers = 'AyAwAyA';
    for (const [k, j] of range(m - 3, m + 4).entries()) put(b, Math.abs(j - m) <= 1 ? i1 : i0, j, flowers[k], 'CS');
    put(b, b.eyeRow - 1, b.faceL - 1, 'A', 'H.'); put(b, b.eyeRow - 2, b.faceL - 1, 'y', 'H.');
  },
  // an ao dai's long tunic, on down the front over the trousers nearly to the ankles, open at the sides
  'ao-dai'(b) {
    const m = Math.round(b.mid), long = b.lower.slice(0, Math.ceil(b.lower.length * 0.7));
    for (const i of long) for (const j of range(m - 2, m + 3)) put(b, i, j, 'C', '.T');
  },
  // a basket held in the left hand, a white cloth over what is in it
  basket(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const [r, c] of [[i - 1, j - 1], [i - 1, j], [i, j - 2], [i, j + 1]]) put(b, r, c, 'n', '.');
    for (const c of range(j - 2, j + 2)) { put(b, i + 1, c, 'w', '.CS'); put(b, i + 2, c, 'n', '.CS'); put(b, i + 3, c, 'n', '.CS'); }
  },
  // Cupid's arrow across the bow, its head a red heart beyond the bow where a person's rows have room for it
  'heart-arrow'(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const dj of range(-2, 4)) put(b, i - 1, j + dj, 'n', '.CS');
    for (const [di, dj] of [[-2, 4], [-2, 6], [-1, 4], [-1, 5], [-1, 6], [0, 5]]) put(b, i + di, j + dj, 'r', '.');
  },
  // a hedgehog costume: a hood of brown spines standing out all round it, and a pale front
  'hedgehog-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b, m = Math.round(b.mid);
    for (const i of range(0, b.firstTop + 2)) {
      for (const j of range(0, b.width)) if (rows[i][j] === 'C' && (i + j) % 2 === 0) rows[i][j] = 'N';
      const [l, r] = span(rows[i], 'CN') ?? [];
      if (l !== undefined && i % 2 === 0) { put(b, i, l - 1, 'N', '.'); put(b, i, r + 1, 'N', '.'); }
    }
    const top = rows.findIndex((r) => r.includes('C') || r.includes('N')), [l, r] = span(rows[top], 'CN') ?? [];
    if (l !== undefined) for (let j = l; j <= r; j += 2) put(b, top - 1, j, 'N', '.');
    b.torso.slice(1).forEach((i) => { for (const j of range(m - 2, m + 3)) put(b, i, j, 'A', 'C'); });
  },
  // a candle costume: the head and body in its wax, drips of white wax running down from the top
  'candle-wax'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b, top = rows.findIndex((r) => r.includes('C')), [l, r] = span(rows[top], 'C') ?? [];
    if (l === undefined) return;
    for (const j of range(l, r + 1)) put(b, top, j, 'w', 'C');
    for (const [j, long] of [[l, 3], [l + 2, 1], [r - 1, 2], [r, 4]]) for (const i of range(top, top + long + 1)) put(b, i, j, 'w', 'C');
  },
  // Medusa's hair of green snakes, some of them reaching out from her head
  'snake-hair'(b) {
    const { rows, top, faceL, faceR } = b;
    for (const i of range(0, b.firstTop)) for (const j of range(0, b.width)) if (rows[i][j] === 'H' && !moustache(b, i, j)) rows[i][j] = (i + j) % 2 ? 'g' : 'G';
    for (const [i, j, ch] of [[top - 1, faceL, 'g'], [top - 2, faceL - 1, 'y'], [top - 1, faceR, 'g'], [top - 2, faceR + 1, 'y'], [top - 2, Math.round(b.mid), 'G'], [top - 3, Math.round(b.mid) + 1, 'y'], [b.eyeRow, faceL - 2, 'g'], [b.eyeRow - 1, faceL - 3, 'y'], [b.eyeRow, faceR + 2, 'g'], [b.eyeRow - 1, faceR + 3, 'y']]) put(b, i, j, ch, '.');
  },
  // a jackal's hood, black, and a short white kilt below it
  'anubis-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (const i of b.lower.slice(0, Math.ceil(b.lower.length / 2))) for (const j of range(0, b.width)) if (rows[i][j] === 'C') rows[i][j] = 'w';
  },
  // a thunderbolt held up in the right hand, zigzagging above it
  thunderbolt(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const c = j - 1;
    for (const [di, dj] of [[-1, 0], [-2, 0], [-2, -1], [-3, -1], [-4, -1], [-4, 0], [-5, 0], [-6, 0], [-6, -1], [-7, -1]]) put(b, i + di, c + dj, 'y', '.');
  },
  // a trident in the right hand: a gold staff with three prongs above the head
  trident(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    // its prongs below the crown of the head, so a hat is still put on the head's middle
    const c = j - 1, top = b.top + 5;
    for (const k of range(top, b.end + 1)) put(b, k, c, 'A', '.CSk');
    for (const dj of [-2, -1, 1, 2]) put(b, top, c + dj, 'A', '.');
    for (const dj of [-2, 0, 2]) { put(b, top - 1, c + dj, 'A', '.'); put(b, top - 2, c + dj, 'A', '.'); }
  },
  // a bull's hood, and the curl of hair between its horns
  'bull-hood'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b, top = rows.findIndex((r) => r.includes('C')), m = Math.round(b.mid);
    for (const j of [m - 1, m, m + 1]) put(b, top + 1, j, 'N', 'C');
  },
  // a traffic cone costume: orange, with white bands round it
  'cone-bands'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (const i of [b.torso[2], b.torso[3], b.lower[1]].filter((i) => i !== undefined)) for (const j of range(0, b.width)) if ('CT'.includes(rows[i][j])) rows[i][j] = 'w';
  },
  // a hood in the costume's colour, nothing more: what it is is in its hat
  'plain-hood'(b) { enclose(b, { shell: 'C', window: 'face' }); },
  // an aubergine costume: a purple hood and body with a pale shine down one side
  'aubergine-shine'(b) {
    enclose(b, { shell: 'C', window: 'face' });
    const { rows } = b;
    for (const i of [...b.torso, ...b.lower.slice(0, 3)]) { const [l] = span(rows[i], 'CT') ?? []; if (l !== undefined) put(b, i, l + 1, 'p', 'CT'); }
  },
  // an hourglass held up in the left hand, sand in its lower half
  hourglass(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const c = j + 2;
    for (const [di, row] of [[-5, 'nnn'], [-4, 'kwk'], [-3, '.y.'], [-2, 'kyk'], [-1, 'nnn']]) [...row].forEach((ch, k) => { if (ch !== '.') put(b, i + di, c - 1 + k, ch, '.CS'); });
    put(b, i, j + 1, 'n', '.CS');
  },
  // a round shield on the left arm painted with the Union flag: a red cross edged in white on blue
  'union-shield'(b) {
    const { torso } = b, [, r] = span(b.rows[torso[2] ?? b.lastTop], 'CSA') ?? [];
    if (r === undefined) return;
    const top = torso[1] ?? b.lastTop;
    const shield = ['..kkk..', '.kwrwk.', 'kbwrwbk', 'krrrrrk', 'kbwrwbk', '.kwrwk.', '..kkk..'];
    shield.forEach((line, i) => [...line].forEach((ch, j) => { if (ch !== '.') put(b, top + i, r - 3 + j, ch); }));
  },
  // the Queen of Hearts' dress: a black bodice with a red heart on it, and white hearts on the red skirt
  'heart-dress'(b) {
    const { rows } = b, m = Math.round(b.mid), [wl, wr] = b.waist;
    for (const i of b.torso.slice(1)) for (const j of range(wl, wr + 1)) if (rows[i][j] === 'C') rows[i][j] = 'k';
    const [, h1, h2, h3] = b.torso;
    for (const [i, js] of [[h1, [m - 1, m + 1]], [h2, [m - 1, m, m + 1]], [h3, [m]]]) if (i !== undefined) for (const j of js) put(b, i, j, 'r', 'k');
    for (const [k, i] of b.lower.entries()) if (k % 3 === 1) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && (j + k) % 4 === 0) { put(b, i, j, 'w', 'C'); put(b, i - 1, j - 1, 'w', 'C'); put(b, i - 1, j + 1, 'w', 'C'); }
  },
  // Alice's hair: golden, with a black band across it near the top, the hair golden either side
  'alice-band'(b) {
    const { rows } = b;
    const hair = range(0, b.firstTop).filter((i) => rows[i].includes('H'));
    for (const i of hair) for (const j of range(0, b.width)) if (rows[i][j] === 'H' && !moustache(b, i, j)) rows[i][j] = 'y';
    const band = hair[1] ?? hair[0], gold = band === undefined ? [] : range(0, b.width).filter((j) => rows[band][j] === 'y');
    for (const j of gold.slice(1, -1)) rows[band][j] = 'k';
  },
  // a wide white grin across the face
  grin(b) { const { mouthRow, faceL, faceR } = b; for (const j of range(faceL + 1, faceR)) put(b, mouthRow, j, 'w', 'SRk'); put(b, mouthRow - 1, faceL, 'k', 'S'); put(b, mouthRow - 1, faceR, 'k', 'S'); },
  // a sceptre in the left hand, a red heart at its top
  'heart-sceptre'(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const c = j + 1, top = b.firstTop - 1;
    for (const k of range(top, i + 3)) put(b, k, c, 'y', '.CSk');
    for (const [di, dj] of [[-2, -1], [-2, 1], [-1, -1], [-1, 0], [-1, 1], [0, 0]]) put(b, top + di - 1, c + dj, 'r', '.');
  },
  // a white teacup on its saucer, held out in the left hand
  teacup(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const dj of [0, 1, 2]) { put(b, i - 1, j + dj, 'w', '.'); put(b, i - 2, j + dj, 'w', '.'); }
    put(b, i - 2, j + 3, 'w', '.');
    for (const dj of [-1, 0, 1, 2, 3]) put(b, i, j + dj, 'e', '.CS');
  },
  // a gold pocket watch on its chain, held up in the left hand
  'pocket-watch'(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const [di, dj, ch] of [[-1, 1, 'y'], [-2, 0, 'y'], [-2, 1, 'w'], [-2, 2, 'y'], [-3, 1, 'y'], [-4, 1, 'k']]) put(b, i + di, j + dj, ch, '.');
  },
  // a skull held up in the left hand, in front of the body
  skull(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const [di, row] of [[-4, '.www.'], [-3, 'wwwww'], [-2, 'wkwkw'], [-1, 'wwwww'], [0, '.wkw.']]) [...row].forEach((ch, k) => { if (ch !== '.') put(b, i + di, j - 4 + k, ch, '.CSk'); });
  },
  // a tin suit: grey, rivets down the front, and a red heart on the chest
  'tin-suit'(b) {
    const m = Math.round(b.mid), [, t1, t2] = b.torso;
    for (const i of b.torso.slice(3)) put(b, i, m, 'e', 'C');
    for (const [i, js] of [[t1, [m - 1, m + 1]], [t2, [m]]]) if (i !== undefined) for (const j of js) put(b, i, j, 'r', 'C');
  },
  // a cat's whiskers out from the cheeks over the hood
  whiskers(b) { const { mouthRow, faceL, faceR } = b; for (const i of [mouthRow - 1, mouthRow]) { put(b, i, faceL - 1, 'k', 'CH'); put(b, i, faceR + 1, 'k', 'CH'); } },
  // a gingham dress: small checks of the dress's colour and white, top to hem
  gingham(b) { for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if (b.rows[i][j] === 'C' && (i + j) % 2 === 0) b.rows[i][j] = 'w'; },
  // two bunches of hair either side of the face, tied with ribbons of the outfit's own colour; the outline has no hair to tie
  bunches(b) {
    const { eyeRow, faceL, faceR } = b;
    if (b.faceLetters === 'F') return;
    for (const [j, s] of [[faceL - 2, -1], [faceR + 2, 1]]) { put(b, eyeRow + 1, j, 'C', '.'); for (const di of [2, 3, 4]) put(b, eyeRow + di, j + (di > 2 ? s : 0), 'H', '.'); }
  },
  // a tunic's hem cut in points over the legs
  'pointed-hem'(b) { const i = b.lastTop + 1, m = Math.round(b.mid); for (const j of range(0, b.width)) if ('TS'.includes(b.rows[i]?.[j]) && Math.abs(j - m) % 2 === 1) put(b, i, j, 'C'); },
  // a long nose out from the middle of the face to one side; the outline has no face to wear it on
  'long-nose'(b) {
    if (b.faceLetters === 'F') return;
    const { eyeRow, faceR } = b;
    for (const j of range(faceR + 1, faceR + 5)) put(b, eyeRow + 1, j, 'S');
  },
  // an oil can held out in the left hand, its long spout up
  'oil-can'(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const di of [-1, 0, 1]) for (const dj of [0, 1, 2]) put(b, i + di, j + dj, di === -1 && dj === 1 ? 'k' : 'e', '.CS');
    for (const [di, dj] of [[-2, 2], [-3, 3], [-4, 4]]) put(b, i + di, j + dj, 'k', '.');
  },
  // a small dagger at the belt, its silver blade down
  dagger(b) { const m = Math.round(b.mid), i = b.lastTop; put(b, i, m + 2, 'n', 'CA'); put(b, i + 1, m + 2, 'e', 'CTS'); put(b, i + 2, m + 2, 'e', 'TS'); },
  // a brass oil lamp held out in the left hand, its spout to the side and a curl of smoke above
  'oil-lamp'(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    for (const [di, dj] of [[0, 0], [0, 1], [0, 2], [-1, 1], [-1, 2], [-1, 3], [-2, 4], [0, -1]]) put(b, i + di, j + dj, 'y', '.CS');
    for (const [di, dj] of [[-3, 4], [-4, 3], [-5, 4]]) put(b, i + di, j + dj, 'e', '.');
  },
  // white shirt sleeves under a waistcoat
  'shirt-sleeves'(b) { for (const [i, j] of b.arms) if (!b.hands.some(([hi, hj]) => hi === i && hj === j)) put(b, i, j, 'w'); },
  // a tie-dyed top in rings of bright colours
  'tie-dye'(b) {
    const { rows } = b, m = b.mid, c = b.torso[Math.floor(b.torso.length / 2)];
    for (const i of b.torso) for (const j of range(0, b.width)) if (rows[i][j] === 'C') rows[i][j] = 'yopbg'[Math.round(Math.hypot(i - c, (j - m) * 0.8)) % 5];
  },
  // a peace sign hanging on a cord at the chest
  'peace-sign'(b) {
    const m = Math.round(b.mid), [, i1, i2, i3] = b.torso;
    for (const [i, j] of [[i1, m - 1], [i1, m], [i1, m + 1], [i2, m - 1], [i2, m + 1], [i3, m - 1], [i3, m], [i3, m + 1]]) put(b, i, j, 'w');
    put(b, i2, m, 'w');
  },
  // a hanbok: a short jacket with a white collar band and a long red ribbon tied at the chest, over a full skirt from high on the chest
  hanbok(b) {
    const { rows } = b, m = Math.round(b.mid), [l, r] = b.waist;
    for (const [k, i] of b.torso.entries()) if (k >= 3) for (const j of range(l, r + 1)) if (rows[i][j] === 'C') rows[i][j] = 'Z';
    for (const i of [...b.lower, b.shoes].filter((i) => rows[i])) for (const j of range(0, b.width)) if (rows[i][j] === 'C') rows[i][j] = 'Z';
    const [t0, t1, t2] = b.torso;
    put(b, t0, m - 1, 'w', 'C'); put(b, t0, m, 'w', 'C'); put(b, t1, m, 'w', 'C'); put(b, t1, m + 1, 'w', 'C');
    put(b, t2, m + 1, 'A', 'CZ'); put(b, t2, m + 2, 'A', 'CZ');
    for (const i of [...b.torso.slice(3), ...b.lower.slice(0, 2)]) put(b, i, m + 1, 'A', 'CZ');
  },
  // a whistle on a cord round the neck
  whistle(b) {
    const m = Math.round(b.mid), [t0, t1, t2] = b.torso;
    put(b, t0, m - 1, 'k', 'C'); put(b, t0, m + 1, 'k', 'C'); put(b, t1, m, 'k', 'C'); put(b, t2, m, 'e', 'C'); put(b, t2, m + 1, 'e', 'C');
  },
  // a brown suede waistcoat, open down the front, with a fringe hanging from its hem
  'fringe-vest'(b) {
    const { rows } = b, m = Math.round(b.mid);
    for (const i of b.torso) { const [l, r] = span(rows[i], 'CSopbgy') ?? []; if (l === undefined) continue; for (const j of [l, l + 1, r - 1, r]) if (Math.abs(j - m) >= 2) put(b, i, j, 'n', 'Copbgy'); }
    const last = b.lastTop, [l, r] = span(rows[last], 'nCopbgy') ?? [];
    if (l !== undefined) for (const j of range(l, r + 1)) if (Math.abs(j - m) >= 2 && (j - l) % 2 === 0) put(b, last + 1, j, 'n', 'T');
  },
  // a big black pompom on the toe of each shoe
  pompoms(b) {
    if (b.shoes < 0) return;
    for (const [a, z] of runs(b.rows[b.shoes], 'U')) put(b, b.shoes, Math.round((a + z) / 2), 'k');
  },
  // trousers that flare out wide at the bottom
  flares(b) {
    const { rows } = b, i = rows.findLastIndex((r) => r.includes('T'));
    if (i < 0) return;
    for (const [a, z] of runs(rows[i], 'T')) { put(b, i, a - 1, 'T', '.'); put(b, i, z + 1, 'T', '.'); }
  },
  // flowers worn round the hair
  'flower-band'(b) {
    const i = b.top + 1, [l, r] = span(b.rows[i], 'HSF') ?? [];
    if (l === undefined) return;
    for (const j of range(l, r + 1)) put(b, i, j, 'rywp'[(j - l) % 4]);
  },
  // sleeves in the accent colour, as a baseball jersey's
  raglan(b) { for (const [i, j] of b.arms) if (!b.hands.some(([hi, hj]) => hi === i && hj === j)) put(b, i, j, 'A', 'C'); },
  // a fustanella: a short white kilt in many pleats, and white stockings below it
  pleats(b) {
    const { rows } = b;
    for (const i of b.lower) for (const j of range(0, b.width)) { if (rows[i][j] === 'C' && j % 2) rows[i][j] = 'e'; if (rows[i][j] === 'S') rows[i][j] = 'w'; }
  },
  // the long black tassel of a cap, hanging down beside the head
  tassel(b) { const { top, firstTop, faceR } = b; for (const i of range(top + 1, firstTop)) put(b, i, faceR + 2, 'k', '.'); put(b, firstTop, faceR + 2, 'k', '.'); },
  // a thin wooden baseball bat held up over the shoulder in the right hand
  'baseball-bat'(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const k of range(1, 10)) put(b, i - k, j - 1, k < 3 ? 'k' : 'n', '.');
  },
  // a big brown baseball glove on the left hand, a white ball in it
  mitt(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    ['nn.', 'nwn', 'nnn', '.n.'].forEach((row, r) => [...row].forEach((ch, k) => { if (ch !== '.') put(b, i - 2 + r, j - 1 + k, ch, '.SC'); }));
  },
  // a snooker cue held upright in the right hand, pale wood with a dark butt and a blue chalked tip, and a red ball in the left hand
  cue(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const k of range(-3, 11)) put(b, i - k, j - 1, k < 1 ? 'N' : k > 9 ? 'w' : 'c', '.CSH');
    put(b, i - 11, j - 1, 'b', '.H');
    const [i2, j2] = handOf(b, 'left') ?? [];
    if (i2 !== undefined) for (const [di, dj] of [[0, 1], [-1, 1], [0, 2], [-1, 2]]) put(b, i2 + di, j2 + dj, 'r', '.');
  },
  // a lifeguard's ring, orange with white bands, hanging from the right hand
  'life-ring'(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    ['.owo.', 'o...o', 'w...w', 'o...o', '.owo.'].forEach((row, r) => [...row].forEach((ch, k) => { if (ch !== '.') put(b, i + r - 1, j - 2 + k, ch); }));
  },
  // a sprig of holly, two green leaves and red berries, on the hair
  'holly-bun'(b) {
    const m = Math.round(b.mid), i = b.top;
    put(b, i, m - 2, 'g'); put(b, i, m + 2, 'g'); put(b, i, m - 1, 'r'); put(b, i, m + 1, 'r');
  },
  // little gold-rimmed glasses
  specs(b) {
    if (b.faceLetters === 'F') return;
    const m = Math.round(b.mid), i = b.eyeRow;
    for (const j of [m - 2, m, m + 2]) put(b, i, j, 'y', 'SH');
  },
  // grey hair put up in a round bun
  'hair-bun'(b) {
    const { rows, top } = b, m = Math.round(b.mid);
    for (const i of range(0, b.firstTop)) for (const j of range(0, b.width)) if (rows[i][j] === 'H' && !moustache(b, i, j)) rows[i][j] = 'e';
    for (const i of [top - 1, top - 2]) for (const j of [m - 1, m, m + 1]) put(b, i, j, 'e', '.');
  },
  // a skating dress: a sparkling neckline, a stone here and there, and a pale hem
  'skate-dress'(b) {
    const m = Math.round(b.mid), [t0, t1, t2] = b.torso;
    for (const d of [-2, -1, 1, 2]) put(b, d % 2 ? t1 : t0, m + d, 'A', 'C');
    put(b, t2, m, 'A', 'C');
    const hem = b.lower.filter((i) => b.rows[i].includes('T')).at(-1);
    if (hem !== undefined && b.legs.length) for (const j of range(0, b.width)) put(b, hem, j, 'A', 'T');
  },
  // a skater's arms: the right one held out, the left one up over the head
  'skater-pose'(b) {
    if (b.faceLetters === 'F') return;
    const { rows, firstTop, waist: [l, r] } = b, [, jr] = handOf(b, 'right') ?? [], [, jl] = handOf(b, 'left') ?? [];
    if (jr === undefined) return;
    for (const i of b.torso.slice(2)) for (const j of range(0, b.width)) if ((j < l || j > r) && 'CS'.includes(rows[i][j])) rows[i][j] = '.';
    for (const i of b.lower) for (const j of [jr, jl]) if (rows[i][j] === 'S' && (j < l - 1 || j > r + 1)) rows[i][j] = '.';
    const i = firstTop + 1;
    for (const j of range(jr - 3, l)) put(b, i, j, j === jr - 3 ? 'S' : 'C', '.CS');
    for (const [k, c] of [[0, jl], [1, jl + 1], [2, jl + 1], [3, jl + 1], [4, jl + 1], [5, jl + 1], [6, jl]]) put(b, i - k, c, k === 6 ? 'S' : 'C', '.CSH');
  },
  // white ice skates, a steel blade standing under each boot, on a strip of ice
  'ice-skates'(b) {
    const { rows, end, shoes } = b;
    if (shoes < 0) return;
    const feet = runs(rows[shoes], b.faceLetters === 'F' ? 'k' : 'U'), high = b.lower.length >= 6;
    for (const [a, z] of feet) {
      for (const j of range(a, z + 1)) { for (const k of high ? [4, 3] : [2]) if (rows[end - k][j] !== '.') rows[end - k][j] = 'w'; put(b, end, j, 'e'); }
      if (high) for (const j of range(a, z + 1)) { put(b, end - 2, j, 'w'); put(b, end - 1, j, j === a || j === z ? 'e' : '.'); }
      else for (const j of range(a, z + 1)) put(b, end - 1, j, 'w');
      put(b, end, a - 1, 'e', '.');
    }
    for (const j of range(0, b.width)) put(b, end, j, 't', '.');
  },
  // swimming goggles over the eyes: two pale blue lenses in dark rims, and the strap round the head
  'swim-goggles'(b) {
    const { eyeRow: i, faceL, faceR } = b, m = Math.round(b.mid);
    for (const [dj, ch] of [[-3, 'k'], [-2, 't'], [-1, 't'], [0, 'k'], [1, 't'], [2, 't'], [3, 'k']]) put(b, i, m + dj, ch);
    put(b, i, faceL - 1, 'k', '.'); put(b, i, faceR + 1, 'k', '.');
  },
  // a swimming cap close to the head, down to the brow and over the ears, all the hair tucked away under it
  'swim-cap'(b) {
    const { rows, eyeRow, faceL, faceR } = b;
    for (const i of range(0, b.firstTop + 2)) for (const j of range(0, b.width)) if (rows[i][j] === 'H' && !moustache(b, i, j)) rows[i][j] = i >= b.firstTop ? 'C' : '.';
    for (const [up, inset] of [[1, 0], [2, 0], [3, 1], [4, 2]]) for (const j of range(faceL + inset, faceR + 1 - inset)) put(b, eyeRow - up, j, 'A');
    for (const j of range(faceL, faceR + 1)) put(b, eyeRow - 1, j, 'Z', 'A');
  },
  // the water of a pool round the shins, its waves tipped with white
  'pool-water'(b) {
    const { end, width: w } = b, i = b.lower.length >= 6 ? end - 2 : end - 1;
    for (const k of range(i, end + 1)) for (const j of range(0, w)) put(b, k, j, k === i ? 'wtbbt'[j % 5] : (j + 2 * k) % 5 === 0 ? 't' : 'b');
    for (const j of range(0, w)) if (j % 5 === 0) put(b, i - 1, j, 'w', '.');
  },
  // a bicycle in front of the legs, seen from the side: wheels, the frame between them, the saddle and the handlebars; a smaller one for a child
  bicycle(b) {
    const { end, width: w, lower } = b;
    if (lower.length < 3) return;
    const lines = lower.length >= 6
      ? ['............kkkk.', '..nnnn.......Z..k', '....ZZZZZZZZZZ...', '....Z.......ZZ...', '.eee.Z.....Z.eee.', 'e...eZ...ZZ.eZ..e', 'e.ZZZZZkk...e.Z.e', 'e...e...k...e...e', '.eee...kk....eee.']
      : ['..........kkk..', '..nnn......Z...', '....ZZZZZZZZ...', '.eee.Z...Z.eee.', 'e...eZ.ZZ.eZ..e', 'e.ZZZZk...e.Z.e', 'e...e.k...e...e', '.eee.......eee.'];
    stamp(b, end - lines.length + 1, Math.floor((w - lines[0].length) / 2), lines);
  },
  // a food delivery box on the back of a bicycle, a burger painted on its side
  'rack-box'(b) {
    if (b.lower.length >= 6) stamp(b, b.end - 14, 0, ['wwwwwww', 'wAAAAAw', 'wAoooAw', 'wAgggAw', 'wANNNAw', 'wAoooAw', 'wwwwwww']);
    else if (b.lower.length >= 3) stamp(b, b.end - 10, 0, ['wwwww', 'wooow', 'wgggw', 'wNNNw', 'wwwww']);
  },
  // a parking ticket held up in the right hand: white paper with print on it
  'parking-ticket'(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    stamp(b, i - 5, j - 2, ['wwww', 'wkkw', 'wwww', 'wkkw', 'wwww'], b.faceLetters === 'F' ? '.CkA' : '.CSA');
  },
  // a parking meter on its post at the left side: a round-topped grey head with a window and a coin slot
  'parking-meter'(b) {
    const j = b.width - 5, i = Math.max(b.firstTop, b.end - 13);
    stamp(b, i, j, ['.eee.', 'ewwwe', 'ewrwe', 'eeeee', 'eekee', '.eee.']);
    for (const k of range(i + 6, b.end + 1)) stamp(b, k, j, ['..e..']);
    stamp(b, b.end, j, ['.eee.']);
  },
  // an ice cream cone held up in the left hand: a pink scoop, a cherry on it, and a golden wafer cone
  'big-cone'(b) {
    const [i, j] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    stamp(b, i - 6, j - 2, ['..r..', '.AAA.', 'AAAAA', 'yoyoy', '.yoy.', '..y..'], b.faceLetters === 'F' ? '.Ck' : '.CSH');
  },
  // an ice cream cart in front of the legs: a white counter over a pink side with a cone painted on it, on two wheels
  'ice-cream-cart'(b) {
    const { end, width: w } = b, i = Math.max(b.lastTop, end - 8), m = Math.round(b.mid);
    if (end - i < 3) return;
    for (const k of range(i, end)) for (const j of range(0, w)) put(b, k, j, k === i ? 'w' : 'A');
    for (const j of range(0, w)) put(b, end, j, '.');
    stamp(b, i + 1, m - 2, ['.www.', 'wwwww', '.yyy.', '..y..'].slice(0, end - i - 1));
    for (const j of [1, w - 5]) stamp(b, end - 2, j, ['.kk.', 'kwwk', '.kk.']);
  },
  // a matador's short jacket, gold over the shoulders and down its fronts, a white shirt, a gold stripe down each leg, and pink stockings below the knee
  'suit-of-lights'(b) {
    const { rows } = b, m = Math.round(b.mid), [t0, t1] = b.torso;
    for (const i of [t0, t1]) for (const j of range(0, b.width)) if (rows[i][j] === 'C' && Math.abs(j - m) >= 2) rows[i][j] = 'A';
    for (const i of b.torso) { put(b, i, m - 2, 'A', 'C'); put(b, i, m + 2, 'A', 'C'); for (const j of [m - 1, m, m + 1]) put(b, i, j, 'w', 'C'); put(b, i, m, 'k', 'w'); }
    for (const i of b.lower) { const [l, r] = span(rows[i], 'T') ?? []; if (l !== undefined) { put(b, i, l, 'A', 'T'); put(b, i, r, 'A', 'T'); } }
    for (const i of b.lower) for (const j of range(0, b.width)) if (rows[i][j] === 'w') rows[i][j] = 'Z';
  },
  // a thin white veil falling from a tall hat, down behind the hair to the waist
  'long-veil'(b) {
    const c = b.faceR + (b.rows[b.eyeRow][b.faceR + 1] === 'H' && b.rows[b.eyeRow][b.faceR + 2] === 'H' ? 3 : 2);
    for (const i of range(b.eyeRow - 1, b.lastTop + 1)) for (const j of [c, c + 1]) put(b, i, j + (i > b.firstTop ? 1 : 0), 'w', '.');
  },
  // a sleeveless Nehru waistcoat over a kurta: a stand-up collar, buttoned down the front
  'nehru-waistcoat'(b) {
    const m = Math.round(b.mid), [l, r] = b.waist;
    for (const i of b.torso) for (const j of range(l, r + 1)) put(b, i, j, 'A', 'C');
    for (const j of [m - 1, m + 1]) put(b, b.torso[0], j, 'w', 'A');
    b.torso.forEach((i, k) => { if (k % 2) put(b, i, m, 'y', 'A'); });
  },
  // a gold jewel on the forehead, hanging from the parting
  tikka(b) { const m = Math.round(b.mid); put(b, b.eyeRow - 1, m, 'y', 'S'); put(b, b.eyeRow - 2, m, 'y', 'SH'); },
  // a full skirt in bands of bright colour, gold between them, little mirrors sewn along the widest ones
  'garba-skirt'(b) {
    const { rows } = b, bands = ['y', 'C', 'g', 'y', 'C', 'b', 'y', 'C', 'y'];
    [...b.lower, b.shoes].filter((i) => rows[i]).forEach((i, k) => { for (const j of range(0, b.width)) if (rows[i][j] === 'C') rows[i][j] = bands[k] === 'C' && j % 3 === 0 ? 'w' : bands[k]; });
  },
  // the left foot off the ground, as somebody running
  'foot-up'(b) {
    const { rows, shoes } = b;
    if (b.faceLetters === 'F' || shoes < 0 || b.lower.length < 4) return;
    const up = b.lower.length >= 6 ? 2 : 1;
    for (const j of range(Math.round(b.mid) + 1, b.width)) {
      const shoe = rows[shoes][j];
      for (const k of range(shoes - up + 1, shoes + 1)) rows[k][j] = '.';
      if (shoe === 'U') rows[shoes - up][j] = 'U';
    }
  },
  // both arms up in the air beside the head
  'arms-up'(b) {
    if (b.faceLetters === 'F') return;
    const { rows, firstTop, waist: [l, r] } = b, hands = [handOf(b, 'right')?.[1], handOf(b, 'left')?.[1]];
    if (hands.includes(undefined)) return;
    for (const i of [...b.torso.slice(1), b.lastTop + 1]) for (const j of range(0, b.width)) if ((j < l || j > r) && 'CS'.includes(rows[i][j])) rows[i][j] = '.';
    for (const [j, out] of [[hands[0], -1], [hands[1], 1]]) {
      put(b, firstTop + 1, out < 0 ? l - 1 : r + 1, 'S', '.');
      for (const k of range(0, 6)) put(b, firstTop - k, j + (k >= 2 ? out : 0), 'S', '.H');
    }
  },
  // the finishing tape across the chest, its ends flying out at the sides, over the runner's paper number
  'finish-tape'(b) {
    const { torso, width: w } = b, m = Math.round(b.mid), i = torso[1], tall = torso.length >= 6;
    stamp(b, i + 1, m - 2, tall ? ['wwwww', 'wwkww', 'wwkww', 'wwkww', 'wwwww'] : ['wwkww', 'wwkww'], 'C');
    for (const j of range(0, w)) put(b, j < 2 || j > w - 3 ? i + 1 : i, j, 'A', '.CS');
    put(b, i + 2, 0, 'A', '.'); put(b, i + 2, w - 1, 'A', '.');
  },
  // a gold belt low on the hips, its end hanging down the front
  'low-belt'(b) {
    const i = b.lastTop + 1, m = Math.round(b.mid);
    for (const j of range(0, b.width)) put(b, i, j, 'A', 'C');
    for (const di of [1, 2, 3]) put(b, i + di, m, 'A', 'C');
  },
  // long sleeves hanging open from the elbow down past the hands, lined in the second colour
  'hanging-sleeves'(b) {
    const m = Math.round(b.mid);
    for (const [i, j] of b.hands) {
      const out = j < m ? -1 : 1;
      for (const di of range(0, 5)) put(b, i + di, j + out, di === 4 ? 'Z' : 'C', '.TS');
      for (const di of range(2, 5)) put(b, i + di, j + 2 * out, 'Z', '.TS');
    }
  },
  // a dupatta across the body, from one shoulder down to the other hip, two wide
  'dupatta-drape'(b) {
    const { torso } = b, [l, r] = span(b.rows[b.lastTop], 'C') ?? [];
    if (l === undefined) return;
    torso.forEach((i, k) => { const c = Math.round(r - ((r - l) * k) / Math.max(1, torso.length - 1)); put(b, i, c, 'Z', 'C'); put(b, i, c - 1, 'Z', 'C'); });
  },
  // the long tail of a kurta, over the trousers to the knee
  'kurta-tail'(b) {
    const { rows, lower } = b;
    for (const i of lower.slice(0, Math.ceil(lower.length / 2))) { const [l, r] = span(rows[i], 'TC') ?? []; if (l !== undefined) for (const j of range(l, r + 1)) put(b, i, j, 'C', 'T.'); }
  },
  // a matador's red cape on its stick, held out at the side in the right hand, dark folds down it
  muleta(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    const last = b.end - 1;
    for (const c of range(0, j + 3)) put(b, i, c, 'n');
    for (const k of range(i + 1, last + 1)) for (const c of range(0, j + 2 + (k > i + 3 ? 1 : 0))) put(b, k, c, c % 3 === (k > i + 3 ? 2 : 1) ? 'R' : 'r');
    for (const c of range(0, j + 3)) if (c % 3 !== 0) put(b, last + 1, c, 'r', '.TUZw');
  },
  // the flag of India on a stick in the left hand: saffron, white with a blue wheel, green
  'india-flag'(b) {
    const [i] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const c = b.width - 5;
    for (const k of range(i - 8, i + 2)) put(b, k, c, 'n', k > i - 4 ? '.CTS' : '.CH');
    stamp(b, i - 9, c + 1, ['oooo', 'oooo', 'wwww', 'wbbw', 'wwww', 'gggg', 'gggg'], '.CH');
  },
  // a bull at the left foot, seen from the front: white horns, a brown face, its nose down
  'small-bull'(b) {
    stamp(b, b.end - 6, b.width - 6, ['w....w', 'wwNNww', '.NNNN.', 'NwNNwN', '.NNNN.', '.NppN.', '..NN..']);
  },
  // a striped dandiya stick in each raised hand, leaning in over the head, and gold bangles at the wrists
  'dandiya-sticks'(b) {
    const { firstTop } = b, hands = [handOf(b, 'right')?.[1], handOf(b, 'left')?.[1]];
    if (hands.includes(undefined)) return;
    const up = b.faceLetters === 'F' ? 0 : 5;
    for (const [j, inn] of [[hands[0] - (up ? 1 : 0), 1], [hands[1] + (up ? 1 : 0), -1]]) {
      const i = up ? firstTop - 5 : handOf(b, 'right')[0];
      if (up) put(b, firstTop - 3, j, 'y', 'S');
      for (const [di, dj, ch] of [[1, -1, 'y'], [-1, 1, 'r'], [-2, 2, 'y'], [-3, 3, 'r'], [-4, 4, 'y']]) put(b, i + di, j + dj * inn, ch, '.H');
    }
  },
  // a plain white apron from the waist down
  'white-apron'(b) { const m = Math.round(b.mid); for (const i of b.lower.slice(0, -1)) for (const j of range(m - 3, m + 4)) put(b, i, j, 'w', 'C'); },
  // a red shawl over the shoulders, its two ends crossed to a point at the waist, a darker check in it
  'red-shawl'(b) {
    const { torso } = b, m = Math.round(b.mid);
    torso.forEach((i, k) => { for (const j of range(0, b.width)) if (Math.abs(j - m) <= 6 - Math.max(0, k - 1) * 1.6) put(b, i, j, (i + j) % 3 === 0 ? 'R' : 'r', 'CS'); });
  },
  // a white lace cap's frill round the face, under a tall hat, tied in a bow under the chin
  'frill-bonnet'(b) {
    const { rows, eyeRow, faceL, faceR, firstTop } = b, m = Math.round(b.mid);
    if (b.faceLetters === 'F') return;
    for (const i of range(0, firstTop + 2)) for (const j of range(0, b.width)) if (rows[i][j] === 'H' && !moustache(b, i, j)) rows[i][j] = i >= firstTop ? 'C' : i < eyeRow - 1 ? 'w' : '.';
    for (const i of range(eyeRow - 1, firstTop)) for (const j of [faceL - 1, faceR + 1]) put(b, i, j, 'w', '.');
    for (const j of [m - 2, m - 1, m + 1, m + 2]) put(b, firstTop, j, 'w');
  },
  // a town crier's coat edged in gold down its fronts and at the cuffs, a white waistcoat between
  'crier-trim'(b) {
    const m = Math.round(b.mid);
    for (const i of b.torso) { put(b, i, m, 'w', 'C'); put(b, i, m - 1, 'A', 'C'); put(b, i, m + 1, 'A', 'C'); }
    for (const [i, j] of b.hands) put(b, i - 1, j, 'A', 'C');
  },
  // a big bunch of flowers wrapped in paper, held up in the left hand
  'big-bouquet'(b) {
    const [i] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    stamp(b, i - (b.lower.length >= 6 ? 8 : b.lower.length >= 3 ? 5 : 2), b.width - 8, ['..r.p...', '.rrrppy.', 'yyrgpyyy', '.ygrrgy.', '.wgrrgw.', '..wwww..', '...ww...', '...bb...', '...ww...'], '.CSAHT');
  },
  // a flower stall in front: buckets full of roses, sunflowers and tulips on a green bench
  'flower-stall'(b) {
    const { end, width: w } = b, high = b.lower.length >= 6, i = end - (high ? 8 : 6);
    if (b.lower.length < 3) return;
    const n = Math.floor((w + 1) / 5), l = Math.floor((w - (n * 5 - 1)) / 2);
    range(0, n).forEach((k) => {
      const f = ['r', 'y', 'p', 'o'][k % 4], c = l + k * 5;
      stamp(b, i, c, high ? [`.${f}${f}.`, `${f}${f}${f}${f}`, `${f}g${f}${f}`, 'gGgg', 'eeee', 'ewee', '.ee.'] : [`${f}${f}${f}${f}`, `${f}g${f}${f}`, 'gGgg', 'eeee', '.ee.']);
    });
    for (const j of range(0, w)) { put(b, end - 1, j, 'n'); put(b, end, j, j === 1 || j === w - 2 ? 'n' : '.'); }
  },
  // a big gold hand bell in the left hand, ringing: lines of sound either side of it
  'ringing-bell'(b) {
    const [i] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const c = b.width - 5;
    stamp(b, i - 2, c, ['..n..', '..n..', '..S..', '..y..', '.yyy.', '.yyy.', 'yyyyy', '..k..'].map((l) => (b.faceLetters === 'F' ? l.replace('S', 'C') : l)));
    if (b.lower.length >= 3) stamp(b, i + 1, c - 1, ['.w...w', 'w.....', '......', 'w.....'], 'T.C');
  },
  // a big scroll held open in the right hand, its writing in lines, rolled at the top and the foot
  'crier-scroll'(b) {
    const high = b.lower.length >= 6, i = b.firstTop + 1;
    stamp(b, i, 0, ['NnnnnnnN', '.cccccc.', '.ckkkkc.', '.cccccc.', '.ckkkkc.', '.cccccc.', '.ckkkkc.', '.cccccc.', 'NnnnnnnN'].filter((_, k) => high || ![1, 5, 6].includes(k)));
  },
  // the flag of Wales on a stick in the left hand: a red dragon on white over green
  'welsh-flag'(b) {
    const [i] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const c = b.width - 8, top = b.firstTop;
    for (const k of range(top, i + 4)) put(b, k, c, 'n');
    stamp(b, top, c + 1, ['wwwwwww', 'wrwrrwr', 'rrwrrwr', 'wrrrrrw', 'grrrrgg', 'grggrgg', 'ggggggg']);
  },
  // a fur over the shoulders, its ends falling down each side
  'fur-shoulders'(b) {
    const [t0, t1] = b.torso;
    for (const j of range(0, b.width)) put(b, t0, j, 'Z', 'C');
    const [l, r] = span(b.rows[t1], 'C') ?? [];
    if (l !== undefined) { put(b, t1, l, 'Z', 'C'); put(b, t1, r, 'Z', 'C'); }
  },
  // a dirndl: a white blouse with puffed sleeves, a laced bodice in the top's colour, a full skirt (T) and an apron (Z)
  dirndl(b) {
    const { rows } = b, m = Math.round(b.mid), [t0, t1] = b.torso;
    for (const i of [...b.lower, b.shoes].filter((i) => rows[i])) for (const j of range(0, b.width)) if (rows[i][j] === 'C') rows[i][j] = 'T';
    for (const [i, j] of b.arms) if (!b.hands.some(([hi, hj]) => hi === i && hj === j)) put(b, i, j, 'A', 'C');
    for (const j of range(0, b.width)) put(b, t0, j, 'A', 'C');
    for (const i of b.torso.slice(1)) put(b, i, m, (i - t1) % 2 ? 'C' : 'A', 'C');
    for (const i of b.lower.slice(0, -1)) for (const j of range(m - 2, m + 3)) put(b, i, j, 'Z', 'T');
  },
  // two long plaits in front of the shoulders, tied with red ribbon, on somebody with hair to plait
  plaits(b) {
    const { faceL, faceR, firstTop, lastTop } = b;
    if (b.faceLetters === 'F' || ['man', 'older-man', 'boy', 'baby'].includes(b.name)) return;
    for (const j of [faceL - 1, faceR + 1]) { for (const i of range(firstTop - 2, Math.min(firstTop + 4, lastTop))) put(b, i, j, 'H', '.CASH'); put(b, Math.min(firstTop + 4, lastTop), j, 'r'); }
  },
  // a tall staff in the right hand with a gold cross on its top
  'cross-staff'(b) {
    const j = handOf(b, 'right')?.[1];
    if (j === undefined) return;
    const c = Math.max(1, j - 1), top = b.top + 3;
    for (const i of range(top, b.end + 1)) put(b, i, c, 'y', '.CSUT');
    for (const d of [-1, 1]) { put(b, top + 2, c + d, 'y', '.H'); put(b, top + 3, c + d, 'y', '.H'); }
  },
  // a gold cross on a chain at the chest, and a wide white cape's edge in gold
  'papal-cross'(b) {
    const m = Math.round(b.mid), [t0, t1, t2, t3, t4] = b.torso;
    put(b, t0, m - 2, 'y', 'C'); put(b, t0, m + 2, 'y', 'C'); put(b, t1, m - 1, 'y', 'C'); put(b, t1, m + 1, 'y', 'C');
    for (const i of [t2, t3, t4]) put(b, i, m, 'y'); for (const d of [-1, 1]) put(b, t3, m + d, 'y');
  },
  // a wide flat collar of beads over the shoulders, white, orange and blue, with long beaded earrings
  'maasai-beads'(b) {
    const m = Math.round(b.mid), [t0, t1, t2] = b.torso;
    [[t0, 2, 'ww'], [t1, 4, 'oo'], [t2, 4, 'wr']].forEach(([i, h, two]) => { for (const j of range(m - h, m + h + 1)) put(b, i, j, two[Math.abs(j - m) % 2], 'CSHZ'); });
    for (const i of range(b.eyeRow + 1, b.firstTop)) for (const j of [b.faceL - 1, b.faceR + 1]) put(b, i, j, (i - b.eyeRow) % 2 ? 'w' : 'o', '.H');
  },
  // a shuka: the red cloth's blue check, lines across it and down it
  shuka(b) { const m = Math.round(b.mid); for (const i of [...b.torso, ...b.lower]) for (const j of range(0, b.width)) if (b.rows[i][j] === 'C' && ((i - b.firstTop) % 3 === 1 || Math.abs(j - m) % 3 === 2)) b.rows[i][j] = 'Z'; },
  // a yellow scarf tied at the neck over a white collar
  'air-scarf'(b) {
    const m = Math.round(b.mid), [t0, t1, t2] = b.torso;
    for (const j of range(m - 2, m + 3)) put(b, t0, j, 'y', 'CSH');
    put(b, t1, m, 'y', 'C'); put(b, t1, m + 1, 'y', 'C'); put(b, t2, m + 1, 'y', 'C'); put(b, t1, m - 1, 'w', 'C'); put(b, t1, m + 2, 'w', 'C');
  },
  // a long wooden staff held upright in the right hand
  staff(b) {
    const [i, j] = handOf(b, 'right') ?? [];
    if (i === undefined) return;
    for (const k of range(b.top + 2, b.end + 1)) put(b, k, j - 1, 'n', '.CSHk');
  },
  // a white jet plane in front, side on, with a red tail and a row of windows
  'small-jet'(b) {
    before(b, ['..............rrr', '.............rrrr', '............rrrr.', '..wwwwwwwwwwwwww.', '.wbwbwbwbwbwbwwww', 'wwwwwwwwwwwwwwww.', '.eeeeeeeeeeeeee..', '......eeeee......', '........eeeee....'],
      ['............rrr', '...........rrr.', '..wwwwwwwwwwww.', 'wbwbwbwbwbwwwww', 'wwwwwwwwwwwwww.', '.eeeeeeeeeeee..', '......eeeee....']);
  },
  // the flag of Kenya on a stick in the left hand: black, red and green, a Maasai shield in the middle
  'kenya-flag'(b) {
    const [i] = handOf(b, 'left') ?? [];
    if (i === undefined) return;
    const c = b.width - 8, top = b.firstTop;
    for (const k of range(top, i + 3)) put(b, k, c, 'n');
    stamp(b, top, c + 1, ['kkkkkkk', 'kkkrkkk', 'wwrrrww', 'rrrwrrr', 'wwrrrww', 'gggrggg', 'ggggggg']);
  },
  // a pair of gold wings pinned on the chest
  'wings-badge'(b) { const m = Math.round(b.mid), i = b.torso[Math.min(3, b.torso.length - 1)]; for (const j of [m + 1, m + 2, m + 3]) put(b, i, j, 'y', 'C'); },
  // a great brown salted pretzel in front
  'big-pretzel'(b) {
    before(b, ['..nnnn.....nnnn..', '.nncnnnn.nnnncnn.', 'nnc...cnnnc...cnn', 'nn.w...nnn...w.nn', 'nn....nncnn....nn', 'nnn..nnc.cnn..nnn', '.nnwnnn...nnnwnn.', '..nnnnnnnnnnnnn..', '....nnnwnwnnn....'],
      ['..nnnn...nnnn..', '.nncnnn.nnncnn.', 'nn...cnnnc...nn', 'nn.w..nnn..w.nn', '.nn.nncccnn.nn.', '..nwnnnnnnnwn..', '....nnnnnnn....']);
  },
  // a Viking longship in front, side on: a red and white striped sail, a curled prow, shields along its side, the sea under it
  'sail-ship'(b) {
    before(b, ['......rwrwr......', '.nn...rwrwr......', 'nwnn..rwrwr...nn.', 'nn.n.rwrwrwr.n..n', '...n.rwrwrwr.n...', '...n....n....n...', '..nnnnnnnnnnnnn..', '..nyrynbwbnryrn..', '..nryrnwbwnyryn..', '...nnnnnnnnnnn...', 'wtbbwtbbwtbbwtbbw', 'bbtbbbtbbbtbbbtbb'],
      ['.....rwrwr.....', '.nn..rwrwr.....', 'nwn..rwrwr..nn.', '..n.rwrwrwr.n.n', '..n....n....n..', '..nyrynwbnyryn.', '...nnnnnnnnnn..', 'wtbbwtbbwtbbwtb', 'bbtbbbtbbbtbbbt']);
  },
  // welding in front: a big steel girder on the ground, a blue-white arc on it with sparks flying, a gas bottle on a trolley beside it
  'weld-pipe'(b) {
    before(b, ['..y....y.........', 'y...y....y..ee...', '..y..w.y....ee...', '.y..wtw..y.gggg..', '..ywtwtwy..gggg..', 'eeeewtweeeegGGg..', 'eeeeewreeeegGGg..', '.kkkkkkkkk.gGGg..', '.eeeeeeeee.gGGg..', 'eeeeeeeeeeekGGk..', 'kkkkkkkkkkkk..k..'],
      ['..y...y........', 'y..w.y...ee....', '.ywtwy..gggg...', '..wtwtw.gggg...', 'eeewtweegGGg...', '.kkkkkk.gGGg...', 'eeeeeeeegGGg...', 'kkkkkkkkk..k...']);
  },
  // the popemobile in front: a white car with a glass screen round whoever stands in it, a gold badge on its door
  popemobile(b) {
    before(b, ['..tt.........tt..', '..tt.........tt..', '..tt.........tt..', '.ettttttttttttte.', 'wwwwwwwwwwwwwwwww', 'wwwwwyywwwwwwwwyy', 'wwwwyyyywwwwwwwyy', 'wwwwwyywwwwwwwwww', 'eeekkkeeeeekkkeee', '.kkkekkkkkkkekkk.', '..kkkkkkkkkkkkk..'],
      ['..tt.......tt..', '.ettttttttttte.', 'wwwwwwwwwwwwwww', 'wwwyywwwwwwwwyy', 'wwyyyywwwwwwwww', 'eekkkeeeeekkkee', '.kkkkkkkkkkkkk.']);
  },
  // a white prayer shawl over both shoulders, blue stripes across it
  'prayer-shawl'(b) {
    const m = Math.round(b.mid), rows = [...b.torso, ...b.lower.slice(0, 3)], [l, r] = span(b.rows[b.torso[1]], 'C') ?? [];
    if (l === undefined) return;
    rows.forEach((i, k) => { for (const j of range(l, r + 1)) if (Math.abs(j - m) >= 2 - (k ? 0 : 1)) put(b, i, j, k === 2 || k === 4 ? 'b' : 'w', 'CTS'); });
  },
  // a long grey beard, on a grown-up
  'grey-beard'(b) {
    const beside = [...b.rows[b.mouthRow]].some((ch, j) => ch === 'H' && (j < b.faceL || j > b.faceR));
    if (b.faceLetters === 'F' || b.lower.length < 6 || beside) return;   // long hair beside the mouth: no beard
const hair = (i) => [...(b.rows[i] ?? [])].some((ch, j) => ch === 'H' && (j < b.faceL || j > b.faceR)), tash = [...b.rows[b.mouthRow]].some((ch, j) => ch === 'H' && j >= b.faceL && j <= b.faceR);
if (!tash && (hair(b.eyeRow) || hair(b.eyeRow + 1))) return;   // nor on an older woman, whose short hair stops above it
    const m = Math.round(b.mid);
    for (const i of range(b.mouthRow, b.firstTop + 3)) for (const j of range(m - 3, m + 4)) if (!(i === b.mouthRow && Math.abs(j - m) < 2) && Math.abs(j - m) <= 3 - Math.max(0, i - b.firstTop)) put(b, i, j, 'e', 'SCRwH.');
  },
  // a Torah scroll open on a reading desk in front, lines of writing on it, a wooden roller with gold ends at each side
  'torah-open'(b) {
    before(b, ['Z.Z...........Z.Z', 'nnn...........nnn', 'nnncccccccccccnnn', 'nnnckkckkkckkcnnn', 'nnncccccccccccnnn', 'nnnckkkckkkckcnnn', 'nnncccccccccccnnn', 'nnnckckkkckkkcnnn', 'nnnNNNNNNNNNNNnnn', 'Z.ZNNNNNNNNNNNZ.Z', '....NNN...NNN....'],
      ['Z.Z.........Z.Z', 'nnncccccccccnnn', 'nnnckkckkckcnnn', 'nnncccccccccnnn', 'nnnckckkckkcnnn', 'nnnNNNNNNNNNnnn', 'Z.ZNNNNNNNNNZ.Z']);
  },
  // gold sequins that glint, a pink belt
  glitter(b) {
    for (const [k, i] of [...b.torso, ...b.lower].entries()) for (const j of range(0, b.width)) put(b, i, j, (j + 2 * k) % 5 === 0 ? 'w' : (j + 2 * k) % 5 === 3 ? 'A' : 'C', 'CT');
    const [l, r] = span(b.rows[b.lastTop], 'CwA') ?? [0, -1];
    for (const j of range(l, r + 1)) put(b, b.torso.at(-1), j, 'Z');
  },
  // the front edge of a stage with a row of round lights along it, and music notes in the air
  'stage-lights'(b) {
    const { end, width, top } = b, tall = b.lower.length >= 6;
    stamp(b, top + 1, 0, ['.pp', '.p.', '.p.', 'pp.', 'pp.'], '.'); if (tall) { stamp(b, top + 10, 0, ['.t', '.t', 'tt'], '.'); stamp(b, top - 1, width - 3, ['ttt', 't.t', 't.t'], '.'); }
    for (const j of range(0, width)) { if (tall) put(b, end - 1, j, j % 4 < 2 ? 'y' : 'R'); put(b, end, j, j % 4 < 2 ? 'o' : 'R'); }
  },
  // a slim dress to the ankle, slit at one side, edged in gold down the slit and round the hem
  'qipao-cut'(b) {
    const { lower } = b, [l, r] = span(b.rows[b.lastTop], 'C') ?? [];
    if (l === undefined) return;
    const hem = lower.filter((i) => b.rows[i].includes('C'));
    hem.forEach((i, k) => {
      for (const j of range(0, b.width)) if ((j < l || j > r) && 'Ck'.includes(b.rows[i][j])) b.rows[i][j] = b.faceLetters === 'F' && (j === l - 1 || j === r + 1) ? 'k' : '.';
      if (k >= Math.floor(hem.length / 2)) { put(b, i, r, b.faceLetters === 'F' ? 'k' : 'S', 'C'); put(b, i, r - 1, 'A', 'C'); }
      if (k === hem.length - 1) for (const j of range(l, r)) put(b, i, j, 'A', 'C');
    });
    for (const [i, j] of b.arms) if (b.hands.some(([hi, hj]) => hj === j && hi === i + 1)) put(b, i, j, 'A', 'C');
  },
  // sprays of gold flowers on the cloth
  'gold-sprays'(b) {
    const m = Math.round(b.mid), t = b.torso, low = b.lower.filter((i) => b.rows[i].includes('C'));
    for (const [i, j] of [[t[2], m - 2], [t.at(-1), m + 2], ...(low.length > 3 ? [[low[2], m - 1]] : [])]) { put(b, i, j, 'w', 'C'); for (const [x, y] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) put(b, i + x, j + y, 'A', 'C'); }
    put(b, t[1], m + 1, 'A', 'C'); put(b, t[1], m + 2, 'A', 'C');
  },
  // a white blouse stitched in red, a black laced waistcoat, a red skirt banded with flowers and ribbon
  'folk-stitch'(b) {
    const { torso, lower } = b, m = Math.round(b.mid), [l, r] = span(b.rows[b.lastTop], 'C') ?? [];
    if (l === undefined) return;
    for (const [n, [i, j]] of b.arms.entries()) if (!b.hands.some(([hi, hj]) => hi === i && hj === j) && n % 3 !== 2) put(b, i, j, 'r', 'C');
    torso.forEach((i, k) => { for (const j of range(l, r + 1)) { if (k >= 2) put(b, i, j, Math.abs(j - m) < 1 ? 'r' : Math.abs(j - m) === 1 && k % 2 ? 'y' : 'k', 'C'); else if (Math.abs(j - m) === 1) put(b, i, j, 'r', 'C'); } });
    const hem = [...lower, b.shoes].filter((i) => b.rows[i]?.includes('C'));
    hem.forEach((i, k) => { for (const j of range(0, b.width)) put(b, i, j, k === hem.length - 1 ? 'gyrwby'[j % 6] : k === hem.length - 3 ? (j % 3 ? 'y' : 'w') : k === hem.length - 4 ? 'g' : 'Z', 'C'); });
    for (const i of hem.slice(0, -1)) for (const j of [m - 1, m, m + 1]) if (hem.length > 3) put(b, i, j, (i + j) % 3 ? 'w' : 'r');
  },
  // dark glasses, and a curly wire from one ear down to the collar
  earpiece(b) {
    if (b.faceLetters === 'F') return;
    for (const j of range(b.faceL, b.faceR + 1)) put(b, b.eyeRow, j, 'k');
    for (const j of [b.faceL + 2, b.faceR - 1]) put(b, b.eyeRow, j, 'e', 'k');
    for (const i of range(b.eyeRow + 1, b.firstTop + 1)) put(b, i, b.faceR + 1, (i - b.eyeRow) % 2 ? 'w' : 'e');
  },
  // a yellow badge, and a radio on the belt
  'guard-badge'(b) {
    const { torso } = b, m = Math.round(b.mid), [l, r] = span(b.rows[b.lastTop], 'C') ?? [];
    if (l === undefined) return;
    for (const [i, j] of [[torso[2], m + 2], [torso[2], m + 3], [torso[3], m + 2], [torso[3], m + 3]]) put(b, i, j, 'y', 'CAw');
    for (const j of [m - 1, m, m + 1]) put(b, torso[0], j, 'w', 'C'); for (const i of torso.slice(0, 4)) put(b, i, m, 'k');
    for (const j of range(l, r + 1)) put(b, torso.at(-1), j, 'n', 'C'); put(b, torso.at(-1), m, 'y');
  },
  // a red velvet rope hung between two gold posts in front
  'velvet-rope'(b) {
    before(b, ['.yyy.........yyy.', '.yyy.........yyy.', '..y...........y..', '..yr.........ry..', '..yrr.......rry..', '..y.rrr...rrr.y..', '..y...rrrrr...y..', '..y...........y..', '..y...........y..', '.yyy.........yyy.', 'yyyyy.......yyyyy'],
      ['.yyy.......yyy.', '..y.........y..', '..yrr.....rry..', '..y.rrrrrrr.y..', '..y.........y..', '..y.........y..', 'yyyyy.....yyyyy']);
  },
  // a thin cream shirt worn loose to the hip, stitched all down the front
  'barong-front'(b) {
    const { torso, lower } = b, m = Math.round(b.mid), [l, r] = span(b.rows[b.lastTop], 'C') ?? [];
    if (l === undefined) return;
    const long = [...torso, ...lower.slice(0, Math.min(2, Math.floor(lower.length / 2)))];
    for (const i of long.slice(torso.length)) for (const j of range(l, r + 1)) put(b, i, j, 'C');
    long.forEach((i, k) => { put(b, i, m, k < 4 ? 'w' : 'C', 'CS'); for (const d of [2, 3]) { put(b, i, m - d, (k + d) % 2 ? 'Z' : 'C', 'C'); put(b, i, m + d, (k + d) % 2 ? 'Z' : 'C', 'C'); } put(b, i, m - 1, 'Z', 'C'); put(b, i, m + 1, 'Z', 'C'); });
    for (const j of [m - 1, m, m + 1]) put(b, torso[0], j, 'w', 'CSZ');
  },
  // a small flag of the Philippines held up at the side
  'philippine-flag'(b) {
    const [i] = handOf(b, 'left') ?? [];
    if (i === undefined || b.lower.length < 3) return;
    const c = b.width - 5;
    for (const k of range(i - 9, i + 2)) put(b, k, c, 'n', k > i - 4 ? '.CTSZ' : '.CH');
    stamp(b, i - 10, c + 1, ['wbbb', 'wwbb', 'wywb', 'wywr', 'wwrr', 'wrrr'], '.CH');
  },
  // long ribbons in many colours, hanging down behind the shoulders
  'ribbon-ends'(b) {
    const down = b.firstTop + Math.min(5, b.torso.length);
    for (const i of range(b.eyeRow - 1, down)) for (const [n, j] of [b.faceL - 3, b.faceL - 2, b.faceR + 2, b.faceR + 3].entries()) put(b, i, j, (i + n) % 5 === 4 ? 'w' : 'ygrb'[n], '.H');
  },
  // a microphone on a tall stand in front
  'mic-stand'(b) {
    const c = b.faceR + 2;
    for (const i of range(b.mouthRow + 1, b.end)) put(b, i, c, 'e'); put(b, b.mouthRow + 1, c - 1, 'e');
    for (const [i, j] of [[b.mouthRow - 1, c - 1], [b.mouthRow - 1, c - 2], [b.mouthRow, c - 1], [b.mouthRow, c - 2]]) put(b, i, j, 'k');
    put(b, b.mouthRow - 1, c - 2, 'w');
    for (const j of [c - 2, c - 1, c, c + 1, c + 2]) put(b, b.end - 1, j, 'e');
  },
  // a Lakota woman's hide dress: a yoke of blue beads across the shoulders, edged in gold and red, and fringe at the sleeves and the hem
  'hide-dress'(b) {
    const { torso, lower } = b, m = Math.round(b.mid), small = lower.length < 6, yoke = torso.slice(0, small ? 2 : 3);
    const across = (i, f) => { for (const j of range(0, b.width)) f(j); };
    yoke.forEach((i, k) => across(i, (j) => put(b, i, j, i === yoke.at(-1) ? (Math.abs(j - m) % 3 === 0 ? 'r' : 'y') : k && Math.abs(j - m) % 3 === 2 ? 'y' : 'A', 'C')));
    fringed(b, b.arms.filter(([i, j]) => b.rows[i][j] === 'C'));
    const skirt = lower.filter((i) => b.rows[i].includes('C')), knee = skirt[Math.floor(skirt.length / 2) - 1];
    if (skirt.length > 4) across(knee, (j) => { if (Math.abs(j - m) % 3 === 1) for (const i of [knee, knee + 1]) put(b, i, j, 'Z', 'C'); });
    for (const i of skirt.slice(small ? -1 : -2)) fringed(b, range(0, b.width).map((j) => [i, j]));
  },
  // a Lakota man's hide shirt and leggings: strips of blue beads with gold and red blocks over the shoulders, down the sleeves and down
  // the outside of each leg, fringe at the hem and the seams, and a red cloth in front
  'hide-shirt'(b) {
    const { torso, lower } = b, m = Math.round(b.mid), small = lower.length < 6, bead = (k) => (k % 3 === 1 ? 'y' : k % 6 === 5 ? 'r' : 'A');
    for (const side of [-1, 1]) torso.slice(0, small ? 3 : 5).forEach((i, k) => put(b, i, m + side * 2, bead(k), 'C'));
    b.arms.forEach(([i, j]) => put(b, i, j, bead(i), 'C'));
    const [l, r] = span(b.rows[lower[0]] ?? [], 'T') ?? [];
    if (l === undefined) return;
    const shirt = lower.slice(0, small ? 1 : 2);
    for (const i of shirt) for (const j of range(l, r + 1)) put(b, i, j, 'C', 'T');
    fringed(b, range(l, r + 1).map((j) => [shirt.at(-1), j]));
    lower.slice(shirt.length).forEach((i, k) => {
      const [a, z] = span(b.rows[i], 'T') ?? [];
      if (a === undefined) return;
      for (const [j, out] of [[a, a - 1], [z, z + 1]]) { put(b, i, j, bead(k)); if (k % 2 === 0) put(b, i, out, 'Z', '.'); }
      if (k < (small ? 1 : 2)) for (const j of [m - 1, m, m + 1]) put(b, i, j, 'r', 'T.');
    });
  },
  // hair in two long braids, tied at the ends, down over the front of the shoulders
  'two-braids'(b) {
    if (b.faceLetters === 'F') return;
    const low = b.firstTop + (b.lower.length < 6 ? 2 : 4);
    // from the hair beside the face, or its edge where that is short
    const beside = b.rows[b.eyeRow][b.faceL - 1] === 'H' ? 1 : 0;
    for (const c of [b.faceL - beside, b.faceR + beside]) { for (const i of range(b.mouthRow, low)) put(b, i, c, 'H', '.HCSAZyr'); put(b, low, c, 'r', 'CAZyr'); }
  },
  // a baby wrapped in a blanket, arms and legs in it, one fold across the front
  swaddle(b) {
    const m = Math.round(b.mid), rows = range(b.firstTop, b.rows.length);
    rows.forEach((i, k) => {
      const half = k === rows.length - 1 ? 2 : 3;
      for (const j of range(0, b.width)) b.rows[i][j] = Math.abs(j - m) > half ? '.' : Math.abs(j - m + 2 - k) < 1 ? 'Z' : 'C';
    });
  },
  // a bright wrapper printed with spots, a yoke of beads, and a sash of the headwrap's cloth down one side
  ankara(b) {
    const m = Math.round(b.mid), all = [...b.torso, ...b.lower];
    all.forEach((i, k) => { for (const j of range(0, b.width)) if (k >= b.torso.length - 1 && 'C'.includes(b.rows[i][j])) b.rows[i][j] = (k % 4 === 0 && (j + m) % 4 === 0) || (k % 4 === 2 && (j + m) % 4 === 2) ? 'Z' : 'T'; });
    b.torso.slice(0, 2).forEach((i) => { for (const j of [m - 2, m - 1, m, m + 1, m + 2]) put(b, i, j, (i + j) % 2 ? 'y' : 'A', 'CS'); });
    all.slice(0, 9).forEach((i) => { for (const j of [m + 3, m + 4]) put(b, i, j, 'A', 'CTZ'); });
  },
  // a small flag of Nigeria on a stick
  'nigeria-flag'(b) {
    if (b.lower.length < 3) return;
    const c = b.width - 7, top = b.firstTop - (b.width > 15 ? 2 : 0);
    for (const k of range(top, top + 11)) put(b, k, c, 'n');
    stamp(b, top, c + 1, ['GGwwGG', 'GGwwGG', 'GGwwGG', 'GGwwGG', 'GGwwGG']);
  },
  // a wide robe to the wrists, gold stitching in a long panel at the chest
  'agbada-stitch'(b) {
    const m = Math.round(b.mid), { torso, lower } = b, [l, r] = span(b.rows[torso[1]], 'C') ?? [];
    if (l === undefined) return;
    [...torso.slice(1), ...lower.slice(0, Math.max(1, lower.length - 4))].forEach((i, k) => { for (const j of range(Math.max(0, l - 1 - (k > 1 ? 1 : 0)), Math.min(b.width, r + 2 + (k > 1 ? 1 : 0)))) put(b, i, j, 'C', '.TUS'); });
    torso.forEach((i, k) => { for (const j of range(m - 2, m + 3)) put(b, i, j, (j - m + k + 8) % 2 || Math.abs(j - m) === 2 ? 'A' : 'C', 'CS'); });
    for (const i of lower.slice(0, 2)) put(b, i, m, 'A', 'C');
  },
  // a black suit for the Day of the Dead: a white shirt front, a red bow tie and a marigold at the lapel
  'catrin-suit'(b) {
    const m = Math.round(b.mid), { torso } = b;
    torso.slice(0, 4).forEach((i, k) => { for (const j of range(m - (k < 2 ? 1 : 0), m + (k < 2 ? 2 : 1))) put(b, i, j, 'w', 'CS'); });
    for (const j of [m - 1, m, m + 1]) put(b, torso[0], j, j === m ? 'R' : 'r', 'wCS');
    put(b, torso[1], m + 3, 'o', 'C'); put(b, torso[1], m + 2, 'y', 'C'); put(b, torso[2], m + 3, 'y', 'C');
  },
  // a long purple dress with a lace front and hem, and a sash of marigold colours
  'catrina-dress'(b) {
    const m = Math.round(b.mid), { torso, lower } = b;
    for (const j of range(m - 2, m + 3)) put(b, torso[0], j, 'w', 'CS');
    torso.slice(1).forEach((i, k) => { put(b, i, m, 'w', 'C'); if (k % 2) { put(b, i, m - 1, 'w', 'C'); put(b, i, m + 1, 'w', 'C'); } });
    for (const j of range(0, b.width)) put(b, b.lastTop, j, (j % 2) ? 'o' : 'y', 'C');
    lower.forEach((i, k) => { for (const j of range(0, b.width)) if (k >= lower.length - 2) put(b, i, j, (j + k) % 2 ? 'w' : 'A', 'C'); else if (k === Math.floor(lower.length / 2)) put(b, i, j, (j % 3) ? 'C' : 'p', 'C'); });
  },
  // a face painted as a skull, their own skin at its edges and the neck: white, black round the eyes, a stitched mouth
  'skull-face'(b) {
    if (b.faceLetters === 'F') return;
    const m = Math.round(b.mid), { eyeRow, mouthRow, faceL, faceR } = b;
    for (const i of b.head) if (i <= mouthRow + 1) for (const j of range(faceL + 1, faceR)) put(b, i, j, 'w', 'SR');
    for (const j of range(faceL + 1, faceR)) if (b.rows[eyeRow][j] === 'k') { const s = j < b.mid ? -1 : 1; for (const [y, x] of [[1, 0], [0, s], [1, s]]) if (j + x > faceL && j + x < faceR) put(b, eyeRow + y, j + x, 'k', 'w'); }
    for (const j of range(faceL + 1, faceR)) put(b, mouthRow, j, (j - m) % 2 === 0 ? 'k' : 'w', 'wR');
  },
  // marigolds, candles and a sugar skull in front
  marigolds(b) {
    before(b, ['.y.............y.', '.w....kkkkk....w.', '.w...kwwwwwk...w.', '.w.o.kwkwkwk.o.w.', '.woyokwwkwwkoyow.', '.w.o..kwkwk..o.w.', 'ooyoooookooooyooo', 'oyoryooyoryooyory'],
      ['.y...........y.', '.w...kkkkk...w.', '.w..kwkwkwk..w.', '.wo.kwwkwwk.ow.', '.w...kwkwk...w.', 'ooyoooyoooyoooo']);
  },
  // white cross straps, gold buttons and gold at the shoulders of a red band jacket
  'band-front'(b) {
    const { torso } = b, m = Math.round(b.mid), [l, r] = span(b.rows[b.lastTop], 'C') ?? [], n = Math.max(1, torso.length - 1);
    if (l === undefined) return;
    torso.forEach((i, k) => { const c = Math.round(l + ((r - l) * k) / n); put(b, i, c, 'w', 'C'); put(b, i, l + r - c, 'w', 'C'); });
    for (const j of range(0, b.width)) if (Math.abs(j - m) > 2) put(b, torso[0], j, 'y', 'C');
  },
  // a padded beater in each hand, out at the sides of the drum
  drumsticks(b) {
    for (const side of ['left', 'right']) { const [i, j] = handOf(b, side) ?? []; if (i === undefined || b.lower.length < 3) continue; const s = side === 'left' ? 1 : -1; for (const [y, x, c] of [[-1, 1, 'n'], [-2, 1, 'n'], [-3, 1, 'w'], [-3, 2, 'w'], [-4, 1, 'w'], [-4, 2, 'w']]) put(b, i + y, j + s * x, c); }
  },
  // a woman's loose robe in Egypt: a yoke stitched in gold, printed cloth under it, gold at the cuffs
  'galabeya-yoke'(b) {
    const m = Math.round(b.mid), { torso, lower } = b;
    torso.slice(0, 3).forEach((i, k) => { for (const j of range(m - 3 + k, m + 4 - k)) put(b, i, j, k === 0 || Math.abs(j - m) === 3 - k ? 'y' : (j - m + k) % 2 ? 'o' : 'C', 'CS'); });
    [...torso.slice(4), ...lower].forEach((i, k) => { for (const j of range(0, b.width)) if (k % 3 === 0 && (j - m + 40 + (k % 2) * 2) % 4 === 0) put(b, i, j, 'A', 'C'); });
    for (const [i, j] of b.arms) if (b.hands.some(([hi, hj]) => hj === j && hi === i + 1)) put(b, i, j, 'y', 'C');
  },
  // a long loose robe with thin stripes, wide sleeves and an open round neck
  'galabeya-stripes'(b) {
    const m = Math.round(b.mid), all = [...b.torso, ...b.lower];
    for (const i of all) for (const j of range(0, b.width)) if (Math.abs(j - m) % 3 === 2) put(b, i, j, 'A', 'C');
    if (b.faceLetters !== 'F') put(b, b.torso[0], m, 'S', 'C'); put(b, b.torso[1], m, 'A', 'C'); put(b, b.torso[2], m, 'A', 'C');
  },
  // a small flag of Egypt on a stick
  'egypt-flag'(b) {
    if (b.lower.length < 3) return;
    const c = b.width - 7, top = b.firstTop - (b.width > 15 ? 2 : 0);
    for (const k of range(top, top + 11)) put(b, k, c, 'n');
    stamp(b, top, c + 1, ['rrrrrr', 'rrrrrr', 'wwyyww', 'wwyyww', 'kkkkkk', 'kkkkkk']);
  },
  // a Xhosa man in white umbhaco: a wrap to the knee and a long cloth over the left shoulder, both edged in black, strings of beads across the chest, beads round the wrists and the head
  'xhosa-men'(b) {
    const m = Math.round(b.mid), { torso, lower } = b, wrap = lower.filter((i) => b.rows[i].includes('C')), all = [...torso, ...wrap];
    wrap.slice(-3).forEach((i, k) => { if (k !== 1 || wrap.length < 3) for (const j of range(0, b.width)) put(b, i, j, 'k', 'C'); });
    all.forEach((i, k) => { const edge = m - 4 + k; for (const j of range(0, b.width)) if (k < torso.length + 1) { if (j === edge && j <= m + 4) put(b, i, j, 'k', 'C'); else if (j < edge) put(b, i, j, 'A', 'C'); } });
    torso.slice(0, 3).forEach((i, k) => { for (const j of range(m - 2, m + 3)) put(b, i, j, k === 0 ? 't' : k === 1 ? ((j - m) % 2 ? 'w' : 'r') : ((j - m) % 2 ? 'y' : 't'), 'CSkA'); });
    for (const [i, j] of b.hands) put(b, i - 1, j, 't', 'CSA');
    if (b.faceLetters !== 'F') for (const j of range(b.faceL, b.faceR + 1)) put(b, b.eyeRow - 1, j, 'twr'[(j - b.faceL) % 3], 'SH');
  },
  // black bands round an ochre skirt, and wide collars of beads in turquoise, white, red and yellow
  'xhosa-bands'(b) {
    const m = Math.round(b.mid), { torso, lower } = b;
    lower.forEach((i, k) => { const up = lower.length - 1 - k; if (up === 0 || up === 1 || up === 3 || up === 5) for (const j of range(0, b.width)) put(b, i, j, 'k', 'C'); });
    torso.slice(0, 4).forEach((i, k) => { for (const j of range(m - 4 + (k > 2 ? 1 : 0), m + 5 - (k > 2 ? 1 : 0))) put(b, i, j, k === 0 ? 't' : k === 1 ? ((j - m) % 2 ? 'w' : 'r') : k === 2 ? 't' : ((j - m) % 2 ? 'y' : 'k'), 'CS'); });
    for (const j of range(0, b.width)) put(b, b.lastTop, j, 'k', 'C');
  },
  // a small flag of South Africa on a stick
  'south-africa-flag'(b) {
    if (b.lower.length < 3) return;
    const c = b.width - 7, top = b.firstTop;
    for (const k of range(top, top + 11)) put(b, k, c, 'n');
    stamp(b, top, c + 1, ['Grrrrr', 'yGrrrr', 'kyGwww', 'kkyGGG', 'kyGwww', 'yGbbbb', 'Gbbbbb']);
  },
  // a cloth wrapped round the hips to the knee, over bare legs
  'xhosa-knee'(b) {
    const { lower } = b, [l, r] = span(b.rows[b.lastTop], 'C') ?? [];
    if (l === undefined) return;
    const long = Math.max(2, Math.round(lower.length * 0.6)), two = lower.length > 5;
    lower.forEach((i, k) => { for (const j of range(0, b.width)) if (b.rows[i][j] === 'T') b.rows[i][j] = k < long ? '.' : 'S'; if (k < long) for (const j of range(l - (k > 1 && two ? 1 : 0), r + 1 + (k > 1 && two ? 1 : 0))) b.rows[i][j] = 'C'; });
  },
  // a man's folk dress: a white shirt stitched in red at the neck and cuffs, a black waistcoat embroidered with flowers, a woven red sash with its ends hanging, dark trousers and tall boots
  'folk-waistcoat'(b) {
    const m = Math.round(b.mid), { torso, lower } = b, [l, r] = span(b.rows[b.lastTop], 'C') ?? [], small = lower.length < 6;
    if (l === undefined) return;
    torso.forEach((i, k) => { for (const j of range(l, r + 1)) { const d = Math.abs(j - m); if (d > 1) put(b, i, j, 'k', 'C'); else if (d === 1 && k > 1) put(b, i, j, 'y', 'C'); } });
    for (const side of [-1, 1]) for (const [k, d, c] of small ? [[1, 2, 'r'], [2, 3, 'g']] : [[1, 3, 'r'], [2, 2, 'g'], [2, 3, 'y'], [3, 3, 'r'], [4, 2, 'r'], [5, 3, 'g']]) if (torso[k] !== undefined) put(b, torso[k], m + side * d, c, 'k');
    for (const j of [m - 1, m, m + 1]) put(b, torso[0], j, 'r', 'CS');
    if (torso[1] !== undefined) put(b, torso[1], m, 'r', 'C');
    for (const [i, j] of b.arms) if (b.hands.some(([hi, hj]) => hj === j && hi === i + 1)) put(b, i, j, 'r', 'C');
    for (const j of range(l, r + 1)) put(b, small ? b.lastTop : lower[0], j, (j - m) % 2 ? 'r' : 'Z', 'CTky');
    if (!small) for (const i of lower.slice(1, 4)) { put(b, i, l + 1, i === lower[3] ? 'y' : 'r', 'T'); put(b, i, l + 2, i === lower[3] ? 'y' : 'Z', 'T'); }
    for (const i of lower.slice(small ? -1 : -3)) for (const j of range(0, b.width)) put(b, i, j, 'U', 'T');
  },
  // a great bass drum in front, a pair of music notes on its white skin, a red and gold rim
  'bass-drum'(b) {
    before(b, ['.....kkkkkkk.....', '...kkryryryrkk...', '..kyrwwwwwwwryk..', '.kyrwwwwwwwwwryk.', '.yrwwwkkkkkkwwry.', 'krwwwwkkkkkkwwwrk', 'kywwwwkwwwwkwwwyk', 'krwwwwkwwwwkwwwrk', 'kywwwkkwwwkkwwwyk', '.rywkkkwwkkkwwyr.', '.krykkwwwkkwwyrk.', '..krywwwwwwwyrk..', '...kkyryryrykk...', '.....kkkkkkk.....'],
      ['....kkkykkk....', '..kryrwwwryrk..', '.krwwwwwwwwwrk.', 'krwwwwkkkkwwwrk', 'kywwwwkwwkwwwyk', 'krwwwkkwkkwwwrk', 'kywwwkkwkkwwwyk', '.kywwwwwwwwwyk.', '..kyrywwwyryk..', '....kkkrkkk....']);
  },
  // a nemes: a striped headcloth over the head, its two lappets down beside the face onto the chest
  nemes(b) {
    enclose(b, { shell: 'A', window: 'face' });
    const { rows, top, firstTop, faceL, faceR } = b;
    for (const i of range(top - 1, firstTop)) for (const j of range(0, b.width)) if (rows[i][j] === 'A' && (i - top) % 2 === 0) rows[i][j] = 'Z';
    // the lappets: down from beside the face to the chest, striped
    for (const [k, i] of range(firstTop - 2, firstTop + 2).entries()) for (const j of [faceL - 1, faceR + 1]) put(b, i, j, k % 2 ? 'Z' : 'A', '.CSH');
    // the cobra on the brow
    put(b, top - 1, Math.round(b.mid), 'A');
  },
  // a broad collar of gold and blue beads over the shoulders
  'broad-collar'(b) {
    const { torso, mid } = b, m = Math.round(mid);
    for (const j of range(0, b.width)) { put(b, torso[0], j, Math.abs(j - m) <= 1 ? 'S' : 'A', 'C'); if (Math.abs(j - m) <= 3) put(b, torso[1], j, Math.abs(j - m) === 0 ? 'A' : 'Z', 'C'); }
    if (b.faceLetters === 'F') for (const j of [m - 1, m, m + 1]) put(b, torso[0], j, 'F', 'S');
  },
  // wings behind the shoulders: white feathers rising above them and out either side, narrowing down to the waist
  wings(b) {
    const { torso } = b, [l, r] = span(b.rows[torso[1]], 'CSAZ'), t = torso[0];
    // each row's feathers, from the body outwards: w white, Z the line between feathers
    const shape = [[t - 3, 'w'], [t - 2, 'ww'], [t - 1, 'wwZ'], [t, 'wwwZ'], [t + 1, 'wZww'], [t + 2, 'wwZ'], [t + 3, 'Zw'], [t + 4, 'w'], [t + 5, 'Z']];
    for (const [i, feathers] of shape) [...feathers].forEach((ch, k) => { put(b, i, l - 1 - k, ch, '.'); put(b, i, r + 1 + k, ch, '.'); });
  },
  // a seam down each side of a wetsuit, top and legs
  seams(b) {
    const [l, r] = span(b.rows[b.lastTop], 'C');
    for (const i of b.torso.slice(2)) { put(b, i, l, 'A', 'C'); put(b, i, r, 'A', 'C'); }
    for (const i of b.lower) { const found = span(b.rows[i], 'T'); if (found) { put(b, i, found[0], 'A', 'T'); put(b, i, found[1], 'A', 'T'); } }
  },
  // flippers: each shoe a column wider, outwards
  fins(b) {
    if (b.shoes < 0) return;
    const found = runs(b.rows[b.shoes], 'U');
    for (const [a, z] of found) if (a < b.mid) put(b, b.shoes, a - 1, 'U', '.'); else put(b, b.shoes, z + 1, 'U', '.');
  },
  'dive-hood': (b) => enclose(b, { shell: 'C', window: 'face' }),
  // a diving mask: a frame round the eyes, glass between, the eyes showing through it
  'dive-mask'(b) {
    const { rows, eyeRow, faceL, faceR } = b;
    for (const j of range(faceL, faceR + 1)) {
      put(b, eyeRow - 1, j, 'A');
      if (j === faceL || j === faceR) put(b, eyeRow, j, 'A');
      else if (rows[eyeRow][j] !== 'k' || b.faceLetters === 'F') put(b, eyeRow, j, 'e');
    }
  },
  // a snorkel up the side of the head, from the mouth to above it
  snorkel(b) {
    const j = b.faceR + 1;
    for (const i of range(b.top - 1, b.mouthRow + 1)) put(b, i, j, 'Z');
    put(b, b.mouthRow, b.faceR, 'Z');
  },
  // a magician's wand held out from the right hand, black with a white tip
  wand(b) {
    const [i, j] = b.hands.filter(([, hj]) => hj > b.mid).sort(([a], [z]) => z - a)[0] ?? [];
    if (i === undefined) return;
    put(b, i - 1, j + 1, 'k', '.'); put(b, i - 2, j + 2, 'k', '.'); put(b, i - 3, j + 3, 'w', '.');
  },
  cape(b) {
    for (const i of [...b.torso.slice(1), ...b.lower.slice(0, -1)]) {
      const [l, r] = span(b.rows[i], 'CTSAZ');
      put(b, i, l - 1, 'A', '.'); put(b, i, r + 1, 'A', '.');
    }
  }
};

/**
 * Where a person holds something on one `side` ('right' is theirs, on the left of the picture):
 * their hand, or on an outline, which has none, the bottom of its arm.
 */
function handOf(b, side) {
  const out = (j) => (side === 'right' ? j < b.mid : j > b.mid);
  const hand = b.hands.filter(([, j]) => out(j)).sort(([a], [z]) => z - a)[0];
  if (hand) return hand;
  const cols = range(0, b.width).filter((j) => out(j) && b.torso.some((i) => b.rows[i][j] === 'C'));
  if (!cols.length) return null;
  const j = side === 'right' ? Math.min(...cols) : Math.max(...cols);
  const i = b.torso.filter((t) => b.rows[t][j] === 'C').at(-1);
  return [i, j];
}

/** An apron over the front, or overalls' straps and bib: what both do to the top and the legs. */
function bib(b, add) {
  const { rows, torso } = b, legs = rows.map((r, i) => (r.includes('T') ? i : -1)).filter((i) => i >= 0);
  for (const [n, i] of [...torso, ...legs].entries()) {
    const [l, r] = span(rows[i].join(''), 'CT') ?? [0, -1];
    for (let j = l + 2; j <= r - 2; j++) {
      if (add === 'apron' && n >= 1) put(b, i, j, rows[i][j] === 'C' || rows[i][j] === 'T' ? 'A' : rows[i][j]);
      if (add === 'straps' && torso.includes(i)) {
        const k = torso.indexOf(i);
        if (k >= 3 || j === l + 2 || j === r - 2) put(b, i, j, rows[i][j] === 'C' ? 'T' : rows[i][j]);
      }
    }
  }
}

/** The room put round a person while they are dressed, taken off again where nothing went in it. */
const ROOM = 2;

const dressedRows = new Map();

/** A person's rows as they look in what they wear: the clothes added, and their hat on, over their own rows or `bare` ones as big. Kept once made. */
export function personRows(name, wears = null, bare = PEOPLE[name].rows) {
  const key = `${name} ${wears}${bare === PEOPLE[name].rows ? '' : ` ${bare.join()}`}`;
  if (dressedRows.has(key)) return dressedRows.get(key);
  const outfit = outfitOn(name, wears);
  const own = bare, wide = own[0].length + 2 * ROOM;
  let rows = [...Array.from({ length: ROOM }, () => '.'.repeat(wide)), ...own.map((r) => '.'.repeat(ROOM) + r + '.'.repeat(ROOM))].map((r) => [...r]);
  const b = { ...bodyOf(rows), o: outfit };
  for (const part of PARTS) if (outfit?.add?.includes(part)) PART[part](b, outfit);
  // the room taken off again: as much as nothing went in, on each side and above
  const used = (j) => rows.some((r) => r[j] !== '.');
  let left = 0, right = 0, above = 0;
  while (left < ROOM && !used(left)) left++;
  while (right < ROOM && !used(wide - 1 - right)) right++;
  while (above < ROOM && rows[above].every((ch) => ch === '.')) above++;
  rows = rows.slice(above).map((r) => r.slice(left, wide - right));
  const hat = HATS[outfit?.hat];
  if (hat) {
    const top = rows.findIndex((r) => r.some((ch) => ch !== '.'));
    const cols = rows.slice(top, top + 3).flatMap((r) => r.map((ch, j) => (ch === '.' ? -1 : j)).filter((j) => j >= 0));
    const cx = (Math.min(...cols) + Math.max(...cols)) / 2, hw = hat[0].length;
    let hatLeft = Math.round(cx - (hw - 1) / 2), hatTop = top + 1 - (hat.length - 1);
    const padL = Math.max(0, -hatLeft), padR = Math.max(0, hatLeft + hw - rows[0].length), padT = Math.max(0, -hatTop);
    rows = [...Array.from({ length: padT }, () => Array(rows[0].length).fill('.')), ...rows].map((r) => [...Array(padL).fill('.'), ...r, ...Array(padR).fill('.')]);
    hatLeft += padL; hatTop += padT;
    hat.forEach((line, i) => [...line].forEach((ch, j) => { if (ch !== '.') rows[hatTop + i][hatLeft + j] = ch; }));
  }
  const done = rows.map((r) => r.join(''));
  dressedRows.set(key, done);
  return done;
}

/** Everyday tops, one chosen for each person by their name so they look the same in every scene. */
export const TOPS = ['#55d6be', '#8e5bd6', '#d63a3a', '#1f4e9c', '#ff8c2a', '#3fa34d', '#ffcc4d', '#ff7eb6'];
/**
 * Everyday trousers and skirts, chosen the same way. Mid colours, that stand out from every built-in place: people have no
 * outline, and the dark ones these were (navy, blue, brown, purple) could not be told from the living room's wall, a bedroom's,
 * the night or the plain dark blue, so whoever stood there was a top over a pair of shoes (23 Dec 2026).
 */
export const LEGS = ['#7a86a0', '#6b93c4', '#a34a5a', '#8a76b0'];

/**
 * The things, by name: each drawing's rows, any colours of its own, its group, and what it is.
 * A thing whose name is also an icon's is drawn from here on a stage: a bigger, finer house.
 */
export const THINGS = {
  // ----- post and paperwork
  letter: {
    group: 'Post and paperwork', says: 'a letter in its envelope',
    rows: [
      'kkkkkkkkkkkkkk',
      'kwkwwwwwwwwkwk',
      'kwwkwwwwwwkwwk',
      'kwwwkwwwwkwwwk',
      'kwwwwkrrkwwwwk',
      'kwwwwwrrwwwwwk',
      'kwwwwwwwwwwwwk',
      'kwwwwwwwwwwwwk',
      'kwwwwwwwwwwwwk',
      'kkkkkkkkkkkkkk'
    ]
  },
  document: {
    group: 'Post and paperwork', says: 'a letter or a page, opened and read',
    rows: [
      'kkkkkkkkk...',
      'kwwwwwwwkk..',
      'kwbbbbwwkek.',
      'kwwwwwwwkeek',
      'kwwwwwwwkkkk',
      'kweeeeeeeewk',
      'kwwwwwwwwwwk',
      'kweeeeeeewwk',
      'kwwwwwwwwwwk',
      'kweeeeeeeewk',
      'kwwwwwwwwwwk',
      'kweeeeewwwwk',
      'kwwwwwwwwwwk',
      'kwwwwwwbbbwk',
      'kwwwwwwwwwwk',
      'kkkkkkkkkkkk'
    ]
  },
  bill: {
    group: 'Post and paperwork', says: 'a bill: a page with a total to pay',
    rows: [
      'kkkkkkkkkkkk',
      'kwwwwwwwwwwk',
      'kwrrrrrwwwwk',
      'kwwwwwwwwwwk',
      'kweeeewweewk',
      'kwwwwwwwwwwk',
      'kweeewwweewk',
      'kwwwwwwwwwwk',
      'kweeeewweewk',
      'kwkkkkkkkkwk',
      'kwwwwwwwwwwk',
      'kwwwwwrrrrwk',
      'kwwwwwrrrrwk',
      'kwwwwwwwwwwk',
      'kkkkkkkkkkkk'
    ]
  },
  parcel: {
    group: 'Post and paperwork', says: 'a parcel',
    rows: [
      '...kkkkkkkkkkkk',
      '..knnnnyynnnnnk',
      '.knnnnyynnnnnkk',
      'kkkkkkkkkkkkknk',
      'knnnnyynnnnnknk',
      'knnnnyynnnnnknk',
      'knnnnyynwwwnknk',
      'knnnnyynwwwnknk',
      'knnnnyynnnnnkk.',
      'kkkkkkkkkkkkk..'
    ],
    colours: { n: '#c8925a' }
  },
  postbox: {
    group: 'Post and paperwork', says: 'a red postbox',
    rows: [
      '...kkkkkk...',
      '..krrrrrrk..',
      '.krrrrrrrrk.',
      '.kRRRRRRRRk.',
      '.krkkkkkkrk.',
      '.krrrrrrrrk.',
      '.krryyyyrrk.',
      '.krrrrrrrrk.',
      '.krrrrrrrrk.',
      '.krrrrrrrrk.',
      '.krrrrrrrrk.',
      '.krrrrrrrrk.',
      '.krrrrrrrrk.',
      '.kRRRRRRRRk.',
      'kkkkkkkkkkkk',
      'kRRRRRRRRRRk',
      'kkkkkkkkkkkk'
    ]
  },
  form: {
    group: 'Post and paperwork', says: 'a form on a clipboard, to fill in',
    rows: [
      '....kkkk....',
      'kkkkeeeekkkk',
      'knwwkkkkwwnk',
      'knwwwwwwwwnk',
      'knwkwweeewnk',
      'knwwwwwwwwnk',
      'knwkwweeewnk',
      'knwwwwwwwwnk',
      'knwkwweeewnk',
      'knwwwwwwwwnk',
      'knwwwwwbbwnk',
      'knwwwwbwwwnk',
      'knnnnnnnnnnk',
      'kkkkkkkkkkkk'
    ],
    colours: { n: '#b07a45' }
  },
  passport: {
    group: 'Post and paperwork', says: 'a passport',
    rows: [
      'kkkkkkkkkkkk',
      'kmmmmmmmmmmk',
      'kmmyyyyyymmk',
      'kmmmmmmmmmmk',
      'kmmmyyyymmmk',
      'kmmyywyyymmk',
      'kmmywyyyymmk',
      'kmmyyyyyymmk',
      'kmmmyyyymmmk',
      'kmmmmmmmmmmk',
      'kmmyyyyyymmk',
      'kmmmmmmmmmmk',
      'kmmmmmmmmmmk',
      'kkkkkkkkkkkk'
    ],
    colours: { m: '#7a1f3d' }
  },
  // ----- money
  banknote: {
    group: 'Money', says: 'a banknote: cash',
    rows: [
      'kkkkkkkkkkkkkkkkkk',
      'kGggggggggggggggGk',
      'kggyyggGGGGggggggk',
      'kggyygGgyygGgggggk',
      'kgggggGyyyyGggyygk',
      'kgggggGgyygGggyygk',
      'kGgggggGGGGgggggGk',
      'kkkkkkkkkkkkkkkkkk'
    ]
  },
  wallet: {
    group: 'Money', says: 'a wallet or a purse',
    rows: [
      '..kkkkkkkkkkk.',
      '.kGGGGGGGGGGGk',
      'knnnnnnnnnnnnk',
      'knnnnnnnnnnnnk',
      'knnnnnnnnkkkkk',
      'knnnnnnnkyyyyk',
      'knnnnnnnkyyyyk',
      'knnnnnnnnkkkkk',
      'knnnnnnnnnnnnk',
      'kNNNNNNNNNNNNk',
      'kkkkkkkkkkkkkk'
    ],
    colours: { G: '#3fa34d' }
  },
  card: {
    group: 'Money', says: 'a bank card',
    rows: [
      'kkkkkkkkkkkkkkkk',
      'kbbbbbbbbbbbbbbk',
      'kkkkkkkkkkkkkkkk',
      'kkkkkkkkkkkkkkkk',
      'kbbbbbbbbbbbbbbk',
      'kbyyybbbbbbbbbbk',
      'kbyyybbbbbbbbbbk',
      'kbbbbbbbbbbbbbbk',
      'kbwwbwwbwwbwwbbk',
      'kbbbbbbbbbbbbbbk',
      'kkkkkkkkkkkkkkkk'
    ]
  },
  'piggy-bank': {
    group: 'Money', says: 'a piggy bank: savings',
    rows: [
      '......kkk.......',
      '....kkkkkkk.....',
      '..kkpppkkpppk...',
      '.kppppqqpppppk..',
      'kpppkpqqpppppkk.',
      'kqqqppppppppppkk',
      'kqkqpppppppppkpk',
      'kqqqpppppppppkpk',
      '.kppppppppppppk.',
      '..kpkkkkkkkkpk..',
      '..kpk......kpk..',
      '..kkk......kkk..'
    ],
    colours: { p: '#ff9fc4', q: '#e8709f' }
  },
  cashpoint: {
    group: 'Money', says: 'a cash machine in a wall',
    rows: [
      'kkkkkkkkkkkkkkkk',
      'keeeeeeeeeeeeeek',
      'kekkkkkkkkkkkkek',
      'kekttttttttttkek',
      'kektkkkttkkktkek',
      'kekttttttttttkek',
      'kekkkkkkkkkkkkek',
      'keeeeeeeeeeeeeek',
      'keewewewekkkkkek',
      'keeeeeeeeeeeeeek',
      'keeweweweeeeeeek',
      'keeeeeeeeeeeeeek',
      'keeekkkkkkkkeeek',
      'keeekGGGGGGkeeek',
      'keeeeeeeeeeeeeek',
      'kkkkkkkkkkkkkkkk',
      'kEEEEEEEEEEEEEEk',
      'kkkkkkkkkkkkkkkk'
    ],
    colours: { E: '#6f87a3', G: '#3fa34d' }
  },
  receipt: {
    group: 'Money', says: 'a receipt from a till',
    rows: [
      'kkkkkkkkkk',
      'kwwwwwwwwk',
      'kwkkkkkkwk',
      'kwwwwwwwwk',
      'kweeeweewk',
      'kwwwwwwwwk',
      'kweeeweewk',
      'kwwwwwwwwk',
      'kweeeweewk',
      'kwwwwwwwwk',
      'kwkkkwkkwk',
      'kwwwwwwwwk',
      'kwkwkkwkwk',
      '.k.k..k.k.'
    ]
  },
  // ----- energy and the home
  'gas-meter': {
    group: 'Energy and the home', says: 'a gas meter, with its numbers',
    rows: [
      'kkkkkkkkkkkkkk',
      'keeeeeeeeeeeek',
      'kekkkkkkkkkkek',
      'kekwkwkwkwkkek',
      'kekwkwkwkwkkek',
      'kekkkkkkkkkkek',
      'keeeeeeeeeeeek',
      'keeyyyyyyyyeek',
      'keeyyyyyyyyeek',
      'keeyyyyyyyyeek',
      'keeeeeeeeeeeek',
      'kkkkkkkkkkkkkk',
      '...kOOk..kOOk.',
      '...kOOk..kOOk.',
      '...kOOk..kOOk.'
    ],
    colours: { e: '#c9ced6', y: '#e8c64a', O: '#c98a12' }
  },
  'electric-meter': {
    group: 'Energy and the home', says: 'an electricity meter, with its numbers',
    rows: [
      'kkkkkkkkkkkk',
      'keeeeeeeeeek',
      'kekkkkkkkkek',
      'kekkwkwkwkek',
      'kekkwkwkwkek',
      'kekkkkkkkkek',
      'keeeeyyeeeek',
      'keeeyyeeeeek',
      'keeyyyyyeeek',
      'keeeeyyeeeek',
      'keeeyyeeeeek',
      'kkkkkkkkkkkk'
    ]
  },
  boiler: {
    group: 'Energy and the home', says: 'a boiler: heating and hot water',
    rows: [
      'kkkkkkkkkkkkkk',
      'kwwwwwwwwwwwwk',
      'kwkkkkkkwwwwwk',
      'kwkttttkwgwrwk',
      'kwkkkkkkwwwwwk',
      'kwwwwwwwwwwwwk',
      'kkkkkkkkkkkkkk',
      'kwwwkkkkkkwwwk',
      'kwwkkkkokkkwwk',
      'kwwkkkookkkwwk',
      'kwwkkkoyokkwwk',
      'kwwkkoyyokkwwk',
      'kwwwkkkkkkwwwk',
      'kwwwwwwwwwwwwk',
      'kkkkkkkkkkkkkk',
      '...kek..kek...',
      '...kek..kek...'
    ]
  },
  radiator: {
    group: 'Energy and the home', says: 'a radiator, warm',
    rows: [
      '.kkkkkkkkkkkkkkk.',
      'kwkwkwkwkwkwkwkwk',
      'kwkwkwkwkwkwkwkwk',
      'kwkwkwkwkwkwkwkwk',
      'kwkwkwkwkwkwkwkwk',
      'kwkwkwkwkwkwkwkwk',
      'kwkwkwkwkwkwkwkwk',
      'kwkwkwkwkwkwkwkwk',
      '.kkkkkkkkkkkkkkk.',
      '..kk.........kk..'
    ]
  },
  socket: {
    group: 'Energy and the home', says: 'a plug socket in the wall',
    rows: [
      'kkkkkkkkkk',
      'kwwwwwwwwk',
      'kwwwkkwwwk',
      'kwwwkkwwwk',
      'kwwwwwwwwk',
      'kwkkwwkkwk',
      'kwkkwwkkwk',
      'kwwwwwwwwk',
      'kkkkkkkkkk'
    ]
  },
  // ----- at home
  house: {
    group: 'At home', says: 'a house: home',
    rows: [
      '.................kkkkkk....',
      '..................keek.....',
      '.......kkkkkkkkkkkkeek.....',
      '......krrrrrrrrrrrkeek.....',
      '.....krrrrrrrrrrrrkeek.....',
      '....krrrrrrrrrrrrrkkkkk....',
      '...krrrrrrrrrrrrrrrrrrrk...',
      '..krrrrrrrrrrrrrrrrrrrrrk..',
      '.kRRRRRRRRRRRRRRRRRRRRRRRk.',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkk',
      '.kccccccccccccccccccccccck.',
      '.kckkkkkkccccccccckkkkkkck.',
      '.kckbbwbkccccccccckbbwbkck.',
      '.kckbwbbkccccccccckbwbbkck.',
      '.kckkkkkkccccccccckkkkkkck.',
      '.kccccccccckkkkkccccccccck.',
      '.kccccccccckrrrkccccccccck.',
      '.kccccccccckrrrkccccccccck.',
      '.kccccccccckrrykccccccccck.',
      '.kccccccccckrrrkccccccccck.',
      '.kccccccccckrrrkccccccccck.',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkk'
    ]
  },
  flats: {
    group: 'At home', says: 'a block of flats',
    rows: [
      'kkkkkkkkkkkkkkkkkkkk',
      'keeeeeeeeeeeeeeeeeek',
      'kekkkekkkeekkkekkkek',
      'kekbkekbkeekbkekbkek',
      'kekkkekkkeekkkekkkek',
      'keeeeeeeeeeeeeeeeeek',
      'kekkkekkkeekkkekkkek',
      'kekbkekykeekbkekbkek',
      'kekkkekkkeekkkekkkek',
      'keeeeeeeeeeeeeeeeeek',
      'kekkkekkkeekkkekkkek',
      'kekbkekbkeekbkekykek',
      'kekkkekkkeekkkekkkek',
      'keeeeeeeeeeeeeeeeeek',
      'kekkkeeeeeeeeeekkkek',
      'kekbkeekkkkkkeekbkek',
      'kekkkeekbbbbkeekkkek',
      'keeeeeekbbbbkeeeeeek',
      'keeeeeekbbbbkeeeeeek',
      'kkkkkkkkkkkkkkkkkkkk'
    ],
    colours: { e: '#b8a890' }
  },
  door: {
    group: 'At home', says: 'a front door',
    rows: [
      'kkkkkkkkkkkk',
      'kbbbbbbbbbbk',
      'kbkkkkkkkkbk',
      'kbkbbbbbbkbk',
      'kbkbbbbbbkbk',
      'kbkkkkkkkkbk',
      'kbbbbbbbbbbk',
      'kbbkkkkbbbbk',
      'kbbbbbbbyybk',
      'kbbbbbbbyybk',
      'kbbbbbbbbbbk',
      'kbkkkkkkkkbk',
      'kbkbbbbbbkbk',
      'kbkbbbbbbkbk',
      'kbkkkkkkkkbk',
      'kbbbbbbbbbbk',
      'kkkkkkkkkkkk'
    ],
    colours: { b: '#2f7d5a' }
  },
  sofa: {
    group: 'At home', says: 'a sofa',
    rows: [
      '...kkkkkkkkkkkkkkkk...',
      '..kppppppppppppppppk..',
      '..kppppppppppppppppk..',
      '..kppppppppppppppppk..',
      'kkkppppppppppppppppkkk',
      'kppkkkkkkkkkkkkkkkkppk',
      'kppkppppppkkppppppkppk',
      'kppkppppppkkppppppkppk',
      'kppkkkkkkkkkkkkkkkkppk',
      'kPPPPPPPPPPPPPPPPPPPPk',
      'kkkkkkkkkkkkkkkkkkkkkk',
      '.kk................kk.'
    ],
    colours: { p: '#c0504d', P: '#923a37' }
  },
  kettle: {
    group: 'At home', says: 'a kettle: a cup of tea',
    rows: [
      '..e..e............',
      '.e..e.............',
      '..e..e............',
      '.e..e...kkk.......',
      '..e...kkkkkkk.....',
      '.....krrrrrrrkkkk.',
      'kkk.krrrrrrrrrk..k',
      'krrkkrrrrwrrrrk..k',
      '.krrkrrrwwrrrrk..k',
      '..krrrrrrrrrrrk..k',
      '...krrrrrrrrrrkkkk',
      '...krrrrrrrrrrk...',
      '...kRRRRRRRRRRk...',
      '...kkkkkkkkkkkk...'
    ]
  },
  tv: {
    group: 'At home', says: 'a television',
    rows: [
      'kkkkkkkkkkkkkkkkkk',
      'kbbbbbbbbbbbbbbbbk',
      'kbBBBBBBBBBBBBBBbk',
      'kbBtttBBBBBBBBBBbk',
      'kbBttBBBBBBBBBBBbk',
      'kbBtBBBBBBBBBBBBbk',
      'kbBBBBBBBBBBBBBBbk',
      'kbBBBBBBBBBBBBBBbk',
      'kbBBBBBBBBBBBBBBbk',
      'kbbbbbbbbbbbbbbbbk',
      'kkkkkkkkkkkkkkkkkk',
      '.......kkkk.......',
      '.....kkkkkkkk.....'
    ],
    colours: { b: '#2b2b33', B: '#3a5f8a' }
  },
  desk: {
    group: 'At home', says: 'a desk or a table',
    rows: [
      'kkkkkkkkkkkkkkkkkkkkkkkk',
      'knnnnnnnnnnnnnnnnnnnnnnk',
      'kNNNNNNNNNNNNNNNNNNNNNNk',
      'kkkkkkkkkkkkkkkkkkkkkkkk',
      '.kNk................kNk.',
      '.kNk................kNk.',
      '.kNk................kNk.',
      '.kNk................kNk.',
      '.kNk................kNk.',
      '.kkk................kkk.'
    ]
  },
  // ----- computers and phones
  laptop: {
    group: 'Computers and phones', says: 'a laptop',
    rows: [
      '...kkkkkkkkkkkkkk...',
      '...keeeeeeeeeeeek...',
      '...kebbbbbbbbbbek...',
      '...kebwwwwbbbbbek...',
      '...kebbbbbbbbbbek...',
      '...kebwwwbbbbbbek...',
      '...kebbbbbbbbbbek...',
      '...kebbbbbbbbbbek...',
      '...keeeeeeeeeeeek...',
      'kkkkkkkkkkkkkkkkkkkk',
      'keeeeeeeeeeeeeeeeeek',
      'keeeeeeekkkkeeeeeeek',
      '.kkkkkkkkkkkkkkkkkk.'
    ]
  },
  phone: {
    group: 'Computers and phones', says: 'a mobile phone',
    rows: [
      'kkkkkkkkk',
      'kkkkekkkk',
      'kbbbbbbbk',
      'kbwwwwbbk',
      'kbbbbbbbk',
      'kbttttbbk',
      'kbbbbbbbk',
      'kbwwwbbbk',
      'kbbbbbbbk',
      'kbbbbbbbk',
      'kkkkkkkkk',
      'kkkwwwkkk',
      'kkkkkkkkk'
    ]
  },
  computer: {
    group: 'Computers and phones', says: 'a computer on a desk',
    rows: [
      'kkkkkkkkkkkkkkkkkk',
      'keeeeeeeeeeeeeeeek',
      'kebbbbbbbbbbbbbbek',
      'kebwwwwwwbbbbbbbek',
      'kebbbbbbbbbbbbbbek',
      'kebwwwwbbbbbbbbbek',
      'kebbbbbbbbbbbbbbek',
      'kebbbbbbbbbbbbbbek',
      'kebbbbbbbbbbbbbbek',
      'keeeeeeeeeeeeeeeek',
      'kkkkkkkkkkkkkkkkkk',
      '.......keek.......',
      '.......keek.......',
      '.....kkkkkkkk.....',
      '.....keeeeeek.....',
      '.....kkkkkkkk.....'
    ]
  },
  router: {
    group: 'Computers and phones', says: 'a broadband hub or router, its lights on',
    rows: [
      '..k..........k..',
      '..k..........k..',
      '..k..........k..',
      'kkkkkkkkkkkkkkkk',
      'kwwwwwwwwwwwwwwk',
      'kwwwwwwwwwwwwwwk',
      'kwbwgwgwgwwwwwwk',
      'kwwwwwwwwwwwwwwk',
      'kkkkkkkkkkkkkkkk',
      '.kk..........kk.'
    ]
  },
  server: {
    group: 'Computers and phones', says: 'a server: a computer somewhere else, such as the cloud',
    rows: [
      'kkkkkkkkkkkk',
      'kBBBBBBBBBBk',
      'kBggBeeeeeBk',
      'kBBBBBBBBBBk',
      'kkkkkkkkkkkk',
      'kBBBBBBBBBBk',
      'kBgyBeeeeeBk',
      'kBBBBBBBBBBk',
      'kkkkkkkkkkkk',
      'kBBBBBBBBBBk',
      'kBggBeeeeeBk',
      'kBBBBBBBBBBk',
      'kkkkkkkkkkkk',
      'kBBBBBBBBBBk',
      'kBgBBeeeeeBk',
      'kBBBBBBBBBBk',
      'kkkkkkkkkkkk',
      '.kk......kk.'
    ],
    colours: { B: '#2b3a52' }
  },
  printer: {
    group: 'Computers and phones', says: 'a printer',
    rows: [
      '....kkkkkkkk....',
      '....kwwwwwwk....',
      '....kwwwwwwk....',
      'kkkkkkkkkkkkkkkk',
      'keeeeeeeeeeeeeek',
      'keeeeeeeeeeegeek',
      'keeeeeeeeeeeeeek',
      'kkkkkkkkkkkkkkkk',
      'keeekwwwwwwkeeek',
      'keeekweeeewkeeek',
      'kkkkkwwwwwwkkkkk'
    ]
  },
  padlock: {
    group: 'Computers and phones', says: 'a padlock: locked, kept safe, a password',
    rows: [
      '...kkkkkk...',
      '..keeeeeek..',
      '..kekkkkek..',
      '..kek..kek..',
      '..kek..kek..',
      'kkkkkkkkkkkk',
      'kyyyyyyyyyyk',
      'kyyyykkyyyyk',
      'kyyyykkyyyyk',
      'kyyyykkyyyyk',
      'kyyyyyyyyyyk',
      'kOOOOOOOOOOk',
      'kkkkkkkkkkkk'
    ],
    colours: { O: '#c98a12' }
  },
  mast: {
    group: 'Computers and phones', says: 'a phone mast: the mobile signal',
    rows: [
      '..b....rr....b..',
      '.b..b..kk..b..b.',
      '.b..b..kk..b..b.',
      '..b...kkkk...b..',
      '......k..k......',
      '......kkkk......',
      '.....kk..kk.....',
      '.....k.ee.k.....',
      '.....k.ee.k.....',
      '....kke..ekk....',
      '....kkkkkkkk....',
      '....ke....ek....',
      '...kk.e..e.kk...',
      '...k...ee...k...',
      '...k..e..e..k...',
      '..kk.e....e.kk..',
      '..kkkkkkkkkkkk..',
      '..k..........k..',
      '.kk..........kk.',
      '.kk..........kk.',
      '.kkk........kkk.'
    ]
  },
  // ----- health
  pills: {
    group: 'Health', says: 'medicine in a bottle',
    rows: [
      '.kkkkkkkk.',
      '.kwwwwwwk.',
      '.kkkkkkkk.',
      'kooooooook',
      'kowwwwwwok',
      'kowrrrrwok',
      'kowwwwwwok',
      'kowrrrrwok',
      'kowwwwwwok',
      'kooooooook',
      'kooooooook',
      '.kkkkkkkk.'
    ]
  },
  ambulance: {
    group: 'Health', says: 'an ambulance',
    rows: [
      '...........kk..............',
      '.kkkkkkkkkkbbkkkkk.........',
      '.kwwwwwwwwwwwwwwwwkk.......',
      '.kwwwwwwwwwwwwwwwwkbk......',
      '.kwwwwwwggwwwwwwwwkbbk.....',
      '.kwwwwwggggwwwwwwwkbbbk....',
      '.kwwwwwwggwwwwwwwwkkkkkkk..',
      '.kwwwwwwwwwwwwwwwwwwwwwwk..',
      '.kyyyyyyyyyyyyyyyyyyyyyyyk.',
      '.kgggyyygggyyygggyyygggyyk.',
      '.kwwwwwwwwwwwwwwwwwwwwwwwk.',
      '.kwwkkkwwwwwwwwwwwkkkwwwwk.',
      '.kkkkekkkkkkkkkkkkkekkkkkk.',
      '...kkkkk.........kkkkk.....',
      '....kkk...........kkk......'
    ]
  },
  hospital: {
    group: 'Health', says: 'a hospital or a doctors’ surgery',
    rows: [
      '.........kkkkkkkk.........',
      '.........kbwbbwbk.........',
      '.........kbwwwwbk.........',
      '.........kbwbbwbk.........',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk',
      'kwwwwwwwwwwwwwwwwwwwwwwwwk',
      'kwwkkkwwkkkwwwwkkkwwkkkwwk',
      'kwwkbkwwkbkwwwwkbkwwkbkwwk',
      'kwwkkkwwkkkwwwwkkkwwkkkwwk',
      'kwwwwwwwwwwwwwwwwwwwwwwwwk',
      'kwwkkkwwkkkwwwwkkkwwkkkwwk',
      'kwwkbkwwkbkwwwwkbkwwkbkwwk',
      'kwwkkkwwkkkwwwwkkkwwkkkwwk',
      'kwwwwwwwwwwwwwwwwwwwwwwwwk',
      'kwwwwwwwwwkkkkkkwwwwwwwwwk',
      'kwwwwwwwwwkttttkwwwwwwwwwk',
      'kwwwwwwwwwkttttkwwwwwwwwwk',
      'kwwwwwwwwwkttttkwwwwwwwwwk',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk'
    ]
  },
  bed: {
    group: 'Health', says: 'a bed',
    rows: [
      'kk......................',
      'knk.....................',
      'knkkkkkkkkkkkkkkkkkkkkk.',
      'knkwwwkbbbbbbbbbbbbbbbbk',
      'knkwwwkbbbbbbbbbbbbbbbbk',
      'knkkkkkkkkkkkkkkkkkkkkkk',
      'knnnnnnnnnnnnnnnnnnnnnnk',
      'kkkkkkkkkkkkkkkkkkkkkkkk',
      'knk..................knk',
      'kkk..................kkk'
    ]
  },
  // ----- out and about
  bank: {
    group: 'Out and about', says: 'a bank',
    rows: [
      '...........kkkk...........',
      '.........kkcccckk.........',
      '.......kkcccccccckk.......',
      '.....kkcccccccccccckk.....',
      '...kkcccccccyycccccccckk..',
      '.kkcccccccccyycccccccccckk',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk',
      '.kccck.kccck..kccck.kccck.',
      '..kck...kck....kck...kck..',
      '..kck...kck....kck...kck..',
      '..kck...kck....kck...kck..',
      '..kck...kck....kck...kck..',
      '..kck...kck....kck...kck..',
      '..kck...kck....kck...kck..',
      '.kccck.kccck..kccck.kccck.',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk',
      'kcccccccccccccccccccccccck',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk'
    ]
  },
  shop: {
    group: 'Out and about', says: 'a shop',
    rows: [
      'kkkkkkkkkkkkkkkkkkkkkkkkkk',
      'kcccccccccccccccccccccccck',
      'kcckkkkkkkkkkkkkkkkkkkkcck',
      'kckbbbbbbbbbbbbbbbbbbbbkck',
      'kcckkkkkkkkkkkkkkkkkkkkcck',
      'krwrwrwrwrwrwrwrwrwrwrwrwk',
      'krwrwrwrwrwrwrwrwrwrwrwrwk',
      '.krwrwrwrwrwrwrwrwrwrwrwk.',
      'kcccccccccccccccccccccccck',
      'kckkkkkkkkkkcckkkkkkkkccck',
      'kck88888888kcckttttttkccck',
      'kck8yy8rr88kcckttttttkccck',
      'kck8yy8rr88kcckttttttkccck',
      'kck88888888kcckttttytkccck',
      'kckkkkkkkkkkcckttttttkccck',
      'kccccccccccccckttttttkccck',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk'
    ],
    colours: { 8: '#8fd3ff' }
  },
  school: {
    group: 'Out and about', says: 'a school',
    rows: [
      '............kkkkkkkk......',
      '............kbbbbbbk......',
      '............kbbbbbbk......',
      '............kbbbbbbk......',
      '............kkkkkkkk......',
      '............k.............',
      '............k.............',
      '..........kkkkkk..........',
      '........kkRRRRRRkk........',
      '......kkRRRkkkkRRRkk......',
      '....kkRRRRRk88kRRRRRkk....',
      '..kkRRRRRRRkkkkRRRRRRRkk..',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk',
      'krrrrrrrrrrrrrrrrrrrrrrrrk',
      'krkkkkrrkkkkrrkkkkrrkkkkrk',
      'krk88krrk88krrk88krrk88krk',
      'krkkkkrrkkkkrrkkkkrrkkkkrk',
      'krrrrrrrrrrkkkkrrrrrrrrrrk',
      'krkkkkrrrrrknnkrrrrrkkkkrk',
      'krk88krrrrrknnkrrrrrk88krk',
      'krkkkkrrrrrknnkrrrrrkkkkrk',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk'
    ],
    colours: { r: '#b5654a', R: '#7a3b2e', 8: '#8fd3ff' }
  },
  'town-hall': {
    group: 'Out and about', says: 'the council: a town hall',
    rows: [
      '...........kkkk...........',
      '..........kwwwwk..........',
      '.........kwwkwwwk.........',
      '.........kwwkwwwk.........',
      '.........kwwkkkwk.........',
      '.........kwwwwwwk.........',
      '..........kwwwwk..........',
      '.........kkkkkkkk.........',
      '.........keeeeeek.........',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk',
      'keeeeeeeeeeeeeeeeeeeeeeeek',
      'kekkkekkkekkkkkkekkkekkkek',
      'kek8kek8kekeeeekek8kek8kek',
      'kek8kek8kekeeeekek8kek8kek',
      'kekkkekkkekkkkkkekkkekkkek',
      'keeeeeeeeeknnnnkeeeeeeeeek',
      'kekkkekkkeknnnnkekkkekkkek',
      'kek8kek8keknnnnkek8kek8kek',
      'kekkkekkkeknnnnkekkkekkkek',
      'kkkkkkkkkkkkkkkkkkkkkkkkkk'
    ],
    colours: { e: '#d8cfb8', 8: '#8fd3ff' }
  },
  van: {
    group: 'Out and about', says: 'a van: a delivery, or an engineer coming round',
    rows: [
      '.kkkkkkkkkkkkkkkkkk.......',
      '.kwwwwwwwwwwwwwwwwkkk.....',
      '.kwwwwwwwwwwwwwwwwk88k....',
      '.kwwwwwwwwwwwwwwwwk888k...',
      '.kwwwwwwwwwwwwwwwwk8888k..',
      '.kwwwwwwwwwwwwwwwwkkkkkkk.',
      '.kwwwwwwwwwwwwwwwwwwwwwwk.',
      '.kttttttttttttttttttttttyk',
      '.kwwwwwwwwwwwwwwwwwwwwwwwk',
      '.kkkkkkkkkkkkkkkkkkkkkkkkk',
      '...kkkkk..........kkkkk...',
      '...kkekk..........kkekk...',
      '....kkk............kkk....'
    ],
    colours: { 8: '#8fd3ff' }
  },
  // ----- time
  clock: {
    group: 'Time', says: 'a clock: a time, or waiting',
    rows: [
      '....kkkkkk....',
      '..kkwwwwwwkk..',
      '.kwwwwkwwwwwk.',
      '.kwwwwkwwwwwk.',
      'kwwwwwkwwwwwwk',
      'kwwwwwkwwwwwwk',
      'kwwwwwkkkkkwwk',
      'kwwwwwwwwwwwwk',
      'kwwwwwwwwwwwwk',
      '.kwwwwwwwwwwk.',
      '.kwwwwwwwwwwk.',
      '..kkwwwwwwkk..',
      '....kkkkkk....'
    ]
  },
  calendar: {
    group: 'Time', says: 'a calendar: a date',
    rows: [
      '..kk......kk..',
      'kkkkkkkkkkkkkk',
      'krrrrrrrrrrrrk',
      'krrrrrrrrrrrrk',
      'kkkkkkkkkkkkkk',
      'kwwwwwwwwwwwwk',
      'kweewweewweewk',
      'kwwwwwwwwwwwwk',
      'kweewweewwrrwk',
      'kwwwwwwwwwwwwk',
      'kweewweewwwwwk',
      'kwwwwwwwwwwwwk',
      'kkkkkkkkkkkkkk'
    ]
  },
  // ----- drawn after the first sheet, 26 Nov 2026
  car: {
    group: 'Out and about', says: 'a car',
    rows: [
      '........kkkkkkkkk.........',
      '.......k88888k8888k.......',
      '......k888888k88888k......',
      '.....k8888888k888888kk....',
      '.kkkkkkkkkkkkkkkkkkkkkkkk.',
      'kbbbbbbbbbbbkbbbbbbbbbbbbk',
      'kRbbbbbbbbbbkbbbbbbbbbbbyk',
      'kRbbbbbbbbbbkbbbbbbbbbbbbk',
      'kbbkkkkkbbbbbbbbbbbkkkkkbk',
      'kbkkeeekkbbbbbbbbbkkeeekkk',
      '.kkkeeekkkkkkkkkkkkkeeekk.',
      '..kkeeekk.........kkeeekk.',
      '...kkkkk...........kkkkk..'
    ],
    colours: { '8': '#8fd3ff' }
  },
  bus: {
    group: 'Out and about', says: 'a bus',
    rows: [
      '.kkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
      'krrrrrrrrrrrrrrrrrrrrrrkkkkkkk',
      'krrrrrrrrrrrrrrrrrrrrrrkyyyyyk',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
      'kr888kk888kk888kk888kk8888888k',
      'kr888kk888kk888kk888kk8888888k',
      'kr888kk888kk888kk888kk8888888k',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
      'krrrrrrrrrrrrrrrrrk88krrrrrrrk',
      'kwwwwwwwwwwwwwwwwwk88kwwwwwwwk',
      'krrrrkkkkkrrrrrrrrk88kkkkkkryk',
      'kRRRkkkkkkkRRRRRRRk88kkkkkkkRk',
      'kkkkkkeeekkkkkkkkkkkkkkeeekkkk',
      '....kkeeekk..........kkeeekk..',
      '....kkeeekk..........kkeeekk..',
      '.....kkkkk............kkkkk...'
    ],
    colours: { '8': '#8fd3ff' }
  },
  guitar: {
    group: 'Music and festivals', says: 'a guitar',
    rows: [
      '....kkkk....',
      '...kkNNkk...',
      '....kNNk....',
      '...kkNNkk...',
      '....kkkk....',
      '....kNNk....',
      '....kNNk....',
      '....kNNk....',
      '..kkkNNkkk..',
      '.koooNNoook.',
      '.koooNNoook.',
      '.kookkkkook.',
      '..kokkkkok..',
      '.kookkkkook.',
      'kooooooooook',
      'kooooooooook',
      'koookkkkoook',
      'kooooooooook',
      'kooooooooook',
      '.kooooooook.',
      '..kkkkkkkk..'
    ],
    colours: { o: '#d98a3a' }
  },
  drums: {
    group: 'Music and festivals', says: 'a drum kit',
    rows: [
      '..kkkkkkk........kkkkkkk..',
      '..kyyyyyk........kyyyyyk..',
      '..kkkkkkk........kkkkkkk..',
      '.....e..............e.....',
      '.....e...kkkkkkkk...e.....',
      '.....e...krwwwwrk...e.....',
      '.....e...krrrrrrk...e.....',
      '.kkkkkkk.kkkkkkkk.kkkkkkk.',
      '.kwwwwwkkkwwwwwwkkkwwwwwk.',
      '.krrrrrkkwwwwwwwwkkrrrrrk.',
      '.krrrrrkwwwwwwwwwwkrrrrrk.',
      '.krrrrrkwwwwkkwwwwkrrrrrk.',
      '.kkkkkkkwwwwkkwwwwkkkkkkk.',
      '..k...kkwwwwwwwwwwkk...k..',
      '..k...krkwwwwwwwwkrk...k..',
      '.kk...krrkwwwwwwkrrk...kk.',
      '......kkkkkkkkkkkkkk......'
    ]
  },
  keyboard: {
    group: 'Music and festivals', says: 'a keyboard: a piano you plug in',
    rows: [
      'kkkkkkkkkkkkkkkkkkkkkkkkkkk',
      'kBBBBBBBBBBBBBBBBBBBBBBBBBk',
      'kBgBrByBBBBBBBBBBBBkkkkkkBk',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkk',
      'kwwkwkwewkwkwkwewkwkwewkwkk',
      'kwwkwkwewkwkwkwewkwkwewkwkk',
      'kwwkwkwewkwkwkwewkwkwewkwkk',
      'kwwewewewewewewewewewewewek',
      'kwwewewewewewewewewewewewek',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkk',
      '...kk.................kk...',
      '...kk.................kk...',
      '..kkkk...............kkkk..'
    ],
    colours: { B: '#2b2b33' }
  },
  microphone: {
    group: 'Music and festivals', says: 'a microphone on a stand: singing, speaking',
    rows: [
      '..kkkkkk..',
      '.kehehehk.',
      'kehehehehk',
      'khehehehek',
      'kehehehehk',
      '.khehehek.',
      '..kkkkkk..',
      '..khhhhk..',
      '...khhk...',
      '...khhk...',
      '...khhk...',
      '...kkkk...',
      '....kk....',
      '....kk....',
      '....kk....',
      '....kk....',
      '....kk....',
      '...kkkk...',
      '.kkkkkkkk.',
      'kkk....kkk'
    ],
    colours: { h: '#5f6b7a' }
  },
  speaker: {
    group: 'Music and festivals', says: 'a loudspeaker: music, loud sound',
    rows: [
      'kkkkkkkkkkkk',
      'kBBBBBBBBBBk',
      'kBBBkkkkBBBk',
      'kBBkeeeekBBk',
      'kBBkekkekBBk',
      'kBBkeeeekBBk',
      'kBBBkkkkBBBk',
      'kBBBBBBBBBBk',
      'kBBkkkkkkBBk',
      'kBkeeeeeekBk',
      'kBkekkkkekBk',
      'kBkekeekekBk',
      'kBkekkkkekBk',
      'kBkeeeeeekBk',
      'kBBkkkkkkBBk',
      'kBBBBBBBBBBk',
      'kkkkkkkkkkkk'
    ],
    colours: { B: '#2b2b33' }
  },
  headphones: {
    group: 'Music and festivals', says: 'headphones: listening',
    rows: [
      '...kkkkkkkk...',
      '..kBBBBBBBBk..',
      '.kBkkkkkkkkBk.',
      '.kBk......kBk.',
      'kBk........kBk',
      'kBk........kBk',
      'kkkk......kkkk',
      'krrk......krrk',
      'krrk......krrk',
      'krrk......krrk',
      'kkkk......kkkk'
    ],
    colours: { B: '#2b2b33' }
  },
  tent: {
    group: 'Music and festivals', says: 'a tent: camping, a festival',
    rows: [
      '.........kk.........',
      '.........kk.........',
      '........kggk........',
      '.......kgggGk.......',
      '......kggggGGk......',
      '.....kgggggGGGk.....',
      '....kggggkkGGGGk....',
      '...kgggggkkGGGGGk...',
      '..kgggggkNNkGGGGGk..',
      '.kgggggkNNNNkGGGGGk.',
      'kgggggkNNNNNNkGGGGGk',
      'kkkkkkkkkkkkkkkkkkkk'
    ],
    colours: { N: '#3a2a1a' }
  },
  'festival-stage': {
    group: 'Music and festivals', says: 'a festival stage, with its lights',
    rows: [
      'kkkkkkkkkkkkkkkkkkkkkkkkkkkk',
      'kekekekekekekekekekekekekekk',
      'kBBrrBBkkkkBBrrBBkkkkBBrrBBk',
      'kBBBBBBkyykBBBBBBkttkBBBBBBk',
      'kBBBBBBBYYBBBBBBBBTTBBBBBBBk',
      'kBBBBBBBYYBBBBBBBBTTBBBBBBBk',
      'kkkkkBBYYYYBBBBBBTTTTBBkkkkk',
      'kkeekBBYYYYBBwwBBTTTTBBkeekk',
      'kkeekBYYYYYYBwwBTTTTTTBkeekk',
      'kkkkkBYYYYYYBeBBTTTTTTBkkkkk',
      'kkeekYYYYYYYYeBTTTTTTTTkeekk',
      'kkeekYYYYYYYYeBTTTTTTTTkeekk',
      'kkeekYYYYYYYeeeTTTTTTTTkeekk',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkkk',
      'kNNNNNNNNNNNNNNNNNNNNNNNNNNk',
      'kNNNNNNNNNNNNNNNNNNNNNNNNNNk',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkkk'
    ],
    colours: { B: '#2b2b33', N: '#5a3418', Y: '#fff0b8', P: '#f29a9a', T: '#a9ecde' }
  },
  wristband: {
    group: 'Music and festivals', says: 'a festival wristband: a ticket you wear',
    rows: [
      '....kkkkkkkk....',
      '..kkppppppppkk..',
      '.kppkkkkkkkkppk.',
      'kppk........kppk',
      'kppk........kppk',
      'kppkkkkkkkkkkppk',
      '.kpppppyypppppk.',
      '.kkppppyyppppkk.',
      '...kkkkkkkkkk...'
    ]
  },
  bunting: {
    group: 'Music and festivals', says: 'bunting: flags for a party or a festival',
    rows: [
      'kkkkkkkkkkkkkkkkkkkkkkkkkk',
      'krrrrkyyyykbbbbkggggkppppk',
      '.krrk.kyyk.kbbk.kggk.kppk.',
      '.krrk.kyyk.kbbk.kggk.kppk.',
      '..kk...kk...kk...kk...kk..'
    ]
  },
  ticket: {
    group: 'Music and festivals', says: 'a ticket: for a gig, a show, a match or a train',
    rows: [
      'kkkkkkkkkkkkkkkkk',
      'kyyyyyyyyyykyyyyk',
      'yykkkkkkkyyyyyyyy',
      'kyyyyyyyyyykyyyyk',
      'kykkkkkyyyyyyyyyk',
      'kyyyyyyyyyykyyyyk',
      'kkkkkkkkkkkkkkkkk'
    ]
  },
  plate: {
    group: 'Food and drink', says: 'a plate of food: a meal',
    rows: [
      '....kkkkkkkkk....',
      '..kkwwwwwwwwwkk..',
      '.kwwGGgwwnnnwwwk.',
      'kwwGgggwnnnnnyywk',
      'kwwwGgwwwnnnyyywk',
      '.kwwwwwwwwwwwwwk.',
      '..kkwwwwwwwwwkk..',
      '....kkkkkkkkk....'
    ]
  },
  mug: {
    group: 'Food and drink', says: 'a mug of tea or coffee',
    rows: [
      '...e..e.....',
      '..e..e......',
      '...e..e.....',
      'kkkkkkkkk...',
      'kwwwwwwwkkk.',
      'kwrrwwwwk.k.',
      'kwrrwwwwk.k.',
      'kwwwwwwwkkk.',
      'kwwwwwwwk...',
      '.kkkkkkk....'
    ]
  },
  pizza: {
    group: 'Food and drink', says: 'a pizza',
    rows: [
      '....kkkkkkkk....',
      '..kkyyyyyyyykk..',
      '.kyyrryyyyrryyk.',
      'kyyyrryyggyrryyk',
      'kyggyyyyggyyyyyk',
      'kyggyyrryyyyggyk',
      'kyyyyyrryyyyggyk',
      '.kyrryyyyyrryyk.',
      '..kkyyyyyyyykk..',
      '....kkkkkkkk....'
    ],
    colours: { y: '#f0c060' }
  },
  burger: {
    group: 'Food and drink', says: 'a burger',
    rows: [
      '...kkkkkkkk...',
      '.kkooooooookk.',
      'koowoooowooook',
      'kkkkkkkkkkkkkk',
      'kggggggggggggk',
      'kyyyyyyyyyyyyk',
      'kNNNNNNNNNNNNk',
      'kkkkkkkkkkkkkk',
      'kooooooooooook',
      '.kkkkkkkkkkkk.'
    ],
    colours: { o: '#d99a4a', N: '#6a3a1a' }
  },
  cake: {
    group: 'Food and drink', says: 'a birthday cake',
    rows: [
      '...y...y...y...',
      '...r...r...r...',
      '...r...r...r...',
      '.kkkkkkkkkkkkk.',
      'kwwwwwwwwwwwwwk',
      'kwpwwpwwwpwwpwk',
      'kpppppppppppppk',
      'kpppppppppppppk',
      'kwwwwwwwwwwwwwk',
      'kpppppppppppppk',
      'kkkkkkkkkkkkkkk',
      'eeeeeeeeeeeeeee'
    ],
    colours: { p: '#ff9fc4' }
  },
  'ice-cream': {
    group: 'Food and drink', says: 'an ice cream',
    rows: [
      '...kkkk...',
      '..kppppk..',
      '.kppppppk.',
      '.kwwwwwwk.',
      'kwwwwwwwwk',
      'kkkkkkkkkk',
      '.kyoyoyok.',
      '.koyoyoyk.',
      '..kyoyok..',
      '..koyoyk..',
      '...kyok...',
      '...kkkk...'
    ],
    colours: { p: '#ff9fc4', y: '#f0c060', o: '#c98a3a' }
  },
  fridge: {
    group: 'In the kitchen', says: 'a fridge',
    rows: [
      'kkkkkkkkkkkk',
      'kwwwwwwwwwwk',
      'kwwwwwwwwkwk',
      'kwwwwwwwwkwk',
      'kwwwwwwwwwwk',
      'kkkkkkkkkkkk',
      'kwwwwwwwwwwk',
      'kwwwwwwwwkwk',
      'kwwwwwwwwkwk',
      'kwwwwwwwwkwk',
      'kwwwwwwwwwwk',
      'kwwwwwwwwwwk',
      'kwwwwwwwwwwk',
      'kwwwwwwwwwwk',
      'kkkkkkkkkkkk',
      '.kk......kk.'
    ]
  },
  cooker: {
    group: 'In the kitchen', says: 'a cooker: an oven and hob',
    rows: [
      'kkkk.kkkkkk.kkkk',
      'kkkkkkkkkkkkkkkk',
      'keeeeeeeeeeeeeek',
      'kekkekkeekkekkek',
      'keeeeeeeeeeeeeek',
      'kkkkkkkkkkkkkkkk',
      'kwwwwwwwwwwwwwwk',
      'kwwkkkkkkkkkkwwk',
      'kwwwwwwwwwwwwwwk',
      'kwkkkkkkkkkkkkwk',
      'kwkBBBBBBBBBBkwk',
      'kwkBeeeeeeeeBkwk',
      'kwkBBooooooBBkwk',
      'kwkkkkkkkkkkkkwk',
      'kwwwwwwwwwwwwwwk',
      'kkkkkkkkkkkkkkkk'
    ],
    colours: { B: '#2b2b33' }
  },
  'washing-machine': {
    group: 'In the kitchen', says: 'a washing machine',
    rows: [
      'kkkkkkkkkkkkkk',
      'kwwwwwwwwwwwwk',
      'kwekeeewwgwrwk',
      'kwwwwwwwwwwwwk',
      'kkkkkkkkkkkkkk',
      'kwwwwkkkkwwwwk',
      'kwwwkeeeekwwwk',
      'kwwkebtbbekwwk',
      'kwwkettbbekwwk',
      'kwwkebbbbekwwk',
      'kwwkebbbbekwwk',
      'kwwwkeeeekwwwk',
      'kwwwwkkkkwwwwk',
      'kwwwwwwwwwwwwk',
      'kkkkkkkkkkkkkk'
    ]
  },
  briefcase: {
    group: 'Work and tools', says: 'a briefcase: work, an office job',
    rows: [
      '.....kkkkkk.....',
      '.....kk..kk.....',
      'kkkkkkkkkkkkkkkk',
      'knnnnnnnnnnnnnnk',
      'knnnnnnyynnnnnnk',
      'kNNNNNNyyNNNNNNk',
      'knnnnnnnnnnnnnnk',
      'knnnnnnnnnnnnnnk',
      'knnnnnnnnnnnnnnk',
      'kkkkkkkkkkkkkkkk'
    ]
  },
  toolbox: {
    group: 'Work and tools', says: 'a toolbox: repairs, a trade',
    rows: [
      '.....kkkkkk.....',
      '.....k....k.....',
      '..kkkkkkkkkkkk..',
      '.krrrrrrrrrrrrk.',
      'kkkkkkkkkkkkkkkk',
      'krrrrrrrrrrrrrrk',
      'krrrrrrkkrrrrrrk',
      'krrrrrrkkrrrrrrk',
      'kRRRRRRRRRRRRRRk',
      'kkkkkkkkkkkkkkkk'
    ]
  },
  spanner: {
    group: 'Work and tools', says: 'a spanner: fixing something',
    rows: [
      'kk....kk',
      'kek..kek',
      'keekkeek',
      '.keeeek.',
      '..keek..',
      '..keek..',
      '..keek..',
      '..keek..',
      '..keek..',
      '..keek..',
      '.keeeek.',
      'keekkeek',
      'kek..kek',
      'kk....kk'
    ]
  },
  ladder: {
    group: 'Work and tools', says: 'a ladder',
    rows: [
      'kk......kk',
      'kek....kek',
      'kekkkkkkek',
      'keeeeeeeek',
      'kekkkkkkek',
      'kek....kek',
      'kekkkkkkek',
      'keeeeeeeek',
      'kekkkkkkek',
      'kek....kek',
      'kekkkkkkek',
      'keeeeeeeek',
      'kekkkkkkek',
      'kek....kek',
      'kekkkkkkek',
      'keeeeeeeek',
      'kekkkkkkek',
      'kek....kek',
      'kek....kek',
      'kkk....kkk'
    ],
    colours: { e: '#c9ced6' }
  },
  suitcase: {
    group: 'Travel', says: 'a suitcase: a trip, a holiday',
    rows: [
      '.....kkkk.....',
      '.....k..k.....',
      '.kkkkkkkkkkkk.',
      'kbbbbbbbbbbbbk',
      'kbbkbbbbbbkbbk',
      'kbbkbbbbbbkbbk',
      'kbbkbbbbbbkbbk',
      'kbbkbbbbbbkbbk',
      'kbbkbbbbbbkbbk',
      'kbbbbbbbbbbbbk',
      '.kkkkkkkkkkkk.',
      '.kk........kk.'
    ],
    colours: { b: '#2f7d9a' }
  },
  bike: {
    group: 'Travel', says: 'a bike',
    rows: [
      '.....kkkk.....kkkk....',
      '......kk......k..k....',
      '......rk......r.......',
      '.......rrrrrrrrr......',
      '......rr....rr.r......',
      '...kkkkkr..rrkkkkkk...',
      '..kk.rrkkr.rkk..r.kk..',
      '.kk.rr..kkrrk...r..kk.',
      '.k..r....krrk...r...k.',
      '.k..rrrrrrkkk...k...k.',
      '.k.......kkrk.......k.',
      '.kk.....kk.kkk.....kk.',
      '..kk...kk....kk...kk..',
      '...kkkkk......kkkkk...'
    ]
  },
  train: {
    group: 'Travel', says: 'a train',
    rows: [
      '..kkkkkkkkkkkkkkkkkkkkkkk...',
      '.kgggggggggggggggggggggggk..',
      'kgk88kk88kk88kk88kk88kkkkkk.',
      'kgk88kk88kk88kk88kk88kk888k.',
      'kgkkkkkkkkkkkkkkkkkkkkk8888k',
      'kgggggggggggggggggggggkkkkkk',
      'kyyyyyyyyyyyyyyyyyyyyyyyyyyk',
      'kggggggggggggggggggggggggwwk',
      'kGGGGGGGGGGGGGGGGGGGGGGGGGGk',
      'kkkkkkkkkkkkkkkkkkkkkkkkkkkk',
      '..kkkkkkkk........kkkkkkkk..',
      '..keekkeek........keekkeek..',
      '..keekkeek........keekkeek..',
      '...kk..kk..........kk..kk...'
    ],
    colours: { '8': '#8fd3ff' }
  },
  taxi: {
    group: 'Travel', says: 'a taxi',
    rows: [
      '...........kkkk...........',
      '...........kyyk...........',
      '........kkkkkkkkk.........',
      '.......k88888k8888k.......',
      '......k888888k88888k......',
      '.kkkkkkkkkkkkkkkkkkkkkkkk.',
      'kBBBBBBBBBBBkBBBBBBBBBBBBk',
      'kRBBBBBBBBBBkBBBBBBBBBBByk',
      'kBBkkkkkBBBBBBBBBBBkkkkkBk',
      'kBkkeeekkBBBBBBBBBkkeeekkk',
      '.kkkeeekkkkkkkkkkkkkeeekk.',
      '...kkkkk...........kkkkk..'
    ],
    colours: { '8': '#8fd3ff', B: '#2b2b33' }
  },
  plane: {
    group: 'Travel', says: 'an aeroplane: flying',
    rows: [
      '...kk.....................',
      '...kbk....................',
      '...kbbk...................',
      '...kbbbk..........kkk.....',
      '.kkkkkkkkkkkkkkkkkwwwkk...',
      'kwwwwwwwwwwwwwwwwwwwwwwkk.',
      'kwkbkbkbkbkbkbkbkbkbkk8wk.',
      'kwwwwwwwwwwwwwwwwwwwwwwwwk',
      '.kkkkkkkkkkkwwwwkkkkkkkkk.',
      '...........kwwwk..........',
      '..........kwwwk...........',
      '..........kkkk............'
    ],
    colours: { '8': '#8fd3ff' }
  },
  football: {
    group: 'Sport and play', says: 'a football',
    rows: [
      '....kkkkk....',
      '..kkwkkkwkk..',
      '.kwwwwkwwwwk.',
      '.kwwwwewwwwk.',
      'kkwwwkkkwwwkk',
      'kkkekkkkkekkk',
      'kkwwkkkkkwwkk',
      'kwwwwkkkwwwwk',
      'kwwwewwwewwwk',
      '.kwewwwwwewk.',
      '.kkkwwwwwkkk.',
      '..kkwwwwwkk..',
      '....kkkkk....'
    ]
  },
  'games-controller': {
    group: 'Sport and play', says: 'a games controller: video games',
    rows: [
      '..kkkkkkkkkkkkk..',
      '.kBBBBBBBBBBBBBk.',
      'kBBkBBBBBBBByBBBk',
      'kBkkkBBBBBBgBbBBk',
      'kBBkBBkBkBBBrBBBk',
      'kBBBBBBBBBBBBBBBk',
      'kBBBBkkkkkkkBBBBk',
      '.kBBk.......kBBk.',
      '..kk.........kk..'
    ],
    colours: { B: '#4a4f5a' }
  },
  goal: {
    group: 'Sport and play', says: 'a football goal and its net',
    rows: [
      'kkkkkkkkkkkkkkkkkkkkkk',
      'kwwwwwwwwwwwwwwwwwwwwk',
      'kwke...e...e...e...kwk',
      'kwk.e.e.e.e.e.e.e.ekwk',
      'kwk..e...e...e...e.kwk',
      'kwk.e.e.e.e.e.e.e.ekwk',
      'kwke...e...e...e...kwk',
      'kwk.e.e.e.e.e.e.e.ekwk',
      'kwk..e...e...e...e.kwk',
      'kwk.e.e.e.e.e.e.e.ekwk',
      'kwk................kwk',
      'kkk................kkk'
    ]
  },
  tree: {
    group: 'Nature and the garden', says: 'a tree',
    rows: [
      '......kkkkkk......',
      '....kkggggggkk....',
      '...kggggggGgggk...',
      '..kgggGggggggggk..',
      '.kggggggggggGgggk.',
      '.kgggggGggggggggk.',
      'kgggGgggggggGggggk',
      'kggggggggGggggggGk',
      '.kgggGggggggggggk.',
      '..kkgggggggGggkk..',
      '....kkkknnkkkk....',
      '.......knnk.......',
      '.......knnk.......',
      '.......knnk.......',
      '......knnnnk......',
      '.....kkkkkkkk.....'
    ]
  },
  flowers: {
    group: 'Nature and the garden', says: 'flowers',
    rows: [
      '..kk.....kk.....kk..',
      '.kyyk...krrk...kppk.',
      'kyooyk.kryyrk.kpyypk',
      '.kyyk...krrk...kppk.',
      '..kk.....kk.....kk..',
      '..GG.....GG.....GG..',
      '..GG.....GG.....GG..',
      'g.GG.g.g.GG.g.g.GG.g',
      'ggGGgg.ggGGgg.ggGGgg',
      '.gGGg...gGGg...gGGg.',
      '..GG.....GG.....GG..',
      '..GG.....GG.....GG..'
    ]
  },
  'plant-pot': {
    group: 'Nature and the garden', says: 'a plant in a pot',
    rows: [
      '...kk..kk...',
      '..kggkkggk..',
      '.kggggggggk.',
      '..kgggGggk..',
      '...kkggkk...',
      '....kggk....',
      'kkkkkkkkkkkk',
      'kooooooooook',
      '.koooooooook',
      '.kooooooook.',
      '..kooooook..',
      '..kkkkkkkk..'
    ],
    colours: { o: '#c8643a' }
  },
  umbrella: {
    group: 'Nature and the garden', says: 'an umbrella: rain',
    rows: [
      '.........kk.........',
      '......kkkkkkkk......',
      '....kkrrkwwkrrkk....',
      '...krrrrkwwkrrrrk...',
      '..krrrrkwwwwkrrrrk..',
      '.krrrrrkwwwwkrrrrrk.',
      '.krrrrkwwwwwwkrrrrk.',
      'krrrrrkwwwwwwkrrrrrk',
      'krrkkrkwwkkwwkrkkrrk',
      'kkk..kkkkkkkkkk..kkk',
      '.........kk.........',
      '.........kk.........',
      '.........kk.........',
      '.........kk.........',
      '.........kk.........',
      '.........kk.........',
      '.........kk..k......',
      '.........kk.kk......',
      '..........kkk.......'
    ]
  },
  backpack: {
    group: 'School', says: 'a school bag',
    rows: [
      '....kkkkk....',
      '...kk...kk...',
      '..kkkkkkkkk..',
      '.kbbbbbbbbbk.',
      'kbbbbbbbbbbbk',
      'kbbkkkkkkkbbk',
      'kbkbbbbbbbkbk',
      'kbkbbyybbbkbk',
      'kbkkkkkkkkkbk',
      'kbbbbbbbbbbbk',
      'kBBBBBBBBBBBk',
      '.kkkkkkkkkkk.'
    ]
  },
  books: {
    group: 'School', says: 'a pile of books: reading, learning',
    rows: [
      '..kkkkkkkkkkkkkk',
      '..kbbbbbbbbbbbbk',
      '..kbbwwwwwwwwwwk',
      '..kbbbbbbbbbbbbk',
      'kkkkkkkkkkkkkkkk',
      'krrrrrrrrrrrrk..',
      'krrwwwwwwwwwwk..',
      'krrrrrrrrrrrrk..',
      'kkkkkkkkkkkkkkkk',
      '.kgggggggggggggk',
      '.kggwwwwwwwwwwwk',
      '.kgggggggggggggk',
      '.kkkkkkkkkkkkkkk'
    ]
  },
  balloons: {
    group: 'Celebrations', says: 'balloons: a party',
    rows: [
      '..........kkk..........',
      '.........kyyyk.........',
      '..kkk...kywyyyk...kkk..',
      '.krrrk..kyyyyyk..kbbbk.',
      'krwrrrk.kyyyyyk.kbwbbbk',
      'krrrrrk..kyyyk..kbbbbbk',
      'krrrrrk...kkk...kbbbbbk',
      '.krrrk.....k.....kbbbk.',
      '..kkk......k......kkk..',
      '...k.......k.......k...',
      '....k......k......k....',
      '.....k.....k.....k.....',
      '......k....k....k......',
      '.......k...k...k.......',
      '........k..k..k........',
      '.........k.k.k.........',
      '..........kkk..........',
      '...........k...........'
    ]
  },
  // ----- pets: whole, facing right as the player's vehicles do; the icons of the same names are only the face
  cat: {
    group: 'Pets', says: 'a cat',
    colours: { O: '#d9701c', P: '#f29ac0' },
    rows: [
      '.........k......k.',
      '........kok....kok',
      '........kookkkkook',
      '........koooOOoook',
      '.kk.....kokooookok',
      'koOk....koowPPwook',
      'kook.....kowwwwok.',
      'kook...kkooooook..',
      'kOok..kooooowwok..',
      '.kookkooOooowwok..',
      '.kOookoOoooowwok..',
      '..koooooOooowwok..',
      '..kkoooooookowok..',
      '...koooooookowok..',
      '...koooooookwwkwk.',
      '...kkkkkkkkkkkkkk.'
    ]
  },
  dog: {
    group: 'Pets', says: 'a dog',
    colours: { n: '#a8662f', N: '#7a4a24' },
    rows: [
      '..........kkkkkk...',
      '.........kNNnnnnk..',
      '.kk.....kNNNnnnnnk.',
      'knnk....kNNNnnknnk.',
      '.knk....kNNNnnnnnkk',
      '.knkkkkkkkNknnnnnnk',
      '.knnnnnnnnnnnnkkrk.',
      '.knnnNNNnnnnnnk.k..',
      '.knnnNNnnnnnnnk....',
      '.knnnnnnnnnnnnk....',
      '.knnkNkkkkNknnk....',
      '.knnkNk..kNknnk....',
      '.knnkNk..kNknnk....',
      '.ksssksk.ksksssk...',
      '.kkkkkkk.kkkkkkk...'
    ]
  }
};

/** The things by what they are about, for the guides people and agents choose from. */
export const THING_GROUPS = Object.entries(THINGS).reduce((groups, [name, thing]) => {
  (groups[thing.group] ??= []).push(name);
  return groups;
}, {});

/**
 * The things whose names say more than their pictures show, each with what it is, as the guides list them: a writer
 * that took "keyboard" for any keyboard showed the piano one in two things to try on typing, and an envelope for a
 * letter of the alphabet (21 Dec 2026). Any other kind is named plainly (service/mcp.mjs) or drawn (scripts/skill.mjs).
 */
export const ONLY = Object.freeze({
  keyboard: "a piano's", letter: 'in its envelope', mast: 'a phone mast', printer: 'an office printer', plate: 'of food',
  card: 'a bank card', goal: 'a football goal', bill: 'to pay', speaker: 'a loudspeaker', socket: 'for a plug',
  server: 'a computer', bank: 'for money', bed: 'to sleep in'
});
