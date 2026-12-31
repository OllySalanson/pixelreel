# The website

The website at the service's own address ([pixelreel.pro](https://pixelreel.pro)): what Pixel
Reel is, how to add it to Claude, the press kit, and privacy, terms and credits. The
[service](../service.md) serves it, and everything it shows lives in [`site/`](../../site).

- [Who it is built for](#who-it-is-built-for)
- [How it fits together](#how-it-fits-together)
- [On a phone's home screen](#on-a-phones-home-screen)
- [Who reads](#who-reads)
- [Changing it](#changing-it)
- [The reels it plays](#the-reels-it-plays)
- [Design log](#design-log)

## Who it is built for

People who find reading hard work. Every choice follows from that:

- **Letters.** Lexend, large (20px, 18px on a phone), with open spacing and lines no longer
  than about 60 characters. Never justified, never in italics, never all in capitals for a
  sentence.
- **Words.** Short sentences in everyday words, a few to a section. No walls of text.
- **Whole words.** No word is ever cut in two at the end of a line, whatever the screen and
  the letters. When there is not room, things go under each other instead.
- **Paper.** Dark ink on cream rather than black on white, which dazzles some readers.
  Words never sit on a pattern or a picture: even the stars keep clear of them.
- **Buttons.** Every main thing to do is a big button that says what it does.
- **Make it comfy.** A panel on every page, opened by Easier reading at the foot (and by the box on the home page, and in the account's menu), changes the letters (Lexend, Atkinson
  Hyperlegible Next or OpenDyslexic), their size and spacing, the colour of the paper (cream,
  five tints or dark),
  whether pictures move, how fast a reel is read, whether every word he says is written
  under the pictures, and whether a press on any words reads them aloud. It is kept on the reader's device only.
- **Your country.** The key at the right of the bar shows the country reels are made for (a
  globe and its short name, such as UK) and opens a list to find another by a few letters,
  with England, Scotland, Wales and Northern Ireland under the United Kingdom, and Anywhere.
  Until one is chosen it is guessed from the device's time zone (`site/js/place.js`). It is
  kept on the reader's device and goes with each reel they make (docs/service.md, "Told
  what day it is, and where the visitor is").
- **A ruler to keep your place.** Make it comfy can lay a clear band across the page, with
  the rest dimmed, that follows the pointer or a finger: the reading ruler many dyslexic
  readers use on paper. It gets out of the way of a reel that is playing.
- **Press words to hear them.** Make it comfy can have a press on any heading, paragraph
  or line of the site read it aloud, in the device's own voice. A press on a question reads
  the question and its answer. The reels summarise a page; this reads its actual words,
  such as the steps for adding Pixel Reel to Claude. The plain pages and the pages of steps
  also have a button, "Read this page to me", that reads the whole of them, top to bottom.
- **Nothing lost with the sound off.** A reel shows a few words and Peter says the rest.
  Every word in Make it comfy writes all he says under the picture instead. Sound on and
  off change only the sound, so nothing on the page moves when they are pressed.
- **A place kept in the words.** Where every word is written, the sentence being said is
  gold as it is said, so nobody has to hunt for where the voice has got to. The same goes
  for the site's own words when they are read aloud.
- **As big as the screen.** Every player has a button in the corner of its picture that
  fills the whole screen with the reel, for anyone who needs it large. On a phone held on
  its side, pressing Play fills the screen without being asked, and so does turning it while a film plays; turned
  upright it gives the page back (`turned` in `site/js/player.js`).
- **On paper, too.** Under a reel, every scene is laid out on one page: its picture and its
  few words. Print it, and how to read the gas meter is on the fridge. The paper carries the
  reel's own QR code, so pointing a phone at the fridge has it read out.
- **Watch instead.** Under the box on the home page is a reel to watch first, and the
  examples under it. A page of words (Add to Claude, the phone page, the privacy page and
  the terms) has a "Make a pixel reel about this" button that plays a reel of it, made earlier.
- **Calm.** Sound only ever starts on a press. Pictures hold still for anyone whose device
  asks for less motion, or who chooses Still.
- **One press away.** Pixel Reel can be added to a phone's home screen, so nobody has to
  type an address or find a tab again. It opens there with no internet, too.
- **No address to type.** To get from a computer to a phone, point the phone's camera at
  a square of pixels (a QR code). Typing an address letter by letter is its own kind of
  reading.

Pixel art is for pictures; words are always in plain letters. One pixel of the page's pixel
art is `--u` (4px) wide everywhere, so buttons, borders, icons and scenery sit on one grid.

The site's own voice is Peter's: warm, plain, British, a little cheeky. Plain dashes only.
Peter reads every reel the site plays, and every made reel unless someone chooses another
narrator ([Who reads](#who-reads)).

## How it fits together

| File | Does |
| --- | --- |
| `site/layout.html` | The shell every page shares: the bar across the top, the foot, Make it comfy and the theatre. |
| `site/pages/*.html`, `*.md` | A page each. The comment at the top holds its `title` and `description`. Plain pages are Markdown. `reel.html` is the page every shared reel is watched on (`/r/<id>`), and `watch.html` the page each of the site's own reels has to be sent by (`/watch/<name>`: the examples in `EXAMPLES`, in `service/site.mjs`, which also writes their posters). |
| `site/css/site.css` | The whole look. |
| `site/js/` | `main.js` wakes the page up; `player.js` is the player; `theatre.js` plays a reel over the page; `shots.js` draws reel pictures as illustrations; `scenery.js` and `landscape.js` draw the scenes behind the bands of sky and night (a morning on every paper but Dark); `comfort.js` is Make it comfy; `boot.js` runs before the page is drawn, to put its settings back, to say whether this device has reels of its own (for the home page's greeting), and to keep the bar across the top on one row; `signal.js` is the test card on a page that is not there; `maker.js` writes what to say to Claude; `watch.js` is the page a shared reel is watched on; `send.js` copies words and passes a reel on; `count.js` counts visits with Google Analytics, where the service says to; `ruler.js` is the reading ruler; `pace.js` is the speeds a reel is read at, and the clock that lets it; `choices.js` keeps what is chosen in Easier reading, and with the player's speed key; `sprites.js` is the site's own pixel art. |
| `site/js/menu.js` | The bar across the top: the one menu, under the little person of somebody signed in, and Make a reel, which joins the bar once nothing on the screen says so. Four things at most are in the bar, each a way to make, watch, send or buy; anything else goes in that menu or at the foot (`test/bar.test.js`). `boot.js` keeps it on one row. |
| `site/js/aloud.js` | Press words to hear them: works out what a press reads (never a button, a link or a player), and says it with the browser's own voice a sentence at a time, at the pace chosen. It takes its turn with the players, so only one thing talks. |
| `site/js/bank.js`, `service/shelf.mjs` | The picture bank's page (`/bank`): every picture drawn so far, searched, each group's pictures fetched as the page comes near it ([bank.md](../bank.md#on-the-website)). |
| `site/js/sofa.js`, `site/js/films.js` | The sofa on the prices page (`/plans`): draws everybody on it from one sheet (`site/art/sofa.png`, where each is on it in `sofa-cast.js`), has what one of them asked play once over their head, and has whoever is pointed at ask a few at once, each of which turns over into its cartoon ([service.md](../service.md)). The little reels are read out of `site/art/wall-*.films`, which `service/wall.mjs` lists and `scripts/wall.mjs` makes. |
| `site/js/ticket.js` | The ticket that tears off out of a key on the sofa, and is at the head of the way in and of the step before paying ([service.md](../service.md)): its paper, and Reelie in his cap, are drawn on a canvas under the seat's own words |
| `site/js/qr.js` | Makes a QR code from an address, with nothing loaded from anywhere else. The service draws it into a page where the page says `{{scan}}`: the code that opens the page about the phone. |
| `site/js/app.js`, `site/js/sw.js` | Pixel Reel as an app on a phone: [below](#on-a-phones-home-screen). |
| `site/js/sheet.js` | The whole reel on one page, under the player on a reel's page: every scene's finished picture with its few words, to glance over and to print. The print rules at the foot of `site.css` leave nothing else on the paper. |
| `site/js/line.js`, `src/line.js` | Changing a line of a reel, for whoever made it: the words pressed under the picture or on a scene under the reel, the box they are typed over in, and what the scene shows following the new words as they are typed. What the service does with a line is in [service.md](../service.md#a-line-changed). |
| `site/js/follow.js` | Following the words: splits a line into its sentences and works out which is being said, for the player to mark where every word is written. |
| `site/fonts/`, `site/art/` | The fonts (with their licences), and the icons, logos and share picture. |
| `service/site.mjs` | Puts a page together: the layout, the page, and the `{{names}}` in them. |
| `service/static.mjs` | Serves the files a page loads, and only those. |
| `scripts/site-art.mjs` | Draws `site/art/` from the sprites and the landscape (`npm run site-art`). |
| `site/js/given.js`, `service/try.mjs`, `service/writer.mjs` | Make it right here, where the service has Claude write a reel for a visitor from what they type, paste, drop or photograph. Off by default: [service.md](../service.md#make-it-right-here). |

A page can say `{{url}}`, `{{mcp}}` (the connector's address) and `{{add}}` (the link that
opens Claude with the connector filled in), `{{icon:letter:4}}` for an everyday icon and
`{{sprite:reelie:2}}` for one of the site's own, drawn as crisp SVG four (or two) pixels to
the pixel, `{{player:pixel-reel}}` for a player of a reel in `reels/`, and `{{scan}}` for the
QR code that opens the page about the phone (`{{scanthis}}` for one that opens the page it
is on, as a reel's page has).

The player is the real one underneath: `site/js/player.js` uses the same timing, narrator,
kit and transitions as `src/main.js`, with the site's own buttons round it. The pages work
without JavaScript, except that reels need it to play.

A page loads nothing from anywhere else, sets no cookies, and its content security policy
(`SITE_POLICY` in `service/site.mjs`) allows only the site's own files. The one exception is
Google Analytics, where the service counts visits (`PIXELREEL_ANALYTICS`, as live; see
[service.md](../service.md#counting-visits)): then the policy lets in Google's script, and the
foot, the home page and the privacy page say what is counted. That rules out
inline styles and scripts, so pages have none (`test/site.test.js` checks).

An address that is nearly right still gets there. A link to a reel is often copied with
the full stop or the bracket that came after it in a message, and an address is often typed
with a capital letter or a slash on the end, so the service sends those on to the address
that was meant (`addressMeant` in `service/site.mjs`: `/r/<id>.` to `/r/<id>`, `/Claude/` to
`/claude`). It never changes a reel's id, in which capitals count, and it guesses at
nothing: an address that is not near one of the site's own gets the usual "Nothing here",
and anything else under `/r/` gets "No reel here", which says the link may not be right.

Search engines are asked to keep out (`noindex`, and `/robots.txt`) until it is chosen to
have the website listed. `PIXELREEL_LISTED=1` lets them list it, and is on at pixelreel.pro (24 Dec 2026). Reels are never
listed: every `/r/` answer says `noindex`, which a search engine obeys only on a page it may read, so `/robots.txt` lets
the search engines (`SEARCH_ROBOTS`) read reels and keeps every other robot from them. The pages about somebody's own account
(`UNLISTED_PAGES`) and an address with nothing there say `noindex` too. The robots that draw a link's picture where somebody
posts it (X, LinkedIn, Facebook and the rest: `PREVIEW_ROBOTS` in `service/site.mjs`) are let in
by name, listed or not, as X shows a bare address for a page its robot may not read.

**What a search and a shared link show** is a page's title and description, so they say what this is in the word people use for it: a cartoon. In a test of our own (24 Dec 2026)
95 searches in 96 for the site, the day after, had that word in them, and no title did. A public reel's title says it by itself (`watchTitle` in `service/site.mjs`), but
not where the reel is serious (`SERIOUS`): on a pension letter it read as a joke. A title is at most 600 pixels wide in Arial at 20, where a search on a laptop cuts it
short, and says "cartoon" the once (`test/site.test.js`).

## On a phone's home screen

Pixel Reel can be added to a phone's home screen, where it opens on a screen of its own like
any other app (an installable web app). Three things make it one:

- **What a phone is told** (`site/art/site.webmanifest`, written by `appManifest()` in
  `service/site.mjs`, and drawn into `site/art/` by `npm run site-art`): its name and icons, that it opens on a screen of its own, and
  what to offer when its icon is pressed and held. The `maskable` icons keep Reelie well
  inside the middle, as a phone may cut an icon into a circle.
- **The service worker** (`site/js/sw.js`, served as `/sw.js`, because a browser lets a
  worker look after only the pages beside and below its own address). It keeps a copy, on
  the device, of each page the site has shown, the files they load, and each of the site's
  own recordings that has been played. With a connection everything still comes from the
  service, as fresh as ever, so a change to the site shows on the next visit: a kept copy
  is only for when there is no connection, when the service is in trouble, or when it has
  not answered in four seconds. Scripts and styles
  have their version in their address, `/v/<version>/site/js/main.js` (`codeVersion` in `service/static.mjs`, one for all of them
  together), so they are kept for good, a kept one is the very one a page asks for, and no page is ever given another
  version's. Named the same from one version to the next, they failed twice: the new page ran an old script from the
  browser's own copy, and the new Your country key did nothing when pressed (16 Dec 2026); and it ran the kept one, given
  where the new could not be fetched that moment, and the new Sign in button did nothing (23 Dec 2026). The worker keeps the last
  three versions, and any that a kept reel runs. The first script of a page, `boot.js`, loads the page anew, once, where the page is
  from before pages said their version, where its version is gone, or where its scripts or styles did not come. So name a script
  or styles in a page by its plain address, as ever (`ofVersion` puts the version in), and in a script by where it stands beside
  it (`./door.js`), never from the root. A page
  never kept is answered with `/offline`. It never
  keeps what the service says not to (`no-store`, as a made reel's page is), and leaves
  `/mcp`, `/try` and video alone. Change how it keeps things, and change the number at the
  end of its caches' names, so that it throws away what the older version kept.
- **The page that shows how** (`/app`), and `site/js/app.js`, which starts the worker and
  works anything with `data-install`. Chrome on Android (and on a computer) will do the
  adding itself, so there the button does it in one press. An iPhone will not, so there the
  page opens on that iPhone's own presses. `site/js/whichphone.js` says which device it is, and
  which button opens the way in there, before anything is drawn; both change as phones do, so
  read them off Apple's and Google's own pages (their addresses are in `test/pocket.test.js`).

- **Reels kept to play with no internet** (`site/js/kept.js`). A made reel belongs to
  whoever has its link, so nothing of it is kept unless someone asks: with Save on its
  page (which says "Saved. It plays here with no internet."), or by having Pixel Reel on their home screen, where each reel they
  open is kept for them. A kept reel is its page, its `play.json` and its recordings, in a
  store of its own (`KEPT` there, `REELS` in the worker: the same name). The worker still
  asks the service first, and answers from the kept copy when the service cannot be
  reached, is in trouble, or has not answered in four seconds, as with any page. The copy stays until it is taken off, or the service says the reel has gone. Once a day, whichever page is open, the
  service is asked of every reel kept (`lookOver`), as whoever saved one may not open it again until they are on a train: it goes
  where its maker has deleted it, and is kept afresh where they have changed a line of it (`putRight`). Home and Your reels, which ask of
  the reels they show anyway, do the same there and then. The page shown when there is no internet lists the kept reels, as posters to press.
- **Sharing to it** (`site/js/shared.js`). On Android, an app on the home screen is offered
  in the phone's Share menu. The manifest's `share_target` has the phone send what was shared
  to `/share`, where the worker puts it by, on the phone, and brings up the home page.
  `shared.js` then hands it to the box there: a link or some words go in it, a file
  is clipped on, and the reel is made at once, since sharing it was the asking. (Chosen
  with the paperclip or dropped on the page, a file only waits in the box.) Only where
  the service makes reels itself does the manifest say a file may be shared (the service
  writes it then, `appManifest({ files: true })`), or a phone would offer Pixel Reel for a
  photo it cannot take. Nothing shared is sent to the service by the sharing
  itself. If the worker is not there to take it, the service answers `/share` by sending the
  browser on to the box, without reading what was sent.
- **The lock screen.** While a reel plays, the player tells the phone what it is
  (`tellPhone` in `site/js/player.js`, the browser's Media Session): the scene, the reel and
  Reelie's picture show on the lock screen, and Play, Pause, Next and Back there, on
  headphones or in a car do what the player's own buttons do.

`test/app.test.js` runs the worker in Node with stand-ins for a browser's caches and network.
To try it for real, open the site in a browser, stop the service, and reload: pages already
opened still show, a reel of the site's already played still plays, and so does a made reel
that was kept.

## Who reads

The usual narrator (Peter, or Imogen where Speechify's voices read), unless someone chooses otherwise. The press
kit's facts say who from the same place as the box does. Where the service offers other narrators
(`PIXELREEL_NARRATORS`, [service.md](../service.md#other-narrators)), the part of the home
page about the voice has a card for Peter and one for each of them: a name, whether it is a
man's voice or a woman's, a button to hear them say hello, and one to choose them.

- `narratorsHtml()` in `service/site.mjs` writes the cards, for the narrators the service
  says it has, and nothing at all where it has only Peter. `NARRATORS` there names each
  one's hello.
- **A hello is a reel of one scene**, `reels/voice-anna` and so on, recorded in that
  narrator's own voice (`npm run voices voice-anna -- --voice anna`; Stuart's voice is
  `stuart_bell`). "Hear Anna" plays its first line, the way "Hear Peter say hello" plays
  the first line of `site-peter`. A new narrator needs one, and a test says so.
- **The home page's box says who reads**, beside Make a reel (`voiceKeyHtml`): a speaker and a
  name, and one press opens a panel (`voicePanelHtml`) with a line for everyone, to choose, and a
  Hear beside each. Names and buttons only. A page has the panel or the cards, never both, under
  the same names, so one script wakes either and the two always agree.
- `site/js/voice.js` keeps the choice on the device and says who was chosen. The make-one
  box asks it, so the words it writes for Claude say who should read: "Make me a pixel
  reel, read by Anna, about this: my gas bill".
- **In which language** is chosen in the make-one box itself ("Read it to me in"), wherever
  the service can read more than English, and is said in the same words: "Make me a pixel
  reel in French, read by Anna, about this: my gas bill".
- A reel's own page names whoever the visitor chose while its voice is made ("Pixel Reel is
  adding Anna's voice: scene 3 of 6."), from what the service says of the reel. Where nobody
  was chosen, it names no reader, Peter being a name the visitor has not met: "Pixel Reel is
  adding the voice" (`waitingFor` in `site/js/reels.js`; the player in a chat has it in each
  language), as a reader named or not was taken for a real person reading live. Peter is
  named only where he is met among the others: Meet Peter, his hello, the cards and the
  questions.
- **Where each voice comes from is on the credits page, and has to be.** Peter's and
  Stuart's are modelled on public domain readings (Voice-Zero, CC0). Anna's, Vera's,
  Charles's and Paul's are modelled on recordings from the CSTR VCTK Corpus, whose licence
  (CC BY 4.0) asks for credit. `NARRATORS` says which (`from`), and a test fails if the
  credits page leaves one out. Every narrator is modelled on a real person's recording, so
  the site never says otherwise.

## What a page may say

**A page says what somebody came to it to read, and nothing about us** (24 December 2026, when a quarter of the
site's words came out). No line on how careful, safe or clever Pixel Reel is, how it works inside, or why it can be
trusted; no picture that means nothing at a glance. What stays, however short the page: who to ring, what somebody
must know before they pay or send something, and what the law asks for (the whole of what is kept is on the privacy
page, the licences are on the credits). A fact is said once, where it is needed.

## Changing it

```sh
npm run service          # http://localhost:8787, picking up changes on reload
npm test                 # test/site.test.js and test/service.test.js cover the site
npm run site-art         # after changing Reelie or the landscape
```

Look at every change at three sizes (1440 x 900, 1280 x 720 and 390 x 844), and with
Make it comfy set to Dark, to Biggest, to OpenDyslexic (a third wider than Lexend, so it
finds what does not fit) and to Still.

No test can see how a page is laid out, so [`scripts/site-fit.js`](../../scripts/site-fit.js)
does it in a browser: paste it into the console of a page, at a phone's width and at a
laptop's, and it tries all 27 settings of Make it comfy and says where the bar across the
top is on two rows, where a word is cut in two, where words sit on a pattern in one of the
scenes (the morning's clouds and sun, the night's stars), where the page is wider than the
screen, and where a part held to a size (`contain: size`, as the box beside a player is held to
the player's height) runs its words out past its foot. On a reel's page, fill the box with
2,000 letters first, or the box beside it is never full. It opens each panel that lies
over the page (Make it comfy, Your country, a reel over the page), and the account's menu under the bar, and checks those the same way. Fix a layout it complains about by letting it reflow (a `flex-basis` or a column
width in `ch`, which grows with the letters), not by a rule for one size of screen.

It only looks. [`scripts/site-press.js`](../../scripts/site-press.js) presses: run the same
way on any page, it works whatever that page has (Make a reel coming and going in the bar, the account's menu by mouse and by keyboard, Make it comfy through its key
at the foot, Your country, pressing words to hear them, "Read this page to me", a reel over the page, the big
Play button) and says what did not do what it should. It makes no sound, and puts back what it changed. Run it after changing
any of the site's scripts, since no test runs a page.

Two things `site-fit.js` cannot see, so look at them by hand:

- **What only someone with a mouse is shown** (the QR code and its words, `.scan`). A
  headless browser says it has no mouse, so the rule never applies there. Switch it on by
  setting that rule's `media.mediaText` to `screen` through `document.styleSheets`.
- **The printed page.** Set every `@media print` rule's `mediaText` to `screen` the same
  way, at 794 by 1123 pixels, which is a sheet of A4, after `dispatchEvent(new Event('beforeprint'))`.
  Look at a plain page, the home page and a reel's page: a print rule meant for one has
  twice now reached the others.

A device is told apart by what the browser says it is (`deviceOf` in `site/js/app.js`), so
to see what a phone is shown (`data-on-phone`), give the headless browser an iPhone's user
agent. To check that a QR code reads, a reader such as zxing-cpp will read one from a
screenshot.

## The reels it plays

All are `reel.json` reels in `reels/`, written the way Claude writes them through the
connector (ready-made pictures only) and recorded by Peter with `npm run voices`:

| Reel | Where |
| --- | --- |
| `pixel-reel` | "Start here", the first poster among the examples under a reel. |
| `site-how` | "Make a pixel reel about this" on Add to Claude, and that page's pictures. |
| `site-peter` | Peter's hello, among the voices in the recording room of How it works and beside the box. |
| `site-phone` | "Make a pixel reel about this" on the phone page. |
| `voice-anna`, `voice-vera`, `voice-stuart`, `voice-charles`, `voice-paul` | Each narrator's hello, one line in their own voice, for "Hear Anna" and the rest ([Who reads](#who-reads)). |
| `site-privacy`, `site-terms` | "Make a pixel reel about this" on the privacy and terms pages. A plain page gets the button by naming a reel in the comment at its top (`reel: site-privacy`). |
| `gas-meter`, `pension-letter`, `volcano`, `cup-of-tea`, `offside-rule`, `blue-sky` | The examples. `pension-letter` is also the reel to watch first under the box on the home page (`FIRST_EXAMPLE` in `service/site.mjs`), and is what comes out in the cinema on How it works, whose letter goes in at the top. |
| `square-poo` | The film on the home page's first screen (`FIRST_FILM` in `service/first.mjs`: one line puts another there, then `npm run first-film`), and what Play with sound plays. Drawn by `reels/square-poo/draw.mjs` with `answers/film.mjs`, its sources at its head. |
| `dracula-letter` | A penalty notice made out to Count Dracula, as a reel with a page of its own (`/watch/dracula-letter`). It says what that letter says and no more; its bridge is the picture from the letter's own film. |
| `explain-a-github-repo` | What the website made of a public GitHub repository's link (Excalidraw's, 29 Dec 2026), as it came, with a page of its own (`/watch/explain-a-github-repo`) for whoever searches for one. It says what its README said that day: look at it again if the project changes. On no list of posters |
| `electric-wire`, `time-slows-down`, `the-big-bang`, `how-chatgpt-talks`, `dark-matter`, `butterfly-tornado`, `bigger-infinities`, `what-bitcoin-is` | Hard questions, each with the one picture that answers it. They have a page of their own (`/watch/electric-wire`) and a poster among the examples on the other reels' pages, and none on the home page (`HARD` in `service/site.mjs`), but for `how-chatgpt-talks`, last among the posters there for somebody new (`SPARE_EXAMPLE`). |

Change a reel's words and it needs recording again (`npm run voices <name>`); a test fails
until it is. Change what a part of the page says, and change its reel to match. A picture's
`start` and `every` are set to when Peter says the words, so check them after re-recording.

## Design log

**It goes on in [changes/](changes/README.md), a file for each change.** Add nothing at the end of this page: two who both did clashed every time.
`npm run changes -- new "<what changed>"` makes yours, and `npm run changes` makes the page of them all.

### Before (22 November 2026)

The home page was five paragraphs of Markdown on dark blue, with a text link to add Pixel
Reel to Claude. Nothing to watch, on a site about watching.

| Desktop | Phone |
| --- | --- |
| ![The old home page: a heading and paragraphs of text on dark blue.](log/before-desktop.jpg) | ![The old home page on a phone.](log/before-phone.jpg) |

### Version 1

A first whole page: a night-sky top with the player beside the headline, then cream paper for
reading. What was wrong with it, looked at hard:

- The headline broke into three lines, and pushed the buttons off the first screen.
- Words sat on a dithered sky and among the stars, which is hard on exactly the readers the
  site is for.
- The big Play button sat on top of the reel's own title.
- The landscape was below the fold, so the first screen ended in plain dark blue.

![Version 1: the headline in three lines, text over a dithered sky.](log/v1-desktop.jpg)

### Version 2

- The headline is two lines, as it is said: "Watch it. Don't read it."
- The sky is plain behind every word. Stars keep out of the way of text, and the dawn glow
  starts below it.
- Play sits under the reel's title, not on it.
- The whole first screen fits a laptop: headline, both buttons, the player, and the hills
  with Reelie on them.
- The page turns from night to day as the hills meet the paper, and back to night at the
  foot, where Reelie is asleep.
- Phone: the bar across the top fits on one line, the player's buttons fit on one row, and
  lists put their icon beside the words to save scrolling.
- Found by looking at a picture of it: the theatre could open off the screen when the page
  was scrolled. Fixed.

| Desktop | Laptop |
| --- | --- |
| ![Version 2 on a desktop: two-line headline, player, and the landscape at dawn.](log/v2-desktop.jpg) | ![Version 2 on a laptop.](log/v2-laptop.jpg) |

| Now showing | A reel about a part of the page | Phone |
| --- | --- | --- |
| ![Four example reels as posters on a strip of film.](log/v2-gallery.jpg) | ![The theatre playing the reel about who Pixel Reel is for.](log/v2-theatre.jpg) | ![Version 2 on a phone.](log/v2-phone.jpg) |

### Version 3

Looked at again, version 2 explained Pixel Reel well but never let anyone feel the
difference, and the middle of the page was all cream cards.

- **Same letter, two ways.** Straight after the top, a dense pension letter (small, grey,
  justified: everything this site is not) sits beside the reel of the same letter. The
  letter is a picture of a letter, hidden from screen readers, who are told what it is.
- **Watch this whole page.** A button at the top plays the reel for each part of the page,
  one after another: the whole site, as a reel. Next on a reel's last scene skips on.
- **Pictures on the word.** Every clip was run through speech-to-text to find when each word
  is said, and each list, row of icons and chat now arrives as Peter says it. An answer no
  longer shows before its question has been asked.
- **Colour.** The "who it is for" cards have a coloured tile behind each icon.
- **The big Play button** keeps off the picture's own words: under a title, in the middle
  of anything else.
- **A way home.** Every shared reel's page now says "Made with Pixel Reel" under the player.
- **Checked by machine as well as by eye:** Lighthouse gives accessibility 100 and best
  practices 100 on the home, Claude, press and privacy pages at phone size. It found one
  real fault: on a phone the Make it comfy button had no name for a screen reader. Fixed,
  and a test now checks every button has one.
- **Faster:** a page now asks for all its scripts at once, and the first reel with them,
  rather than finding out about each from the one before.

| The top, with Watch this whole page | Same letter, two ways | Who it is for |
| --- | --- | --- |
| ![Version 3: the top of the page with a Watch this whole page button.](log/v3-hero.jpg) | ![A dense letter beside a reel of the same letter.](log/v3-ways.jpg) | ![Cards with coloured tiles behind their icons.](log/v3-who.jpg) |

### Version 4

The page a shared reel lands on is where most people will meet Pixel Reel, and it still
looked like the old site.

- **A shared reel's page** (`/r/<id>`) is now the website's own: the same player, Make it
  comfy, a night sky, and "Want one of your own?" underneath. It says how long the reel is
  kept, and offers the video once one has been made.
- **Waiting is a scene of its own.** The page used to say "Nearly ready" and reload itself
  every five seconds. Now it is there at once, Reelie waits on screen under a RECORDING
  sign, and the reel appears the moment Peter has finished.
- **A link sent in a message** shows a card ("A pixel reel for you") and the reel's title.
  The page itself holds none of the reel's words.
- **Privacy and terms, as reels.** Both pages have "Make a pixel reel about this" straight
  under the heading. Nobody reads the terms; now they can watch them.
- **It is all open.** A part of the home page for the curious, with a reel of its own, and
  code typing itself out beside it.
- **Looked at with Make it comfy turned up,** which found two faults: at the biggest
  letters on a phone the bar across the top and the player's buttons ran off the side of
  the screen. Both now wrap. Pictures drawn on a canvas no longer take on the page's letter
  spacing.

| A shared reel | Waiting for the voice | It is all open |
| --- | --- | --- |
| ![A shared reel's page: the player under a night sky.](log/v4-reel.jpg) | ![Reelie waits under a RECORDING sign.](log/v4-waiting.jpg) | ![The open-source part of the home page, with code typing out.](log/v4-open.jpg) |

### Version 5

- **Six examples, not four.** Now showing gains "The offside rule, at last" and "Why the sky
  is blue", each with pixel art drawn for it: a football pitch with the last defender's line
  marked, sunlight fanning out into its colours, a sunset. The posters sit three by two.
- The two questions the make-one box suggests (the offside rule, why the sky is blue) are now
  ones a visitor can watch the answer to on the same page.

| Six examples |
| --- |
| ![Six example reels as posters, three by two, on a strip of film.](log/v5-gallery.jpg) |

### Version 6

- **Make it right here, built and switched off.** Until now a visitor needed Claude to get a
  reel. The make-one box can now offer a second button that has the service ask Claude for
  them, and takes them to the reel's page to wait for the voice. It costs money for every
  reel, so it is off, and the button is not on the page at all, until it is switched on
  ([service.md](../service.md#make-it-right-here) has the costs and the safeguards).
- Tried with a stand-in for Claude from the button through to a reel ready to play.

| The button, when it is switched on |
| --- |
| ![The make-one box with a second button: Make it right here.](log/v6-here.jpg) |

### Version 7

- **A film for the press kit.** The reel at the top of the home page, drawn frame by frame
  into an MP4 with `npm run film`, words on screen, to drop into a post or a piece
  (`site/art/what-is-pixel-reel.mp4`). It is made from `reels/pixel-reel-till`, as the live
  site plays, and carries that reel's print: `test/press.test.js` fails until it is made
  again after the reel changes.

### Version 8

- **The bar across the top stays on one row.** It had been wrapping onto two: on most phones,
  and on a laptop for anyone who chose OpenDyslexic or bigger letters, which is who the site
  is for. Fixed rules could not know how wide the letters would be, so now `boot.js`
  measures, before the page is drawn, and lets go of one thing at a time until the rest
  fits: the links, the words on the comfort button, the name beside Reelie, and last the end
  of "Add to Claude". Checked at fifteen widths, three typefaces and three sizes.
- **Nothing on this channel.** A page that is not there, and a reel that has gone, now show
  the player's own "no signal" test card, flickering (and still, when asked).
- **Reelie says hello**, once, when you first scroll down to it. The scenery is now drawn
  at the page's full resolution, so words in it are as crisp as the page's.
- The focus ring in the bar across the top was dark blue on dark blue. It is white now.
- The player's four buttons fit on one row on a phone again.

| Biggest OpenDyslexic letters on a laptop: before, after |
| --- |
| ![The bar across the top on two rows, then on one.](log/v8-top-bar.jpg) |

| On a phone: before, after, and the same with the biggest OpenDyslexic letters |
| --- |
| ![Four phone screens: the bar on two rows, then one; with big letters on two rows, then one.](log/v8-phone-top.jpg) |

| A page that is not there | Hello |
| --- | --- |
| ![Nothing on this channel, beside a television test card that says no signal.](log/v8-no-signal.jpg) | ![Reelie, standing in front of the hills at night, says hello.](log/v8-hello.jpg) |

### Version 9

- **Whole words.** With the biggest letters, the cards in "For anyone who would rather
  watch" cut their words in two: "Readin g", "childre n". Their words now go under the
  picture when there is not room beside it, and the cards go from three across to two when
  three would be too narrow, both measured in the width of the letters themselves.
- The player's buttons share out their rows, so they are tidy on one row or on three.
- Shooting stars pass behind the words now, never across them, and keep clear of the film.
- The connector's address breaks before "/mcp" on a narrow screen, not mid-word, and the
  little arrow after "Show me how" stays with its last word.
- `scripts/site-fit.js` checks all of this in a browser. It finds no fault on the home page at
  18 widths of screen, nor on the other pages at a phone's width and a laptop's.

| Biggest OpenDyslexic letters on a phone: the cards and the player, before and after |
| --- |
| ![Cards with words cut in two, then whole; the player's buttons ragged, then tidy.](log/v9-whole-words.jpg) |

### Version 10

The page a shared reel is watched on is where a reel does its work, so it got the round.

- **Send it to someone.** A reel is made to be passed on, and its page had no way to do it.
  The new button opens a phone's own way of sending things (WhatsApp, a message); on a
  computer it copies the link and says so.
- **A bigger reel.** The page said the reel's name twice, once above the player and once
  inside it, and the first pushed the player down and made it small: about 480 pixels wide on
  most laptops. Now the player says it alone, and is as big as will leave its picture, its
  words and its buttons all on the screen: about 690 wide on a 1280 x 800 laptop.
- **Bigger buttons.** In every player the four buttons now share out their row, so they are
  larger, and tidy however narrow the player. "Sound on" no longer drops off the end.

| A shared reel on a 1280 x 800 laptop: before, after |
| --- |
| ![Before: a small player under a large title, a button cut off. After: a large player, all of it in view, and Send it to someone.](log/v10-reel-page.jpg) |

### Version 11

- **A reel's link shows the reel.** Sent in a message, every reel's link used to show the
  same card. Now it shows that reel's own first picture, in a frame, over a band with a
  play button, the reel's name and Reelie: "GAS METER", not "A pixel reel for you". The
  service draws it (`service/card.mjs`) the first time a message asks, which can be before
  the voice is recorded, and keeps it with the reel. The old card still stands in if a
  picture cannot be drawn.

| What a message showed for every reel | What it shows now, for two of them |
| --- | --- |
| ![A pixel reel for you. Press Play, and Peter will read it to you.](log/v11-reel-card.jpg) | ![Two cards: GAS METER, and a pension letter, each with a play button and its reel's name.](log/v11-cards.jpg) |

### Version 12

- **A page for each example, to send.** The reel that explains Pixel Reel, and each of the
  six examples, now has a page of its own: `/watch/pixel-reel`, `/watch/offside-rule` and so
  on. The reel is as large as the screen allows, with Send it to someone under it, then the
  way to get one of your own, then the others to watch. Sent in a message, its link shows
  that reel's own picture. `/watch/pixel-reel` is the one link that explains the whole
  thing to someone in a minute.
- The player that opens over the home page has Send it to someone for those reels too,
  which sends the reel's own page.
- A reel's length now reads the same on its poster as on the player's clock.

| An example's page, on a laptop and a phone | What a message shows for it |
| --- | --- |
| ![The offside rule's page: a large player and Send it to someone; and the page that explains Pixel Reel, on a phone.](log/v12-watch-page.jpg) | ![OFFSIDE, explained at last, with a play button and the reel's name.](log/v12-watch-card.jpg) |

### Version 13

- **Words off the pattern, everywhere.** "Words never sit on a pattern" is a rule of this
  site, and on a phone it was being broken twice: "Right then. Your turn." sat on the dusk
  at the foot of the home page, and sleeping Reelie's Zs drifted up across the footer's
  small print. The dusk now ends above the words, however near the top a narrow screen
  puts them, and the Zs fade out before they reach any. The scenes also look again at
  where the words are every time they draw, and keep more plain sky round them, enough
  for OpenDyslexic's tall letters.
- **`scripts/site-fit.js` checks it.** It reads the sky under every run of words that lies
  on a scene, and says where it finds more than one colour. Run on the live site first, it
  found both faults.
- **Know someone who would rather watch?** The foot of the home page has a quiet button
  that sends on the page of the reel that explains Pixel Reel.
- The moon in the footer is smaller and sits above the footer's line, which used to cross it.

| On a phone: the foot of the home page, and the footer, before and after |
| --- |
| ![Before: a heading on a dithered sunset, and Zs across small print. After: both on plain night sky.](log/v13-off-the-pattern.jpg) |

### Version 14

- **Peter reads at your pace.** Make it comfy has a new choice, How fast Peter reads:
  Slower, Usual or Quicker. Some people need longer to take a sentence in, and some want to
  get on with it. Every player on the site obeys it, at once, even in the middle of a line,
  and the pictures stay in step with the words: each player keeps time on a clock of its
  own (`site/js/pace.js`), which a slower pace stretches along with the voice.

| The new choice in Make it comfy |
| --- |
| ![How fast Peter reads: Slower, Usual, Quicker, with Slower chosen.](log/v14-pace.jpg) |

### Version 15

- **A reel that ends offers what to do next.** It used to stop on "Play again". Now its
  last picture dims and the page makes its offer there, while the reel is still fresh:
  the reel that explains Pixel Reel offers "Add Pixel Reel to Claude"; a shared reel
  offers "Send it to someone"; an example offers the next example. Each also has "Watch
  it again". A page writes its offer as a `.reel-end` straight after its player, and the
  player moves it over the picture.

| The end of a shared reel, and of the reel on the home page |
| --- |
| ![The end. Send it to someone. Watch it again. And: That is Pixel Reel. Add Pixel Reel to Claude. Watch it again.](log/v15-the-end.jpg) |

### Version 16

- **Make it right here takes the real thing.** Where it is switched on, the make-one box no
  longer writes words for someone to carry to Claude: it makes the reel. One box, one big
  button, and four ways in, so that nobody has to work out which one they are meant to use:
  type a link or a few words, paste some writing (the box grows to hold it), choose a file,
  or drop a link, a PDF, a photo or some writing anywhere on the page. A drop needs no second
  press. On a phone, which has nothing to drag, the same place offers the camera: "Got a
  letter or a bill? Take a photo of it."
- **While Claude writes, the box says only that,** and names what it was given, so there is
  nothing else to read and nothing to press twice. If it cannot be made, the reason comes
  back as a notice of its own above the button, in plain words, and what was dropped is in
  the box to put right.
- Giving the words to their own Claude is still there, one press away, and it is still the
  whole box where Make it right here is off.
- Tried with a stand-in for Claude: typed, pasted, dropped (a link, writing, a PDF) and
  chosen (a photo, on a phone), through to a reel ready to play; at 320, 390, 768 and 1280
  pixels wide; and with `scripts/site-fit.js` at every Make it comfy setting.

| The box | Dragging something over the page, and after it lands |
| --- | --- |
| ![The make-one box: What do you want explained, a big Make my reel button, and a place to drop a link, a PDF, a photo or some writing.](log/v16-make-here.jpg) | ![A panel over the page says Drop it here. Then the box says Making your reel, names the file, and says Claude is reading it.](log/v16-drop.jpg) |

### Version 17

- **Reelie is alive.** Its eyes follow the pointer. Press it and it hops and says
  something, a different thing each time ("Tea?", "You rang?"). Press the one asleep in
  the footer and it wakes, says "Mmm?", then "Night night." and goes back to sleep. It
  never speaks over words: its bubble goes beside its head when words are in the way
  above. With pictures held still it does none of this. Reelie is only painted on a
  canvas behind the page, so `scenery.js` watches the pointer for it.

| Pressed at the top of the home page, and woken in the footer |
| --- |
| ![Reelie, off the ground mid-hop, says: Tea? And in the footer, eyes open: Night night.](log/v17-reelie.jpg) |

### Version 18

- **Every word, for anyone who cannot hear Peter.** A reel puts a few words under each
  picture and Peter says the rest, which left nothing to go on for someone who is deaf, or
  on a quiet train. With the sound off, every word he says is now written under the
  picture. Make it comfy has the same as a choice, Words under the pictures: A few, or
  Every word, for anyone who likes to read along while he talks.

| Every word, under the first picture of the reel on the home page |
| --- |
| ![1. Hello. Hello. This is a pixel reel. A short cartoon that explains one thing. I'm Peter, and I'll be reading it to you.](log/v18-every-word.jpg) |

### Version 19

- **A reading ruler.** Many dyslexic readers keep their place on paper with a ruler, or a
  strip of card with a window cut in it. Make it comfy now has one for this site: a clear
  band about two and a half lines deep, edged in gold, with the rest of the page dimmed. It
  follows the pointer, a finger, or whatever the keyboard has reached; on a phone the page
  scrolls under it. It gets out of the way of a reel that is playing, nothing can press it,
  and it is kept on the device like every other choice.

| The ruler on a laptop and on a phone |
| --- |
| ![A clear band across a dimmed page, on the line being read.](log/v19-ruler.jpg) |

### Version 20

- **A reel made here is watched being made.** Pressing Make my reel used to mean half a
  minute of looking at the box, then a second wait on the reel's page. Now the reel has its
  page at once and all the waiting is there, in one place: Reelie, a sign that says what is
  being done ("Writing", then "Recording"), a bar that fills as it is, and one plain
  sentence under it, such as "Peter is recording scene 4 of 6." The reel takes its own name
  as soon as Claude has given it one.
- **The player's buttons are switched off until there is something to play,** rather than
  sitting there in gold, doing nothing when pressed.
- **A reel that could not be made says so where the reel would have been:** "No reel this
  time" on the screen, the reason under it in plain words, and one button, "Try something
  else", which leads back to the box with what was asked about still in it.
- **A notice has a mark.** Where the box says why it cannot make something, the notice now
  carries a red "!" as well as its red edge, so it is known for what it is before a word of
  it is read. Its words go under the mark, never cut in two, when there is no room beside.
  File sizes are no longer given in megabytes: "Give it a shorter one, or only the pages
  that matter."
- On the narrowest phones the box's question is a little smaller, so that "explained?" fits
  at the biggest, widest letters.

| Being written, and being recorded | A reel that could not be made, and a notice in the box |
| --- | --- |
| ![The reel's page: Reelie under a sign that says Writing, then Recording, with a bar that fills, and the words Peter is recording scene 4 of 7.](log/v20-being-made.jpg) | ![The reel's page says No reel this time, and why, with a Try something else button. And the box's notice, with a red mark: Say what you want explained.](log/v20-no-reel.jpg) |

### Version 21

- **The wait says how far Claude has got.** While a reel made here was being written, its
  page could only say that it was: the bar crept along on a guess. Now Claude's reply is
  read as it is written, so the reel has its own name within a few seconds, the sentence
  under the screen counts the scenes as they are finished ("Claude is writing it: 3 scenes
  so far."), and each one moves the bar on for certain. Writing still fills only the first
  half of the bar; Peter's recording is the other half.

### Version 22

- **Pixel Reel on a phone's home screen.** It can now be added to a phone like an app: it
  has its own icon, opens on a screen of its own, and needs no app shop. A new page,
  [/app](../../site/pages/app.html), has one big button, "Add Pixel Reel to your phone".
  On an Android phone the button does it in one press. An iPhone will not let a page do
  that, so there the page opens at the two things to press, each with its picture: Share,
  then Add to Home Screen. The foot of every page leads to it.
- **It opens with no internet.** A page that has been opened before still opens on a train
  or in a lift, and a reel of the site's that has been played still plays, voice and all.
  With a connection nothing changes: every page is as fresh as it ever was.
- **Not online.** A page that was never opened, asked for with no internet, shows the test
  card and says so in plain words, with Try again. It tries again by itself the moment the
  internet comes back.
- Tried in a browser with the service stopped: the home page opened and its reel played,
  sound and all. Checked with `scripts/site-fit.js` at 320, 390, 768 and 1280 pixels wide.

| The page that shows how, on a laptop, and the steps an iPhone is shown | With no internet |
| --- | --- |
| ![Keep Pixel Reel a press away, beside a phone with Pixel Reel among its apps. And: 1. Press Share. 2. Press Add to Home Screen.](log/v22-on-your-phone.jpg) | ![You are not online, beside a television test card that says no signal.](log/v22-not-online.jpg) |

### Version 23

- **Make it simpler. Make it shorter.** A reel can still be too much: too many scenes, or a
  word in every sentence that needs explaining. Once a reel plays, its page now asks "Too
  much to take in?" and offers two buttons. Either writes the same reel again, in simpler
  words and smaller ideas, or about half as long, and goes to the new reel's page to watch
  it being made. The first reel stays as it was, so nothing is lost by trying. The buttons
  are there only where Make it right here is switched on.

| Under a reel that is ready to play |
| --- |
| ![Under the player: Send it to someone. Then, Too much to take in? Make it simpler. Make it shorter.](log/v23-simpler-shorter.jpg) |

### Version 24

- **A reel can be kept, to play with no internet.** A made reel's page has a new button,
  "Keep it on this phone" (or this iPad, tablet or computer: it says which). Pressed, the
  whole reel is kept on the device: its page, its pictures and Peter's voice. After that it
  plays on a train, in a lift, or anywhere else the internet does not reach. The same
  button removes it.
- **For someone with Pixel Reel on their home screen, nothing to press:** every reel they
  open there is kept for them.
- **Your reels still play.** The page shown when there is no internet now lists the reels
  kept on the device, each as a poster with its first picture, how long it runs and the day
  it goes.
- **Kept only as long as the reel is.** A kept copy goes on the day the service deletes the
  reel, and at once if the reel is deleted sooner. Nothing is kept of a reel unless someone
  asks: reels belong to whoever has their link, and a shared computer should not remember
  them.
- Tried in a browser with the service stopped: a kept reel's page opened and played, sound
  and all, and a page never opened showed the kept reels to choose from.

| Kept, on a laptop and on a phone | With no internet: the reels that still play |
| --- | --- |
| ![A reel's page with the button Remove it from this computer; and on a phone, Remove it from this phone, and the words Kept on this phone. It will play with no internet.](log/v24-kept.jpg) | ![Your reels still play: two posters, A proper cup of tea and How to read your gas meter, each marked Yours, with its length and the day it goes.](log/v24-yours.jpg) |

### Version 25

- **Share it to Pixel Reel.** On an Android phone with Pixel Reel on the home screen, Pixel
  Reel is now in the Share menu. Reading something long? Press Share, then Pixel Reel. The
  page opens at the make-one box with the link already in it, the words for Claude written,
  and the button to press next in the middle of the screen: "Copy, and open Claude".
- **Where Make it right here is on, there is nothing more to press.** What was shared is
  made into a reel at once, as it is when something is dropped on the page: a link, some
  words, a PDF or a photo of a letter. Only there does the phone offer Pixel Reel for files.
- **Nothing is sent by the sharing itself.** What was shared stays on the phone until the
  box sends it, and is handed over once.
- The page that shows how to add Pixel Reel to a phone says so, under the Android steps.
- Tried in a browser by sending to `/share` what a phone sends: a link landed in the box;
  and with a stand-in for Claude, a PDF and a few words each went straight to a reel.

| The Android steps, and a link shared from the phone, landed in the box |
| --- |
| ![On an Android phone: press the three dots, press Add to Home screen; after that Pixel Reel is in your phone's Share menu. And: Say this to Claude, make me a pixel reel about this page, with Copy, and open Claude ringed, and Here it is.](log/v25-shared.jpg) |

### Version 26

- **Your reels.** A reel made here used to be found again only by whoever kept its link.
  Now the home page lists them, under the box: the reels made on this device, newest first,
  each with the day it is kept until. The list is kept in the browser and never sent
  anywhere, so there is still no account, and nothing about anyone on the service.
- **Call it what you like.** Rename puts a name of your own on a reel in the list ("Tea,
  for Mum"), in a box that already holds what it is called now.
- **Delete it for good.** Delete asks once more, in the row itself ("Delete it for good?
  Yes, delete it. No, keep it."), and then the reel is gone at once for everyone, with its
  recordings and its video. Only whoever made a reel can delete it: having its link is
  enough to watch it, never to delete it.

| The list, with one reel renamed and another about to be deleted |
| --- |
| ![Your reels. Tea, for Mum: kept until 22 December, Rename, Delete. How to make a proper cup of tea: Delete it for good? Yes, delete it. No, keep it.](log/v26-your-reels.jpg) |

### Version 27

- **On your phone, on the home page.** A new part of the home page, after Good to know,
  says Pixel Reel can be kept on a phone, beside the picture of a phone with Pixel Reel among
  its apps. Its button, "Add Pixel Reel to your phone", adds it in one press where the
  browser will, and leads to the steps where it will not. Someone who already has it there
  is not shown this part.
- **A reel of it, read by Peter:** "Make a pixel reel about this" plays `site-phone`, five
  scenes, 34 seconds, and "Watch this whole page" now takes it in. "Is there an app?" joins
  the questions.
- **Two faults on the narrowest phones, found by `scripts/site-fit.js` and already on the
  live site.** At 320 pixels wide with the biggest OpenDyslexic letters, "explaining" was
  cut in two in its card, and the first question was 4 pixels wider than the screen, so the
  whole page slid sideways. Headings in cards and the questions' panels are now a little
  tighter on phones that narrow. The home page is all well at 320, 360, 375, 390 and 1280
  pixels wide, at all 27 settings.

| The new part of the home page, on a laptop and a phone, and its reel |
| --- |
| ![On your phone: Keep it a press away, with the buttons Add Pixel Reel to your phone and Make a pixel reel about this, beside a phone with Pixel Reel among its apps. And the reel of it playing.](log/v27-on-the-home-page.jpg) |

### Version 28

- **Choose who reads to you.** Peter is no longer the only narrator. Under Meet Peter there
  is now a card for each of them: Peter, Anna, Vera, Stuart, Charles and Paul. Each says
  whether it is a man's voice or a woman's, and has two big buttons: Hear, which plays that
  narrator saying hello in their own voice, and Choose, which turns gold and says Chosen.
  Under the cards the page says who will read. Peter is chosen until someone picks another,
  and the choice is kept on the device.
- **The words for Claude say who.** With Anna chosen, the make-one box writes "Make me a
  pixel reel, read by Anna, about this: my gas bill".
- **The site no longer says there is only Peter.** The lead under Meet Peter, Peter's own
  reel (two lines recorded again), the question "Can someone else read it?", the press kit
  and the terms all say there is a choice. They still say what has not changed: no voice
  can copy a real person.
- **A reel's page names whoever is reading** while it waits: "Anna is recording scene 3 of 6".
- The cards are shown only where the service offers other narrators, and only for the ones
  it offers. Three across on a laptop, one to a row on a phone with its two buttons side
  by side. All well at 320, 390, 768 and 1280 pixels wide, at all 27 settings.

| The cards on a laptop, with Anna chosen, and on a phone |
| --- |
| ![Or choose who reads to you: cards for Peter, Anna, Vera, Stuart, Charles and Paul, each with Hear and Choose. Anna's says Chosen, with a tick. Under them: Anna will read the reels you make.](log/v28-who-reads.jpg) |

### Version 29

- **A reel can fill the screen.** Every player has a new button in the corner of its
  picture. Pressed, the reel takes the whole screen: the picture as large as the room above
  its words and buttons allows, on plain night. The same button puts it back, and so do F
  and Escape. "Watch this whole page" carries on through its reels without leaving.
- **On a phone held on its side** the picture takes the height of the screen, and the words
  go beside the buttons under it. Where a phone will turn its own screen for a film, it
  turns it for a reel.
- **Where a browser will not give a page the whole screen** (an iPhone will not), the reel
  is laid over the whole page instead, which looks the same.
- The button is the player's own: an outline of four corners, on the same grid as the rest.

| Before pressing, and after, on a laptop | A phone on its side |
| --- | --- |
| ![A player with a small button of four corners at the top right of its picture; then the same reel filling the screen, its words and buttons under the picture.](log/v29-fills-the-screen.jpg) | ![The reel on a phone held on its side: the picture, then one row with the words on the left and Back, Play, Next and Sound on on the right.](log/v29-on-its-side.jpg) |

### Version 30

- **A reel on the lock screen.** While a reel plays, the phone now knows what it is: the
  lock screen shows the scene ("3. Read left to right"), the reel it is from and Reelie's
  picture, with Play, Pause, Next and Back. The buttons on headphones and in a car work it
  too. So a reel can be listened to with the phone in a pocket: Next goes to the next scene,
  Back to the one before, as on the player itself.
- It is the player that played last that the phone shows, and a browser with no such thing
  is left as it was.
- There is no picture of this one: a lock screen cannot be photographed from a browser.
  Checked there by reading back what the browser was told while a reel played.

### Version 31

- **Read it to me in my own language.** Where Peter can read more than English, the
  make-one box has one more choice, "Read it to me in", with each language called what the
  people who speak it call it: English, Français, Español. It starts on the language the
  browser says its reader prefers, so someone whose phone is in French finds Français
  already chosen, and it remembers what was chosen last. It is the same kind of choice as
  the ones in Make it comfy, so there is nothing new to learn.
- The reel is written in that language whatever language the thing itself is in: a letter
  in English can be explained in Spanish. Where only English is on offer, the choice is not
  there at all.

| The choice, where three more languages are switched on |
| --- |
| ![The make-one box, with a new row: Read it to me in. English is chosen; Français, Español and Deutsch are beside it.](log/v31-your-language.jpg) |

### Version 32

- **The whole reel on one page.** Under the player, on a made reel's page and on each
  example's, every scene is now laid out at once: its finished picture, its number, its
  title and its few words. It is there to glance back over without playing the reel again.
- **Print it.** One button, and the paper holds only that: the reel's name, then its scenes
  three across, black on white, none cut in two by the end of a sheet, and a line saying
  where it came from. Six scenes fill half a sheet of A4. How to read the gas meter can go
  on the fridge; what the pension letter said can go in the folder with the letter.
- It fills itself in once the reel is ready to play, and is not there for a reel still
  being made.

| Under the player | On paper |
| --- | --- |
| ![On one page: How to read your gas meter. Every scene, at a glance. Print it. Then the scenes, numbered, three across, each a picture with its title.](log/v32-on-one-page.jpg) | ![The printed sheet: How to read your gas meter, and six numbered scenes with pictures and a few words each.](log/v32-on-paper.jpg) |

### Version 33

- **The narrator you chose reads the reels you make here.** With Anna chosen, the page
  says "Anna will read the reels you make", and that was true of the words written for
  Claude but not of a reel made in the box, which Peter read whoever was chosen. Now the
  box sends the choice with what it is given, and the reel's page says "Anna is recording
  scene 3 of 6" while it waits. A reel made simpler or shorter keeps whoever read it.

### Version 34

- **The reel beside the box says what the box now does.** "Make a pixel reel about this",
  next to the make-one box, played a reel about copying words across to Claude, which is no
  longer what the box does where it makes the reel itself. There it now plays a new one
  (`site-make-here`): give it anything wordy; type it, drop it or take a photo; press Make
  my reel; ask for it simpler or shorter; and find your reels listed. "Watch this whole
  page" plays it too. Where the box still writes words for Claude, the old reel stays.

### Version 35

- **The choice of language is there for everyone.** "Read it to me in" was only shown where
  Make it right here is on, so someone using their own Claude never saw it. It now shows
  wherever more than English can be read: English, Français, Deutsch, Español,
  Italiano, Português, Nederlands, each called what its speakers call it.
- **The words for Claude say it.** With Français and Anna chosen, the box writes "Make me a
  pixel reel in French, read by Anna, about this: my gas bill". The language is named in
  English there, as it is Claude who reads it. Choosing a language rewrites the words at
  once, and it is still remembered on the device and still starts on the reader's own.
- All well with seven languages showing, at 320, 390 and 1280 pixels wide, at all 27
  settings.

| The choice in the make-one box, with Make it right here off, on a laptop and a phone |
| --- |
| ![What do you want explained, the ready-made things to ask for, then Read it to me in: English, Français chosen, Deutsch, Español, Italiano, Português, Nederlands, above the words to say to Claude.](log/v35-every-language.jpg) |

### Version 36

Looked at the live home page from top to bottom, on a laptop and on a phone, after an
afternoon of three people changing it. One thing was off:

- **The button that fills the screen sat on the moon.** A reel that opens on a title has a
  moon in the top corner of its picture, which is where the button was. It is in the bottom
  corner now, where pictures are plain, and where the same button is on most players.

| Before, and after |
| --- |
| ![The player at the top of the home page: the button over the moon at the top right; then at the bottom right, clear of it.](log/v36-off-the-moon.jpg) |

### Version 37

- **Follow the words.** Where every word the narrator says is written under the picture
  (the sound is off, or Every word is chosen in Make it comfy), the sentence being said
  now turns gold as it is said, and the rest stays as it was. Reading along with a voice is
  how many dyslexic readers like to read, and losing the place is what stops them.
- A recording does not say when each sentence starts, so it is worked out: each sentence
  has a share of the line's time in proportion to its letters. That is near enough for a
  sentence. It would not be for a word, which is why it is not a word at a time.
- Nothing is marked before a reel starts or once it has ended, and it keeps with the voice
  at any pace, as it uses the reel's own clock.

| The sentence being said, in gold |
| --- |
| ![4. What you might get. Next comes a guess at what you might get each year, when you retire, in gold; then, It's an estimate. Not a promise.](log/v37-follow-the-words.jpg) |

### Version 38

- **Three more colours of paper.** Make it comfy offered cream, blue, peach and dark. It now
  offers mint, rose and lilac too. Tinted paper is one of the commonest things people who
  find black on white hard to read ask for, and which tint helps differs from one person
  to the next, so more to choose from is the point.
- **Every paper is held to the same mark.** A test now works out how much the words stand
  out on each paper, its tinted parts and its cards: the main ink at least 12 to 1 and the
  quieter ink at least 6 to 1, where the least that is called readable is 4.5 to 1. A new
  paper that fails it fails the tests.
- **"How fast it is read"** is what Make it comfy now calls the pace, since it may be Anna
  or Stuart reading and not Peter.

| Mint, rose and lilac, and the choice in Make it comfy |
| --- |
| ![The same part of the home page on mint, on rose and on lilac paper; and Make it comfy, where Paper offers Cream, Blue, Peach, Mint, Rose, Lilac and Dark.](log/v38-more-paper.jpg) |

### Version 39

- **The page about the phone has its reel.** Every part of this site offers "Make a pixel
  reel about this", and the page that shows how to add Pixel Reel to a phone did not. It
  does now, and plays the reel made for the same part of the home page.
- **From a computer to a phone in one press.** Someone reading that page on a computer was
  told to open it on their phone, and left to work out how. The steps for a computer now
  have a button that copies the page's link, to paste into a message to themselves.

### Version 40

Looked at a made reel's page with everything three people have added to it this
afternoon: Send it to someone, Save the video, Keep it on this phone, Make it simpler,
Make it shorter, and the whole reel on one page. It holds together. One thing read badly:

- **"Kept" meant two things.** The button says "Keep it on this phone", and two lines down
  the small print said "It is kept until 22 December", meaning something else: how long
  the service holds the reel. The small print now says what happens on that day: "It is
  deleted on 22 December". Kept is left to mean the copy on the device.

### Version 41

Went back over what the site says about the narrators, and found it wrong in two ways.
Both were mine, from Version 28.

- **The credits credited one voice of six.** They named Peter's. Stuart's comes from the
  same public domain readings. Anna's, Vera's, Charles's and Paul's are modelled on
  recordings from the CSTR VCTK Corpus, made at the University of Edinburgh, and its
  licence (CC BY 4.0) asks for credit. The credits page now names the corpus, the people
  who made it and the licence, and says the four names are made up: the corpus does not
  name the people who were recorded.
- **The press kit said something untrue.** It said every narrator is "built from public
  domain audiobook readings". Only two are. It now says they are modelled on recordings
  that are free for anyone to use, and points to the credits.
- **"Cannot copy a real person" was the wrong way to put it,** in the question on the home
  page and in the terms. Every narrator is modelled on a real person's recording. What is
  true, and what they now say, is that Pixel Reel cannot be made to copy anyone else's
  voice.
- **A test now holds the credits to it.** Each narrator says where their voice comes from,
  and the test fails if the credits page leaves out that source or its licence, so a
  narrator cannot be added without one.
- On the narrowest phones the heading "Credits" was cut in two at the biggest, widest
  letters (it was before today). Page headings are a little smaller on phones that narrow.

Where each voice comes from was read from the voice model's own table of voices, and the
licences from Kyutai's page for them, not from memory.

### Version 42

- **Making a reel has a page of its own.** The form that makes a reel sat in the middle of
  the home page, among the players and the pictures, where it could be taken for one more
  of them. It is now [/make](../../site/pages/make.html): one heading, "Make a pixel reel",
  one form, and nothing on the page that plays. "Make a pixel reel" is first in the menu
  across the top of every page, and in the list at the foot.
- **The form asks everything in one place:** what to explain, which language to read it
  in, and who reads it ("Read by": Peter, Anna and the rest). The cards under Meet Peter on
  the home page still choose the narrator too, and the two agree.
- **The home page keeps its words about making one, and a big button that goes there.**
  Every other way to the form goes to the page as well: the buttons at the top and the foot
  of the home page, "Try something else" on a reel that could not be made, the shortcut on
  a phone's home screen, and something shared from a phone's Share menu.
- Your reels, and dropping something anywhere on the page, moved with the form.

| The make page, and what the home page keeps |
| --- |
| ![Make a pixel reel: a heading, then a form. What do you want explained, four things to try, Read it to me in, Read by. Beside it, the home page: Make a pixel reel now, and a big button, Make a pixel reel.](log/v42-make-page.jpg) |

### Version 43

Went looking for the ways a link to a reel goes wrong before anyone sees the reel.

- **A link with a full stop after it said "Nothing here".** Someone ends a sentence with
  the link, the full stop is copied with it, and the person it was sent to is told there
  is nothing at that address. The same with a bracket, a comma, a quotation mark or a
  space after it, with a slash on the end, and with `/R/` for `/r/`. All of those now
  go to the reel. Its id is never changed (capitals count in it), and nothing is guessed:
  if what follows the id has a letter or a number in it, it is some other id.
- **Pages typed by hand** get there too: `/Claude`, `/claude/`, `/claude.` and
  `/claude.html` all go to `/claude`, and so on for every page, each example reel's page
  and the short address `/add`, which is made to be said aloud and typed on a phone.
- **A link meant for a reel that is not the shape of one** (cut short, say) used to get
  "Nothing here". It now gets "No reel here", which says the link may not be quite right.
- **"No reel here" said the reel had been "kept past its 30 days"**, which takes two
  readings to follow, and used "kept" for something other than a copy on a device
  (Version 40). It now says: "This reel has been deleted. Every reel is deleted after 30
  days. Or the link is not quite right." The player says the same when a reel goes while
  its page is open.

Tried in a real browser with the service worker in charge of the page, since it answers
every page request first: each of eleven nearly-right addresses landed where it should.

### Version 44

Looked at the home page on a phone, where it is 18,000 pixels from top to foot.

- **A phone had no menu.** The links across the top (Make a pixel reel, How it works,
  Examples, Questions) go when the bar has no room for them, which is on every phone and
  every tablet, and on a laptop with bigger letters. Nothing took their place: the only way
  round a very long page was to scroll it. There is now a Menu button in the bar wherever
  the links are not. It opens them as a list of big rows, a picture and a few words each,
  with Home, Add to your phone, Make it comfy, and Add Pixel Reel to Claude at the foot.
- **What the bar lets go of, and in what order.** On a phone the name beside Reelie goes,
  to make room for Menu: Reelie still leads home, and so does the first row of the menu.
  At the very biggest, widest letters on the narrowest phone the Aa button goes too, since
  Make it comfy is in the menu by name.
- **The rows never cut a word.** Each row's words sit beside its picture while the longest
  of them has room there, and go under it when it has not.
- Found on the way, at the biggest OpenDyslexic letters on a phone 320 pixels wide: "Watch"
  in the heading at the top of the home page was cut in two, and Make it comfy's own panel
  was wider than the screen when OpenDyslexic was the one chosen. Both fit now.

`scripts/site-fit.js` does not look inside a dialog, so the menu and Make it comfy were
measured by hand at that size: neither is wider than the screen.

| The bar on a phone, and the menu it opens |
| --- |
| ![The top of the home page on a phone: Reelie, Aa, Menu and Add to Claude in the bar. Beside it, the menu: Home, Make a pixel reel, How it works, Examples, Questions, Add to your phone and Make it comfy as big rows with a picture each, and a gold button, Add Pixel Reel to Claude.](log/v44-menu.jpg) |

### Version 45

- **From a computer to a phone with no address to type.** The page about the phone told
  someone on a computer to "open this page on your phone", which means typing an address,
  letter by letter, on a small keyboard: hard work for the very people the site is for.
  There is now a QR code to point the phone's camera at, in the steps for a computer on
  that page, and on the home page under "Keep it a press away". On the home page it has a
  few words beside it, "On a computer now?", and shows only where there is a mouse: a
  phone has no use for a code that opens what it is already showing.
- **It is pixel art.** One square of the code is one pixel of the page's pixel art (`--u`),
  and it has the same notched edge as everything else. It stays dark on light on every
  colour of paper, Dark included, because a camera needs it that way round.
- **Made here.** The site loads nothing from anywhere else, so the code is made by the
  site's own `site/js/qr.js`, as the standard lays down, and drawn into the page as SVG by
  the service. No script runs for it in the browser.

How it was checked: the correcting codewords against the standard's own worked example,
the fifteen format bits against its table, and then a real reader (zxing-cpp) read back
codes of all six sizes and all eight masks, and the code itself from screenshots of both
pages. Not yet pointed at with a real phone.

| Under "Keep it a press away" on the home page, and in the steps for a computer |
| --- |
| ![The home page on a computer: under the buttons, a QR code with "On a computer now? Point your phone's camera at this square. Pixel Reel opens there." Beside it, the page about the phone: step 2, "Or use your phone", has the same code, and a button to copy the link instead.](log/v45-qr.jpg) |

### Version 46

- **Paper that can talk.** A reel printed for the fridge was only its pictures and their few
  words: everything Peter says was left behind on the screen. The printed page now carries
  the reel's own QR code under its title, with "To hear it read out, point a phone's camera
  at this square." Point a phone at the fridge, and the reel plays, voice and all.
- **It says until when.** A made reel is deleted after 30 days, and the paper outlives it.
  So for a made reel the paper says "It works until 22 December", the same day the page
  gives. A reel of the site's own (the examples) has no such line: it stays.
- **On a screen, the same code is for watching on a phone.** Beside "Print it", where there
  is a mouse: "Watch it on your phone. Point its camera at this square." Someone who made a
  reel on a computer can take it to the sofa without sending themselves a link.
- A page whose address is too long to make a code of (a service at a very long address) goes
  without the code and its words, and is still made.

The code holds the reel's link and nothing else: the same link the page already shows in
its address bar, and the one "Send it to someone" passes on.

Tried with a made reel on a stand-in service (a stand-in recorder, no voice): the page as
it would print, at the size of a sheet of A4, was read back by a real reader (zxing-cpp) to
the reel's own address. Not yet printed on real paper, nor pointed at with a real phone.

| On a screen, beside Print it, and on paper |
| --- |
| ![Under a reel on a computer: the heading, Print it, and a QR code with "Watch it on your phone. Point its camera at this square." Beside it, the printed page: the code under the title, with "To hear it read out, point a phone's camera at this square. It works until 22 December.", then the six scenes.](log/v46-reel-code.jpg) |

### Version 47

Went down the whole home page on a phone with the paper set to Dark. It holds up. Two
things did not:

- **The phone had vanished.** The picture of a phone under "Keep it a press away" (and at
  the top of the page about the phone) is nearly black, so on Dark paper only its screen
  showed, a grid of coloured squares floating in the dark. It now has a light pixel edge
  there, like every card on Dark paper.
- **The letter dazzled.** Dark paper is chosen so that nothing dazzles, and the made-up
  pension letter in "Same letter. Two ways to take it in." stayed bright white: the one
  white thing on the page. On Dark paper it is now the grey of paper in a dim room. It is
  still paper, and still as dense as ever.

| The letter and the phone on Dark paper |
| --- |
| ![On Dark paper: the pension letter as a dim grey sheet, and the picture of a phone with a light edge round it.](log/v47-dark.jpg) |

### Version 48

Read the page that adds Pixel Reel to Claude as someone on a phone would: a reel sent in
a message is likely to be opened on one, and its page leads here.

- **The advice for a phone came after the pressing.** "On a phone? It is easiest to add it
  on a computer" was the second-to-last thing on the page, under Plan B, long after the big
  button. Someone on a phone or a tablet now gets it at step 1, straight under the button.
  The note at the foot is left for people on a computer, so nobody reads it twice.
- **And a way to do something about it.** The note has a button, "Send it to my computer",
  which opens the phone's own way of sending things with this page's link, to email or
  message to themselves. What it sends says what the page is ("How to add Pixel Reel to
  Claude"), not "as a pixel reel. Press Play.", which a page is not.
- **A test that every page closes what it opens.** Making this, a stray closing tag put the
  step's picture outside its step, and only looking at the page showed it. A test now counts
  the tags of every page.
- Found on the way, at the biggest, roomiest OpenDyslexic letters on a phone 320 pixels
  wide: "connector" was cut in two in the pretend "Add a connector" box. It fits now.

Tried in a headless browser that says it is an iPhone, with a stand-in for the phone's
share sheet. Not tried on a real phone.

| Step 1 on a phone |
| --- |
| ![Step 1 on a phone: Press the big button, Open Claude and add it, and under it a card: "On a phone? It is easiest to add it on a computer. After that, it works in the Claude app on your phone too." with a button, Send it to my computer.](log/v48-phone-note.jpg) |

### Version 49

The make page did not read as an intuitive form. People should know how to use it by
looking at it. So it was looked at as someone who has never seen it, on a
phone and on a laptop, and counted.

What was wrong. The box was one thin line under "What do you want explained?", which does
not say a link goes there. Between it and the button that makes the reel stood 17 other
things to press: four things to try, seven languages and six narrators. On a phone the
button was 1,170 pixels down, past the first screen and half the second. A photo and a PDF,
the way in for a letter or a bill, came after the button, in a box that read as a footnote.
And a link had to be pasted by pressing and holding in the box, which is fiddly.

- **One big box that says what goes in it: "Paste a link here."** A picture of a link sits
  beside the words, and inside the box it says "Or type a question".
- **A Paste button, in the box.** One press puts in whatever was last copied. The words
  land in the box to be looked over, not sent, because a clipboard can hold anything; the
  page then says "Pasted. Now press Make my reel." A copied picture (a screenshot of a
  letter) is made into a reel at once, as a dropped one is. The button shows only where
  the browser lets a page read what was copied, and if the browser or the person says no,
  the page says to paste in the box instead.
- **The big button is straight under the box**, and bigger. On a phone it now ends 640
  pixels down, on the first screen; on a laptop, 697 of 800.
- **Nothing to decide before it.** Who reads, and in which language, is one line: "Read by
  Peter in English", the two names as chips with a little arrow. Press it and the choices
  open under it, the same ones as before. It starts on the choice made last time, or the
  browser's own language.
- **A photo and a PDF have a button each**, under a line: "Take a photo" (on a phone;
  "Choose a photo" with a mouse) and "Choose a PDF". Each opens the chooser showing only
  that kind. Dropping anything anywhere on the page still works, and says so in a quiet line.
- **Things to try moved under all that**, since they are for someone with nothing in hand.
  Pressing one fills the box and brings it and the big button back onto the screen.
- Kept as they were: the limits, the messages when something cannot be made, the wait and
  the page a reel is watched being made on, Your reels, sharing from a phone, and "Use your
  own Claude instead". With Make it right here off, the same box writes the words for Claude.

Checked with `scripts/site-fit.js` at 320, 390 and 1280 pixels wide, as the page opens and
with everything on it opened: nothing cut in two or too wide at any of the 27 settings.
The Paste button was pressed in a headless browser with a stand-in for the clipboard; it
has not yet been pressed on a real phone.

| The first screen on a phone, before and after |
| --- |
| ![Before: What do you want explained, a thin box, four things to try and a row of languages, with no button in sight. After: Paste a link here, a big box with a Paste button in it, Read by Peter in English, and a big gold button, Make my reel.](log/v49-make-at-a-glance.jpg) |

### Version 50

- **Press words to hear them.** Every part of the home page has a reel of itself, but a
  reel sums a part up: it does not read out the answer to a question, or the four steps
  for adding Pixel Reel to Claude, or the privacy page. Someone who cannot comfortably read
  those had no way to hear them short of a screen reader. Make it comfy now has "Press
  words to hear them". With it on, a press on any heading, paragraph or line reads it
  aloud, and it has an edge round it until the voice has finished.
- **A question reads its answer too.** A press that opens a question reads the question
  and then the answer. A press on a card reads its heading and its words, with a stop
  between them.
- **It leaves alone anything that does something.** Buttons, links, the players and their
  words, and the choices in Make it comfy do what they always did, and their words are
  left out of what is read round them.
- **Only one thing talks.** A second press stops it. So does a reel that starts to play,
  and a press on words stops a reel.
- **It is the device's own voice, not Peter's,** and the choice says so. Peter is recorded
  for each reel; these words are read by whatever voice the phone or computer has, in
  British English where it has one, at the pace chosen in Make it comfy. Where a browser
  has no voice at all, the choice is not shown.
- **Choosing it says so, aloud:** "On. Press any words to hear them." So it is plain at
  once that it works, and that sound has started because of a press.

The headless browser here has no voices, so this was tried with a stand-in for the voice
that keeps what it is given to say: which words, in what order, in which language and at
what pace, and when it is stopped. Nobody has heard it yet. How it sounds depends on the
device, and that needs listening to on a real phone and a real computer.

| The choice in Make it comfy, and a card being read |
| --- |
| ![Make it comfy: Press words to hear them, Off and On, with "Press any words on the site, and they are read to you. In your device's own voice, not Peter's." Beside it, the cards under "For anyone who would rather watch": the one being read, "Your mind wanders", has a gold edge round it.](log/v50-aloud.jpg) |

### Version 51

The make page again, for what happens just before the big button and just after the reel.

- **A link copied with its headline is the link.** Pressing Share, then Copy, in many apps
  copies two lines: the headline, and the address under it. The box took that for a few
  lines of writing, so Claude never opened the page and the reel explained the headline.
  It is now asked about as the link. A letter that has a link in it is still a letter.
- **Go, on a phone's keyboard.** With the box in hand the keyboard covers the big button.
  Its return key already made the reel; it now says "Go", so that is plain to see.
- **Make another reel.** Whoever makes a reel on the make page sees one more button on the
  reel's own page once it plays, beside "Send it to someone". The only way back used to be
  the menu. It shows only on the device the reel was made on, so someone sent the link is
  not offered "another". And the box it leads back to is empty: it used to come back
  holding the last thing asked, which is there for a reel that could not be made.

Checked in a browser at 320 and 390 pixels wide with `scripts/site-fit.js`, on the reel's
page with the new button showing: nothing cut in two or too wide at any of the 27 settings.

### Version 52

- **The site never said it was built for people who find reading hard.** Everything that
  makes it so sat behind a button marked "Aa" in the bar, and nothing on the home page
  mentioned it. The home page now has a part of its own for it, after "Who it's for":
  "Hard on the eyes? Change it."
- **Press one, and watch it change.** Six big buttons, each of which switches one choice
  on with a press and puts it back with the next: bigger letters, letters made for
  dyslexia, dark paper, a ruler to keep your place, hearing any words you press, and a
  slower voice. The one in force is gold and says "On", so it is not told by colour alone.
  "See every choice" opens the whole of Make it comfy.
- **The buttons and the panel agree.** A choice made in the panel shows on the buttons,
  and the other way about. A test holds every button to a choice the panel really has.
- **It has its reel,** `site-comfy`, six scenes read by Peter, behind "Make a pixel reel
  about this", and "Watch this whole page" plays it in its place.
- Choosing to hear words, with the button or in the panel, says so aloud either way.

The reel was recorded here with Pocket TTS and its pictures timed to the recording. Its
six lines last 38 seconds between them, about what their words should take. Nobody has
listened to it yet, and it was not checked by speech-to-text.

| The new part of the home page, and on a phone with the ruler switched on |
| --- |
| ![Hard on the eyes? Change it. Six big buttons: Bigger letters, Letters made for dyslexia, Dark paper, A ruler to keep your place, Hear any words you press, A slower voice. Beside it, the same on a phone: the ruler's button is gold and says On, and a clear band lies across the page with the rest dimmed.](log/v52-comfy-section.jpg) |

### Version 53

- **Clear, in the box.** Once there is something in the box, a Clear button sits beside
  Paste. One press empties it and leaves the keyboard in it. Before, changing your mind
  after a paste meant selecting a long link, or rubbing it out letter by letter, which on
  a phone is fiddly for anyone and worse for some. Paste still puts the new thing in place
  of the old, so Clear is for typing a question instead. It is hidden while the box is
  empty, so the first screen is as it was.
- The two buttons share a row under the words on a phone, with Paste the wider, and go
  one under the other where the letters are too big for that.
- **"Paste a link here" can be heard.** With "Press words to hear them" on (Version 50),
  a press reads any words on the site aloud, but not a form's labels, since a press on
  one does something else. So the one line that says how to use the make page was the one
  line that could not be heard. It is now a line of words that names the box, and a press
  reads it. A press on "Read by Peter in English" reads that, and no longer runs on into
  the names of the choices it opens.

Checked with `scripts/site-fit.js` at 320, 390 and 1280 pixels wide with words in the box
and the choices open: nothing cut in two or too wide at any of the 27 settings. The
reading aloud was checked with a stand-in for the device's voice, which heard "Paste a link
here." and "Read by Peter in English."; nobody has listened to it on a real device.

### Version 54

The home page on a phone was nearly 19,000 pixels from top to foot, and a good deal of
that was two lists with one thing to a row.

- **Posters two across.** The six examples under Now showing stood one above the other,
  each as wide as the phone: more than two screens of scrolling to see what there was. They are
  now two across, like posters on a wall, and all six are on one screen. The same goes
  for "More to watch" under every reel.
- **Narrators two across.** The six narrators' cards did the same. They are two across
  as well, with each card's two buttons one under the other, at the foot of the card so
  that they line up along a row.
- **Only while the words have room.** Both go back to one to a row when the letters are
  made bigger, or wider, or the phone is narrower than 360 pixels. The posters' rule is in
  `rem` and the narrators' in `ch`, so they follow the letters, not the screen.

Measured in the headless browser at 390 pixels wide: 18,401 pixels from top to foot, with
the new part about Make it comfy in it, where it was 18,791 without.

| Now showing, and the narrators, on a phone |
| --- |
| ![On a phone: the six example reels as posters, two across, all on one screen. Beside it, the six narrators' cards, two across, each with Hear and Choose one under the other.](log/v54-two-across.jpg) |

### Version 55

- **Paste takes a link however it is handed over.** A browser can hand a page what was
  copied in several kinds at once, and a copied link may come as a link alone, with no
  plain words beside it. The Paste button looked only for plain words, so such a link
  would have come back as "Nothing to paste yet". It now takes the link first, as a drop
  already did, then words, then a picture. And a kind the browser lists but will not hand
  over is passed by, where it used to end the paste with "That did not paste".

This one is a guard, not a fault that was seen: the Paste button has still only been
pressed with a stand-in for the clipboard, never on a real phone, and which browsers hand
a link over without words is not something that was tried.

### Version 56

Looked at the home page on a tablet (820 pixels wide), which nobody had.

- **Three steps down one side.** Under "Three steps. One of them is pressing play." the
  steps stood one above the other in a column less than half the page wide, with the other
  half empty beside them. They now go as many across as fit with their words whole: three
  on a tablet, two on a small one, one on a phone, and fewer with bigger letters.
- **The scenes under a reel did worse:** one to a row, each as wide as the page, so a
  reel of six scenes went a long way down. They follow the same rule now, three across.
- **A test for half-merged files.** Three of us write to this log, and it collides on most
  rebases. Twice today a rebase of mine was carried on with git's marks still in this file,
  and every test passed. Both were caught before they were pushed. A test now fails on any
  file that holds them.

| The three steps on a tablet, and the scenes under a reel |
| --- |
| ![On a tablet: the three steps side by side across the page. Beside it, the six scenes of a reel, three across.](log/v56-steps-tablet.jpg) |

### Version 57

- **Every page but a reel's printed as a blank sheet.** Since a reel could be printed on
  one page (Version 32), the rule that leaves only the reel's sheet on paper applied to
  every page. Print the privacy page, or the terms, or how to add Pixel Reel to Claude, and
  nothing came out. That rule now applies only to the pages a reel is watched on.
- **A page on paper is its words.** Black on white whatever paper was chosen, without the
  bar, the foot, the players and the buttons, which do nothing on paper. On the plain pages
  a link that leads off the site says where it leads. Closed questions are opened for the
  printing and closed again after, since on paper a closed question has no answer.
- **No empty frames.** A picture is only drawn once someone scrolls to it, so one not yet
  seen printed as an empty box. It is now left out, and a step keeps its number above its
  heading when its picture is.
- On paper the home page leaves out its parts that are only things to press or to watch.

Found by looking, not by a test: no test prints a page. Making this, my first rule for the
empty frames also took the pictures off a reel's own sheet, which only a look at that page
showed. There are tests now for both.

Tried with the print rules switched on in the headless browser at the size of a sheet of
A4: the privacy, terms, press and make pages, the home page, the page that adds Pixel Reel
to Claude, and a reel's page. Not printed on a real printer.

| The privacy page and the page that adds Pixel Reel to Claude, as they print |
| --- |
| ![The privacy page as it prints: its heading and its words, black on white. Beside it, Add Pixel Reel to Claude as it prints: the steps, with their numbers and pictures.](log/v57-on-paper.jpg) |

### Version 58

- **Read this page to me.** A reel sums a page up. The privacy page, the terms, the credits,
  the steps for adding Pixel Reel to Claude and the page about the phone now each have a
  button under their heading that reads the whole page out, top to bottom, in the device's
  own voice. What is being read has an edge round it and is kept in sight, so the page
  scrolls with the voice. The button says "Stop reading" while it reads; a second press
  stops it, and so does a reel that starts to play.
- **Nobody has to switch anything on first.** "Press words to hear them" is a choice in
  Make it comfy; this is a button, and the press is the asking.
- **A question is read with its answer,** open or not, and nothing is read that a press
  would not read: no buttons, no players, nothing out of sight.
- **All of it is handed to the voice in the one press.** A browser may refuse a voice that
  starts by itself later, so the whole page goes to it at once, and the page follows along
  as the voice says it has come to each part.
- Found on the way, at the biggest OpenDyslexic letters on a phone 320 pixels wide: the
  credits page was 15 pixels wider than the screen (its lists were as wide as their longest
  word), and "Questions" was cut in two on the privacy page. Both fit now.

Like pressing words, this was tried with a stand-in for the voice, on four pages: the
right words in the right order, the mark moving from part to part, and stopping. Nobody
has heard it yet, and whether each browser says when it comes to each part (which is what
moves the mark) is not known until it is tried on a real phone and a real computer.

| The privacy page being read, and the button on a phone |
| --- |
| ![The privacy page with two buttons under its heading: Make a pixel reel about this, and Stop reading. The heading "What it keeps" has an edge round it. Beside it, the page that adds Pixel Reel to Claude on a phone, with the button Read this page to me.](log/v58-read-this-page.jpg) |

### Version 59

- **The reel about making a reel says what the make page now does.** "Make a pixel reel
  about this", beside "Make a pixel reel now" on the home page, plays a reel that still
  described the old form, and described it as being on the page it was playing on: "Give
  this box anything wordy", "Drop a file anywhere on this page", "your reels are listed
  here". There has been no box on the home page since Version 42. Its third scene is now
  "One big box": "On the make page there is one big box. Copy a link, press Paste, and in
  it goes. Or type a question. Or, for a letter, take a photo of it." Its first and last
  scenes say "Pixel Reel" and "on the make page" where they said "this box" and "here".
- The reel for where the page only writes the words for Claude (`site-make`) had the same
  fault in one line, "the box on this page", and has the same cure.
- Four lines were recorded again by Peter. A speech-to-text model heard each one say
  exactly what is written, and gave the moment each word is said, which is what the
  pictures' items are now timed to. Nobody has listened to them.

### Version 60

A fault of mine from Version 52, found while reading the make page for something else.

- **Make it comfy took the make page's buttons for its own.** The home page's buttons that
  switch a choice on, and the make page's four suggestions under "Or try one of these",
  both answered to `data-try`. So on the make page a screen reader was told that each
  suggestion was a button that had been pressed, and pressing one sent a needless change of
  settings to every player. They still filled the box, which is why nothing looked wrong.
  It went live with Version 52, at 19:16 UTC on 22 November. The home page's buttons now
  have a name of their own, and a test keeps Make it comfy to them.

Seen on the live site before it was put right: all four suggestions said `aria-pressed="true"`.
After, on the same page here: none says anything of the kind, and pressing one changes no setting.

### Version 61

- **The big button is on a small laptop's first screen.** The make page was measured at
  1280 by 800 when it was redesigned (Version 49), where its big button ended 697 pixels
  down. The commonest small laptop shows a page about 1366 by 650, and there the button
  ended at 702: cut off at the foot of the screen. The page now spends less room above the
  form: less space over the heading, a slightly smaller heading, and the line under it on
  one line. The button ends at 603 of 650, and at 602 of 720.
- A phone's first screen is as it was (the button ends at 631 of 844).

Checked with `scripts/site-fit.js` at 320, 390 and 1366 pixels wide: nothing cut in two or
too wide at any of the 27 settings.

### Version 62

- **"Make a pixel reel now" had nothing to look at.** Since the form moved to a page of its
  own (Version 42), this part of the home page was a heading, a sentence and two buttons,
  and the sentence did the work: "Give it a link, a letter, a photo or a question." Those
  four are now four cards under the buttons, a picture and a few words each, like the
  cards under "Who it's for".
- **Only where it is true.** The cards show where the service makes the reel itself, since
  only there does the make page take all four. A test ties each card to the make page
  still taking it, so that a card cannot outlive what it promises.

| On a computer, and on a phone |
| --- |
| ![Make a pixel reel now, with its two buttons, and under them four cards: A link, A letter, A photo, A question, each with a picture. Beside it, the same on a phone, the cards one under the other.](log/v62-what-it-takes.jpg) |

### Version 63

Turned a phone on its side, which is how a good many people watch anything.

- **The player did not fit.** On a phone on its side the player at the top of the home page
  was 623 pixels tall on a screen 390 high: the picture ran off the bottom, and its Play
  button with it. A player in the page is now no taller than the screen there.
- **Play fills the screen.** With the phone on its side there is no room for a reel with
  its words and its buttons under it. So the press that plays a reel also fills the screen
  with it, laid out as the corner button lays it out: picture, words and buttons together.
  That goes for the big Play button on the home page and on a reel's own page, and for a
  reel that opens over the page from "Make a pixel reel about this". The corner button, or
  closing the reel, gives the page back.
- **Not on a computer.** A small, wide window on a computer is not a phone: with a mouse,
  Play only plays.

Tried in the headless browser at the size of a phone on its side (844 by 390, and 667 by
375), where it did fill the screen. A real phone turns its own screen and has its own bars
top and bottom, and that has not been tried.

| A phone on its side: the player at the top of the home page, and after Play |
| --- |
| ![The home page on a phone held on its side: the player's whole picture with its Play button, under the bar. Beside it, after Play: the reel fills the screen, with its words and its buttons along the bottom.](log/v63-on-its-side.jpg) |

### Version 64

Small things, and a check.

- **The foot's links in three rows of three.** There are nine, and they sat four across:
  two rows and one left over, with "Make a pixel reel" and "Add to your phone" each running
  to two lines. Three across, none is left over and none runs on.
- **A voice not told to stop when it is not talking.** Reading aloud told the browser's
  voice to stop before every new thing it gave it, talking or not. It is now told only
  when it is talking or has more waiting. This is a precaution, from a memory of browsers
  losing what they are handed straight after being told to stop. I have not been able to
  check that here, where no sound can be made, and no fault was seen.
- The press kit's video is left off paper, like the players.
- **Checked with Lighthouse** (Chrome's own audit), on a phone's screen: the home page, the
  page that adds Pixel Reel to Claude, a reel's page, the privacy page, the make page and
  the page about the phone each scored 100 for accessibility and 100 for best practices.
  Its one complaint is that search engines are asked to keep out, which is meant.

| The foot of every page |
| --- |
| ![The foot of a page: Pixel Reel and its line, and nine links in three rows of three: Add to Claude, Make a pixel reel, Examples; Add to your phone, Press kit, Privacy; Terms, Credits, The code.](log/v64-foot.jpg) |

### Version 65

Nothing a visitor sees. Something for whoever changes the site next.

- **A script that presses the home page.** The tests never run a page, and
  `scripts/site-fit.js` only looks at how one is laid out. Twice today a fault of mine got
  past both: Make it comfy took the make page's buttons for its own, and a stray tag put a
  picture outside its step. `scripts/site-press.js` works the home page as a visitor would
  (the menu, each button that tries Make it comfy, pressing words to hear them, a reel over
  the page, the big Play button) and says what did not do what it should.
- **It was made to fail first.** With one button's choice and one reel's name changed by
  hand, it said so, in those words: "Bigger letters" did not switch size to 9; the reel
  over the page did not start to play.

Run on the home page at a phone's size, a laptop's, and a phone on its side: all well.

### Version 66

- **"Want one of your own?" leads to the make page.** Someone who is sent a reel and wants
  one was shown a gold button, "Add Pixel Reel to Claude": a connector to add, and a
  Claude account to have. But where the site makes reels itself, they can make one there
  and then, with neither. So under every made reel, on the pages of the site's own reels,
  and in the player that opens over a page, the button now says "Make a pixel reel" and
  goes to the make page. Where the site cannot make a reel itself, it is as it was, since
  adding Pixel Reel to Claude is then the only way to one. The bar across the top still
  has "Add to Claude" on every page.

Looked at in a browser on a phone's screen: under a reel just made, on a watch page, and in
the player over the home page, with making reels switched on and off. Found on the way,
and not from this change: with the biggest OpenDyslexic letters at 320 pixels wide, the
player that opens over a page is 6 pixels wider than its frame.

### Version 67

Another of mine, from Version 44. The pages are meant to work without JavaScript, reels
aside, and the Menu button did not.

- **A Menu button that did nothing.** On a phone the stylesheet shows the Menu button
  whether or not the page's scripts have run, and without them a button does nothing at
  all. Before the button was there, a phone with no scripts had no menu either; now it
  had one that looked as if it worked.
- **It is a link first.** Menu is now written as a link to the links at the foot of the
  page, which are much the same links. Where the scripts run, as they nearly always do,
  it is made a button: it opens the menu, answers to Space as a button does, and tells a
  screen reader that it is a button that opens something.

Tried in the headless browser both ways: as it is, a press opens the menu and the page
stays where it was; with its script's hold on it taken away, a press goes to the links at
the foot. `scripts/site-press.js` and `scripts/site-fit.js` say all well with it.

### Version 68

Found by the worker on the make page, who measured it and passed it on.

- **A reel over the page scrolled sideways.** With the biggest, widest, roomiest letters on
  a phone 320 pixels wide, a reel opened from "Make a pixel reel about this" was wider than
  the screen: its name and its Close button did not fit side by side. Close now sits beside
  the name while the name's longest word has room there, and goes above it when it has not.
- **The layout checker looks inside the panels.** `scripts/site-fit.js` did not look inside
  anything that opens over the page, which is how this got past, and the menu and Make it
  comfy before it (Version 44). It now opens each of the three at every setting and
  measures it: wider than its own width, or a word cut in two. Run on the live site, which
  still had the fault, it said so: "the theatre panel is 21px wider than its own width".

| At the biggest, widest letters on the narrowest phone, and at the usual ones |
| --- |
| ![A reel over the page on a narrow phone with very big letters: Close above the reel's name, which runs to four lines. Beside it, at the usual letters: the name with Close beside it.](log/v68-theatre-head.jpg) |

### Version 69

Ran the layout checker, now that it looks inside the panels, on every page of the site at
two phone widths: twenty runs.

- **Two more words cut in two,** both at the biggest OpenDyslexic letters on a phone 320
  pixels wide: "paragraph" in the heading "In a paragraph" on the press kit, and
  "Homework." in a scene under the reel that explains Pixel Reel. Both fit now. Every
  example reel's own page was run afterwards, since each has different words in its
  scenes: all well.
- **One left for its owner.** On the make page at the same setting "Paste" is cut in two
  in "Paste a link here". That page is another worker's, so it is passed on, not changed.
- At 390 pixels wide every page was already all well.

### Version 70

- **The script that presses a page works on any page.** `scripts/site-press.js` was
  written for the home page. It now presses whatever a page has, and says at the end what
  that was. Run on ten pages at a phone's size and three at a computer's: all well.
- **The press kit can be read out.** The other pages of plain words and of steps have
  "Read this page to me" (Version 58); the press kit did not. The button, and the room it
  takes, are out of sight where the browser has no voice.
- Looked at the page that adds Pixel Reel to Claude and the page about the phone on Dark
  paper, top to foot, with every list of steps open: nothing amiss.

### Version 71

- **The menu says which page you are on.** Its rows all looked alike, wherever it was
  opened. The row for the page someone is on now has a gold edge and says "You are here",
  and a screen reader is told it is the current page. A link to a part of the home page
  (How it works, Examples, Questions) is never marked: a part is not where they are.
- **A gap closed on the page about the phone.** Room was kept under its big button for a
  line that says how adding it went, even while it had nothing to say, which pushed the
  buttons under it a long way down. It takes room only when it speaks.
- Went through the menu and the buttons that try Make it comfy with a keyboard alone: Enter
  opens the menu, Tab moves down its rows with a ring round each, and Escape closes it and
  goes back to Menu. Nothing needed changing.

| The menu on the make page, on cream and on Dark paper |
| --- |
| ![The menu opened on the make page: the row "Make a pixel reel" has a gold edge and the words You are here under it. Beside it, the same on Dark paper.](log/v71-you-are-here.jpg) |

### Version 72

- **Read aloud, the sentence being said is gold.** A reel marks the sentence being said in
  its own words (Version 37). The site's words, read aloud, had only an edge round the
  whole part being read: fine for a heading, little help in a paragraph of four sentences.
  The sentence being said is now gold there too, in a paragraph, a card, or a question and
  its answer, so the eye can follow the voice.
- **The page is not changed to do it.** The browser is asked to mark a run of words where
  they stand (the CSS Custom Highlight API), so links stay links and bold stays bold in
  the middle of a marked sentence. Where a browser cannot do that, the edge round the
  part is all there is, as before.
- **It knows where every letter came from.** The words handed to the voice are tidied
  (spaces run together, a full stop put after a heading), so each letter keeps a note of
  where in the page it came from, and a sentence is found again from its first letter to
  its last.

Tried with a stand-in for the voice, which says when it begins each sentence: the words
marked were the words handed over, sentence for sentence, on the privacy page and in a
question on the home page, on cream and on Dark paper. Whether each real browser's voice
says when it begins each sentence is still not known: where one does not, nothing is
marked, and the page is read as before.

| A paragraph of the privacy page, and a question on Dark paper, with the sentence being said in gold |
| --- |
| ![A list on the privacy page: one item has an edge round it, and its first sentence is gold. Beside it, a question open on Dark paper, with the second sentence of its answer gold.](log/v72-the-sentence.jpg) |

### Version 73

- **On a phone held on its side, the bar across the top goes up with the page.** Stuck to
  the top, it took 72 pixels of a screen 390 high: nearly a fifth of it, all the time, on
  the one kind of screen with least to spare. On a screen that short and wide it now
  scrolls away with the page. The menu is still at the top of every page.
- **The player uses the room.** With the bar out of the way, a player in the page is as
  tall as the screen allows: its picture is 350 pixels of the 390, where it was 286.
- Held upright, and on anything bigger, the bar stays where it was.

Tried in the headless browser at 844 by 390: the bar gone once the page is scrolled, the
whole picture and its Play button on the screen. `scripts/site-fit.js` and
`scripts/site-press.js` both say all well there.

### Version 74

- **The bar across the top asks you to make one.** Its first button, in gold, is "Make a
  pixel reel now", which goes to `/make`. "Add to Claude" comes next, in teal. The link
  "Make a pixel reel" has gone from beside How it works, Examples and Questions, which
  stay as they were. The make page is still in the menu and at the foot.
- **Make it comfy is a small box with AA in it.** No words beside it; a screen reader
  still hears "Make it comfy: change how this site looks".
- **Where there is less room, the bar lets go of more, one thing at a time.** After the
  links: the "now", the name beside Reelie, "to Claude", the "pixel" (so "Make a reel"),
  then all but "Make", then the AA box, and last the Add button. The menu holds both of
  those last two. On a phone 390 wide it reads Menu, Make a reel, Add, AA.

Tried in the headless browser at 1280, 1024, 768, 390 and 360 wide: `scripts/site-fit.js`
says all well at all 27 settings on the home page and the make page, and
`scripts/site-press.js` says all well on the home page at a phone's width and a laptop's.

### Version 75

- **Sound on and off change only the sound.** With the sound off, the player used to swap
  its few words for every word Peter says, a little smaller: the words changed size and
  everything under them, its buttons too, moved down. Now the words stay as they are.
  Every word is still a choice in Make it comfy, for anyone who wants to read along.
- `scripts/site-press.js` now presses Sound twice on the first player in a page, and says
  so if the words, their size or anything on the page moved.

Found by hand. Before the change, at 1280 wide the words went from 22 to 19 pixels and the
player's buttons dropped 22 pixels; on a phone 390 wide the buttons under the player moved
too. `site-press.js` caught it, and says all well since.


### Version 76

- **The comfort box reads Aa**, a capital A and a small a, as asked in a note on the
  home page. It read AA.

### Version 77

- **My notes, beside every shared reel.** Asked for on 25 November 2026: the
  player as it is, at the size it is, with a panel joined to its right (under it on a
  phone) for writing down questions while watching. Typed, or said aloud with Speak, the
  words appearing in the box as they are heard. Each note has an X, which asks "Remove
  this note?" before it does.
- **Make my next reel.** One gold button at the foot of the panel. Claude is told every
  reel in the chain so far and the notes that led to each, so the new reel answers the
  notes in context. Its page leads back: "< Before this: Why the sky is blue".
- The player keeps exactly the width it had: the panel takes 23rem beside it where the
  screen has room (62rem and wider), and the whole pair stays centred. The panel is as tall
  as the player, and many notes scroll inside it.
- No words of instruction in the panel: its name, the box's "Add a note", and the buttons.
- On a narrow screen with the biggest letters, a note's X goes under it, so no word is cut in two.

Checked in the headless browser at 1280 x 800, 1366 x 650, 390 x 844 and 320 x 700 with a
stand-in service: adding, removing, the question before removing, making the next reel and
its link back. `scripts/site-fit.js` says all well at 1366 and 390 at all 27 settings; at
320 it finds only the bar across the top on two rows with OpenDyslexic at size 3, which
every page does since Version 74. Speak was seen to appear in Chromium; nobody has
dictated a note with it yet. One next reel was written by the real Claude API from four
notes: it answered each.

| My notes beside a reel, at 1280 x 800 |
| --- |
| ![The blue sky reel's player, and joined to its right a panel called My notes with three notes, each with an X, a box saying Add a note, Speak and Add buttons, and a gold Make my next reel button.](log/v77-my-notes.jpg) |

### Version 78

- **Speak works in Brave and Firefox.** In Brave the button did not show,
  because Brave's speech recognition has nothing behind it. There, and in Firefox, the
  page now records what is said and the service writes it down with a small Whisper model
  of its own (docs/service.md, "Hearing what is said"). The words appear in the box a
  second or two after they are said, and are put right as more is heard.
- **One moment.** After Done, the button says One moment while the last words are written
  down, then the note is saved.
- **Make my next reel waits for a note being said**, so a note is never left out.

Checked in the headless browser with the page marked as Brave, Peter's recorded voice
played in place of a microphone, and the real model on a stand-in service: the words came
in as he spoke ("Why is this", then "Why is the sky blue? It is a very good question and
the answer starts with the sun."), and Done saved them as a note. Nobody has said a note
into a real microphone in Brave yet, or in a thick Irish accent.

| Speaking a note in Brave: the words in the box as they are heard |
| --- |
| ![My notes beside the blue sky reel. The Speak button is red and says Done; the box, framed in red, holds the words heard so far: Why is the sky blue? It is a very good question and the answer starts with the sun.](log/v78-speak-brave.jpg) |


### Version 79

- **A note's X beside it again on a computer.** Version 77 put the X under a note when the
  panel is narrow, so no word is cut in two with big letters on a small phone. The panel on
  a computer was just narrow enough to count, so every X went under its note there too,
  leaving a gap beside a short one. It now goes under only below 16rem.

Checked with `scripts/site-fit.js` at 1280, 390, 360 and 320 wide: whole words at all 27
settings (at 320 it still finds the bar across the top on two rows with the biggest
OpenDyslexic letters, as every page has since Version 74).

### Version 80

- **The bar across the top on one row on the narrowest phone, with the biggest letters.**
  At 320 wide with OpenDyslexic at its biggest, the bar let go of all it could and still
  went onto two rows: Reelie, Menu and Make were 5 pixels too wide together. A last step
  makes Reelie a little smaller and the Menu button's sides a little narrower.

Checked with `scripts/site-fit.js` at 320 wide on a reel's page and the home page: all well at
all 27 settings. The make page there still has "Paste" cut in two at the two widest
spacings; that form is being replaced.

### Version 81

- **Make a pixel reel is a reel now, not a form.** Asked for on 25 November 2026: in
  place of an old-style form, the page opens a pixel reel, and that reel is how to make a
  pixel reel. The make page plays "How to make a pixel reel", with
  My notes beside it, as on every reel's page. Peter says what to do (type, press Speak, paste
  a link, a meeting's transcript or a question, then press Make my next reel), and the
  visitor does it in the panel beside him.
- **It ends with four things to try**, over its last picture, each a reel in one press: two
  cute (cats kneading blankets, yawning being catching) and two "how does that happen?"
  (a plane staying up, bees making honey).
- **A letter or a bill** still has its button, "PDF or photo", under the box.
- **Nothing to decide first.** The reel is in the browser's own language, if Peter reads it
  here, and read by whoever was chosen on the home page. The old box's choice of language,
  its Paste and Clear buttons and its words for Claude have gone.

The reel was recorded here with Pocket TTS and its pictures timed to it; its six lines came
back from speech-to-text word for word but for sound-alikes ("knead" as "need"). Checked in
the headless browser at 1280 x 800 and 390 x 844 with a stand-in service: typing, a pasted
transcript, a link, making a reel from them, and a suggestion making one in one press.
`scripts/site-fit.js` says all well at 1280 and 390 at all 27 settings; at 320 it finds only
the bar across the top, which Version 80 mends.

| The make page when its reel ends: four things to try, and My notes beside it |
| --- |
| ![The reel How to make a pixel reel has ended. Over its last picture: Try one, and four gold buttons, Why do cats knead blankets?, How does a plane stay up?, Why is yawning catching?, How do bees make honey?, and Watch it again. Beside it, My notes with its box, Speak, Add and Make my next reel.](log/v81-make-a-reel.jpg) |

### Version 82

The bar across the top, as asked on 25 November 2026, to send people to making reels here:

- **How it works, Examples, Questions, Your reels**, then a big gold **Make a pixel reel
  now** (a full-size button now, not a small one), which opens the reel about making one.
- **Add to Claude is a small box**, like Make it comfy beside it: a plug and the word Claude,
  named "Add Pixel Reel to Claude" for a screen reader. It is not Claude's own mark:
  Anthropic's trademark guidelines allow its marks only in what it has approved beforehand,
  and no changes to them, so neither the real one nor one redrawn in pixels.
- **Your reels has a page of its own**, `/yours`: the reels made or opened on this device,
  the one opened last at the top. One made here can be renamed or deleted; one only opened
  here (sent by someone) can be renamed or taken off the list. With none, it says "No reels
  yet." and has the button to make one. Pixel Reel has no accounts, so the list is kept in
  the browser only, as before.
- **The home page leads with making one here**: Make a pixel reel now is the gold button
  in the hero and at the foot of the page, and the end of the first reel; Add Pixel Reel to
  Claude is the cream one beside it.

Checked with `scripts/site-fit.js` on the home page, Your reels and the make page at 1366,
1024, 768, 390 and 320 wide: all well at all 27 settings.

| Your reels, with one reel that was opened here |
| --- |
| ![The bar across the top: How it works, Examples, Questions, Your reels, a big gold Make a pixel reel now, a small box with a plug and the word Claude, and the Aa box. Below, Your reels, with one reel, Why the sky is blue, kept until 25 December, with Rename and Remove.](log/v82-your-reels.jpg) |

### Version 83

- **The home page's reel about making one says how it works now.** "Make a pixel reel about
  this", beside Make a pixel reel now, still described the old box (Paste, take a photo,
  Make my reel). It now says to press Make a pixel reel now, put anything in My notes (typed,
  said or pasted: a link, a meeting's transcript, a letter, a question), press Make my next
  reel, and keep asking, with every reel under Your reels.
- **Where reels are not made on the site**, its reel (`site-make`) no longer sends people to
  a box that writes words for Claude, which has gone: it says to add Pixel Reel to Claude,
  then ask Claude for a reel.

Both were re-recorded here with Pocket TTS and their pictures timed to the recordings; their
new lines came back from speech-to-text word for word but for sound-alikes ("reel" as
"real"). Nobody has listened to them yet.

### Version 84

My notes as one simple box, as asked on 26 November 2026: a paperclip for adding things,
and nothing else that the big buttons make hard to lay out, as simple and streamlined as
possible.

- **What went wrong.** On the make page, "PDF or photo" made a reel the moment a photo was
  chosen: the page went off to a new reel nobody had asked for, with no chance to say what
  was wanted of the photo. And the button was only on the make page, so beside the new reel
  the box was a different one. Seen on the live site with a photo of a letter.
- **One line, small keys, one button.** It is laid out like the chat boxes people already
  use, which keep a small symbol for adding things beside the line and a microphone at its
  end: one line to write in, a paperclip before it, a microphone after it, and one gold
  button under it. The keys are small
  pictures with no words, a finger wide to press. Speak, Add and PDF or photo, three big
  buttons on two rows, have gone. It is the same box on the make page and beside every reel.
- **The microphone gives way to an arrow** once there are words in the line, as the one in
  iMessage does at the first letter typed, so there is only ever one key after the line. The arrow adds the
  note; so does Enter.
- **A photo or a PDF waits with the notes.** The paperclip clips it on: it sits in the list,
  a photo as a small picture of itself, a PDF by its name, with an X. Nothing is made until
  Make my next reel is pressed, and then Claude is shown it with the notes, so "what do I
  have to do, and by when?" can be asked of a letter. A picture pasted into the line, or a
  file dropped on the page, is clipped on the same way.
- **Make my next reel takes what is there**: the notes, the photo, and any words still in
  the line. Type a question, press the button, and that is all. It is blue with cream words
  until there is something to make, then gold. Pressed while a note is being said, it
  finishes the note first.
- **Notes sit just above the line**, newest lowest, as messages do in a chat, so a note is
  seen to arrive.
- **Pressed with nothing to make a reel from**, the button puts the cursor in the line,
  which is what is wanted next. It never does nothing.
- **The line being written in** has a white frame in place of a ring round the frame,
  which crowded the button under it. While a note is being said the frame is red and the
  microphone white on red; nothing flashes.
- **On one grid.** The paperclip, the microphone, the arrow and each note's X are drawn
  with strokes one pixel of the page's pixel art wide, and rows, gaps and the photo's frame
  sit on the same 4-pixel grid.
- **On a small phone with the biggest letters** the line takes the whole width and the keys
  go under it, and "Add a note" may take two lines: the line is as tall as that needs.

Checked in the headless browser with a stand-in service at 1280 x 800, 390 x 844 and
320 x 700, on the make page and on a reel's page: typing, Enter, the arrow, a photo and a
PDF clipped on, a file that cannot be read, a pasted picture, a dropped link, removing,
twelve notes, and making a reel from a note with a photo, from a PDF with words still in
the line, and by pressing the button while speaking. The microphone was tried with the
page marked as Brave and a stand-in for the model that hears. `scripts/site-fit.js` says
all well at all three widths on both pages at all 27 settings, and `scripts/site-press.js`
all well at 1280 and 390. Nobody has used it on a real phone yet, or clipped a photo
straight from a phone's camera.

| Before, at 1280 x 800 | After |
| --- | --- |
| ![My notes on the make page as it was: a box of two lines saying Add a note, a Speak button and an Add button side by side, a wide PDF or photo button under them, and a greyed Make my next reel button.](log/v84-my-notes-before.jpg) | ![My notes on the make page now, with one note, Why do cats purr?, and a photo of a letter clipped on, each with an X. Under them one line saying Add a note, with a paperclip before it and a microphone after it, and a gold Make my next reel button.](log/v84-my-notes-box.jpg) |

| On a phone, as the page loads | Speaking a note |
| --- | --- |
| ![The make page on a phone. The player, and under it, all on the first screen, My notes: one line saying Add a note with a paperclip and a microphone, and the Make my next reel button.](log/v84-my-notes-phone.jpg) | ![My notes beside the blue sky reel. The line is framed in red and holds the words heard so far; the microphone is white on a red square, and Make my next reel is gold.](log/v84-my-notes-speaking.jpg) |

### Version 85

- **Make my reel.** On the make page the gold button said Make my next reel, which made a
  first-time visitor wonder what reel they had missed. There it now says Make my reel;
  beside a reel, where there is one before it, it still says Make my next reel.
- **Peter says what is there.** In the reel about making one he said "press Speak", and the
  word has gone from the box. He now says "press the microphone", and "press the paperclip,
  and add a photo of a letter", which a fourth note in his picture of My notes shows; and
  "press Make my reel", in that reel and in the home page's.

The four lines were re-recorded here with Pocket TTS, and the pictures of the two scenes
whose lines changed length were timed to them again. Nobody has listened to them yet, and
they were not checked by speech-to-text this time.

### Version 86

- **The make page's microphone in Brave and Firefox.** Beside a reel, the page is told
  whether the service can write down what is said, which is how those two browsers hear a
  note. The make page was never told, so there My notes had no microphone at all in Brave,
  a browser people use. Found by reading the live page after Version 84 went out; it
  had been so since the make page was given My notes (Version 81).

### Version 87

- **The bar's Make button lines up.** Its gold face sat 4 pixels above Menu, Claude and Aa,
  so its word was higher than theirs on every page, at every size: it kept a gap below for
  its lip. The lip now hangs into the bar, which has room for it, and the four words share
  one line.

| Before (top) and after (bottom), on a phone |
| --- |
| ![The bar on a phone, twice. Above, the gold Make button rides higher than Menu, the Claude plug and Aa. Below, all four sit on one line.](log/v87-make-lines-up.jpg) |

### Version 88

- **Play no longer dims the title's second line.** The big Play button wears a dark halo
  so it stands out on a busy picture. On a reel that opens on its title, Play sits below the
  title's words, and on a small player (a phone, or the make page's player on a laptop) the
  halo lay over the second line ("Watch it. Don't read it.", "One box. One button.") and
  greyed it out. A title's sky is plain, so there Play now goes without the halo; on any
  other first picture it keeps it.

| Before (left) and after (right): the home page and the make page, on a phone and on a 1366 x 650 laptop |
| --- |
| ![Four pairs of player pictures. On the left of each pair, a dark box round the gold Play button covers the grey line of words under the title. On the right, the box is gone and the line is bright.](log/v88-play-halo.jpg) |

### Version 89

- **A reel over the page is wide enough on a short laptop.** The theatre (an example reel
  opened over the home page) takes the width that would fit all of it on the screen. On a
  short, wide screen that width is narrow: about 400 pixels on a 1366 x 650 laptop, a phone's
  panel in the middle of a laptop. Narrow, its title and its buttons wrap, so it grew taller
  than it saved, and scrolled all the same. It is now never narrower than 44rem where that
  still leaves the picture on the screen: on 1366 x 650 the picture is twice as tall and the
  theatre 114 pixels shorter, and on 1366 x 768 it all but fits. Phones, and a phone turned on
  its side, keep their sizes or grow a little; big screens are as they were.

| Before (left) and after (right): the gas meter reel over the home page at 1366 x 650 (top) and 1366 x 768 (bottom) |
| --- |
| ![Four pictures of the home page with a reel open over it. On the left, a narrow panel with its title on three lines and a small picture. On the right, a wider panel with its title on one line and a picture twice as tall.](log/v89-theatre-wide.jpg) |

### Version 90

- **The player keeps its buttons on one row on a short laptop.** A reel's own page and the
  make page make the player as big as leaves all of it on the screen, but never under 30rem.
  At 30rem its four buttons do not fit on one row: on a 1366 x 650 laptop Sound on went down
  a row, and the player ran 34 pixels off the bottom of the screen. The least is now 32rem,
  the narrowest that keeps them on one row, and the whole player fits (its foot at 642 of
  650). Taller screens and phones are as they were.

| Before (left) and after (right): a reel's own page at 1366 x 650 |
| --- |
| ![A reel's page on a laptop, twice. On the left, the player's Sound on button sits alone on a second row, cut off by the bottom of the screen. On the right, Back, Play, Next and Sound on share one row and the whole player is on the screen.](log/v90-player-one-row.jpg) |

### Version 91

- **The phone page's heading on two lines on a laptop.** Add to your phone gave its words
  and its picture of a phone half the row each. The phone is drawn no wider than 14.25rem, so
  its half was mostly empty, while the big heading, too wide for its half, broke as "Keep
  Pixel / Reel a / press away." at 1366, 1100 and 1920 wide. The words now take three
  fifths of the row: the heading reads "Keep Pixel Reel / a press away.", the phone is as
  big as before, and on a 1366 x 650 laptop the Add Pixel Reel to your phone button comes up
  onto the first screen. Phones and tablets, with one column, are as they were.

| Before (left) and after (right): Add to your phone at 1366 x 650 |
| --- |
| ![The top of the phone page on a laptop, twice. On the left, the heading breaks over three lines, Keep Pixel, Reel a, press away, and the gold button is below the screen. On the right, it reads Keep Pixel Reel, a press away, on two lines, and the gold button is on the screen.](log/v91-phone-heading.jpg) |

### Version 92

- **Play no longer hides the title's second line on small phones.** On a reel that opens on
  its title, Play was centred at 72% of the picture's height and kept its size, while the
  picture shrinks with the screen. On a 320 wide phone it covered "Watch it. Don't read it."
  and "One box. One button." completely, and on a 360 wide phone (the commonest Android
  width) by half. Play's top now sits at 60%, just under that line, which is where it was on
  a laptop anyway; on a player narrower than 19rem it is smaller (44 pixels high, still a
  whole finger) and stands 12 pixels above the bottom of the picture, so with the biggest
  letters it stays inside the picture instead of running off it.

| Before (top) and after (bottom): the home page and the make page, on phones 320 and 360 wide |
| --- |
| ![Eight small player pictures. In the top row the gold Play button covers the line of words under the title. In the bottom row a smaller Play sits under that line, which can be read.](log/v92-play-small-phones.jpg) |

### Version 93

- **What a reel offers at its end no longer cuts through the player.** On the make page
  the end of the reel puts four reels to try and Watch it again over the last picture. On a
  phone and on a 1366 x 650 laptop that is taller than the picture, so it ran down over the
  words and the buttons under it: its edge cut through "Not sure? Try one of these.", the
  buttons peeped out from under it, and the button that fills the screen sat on top of it,
  over "How does a plane stay up?". Now, when it is taller than the picture, the words and
  buttons it lies over are hidden (they keep their room, so nothing below moves), it stands
  over the full screen button (but not on a full screen, where that button is the way
  back), and it is no longer faintly see-through. Where it fits in the
  picture (a tablet), it is as it was.

| Before and after: the end of the make page's reel on a phone (left pair) and on a 1366 x 650 laptop (right pair) |
| --- |
| ![Four pictures. In each pair the first shows the panel of reels to try with the full screen button over one of them and, on the laptop, a line of words cut through by its bottom edge; the second shows the same panel clean, with nothing over it and nothing cut.](log/v93-end-over.jpg) |

### Version 94

- **The home page prints without a gap at the top.** On paper the top of the home page
  kept its screen sizes: room for a whole screen's height, 14rem under it for the night sky,
  and a column for the reel, though paper shows none of them. So a printed home page opened
  with the heading, a blank space, the two buttons, and another blank space nearly half a
  sheet tall before "What is it?". On a sheet turned sideways the heading also sat in a
  narrow column, out of line with everything under it. Now, on paper, it is one column the
  width of the sections under it, with no room kept for what is not printed. The screen is
  as it was.

| Before and after: the printed home page on an A4 sheet upright (left pair) and sideways (right pair) |
| --- |
| ![Four pictures of the printed top of the home page. The first and third have a wide blank space above and below the two buttons, and the third starts further left than the section below it; the second and fourth go straight from the heading to the buttons to What is it?, all lined up.](log/v94-print-hero.jpg) |

### Version 95

- **The make page says on paper where to make a reel.** Printed, the make page was one
  dark box: My notes, with its empty "Add a note" line, and nothing else, since the reel
  about making one is left off paper. Now paper leaves out My notes too (there is nothing to
  type into on a sheet) and has instead "Make a pixel reel", the page's address, and its own
  QR code, as a reel's page has. Where the address is too long for a code, the address still
  prints. The screen is as it was.

| Before and after: the make page printed on an A4 sheet |
| --- |
| ![Two pictures of a printed page. The first is a dark box saying My notes over an empty line. The second says Make a pixel reel, Go to the page's address, and Or point a phone's camera at this square, beside a QR code.](log/v95-make-on-paper.jpg) |

### Version 96

- **On a big screen, the two buttons at the top of the home page share a row again.** They
  sat side by side on a 1440 to 1600 pixel wide screen, but one under the other on a 1920 x
  1080 screen and wider, where the top of the page reaches its widest: there they were a third
  of a pixel too wide for one row. Each now has a little less room either side of its words
  (1.2rem, not 1.3rem), which leaves them about six pixels to spare. Where they did not fit
  before (1366 wide and less), they still go one under the other.

| Before and after: the top of the home page on a 1920 x 1080 screen |
| --- |
| ![Two pictures of the top of the home page. In the first, Make a pixel reel now and Add Pixel Reel to Claude are one under the other; in the second they share a row, and the words end level with the reel beside them.](log/v96-hero-buttons.jpg) |

### Version 97

- **Your reels: a reel's name has the room it needs.** Each name was given room for twenty
  letters before its date and buttons, so on a tablet whether a row kept them beside the name
  came down to a few pixels: "Mum's pension, Kept until 7 December, Rename, Remove" dropped
  its buttons to a line of their own while the shorter "3 January ... Delete" beside it did
  not. And a long name was squeezed into a narrow column five lines tall, with the space
  beside it empty. Now a name takes the room its words need: a short one keeps its date and
  buttons beside it, and a long one runs across the whole row with them under it. On a phone,
  where they never fitted beside a name, it is as it was.

| Before and after: Your reels with four reels in it on a tablet (820 wide) |
| --- |
| ![Two pictures of a list of four reels. In the first, the second row's buttons sit on a line of their own and the third row's long name is five lines tall in a narrow column; in the second, the first two rows each fit on one line and the long names run across the row with their date and buttons under them.](log/v97-your-reels.jpg) |

### Version 98

- **The narrators' cards keep Hear Charles on one line.** Where the service offers other
  narrators, the home page has a card for each, with Hear and Choose buttons. Each button was
  given room for eleven letters, and "Hear Charles" needs more. On a tablet the two sat side by
  side in every card with Hear Charles broken over two lines, its card's buttons taller than its
  neighbour's. Now each button is given room for the longest name, so where two that wide do not
  fit side by side, every card has them one under the other, as on a laptop. On a phone 360 wide,
  where even one button cannot hold Hear Charles on a line, the cards in a row share their rows
  (a subgrid), so Hear Paul beside it is as tall and the buttons still line up.

| Before and after: the narrators' cards on a phone 360 wide (left pair) and a tablet 820 wide (right pair) |
| --- |
| ![Four pictures of six narrator cards. In the first, Hear Charles is two lines and Hear Paul beside it one, shorter; in the second both are the same height. In the third, the tablet's cards have their buttons side by side and Hear Charles broken over two lines; in the fourth, every card has its buttons one under the other, each on one line.](log/v98-narrators.jpg) |

### Version 99

- **A short page keeps its foot at the bottom of the window.** Your reels with none in it
  yet is shorter than a 1920 x 1080 screen, so the dark foot, with Reelie asleep in the hills,
  stopped a hundred pixels short and a band of paper showed under it. Now, on a screen, the
  page is at least as tall as the window and its main part takes up the slack, so the foot
  reaches the bottom. Every other page, at 390, 1366 and 1920 wide, is pixel for pixel as it was
  (the same thing would have shown on the missing page and the offline page on a screen 1440
  tall). Paper is left alone.

| Before and after: Your reels, with none yet, on a 1920 x 1080 screen |
| --- |
| ![Two pictures of the Your reels page. In the first the dark foot ends above the bottom of the window, with a band of cream paper under it; in the second the foot reaches the bottom.](log/v99-foot-at-bottom.jpg) |

### Version 100

- **The player's four buttons go two and two where they cannot share one row.** On a tablet
  on its side and a small laptop (about 1000 to 1300 wide) the player at the top of the home
  page is narrow, so Back, Play and Next took one row and Sound on was left alone, stretched
  across the next. Now the player notices when its buttons do not fit on one row and puts them
  two and two, as the player in a chat already does; with room again they go back on one row.
  Where even two to a row is too tight (the biggest letters in a narrow player) they wrap as
  before. Checked with the site-fit script at 390, 1024 and 1180 wide, all 27 settings.

| Before and after: the home page's player at 1180 x 820, then at 1024 x 768 |
| --- |
| ![Four pictures of the home page's player. In the first and third, Back, Play and Next share a row and Sound on is alone across the row under them; in the second and fourth, the four buttons are two and two.](log/v100-keys-two-and-two.jpg) |

### Version 101

- **At a reel's end, only what the end panel covers is hidden.** Version 93 hid the title, the
  words and the buttons under a reel when what the page offers at its end (Send it to someone,
  Watch it again) was taller than the picture, so its edge would not cut through them. But it
  hid all three even when the panel reached only the first: on a phone with the biggest
  letters, a made reel's end left a block of empty blue 430 pixels tall under the panel. Now
  each of them is hidden only if the panel reaches it, and the rest (the last scene's words,
  Back, Again, Next, Sound) stay. The make page's end, which is taller, hides all of them on a
  phone as before, and on a 1366 x 650 laptop now keeps the buttons it does not reach. Checked
  with the site-fit and site-press scripts at 390 and 1366 wide, all 27 settings.

| Before and after: the end of a made reel on a phone (390 wide), OpenDyslexic at its biggest |
| --- |
| ![Two pictures of a reel's page on a phone at the end of the reel. In the first, the end panel with Send it to someone and Watch it again sits at the top and the rest of the player under it is an empty blue block; in the second, the same panel, with the last scene's title, its words and the four buttons under it.](log/v101-end-hides-only-what-it-covers.jpg) |

### Version 102

- **A reel over the page fits a laptop's screen, foot and all.** On a window under 60rem tall
  (1280 x 720, 1366 x 768, 1536 x 864) the theatre ran taller than the screen and scrolled
  inside itself: its foot ("Want one of your own?") was under the fold, and at 1280 x 720 a
  part whose name took two lines ("2 of 10: How Pixel Reel works") pushed it right off. On
  those windows the theatre is now tighter: a little less room round it, a picture a little
  smaller (never so narrow that its four buttons cannot share a row), the reel's name on one
  line (ending in "..." where it is too long, as one part's is at 1280 x 720), room for two
  lines of words under the picture so a longer scene does not grow it mid-reel, and a smaller
  button in its foot. All ten parts of "Watch this whole page" fit with nothing to scroll
  at 1280 x 720, 1366 x 768, 1024 x 768, 1440 x 800, 1536 x 864 and 1600 x 960, and the site-fit
  script finds all well at 1280 x 720, 1366 x 768 and 1536 x 864 at all 27 settings. Taller
  screens keep Version 89's theatre, and phones are as they were. On 1366 x 650 it still
  scrolls a little (98 pixels, from 182): narrower there, its buttons go two and two and it
  comes out taller.

| Before (left) and after (right): the second part of "Watch this whole page" at 1280 x 720 (top) and 1366 x 768 (bottom) |
| --- |
| ![Four pictures of the home page with a reel open over it. On the left, the panel runs off the bottom of the screen with a scrollbar inside it, its title on two lines and no foot in sight. On the right, the whole panel is on the screen: its title on one line, a slightly smaller picture, and under the buttons "Want one of your own?" beside the gold Add Pixel Reel to Claude button.](log/v102-theatre-short.jpg) |

### Version 103

- **In Windows high contrast, buttons still look like buttons.** High contrast (forced colours)
  takes away box-shadows, and the site draws its pixel edges with them: so the player's Back,
  Play, Next and Sound on, every gold and paper button, the bar's Claude and Aa, the Menu's
  items and the Make it comfy choices all became bare words, and which Make it comfy choice
  was chosen could not be seen at all. There, they now get a real border in the screen's own
  button colour, and what is chosen (a Make it comfy option, a narrator, a way to try) and how
  far a reel has played are shown in its highlight colours. Without high contrast nothing changes.

| Before (left) and after (right) in high contrast: the top of the home page, and Make it comfy open over it |
| --- |
| ![Four pictures of the home page in Windows high contrast. On the left, the buttons are plain words with nothing round them, and in Make it comfy nothing shows which choice is made. On the right, every button has a white border, and the chosen Lexend, Normal, Normal and Cream are filled in the highlight colour.](log/v103-high-contrast.jpg) |

### Version 104

- **In high contrast, My notes' line shows where it is, where the keyboard is, and that it
  listens.** Version 103 gave the buttons an edge in Windows high contrast, but My notes' line
  to write in draws its frame, its focus and its red "listening" frame with box-shadows too, and
  sets the line's own outline aside: in high contrast it had no edge, pressing Tab into it showed
  nothing at all, and nothing said it was listening. There, the line now has an edge, turns the
  highlight colour (with an outline) while it has the keyboard or is listening, and the
  microphone is filled in the highlight colour while it listens. The theatre over the page gets
  an edge there too, and still fits a 1280 x 720 screen.

| In high contrast, before (first three) and after (last three): My notes' line at rest, with the keyboard in it, and listening |
| --- |
| ![Six pictures of My notes in Windows high contrast. In the first three, Add a note sits on black with nothing round it, the same with the keyboard in it, and only a red microphone when listening. In the last three, the line has a white edge; with the keyboard in it the edge is the highlight colour, and listening, the microphone is filled in it too.](log/v104-notes-high-contrast.jpg) |

### Version 105

- **In high contrast, the framed panels keep their frames.** The site's framed panels (the
  steps, the cards of who it is for, the questions people ask, the boxes, the specimens, the
  ways to add it to a phone) draw their ink frame with box-shadows, which Windows high contrast
  takes away: so each question ran into the next, its answer had nothing round it, the + and -
  had no box, and the cards were loose words on black. There, the panels now have a border in
  the screen's text colour, and a question's + and - a box in its button colour. Without high
  contrast nothing changes.

| In high contrast, before (left) and after (right): the questions people ask, and who it is for |
| --- |
| ![Four pictures of the home page in Windows high contrast. On the left, the questions are lines of yellow words with a loose + after each, and the cards of who it is for are pictures and words on black. On the right, each question and its answer are in a white frame with the + or - in a box, and each card has a white frame.](log/v105-panels-high-contrast.jpg) |

### Version 106

- **On a very short screen, the reel over the page keeps its buttons on one row.** Version
  102's tighter theatre is never narrower than a width meant to keep its four buttons on one
  row, but at that width (32rem) they went two and two after all, so on a window under about
  700 tall (1366 x 650, 1024 x 600) the theatre came out taller than it needed to. It is now
  never narrower than 34rem: there the buttons share a row, and what is left to scroll inside it
  falls from 98 to 50 pixels at 1366 x 650 and from 146 to 100 at 1024 x 600. A 1280 x 720 and a
  1366 x 768 screen still show all of it, foot and all, and the site-fit script finds all well at
  1280 x 720 and 1366 x 650 at all 27 settings.

| Before (left) and after (right): "Watch this whole page" over the home page at 1366 x 650 |
| --- |
| ![Two pictures of the home page with a reel open over it on a short screen. On the left, its four buttons are two and two and the panel runs off the bottom. On the right, the picture is a little wider, the four buttons share one row, and the top of the gold button in its foot shows at the bottom.](log/v106-theatre-floor.jpg) |

### Version 107

- **A watch page no longer jumps when its reel has loaded.** On a phone, the player's caption
  box held only the words before it starts until its script had read the reel, and the time
  beside the title was empty, so the title fitted on one line; then the reel's longer captions
  and its length arrived, the title wrapped, and the buttons and everything under them dropped
  about 30 pixels, just as a visitor went to press Play. The "On one page" part, hidden until
  then, appeared under it too, pushing down the rest. Each of these counted as a large layout
  shift (0.44 to 0.51 on the six example pages, where 0.1 is the most a page should have). Now
  the page comes with every scene's caption already in the box (one showing, as the script
  puts them), the time keeps room for the reel's length, and a watch page's "On one page" part
  is there from the start with each scene's title and words, its pictures drawn once the reel
  is ready. All seven watch pages now load with no layout shift at all on a slow phone; a made
  reel's page, which knows nothing of its reel until it asks, keeps that part hidden until then.

| A watch page at 390 x 844, while its reel loads and once it has: before (left pair) and after (right pair) |
| --- |
| ![Four pictures of the gas meter reel's page on a phone. In the left pair, while the reel loads, its title is on one line and the part under it says Made with Pixel Reel; once loaded, the title is on two lines, the buttons and everything under them are lower, and the part under it now says On one page. In the right pair, the page is the same while the reel loads and once it has.](log/v107-watch-still.jpg) |

### Version 108

- **"Read this page to me" is there from the start, so nothing under it moves.** It needs the
  browser's voice, so it was hidden until the site's scripts had run and found one, which nearly
  every browser has; then it appeared and pushed everything under it down 80 pixels, a second or
  two after the page showed, just as a visitor began to read. It did this on Add to Claude, the
  app page, the press kit, privacy, terms and credits, and the same choice in Make it comfy. Now
  the small script that runs before the page is drawn (boot.js) says whether there is a voice,
  and the stylesheet hides what needs one only where there is not, or where the scripts do not
  run at all. On a slow phone those six pages now load with no layout shift at all (they scored
  0.02 to 0.06).

| Add to Claude at 390 x 844, while its scripts load and once they have: before (left pair) and after (right pair) |
| --- |
| ![Four pictures of the Add to Claude page on a phone. In the left pair, while the scripts load there is no Read this page to me button and step 1 sits higher; once they have, the button appears and step 1 is lower. In the right pair, the button is there from the start and nothing moves.](log/v108-read-aloud-early.jpg) |

### Version 109

- **Where the service does not make reels itself, the make page's way to Claude is there from
  the start.** The page already says whether the service makes reels (`data-here`), but its
  "Add Pixel Reel to Claude" button was hidden until the scripts had run and read that, so it
  appeared late and pushed the foot of the page down 88 pixels (a layout shift of 0.04 on a
  slow phone). Now the stylesheet shows it from the start where the page says reels are not
  made here, and hides it where they are, as on pixelreel.pro, where nothing changes. It is a
  plain link, so it works without the scripts too.

| The make page at 390 x 844 where the service does not make reels, while its scripts load and once they have: before (left pair) and after (right pair) |
| --- |
| ![Four pictures of the make page on a phone. In the left pair, while the scripts load there is no button under the player and the foot of the page sits high; once they have, an Add Pixel Reel to Claude button appears and the foot is lower. In the right pair, the button is there from the start and nothing moves.](log/v109-make-elsewhere.jpg) |

### Version 110

- **A made reel's player says the reel's name from the start.** A made reel's own page
  (`/r/<id>`) knows the reel's name, but its player said "A pixel reel" until the scripts had
  run and put the name in. A longer name then wrapped onto two lines, and the caption, the
  buttons and everything under them dropped about 30 pixels. The player now has the name in it
  from the start (`{{player:named}}`); the theatre's empty player still says "A pixel reel"
  until it plays something. What still moves on that page, on a slow phone, is the buttons
  under the player and the "On one page" part, which appear once the reel is ready to play.

| A made reel's page at 390 x 844, while its scripts load and once they have: before (left pair) and after (right pair) |
| --- |
| ![Four pictures of a made reel's page on a phone. In the left pair, while the scripts load the player is titled A pixel reel on one line; once they have, it says How to read your gas meter on two lines and the buttons are lower. In the right pair, the player says How to read your gas meter from the start, and the player does not move; the buttons under it still appear once the reel is ready.](log/v110-made-reel-title.jpg) |

### Version 111

- **On a phone, the button that fills the screen no longer covers the picture.** It sat in the
  picture's bottom corner, on the idea that pictures are plain there. On a phone the picture is
  so small that this 44-pixel button covered a quarter to a third of its height, and a table
  reaches that corner: on a bill's table at 320 wide it hid the last amounts, the total due
  among them. On a player under 31rem wide it now sits under the picture, at the end of the bar
  that shows where you are, which is made as tall as the button there (and so is easier to
  press). When what a reel offers at its end is taller than the picture and lies over the bar,
  the button goes with the words under it. On a full screen, and on a bigger player, it is
  where it was.

| A bill's table at 320 x 568: before (left) and after (right) |
| --- |
| ![Two pictures of a reel on a phone showing a table of a bill. On the left, the full screen button sits over the table's bottom right corner, hiding the VAT amount and the total, 115 pounds 8. On the right, the whole table shows, and the button is under the picture, at the end of a taller bar.](log/v111-full-screen-button.jpg) |

### Version 112

- **A made reel's page keeps no room for words it will not need.** While a made reel's page
  waits to hear from the service how its reel is doing, its player is switched off and its
  caption keeps room for two lines, for the words shown while a reel is still being made. For a
  reel that is already made, that wait is half a second, and on a wide screen its one line of
  words then left an empty line under it, so its buttons dropped 32 pixels and came back up. The
  page now says, from the server, whether its reel is made (`data-state`), and a made one keeps
  no extra room; one still being written or recorded keeps it as before.

| A made reel's page at 1280 x 800, while it waits to hear about its reel and once it has: before (left pair) and after (right pair) |
| --- |
| ![Four pictures of a made reel's player on a wide screen. In the left pair, while it waits there is an empty line under its one line of words and its switched-off buttons sit lower; once it has heard, the buttons are higher. In the right pair, the buttons are in the same place while it waits and once it has heard.](log/v112-made-reel-waits.jpg) |

### Version 113

- **The keyboard's ring shows in every player.** The ring round whatever the keyboard is on is
  dark blue on paper and white on the night bands. The player is navy wherever it sits, and the
  home page's second player (the pension letter, beside the letter itself) sits on paper, so
  pressing Tab through it gave its Play, its buttons and its bar a dark blue ring on navy, hard
  to see at all. The player now always has the white ring, as it already did on a night band.

| The home page's pension letter player at 1280 x 800 with the keyboard on Back: before (left) and after (right) |
| --- |
| ![Two pictures of a player's caption and buttons. On the left, the Back button has a thin dark blue ring that hardly shows against the navy. On the right, it has a clear white ring.](log/v113-player-focus.jpg) |

### Version 114

- **"Skip to the main part" stays out of sight until it is wanted.** It waits above the top
  of the page for a keyboard, 6rem up. With the biggest OpenDyslexic letters and the most
  room between them, it wraps onto three lines on a small phone and is taller than that, so
  its last line ("part") hung over the header on every page, covering the logo and Menu; at
  other widths a thin gold strip showed along the top. It now waits by its own height (and a
  little more), however many lines it takes, and still comes down whole when Tab reaches it.

| The home page at 320 x 568 with OpenDyslexic, Biggest and Very roomy: before (left) and after (right) |
| --- |
| ![Two pictures of the top of the home page on a small phone. On the left, a gold box with the word "part" covers the logo and the Menu button. On the right, the header is clear: the logo, Menu and Make.](log/v114-skip-link.jpg) |

### Version 115

- **The player's frame is whole at the start of a reel.** The bar under the picture has a
  white mark where the reel has got to, centred on the gold that fills it. Before Play, and
  again at the very end, half of that mark lay outside the bar: on the left it covered the
  player's cream frame, a white notch on every player on every page. The bar now keeps its
  mark inside it, so the frame's line runs unbroken and the mark still shows where the reel
  starts.

| The home page's player on a 390 wide phone before Play, its bar's left end: before (left) and after (right) |
| --- |
| ![Two close-ups of the left end of a player's bar. On the left, a white block covers the cream frame beside the bar. On the right, the frame runs unbroken and a thin white mark sits just inside the bar.](log/v115-seek-edge.jpg) |

### Version 116

- **The make page shows what to put in, and has something to press, before anything is
  watched.** A first-timer met a reel to watch and a box called My notes that said only "Add a
  note": what could go in, and the four things to try, came only at the end of the 48-second
  reel beside it. On a laptop the box was a tall empty panel; at 1366 x 650 with the biggest
  letters its line was under the fold, so nothing on the first screen could be pressed but
  Play. Now, while My notes is empty on the make page, it has "Try one" just above its line:
  the same four questions as the reel's end (two of them under the player on a phone, the two
  Peter names). One press puts one in as a note, and Make my reel turns gold, still the one
  button that makes a reel; nothing is made until it is pressed. They go once there is a note,
  a photo or a PDF, and the box is then as it is beside every reel. Beside a reel there are
  none: notes there are about that reel.

| The make page as a first-timer finds it, on a 390 x 844 phone and at 1280 x 800: before (top) and after (bottom) |
| --- |
| ![Four pictures of the make page. In the top two, beside or under the reel How to make a pixel reel, My notes has only its title, a line saying Add a note and a dark Make my reel button; on the laptop the panel is a tall empty space. In the bottom two, above the line it says Try one, with questions each in a box with a gold plus: Why do cats knead blankets? and How does a plane stay up? on the phone, and those and Why is yawning catching? and How do bees make honey? on the laptop.](log/v116-make-try-one.jpg) |

### Version 117

- **How it works says how it works here.** Where the service makes reels itself, as
  pixelreel.pro does, How it works still said step 1 was "Add it to Claude" and that a reel
  "plays right there in the chat", and Good to know said to "ask Claude to delete it": a
  first-timer who has never heard of Claude read that they could not use it, a few sections
  after being told to make one right here. There, the steps are now Ask for a reel (with
  Make one now), Wait a minute and Press play ("It plays right here"), with "Use Claude? Add
  Pixel Reel to it, and ask for a reel in any chat too" under them; and a reel is deleted
  sooner "under Your reels". Their reels say the same (`site-how-here` and `site-good-here`,
  recorded by Peter), and play in place of `site-how` and `site-good` from their buttons and in
  Watch this whole page. Where the service does not make reels, the page is as it was.

| How it works on a 390 x 844 phone where reels are made here: before (left pair) and after (right pair) |
| --- |
| ![Four pictures of How it works on a phone. In the left pair, step 1 is Add it to Claude, with a picture of You, Claude and Pixel Reel, step 2 Ask for a reel with a chat with Claude, and step 3 Press play, It plays right there in the chat. In the right pair, step 1 is Ask for a reel, Type a question, or paste a link or a whole letter, with pictures of a question, a link and a photo and Make one now; step 2 Wait a minute, Claude writes the scenes, Peter reads them out; step 3 Press play, It plays right here.](log/v117-how-here.jpg) |

### Version 118

- **Coming back, the home page shows the way to your reels.** Someone who had made a reel met
  the same home page as a stranger ("By invitation, for now. Hello."), and on a phone Your
  reels was sixth in the Menu. Now, where this device has reels of its own still kept, the
  chip at the top says "Welcome back. Your reels >", a link to them. The small script that
  runs before the page is drawn (boot.js) says so, and the stylesheet shows one greeting or
  the other, so nothing changes once the page is up. Nothing is sent anywhere: the list is
  the browser's own, as before.
- **Your reels has the way to another.** With reels listed, it had nothing to press but
  their names, Rename and Delete. A gold Make another reel is now under them, as a reel's own
  page has.

| As someone coming back on a 390 x 844 phone, the home page and Your reels: before (left pair) and after (right pair) |
| --- |
| ![Four pictures. In the left pair, the home page's chip says By invitation, for now. Hello., and Your reels lists How to read your gas meter with Rename and Delete and nothing under it. In the right pair, the chip says Welcome back. Your reels, underlined as a link, and under the list on Your reels is a gold Make another reel button.](log/v118-welcome-back.jpg) |

### Version 119

- **On a phone, the make page puts the box first.** The make page's reel stood above My
  notes, so on a 390 x 844 phone Make my reel showed only its top edge at the foot of the
  first screen, and on a 320 x 700 phone nothing of My notes but its name was on it: the one
  thing there to press was the reel's Play. My notes now comes before the reel in the page,
  so on a phone the things to try, the box and Make my reel are all on the first screen
  (Make my reel at 410 to 466 pixels down on the 390 phone, 471 to 527 on the 320), with the
  reel about making one under them; a screen reader and the keyboard meet the box first too.
  Where there is room, the reel still stands on the left and My notes on the right, drawn
  over the reel's frame as beside any reel, so the pair looks exactly as it did.

| The make page on a 390 x 844 phone (left pair) and a 320 x 700 one (right pair): before, then after |
| --- |
| ![Four pictures of the make page on phones. In each before, the reel How to make a pixel reel fills the top of the screen, and My notes starts under it: on the 390 phone its box is at the very bottom and Make my reel is cut off, on the 320 phone only the words My notes and Try one show. In each after, My notes is at the top with Try one, two questions to try, the Add a note line and Make my reel, and the reel starts under it.](log/v119-make-box-first.jpg) |

### Version 120

- **While a reel is written, its page says what was asked, and asks nothing more.** Waiting
  for a first reel, its page called it "Your reel" until Claude had named it, so nothing on
  it said what was being made; and My notes beside it already offered Make my next reel,
  greyed, before there was a first. Now the device that asked sees what it asked for in the
  reel's name ("How does a plane stay up?", on one line and cut at a word after 60 letters)
  until Claude gives it its own; and Make my next reel is out of sight beside a reel the page
  was drawn for while it was still being made, until it is ready to play. Beside a reel that
  was made already it is there from the first moment, as before, since the stylesheet goes
  by how far the reel had got when the page was drawn. The player's name now breaks
  anywhere it must, so a link it is named by never widens the player.

| Waiting for a first reel on a 390 x 844 phone, a second after Make my reel and once Claude has named it: before (left pair) and after (right pair) |
| --- |
| ![Four pictures of a reel's page while Reelie waits under a sign saying Writing. In the left pair the reel is called Your reel and then How to read your gas meter, and My notes under it has a greyed Make my next reel button. In the right pair it is called How does a plane stay up?, what was asked for, and then the title Claude gave it, and My notes has only its line, Add a note.](log/v120-wait-asked.jpg) |

### Version 121

- **While a reel is made, the bar under its picture fills, and does not grow once it is
  ready.** Waiting for a reel, the strip under the picture (where its scenes go once it
  plays) sat empty, while a thin bar drawn in the picture under Reelie's sign showed how far
  the making had got. Now that strip is the one bar: it fills in gold as Claude writes and
  Peter records, and the player takes it back, empty and marked with the scenes, once the reel
  plays. The picture has Reelie and the sign alone, a little lower to sit in the middle. And
  on a phone's player the strip was 18 pixels tall while waiting and grew to the height of the
  button to fill the screen once the reel was ready, so the reel's name, words and buttons
  dropped 18 pixels just as it could be played: it is that height from the start now, and the
  button only joins it at its end. (The buttons under the words can still move once it is
  ready, when the reel's longest caption needs more than the two lines kept for words while
  it waits: those are not known until it is written.)

| Waiting for a reel on a 390 x 844 phone, then ready: before (left pair) and after (right pair) |
| --- |
| ![Four pictures of a reel's page on a phone. In the left pair, while Claude writes, a thin gold bar fills under the sign in the picture and the strip under the picture is empty; once ready, the strip has grown taller and the reel's name has moved down. In the right pair, the strip under the picture is a tall gold bar filling as Claude writes, and once ready it is the same height, empty and marked with the scenes, with the name where it was; the buttons under the words sit lower, as this reel has a caption of three lines.](log/v121-wait-strip.jpg) |

### Version 122

- **Next at the end of a reel leaves its end where it is.** Next on a reel's last scene
  started that scene again from its first moment, paused where the reel had ended, so
  pressing it at the end took away the end and what it offers (The end. Send it to someone.
  Watch it again.) and left the last scene's first, nearly empty picture at 0:35 of 0:44.
  Now Next on the last scene goes to the end, as if it had been watched through, with
  nothing more said; at the end it does nothing; and where the page plays reels one after
  another (Watch this whole page) it still goes on to the next reel. The key, the arrow key
  and a phone's own next button all go the same way. (The one-page player in a chat is
  unchanged.)

| A reel's page at 1280 x 800 after pressing Next at the end: before (left) and after (right) |
| --- |
| ![Two pictures of a reel's page. On the left, the volcano reel's last scene, Remember, paused at 0:35 of 0:44 with Play, and its end gone. On the right, the end stays over the last picture: The end., Send it to someone and Watch it again, at 0:44 of 0:44, with Again.](log/v122-next-at-the-end.jpg) |

### Version 123

- **Send it to someone says Link copied itself.** On a computer, Send it to someone copies
  the reel's link, and the words saying so went under the reel, beside the Send at its foot.
  Pressed on the reel's end, over its last picture, nothing near it changed: at 1280 x 800
  the words were 450 pixels below it, cut by the foot of the screen. Now the button pressed
  says Link copied for four seconds, as the one over the home page's reels already did, and
  keeps its width while it does, so nothing beside it moves; the words under the reel stay,
  for whoever cannot see the button change. Every Send on the site does the same (a reel's
  page, the examples' pages, the end of the home page, the pages for adding Pixel Reel to a
  phone or to Claude).

| The end of a reel at 1280 x 800, just after pressing its Send it to someone: before (left) and after (right) |
| --- |
| ![Two pictures of a reel's page at its end. On the left, the end over the last picture still says Send it to someone after it was pressed, and Link copied. Paste it into a message. is at the foot of the screen, half cut off. On the right, the same button says Link copied, as wide as before, with Watch it again under it.](log/v123-link-copied-on-the-button.jpg) |

### Version 124

- **Your reels shows each reel's picture.** Your reels was a list of names, each a line of
  words with its date and buttons, and half a page of empty paper under it on a laptop. Now
  each reel is a poster, as the examples on the home page and the reels kept on a device are:
  its own picture (its first after the title, playing through when pointed at), its name,
  "Yours" or "Sent to you", and the day it is kept until; Rename and Delete sit under it, and
  renaming leaves the poster where it is, with a box as wide as it for the whole name. A reel
  with nothing to draw yet has Reelie in its place, with the sign its page has: WRITING (or
  WRITTEN, RECORDING) while it is made, THIS REEL HAS GONE, or NO REEL THIS TIME. They go three
  across on a laptop and one across on a phone, where what can be done under each needs the
  room; the posters in a row are as tall as each other, and a box to rename one grows only
  the row under them. Each reel's picture comes from what its page asks the service for
  (`play.json`), asked once a visit, which also names a reel left before Claude named it.

| Your reels at 1280 x 800 with one reel: before (left) and after (right) |
| --- |
| ![Two pictures of Your reels with one reel. On the left, a white bar with How a volcano works, Kept until 5 January, Rename and Delete, over half a page of empty paper. On the right, a poster of the volcano, glowing with magma, named How a volcano works, Yours, Kept until 5 January, with Rename and Delete under it.](log/v124-your-reels-as-posters.jpg) |

| Five reels, at 1280 x 800 and on a phone |
| --- |
| ![Your reels with five posters: Why the sky is blue, with Reelie and the sign WRITING; How a volcano works; How to make a cup of tea, a steaming kettle; Reading your gas meter, Sent to you; and Why is the sky blue?, with Reelie and the sign THIS REEL HAS GONE. On a phone they go one across.](log/v124-five-reels.jpg) |

### Version 125

- **Nothing moves while a reel is made.** On a reel's page while the reel was being made,
  two things moved everything under the picture once it could be played. Make my next reel
  was kept out of sight (Version 120) by taking it out of the page, so when the reel was
  ready it came back and pushed the box above it up 84 pixels, and on a phone everything
  under it down. And the words under the picture had room for two lines while waiting, given
  back once the reel opened, so a reel whose words take one line pulled everything under it
  up 32 pixels as soon as it could be played. Now Make my next reel keeps its place while it
  is out of sight (still not seen, pressed or read out), and the page keeps the words' two
  lines once the reel plays, as the player over the home page does. Measured through a whole
  wait at 1280 x 800 and 390 x 844: the box, the buttons under the reel and Send it to
  someone stay where they are from the first second to ready. (The name still changes once
  Claude names the reel, which can take another line.)

| A reel's page at 1280 x 800, half a minute into the wait and once it is ready: before (top) and after (bottom) |
| --- |
| ![Four pictures of the volcano reel's page. Top: half a minute in, Add a note sits near the foot of My notes; once ready it has moved up, with Make my next reel under it. Bottom: Add a note sits in the same place in both, and Make my next reel appears under it once the reel is ready; the words under the picture keep a second line's room.](log/v125-nothing-moves-while-made.jpg) |

### Version 126

- **The drawn player says Sound on.** What is it? shows a scene taken apart as a drawn player,
  whose keys said Back, Pause, Next and Sound, where every real player's sound key says Sound
  on. Now it says Sound on too, and where four keys would not fit in a row its keys go two by
  two, each on one line, as a real player's do (a real one's are paired by its script; the
  drawn one's by a container query, as it has none), with slimmer sides so Sound on keeps to one
  line even in OpenDyslexic at the biggest letters on a 320 phone. Measured at every width from
  320 to 1366 and every letter size: one row or two by two, never three and one.

| What is it? on a 390 x 844 phone: before (left) and after (right) |
| --- |
| ![Two pictures of the drawn player under What is it?. On the left its keys read Back, Pause, Next and Sound in a row. On the right they read Back and Pause, then Next and Sound on, two by two.](log/v126-the-drawn-player-says-sound-on.jpg) |

### Version 127

- **Next rests at the end of a reel.** Since Version 122 Next at the end of a reel leaves the
  end where it is, but it still looked as ready to press as Back and Sound on, so a visitor
  who pressed it got nothing. All four markers of round 11 saw it. Now, at the end of a reel
  with no other reel after it, Next is dimmed as the keys are while a reel is made, and says
  it is unavailable to a screen reader, while keeping its place for the keyboard
  (`aria-disabled`, not `disabled`). It lights again as soon as there is somewhere to go: Back,
  Again or Watch it again. In Watch this whole page it stays lit at the end of every reel but
  the last, where it goes on to the next one (`hasPast`, the theatre's own test of whether
  there is another). Measured on a reel's page at 390 x 844 and through all ten reels of Watch
  this whole page at 1280 x 800: lit on every last scene, resting only at the very end.

| The end of a reel on a 390 x 844 phone: before (left) and after (right) |
| --- |
| ![Two pictures of the end of the volcano reel. On the left the keys under it read Back, Again, Next and Sound on, all equally bright. On the right Next is dimmed.](log/v127-next-rests-at-the-end.jpg) |

### Version 128

- **The end of a reel no longer cuts the bar under it.** On a small phone, or a bigger one with
  the biggest letters, what a reel offers at its end (The end., Send it to someone, Watch it
  again) is taller than the picture, so it lies over what is under it. Its edge fell part way
  down the bar that shows how far the reel has got: half that bar showed under it, cut short
  beside an empty square where the full screen button had been. Now, whenever it is taller than
  the picture, it reaches on to the foot of that bar, so it meets the reel's name and words
  under it in a straight line; where its own words reach further it is as tall as they need, as
  before, and the bar goes with the rest of what it lies over. It is measured again each time,
  so on a phone turned on its side, where it fits in the picture, the bar is back. Measured at
  320 x 700 and 390 x 844 at the usual and the biggest letters: its foot is on the bar's foot
  to the hundredth of a pixel, or below it.

| The end of a reel: on a 320 x 700 phone before and after (left), and on a 390 x 844 one with the biggest letters before and after (right) |
| --- |
| ![Four pictures of the end of the volcano reel. In the first and third, a short gold bar with a dark square at its end shows under the end card. In the second and fourth, the end card meets the reel's name in a straight line.](log/v128-the-end-card-meets-the-words.jpg) |

### Version 129

- **Try one offers ones not made yet.** On the make page, My notes has things to try while it
  is empty, and they were always the same four. Someone who made a reel of one, then came back
  to make another, was offered the same one first again. Now there are eight: the four the make
  page's reel names (and offers at its end, as before), then four more out of sight. A reel made
  from one of them is noted on the device (only the site's own words, never anything typed; the
  privacy page says so), and before the list is drawn the ones made go to its end, so the four
  shown (two on a phone) are ones not made yet, and once all are made, the ones made longest
  ago. It is done by boot.js as soon as the list has been read, as it fits the bar across the
  top, so nothing changes once the page is drawn. Walked with real presses at 390 x 844 and
  1280 x 800: Why do cats knead blankets? made, then How does a plane stay up?, each time
  offered no more, with no layout shift on loading, on a slow 3G network and a slowed processor
  too.

| My notes on the make page at 1280 x 800, after making a reel of Why do cats knead blankets?: before (left) and after (right) |
| --- |
| ![Two pictures of My notes. On the left Try one offers Why do cats knead blankets? first, though a reel of it was just made. On the right it offers How does a plane stay up?, Why is yawning catching?, How do bees make honey? and Why is the sea salty?.](log/v129-try-one-offers-new-ones.jpg) |

### Version 130

- **The whole player on a short laptop screen.** A 1366 x 768 laptop, still the commonest,
  leaves a page about 650 pixels once the browser has its bars. There a reel's page, the make
  page and an example's page make the player as narrow as it goes (32rem, for its four buttons
  on one row), and with the room above it the player and My notes ended 9 pixels under the
  foot of the screen: their bottom edges, and the buttons' frames, were cut off. On a screen
  under 680 pixels high (42.5rem) the room above the player is now 1.25rem rather than up to
  3rem, so the whole of it is on the screen with its frame and shadow: its foot 19 pixels
  inside the screen on a reel's page and the make page, 10 on an example's. Taller screens,
  and phones held upright, are as they were; a phone on its side gets the same little room
  above. With the biggest letters at 1366 x 650 the keys are still under the foot of the
  screen (155 pixels, from 176): that is the question of the player going under 32rem there.

| A reel playing at 1366 x 650: before (left), with the foot of the player and My notes under the foot of the screen, and after (right), with both whole |
| --- |
| ![Two pictures of the volcano reel playing beside My notes on a short laptop screen. On the left the keys' frames and the bottom edges of the player and My notes are cut off by the foot of the screen. On the right there is a little less room above the player, and its bottom edge, and My notes', are on the screen.](log/v130-the-whole-player-on-a-short-screen.jpg) |

### Version 131

- **The tab says how the making goes.** A reel takes a minute or so to make, and plenty of people
  go to another tab meanwhile. The tab said only what was asked, then the reel's name, so from
  another tab there was no telling whether it was ready. Now, on a page opened while the reel is
  being made, the tab says Making: and its name; Ready: once it can be played, until it is; or
  Not made: if it could not be made. A page opened once the reel was made is called just what
  the reel is, as before. It is said by the page's script only: the service's own title is what
  a link to the reel says in a message, long after, so it never says Making. (Counting visits
  never sends a reel's title: count.js calls every reel's page "A pixel reel".) Walked with real
  presses at 1280 x 800, from Try one to Play: the tab said Making: How does a plane stay up?,
  Making: How to read your gas meter, Ready: How to read your gas meter, then How to read your
  gas meter.

| The tab, from asking to pressing Play: before (left) and after (right) |
| --- |
| ![Two columns of browser tabs. Before, each says the question asked, then the reel's name, with nothing to say when it is ready. After, they say Making: and the question, Making: and the name, Ready: and the name, then just the name.](log/v131-the-tab-says-how-it-goes.jpg) |

### Version 132

- **The names under a reel hold their room.** Under a reel's picture its own name shows until
  Play is pressed, then each scene's title. On a narrow player a long name took two lines where
  the scenes' titles take one ("How to make a proper cup of tea", then "1. A proper cup of
  tea"), so the moment Play was pressed everything under the player moved up 30 pixels on a
  390 phone: My notes, Send it to someone and the rest. Round 18's walk caught it. The words
  under the names already kept the room of the longest (they are all there, one shown); now the
  player measures its tallest name too, the reel's own or a scene's, and keeps that room, with
  what is spare after the words, as it is while a reel is made. It measures again when the
  player changes size or the letters do, and keeps none on a full screen, which has no names
  under its picture. Measured on a reel's page at 390, 320 and 1280: nothing under the player
  moves from ready through every scene.

| A reel's page on a 390 phone, ready and just after Play: before (the two on the left), with My notes moving up, and after (the two on the right), where it stays |
| --- |
| ![Four pictures of the tea reel's page. In the first, its name takes two lines and My notes is under the keys; in the second, after Play, the scene's title takes one line and the keys and My notes have moved up. In the third and fourth, the keys and My notes are in the same place before and after Play, with a little room under the scene's words.](log/v132-the-names-under-a-reel-hold-their-room.jpg) |

### Version 133

- **The drawn player pairs its keys as a real one does.** What is it? on the home page has a
  drawn player. Since Version 126 its keys said what a real player's say, and went two by two
  where its own width fell under 25rem. That width was meant to follow a real player, but it
  could not, as a real player pairs its keys only when four will not fit in a row, by measuring
  (`pairKeys`). Letters are part of that, and a width in the style sheet cannot know them. Round
  18's walk caught the drawn keys two by two on a 390 phone, where every real player has one
  row. Measured at all 27 Make it comfy settings, the two disagreed at 25 of 81 places (390,
  320 and 1280), both ways. Now the drawn player uses the same rule, by the same function,
  measured again when the page changes width or its letters change. At 390 and 320 the two
  now agree at every setting. At 1280 the drawn player is a little wider than the home page's
  own, with smaller letters on its keys, so it stays on one row at sizes where that one pairs:
  the same rule, at a different width. Nothing moves as they pair (no layout shift, even with
  the processor slowed four times and the drawn player on screen as the page loads).

| The drawn player in What is it? on a 390 phone: before (left), its keys two by two, and after (right), one row, as on every real player at this width |
| --- |
| ![Two pictures of the drawn player: a dark picture with "4. One thing at a time" and "One idea. A few plain words. A picture." under it. On the left its four keys, Back, Pause, Next and Sound on, are in two rows of two. On the right they are in one row.](log/v133-the-drawn-player-pairs-its-keys-as-a-real-one-does.jpg) |

### Version 134

- **Your reels keeps Make another reel near them.** Under the last reel's Rename and Delete,
  Make another reel came 93 pixels down on a 390 phone, 110 on a laptop and 135 with the
  biggest letters. Every marker in round 18's walk took the empty room for a fault: it is
  three things stacked. One is the reels' own row gap. The second is the line that says
  Renamed. or Deleted., which kept room for its words while it had none. The third is 2rem
  over the button. That line speaks only after a rename or a delete, and those change the
  list above it anyway, so it now keeps no room while it is empty (as the pocket's status line
  does). The button sits one row gap and 1rem under the last reel, as near the list as a reel
  is to the next: 40 pixels at 390, 54 at 1280, 62 with the biggest letters. On a 1280 x 800
  laptop with three reels the button is now in the first screen (its foot was at 899). Rename
  and Delete, pressed for real, still say what they did.

| Your reels on a 390 phone with one reel: before (left), Make another reel far under Rename and Delete, and after (right) |
| --- |
| ![Two pictures of Your reels with one reel, How a volcano works, its picture, and Rename and Delete under it. On the left the gold Make another reel button is a wide empty band lower; on the right it is a short way under Rename and Delete.](log/v134-your-reels-keeps-make-another-reel-near.jpg) |

### Version 135

- **A thing to try moves the page only as far as it must.** On the make page, pressing one of
  the things to try puts it in as a note and gives Make my reel the keyboard. With the biggest
  letters on a 1366 x 650 laptop that button was below the foot of the screen. A browser puts
  a button it gives the keyboard to in the middle of the screen, so a moment after the press
  the page slid up 321 pixels, and the player went out of sight with it. Round 18's walk
  caught it (Maureen's marker put step 3's Polish at 2). Measured: the move was the keyboard
  alone, not the browser's scroll anchoring. Now the button is given the keyboard without a
  move, then brought into sight no further than it needs, with 1rem under it for its lip, as
  My notes already does with its own questions. There the page goes up 115 pixels, and the
  player's Play, name and keys stay in sight beside the note and the button. Where the button
  is already in sight (the usual letters, or a phone), nothing changes.

| The make page at 1366 x 650 with the biggest letters: before pressing How does a plane stay up? (left), a moment after it before (middle), the player gone, and after (right), the player still there beside the note and Make my reel |
| --- |
| ![Three pictures of the make page. On the left, the player beside My notes with four things to try, and the box cut by the foot of the screen. In the middle, the page has moved far up: only the player's foot shows, beside the note and Make my reel. On the right, the player's picture with its Play button, its name and its keys show beside the note, the box and Make my reel.](log/v135-a-thing-to-try-moves-the-page-only-as-far-as-it-must.jpg) |

### Version 136

- **Your reels says what was done where it was done.** What Rename and Delete said
  ("Renamed.", "Deleted: ... It is gone for good.", or that a delete did not work) went in one
  line under the whole list. On a phone with three reels, "Renamed." for the first was out of
  sight (y 1258 on an 844 high screen), and so was a delete that did not work. Deleting the
  last reel hid the list, and the line with it, so its words were neither seen nor read out:
  a status line in a hidden block says nothing. After a delete the keyboard was lost to the
  top of the page. Now what was done to a reel is said under its own Rename and Delete. A reel
  deleted or taken off leaves an empty frame in its place, as tall as the posters beside it,
  which says so and is given the keyboard. After the last one goes, that frame stays above
  Make another reel until the page is next opened, when it says No reels yet. The page's
  status line is now out of sight and outside the list, so a screen reader hears what was done
  even once the last reel has gone (and hears a deleted one's words once, from the frame that
  has the keyboard). Pressed for real at 390 and 1280: rename, a delete in the middle, a delete
  with no connection, and deleting the last; every one's words on screen where it was done.

| Your reels on a 390 phone: Renamed. before (first), out of sight under the list, and after (second), under the reel; the last reel deleted, before (third), No reels yet and nothing said, and after (fourth) |
| --- |
| ![Four pictures of Your reels. In the first, the volcano reel has been renamed Volcano, for Sam, and nothing under it says so. In the second, "Renamed." is under its Rename and Delete. In the third, after the last reel was deleted, the page says only "No reels yet." In the fourth, a dashed frame says "Deleted: How to read your gas meter. It is gone for good." above Make another reel.](log/v136-your-reels-says-what-was-done-where-it-was-done.jpg) |

### Version 137

- **A switched-off key has one look.** While a reel is made its four keys are switched off,
  faded to 40 per cent. Faded, Play's gold over the dark player was a muddy olive with dark
  words on it, beside three keys that plainly looked off. Round 18's markers read it as
  broken. Next resting at the end of a reel (Version 127) already had a look for off: dusk,
  cream words, faded. Every switched-off key now has that look, Play's too, so all four look
  alike while a reel is made, and Play turns gold the moment it is ready.

| A reel's keys on a 390 phone while it is made: before (left), Play an olive box, and after (middle), all four alike; at the end of a reel (right), Next resting with the same look |
| --- |
| ![Three pictures of a player's keys. On the left, Back, Next and Sound on are faded blue and Play is a faded olive with dark words. In the middle, all four are faded blue with pale words. On the right, at the end of a reel, Back, Again and Sound on are lit and Next is faded blue with pale words, like the middle ones.](log/v137-a-switched-off-key-has-one-look.jpg) |

### Version 138

- **Posters line up, and the grids fill the page.** Round 18's markers saw three small things
  on the home page. Measured:
  - **Poster titles left a word alone on a line.** At 1280, "Your pension letter, in plain /
    words" and the cup of tea's title did, and on a 390 phone four titles of six did.
    Headings and paragraphs are balanced (`text-wrap`), but poster titles had no rule. Now
    they are balanced like headings, and no title of the examples, nor on Your reels, ends
    with one word.
  - **The words under the titles sat at different heights.** "A letter, 41 seconds" and the
    like sit under each title, so in a row they were 11 to 17 pixels apart where one title
    took two lines. A poster is now a column with those words at its foot, so a row of
    posters (as tall as each other already) has them at one height: measured at 390, 768,
    1280, and 1366 with the biggest letters, and on Your reels.
  - **The grids stopped short.** At 1280 the six Make it comfy buttons stopped at x 1072 and
    the six narrators' cards at 1040, where the posters above them run to 1217, the page's
    edge. Their widest was set (64rem, 62rem) to keep them three across. Now they are three
    across at most by their columns' own rule, as wide as the page. With the biggest letters
    and on a phone they were already as wide as the page, and they still are.

| The examples' posters on a 390 phone: before (left), "meter" and "words" each alone on a line, and after (right), balanced, with the words under them in line |
| --- |
| ![Two pictures of two posters, the gas meter and the pension letter. On the left their titles end with one word on the last line. On the right the titles are three even lines.](log/v138-poster-titles-balanced.jpg) |

| Make it comfy's six buttons at 1280: before (top), stopping well short of the page's right edge, and after (bottom), as wide as the page |
| --- |
| ![Two pictures of six buttons in two rows of three: Bigger letters, Letters made for dyslexia, Dark paper, A ruler to keep your place, Hear any words you press, A slower voice. In the top one a wide strip of empty page is to their right; in the bottom one they reach the page's right edge, and Letters made for dyslexia fits on one line.](log/v138-grids-fill-the-page.jpg) |

### Version 139

- **Four keys in two rows, whatever the letters.** Since Version 133 a player's four keys go
  two by two where four will not fit in a row. Round 18's walk saw one setting where even that
  gave way: on a 320 phone, in OpenDyslexic with the biggest letters and wider or widest
  spacing, "Sound on" would not fit on one line in half the row, so the keys fell back to
  wrapping as they would, three uneven rows (Back and Play, then Next alone, then Sound on
  alone), 222 pixels tall. Now a pair whose words will not fit on one line lets them take two
  ("Sound / on"), as a key with long words does anywhere, and only where a single word is too
  wide even so do the keys wrap as they will. Measured at 320 and 390 at all 27 Make it comfy
  settings: never more than two rows, 153 pixels tall where it was 222, and the drawn player in
  What is it? agrees with a real one at every setting (its keys now hold their words in the
  middle, as a real key does).

| A player's keys on a 320 phone in OpenDyslexic, the biggest letters, widest spacing: before (left), Back and Play, then Next, then Sound on, each across the whole row, and after (right), two even rows, Sound on in two lines |
| --- |
| ![Two pictures of a player's keys. On the left, three rows: Back and Play side by side, then Next filling a row, then Sound on filling a row. On the right, two rows of two: Back and Play, then Next and Sound on, with Sound and on on two lines.](log/v139-four-keys-in-two-rows-whatever-the-letters.jpg) |

### Version 140

- **A thing to try leaves the page where it was.** Round 25's markers for Sam, Priya and
  Maureen all saw the make page change shape under them when a thing to try was pressed. On a
  phone the list of things to try gave way to the one note, which is shorter, so Make my reel,
  the player and everything under them went up 100 pixels (measured at 390: My notes ended at
  498, then 398). Now, on the make page, the things to try and the notes share one room. Once
  there is a note, the things to try go out of sight but keep their room, and the note sits
  just above the line, as notes do in a chat and as they already did beside the player on a
  laptop. Measured at 320 and 390 at all 27 Make it comfy settings: pressing a thing to try
  moves nothing on the page. Where Make my reel is below the foot of the screen (bigger
  letters on a 320 phone, or the biggest at 1366 x 650), the page still scrolls just far
  enough to bring it into sight, as Version 135 made it. My notes is also 20 pixels shorter
  before a press, because the empty list no longer takes a gap of its own.
- **A note no taller than its words.** On a 320 phone a note's X went under its words with
  the usual letters too, so "How does a plane stay up?" stood 120 pixels tall where its words
  need 68. The X goes under only where the panel is narrower than 14rem, not 16. With the
  usual letters on a 320 phone it now stays beside the words, and with bigger letters it still
  goes under. Measured at 320 and 390 at all 27 settings with long words ("Responsibilities",
  "Photosynthesis"): no word is cut.

| The make page on a 390 phone, before a thing to try is pressed and after: before the change (first two), Make my reel and the player go up 100 pixels, and after it (last two), nothing moves and the note sits just above the line |
| --- |
| ![Four pictures of My notes above the player. In the first, Try one with two questions, the line and Make my reel; in the second, one note, the line and a gold Make my reel, with the player 100 pixels higher. In the third and fourth the same, but in the fourth the note sits low in the panel, just above the line, and the gold Make my reel and the player are where they were.](log/v140-a-thing-to-try-leaves-the-page-where-it-was.jpg) |

| A note on a 320 phone: before (left), its X alone on a line under its words, and after (right), beside them |
| --- |
| ![Two pictures of My notes on a narrow phone with the note How does a plane stay up? On the left the note box is tall, with the X at its bottom right under the words. On the right it is two lines tall, with the X beside the words.](log/v140-a-note-no-taller-than-its-words.jpg) |

### Version 141

- **Every Send says Link copied.** A reel's page has two Send it to someone buttons: one over
  the end of the reel and one under it, and on a phone both are on the screen together. Since
  Version 123 the one pressed says Link copied, but the other went on saying Send it to
  someone, as if nothing had been sent (round 25's marker for Sam saw the two disagree). Now
  every Send that sends the same reel says Link copied together, for the same four seconds,
  and a Send for another reel, another page or other words does not. Measured at 390: pressing
  the end card's Send turns both, at 146 and 789, to Link copied, and both are Send it to
  someone again four seconds later.

| The end of a reel on a 390 phone after pressing the end card's Send: before (left), the Send under the reel still says Send it to someone, and after (right), it says Link copied too |
| --- |
| ![Two pictures of the end of a reel on a phone: The end, a gold Link copied button and Watch it again over the picture, the keys and My notes below it, and at the foot of the screen another gold button. On the left that one says Send it to someone; on the right it says Link copied.](log/v141-every-send-says-link-copied.jpg) |

### Version 142

- **One way to watch it again.** Since Version 15 the end of a reel has offered Watch it
  again over its last picture, and the button that played the reel says Again just under it.
  Round 25's markers for Sam, Priya and the 320 phone each saw two buttons that do the same
  thing on one screen. Now Watch it again is offered only where the end lies over the buttons
  (with big letters on a small player, it can reach that far and hide them). Everywhere else
  Again is in sight under it. Measured at the end of a reel, a make page's reel and the home
  page's: at 320, 390 and 1366 x 650, at all 27 Make it comfy settings, exactly one of the two
  is in sight, every time. The end's reach is now measured again when the letters change, as
  well as when the player's size does (a bigger size made its words taller in a picture that
  stayed the same size), and after the buttons and the names under the picture have settled.

| The end of a reel on a 390 phone: before (left), Watch it again over the picture and Again just under it, and after (right), Send it to someone over the picture and Again under it |
| --- |
| ![Two pictures of the end of a reel on a phone. On the left, The end, a gold Send it to someone and a white Watch it again over the picture, and under it the keys Back, Again, Next and Sound on. On the right, the same without Watch it again.](log/v142-one-way-to-watch-it-again.jpg) |

### Version 143

- **A minute or so.** The home page's first player said "Press Play and Peter will explain.
  It takes about a minute." right beside its clock, 1:15. Round 25's markers for Sam and
  Priya both saw the two disagree. It now says "It takes a minute or so.", which is true and
  no longer than before. Measured at 320 at all 27 Make it comfy settings, the player is the
  same height at 26 and a line shorter at one, never taller; at 390 a line shorter (413
  pixels, where the old words took three lines and made it 440); at 1280 the same. (The
  plainer-looking "just over a minute" was tried first, and made the player a line taller at
  five settings at 320, as these words are the longest it holds room for.) Peter does not say
  them, so nothing is recorded again.

| The home page's first player on a 390 phone before Play: before (left), "It takes about a minute." beside 1:15, and after (right), "It takes a minute or so." |
| --- |
| ![Two pictures of the words under the home page's player: What is Pixel Reel?, 1:15, and Press Play and Peter will explain. On the left It takes about a minute, over three lines; on the right It takes a minute or so, over two.](log/v143-a-minute-or-so.jpg) |

### Version 144

- **Cards in a row line up.** The home page has three grids of cards, each a picture, a title
  and a few words: Who it's for, the points under What is it?, and Good to know. Where one
  title in a row took two lines, its card's words sat lower than its neighbours', which round
  25's markers for Maureen and Priya both saw. Measured: 30 pixels at 1280 (You're the one
  explaining), 39 with the biggest letters at 1366, 34 in OpenDyslexic at 1024. Now, wherever
  there is more than one card to a row, a card's picture, title and words are three rows
  shared along the row (`subgrid`). Each title sits at the foot of its row, just over its
  words, so a title on one line beside one on two keeps its words close, and the words of a
  row start level: 0 pixels apart in every row measured, at 768, 1024, 1280 and 1366. The
  grid's own gap would have come between a card's rows too, stretching a short title, so rows
  of cards are kept apart by margins instead. Everything under the three grids is where it
  was, except where a row's two-line title and its longest words were in different cards (at
  768, one row of Who it's for is 29 pixels taller). On a phone, one card to a row, the
  picture still goes beside the words.

| Who it's for at 1280: before (top), "Volcanoes. Fractions." and "The letter can wait" start 30 pixels above "Send a reel, not an essay." and after (bottom), the three start level, each title just over its words |
| --- |
| ![Two pictures of a row of three cards: You've got children, It's late, and it's long, and You're the one explaining, whose title takes two lines. In the top one the first two cards' words start higher than the third's. In the bottom one the first two titles have moved down, level with the second line of the third, and all three cards' words start on one line.](log/v144-cards-in-a-row-line-up.jpg) |

### Version 145

- **Every poster gives its kind and length alike.** On a phone the examples' posters go two
  across, and under each title is what kind of reel it is and how long it lasts. Side by side,
  those fitted on two posters of six ("A chore 39 seconds") and not on the other four
  ("Homework", then "44 seconds" under it), which round 25's marker for Sam saw as untidy.
  Measured at 390, a poster had 8.44rem for them and they need 7.98 to 11.43. On a phone they
  now go one under the other on every poster, so all six read alike (the grid is 23 pixels
  taller). Wider, they still share a line, where all of them fit: at 320 a poster is one to a
  row with 15.38rem for them, and at 1280 19.56.

| The examples on a 390 phone: before (left), "A chore 39 seconds" on one line beside "Homework" over "44 seconds", and after (right), every kind with its length under it |
| --- |
| ![Two pictures of six posters, two across: the gas meter, the pension letter, the volcano, the cup of tea, the offside rule and the sky. On the left the first two have their kind and length on one line and the rest on two; on the right all six have them on two.](log/v145-every-poster-says-its-kind-and-length-alike.jpg) |

### Version 146

- **Hearing Peter moves nothing.** Two things beside the radio in Meet Peter. At rest, its
  sound waves were seven still dashes, which round 25's marker for Priya read as a stray line
  under it. Now they are there only while Peter is heard, in room kept for them. And pressing
  Hear Peter say hello moved the page: the button says Stop while he speaks, and at 1280 the
  shorter Stop let Make a pixel reel about this come up beside it, so the radio and everything
  under them went up 40 pixels and the section was 80 pixels shorter (measured, on main's code
  too). Now the button keeps its width while it says Stop, as Send keeps its width while it
  says Link copied (Version 123), and has its own again once Peter is quiet. Measured at 1280:
  the waves' top and the section's height are the same before the press and during it.

| Meet Peter at 1280, at rest and while Peter is heard: before (top), still dashes under the radio, and pressing moves Make a pixel reel about this up beside Stop and the page with it; after (bottom), nothing under the radio at rest, the waves while he is heard, and nothing moves |
| --- |
| ![Four pictures of Meet Peter. Top left, a row of dark dashes under the radio. Top right, red waves under the radio, a short Stop button with Make a pixel reel about this beside it, and the next heading higher up. Bottom left, nothing under the radio. Bottom right, red waves under the radio, and a Stop button as wide as Hear Peter say hello was, with Make a pixel reel about this still under it.](log/v146-hearing-peter-moves-nothing.jpg) |

### Version 147

- **The moon clear of the line.** At the foot of every page a small moon hangs over the
  footer's thin rule. Round 25's marker for Sam saw it sitting on the rule, and measured, it
  did: the moon is drawn down to 48 screen pixels and the rule began at 48 (3rem), at 390 and
  at 1280 alike, so the line ran into its foot. The rule now begins at 3.25rem, so one of the
  night's pixels (four screen pixels) lies between the moon and the line at the smallest
  letters, and more with bigger ones. The footer is 4 pixels taller.

| The moon at the foot of Your reels on a 390 phone, three times as big: before (left), the foot of the moon on the rule; after (right), a gap of night between them |
| --- |
| ![Two close-up pictures of a cream pixel crescent moon on a night sky over a thin blue-grey line. On the left the lowest pixel of the moon touches the line; on the right there is a dark gap between them.](log/v147-the-moon-clear-of-the-line.jpg) |

### Version 148

- **Posters alike in every list, by measuring.** Version 145 put each poster's length under its
  kind on every phone, and said that at 320, one poster to a row, they still shared a line.
  They did not: the rule went by the screen's width, so at 320 every poster took two lines
  where all six fitted on one (the grid 135 pixels taller), and so did Your reels on any
  phone. And wider than a phone, with the biggest letters at 700, the examples were as uneven
  as before (four on one line, two on two), as they were at 320 with the biggest letters.
  Now it goes by what is there, as the player's four keys do (Version 139): in each list of
  posters (the examples, More to watch under a shared reel, Your reels, the reels kept for
  no internet), the kind and length
  share a line where every poster's fit, and the length goes under the kind on every poster
  where any one's would not (`site/js/posters.js`, measured again as the page's width, its
  letters and what the posters say change). Measured on the examples: at 390, 390 in
  OpenDyslexic with the most room between letters, 320 and 700 with the biggest letters, the
  length under on all six; at 320, 390 with bigger letters, 1024 in OpenDyslexic and 1280,
  one line on all six. Before, at 700 with the biggest letters, 1 1 1 1 2 2 lines. On Your
  reels, one line at 320, 390 and 1280, and two on both at 320 with the biggest letters.

| On a 320 phone: before (left), "A chore" over "39 seconds" though both fit on one line; after (right), on one line |
| --- |
| ![Two pictures of the first two posters at 320, the gas meter and the pension letter. On the left each has its kind and length on two lines; on the right each has them on one.](log/v148-on-a-small-phone-one-line.jpg) |

| At 700 with the biggest letters: before (left), "Homework 44 seconds" on one line over "An argument" and "47 seconds" on two; after (right), every poster's length under its kind |
| --- |
| ![Two pictures of four posters, two across: the volcano, the cup of tea, the offside rule and the sky. On the left the first two have kind and length on one line and the last two on two lines; on the right all four have them on two lines.](log/v148-with-bigger-letters-alike.jpg) |

### Version 149

- **Made by you.** On Your reels each poster said "Yours" or "Sent to you" in teal before the
  day it is kept until. Round 25's markers for Sam, Maureen and the 320 phone all saw "Yours"
  say nothing on a page called Your reels (for Maureen, it suggested some of them were not
  hers). What it told apart is who made the reel: one made here, which can be deleted, from one
  sent and only watched, which can be removed from the list. It now says that: "Made by you",
  beside "Sent to you". The reels kept for no internet still say "Yours", under their heading
  "Your reels still play.".

| Your reels at 1280 with one reel made here and one sent: before (top), "Yours" and "Sent to you"; after (bottom), "Made by you" and "Sent to you" |
| --- |
| ![Two pictures of Your reels with two posters, How to read your gas meter and Why the sky is blue, Rename and Delete under the first and Rename and Remove under the second. In the top one the first says Yours, Kept until 5 January; in the bottom one it says Made by you, Kept until 5 January. The second says Sent to you in both.](log/v149-made-by-you.jpg) |

### Version 150

- **It says when it is ready.** While a reel is made its page says what is being done ("Claude
  is writing it: 6 scenes so far.", "Peter is recording scene 3 of 6."), and since Version 131
  the tab says Ready once it can be played. The page itself did not: the words under the
  picture went straight on to "Sound will start. Use Next and Back any time.", the words every
  reel has before Play, and what a screen reader is told went quiet. Round 25's markers for
  Sam, Priya and the 320 phone all saw that nothing said it was ready. Now a reel waited for on
  its page says "It is ready. Press Play to hear it." the moment it can be played, under the
  picture and to a screen reader. A page opened once the reel was made says what it always did,
  and so does a reel with words of its own before Play. Measured: the new words never take more
  lines than the ones they replace, at all 27 settings at 320 and at 390.

| A reel's page on a 390 phone the moment the reel can be played: before (left), "Sound will start. Use Next and Back any time."; after (right), "It is ready. Press Play to hear it." |
| --- |
| ![Two pictures of a reel called How a volcano works, its first picture with a big Play button over it. On the left the words under it say Sound will start. Use Next and Back any time. On the right they say It is ready. Press Play to hear it.](log/v150-it-says-when-it-is-ready.jpg) |

### Version 151

- **The wait moves nothing.** While a reel is made, the words under its picture say what is
  being done, and keep room for two lines (Version 125). The first thing they said, "Claude is
  reading it and writing the scenes. This takes about half a minute.", took three lines at
  390 at every one of the 27 settings, so the moment Claude had written a scene everything
  under the player went up 27 pixels; at 320 the page moved twice in a wait, and with bigger
  letters more. Now the long sentences are shorter, so that each fits the two lines at 390:
  "Claude is writing it: about half a minute.", "It is written. Peter records it next.", "It
  is written. 2 reels to record first." and "Peter is recording it. Not long now.". And a
  reel's page drawn while its reel is made has every sentence the wait may say already in its
  words, out of sight, each at its longest, so the words keep room for the longest of them at
  any setting, and starts on the right one, not "Sound will start" until its script wakes.
  Measured through whole waits, the player's height: at 390, 438 then 411 before, 411 from the
  first second to ready now; at 320, 482, 458 then 486 before, 427 until ready now; in
  OpenDyslexic, bigger, with the most room between letters, 629 then 570 before, 534 until
  ready now. What still changes it is the moment the reel can be played, when its name and
  its own words come (at 320, its name took two lines where "Your reel" took one, and its
  words three).

| A reel's page on a 390 phone as the first scene is written: before (left pair), three lines of words, then two, and My notes 27 pixels higher; after (right pair), two lines each time, and nothing moves |
| --- |
| ![Four pictures of a reel's page while it is made, Reelie over the sign WRITING. In the first, the words say Claude is reading it and writing the scenes. This takes about half a minute. on three lines; in the second, Claude is writing it: one scene so far. on two, with the buttons and My notes higher up. In the third and fourth, Claude is writing it: about half a minute. and Claude is writing it: one scene so far., each on two lines, with everything under them in the same place.](log/v151-the-wait-moves-nothing.jpg) |

### Version 152

- **A reel with no day leaves the others alone.** Version 148 measures each list of posters,
  and puts every length under its kind where any poster's would not share a line. On Your
  reels a reel kept with no day it goes (one that has gone, say) has nothing after its kind,
  and that empty part sits at a height of its own, which was taken for a second line: so at
  390, where "Made by you" and "Kept until 5 January" fit on one line, every poster in the
  list put them on two. Now a part with nothing in it is on no line. Measured on Your reels
  with two reels and one that has gone: one line at 390 and 320, and two on all three at 320
  with the biggest letters, where they do not fit.

| Your reels on a 390 phone with a reel that has gone at the foot of the list: before (left), every poster's day under its kind though it fits beside it; after (right), on one line |
| --- |
| ![Two pictures of Your reels: How to read your gas meter, Made by you, and Why the sky is blue, Sent to you. On the left each has Kept until 5 January on a line of its own; on the right it is beside Made by you and Sent to you.](log/v152-a-reel-with-no-day-leaves-the-others-alone.jpg) |

### Version 153

- **A poster shows it plays.** A poster is pressed to watch its reel: on the home page it
  opens over the page, on Your reels it goes to the reel's own page. Nothing on it said so:
  round 25's markers for Maureen and the 320 phone found a poster on Your reels "has no Play
  sign, so pressing it is a guess" (on Your reels it says when a reel is kept until, not how
  long it lasts, which on the home page reads as something to watch). Now every poster with a
  reel to play has a small gold Play, like the big one on a player, in the top corner of its
  picture: about a twelfth of the poster's width, and never under 1.5rem, so it is seen on a
  phone's small posters. A poster with Reelie in its place, for a reel still being written or
  gone, has none. It is a mark, not a button: the poster is what is pressed. It covers a
  corner of the picture, and on the home page's posters on a phone, a little of what is in
  that corner (the gas meter's last red number).

| On a 390 phone: Your reels before and after (left pair), then the examples on the home page before and after (right pair), each poster after with a small gold Play in the top corner of its picture |
| --- |
| ![Four pictures. The first two are Your reels with How to read your gas meter and Why the sky is blue; in the second each picture has a small gold square with a dark Play triangle in its top right corner. The last two are the six examples two across; in the last, each has the same small gold Play in its top right corner.](log/v153-a-poster-shows-it-plays.jpg) |

### Version 154

- **A thing to try is ticked where it is.** Round 40 walked the whole flow again with four
  fresh markers, and all four found the same thing on the make page: a thing to try pressed,
  Try one and the others went, and the note sat under an empty band ("an empty hole of about
  120px", "about 320px of empty navy above one note"). Version 140 had them go unseen but keep
  their room, so nothing under them moved, and that room was the band: 97 pixels of it on a
  390 phone, between My notes and the note. Now one pressed stays where it is, ticked, in a
  gold frame, and Make my reel turns gold; another press puts that one in instead, and the
  same one again takes it out. Nothing goes and nothing moves: on a 390 phone, the line, Make
  my reel and the player are at 330, 390 and 486 pixels before the press and after, and so at
  320 and 1280, and at 320 with the biggest letters made for dyslexia. It is the note all the
  same: it is kept, it is ticked when the page is opened again, and the reel is made from it.
  A note of the visitor's own, or a photo or a PDF, puts it in the list with the rest, and the
  things to try give way to them as before; taking the visitor's own off brings the tick back.
  A screen that no longer shows it (a phone shows two, a wider one four) has it in the list.
  The tick is drawn as the panel's keys are, two pixels to one of the tick in the reels, in
  the room of the + it takes the place of, which is now as wide as it is, so every thing to
  try's words start 13 pixels further in, and stay put when it is ticked.
- **Words being written stay.** A thing to try was put in through the line, so words typed
  in it and not yet added were lost at the press. They stay now, to go with it.
- **The things to try keep to their room.** With the biggest letters made for dyslexia, most
  spaced, on a 320 phone, "blankets?" took the list 1.5 pixels wider than its room, and it
  scrolled sideways, with a grey bar under it. Its columns now never grow for a word: the word
  takes 1.5 pixels of its button's 12 of room on the right.

| On a 390 phone, My notes on the make page: as it opens (left); after pressing "How does a plane stay up?" before (middle), the things to try gone and the note under an empty band; and now (right), ticked where it was pressed |
| --- |
| ![Three pictures of My notes. On the left, My notes, Try one, Why do cats knead blankets? and How does a plane stay up?, each with a gold plus, the line, and Make my reel in blue. In the middle, under My notes an empty band, then the note How does a plane stay up? with an X, the line, and Make my reel in gold. On the right, the same as on the left but How does a plane stay up? has a gold tick in place of its plus and a gold frame, and Make my reel is gold.](log/v154-a-thing-to-try-is-ticked-where-it-is.jpg) |

### Version 155

- **What is it? shows a scene, not a player.** What is it? on the home page shows a scene
  taken apart: its picture, its heading and its words, and under them a player's four keys,
  drawn, with Pause lit. Nobody could press them. Rounds 11 and 18 found they said other words
  than a real player's and were laid out otherwise, and Versions 126, 133 and 139 made them
  the same. Round 40 found what that made of it: with its picture moving and Pause lit,
  Maureen's marker read it as "the demo reel playing on its own", and Sam's found it had no
  strip, clock or full-screen key, as a real player has. A drawing as like a player as that is
  one that is pressed, and does nothing. Now it is a scene: its picture, its heading and its
  words, and no keys, and its heading has no number, as there is no reel round it to count in
  ("One thing at a time", not "4. One thing at a time"). Being in charge of a reel, Pause, Go
  back and Watch it twice, is still beside it, in words, under You're in charge; and the page's
  first player, a screen up, is a real one. The scene is 59 pixels shorter at 390, 60 at 1280
  and 76 at 1366 with the biggest letters; the script that laid out its keys as a real
  player's is gone.

| What is it? on a 390 phone: before (left), the scene with Back, Pause, Next and Sound on drawn under it, and after (right), the scene with its heading and words only |
| --- |
| ![Two pictures of a dark scene with a gold tag, EVERY SCENE HAS, and one ticked line, One idea. On the left, under it, 4. One thing at a time, One idea. A few plain words. A picture., and four keys, Back, Pause in gold, Next and Sound on. On the right, One thing at a time and the same words, and no keys; the cards under it start higher.](log/v155-what-is-it-shows-a-scene.jpg) |

### Version 156

- **The choices say what to do just over them.** Under "Hard on the eyes? Change it." the
  words ended "Press one of these, and watch it change.", and then came Make a pixel reel
  about this, then the six choices: round 40's marker for Sam found that "the first 'one of
  these' a visitor meets is the wrong thing". The sentence is now just over the six choices,
  and names them for a screen reader (the list is labelled by it), with the words under the
  heading ending "This site is made for people who find reading hard work." Like the choices,
  it is shown only by the script that works them, so where there is none it no longer says to
  press what is not there. The section is a line taller, 56 pixels at 1280 and 50 at 390.
- **No choice leaves a word on a line of its own.** At 1280 "A ruler to keep your / place"
  and "Hear any words you / press" (Priya's marker) each had one word on their second line;
  the choices' words now balance their lines, as headings do: "A ruler to keep / your place",
  "Hear any words / you press", and on a phone "Letters made / for dyslexia".

| Make it comfy on the home page at 1280: before (left), "Press one of these" over Make a pixel reel about this, and a word alone under A ruler to keep your and Hear any words you; after (right), the sentence over the choices, and their words balanced |
| --- |
| ![Two pictures of Hard on the eyes? Change it. On the left, the words under it end Press one of these, and watch it change., then the teal button, then six choices, two of them with one word on their second line. On the right, the words end hard work., then the teal button, then Press one of these, and watch it change. just over the six choices, each with its words on balanced lines.](log/v156-the-choices-say-what-to-do-over-them.jpg) |

### Version 157

- **The bar says which page is open.** Round 40's marker for Priya found that the bar never
  showed which page was open, and that its gold Make a pixel reel stayed lit on the make page
  beside Make my reel, a second gold thing to press. Now the service marks every link to the
  page it draws as the page someone is on (`aria-current`, from `markHere` in
  `service/site.mjs`), so the mark is there from the first paint and the bar never changes
  after. On Your reels its link is cream and underlined in gold. On the make page Make a pixel
  reel is the same button in navy with gold words and a gold frame. On the Claude page the
  Claude box is framed in gold. The menu's "You are here" row and the foot's link take the same
  mark, which the menu's script used to add once the page was shown. Where the system picks the
  colours, which drops the gold frames, the marked box's edge is in the highlight colour. Every
  key in the bar keeps its size and place, measured on all three pages at 1280 and 390.

| The bar at 1280 on the make page, Your reels and the Claude page (top to bottom): before (left), all three alike; after (right), Make a pixel reel in navy framed in gold, Your reels underlined in gold, and Claude framed in gold |
| --- |
| ![Six pictures of the bar across the top of the site. On the left, three bars that are all alike: How it works, Examples, Questions and Your reels in grey, a gold Make a pixel reel, a Claude box and Aa. On the right, the same three bars, each marking its own page: Make a pixel reel navy with gold words and frame, Your reels cream and underlined in gold, the Claude box framed in gold.](log/v157-the-bar-says-where-you-are.jpg) |

### Version 158

- **No stars on the dusk's light rows.** Right then. Your turn. stands under a band of dusk,
  paper giving way to gold, orange, plum and night, and the stars came out over its last eight
  rows. On a wide screen the dusk is 52 rows deep, so those were its plum and night rows. On a
  phone the words begin a few rows down and the dusk is as shallow as that (about 11 rows at
  390), so its last eight were nearly all of it, and a star now and then lit on the paper or
  the gold: a white or blue speck, like dirt on the page. Now the stars start 85 hundredths of
  the way down the dusk, which is the same eight rows on a wide screen and the last one or two
  on a phone.

| The dusk over Right then. Your turn. on a 390 phone, twice as big: before (left), a blue star on the paper row and a white one on the orange, and after (right), none |
| --- |
| ![Two strips of the dithered dusk, paper, gold, orange, plum, then night. On the left a small blue square sits on the top paper row and a white one on the orange rows. On the right there are none.](log/v158-no-stars-on-the-dusk.jpg) |

### Version 159

- **No star on the edge of the night.** Every night band's stars were scattered from its very
  first row, thickest at the top. Where a band meets a paper one, the foot of every page
  above all, a star on that row sat against the paper like a drip of it, and a twinkle there
  lost the top of its cross. The stars now start two rows down, so a star and its twinkle have
  a row of night above them at least; there are as many, and they sit as before otherwise.
  The picture for a shared link (`npm run site-art`) is drawn again, as its sky is the same.

| The top of the foot of Your reels at 820 wide, twice as big: before (left), a white star against the paper on the first row; after (right), none |
| --- |
| ![Two strips: cream paper above, night below, with a crescent moon on the right. On the left a white pixel hangs from the paper's edge on the first row of the night, and two faint stars sit lower. On the right the first rows of night are clear.](log/v159-no-star-on-the-edge.jpg) |

### Version 160

- **The moment it is ready moves nothing.** On a 320 phone, the room under the picture of a
  reel being made changed twice. When the reel's own name came in place of what was asked for
  ("Why do cats knead blankets?", two lines, gave way to "Why the sky is blue", one), everything
  under the picture moved up 31 pixels. When the reel was ready, its words grew from two lines
  to three, and everything moved back down 28 (36 on a 390 phone with the biggest letters). The
  wait kept room for its own words, but not for what comes once it is ready: "This line is still
  being recorded. It plays in a moment." takes three lines at 320, and so do the longer
  captions, which at 390 are the only ones that need three. Now the wait keeps, out of sight,
  the room of both sentences the player says once a reel is ready, and of words as long as a
  scene's longest (writers are told 12 words at most; the longest of the reels here is 68
  letters). The player keeps that room once a reel it waited for opens, and the room of the
  tallest name it was given while the reel was made. What room is spare goes after the words,
  as it does between scenes. Measured from Make my reel to the last scene, nothing under the
  picture moves at 320, 390 and 1280, nor at 390 with the biggest letters, for three of the
  example reels.

| The reel's page at 320, just after Make my reel, once the reel has its own name, and the moment it is ready: before (the three on the left), the buttons move up as the name comes and down when it is ready; after (the three on the right), they stay where they are |
| --- |
| ![Six pictures of the part under a reel being made, on a narrow phone. In the first three, the name Why do cats knead blankets? on two lines gives way to Why the sky is blue on one, and the switched-off buttons under the words move up; then It is ready. Press Play to hear it. comes, and the buttons, now switched on, are lower again. In the last three, the same names and words come, and the buttons stay at the same height in all three, with room left under the words.](log/v160-the-ready-moment-moves-nothing.jpg) |

### Version 161

- **The end says what to do with the link.** On a computer, Send it to someone copies the
  reel's link, and since Version 123 the button says Link copied for four seconds. What to do
  with it, "Link copied. Paste it into a message.", was said only under the reel, by the Send
  there. Pressed over the reel's last picture, as Maureen (in her seventies, the biggest
  letters, 1366 x 650) presses it when her reel ends, that is a screen down, and the end said
  Link copied and nothing more: she could not tell whether anything had been sent, or what to
  do now. Her marker gave Share a 2, round 45's lowest mark. Now the end says it just under its
  Send, in plain letters, "Link copied. Paste it into an email or a message.", and so does
  every Send that copies a link ("an email" is what she would paste it into). The end keeps
  room for those words from the first, unseen, so nothing in it moves when they come; a phone,
  which hands the link to its own way of sending and says nothing, keeps none. Measured at ten
  widths from 420 to 1366 at each letter size: the Send stays exactly where it was pressed, and
  the words never run under the button that fills the screen. With big letters in a narrow
  window (420 wide, and 1024 x 700 with the biggest), the room makes the end reach over the
  bar under the picture, as it already does wherever its words need more room than the picture
  has.

| The end of a reel at 1366 x 650 with the biggest letters, a second after pressing Send it to someone: before (left), the button says Link copied and nothing else does, and after (right), the words under it say what to do next |
| --- |
| ![Two pictures of the end of a reel over its last picture: The end, a gold button saying Link copied, and the full screen button in the corner, with the last scene's name and words under the bar. On the left there is nothing under the button. On the right, under it in white: Link copied. Paste it into an email or a message.](log/v161-the-end-says-what-to-do-with-the-link.jpg) |

### Version 162

- **The gold button whole on a short laptop.** A 1366 x 768 laptop, still the commonest, leaves
  a page about 650 pixels tall once the browser has its bars (a 1280 x 800 one about 700 to
  800, and a 1080p laptop at 150% about 600). The top of the home page kept the room above and
  between its words that a tall screen has, so on these the first screen cut through what it
  should show: with the biggest letters at 1366 x 650 the gold Make a pixel reel now was cut
  by the foot of the screen (Maureen's marker, round 45), and so it was at 1280 x 600; with the
  usual letters at 1366 x 650 the player's keys and Add Pixel Reel to Claude were, and at
  1280 x 800 Watch this whole page (Priya's). Now, on a screen under 816 pixels tall (51rem),
  there is less room above the chip, and under 680 (42.5rem) less between the chip, the
  headline, its words and the buttons too, with the headline no taller than 13% of the screen.
  Measured at 1366 x 650, 1280 x 800, 1536 x 730, 1440 x 780, 1280 x 600 and 1024 x 650 at
  each letter size: the gold button is whole in all 18, where it was cut in 2, and the parts
  cut by the foot of the screen go from 22 to 16. At 1366 x 650 with the usual letters all of
  it is on the first screen: both buttons, Free, and the whole player beside them, keys and
  all. Phones and taller screens are as they were. In OpenDyslexic, whose headline takes three
  lines, everything is about 50 pixels higher, but with the biggest letters the gold button is
  still under the foot of a short screen.

| The top of the home page at 1366 x 650 with the biggest letters: before (left), the gold Make a pixel reel now cut by the foot of the screen, and after (right), whole, with the chip, headline and words a little closer together |
| --- |
| ![Two pictures of the left half of the home page's first screen: the teal chip By invitation, for now. Hello., the headline Watch it. Don't read it., the words under it, and the gold button. On the left there is a lot of room above the chip, and only the top of the gold button shows at the foot, its words cut through. On the right the chip is nearer the bar, the words a little closer, and the gold button is whole, with the top edge of the next button under it.](log/v162-the-gold-button-whole-on-a-short-laptop.jpg) |

### Version 163

- **One frame round the player and My notes.** Where My notes stands beside a reel (on a
  laptop) or under it (on a phone), and on the make page, the two were meant to read as one
  thing, with their frames joined. Each had a frame of its own, and the second was drawn over
  the first's edge, so where they met a dark line ran down between them and cut through the
  cream line along their tops and feet, and there was a gap in their shadow: the player looked
  as if it had lost its right edge (Priya's marker at 1280, round 45) and My notes its foot
  (Sam's at 390). Now the pair has the one frame a player has alone, round both, and a single
  cream line between them, beside the player where there is room, under it on a phone and over
  it where My notes comes first. The player is exactly as wide as it was; My notes is a pixel
  or four wider, and on a phone everything under them is four pixels higher. Printed, the frame
  goes with the player and the notes. Measured on the make page and a reel's page at 1366 x 650,
  1280 x 800 and 390 x 844, at all 27 Make it comfy settings: all well.

| Where the player and My notes meet, four times bigger: on the left before, on the right after. At the top, the tops of the two frames at 1280; in the middle, their feet; at the foot, the left end of the line between them on a 390 phone |
| --- |
| ![Six enlarged pictures of cream frame lines on navy. On the left, each cream line along the top and the foot is broken by a dark strip where the two frames meet, a dark line runs down between them beside the cream, and on the phone a dark line runs across under the cream at the join and cuts the cream line down the side. On the right, the cream lines run on unbroken, with one cream line meeting them in a T, and no dark strip.](log/v163-one-frame-round-the-player-and-my-notes.jpg) |

### Version 164

- **The reel's name moves nothing when it comes.** While a reel is written, its page shows
  what was asked for, or "Your reel" to anyone else, until Claude names it. Version 160 kept
  the room of the longest of those, but not of the name still to come: on a 390 phone "How does
  a plane stay up?" took one line, "How to read your gas meter" two, and the moment it came,
  the buttons, My notes and everything under them moved down 31 pixels (round 45). Until a reel
  has its name, the room of a long one is kept too: "Your pension letter, in plain words", the
  longest of the reels here (`LONG_NAME` in `site/js/reels.js`, which a test holds to that).
  Of the 43 names of the reels here and on the test bench, and two things to try, it has room
  for all but one at 320 (37 letters, on three lines), and for all at 390 and at 1280, where
  each takes one. What room is spare goes after
  the words, as it already did. Measured from the moment the page opens to the moment it can
  be played at 320 x 700, 390 x 844 and 1366 x 650 with the biggest letters: nothing under the
  picture moves. `scripts/site-fit.js` and `scripts/site-press.js` on a reel's page while it
  is written, at 320, 390 and 1280: all well.

| A reel being written on a 390 phone: on the left before, on the right after, each first with what was asked for and then once the reel's own name has come |
| --- |
| ![Four phone screens of a reel being written, Reelie over a sign saying Writing. In the two on the left, the name under the picture is "How does a plane stay up?" on one line, and then "How to read your gas meter" on two, and the buttons and My notes under it are lower in the second. In the two on the right, the same two names, with a line's room kept under the first, and the buttons and My notes in the same place in both.](log/v164-the-reels-name-moves-nothing-when-it-comes.jpg) |

### Version 165

- **The wait's bar ends full.** While a reel is made, the bar under its picture fills in gold
  as Claude writes and Peter records (Version 121). It was the player's own bar, which starts
  empty when the reel opens, so the moment the reel could be played it went from three
  quarters full to empty, as if the making had gone backwards (round 45, at 320). Now what has
  been made is a layer of its own over the player's bar (`madeBar` in `site/js/watch.js`).
  When the reel can be played, it fills to its end, with the scenes' marks over it, stays so a
  moment, and fades, leaving the player's bar, empty and marked with the scenes; it goes at
  once if Play is pressed meanwhile. With Still chosen in Make it comfy, or less motion asked
  for by the device, it fills and goes at once, with no fade. A page opened on a reel already
  made shows no such bar. Logged every 100 ms at 320 x 700: 75%, then 100% within 0.3 seconds
  of the ready moment, faded 1.4 seconds later and gone at 2; with Still, 100%, then gone.
  `scripts/site-fit.js` and `scripts/site-press.js` on a reel's page at 320, 390 and 1280: all
  well.

| A reel being made on a 320 phone, just before and at the moment it can be played: before (top), the gold bar under the picture goes from three quarters full to empty; after (foot), it fills to its end, then the player's bar is left |
| --- |
| ![Five crops of a phone's player. In the top row, Reelie over a sign saying Recording with the bar under the picture three quarters gold, then the reel's title picture with a Play button and the bar empty, marked in six. In the foot row, the same first picture, then the title picture with the bar all gold and marked in six, then the same with the bar empty, marked in six.](log/v165-the-wait-bar-ends-full.jpg) |

### Version 166

- **The end says Link copied once.** Pressed at a reel's end on a computer, Send it to someone
  copies the reel's link and says Link copied itself for four seconds (Version 123), and since
  Version 161 the words just under it say what to do next. They said "Link copied. Paste it
  into an email or a message.", so Link copied was said twice, one over the other, and all four
  visitors' markers in round 50 picked it out. Now the words under it say only what to do next:
  "Now paste the link into an email or a message." They still make sense once the button has
  its own words again, and to a screen reader, which hears the words and not the button. The
  same goes for every Send that copies a link (the home page's Send it to them, the phone
  page's, the Claude page's). The room kept for them at the end is a little shorter, and the
  end still reaches over the scene's words in the same 3 of 20 sizes as before. Pressed at
  1280 x 800, 1366 x 650 with the biggest letters and 390 x 844: the button is where it was, and
  says Link copied for four seconds. `scripts/site-fit.js` and `scripts/site-press.js` on a
  reel's page at 320, 390 and 1280: all well.

| The end of a reel at 1280 x 800 a second after pressing Send it to someone: before (left), and after (middle), and four seconds later (right), when the button says Send it to someone again |
| --- |
| ![Three crops of the end of a reel: The end. over a gold button. On the left the button says Link copied, and the words under it say Link copied. Paste it into an email or a message. In the middle the button says Link copied, and the words under it say Now paste the link into an email or a message. On the right the button says Send it to someone, with the same words under it.](log/v166-the-end-says-link-copied-once.jpg) |

### Version 167

- **The stars keep clear of the player.** The night skies behind the home page's top, the
  make page and a reel's page keep their stars off the words (`data-quiet`, with room round
  them), but not off the players over them. At 1366 x 650 with the biggest letters, a star
  stood just over the home page's player, between its frame and the bar at the top of the
  page, and two showed dim through its shadow, like specks on the frame (Maureen's marker,
  round 50); on a 320 phone, stars a few pixels from the frame round the make page's player
  and My notes looked like dust in its narrow margins (Dev's). Now the stars keep the same
  room round every player and My notes as round words (`FRAMED` in `site/js/scenery.js`). The
  home page's dawn still glows only below the words, not below the player, so it is where it
  was. And an element marked to be kept plain but hidden no longer leaves a plain patch where
  the page's top left is. Counted in screenshots, the light pixels between 8 and 36 pixels out
  from the frame: round the home page's player at 1366 x 650 with the biggest letters, 88
  before and none after; round the make page's at 320, 32 and none. `scripts/site-fit.js` and
  `scripts/site-press.js` on the home page, the make page and a reel's page at 320, 390 and
  1280: all well.

| Before (left) and after (right): at the top, the home page's player at 1366 x 650 with the biggest letters; at the foot, the make page's My notes on a 320 phone |
| --- |
| ![Four crops of a framed player over a starry night sky. On the left, small stars stand just over the top of the frame and beside it, and two grey specks show at its right edge in its shadow; at the foot, single stars sit a few pixels from the frame in the narrow dark margins either side. On the right the same, with the sky plain all round each frame.](log/v167-the-stars-keep-clear-of-the-player.jpg) |

### Version 168

- **The full-screen key is there while it waits.** On a phone's player the button to fill the
  screen sits under the picture, at the end of the bar that shows where you are (Version 121
  made that bar as tall from the start, so nothing under it moves once a reel is ready). While
  a reel was made the button was not there, and the bar ran the width of the picture; once the
  reel could be played the button joined it and the bar grew shorter, 260 pixels to 216 at
  320, just as it filled to its end (Dev's marker, round 50). Now the button is in its place
  from the start, off, faded as the four keys under the words are while a reel is made, and it
  comes on with them. Over a bigger player's picture it still comes only once the reel can be
  played, as it moves nothing there. Logged every 100 ms at 320 x 700 from the moment the page
  opens until after it is ready: the bar 216 pixels and the button at 242 throughout, off and
  then on. `scripts/site-fit.js` and `scripts/site-press.js` on a reel's page while it is made
  and once it is ready, at 320, 390 and 1280: all well.

| A reel being made on a 320 phone, just before and once it can be played: before (top), the bar runs the width of the picture, then grows shorter as the button to fill the screen joins it; after (foot), the button is there from the start, off, and the bar is the same length throughout |
| --- |
| ![Four crops of a phone's player. Top row: Reelie over a sign saying Recording, with a gold bar under the picture the whole width; then the reel's title picture with Play, and the bar shorter, with a square button at its end. Foot row: the same first picture with the bar ending at a faded square button; then the title picture with the bar the same length and the button bright.](log/v168-the-full-screen-key-is-there-while-it-waits.jpg) |

### Version 169

- **The Send button whole on a laptop.** The player on a reel's page is as big as leaves all of
  it on the screen: its picture, its words and its keys. The row under it was left out, and
  that row has Send it to someone, the way to share a reel. So on every laptop the foot of the
  screen cut through it: by 4 to 8 pixels at 1280 x 800, 1366 x 768, 1440 x 900 and 1536 x 864,
  and by 36 where a reel's words take two lines (two of the six examples at 1280 x 800, and the
  page of a reel being made, which keeps room for two). Then only the top 20 pixels of Send
  showed (round 50, steps 4 and 5). The page now leaves room for that row too, with the words
  on two lines. Where the screen's height sizes the player, the room above it is 1.75rem (28
  pixels), not 45. The rest comes from the player, which is a tenth narrower on a laptop: 632
  pixels wide at 1280 x 800, not 703, and 575 at 1366 x 768, not 646. The make page, with no
  row under its player, keeps its size. Measured on all six examples' pages at the four
  laptops: Send ends 21 pixels over the foot of the screen at worst, and 52 where every line
  takes one. The same on the page of a reel being made, where Send keeps its place before it
  shows. `scripts/site-fit.js` and `scripts/site-press.js` on a reel's page, ready and being
  made, and on the make page, at 320, 390, 1280 and 1366 x 650 with the biggest letters: all
  well, at all 27 settings.

| The offside rule's page at 1280 x 800: before (left), Send it to someone and Keep it on this computer are cut by the foot of the screen; after (right), the player is a little smaller and higher, and both buttons are whole |
| --- |
| ![Two pictures of a reel's page on a laptop: the player with My notes beside it, under a night sky. On the left, only the top edges of a gold button and a cream one show at the foot. On the right, the player is a little smaller and both buttons, Send it to someone and Keep it on this computer, are whole above the foot.](log/v169-the-send-button-whole-on-a-laptop.jpg) |

### Version 170

- **One gold Play at a time.** Before a reel is first played, a big Play stands over its
  picture, and the keys under the words have a Play of their own, in gold too, as the main
  key. On a phone's first screen they were one over the other: two gold buttons that say Play,
  which read as two different things to press (Sam's marker, round 50, Land's Polish). While
  the big Play is over the picture, the key under it is now plain, as Back and Next are. Once
  the reel plays, the big Play goes and the key, now Pause, is gold again. The same happens at
  the end of a reel on a page with no end card of its own, where the big Play says Play again.
  Checked on the home page at 390: plain before Play, gold with Pause while playing and with
  Play once paused, and gold with Again at the end, where the page's own end card takes the
  big Play's place. `scripts/site-fit.js` and `scripts/site-press.js` on the home page, a reel's
  page and the make page at 320, 390, 1280 and 1366 x 650 with the biggest letters: all well.

| The home page's player on a 390 phone before a reel is played: before (left), the Play over the picture and the Play under the words are both gold; after (right), the one under the words is plain, as the keys beside it are |
| --- |
| ![Two pictures of the home page's player on a phone: a title card saying Pixel Reel with a big gold Play button over it, and under the words four keys, Back, Play, Next and Sound on. On the left the Play key is gold; on the right it is navy like the other three.](log/v170-one-gold-play-at-a-time.jpg) |

### Version 171

- **What it is, straight after the reel.** A new visitor walked the flow this time (Jo, in
  the flow skill): on an Android phone, sent a reel's link in a family chat with no words, then
  making one of their own. What Pixel Reel is ("Made with Pixel Reel. Want one of your own?
  Pixel Reel turns anything wordy into a short cartoon like this one. It is free.") came first
  on the fifth screen, after every scene of the reel, which took three and a half
  screens (Jo's marker, Understand, Clear 3). It now comes straight after the reel and the row
  under it, before the scenes: on the second screen of a phone (1.5 screens down at 412 x 915,
  1.6 at 390, 2.1 at 320, 1.5 at 1280 x 800). The same on an example's own page
  (`/watch/<name>`). Whoever made the reel still does not see it, so their reel's scenes come
  straight after it, as before. `scripts/site-fit.js` and `scripts/site-press.js` on a shared
  reel's page and an example's page at 320, 390, 1280 and 1366 x 650 with the biggest letters:
  all well.

| A shared reel's page on a 412 phone, one screen down from where its link opens: before (left), the scenes of the reel come next, under On one page; after (right), what made it comes next, Made with Pixel Reel, Want one of your own? |
| --- |
| ![Two pictures of a phone's screen under a reel: Make it simpler and Make it shorter, and the line saying only people with this link can watch, then a cream part of the page. On the left the cream part is headed On one page, Why the sky is blue, with Print it and the first scene's picture. On the right it is headed Made with Pixel Reel, Want one of your own?, with Make a pixel reel and See what it is.](log/v171-what-it-is-straight-after-the-reel.jpg) |

### Version 172

- **One of your own, at the end of a reel you were sent.** At the end of a reel, what the page
  offers lies over its last picture: "The end." and Send it to someone. That is right for
  whoever made it, but Jo, sent a reel by a relative, was offered only to send it on, and on a
  phone the gold Send under the reel was on the same screen (Jo's marker, round 57: "nothing in
  the frame offers Jo their own; the only way is the bar's Make a reel"). Whoever was sent a
  reel is now offered one of their own there instead: "The end." and Make a pixel reel, which
  goes where "Want one of your own?" under the reel goes, in its words (Add Pixel Reel to
  Claude where the service does not make reels itself). Whoever made it, as the page already
  knows by the reel's key on their device, is offered Send it to someone, as before. Checked at
  412 x 915 as an Android phone: at the end of a reel opened from its link on a device that
  never made it, The end., Make a pixel reel and nothing else in the end card, and one Send on
  the screen, the one under the reel. At the end of one made on that device, The end., Send it
  to someone and the room for what it says. `scripts/site-fit.js` and `scripts/site-press.js`
  on a shared reel's page at 320, 390, 1280 and 1366 x 650 with the biggest letters: all well.

| The end of a reel someone was sent, on a 412 phone: before (left), the end card offers Send it to someone, as the gold button under the reel does; after (right), it offers Make a pixel reel, and the only Send is the one under the reel |
| --- |
| ![Two pictures of a phone at the end of the reel Why the sky is blue. Over its last picture, The end. On the left, under it a gold button, Send it to someone, and another lower down the screen under My notes. On the right the button over the picture says Make a pixel reel, and Send it to someone is only lower down.](log/v172-one-of-your-own-at-the-end.jpg) |

### Version 173

- **That is your reel.** At the end of the first reel Jo made, the end card said "The end." and
  Send it to someone, as it does at the end of any reel: nothing said the reel was theirs (Jo's
  marker, round 57, Watch their own, Clear and Delight 4). The home page's own reel ends "That
  is Pixel Reel."; a reel's page now ends "That is your reel." for whoever made it (as the page
  knows by the reel's key on their device), and still "The end." for whoever was sent it.
  Checked by making a reel on a device that never made one and going on to its end, at 412 x
  915 as an Android phone, 320 x 700 and 1280 x 800: one line at each. At 320 the end card lies
  over the picture and the words under it, as it did with "The end." (190 pixels high either
  way, over a picture 146 high).

| The end of a reel made on a 412 phone, seen on that phone: before (left, the gas meter reel), "The end."; after (right, the offside rule), "That is your reel." |
| --- |
| ![Two pictures of a phone at the end of a reel, over its last picture a line of gold pixel words and a gold button, Send it to someone. On the left the words say The end. On the right they say That is your reel.](log/v173-that-is-your-reel.jpg) |

### Version 174

- **Take off my list.** Your reels has two kinds of reel: one made on this device, which can
  be deleted for good, and one only opened here, sent by someone else, which can be taken off
  the list and no more. Under the first the key said Delete, and under the second Remove, with
  nothing to say why they differ (Jo's marker, round 57, Come back). The second now says what
  it does: Take off my list, in the voice of the site's other buttons (Make my reel), and it
  still asks "Take it off your list?" first. Delete is as it was, under a reel marked Made by
  you. Checked on Your reels with one of each at 320 and 412: Rename and Take off my list on
  one line, 120 to 262 pixels across.

| Your reels on a 412 phone with a reel made there and one sent: before (left), Remove under the one sent; after (right), Take off my list |
| --- |
| ![Two pictures of Your reels on a phone, each with two reels, one marked Made by you with Rename and Delete under it, and Why the sky is blue, marked Sent to you. On the left the keys under Why the sky is blue are Rename and Remove; on the right, Rename and Take off my list.](log/v174-take-off-my-list.jpg) |

### Version 175

- **Press Play to watch it.** The moment a reel made while its page was open can be played,
  the words under the picture said "It is ready. Press Play to hear it." Jo was on a bus with
  the sound off, and the moment was flat (Jo's marker, round 57, Wait: "Press Play to hear it
  assumes the sound is on"; "Nothing like Your reel is ready"). It now says "Your reel is ready.
  Press Play to watch it.", as the site says "Watch it." It is said only on a page that was open
  while the reel was made, which is whoever asked for it. The page keeps room for the longest of
  the words it may say while it waits (56 letters), and this is 43, so nothing moves: from the
  moment the page opened until after it was ready, the keys under the words stayed at 463 pixels
  down at 320 x 700, 515 at 412 x 915, and 665 at 390 x 844 with the biggest letters.

| A reel's page on a 412 phone the moment the reel can be played: before (left), "It is ready. Press Play to hear it."; after (right), "Your reel is ready. Press Play to watch it." |
| --- |
| ![Two pictures of a reel's first picture with a big Play button over it, on a phone. Under the reel's name, on the left the words say It is ready. Press Play to hear it. On the right they say Your reel is ready. Press Play to watch it.](log/v175-press-play-to-watch-it.jpg) |

### Version 176

- **Make a simpler one. Make a shorter one.** Under a reel, "Too much to take in?" offered
  Make it simpler and Make it shorter (Version 23). Either one writes a new reel with a page of
  its own, and the reel on the page stays as it is. But "it" read as this reel, and Jo had been
  sent it: they "sit on someone else's reel, and nothing says whether they change the sender's
  reel or make Jo a new one" (Jo's marker, round 57, Understand and Watch what they were sent,
  Jargon 4). They now say Make a simpler one and Make a shorter one. Each is still on one line
  in its button: checked with `scripts/site-fit.js` and `scripts/site-press.js` on a reel's page
  at 320, 390, 1280 and 1366 x 650.

| Under a reel on a 412 phone: before (left), Make it simpler and Make it shorter; after (right), Make a simpler one and Make a shorter one |
| --- |
| ![Two pictures of the part under a reel on a phone: the words Too much to take in?, two teal buttons and a line saying only people with this link can watch. On the left the buttons say Make it simpler and Make it shorter; on the right, Make a simpler one and Make a shorter one.](log/v176-a-simpler-one.jpg) |

### Version 177

- **The letter and the reel side by side.** On the home page, The idea shows the same letter
  two ways: read it, and watch it. Side by side, the letter stopped at 27rem and the player
  beside it went on, so at 1280 the two captions under them were 134 pixels apart ("Three
  pages of this" high up, "The same letter, as a pixel reel" under the player's keys). The two
  sides now share three rows, a heading, a picture and a caption, as the cards in a row do
  (Version 118's `.person`): the letter is as tall as the player, with its words going on under
  its fade, and the two captions start on one line. Measured from their tops: the same at 990,
  1280, 1366 and 1920, with the biggest letters at 1280 (where the player's name takes two
  lines) and on Dark paper. One over the other (under 60rem: a phone, or one on its side) it is
  as before, the letter 19rem high. `scripts/site-fit.js` and `scripts/site-press.js` say all
  well on the home page at 320, 390, 1280 and 1366 x 650.

| The idea at 1280 x 880: before (left), the letter shorter than the player and its caption high up; after (right), the two the same height and their captions on one line |
| --- |
| ![Two pictures of the home page's two ways: 1, Read it, a dense pension letter; 2, Or watch it, a player with a big Play button over a pixel letter. On the left the letter ends well above the player's keys, and its caption, Three pages of this, sits about a third of the way up the player. On the right the letter reaches the foot of the player, and the two captions start on the same line under them.](log/v177-two-ways-side-by-side.jpg) |

### Version 178

- **On a phone, the way to Claude is under the gold button, not beside it in size.** Under the
  home page's reel, and again at its foot ("Right then. Your turn."), Make a pixel reel now and
  Add Pixel Reel to Claude go one over the other on a phone, both the width of the screen and
  both big: 64 pixels high, in 20 pixel words. So the way to Claude read as just as much the
  thing to do as the gold button (the scorecard, Understand, Polish). On a phone it is now a
  button of the usual size, 56 pixels high in 18 pixel words, as Watch this whole page under it
  is, and the gold one stays big. On a computer, where the two make a pair, both stay as big as
  each other. With the biggest letters at 320 both take two lines, the gold one still the
  bigger. `scripts/site-fit.js` and `scripts/site-press.js` say all well on the home page at
  320, 390 and 1280.

| The top of the home page under its reel, on a 390 phone: before (left), the cream Add Pixel Reel to Claude as big as the gold Make a pixel reel now; after (right), a size smaller |
| --- |
| ![Two pictures of three buttons on a phone, one over the other: a gold Make a pixel reel now, a cream Add Pixel Reel to Claude, and under the words Free. Nothing to sign up for, a teal Watch this whole page. On the left the cream button is as tall as the gold one, its words as big. On the right it is shorter, its words smaller, the size of the teal one.](log/v178-the-way-to-claude-under-the-gold.jpg) |

### Version 179

- **A poster's Play in its foot, clear of its picture.** Every poster with a reel to play has a
  small gold Play (Version 153), in the top corner of its picture. Round 65's markers for
  Priya, Sam and Lee each found it over the picture: on the gas meter's last red numbers, and
  on the offside pitch's goal. Where a poster has room (17rem across or more: the home page's
  examples on a computer or a tablet, and Your reels), the Play is now in its foot, on the line
  that says what kind of reel it is and how long, where it covers nothing: that line keeps room
  at its right for it, and is at least as tall as it is, so it never reaches up into the name
  over it (on Your reels, where the name is straight over that line, it did). On a phone's
  small posters, two across, there is no room beside that line, and the Play stays in the
  picture's corner. `scripts/site-fit.js` and `scripts/site-press.js` say all well on the home
  page at 320, 390, 1280 and 1366 x 650; Your reels was looked at with two reels at 390 and
  1280.

| The home page's examples at 1280 x 800: before (left), each Play in the top corner of the picture, over the gas meter and the offside pitch; after (right), each in the poster's foot, beside its kind and length |
| --- |
| ![Two pictures of six posters, three across, each a picture over a name and a line such as A chore 39 seconds. On the left a small gold Play stands in the top right corner of every picture, over the gas meter's last digits and the corner of the football pitch. On the right the pictures are whole, and the gold Play stands at the right end of each poster's last line.](log/v179-play-in-the-posters-foot.jpg) |

### Version 180

- **The frame stays put when Make my reel is pressed.** The make page and a reel's own page
  have the same frame round the player and My notes, but the make page's was wider: a reel's
  page keeps room under its player for a row of buttons (Send it to someone first, Version
  169), and the make page, which has no such row, kept less and so had a bigger player. Make
  my reel opens a reel's own page, so the frame narrowed and moved in as the visitor's reel
  began: 931 to 860 pixels across at 1536 x 730, and 1055 to 984 at 1280 x 800 (round 65's
  markers for Priya and Lee; Maureen gets lost when the screen changes shape under her). Now
  every page with a player keeps the one room, so the make page's frame is the size of the
  reel's, measured equal at 1280 x 800, 1536 x 730, 1366 x 650 and 1920 x 1080 (at the last
  two it already was: the player is as narrow as it goes on a short screen, and as wide as it
  goes on a tall one). Phones are as they were. `scripts/site-fit.js` says all well on the
  make page and a reel's page at 320, 390, 1280, 1366 x 650 and 1536 x 730, and
  `scripts/site-press.js` on the home page, the make page and a reel's page at 1280.

| The make page (left) and the reel's page that Make my reel opens (right), at 1280 x 800, with the reel page's frame drawn across both as dashed lines: before (top), the make page's frame stands out past them on both sides; after (bottom), it lines up with them |
| --- |
| ![Four pictures of the site at night, two to a row. Each shows a frame holding a pixel player on the left and a My notes column on the right. In the top row the left frame is wider than the right one, and two dashed gold lines, at the right one's edges, cross inside the left frame's border. In the bottom row both frames sit exactly between the dashed lines.](log/v180-the-frame-stays-put.jpg) |

### Version 181

- **Make my reel lines up with the box over it.** My notes' line to write in has a cream frame
  drawn round the outside of it, and the line stands in from the column's sides by the frame's
  width, so the frame's outer edge is the column's. Make my reel filled the column, and its
  dark edge is drawn round the outside of it too, so that edge stood out 4 pixels past the
  frame at each side (round 65's marker for Priya, at 1280 x 800). Now the button stands in as
  the line does, as a whole-width button does everywhere else on the site, and the two edges
  are one above the other: measured equal at 1280 x 800 and 390 x 844, and the same for Make
  my next reel beside a reel. `scripts/site-fit.js` says all well on the make page and a
  reel's page at 320, 390, 1280, 1366 x 650 and 1536 x 730, and `scripts/site-press.js` on
  both at 1280.

| The line to write in and Make my reel under it, on the make page at 1280 x 800 (left) and 390 x 844 (right), drawn at twice the size: before (top), the button's dark edge stands out past the line's cream frame at both sides; after (bottom), the two edges line up |
| --- |
| ![Four close pictures of a dark blue panel. In each, a box with a cream frame, a paperclip, the words Add a note and a microphone, and under it a blue button that says Make my reel. In the top two the button's black edge reaches a little further left and right than the cream frame. In the bottom two the black edge and the cream frame end at the same place on both sides.](log/v181-make-my-reel-under-the-box.jpg) |

### Version 182

- **Try one gives way to a question being written.** On the make page, My notes offers things
  to try just above its line, until a note, a photo or a PDF goes in. Beside the player, where
  the panel is as tall as the player and no taller, a long question typed into the line grew
  it up into their room, and squeezed them into a strip that scrolled, with the browser's grey
  scrollbar beside its one visible thing to try (round 65's marker for Lee, at 1536 x 730:
  measured, the line grew to 240 pixels, and the strip held one and a half of the four). Now,
  beside the player, they give way while words are being written in the line, unseen but
  keeping their room as they do for a note, so nothing else moves, and the line grows up into
  it. Emptied, the line has them back; one already ticked stays. Under the player (a phone) the
  panel grows with the line and squeezes nothing, so they stay there, as they were. Checked by
  typing and emptying the line with keys at 1536 x 730, 1366 x 650 with the biggest letters,
  and 390 x 844.

| My notes on the make page at 1536 x 730 with a long question typed in, before (left): the things to try squeezed into a strip with a grey scrollbar over the line; after (right): they have given way, and the line has the room |
| --- |
| ![Two pictures of the dark blue My notes panel. On the left, under the heading, Try one and a single suggestion, Why do cats knead blankets?, sit in a short box with a grey scrollbar, just above a tall box of typed words about an energy bill. On the right the suggestions are gone, leaving plain room under the heading, and the same box of typed words sits above Make my reel.](log/v182-try-one-gives-way.jpg) |

### Version 183

- **No grey scrollbar in My notes.** My notes' list of notes has always had its scrollbar in
  the panel's own colours, cream on night, as its frames are. Its line to write in and its
  things to try did not, so a long question typed into the line (it grows to 240 pixels, then
  scrolls) brought up the browser's grey scrollbar on white, the only one on the page (round
  65's marker for Lee). Now everything that scrolls in My notes has the cream on night one.
  Looked at with a long question typed in at 1536 x 730 and 390 x 844;
  `scripts/site-fit.js` and `scripts/site-press.js` say all well on the make page at both.

| My notes' line with a long question typed in, at 1536 x 730 (left) and 390 x 844 (right), drawn at twice the size: before (top), a grey scrollbar on white down its right side; after (bottom), a cream one on the line's own night blue |
| --- |
| ![Four close pictures of a dark box of typed words about an energy bill, with a paperclip at the bottom left and an arrow key at the bottom right. In the top two a light grey scrollbar on a white strip runs down beside the words. In the bottom two the strip is the box's own dark blue and the bar is cream.](log/v183-cream-scrollbar-in-the-line.jpg) |

### Version 184

- **On a phone, the buttons under a reel end where its frame does.** On a phone each button is
  a row wide, less 8 pixels for its dark edge. Under a reel that left them 8 pixels out past
  the right edge of the frame round the reel and My notes, since the frame stands 16 pixels in
  at its right (room for its shadow) and 8 at its left (round 65's marker for Dev). Now the
  buttons under the player (Send it to someone, Keep it on this phone, Make another reel, Make
  a simpler one and Make a shorter one, and the make page's Add Pixel Reel to Claude where the
  site cannot make a reel itself) are the frame's width, from its left: measured edge to edge
  with it at 320 x 700, 390 x 844 and 412 x 915. On a computer they are as they were.
  `scripts/site-fit.js` says all well on a reel's page and the make page at 320, 390 and 1280,
  and `scripts/site-press.js` on a reel's page at 390.

| Under a reel's player and My notes on a 390 x 844 phone, drawn at twice the size: before (left), Send it to someone and the buttons under it stand out past the frame's right edge; after (right), they end with it |
| --- |
| ![Two pictures of the foot of a dark blue panel framed in cream, with a gold Send it to someone button and two cream buttons, Keep it on this computer and Make another reel, stacked under it. On the left each button reaches a little further right than the cream frame above it. On the right both sides of every button line up with the frame.](log/v184-buttons-end-with-the-frame.jpg) |

### Version 185

- **The end names the reel.** When a reel ends, the end lies over its picture (That is your
  reel., or The end., and what to do next), but under the picture the last scene's number,
  name and words stayed, about a picture that had gone (round 65's marker for Priya: "at the
  end the words under the picture are still the last scene's"). Now the end names the reel
  there, as before it starts, and shows no scene's words; their room is kept, so nothing
  under them moves (measured: the keys stay at 627 at 1280 x 800 and at 472 at 390 x 844).
  Back from the end goes to the last scene, which the end no longer names (it went past it, to
  the one before), and from a scene to the one before, as it did: the Back key, the left arrow
  and a phone's own back button alike. `scripts/site-press.js` says all well on the home page
  and a reel's page, and `scripts/site-fit.js` on a reel's page, at 390 and 1280.

| The end of a reel at 1280 x 800, before (left): under That is your reel., the last scene's name, 6. And sunsets?, and its words; after (right): the reel's own name, Why the sky is blue, and nothing else |
| --- |
| ![Two pictures of a pixel player at the end of a reel. In both, a dark picture says That is your reel. over a gold Send it to someone button, and under it a full gold bar, the time 0:42 / 0:42 and the keys Back, Again, Next and Sound on. On the left the caption reads 6. And sunsets? and At sunset the light goes the long way round, and the blue gets lost. On the right it reads only Why the sky is blue.](log/v185-the-end-names-the-reel.jpg) |

### Version 186

- **A poster on paper casts a paper shadow.** Posters mostly stand in the night (the home
  page's examples, the reels after an example, the reels kept for no internet), and cast a dark
  night shadow there. On Your reels they stand on the cream paper, where every other card casts
  a soft one, and theirs was a dark grey block beside them (round 65's marker for Priya). Now a
  poster on Your reels casts the paper cards' shadow colour; in the night it is as it was.
  Looked at on Your reels with two reels at 1280 x 800.

| Your reels at 1280 x 800 with two reels, before (left): a dark grey shadow behind each poster; after (right): a soft beige one, as the page's other cards have |
| --- |
| ![Four posters on a cream page, two before and two after: each a pixel picture (a sun with a rainbow, a house and a question mark) over a dark blue foot with its name, Made by you, Kept until 8 January and a small gold Play. Behind the two on the left lies a hard dark grey shadow; behind the two on the right, a pale beige one.](log/v186-a-paper-shadow-on-paper.jpg) |

### Version 187

- **A poster's foot lines up with its name.** At a poster's foot are what kind of reel it is
  and how long; where any poster in a row has no room for both on one line, each puts its
  length under its kind (Version 166's `.meta-under`). Beside the Play the foot is centred in
  the Play's height, a rule written for one line, and on the two it centred the pair across
  instead: "A chore" and "39 seconds" stood 62 to 87 pixels in from the name above them on
  every example on the home page, and 41 pixels on Your reels, with the biggest letters at
  1366 x 650 (round 74's marker for Maureen). Now the pair stands at the name's edge and is
  centred in the Play's height. Measured on the home page and Your reels at 1366 x 650,
  1280 x 800, 1920 x 1080, 390 x 844 and 320 x 700, at each letter size: every kind and length
  starts where its name does. `scripts/site-fit.js` says all well on both pages, and
  `scripts/site-press.js` on the home page, at 390 and 1280.

| The home page's examples at 1366 x 650 with the biggest letters, before (left): under each name, "A chore" and "39 seconds" stand well in from it; after (right): they start where the name does |
| --- |
| ![Four pixel posters on a dark page, two before and two after: a gas meter's counter and a pink piggy bank, each over a dark blue foot with its name (How to read your gas meter, Your pension letter, in plain words), then a teal kind (A chore, A letter), its length (39 seconds, 41 seconds) and a small gold Play at the right. On the left the kind and length sit about a third of the way across, under the middle of the name; on the right they start at the name's left edge.](log/v187-a-poster-foot-at-its-name.jpg) |

### Version 188

- **On a phone, a step's number keeps clear of the screen's edge.** A numbered card (How it
  works on the home page, and every scene on a reel's own page, under Every scene) has its
  number in a gold square over its top left corner, hung 16 pixels out above it and 16 to its
  left. On a computer that is in the page's wide margin. On a phone the margin is 18 pixels,
  so the square's dark edge stood 2 pixels from the screen's edge (round 65's marker for Dev,
  and round 75's for Jo, sent a reel on a 412 phone). Now on a phone the square stands over
  the card's top, flush with its left edge, like a tab: its edge is the card's, 18 pixels in.
  It covers 16 pixels more of the picture's corner, sky in each of the scenes looked at.
  Measured at 320 x 700, 390 x 844 and 412 x 915 on the home page and a reel's page; on a
  computer it is as it was.

| How it works on the home page (left pair) and a reel's Every scene (right pair) on a 390 x 844 phone, before (first of each pair): the gold 1 hangs out to 2 pixels from the screen's edge; after (second): it stands flush with its card's left edge |
| --- |
| ![Four pictures of the top of a numbered card on a phone, each with its left side at the screen's edge. In the first and third, a gold square with a 1 in it hangs over the card's top left corner, its dark edge almost touching the screen's edge. In the second and fourth, the same square sits on the card's top, its left side in line with the card's, leaving the same cream margin as the card has. The first pair's card says Ask for a reel; the second pair's shows THE SKY, Why is it blue?, and says The sky.](log/v188-a-step-number-clear-of-the-edge.jpg) |

### Version 189

- **On a phone, a reel's frame takes the room its shadow leaves.** The frame round a reel's
  player (and My notes) stands in from the column at its right and foot, as room for its
  shadow. On a phone that shadow is 3 of the page's pixels, and the home page's player keeps 3
  for it, but a reel's own page kept a computer's 4, so on its dark band the frame and the
  buttons under it (Version 184) ended 8 pixels short of the column's right edge, and of the
  cream section's buttons under them, where the home page's end 4 short and their shadow fills
  the rest (round 75's marker for Jo, sent a reel on a 412 phone: "margins 18 left and 26
  right"). Now a reel's page keeps a phone's room, with My notes or without: the frame and its
  buttons end 4 pixels further right, as on the home page, measured at 320 x 700 and 412 x 915
  (at 412, 386 became 390, of 394). At 412 the wider frame lets the room kept for a scene's
  words take a line fewer, so the frame is 25 pixels shorter there; at 320 and 390 it is 2
  pixels taller, as its picture is a little wider. On a computer it is as it was.
  `scripts/site-fit.js` says all well on a reel's page and the make page at 320, 390 and 412,
  and `scripts/site-press.js` on a reel's page at 390.

| The right of a reel's page on a 412 x 915 phone, from the foot of the frame round the player and My notes to the cream section's first button, at twice the size: before (left), the frame and the buttons under it end well short of where the cream section's button does; after (right), nearer, as on the home page |
| --- |
| ![Two tall strips of the right of a phone's page, enlarged. At the top, the corner of a dark blue frame in cream with My notes' microphone key and Make my next reel, then a gold button, a cream one and two teal ones on a dark band, then a cream band with a gold button at its foot. On the left the dark band's things end 8 pixels further in than the cream band's gold button; on the right, 4.](log/v189-the-frame-ends-with-the-column.jpg) |

### Version 190

- **Under a reel, what Send did has its room from the start.** On a computer, Send it to
  someone under a reel copies its link, says Link copied itself, and says what to do next on a
  line under the buttons: "Now paste the link into an email or a message." That line came only
  then, and moved Too much to take in?, its buttons and the small print 35 pixels down, under
  the visitor's eyes, though the foot's own rule says room is kept so nothing below jumps
  (round 75's marker for Jo). Now the line keeps its room, as the end card's Send's does
  (Version 141's `data-room`): the words are there unseen until they are said, so nothing moves
  when they are. Keep it on this computer's words ("Kept on this computer. It will play with no
  internet.") have that room while Send has said nothing, so pressing Keep moves nothing either
  where the buttons stay on one row. A phone hands the link to its own way of sending and says
  nothing, so there no room is kept, as before. Measured at 1280 x 800, 1920 x 1080, 800 x 700
  and 390 x 844: Send moved what is under it 35 pixels and now moves nothing; Keep moved it 35
  at 1280 and now nothing. Where the column is narrow (1536 x 730, 1366 x 650), pressing Keep
  still moves it 45 pixels, as Remove it from this computer is wider than Keep it on this
  computer and pushes Make another reel to a second row: left for its own change.
  `scripts/site-fit.js` says all well on a reel's page at 320, 390 and 1280, and
  `scripts/site-press.js` at 390 and 1280.

| The foot of a reel's page at 1280 x 800, before the change (top) and after (bottom), before Send is pressed (left) and just after (right): at the top, Now paste the link comes in and Too much to take in? moves down; at the bottom, its line is there all along and nothing moves |
| --- |
| ![Four pictures of the buttons under a reel on a dark page: a gold Send it to someone, a cream Keep it on this computer and Make another reel, then Too much to take in? with two teal buttons, Make a simpler one and Make a shorter one, and the small print. On the right of each pair the gold button says Link copied and gold words under the buttons say Now paste the link into an email or a message. In the top pair Too much to take in? is lower on the right than on the left; in the bottom pair it is at the same height in both, with a little more room under the buttons on the left.](log/v190-room-for-what-send-did.jpg) |

### Version 191

- **Keep it keeps its width.** Pressed, Keep it on this computer becomes Remove it from this
  computer, which was 54 pixels wider (360 to 306). Where a reel's column is narrow (1536 x 730,
  1366 x 650) that pushed Make another reel to a row of its own, and Too much to take in?, its
  buttons and the small print 45 pixels down (80 before Version 190), under the visitor's eyes;
  taking it off brought them back up. It now says Take it off this computer, in the plainer
  words of keeping (as wide as Keep it on this computer in Lexend: 306 pixels each), and it
  holds both of its labels in one place, the one not said unseen (as the player's keys do with
  Play and Pause, and Sound on and off), so it is always as wide as the wider, in any letters
  and at any size, and a screen reader hears only the one shown. What it says when it has, under
  it, is Taken off this computer. A page kept from before, without the two, has them made by
  its script. Measured at 1536 x 730, 1366 x 650 and 1280 x 800: keeping it and taking it off
  move nothing. On a phone each button is a row wide, so nothing beside it could move; under it,
  "Taken off this phone." is a line shorter than "Kept on this phone. It will play with no
  internet.", as before. `scripts/site-fit.js` says all well on a reel's page at 320, 390 and
  1280, and `scripts/site-press.js` at 390.

| The foot of a reel's page at 1536 x 730, before the change (top) and after (bottom), before Keep is pressed (left) and just after (right): at the top, Remove it from this computer pushes Make another reel to a second row and everything under it down; at the bottom, Take it off this computer is as wide as Keep it was, and nothing moves |
| --- |
| ![Four pictures of the buttons under a reel on a dark page: a gold Send it to someone, cream Keep it on this computer and Make another reel, then Too much to take in? with two teal buttons and the small print. Top right, the second button says Remove it from this computer, Make another reel has gone down to a row of its own beside gold words, Kept on this computer. It will play with no internet., and everything under it is lower. Bottom right, the second button says Take it off this computer, Make another reel is still beside it, the gold words are on the line under them, and nothing under them has moved.](log/v191-keep-it-keeps-its-width.jpg) |

### Version 192

- **Play without a dark box.** The big Play button wore a dark halo 20 pixels wide, so it
  would stand out on a busy picture (Version 88 took it off a reel that opens on its title).
  On any other first picture it lay over the reel's own picture as a dark box: on the pension
  letter, the letter showed bright above and below it and grey beside it, and at a reel's end
  it dimmed the last picture round Play again the same way. Play already stands clear of any
  picture by its own edge, 4 pixels of near black round its gold, as every button on the site
  does, so the halo is gone, and the picture round Play is the picture. Looked at on the home
  page's letter and the letter's own page at 412 and 1280, and at the end of the letter on the
  home page. `scripts/site-fit.js` says all well on the home page and a reel's page at 320, 390
  and 1280, and `scripts/site-press.js` on the home page at 390.

| The home page's letter at 1280 (top) and the letter's own page on a 412 phone (bottom, at 1.6 times), before (left) and after (right) |
| --- |
| ![Four pictures of a reel's first picture, a letter on a starry blue sky with a gold Play button over its middle and a label, ONCE A YEAR, under it. On the left, a dark box round Play greys the letter beside it, and the letter shows bright above and below the box. On the right, there is no box: the letter is bright all round Play, whose own black edge keeps it clear.](log/v192-play-without-a-dark-box.jpg) |

### Version 193

- **The frame stays put whatever was asked.** Version 180 made the make page's frame as wide
  as the reel's page that Make my reel opens, but not as tall, and it still grew as the page
  changed (round 80, Lee): a reel's page keeps room under its picture for all it may say
  while the reel is made, and for two lines, where the make page's player kept room for its
  own words only, so at 1280 x 800 and 1920 x 1080 the frame grew 31 pixels with any question;
  and while it is made, a reel's page shows what was asked for under the picture, its first 60
  letters, which on two lines took a line more than the room it keeps for a reel's name, so
  with a long question it grew 38 pixels at 1536 x 730 and 1366 x 650 (69 at 1280 x 800). At
  1536 x 730 that put the row under the frame, Send it to someone first, under the foot of the
  screen. Now the make page's player keeps, out of sight, all that a reel's page may say while
  it waits, read by any of the narrators, and two lines (only where My notes stands beside it:
  on a narrower screen it stands over the make page's player and under a reel's, so the page
  changes shape anyway), and what was asked for goes under the picture in the room a long
  name keeps, cut at a word if it needs more: "My energy bill has gone up…". The page's
  heading has it whole, to 60 letters, as before. A name cut short no longer ends on a joining
  word or a comma ("gone up and…", "makes no sense to…"). Measured on the make page, as the
  reel's page opened and once it could be played, with a short question and with Lee's long
  one, at 1920 x 1080, 1536 x 730, 1366 x 650, 1280 x 800 and 1024 x 768: the frame, the
  player's buttons and the Add a note box do not move, and at 1536 x 730 the row under the
  frame is whole (its foot at 709 of 730). Phones and the biggest letters are as they were.
  `scripts/site-fit.js` says all well on the make page and a reel's page at 320, 390, 1280 and
  1536 x 730, and `scripts/site-press.js` on both at 1280.

| The make page with Lee's question typed in (left) and the reel's page Make my reel opens (right), at 1536 x 730, with the make page's frame's foot drawn across both as a dashed line: before (top), the frame grows past it, and what was asked takes two lines under the picture; after (bottom), it ends on the line, and what was asked takes one |
| --- |
| ![Four pictures of a frame holding a pixel player and a My notes column. On the left of each row the make page: a title card, MAKE A REEL, and a long question about an energy bill typed into the box. On the right, the reel being written: Reelie and WRITING over a starry sky. Top right, the gold words under the picture take two lines, "My energy bill has gone up and the letter makes no sense to...", and the frame's foot is below the dashed line, with the switched-off buttons across it. Bottom right, the words take one line, "My energy bill has gone up...", and the frame ends on the dashed line.](log/v193-the-frame-stays-put-whatever-was-asked.jpg) |

### Version 194

- **A part of the page starts under the bar.** The bar's How it works, Examples and Questions
  took the page to that part with the room kept over anything brought into sight, 6rem, which
  is more than the bar: a strip of the part before it showed between them, 20 pixels at 1536 x
  730 and 27 to 38 on a phone or with bigger letters (round 80, Lee: "a 20 px strip of the
  previous section's colour sits under the bar"). Now `boot.js`, which fits the bar on one row
  before the page is drawn, says how tall it is then (`--bar`), and a part a link leads to
  starts right under the bar and its shadow; anything else brought into sight keeps its room.
  And on a 320 phone, a page opened at one of its parts from another page ended 31 pixels too
  low even so: the browser took it there as the page was read, and then the home page's player
  over it woke and kept a line more for its names. So a page opened at a part (not one opened
  again, or gone back to) brings it back under the bar whenever it changes size, until it has
  settled or whoever opened it moves (`holdPart`, menu.js). Measured on the home page, opened
  at How it works, Examples and Questions from the make page, at 320, 390, 412, 1280 x 800 and
  1536 x 730, and with bigger letters at 1366 x 650, 1280 x 800 and 390: each starts within
  half a pixel of the bar's foot, as it does from the bar on the home page and from the menu on
  a phone; a page opened again after scrolling stays where it was. `scripts/site-fit.js` says
  all well on the home page, the make page and a reel's page at 320, 390 and 1280, and
  `scripts/site-press.js` on the home page at 390 and 1280.

| Questions, opened from the bar on another page, at 1536 x 730 (left) and on a 320 phone (right), before the change (top) and after (bottom): at the top a band of the section before it, a darker cream, shows under the bar, on the phone with the foot of that section's button in it; at the bottom Questions starts right under the bar |
| --- |
| ![Four pictures of the top of the home page under its dark bar. Top row: under the bar a band of darker cream, the end of the section before, and then the lighter cream of Questions, with its gold QUESTIONS tag and its heading, The ones people ask most.; on the phone the band holds the grey foot of a button. Bottom row: the lighter cream of Questions starts right under the bar.](log/v194-a-part-starts-under-the-bar.jpg) |

### Version 195

- **A question's + and - alike, in the middle of their box.** An open question's mark was a
  hyphen, in the pixel letters a stub 8 pixels wide where the + of a closed one is 13 across
  (round 80, Lee: "a thin hyphen-like '-' ... much lighter than the '+'"). It is now the pixel
  letters' own minus sign, which is the +'s crossbar exactly: 13 by 3, on its line. And both
  sat 3.5 pixels low in their 36-pixel box, 15 over them and 8 under, as the pixel letters stand
  on their line 0.1em under the middle of their own; the box now lifts them 0.1em, on a line
  short enough to be lifted, so it scales with the letters. Measured at 1536 x 730 and 390 (12
  over and 11 under the +), on a 320 phone and with the biggest letters at 1366 x 650 (centred to
  a pixel). `scripts/site-fit.js` says all well on the home page at 320, 390 and 1280, and
  `scripts/site-press.js` at 390.

| Questions at 1536 x 730, before the change (top) and after (bottom), with the open question's mark and a closed one's three times as big on the right |
| --- |
| ![Two pairs of question cards, "Does it cost anything?" open, with "No. It is free." under it, and "Do I need Claude?" closed. Each has a square on its right, teal with a mark for the open one and gold with a + for the closed one. In the top pair, shown three times as big beside it, the teal square holds a short dash, narrower than the +, and both marks sit low in their squares. In the bottom pair the dash is as wide as the +'s crossbar, and both are in the middle.](log/v195-a-question-mark-in-its-box.jpg) |

### Version 196

- **The row under a reel clear of its frame's shadow.** Send it to someone, Keep it and Make
  another reel stood right on the foot of the shadow the frame round the player and My notes
  casts, its dark band running into their dark edges, 16 pixels from the frame's cream line to
  their colour where they stand 20 apart from each other (round 80, Lee: "the row under a reel
  stands 18 pixels under its frame, near its shadow"). The frame keeps 16 pixels under it for
  that shadow, and the row asked for 1rem over it; margins one over the other fall together, so
  the row's margin added nothing. It is now 1.25rem: the row stands 20 pixels under the cream
  line, as far as its buttons stand apart, with a strip of the night between the shadow and their
  edges. The page's room for the player is as it was, so the frame keeps its size: at 1536 x 730
  the room was made to leave that row on the first screen with a reel's words on two lines, and
  on an example's page the foot of Send it to someone now rests on the screen's last row of
  pixels, 4 lower than it did. Measured on a made reel's page and an example's at 1536 x 730,
  1366 x 650, 1280 x 800, 1920 x 1080, 390 and 320 (20 at each), and every example's page at
  1536 x 730, 1280 x 800, 1440 x 760 and 1600 x 780 (the row whole on the first screen).
  `scripts/site-fit.js` says all well on both at 320, 390 and 1280, and `scripts/site-press.js`
  on the home page at 390 and 1280.

| A made reel's page at 1536 x 730, before the change (top) and after (bottom), with the frame's foot and Send it to someone four times as big on the right |
| --- |
| ![Two strips of a reel's page on the night background: the foot of the frame round the player and My notes, cream-lined, and under it a row of three buttons, Send it to someone in gold, then Keep it on this computer and Make another reel in cream. In the top strip the buttons start just under the frame, and in the close-up the frame's dark shadow runs straight into the gold button's dark edge. In the bottom strip the row stands a little lower, and in the close-up a band of night lies between the shadow and the button.](log/v196-the-row-under-a-reel-clear-of-its-shadow.jpg) |

### Version 197

- **Rename at the card's edge.** On Your reels, Rename and Delete under a reel's card stood 8
  pixels in from the card's left edge as it is seen, from the heading over it and from Make
  another reel under it, which all start at one line (round 80, Lee: "Rename sits 7 pixels in
  from its card's edge"). The card's frame, a cream line and a dark one, is drawn 8 pixels
  outside its own edge, and its keys started at that own edge, inside the frame. They now have
  no margin to the sides, so they start where the frame does: Rename and Delete, the box Rename
  opens (now as wide as the card as it is seen, not 16 pixels less), its Save, and Delete's
  question and gold Yes, whose own edge a button's margin already puts on the line. Measured at
  1536 x 730, 1280 x 800, 390 and 320, and with the biggest letters at 1366 x 650 and 390:
  every one starts on the heading's line. `scripts/site-fit.js` says all well on Your reels at
  320, 390 and 1280, and `scripts/site-press.js` on the home page at 390.

| Your reels at 1536 x 730, a red line where the heading starts: before the change and after, then the same with Rename pressed, before and after |
| --- |
| ![Four views of Your reels, each with the heading "Your reels", a reel's card, "How to read your gas meter", and a thin red line down the left where the heading starts. In the first, Rename and Delete under the card start a little right of the line, where the card's frame and Make another reel start on it. In the second, Rename starts on the line. In the third, Rename has opened a box with the reel's name in it, set in from the card's edges, with Save and Cancel under it; in the fourth, the box is as wide as the card and Save's edge is on the line.](log/v197-rename-at-the-cards-edge.jpg) |

### Version 198

- **What My notes says moves nothing.** Beside the player, where My notes is as tall as the
  player and no taller, whatever it said ("Pixel Reel cannot watch a video", "Note removed.",
  "One moment." as a reel is asked for, the microphone's troubles) went under Make my reel and
  took its room from the notes above, so the line and the button just pressed went up: 108
  pixels at 1280 x 800 and 1536 x 730 with a YouTube link, 125 with the biggest letters at 1366
  x 650, where the words themselves went under the foot of the screen, and a line's height on
  every Make my reel (round 85, Priya: "the box and Make my reel jump up 108 pixels"). There it
  now stands over the line, in the room the notes leave, so "paste it here" points down at the
  box it means, and nothing that was pressed moves. Under the player (a phone) the panel grows
  downwards, so there it stays under the button, where it moved nothing, and the page reads it
  in that order everywhere. Measured with a YouTube link at 1280 x 800, 1536 x 730, 1920 x 1080
  and 390, with the biggest letters at 1366 x 650, and with Note removed. on a reel's page:
  the line and the button stay to the pixel. `scripts/site-fit.js` says all well on the make page
  and an example's at 320, 390 and 1280, and `scripts/site-press.js` on the home page at 390 and
  1280.

| My notes on the make page at 1280 x 800, a red line at Make my reel's top: a long YouTube link typed in, then pressed before the change, then pressed after it |
| --- |
| ![Three views of the My notes panel on the night blue. In the first, a long YouTube link fills the line and Make my reel sits under it, its top on a thin red line. In the second, after pressing, the line and Make my reel have jumped up well off the red line and gold words under the button say "Pixel Reel cannot watch a video. If it has a transcript, copy that and paste it here." In the third, the same words stand over the line instead, and the line and Make my reel are where they were, the button's top on the red line.](log/v198-what-my-notes-says-moves-nothing.jpg) |

### Version 199

- **The full screen key's lines are the bar's.** On a phone (any player under 31rem across)
  the full screen key stands at the end of the bar under the picture, which is made as tall as
  the key for it, with its cream lines inside it. The key kept the lines it has over a picture,
  drawn outside it, so they stood 4 pixels over and under the bar's: a step at each end where
  the two met. And while a reel was made, the key, off, was dimmed lines and all, so the bar's
  line went grey along it (round 86, Sam: "its box is 4 points taller than the scene bar at top
  and bottom"). There its lines over and under it are now inside it, on the bar's own, and when
  it is off only its picture is dimmed, as a key's words are. Counted in pixels at 390 and 320,
  on the home page, the make page and a reel's page, ready and while a reel is made: the key's
  lines are the bar's rows, cream. On a computer, and on a full screen, the key over the
  picture's corner is as it was. `scripts/site-fit.js` says all well on the home page, the make
  page and an example's at 320, 390 and 1280, and `scripts/site-press.js` on the home page at
  390.

| The bar under a reel's picture on a 390 phone, four times as big: before the change (top) and after (bottom), while the reel is made (left) and once it is ready (right) |
| --- |
| ![Four close-ups of a dark bar with cream lines over and under it, ending in a square key with a full screen mark. In the top pair the key's own cream lines stand a little higher and lower than the bar's, a step at each end, and on the left, while the reel is made, the key's lines are grey. In the bottom pair the bar's lines run straight on over and under the key, cream on both, and on the left only the key's mark is dimmed.](log/v199-the-full-screen-keys-lines-are-the-bars.jpg) |

### Version 200

- **The home page's buttons end with its player.** On a phone the home page's three buttons
  under its player, Make a pixel reel now, Add Pixel Reel to Claude and Watch this whole page,
  each a row wide less the usual 4 pixels a side, ended 4 pixels right of the player's cream
  frame, which keeps 12 pixels at its right for its shadow (round 86, Sam: "the three big buttons
  end at 368 points, but the player's cream frame above them ends at 364"). Under a reel on its
  own page the buttons already end where its frame does (Version 184), and now the home page's
  do too, with the same rule. Measured at 320, 390 and 412, and with the biggest letters at
  390: every button under a player ends on its frame, on the home page and a reel's.
  `scripts/site-fit.js` says all well on the home page at 320, 390, 412 and 1280, through every
  Make it comfy setting, and `scripts/site-press.js` at 390.

| The home page on a 390 phone, under its player, with a red line down its frame's right edge and the right edges three times as big beside each: before the change (left) and after (right) |
| --- |
| ![Two views of the foot of the home page's player on the night blue, its cream frame round the Back, Play, Next and Sound on keys, and under it a gold Make a pixel reel now and a cream Add Pixel Reel to Claude, then the small words "Free. Nothing to sign up for." In the left view the two buttons run a little past a thin red line down the frame's right edge; in the right view they end on it.](log/v200-the-home-pages-buttons-end-with-its-player.jpg) |

### Version 201

- **The sign over a reel being made keeps its width.** While a reel is written and recorded,
  its page shows Reelie over a gold sign, WRITING or RECORDING, whose dots come one at a time.
  The sign was sized to what it said, so it grew a dot wider with each and shrank back, and
  both its edges moved, 2 picture pixels a dot (round 86, Sam: "the WRITING tag changes width as
  its dots animate, so its edges jiggle"). It is now as wide as it is with all three dots, and
  its word stands where it does then, so only the dots come and go (`waitSign` in
  site/js/watch.js); with three, and still for anyone who asks for less movement, it is the sign
  it was. Sampled in the picture on a 390 phone while a reel was made: its gold ran 266 to 373,
  264 to 377 and 262 to 379 canvas pixels as its dots changed, and now 262 to 379 throughout.
  And a note left in watch.js when what it described moved to reels.js is gone.

| The sign with one, two and three dots, four times as big, before the change (top) and after (bottom), with red lines at the edges it has with three |
| --- |
| ![Two rows of three gold signs on the night, each reading WRITING with one, two or three dots. In the top row the sign is narrower with fewer dots, well inside the red lines with one, and only fills them with three. In the bottom row every sign fills the red lines, with WRITING in the same place and the dots filling in after it.](log/v201-the-sign-over-a-reel-being-made-keeps-its-width.jpg) |

### Version 202

- **The chip's words in its middle.** The teal chip at the top of the home page says "By
  invitation, for now. Hello." or, to someone coming back to reels of their own, "Welcome back.
  Your reels >", underlined. The pixel font keeps room above its capitals, and the chip kept
  more room above its words than below, so they sat 3 pixels low: 12 rows of teal over the
  capitals, and the "y" of By or the underline a pixel from its foot (round 86, Sam: "the
  underline sits 1pt from the chip's bottom edge, which reads as cramped"). The same at every
  width: the chip is one size in rem. Its padding is now 0.15rem above and 0.35rem below in
  place of 0.3rem and 0.2rem, so the capitals stand in its middle, 9 rows from its top, with 4
  clear under the "y" and the underline; the chip is as tall as it was, so nothing under it
  moves. Rows counted at 1280 x 800, 1536 x 730, 1366 x 650, 1920 x 1080, 390 and 320, and the
  headline under the chip measured where it was at each, with the biggest letters too.
  `scripts/site-fit.js` says all well on the home page at 1536 x 730, 1366 x 650, 1280, 390
  and 320, and `scripts/site-press.js` at 1280 and 390.

| The chip at 1536 x 730, three times as big, Welcome back (top) and By invitation (bottom): before the change (left) and after (right) |
| --- |
| ![Four teal chips on the night blue. On the left, Welcome back. Your reels, underlined, and By invitation, for now. Hello. sit low in their chips, the underline and the tail of the y almost on the chip's bottom edge. On the right the same words stand in the middle of the same chips, with clear teal under the underline and the y.](log/v202-the-chips-words-in-its-middle.jpg) |

### Version 203

- **The eyebrows' words in their middle.** Every section's heading has a tag over it in the
  pixel font and in capitals, gold on cream or teal on the night: THE IDEA, HOW IT WORKS, HELP,
  PRESS KIT, on the home page and eight other pages. It had the chip's old padding, more above its
  words than below, and the pixel font keeps room above its capitals, so they sat low: 12 rows
  of colour over them and 7 under at the usual size, 17 and 9 with the biggest letters (round
  90, Maureen: "its letters are 17 px from the top but 9 px from the foot"). It now has the
  chip's padding since Version 202, 0.15rem above and 0.35rem below, so its capitals stand in
  its middle, within a row, and it is as tall as it was, so nothing under it moves (the
  headings under twelve of them at the biggest letters stand within a fifth of a pixel of where
  they did, and the page is as long). Rows counted on every tag on the home page, Add it to
  Claude, the press kit and the phone page at 1280 x 800, and on the home page at 1366 x 650
  with the biggest letters. `scripts/site-fit.js` says all well on the home page and Add it to
  Claude at 1366 x 650, 1536 x 730 and 1280, and `scripts/site-press.js` at 1280.

| THE IDEA at 1366 x 650 with the biggest letters, four times as big: before the change (left) and after (right) |
| --- |
| ![Two gold tags with a dark edge on the cream, each reading THE IDEA in pixel capitals. On the left the letters sit low, with more gold over them than under; on the right they stand in the middle of the same tag.](log/v203-the-eyebrows-words-in-their-middle.jpg) |

### Version 204

- **The gold numbers in their squares.** The site numbers things in gold squares in the pixel
  font: the letter's 1 and 2 on the home page, the three steps of How it works, Add it to Claude's
  four, and every scene of a reel's scene list. Each square centred its line, and the pixel
  font keeps room above its digits, so they sat low by about a fifteenth of their size: in How
  it works 16 rows of gold over the digit and 10 under, 21 and 13 with the biggest letters; 2
  pixels low in the letter's squares and 3 and a half on Add it to Claude (round 90, Maureen,
  who found the same in the section tags, Version 203). Each now keeps 0.13em of room under its
  line, which lifts the digit by half as much, inside a square as big as it was, so nothing
  round it moves. Rows counted on every number on the home page, Add it to Claude and a reel's
  page at 1280 x 800, on the home page and Add it to Claude at 1366 x 650 with the biggest
  letters, and at 390: each digit within a row of its square's middle. `scripts/site-fit.js`
  says all well on the home page, Add it to Claude and a reel's page at 1366 x 650, 1536 x 730
  and 1280, and `scripts/site-press.js` at 1280.

| The letter's 1 (left pair) and the first step of How it works (right pair) at 1280 x 800, four times as big, before and after the change, a red line across each square's middle |
| --- |
| ![Four gold squares with a dark edge, each with the pixel digit 1. In the first and third, before, the digit sits below the red line through the square's middle; in the second and fourth, after, the line crosses the digit's middle.](log/v204-the-gold-numbers-in-their-squares.jpg) |

### Version 205

- **My notes' button on the keys' line.** On a computer My notes stands beside the player in
  one frame, and the foot of each is the frame's: the player's keys (Back, Play, Next, Sound
  on) at the left, and My notes' button, Make my next reel or Make my reel, at the right. The
  keys' cream edge stood 20 pixels over the frame's foot, and the button's dark edge 24: it
  kept 12 pixels under it, its lip and edge taking 8, so it stood 4 higher than the keys beside
  it (round 90, Maureen: "its foot is at y 418, the keys' foot at 422, in the same frame"). The
  same at every computer size, and 30 against 26 with the biggest letters. Beside the player
  it now keeps 8, so both stand 20 pixels over the frame's foot, 26 with the biggest letters;
  under the player, on a phone, with no keys beside it, it keeps its 12. Measured on a reel's
  page and the make page at 1024 x 768, 1280 x 800, 1366 x 650 (and with the biggest letters),
  1536 x 730 and 1920 x 1080. `scripts/site-fit.js` says all well on both at 1366 x 650,
  1536 x 730 and 1280, and `scripts/site-press.js` at 1280.

| The foot of a reel's frame at 1366 x 650, twice as big, the player's keys at the left and My notes' button at the right, a red line under the keys: before the change (top) and after (bottom) |
| --- |
| ![Two views of the dark frame's foot: at the left Sound on in its cream edge, at the right Make my next reel with its dark lip, a cream line down between them. In the top view the button's foot is 4 pixels over the red line the keys end on; in the bottom view both end on it.](log/v205-my-notes-button-on-the-keys-line.jpg) |

### Version 206

- **A player on paper casts a paper shadow.** Players mostly stand in the night (the home
  page's first, a reel's page, the make page) and cast a dark night shadow there. One stands on
  the cream paper: the home page's Or watch it, beside the letter it explains. Its shadow was
  still the night's, so on the cream it was a grey block (#73716c) beside the letter's beige
  sheets, where How it works' cards and the posters on Your reels cast a soft #d4d0c3 (round 90,
  Maureen: "two shadow colours on the same cream"). As a poster's since Version 186, the
  player's shadow is now its `--cast`, the night's, and on paper (`.ways .reel`) the paper
  cards' own; on a phone it is a pixel nearer, as before. Sampled beside it at 1280 x 800:
  #d4d0c3 on the cream, the same as the cards beside it, and on Make it comfy's blue and night
  papers the cards' own there; the players in the night cast what they did.
  `scripts/site-fit.js` says all well on the home page and a reel's page at 1366 x 650,
  1536 x 730 and 1280, and `scripts/site-press.js` at 1280.

| The home page's two ways at 1280 x 800, half size, the letter and Or watch it: before the change (top) and after (bottom) |
| --- |
| ![Two views of a pension letter on white paper and, beside it, the navy pixel player with its gold Play. In the top view the player casts a grey shadow on the cream page, darker than the beige sheets under the letter; in the bottom view its shadow is the same soft beige.](log/v206-a-player-on-paper-casts-a-paper-shadow.jpg) |

### Version 207

- **Words in a night band start at the edge that shows.** What is framed stands with its dark
  outer edge on the column: a button's face is 4 pixels in, its dark edge outside it, and so is a
  chip's and a tag's, and a frame's cream line stands outside its dark one. On paper that dark
  edge shows, and the words start with it (Version 197). On the night it hardly shows (#05080f on
  #0b1220), so there the words stood out 4 pixels past everything framed around them: the home
  page's headline, its words and "Free." past the chip and the gold buttons, Too much to take in?
  and the words under a reel past the frame and Send it to someone, and the same in Now showing,
  Your turn and an example's page (round 90, Maureen: "the buttons' coloured faces and the
  frame's cream line start at 108; only their near-invisible dark outlines reach 104"; round 94,
  Lee, the same in the hero). In a night band the words now start 4 pixels in, at the edge that
  shows: a heading or a paragraph there keeps 4 pixels at its start, but not the words in a
  frame, nor a line that holds a button, which stands on the column itself (Watch this whole
  page's line moves only its words, as its button wraps under them on a phone). Measured in every
  night band of the home page, a reel's page and an example's page at 1366 x 650, 1280 x 800 and
  390: every first word 4 pixels in, with every face and cream line beside it. The bands are as
  tall as they were at four computer sizes, so no line wrapped anew. `scripts/site-fit.js` says
  all well on the home page, a reel's page, an example's page and the make page at 1366 x 650,
  1536 x 730 and 1280, and `scripts/site-press.js` at 1280.

| The left of the home page's first screen at 1366 x 650, twice as big, a red line where the chip's and the buttons' faces start: before the change (left) and after (right) |
| --- |
| ![Two views of the hero's left edge on the night: the teal chip Welcome back, the big headline Watch it. Don't read it., the words under it, the gold and cream buttons and the small words Free. Nothing to sign up for. In the left view the headline, the words and Free start a little left of the red line the chip and the buttons start on; in the right view they all start on it.](log/v207-words-in-a-night-band-start-at-the-edge-that-shows.jpg) |

### Version 208

- **Your reels shows them from the first moment.** The page is written with its list hidden
  and "No reels yet." shown, and mine.js fills the list in from the browser's own storage once
  the scripts have run. So someone coming back with reels was first told they had none, with
  Make a pixel reel under it and the foot of the page a third of the way down, and then, 0.1
  to 0.35 seconds later on a phone (Fast 4G, a slow processor), the list arrived and pushed
  them 300 pixels down: a layout shift of 0.20 at 390 wide and at 1366. boot.js already says,
  before the page is drawn, whether the device has reels kept, so now the stylesheet shows
  the list from the first moment and not "No reels yet.", keeps a screen of room for it, and
  keeps Make another reel and the foot out of sight until the posters are in. Nothing is seen
  to move: the layout shift is 0 at both sizes. Where the list turns out to have none after
  all, mine.js takes the mark off, and "No reels yet." is shown as before.

| Your reels on a 390 phone with one reel kept: as first drawn before (left), "No reels yet." and the foot; as first drawn now (middle), the heading only; and once the list is in, both before and now (right) |
| --- |
| ![Three pictures of Your reels on a phone. On the left, Your reels, No reels yet., a gold Make a pixel reel button and the dark foot of the page. In the middle, Your reels and plain paper under it. On the right, Your reels with one poster, Why the sky is blue, Made by you, Kept until 5 January, Rename and Delete, Make another reel, and the foot.](log/v208-your-reels-from-the-first-moment.jpg) |

### Version 209

- **The menu's rows alike, in the biggest letters.** Each row of the menu has its picture,
  and its words beside it while their longest word has room there, or under it when it has
  not. With the biggest letters made for dyslexia, most spaced, on a 390 phone, "Examples"
  and "Questions" need 199 and 204 pixels and have 192, so they went under their pictures,
  while "Your reels", "Add to your phone" and "Make it comfy" stayed beside theirs, broken
  over two and three lines: the rows looked like two kinds of thing. Now the menu measures its
  rows as it opens (and if the window changes while it is open), and where any row's words go
  under its picture, every row's do, as posters line up their kind and length (Version 141).
  The words then have the row's whole width: "Your reels" and "Add to / your phone" take one
  and two lines, not two and three. Anywhere every row fits, nothing changes.

| The menu on a 390 phone, OpenDyslexic, biggest and most spaced, open on Your reels: before (left), Examples and Questions under their pictures, the rest beside theirs; after (middle), every row's words under its picture; and after on a 320 phone (right) |
| --- |
| ![Three pictures of the menu's rows in big spaced letters. On the left, Examples and Questions have their pictures above them, while Your reels, Add to your phone and Make it comfy have their pictures to the left and their words broken over two or three short lines. In the middle and on the right, every row has its picture above its words.](log/v209-menu-rows-alike.jpg) |

### Version 210

- **OpenDyslexic fits Make it comfy again.** On a 320 phone with the biggest, most spaced
  letters made for dyslexia, the chosen "OpenDyslexic", in bold, was 16 pixels wider than Make
  it comfy's panel, so the panel scrolled sideways, with a bar under it, and the button ran
  off its edge. On the narrowest phones (under 23.5rem) the choices' letters are now a touch
  smaller (1rem, from 1.125rem), as headings and scenes there already are: it fits with room
  for a scrollbar too (a computer at 400% zoom), in OpenDyslexic, Atkinson and Lexend, at 320
  and 360. Size's choices keep their own sizes.

| Make it comfy on a 320 phone, OpenDyslexic, biggest and most spaced: before (left), OpenDyslexic running off the edge and a bar to scroll sideways at the foot; after (right), it fits |
| --- |
| ![Two pictures of the Letters choices, Lexend, Atkinson and OpenDyslexic, chosen in gold, then Size. On the left, the gold OpenDyslexic button runs past the right edge of the panel and a sideways scrollbar shows at the foot. On the right, it ends inside the panel, with no sideways bar.](log/v210-opendyslexic-fits-make-it-comfy.jpg) |

### Version 211

- **The pictures over What is it?'s and Good to know's headings stand where their words do.**
  Each picture is a drawing 16 pixels square, and some drawings keep blank columns at their
  left or blank rows at their foot. The page stood the squares, not the drawings, on the
  words' line. So in What is it? the bulb started 3 pixels right of its heading and the paper
  6, and the tick, which keeps three blank rows under it, stood 6 pixels higher over its
  heading than the heart beside it (round 94, Lee). In Good to know the person started 6
  pixels in and the lock 3, and the lock and the heart stood 3 pixels higher than the rest.
  Now each drawing says how much blank it keeps (spriteSvg's `data-px-left` and
  `data-px-foot`), and on a computer or a tablet each of these pictures is moved by that much
  where it is seen, not where it takes room, so nothing round it moves. Every drawing starts
  on its heading's line and stands as far over it as the others: 12 pixels in What is it?
  and 14 in Good to know, the room the stylesheet gives them, so the bulb, the paper and the
  heart come 3 pixels nearer their headings. On a phone they sit beside their words, as
  before.

| What is it?'s four points at 1536 x 730, red lines down the left of each column, where its words start, and across under each row's first drawing: before (left), the bulb 3 pixels and the paper 6 right of the lines, and the tick 6 above the heart's line; after (right), all four on them |
| --- |
| ![Two views of four points on cream paper: a yellow bulb over One idea at a time, a sheet of paper over Big, plain words, a red heart over A warm voice and a green tick over You're in charge, with thin red lines down the left of each column and across under each row's first picture. On the left the bulb and the paper start a little right of their lines and the tick ends above the line under the heart; on the right every picture starts on its column's line and ends on its row's line.](log/v211-pictures-stand-where-their-words-do.jpg) |

### Version 212

- **My notes' scrollbars are square, with no arrows.** Since Version 183, whatever scrolls in
  My notes (the notes, the things to try, and a long question in the line) has its scrollbar
  in the panel's own colours, cream on night. But given only its colours the browser drew it
  its own way: a rounded pill with a loose triangle at each end, the lower one just beside
  the arrow key, in a panel where everything else is square pixels. Priya pasted in a long
  article (round 97), and the line showed it. Now, where the browser can draw it so (Chrome,
  Edge, Safari), it is a square cream bar 8 pixels wide, with no arrows, 4 pixels in from
  the frame at each end, and the line's words get 7 pixels more room. Where it cannot (Firefox), it keeps the colours alone, as before. Looked at with the
  article in the line and with twelve notes, at 1280 x 800.

| My notes' line at 1280 x 800 with a long article pasted in, twice as big: before (left), a rounded cream pill near the top and a small triangle at each end of the line's right side, the lower one beside the arrow key; after (right), a small square cream bar, a little in from the frame, and no triangles |
| --- |
| ![Two close pictures of a dark box of typed words about airlines selling more seats than a flight has, with a paperclip at the bottom left and a cream arrow key at the bottom right. On the left a rounded cream pill sits near the top of the box's right side, with a tiny cream triangle above it and another at the bottom beside the arrow key. On the right a small square cream bar sits a little below the box's top edge, with no triangles, and the words run a little wider.](log/v212-square-scrollbars-in-my-notes.jpg) |

### Version 213

- **The page's scrollbar is in the site's colours.** Down the right of every page, on a
  computer whose scrollbars stay in sight (Windows, Linux, or a Mac set to always show them),
  the browser drew its own: a light grey strip with a grey bar and an arrow at each end,
  bright beside the night of the bar, the make page and a reel's page (round 97, Priya). Now,
  where the browser can draw it so (Chrome, Edge, Safari), it is in the colours of the bar
  and the foot it runs between: night, with a square mist bar, the colour of the bar's links,
  4 pixels in from its sides and ends, cream under the mouse, and no arrows. It is as wide as
  the browser's own, 16 pixels, so it is as easy to take hold of. Where a browser cannot draw
  it so (Firefox) it takes the same two colours. Where colours are forced (a high contrast
  setting), it is the system's own, as before. A phone's, which shows only while scrolling,
  is untouched. `scripts/site-fit.js` says all well on the home page, the make page and Your
  reels at 1280 x 800 through all 27 settings, and `scripts/site-press.js` on the home page.

| The right edge of three pages at 1280 x 800, the last 120 pixels, in pairs: the home page, the make page and Your reels, each before (left of the pair), a light grey strip with a grey bar, and after (right of the pair), night with a narrow mist bar |
| --- |
| ![Six tall strips in three pairs, each the right-hand edge of a page with the Aa key at the top. In the left strip of each pair a white scrollbar runs down the page's edge with a grey bar and small arrows; in the right strip the edge is dark, the same night as the bar at the top, with a narrow pale blue-grey bar standing a little in from its edges. The third pair's page is cream paper between a dark bar and a dark foot, and there too the edge after is dark.](log/v213-the-page-scrollbar-in-the-sites-colours.jpg) |

### Version 214

- **The buttons at the top of the home page, one under the other, are one width.** Beside the
  reel, Make a pixel reel now and Add Pixel Reel to Claude share a row where they fit
  (Version 96), from about 1400 pixels wide. On a laptop (1280 and 1366 wide) they go one
  under the other, and each was as wide as its own words, as was Watch this whole page
  under them: three right edges, 293, 323 and 311 pixels wide (round 97, Priya). Now, one
  under the other, all three are as wide as the widest, one straight edge, and Watch this
  whole page goes under Rather not read the rest? with them, as it already did at 1280. Where
  they share a row, nothing moves: at 1440, 1536 and 1920 every part of the top of the page is
  where it was to the tenth of a pixel. Whether they fit is measured, not guessed: they need
  39.25rem in the usual letters and 37.125rem in Atkinson's (and four margins of 4 pixels),
  which the top of the page asks of its column as a container query; with more space between
  the letters, or in OpenDyslexic, they never fit beside the reel, so there they always go one
  under the other. With the biggest OpenDyslexic letters on a 980 wide screen, the three are
  as wide as the column and their words wrap inside them. At 1366 x 650 the top of the page is
  36 pixels taller, all below the first screen. Through all 27 Make it comfy settings at nine
  widths from 980 to 2560, every pair one under the other is one width, and none is wider than
  its column. `scripts/site-fit.js` says all well at 1280, 1366 and 1024 through all 27, and
  `scripts/site-press.js` at 1280. A phone's and a tablet's are untouched.

| Before (left) and after (right): the buttons at the top of the home page at 1280 x 800 (top), and at 1366 x 650 scrolled down (bottom) |
| --- |
| ![Four pictures of the left side of the top of the home page. In each, a gold Make a pixel reel now button, a cream Add Pixel Reel to Claude button, the words Free, nothing to sign up for, and Rather not read the rest? with a teal Watch this whole page button. On the left, before, the three buttons end at three different places, and in the lower picture the teal button stands beside its words. On the right, after, all three buttons are the same width, one under the other, the teal one under its words.](log/v214-the-top-buttons-one-edge.jpg) |

### Version 215

- **Reelie's Hello! keeps clear of the button over it.** At the foot of the top of the home
  page, Reelie says Hello! in a bubble over its head, which may stand in the room kept round
  the words but never on them. Its top could come right to the foot of the words' box, and a
  button's box takes in the room under it: at 1280 and 1366 wide, where Watch this whole page
  is the last thing in the box, the bubble stood 3 or 4 pixels under that box, 7 under the
  button's dark foot, as if stuck to it (round 97, Priya). Now a bubble keeps 3 of the
  scene's pixels (12 of the page's) under the words, or it stands beside Reelie's head, as it
  already did at 1024 wide, on a phone, and at the foot of the page. At 1440, 1536 and 1920,
  where it stood 16 to 20 pixels under them, and on a phone, it stands where it did; the
  same holds for the foot's Mmm? when Reelie is pressed there. `scripts/site-fit.js` says all
  well at 1280 and 1366 through all 27 settings, and `scripts/site-press.js` at 1280.

| Before (left) and after (right): the foot of the top of the home page at 1280 x 800 (top) and 1366 x 650 (bottom) |
| --- |
| ![Four pictures of Reelie, a round film reel with a smiling face, standing in the hills under a teal Watch this whole page button. On the left, before, its Hello! bubble stands over its head, almost touching the button's dark foot. On the right, after, the bubble stands beside its head, well clear of the button.](log/v215-reelies-hello-clear-of-the-button.jpg) |

### Version 216

- **On Add it to Claude, the steps' pictures end on the page's line.** Beside steps 1, 3 and
  4 is a picture from a reel, and beside step 2 a box like Claude's. Both are framed, with a
  margin of 4 pixels for their dark edge. The box fills its column less that margin, so its
  dark edge ends on the page's line, but each picture was as wide as the column, so its
  margin put its dark edge 8 pixels past the line and past the box's, at every computer size
  and every letter size (round 101, Maureen). Now a picture is as wide as the column less its
  two margins, as on a tablet already, so all four end on the line. Each picture is 8 pixels
  narrower and 4.5 shorter; the page is 4 to 9 pixels shorter. A tablet's and a phone's are
  untouched. `scripts/site-fit.js` says all well on the page at 1366 and 1280 through all 27
  settings.

| Before (left) and after (right): the pictures beside steps 1 and 2 on Add it to Claude at 1366 x 650 with the biggest letters, the page's right line drawn in red |
| --- |
| ![Two pictures, each of a dark picture of You, Claude and Pixel Reel joined by arrows above a cream box headed Add a connector. A thin red line marks the page's right edge. On the left, before, the dark picture's edge runs past the red line while the box's ends on it. On the right, after, both end on it.](log/v216-the-steps-pictures-on-the-line.jpg) |


### Version 217

- **The keyboard stays on the reel once it starts.** A reel's big Play goes as the reel
  starts, and the end's own Watch it again goes as it starts again. Pressed from the keyboard,
  each took the keyboard with it, leaving it on the page itself, so the next Space, the key
  that plays and pauses, scrolled the page instead: on a made reel's page at 1280 x 800 it
  went 616 pixels down while the reel played on out of sight (round 103, Priya with only the
  keyboard). The home page, the make page and an example's page did the same, 373 to 616
  pixels. Now the keyboard goes on to the Play key under the picture, without moving the page,
  so the next Space pauses the reel where it is. Pressed with a mouse or a finger, it goes
  there too, with no ring, as the browser rings only what the keyboard moved to (checked with
  a real mouse press). The player in a chat already played and paused on Space wherever the
  keyboard was, so it is unchanged. `scripts/site-fit.js` and `scripts/site-press.js` say all
  well at 1280 and 390.

| Before (left) and after (right): a made reel's page at 1280 x 800, after Tab to the big Play, Space, three seconds, and Space again |
| --- |
| ![Two pictures of a reel's page. On the left, before, the page has scrolled down past the reel: only the foot of its frame shows under the bar, with Send it to someone, Too much to take in? and the cream section below, and the reel is still playing out of sight. On the right, after, the page has not moved: the reel Why the sky is blue is paused on its third scene, Into the air, and its gold Play key under the picture has the keyboard's ring.](log/v217-the-keyboard-stays-on-the-reel.jpg) |

### Version 218

- **The keyboard's ring round the bar under a reel's picture shows.** With the keyboard on the
  bar (Where you are in the reel, whose arrow keys move through the reel), its ring was 4
  white pixels close round it, straight against the bar's own cream lines over and under it,
  so it showed only as those lines grown thicker: a fresh marker could not see it at 1280 x
  800 (round 103, Priya with only the keyboard). That close ring was the site's first
  version's. Now the ring stands 4 pixels clear over and under the bar, as round every key,
  and is cut where the bar ends, so on every page the frame's own lines close it: the player's
  sides, the line beside My notes, and on a phone the full screen key beside the bar. Over the
  bar, that key stands in front of the ring. Nothing moves, as a ring is drawn over what is
  round it. Seen on a made reel's page, the home page's two players, a reel over the page and
  full screen at 1280 x 800, with the biggest letters at 1366 x 650, and on a 390 phone.
  `scripts/site-fit.js` and `scripts/site-press.js` say all well at 1280 and 390.

| Before (top) and after (bottom): a made reel's page at 1280 x 800 with the keyboard on the bar under the picture, at twice the size |
| --- |
| ![Two pictures of the foot of a reel's picture, a bar of dark segments under it, and the reel's name, Why the sky is blue, under that. In the top one, before, a white line runs straight against each of the bar's cream lines, so they look like thicker cream lines. In the bottom one, after, a white line runs over and under the bar with a dark gap between it and the bar's cream lines, from the frame's left edge to its right.](log/v218-the-ring-round-the-bar-shows.jpg) |

### Version 219

- **On a phone, the captions under the two ways stand clear of the letter and the player.**
  The home page's Same letter. Two ways to take it in. shows a pension letter, then the same
  letter as a reel, each with a line under it. The letter's two sheets behind it are drawn as
  its shadows, 20 pixels under its foot, and the player's shadow is 12. Side by side on a
  computer each way is a grid, so the picture's margin and the caption's add up, and the
  caption stands 16 pixels under the last sheet and 20 under the player's shadow. One over the
  other, on a phone or a tablet, the two margins fell together, and Three pages of this. stood
  right on the last sheet's dark edge, 0 pixels clear, and The same letter, as a pixel reel. 8
  under the player's shadow (round 1 on a phone, Sam). Now each way is a grid at every width,
  so a phone's are spaced as a computer's: 16 and 20 clear, and the headings 24 and 28 over
  the letter and the player, as on a computer. The home page is 40 pixels longer on a phone;
  a computer's is unmoved. `scripts/site-fit.js` says all well at 320, 390 and 1280 through all
  27 settings, and `scripts/site-press.js` at 390.

| Before (left) and after (right): the foot of the letter (top) and of the player (bottom) and the line under each, on the home page at 390 x 844 |
| --- |
| ![Four pictures. At the top, a letter in small grey print with two sheets stacked behind it, each edged in dark blue, and under it the words Three pages of this. We made this one up, but you know the sort. On the left, before, the words touch the dark edge of the last sheet. On the right, after, a clear gap stands between them. At the bottom, the foot of a dark player with Back, Play, Next and Sound on keys, and under it The same letter, as a pixel reel. Press Play. On the left the words stand close under the player's shadow; on the right, further.](log/v219-the-captions-clear-of-the-letter.jpg) |

### Version 220

- **The skip link's ring is white, as the bar's are.** The first press of Tab on any page
  shows Skip to the main part, a gold link over the top of the bar. Its ring was the paper's
  dark blue (#1f4e9c), as the link stands outside the bar in the page, though it shows over
  the bar's night, where the blue hardly showed (round 103, Priya with only the keyboard).
  Every other ring in the bar is white, so it is white too, the same 4 pixels, 4 clear. The
  link and where it shows are as they were. `scripts/site-press.js` says all well at 1280 and
  390.

| Before (left) and after (right): the home page at 1280 x 800 after the first press of Tab, at twice the size |
| --- |
| ![Two pictures of a gold link, Skip to the main part, over the dark bar at the top of the page, beside How it works. On the left, before, a dark blue ring round it barely shows on the dark bar. On the right, after, the ring is white.](log/v220-the-skip-links-ring-white.jpg) |

### Version 221

- **On a phone, a poster's Play is in its foot, clear of its picture.** Each example's poster
  has a small gold Play, as a player has. Where a poster has room it stood in the poster's
  foot, beside what kind of reel it is and how long (Version 179), but on a phone's posters,
  two across, there was no room beside those, and it stayed in the picture's top corner, over
  the gas meter's last red number and against the pig's snout (round P1 on a phone, Sam; a
  fresh marker named both). Now it is in the foot on every poster: on a small one, only the
  last line, its length, stands beside it, as tall as it is, and the kind of reel stands over
  them both, as there is no room beside it for the longest, A good question. At 320, one
  poster across, the kind and length still share a line beside it. A poster's words now stand
  as far in from its left as the Play from its right, on a phone too, where the Play stood 6
  pixels further in than the words (Your reels). The posters on a phone are 15 pixels taller,
  and on a computer unmoved. Telling a length under its kind from one beside it
  (`site/js/posters.js`) now asks whether it starts under the other's foot, not only lower,
  as a part as tall as the Play starts higher than the words beside it. `scripts/site-fit.js`
  says all well at 320, 390 and 1280 through all 27 settings and on Your reels at 390, and
  `scripts/site-press.js` at 390.

| Before (left) and after (right): the first two examples' posters on the home page at 390 x 844 |
| --- |
| ![Two pictures of two posters side by side. Each poster has a picture, a gas meter on the left and a pink piggy bank on the right, a name under it, How to read your gas meter and Your pension letter, in plain words, then A chore and 39 seconds, A letter and 41 seconds. On the left, before, a small gold Play key stands in each picture's top right corner, over the meter's last red number and against the pig's snout. On the right, after, the pictures are whole and each Play key is in the poster's foot, beside 39 seconds and 41 seconds.](log/v221-the-play-in-a-small-posters-foot.jpg) |

### Version 222

- **Held on its side, a phone's buttons under a reel are one width.** On a phone held upright
  the buttons under a reel (Send it to someone, Keep it on this phone, Make another reel, and
  the two under Too much to take in?) are each a row wide. Held on its side the screen is
  short, so the player and the row under it are narrow, 32rem, too narrow for two buttons to
  share a line, and they went one under the other, each as wide as its words: five right edges
  under a frame in the middle of the screen, ending 229 to 263 pixels short of it (round P1 on
  a phone, Sam, 844 x 390; a fresh marker named it). Now, wherever that row is no wider than a
  phone's (under 40rem, measured on the row itself, so the letters' size counts), its buttons
  are a row wide and end where the frame does, as upright, at 844 x 390, 932 x 430 and 740 x
  360, and on an example's page too. A tablet's and a computer's rows, side by side, are as
  they were. `scripts/site-fit.js` says all well on a made reel's page at 844 sideways, 390
  and 1280 through all 27 settings, and on an example's page at 844, and `scripts/site-press.js`
  at 390.

| Before (left) and after (right): the buttons under a made reel on a phone held on its side, 844 x 390 |
| --- |
| ![Two pictures of the dark page under a reel. On the left, before, five buttons one under the other at the left of a narrow column, each as wide as its words: a gold Send it to someone, cream Keep it on this phone and Make another reel, then Too much to take in? and two teal buttons, Make a simpler one and Make a shorter one, their right edges all at different places. On the right, after, the same five buttons are each as wide as the column, their words in the middle, one straight edge down each side.](log/v222-sideways-the-buttons-one-width.jpg) |

### Version 223

- **On a phone, the menu and Make it comfy have no line down the screen's edge.** Both are
  panels at the right, over the page, with a 4 pixel line at their left between the two. On a
  phone each fills the screen, so there is no page beside it, and the line stood down the
  screen's left edge, a dark strip (a light one on Night paper) with nothing beside it, and the
  panel's words 4 pixels further from that edge than from the other (round P1 on a phone, Sam;
  a fresh marker named it). Now the line is there only where the screen is wider than the
  panel, worked out in the page's own letters as the panel's width is, so with the biggest
  letters a 430 phone's panels have none either, and a tablet's and a computer's keep theirs.
  Measured at 390, 430, 768 and 1280, and with the biggest letters at 430 and 768.
  `scripts/site-fit.js`, which opens both, says all well at 390 and 1280 through all 27
  settings, and `scripts/site-press.js` at 390.

| Before (left) and after (right): the menu open on a phone, 390 x 844 |
| --- |
| ![Two pictures of the top of the menu: the word Menu, a Close button, and rows for Home, marked You are here, and Make a pixel reel. On the left, before, a dark line runs down the screen's left edge. On the right, after, there is none, and the rows stand as far from the left edge as from the right.](log/v223-the-panels-edge-only-beside-the-page.jpg) |

### Version 224

- **High contrast keeps what the site's colours showed.** Where a screen's own high contrast
  is on (Windows' contrast themes), the browser puts the site's colours out for the system's,
  keeping pictures. Walked so for the first time, at 1366 x 650 with the biggest letters
  (round 106, Maureen), four things were lost or added, each measured there. Under a reel, the
  line kept unseen for what Send will say had the system's black behind it, an empty strip on
  the night's drawn sky: now nothing is drawn behind it. Make a pixel reel about this and
  Watch this whole page lost their reel's mark, drawn as a background, leaving a gap before
  their words: it is drawn in the buttons' own colour now. A reel's bar, empty before it
  plays, was a framed black strip with a cursor at its start, a box to type in: it now marks
  where each scene starts, half dark and half light, so the marks show on the black and on the
  highlight that fills it. And the made-up letter lost its paper and its sheets, so its words
  stopped mid-line in the black: it is framed, as the site's other panels are there, and its
  foot fades into the black. The site in its own colours is untouched. `scripts/site-fit.js`
  and `scripts/site-press.js` say all well at 1280 and 390.

| High contrast on, before (left) and after (right), at 1366 x 650 with the biggest letters: under a made reel, Watch this whole page, a reel's bar before it plays, and the foot of the letter |
| --- |
| ![Eight pictures in four pairs, white and yellow words on black. Under a reel: on the left an empty black strip lies between the buttons and Too much to take in?; on the right there is none. Watch this whole page: on the left a gap before the words; on the right a small reel's mark there. A reel's bar: on the left an empty black box with a white frame and a white line at its start; on the right the same bar marked off into scenes. The letter's foot: on the left its words stop mid-line with no edge; on the right it has a white frame and its last lines fade into the black.](log/v224-high-contrast-keeps-what-the-colours-showed.jpg) |

### Version 225

- **On a small phone, no caption or question to try ends with a word or two alone.** At 360
  wide, a common Android phone, the home page's reel said Press Play and Peter will explain.
  It takes a minute, with "or so." alone on a third line, and the make page's How does a plane
  stay left "up?" alone under it (round P1 on a phone; a fresh marker named the first). The
  browser's own "pretty" wrapping, which every paragraph has, keeps only one word off a line of
  its own, and only in some browsers. Now a reel's captions and the questions to try are
  balanced, as headings and posters' names are: Press Play and Peter / will explain. It takes /
  a minute or so., and How does a / plane stay up?. Balancing never adds a line, so the room a
  reel keeps for its tallest caption still holds. Every word Peter says, a paragraph rather
  than a caption, wraps as before. Measured at 320, 360, 375, 390 and 412 on both pages.
  `scripts/site-fit.js` says all well on both at 360 and 1280 through all 27 settings, and
  `scripts/site-press.js` on the home page at 390.

| Before (left) and after (right): the home page's reel caption (top) and the make page's questions to try (bottom) at 360 x 740 |
| --- |
| ![Four pictures. At the top, the caption under the home page's reel, What is Pixel Reel?: on the left, before, Press Play and Peter will / explain. It takes a minute / or so., with or so. alone on its line; on the right, after, Press Play and Peter / will explain. It takes / a minute or so. At the bottom, two questions to try, each with a gold plus: on the left, Why do cats knead / blankets? and How does a plane stay / up?, with up? alone; on the right, Why do cats / knead blankets? and How does a / plane stay up?](log/v225-no-word-alone-on-a-small-phone.jpg) |

### Version 226

- **In high contrast, the scenes run into the screen's own colour where the paper was.** The
  home page's hills and its last section's dusk are drawn to run on into the cream paper of
  the sections beside them: the nearest hill is the paper's colour, and the dusk starts from
  it. Where a screen's high contrast is on, the browser puts the paper out for the screen's
  own colour, but the drawing still took the site's cream (`--paper`, which a forced colour
  does not change), so the hills stood on a cream band about 50 pixels deep against the black,
  and the dusk started on a hard cream line under it (round 106, Maureen, 1366 x 650 with the
  biggest letters). Now, where colours are forced, the scenes take the screen's own colour
  (`Canvas`) for the paper, and draw again if the setting is turned on or off with the page
  open: in a dark theme the hills end on black and the dusk dithers up out of it, as each of
  its bands does into the next; in a light one both run into white. In the site's own colours
  nothing changes: the hills' foot is the same to the pixel. `scripts/site-fit.js` and
  `scripts/site-press.js` say all well at 1280 and 390.

| High contrast on, before (left) and after (right), at 1366 x 650: the foot of the hills in a dark theme, the top of the dusk in a dark theme, and the foot of the hills in a light one |
| --- |
| ![Six pictures in three pairs. Top: night hills with Reelie; on the left a cream band runs along their foot above the black section below; on the right the hills end straight on the black. Middle: a black section above a sunset; on the left the sunset starts on a hard cream line; on the right it dithers up out of the black into gold. Bottom: the same hills in a light theme; on the left a cream band above the white section; on the right they end on white.](log/v226-high-contrast-scenes-run-into-the-screen.jpg) |

### Version 227

- **A reel's page opens as its script will leave it.** Half a second after Make my reel, the
  reel's page opened looking ready to play: a black screen with Play over it, its four buttons
  on (Play lit) and the name Your reel; a quarter of a second later its script hid Play,
  switched the buttons off, drew Reelie and the WRITING sign, and put what was asked for in
  place of the name (round 108, Lee, 1536 x 730; a fresh marker caught it, and a trace of the
  page's first seconds showed it on every reel made). A reel made already did the opposite:
  Play, then for a moment the wait's picture with the buttons off while its script asked the
  service for the reel, then Play again. Now the service draws a reel's page as its script
  will leave it: one being made, or that could not be made, with no Play and its buttons off,
  the wait's sky behind the screen till Reelie is drawn on it, and the name a reel has while
  Claude writes it out of sight, for the script to put what was asked for there; and a reel
  made already looks ready to play from the first and stays so while it is asked for, with
  Play pressed meanwhile not lost but played as the reel comes, and the wait only if the
  service cannot hand it over. A trace of the first three seconds, before and after: the page
  being made went from ready to waiting, and now opens waiting; the page made already went
  ready, waiting, ready, and now opens ready once; with its play.json held back 1.5 seconds,
  Play pressed meanwhile plays as the reel comes (pressed before the page's script has woken,
  it does nothing, as before); with it blocked the page says it is trying to reach Pixel Reel.

| The page Make my reel opens, at 1536 x 730, before (top) and after (bottom): as it first shows (left), and a quarter of a second later, once its script has woken (right) |
| --- |
| ![Four pictures of a reel's page beside My notes. Top left, before: a black screen with a gold Play over it, the name Your reel, and the buttons Back, Play (gold), Next and Sound on lit. Top right, a moment later: Reelie under a WRITING sign, the question Why is my water bill higher... as its name, and the four buttons greyed. Bottom left, after: the screen the night blue of the wait's sky, no name, and the four buttons already greyed. Bottom right: Reelie and the question come into it, and nothing else changes.](log/v227-a-reels-page-opens-as-it-stands.jpg) |

### Version 228

- **On a phone on its side, a reel's keys in full screen stand clear of the bar and the
  screen's edge.** Held sideways in full screen, the words go beside the buttons under the
  picture, and the buttons' frames stood 4 pixels under the bar's and 4 over the foot of the
  screen, where a thumb, and on an iPhone the home bar, meets the glass; the key out of full
  screen stood 4 from the screen's right edge and 4 over the bar (round P1 on a phone). Now
  the keys have 12 pixels clear of the bar and of the foot, and more where a phone says its
  home bar needs it (`env(safe-area-inset-bottom)`, which the headless browser cannot show),
  and the key out of full screen stands 12 over the bar, its right edge in line with theirs.
  The picture gives up 16 pixels of height for it: 512 x 288 on a 390-tall phone, from 540 x
  304. The keys keep their 8 pixels at the right, since every pixel there is the words' when
  Make it comfy's letters are biggest: given 4 more, the words took another line at 740 x 360
  and the picture lost 30 pixels. Measured at 740 x 360, 844 x 390 and 932 x 430 with the
  usual letters and the biggest. `scripts/site-fit.js` says all well on a reel's page at 844
  and 740 wide, and `scripts/site-press.js` on the home page at 844 and 390.

| Before (left) and after (right): full screen on a phone held on its side, 844 x 390 |
| --- |
| ![Two pictures of the Gas Meter reel filling a phone's screen held sideways, its title card and a gold Play in the middle, a key with four corners at the right, a progress bar under it, and under that the words Sound will start. Use Next and Back any time. beside four keys, Back, Play, Next and Sound on. On the left, before, the keys' cream frames almost touch the bar above them and the screen's foot below, and the key with four corners almost touches the screen's right edge. On the right, after, the picture is a little smaller, and the keys have a clear band of dark above and below them; the key with four corners stands off the edge, in line with Sound on.](log/v228-full-screen-sideways-keys-off-the-edge.jpg) |

### Version 229

- **On a phone, Reelie says Hello! over its head, clear of the cottage.** At the foot of the
  top of the home page, Reelie's bubble goes over its head where it stands 3 of the scene's
  pixels (12 of the page's) under the words, and beside it where not (Version 215). In one
  column, from 320 to 844 wide, its head stood 18 or 19 of the scene's pixels under the words,
  where a bubble over it needs 22, so every bubble went beside it: Hello! stood on the
  cottage, its two lit windows peeking over the bubble's top, and a press's Press Play!, You
  rang? and Mind out. ran off the side of a 320 or 360 screen (round P1 on a phone; a fresh
  marker named the first). The chimney's smoke rose right up to Watch this whole page's foot.
  Now, on a screen up to 60rem wide, the top of the home page keeps 16 more pixels under its
  words, and every saying stands over Reelie's head, its tail on it, as the bubble first
  did (Version 8); the cottage stands clear of the widest of them, its chimney on the screen
  (it stood 62% of the way across under 600 wide, and 36% from there, as it still does from
  768 wide); and the smoke is gone before it comes within 3 of the scene's pixels of the
  words, as a bubble keeps, which at 1024 wide trims its last puff too. Measured at 320, 360, 390, 412, 600, 740, 768, 844 and 932 wide, and with
  the biggest letters and OpenDyslexic, which leave more room. `scripts/site-fit.js` says all
  well on the home page at 360, 390, 844 and 1280 through all 27 settings, and
  `scripts/site-press.js` at 390 and 1280.

| Before (left) and after (right): the foot of the top of the home page, Hello! at 360 x 740 (top), and Press Play! after two presses at 360 x 740 (middle) and 320 x 640 (bottom) |
| --- |
| ![Six pictures of Reelie, a round film reel with a smiling face, standing in the night hills under a teal Watch this whole page button. On the left, before: its bubble stands beside its head; Hello! covers a cottage whose two lit windows peek over the bubble's top, smoke rises to the button's foot, and Press Play! runs off the screen's right edge, at 320 cut to Press Pla. On the right, after: each bubble stands over Reelie's head with a tail pointing down at it, whole, and the cottage stands to the right with its two lit windows and a little smoke well under the button.](log/v229-reelies-hello-over-its-head-on-a-phone.jpg) |

### Version 230

- **What is under a reel is there from the first, and nothing under it moves as its page
  wakes.** Version 227 drew a reel's player as its script leaves it, but not what is under it
  (round 108, Lee, 1536 x 730; traced afterwards on every page with a player, at five computer
  sizes). As a made reel's page opened, what is under it came in four goes over half a second
  once its scripts had asked for the reel: Send, then Make another reel, Too much to take in?
  and the day it is deleted, then Keep it, between two that were there; the section under them
  moved down 169 pixels. At 1280 x 800 its words, drawn with their first line alone (the page
  holds none of the reel's own), grew a line as the script put them in, moving the buttons,
  Send and My notes' box 31 pixels down. On an example's page at 1536 x 730 and 1366 x 650,
  where the button to fill the screen sits under the picture, the script showed that button,
  the bar beside it grew 18 pixels, and Send came under it, at the foot of the first screen.
  Now the service draws what is under a made reel as far as it knows the reel is made (Send
  once it is written, Keep it on this device named as the script names it, the video, Too much
  to take in?, the day it is deleted), with room for the words of a scene's longest, as a page
  opened while it was made keeps, and the Play under the picture plain while the big one is
  over it. boot.js, which runs before the page is drawn, says that the scripts are on, so Send
  and the button to fill the screen are there from the first and are out of sight only without
  them; how Send will pass a link on, so the room for Now paste the link is kept from the
  first on a computer and not on a phone; and whether this device made the reel, so its maker
  has Make another reel from the first and not Want one of your own?. Traced before and after,
  at 1536 x 730, 1366 x 650, 1280 x 800, 1920 x 1080 and 390, for whoever made the reel (from
  the make page, and from the button for Chrome, with its key in the address) and whoever was
  sent it: from the first picture to the reel playing, nothing under the picture moves. What
  still comes with the script moves nothing: the reel's first picture, its length, the marks
  on the bar where each scene starts, and the microphone in My notes.

| A made reel's page at 1280 x 800 (top two rows) and an example's at 1536 x 730 (bottom two), before (first and third rows) and after: as the service draws it, its scripts held back (left), and once they have woken (right) |
| --- |
| ![Eight pictures of the bottom of a reel's player and what is under it. Top row, before: the page as drawn has the reel's name, one line of words, a gold Play key and no buttons under the player; once woken, the words have room for two lines, every key is plain, a length shows, My notes' box has moved down, and Send it to someone, Keep it on this computer and Make another reel have come under it. Second row, after: the page as drawn is already as it is once woken, with all three buttons under it. Third row, before: an example's player as drawn has a short bar under its picture, no button to fill the screen, a gold Play and nothing under it; once woken, the bar is taller with the button at its end, and Send it to someone has come under the player, everything moved down. Bottom row, after: the page as drawn is already as it is once woken.](log/v230-a-reels-page-opens-with-all-under-it.jpg) |

### Version 231

- **On a phone, a button's words on two lines are two halves.** A button whose words wrap
  on a phone left the last of them alone: at 360 wide, every Make a pixel reel about this on
  the home page, the Claude page, the app page and the privacy page put "this" on a line of
  its own; at the end of a reel, the next one to watch said Your pension letter, in plain /
  words; and at 320 Add Pixel Reel to your / phone, Open Claude and add / it and Send it to my
  / computer (round P1 on a phone). Version 225 balanced a reel's captions and the questions
  to try; now every button's words are balanced too: Make a pixel / reel about this, Your
  pension letter, / in plain words, Add Pixel Reel / to your phone. Balancing never adds a
  line and never changes a button's size, so a button on one line is as it was. Hear
  Charles, two words in a narrow card at 360, still goes one over the other. Every wrapped
  button found on the home, make, Claude, app, privacy and press pages and an example's page,
  at 320, 360, 390 and 844 x 390 (none wraps on the make and press pages, an example's page or
  sideways), and measured again after on the four pages that have them. `scripts/site-fit.js` says all well on the home page at 320 and 360, the Claude
  page at 320, the app page at 360 and an example's page at 390, through all 27 settings, and
  `scripts/site-press.js` on the home page at 390.

| Before (left) and after (right): the end of a reel at 390 x 844 (top), Make a pixel reel about this at 360 x 740 (middle), and Add Pixel Reel to your phone at 320 x 640 (bottom) |
| --- |
| ![Six pictures of buttons. Top: The end. Another? over a gold button; on the left, before, Your pension letter, in plain / words, with words alone on the second line; on the right, after, Your pension letter, / in plain words. Middle: a teal button with a play mark; before, Make a pixel reel about / this; after, Make a pixel / reel about this. Bottom: a gold button; before, Add Pixel Reel to your / phone; after, Add Pixel Reel / to your phone.](log/v231-a-buttons-words-in-two-halves.jpg) |

### Version 232

- **My notes' microphone is in the line from the first.** The microphone at the end of the
  line to write in came a moment after the page, once its script had found whether the browser
  can hear (round 108, Lee: on the make page and beside every made reel, at every size). Now
  boot.js, which runs before the page is drawn, finds it as notes.js will: the browser's own
  speech recognition, but in Brave, whose own does not work, or recording for the service to
  write down; and site.css shows the microphone from the start where it can hear, and where it
  would record, only on a page that says the service can write it down (`data-mic`). A test
  runs boot.js on six browsers' worth of what they have, Chrome's, Safari's, Brave's,
  Firefox's and none, and checks it says what notes.js will find. Pictured on the make page at
  1366 x 650 with its scripts held back, before and after; probed as Chrome (the microphone
  there from the first) and as Brave on a service that does not write speech down (out of
  sight from the first, as before once woken).

| My notes on the make page at 1366 x 650, before (top) and after (bottom): as the service draws it, its scripts held back (left), and once they have woken (right) |
| --- |
| ![Four pictures of the end of My notes: the last thing to try, How do bees make honey?, the line to write in, Add a note, with a paperclip at its start, and Make my reel under it. Top left, before, as drawn: no microphone at the end of the line. Top right, once woken: a microphone has come at its end. Bottom, after: the microphone is there in both.](log/v232-the-microphone-from-the-first.jpg) |

### Version 233

- **On a phone, no star stands beside the examples' posters.** The examples hang in the night
  sky of the cinema, whose stars keep 9 of the scene's pixels (36 of the page's) clear of the
  words and of what stands framed over a scene, the players and My notes, as stars a few pixels
  from a frame looked like specks of dust (round 50). The posters were not among them: on a
  phone, two across, stars stood in the 16-pixel strips between their frames and the screen's
  edge, a white one 4 pixels from a frame, and a twinkle showed half of itself in the 8-pixel
  gap between two, a grey notch a fresh marker took for a glitch (round P2 on a phone). Now
  the posters are framed as the players are, and no star comes within 36 pixels of one; on a
  phone that leaves their sides and the gaps between them plain night, and on a computer the
  sky round the heading and the margins keeps its stars. Held still (Make it comfy's motion
  off) at 390 and 360, and seen at 1280. `scripts/site-fit.js` says all well on the home page
  at 360, 390 and 1280 and on an example's page at 1280, through all 27 settings, and
  `scripts/site-press.js` on the home page at 390 and 1280.

| Before (left) and after (right): the examples on a phone, 390 x 844, held still |
| --- |
| ![Two pictures of six example posters, two across, each a framed picture over its name, its kind and its length with a small gold Play, on a night sky. On the left, before, a white star stands in the narrow dark strip at the left beside the gas meter's poster, another between the posters and the right edge, and a grey dot lower down at the right. On the right, after, those strips and the gaps between the posters are plain night.](log/v233-no-star-beside-a-poster.jpg) |

### Version 234

- **On a phone, a tapped button no longer stays lit.** A phone keeps `:hover` on whatever was
  last tapped, until something else is, and most of what lights under a mouse lit so on a phone
  too: once pressed, Keep it on this phone (then Take it off this phone) stood white beside the
  cream Make another reel under it, which a fresh marker took for two whites (round P2 on a
  phone), and a reel's Sound off stood a lighter blue than Back and Next, as if it were on. So
  could any button, the reel's other keys, its big Play and Full screen, Make it comfy's
  buttons on the home page, the menu's rows, the posters and the links. Each of those
  lights is now in `@media (hover: hover)`, as My notes' keys already were (a phone says it has
  no hover), and a test keeps every new one so. Nothing moved: each rule stands where it stood,
  so a mouse lights things as before. A poster is still lifted when come to by keyboard, and
  the page someone is on is still underlined in the foot. Tapped with a finger (touch events,
  as a phone sends them) at 390 x 844, before and after. Headless Chromium says it has no hover
  even at 1280, so a mouse was checked there with those rules unwrapped, as a computer reads
  them: buttons brighten, Next lights, a poster lifts 8 pixels. `scripts/site-fit.js` and
  `scripts/site-press.js` say all well on the home page and a made reel's page at 390 and 1280.

| Before (left) and after (right): tapped with a finger on a phone, 390 x 844 |
| --- |
| ![Four pictures in two pairs. Top: under a reel, a gold Send it to someone, then Take it off this phone, then Make another reel, then the words Kept on this phone. It will play with no internet. On the left, before, Take it off this phone, just pressed, is a whiter white than the cream Make another reel under it; on the right, after, both are the same cream. Bottom: a reel's keys, Back, a gold Pause, Next and Sound off. On the left, before, Sound off, just pressed, is a lighter blue than Back and Next; on the right, after, all three are the same blue.](log/v234-a-tap-leaves-no-light.jpg) |

### Version 235

- **On a phone, the words under a reel break between sentences, not after It nor before "it:".**
  At 390, while Claude wrote a reel, the line under its picture said "Claude is writing / it: 3
  scenes so far.", its "it:" torn from its verb, and once it was made the line under it said
  "Only people with this link can watch. It / is deleted on 8 January." (round P2 on a phone).
  More of the wait's words broke so at 390 or 360: "It is written. Peter / records it next.",
  "It is written. 12 / reels to record first.", "Peter is recording / it. Not long now.",
  "Trying to reach Pixel / Reel. One moment.", "being recorded. It / plays in a moment.". Now
  a few pairs of short words in them are joined by no-break spaces (`together` in
  `site/js/reels.js`): writing it:, recording it., Pixel Reel., It plays, a number and its
  scenes or reels, and a reader's name and records while that is 13 letters or fewer, as many
  as a line holds at the biggest letters on a 320 phone (a name may be a language's,
  Portuguese, and is then left to break). Every
  line of the wait was measured at 390, 360, and at 320 at the biggest letters and spacing in
  Lexend, OpenDyslexic and Atkinson: none runs past its edge. There a few take a line more
  ("Claude is / writing it: / 12 scenes / so far."), and the room kept for the wait does not
  grow, as the longest is still a scene's (six lines). The line under a made reel keeps each
  of its two sentences whole where it fits (`.whole`, an inline block each), so it is one line
  on a computer as before, and on a phone or held sideways breaks between them ("Only people
  with this link can watch. / It is deleted on 8 January." at 390, 412 and 844 wide; at 320
  three lines, as before). `scripts/site-fit.js` says all well on a made reel's page at 320,
  390, 844 sideways and 1280 at all 27 settings, and `scripts/site-press.js` on the home page
  at 390.

| Before (left) and after (right): a reel being written, and the line under it once made, on a phone, 390 x 844 |
| --- |
| ![Four pictures in two pairs. Top: under the picture of a reel being made, its name Why the sky is blue, and under it on the left, before, Claude is writing on one line and it: 5 scenes so far. on the next; on the right, after, Claude is writing it: on one line and 4 scenes so far. on the next. Bottom: under a made reel, on the left, before, Only people with this link can watch. It on one line and is deleted on 8 January. on the next; on the right, after, Only people with this link can watch. on one line and It is deleted on 8 January. on the next.](log/v235-whole-sentences-under-a-reel.jpg) |

### Version 236

- **Nothing under a reel moves as it plays and ends.** Under the picture stand the reel's
  name, then each scene's, with the time beside them, and the player keeps the room the
  tallest needs (Version 132), measured again whenever it changes size. It measured each name
  beside the time as it happened to be. On a made reel's page that includes what was asked
  for, shown with no time beside it while the reel was made: measured again once the reel
  played, beside "0:05 / 0:47", it took a line more, so leaving full screen moved everything
  under the picture down 37 pixels (round 112, Priya, 1280 x 800 drawn at 2x). And as any
  reel ended, its own name came back beside "0:47 / 0:47", which took it a line more than
  "0:47" did before Play wherever it nearly filled its line, and the keys and all under them
  moved down: 37 pixels for the pension letter at 1366 x 650 and 1536 x 730 and the cup of tea
  at 1366 x 650, and 31 for the offside rule at 390 (Version 185 measured reels whose names
  fit). Now each name is measured beside the time it is shown with: what the page gave it
  while the reel was made beside none; the reel's own beside its length, which the end shows
  again, "0:47", as before Play; and a scene's beside the widest of the times it may have, as
  the pixel font's figures are not all one width ("0:11 / 0:47" is 7 pixels narrower than
  "0:47 / 0:47"; a canvas measures the times without laying the page out). Measured: a made
  reel's player at 1280 x 800 is 595 pixels tall before full screen and after it (633 after
  it before); the pension letter's keys at 1536 x 730 stand at 566 as it plays and at its end
  (604 at its end before), and the cup of tea at 1366 x 650 and the offside rule at 390 keep
  their room from Play to the end too. Every page with a player (the home page, the make page
  and the seven examples) is as tall as before at 1280 x 800, 1366 x 650, 1536 x 730, 390 and
  320, so nothing new goes under the first screen. `scripts/site-fit.js` and
  `scripts/site-press.js` say all well on the home page, the make page, a made reel's page and
  an example's at 390 and 1280.

| Before (left) and after (right): a made reel's page at 1280 x 800 after leaving full screen (top), and the pension letter at its end at 1536 x 730 (bottom) |
| --- |
| ![Four pictures in two rows. Top: a reel's page with its player beside My notes, paused on the scene One moment. On the left, before, a band of empty dark blue lies between the scene's words and the keys Back, Play, Next and Sound off, which stand low in the frame, and the row Send it to someone, Keep it on this computer and Make another reel is cut by the foot of the screen. On the right, after, the keys sit right under the words, the frame is shorter, and the row under it shows whole. Bottom: the pension letter's player at its end, The end. Another? over its picture. On the left, before, the name under the picture takes two lines, Your pension letter, in / plain words, beside 0:41 / 0:41, and the keys stand lower. On the right, after, the name takes one line beside 0:41, and the keys and the gold Send it to someone under them stand higher.](log/v236-nothing-moves-as-a-reel-ends.jpg) |

### Version 237

- **On Your reels, what is under a card stands clear of it.** Rename and Delete, and what they
  open, started 14 pixels under each card, inside its shadow (16 pixels under it). The
  keyboard's ring, 8 pixels out round whatever has it, so lay on the card's frame: round the box
  for a new name, which has it as soon as Rename is pressed, and round Rename and Delete for
  whoever gets there by Tab (round 112, Priya, 1280 x 800 drawn at 2x): from 1.6 pixels over
  the frame's dark line at 1280 x 800 and at 390, and 0.3 clear of it with the biggest letters.
  Now they stand 20 pixels under the card, 4 clear of its shadow, as the row under a reel stands
  under its frame, and every ring there 4 pixels clear of the frame, at every size; Rename and
  Delete stand 5.6 pixels lower (3.7 with the biggest letters). And beside a link, Save and Yes,
  delete it, gold and in smaller letters, were centred on it, so their words stood 5.2 pixels
  over Cancel's and No, keep it's at 1280 x 800, 3.4 at 390 and 5.4 with the biggest letters:
  now each row lines their words up, to the tenth of a pixel. Measured at those three; the
  rings with Rename pressed and from the keyboard. `scripts/site-fit.js` and
  `scripts/site-press.js` say all well on Your reels with a reel on it at 390 and 1280.

| Before (left) and after (right): Your reels at 1280 x 800 drawn at 2x, Rename pressed (top), Delete pressed (middle), and Rename reached with Tab (bottom) |
| --- |
| ![Six pictures in three rows, each the foot of a reel's card on cream paper and what is under it. Top: the box for a new name with its blue ring, Save and Cancel under it. On the left, before, the ring lies on the card's dark bottom line, and Save's word stands higher than Cancel's. On the right, after, a strip of the card's shadow shows between its line and the ring, and Save and Cancel sit on one line. Middle: Delete it for good?, with a gold Yes, delete it and the link No, keep it; on the left the gold button's words stand higher than the link's, on the right they sit on one line. Bottom: Rename with a blue ring and Delete beside it; on the left the ring touches the card's line, on the right it stands clear of it.](log/v237-under-a-card-clear-of-it.jpg) |

### Version 238

- **On a phone, a heading of two sentences breaks between them, and no question or card leaves
  a word alone.** The headings were balanced, two even lines, with no thought for where a
  sentence ends: at 390, "Real reels. Go / on, press one.", "Same letter. Two / ways to take it
  in." and "Hard on the / eyes? Change it.", and at 1280 too, "Three steps. One of / them is
  pressing play." (round P3 on a phone). Each sentence of a heading of two is now `.whole`, as
  the line under a made reel is (Version 235): "Real reels. / Go on, press one.", "Hard on the
  eyes? / Change it.", and on a computer the short ones stay on one line. "Same letter. / Two
  ways / to take it in." takes a line more at 390, its second sentence being too long for one.
  The questions were not balanced ("Can someone else read / it?") nor the cards of who it is
  for ("Of the letter on the / doormat."): both are now, "Can someone / else read it?". The
  made-up letter's reference keeps "Private and confidential" together on its own line, and the
  letter stays as dense as it was made to be (Version 3): its title still wraps as it falls. A
  test keeps every heading of two sentences whole. Measured on the home page at 320, 360, 390,
  1280 and 1366; `scripts/site-fit.js` says all well on the home page at 320, 390 and 1280 and
  on `/app` at 390, at all 27 settings, and `scripts/site-press.js` on the home page at 390.

| Before (left) and after (right): the home page on a phone, 390 x 844 |
| --- |
| ![Six pairs of pictures. The headings Real reels. Go / on, press one. become Real reels. / Go on, press one.; Same letter. Two / ways to take it in. becomes Same letter. / Two ways / to take it in.; Hard on the / eyes? Change it. becomes Hard on the eyes? / Change it. The question Can someone else read / it? becomes Can someone / else read it?. The card A photo, Of the letter on the / doormat., becomes Of the letter on / the doormat. The letter's reference, Ref: ABS/2026/00417729/DC Private and / confidential, becomes Ref: ABS/2026/00417729/DC / Private and confidential.](log/v238-sentences-kept-whole.jpg) |

### Version 239

- **A reel's picture moves only while the reel plays.** Asked on 9 December 2026 for the
  picture to stop when the reel does: before Play, the player looped through its scene, and
  again when paused at a scene's start (Back or Next pressed while paused), as if it were
  playing, the title scene's hills drifting and the letter swaying under a Play still to be
  pressed. (Paused part of the way through, and at the end, it already stood still, and off
  the screen it is not drawn.) Now, wherever the reel is not playing, the picture is still:
  where it stopped, or, before Play and at a scene's start, the scene's finished picture, which
  is what Make it comfy's Still has always shown there. It still changes from one scene to the
  next as Back or Next is pressed. The same in the player on one page (`src/main.js`, in a chat
  and the skill), which looped so even for those who asked for less motion; there
  `?scene=N&t=0` holds the scene's first moment still, as any `t` does. The wait while a reel
  is made is not the reel: Reelie and the sign over it keep moving, to show it is being made.
  A still picture is drawn again once the fonts have come, so its words are in its own
  letters. Measured: the home page's player at 1280 x 800 and 390 x 844, and the player on one
  page at both, three pictures a second apart before Play and paused at a scene's start, three
  different before and one after; playing, three different still; paused part of the way and at
  the end, one before and after.

| Before (left) and after (right): the home page's player at 1280 x 800 (top two rows) and 390 x 844 (bottom two), three pictures a second apart and, in red, what changed in those two seconds; before Play, and paused at the second scene's start |
| --- |
| ![Two halves of four rows each. Each row is three pictures of a reel's screen a second apart, then a dark copy with every pixel that changed between the first and the third marked red. Rows one and three: the title PIXEL REEL with a gold Play over night hills; rows two and four: a letter on a stand with a gold sign OH NO. On the left, before, the red marks a band of hills in the title rows and the whole letter in the letter rows. On the right, after, the dark copies show no red at all.](log/v239-still-unless-playing.jpg) |

### Version 240

- **The strip of film has whole holes at every width, with the same room at both ends.** Its
  holes were a pattern 10 units long, moved 2.5 units along, so the pattern's end came round
  again at the start and the last hole fell wherever the page's width ended it (round P3 on a
  phone). At 375 and 412, two common phone widths, a sliver of the last hole joined the first,
  half as wide again as the rest; at 390 the last hole ran into the edge; at 1280 a sliver of
  6 pixels stood at the left edge and a cut hole at the right. Now each hole stands in the middle
  of its 10 units, and the strip is as many of them as fit, in the middle of the page, with its
  left edge on a whole pixel: at 390, 9 holes and 25 pixels at each end; at 375, 17 and 18; at
  1280 (1264 inside the scrollbar), 22 and 22. The holes are 20 pixels apart at every width, so
  they never land part way across a pixel, as spreading them out to the edges did when tried
  (`background-repeat: space`, 23 and 24 apart, their edges blurred). A browser without CSS's
  `round()` keeps the strip the page's width, its first hole 10 pixels in. Measured along the top
  strip at 360, 375, 390, 412, sideways at 844, 1280 and 1366, at 1x, 2x and 2.625x, and the
  foot one at 375 and 1280: every hole 20 pixels wide and none part way. `scripts/site-fit.js` says all well on the home page
  at 390 and 1280, at all 27 settings, and `scripts/site-press.js` at 390.

| Before (left) and after (right): the strip at the top of Now showing, drawn at 2x, at 375 (top) and 390 (middle) on a phone, and its two ends at 1280 (bottom) |
| --- |
| ![Three pairs of pictures of a strip of film, a dark band with a row of cream square holes. At 375, before, the first hole is half as wide again as the rest and the last is cut by the right edge; after, all are the same, with the same room at each end. At 390, before, the first hole starts a little in and the last runs into the right edge; after, the same room at each end. At 1280, before, a thin sliver of a hole stands at the left edge and the right end cuts a hole; after, both ends have the same room before a whole hole.](log/v240-whole-holes-in-the-film.jpg) |

### Version 241

- **The full screen key is solid.** Over the bottom corner of a reel's picture, the key that
  fills the screen was night a little see-through (72%), and the picture showed through it in
  half tones no picture has: on the offside rule's One moment, the card's cream corner a grey
  band along the key's top, its shadow a darker band under that, and four stars faint squares
  round the key's mark (round 112, Priya's marker, at 2x). Now its night is solid, the same
  night, so it stands on the picture as a key and nothing shows through. On a phone, where it
  stands beside the bar under the picture, it was over the player's own navy and looks as it
  did. Pictured at 1280 x 800 and 390 x 844 at 2x, before and after.

| Before (left) and after (right): the full screen key at 2x, over the offside rule's One moment at 1280 x 800 (top), and beside the bar at 390 x 844 (bottom), enlarged three times |
| --- |
| ![Four close-ups of a square key with a cream frame and a cream full screen mark on dark night. Top left, before: over the corner of a cream card in the picture, the card's corner shows through the key as a grey band along its top, with a darker band under it, and four faint squares sit round the mark. Top right, after: the key is plain night inside its frame. Bottom: the key beside the bar under the picture on a phone, the same before and after.](log/v241-the-full-screen-key-solid.jpg) |

### Version 242

- **The footer's tagline and small print start with its logo and links.** In a night band the
  words keep 4 pixels at their start, to stand with the faces of the buttons and frames beside
  them (Version 207). The footer is a night band with nothing framed in it: its logo and links
  stand on the column, and its tagline, "Watch it. Don't read it.", and its small print, "No
  cookies...", stood 4 pixels in from them on every page (round P3 on a phone). The footer is
  now left out of that rule, as the words in a frame are. Measured on the home page at 320,
  360, 390, sideways at 844, 1280 and 1366: logo, tagline, first link and small print each
  start on the same pixel (18 at 390, 48 at 1280, where the links start their own column). At
  320 the small print takes two lines instead of three, so the footer is 27 pixels shorter;
  elsewhere it is as tall as it was. `scripts/site-fit.js` says all well on the home page at
  320, 390 and 1280, the make page and Your reels at 390 and the press kit at 1280, at all 27
  settings, and `scripts/site-press.js` on the home page at 390.

| Before and after: the footer at 390 drawn at 2x, before (left) and after (right), then at 1280 drawn at 2x, before (above) and after (below); a thin red line marks where the logo starts |
| --- |
| ![Two dark footers side by side, then two wide ones one over the other. Each has the Pixel Reel logo, the tagline Watch it. Don't read it., the links (Add to Claude, Make a pixel reel, Examples and more) and the small print No cookies. No trackers. Nothing loaded from anywhere else. A thin red line runs down where the logo starts. In the before pictures the tagline and the small print start a little right of the line, while the logo and links start on it; in the after pictures all of them start on it.](log/v242-footer-words-on-the-column.jpg) |

### Version 243

- **A page in the letters someone chose is drawn in them from the first.** With Make it comfy's
  OpenDyslexic or Atkinson chosen, every page was first drawn in the browser's own letters, and
  jumped as the chosen ones came: on a reel's page at 1366 x 650, the bar's Menu by 133 pixels
  and Make a pixel reel by 115, and the words under it changed shape (round 113, Maureen, walked at
  OpenDyslexic, the biggest letters and roomy). The stylesheet asks for them only as the page is
  first laid out, so they came 65 to 250 milliseconds after it was drawn, in every run, on a
  press of a link as well as on an address opened. Lexend, the usual letters, does not jump: the
  page's head asks for it before anything else. Now `boot.js`, which reads the chosen letters
  before the page is drawn, asks for them at once and keeps the page out of sight until they are
  here, or for a second at most, when it is shown in what there is. A press on a link keeps the
  page it came from on the screen meanwhile, so the next one comes whole; the page is first drawn
  40 to 55 milliseconds after its letters come. With Lexend nothing changes.

| A reel's page at 1366 x 650 with OpenDyslexic chosen, the bar across its top: before, as first drawn (top) and once its letters came (second); after, as first drawn (third) and later (bottom) |
| --- |
| ![Four dark bars across the top of a page, one under another. The first has Pixel Reel, Menu, a gold Make a pixel reel, Claude and Aa in plain sans-serif letters, with Menu and the gold button further right. The second, the same page a moment later, is in OpenDyslexic: wider letters, Menu and the gold button moved left. The third and fourth, after, are both in OpenDyslexic, the same as each other.](log/v243-the-chosen-letters-from-the-first.jpg) |

### Version 244

- **No black box before a reel's picture.** Behind a reel's picture, until its script draws it,
  was black, a colour no picture on the site has: for 300 to 600 milliseconds after a page
  first showed, on the home page, the make page and every reel's page at 1280 x 800 (and longer
  wherever the scripts come slowly), the player was a black box with Play on it, then the
  picture came, mostly a night sky (round 113, Maureen's marker; measured on each page from
  pictures taken as fast as the browser gives them). Now it is the sky a title stands in, which a
  reel being made has had since Version 227 (round 108), from `#0b1220` at the top to
  `#24476b`; the picture's own sky, `#0f1a2c` at its top, takes over from it with hardly a
  change. A full screen keeps its night round the picture.

| The home page's player at 1280 x 800 before its script draws it (left) and once it has (right): before (top), black; after (bottom), the night sky |
| --- |
| ![Four pictures of the home page's player, two by two. Top left: a black screen with a gold Play button and the full screen key. Top right: the same screen drawn, a night sky with PIXEL REEL, a moon and hills. Bottom left: the screen before drawing is now a dark blue sky, darker at the top, with Play on it. Bottom right: drawn, as top right.](log/v244-sky-behind-every-reel.jpg) |

### Version 245

- **A scrollbar to take hold of on the longest page.** The page's scrollbar (Version 213) takes
  its bar's length from how much of the page shows, as every scrollbar does, and the home page is
  long: at 1366 x 650 the bar was 19 pixels tall, and at the biggest, roomiest letters, with the
  page 22,413 pixels long, a pale square 11 tall by 8 wide, hard to see beside the dark bar and
  harder to take hold of (round 113, Maureen's marker). At 1280 x 800 it was 34 and 20. Now it is
  never shorter than five times its width, 40 pixels; where it was longer already (66 and 42 at
  1920 x 1080), it is as it was, and it still runs the length of the page.

| The home page's scrollbar at 1366 x 650, halfway down, enlarged four times: at the biggest, roomiest letters before and after (left pair), and at the usual letters before and after (right pair) |
| --- |
| ![Four strips of a dark scrollbar, each with a pale blue bar in it. Left pair: before, a small square bar; after, a bar five times as tall as it is wide. Right pair: before, a bar a little taller than it is wide; after, the same tall bar as the left pair's.](log/v245-a-scrollbar-to-take-hold-of.jpg) |

### Version 246

- **On a phone, no short line of words ends on a word or two, and no list on one word.** A
  paragraph's lines are `pretty`, which keeps one word from standing alone at its end, but two
  short words still could, and a list's or a legend's lines were not even that (round P4 on a
  phone): "Which, let's be honest, is most / of us." and "Or choose who reads to / you" at 390
  and 360, "Press one of these, and watch / it change.", "Your choices are remembered on this
  / device only.", "There is no password, and nothing to / sign in to.", "Reelie is the film
  reel with / the face.", "At the top of / Chrome." and "Remove one with its / cross.". Now a
  list's and a definition's lines are `pretty` too, every legend is balanced, as a heading is,
  and so are an app step's words and a short paragraph marked `.even`. Not every paragraph: a
  long one is not balanced past six lines, so it would lose `pretty`'s care for its last line.
  Where balancing alone broke a phrase ("Which, let's be / honest", "the film / reel"), the
  phrase is kept whole, and the press kit's "Early days. By invitation, for now." breaks
  between its sentences. A sweep of ten pages (the home page, the make page, a reel's page,
  Your reels, Add to Claude, the app page, the press kit, privacy, terms and credits) at 320,
  360, 390 and 1280 found 44 lines ending on one word, not counting the press kit's colour
  swatches, whose names stand over their codes on purpose; 7 are left: six in paragraphs of
  three lines or more, where `pretty` finds no better break, and a narrator's card at 360, "A
  woman's / voice", too narrow for both words. The terms page's "Pixel Reel is
  free, and offered as / it is." at 360 is written in Markdown, so it is left. Before and
  after pictured at 390, 360 and 320; `scripts/site-fit.js` says all well on the home page at
  320, 390 and 1280, the app page at 360, the press kit at 320 and 1280, privacy and Add to
  Claude at 390, at all 27 settings, and `scripts/site-press.js` on the home page at 390.

| Before (left) and after (right): short lines on a phone, the first four at 390, the next four at 360, the last at 320 |
| --- |
| ![Nine pairs of short lines of words. Which, let's be honest, is most / of us. becomes Which, let's be honest, / is most of us. Press one of these, and watch / it change. becomes Press one of these, / and watch it change. Your choices are remembered on this / device only. becomes Your choices are remembered / on this device only. The heading Or choose who reads to / you becomes Or choose who / reads to you. There is no password, and nothing to / sign in to. becomes There is no password, / and nothing to sign in to. Reelie is the film reel with / the face. becomes Reelie is the film reel / with the face. A list item ending Remove one with its / cross. now ends Remove one with / its cross. An app step, At the top of / Chrome., becomes At the top / of Chrome. Early days. By invitation, for / now. becomes Early days. / By invitation, for now.](log/v246-short-lines-set-even.jpg) |

### Version 247

- **Make it comfy's choices stand in rows as wide as the panel.** Each choice was as wide as
  its words, and they wrapped where they ran out of room, so at 390 Letters, Size and Space
  between letters and lines each broke two and one, with the third alone under the other two,
  and Paper three, three and one, Dark alone (round P4 on a phone). Every row ended where its
  words did, short of the panel's edge by a different amount. Now the choices in a row share
  what room is over, their words in the middle: every row ends on the panel's edge, the third
  of a group stands under the other two as wide as both, and each choice is bigger to press.
  Where a group fits on one row, as Size does at 1280, it fills it. Each choice still shows
  itself in its own letters, size and spacing. Measured at 320, 390 and 1280, with the usual
  letters and with the biggest, roomiest letters in OpenDyslexic, where at 320 each choice of
  letters, size and space has a row of its own and the papers go two to a row: every row's last
  choice ends on the same pixel, 4 pixels inside the
  panel's column (362 at 390, 1221 at 1280). `scripts/site-fit.js`, which opens the panel at
  all 27 settings, says all well on the home page at 320, 390 and 1280 and the make page at
  360, and `scripts/site-press.js` on the home page at 390.

| Before (left) and after (right): Make it comfy at 390 drawn at 2x (its two halves, top), and at 1280 drawn at 2x (bottom) |
| --- |
| ![Three pairs of pictures of the Make it comfy panel's choices, as framed buttons on cream. Before, at 390: Lexend and Atkinson, then OpenDyslexic alone under them; Normal and Bigger, then Biggest alone; Normal and Roomy, then Very roomy alone; the papers Cream, Blue and Peach, then Mint, Rose and Lilac, then Dark alone; each row stops where its words do. After: the same choices, but each row is as wide as the panel, its buttons sharing the room, OpenDyslexic, Biggest, Very roomy and Dark each as wide as the two or three above them. At 1280 the same: Normal, Bigger and Biggest fill their row.](log/v247-comfy-choices-in-even-rows.jpg) |

### Version 248

- **Done is always in sight in Make it comfy.** Make it comfy is longer than the screen at every
  size: 542 pixels more than it at 1920 x 1080, 972 at 1366 x 650, and 2,075, three screens, at
  the biggest, roomiest OpenDyslexic. Its only way out in words, Done, is at its top, and went out
  of sight with the first turn of the wheel; Escape and a press on the dimmed page close it too,
  but a reader who has scrolled down to Words under the pictures has to know that, or scroll all
  the way back (round 113, Maureen). The menu's Close the same. Now the head of each, its name and
  Done or Close, stays at the top of the panel as what is under it scrolls, on the panel's paper
  from edge to edge, with a line under it once anything has gone under it; where nothing has, it
  is as it was, to the pixel. A choice reached from the keyboard is brought into sight below it.
  In OpenDyslexic, whose letters are wide, Make it comfy's name was on a row of its own above Done
  at every size, so the head was two rows, a third of a 650 pixel screen at the biggest: there its
  name is a little smaller, 1.4rem, and shares the row with Done at every size and spacing, as it
  does in the other letters.

| Make it comfy at 1366 x 650, scrolled a third of the way down: before (left) and after (right), at the usual letters (top) and at the biggest, roomy OpenDyslexic (bottom) |
| --- |
| ![Four pictures of the Make it comfy panel scrolled part of the way down. Left, before: its choices fill the panel to its top edge, with no heading and no Done in sight. Right, after: Make it comfy and its Done button stay across the top of the panel, with a dark line under them and the choices going under it.](log/v248-done-always-in-sight.jpg) |

### Version 249

- **A chosen paper is marked as every other chosen choice is.** In Make it comfy, the chosen
  paper had a dark gold bar under it as well as its gold, which no other chosen choice had: the
  chosen Normal or Biggest just above it is gold, and that is all (round 113, Maureen). The bar
  was there from the site's first version, meant, it seems, to mark a chosen paper that kept its
  own colour; but the gold every chosen choice takes has always covered that colour, so the bar
  only doubled the mark, on Paper alone. It is gone. A chosen paper is gold with its dark frame
  and bold words, as the rest are, and the page round it shows its colour. In high contrast, as
  before, every chosen choice is the system's highlight.

| Make it comfy's Size, Space between letters and lines, and Paper, at 1366 x 650 drawn at 2x, with Cream, Blue and Dark paper chosen (top to bottom): before (left) and after (right) |
| --- |
| ![Three pairs of pictures of Make it comfy's choices. On the left, the chosen paper, Cream, Blue or Dark, is gold with a thick dark gold bar under it, while the chosen Normal above it is gold alone. On the right, the chosen paper is gold alone too.](log/v249-chosen-paper-like-the-rest.jpg) |

### Version 250

- **A reel's first words, its name and the line under it break where a reader would.** On a
  phone, the words under a reel before Play ended a line on the first word of their second
  sentence ("Sound will start. Use / Next and Back any time."), a made reel's name left a small
  word behind ("Your pension letter, in / plain words"), and so did the line under "Want one of
  your own?" ("...like this one. It / is free."), at 412 (round P4 on a phone, Jo, sent a reel
  with no words). A reel's own first line now keeps the first two words of each later sentence
  together with a no-break space, as the wait's words already were (`keepStarts`,
  site/js/reels.js), so it breaks after them: "Sound will start. Use Next / and Back any time.".
  A reel's name is set as even lines ("Your pension letter, / in plain words"), and the line
  under "Want one of your own?" keeps "this one." and "It is free." whole. Keeping each
  sentence whole was tried first, but a sentence too long for one line then took lines of its
  own: the home page's reel grew a line at 390 and the make page's at 360. As it is, nothing
  under any reel moved, at 412, 390, 360 or 320.

| The words under a made reel and the line under "Want one of your own?", on its page at 412 x 915 drawn at 2x: before (left) and after (right) |
| --- |
| ![Two pairs of pictures. At the top, a dark player's words: on the left, the gold name reads Your pension letter, in, then plain words alone below it, and the white line under it reads Sound will start. Use, then Next and Back any time. On the right, the name reads Your pension letter, then in plain words, and the line reads Sound will start. Use Next, then and Back any time. Below, on cream, under the heading Want one of your own?: on the left the line ends like this one. It, with is free. alone below it; on the right the last line reads this one. It is free.](log/v250-first-words-break-where-a-reader-would.jpg) |

### Version 251

- **The line to write in shows whole lines.** My notes' line grows as it fills, and grew to
  240 pixels, then scrolled. In the biggest letters 240 pixels is six lines and a part, so a
  question of seven, Maureen's about her council tax band in OpenDyslexic, sat scrolled the
  part: its first line cut by the box's top edge, and a scrollbar beside it for 20 pixels
  (round 113). And at any size, grown to its most and written to its end, the line above the
  first in sight showed a sliver of itself in the room over it, which scrolled with the words.
  Now the line grows a whole line at a time, up to eight (226 pixels at the usual letters, 294
  at the biggest), and its room over its words is a clear border, which does not scroll; so a
  question of up to eight lines is in sight whole, with no scrollbar, and a longer one scrolled
  to its end shows eight whole lines. Being written at its end, it is at its end, where a
  browser brought only the caret into sight and left it a pixel or two short. Under its words
  a little of its room still scrolls, for the last line's letters that reach under it, as
  OpenDyslexic's do by about 3 pixels, so the empty line is as tall as it was. In high
  contrast the border is the system's background colour, unseen there too.

| My notes' line at 1366 x 650 drawn at 2x, before (left) and after (right): Maureen's question in OpenDyslexic at the biggest letters, roomy (top); a long note there (second) and at the usual letters at 1280 x 800 (third), written to its end; and after, the long note in dark and light high contrast (bottom) |
| --- |
| ![Pairs of close pictures of a dark box of typed words with a paperclip at the bottom left and an arrow key at the bottom right. Before, the first line, Why is my, touches the box's top edge with a cream scrollbar beside the words; after, the whole question sits in the box with room over it and no scrollbar. Below, long notes scrolled to their end, eight whole lines with room over them after. At the bottom, the same box in black and white high contrast, eight whole lines.](log/v251-whole-lines-in-the-box.jpg) |

### Version 252

- **The button that makes a reel is named with the words seen on it.** On a phone the bar's
  gold button says Make a reel (at 390 and 412) or Make (at 360 and 320), but its name, for a
  screen reader and for pressing by voice, was Make a pixel reel now: the "pixel" was only out
  of sight. Someone who presses by saying what they see ("Tap Make a reel") missed it, as the
  words they said were not the name's (round P5 on a phone, Dev, measured in the page's
  accessibility tree). The "pixel" now goes for a screen reader too, once it goes from sight,
  so the name is Make a reel now, and starts with the words on the button at every width:
  Make a pixel reel now on a computer and held sideways, as before. Nothing seen has changed;
  the bar is as it was at 320, 360, 390 and 1280, with every setting in Make it comfy.

| The bar across the top at 390 x 844 (top) and 360 x 740 (bottom), drawn at 2x, with the name the gold button is given under each: before (left) and after (right) |
| --- |
| ![Four pictures of the dark bar across the top of the page, with Reelie, Menu, a gold button, a plug and Aa. At the top the gold button says Make a reel, at the bottom Make. Under each, on cream: on the left, Its name: Make a pixel reel now; on the right, Its name: Make a reel now.](log/v252-make-named-as-seen.jpg) |

### Version 253

- **Welcome back can be pressed anywhere on it, and is a finger's height.** Coming back with
  reels of their own, someone is greeted at the top of the home page with a teal chip, Welcome
  back. Your reels, the way to them. Only its words could be pressed: 228 x 29 pixels, inside
  a chip 34 pixels tall, where a phone's finger wants 44 (round P5 on a phone, Dev). The whole
  chip is pressable now, frame and all, and 45 pixels tall, reaching 5 pixels over and under
  it into the room round it (nothing else is there): 261 x 45 at 390, 320 and 1280; with the
  biggest letters, where its words take two lines, the chip itself and its frame. Nothing seen
  has changed, and a press anywhere on it opens Your reels.

| Welcome back at the top of the home page at 390 x 844 (top) and 1280 x 800 (bottom), drawn at 2x, with a pink dashed line round what can be pressed: before (left) and after (right) |
| --- |
| ![Four close pictures of a teal chip on a dark page saying Welcome back. Your reels, with an arrow. On the left, a pink dashed line runs round its words alone, inside the chip. On the right, the dashed line runs round the whole chip, a little outside its dark frame.](log/v253-welcome-back-a-fingers-height.jpg) |

### Version 254

- **The question about voices says it is about voices.** On the home page's Questions, "Can
  someone else read it?" asked whether a voice other than Peter's can read a reel aloud, and
  was answered "Yes. Peter reads it unless you choose Anna, Vera, Stuart, Charles or Paul."
  Lee, wary, about to give the site a letter with their name and account number on it, read
  it as whether other people could see what they gave it, and the answer as yes, and a list of
  people (round 123: "the worst line in the walk for this visitor"). It is now "Can another
  voice read it?", with the same answer. The Questions reel does not say it, so nothing is
  recorded again. `scripts/site-fit.js` says all well on the home page at 1366, 390 and 320.

| The question opened on the home page at 1536 x 730 drawn at 125%: before (left) and after (right) |
| --- |
| ![Two pictures of the same question box on cream paper, between Is there an app? and Is the code open?, opened, with the answer Yes. Peter reads it unless you choose Anna, Vera, Stuart, Charles or Paul. Pixel Reel cannot copy anybody else's voice. On the left the question is Can someone else read it?; on the right, Can another voice read it?](log/v254-another-voice.jpg) |

### Version 255

- **Under a reel, one thing is said at a time.** Send it to someone says "Now paste the link
  into an email or a message." in a line kept for it, so nothing moves when it does (Version
  190). Keep it on this computer's words took that line only while Send had said nothing:
  pressed after Send, Keep said "Kept on this computer. It will play with no internet." on a
  line of its own under Send's, and Too much to take in?, its buttons and the small print moved
  35 pixels down at 1366 x 650 and 1536 x 730 (round 123, Lee), or the two sat side by side at
  1280 x 800, Send's words left over from a button that no longer said Link copied. Now the two
  say one thing at a time, the latest (`sayInRow`, send.js): Keep's words take the place of
  Send's, and Send's of Keep's. Pressed Send, Keep, Take it off and Send again at 1536 x 730
  drawn at 125%, 1366 x 650 and 1280 x 800: Too much to take in? did not move.

| Under a reel at 1366 x 650, after Send it to someone and then Keep it on this computer: before (left), both said, one under the other, and what is under them moved down; after (right), Keep's words in the line Send's had |
| --- |
| ![Two pictures of the dark row under a reel: Send it to someone, Take it off this computer and Make another reel, then gold words, then Too much to take in? with two teal buttons and a grey line of small print. On the left the gold words are two lines, Now paste the link into an email or a message, and Kept on this computer, It will play with no internet, and everything under them is lower. On the right only the second line, and everything under it higher.](log/v255-one-thing-at-a-time.jpg) |

### Version 256

- **On a full screen held sideways, a line of words is level with the keys.** A phone on its
  side gives a playing reel the screen, with the words beside the keys in a band under the
  picture, and room kept for two lines so nothing moves. A scene's one line stood at the top of
  that room, its middle 12 pixels over the keys' middle (round P5 on a phone, Dev). It stands in
  the middle of the room now: one line and two alike are within a pixel of the keys' middle,
  measured scene by scene through a reel at 844 x 390, 932 x 430, 740 x 360 and 667 x 375 (where
  a scene takes three lines, they fill the room). Nothing else in the band moves, and upright,
  or on a page, the words are as they were.

| The band under a full screen at 844 x 390 drawn at 2x, paused on the scene When light hits the air, it gets bounced about.: before (top) and after (bottom) |
| --- |
| ![Two pictures of a dark band under a reel's yellow and blue progress bar, with a line of white words on the left and the keys Back, Play, Next and Sound on on the right. At the top the words sit high, level with the top of the keys. At the bottom they sit level with the middle of the keys.](log/v256-words-level-with-the-keys.jpg) |

### Version 257

- **On the make page, Make a pixel reel is its own size.** On the make page the bar's gold
  button is navy with gold words and a gold frame (Version 157), its frame its own edge turned
  gold. That edge is drawn outside the button, where it is dark and unseen on the bar on every
  other page, so there the button stood 4 pixels larger on every side than anywhere else, and
  its foot came down onto the bar's bottom line: measured from pictures of the bar, its gold
  ran from 4 to 72 pixels down a 72-pixel bar at 1536 x 730 drawn at 125%, against 8 to 68 on
  the home page, Your reels and the Claude page (round 123's pictures, Lee). Now the frame is
  drawn inside it, with the notched corners and the lip of every button, and its gold shows
  exactly where it does on every other page: at 1536 x 730 drawn at 125%, 1280 x 800 drawn at
  100% and 200%, with the biggest letters at 1366 x 650, and on a 390 phone. Pressed, it sinks
  without its lip, as every button does.

| The bar at 1536 x 730 drawn at 125%: the home page (top), the make page before (middle) and after (bottom) |
| --- |
| ![Three pictures of the right end of the dark bar across the top of the site: a button that says Make a pixel reel now, then a Claude box and an Aa box framed in blue. At the top the button is gold. In the middle it is navy with a gold frame that stands out past where the gold button ended, above, below and on both sides. At the bottom the navy button with its gold frame takes exactly the gold button's place.](log/v257-make-page-key.jpg) |

### Version 258

- **Held sideways, Your reels shows each reel's name on the first screen.** On a phone on its
  side, Your reels were two across: each picture took the rest of the first screen under the
  bar and the heading, and every name was under it, so which reel was which had to be guessed
  from its first scene, or scrolled to (round P5 on a phone, Dev: "WHERE IS IT? Outside /
  Under the stairs" does not say it is the gas meter). Where a phone is on its side they go
  three across where they fit, with less room over the heading (1.25rem, as a reel's page has
  when this short), and every name in the first row starts on the first screen: whole at 932 x
  430, and at 844 x 390 all but the last line of a name of three; its first line at 740 x 360
  and at 667 x 375, where two still go across. Before, no name was on it at 844, 932 or 740,
  and at 667 one line just touched its foot. Three across, the day a reel is kept until broke
  as "Kept until 9 / January": its number and month now keep together (`keptDay`,
  site/js/mine.js). Upright, and on anything taller, Your reels are as they were.

| Your reels on a phone on its side at 844 x 390, drawn at 2x, the first screen: before (top) and after (bottom) |
| --- |
| ![Two pictures of the page Your reels under the dark bar. At the top, two large cards, a house and a question mark under WHERE IS IT?, and a pink piggy bank, fill the screen under the heading, with no names. At the bottom, three smaller cards, the house and question mark, the piggy bank and a sun with a rainbow, each with its name under it: How to read your gas meter, Your pension letter, in plain words, and Why the sky is blue.](log/v258-your-reels-named-on-their-side.jpg) |

### Version 259

- **Under a reel being made, everything has its room from the first.** Under a made reel,
  Send it to someone, Keep it on this computer, Make another reel, Too much to take in? with
  its two buttons, and the day it is deleted are drawn from the first (Version 230). On the
  page Make my reel opens, Send came as the reel could be played, into room kept for it, but
  the rest came only once Peter had recorded its last line, when the reel had been playable for
  a while and was likely playing: Keep and Make another reel came beside Send, and everything
  under them, the reel's scenes on one page included, moved down 169 pixels at 1280 x 800 and
  at 1536 x 730 drawn at 125%, and 429 on a 390 phone (round 126, Priya). The night band's
  stars, which stand at fractions of its height, jumped with it. Now the service draws them on
  that page too, out of sight and keeping their room (`data-coming`), the day with the room
  of the longest one, 30 September, until it is known, as Make my next reel keeps its room
  until the reel can be followed. Each comes in its place when it can be used: Keep once
  Peter's last line is in, the rest once the reel is made. Logged every quarter of a second
  from Make my reel to the reel made, at the three sizes: the band and everything under the
  row stood still from the first paint, where they had moved by 169, 169 and 429 pixels.
  A reel that is not made after all takes them away, as it takes Send.

| Under a reel at 1280 x 800, while it is written, once it can be played and once it is made (left to right): before (top), the scenes on one page right under Send, then moved down as the rest came; after (bottom), their room kept from the first, and each coming in its place |
| --- |
| ![Six pictures of the dark band under a reel. Top row: while written, the band ends soon after the reel with the foot of the page below; once playable, a gold Send it to someone with the cream section of the reel's scenes on one page just below it; once made, Send, Keep it on this computer and Make another reel, then Too much to take in? with two teal buttons and the small print, and the cream section much lower. Bottom row: the band as tall in all three, empty while written, Send alone once playable, and all of it once made, with the cream section in the same place in the last two.](log/v259-room-under-a-reel.jpg) |

### Version 260

- **In Make it comfy, the choices in a row are as wide and as tall as each other.** Each
  choice was as wide as its words and a share of what was left over, so where two stood side
  by side, the line between them moved from row to row: at 360 wide it stood 167 pixels
  across in Letters, 168 in Size, 172 in Space between letters and lines, 185 in Moving
  pictures and 148 in Words under the pictures (round P6 on a phone, Sam). And each was as tall
  as its own letters, so in Size, Normal stood 6 pixels shorter than Bigger beside it, which is
  drawn in Bigger's own letters. Now each choice starts from nothing and takes an equal share,
  never narrower than its words (`flex: 1 1 0; min-width: fit-content`), so rows break where
  they did and two side by side meet in the middle in every row (170 at 360, 185 at 390). Each
  is as tall as its row, with its words in the middle of it. On a computer, three in a row
  share it evenly too, unless one's words need more.

| Make it comfy at 360 x 740, drawn at 2x: before (left) and after (right) |
| --- |
| ![Two pictures of the Make it comfy panel. On the left, the keys Lexend and Atkinson, Normal and Bigger, and Normal and Roomy each split their row at a slightly different place, and in the Size row the gold Normal key is shorter than Bigger beside it. On the right, every pair of keys meets in the middle of the row, and Normal and Bigger are the same height.](log/v260-comfy-rows-meet-in-the-middle.jpg) |

### Version 261

- **Held still, a reel's picture is held still while it plays too.** The site's own rule is
  that pictures hold still for anyone whose device asks for less motion, or who chooses Still
  in Make it comfy. Before Play, paused and at the end they did (Version 239), and changes of
  scene were cuts, but while a reel played its picture moved as for everyone: the home page's
  reel had its title rise with its line missing, its hills pan and its stars twinkle, a picture
  of its own every half second (round 126, Priya, with her computer's Reduce motion on: "it
  breaks a promise the site makes"). Now, held still, a playing reel shows each scene's
  finished picture, as it does before Play and as its scenes on one page do, and changes only
  from one scene to the next, as Peter's voice moves on. The same in the player on one page
  (`src/main.js`, in a chat and the skill), which asks only the device. As it is for
  everyone, pictures move only while a reel plays (Version 239); for those who ask for less
  motion, not then either. The video keeps its moving pictures, as it has no setting to ask. Sampled every half second for six seconds after Play, on the home page and in the
  player on one page, with Reduce motion on, with Still chosen, and with neither: held still, 12
  different pictures in the first scene before, 1 after, and a new one when Next is pressed;
  with neither, 12 different, as before.

| The home page's reel at 1280 x 800 with Reduce motion on, 1 and 6 seconds after Play: before (top), its title still rising without its line and its hills elsewhere; after (bottom), the scene's finished picture both times |
| --- |
| ![Four pictures of a reel's first scene: PIXEL REEL in gold over night hills, with a moon. Top left, the title higher and no words under it; top right, the words Watch it. Don't read it. under it and the hills moved. Bottom left and right, alike: the title with Watch it. Don't read it. under it.](log/v261-still-while-playing.jpg) |

### Version 262

- **At 360 wide, every narrator's words are on one line.** On a 360 phone, the most common
  Android width, "A woman's voice" was 2 pixels too wide for its card, so "voice" stood alone
  under the rest in Anna's and Vera's cards, and "Hear Charles" was 1.3 pixels too wide for its
  button, so it took two lines and made Hear Paul beside it as tall (round P6 on a phone, Sam).
  On the narrowest phones (up to 376 wide) the cards have a little less room at their sides,
  10.4 pixels where they had 12.8, so each fits with about 3 to spare. Every card is now 202
  tall (Anna's and Vera's row was 226, and Charles's 209), and the six take 645 pixels of the
  page instead of 700. In bigger letters, Hear Charles can still take two lines, and makes its
  neighbour as tall, as before.

| The narrators on a phone at 360 x 740, drawn at 2x: before (left) and after (right) |
| --- |
| ![Two pictures of the narrator cards, two across. On the left, Anna's and Vera's cards say A woman's, with voice alone on the next line, and their buttons stand lower than in the cards beside them. On the right, every card says its voice on one line, A woman's voice or A man's voice, and every row of cards is the same height.](log/v262-every-voice-on-one-line.jpg) |

### Version 263

- **On a phone, a poster's kind and its day stand as far apart as on a computer.** On Your
  reels on a phone, a reel's poster says Made by you and Kept until 9 January on one line
  where they fit (Version 152), but only 8 pixels apart, a word's space and a little, so the
  two read as one ("Made by you Kept until 9 January"; round P6 on a phone, Sam). They are now
  12 pixels apart, as on a computer. They still fit on one line at 360 and 390, and at 320
  they still go one under the other. The examples' posters on the home page, which on a phone
  put the length under the kind, are unchanged at every phone width.

| Your reels at 360 x 740, drawn at 2x: before (left) and after (right) |
| --- |
| ![Two pictures of Your reels with one reel, Why the sky is blue, a sun with a rainbow over its name. Under the name, Made by you in green and Kept until 9 January in grey: on the left only a little more than a word's space apart, on the right clearly apart.](log/v263-made-by-you-apart.jpg) |

### Version 264

- **The playhead is drawn over the marks where scenes start.** The bar under a reel's picture
  has a dark mark where each scene after the first starts, and a white playhead at the end of
  its gold. The marks were drawn after the gold, so over the playhead: Back and Next leave a
  paused reel at a scene's start, with the playhead on a mark, and the mark cut its white in two
  with a dark line (round 129, Maureen, with her browser zoomed to 150%, where it showed
  plainly). Playing, it did the same for a moment at every mark. Now the playhead stands over
  the marks, in the website's players and in the player on one page (`src/pixelreel.css`, in a
  chat and the skill), whose cream playhead had a grey line through it the same way. Read from
  the bar's middle row after Play, Pause and Next at 1280 x 800: on the home page, white at 56
  to 58 and 61 to 63 before, 56 to 63 after; zoomed to 150%, 84 to 87 and 92 to 95 before, 84 to
  95 after; in the player on one page, cream with grey in it before, whole after.

| The playhead after Play, Pause and Next, so on the mark where the second scene starts, drawn four to six times as big: before (left) and after (right). Top, the home page's reel at 1280 x 800; middle, the same at 150%; bottom, the player on one page |
| --- |
| ![Six close-ups of a bar, gold on the left and dark blue on the right. In the three on the left, the white or cream playhead between them has a dark grey line down its middle. In the three on the right, the playhead is whole.](log/v264-playhead-over-the-marks.jpg) |

### Version 265

- **The bar's keys stand evenly apart.** Menu, the plug and Aa have their frames drawn
  outside them, a frame's width from their neighbours, and Make has a button's margin at its
  sides, the same width, with a dark edge that all but vanishes into the bar. So from a frame
  to Make's gold was 8 pixels on a phone, but from the plug's frame to Aa's only 4, the two
  frames all but touching (16 where the rest were 20 on a wider screen; round P6 on a phone,
  Sam). Aa now has a frame's width more after the plug, so every gap is 8 on a phone and 20
  on a wider screen. Measured at twelve widths from 320 to 1536, phones upright and sideways:
  the bar lets go of the same things at each as before, and is never wider than the screen.
  Make's gold still starts 4 pixels under the frames' tops, its dark edge over it, as every
  gold button on a dark band of the site has.

| The bar on a phone at 360 x 740, drawn at 2x: before (top) and after (bottom) |
| --- |
| ![Two pictures of the dark bar at the top of the page: Reelie, then Menu, a gold Make, the plug and Aa. At the top, the plug's and Aa's blue frames almost touch while every other gap is wider; at the bottom, every key is as far from the next.](log/v265-the-bar-evenly-apart.jpg) |

### Version 266

- **The plug in the bar's Claude box is as far in from its edge as the word is from the
  other.** The plug was pulled 0.2rem out over the room round it, so it stood 6 pixels in from
  the box's edge and the word 10 from the other (round 129, Maureen, with her browser zoomed to
  150%, where it showed as the cord nearly touching the frame). Now the box keeps 0.5rem at each
  side and 0.25rem between the plug and the word, so the box is exactly as wide as before, with
  the word and with the plug alone, and nothing else in the bar moves; on a narrow screen, where
  it kept 0.4rem, it keeps 0.3rem, again as wide as before. Read from pictures of the box, the
  room from its edges to the plug's ink and the word's: 6 and 10 before, 8 and 8 after at 1280 x
  800, 1536 x 730 and 1920 x 1080; at 150%, 6.7 and 10 before, 8 and 8.7 after; with the biggest
  letters, 9 and 12 before, 11 and 10 after; in OpenDyslexic, 7 and 13 before, 9 and 11 after,
  the rest its letters' own room; between 560 and 639 wide, 3 and 6 before, 5 and 4 after. With
  the plug alone (phones) it is as it was.

| The bar's Claude box: before (left) and after (right); top at 1280 x 800 drawn at 2x, below at 150% |
| --- |
| ![Four close-ups of a box with a pixel plug and the word Claude in a blue frame. On the left, the plug's cord nearly touches the frame, with more room after the word. On the right, the room is the same on both sides.](log/v266-claude-box-even.jpg) |

### Version 267

- **In Make it comfy, the choice pressed stays where it was pressed, and Done stays at the
  top right.** Making the letters as big as they go is the first thing someone who finds
  reading hard does here. On a phone, pressing Biggest grew everything above it, so the key
  went 240 pixels down the panel from under the finger that pressed it, and Done went from
  beside Make it comfy to under it, from the top right to the left (round P7 on a phone,
  Maureen). Now the panel goes up as far as the words above the pressed choice grew, so it
  stays where it was (508 pixels down a 390 phone before and after, 507 at 360, 444 at 1280),
  and once letters chosen have come it is put back again (comfort.js). The panel's name takes
  two lines before Done or Close leaves its row, which it does only where not even the
  name's longest word fits beside it: Menu in OpenDyslexic at its roomiest at 320 and 360.
  The head stays at the top of the panel as before (round 113), with its line under it once
  something has gone under it.

| Make it comfy on a phone at 390 x 844, drawn at 1.5x: as Biggest is pressed (left), after it on main (middle), and after it now (right) |
| --- |
| ![Three pictures of the Make it comfy panel. On the left, at the usual letters, Make it comfy with Done beside it, and the Biggest key a little over halfway down. In the middle, after Biggest is pressed, everything is bigger, Done is under the title on the left, and Biggest has gone far down the panel. On the right, after the same press now, Make it comfy is on two lines with Done beside it at the top right, and Biggest, now gold, is where it was pressed.](log/v267-biggest-stays-under-the-finger.jpg) |

### Version 268

- **Make it comfy and the Menu scroll with the site's own square bar.** Make it comfy is
  longer than any laptop's screen (1,622 pixels at 1280 x 800), and the Menu is longer than a
  window snapped to half of one (855 at 768 x 730), and both scrolled with the browser's own
  grey pill, with its arrow, on a paler strip down their right edge, where the page's own (Version
  213) and My notes' (Version 212) had long been square (round 131, Lee, with the browser beside
  a letter on half the screen). Now they have the page's bar in their own paper's colours,
  following the paper chosen: as wide as the page's, never shorter than five times its width,
  set in from its edges, the soft ink on the panel's card, the ink under the mouse, and no
  arrows; on night paper, the pale blue on night. The reel laid over the page, on the night,
  has the page's own. One pixel wider than the browser's own here, it broke Add Pixel Reel to
  Claude in the Menu onto two lines: as wide as the Menu whatever its room, that button had
  kept one line by six tenths of a pixel at 1.75rem a side (and broke beside Windows' own
  scrollbar, 17 pixels wide), so in the Menu it keeps 1rem a side, as it does on a phone, and
  every part of the Menu is the height it was.

| The right edge of Make it comfy at 1280 x 800, the Menu at 768 x 730 (125%), and Make it comfy on night paper, each scrolled a little, drawn three times as big: before (left of each pair) and after (right) |
| --- |
| ![Three pairs of narrow strips. In each left one, a rounded grey bar with a small grey arrow above it on a paler or darker grey strip; in each right one, a square bar in the panel's own ink, dark on cream or pale blue on night, with no arrow.](log/v268-panels-scrollbar.jpg) |

### Version 269

- **At the biggest letters on a phone, no card, menu row or hello ends on a word alone.** A
  paragraph's lines are `pretty`, but at the biggest letters Chrome let "sent to a voice /
  company.", "No cookies. No / trackers. No / adverts.", "you can take in at a / glance." and
  "plays with no / internet." through. The teal hello at the top of the home page broke
  inside its first sentence, "By invitation, for / now. Hello.", and the Menu's rows were
  "Make a pixel / reel" and "Add to your / phone" (round P7 on a phone, Maureen). Now a
  card's words are balanced, as a person's already were, and so are the Menu's, as Make it
  comfy's are; "no internet" is kept together; and the hello keeps "for now" together and
  breaks only between its sentences where the first fits a line, "By invitation, for now. /
  Hello.", or else "By invitation, / for now. Hello." at 320. Hello. is a sentence of its
  own, so it may stand alone. A sweep of the home page at 320, 360 and 390, at Bigger and
  Biggest and the usual letters, and at 1280, finds no sentence in a card, the menu or the
  hello ending on one word. What it still finds is kept: two-word names, which must break
  somewhere ("Bigger / letters", "Hear / Charles"), three-word headings in two lines ("Your
  mind / wanders"), the letter on the home page, which is meant to be hard to read, and
  answers in Questions and headings at 320 at the biggest letters. Also kept: "Hear any /
  words / you press" (two lines would need 10 more pixels than the button has beside its
  picture), "The ones / people / ask most.", and the questions' balanced lines ("Does it /
  cost anything?", Version 238).

| At the biggest letters, on main (left) and now (right): the hello and Your words stay put at 390, the next three at 360, and the Menu's two rows at 390 |
| --- |
| ![Seven pairs. The teal hello By invitation, for / now. Hello. becomes By invitation, for now. / Hello. The voice is made by / Pixel Reel itself, not / sent to a voice / company. becomes The voice is made / by Pixel Reel / itself, not sent to / a voice company. Short captions you / can take in at a / glance. becomes Short captions / you can take / in at a glance. No cookies. No / trackers. No / adverts. becomes No cookies. / No trackers. / No adverts. The paragraph about adding Pixel Reel to a phone ends it still plays with no / internet. and now it still plays with / no internet. In the menu, Make a pixel / reel becomes Make a / pixel reel, and Add to your / phone becomes Add to / your phone.](log/v269-no-word-alone-at-the-biggest-letters.jpg) |

### Version 270

- **Under a reel, the buttons end where its frame does at every width.** Where the row under a
  reel is no wider than a phone's, its buttons are each a row wide, ending where the frame over
  them does (round 65), and on a phone the frame keeps 12 pixels at its right for its shadow
  (round 75), so they kept 12 too. But the frame keeps a computer's 16 wherever the window is
  wider than a phone's, and the row can be no wider than one there: in a window snapped to half
  a laptop's screen (768 x 730), a phone on its side (844 x 390), and on every example's page at
  1280 x 800, where the row is a hair under 40rem. There each button stood 4 pixels out past the
  frame at its right (round 131, Lee). Now the buttons keep the room the frame keeps, a
  computer's 16 or a phone's 12. Measured from the frame's cream line to each button's face, on
  a made reel's page and an example's: 4 pixels out before, 0 after, at 768 x 730 (125%), 700 x
  800, 844 x 390, and on the example's at 1280 x 800; at 390 and 320, and on a made reel's page
  at 1024 and 1280, where the buttons are as wide as their words, 0 before and after.

| The frame's corner and the button under it, drawn four or five times as big: before (left) and after (right). Top, a made reel's page at 768 x 730 (125%); below, an example's page at 1280 x 800 |
| --- |
| ![Four close-ups of a dark frame's bottom right corner, its cream line, and a gold button below it. On the left, the gold runs past the cream line at the right; on the right, they end together.](log/v270-row-ends-with-the-frame.jpg) |

### Version 271

- **Try one stands over the line it fills.** On the make page, My notes offers four things to
  try just above its line, each with a gold + before it. The + stood 4 pixels left of the
  line's paperclip under it and the words 10 left of Add a note's (22 with the biggest letters),
  so the panel's two parts did not make one column (round 131, Lee). Now the + has a room as wide
  as the paperclip's key, with as much between it and the words as the line keeps between its
  key and its words, so the + stands over the paperclip and the words start where Add a note
  does, at every size and in every letters; to keep what room the words had, the chip keeps 8
  pixels at its right, not 12. Where the line is narrow and its keys go under it (a phone with
  the biggest letters), there is nothing to stand over, and the chips are as they were. Measured
  from the + to the paperclip's middle and from the words to Add a note's: 4 and 10 pixels off
  before, 0 and 0 after, at 1280 x 800, 1536 x 730, 1920 x 1080, 768 x 730 (125%) and 390, with
  the biggest letters and in OpenDyslexic and Atkinson; no chip on another line but one: with
  the biggest letters on a computer, "Why do cats knead blankets?" takes two, and the list,
  which still shows all four and does not scroll, takes 18 pixels more of the room over it,
  the panel no taller.

| My notes on the make page at 1280 x 800, Try one and the line under it, drawn twice as big: before (left) and after (right) |
| --- |
| ![Two pictures of a dark panel: Try one, four questions each with a gold plus, and under them a line with a paperclip, Add a note and a microphone. On the left the pluses stand left of the paperclip and the questions start left of Add a note; on the right the pluses stand over the paperclip and the questions start where Add a note does.](log/v271-try-one-over-the-line.jpg) |

### Version 272

- **Held sideways, a reel's own page opens with its whole picture, and Play, on the first
  screen.** On a phone on its side the player was as wide as the page let it be, never under
  32rem, so its picture ran past the screen's foot as the letters grew: by 98 pixels at the
  biggest letters at 844 x 390, cutting Play in half, by 41 at Bigger, and by 15 at the usual
  letters at 740 x 360 (round P7 on a phone, Maureen). Now the player there is as wide as
  leaves its picture a rem clear of the screen's foot under the bar, 16 to 21 pixels at every
  size measured (844 x 390, 740 x 360, 667 x 375 and 932 x 430), and at the usual letters at
  844 x 390 it is as before. On a picture that short a computer's Play stood on its foot at
  the biggest letters, 3 pixels over it at 844 x 390 and 3 under it at 667 x 375, so Play is a
  phone's there, as it is held upright, at least 10 pixels clear of the foot past its lip; a
  player under 19rem keeps the smaller Play it had. Its keys go two by two where four do not
  fit a row, one width, under the first screen either way, and the row under the player ends
  where its frame does (Version 270). Not the make page, where the player is under My notes,
  and full screen is as it was. `scripts/site-fit.js` says all well on a reel's page at
  844 x 390, 740 x 360, 390 x 844 and 1280 x 800, at all 27 settings.

| A reel's own page held sideways, on main (left) and now (right): at the biggest letters at 844 x 390 and 667 x 375, and at the usual letters at 740 x 360 |
| --- |
| ![Three pairs of a phone on its side showing a reel's page, the bar across the top and the reel's opening picture, The Sky, under it. On the left of each pair the picture runs off the foot of the screen, the gold Play button cut in half in the first two and its frame's foot cut in the third. On the right the picture is a little smaller, all of it on the screen with its frame, and Play stands inside it under the title.](log/v272-the-whole-picture-held-sideways.jpg) |

### Version 273

- **A moving picture on a page starts with something in it.** Each of the page's moving
  pictures plays a scene from a reel when it comes into view, and a scene timed to Peter's
  words can wait for its word: How it works' first step opens on its place alone until its
  first icon, 2.1 seconds in. On the page, where he is not speaking, it stood as an empty dark
  box for that long as it came into view, as if it had not loaded (round P7 on a phone,
  Maureen, whose walk pictured it empty a second after it came into view). Now each picture,
  when its scene arrives, looks for when the first thing in it appears (more than one pixel
  in 200 changed from its first frame, more than a twinkling star or a drifting cloud change,
  within its first three seconds) and passes over all but 0.4 seconds of the wait, each time
  round where it loops. The first step's first icon is in 0.4 seconds after the picture
  starts, not 2.1. A scene whose first thing comes sooner than that, a place that moves all
  over (the sea), or a picture that stays as it is, starts as before, and with Pictures move
  off each still holds its finished picture.

| How it works' first step at the biggest letters on a 390 x 844 phone, a second after it comes into view: on main (left) and now (right) |
| --- |
| ![Two pictures of a card numbered 1, Ask for a reel. On the left its picture is an empty dark box. On the right the same picture has a teal question mark in it, labelled A question.](log/v273-pictures-start-with-something.jpg) |

### Version 274

- **A double-click on a reel is one press.** The big Play goes as it starts a reel, so a
  double-click on it, which is how many people press anything, sent its second half to the
  picture under it, and a press on the picture plays or pauses: the reel stopped at once, at
  0:00, on its opening sky, the big Play and the title gone and only the small Play under the
  picture to say what had happened. The same on the home page, every reel's page and the reel
  over a page, and in the one-page player in a chat and the skill (round 134, Priya, pressing
  the home page's Play twice on a slow train's wifi; the marker's first pick). Now the second
  (or third) half of a double-click, as the browser counts it, is the first one's, on the
  picture and on the Play key under it: a double-click plays a reel or pauses it, once. A key
  pressed from the keyboard counts none, and two presses of their own, each counted one, still
  play and pause. Next and Back are not changed: pressed twice, they go two scenes. Checked
  with a double-click the browser counts as one: on the big Play, on the picture before Play
  and on the Play key, the reel stopped at 0:00 before and plays after, on the home page, an
  example's page and the one-page player; slowed to a train's wifi, the same.

| The home page's player 3 seconds after a double-click on its big Play: before (left), stopped at 0:00 with its title gone; after (right), playing |
| --- |
| ![Two pictures of the same player. On the left a night sky and hills with no title, the clock at 0:00 of 1:15 and the key under it saying Play; on the right the title PIXEL REEL over the hills, the bar's first mark filling, the clock at 0:03 and the key saying Pause.](log/v274-double-click-is-one-press.jpg) |

### Version 275

- **Want one of your own? ends where its section does.** Under a reel, its own or one of the
  examples', the section that offers one of your own ends on its heading: its words and its
  two buttons, with nothing under them. A heading keeps room under it for what comes next in
  its section, and here nothing did, so that room stood on its own inside the section's own:
  100 pixels from its last button to the section's edge on a phone, against 56 over its first
  words, and 183 against 111 on a laptop (round P8 on a phone, Jo, whose marker saw a band of
  empty cream under See what it is). A heading that is the last thing in its section now
  keeps no room under it, so the section ends 64 pixels under its last button on a phone,
  as the home page's sections do, and 119 on a laptop. No other page has a section that ends
  on its heading; the home page and the make page are as they were.

| Want one of your own? on a reel's page, down to the next section's heading, on a 412 x 915 phone: on main (left) and now (right) |
| --- |
| ![Two pictures of a cream section headed Made with Pixel Reel, Want one of your own?, with a gold Make a pixel reel button and a white See what it is button. On the left a deep band of empty cream lies under the buttons before the next section, On one page, Why the sky is blue. On the right that band is about as deep as the room over the section's first words.](log/v275-own-section-even.jpg) |

### Version 276

- **Play stands under the title's words, the same step at every size.** A reel that opens on
  its title (every made reel, and the site's own) has its big Play under the title's words: its
  top at 60% of the picture, just under where most titles' second line ends. But the words are
  drawn in the picture and grow and shrink with it, and Play is a button of the page's own
  size, so the room between them was a share of the picture: on a computer 7 to 24 pixels, 10
  on the home page beside 16 on an example's at 1280 x 800, 7 under a made reel's "Why is it
  blue?" at 1536 x 730; on a phone 3 to 6 (round 134, Priya). And a title's second line that
  takes two rows, a long question, ran under Play, which hid its end. Now the player works out
  where the words end from the title the reel opens on, as the picture lays it out (its length
  and its second line's rows, `titleFoot` in src/pictures.js, once the pixel font is in), and
  Play stands 12 pixels under the foot of its letters, or, where the picture has less room
  under them than that and Play (a phone's), in the middle of what there is, as far from the
  words as from the picture's foot. Measured from the last row of the words to Play's dark
  edge on the home page, the make page, an example's and a made reel's: on a computer 18 to 22
  pixels under letters standing on their line and 13 to 14 under a y, at 1280 x 800, 1536 x
  730, 1366 x 650, 1920 x 1080 and 768 x 730 (7 to 24 before); at 390, 6 to 9 (3 to 6). A
  question on two rows, swapped into an example's title in the browser: Play over its second
  line before at 1280, 1366 and 390, under it after, with a pixel to spare on the phone.

| The big Play under a title's words: before (left) and after (right). Top, a made reel's page at 1536 x 730; below, an example's title with a question on two rows at 1280 x 800 |
| --- |
| ![Four pictures of a night sky over hills with a gold title and a gold Play button. Top left, Play close under the words Why is it blue?; top right, a little further down. Bottom left, Play covers the end of a question's second line; bottom right, the whole question shows and Play is under it.](log/v276-play-under-the-words.jpg) |

### Version 277

- **A double-click is one press, on every button and link.** Many people double-click everything
  they press, and the browser counts the second click as a press of its own (round 138, Maureen,
  who does, at 1366 x 650 with the biggest letters). So a switch went on and off again: Keep it
  kept the reel and took it off again, saying "Taken off this computer" (when keeping it was over
  before the second click, which on a quick machine it was); Aa and the Menu opened and shut, so
  Make it comfy seemed to do nothing; a question opened and closed, and its answer was left
  highlighted; Sound came back as it was. And a press that moved the page had its second click
  land on whatever came under the pointer: a thing to try on the make page, at her size, brings
  Make my reel into sight and moves the list up 135 pixels, so the second click ticked the
  suggestion two below the one she chose; Delete's question took Delete's place, and the second
  click highlighted its word "good" a few pixels over "Yes, delete it". Version 274 made a
  double-click on a reel one press; now it is one press anywhere: on the way down, before
  anything else hears it, the second click of a double-click is let go when its first pressed a
  button, a link, a question or a label, wherever it lands, and it chooses no word
  (`site/js/onepress.js`). A double-click on words that were not pressed still chooses a word, as
  anywhere; a key's press counts no clicks and is never stopped; and Next and Back count each
  click, as someone clicking them quickly means a scene each time, and quick clicks go on counting
  as one long double-click. Double-clicked at 1366 x 650 with the biggest letters, before and
  after: Aa and the Menu stay open, a question opens with nothing highlighted, Sound goes off,
  Keep it keeps it, the thing to try pressed is the one ticked, and Delete asks with nothing
  highlighted.

| A double-click, before (left) and after (right): Keep it under a made reel, and a question in Questions, at 1366 x 650 with the biggest letters |
| --- |
| ![Two rows of before and after. Top: under a reel, on the left the words Taken off this computer and the button still says Keep it on this computer; on the right, Kept on this computer. It will play with no internet, and the button says Take it off this computer. Below: on the left, the question Does it cost anything? closed; on the right, open with its answer No. It is free.](log/v277-one-press.jpg) |

### Version 278

- **A reel's own page says what a reel is.** Whoever is sent a reel's link, with no words,
  opened a page whose first screen never said what it was: on a phone the bar shows only
  Reelie's face, and the rest is the reel and My notes (round P8 on a phone, Jo). Over the
  player on every reel's page, made or an example's, one line now says "A pixel reel: a
  short cartoon, read aloud." It says nothing about who sent it: the page cannot tell who
  made a reel (its key is kept only on the device it was made on). On a phone it breaks
  after "A pixel reel:" where it takes two lines, and the stars keep clear of it.
- **Its room is mostly the room that was over the player.** 8 pixels between the bar and
  the line (16 held upright, where the page's width sizes the player, not the screen's
  height), and the line straight on the frame. Upright the player is 46 pixels lower at 360
  wide and its keys still on the first screen; on a laptop it is 12 pixels lower, and the
  room the page leaves round the player is 0.75rem more, so Send it to someone is where it
  was at 1280 x 800 (791 of 800), and the make page's frame is as wide as a reel page's
  still (round 65). Where the player is already as narrow as it goes it cannot give room
  back: at 1536 x 730 Send now ends 1 pixel under the foot of the screen on a made reel's
  page (9 over it before) and 10 under on an example's (at it before).
- **Held sideways, the picture and Play stay on the first screen** (Version 272). The line
  is one line there, as wide as the page lets it, and the picture is a line narrower. With
  bigger letters, more space or OpenDyslexic it took two lines or three and pushed Play under
  the foot of the screen, so held sideways at those settings it is kept for a screen reader
  only and the player has the room it had. `scripts/site-fit.js` passes over words clipped
  to a pixel for a screen reader, as those are.

| A reel's own page on main (left) and now (right): on a 360 x 740 phone, held sideways at 740 x 360, and at 1280 x 800 |
| --- |
| ![Three pairs of pictures of the page for Why the sky is blue. In each left picture the player stands under the bar with nothing over it. In each right picture a line over it says A pixel reel: a short cartoon, read aloud: on the phone in two lines, breaking after the colon, with the player and its buttons lower; held sideways in one line, the picture a little smaller and Play still on the screen; on the laptop in one line over the player and My notes, the frame as wide as before.](log/v278-says-what-a-reel-is.jpg) |

### Version 279

- **Done with Rename or Delete, the keyboard is back on the button, and the page stays.** On
  Your reels, a reel's Rename puts a box for its new name under its poster, and its Delete asks
  whether to. Once that was done with (Rename saved, or let be with Escape or Cancel; Delete
  answered No, keep it), the keyboard went to the reel's poster, and the browser scrolled the
  page up to the poster's top to show it: at 1366 x 650 with the biggest letters the reel jumped
  184 pixels down under her, and someone using the keyboard was taken from the buttons to the
  poster above them (round 138, Maureen). Now the button that was pressed has the keyboard back,
  in its row drawn afresh, and the page stays where it is: what was done is said under the
  reel's buttons and read out from the page's status line, as before. Pressed at 1366 x 650 with
  the biggest letters and at 1280 x 800, before and after: Rename then Escape, Cancel or Save,
  and Delete then No, each leave the page and the reel where they were, with the keyboard on
  Rename or Delete (on main the page moved 184 pixels at the biggest letters, and none at 1280,
  where the whole poster was in sight, but the keyboard went to it there too).

| On Your reels at 1366 x 650 with the biggest letters: Rename pressed (left); Escape on main, where the reel jumped down and the poster has the keyboard (middle); and now, where the page stays and Rename has it (right) |
| --- |
| ![Three screens of Your reels. Left: a reel's poster near the top with a box under it holding its name, chosen, and Save and Cancel. Middle: the same poster lower down, outlined in blue, with Rename and Delete under it. Right: the poster where it was on the left, with Rename and Delete under it and a blue outline round Rename.](log/v279-back-to-rename.jpg) |

### Version 280

- **The bar fits itself again when the space between letters changes.** It lets go of one
  thing at a time until it is on one row, and did so again when the letters' typeface or
  size changed, but not their spacing, though Roomy and Very roomy widen every word. Pressing
  one in Make it comfy left Aa on a second row until the page was opened again: held sideways
  at 844 x 390 the bar grew from 72 to 116 pixels and the reel's picture went under the foot
  of the screen, and upright at 390 x 844 Very roomy did the same (round P9 on a phone, found
  measuring Version 278). Now a change of spacing fits it again, as a change of letters does,
  and as the posters, My notes and the player's keys already did. `scripts/site-fit.js` could
  not see it: it changes the size with the spacing, and the bar fitted itself to the size.

| Roomy pressed held sideways at 844 x 390 (top) and Very roomy upright at 390 x 844 (bottom), Make it comfy closed: on main (left) and now (right) |
| --- |
| ![Two pairs of pictures of a reel's page. In each left picture the bar is on two rows, its Aa key alone on the second, pushing the reel down. In each right picture the bar is on one row, the bar's Make button a little shorter, and the reel is higher.](log/v280-bar-fits-new-spacing.jpg) |

### Version 281

- **On a phone, the player's keys stand apart as on a computer.** Each key's cream frame
  stands 4 pixels out from it, and a computer keeps its keys 12 pixels apart both ways, so 4
  of dark run between their frames. A phone kept 12 between the rows but 8 across, so side by
  side the frames met: two cream sides back to back, a bar twice as thick as the frame,
  notched at each end where the frames' corners are cut (round P9 on a phone, seen in its
  pictures at 320). Now a phone keeps 12 both ways, and the room comes from inside each key,
  0.25rem at each side instead of 0.35rem, so the four still share one row from 360 up,
  where each word keeps 4.6 pixels to its key's edge (6.5 before); under 360 they go two and
  two as before. Measured at 320, 360, 375, 390, 412 and 844 x 390 on the home page, a reel's
  page and the make page: the same rows as before, 12 pixels apart.

| The player's keys at 360 x 740 (top) and 320 x 700 (bottom): before (left) and now (right) |
| --- |
| ![Two pairs of pictures of the player's four keys, Back, Play, Next and Sound on, framed in cream on navy. In the left pictures the keys' frames touch side by side, making a thick cream bar between them; in the bottom left the two rows have a dark line between them but the columns do not. In the right pictures every key has its own frame with a thin dark line between it and the next, across and down alike.](log/v281-keys-apart-on-a-phone.jpg) |

### Version 282

- **Rename's box shows a reel's name from its start.** On Your reels, Rename puts a box under the
  reel's poster with its name in it, all chosen, so what is typed takes its place. A name longer
  than the box was shown from its end: "make a proper cup of tea", with How to out of sight, 90
  pixels of it at 1366 x 650 with the biggest letters (round 138, Maureen), and the H of How cut
  by 4 at the usual letters at 1280 x 800, as the box was a few pixels narrower than that name.
  Now the name is still all chosen, and the box shows its start, with the keyboard's place there
  too, where it is read from. Measured with a reel named How to make a proper cup of tea, before
  and after: the box scrolled 90 and 4 pixels on main, none now, at both sizes; and at 390 with
  the biggest letters, five examples' names, the longest 159 pixels wider than the box, start in
  sight.

| Rename's box with a reel called How to make a proper cup of tea, before (left) and after (right): at 1366 x 650 with the biggest letters (top), and at 1280 x 800 (below) |
| --- |
| ![Four boxes, each with Save and Cancel under it and the name in it chosen in blue. Top left: o make a proper cup of tea, its start cut off. Top right: How to make a proper cup, its end out of sight. Below left: How to make a proper cup of tea with the H cut at the box's edge; below right: the same with the H whole and the end of tea just out of sight.](log/v282-name-from-its-start.jpg) |

### Version 283

- **The marks the site draws are not read out, and who reads the reels is said only when it
  changes.** Walked for the first time with a screen reader (round 139: Lee, blind, keyboard
  only, at 1536 x 730, what a screen reader says taken from Chrome's own accessibility tree),
  the site's drawn marks were read as words, as the stylesheet draws them as letters: each
  question in Questions was "Does it cost anything? +" closed and "Do I need Claude? −" open (its
  state is said anyway, collapsed or expanded); How it works' links "Make one now >"; the chosen
  narrator "✓ Chosen"; and the menu's page "Make a pixel reel YOU ARE HERE", where the link is
  said to be the current page anyway. Each mark is now drawn as before and given no words
  (`content: '+' / ''`, as the sorry notice's ! and a thing to try's + already were), and
  a test keeps every mark the stylesheet draws so. And the line under the narrators, "Peter will
  read the reels you make.", was written by the page's script on every visit, which a screen
  reader announces as news: the first thing Lee heard on the home page, before knowing who
  Peter is. The page now comes with Peter's line, and the script writes it only when it says
  something else, so it is announced when someone else is chosen (and, once, on coming back
  with someone else chosen, as the page cannot know before), not on every visit. Read before
  and after on the home page, the make page and the open menu at 390: each name as above
  without its mark, and nothing announced on opening the home page but its title.

| What a screen reader says, before and after; the marks drawn as before |
| --- |
| ![A table of what a screen reader says. A question closed: before, Does it cost anything? plus, button, collapsed; after, without the plus. Open: before with a minus; after, without. A step's link: Make one now, greater than, link; after, Make one now, link. The narrator chosen: tick, Chosen: Peter; after, Chosen: Peter. The menu on the make page: Make a pixel reel YOU ARE HERE, link; after, Make a pixel reel, link, current page. Opening the home page: before, Peter will read the reels you make; after, nothing. Below, the questions as drawn, with their plus and minus.](log/v283-marks-not-said.jpg) |

### Version 284

- **A screen reader is not told a scene's words while Peter says them.** Every player told a
  screen reader each scene as it started, "Scene 2 of 6: Find it. Often outside, in the hall, or
  under the stairs.", in a line read out politely, since the site's first version: as the reel
  played with its sound on, the screen reader said the scene's words over Peter saying the same
  ones, two voices at once (round 139, Lee, blind, with a screen reader). Now what it is told
  depends on whether anyone is saying the words (`sceneNews` in src/player.js, used by the
  site's player and the one-page player in a chat and the skill): as the reel plays on with
  Peter, nothing; when a key moves to another scene while Peter talks (Next, Back, the arrows,
  the bar's keys), its number and name, "Scene 4 of 6: Stop at the red.", and Peter says the
  rest; and while nobody says them, paused or with the sound off, all of it, as before, which on
  the site now includes the first scene once Play is pressed with the sound off, before told
  nothing (the one-page player tells it as it opens). A
  name with its own stop keeps it alone: "Why bother? So your bill is right", not "Why bother?.".
  Listened to on an example's page and in the one-page player, by keyboard, before and after:
  14 seconds of playing with the sound on told two scenes before and nothing now; Next while
  playing, the scene's name alone; with the sound off, and paused then Next, the whole scene, as
  before; and on an example's page, Play pressed with the sound off told nothing before and the
  first scene now.

| What a screen reader is told as How to read your gas meter plays, before and after |
| --- |
| ![A table of what a screen reader is told, before and after. Playing with the sound on: before, each scene's number, name and words, as Peter says them; after, nothing. Next while Peter talks: before, the scene's name and words; after, Scene 4 of 6: Stop at the red. Sound off, and paused then Next: the whole scene, before and after. A name with its own stop: before, Why bother?. with a stop after the question mark; after, Why bother? alone.](log/v284-not-over-peter.jpg) |

### Version 285

- **A poster is called by its lines, with their stops, and Rename and Delete say which reel.**
  A poster is one button or link, and a screen reader called it by all its words run together:
  "How to read your gas meter A chore 39 seconds" on the home page, "How a volcano works Made by
  you Kept until 9 January" on Your reels, where its Rename and Delete were "Rename" and "Delete",
  saying nothing of which reel, in a list of them (round 139, Lee, blind, with a screen reader).
  Now a poster's name is its lines with the stops a reader sees where they break, "How to read
  your gas meter. A chore, 39 seconds" (`posterName` in site/js/reels.js: the server writes it
  into the page with About a minute, shots.js puts in the length once it knows it, and a made
  reel's poster has it from the start), and Rename and Delete end with the reel's name for a
  screen reader alone, "Rename How a volcano works", as the narrators' Choose does. The stops
  were first tried as marks drawn by the stylesheet, which Chrome gave a space each, "meter .
  A chore", which a screen reader may say as "dot": the name is written whole instead. A key
  given back the keyboard after Rename or Delete is found again by its own words, not the
  reel's name after them, which a rename changes. Nothing looks different: the home page's
  posters, and Your reels' keys, are the same to the pixel before and after.

| What a screen reader calls each poster and key, before and after |
| --- |
| ![A table of what a screen reader calls things, before and after. An example on the home page: before, How to read your gas meter A chore 39 seconds; after, How to read your gas meter. A chore, 39 seconds. Under an example's page and on Your reels, the same with a stop after the name and a comma after its kind. Rename and Delete: before, Rename and Delete; after, Rename How a volcano works and Delete How a volcano works. After Rename, a new name and Save, the keyboard is on Rename Power of attorney.](log/v285-posters-named.jpg) |

### Version 286

- **Each small key is named once.** My notes' keys with no word on them (Add a photo or a PDF,
  the microphone, Add this note) each had an aria-label and a title of the same words, the
  title for a mouse held over them. Chrome gave a screen reader the aria-label as the key's name
  and the title as its description, so it could say it twice: "Add a photo or a PDF, button, Add
  a photo or a PDF" (round 139, Lee, blind, with a screen reader). The one-page player's scene
  dots, in a chat and the skill, were "Scene 1: The sky" with "1. The sky" after it. Now each is
  named by its title alone, which names it for a screen reader too (`notesHtml` in
  service/site.mjs, `nameMic` in site/js/notes.js, the dots in src/main.js), and a mouse held
  over a dot shows its name in full, "Scene 1: The sky", in the reel's own language. A test now
  fails any button in the site's pages named both ways. Read in Chrome's accessibility tree,
  before and after: each key has its name and no description.

| What a screen reader is given for each small key, before and after |
| --- |
| ![A table of each small key's name and description, before and after. Add a photo or a PDF: before, Add a photo or a PDF, button, Add a photo or a PDF; after, Add a photo or a PDF, button. The microphone: before, Speak, toggle button, Speak; after, Speak, toggle button. Add this note: the same. A scene's dot in the one-page player: before, Scene 1: The sky, button, 1. The sky; after, Scene 1: The sky, button.](log/v286-named-once.jpg) |

### Version 287

- **Press Play goes once the reel plays.** When a reel made while its page was open is ready,
  the page tells a screen reader "Your reel is ready. Press Play to watch it." in a line only
  a screen reader reads (`watch-says`). The line kept those words while the reel played, so
  anyone reading the page again found Press Play under a reel already playing (round 139, Lee,
  blind, with a screen reader). Now the page empties the line when the reel first plays
  (site/js/watch.js, on the player's `reelplay`, as the tab already drops its Ready), and an
  emptied line is not said aloud. Tried in the browser on a reel made through the make page:
  before, the line still read Press Play three seconds into the reel; now it is empty, and
  nothing more was announced.

| The line only a screen reader reads, before and after Play |
| --- |
| ![A table of the line only a screen reader reads on a reel made while its page was open. When the reel is ready: Your reel is ready. Press Play to watch it., before and after. Three seconds after Play: before, still Your reel is ready. Press Play to watch it.; after, empty, and nothing said.](log/v287-ready-goes.jpg) |

### Version 288

- **A photo or a PDF in My notes says what happens to it.** Someone who found the site by
  searching, wary of handing over a letter with their account number on it, gave My notes a
  photo of it and was told nothing at that moment: what happens to it was on the privacy
  page, six screens down. On the make page the things to try gave way to the photo but kept
  their room, so nothing under them moved, and that room stood empty over it, 125 pixels at
  360 (round P10 on a phone, Lee). Now, under a photo's or a PDF's name, the whole width of
  its box, it says in the privacy page's own words "It goes to Claude to write your reel.
  Pixel Reel does not keep it.", each sentence whole and the first balanced over two lines,
  in the mist the things to try are headed in (7.4 to 1 on the note's blue). It fills most
  of that room: Make my reel and the player stand where they did before the photo at 360,
  390, 1280 and 320 with the biggest letters in OpenDyslexic, as on main. A screen reader
  reads it after the photo's name and before its X. On a reel's own page, where there are no
  things to try, the panel grows with it as with any note.

| My notes on the make page at 360 x 740 with a photo of a letter given to it: before (left) and now (right) |
| --- |
| ![Two pictures of the dark blue My notes panel. On the left, under the heading My notes, an empty band, then a box with a small picture of a letter, the word Photo and an X, then the line Add a note and the gold Make my reel. On the right the box with the photo is taller and starts just under the heading: under Photo it says, in pale blue, It goes to Claude, to write your reel, then Pixel Reel does not keep it, on three lines; Add a note and Make my reel are where they were.](log/v288-file-says-where-it-goes.jpg) |

### Version 289

- **Paper takes the reader's letter size, and a card's number goes over with its card.** Make
  it comfy's letters and spacing were on paper, but not its size: the print rules set every
  page to three quarters of the usual size, whatever the reader chose, so the sheet of a reel
  Maureen printed for her fridge with the biggest letters came out exactly as small as
  anyone's (round 147, measured after round 146 printed the sheet). Now paper is three
  quarters of the reader's own size (`calc(75% * var(--size))`): 12, 13.8 or 15.6 pixels to
  the rem. At the usual size every page prints as before; at the bigger sizes a longer reel's
  sheet takes a second A4 page (the 7 and 9 scene examples; the 6 scene volcano still fits
  one at the biggest letters), as do the longer pages (the home page 8 pages at the biggest
  letters, not 7). Printed with Chrome's own PDF of every page at each size, and in
  OpenDyslexic with the biggest letters and widest spacing: nothing is wider than the paper,
  and no card's words outgrow it.
- A card's number stands 16 pixels over the card, outside what keeps a card whole on a page,
  so when a sheet went over to the next page the top of each number in the row that moved was
  left at the foot of the last one, and the rest of it cut at the top of the next: already on
  A5 at the usual size, and on A4 in OpenDyslexic at the biggest settings, and at every size
  above the usual one with the change above. Now the room the number stands in is the card's
  own margin (the gap between rows and the card's own 4 pixels), the list pulled up by the
  gap, so every card stands where it did (measured in print to the pixel on A4) and the number
  goes over with its card.

| A reel's sheet printed: before (left) and now (right) |
| --- |
| ![Two parts. At the top, the sheet of How a volcano works printed on A4 with the biggest letters chosen: on the left the title, the square to scan and six cards in small print, as at the usual size; on the right the same sheet with bigger words, the cards taller. Below, the same sheet of What is Pixel Reel? on A5 at the usual size, the foot of page 1 above a grey bar and the top of page 2 below it: on the left the foot of page 1 has three small open boxes, the tops of the numbers 4, 5 and 6, and on page 2 the numbers are cut at the top; on the right page 1's foot is empty and each number on page 2 is whole over its card.](log/v289-print-at-your-size.jpg) |

### Version 290

- **On a phone held upright with big letters, the reel's words are on its first screen.** The
  line over a reel's player on its own page, "A pixel reel: a short cartoon, read aloud.",
  took its room from the room over the player, which is room enough for it in one line or
  two. With the biggest letters in OpenDyslexic spaced widest it took four lines, 197 pixels
  at 360 x 740, so the first screen held the bar, that line and the picture, and the reel's
  words ran under its foot after "Sound will start." (round P11 on a phone, Maureen). The
  biggest letters, or any two of bigger letters, more space between them and OpenDyslexic,
  made it three lines or four and pushed the keys under the foot. There, as held sideways
  (Version 272), it is now left to a screen reader, and the player has the room over it it
  had without the line: at 360 x 740 with the most of all three the picture starts 128
  pixels down, not 309, and the words end at 670, on the screen; with the biggest letters and
  one other the first row of keys, Back and Play, is on it too. With one of the three alone
  it takes two lines and the player fits under it at 360 and 390, so it stays, as it does
  with the usual letters. Measured at 360 x 740 and 390 x 844 with each of the three, each
  two of them and all three.

| A reel's own page at 360 x 740 with the biggest letters in OpenDyslexic spaced widest: before (left) and now (right) |
| --- |
| ![Two phone screens of the page for How to read your gas meter. On the left, under the bar, the words A pixel reel: a short cartoon, read aloud. over four lines, then the player: the picture with Play, the clock bar, and the reel's name over three lines, and at the foot only Sound will start. On the right the line is gone and the player starts just under the bar: the picture, the reel's name, the whole of its words, Sound will start. Use Next and Back any time., and the tops of Back and Play at the foot.](log/v290-line-left-to-a-reader-upright.jpg) |

### Version 291

- **Keys two by two are one width.** Where a player's four keys cannot share a row they go two
  by two in two columns, each meant to be half the row. But a column of `1fr` is never
  narrower than its words on one line, and in a pair they keep to one line where they fit, so
  with the biggest letters in OpenDyslexic spaced widest Sound on took 171 pixels at 360 to
  Back's 81, and stood 16 pixels into the row's room at its right: 7 pixels to the frame
  there, 23 at the left (round P11 on a phone, Maureen). Bigger letters in OpenDyslexic
  spaced widest made 71 and 151 at 320, 4 pixels to the frame, and the biggest letters 130
  and 243 on a laptop at 1024 x 768. Now the columns are always half the row each, and where
  a key's words do not fit their half they take two lines, as Version 139's did where they
  did not fit at all. Measured on a reel's page at 320, 360, 390 and 412 with the usual
  letters, bigger, the biggest, and the most of all three, and on the home page, the make page
  and a reel's page at 768, 1024 and 1280: every pair one width, the same room at both sides.
  Where Sound on takes two lines the keys are 10 pixels taller, and a laptop's first row of
  keys stands where it did.

| A reel's keys at 360 x 740 with the biggest letters in OpenDyslexic spaced widest: before (left) and now (right) |
| --- |
| ![Two phone screens of a reel's player, its words over four keys two by two. On the left Back and Next are narrow and Play and Sound on twice as wide, Sound on all but touching the player's right edge. On the right the four are one width, the same room at both sides, Sound on over two lines.](log/v291-paired-keys-one-width.jpg) |

### Version 292

- **A reel's sheet fits the paper it is printed on.** On paper the reel's square now stands
  beside its name, with the words that go with it and where it came from (A pixel reel, from
  pixelreel.pro) under the name, where they were under the square and under the scenes.
  Under the name, the square took a sixth of the page, and on US Letter at the usual size a
  sheet of seven or nine scenes went over onto a second page with nothing on it but that
  last line (round 148, measured after round 146 printed the sheet). With that line moved
  alone, the second page was empty, as the last card ended a few pixels from the foot of
  the first. Now every example's sheet and a made one print on one page of Letter at the
  usual size, the seven and nine scene ones on one page of A4 at the middle size (two
  before), and five of them on one page of Letter at the biggest letters (two before).
- Three scenes went across whatever the paper, and a card too narrow for its longest word
  broke the word in two (Volcanoe s, undergroun d,). Over the seven examples and a made reel,
  each at eight Make it comfy settings, three across broke words in 47 of the 64: on A5 from
  the middle size, and in OpenDyslexic even at the usual size, and on A4 and Letter too in
  OpenDyslexic with the biggest letters and widest spacing. Now three go across only where each card is
  at least 12.5rem wide, or 14.5rem in OpenDyslexic, whose letters are wider: the examples'
  longest words, Remember and underground, need 11.9rem at the widest spacing, and 14rem in
  OpenDyslexic. Otherwise two go across, or one. None breaks a word now (throw-in breaks at
  its own hyphen, at Atkinson's widest). It costs pages where the paper is narrow: on A5 two
  go across at every size (three had room for the examples' words at the usual size, only
  just), and in OpenDyslexic with the biggest settings on A5 one does, 7 to 10 pages for
  these sheets. Over the 64, Letter takes 103 pages (109 before), A4 93 (100) and A5 230 (185).
- Measured with Chrome's own PDF of each sheet on Letter, A4 and A5, and each laid out at
  its paper's width for its words, with no scrollbar: with one the page is 15 pixels
  narrower than paper, and the check finds words broken that print whole. On a screen the
  sheet's part of a reel's page is the same to the pixel at 1280 and 390.

| A reel's sheet printed: before (left) and now (right) |
| --- |
| ![Two parts. At the top, What is Pixel Reel?, nine scenes, printed on US Letter: before, two pages, the first with the title, the square under it, its words beside it and nine cards in three rows, and the second empty but for the line A pixel reel, from pixelreel.pro at its top; now, one page, the square at the top right beside the title, and under the title To hear it read out, point a phone's camera at this square. and A pixel reel, from pixelreel.pro, then the nine cards. Below, How a volcano works on A4 in OpenDyslexic with the biggest letters and widest spacing: before, three cards across, their words in narrow columns, Volcanoes broken into Volcanoe and s, and underground into undergroun and d; now, two cards across, wider, every word whole.](log/v292-the-sheet-fits-its-paper.jpg) |

### Version 293

- **Full screen held sideways leaves the words room.** On a phone on its side a reel that
  fills the screen puts its words beside its keys, the keys on one row as wide as their words
  make them. With the biggest letters in OpenDyslexic spaced widest the four keys took 593 of
  740 pixels, so the words had 106, out of which "numbers," ran under Back, and the picture
  over them was 184 x 103; at 667 x 375 the words had 33 pixels (round P11 on a phone,
  Maureen). At its end the end card was taller than that picture and lay over the whole
  screen, the keys gone. Now the words have at least 30 in every 100 of the width, and the
  keys may leave their one row, so where four do not fit beside the words they go two by two,
  one width (Version 291): at 740 x 360 the words have 267 pixels and the picture is 290 x
  163; at 667 x 375, 194 and 263 x 148; the biggest letters alone at 667 x 375, and bigger
  letters in OpenDyslexic spaced widest at 740 and 667, go two by two too, nothing running
  out of the words. At its end Make a pixel reel stands over the picture with Again beside
  it, as with the usual letters. Bigger letters alone, roomy and the usual letters keep four
  keys on one row, every pixel where it was, measured at 740 x 360, 667 x 375 and 844 x 390.

| A reel filling the screen of a phone held sideways at 740 x 360, with the biggest letters in OpenDyslexic spaced widest: before (left) and now (right) |
| --- |
| ![Two pictures of a phone on its side playing How to read your gas meter, full screen. On the left the meter is small at the top, and under the strip the words Write down the numbers, left to right run in a narrow column under four keys in a row, Back over the word numbers. On the right the meter is bigger, and under the strip the words sit in three lines at the left beside the keys two by two: Back and Pause, Next and Sound on.](log/v293-full-screen-sideways-words-room.jpg) |

### Version 294

- **Aa stays in the bar after the plug has gone.** Where the bar across the top runs out of
  room it lets go of one thing at a time, and the comfort box, Aa, went before Claude's plug.
  So with the biggest letters at 360 and 390, with bigger letters or OpenDyslexic at 360, and
  with the usual letters at 320, Aa was gone from the bar, and with the biggest letters it went
  the moment they were chosen with it: whoever had just made the letters bigger lost the box
  that did it, and Make it comfy was the menu's eighth row, 1,180 pixels down it at 360 (round
  P11 on a phone, Maureen). Now the plug goes first (the menu still holds it, a big gold Add
  Pixel Reel to Claude); then Reelie gets smaller and Menu, Make and Aa a little narrower (a
  quarter of a rem at their sides, Aa still 2.75rem square); and only then, last of all, Aa
  goes. Measured on the home page at 320, 360, 390 and 412 with the usual letters, bigger,
  the biggest, OpenDyslexic, the widest spacing, and the most of each: Aa is now in the bar in
  every case but 320 wide with two of the three raised or all three, where Reelie, Menu and
  Make alone fill it. Where both fit, as with the usual letters at 360 and wider, nothing has
  moved. On a wider screen the bar never gets this far.

| The bar across the top on a phone, main (left) and now (right): at 320 with the usual letters, at 360 in OpenDyslexic, and at 360 and 390 with the biggest letters in OpenDyslexic spaced widest |
| --- |
| ![Four pairs of a phone's bar. In each, Reelie, Menu and the gold Make. On the left, the first, second and fourth end with Claude's plug in a framed box and the third has no box after Make; on the right all four end with a framed box reading Aa in gold, in the third and fourth with Reelie a little smaller.](log/v294-aa-outlasts-the-plug.jpg) |

### Version 295

- **A name that would take three lines beside its time has the whole width.** Under a reel's
  picture its name, or the scene's, stands beside the time, and on a narrow player with the
  biggest letters the room the time leaves broke it into three short lines: "3. Read / left /
  to right" beside "0:13 / 0:39" at 360, a word alone in the middle (round P11 on a phone,
  Maureen). Now, where any name would take three lines or more beside its time, the player
  measures it with the time on a line of its own under it, and keeps that where the room kept
  for the names is less: "3. Read / left to right", then the time. On two lines a name stays
  beside its time, as everywhere. Measured at 320, 360, 390 and 412 with the usual letters,
  bigger, the biggest, OpenDyslexic, the widest spacing, and the most of each: the room under
  the picture is less in every case it changes (453 pixels to 361 with the most of all three
  at 320; 337 to 325 at 360 and 390; 10 to 12 less with the biggest letters, or bigger with
  OpenDyslexic spaced widest, at 320 and 360; 10 with bigger letters at 320), and the same in
  every other. On a wider screen only the home page's first player at 1024 x 768, with the
  most of all three, changes, 14 pixels less; the usual letters never do.

| A reel's own page at 360 x 740 with the biggest letters in OpenDyslexic spaced widest, paused on its third scene: before (left) and now (right) |
| --- |
| ![Two phone screens of a reel's player paused on the gas meter. On the left, under the picture, the gold name 3. Read, left and to right on three lines, with 0:13 / 0:39 beside its first; on the right the name on two lines, 3. Read and left to right, with 0:13 / 0:39 under it in grey. The words and keys under them are the same, a little higher on the right.](log/v295-time-under-a-long-name.jpg) |

### Version 296

- **What Send and Keep say is under the button pressed.** Under a made reel, Send it to
  someone and Keep it on this computer say what they did on a line kept for it (Version 190),
  and that line came after all the buttons. Where they go one under the other, as with
  Chrome's own letters at Very large on a laptop (a row 32rem wide at 1366 x 650), in a window
  800 wide, or in OpenDyslexic spaced widest, it came 136 pixels under Send, and 248 for
  whoever made the reel, with Make another reel there too: past the foot of the screen, so
  Link copied was all that showed, and nothing said what to do next (round 149, Maureen). Now,
  where the buttons go one under the other, the line is straight under Send, 20 to 24 pixels
  under it, and Keep's words take the same line, just over Keep. Its room is kept there, as it
  was, so nothing moves when it is said; at rest Keep and Make another reel stand a line lower.
  A phone that hands the link to its own sheet keeps the order it had, as it keeps no room.
- **And it is a row of its own, whatever it says.** As wide as its words, the line sat beside
  the last button where they fitted and under the buttons where they did not, and it says
  three things of three lengths. In OpenDyslexic at 1280 x 800, Kept on this computer pushed
  Too much to take in? and the small print 35 pixels down, and Taken off this computer sat
  beside Make another reel and let them back up; it moved them 57 pixels with the biggest
  letters in OpenDyslexic spaced widest at 1366 x 650, 46 with the biggest letters at 1024 x
  768, and 40 with bigger letters in OpenDyslexic at 1600 x 900. Pressed Keep and then Take it
  off at nine settings, nothing moves now. Where the line used to fit beside the buttons, at
  1920 x 1080 and in OpenDyslexic at 1440, its room is a line under them, so Too much to take
  in? starts 35 to 40 pixels lower; at 1280, 1366 and 1536 nothing under the reel has moved.
  An example's page, where Send is alone in its row and says its words beside itself, is as it
  was.

| A made reel's page, as its maker: at 1366 x 650 with Chrome's letters at Very large, after Send it to someone, before (left) and after (right); in OpenDyslexic at 1280 x 800, at rest, after Keep it on this computer and after Take it off this computer, before (middle row) and after (bottom row) |
| --- |
| ![Top: two pictures of the gold Link copied button under the reel's notes. On the left, Keep it on this computer and Make another reel follow it, and no words about what to do next. On the right, Now paste the link into an email or a message. in gold sits straight under Link copied, over Keep it on this computer. Below, two rows of three pictures of the buttons under a reel in OpenDyslexic. In the middle row, Too much to take in? sits right under Make another reel at rest, lower once Kept on this computer. It will play with no internet. appears under the buttons, and back up when Taken off this computer. sits beside Make another reel. In the bottom row, a line's room stays under Make another reel in all three, and Too much to take in? never moves.](log/v296-said-under-the-button.jpg) |

### Version 297

- **On a narrow player, Play stays under the title's words.** On a player narrower than 19rem
  (a phone's), Play stands 12 pixels over the picture's foot, under the words of the title
  the reel opens on. It grows with the letters chosen, and the picture does not, so with the
  biggest letters it stood 2 pixels under "Read it in a minute" at 360 and covered it at 320,
  and with bigger letters it touched it at 320 (round P11 on a phone, Maureen). Now it is no
  taller than the room under the words leaves with 8 pixels over it and 12 under it (the
  picture is 9/16 of its width, and the player says where the words end): 51 pixels tall with
  the biggest letters at 360, not 57, and 42 at 320, where the whole picture is pressed to
  play too. Measured on a reel's page at 320, 360 and 390 with the usual letters, bigger, the
  biggest, OpenDyslexic, the widest spacing, and the most of each, and on the home page and
  the make page at 320 and 360: it is 8 pixels or more under the words in every case, and
  with the usual letters, OpenDyslexic or the widest spacing it is where it was. A player
  whose reel opens on a picture has Play in the middle, as before.

| The picture of a reel that opens on its title, with the biggest letters in OpenDyslexic spaced widest, main (left) and now (right): at 320 (top) and 360 (bottom) |
| --- |
| ![Four pictures of the title GAS METER with a gold Play under it. Top left, at 320, Play covers the line Read it in a minute; top right it shows, Play under it, a little shorter. Bottom left, at 360, Play's dark edge touches that line; bottom right there is a gap between them.](log/v297-play-under-the-title-words.jpg) |

### Version 298

- **No row of stars along the foot of the bar.** The home page's first sky keeps its stars
  9 pixels clear of the words, and they begin two rows down. Where the words come so near the
  top that the room over them is thinner than that, as with Chrome's letters at Very large at
  1366 x 650 or 1280 x 800, the only sky left over the words was one row, and its stars,
  thickest there, stood in a line along the bar's foot: three at 1366, two at 1280, the only
  stars over the words (round 149, Maureen). Now a sky that thin over the words is left
  plain. Measured at 1366 x 650 and 1280 x 800 with Chrome's letters at Very large: no star
  over the words. At 1536 x 730, 1920 x 1080 and 390 x 844 with the usual letters, and in the
  foot's sky, which goes on from the dusk over it, the stars are where they were.

| The top of the home page at 1366 x 650 with Chrome's letters at Very large: main (top), with three stars in a line under the bar, and now (bottom), plain |
| --- |
| ![Two pictures of the bar of Pixel Reel, with Menu, the gold Make a pixel reel now, Claude and Aa. In the top one, three small pale stars sit in a line just under the bar, far apart; in the bottom one the dark sky under the bar is plain.](log/v298-no-stars-along-the-bar.jpg) |

### Version 299

- **On a phone, My notes' words have the room inside its edges.** On a screen up to 30rem
  wide, My notes kept 0.85rem inside each edge, so the room grew with the letters chosen: 18
  pixels with the biggest letters, where the words have none to spare. With the biggest
  letters in OpenDyslexic spaced widest, at 360 x 740 "cats knead" needed 203 pixels and had
  201, and "Add a note" 222 and had 221, so each took a line more, and Make my reel stood
  under the foot of the screen, its top 20 pixels showing (round P12 on a phone, Maureen).
  Now the room is 12 pixels whatever the letters: the first thing to try takes three lines
  and Add a note one, and Make my reel ends at 739 of 740. Measured on the make page at 320,
  360, 375, 390, 412 and 480 with nine settings, main and now: nothing is taller anywhere,
  Make my reel is higher in ten cases of 54 (by 26 to 66 pixels) and where it was in the rest, and
  at 390 with bigger letters the line has its keys beside it, as at 412.

| The make page at 360 x 740 with the biggest letters in OpenDyslexic spaced widest, main (left) and now (right) |
| --- |
| ![Two pictures of My notes on a phone. Left, Why do cats knead blankets? takes four lines and Add a note two, and only the top edge of Make my reel shows at the foot of the screen. Right, the question takes three lines and Add a note one, and Make my reel shows whole.](log/v299-make-my-reel-on-the-first-screen.jpg) |

### Version 300

- **A letter pasted in is not the reel's name while it is written.** From the make page, a
  reel's page stands what was asked for over the picture and in the tab until Claude names
  the reel (Version 120). For writing pasted in to explain, that was its first words: a
  letter's greeting and the account number under it, "Dear Customer, Account number…" under
  the picture, and the whole number, 4471 2290 18, in the tab, and so in the browser's
  history (round 150, Lee, who pasted their energy company's letter as it came). Now writing,
  told apart from a request as it is when sent (more than one line, or longer than the 600
  letters a request may be), shows Your reel, as a photo or a PDF always has. A question
  typed in shows itself, as before.

| A reel's page 2 seconds after Make my reel at 1536 x 730 (125%): a pasted letter on main (top) and now (middle), and a typed question now (bottom) |
| --- |
| ![Three strips of the words under a reel being made, each over Claude is writing it: about half a minute. Top, in gold, Dear Customer, Account number…; middle, Your reel; bottom, Why did my energy bill go up…](log/v300-a-letter-is-not-a-name.jpg) |

### Version 301

- **A scene's number is a tab on its card.** Under a reel, each scene's card has its number
  in a gold square at its top left. It stood 16 pixels over the card and 36 into it, over the
  corner of the scene's picture, as How it works' steps do on the home page, whose pictures
  are drawn with that corner empty. A reel's pictures are not: on a phone it stood on a
  sunset's bands (round P12 on a phone, Jo), and on a computer on a volcano's smoke and the
  first line of a list. Now it is a tab on the card's top, flush with its left edge, its foot
  the card's own top line, and over no part of the picture: measured on six scenes at 360,
  412 and 1280, 36 pixels over each picture on main, none now. The cards stand apart by the
  tab and the 24 pixels its corner had, and the first card's number is as far under Print it
  as before. How it works and the printed sheet are as they were.

| A reel's scenes under it, main (left) and now (right): at 412 x 915 (top) and 1280 x 800 (bottom) |
| --- |
| ![Pairs of pictures of a reel's scenes as cards, each with a gold number at its top left. On the left the number covers the top left corner of the picture: the volcano's smoke in scene 4 and the list in scene 6 at 1280. On the right the number sits on the card's top edge like a tab, and the whole picture shows.](log/v301-a-scenes-number-is-a-tab.jpg) |

### Version 302

- **My notes' scrollbar is on a track.** Whatever scrolls in My notes (a long question or a
  letter in the line, many notes, the things to try) has a square cream bar, with no track
  under it (Version 212). With a letter pasted in whole, ten times as long as the line shows,
  the bar was a cream block hardly taller than it was wide, standing loose beside the arrow
  key: a stray mark, not something that scrolls (round 150, Lee). Now it runs on a track of the dusk
  blue the site's skies use, from the top of the line to its foot, and is never shorter than
  four times its width (32 pixels), as the page's own is never shorter than three. Firefox,
  which draws its own, has the same two colours. Looked at with the letter in the line at 1536
  x 730 (125%) and 1280 x 800, and with twelve notes, main and now.

| My notes' line at 1536 x 730 (125%) with a letter pasted in, scrolled half way, twice as big: main (left), a small cream block standing loose to the right of the words; now (right), a cream bar on a dusk blue track from the line's top to the arrow key |
| --- |
| ![Two close pictures of a dark box of a letter's words about unit rates and standing charges, a paperclip at the bottom left and a cream arrow key at the bottom right. On the left a small cream block stands alone to the right of the words, halfway down. On the right a thin dusk blue track runs down from the top to the arrow key, with a taller cream bar on it halfway down.](log/v302-a-scrollbar-on-its-track.jpg) |

### Version 303

- **The page has one width.** The bar and the top of the home page were 82rem wide, and
  everything under them 74rem, from the site's first version. Up to a window about 1400
  pixels wide both are the window less its edges, so they met; on a wider one (1440, 1536,
  1920, 2560 wide) the bar and the top started 64 pixels left of every part under them and
  of the foot, and ended 64 pixels right of them (round 151, Priya, on a 2560 x 1440
  monitor). The top's big words need its width: at 74rem, "Don't read it." took three lines
  at 1920 and its buttons stood one under the other. So now every part has it: the home
  page's parts, the foot and the other pages that share them are as wide as the bar, and
  start and end where it does. Their words keep their own measure, as before; what grows
  is their rows of cards and pictures. At 1920, the six cards of who it is for have room for
  "You're the one explaining" on one line, and each narrator's Hear and Choose stand side by
  side. Up to 1400 pixels nothing has moved. Measured at 1280, 1440, 1536, 1920 and 2560:
  the bar, the top's words, every section's heading and the foot start on one line; the
  layout check is all well at 1536, 1920 and 2560 at all 27 settings.

| The home page at 1920 x 1080, scrolled past its top, with a red line where the bar's logo starts: main (left), where The idea and everything under it start 64 pixels in from it, and now (right), where they start on it |
| --- |
| ![Two pictures of the foot of the home page's night scene and the start of the cream part under it, The idea, Same letter. Two ways to take it in. On the left the bar's logo and the top's words start on the red line, and The idea, its heading and its numbered steps start a little to its right; on the right all of them start on the line.](log/v303-one-width.jpg) |

### Version 304

- **The line over a reel ends where it starts, inside the frame.** Upright, "A pixel reel: a
  short cartoon, read aloud." over a reel's player starts at the inside of the frame's cream
  line, but could run to the page's edge, past the player into its shadow. From 410 to 420
  wide it fitted one line that way and ended 1 to 11 pixels past the frame, 9 at 412, a common
  Android phone (round P13 on a phone). Now it ends at the inside of the frame's cream line on
  the right as well: from 410 to 420 it breaks after "A pixel reel:", as from 320 to 405, and
  the player is 29 pixels lower there, its keys still on the first screen. Measured at 360,
  390, 405, 410, 412, 414, 420, 428, 440, 600, 768 and 1280 upright, and 844 x 390, 740 x 360
  and 667 x 375 held sideways (where it keeps its own width, past the player's edge, on one
  line): it is where it was at every width but 410 to 420.

| A reel's page at 412 x 915, main (left) and now (right) |
| --- |
| ![Two pictures of the top of a reel's page on a phone. Left, the line A pixel reel: a short cartoon, read aloud. is on one line and its last word runs past the right edge of the player's frame. Right, it breaks after A pixel reel: and ends well inside the frame.](log/v304-the-line-ends-with-the-frame.jpg) |

### Version 305

- **A player with My notes beside it is no wider than the page.** On the make page and a
  made reel's page, the player and My notes beside it are as wide as the screen's height
  lets the player be, up to 83rem: a rem wider than the page (Version 303). Where the page is
  over 983 pixels tall (a browser filling a 1920 x 1200 or 2560 x 1440 screen, say: 2560 x
  1305 for Priya, round 151), their frame stood 8 pixels past the bar and the foot at each
  side. Now it is never wider than the page, and starts and ends where the bar and the foot
  do; the picture is 936 x 527, not 952 x 536. Where the page is shorter (a browser on a 1920
  x 1080 screen is about 950 tall), the player is smaller and it is as it was, in the middle.

| The make page at 1920 x 1080 of page (a browser filling a taller screen), its left edge one and a half times as big, with a red line where the bar's logo starts: main (left), the frame's cream edge 8 pixels left of it, and now (right), on it |
| --- |
| ![Two tall strips of the make page's left edge: the Pixel Reel logo in the bar at the top, and under it the cream frame round the player, with How to make a pixel reel and Back. On the left the frame's edge is a little left of the red line through the logo's start; on the right it lies on the line.](log/v305-the-player-on-the-pages-line.jpg) |

### Version 306

- **The reels kept on a phone are a button away when there is no internet.** With no
  internet, any page the phone has not kept (Your reels too, until it has been opened once)
  is the "You are not online" page, and the reels kept there, which still play, are listed
  under its test card. On a phone that put the first kept reel more than a screen down: it
  started at 1129 pixels on a 390 x 844 screen, with nothing at the top to say it was there
  but "A reel only does if you pressed Keep it under it" (round P14 on a phone). Leaving the
  test card out would not have been enough: the reel would still start 50 pixels under the
  foot of the screen at 390 x 844, and 209 at 360 x 740. Now, once there is a reel to show,
  "Your kept reels" stands under Try again, and takes the page to them: tapped, the reel's
  poster is whole on the screen under the bar, and a tap on it plays it. The words fit one
  line, and two with the biggest letters, as Back to the start does (Watch a reel you kept
  took three at 320 wide). With nothing kept the page is as it was.

| The page with no internet on a 390 x 844 phone with a reel kept: main (left), now (middle), and after Your kept reels is tapped (right) |
| --- |
| ![Three pictures of the You are not online page on a phone. Left, Try again and Back to the start, then a test card at the foot of the screen. Middle, a third button, Your kept reels, stands between them. Right, the page has moved to Kept on this device, Your reels still play, with the kept reel's poster whole on the screen.](log/v306-your-kept-reels-a-button-away.jpg) |

### Version 307

- **On Dark paper, a paper button on the paper is a dark card framed in cream.** The
  cream paper buttons (Read this page to me at the top of every page that has it, See every
  choice, See the code and Watch the showreel on the home page, Make it comfy's Done, the
  Menu's Close) kept their cream (255, 252, 242) on Dark paper, where they were the
  brightest things on the page, brighter than the gold or teal button each stands second to
  (round 152, Maureen, with the biggest letters). Now they are the paper's own card with its
  light words, framed in its cream line, as the bar's Menu and Aa are and the comfy choices
  beside Done. On a night band (the top and foot of the home page, a reel's foot on its page
  and the make page) and on the reel laid over the page, a paper button is cream on any
  paper, as it always was, as all of those are night whatever paper is chosen.

| The privacy page and Make it comfy, on Dark paper with the biggest letters at 1366 x 650: main (left), Read this page to me and Done in cream, and now (right), dark and framed |
| --- |
| ![Four pictures of the site on dark navy paper. Top left, the privacy page with a teal Make a pixel reel about this and a bright cream Read this page to me; top right the same with Read this page to me dark navy, framed by a cream line. Bottom left, Make it comfy open with a bright cream Done; bottom right Done dark and framed, like the choices under it.](log/v307-paper-buttons-on-dark-paper.jpg) |

### Version 308

- **On a short laptop screen with the biggest letters, the line under a reel's name is on
  it.** A 1366 x 768 laptop leaves a page about 650 pixels tall, and there the player is as
  narrow as it goes (32rem). With the biggest letters, the line over a reel's player (A pixel
  reel: a short cartoon, read aloud.) pushed the line under the reel's name half under the
  screen's foot, its letters cut through: Claude is writing it: about half a minute., then
  Your reel is ready. Press Play to watch it., the one line that says what is happening
  (round 152, Maureen, at 1366 x 650). On a screen wider than it is tall and under 680
  pixels high, with the letters that hide it on a phone held upright (the biggest, or any
  two of bigger, more space between them and OpenDyslexic), that line is now left to a
  screen reader, as it is on the phone (round P11) and held sideways (Version 272): whoever
  has those letters chose them on a page of the site. The player keeps its size, the line
  under its name ends at 640 in 650, not 666, and the frame starts where the make page's
  does (128, not 154 with the biggest letters), so it no longer drops 26 pixels as Make my
  reel opens the reel's page. With the usual letters, or Bigger alone, and on a taller
  screen, it is as it was.

| A reel's page at 1366 x 650 with the biggest letters, just after Make my reel (top) and once the reel is ready (bottom): main (left), its line under the reel's name cut by the screen's foot, and now (right), whole |
| --- |
| ![Four pictures of a reel's page on a dark night. On the left, A pixel reel: a short cartoon, read aloud. over the player, Reelie with WRITING under it, then the reel's name, and under it Claude is writing it: about half a minute. with only the top half of its letters on the screen; under that the same with GAS METER and Play, and Your reel is ready. Press Play to watch it. cut the same. On the right there is no line over the player, which starts higher, and both lines under the name are whole.](log/v308-the-line-under-the-name-on-a-laptop.jpg) |

### Version 309

- **Make my reel is on the first screen of a phone on its side.** On the make page, My notes
  comes first, and was as wide as the player under it let it be (32rem). Held sideways, under
  the 72-pixel bar, that made it 369 pixels tall, and put Make my reel 377 to 433 pixels down:
  half under the foot of a 915 x 412 screen, and all of it under a 390 or a 360 one (round P15
  on a phone). Beside the player, as on a computer, the panel would be as tall as the player,
  which is taller still. Now, on a phone on its side, My notes is as wide as the page in a
  frame of its own. Its two things to try stand side by side, and Make my reel stands beside
  Add a note. The reel about making one is under it in its own frame, as big as a reel's own
  page has it. With the usual letters Make my reel ends at 309 to 326 pixels down at 667 x 375,
  740 x 360, 844 x 390 and 915 x 412, and at 314 on a 568 x 320 phone, with the panel a line of
  dark under the bar there. It is beside Add a note only where the line keeps its keys beside
  its words (32rem of room, 38rem with OpenDyslexic or the widest spacing): elsewhere it is
  under it, as before, and with all three raised it is under the first screen, as a reel's
  keys are. Upright, and a short window on a computer, are as they were.

| The make page held sideways at 740 x 360 (top) and 844 x 390 (bottom): main (left) and now (right) |
| --- |
| ![Four pictures of the make page on a phone on its side. Left, My notes is a narrow panel with two things to try one under the other and Add a note at the foot of the screen; Make my reel is under the screen. Right, My notes is as wide as the page, the two things to try are side by side, and Make my reel stands beside Add a note, all on the screen.](log/v309-make-my-reel-on-a-phone-on-its-side.jpg) |

### Version 310

- **A kept reel says until when.** Under a reel, Keep it on this computer said "Kept on this
  computer. It will play with no internet." over the reel's own line, "Only people with this
  link can watch. It is deleted on 9 January.", which read as two answers: kept for good, or
  gone on 9 January (round 154, Lee). The kept copy goes that day with the service's own
  (sw.js), so it now says so: "Kept on this computer until 9 January. It will play with no
  internet." (`keptSays`, kept.js), the day Your reels says too. At 1536 x 730 it is still
  one line; on a 360 phone two, as before. A reel with no day known says it as it did.

| Under a reel at 1536 x 730 (125%) after Keep it on this computer: main (top) and now (bottom), with the reel's own line under them |
| --- |
| ![Two pictures of the dark row under a reel: a gold Send it to someone, cream Take it off this computer and Make another reel, then a gold line, Too much to take in? with two teal buttons, and a grey line, Only people with this link can watch. It is deleted on 9 January. In the top picture the gold line says Kept on this computer. It will play with no internet.; in the bottom one, Kept on this computer until 9 January. It will play with no internet.](log/v310-kept-until-the-day.jpg) |

### Version 311

- **On a slow connection, the pictures wait for the words.** On a phone on a slow 3G
  connection, each of Peter's recordings took about 3 seconds to come after its scene began
  (2 seconds before the first byte, then 30 to 37 kilobytes at 50 a second). The pictures
  did not wait: a reel's clock ran on in silence, the title came and went with nobody saying
  it, and then the pictures stood still at the scene's end while Peter caught up, every scene
  (round P18 on a phone, timed a second at a time on the gas meter reel). Now the recording
  tells the player when its sound has to wait for more of it (`waiting`) and when it plays
  (`playing`): the player holds the scene's clock while it waits (`stall`), and runs it again
  from where the sound is (`resync`). So the first picture holds until Peter starts, and the
  pictures run with his words. A recording that never comes lets go as before, with the
  browser's voice from the top. On a fast connection nothing changes: the gas meter reel
  plays its 39 seconds in 39, a second at a time as on main. The player page and the player in
  a chat (`src/main.js`) are told the same way; the player page, timed on slow 3G and on a fast
  connection, plays as main does there.

| The gas meter reel on a 390 x 844 phone on a slow 3G connection, 2.5 seconds after Play, before Peter's first recording has come: main (left), the clock at 0:02 and the title shown with nobody saying it, and now (right), the clock at 0:00 and the opening picture held until he starts |
| --- |
| ![Two pictures of the same reel's player, a night sky over blue hills with a moon, a bar of six scene marks, then 1. Your gas meter, Reading it takes about a minute, and Back, Pause, Next and Sound on keys. On the left the sky says GAS METER, Read it in a minute, the first mark is part filled and the clock says 0:02 / 0:39. On the right the sky is empty, no mark is filled, and the clock says 0:00 / 0:39.](log/v311-pictures-wait-for-the-words.jpg) |

### Version 312

- **The make page has a way back to the newest reel made there.** The browser's Back,
  pressed while a reel was written, came back to the make page as if it had never been
  asked for: My notes empty, Try one back, Make my reel ready to make it again, and no word
  of it, so it read as lost, or as one to make twice (round 155, Priya); Back from the made
  reel did the same. Now, for an hour after a reel is asked for on this device, the make
  page says "Your newest reel: Why do airlines sell more seats than the plane has? >" over
  the player and My notes, a link to it, called by its name, or while it is written and has
  none, by what was asked; the reel's own page says how far it has got. It is worked out from
  what the device keeps, so it is there as the page is drawn, and again when Back brings the
  page from the browser's own copy. It stands where a reel's page has its line over the
  player, with the same margins and room, so the frame starts where that page's will (121
  and 120 at 1280 x 800), and the night's stars keep clear of it. In My notes it took two
  lines and squeezed Try one into a strip that scrolled at 1280 x 800, 1366 x 650 and 1536 x
  730. With no reel made here in the last hour the page is as it was.

| The make page after the browser's Back: 3 seconds into the wait at 1280 x 800, main (top) and now (under it); and once the reel is made, on a 390 phone, main (left) and now (right) |
| --- |
| ![Four pictures of the make page on a dark night. In the first, the top of the player, Make a reel, beside My notes and Try one, with nothing over them. In the second the same, with a gold-underlined line over them: Your newest reel: Why do airlines sell more seats than the plane has? and a gold arrow. Under them, two phone pictures: on the left My notes with Try one, the line Add a note and Make my reel under the bar; on the right the same with Your newest reel: Why the sky is blue and a gold arrow over it, on two lines.](log/v312-the-way-back-to-the-newest-reel.jpg) |

### Version 313

- **A link to a video is said to be one as it is put in the box.** On the make page, a
  YouTube link in the box left Make my reel gold, and only once it was pressed did the page
  say "Pixel Reel cannot watch a video. If it has a transcript, copy that and paste it here.";
  Make my reel stayed gold over the link it had just turned away, asking to be pressed again,
  and once a question was typed over the link the refusal stayed up over it (round 155,
  Priya). Now the line says so as the link is put there, Make my reel is not gold for it, and
  both go as soon as the box holds anything else. Pressed all the same, it says so and chooses
  the link, as before. Notes already given still make a reel.

| My notes on the make page at 1280 x 800: a YouTube link pasted in, on main (first) and now (second); a question typed over it after pressing Make my reel, on main (third) and now (fourth) |
| --- |
| ![Four pictures of My notes. In the first, a YouTube link in the box over a gold Make my reel, nothing else. In the second, the same link under the gold words Pixel Reel cannot watch a video. If it has a transcript, copy that and paste it here., and Make my reel in dark blue. In the third, a question in the box with those words still over it; in the fourth, the question alone and Make my reel gold.](log/v313-a-video-link-said-at-once.jpg) |

### Version 314

- **The styles are sent without their notes.** On a phone on a slow 3G connection, a first visit
  to the make page showed nothing for 10.6 seconds (round P18 on a phone). The page cannot be
  drawn before `site.css` has come, and it was 41.5 kilobytes compressed, coming down the same
  line as the fonts and the scripts the page asks for ahead. More than half of it was the notes
  that say why each rule is as it is. Those are for whoever changes the styles, never for a
  browser, so the service now sends styles without them (`bareCss`, `service/static.mjs`): 18.1
  kilobytes. A note between two words leaves a space, so they stay two words, and quoted text is
  left as it is. The make page is now drawn at 9.6 seconds and works at 10.0, against main's 10.6
  and 10.9 (three runs each, the processor slowed 4 times, over HTTP/2 as the service is served).
  Every first visit on any connection takes 23 kilobytes less. The home page, the make page, a
  reel's page and the privacy page at 390 x 844 are the same to the pixel as main's, and the
  file in the project keeps its notes.

  Not done, and why: sending no scripts ahead drew the page at 6.8 seconds, but it then took
  taps for 8 seconds without answering them (working at 14.8), so they are still sent ahead.

| The make page on a slow 3G connection, a first visit: when it is drawn and when it works, main and now |
| --- |
| ![A timeline from 0 to 12 seconds with two bars. Main: nothing on the screen while 41.5 KB of styles come, until 10.6 seconds, then a short gold stretch to 10.9 when it works. Now: nothing on the screen while 18.1 KB of styles come, until 9.6 seconds, then gold to 10.0.](log/v314-styles-without-their-notes.png) |

### Version 315

- **Make it comfy fits a phone zoomed in.** Safari's text size zooms a whole page, so a 390
  phone at 150% lays the site out 260 wide, and at 200% 195 (round P20 on a phone). There, with
  the biggest letters, Make it comfy was 7 to 29 pixels wider than itself, with a scrollbar
  sideways along its foot, and at 200% it was already 23 wider with Roomy spacing. It was the
  same word every time: "OpenDyslexic", the third choice of letters, written in its own wide
  letters, one word that cannot wrap. At 200% with the biggest letters, the panel's name held it
  wide too: "comfy" at 2rem was wider than the panel's room. Now the panel's room is a container
  (`.comfort-in`), "OpenDyslexic" is drawn no bigger than its card has room for, and the name no
  bigger than its room has for "comfy", measured in each kind of letters at each spacing (9.2 to
  10.3 of them across for the one, 3.2 to 4.7 for the other). Where there is room, nothing
  changes: the panel at 390 x 844, 360 x 740, 1280 x 800 and 844 x 390, at four settings each,
  is the same to the pixel as main's. At 260 the panel fits at 25 of the 27 settings (main, 18);
  at 195, at 10 (main, 1). Left, where three things are made bigger at once: at 260 in
  OpenDyslexic with the biggest letters and more room between them the panel's longest words
  ("remembered") are wider than it, and at 195 the bigger sizes are; the menu at 260 in
  OpenDyslexic is 4 pixels wider than itself from "Questions".

| Make it comfy on a 390 phone at Safari's 150% (260 x 563) with the biggest letters, at its choice of letters: main (left), "OpenDyslexic" past the panel's edge and a scrollbar sideways along its foot, and now (right), as big as its card has room for |
| --- |
| ![Two pictures of the Make it comfy panel: Make it comfy and Done at the top, then the choices of letters Atkinson and OpenDyslexic, then Size and Normal. On the left the OpenDyslexic card runs out of the panel's right edge and a grey scrollbar runs along the bottom; on the right the card ends inside the panel like the others, its word a little smaller, and there is no scrollbar.](log/v315-comfy-on-a-zoomed-phone.jpg) |

### Version 316

- **Copy link and Save, in plainer words.** Under a reel, Send it to someone did not say what
  it did, and Keep it on this computer was a puzzle (11 December 2026). Now every Send
  it to someone, under a reel, at its end, on an example's page and in the player over the
  home page, is **Copy link**, and copies the link, on a phone too, where it handed the link to
  the phone's own way of sending; the button keeps its words, and "Link copied. Now paste it
  into an email or a message." is said under it, in the room kept for it (in the player over
  the home page, "Link copied." beside it, where it fits without the player growing: under it,
  that player grew taller than the screen at 1280 x 800, and its own room is kept on a phone).
  Keep it on this computer is **Save**, and "Saved in Your reels on this computer until 10
  January." is said under it; saved, it is Take it off, beside that line. The questions, the
  page about the app, the offline page and the privacy page say Save, and the two reels that
  said Keep it aloud were recorded again. The other ways to send, which do not say copy (Send
  it to them, Send it to my computer), still use a phone's own way.

| A made reel's page at 1280 x 800 after Copy link (top) and Save (under it), main (left) and now (right); and on a 390 phone, after Copy link on main, after Copy link now, and after Save now |
| --- |
| ![Under a reel on main: a gold Link copied button, Keep it on this computer and Make another reel, the words Now paste the link into an email or a message; then Take it off this computer with Kept on this computer until 10 January. It will play with no internet. Now: a gold Copy link, Save and Make another reel, with Link copied. Now paste it into an email or a message.; then Copy link, Take it off and Make another reel with Saved in Your reels on this computer until 10 January. Under them the same on a phone, the buttons one under the other, the words straight under the button pressed.](log/v316-copy-link-and-save.jpg) |

### Version 317

- **A phone set to dark has Dark paper, and no browser repaints the site.** On a phone set to
  dark (round P21 on a phone) the site kept its cream paper, the brightest thing on the screen
  at night. Worse, browsers that darken pages themselves (Samsung Internet's dark mode does, and
  Chrome's when it is switched on) repainted it their own way: the paper a muddy brown, the gold
  buttons' letters pale, the logo's colours and the bar's plug turned inside out, and the pretend
  letter black. They did so even to Cream chosen in Make it comfy. Now, wherever no paper has been
  chosen in Make it comfy, a phone or computer set to dark has the site's own Dark paper, before
  the page is drawn (`boot.js`), and it changes with the phone while the page is open. A paper
  chosen in Make it comfy always wins, Cream too, and is kept; the phone's Dark paper never is,
  and Put it all back gives the phone's back. The home page's Dark paper button, pressed twice,
  undoes itself, so the phone is followed again; on a phone set to dark it is on already, and
  its first press chooses Cream (`scripts/site-press.js` knows). Every light paper says it is light only
  (`color-scheme: only light`), and Dark paper that it is dark, so a browser that darkens pages
  leaves both alone; the page's head says the site does both. Seen in Chromium with its own
  forced dark switched on, the feature Samsung Internet's is built on; nobody has looked on a
  Samsung phone yet. A phone set to light sees nothing new.

| A 390 x 844 phone set to dark, with Chromium's forced dark on: the home page's top, its letter, an example's page, and the letter with Cream chosen in Make it comfy. Main (top): the browser's own dark, the paper brown, the buttons' letters pale, the logo and plug turned, and even Cream chosen made brown; now (below): the site's own Dark paper, and Cream as chosen |
| --- |
| ![Two rows of four phone screens. In the top row the gold buttons Make a reel and Send it to someone have pale yellow letters, the paper behind the letter and the headings is a dark brown, the letter is nearly black, and in the fourth, where Cream was chosen, the paper is brown too. In the bottom row the same screens are navy with dark letters on the gold buttons, the letter is a dim grey sheet, the logo's face is yellow, and the fourth is cream paper with a white letter.](log/v317-dark-phone.jpg) |

### Version 318

- **On the home screen, the foot has Your reels, not Add to your phone.** Opened from a phone's
  home screen (round P22 on a phone), the menu had long left out Add to your phone, but the
  foot of every page still offered it, and it led to "You have it. This is Pixel Reel, on your
  home screen." There the foot now has Your reels in its place (`data-in-app`), the reels made
  on that phone, so it still has nine links, three to a row where there is room. In a browser
  the foot is the same to the pixel as main's at 390 x 844 and 1280 x 800 on the home page, the
  phone's page and a made reel's page. Walked in the same round, nothing to fix: a reel's link
  that has expired or been deleted ("No reel here", upright, sideways and at 360), a link with a
  full stop, a bracket or a quote stuck to its end by a message app (sent on to the reel), and a
  reel deleted while it is open (it plays on what it has; a reload says No reel here).

| The foot of the home page on a 390 x 844 iPhone, opened from its home screen: main (left), Add to your phone; now (right), Your reels in its place |
| --- |
| ![Two pictures of the night-blue foot of the page, Pixel Reel and Watch it. Don't read it. above a column of links: Add to Claude, Make a pixel reel, Examples, then on the left Add to your phone and on the right Your reels, then Press kit, Privacy, Terms, Credits and The code, with the sleeping reel at the bottom.](log/v318-app-foot.jpg) |

### Version 319

- **The reading ruler's edges go between lines, not through them.** With the pointer on the
  words she read, the ruler's gold edges ran through the lines above and below, the sentence
  under the headline among them, so they looked struck out (round 157, Maureen, the biggest
  letters, the ruler on): a band of one depth centred on the pointer puts its edges three
  quarters of the way down the lines either side. Now, on a line of words, the band holds an
  odd number of that text's lines, as near its usual depth as that goes, with the line read in
  the middle; then each edge moves, up to a line and a half, to where it runs through no words
  across the page, or the fewest, those in the column read counting double, never into the line
  read and never over the bar at the top. Off the words, and for the keyboard, it is as it was;
  and once the page has scrolled under a pointer held still, it lines up again. With the pointer
  on lines across the home page, the make page, the privacy page and the questions, its edges
  ran through 581 lines at 1366 x 650 with the biggest letters, 252 at 1280 x 800 and 311 at
  390 wide; now 15, 18 and 21, and the line read is whole every time.

| The ruler with the pointer on a line at 1366 x 650 with the biggest letters, main (left) and now (right): the home page's first screen, and the pension letter |
| --- |
| ![Four pictures. Top left: the gold lines run through Don't read it. and through a short cartoon, read to you in a. Top right: the top line runs just under Don't read it., the lower one between a short cartoon, read to you in a and warm voice. Bottom left: the lower line runs through Pension Schemes (Disclosure of Information). Bottom right: the band runs from just above Dear Member, to just under that line.](log/v319-the-ruler-between-lines.jpg) |

### Version 320

- **On the make page, what is typed or pasted anywhere goes into the line.** On a laptop the
  make page opens with the keyboard nowhere, so a first visitor who typed their question
  straight away, or pasted a link they had copied, saw nothing happen and no word why
  (overnight round 1, a first visit at 1280 x 800): the line had to be clicked first, which a
  search page, a chat box and a page of notes never ask. Now a letter, a figure or a mark typed
  with the keyboard anywhere on the page puts the keyboard in the line and is written there, and
  a paste anywhere goes into it where its caret is (a copied picture or PDF is clipped on, as
  when it is pasted into the line), so Make my reel turns gold. Space still moves the page,
  the keys held with Ctrl, Alt or the command key are still the browser's, and anything that
  takes the keyboard itself is left alone: the player, whose keys are its own, the menu and
  Make it comfy. The keyboard is not put in the line as the page opens: a phone would cover
  half the page with its keys, and a screen reader would start in the middle of it. Beside a
  made reel a paste goes to My notes the same way, but typing does not, as the keys there are
  the player's.

| The make page at 1280 x 800 after "why is the sea salty" is typed without clicking anything: main (left), nothing; now (right), in the line, with Make my reel gold |
| --- |
| ![Two pictures of the make page: the player saying Make a reel beside My notes. On the left My notes shows four things to try, an empty Add a note line and a dark Make my reel button. On the right the line says why is the sea salty with its caret after it, and Make my reel is gold.](log/v320-type-anywhere.jpg) |

### Version 321

- **A reel's keys work wherever on its page the keyboard is.** Space plays and pauses a reel,
  the arrows move a scene, M switches the sound and F fills the screen, but only once the
  keyboard was in the player. On a made reel's page opened from its link at 1280 x 800, with
  nothing clicked yet, Space moved the page 616 pixels down, the reel out of sight and not
  playing, and the other keys did nothing (overnight round 1, a first visit on a laptop): a
  video's page plays on Space from the moment it opens. Now a made reel's page and an example's
  own page, each of which is one reel's, take the reel's keys from the whole page, as the player
  in a chat always has, and K plays and pauses too, as it does on a video's page. A key written
  in My notes is still a letter, Space on a button still presses that button, the menu and
  Make it comfy keep their own keys, and while a reel is still being made Space moves the page
  as before. The home page and the make page, which are not one reel's, are as they were.

| A made reel's page at 1280 x 800, opened from its link, after Space is pressed with nothing clicked: main (left), the page has moved down and the reel is not playing; now (right), the reel plays |
| --- |
| ![Two pictures of a made reel's page. On the left the page has scrolled down past the top of the player to the buttons under it and the start of the printed sheet. On the right the page is where it opened, the reel's first scene playing, its bar begun and its Play key saying Pause.](log/v321-keys-anywhere.jpg) |

### Version 322

- **Share video sends the reel itself, so it plays inside the chat.** A reel's link sent in
  WhatsApp shows only its picture, and whoever is sent it has to leave the chat to watch
  (11 Dec 2026: a video can be watched within the chat, as short videos are).
  Under every made reel there is now Share video, gold, over Copy link on a phone: it hands
  the reel's MP4, with Peter's voice, named after the reel, to the phone's own way of
  sending things, so it can go to WhatsApp, Telegram or anything else and play there. The
  service makes every reel's video as soon as its voice is recorded, so it is usually there
  already; while it is not, the line under the buttons says how far it has got ("Making the
  video: 40% done."), then "The video is ready. Press Share video again.", as a phone opens
  its way of sending only straight after a press. On a computer, which has none, the same
  button is Download video, a paper button like Save beside it, and says "Done. It is in your
  downloads." Save the video, shown before only to whoever made the reel, is gone into it.
- **What the buttons under a reel say lies in one place.** Copy link, Save and Share video
  say what they did in the room kept for Copy link's words, one at a time; said in place of
  that room, a line of Making the video where the room took two lines pulled everything under
  it 54 pixels up on a phone, and Save's words did the same. Now the lines lie one over another,
  and the room is as tall as the tallest of them.

| On a phone at 390 wide: main (left), Copy link with its room under it; now, Share video over Copy link while the video is made (middle), and once it is (right) |
| --- |
| ![Three pictures of the buttons under a reel on a phone. Left: a gold Copy link, a gap of two lines, then Save, Too much to take in? and two teal buttons. Middle: a gold Share video, a gold Copy link, the words Making the video: 20% done., then Save and the rest, lower by the same room. Right: the same with The video is ready. Press Share video again. in place of those words, and Save where it was.](log/v322-share-video-phone.jpg) |

| On a computer at 1280 x 800: main (top), Copy link and Save; now (bottom), Copy link, Download video and Save, with Done. It is in your downloads. under them |
| --- |
| ![Two pictures of a reel's page on a computer, the player and My notes above a row of buttons. Top: a gold Copy link and a cream Save. Bottom: a gold Copy link, a cream Download video and a cream Save, and under them in gold Done. It is in your downloads.](log/v322-share-video-computer.jpg) |

### Version 323

- **A poster pressed in Your reels plays its reel.** A poster has a Play in its foot, and an
  example's poster on the home page plays its reel at one press. In Your reels the same
  press opened the reel's page with another Play to press: two presses for every reel watched,
  by someone with a dozen of them who watches several a day (overnight round 2, someone who
  has Pixel Reel open all day). Now the poster notes that it was pressed, for the moment its
  page takes to come, and the page plays the reel as it comes, with Peter's voice, where the
  browser lets a sound start after a press on the page before (Chrome, Edge and Brave do, on a
  computer and on a phone, checked in a real browser). No Play is drawn for the third of a
  second before it starts: the page is marked before it is drawn. Where the browser will not
  (the page asks it first, with a sound that is none), Play is there at once, as ever. Nothing
  else starts a reel: a page opened from its link, loaded again, come back to, opened in
  another tab, or whose reel is still being made, waits for Play. The posters of reels kept
  for when there is no internet do the same. `scripts/site-fit.js` and `scripts/site-press.js`
  say all well on the home page and Your reels at 1280 and 390.

| On a 390 x 844 phone: a poster in Your reels (left) is pressed. Main (middle) opens the reel's page with Play to press again; now (right) the reel is playing, two seconds in |
| --- |
| ![Three pictures of a phone. Left, Your reels with one poster, How to read your gas meter, a small gold Play in its foot. Middle, that reel's page with a big gold Play over its title picture and Sound will start under it. Right, the same page with the reel playing: 1. Your gas meter, 0:02 of 0:39, and the key under it saying Pause.](log/v323-poster-plays.jpg) |

### Version 324

- **With many reels, Your reels has a line to find one by.** Someone who has Pixel Reel open
  all day soon has a dozen reels, and the list keeps thirty. Fourteen were 3,000 pixels of
  posters on a computer and 6,000 on a phone, with nothing to find one by but looking at each
  (overnight round 2). From seven reels, which is more than a computer shows at once, the page
  now has one line over the list, Find a reel, drawn as the box a reel is renamed in. Each
  letter written leaves only the reels whose names have every word of it, in any order, whole
  or in part, whatever the size of the letters; the rest are out of sight, not gone, and no
  picture is drawn again. A screen reader is told how many were found. Nothing found says
  "None of your reels is called that." over Make another reel. Escape empties the line, and
  Enter goes to the first reel found. With six reels or fewer the page is as it was, and
  `boot.js` says before the page is drawn whether the line is there, so the list never moves
  down to make room for it. `scripts/site-fit.js` says all well on Your reels with eight reels
  at 1280 and 390, at all 27 settings.

| Your reels with fourteen reels at 1280 x 800: main (left), three of them in sight; now (right), "gas" written in Find a reel leaves the three about the gas meter (reels the stand-in is still recording show Reelie) |
| --- |
| ![Two pictures of Your reels on cream paper. On the left a grid of posters three across runs off the foot of the screen. On the right a box under the heading has gas written in it, and under it are three posters, each called How to read your gas meter, with Make another reel in gold below them.](log/v324-find-a-reel.jpg) |

### Version 325

- **A press on the picture that pauses a reel shows it on the picture.** A press on a reel's
  picture pauses it, and another plays it on. Paused so, the picture simply stopped: nothing
  on it said why, and the only sign was the Play key under it turning gold, out of the sight
  of someone looking at the picture, and not there at all with the reel filling the screen
  (overnight round 3, a child of eight who cannot read much and taps things: the cartoon
  "broke"). Now the press shows what it did in the middle of the picture for a little over
  half a second, as a video's page does: two bars for paused, the triangle for playing on, in
  cream on a square of night, as the key that fills the screen is drawn. Space and K show it
  too. It goes by itself, so nothing covers a picture someone paused to look at; it takes no
  press, so a second press reaches the picture under it; and it is said to no screen reader,
  as the Play key says it. The press that starts a reel, or starts it again from its end,
  shows no mark (the big Play it pressed is the sign), nor does the Play key under the
  picture, and where pictures are held still (Still in Make it comfy, or a device that asks
  for less motion) it is never shown. `scripts/site-fit.js` and `scripts/site-press.js` say
  all well on the home page and an example's page at 1280 and 390.

| An example's page on a 390 x 844 phone, the reel paused by a press on its picture: main (left), the picture has stopped and says nothing; now (middle), two bars over it for a moment; and pressed again (right), the triangle as it plays on |
| --- |
| ![Three pictures of a phone playing How a volcano works, at its second scene, a volcano cut open. On the left the picture alone, the key under it saying Play in gold. In the middle a dark square with two upright cream bars lies over the volcano. On the right the square has a cream triangle, and the key under the picture says Pause.](log/v325-pause-mark.jpg) |

### Version 326

- **A finger drawn across a reel's picture moves a scene.** On a phone the scenes of a reel
  could be moved only with Next and Back under the picture. A finger drawn across the picture
  itself, which goes on in stories, in pictures in a row and in every photo album, did nothing
  (overnight rounds 1 and 4, a first visit on a phone and a teenager in a hurry, who swiped
  twice and gave up). Now drawn to the left it goes on a scene, as a page is turned, and drawn
  to the right it goes back one, exactly as Next and Back do, on every player on the site
  and with the reel filling the screen. It must go 40 pixels across, more across than up or
  down, in under a second, so a tap is still a tap (it pauses, as ever), and a finger moving
  the page up or down over the picture still moves the page (checked with real touches: 139
  pixels of the page for a finger drawn 120 up the picture, and no scene moved). A mouse is
  not a finger: dragging with one does nothing, as before. `scripts/site-fit.js` and
  `scripts/site-press.js` say all well on the home page and an example's page at 1280 and 390.

| An example's page on a 390 x 844 phone, playing its first scene (left). A finger is drawn across the picture to the left: main stays where it is; now (right) the reel is on its second scene |
| --- |
| ![Two pictures of a phone playing How a volcano works. On the left its first scene, the title Volcano, with 1. Volcanoes under it. On the right its second scene, a volcano cut open with its magma, 2. Deep down under it, and the bar under the picture a scene further on.](log/v326-swipe-scenes.jpg) |

### Version 327

- **Drawing: Low, Medium or High, beside My notes.** A reel that needs a picture nobody has
  drawn yet gets it drawn while Peter records ([the picture bank](../bank.md)). How much is
  now the visitor's choice (11 Dec 2026: a drawing effort choice on the chat box, low,
  medium or high, the higher the longer it takes). It is one line between the line to write in and the one button: its name, then
  the three side by side in a quiet frame like the things to try have. The one chosen is
  cream with dark letters, not a block of gold, which in this box is the button that makes
  the reel. Medium is chosen until another is, and the choice is kept on the device, the same
  beside every reel.
  - **Choosing one makes nothing.** It says what it does in the box's own line, in two lines
    at most ("High: new pictures drawn with care. Takes longer."), and that goes with the
    next thing done in the box. Nothing else on the page moves.
  - **Real radio buttons**, as Make it comfy's are: one stop for Tab, the arrow keys move
    between them, and a screen reader is given a group named Drawing with three choices in
    it (not yet heard through a real one).
  - **It costs no room that was in use.** At 1280 x 800 the four things to try still fit
    over the line: the row and its gap are 60 pixels, taken from the empty room above them
    (141 pixels on main, 81 now). On a 390 phone Make my reel is 60 pixels lower and still
    on the first screen.
  - **Where it does not fit it goes under.** With the letters too big for one line the three
    go under the name together, and at the very biggest (OpenDyslexic, biggest, most spaced,
    on a 320 phone) under each other. On a phone held on its side, where the box is as wide
    as the page, they stay as wide as they are beside a player.
  - **Marked from the first moment.** `boot.js` says which was chosen before the page is
    drawn, so someone who chose High never sees Medium marked first.
  - Beside a reel that is still being made it is out of sight with Make my next reel, whose
    reel it is about, and keeps its room. Where the service draws nothing
    (`PIXELREEL_DRAW=0`) it is not on the page at all.
  - While a reel waits only for its pictures, its page says so: "Drawing 2 pictures for it.
    Not long now.", under the sign DRAWING.
  Checked with `scripts/site-fit.js` on the make page and a made reel's page at 320, 390 and
  1280 pixels wide, with `scripts/site-press.js`, and from the keyboard.

| The make page at 1280 x 800: main (left); now (right), with Drawing between the line and Make my reel |
| --- |
| ![Two pictures of the make page: the player saying Make a reel beside My notes. On the left My notes has four things to try, the Add a note line and the Make my reel button. On the right there is one more line between Add a note and Make my reel: the word Drawing, then Low, Medium and High side by side, Medium picked out in cream. The four things to try are all still there, a little higher.](log/v327-drawing-choice.jpg) |

### Version 328

- **Sound switched off on a reel stays off for the next reel, and the next visit.** The Sound
  key was on again with every reel and every visit. Someone who watches with no sound (in an
  office, on a bus, late at night) switched it off before every Play, and a reel they forgot it
  on spoke out loud (overnight rounds 2 and 4: someone who makes dozens a day, and a teenager on
  a phone). A video's page remembers. Now the choice is kept on the device, as Make it comfy's
  are, and the privacy page says so: the next reel opens with its key saying Sound off, and
  plays with its words under the picture and no voice, until Sound is pressed again, which
  forgets it. The page is marked before anything is drawn, so the key says Sound off from the
  first moment, not Sound on until its script wakes. The words before Play, "Sound will start.
  Use Next and Back any time.", would be untrue, so with the sound off they are "The sound is
  off. Use Next and Back any time.": as many letters, in the same room (never a line taller, at
  all 27 settings and at 320, 390, 760 and 1280 wide), so nothing under them moves as Sound is
  pressed. A reel's own words before Play stay as they are, and so does "Your reel is ready.
  Press Play to watch it." Every reel on a page is switched together: Sound off on the home
  page's reel is Sound off on the example opened over it. Before, pressing Sound before Play
  left "Sound will start." standing over a key that said Sound off. `scripts/site-fit.js` and
  `scripts/site-press.js` say all well on the home page and an example's page at 1280 and 390.

| Sound is switched off on one example, on a 390 x 844 phone (left), then another example is opened: main (middle) has the sound on again and promises it; now (right) it is still off, and says so |
| --- |
| ![Three pictures of a phone. On the left How a volcano works, before Play, its last key saying Sound off and the words under its name The sound is off. Use Next and Back any time. In the middle How to make a proper cup of tea, its key saying Sound on and its words Sound will start. On the right the same reel, its key saying Sound off and its words The sound is off. Use Next and Back any time., everything else where it was.](log/v328-sound-kept.jpg) |

### Version 329

- **A second photo or PDF given for a reel says it took the first one's place.** A reel is
  made from one photo or one PDF, and a second one given takes the place of the first. It did
  so without a word: someone with a letter of two pages photographed the first, then the
  second, and the list said Photo, exactly as before. They pressed Make my reel sure that both
  were in, and the reel was of the second page alone (overnight round 5, someone who makes a
  reel of every letter and bill). Now the page says so under Make my reel, where it says a
  note or a photo was removed: "One photo or PDF for a reel. This one took the place of the
  first." It goes with the next thing given. Nothing else on the make page is changed, and
  none of its words. It fits at all 27 settings at 320, 390 and 1280 wide, and
  `scripts/site-fit.js` says all well on the make page at 1280 and 390. Taking every page of
  a letter is a bigger change, for the service too, and is on the morning page.

| The make page on a 390 x 844 phone, a letter's first page photographed, then its second: main (left) looks as it did with one, the first gone without a word; now (right) the page says so |
| --- |
| ![Two pictures of a phone's make page with one Photo in My notes over Add a note, Drawing and a gold Make my reel. On the left nothing more. On the right, under Make my reel, in gold: One photo or PDF for a reel. This one took the place of the first.](log/v329-one-file.jpg) |

### Version 330

- **A reel in a chat shows a press that pauses it, and a finger drawn across it moves a
  scene, as on the website.** The website's reel had learnt both (versions 325 and 326), and
  the reel Claude shows in a chat, and the one-file reel a skill makes, had not: pressed on its
  picture it simply stopped, with nothing on the picture to say why, and a finger drawn across
  it did nothing (overnight round 6, someone who has Claude make a reel of every answer, on a
  phone as often as not). The same reel now behaves the same wherever it plays. The rules are
  written once, for both players: what a finger drawn across the picture asks, and which mark
  a press shows. In a chat the press shows two bars or the triangle in the middle of the
  picture for a little over half a second, in the player's own cream on its own night, and
  Space shows it too; a finger drawn to the left goes on a scene and to the right back one;
  up and down still moves the chat. Never where the device asks for less motion, nor for the
  press that starts a reel. Along the way: a phone washed a pale blue over the whole picture
  for a moment at every press on it (the colour a phone lays over what can be pressed); the
  mark says what the press did, so the picture is left its own colours. Watched in the stand-in
  for a chat (`scripts/chat-stand-in.mjs`) at 1100 wide with a mouse and 390 with a finger,
  and the website's reel checked again after the rules moved.

| A reel in a stand-in for a chat on a 390 wide phone, paused by a press on its picture: main (left) says nothing on the picture; now (middle) two bars for a moment; and a finger drawn across it (right) has gone on to the second scene |
| --- |
| ![Three pictures of a chat on a phone with a reel, How a volcano works, in it. On the left its first scene, paused, the key under it saying Play. In the middle the same with a dark square and two cream bars over the picture. On the right its second scene, a volcano cut open, playing, the key saying Pause.](log/v330-chat-touch.jpg) |

### Version 331

- **Ctrl and Enter makes the reel, from the make page and beside any reel.** Someone who
  explains everything with a reel writes a question, then takes a hand off the keyboard and
  finds the mouse to press Make my reel, dozens of times a day (overnight round 7). Wherever
  people write to a machine, a chat or a search or a message, Ctrl and Enter sends it, and a
  Mac's Command and Enter. Here it now presses Make my reel, or Make my next reel beside a
  reel: what is still in the line goes too, as a note, just as when the button is pressed, and
  with nothing to make a reel from it only puts the cursor in the line. Enter alone still saves
  a note, and Shift and Enter still starts a new line in one. It works from the line and from
  anywhere on the page that takes no keys of its own. No new words on the page: the button
  tells a screen reader its keys. Tried on the stand at 1280 wide: nothing written, a note and
  a line, and a follow-up beside a finished reel.

| The make page at 1280 wide with one note and more words still in the line (left); Ctrl and Enter pressed, and the reel is being written from both (right) |
| --- |
| ![Two pictures. On the left the make page, My notes holding the note "how a volcano erupts" and the line saying "for a seven year old", Make my reel gold under it. On the right the page of the new reel, How a volcano works, with Reelie over the word Writing.](log/v331-ctrl-enter.jpg) |

### Version 332

- **On a phone, Make my reel stays in sight above the keyboard.** A phone's keyboard lies over
  the foot of the page, and the page is not told. The browser keeps the line being written in
  where it can be seen, and the button that makes the reel, under the line, was left behind
  the keyboard: on a small phone wholly, on a tall one by half, and further with every line
  written (overnight round 8, a teenager with homework and no time, who wrote the question,
  pressed the keyboard's own key to save it, and then had to put the keyboard away to find the
  button). A chat keeps its send key above the keyboard. While the line has the keyboard, the
  page now goes up just far enough to show the button with a little air under it: when the
  keyboard comes, when a note is saved, and when the line grows by a line. Never so far that
  the line goes under the top bar, and at once, not gliding, where less motion is asked for.
  Nothing happens on a computer, or where the browser already makes the page shorter for its
  keyboard. Tried with a stand-in for the keyboard at 390 by 667 and 390 by 844; headless
  Chromium has no keyboard of its own, so this is not yet proven on a real phone.

| The make page on a small phone (390 by 667) with two notes saved and the keyboard up, drawn in: main (left) leaves Make my reel behind the keyboard; now (right) the page has gone up to show it |
| --- |
| ![Two pictures of the make page on a phone above a grey keyboard. On the left My notes with two notes and the line to add another, and nothing under it but the keyboard. On the right the same, moved up, with Drawing and the gold button Make my reel showing above the keyboard.](log/v332-above-keyboard.jpg) |

### Version 333

- **A phone's screen stays on while a reel plays.** A phone dims and then locks when it has
  not been touched for a while, half a minute on many, and a reel is 40 seconds to two minutes
  of watching with nothing to touch. The phone was never told anything was being watched (a
  reel is a cartoon drawn on the page, not a video file), so the picture went dark in the
  middle while Peter read on (overnight round 9, anyone watching on a phone). Places that play
  video hold the screen on while it plays. A reel now asks the phone to keep its screen on
  when it starts playing, and lets it go the moment it is paused or ends, so a phone left on
  a finished reel sleeps as it always did. The browser takes the screen back by itself when
  the page is left for another app, and it is asked for again on coming back if the reel is
  still playing. Where a browser has no such thing, or a phone saving its battery says no,
  nothing happens and nothing is said. Watched in Chromium at 390 wide: asked for at Play,
  let go at Pause, asked for again, let go at the end. Not yet watched for a full minute on
  a real phone with its lock set to 30 seconds.

| A reel on a phone thirty seconds in, untouched: main (left), the phone has dimmed its screen and will lock; now (right) the screen stays on until the reel is paused or ends |
| --- |
| ![Two pictures of the home page's reel on a phone. The left one is almost black. The right one shows the reel playing its first scene, Hello, with its keys under it.](log/v333-screen-awake.jpg) |

### Version 334

- **Two quick presses on a key are two presses, never a zoom.** A phone's browser takes two
  quick taps in one place as "make this bigger", and an iPhone does so even on a button: Next
  pressed twice to skip a scene could jump the whole page to twice its size, the reel half off
  the screen, with nothing to say how to get back (overnight round 11, a child who presses
  everything twice, and a teenager skipping on). No app does that to its own keys. Every key,
  button and thing to write in now tells the phone that two taps on it are two presses. Two
  fingers still make the page as big as anyone needs, one finger still moves it, and two taps
  on words still bring them closer where the phone does that: only the keys changed. In
  Chromium at 390 wide Next pressed twice goes on two scenes and the page stays its size; the
  zoom itself is an iPhone's, and has not been watched on one, before or after.

| The home page's reel on a 390 wide phone after Next was pressed twice, quickly: two scenes on, and the page its own size |
| --- |
| ![A reel on a phone at its third scene, The idea, with the keys Back, Pause, Next and Sound on under it, all in view at their usual size.](log/v334-two-taps.jpg) |

### Version 335

- **A reel over the page ends with Make your own now under Play again, in full screen too.**
  The home page's reels about each part of it, and Watch this whole page, play in the theatre,
  a reel laid over the page. Its own way to make one, Want one of your own? and Make a pixel
  reel, sits under the player, so a full screen leaves it out, and the reel ended on Play again
  alone (11 December 2026: a Make your own now button belongs under it too). Now, as it ends, Make your own now stands under Play again on its last picture,
  the two together in its middle, beside the page and in a full screen alike; pressed in a full
  screen, it leaves it and goes to the make page. Where the two will not fit in the picture
  (the biggest letters, spaced widest, on a 320 phone, beside the page) it is not shown, and
  the button under the player is there as before. The home page's own reel at the top already
  ends on That is Pixel Reel. and Make a pixel reel now, and is as it was. Looked at in
  Chromium at 1280 by 800 and 390 by 844, beside the page and in a full screen, and on a phone
  on its side.

| What is a pixel reel?, opened from the home page, at its end in a full screen: main (left) has Play again alone; now (right) Make your own now under it. Below, on a 390 phone: main in a full screen, now in a full screen, and now beside the page |
| --- |
| ![Five pictures of a reel's last scene, three big keys drawn on it. Top left, a full screen on a computer with one gold button, Play again. Top right, the same with Play again and, under it, Make your own now. Below, a phone in a full screen with Play again alone; the same with Make your own now under it; and the phone with the reel in its box over the page, the two buttons on its picture and Make a pixel reel under the player.](log/v335-theatre-make-own.jpg) |

### Version 336

- **One box, as in a chat: Enter makes the reel, a link shows as one line, and a thing to try
  fills the box.** The first step of the site flow report's Direction A, One box, chosen
  on 11 December 2026 with the report's other picks. My notes was a list: each
  note was saved with Enter or an arrow key, one at a time, and a button under the panel,
  Make my reel, made the reel from the list. Someone who typed a question and pressed Enter
  saved a note and was left waiting for something to happen; a long link pasted in broke
  over eight lines of letters, slashes and tracking codes, and came out unreadable.
  Now the panel is one box in one frame, called Make a reel on the make page and Ask more
  beside a reel: what was given with it over the line, the line, and under it the
  paperclip, the microphone and Make it. Enter makes the reel (Shift and Enter starts a new
  line; on a phone the keyboard's key says Send). A link pasted alone into the empty box
  shows as one line of its site and its page's name, each cut short, with an X, and the
  line under it then says A question about it. A thing to try puts its words in the box and
  ticks itself; Make it makes it, and a second press takes it out. On a phone the things to
  try stand under the box and go, with their room, once anything is in it. Drawing, Low,
  Medium or High, stays under the box: the report said to take it away, but a drawing
  choice was asked for on the chat box the same day (Version 327). The make page's reel, the
  home page's reel about making one, and How it works call it the box and Make it, and were
  recorded again. Looked at in Chromium at 390 by 844, 320 by 700, 1280 by 800 and 1366 by
  650: `scripts/site-fit.js` (all 27 settings) and `scripts/site-press.js` on the make page
  and a reel's page.

| Top: the make page on a computer with a long gov.uk link pasted in, before (left: the link broken over eight lines in My notes, Make my reel under it) and now (right: one line, gov.uk and the page's name, in the box with Make it). Below, on a 390 phone: before, now, the empty box with its things to try under it, and Ask more under a reel |
| --- |
| ![Six pictures of Pixel Reel's make page and a reel's page at night. Top left, a computer: beside the player, a panel called My notes, its line filled with a gov.uk address broken over eight lines, Drawing under it and a gold Make my reel button. Top right, the same page now: a panel called Make a reel, and in one framed box a globe, gov.uk in bold, check if you need t... under it and an X, then a line saying A question about it, a paperclip, a microphone and a small gold Make it button, with Drawing under the box. Below, four phones: My notes with Try one over the long address and Make my reel under it; Make a reel with the link as one line and Make it, the player straight under Drawing; the empty box saying A link, a question, anything, with Drawing and then Try one under it; and a reel's page with Ask more under the player, its box saying A question about it.](log/v336-the-box.jpg) |

### Version 337

- **The home page rebuilt: the box alone on its first screen, one reel to watch under it,
  and How it works for the rest.** The second step of the site flow report's Direction A,
  One box, chosen on 11 December 2026. The home page had fourteen parts, and its
  first screen four things to press besides the bar: Make a pixel reel now, Add Pixel Reel to
  Claude, Watch this whole page and the intro reel's Play, under a tag saying By invitation.
  The way to make a reel was a page of its own, `/make`. Now the first screen is "Watch it.
  Don't read it.", one line of what it is, and the box, as a chat has it: one column in the
  middle, the things to try under the box, the hills under them. Under it, someone new has
  one reel to watch first (the pension letter, which ends with Make your own) and someone
  coming back has their four newest reels instead, never both, as `boot.js` says before the
  page is drawn; then the examples ("More to watch", or "Something new to watch"), three
  promises (Free, No sign-up, Gone in 30 days) and How it works. The old home page's
  sections are How it works (`/how`), in the same order, without their "Make a pixel reel
  about this" buttons; their ten reels, Watch this whole page and the comfy buttons went,
  and Make it comfy is the Aa key's. `/make` sends a visitor to the box (`/#make`), and
  Make a pixel reel in the bar, the menu and the foot leads there; on the home page the
  bar's gold button to it is navy, as it was on the make page, and in the menu Home says
  You are here. Add to Claude left the bar for the menu and the foot, as a plain row: it
  made people think they needed Claude. Questions is in the foot, the printed home page
  says where to make one, with its code, and a phone on its side keeps Make it on its first
  screen (the big words on one line). Looked at in Chromium at 390 by 844, 320 by 700, 844
  by 390, 740 by 360, 1280 by 800 and 1366 by 650: `scripts/site-fit.js` (all 27 settings)
  on the home page, How it works, Your reels and an example's page, and
  `scripts/site-press.js` on each.

| Top: the home page on a computer, before (left: By invitation, the big words, three big buttons and the intro reel beside them) and now (right: the big words and the box in one column, Try one under it). Below, on a 390 phone: before, now, what is under the box for someone new, and on a phone held on its side |
| --- |
| ![Six pictures of Pixel Reel's home page at night. Top left, a computer before: a tag saying By invitation, for now. Hello., Watch it. Don't read it. in big letters, gold Make a pixel reel now, cream Add Pixel Reel to Claude, a line about Claude plans, Watch this whole page, and a player beside them, What is Pixel Reel?. Top right, the same page now: the big words and one line under them in a column in the middle, and a framed box called Make a reel with a line saying A link, a question, anything, a paperclip, a microphone and Make it, Drawing under it and four things to try, two by two. Below, four phones: the old page with its tag, words and player; the new page with the box and two things to try, the hills under them; Watch one first, the pension letter's player on cream; and a phone on its side with the big words on one line and Make it on the first screen.](log/v337-home-rebuilt.jpg) |

### Version 338

- **The waiting screen in place: Reelie draws the reel while it is made, the steps light up
  under it, and it plays by itself.** The third step of the site flow report's Direction A.
  A reel's page used to show Reelie standing still over a WRITING sign while it was made, its
  four buttons switched off under it, and once it could be played it said "Your reel is
  ready. Press Play to watch it." Now the player's screen is the making
  (`site/js/making.js`): Reelie at an easel draws each scene's picture as soon as Claude has
  written it, holds it up, and sends it into a film strip along the foot of the screen, a
  frame for every scene written. While it is read the paper shows lines of writing with a gold
  line going down them, and while Peter records, the scene he is on stands on the easel and
  its frame is gold. Where the buttons will be, the steps light up in turn: Read, Write,
  Record, Draw, Play, each with its picture and only the word of the one it is at, in gold.
  The buttons keep their room under them, out of sight, so nothing moves when it can be
  played. Where the word will not fit beside the pictures (320 wide, the biggest
  OpenDyslexic spaced widest), the steps are only their pictures, as the line above them
  says the same in words. Draw comes after Record, not before as the report had it: the
  pictures nobody had are drawn while Peter records, and the reel waits only for those. Made
  from the home page's box or beside a reel, or as Simpler or Shorter, it starts by itself
  once it can, with its sound, while the page can be seen. Chrome lets it, as the press that
  made it carries over to the reel's page; Safari does not, so a press anywhere on the page
  while it waits lets it there, and without one it says Press Play as before. A link opened
  cold never plays by itself. With pictures held still, every picture known is in the strip
  at once. A reel that could not be made, or has gone, shows its sign as before, without the
  steps. Looked at in Chromium at 390 by 844, 320 by 700 and 1280 by 800, while it was
  written, recorded, ready and gone: `scripts/site-fit.js` (all 27 settings) and
  `scripts/site-press.js` on a reel's page while it was made. Sound after Make it checked
  with Chrome's own autoplay rule and finger taps (docs/service.md, "While it is made"); not
  on a real iPhone.

| Top: a reel's page on a computer while Claude writes it, before (left: Reelie over a WRITING sign, four buttons off under the picture) and now (right: Reelie at an easel, the scenes' pictures in a film strip, the steps under the picture). Below, on a 390 phone: before, now, the steps as pictures only at 320 with the biggest letters, and a reel that has gone |
| --- |
| ![Six pictures of a Pixel Reel reel's page at night. Top left, a computer before: in the player, Reelie stands over a gold sign saying WRITING..., and under the picture Your reel, Claude is writing it: about half a minute, and four dim buttons, Back, Play, Next and Sound on. Top right, the same page now: Reelie stands beside a wooden easel with a blank sheet and a pencil, a film strip along the foot of the picture holds five small scene pictures with a sixth on its way to it, and under the picture Why the sky is blue, Claude is writing it: 6 scenes so far, and a row of five small pictures joined by dashes, a page, a pencil with the word Write in gold, a microphone, a picture and a play arrow. Below, four phones: the old wait with WRITING... and the four dim buttons; the new wait with the easel showing a sun and a rainbow, the strip and the steps; a narrow phone with big widely spaced letters and the steps as five pictures alone; and a reel that has gone, Reelie over a sign saying THIS REEL HAS GONE and no steps.](log/v338-making.jpg) |

### Version 339

- **The reel's page reordered: its end says what to do next, the box beside it is for who is
  looking.** The fourth step of the site flow report's Direction A. A reel's end showed its
  maker only Copy link, with Make another reel and the remakes (Make a simpler one, Make a
  shorter one) in a row of their own under the reel, and whoever was sent it Make a pixel reel
  over the picture and Ask more, a question about it, in the box beside it: a box for a reel
  that was not theirs. Now the end says, for its maker, Copy link and Make another side by
  side over the picture, and Play again under them where the player's keys do not say it; the
  box beside it is Ask more about it, with Simpler and Shorter under it as two teal buttons,
  there from the first and kept in their room, out of sight, while the reel is made. For
  whoever was sent it, the end says Make your own now, and the box beside it is Make your own,
  the home page's box ("A link, a question, anything"): Make your own now puts its words there,
  from full screen too, and what is made from it is a first reel of their own, not one more on
  the reel they were sent, and stays theirs if that reel goes. Who is looking only the device
  knows (it has the reel's key), so `boot.js` says it before the page is drawn and `site.css`
  shows the one. Make another reel is gone from under the reel, as one way on is at its end.
  Copy link stays Copy link (11 December 2026: Send it to someone did not say it copied),
  until the share (the fifth step) gives it a share sheet. Watch it again, wherever it was
  left, is Play again. Looked at in Chromium at 390 by 844, 320 by 700, 1280 by 800, 1366 by
  650 (the biggest OpenDyslexic, spaced widest, and with a link in the box), as maker and as
  stranger, while it was made and once it was: `scripts/site-fit.js` (all 27 settings at four
  sizes, both ways) and `scripts/site-press.js` all well.

| Top: a reel's end on a computer for whoever was sent it, before (left: Make a pixel reel, and Ask more beside it) and now (right: Make your own now, and the box beside it is Make your own). Middle: for its maker, before (Copy link alone, Make another reel under the reel) and now (Copy link and Make another, Ask more about it with Simpler and Shorter under the box). Below, on a 390 phone: the stranger before and now, then the maker before and now. |
| --- |
| ![Ten pictures of a Pixel Reel reel's page at night, each at the end of the reel Why the sky is blue. Top left, a computer before, for someone sent the link: over the picture The end. and a gold Make a pixel reel button; beside it a panel headed Ask more, with a box saying A question about it. Top right, the same now: over the picture The end. and a gold Make your own now button; the panel is headed Make your own and its box says A link, a question, anything. Middle left, the maker's view before: That is your reel. and a gold Copy link; the panel says Ask more; under the reel Copy link, Download video, Save and Make another reel. Middle right, the maker's view now: That is your reel. with Copy link and a white Make another side by side; the panel is headed Ask more about it, and under its Drawing choice two teal buttons, Make a simpler one and Make a shorter one; under the reel Copy link, Download video and Save. Bottom, four phone pictures in a row: the stranger's end before (Make a pixel reel, Ask more under it) and now (Make your own now, Make your own under it), then the maker's before (Copy link, Ask more) and now (Copy link and Make another, Ask more about it).](log/v339-reel-page.jpg) |

### Version 340

- **The share: Send it, the phone's own share sheet with the video, and on a computer the link
  copied and a panel of other ways.** The fifth step of the site flow report's Direction A. A
  made reel's end said Copy link, and under the reel stood Copy link, Share video (Download
  video on a computer) and Save, each saying what it did on a line kept for it. Now one button,
  Send it, is at the reel's end, gold beside Make another, and first under the reel, beside
  Save (`site/js/sendit.js`). On a phone it opens the phone's own way of sending things with
  the reel itself as a video, named after the reel, with "Why the sky is blue, as a pixel
  reel. Press Play." and the link, so it plays inside WhatsApp or a message. A phone opens
  that only straight after a press, too soon to fetch a file then, so the page fetches the MP4
  before, once the reel is made and its visitor has pressed anything on the page; until it has
  it, and on a phone that can share a link but not a file, Send it hands over the link. On a
  computer, which has no such way, Send it copies the link at once and opens a panel from the
  side, as the menu does, headed Link copied, with WhatsApp, Email, Download video, a code for
  a phone's camera ("Watch it on your phone", only where there is a mouse, as every code on
  the site) and Print the pictures. Where the link could not be copied, the panel is headed
  Send it and says what the link is. A phone opens the panel too where its own way fails.
  Download video says in the panel how far it has got, as Share video did under the reel. The
  line under the buttons keeps its room for what Save says. An example's page and the reel
  over the page keep Copy link, as they have no video. Copy link was so named on 11 December
  as Send it to someone did not say it copied: Send it now says so first, in big letters, in
  its panel. Looked at in Chromium at 390 by 844, 320 by 700 (the biggest OpenDyslexic, spaced
  widest, and a link that could not be copied), 1280 by 800 and 1366 by 650:
  `scripts/site-fit.js` (all 27 settings at four sizes, the panel open with every row and its
  code) and `scripts/site-press.js` all well. On a phone, with a stand-in for its share sheet
  that kept what it was handed and finger taps: the real 1.1 MB MP4 (it starts `ftyp`), its
  words and link, after Play and at the end in full screen; the link where the phone cannot
  share a file; nothing more where they changed their mind; and the panel where the phone
  would not open its sheet. Not on a real phone.

| Top: a reel's end on a computer for whoever made it, before (left: Copy link, and Copy link, Download video and Save under the reel) and now (right: Send it, and Send it and Save under the reel). Middle: Send it pressed on a computer: its panel. Below, on a 390 phone: before, now, and the panel where a phone's own way of sending fails. |
| --- |
| ![Seven pictures of a Pixel Reel reel's page at night, at the end of the reel Why the sky is blue. Top left, a computer before: over the picture That is your reel. with a gold Copy link and a white Make another; beside it the box headed Ask more about it, with Make a simpler one and Make a shorter one; under the reel Copy link, Download video and Save. Top right, the same now: the end's gold button says Send it, and under the reel only Send it and Save. Middle, the same page dimmed, and from the right a cream panel headed Link copied, with a Close button and four rows, each with a small picture: WhatsApp, Email, Download video and Print the pictures; under them a QR code with Watch it on your phone and Point its camera at this square. Bottom, three phone pictures: the end before (Copy link, Make another), the end now (Send it, Make another), and the panel filling the phone, headed Link copied, with the same four rows and no code.](log/v340-send-it.jpg) |

### Version 341

- **The colours: a morning for the top of the home page and round a reel, night kept inside the
  player.** The seventh step of the site flow report's Direction A, and its third question,
  which was answered morning. The top of the home page was night, with dawn coming up behind
  the hills, and so was the band round a reel on its own page. Now, on every paper but Dark,
  both are a morning: a plain blue sky behind the words (`--sky`), paler towards green hills
  with a cottage with a red roof and white smoke, clouds and a sun wherever they stand clear of
  the words, as the stars did (`SCENES.hero` and `SCENES.sky` with `day`, in `landscape.js`),
  and Reelie on the paper's hill. The words are the page's ink, standing on the column as on
  paper. "Don't read it." is marked in gold with the ink's words, its gold out past the column
  as a button's face is. The box is the paper's card: its line white and framed in ink, its
  things to try and the three Drawings in the paper's tint, framed in a line of the tint's own
  for each paper (`--tint-line`), and the Drawing chosen in ink, as it was cream at night: gold
  stays for what to press, and Medium in gold was brighter than Make it. Marks that were gold
  (the arrow of Your newest reel, what Save said) are ink, as gold on the blue hardly showed
  (1.1 to 1). The player, the bar across the top, the examples' cinema, the reel over the page
  and the foot of every page, with Reelie asleep, stay night. On Dark paper, chosen or the
  phone's own, all of it is the night it was: the box's colours are named once (`--box`,
  `--box-ink` and the rest) and Dark paper gives them their night values. While checking it,
  the examples' heading for someone with reels of their own, "Something new to watch", was cut
  in two at 320 wide with the biggest OpenDyslexic: it now shrinks with the screen there, as a
  reel's sheet's title does. Looked at in Chromium at 390 by 844, 320 by 700, 1280 by 800 and
  1366 by 650, on the home page for someone new and someone coming back, a made reel's page for
  whoever made it and whoever was sent it, an example's page, and the home page on Dark paper:
  `scripts/site-fit.js` (all 27 settings, plain sky behind every word) and
  `scripts/site-press.js` all well. Not on a real phone.

| Before (left) and now (right) at 1280 by 800: the top of the home page, and a made reel's page for whoever made it. Below, on a 390 phone: the home page before and now, then a reel's page before and now. |
| --- |
| ![Eight pictures of Pixel Reel. Top, the home page on a computer: on the left, before, Watch it. Don't read it. in cream and gold on a starry night, the box under it in navy; on the right, now, the same words in dark ink on a light blue sky with white clouds and a yellow sun, Don't read it. on a gold band, and the box cream with a white line to write in framed in black, Medium picked out in black. Middle, a reel's page on a computer: on the left the dark player and the navy box beside it on the night; on the right the same dark player with the box beside it cream, on the blue sky. Bottom, four phone pictures: the home page at night and in the morning, with green hills and a red-roofed cottage at its foot; then a reel's page at night and in the morning.](log/v341-morning.jpg) |

### Version 342

- **The bar across the top on the morning's sky.** Version 341 left the bar night over the
  new morning; the site flow report's mock-up was chosen, where the bar and the top of the home
  page are one sky. Now, on every paper but Dark, the bar is the morning's blue (`--bar` and the
  rest, named once, in `site.css`), with no line under it, so its sky runs on into the top of
  the home page and the band round a reel. Its name and links are ink, the page someone is on
  underlined in ink, and Menu and Aa are white keys framed in ink, as in the mock-up. On the
  home page, Make a pixel reel is not a second gold button beside the box's Make it: it was
  navy there, framed in gold, which on the sky was the heaviest thing in the bar, so it is a
  white key with ink words too. The keyboard's ring there is ink, and so is the Skip link's.
  Two things that went with it: the phone's own bar over the page (`theme-color`) is the same
  sky, and night on Dark paper (`boot.js`), so it is not a dark strip over a light one; and the
  page's scrollbar is in the paper's colours, night only on Dark paper and over a reel, as the
  night one beside a sky bar was a dark stripe down a light page. On Dark paper, chosen or the
  phone's own, the bar is the night it was. Looked at in Chromium at 390 by 844, 320 by 700,
  1280 by 800 and 1366 by 650, on the home page, How it works, a made reel's page and the home
  page on Dark paper: `scripts/site-fit.js` (all 27 settings) and `scripts/site-press.js` all
  well. Not on a real phone.

| Before (left) and now (right), at 1280 by 800: the top of the home page, then How it works. Below, on a 390 phone: the home page before and now, then How it works before and now. |
| --- |
| ![Eight pictures of the top of Pixel Reel's pages. Top left, the home page before: a dark navy bar across the top over a light blue sky, Make a pixel reel now navy with gold words; top right, now: the bar is the same light blue as the sky under it, its links in dark ink, Make a pixel reel now and Aa white keys framed in ink. Middle, How it works: before, the dark bar over the cream page; now, the blue bar with a gold Make a pixel reel now over the cream page. Bottom, four phone pictures: the home page with a dark bar and with the blue one, then How it works with a dark bar and with the blue one.](log/v342-bar-morning.jpg) |

### Version 343

- **A full day, or a link that did not work, is never a dead end.** The sixth step of the
  site flow report's Direction A. When everyone had made the day's 30 reels, the box said
  "No more reels just now. Pixel Reel has made as many reels as it can today. Try again
  tomorrow.", four lines on a phone, and nothing else to do: even the things to try, kept
  ready and free, were turned away. Now it says "That is all the new reels for today." in one
  line where it says anything, and under it the things to try, called Ready now, whatever is
  in the box; one press and Make it plays one at once, as they cost nothing and a full day no
  longer counts them (`service/server.mjs`). Picking one over the visitor's own link or words
  puts those aside, and taking it out puts them back; they stay kept on the device. Beside a
  reel the same line says Watch one that is ready, which opens the home page's box with them
  (`/#ready`). A link that could not be made into a reel came back to the box, from Try
  something else on its page, with Make it gold to pay for it again and no word of it; now it
  leaves the box, and the box says "That link did not work. Try words instead." with Ready
  now under it, once. The day's 30 can be raised for the days an advert runs
  (`PIXELREEL_CAMPAIGN_DAYS`, `PIXELREEL_CAMPAIGN_TRIES_PER_DAY`; docs/service.md, "When the
  day is full, and campaign days"); nothing changes until they are set. Looked at in
  Chromium at 390 by 844, 320 by 700 and 1280 by 800, full, from `/#ready`, beside a reel and
  with a link that did not work: `scripts/site-fit.js` (all 27 settings) and
  `scripts/site-press.js` all well.

| Top: the box on a computer when the day is full, before (left: four lines and nothing to do) and now (right: one line, and Ready now under it, with the visitor's words still in the box). Below, on a 390 phone: full before, full now, a link that did not work before (back in the box with Make it gold) and now (gone, one line, Ready now), and the box beside a reel on a full day now. |
| --- |
| ![Seven pictures of Pixel Reel's box on the morning sky. Top left, a computer before: the cream box holds How do solar panels work? and under Drawing it says No more reels just now. Pixel Reel has made as many reels as it can today. Try again tomorrow. Top right, the same now: under Drawing one line, That is all the new reels for today., then Ready now and four buttons, Why do cats knead blankets?, How does a plane stay up?, Why is yawning catching? and How do bees make honey?. Bottom, five phone pictures: the full day before, its message on four lines; the full day now, one line and Ready now with two buttons; a link to nowhere.invalid, council tax letter, back in the box with a gold Make it and no word of it; the same now, the box empty, That link did not work. Try words instead. and Ready now; and beside a reel, Ask more about it holding Why is the sunset red?, with That is all the new reels for today. Watch one that is ready, the last words a link.](log/v343-day-full.jpg) |

### Version 344

- **Enter in Ask more about it, while the reel is still being made, says so.** Found by the
  whole-jobs bug hunt of the redesigned site (12 Dec 2026, Sam, who asks for "make it shorter
  please" before the first reel is done). Make it and Drawing are out of sight beside a reel
  still being made, and Enter in the box pressed that hidden button, which did nothing and
  said nothing. Now Enter there says "This reel is still being made. Ask once it is done." in
  the box's one line, makes nothing, and leaves the words in the box; once the reel can be
  followed the line goes, Make it comes, and Enter makes the next reel as before
  (`site/js/notes.js`). Looked at in Chromium on the flow stand at 1280 by 800 and 390 by 844.

| Before (top left): words in the box beside a reel being written, Enter pressed, nothing said. Now (top right): the line over the box. Bottom left: once the reel is made, the line has gone and Make it is there, the words still in the box. Bottom right: the same line on a 390 phone. |
| --- |
| ![Four pictures of a reel's page on the morning sky. Top left, before: the player shows Why the sky is blue, Claude is writing it: 3 scenes so far, and beside it Ask more about it, the box holding make it shorter please, with only the paperclip and the microphone under it. Top right, now: the same, with This reel is still being made. Ask once it is done. in bold over the box. Bottom left: the reel made, That is your reel. with Send it and Make another; the box still holds make it shorter please, now with a gold Make it, Drawing Low Medium High and Make a simpler one, Make a shorter one under it. Bottom right: a phone, the box with make it shorter please and the same line under it.](log/v344-wait-enter.jpg) |

### Version 345

- **Words typed while the home page loads stay in the box.** Found by the phones and looks
  bug hunt (12 Dec 2026, F2: a phone on Slow 4G, first visit). The box shows some seconds
  before its scripts; whatever was typed in it then was wiped when they arrived, as the box
  woke by putting back what was kept from last time (nothing, on a first visit). Now what was
  kept goes back only into an empty line, so the typed words stay and Make it is gold for them
  (`site/js/notes.js`). Looked at on the flow stand at 390 by 844 and 320 by 844, Slow 4G and
  a processor four times slower, typing at about 0.4 seconds.

| Before (left): "Why do cats purr?" typed as the box showed, and once the scripts arrived the box was empty again. Now (right): the words are still there, with Make it gold. |
| --- |
| ![Two pictures of the home page on a phone, on the morning sky. Left, before: the box under Make a reel says only A link, a question, anything, with a pale Make it and Try one under it. Right, now: the box holds Why do cats purr?, with a gold Make it.](log/v345-typed-early.jpg) |

### Version 346

- **Drawing is beside a reel only, not on the home page's box.** Found by the usability test
  of the redesigned site (12 Dec 2026): all five visitors stopped on Drawing, Low, Medium or
  High, before their first reel, and four asked whether High cost money ("Is High dearer?").
  Each left it on Medium, but it planted a doubt about cost right where they decide. Now the
  home page's box has no Drawing, so a first reel is drawn at Medium, and the choice is under
  the box beside a reel (Ask more about it, and Make your own for someone sent it), where
  someone making their next one has seen what Medium draws. It works there as Version 327
  says; one kept on the device (`pixelreel-draw`) is used only where the choice is shown.
  `scripts/site-fit.js` and `scripts/site-press.js` say all well on the home page and a made
  reel's page at 1280 by 800 and 390 by 844, on the flow stand.

| The home page at 1280 x 800: before (left), Drawing between the box and Try one; now (right), Try one straight under the box |
| --- |
| ![Two pictures of the home page on the morning sky. Left, before: the box under Make a reel, with the line A link, a question, anything, the paperclip, the microphone and Make it, then a line Drawing, Low, Medium, High with Medium in dark, then Try one and four questions. Right, now: the same box with Try one and its four questions straight under it, the whole box a line shorter.](log/v346-drawing-beside-a-reel.jpg) |

| The same on a 390 x 844 phone: before (left), now (right) |
| --- |
| ![Two pictures of the home page on a phone. Left, before: the box under Make a reel, then Drawing, Low, Medium, High, then Try one with two questions. Right, now: Try one straight under the box, its two questions higher up the screen.](log/v346-drawing-phone.jpg) |

### Version 347

- **One gold for each thing to press, on a reel's page.** Found by the usability test of the
  redesigned site (12 Dec 2026, finding 9, two of five). While her reel was made, the bar's
  Make a pixel reel was gold, the brightest thing on the screen, and Kayla asked "Did it not
  work? Do I press that?". Now on every page with a sky (the home page, a reel's page and an
  example's) it is the bar's white key with ink words, as it has been on the home page since
  Version 342, and on Dark paper navy framed in gold; on a page of paper it stays gold. And on a
  phone, Jo, sent a reel, wrote a question in the box under it and found the big gold Send it
  straight under the box's gold Make it: "Which one sends my question?". Now, for whoever was
  sent a reel, where the box goes under the player rather than beside it, Send it, Save and the
  small print stand under the player, and the box in a frame of its own under them, so the
  reel's gold is under the reel and the box's in the box. Whoever made the reel, and anyone on
  a computer, sees the page as before (`site/css/site.css`). Looked at on the flow stand at 390
  by 844, 320 by 700, 800 by 1000 and 1280 by 800, on a reel's page for whoever made it and
  whoever was sent it, the home page, How it works and an example's page, and on Dark paper:
  `scripts/site-fit.js` (all 27 settings) and `scripts/site-press.js` all well. Not on a real
  phone.

| Top: a reel's page at 1280 by 800, before (left), the bar's Make a pixel reel now gold; now (right), a white key. Bottom: a reel's page on a 390 phone for whoever was sent it, before (left), Send it under the Make your own box; now (middle and right), Send it, Save and the small print under the player, then the box. |
| --- |
| ![Five pictures of a reel's page on the morning sky. Top left, before, on a computer: the bar across the top with Make a pixel reel now in gold, over the player and the Ask more about it box beside it, a gold Send it under the player. Top right, now: the same page for someone sent it, Make a pixel reel now a white key framed in ink like Aa beside it, Make your own beside the player, the gold Send it under the player. Bottom left, before, on a phone: the player's buttons, then Make your own with its gold-framed Make it in one frame with the player, then a wide gold Send it straight under it, then Save. Bottom middle and right, now: the player in a frame of its own, a wide gold Send it straight under it, Save, Only people with this link can watch. It is deleted on 11 January., then the Make your own box in its own frame, and the bar's Make a pixel reel a white key.](log/v347-two-golds.jpg) |

### Version 348

- **Free, No sign-up and Gone in 30 days stand straight under the box.** From the usability
  test of the redesigned site (12 Dec 2026, decision 3): at the moment of pressing Make it, the
  wary looked for them and found nothing. Sam never saw them, Jo asked on a sent reel "Is this
  free? Will it want my card?", and Maureen spent about ten minutes on the questions and the
  privacy page. They were under the examples, 3.2 screens down a 390 by 844 phone and 5.6 at
  1093 by 520. Now the three, pictures and all, are in the box (`notesHtml` in
  `service/site.mjs`): on the home page straight under the line and Make it, over Try one, and
  beside a reel, under Drawing, for whoever was sent it (whoever made it has Make a simpler one
  there instead). They are labels, not a sentence. Where the box is wide they are one line; in
  a phone's box, or beside a reel, the third goes under the first two, as the three need about
  460 pixels at the box's size of words. Looked at on the flow stand at 390 by 844, 1366 by 650
  and 1093 by 520, on the home page and on a sent and a made reel: `scripts/site-fit.js` (all 27
  settings) and `scripts/site-press.js` all well.

| Top: the home page at 1366 by 650 (left) and on a 390 by 844 phone (right). Bottom: a reel someone was sent, at 1366 by 650 (left) and on the phone (right). |
| --- |
| ![Four pictures of Pixel Reel on the morning sky. Top left, the home page on a computer: the cream box Make a reel, the line A link, a question, anything with the paperclip, the microphone and Make it, then straight under it a line of three, a gold pound coin and Free, a person and No sign-up, a calendar and Gone in 30 days, then Try one. Top right, the same on a phone: Free and No sign-up on one line, Gone in 30 days under them, then Try one. Bottom left, a reel's page on a computer for someone sent it: the player, and beside it Make your own, the line, Drawing Low Medium High, then the three promises. Bottom right, the same box on a phone, under the player.](log/v348-promises.jpg) |

### Version 349

- **A reel made while nobody is at the page waits with its Play, and a soft chime.** Found by
  the usability test of the redesigned site (12 Dec 2026): Sam was draining pasta when the
  reel started by itself, with its sound, and came back to two thirds of it gone; Maureen was
  startled by it starting on its own. Kayla and Dev, who were watching, liked it starting, so
  it still does for anyone at the page: pressed, scrolled or typed in during the last 20
  seconds, or coming back to its tab. Otherwise it says "Your reel is ready. Press Play to
  watch it.", the tab says Ready, and two quiet notes going up say so, heard only where the
  reel's own sound would have been (`site/js/watch.js`). A product call. Looked at on the flow
  stand at 1280 by 800 and 390 by 844, Make it pressed and the page left alone, and with a key
  pressed every five seconds (it played by itself, with no chime); `scripts/site-fit.js` (all
  27 settings) and `scripts/site-press.js` all well on the reel's page at both sizes.

| Top: a reel made while nobody touched the page on a computer, before (left: playing to an empty room, at 0:36 of 0:42) and now (right: waiting with its Play). Below, the same on a 390 phone, before and now. |
| --- |
| ![Four pictures of a reel's page on the morning sky. Top left, before: the player shows a sunset, THE LONG WAY ROUND, at scene 6, And sunsets?, 0:36 of 0:42, with Pause lit gold. Top right, now: the reel's first picture, THE SKY, Why is it blue?, a big gold Play, and under it Why the sky is blue, Your reel is ready. Press Play to watch it. Below, two phones: before, the same sunset playing at 0:33; now, THE SKY with its gold Play and Your reel is ready. Press Play to watch it.](log/v349-untouched-waits.jpg) |

### Version 350

- **A remake is named for what it is, and leads back to the reel it was made from.** Found by
  the usability test of the redesigned site (12 Dec 2026, finding 8: Sam saw two "Why leap
  years?" cards alike in Your reels, "Which one's the easy one?"; Dev's shorter reel had no
  way back). Make a simpler one and Make a shorter one used to keep the first reel's name, or
  take whatever plainer one Claude gave it. Now the service names it from the first, whatever
  Claude calls it: "Why leap years? Simpler", "Tea: Shorter", and one made simpler, then
  shorter, "Tea: Simpler and shorter". The name is there from the moment it is asked for, in
  the card and over the player. Its page has the same "< Before this" link as a
  next reel's, over the player (`againTitle` in `service/try.mjs`, `again` in its status).
  Looked at on the flow stand at 1280 by 800 and 390 by 844; the stand writes an example reel
  for every ask, which is why the remake's card has another picture.

| Before (left): the remake, named as Claude named it (on the stand, another example's name), with nothing to lead back. Now (middle): "Why the sky is blue: Simpler", with "< Before this: Why the sky is blue" over the player, and the two cards in Your reels told apart. Right: the same on a 390 phone. |
| --- |
| ![Pictures of a reel's page and of Your reels. Left, before: a remake's page whose player says How to read your gas meter, with nothing over it, and Your reels with How to read your gas meter and Why the sky is blue. Middle, now: the player says Why the sky is blue: Simpler, with a link over it, Before this: Why the sky is blue, and Your reels has Why the sky is blue: Simpler beside Why the sky is blue. Right: the same page and list on a phone.](log/v350-remake-names.jpg) |

### Version 351

- **The wait says what is being done, not who does it.** From the usability test of the
  redesigned site (12 Dec 2026, finding 2): four of five visitors did not know who Claude
  was, two took "Claude is writing it" or "Peter is recording it" for a stranger reading
  their letter, and "recording" had Maureen ask whether it was recording her. Now the words
  under a reel being made say "Writing it: 4 scenes so far." (and "Writing it: about half a
  minute." before the first), "It is written. Peter reads it aloud next." and "Peter is
  reading it aloud: scene 3 of 6." (or "... reading it aloud. Not long now."), still naming
  whoever the visitor chose to read it (`waitingFor` in `site/js/reels.js`). Peter stays: he
  is the voice. The room kept under the picture does not grow, as a scene's longest words are
  still longer. Looked at on the flow stand at 1280 by 800, 390 by 844 and 320 by 700, while
  it was written, waiting its turn and read aloud: `scripts/site-fit.js` (all 27 settings)
  and `scripts/site-press.js` all well.

| Top: a computer while Peter reads, before (left, "Peter is recording scene 3 of 6.") and now (right, "Peter is reading it aloud: scene 3 of 6."). Below, on a 390 phone: while it is written, before and now, and while it is read aloud, before and now. |
| --- |
| ![Six pictures of a reel's page while it is made, Reelie by an easel under a film strip. Top left, a computer before: under Why the sky is blue, Peter is recording scene 3 of 6. Top right, the same now: Peter is reading it aloud: scene 3 of 6. Bottom, four phones: Claude is writing it: 4 scenes so far. on two lines; Writing it: 4 scenes so far. on one; Peter is recording scene 3 of 6. on two; Peter is reading it aloud: scene 4 of 6. on two.](log/v351-wait-words.jpg) |

### Version 352

- **Other things to try, at the end of Try one's row.** Asked for on 12 Dec 2026, on
  pixelreel.pro: a refresh button on the same row as Try one, at its right, that swaps the four for others.
  It is an arrow round, drawn as the box's X is (`NOTE_KEYS.turn` in `service/site.mjs`),
  named "Show others" and with no words beside it. A press puts the ones on the screen at the
  end of the list and brings up the next (`othersFirst` in `site/js/notes.js`): with eight to
  try, four at a time on a computer take turns, and a phone's two go through all eight before
  the first come back, so no press shows the same ones again. The arrow goes round once,
  unless the page is to be still, and what it brought up is said to a screen reader. One
  ticked is taken out of the box first, as pressing it again does, as it goes out of sight.
  It makes nothing and asks the service nothing: the eight are kept ready. Its key reaches
  over the gaps above and below the row, so the panel is no taller. Looked at on the flow
  stand at 1280 by 800 and 390 by 844: `scripts/site-fit.js` (all 27 settings) and
  `scripts/site-press.js` all well.

| Top, on a computer: before (left), now (middle) with the arrow round at the end of Try one's row, and after a press (right), the other four. Below, on a 390 phone: before, now, and after a press, the next two. |
| --- |
| ![Six pictures of the home page's box. Top left, before: Try one and four questions, Why do cats knead blankets?, How does a plane stay up?, Why is yawning catching? and How do bees make honey?. Top middle: the same, with a small round arrow at the right end of the Try one row. Top right, after it is pressed: Why is the sea salty?, How do fireflies glow?, Why do onions make you cry? and How does a fridge keep cold?. Bottom, three phones: before, two questions under Try one; now, with the round arrow at the end of its row; after a press, Why is yawning catching? and How do bees make honey?.](log/v352-try-others.jpg) |

### Version 353

- **How it works explains itself as a pixel reel again.** The old home page had "Watch this
  whole page", a run of reels one for each part, played in the theatre over the page; it went
  with those parts when the home page became the box (Version 337), and most of their reels
  with it. It was asked for back on How it works (12 Dec 2026). Under the page's heading,
  "Explain this page as a pixel reel" opens the theatre ("This page, as a reel") and plays
  the reel of the three steps the page shows (`site-how-here`, or `site-how` where reels are
  not made here), then `site-how-more`, ten scenes of the rest in the page's order (what it
  is, the letter two ways, who it is for, Peter, good to know, checking the big things, the
  phone, the open code), each "1 of 2" and "2 of 2" over it; Next on the last scene of the
  first goes on to the second. Both were written by hand and recorded here, so a press costs
  nothing. The theatre is the dialog it always was: the page dimmed behind, Close, Escape and
  a press beside it close it, and the keyboard stays in it while it is open. Looked at on the
  flow stand at 1280 by 800 and 390 by 844: `scripts/site-fit.js` all well at 1264, 374 and
  304 wide, at all 27 settings, the theatre included.

| On a computer: before (left), now (middle, the teal button under the heading) and the reel playing over the page (right). |
| --- |
| ![Three pictures of How it works at 1280 by 800. Left, before: the heading Three steps. One of them is pressing play, and the three step cards under it. Middle, now: the same with a teal button, Explain this page as a pixel reel, between the heading and the cards. Right: the page dimmed behind a dark panel, This page, as a reel, 2 of 2: The rest of How it works, with Close, the reel on scene 2, You're in charge, and Make a pixel reel under it.](log/v353-how-reel.jpg) |

| On a 390 phone: before, now, and the reel over the page. |
| --- |
| ![Three pictures of How it works on a phone. Left, before: the heading and the first step card. Middle, now: the teal button Explain this page as a pixel reel, on two lines, under the heading. Right: the panel over the dimmed page, 2 of 2: The rest of How it works, scene 9, On your phone, with a phone and a wifi sign, and Back, Play, Next and Sound on under it.](log/v353-how-reel-phone.jpg) |

### Version 354

- **A link or a file Pixel Reel cannot read is said so at once, for nothing.** The ask-anything
  research (12 Dec 2026) found the links people share most went to Claude, cost 3.6 cents and a
  wait, and came to nothing: the BBC, the Guardian, the Mail, the Telegraph, the Times, Reddit,
  X, Facebook, Instagram, LinkedIn and a few more turn Claude's page reader away, and Vimeo and
  TikTok are videos. A link to a PDF was read with no limit on its size. And a recording was
  told "Save that as a PDF". Now the box says it in one line as soon as the link is in the
  line, and Make it is not gold for it, as a YouTube link already was (Version 313): "That site
  does not let Pixel Reel read it. Paste its words here instead.", "That is a link to a PDF.
  Download it, then clip it on with the paperclip.", and a video's line. A file says its own
  way in: a recording or a video asks for its transcript, a Word file for its words or a PDF,
  a spreadsheet for the part that matters. The service turns away the same (`linkSays` in
  `site/js/given.js`; docs/service.md, "A link that cannot be read"). Looked at on the flow
  stand at 1280 by 800 and 390 by 844: `scripts/site-fit.js` and `scripts/site-press.js` all
  well at both.

| The home page's box at 1280 by 800. Top: a BBC link, before (left) and now (right). Below: an MP3 clipped on, before and now. |
| --- |
| ![Four pictures of the Make a reel box. Top left, before: a BBC News link in the line and Make it gold, nothing said. Top right, now: the same link, Make it cream, and under the box "That site does not let Pixel Reel read it. Paste its words here instead." Bottom left, before: an empty line and under it "Pixel Reel can read a PDF, a photo, or plain writing. Save that as a PDF, then give it again." Bottom right, now: "Pixel Reel cannot listen to a recording. If it has a transcript, paste that here."](log/v354-links-it-cannot-read-said-at-once.jpg) |

### Version 355

- **A reel that looked something up says when, and where from.** A question about now (today's
  football scores) is looked up with Claude's web search (since 12 December 2026), and its
  reel named its sources only in Claude's own words in the last caption ("From Livescore and
  NewsLantern. Check a live site."), with no day and nothing checked: the search that day also
  gave Claude pages from 2017 and 2022. Now Claude names the pages it used, the service keeps
  only those its search really gave it, and says them with the day: in place of the last
  caption ("Checked on 12 December. From: Sky Sports and BBC Sport."), and under the player,
  between Send it and the day it is deleted, each site a link to its page, in the page's own
  small type. It comes as the reel is written, on a page opened while it was; under the reel
  on a phone, the box moves down a line then, once. Looked at on the flow stand (which now
  answers a question with "today", "latest", "scores" or "news" as a reel that looked it up)
  at 1280 by 800, 390 by 844 and 320 by 700: `scripts/site-fit.js` all well at 1264, 1350
  and 304 wide at all 27 settings, and `scripts/site-press.js` all well.

| On a computer: before (left) and now (right), under the player, and the last card of the whole reel on one page. |
| --- |
| ![Four pictures of a reel's page at 1280 by 800. Top left, before: Send it and Save, then Only people with this link can watch. It is deleted on 11 January. Top right, now: the same with a line between, Checked on 12 December. From: Sky Sports and BBC Sport, the two names underlined as links. Bottom left, before: the last card, That is it, It is where you are when the ball is played. Not when you get it. Bottom right, now: That is it, Checked on 12 December. From: Sky Sports and BBC Sport.](log/v355-checked-on.jpg) |

| On a 320 phone, now: the line over the day it is deleted, on three lines. |
| --- |
| ![A reel's page on a phone 320 wide: Send it and Save, each a whole row, then Checked on 12 December. From: Sky Sports and BBC Sport, with the names underlined, then Only people with this link can watch. It is deleted on 11 January, and the Make your own box under it.](log/v355-checked-on-phone.jpg) |

### Version 356

- **A Word document goes in the box as a PDF does.** The research into what Pixel Reel cannot
  yet do (12 Dec 2026, gap 9) found the commonest file after a PDF turned away: a .docx given
  with the paperclip, dropped or shared was told "Save that as a PDF, then give it again.", and
  since Version 354 "Pixel Reel cannot open a Word file. Paste its words here, or save it as a
  PDF." Now it waits over the line by its name, with the PDF's paper and its X, and is sent as a PDF
  is (`fileGiven` in `site/js/given.js`, `isDocx`). The service reads its words (`service/docx.mjs`)
  and takes them as pasted writing, held to the same 60,000 letters; Claude never sees the file
  itself. The paperclip is now named "Add a photo or a document", its chooser offers Word
  documents, and so does a phone's Share menu; a second file that takes the first one's place
  says "One photo or document for a reel." A Word file that still cannot be opened (an old
  .doc, or one locked with a password) keeps Version 354's line, and "Save that as a PDF" now
  names a Word document among what can be read. Looked at on the flow stand at 1280 by 800 and
  390 by 844, a Word letter clipped on: `scripts/site-fit.js` (all 27 settings) and
  `scripts/site-press.js` all well.

| On a computer: a Word letter given with the paperclip, before (left: turned away, as Version 354 says it) and now (right: in the box, by its name). |
| --- |
| ![Two pictures of the home page's box, Make a reel. Left, before: the empty line, A link, a question, anything, and under the box in bold, Pixel Reel cannot open a Word file. Paste its words here, or save it as a PDF. Right, now: over the line a row with a page of writing, Rent letter.docx and an X, then It goes to Claude to write your reel. Pixel Reel does not keep it., the line saying A question about it, and Make it in gold.](log/v356-word-document.jpg) |

| On a 390 phone, now. |
| --- |
| ![The box on a phone: Rent letter.docx with its page and X, It goes to Claude to write your reel. Pixel Reel does not keep it. over three lines, A question about it, the paperclip, the microphone and Make it in gold, and under the box Free, No sign-up and Gone in 30 days.](log/v356-word-document-phone.jpg) |

### Version 357

- **Nowhere says "By invitation" now.** The press kit's "Where it is now" said "Early days. By
  invitation, for now.", and someone planning from it took Pixel Reel to be closed. Pixel Reel is
  open to everyone, so it says "Early days. Open to everyone." (13 Dec 2026), and a test
  keeps every page from saying anything of an invitation. Whether search engines may list the
  website is a separate call and has not changed: `PIXELREEL_LISTED` is still off.

| The press kit's facts at 1280 by 800, before (top) and now (bottom). |
| --- |
| ![Two strips of the press kit's facts on cream. Top, before: The code, The player and its tools are open source, under the MIT licence., and beside it Where it is now, Early days. By invitation, for now. Bottom, now: the same, but Where it is now says Early days. Open to everyone.](log/v357-open-to-everyone.jpg) |

### Version 358

- **Reels are no longer deleted after 30 days** (13 Dec 2026: there was no reason to delete
  them after 30 days). A reel stays until whoever made it deletes it, under Your
  reels or by asking Claude. Every word of the 30 days is gone: under the box the third
  promise is now "Delete any time" with the bin (Free, No sign-up, Delete any time; it wraps
  to a second row on a 390 phone exactly as "Gone in 30 days" did); under a made reel "It is
  deleted on 8 January." is now "It stays until whoever made it deletes it." ("kept" is still
  left for the copy Save makes on the device); Save says "Saved in Your reels on this
  computer." with no day; Your reels' posters say only Made by you or Sent to you; the printed
  page's "It works until" line is gone; /how's "Gone in 30 days" is "Kept until you delete it";
  the privacy page, the terms, the Claude page, the press page and "No reel here" say the
  same; and the four reels that said it aloud (What is Pixel Reel?, The rest of How it works,
  Privacy and Terms, in plain words) are re-recorded. A reel listed or saved on a device
  before, which carries its old day, is no longer forgotten on that day. Looked at on the flow
  stand at 1280 by 800 and 390 by 844: `scripts/site-fit.js` all well on the home page, /how,
  /privacy, /terms and a made reel's page (all 27 settings), `scripts/site-press.js` all well.
  Longer keeping may later be a feature of larger accounts (docs/service.md, "What it keeps,
  and for how long"); nothing of that is built.

### Version 359

- **When no reel can be made, it says so kindly and offers the ones that are ready.** On 15
  December 2026 the website's Claude account ran out of credit, and every reel typed into the
  box failed. Each visitor was taken to their reel's page to be told "Sorry, this reel could not
  be made. Claude could not write that just now. Try again in a minute.", with "Try something
  else" putting the same words back in the box, to fail the same way every time. Now the
  service knows an account out of credit (or a key refused) from any other failure (`turnedAway`
  in `service/writer.mjs`): that page says "Sorry, this reel could not be made. Pixel Reel cannot
  make new reels just now.", and its gold button is "Watch one that is ready", to the home page's
  box at `/#paused`, which says the same line with the things to try under it as Ready now, as
  on a full day (Version 343). For ten minutes after, the box says the line at once, asking
  Claude nothing, so nobody else is sent to a page that can only fail; the things to try still
  play, as each is kept ready; and once the account is put right, reels are made again within
  ten minutes with nothing restarted (`Pause` in `service/limits.mjs`; docs/service.md, "When
  the Claude API turns the service away"). The flow stand walks it with
  `PIXELREEL_FLOW_AWAY=1`. Looked at on the flow stand at 390 by 844 and 1280 by 800.

| On a 390 phone: before, on pixelreel.pro (left); now, on the flow stand: the reel's page (middle) and where its button leads (right). |
| --- |
| ![Three phone pictures. Left, before: a reel's page with NO REEL THIS TIME over Reelie, the question "why does my phone battery die faster...", then "Sorry, this reel could not be made. Claude could not write that just now. Try again in a minute." and a gold Try something else. Middle, now: the same page saying "Sorry, this reel could not be made. Pixel Reel cannot make new reels just now." and a gold Watch one that is ready. Right, now: the home page's box with the question back in it, and under it in bold "Pixel Reel cannot make new reels just now.", then Free, No sign-up, Delete any time, and Ready now with Why do cats knead blankets? and How does a plane stay up?](log/v359-no-credit-phone.jpg) |

| On a computer: before (left) and now (right), the box beside the reel pressed again. |
| --- |
| ![Two pictures of a reel's page at 1280 by 800 with NO REEL THIS TIME. Left, before: "Sorry, this reel could not be made. Claude could not write that just now. Try again in a minute.", Try something else under the frame, and beside it Make your own with the same question in the box. Right, now: "Sorry, this reel could not be made. Pixel Reel cannot make new reels just now.", Watch one that is ready under the frame, and in the box beside it, Make it pressed again, "Pixel Reel cannot make new reels just now. Watch one that is ready" as a link.](log/v359-no-credit.jpg) |

### Version 360

- **Used up your hour? The way to the reels that are ready no longer says the day is over.**
  Beside a reel, a visitor who had made as many reels as they may in an hour was told "No more
  reels just now. That is 1 in the last hour from here. Try again in 60 minutes. Watch one that
  is ready", and that link opened the home page's box saying "That is all the new reels for
  today.": the opposite of what it had just said, as the link went to `/#ready`, the full day's
  way. Now it goes to `/#hour`, and the box there says "No more reels just now." (`HOUR_SAYS`
  in `site/js/given.js`, which the service's own line begins with), with Ready now under it,
  each still playing at once. The remakes under a reel (Make a simpler one, Make a shorter
  one) go the same way (`readyHref` in `site/js/notes.js`). Found walking the flow on
  15 December 2026; looked at on the flow stand with one reel an hour
  (`PIXELREEL_TRIES_PER_HOUR=1`) at 390 by 844 and 1280 by 800.

| On a 390 phone: beside a reel, the hour used up (left); where its link led before (middle) and now (right). |
| --- |
| ![Three phone pictures. Left: under a reel, Ask more about it holds why are there two tides a day, and under Drawing it says No more reels just now. That is 1 in the last hour from here. Try again in 60 minutes. Watch one that is ready, the last words a link. Middle, before: the home page's box, empty, saying That is all the new reels for today., then Free, No sign-up, Delete any time and Ready now with Why do cats knead blankets? and How does a plane stay up?. Right, now: the same box saying No more reels just now., with the same Ready now under it.](log/v360-hour-ready-phone.jpg) |

| On a computer: the home page's box come to from that link, before (left) and now (right). |
| --- |
| ![Two pictures of the home page's box at 1280 by 800, under Your newest reel: Why the sky is blue. Left, before: under the box, That is all the new reels for today., then Free, No sign-up, Delete any time and Ready now. Right, now: No more reels just now., then the same.](log/v360-hour-ready.jpg) |

### Version 361

- **While a reel is made, the step it is at lights up in cream, not gold.** Under the
  picture, where the reel's buttons will be, the steps light up in turn (Version 338), and
  the one it was at was gold, with its word beside its picture: "Record" with a microphone
  while Peter reads it aloud. Gold in that row is the button to press (Play, then Again), and
  the box under it has a microphone to speak with, so two of the three visitors walked on
  15 December 2026 took it for a button: "the yellow Record with a microphone looks like a
  button Dan must press", "a button asking her to record herself". Now the step it is at is
  the row's own cream, at its brightest and in bold, the steps done are a little dimmer, and
  those to come dimmer still, so it reads as where the making has got to, not as something
  to press. Looked at on the flow stand at 412 by 915, 390 by 844 and 1280 by 800, while it
  was written and recorded.

| On a 412 phone while Peter reads it aloud: before (left) and now (right). |
| --- |
| ![Two phone pictures of a reel's page while it is made: Reelie at an easel, a film strip of scene pictures, and under the picture the reel's name in gold and Peter is reading it aloud. Not long now. Under that, a row of five small pictures joined by dashes: a page, a pencil, a microphone with a word, a picture and a play arrow. Left, before: the microphone and its word Record are gold, the brightest things on the screen, above the Ask more about it box with its own microphone. Right, now: the microphone and Record are cream and bold, the page and pencil before them a little dimmer, the picture and play arrow after them dimmer still.](log/v361-steps-phone.jpg) |

| On a computer while Claude writes it: before (left) and now (right). |
| --- |
| ![Two pictures of the foot of a reel's player at 1280 by 800, saying How to read your gas meter and Writing it: 5 scenes so far. Under that, the row of five pictures. Left, before: the page and the pencil gold, and the word Write in gold. Right, now: the pencil and Write in cream and bold, the page a little dimmer, the three to come dimmer still.](log/v361-steps.jpg) |

### Version 362

- **While a reel is made, the line under its picture breaks between its sentences.** Its
  words are balanced as a caption is, into lines of about the same length, so on a phone
  "Peter is reading it aloud. Not long now." broke inside its first sentence, "Peter is
  reading / it aloud. Not long now.", with half the first line empty: two of the three
  visitors walked on 15 December 2026 had it marked down. Now each sentence of the wait's
  words is kept whole where it fits (`.whole`, as under a made reel since round P2), so it
  reads "Peter is reading it aloud. / Not long now.", and "It is written. / Peter reads it
  aloud next."; a sentence too long for a line still breaks inside itself. The room kept
  under the picture for the longest of them is laid out the same way, so it is the room each
  takes, and nothing under it moves (`wholeSentences` in `site/js/reels.js`). On a computer,
  where it fits on one line, it is as it was. Looked at on the flow stand at 412 by 915,
  390 by 844 and 1280 by 800 while Peter read it aloud. (The step lit in cream under it is
  Version 361's.)

| On a 412 phone while Peter reads it aloud: before (left) and now (right). |
| --- |
| ![Two phone pictures of a reel's page while it is made, Reelie at an easel and a film strip of scene pictures. Under the picture, the reel's name in gold, then the line: left, before, Peter is reading on one line and it aloud. Not long now. on the next, the first line half empty; right, now, Peter is reading it aloud. on one line and Not long now. on the next. The row of steps under it, the microphone and Record gold on the left and cream on the right.](log/v362-whole-sentences-phone.jpg) |

| On a 390 phone: before (left) and now (right), the steps there pictures only. |
| --- |
| ![Two close pictures of the foot of a reel's player on a phone while it is made. Left, before: Why the sky is blue, then Peter is reading and, under it, it aloud. Not long now. Right, now: Your pension letter, in plain words, then Peter is reading it aloud. and, under it, Not long now. Under each, five small step pictures.](log/v362-whole-sentences.jpg) |

### Version 363

- **Coming back, the way to your newest reel breaks between its two parts.** Over the home
  page's box, "Your newest reel: Why cold drains your phone >" is balanced into two lines of
  about the same length, so on a phone it broke inside the reel's name: "Your newest reel:
  Why / cold drains your phone", or "Your newest reel: Your / pension letter, in plain words"
  (Kai, coming back on a 390 phone, 15 December 2026). Now "Your newest reel:" and the name,
  with its mark, are each kept whole where they fit (`.whole`), so it reads "Your newest reel:
  / Your pension letter, in plain words >", and a name too long for a line still breaks
  inside itself. Each part keeps the link's line under it, which does not reach into a part
  kept whole by itself. On a computer, where it fits on one line, it is as it was. Looked at
  on the flow stand at 390 by 844 and 1280 by 800.

| On a 390 phone, coming back: before (left) and now (right). |
| --- |
| ![Two close pictures of the home page on a phone under Pixel Reel turns anything wordy into a short cartoon, read to you in a warm voice. Left, before: the underlined link reads Your newest reel: Your on its first line and pension letter, in plain words > on its second. Right, now: Your newest reel: on its first line and Your pension letter, in plain words > on its second, both underlined.](log/v363-newest-line-phone.jpg) |

| On a computer: before (left) and now (right), the same one line. |
| --- |
| ![Two close pictures of the home page at 1280 by 800: under the words at the top, the underlined link Your newest reel: Your pension letter, in plain words > on one line over the box, the same in both.](log/v363-newest-line.jpg) |

### Version 364

- **When no reel can be made, it says sorry once, keeps what was asked, and says so.** With
  the website's Claude account out of credit, a reel's page said "Sorry, this reel could not
  be made. Pixel Reel cannot make new reels just now.", and the home page's box after it the
  second sentence alone, in bold, with Make it still gold for the same words, to be turned
  away again, and the things to try under it called Ready now: "Ready now" under "cannot make
  new reels just now" read as the opposite. A link given was lost on the way back, as a link
  that came back unmade was taken to be one that did not work. All three visitors walked on
  16 December 2026 (Tia, Mark and Aisha) took their question as gone, and each marker gave
  that step 1. Now the line says sorry itself, "Sorry, Pixel Reel cannot make new reels just
  now." (`PAUSED_SAYS` in `site/js/given.js`), and once the visitor's words or link are back
  in the box, "Your words are kept for later." after it (`KEPT_SAYS`, `failedSays` in
  `site/js/notes.js`); a link goes back as it was (`settleAsked`); Make it is not gold for
  the visitor's own words while the box says it, though a press still asks, and is gold for
  a thing to try picked over them; and the things to try are called **Ready to watch**, here
  and wherever else they are offered instead (`READY_TITLE`). Looked at on the flow stand
  with the Claude API turning it away (`PIXELREEL_FLOW_AWAY=1`) at 390 by 844 and 1280 by
  800, with a shop's link and with words.

| On a 390 phone, a shop's link given with no credit left: the reel's page before and now (first two), then the home page's box its button leads to, before and now (last two). |
| --- |
| ![Four phone pictures. First, before: a reel's page with NO REEL THIS TIME over Reelie, Subscriptions, on petalandstem.example, then Sorry, this reel could not be made. Pixel Reel cannot make new reels just now., and a gold Watch one that is ready. Second, now: the same page saying Sorry, Pixel Reel cannot make new reels just now. Your words are kept for later. Third, before: the home page's box, empty, saying Pixel Reel cannot make new reels just now., then Free, No sign-up, Delete any time and Ready now with two things to try. Fourth, now: the box holds the shop's link, petalandstem.example, subscriptions, with A question about it under it, and says Sorry, Pixel Reel cannot make new reels just now. Your words are kept for later., Make it cream, and the things to try under Ready to watch.](log/v364-no-credit-phone.jpg) |

| On a computer, a question typed in the ten minutes after: before (left) and now (right). |
| --- |
| ![Two pictures of the home page's box at 1280 by 800. Left, before: my son has to learn the water cycle for a test tomorrow in the line, Make it gold, Pixel Reel cannot make new reels just now. under it and Ready now over four things to try. Right, now: the shop's link kept from before over the same words, Make it cream, Sorry, Pixel Reel cannot make new reels just now. Your words are kept for later. under it, and Ready to watch over the things to try.](log/v364-no-credit.jpg) |

### Version 365

- **A paragraph pasted into the box on a laptop keeps Make it in sight.** The line grows
  with what is in it, up to eight lines, and on a phone the page goes up as it grows, so the
  button under it stays above the keyboard. On a computer it did not, as there is no
  keyboard to lie over the page. On a 1366 by 650 laptop, Aisha pasted her shop's
  subscriptions page (eight lines) into the box. The line grew past the foot of the screen
  and took Make it with it, to 643 to 687 pixels down a screen 650 high, a sliver of gold
  at the very foot. Her marker: "she has to scroll to find the button". Now, once the line
  has grown with what was written, pasted or dropped in, on a computer too, the page goes up
  just far enough to show Make it, never taking the line under the top bar (`makeInSight`
  in `site/js/notes.js`). There it went up 45 pixels, Make it at 598 to 642. A paste
  anywhere on the page is heard too: it puts the words in the line itself, so the line
  never hears it as typing. Measured on the flow stand at 1366 by 650, 1280 by 800, 390 by
  844 and 320 by 700, pasted into the line and onto the page. Only the first moved: at the
  others Make it was in sight already, and stays where it was.

| On a 1366 by 650 laptop, the shop's page pasted in: before (left) and now (right). |
| --- |
| ![Two pictures of the home page at 1366 by 650. Left, before: under Watch it. Don't read it., the box's line holds eight lines about flower subscriptions, ending and someone needs to be home or you can name a safe place., and reaches the foot of the screen, with only the top edge of a gold button showing under it. Right, now: the page has gone up a little, Watch it. cut by the top bar, and the same eight lines end above the paperclip, the microphone and a gold Make it, all in sight.](log/v365-paste-in-sight.jpg) |

| On a 390 phone, the same paste: before (left) and now (right), the same. |
| --- |
| ![Two phone pictures of the home page, the box's line holding the last eight lines of the shop's page, ending and someone needs to be home or you can name a safe place., with the paperclip, the microphone and a gold Make it under it, and Free, No sign-up, Delete any time under that: the same in both.](log/v365-paste-in-sight-phone.jpg) |

### Version 366

- **While a reel is made, the wait says what is being done: "Pixel Reel is adding the
  voice".** The line under the picture named a reader nobody had met: "Peter is reading it
  aloud. Not long now." All three visitors walked on 15 December 2026 stopped at it ("who is
  Peter?"), and no name was chosen. "Our storyteller is reading it aloud." was tried first,
  and a fresh marker took it for a real person reading their text into a microphone (3 of
  5). Words were asked for that say the reel's recorded voice is being made, and three were
  put to fresh markers who had seen none of it: "Recording the voice" brought the microphone
  back (3), "Adding the voice: scene 2 of 6." left them asking whether they had to (3), and
  "Pixel Reel is adding the voice: scene 2 of 6. Not long now." said the site was doing it,
  there was nothing to do, and not for long (4). Now the wait says "Pixel Reel is adding the
  voice: scene 2 of 6. Not long now.", "It is written. Pixel Reel adds the voice next." and
  "One reel gets its voice first." (`waitingFor` in `site/js/reels.js`), and the page of a
  reel being made says the same before its script wakes. A narrator someone chose by name is
  named as theirs ("Pixel Reel is adding Anna's voice: scene 2 of 6."), and "Not long now."
  goes where the room kept for the longest a wait may say has none. The player in a chat
  says it in the reel's own language ("Adding the voice", "Voice: 1 of 6 lines. The reel
  plays here in a moment.", "Ajout de la voix", `APP_WORDS` in `src/words.js`), and a
  narrator chosen there is now written with a capital, as Anna, not anna. Claude is told
  "its voice is being added now" in `make_reel`'s result, and what it is told about writing
  a reel is as it was, so the kept-ready reels are not made again. Where a reel is played,
  not made, "Press Play, and our storyteller will read it to you." stays. Peter is still met
  by name where he is one voice among others to choose from (How it works' Meet Peter, Hear
  Peter say hello, the narrators' cards, the questions). On a 390 phone the line takes three
  lines where it took two, inside the room already kept, so nothing under it moves. Looked
  at on the flow stand at 390 by 844 and 1280 by 800, and in the chat stand-in.

| On a 390 phone while the voice is made: before (left) and now (right). |
| --- |
| ![Two phone pictures of a reel's page while it is made: Reelie by an easel, a film strip of scenes and a gold bar. Left, before: How a volcano works in gold, then Peter is reading it aloud. Not long now., and under it five small step pictures. Right, now: The offside rule, at last in gold, then Pixel Reel is adding the voice: scene 2 of 6. Not long now. on three lines, and under it the steps with their words: Read and Write ticked in teal, Voice in bold, Draw and Ready paler, on one line through them all.](log/v366-voice-phone.jpg) |

| On a computer: before (top) and now (bottom). |
| --- |
| ![Two strips of the foot of a reel's player at 1280 by 800. Top, before: How a volcano works, then Peter is reading it aloud. Not long now. on one line. Bottom, now: How to read your gas meter, then Pixel Reel is adding the voice: scene 2 of 6. and, on the next line, Not long now.](log/v366-voice.jpg) |

### Version 367

- **The steps while a reel is made read as progress: words under them, a line through them,
  ticks and teal once done, and Voice with a speaker.** Under the picture of a reel being
  made, the steps light up in turn (Version 338), and the third was "Record" with a
  microphone, read as "record yourself" with the box's own microphone just under it.
  "Voice" was chosen, and a speaker: a cone and two waves, drawn to the same ten by ten grid and
  weight as the others, and unlike anything the box has (`STEPS` in `site/js/reels.js`,
  `STEP_ICONS` in `service/site.mjs`). On a 390 phone the row was pictures alone, and a
  fresh marker took it for a toolbar, the speaker for a volume key (2 of 5); with words only
  under the step it was at, the next marker for a row of tabs, one picked, the short dashes
  between them too small to join them (3). Now every step has its picture over its word,
  Read, Write, Voice, Draw and Ready, the last a flag where a Play arrow was (taken for a
  button to press). One line runs through them all, each step drawing it half way to the
  next on either side, under its picture. A step done shows a tick in place of its picture,
  and it and the line up to the step it is at are teal, as a track fills; the step it is at
  is cream and bold; those to come a paler cream. Done and to come, both pale cream with
  only the ticks between them, were "almost the same grey" to two markers. Where the player
  is wide (a computer) the row is bigger and further apart: at a phone's size there, an eye
  "skipped over it". Where the row does not fit, `fitSteps` (`site/js/player.js`) tries in
  turn closer steps (`snug`, at 390), smaller words (`smaller`, at 320 or bigger letters),
  the word of the step it is at alone (`crowded`, the other steps kept as tall so their
  pictures and the line stay level), and pictures alone (`bare`, only OpenDyslexic at its
  biggest, spaced widest, at 320), each word still read to a screen reader. Where colours
  are forced, the line stays, drawn in the screen's own text colour. The last fresh marker:
  "a progress tracker... I wouldn't press it", 4 of 5 on a phone and on a computer. Looked
  at on the flow stand at 412, 390, 375, 360 and 320 wide at the usual and biggest letters,
  in OpenDyslexic spaced widest, at 600, 768, 1024, 1100, 1280 and 1920, and with forced
  colours.

| On a computer while the voice is made: before (left) and now (right). |
| --- |
| ![Two strips of the row of steps at 1280 by 800. Left, before: a page, a pencil, a microphone and Record in bold cream, a picture and a play arrow, joined by short dashes. Right, now: ticks over Read and Write in teal joined by a teal line, a speaker over Voice in bold cream, then a picture over Draw and a flag over Ready in paler cream, one line through them all.](log/v367-voice-step.jpg) |

| On a 390 phone: before (left) and now (right). |
| --- |
| ![Two close strips of the steps on a phone. Left, before: five small pictures alone, a page, a pencil, a microphone brightest, a picture and a play arrow. Right, now: ticks over Read and Write in teal, a speaker over Voice in bold, a picture over Draw and a flag over Ready, joined by one line, teal up to Voice.](log/v367-voice-step-phone.jpg) |

### Version 368

- **On a computer, a reel plays quietly beside the box.** The first screen was the box alone
  (Version 337), and all three visitors walked on 15 December 2026 said it showed no reel:
  nothing on it said what comes back. A small example beside the box was chosen on a
  computer, playing with no sound, and the box alone on a phone. It is the pension letter's
  poster (`{{peek:pension-letter}}`, `peekHtml` in `service/site.mjs`), an example the site
  has, whose reel the page already asks for first, so it costs nothing and fetches nothing
  more. Its picture is the whole reel (`data-whole` in `site/js/shots.js`), scene by scene
  on the player's own clock, once through and then still on its poster scene; under the
  pointer, or with the keyboard on it, it plays again. It starts only after the page has
  loaded and the browser is idle, never with Still chosen, and never makes a sound: pressed,
  it plays over the page with its sound, as any poster does. Under its name it says "An
  example", in cream, where the other posters say what kind they are ("A letter", in green,
  was taken for a link, and nothing said it was an example), and its Play is a size bigger.
  It stands at the box's top, the box keeping its own width, starting under the name in the
  bar and the poster ending under Aa; where the box would have to narrow for it, the box is
  alone, as on a phone, and the poster is not drawn. That is measured in the reader's own
  letters (a container query on `.hero`, whose rem is Easier reading's size): from 1152
  pixels at the usual size, where at 1024 the things to try broke onto two lines each, and
  from 1498 at the biggest, where at 1280 the box lost a third of its width. Measured over
  16 loads each at 1280 by 800, before and after alternating in both orders: first paint 290
  and 298 ms, load 389 and 367 ms, no long task before load in either, and no request more.
  Fresh markers: "it helps a lot", 4 of 5, wanting a bigger Play over the picture itself.
  Looked at on the flow stand at 1024, 1100, 1152, 1280, 1366 and 1920 wide, on Dark paper,
  with Still, and at the biggest letters in OpenDyslexic spaced widest.

| On a computer: before (left) and now (right). |
| --- |
| ![Two pictures of the home page's first screen at 1280 by 800. Left, before: Watch it. Don't read it., the words under it and the Make a reel box, with the sky to its right empty but for the sun and clouds. Right, now: the same, with a dark poster beside the box, its top level with the box's: a letter with ONCE A YEAR under it on a night sky, then Your pension letter, in plain words, An example, 41 seconds and a gold Play.](log/v368-beside-the-box.jpg) |

### Version 369

- **Aa says what it opens: Easier reading, on the button and the dialog alike.** The key at
  the right of the bar was Aa alone, and none of the three visitors walked on 15 December
  2026 knew what it did; one took it for a font picker. Its dialog's own words came first, Make it comfy, and Comfy on a narrow phone; a fresh marker found Make it comfy
  vague and Comfy alone meaningless (3 of 5). Easier reading and one other were then
  tried (the dialog changes letters, colours and spacing, so "Text size" would undersell
  it), and fresh markers gave Easier reading 5 and Reading help 3. Now the button says Aa
  Easier reading, and the dialog's title and the menu's row say the same. Where there is
  less room its two words stand one over the other beside the Aa, as wide as Comfy was, and
  the bar lets go of things one at a time as before (`site/js/boot.js`, nine steps): "now"
  first, then the two words stack, then the links go to the Menu, and so on, Aa alone only
  just before it goes to the menu. At 1280 it reads Make a pixel reel and Aa Easier reading
  on one line; at 412 to 375 Make a reel and Aa with Easier over reading; at 360 and 320
  Make and the same. In the dialog, the longer title is sized to the room beside Done (never
  smaller than the words under it), so Done stays beside it at 320 in 24 of the 27 settings
  (all but OpenDyslexic at its biggest), where with Make it comfy it went under the title in
  six. The button is named "Easier reading: change how this site looks" for a screen reader.
  Every page and note that named it, the privacy and credits pages among them, says Easier
  reading. The last fresh marker: "Easier reading says exactly what it's for" (5 for the
  button), 4 for the panel matching it. `scripts/site-fit.js` says the bar is on one row at
  320, 390, 1100 and 1280 at all 27 settings.

| On a computer: before (top) and now (bottom). |
| --- |
| ![Two strips of the bar across the top at 1280 wide. Top, before: Pixel Reel, the links How it works, Examples, Questions and Your reels, the button Make a pixel reel now and a small box with Aa in it. Bottom, now: the same links, Make a pixel reel, and a box with Aa and the words Easier reading.](log/v369-easier-reading.jpg) |

| On a 390 phone: before (left) and now (right). |
| --- |
| ![Two strips of the bar across the top of a phone. Left, before: Reelie, Menu, Make a pixel reel and Aa. Right, now: Reelie, Menu, Make a reel and Aa with Easier over reading.](log/v369-easier-reading-phone.jpg) |

| On a 390 phone, the dialog it opens, now. |
| --- |
| ![The top of the dialog on a phone: the title Easier reading on two lines, the Done button beside it, and under them Change how this site looks and sounds, to suit you. It is remembered on this device only.](log/v369-easier-reading-title.jpg) |

### Version 370

- **While no reel can be made, the box says so before anything is written in it.** Version
  364 had the box say "Sorry, Pixel Reel cannot make new reels just now." once Make it was
  pressed. Marked again on 16 December 2026, all three visitors still did all the work
  first: Mark typed his son's question and Aisha pasted her shop's page under a gold Make it,
  only to be turned away. Their markers: "Why did it let me type it all if it doesn't work?"
  and "say so on the box before she pastes". Now every box that makes reels asks the
  service as the page comes (`GET /try`, which says whether the pause holds and costs
  nothing). While it holds, the box says the line at once, with the things to try under it
  as Ready to watch, and Make it is not gold for anything written in it. A press still asks,
  as the pause ends by itself after ten minutes. Said as the page comes, it does not move the
  page down to the things to try, as the same line after a press does. The line arrives a
  moment after the page is drawn, which moves what is under it down a line, but only while
  no reel can be made. The first visitor after a quiet spell still finds out on the reel's
  page, as nobody knows until Claude answers. Looked at on the flow stand with the Claude
  API turning it away (`PIXELREEL_FLOW_AWAY=1`), once the pause held, at 390 by 844 and
  1366 by 650.

| On a 390 phone during the pause: landing before and now (first two), then a question written, before and now (last two). |
| --- |
| ![Four phone pictures of the home page. First, before: the empty box, Make it cream, Free, No sign-up, Delete any time, and Try one over Why do cats knead blankets? and How does a plane stay up?. Second, now: the same, with Sorry, Pixel Reel cannot make new reels just now. under the box and Ready to watch over the things to try. Third, before: my son has to learn the water cycle for a test tomorrow in the box, Make it gold, and Reelie saying Hello! by a cottage under it. Fourth, now: the same words with Make it cream, the sorry line under the box and Ready to watch under that.](log/v370-said-first-phone.jpg) |

| On a 1366 by 650 laptop during the pause, landing: before (left) and now (right). |
| --- |
| ![Two pictures of the home page at 1366 by 650 under Watch it. Don't read it., the example Your pension letter, in plain words beside the box. Left, before: the empty box with Make it cream, Free, No sign-up, Delete any time, and Try one over two things to try. Right, now: Sorry, Pixel Reel cannot make new reels just now. under the box, then Free, No sign-up, Delete any time, and Ready to watch.](log/v370-said-first.jpg) |

### Version 371

- **A reel starts by itself for whoever waited as told.** Version 349 started a reel by
  itself only for someone who had pressed, scrolled or typed in its page in the last 20
  seconds. The wait says "about half a minute", so whoever sat and watched it for that long
  was told "Your reel is ready. Press Play to watch it." with a chime: Tia's real reel took
  35 seconds (flow round, 16 Dec 2026), and two of the three real reels that round waited
  for a press. Now the time is a minute (`WATCHED_MS`). A reel ready a minute after the last
  touch still waits with its Play and the chime, so somebody who has gone off to drain the
  pasta still comes back to the start of it, unless it was ready within that minute. Decided
  under Pixel Reel's go-ahead, 16 Dec 2026. Looked at on the flow stand at half its speed
  (`PIXELREEL_FLOW_PACE=2`, ready about 25 seconds after Make it, as live's are), Make it
  pressed and the page left alone, at 390 by 844 and 1280 by 800.

| On a 1280 by 800 computer, Make it pressed and the page left alone for 45 seconds: before (left) and now (right). |
| --- |
| ![Two pictures of a reel's page. Left, before: the reel's first picture, THE SKY, Why is it blue?, with a big gold Play, and under it Why the sky is blue, Your reel is ready. Press Play to watch it. Right, now: the reel has played through by itself and shows That is your reel. with Send it and Make another, its bar full.](log/v371-waited-plays.jpg) |

| The same on a 390 phone: before (left) and now (right). |
| --- |
| ![Two phone pictures of a reel's page. Left, before: the reel's first picture with a big gold Play, and Your reel is ready. Press Play to watch it. under it. Right, now: the reel playing by itself at 0:32 of 0:44, Lava cools into rock, and the mountain grows., with Pause lit gold.](log/v371-waited-plays-phone.jpg) |

### Version 372

- **Stop says what it does, under the picture: Stop and change my question.** Stop sat in the
  top corner of the wait's picture (12 Dec 2026, from usability test N1, when Maureen pressed
  Enter half way through her question). Two fresh markers in the last flow round asked "Stop
  what? Would she lose her reel?", and longer words there covered part of Reelie's head on a
  phone. Now it is a key of the player under the picture, under what the wait says, framed as
  the keys under it are. Three wordings were shown to fresh markers as Maureen, Tia and Raj
  (who pasted the wrong page's link): "Stop making this reel" and "Stop and go back" left
  Maureen afraid for her words, and "Stop and change my question" did not (ranked first; its
  cost a moment's pause for Tia, who wants no reel at all). It tucks into the last line of the
  room the words keep, which is always free while the reel is written, as what the wait says
  then, and what Stop says if it did not work (now short: "That did not work. Try again."), is
  at most half the longest caption that room is kept for. Its room is kept from the first, on
  a page drawn for whoever asked for the reel, and once it goes, so nothing under the picture
  moves when it comes or goes: the player is 24 pixels taller on a laptop, and as tall as
  before on a phone but for a two-line Stop. Looked at on the flow stand at 320 by 700, 390 by
  844, 1280 by 800 and 1366 by 650: never over the wait's words at any of the 27 Easier reading
  settings, on the first screen at all four, nothing under it moved when it went, and
  `scripts/site-fit.js` all well. Pressed, it still goes back to the box with the words in it.
  Marked by a fresh marker before and after as Maureen (2 then 3) and Tia (3 then 4).

| On a 1280 by 800 computer while a reel is written: before (left: Stop in the picture's corner) and now (right: Stop and change my question under the words). |
| --- |
| ![Two pictures of a reel's page while it is written: Reelie beside an easel on a night sky, the strip of scenes, then the reel's name and Writing it: 3 scenes so far. Left, before: a small Stop in the picture's top left corner. Right, now: nothing over the picture, and a dark blue key Stop and change my question, framed in cream, under Writing it, over the steps Read, Write, Voice, Draw and Ready.](log/v372-stop-change.jpg) |

| The same on a 390 phone: before (left) and now (right). |
| --- |
| ![Two phone pictures of a reel's page while it is written. Left, before: Stop in the picture's top left corner, by Reelie's head. Right, now: the picture clear, and Stop and change my question across the caption under Writing it: 3 scenes so far., over the steps.](log/v372-stop-change-phone.jpg) |

### Version 373

- **After a reel no one could make, the ready one nearest to it, named, plays at one press.**
  While the website's Claude account has no credit, every typed reel fails, and its page said
  sorry with one gold button, Watch one that is ready. It went back to the home page, where
  the things to try had nothing to do with what was asked, and a second press was needed
  there. Now the service names the reel kept ready nearest to what was asked: the one sharing
  the most of its key words, a thing to try before a question somebody typed, and with none
  shared, the first thing to try. Claude is not asked. The button says Watch this one instead,
  with that reel's question under it (How does a plane stay up?, for "how do planes land in
  fog"), and a press gives the visitor a reel of their own from it, which plays by itself on
  the next page, as a thing to try does. With none kept it is Watch one that is ready, to the
  home page, as before, and a press that cannot get the one named goes there too. The words asked about still wait in the home
  page's box. Fresh markers as Tia (from a TikTok advert, on a phone), Raj (a bike shop, on a
  laptop) and Maureen: Tia, who would have left, now presses it (2 then 3). Of two first lines,
  "this one" points at the name under it and "instead" says it is not the one asked for, where
  Watch one that is ready left Maureen wondering if it was her fog reel, now ready.
- **No blank band under the sorry.** While a reel is written the player keeps room under the
  picture for a long name (so nothing moves when the name comes), and Stop's room too. A reel
  that could not be made shows neither, and the room stood as a blank band under the sorry,
  about two lines tall, pushing the button down. Now both go once the reel has failed: the
  gold button is 56 pixels higher on a 390 phone. At 1366 by 650 the top half of it now shows on
  the first screen, where before none of it did.
  Looked at on the flow stand with every reel turned away, as the live site is now:
  `scripts/site-fit.js` all well at 320 and 1366, all 27 settings.

| On a 1280 by 800 computer, a reel that could not be made: before (left) and now (right). |
| --- |
| ![Two pictures of a reel's page that could not be made: Reelie on a night sky over NO REEL THIS TIME, then how do planes land in fog, Sorry, Pixel Reel cannot make new reels just now. Your words are kept for later. Left, before: a blank band under the words, then a gold Watch one that is ready. Right, now: no band, and the gold button says Watch this one instead, with How does a plane stay up? under it.](log/v373-ready-instead.jpg) |

| The same on a 390 phone: before (left) and now (right). |
| --- |
| ![Two phone pictures of the same page. Left, before: a tall blank band under the sorry, and Watch one that is ready under it. Right, now: the caption ends under the sorry, and the gold button, higher, says Watch this one instead over How does a plane stay up?.](log/v373-ready-instead-phone.jpg) |

### Version 374

- **Straight after a reel, the home page's box asks more about it, at one tick.** Back on the
  home page a minute after watching a reel of their own, a visitor with a question about it
  ("why is the sunset red then", after Why the sky is blue) typed it into the box there, which
  made a new reel knowing nothing of the one before. Only the box beside the reel asks more
  about it. Now, for ten minutes after a reel made on this device was watched, a tick-box under
  the home page's box says Ask more about "Why the sky is blue", the words of the box beside a
  reel, with its name as the line over the box gives it. Ticked, Make it makes the next of that
  reel, told the reels before it, as the box beside it does; nothing else changes, and nothing
  starts. It stands in the place of the box's three promises (Free, No sign-up, Delete any
  time), which whoever has just watched a reel of their own knows, so the panel is no taller:
  under them too, it ran 25 pixels past a 1280 by 800 screen. Decided under Pixel Reel's
  go-ahead.
- **Tried first, and left: two choices in the heading's place.** Make a new reel (chosen) and
  Ask more about it, then with the reel named, as Drawing's choices are drawn. Fresh markers as
  Dev (who comes back often), Tia (from a TikTok advert) and Maureen found the dark choice the
  strongest thing in the box, a button that did nothing, and the heading that says what the box
  is for gone. As a tick-box under the box, Dev goes from 2 to 4, where the follow-on was out of
  reach; Tia and Maureen, who would type straight in either way, from 4 to 3: one more thing to
  read before Make it. The same in all three forms tried; this is the quietest.
  `scripts/site-fit.js` all well at 320, 390, 1280 and 1366 by 650, all 27 settings, with it
  shown.

| On a 390 phone, back home a minute after watching Why the sky is blue: before, now, and ticked. |
| --- |
| ![Three phone pictures of the home page under Your newest reel: Why the sky is blue. Left, before: Make a reel, the box, then Free, No sign-up, Delete any time, and Try one. Middle, now: in the promises' place, an empty tick-box beside Ask more about "Why the sky is blue". Right: the same, ticked.](log/v374-ask-more-home-phone.jpg) |

| On a 1280 by 800 computer: before (left) and ticked (right). |
| --- |
| ![Two pictures of the home page on a computer. Left, before: under the box, Free, No sign-up, Delete any time, then Try one. Right, now: under the box, a ticked box beside Ask more about "Why the sky is blue", then Try one, and the panel no taller.](log/v374-ask-more-home.jpg) |

### Version 375

- **Nothing under a reel's picture moves as it begins to play, and its keys are higher.** The
  words under the picture keep room for the longest thing the wait may say, each sentence kept
  whole, so nothing moves as the wait's words change. The longest, "Pixel Reel is adding the
  voice: scene 12 of 12. Not long now.", took three lines on a 1366 by 650 laptop and a 320
  phone, where the most the player keeps once the reel opens is two. So all through the wait
  the keys under the picture (and the steps of the making) were a line lower than they needed
  to be, below the foot of a 1366 by 650 screen; then, as the reel began, they went up 31
  pixels there and 27 at 320 by 700, under the visitor's hand or eye. Now the wait keeps room
  for the count without its "Not long now.", which it says only where it fits that room: "scene
  2 of 6. Not long now." still fits at 320, 390 and 1280, as most counts do. And a page that
  waited keeps the wait's own lines, out of sight, once the reel opens, so even where the wait
  is taller than the reel's words in other letters, nothing under them moves. On the flow stand
  from Make it to play: nothing moved at 320 by 700, 390 by 844, 1280 by 800 or 1366 by 650,
  and the keys were 31 pixels higher at 1366 by 650 and 27 at 320 by 700 all through the wait;
  at 390 and 1280 they are where they were. Still to do: at 320 with the biggest letters the
  room shrinks 40 pixels as the reel opens, for another reason: the time goes under the reel's
  name there, which is shorter than the room the wait kept for the name.

| On a 1366 by 650 laptop, the wait, then the reel begun: before (left pair), and now (right pair). |
| --- |
| ![Four pictures of a reel's page on a laptop. Left pair, before: while Pixel Reel adds the voice, the steps of the making are cut by the foot of the screen; once the reel plays its keys are higher. Right pair, now: the steps and then the keys are at that higher place from the first.](log/v375-room-kept.jpg) |

| The same on a 320 phone: before (left pair), and now (right pair). |
| --- |
| ![Four phone pictures of a reel's page: the same, before and now.](log/v375-room-kept-phone.jpg) |

### Version 376

- **On a short laptop with bigger letters, a reel's words and keys stand beside its picture, so
  Back, Pause and Next are in sight while it plays.** One part under another, the player went no
  narrower than 32rem, the narrowest its four keys share a row at, so on a 1366 by 650 laptop with
  the biggest letters the keys were 125 pixels under the screen's foot while a reel played, and
  the words half under it; Maureen had to scroll to pause. No picture is small enough there to
  keep words that big and the keys under it, so where the keys would be under the screen's foot
  in the letters chosen (`data-short`, set before the page is drawn by `boot.js`: under about
  40rem of those letters, more spaced widest or in OpenDyslexic) the reel's name, its words and
  its keys go in a column beside the picture, the keys at its foot, on one row where they fit
  and two by two where not; the picture is as big as leaves the player and the first of what is
  under it on the screen; and the box goes under the player, as on a phone. A column taller than
  its picture even so (OpenDyslexic, the biggest and roomiest, on a narrow laptop) leaves the
  picture in the middle of its side on the night, as a full screen does. With the usual letters
  at 1366 by 650 it all fits one part under another, and stays so, the box beside the reel: on
  a fresh marker's pictures, the column there too gave a bigger picture but put the box below the
  screen, which cost Dev a point. Measured on the flow stand at all 27 settings at 1366 by 650,
  1366 by 600, 1536 by 730, 1280 by 720, 1280 by 800, 1440 by 760 and 1920 by 950: the keys in
  sight at every one, where at 1366 by 650 they were under the foot at all but four. At 1024 by
  700 in the biggest OpenDyslexic spaced widest they are still 25 pixels under it. A phone, and
  any window under 992 pixels wide, is as it was. `scripts/site-fit.js` all well at 1366 by 650,
  1536 by 730 and 1280 by 800.

| Maureen on a 1366 by 650 laptop with the biggest letters, while her reel plays: before (left), and now (right). |
| --- |
| ![Two pictures of a reel's page with the biggest letters. Left, before: the picture of a sunset, the bar under it, then 6. And sunsets? and the words At sunset the light goes the long, cut by the foot of the screen, with no keys in sight; beside it Ask more about it, Drawing, Make a simpler one and Make a shorter one. Right, now: the picture, and beside it in the player 6. And sunsets?, At sunset the light goes the long way round, and the blue gets lost., and Back, Pause in gold, Next and Sound on on one row; Ask more about it under the player.](log/v376-short-laptop-player.jpg) |

| Left: the same reel's page with the biggest letters while it is made, the steps of the making at the column's foot. Middle: the usual letters at 1366 by 650, as they were, with the box beside. Right: a 390 phone with the biggest letters, as it was. |
| --- |
| ![Three pictures. Left, a laptop: Reelie at an easel and a film strip in the picture, and beside it How a volcano works, Writing it: 3 scenes so far., and the steps Read, Write, Voice, Draw, Ready; Ask more about it under the player. Middle, a laptop with the usual letters: the picture, with Why the sky is blue and Back, Play, Next, Sound on under it, and Ask more about it beside. Right, a phone: the picture, the name and the words, the four keys two by two, and Ask more about it under them.](log/v376-short-laptop-more.jpg) |

### Version 377

- **Whoever comes back the next day finds their newest reel over the box.** "Your newest reel:"
  and its name, over the home page's box, was there for an hour after the reel was asked for,
  so Dev, back the next morning, met a first screen with nothing of Dev's on it: Dev's reels were
  a scroll down on a computer and under Menu on a phone, and a fresh marker thought Dev, on a
  phone, would wonder whether last night's reel was gone. Now it is there for a day (`NEWEST_MS` in
  `site/js/notes.js`), and with it the tick-box to ask more about it, which still asks that the
  reel was watched in the last ten minutes. On the flow stand, a reel made and its time put back
  14 hours, the home page at 390 by 844 and 1280 by 800: before, no line; now, the line. Marked
  by a fresh marker: Come back from 2 on a phone and 3 on a computer to 4 on both (Dev's own reel
  on the first screen, one press away), wanting a picture of it.

| The home page the next morning, 14 hours after Dev made Why the sky is blue: on a phone before and now, then a computer before and now. |
| --- |
| ![Four pictures of the home page. Before, on a phone and on a computer: Watch it. Don't read it., then the box Make a reel, with nothing of Dev's in sight. Now, on both: Your newest reel: Why the sky is blue, underlined, between the words under the heading and the box.](log/v377-newest-for-a-day.jpg) |

### Version 378

- **On a small phone with the biggest letters, nothing under a reel's picture moves as it
  begins.** While a reel is made, the room under its picture is kept for a long name
  (`LONG_NAME`) and what was asked for, measured beside no time; once the reel came, a name of
  its own that took three lines beside its time had the whole width with the time under it, and
  the long name's room went with it. At 320 by 700 with the biggest letters the room went from
  451 pixels to 411, and everything under the picture, the box among it, went up 40 pixels as the
  reel began (Version 375 left it). Now the names given while the reel is made are measured
  beside the room a time keeps (it is kept beside them though none shows yet) and with the room
  of one under them, so a long name there has the whole width too: the room is 440 from Make it
  to playing. On the flow stand, the room recorded every 50 milliseconds from Make it to playing:
  before, it shrank 40 pixels at 320 by 700 with the biggest letters, 10 with bigger ones, 11 at
  360 by 740 and 40 in the biggest OpenDyslexic spaced widest; now it moves at none of them, nor
  at 320 with the usual letters, 390 by 844, 1280 by 800 and 1366 by 650 with the biggest. The
  room while it is made is no more than it was anywhere, and at most 29 pixels more once it
  plays. Left as it was: at 1366 by 650 in the biggest OpenDyslexic spaced widest, with the words
  beside the picture (Version 376), the room grows 41 pixels as a reel begins, a scene's name
  beside its time being taller there than the long name. `scripts/site-fit.js` all well at 320
  and 390 on a page that waited, all 27 settings.
  Marked by a fresh marker: the moment it is ready from 3 (Polish) and 2 (Open to everyone) to 4
  and 5 ("the panel keeps its size when the reel is ready, so Kai doesn't lose their place").

| At 320 by 700 with the biggest letters, scrolled a little: before, while made and once ready (the box under the player went up 40 pixels); now, while made and once ready (nothing moves). |
| --- |
| ![Four pictures of a reel's player on a small phone. In each, Why the sky is blue in gold. First, before: Writing it: 2 scenes so far, Stop and change my question, and the steps, with the cream box's top near the foot. Second, before, ready: 0:42 under the name, Your reel is ready. Press Play to watch it., Back, Play, Next and Sound on two by two, and the cream box higher, with Ask more in sight. Third and fourth, now: the same, with the foot of the player and the cream box at the same height in both.](log/v378-nothing-moves-320.jpg) |

### Version 379

- **The bar under the picture moves on with every scene given its voice.** While a reel is
  made, the bar under its picture fills as it goes, and never goes back: to about half while it
  is written, then half the rest a scene at a time as its voice is added. But the service says
  how many scenes there are only once the first has its voice, and until then the bar went to
  three quarters; from there the count, half and a share for each scene done, could not move it
  until more than half the scenes had their voice. So the bar leapt from 45 to 75 as the voice
  began and stood still for the next 10 to 20 seconds while the words under it counted "scene 2
  of 6", "scene 3 of 6": all three fresh markers of the round's real reels, made on the website's
  own code (Jade, Sean and Priti), said the wait looked stuck. Now the voice begins at half, where
  the count begins too, and the bar moves on as each scene is done. On the flow stand at four
  times live's pace, at 390 by 844: before, 45, 75, 75, 75; now, 45, 50, 58. Marked by a fresh
  marker on the pictures: Speed and Polish from 2 ("the bar leaps, then freezes for 12 seconds,
  which is just what makes a parent on a phone think it has hung") to 4 ("it keeps moving and
  matches the words"), still wanting a time in seconds.

| As the writing ends, as the voice begins, and at scene 2 of 6, at 390 by 844: before (left three: 45, 75 and 75), and now (right three: 45, 50 and 58). |
| --- |
| ![Six pictures of a reel's player while it is made: Reelie at an easel, the strip of scenes, the yellow bar, How a volcano works and the words. Left three, before: Writing it: 6 scenes so far with the bar under half; Pixel Reel is adding the voice. Not long now. with the bar at three quarters; and the voice at scene 2 of 6 with the bar still at three quarters. Right three, now: the same words with the bar under half, at half, and a little past half.](log/v379-voice-bar.jpg) |

### Version 380

- **A reel's keys keep their words inside them on a small phone with bigger letters.** Where the
  four keys under a reel do not share a row they go two by two, and a key whose words will not fit
  on one line there takes two (Version 139's "wordy"). Whether they fit was measured by the key's
  scrollWidth, which is rounded and leaves out the padding after the words, so at 320 with the
  biggest letters "Sound on" stood on one line 2 pixels from its key's edge and "Sound off", which
  shares its room, a pixel past it, over the frame; a fresh marker marked the player down for it
  ("squeezed against its button's right border"). Now the words themselves are measured, every
  one a key may say, against the room inside its padding. On the flow stand at all 27 settings at
  320, 360 and 390: before, words past a key's padding at six settings (up to 6 pixels); now at
  none, but the biggest OpenDyslexic spaced widest at 320, where "Sound" alone is wider than the
  room, as before; no row of keys is any taller. Marked by a fresh marker: Polish from 2 ("the n
  runs into the right border with no padding") to 4 ("every label fits inside its button").

| A reel's page at 320 by 700 with the biggest letters: before (left), Sound on against its key's right edge; now (right), Sound on on two lines inside it. |
| --- |
| ![Two pictures of a reel's player on a small phone: Why the sky is blue, Sound will start. Use Next and Back any time., and Back, Play, Next and Sound on two by two. Left, Sound on reaches the key's right edge. Right, Sound and on on two lines, inside the key.](log/v380-sound-key.jpg) |

### Version 381

- **A reel's page opened while it is made fits a short laptop's screen too.** Version 376 put a
  reel's words and buttons beside its picture where a computer's screen is too short for them one
  under another, measured with a reel already made. A page opened while its reel is made needs
  more: the wait's words, the making's steps under them, and room for those words kept as the reel
  begins, so nothing moves. With the usual letters at 1366 x 650, the screen of a 1366 x 768
  laptop less the browser's bars, the steps stood 26 pixels under its foot while Priti waited,
  and Back, Pause and Next 2 pixels under it as Priti's reel played, the frame under them cut (flow
  round 1216c, on a real reel). The service now marks such a page from the first
  (`data-opened="making"`), and boot.js gives it 5rem more room before it puts the words beside
  the picture: measured at all 27 settings at 1366 x 650, it needs 0.2 to 4.9rem more. Now at
  1366 x 650 the page that waited is drawn as Maureen's is, and stays so as the reel plays; at
  all 27 settings, its foot is in sight at 1366 x 650 and 1536 x 730, and at 1280 x 720 at all
  but the biggest OpenDyslexic spaced wider and widest, 22 and 28 pixels under, as before, where
  the words already stood beside the picture. A page opened once its reel is made is as before,
  the box beside the reel with the usual letters. Marked by a fresh marker: before, Wait 4, Watch
  3 and Polish 2 ("the bottom edge cuts off the buttons"); now 5, 5 and 4.

| A made reel's page at 1366 x 650 with the usual letters, opened while its reel was made: before (left), the making's steps at the foot of the screen and the frame under them out of sight, then the reel's buttons cut by it; now (right), its words and buttons beside its picture, all in sight, as it is made and as it plays. |
| --- |
| ![Four pictures of a reel's page on a laptop. Top left, before: the picture, then the reel's name, Writing it: 3 scenes so far, Stop and change my question, and the steps Read, Write, Voice, Draw and Ready at the very foot of the screen, with Ask more about it beside. Top right, now: a bigger picture, with the name, Writing it: 2 scenes so far, Stop and change my question and the steps beside it, and Ask more about it under the player. Bottom left, before: That is your reel. Send it, Make another, and Back, Again, Next and Sound on cut by the foot of the screen. Bottom right, now: a sunset in the picture, its words beside it, and Back, Pause, Next and Sound on beside the picture, all in sight.](log/v381-waited-page-short.jpg) |

### Version 382

- **On a phone, Send it is under the reel for whoever made it too.** Where the box goes under the
  player rather than beside it (a phone, or a window narrower than 62rem), whoever was sent a reel
  has had what is under the reel (Send it, Save and the small print) between the player and the
  box since the usability test of 12 Dec 2026, and the box in a frame of its own. Whoever made
  the reel still had the box straight under the player, in its frame, with its Drawing and its two
  remakes, and Send it under all that: 1066 pixels down a 390 x 844 phone, where Dev scrolled two
  screens to find it (flow round 1216c; decided under Pixel Reel's go-ahead). Now the page is laid
  out the same for both: at 390 x 844 Send it stands at 673 to 729, on the first screen, and at
  320 x 700 at 658, its top on the first screen. While Claude writes the reel, the row keeps its
  room, unseen, as it did under the box, so nothing moves when Send it comes. A computer, with
  the box beside the player, is as before. The layout check at all 27 settings at 390 and 320:
  all well.

| A reel's own page on a 390 x 844 phone, at the end of a reel its maker watched: before (left), the box under the reel and Send it out of sight under it; now (right), Send it and Save under the reel, on the first screen, and the box under them. |
| --- |
| ![Two pictures of a reel's page on a phone at a reel's end: That is your reel., Send it and Make another over the picture, then the reel's name and Back, Again, Next and Sound on. Left: under them, Ask more about it and its box. Right: under them, a big gold Send it and Save.](log/v382-send-it-higher.jpg) |

### Version 383

- **On Medium, a reel never shows a drawing before it has been checked.** Where nobody had a
  picture of a thing, the drawer draws it while Peter records, and a second Claude, shown the
  drawing without its name, says what it is; one it does not name is drawn again, told what it
  was taken for. At Medium the reel could be played as soon as each picture had been drawn once,
  before anybody had looked at it: in Jade's real reel a drawing of an ion was taken for "a
  lion", and Jade saw the lion while her reel played (flow round 1216c; decided under Pixel
  Reel's go-ahead, even though the reel starts later). Now Medium waits for each picture's check,
  as long as Peter's first line takes or 20 seconds at most, and shows what it gives: the drawing
  if it was known, or the one drawn again. A picture still being checked when the wait is up
  keeps its plain card until the finished reel. High is as it was. In a real reel on the login
  ("why does my phone battery die so fast when it is cold outside"), the ion was taken for "a coin
  with a plus sign", drawn again and taken for "an atom with charged particles"; left, what
  played before, and right, what plays now. A plain card in its place, tried first, read as a
  broken picture to a fresh reader.

| The second scene of that reel as it played at Medium, the ion leaving the left battery: before (left), the drawing nobody had checked; now (right), the one drawn again once it was not named. |
| --- |
| ![Two pictures of a pixel-art scene: a phone in a gold ring above two batteries, One side and Other side. Left: a gold coin with a black plus over the left battery. Right: a red dot with a white plus inside thin rings and two blue dots, over the left battery.](log/v383-medium-waits-for-check.jpg) |

### Version 384

- **The end of a reel says what it taught, and what it was made from.** At the end of a reel made
  here, its last picture gives way to "That is your reel." (or "The end." for whoever was sent
  it), and the words under it went blank: every fresh reader who reached the end called it plain,
  and one wanted "a one-line answer to keep" (flow round 1216c; decided under Pixel Reel's
  go-ahead). Now the words under it say the one thing it taught, in six short words or so that
  the writer adds beside the reel (`taught`, its own words in the reel's language), and, quieter,
  what it was made from, which the service knows without asking Claude: "From your question.",
  "From which.co.uk.", "From your document.", or to whoever was sent it "From a question.", and
  for a reel that looked something up, the sites its search gave. "Purring doesn't always mean
  happy. From your question." It takes only the room the reel's words already keep, so nothing
  under the picture moves as the reel ends: where both do not fit, what it taught alone, else
  where it is from alone (at 320 with the biggest letters, what it taught; in OpenDyslexic spaced
  widest, where it is from). A screen reader hears it after "The end." An example, or a reel
  made in a chat, ends as before. Marked by a fresh marker, before and now, at a 390 phone and a
  1366 x 650 laptop: Clear 3 to 4, Delight 2 to 4, Polish 2 to 3, and Gwen, Tia and Jo would
  each rather have now.

| The end of a reel its visitor made: before (left two: a 390 x 844 phone, a 1366 x 650 laptop) and now (right two: the same sizes), each a different reel. |
| --- |
| ![Four pictures of a reel's end. Before, on a phone and a laptop: That is your reel., Send it and Make another over the picture, and under it the reel's name over blank words. Now, on a phone: under the name, Purring doesn't always mean happy. From your question. On a laptop: VAT registration starts above 90,000 pounds in twelve months. From your question.](log/v384-what-it-taught.jpg) |

### Version 385

- **While the voice is added, the wait says in how many seconds the reel can play.** After
  Claude has written a reel, its page said "Pixel Reel is adding the voice. Not long now." for 10
  to 20 seconds, with nothing to say how long; a fresh marker wanted a time (flow round 1216c).
  Now it says "Pixel Reel is adding the voice: ready in about 20 seconds.", then 15, 10 and "a
  few seconds". Before the first line has its voice, the service goes by how long the last few
  reels' first lines took (the middle of the last five, `Reels.firstLineIn`), less the wait so
  far; after it, by the recorder's own pace, as it works out when a reel can start playing
  (`secondsToStart` in `service/ahead.mjs`, beside `staysAhead`). Where neither can say (the first
  reel after a restart, or a recorder slower than it was), it says "Not long now." as before. The
  words are no longer than the room already kept under the picture, and give way to the old ones
  where they would take a line more. On the flow stand at a third of live's pace, on the page's
  own clock: 20, 15, 10, a few seconds, then it played. Marked by a fresh marker, before and now:
  Speed 2 to 4, and Tia and Gwen would each rather have now.

| The wait while the voice is added: before (left two: a 390 x 844 phone, a 1366 x 650 laptop) and now (right two: the same sizes), each a different reel. |
| --- |
| ![Four pictures of a reel's page while it is made, Reelie at an easel and the steps Read, Write, Voice, Draw, Ready under it. Before: Pixel Reel is adding the voice. Not long now. Now: Pixel Reel is adding the voice: ready in about 20 seconds, on the phone, and about 25 seconds on the laptop.](log/v385-ready-in-seconds.jpg) |

### Version 386

- **Send it comes once the reel can be played.** Since Version 382 put it under the reel on a
  phone, the big gold Send it showed there while the reel's voice was still being added: the
  one thing on the screen asking for a press, while there was nothing to do but wait. A fresh
  marker, as Tia (a 390 x 844 phone), called it the loudest thing on the screen, inviting her to
  send a reel that was not finished (flow round 1216d). Now it is out of sight while the reel is
  queued, written and recorded, keeping its room so nothing under it moves, and comes the moment
  the reel can be played (`watch.js`, and `sendshown` in `service/site.mjs` for the page as it is
  drawn). Its link still works as soon as the reel is written, for whoever has it. On a laptop
  it was under the foot of the screen through the wait, so nothing there changes. On the flow
  stand, on the page's own clock: Send it out of sight from the first second to 17.2 seconds,
  through "Pixel Reel is adding the voice: ready in a few seconds.", and shown at 19.3 seconds,
  as the reel began. Marked by a fresh marker, before and now: Calm 2 to 4, and Tia would rather
  have now.

| A 390 x 844 phone while a reel's voice is added: before (left), now (middle), and now once it plays (right), Send it where its room was kept. |
| --- |
| ![Three pictures of a reel's page, How to read your gas meter, Reelie at an easel and the steps Read, Write, Voice, Draw and Ready. Left, before: Pixel Reel is adding the voice: ready in about 20 seconds, and a big gold Send it under the reel. Middle, now: ready in a few seconds, and nothing under the reel. Right: the reel playing, Why bother? So your bill is right, not a guess, with Send it and Save under it.](log/v386-send-once-playable.jpg) |

### Version 387

- **The picture bank, for anyone to look through.** A page of every picture a reel
  can use, linked from the foot of every page (16 Dec 2026). `/bank` shows the 2,051 drawn so
  far, group by group under names a visitor reads ("Birds, bugs and sea life", "Food and
  drink"), each on the pale card the bank's pictures are drawn for, three screen pixels to one,
  as on a reel's stage. A box finds a picture by any word that finds it ("helmet" finds the
  police hat), and says so when nobody has drawn one yet; a press shows a picture large with
  what it is and its other words. The page is sent the bank in two goes, every name at once
  and each group's pictures only as the page comes near it, so it stays quick as the bank
  grows. A tile is never narrower than the longest word of any name, measured in the letters
  and spacing chosen (in OpenDyslexic a name stood past its tile at 22 of the 27 settings), and
  three go across a phone of 375 pixels or more. The foot gained Picture bank, and How it works
  and Examples beside it, so its links still make whole rows of three. A way to send in pixel
  art waits for accounts (16 Dec 2026).

| The foot of a page: before (left two: a 390 x 844 phone, a 1280 x 800 computer) and now (right two: the same sizes). |
| --- |
| ![Four pictures of the foot of the press kit. Before: Make a pixel reel, Questions, Add to your phone, Press kit, Privacy, Terms, Credits, Add to Claude, The code. Now: How it works, Examples and Picture bank among them, in four rows of three on the computer.](log/v387-picture-bank-foot.jpg) |

| The picture bank on a 1280 x 800 computer: before (left, the address was Nothing here), and now (the top, and the first group). |
| --- |
| ![Three pictures. Before: a page saying Nothing here. Now: Picture bank, every picture a pixel reel can use, 2,051 drawn so far, a box to find a picture and the groups as buttons; then Animals, 101, nine pictures across: antler, arctic fox, badger, bat, bear.](log/v387-picture-bank-computer.jpg) |

| The picture bank on a 390 x 844 phone: the top, the first group three across, the places, and a picture pressed. |
| --- |
| ![Four pictures of the page on a phone: its top with the groups in one row to move along; animals three across; places, each as wide as the screen (airfield, bathroom, chapel); and the giraffe large in a panel with Close, A giraffe.](log/v387-picture-bank-phone.jpg) |

### Version 388

- **On a laptop the whole player is on the screen at every setting of Easier reading,
  measured.** How big a reel's picture is on its own page came from rooms the stylesheet
  guessed for all that is not the picture (`--room`, and `--over` where its words and buttons
  stand beside it), and the letters' own heights, the space between their lines and a reel's
  names can take more. With the biggest OpenDyslexic spaced widest, Back, Pause and Next were 25
  pixels under the screen's foot at 1024 x 700 and Next and Sound on cut through, and a page
  opened while its reel was made ran 28 pixels under it at 1280 x 720 (flow round 1216c); swept
  at all 27 settings at six laptop sizes, the frame was also 1 to 6 pixels under at 1366 x 650
  with the usual and bigger letters, and 13 and 18 at 1536 x 730 in OpenDyslexic. Now the player
  measures (`fitScreen` in `site/js/player.js`, where its buttons are put two and two and the
  room for its names kept): where its frame is under the foot, as little as will do is taken
  from the picture's height (`--fit`), to the pixel; where one part under another cannot fit
  however small its picture, its words and buttons go beside it (`data-short`); and where nothing
  can fit the frame (opened while made at 1024 x 700 with those letters, the room kept for the
  wait's words), its buttons are kept in sight. A phone, a narrow window and a full screen are
  left as they were. Swept again on the same reel, all 27 settings at 1024 x 700, 1280 x 720,
  1280 x 800, 1366 x 650, 1440 x 810 and 1536 x 730: the whole player in sight at every one, and
  on a page opened while made at 1280 x 720 its foot at 707 of 720 from the first second to
  playing, nothing moving as it began.

| 1024 x 700, the biggest OpenDyslexic spaced widest: before (left), Next and Sound on cut by the screen's foot, and now (right), the whole player in sight. |
| --- |
| ![Two pictures of a reel's page, How to read your gas meter, its words and buttons beside its picture. Left, before: a bigger picture, Sound on over two lines, and Next and Sound on cut by the foot of the screen. Right, now: a smaller picture, the name on one line, Back, Play, Next and Sound on two by two, and the frame's foot in sight.](log/v388-player-fits-measured.jpg) |

### Version 389

- **On the narrowest phones a reel's keys keep their words inside them at every setting.**
  Version 380 put each key's words inside its padding, all but one: in the biggest OpenDyslexic
  spaced widest at 320, where the keys go two by two with their words on two lines, "Sound"
  alone was 90 pixels in a room of 88 (flow round 1216c, Kai). Now such keys have a little less
  room inside them at their sides on the narrowest phones (`.reel-keys.wordy`, 0.125rem in place
  of 0.25rem): swept at all 27 settings at 320, 360 and 390, every key's words are inside its
  padding. By eye it is one to three pixels; measured, it is the last key whose words ran into
  its edge.

| 320 x 700, the biggest OpenDyslexic spaced widest: a reel's keys, before (left) and now (right), "Sound" clear of its key's edge. |
| --- |
| ![Two pictures of a reel's keys on a narrow phone, Back, Play, Next and Sound on two by two, Sound on over two lines. Left, before: Sound reaching its key's right edge. Right, now: Sound with a little room at each side.](log/v389-sound-inside-key.jpg) |

### Version 390

- **Put it on my website.** Aisha made a reel and wanted it on her own website (flow round, 16
  Dec 2026), and it was wanted too. Under a made reel, beside Send it, a paper button, Put it
  on my website, copies at one press a line to paste into any web page, and opens a panel from
  the side, as Send it's does: Code copied, what to do with it ("Paste it into your web page,
  where the reel should go"), the line itself in a box that selects it whole, and Copy it again.
  The line is a frame of the reel's new page, `/r/<id>/embed`: only its player, filling the
  frame on the night, and "Made with Pixel Reel" under it, which opens pixelreel.pro in a tab of
  its own. It needs no script on the other website: its height is worked out from its width, as
  tall as the player at the usual letters, measured from 260 to 720 across, and the player
  measures the frame it is given, making only its picture smaller where the frame is short
  (made narrower, its words and buttons took more lines and it grew taller). It is the one page
  any website may put in a frame; every other page still may not be. A reel still being made
  waits there with Reelie under BEING MADE and plays once it is; one deleted says THIS REEL HAS
  GONE. Tried on a plain page of another address, Aisha's garden blog, at 1280 x 900, 390 x 844,
  320 x 700 and 300 x 700: the reel played in it with Peter's voice, nothing cut off at any size;
  in the narrowest columns the picture is smaller, so its words and buttons fit.

| Put it on my website: the panel on a reel's page at 1280 x 800 (left), the reel playing in a blog at 1280 x 900 (middle), and in the same blog on a 390 x 844 phone (right). |
| --- |
| ![Three pictures. Left: a reel's page, How to read your gas meter, with Send it, Put it on my website and Save under it, and a panel at the side, Code copied, Paste it into your web page, where the reel should go, a box with the code and Copy it again. Middle: Aisha's garden blog, a heading and a line, then the reel playing at scene 2, Find it, with Back, Pause, Next and Sound on, and Made with Pixel Reel under it. Right: the same blog on a phone, the reel smaller with its buttons on one row and Made with Pixel Reel under it.](log/v390-put-it-on-my-website.jpg) |

| Aisha's garden blog on phones: 320 x 700 (left), 390 x 844 (middle) and 300 x 700 (right), the frame as tall as the player in each. |
| --- |
| ![Three pictures of the same blog on phones, each with the reel's frame: How to read your gas meter, Play over its picture, its words, Back, Play, Next and Sound on (two by two on the narrower two), and Made with Pixel Reel at its foot, then the blog's next line.](log/v390-put-it-on-my-website-phones.jpg) |

### Version 391

- **With no credit and nothing related ready, a reel's page leads back to the words kept.** When
  no reel can be made for anyone (the Claude account out of credit), the page of a reel that
  could not be made named the reel kept ready nearest to what was asked, and with none sharing a
  word it named the first thing to try all the same: a parent asking about a school letter was
  offered "Watch this one instead: Why do cats knead blankets?", which a fresh marker called
  tone-deaf (flow round 1216d, Rosa: Next step 1). Decided under Pixel Reel's go-ahead: now a
  reel kept ready is offered only when it shares a key word with what was asked
  (`Saved.nearest`, `service/saved.mjs`), and otherwise the page says the words are kept and its
  gold button says "Back to my words", to the home page's box where they wait (or "Back to the
  start", as the page that was not found says, where none were kept on this device). Marked by a
  fresh marker, as Nadia on a 412 x 915 phone, before and now: Kind 3 to 4, Next step 2 to 3,
  and she would rather have now. Under 5: "just now" does not say when reels will be back, which
  nobody knows while the account is empty.

| A 412 x 915 phone, a school letter asked about while no reel can be made: before (left), now (middle), and where Back to my words goes (right). |
| --- |
| ![Three pictures. Left and middle: a reel's page, Reelie under NO REEL THIS TIME, the question, and Sorry, Pixel Reel cannot make new reels just now. Your words are kept for later. Left, before: a gold Watch this one instead, Why do cats knead blankets? Middle, now: a gold Back to my words. Right: the home page, the question back in the box, the same sorry under it, and the things to try, Ready to watch.](log/v391-back-to-my-words.jpg) |

### Version 392

- **Words that say what a press does, no choice of how much is drawn, and the example over the
  box on a phone.** The calls on the flow round of 16 Dec 2026 (on a phone the example
  goes with the box, the small word changes are made, and there is one standard way of
  drawing):
  - **Turn sound off, Turn sound on.** "Sound on" was read as a state by some and as a button
    by others. The key now says what a press does, after a small speaker, crossed out while the
    sound is off (`SOUND_WORDS` and `SOUND_ICONS` in `service/site.mjs`, and the one-page
    player's in all seven languages, `src/words.js`). Its words are longer, so the keys' padding
    is 0.6rem, not 1rem, and where the four no longer share a row Sound's words go on two lines
    first, Turn over sound off (`stacked`, `pairKeys` in `site/js/player.js` and `src/main.js`),
    as one row a line taller is shorter than two rows: at 360, 375, 390 and 412 the keys stay on
    one row, as before. Where they are paired anyway, as in a chat on a phone, the break is in
    the same place, and all four keys are as tall as Sound.
  - **No Drawing: Low, Medium, High.** It had fresh markers ask what was drawn, and whether
    High cost more, and all five visitors of the usability test of 12 Dec 2026 stopped on it.
    Renaming it Pictures, Quick, Normal and Best, with a line saying what the one chosen did,
    was tried first; then the choice was taken away. With the picture bank, and the blind test
    of how to draw, every reel is drawn one way (`DRAW` in `service/drawer.mjs`, Medium as it
    was), and every picture somebody knows is kept for the next reel, which High's never were.
    The box beside a reel is a line shorter, its remakes straight under it.
  - **Save to Your reels**, not Save, so it says where the reel goes, and the pages that tell
    of it say so too, the narrated How it works on a phone among them (`reels/site-phone`,
    recorded again).
  - **One gold button on Your reels.** Make another reel stays gold, and the bar's Make a pixel
    reel is white there, as it is on the home page.
  - **On a phone, the example over the box.** The small silent example (`peekHtml`) stood beside
    the box only on a computer. On a phone it now stands over it, a short card, its picture on
    the left: on a 390 x 844 phone Make it's foot is at 607, at 602 on a 375 x 667 one, both in
    sight without a scroll. It is left out at 320, with letters big enough that its words would
    not fit, and for a visitor whose newest reel is shown there instead.
- Swept with `scripts/site-fit.js` on the home page, a reel's page and Your reels at 320, 390,
  1280 and 1366 (all 27 settings, all well: Sound's words may now wrap where it stands alone on
  a row too narrow for them, which a reel over Your reels at 390 needed with the biggest
  OpenDyslexic spaced widest), and pressed through with `scripts/site-press.js` at 390 and
  1280.

| On a phone, before (left) and now (right): the example over the box. |
| --- |
| ![Two pictures of the home page on a phone. Left, before: Watch it, Don't read it, the line under it, then the box Make a reel. Right, now: the same, with a short card between the line and the box, a pension letter on the left and Your pension letter, in plain words, An example, and a small Play button on the right; Make it is still in sight.](log/v392-phone-example-over-box.jpg) |

| A reel's page on a laptop, before (left) and now (right): Turn sound off with a speaker, and no Drawing under the box. |
| --- |
| ![Two pictures of a reel's page with its box beside it. Left, before: Sound on, and Drawing, Low, Medium, High under the box. Right, now: a speaker and Turn sound off, and Make a simpler one and Make a shorter one straight under the box.](log/v392-reel-words.jpg) |

| On a phone, before (left) and now (right): the keys still on one row, Turn over sound off, and Save to Your reels. |
| --- |
| ![Two pictures of a reel on a phone. Left, before: Back, Play, Next and Sound on on one row, Send it and Save under them. Right, now: Back, Play, Next and a speaker with Turn over sound off on one row, Send it and Save to Your reels under them.](log/v392-phone-sound-save.jpg) |

| Your reels, before (left) and now (right): one gold button. |
| --- |
| ![Two pictures of Your reels on a laptop. Left, before: the bar's Make a pixel reel and Make another reel are both gold. Right, now: the bar's Make a pixel reel is white, and only Make another reel is gold.](log/v392-your-reels-bar.jpg) |

### Version 393

- **One Send it at a reel's end on a phone.** At a reel's end on a phone, whoever made it saw two
  gold Send its at once: one on the end over the picture, one big under the reel, which a picky
  judge called the one thing at the end (flow round 1216d, Dev). The pick made: on a phone, the
  end has no Send it of its own, and the big one under the reel stays. As the reel ends, the
  page measures where that one is: where its words are whole on the screen, the end leaves Send
  it to it, and says That is your reel over Make another; where it is not (bigger letters, a
  phone whose browser shows less of the page, a full screen, which keeps the end's own until it
  is left), the end keeps its own, so there is always one in sight. On a computer, and a phone on
  its side, nothing changed. And on a short phone held upright (under 720 pixels tall), whoever
  made the reel no longer has "A pixel reel: a short cartoon, read aloud." over it, as with the
  biggest letters: they have seen the site say what a reel is, and at 320 x 700 Send it under the
  reel ended 14 pixels under the screen's foot. Measured on a maker's reel at 320 x 700, 360 x
  640, 375 x 667, 390 x 844 and 412 x 915 at four letter settings: one Send it in sight at each.
  Marked by a fresh marker, as Dev, before and now: Polish 2 to 4, Clear 4 to 3, and Dev would
  rather have now. Under 5: Back, Next and Sound still stand under the end; and waited on from
  the first, the room kept under the picture for a long name while Claude writes leaves Send it
  under the reel cut by the foot of a 375 x 667 screen (its words whole), and half under a 360
  x 640 one, where the end keeps its own.

| The end of a reel its maker made, on a 390 x 844 phone before and now (left two, the top 700 pixels), and a 320 x 700 one before and now (right two). |
| --- |
| ![Four pictures of a reel's page at its end, Why the sky is blue. Before, on each phone: That is your reel, a gold Send it and Make another on the end, and a big gold Send it under the reel too. Now: That is your reel and Make another on the end, and only the big gold Send it under the reel. At 320 x 700, now, the line A pixel reel, a short cartoon, read aloud is gone from over the player, and the big Send it is whole on the screen.](log/v393-one-send-it-phones.jpg) |

| Unchanged: a 1366 x 650 laptop (left), where Send it under the reel is under the screen's foot, and a phone filling the screen with the reel (right). |
| --- |
| ![Two pictures. Left: a laptop, the reel's end with That is your reel, a gold Send it and Make another over the picture, its words and buttons beside it. Right: a phone with the reel filling the screen, That is your reel, a gold Send it and Make another.](log/v393-one-send-it-kept.jpg) |

### Version 394

- **"Your answer:" at the end of a question's reel.** A made reel's end says, under its last
  picture, what it taught, then, quieter, what it was made from: "Air bounces blue light the
  most. From your question." A fresh marker took "From your question." for a label left over
  (flow round 1216d). The pick made: a question's reel now says what it taught as its answer,
  "Your answer:" in front of it, quieter, and no "From your question." after it; whoever was
  sent the reel, who did not ask it, sees "The answer:" (`endOf` in `site/js/reels.js`,
  `fitEnd` in `site/js/player.js`). A reel made from a document, a picture, some writing or a
  web page still says where it is from, and one that looked something up still names the sites
  its search gave, after the answer. Where the room the reel's words keep is too small for the
  label, what it taught stands alone, as before. A question's reel made before its writer said
  what it taught still says "From your question.", as it has nothing to label. The flow stand's
  stand-in writer now says what each example teaches, as the real one does. Marked by two fresh
  markers, before and now, at 390 x 844: as Nadia, Clear 3 to 5, Keep 4 and 4, Polish 3 to 4,
  and she would rather have now ("when I skim I know at once that the next words are the
  answer"); as Kayla, both 4, 4 and 3, and she would rather have before, the answer with no
  label in front. Both called "From your question." a leftover. Under 5: six short words are a
  fact more than a why, which Nadia would have fuller.

| The end of a question's reel at 390 x 844, the top 640 pixels: for whoever asked it, before and now (left two), and for whoever was sent it, before and now (right two). |
| --- |
| ![Four pictures of a reel's end, Why the sky is blue. Before, for whoever asked it: Air bounces blue light the most. From your question. Now: Your answer: Air bounces blue light the most, Your answer quieter. Before, for whoever was sent it: the same, From a question. Now: The answer: Air bounces blue light the most.](log/v394-your-answer.jpg) |

| Now, at 320 x 700 (left), on three lines in the room the words keep, and on a 1366 x 650 laptop (right). |
| --- |
| ![Two pictures. Left: a phone, That is your reel and Make another over the picture, and under the reel's name Your answer: Air bounces blue light the most, on three lines. Right: a laptop, the same words beside the picture.](log/v394-your-answer-more.jpg) |

### Version 395

- **The time a reel's wait says never goes back up.** While Peter records, the wait says when
  the reel can be played, from the service's guess each time the page asks: on the live site
  it said "ready in about 10 seconds" for a laptop's reel and then 10 again by a later, longer
  guess (flow round 1216e, Owen: 7 seconds, then 9), and on a phone "a few seconds", then "Not
  long now." where the service had no guess, then "a few seconds" again, over 14 seconds
  (Kayla). Now the page counts the time it said down by its own clock, takes the service's
  guess only where it is sooner, and once it has run out says "Not long now." with the scene
  being voiced, until the reel can be played (`steadyReady` in `site/js/reels.js`). Fed the
  same run of guesses (7, 9, 9, none, 5, 12, none, 3, two seconds apart) on the flow stand,
  the wait said before: about 10, 10, 10, Not long now, a few, about 15, Not long now, a few;
  and now: about 10, a few, a few, a few, then Not long now to the end. Not marked by a fresh
  marker.

| The wait at the same moment, after the service's guess went from 5 seconds to 12, on a 390 x 844 phone: before (left) and now (right). |
| --- |
| ![Two pictures of a reel's wait on a phone, Reelie at the easel, under the picture Why the sky is blue and Read, Write, Voice, Draw, Ready. Before: Pixel Reel is adding the voice: ready in about 15 seconds. Now: Pixel Reel is adding the voice: scene 5 of 6. Not long now.](log/v395-steady-countdown-phones.jpg) |

| The same moment on a 1366 x 650 laptop: before (left) and now (right). |
| --- |
| ![Two pictures of the same wait on a laptop, the words beside the picture. Before: Pixel Reel is adding the voice: ready in about 15 seconds. Now: Pixel Reel is adding the voice: scene 5 of 6.](log/v395-steady-countdown-laptops.jpg) |

### Version 396

- **Pasted writing's reel says where it is from, not "Your answer:".** Rachel runs a small
  cleaning business. She pasted her web page's words into the home page's box, with "Explain my
  cleaning business for my website:" on top, and her reel on the live site ended "Your answer:
  Book online, pay after the clean." She had asked nothing: anything put in the box that was not
  a link or a file was taken for a question (flow round 1216f). The service already tells a
  few words from writing for the links in them (`fewWords`: past 600 letters, or on more than one
  line, which only a paste puts there, as Enter makes the reel); now it tells them apart for the
  end too (`fromOf` in `service/writer.mjs`). A pasted letter, a page's words or a transcript ends
  with what it taught and "From your writing." ("From some writing." to whoever was sent it),
  as writing given as a file always has; a question typed, however long its sentences, still
  ends "Your answer:". Marked by a fresh marker as Rachel, not told which was new: before, Clear
  2 and Polish 2 ("Your answer suggests a question she never asked and makes the reel look
  broken"); now, Clear 4 and Polish 4, and she would rather have now. Under 5: "From your
  writing." is plainer than a label saying what the line is.

| The end of a reel made from a pasted web page's words, at 390 x 844: before (left) and now (right). The flow stand's stand-in writes an example reel, so its name is about tea. |
| --- |
| ![Two phone pictures of a reel's end: That is your reel and Make another over the picture, then How to make a proper cup of tea in gold. Left, before: Your answer: Water on the bag, milk last. Right, now: Water on the bag, milk last. From your writing., the last three words quieter.](log/v396-pasted-writing-phones.jpg) |

| The same on a 1366 x 650 laptop, the words beside the picture: before (left) and now (right). |
| --- |
| ![Two pictures of the words beside a reel's end on a laptop. Left, before: How to make a proper cup of tea, then Your answer: Water on the bag, milk last. Right, now: the same name, then Water on the bag, milk last. From your writing.](log/v396-pasted-writing-laptops.jpg) |

### Version 397

- **With no credit, the box shows the reels that are ready under the sorry, from its top.**
  Back on the home page from a reel that could not be made because the Claude account was out
  of credit (Back to my words, `/#paused`), Mia's phone stopped part way down the page: the line
  over the box was cut in half under the bar, "Free, No sign-up, Delete any time" sat right
  under "Sorry, Pixel Reel cannot make new reels just now.", and the reels that are ready (the
  one thing that still works) were pushed under the foot of the screen. Rachel, on a 1366 x 650
  laptop, met the same in place on her second try, with the big words cut in half under the bar
  (flow round 1216f). Decided under Pixel Reel's go-ahead: now, while the box can make nothing at
  all (no credit, or the day's or the hour's reels all made, not a link that did not work), its
  promises give way, as they do to Ask more about (Version 374), and where the reels that are
  ready are not all in sight the page goes up until the box's top is just under the bar
  (`scroll-margin-top`, as a part of the page a link leads to has), not only as far as they
  need, which stopped it anywhere. On the 390 x 844 phone and the laptop the words kept, the
  sorry and Ready to watch are now on one screen with nothing cut, and at the biggest letters
  too. Marked by a fresh marker with the same brief as before: Polish 3 to 4 for Rachel (the
  cut headline gone), 3 for Mia (now for the reel's own page); Next step still 2 for both. What
  would raise it (a reel that is ready played from the reel's page, unrelated or not, or word
  when reels are back) is a product call. `scripts/site-fit.js` all well at 320, 390, 1280 and
  1366 by 650 at `/#paused`, all 27 settings; `scripts/site-press.js` all well.

| Back on the home page from a reel that could not be made with no credit, on a 390 x 844 phone: before (left) and now (right). |
| --- |
| ![Two phone pictures of Pixel Reel's home page under its bar. Left, before: the line Pixel Reel turns anything wordy into a short cartoon cut in half under the bar, the pension letter example, then the box headed Make a reel with why does my phone get so hot when it charges, Sorry, Pixel Reel cannot make new reels just now. Your words are kept for later., then Free, No sign-up and Delete any time, then Ready to watch and Why do cats knead blankets?, with How does a plane stay up? at the foot of the screen. Right, now: the box's top just under the bar, the same words and sorry, then straight under it Ready to watch with both buttons, and Reelie saying Hello! below the box.](log/v397-no-credit-box-phones.jpg) |

| The same in place on a 1366 x 650 laptop, a second try: before (left) and now (right). |
| --- |
| ![Two laptop pictures of the box. Left, before: the big words Don't read it. cut in half under the bar, then the box with What does a VAT return actually mean for a one-person cake business, the sorry, Free, No sign-up, Delete any time, and Ready to watch with its four buttons at the foot. Right, now: the box's top just under the bar, the sorry, and straight under it Ready to watch with its four buttons, all in sight with sky under them.](log/v397-no-credit-box-laptops.jpg) |

### Version 398

- **Put it on my website is in Send it's panel too.** Rachel runs a small cleaning business and
  made a reel to put on her own website (flow round 1216f, a live reel on a 1366 x 650 laptop).
  At its end she pressed Send it, the one gold button there, and its panel offered WhatsApp,
  Email, Download video and Print the pictures, but nothing for a website. Put it on my website
  (Version 390) was under the reel, a scroll down under the box beside it, and her marker gave
  Share a 2: "her goal is to put the reel on her website. That isn't offered in the end screen
  or in the Send it panel." Decided under Pixel Reel's go-ahead: now it is the panel's last way
  on, with a small computer, shown wherever the button under the reel is. A press closes the
  panel and opens that button's own, Code copied, the code copied at the same press. Marked by a
  fresh marker as Rachel, the panel before and now, not told which was new: Clear 3 to 4, No
  friction 3 to 4, No dead ends 3 to 5, and she would rather have now. Under 5: the panel is
  headed Link copied, which reads as though the link is the way onto a website, and the way that
  is comes last. `scripts/site-fit.js` all well on a reel's page at 320, 390, 1280 and 1366 by
  650, all 27 settings; `scripts/site-press.js` all well; at the biggest, roomiest
  OpenDyslexic letters on a 320 phone its row stacks as the others do.

| Send it's panel on a 390 x 844 phone that cannot share (where a phone gets the panel): before (left), now (middle), and after a press of Put it on my website (right). |
| --- |
| ![Three phone pictures of a cream panel. Left, before: Link copied and Close, the reel's link, then four rows each with a small picture: WhatsApp, Email, Download video, Print the pictures. Middle, now: the same, and a fifth row with a small blue computer screen, Put it on my website. Right: the panel that opens from it, Code copied, Paste it into your web page, where the reel should go., a box of code and a gold Copy it again.](log/v398-send-website-phones.jpg) |

| The same panel at the side of a 1366 x 650 laptop: before, now, and after the press. |
| --- |
| ![Three pictures of the panel at the right of a dimmed reel's page on a laptop: before, four ways on; now, five, the last Put it on my website with a small computer; and Code copied with the code and Copy it again.](log/v398-send-website-laptops.jpg) |

### Version 399

- **Your newest reel stays over the box for a week.** Dev made Why the sky is blue on a phone
  and came back 26 hours later to find it, show a friend and make another (flow round 1216f, on
  the flow stand with the reel's times put back). The line over the home page's box was there
  for a day (Version 377), so Dev met a first screen with nothing of Dev's on it, the pension
  letter example where the reel was expected, and Dev's reels a scroll and a half down: "Did it
  forget me? Where's the one I made yesterday? Is it under Menu?" Decided under Pixel Reel's
  go-ahead: now it is there for a week (`NEWEST_MS` in `site/js/notes.js`), so the next day, or
  a few days on, finds it; the tick-box to ask more about it still asks that the reel was
  watched in the last ten minutes. Marked by a fresh marker as Dev, the phone's first screen
  before and now, not told which was new: Clear 1 to 4, No friction 2 to 4, No dead ends 2 to
  4, and Dev would rather have now. Under 5: the line is plain underlined words, not a picture
  or a button, and nothing on that screen leads to the rest of Dev's reels.

| The home page 26 hours after Dev made Why the sky is blue, on a 390 x 844 phone: before (left) and now (right). |
| --- |
| ![Two phone pictures of Pixel Reel's home page. Left, before: Watch it. Don't read it., the line under it, the pension letter example, then the box headed Make a reel. Right, now: the same, with Your newest reel: Why the sky is blue and an arrow, underlined, in the example's place over the box.](log/v399-newest-a-week-phones.jpg) |

| The same on a 1280 x 800 laptop: before (left) and now (right). |
| --- |
| ![Two laptop pictures of the home page. Left, before: the big words, the box and the pension letter example beside it, nothing of Dev's. Right, now: the same, with Your newest reel: Why the sky is blue between the line under the big words and the box.](log/v399-newest-a-week-laptops.jpg) |

### Version 400

- **Make it waits for words, and the line is lit.** Every visitor and marker of flow round
  1216f asked whether Make it was broken before anything was typed: off, it was drawn in the
  box's tint with a grey edge, the only grey outline on the page and the same beige as the
  things to try ("Make it's grey, is it broken?"). Gold still means it can make a reel now
  (the call on that round's question 2), so with nothing in the box Make it is now a
  cream key framed in ink, and on the home page the line itself is lit, framed in gold, until
  it is pressed into; with the first letter the gold is Make it's (`is-empty` in
  `site/js/notes.js`). The line keeps the room its gold needs whether lit or not, so nothing
  moves when it goes, and the gold's outer edge is the column's. A link that cannot be read and
  a day with no new reels still draw Make it off, as before, and beside a reel the line is not
  lit: there the reel and Send it come first. Two versions were put to fresh markers who were
  not told which was new (flow round 1216g): an outlined gold Make it, and the lit line; both
  chose the lit line, Zoe (390 x 844) and Gareth (1280 x 800), Clear 5 and No friction 5 for
  each, and both named today's grey as the one closest to broken. Over five runs in all, twelve
  fresh markers, seven chose a new version over today's box; the last run, as shipped:
  Zoe Clear 4 to 5 and Polish 3 to 4, Hannah (412 x 915) Clear 4 to 5 and No friction 4 to 5,
  Gareth Clear 5 to 4, Polish 4 to 3, preferring today's. A blue frame inside the gold while it
  was written in read as two frames to all three, and a gold that stayed solid lost the line's
  black edge. Under 5: the gold going at the press into the line reads to some as the light
  going out, and a cream key looks to some as if it could make a reel of nothing (pressed, it
  puts the cursor in the line).

| The home page's first screen on a 390 x 844 phone, nothing typed: before (left) and now (right). |
| --- |
| ![Two phone pictures of Pixel Reel's home page. Left, before: under Make a reel, the white line A link, a question, anything in a thin dark frame, with a beige Make it with a grey edge. Right, now: the same line framed in thick gold outside its dark frame, and Make it a cream key with a dark frame.](log/v400-make-it-waits-phones.jpg) |

| The same on a 1280 x 800 laptop: before (left) and now (right). |
| --- |
| ![Two laptop pictures of the home page. Left, before: the box under Make a reel with a beige, grey-edged Make it. Right, now: the box's line framed in gold, and Make it a cream key framed in ink.](log/v400-make-it-waits-laptops.jpg) |

### Version 401

- **One gold at a reel's end.** At the end of a reel on its own page, the player's Play key
  says Again, and it was gold, beside the gold of what the page offers next (Send it, Make
  your own, the next one). Mia asked "which one?" and read Again as "make again" (flow round
  1216f), and Zoe (390 x 844) and Gareth (1366 x 650) met the two golds at the end of their
  live reels (flow round 1216g). Now, while the page's own offer is over the last picture,
  Again is plain, as the other keys are, as it already was while the big Play was over the
  picture (round 50): `end-shown` in `site/js/player.js`. Marked by fresh markers, the end
  before and now, not told which was new: as Zoe, Clear 3 to 4 and Polish 3 to 4 ("Send it is
  the only yellow button, so getting to her friends is one obvious tap"); as Gareth, Clear 3
  to 4; both would rather have now. Under 5: Send it does not say where it sends, and Make
  another, cream on the dark picture, is the first thing the eye meets on a phone.

| The end of a reel made on a 390 x 844 phone: before (left) and now (right). |
| --- |
| ![Two phone pictures of a reel's end. Left, before: That is your reel. and Make another over the picture, and under it the keys Back, a gold Again, Next and Turn sound off, then a gold Send it under the player. Right, now: the same, with Again dark blue like Back, so Send it is the only gold.](log/v401-one-gold-at-the-end-phones.jpg) |

| The same on a 1366 x 650 laptop: before (left) and now (right). |
| --- |
| ![Two laptop pictures of a reel's end. Left, before: a gold Send it and a cream Make another over the picture, and beside it the keys Back, a gold Again, Next and Turn sound off. Right, now: the same, with Again dark blue, so Send it is the only gold.](log/v401-one-gold-at-the-end-laptops.jpg) |

### Version 402

- **The microphone answers the press at once, in Brave and Firefox too.** In Brave the
  record button felt slow to answer, which could confuse people. There the page records
  what is said and the service writes it down (`site/js/hearing.js`, `POST /hear`). Timed
  with a fake microphone in Brave's way of working, on the live site: pressed, the key was
  drawn off (faded, as if switched off) until the microphone opened; the first words came
  2.6 seconds after the press, and 5.2 the first time in a while, as the service loaded its
  model only then; then they came in jumps 2.4 seconds apart; and pressed to stop, the key
  and Make it were faded for up to 2.6 seconds while everything said was sent again.
- **Now:** the key is white on red as it is pressed, and an empty line says Listening…
  where the words will be written. The service loads its model as the page opens, where it
  will hear (`POST /hear` with nothing in it), so the first time is as quick as any other.
  Each next piece goes as soon as the last is back, nothing is sent while the speaker
  pauses, and pressed to stop it stops at once: the words so far are kept as they are when
  nothing was said after them, and otherwise the last few are written in a moment later,
  with the key drawn as it is and Make it still ready. Where the browser hears for itself
  (Chrome, Edge, Safari) it looks the same, the words coming as they are said.

| On a 390 x 844 phone, in Brave's way of working: just pressed, 1.5 seconds on, 3 seconds on, and just stopped. Before (top) and now (bottom). |
| --- |
| ![Two rows of four pictures of the box on a phone. Top, before: the microphone grey and faded as it is pressed; then red, the line still saying A link, a question, anything; then the first words, Why is this; then, stopped, the microphone faded pink and Make it pale. Bottom, now: the microphone red at once and the line saying Listening…; still Listening…; then Why is that?; then, stopped, the words in full, the microphone dark as usual and Make it gold.](log/v402-microphone-phones.jpg) |

| The same on a 1280 x 800 laptop: just pressed, 1.5 seconds on, and just stopped. Before (top) and now (bottom). |
| --- |
| ![Two rows of three pictures of the box on a laptop. Top, before: red with the line saying A link, a question, anything, twice; then, stopped, the microphone faded pink and Make it pale. Bottom, now: red with the line saying Listening…, twice; then, stopped, the words in full, the microphone dark and Make it gold.](log/v402-microphone-laptops.jpg) |

### Version 403

- **Your country, where Easier reading was.** Pixel Reel's visitors will come from everywhere,
  and every reel was written for the UK: asked from the US where to find a lost birth
  certificate, it sent an American to GOV.UK and ScotlandsPeople. Now the key at the right of
  the bar shows the country reels are made for, a globe and its short name (UK, US,
  Scotland), and opens Your country: a list of every country to find by a few letters, with
  England, Scotland, Wales and Northern Ireland under the United Kingdom, and Anywhere at its
  top (16 Dec 2026). Until one is chosen the device guesses from its time zone, then
  its language (`site/js/place.js`), and nothing is asked of anyone. The choice is kept on
  the device and goes with each reel made (docs/service.md, "Told what day it is, and where
  the visitor is"). In the menu its row says Your country with the name under it, smaller:
  "Netherlands" beside it in OpenDyslexic at the biggest letters held the menu wider than a
  320 phone. Where the bar has no room (tight step 9) the key goes and the menu's row stays.
- **Easier reading at the foot.** It gave its place in the bar to the country, and is now a
  key of its own at the foot of every page, under Watch it. Don't read it., as well as in the
  menu. On a laptop the bar has room again for Make a pixel reel now.

`scripts/site-fit.js` (27 settings) and `scripts/site-press.js` (which now chooses Wales in
Your country and puts back what was there) say all well on the home page and How it works at
320, 360, 390 and 1280 wide, with the United Kingdom, Netherlands and Northern Ireland
chosen. Not on a real phone.

| The foot of How it works on a 390 x 844 phone, under the bar: before (left) and now (right). |
| --- |
| ![Two phone pictures of the top of How it works. Left, before: Reelie, Menu, a gold Make a reel and Aa Easier reading in the bar, then the foot's night with Pixel Reel, Watch it. Don't read it. and its links. Right, now: the same bar with a globe and UK where Easier reading was, and at the foot an Easier reading key framed in cream, with a gold Aa, under Watch it. Don't read it.](log/v403-easier-reading-at-the-foot-phones.jpg) |

| The bar on a 1280 x 800 laptop: before (top) and now (bottom). |
| --- |
| ![Two laptop bars, one above the other. Top, before: Pixel Reel, How it works, Examples, Questions, Your reels, a gold Make a pixel reel and Aa Easier reading. Bottom, now: the same links, a gold Make a pixel reel now, and a small key with a globe and UK.](log/v403-the-country-in-the-bar-laptops.jpg) |

| The top of How it works on a 390 x 844 phone: before (left) and now (right). |
| --- |
| ![Two phone pictures of How it works' top. Left, before: Menu, a gold Make a reel and Aa Easier reading over Three steps. One of them is pressing play. Right, now: Menu, Make a reel and a globe with UK.](log/v403-the-country-in-the-bar-phones.jpg) |

| The foot on a 1280 x 800 laptop: before (left) and now (right). |
| --- |
| ![Two pictures of the foot's night. Left, before: Pixel Reel and Watch it. Don't read it. beside its links. Right, now: the same, with an Easier reading key framed in cream, its Aa gold, under Watch it. Don't read it.](log/v403-easier-reading-at-the-foot-laptops.jpg) |

| Your country on a phone, with "scot" typed (left), and on a laptop with Scotland chosen (right). |
| --- |
| ![Two pictures of the Your country panel. Left, a phone: Your country and Done, Reels answer for where you are. It is kept on this device, and goes only with a reel you make., Find it with scot typed, and one row, Scotland. Right, a laptop: the same head over a list scrolled to United Kingdom, with England, Scotland in gold, Wales and Northern Ireland set in under it, then United States.](log/v403-your-country.jpg) |

### Version 404

- **Your country says one thing.** Its lead is "Reels answer for where you are." alone: "It
  is kept on this device, and goes only with a reel you make." went (16 Dec 2026), and
  was no longer the whole truth, as the country a reel answered for is now kept with it
  (docs/service.md, "What it keeps, and for how long"; the privacy page says so).

| Your country on a 390 x 844 phone, now. |
| --- |
| ![A phone picture of the Your country panel: Your country and Done, then Reels answer for where you are., Find it with an empty box, and the list from Anywhere, Afghanistan, Aland Islands down to Antigua and Barbuda.](log/v404-your-country.jpg) |

### Version 405

The Your country key did nothing for a visitor who had been to the site before (seen in
Brave, the evening Version 403 went live): only the globe, no name, and a press opened
nothing, until a forced reload. The service had told browsers to keep its scripts and styles
for an hour and its pages for five minutes. From five minutes to an hour after a deploy, a
returning visitor got the new page, which has the key, with the old `main.js`, which never
started it. Shown here by visiting the site as it was the day before, putting Version 403 in
its place on the same address, and visiting again after five minutes.

- **Every page, script and styles is checked each time.** The service now says `no-cache`
  for them (with their tag, so an unchanged one costs only "you have it", all at once, as
  every page names its scripts ahead), and the service worker asks for scripts and styles
  past the browser's own copy, which also mends a copy an older service said to keep for an
  hour. Pictures still keep a day, and fonts and recordings for good.

The same visit with the fix in both versions, at once with no wait: UK beside the globe, and
the panel opens, on a 1280 x 800 laptop and a 390 x 780 phone. Not on a real phone.

| On a 1280 x 800 laptop, after a deploy: before the fix (top) and with it, pressed (bottom). |
| --- |
| ![Two laptop pictures of the home page. Top, before: the bar ends in a small key with only a globe on it, and nothing opens. Bottom, now: the key says UK, and the Your country panel is open at United Kingdom, with England, Scotland and Wales under it.](log/v405-country-after-a-deploy-laptops.jpg) |

| On a 390 x 780 phone, with the fix: Your country open after a press. |
| --- |
| ![A phone picture of the Your country panel: Your country and Done, Find it, and the list at United Kingdom, chosen, with England, Scotland, Wales and Northern Ireland under it.](log/v405-country-after-a-deploy-phone.jpg) |

### Version 406

A reel answered for the UK after Spain had been chosen in Your country (16 Dec 2026). It was
asked from a page whose scripts were from before Your country (the cached copy Version 405
mends, or a tab left open across the deploy), which said nothing of where the visitor was, and
the service guessed the UK from the browser's languages.

- **A page that says nothing of where is asked to reload.** The website's page always sends
  the country chosen, so the service now answers one that sends none with "Pixel Reel has
  changed since this page was opened. Reload the page, then ask again.", which the box shows
  as it shows any answer that is not a reel, keeping the question in it. Nothing is made, and
  nothing is guessed. Only the browser button is still guessed for, as it sends no place.

| On a 1280 x 800 laptop: Spain chosen, and the box sending what the old scripts sent. Before, a reel was made for wherever the browser seemed to be; now the box says to reload. |
| --- |
| ![The home page with Spain beside the globe in the bar, the birth certificate question in the box, and under it in bold: Pixel Reel has changed since this page was opened. Reload the page, then ask again.](log/v406-reload-old-page.jpg) |

### Version 407

- **The privacy page says what, not how.** It was about 1,800 words and explained how reels are
  made. It is now under 600: what is kept and for how long, who can see a reel, how to delete
  one, what stays on the device, and the companies that handle a visitor's words, each linked to
  its own policy. Speechify and OpenRouter are named only where the service uses them.
- **Its reel is written again from the new words**, and read by Peter as before.
- **No page says the voice is made without a voice company**, as with Speechify's voices it is
  not: How it works, its reel (`site-how-more`) and the press kit point to the privacy page.

### Version 408

- **An AI writes the scenes, whichever it is.** How it works, its reel (`site-how-here`, one line
  read again by Peter) and the examples' own pages said Claude writes a reel made here, which is
  not always so, and How it works could name the other writer's model. They now say "an AI".
  Where it is the visitor's own Claude that writes (Add to Claude), the pages still say so.

### Version 409

The arrow round beside Try one made a black bar flash under the questions, four times a press
(17 Dec 2026). The list could scroll, and as the arrow went round, the corners of its square
stood up to 3 pixels past the list's edge, so a sideways scrollbar, ink on the morning, came
and went at each quarter turn, 15 pixels tall, moving the page under it each time.

- **The list no longer scrolls.** The page does. The arrow goes round in its own middle, and
  the square a mouse lights behind it stays still.
- **New questions come up lit, and settle.** Each is gold for a moment (a lighter blue on Dark
  paper), up by 4 pixels, one after another, in under a second. Its words are there from the
  first, so no box is ever empty. With less motion asked for, or Still in Easier reading, they
  simply change.
- **Nothing moves under them.** Those waiting keep their places out of sight, so each place is
  as tall as the longest question it will hold. Why do onions make you cry? was a quarter of a
  pixel too wide for its line on a computer, and now fits. On a 390 phone, the list is 16
  pixels taller than before.

| At 1280 x 800, one press from top to bottom: before (left), after (right). |
| --- |
| ![Two columns of Try one. Left, a thick black bar shows under the four questions, goes, and comes back while the arrow turns. Right, the four new questions are gold with their words in them, then fade to the box's own tint, with no bar.](log/v409-try-one-arrow-laptop.jpg) |

| On a 390 x 780 phone, the same. |
| --- |
| ![Two columns of Try one with two questions. Left, a black bar comes and goes under them and the box changes height. Right, both questions light gold and settle, and the box keeps its height.](log/v409-try-one-arrow-phone.jpg) |

### Version 410

- **128 things to try, not eight.** Asked for on 17 Dec 2026: over a hundred, so the arrow
  round keeps giving ideas, and less like a textbook. They are the things people really wonder
  about ("Why do songs get stuck in your head?", "Why is the other queue always faster?"),
  mixed so that every eight have one each of animals, the body, tech, an everyday mystery,
  food, space, the home, and money or how to do something. The eight before are still among them.
- **The arrow goes on from where it was left.** Those it has put away are kept on the device
  (`pixelreel-passed`), and `boot.js` puts them after the rest at the next visit, oldest first,
  with those a reel was made of after them. 31 presses on a computer, or 63 on a phone, show
  every one before any comes back.
- **Two lines at most.** Each place is as tall as the longest question it may hold, so a
  question that took three lines on a 360 phone was worded shorter.
- **Tried as reels first.** Eight were made with the live writer. Two kinds were weak and are
  left out: one that hangs on where things stand (noughts and crosses was told with a pile of
  books for its board), and one whose main thing has no picture (manhole covers were plain cards).

Looked at on the flow stand at 1280 by 800 and 390 by 844: `scripts/site-fit.js` (all 27
settings) all well.

| On a computer, the first four and the four after one press; on a 390 phone, the first two and the next two. |
| --- |
| ![Four pictures of the box with Try one under it. First: Why do cats knead blankets? Why do songs get stuck in your head? How does noise-cancelling work? Why do traffic jams come from nowhere? Second: Why does mint taste cold? Why does the Moon follow your car? Why do cables tangle themselves? Why is the other queue always faster? Then two phones, with the first of them one above the other.](log/v410-try-a-hundred.jpg) |

### Version 411

- **Who reads is chosen where the reel is made.** The cards on How it works were far down a page
  few open. Now the home page's box says who reads, beside Make a reel: a speaker and a name.
  One press opens everyone who can, each with a Hear beside it, and the one chosen is gold.
- **In room that was empty.** Tried first among the keys under the line, beside the microphone,
  where on a 360 phone it sent Make it down to a row of its own. Beside the title it moves nothing.
- **One choice, wherever it is made.** How it works, the box, another tab and Back all say the same.
- **Hugh comes second**, after Imogen: of Speechify's men he is the nearest to Peter
  ([service.md](../service.md#speechifys-voices)).
- **The things to try play in the voice chosen.** The first press in a voice waits a few seconds
  for the reading; everyone after has it at once.

Looked at on the flow stand: `scripts/site-fit.js` at 320, 360 and 1280 wide, all 27 settings all
well, and `scripts/site-press.js` all well. At 360 and under with the biggest letters, each Hear
goes under its name.

| On a computer, with Hugh chosen. |
| --- |
| ![The home page's box. Beside Make a reel, at the right, a small key with a speaker and the name Hugh. Under it the line, the paperclip, the microphone and Make it, as before.](log/v411-voice-laptop.jpg) |

| On a 360 phone: the box on Dark paper, and the panel. |
| --- |
| ![Two phone pictures. Left, the box with the key saying Hugh beside Make a reel. Right, the panel called Voice, with Done at the top and eight names, each with whether it is a man's or a woman's voice and a Hear button; Catriona is gold with a tick.](log/v411-voice-phone.jpg) |

### Version 412

- **Twenty voices in six accents, not eight British ones.** In the panel each accent's voices stand
  together under its name: British, American, Scottish, Australian, Indian and Nigerian.
- **The first screen shows there are others.** With Imogen first, a phone's first screen would be
  all British, so a button for each accent stands over them all, and goes to that accent's voices.
- **Told apart by a word.** Each says woman or man and one thing more where its maker says it: calm,
  playful, husky, older. On How it works a card says the accent, in the one word its width has.

Looked at on the flow stand at 320, 360, 390 and 1280 wide, with OpenDyslexic too.

| On a phone: the panel as it opens, and after pressing American, with Wyatt chosen. |
| --- |
| ![Two phone pictures of the panel called Voice. Left, six buttons, British, American, Scottish, Australian, Indian and Nigerian, over the British voices, Imogen gold with a tick. Right, the American voices, Wyatt gold with a tick, and the Scottish ones under them, each with a Hear button.](log/v412-voices-phone.jpg) |

### Version 413

- **Fifty-four voices in twenty-three accents.** English read by voices born to French, German,
  Spanish, Mexican Spanish, Italian, Brazilian and European Portuguese, Dutch, Polish, Swedish,
  Russian, Arabic, Turkish, Japanese, Korean, Vietnamese and Filipino, a woman and a man for each.
- **One accent's voices at a time.** With so many, the panel and How it works show a button for
  each accent and only the pressed one's voices under them. It opens on the accent of whoever
  reads, and that accent's button keeps its tick whichever is in sight.
- **Each button as wide as its word.** In a grid of equal columns the twenty-three took a 390
  phone's whole first screen; side by side as wide as their words, they take eight rows, and the
  first voices show under them. At 320 they go two to a row, and pressing one goes to its voices.
- **A voice from nearer home.** Somebody who has chosen nobody starts with Harper in the United
  States and Canada, Catriona in Scotland, Mihika in India, Linda in Australia and New Zealand,
  Elijah in Nigeria and the English-speaking countries near it, and Mayumi in the Philippines; the
  key on the box says so before they make a reel, and changes with the country in the bar.

Looked at on the flow stand: `scripts/site-fit.js` on the home page at 320 and 1280 wide and How
it works at 390, all 27 settings all well, and `scripts/site-press.js` on the home page at 390 and
1280, all well.

| On a 390 phone: the panel as it opens, and after pressing Japanese. |
| --- |
| ![Two phone pictures of the panel called Voice. Left, twenty-three accent buttons in eight rows, British gold with a tick, and under them Imogen, gold with a tick, Hugh and Benjamin, each with a Hear button. Right, Japanese gold, and under the buttons only Tsumugi, a woman, and Saku, a man.](log/v413-accents-phone.jpg) |

### Version 414

- **A file the paperclip turns away is said where the visitor is looking.** The words (an iPhone's
  HEIC photo, an old Word file, one too big) are under the box, and on a 320 or 360 phone that was
  under the foot of the screen, so picking the file looked as if nothing happened. Now the page goes
  down just far enough to show them, as it does for a file that is taken.

Looked at on the flow stand at 320, 360 and 390 wide; `scripts/site-press.js` now picks a HEIC
photo and checks its words are in sight.
- **The voices panel opens on voices, wherever it is opened.** Its twenty-three accent buttons are
  one row that scrolls sideways, its cut end saying there are more, and the voices of the pressed
  one are straight under it with their Hear buttons. Wrapped, they took twelve rows on a 320 phone,
  three screens in the biggest letters, and most of a 657 high laptop's panel, before the first
  voice. The pressed accent is brought into the row as the panel opens: Filipino, the last, for
  somebody in the Philippines. How it works keeps its buttons wrapped, as a page is there to scroll.
- **Tried the other way first:** the buttons smaller, three to a row, still put the first voice at
  the foot of a 320 phone and cut words in two in big letters; the voices above the accents showed
  no accent at all on a phone's first screen.

Looked at on the flow stand: `scripts/site-fit.js` at 320, 360, 390 and 1280 wide on the home page
and at 390 on How it works, all 27 settings all well, and it now checks the voices panel opens with
a whole voice in sight; `scripts/site-press.js` at 320, 390 and 1280, all well.

| On a 320 phone: a HEIC photo turned away, and the voices panel as it opens. |
| --- |
| ![Two phone pictures. Left, the box with the page gone down to show its words under it: That kind of photo (HEIC) cannot be read here. Take a screenshot of it, or save it as a JPEG. Right, the panel called Voice: a row of accent buttons, British gold with a tick, American, and the start of Scottish cut by the edge, and under it Imogen, gold with a tick, Hugh and Benjamin, each with a Hear button.](log/v414-phone-320.jpg) |

### Version 415

- **A reel the player cannot read says so.** A reel the service has ready that the player turns away
  (one made by rules the player has since left behind, or not all there) showed an empty dark picture
  on its page and in another website's frame: Play did nothing, and Send it, Put it on my website and
  Save to Your reels were offered beside it. Now Reelie stands over "This reel cannot play", the words
  beside it say "This reel cannot be played.", and nothing is offered to pass it on or keep it.
- **The frame of a reel that does not play shows Reelie and its sign.** In another website's frame, a
  reel that had gone or could not be made showed only the night: the picture was drawn, then fitted to
  the frame, which emptied it. It is drawn after it is fitted now, and again each time the frame is.
- **The line beside the picture goes all the way down.** On a laptop, the line between the picture
  and the words of a reel with nothing to play stopped under the words, as it was the buttons' line.

Looked at on a local service at 1280 and 390 wide: `scripts/site-fit.js`, all 27 settings all well,
and `scripts/site-press.js`, all well, on the page of a reel that cannot play and of one that plays.

| A reel that cannot play: its page on a laptop, and in another website's frame. |
| --- |
| ![Two pictures. Above, the reel's page: Reelie on the night over a sign saying This reel cannot play, and beside it the title How bees make honey and the words This reel cannot be played, with no buttons. Below, the same in a frame on another website, titled Live check, with Made with Pixel Reel at its foot.](log/v415-cannot-play.jpg) |

### Version 416

- **Play pressed before the reel has come is kept.** On a phone on a slow line, Play is on the screen
  two or three seconds before there is a reel behind it (11.8 seconds after the link was pressed and
  14.2, on slow 3G). A press in between did nothing and said nothing, and the reel then sat there
  waiting to be pressed again. Now the button says Starting, its mark going out and in, and the reel
  plays as soon as it is here: on an example's page, on the pages with a reel in them and on a made
  reel's page, by a press on the big Play, on the Play key or on the picture, or by Space.
- **It is heard even before the page's scripts are.** `boot.js`, which runs before the page is drawn,
  keeps a press made before the player wakes (`pixelreelPressed`) and starts the player's sound,
  silently, in that press: an iPhone lets a page talk later only so.
- **A reel that did not come says why, and Play asks for it again.** The internet going for a moment
  left "This reel will not play" and the browser's own "Failed to fetch" under the picture, for good.
  Now it says "Pixel Reel could not be reached. Check your internet, then try again.", and does.

| An example's page on a phone: Play pressed before the reel has come, the internet gone for a moment, and the reel playing. |
| --- |
| ![Three phone pictures of the page of How a volcano works. Left, an empty night picture with a gold button saying Starting. Middle, the button says Play again, and under the title it says Pixel Reel could not be reached. Check your internet, then try again. Right, the same page playing, with the moon over hills and the words A mountain with a very hot secret.](log/v416-play-pressed-early.jpg) |

### Version 417

- **Save to Your reels comes before Put it on my website.** Under a made reel the second button was
  for a website, which few visitors have, and saving came last. Now it is Send it, Save to Your
  reels, Put it on my website, in the same order on a computer, on a phone and by the keyboard. What
  Save says keeps its place: beside the buttons on a computer, under them all on a phone.

### Version 418

- **While a reel is made, the panel beside it says what was asked.** It held only Ask more about it,
  with nothing yet to ask about, over an empty cream card. Now it says You asked, the whole question,
  and what the reel will do: it plays here when it is ready, it can be sent to anybody, and it stays
  in Your reels. The box takes its place as the reel starts to play, and nothing moves.
- **On a phone it stands straight under the player.** The room kept there for Send it was empty until
  the reel played, and the box was off the screen.

| A reel being made, on a laptop and on a phone: before, then now. |
| --- |
| ![Four pictures of a reel's page while the reel is made. A laptop before: beside the player, Ask more about it with an empty box, and nothing under it. Now: You asked, Why does the sky look blue in the daytime?, then a star with It plays here when it is ready, a letter with Then send it to anybody, and a book with It stays in Your reels. A phone before: empty sky under the player. Now: the same card straight under it.](log/v418-you-asked.jpg) |

### Version 419

- **Under a reel somebody made, on a phone, Send it is the big button and the other two are small, side
  by side.** Save to Your reels and Put it on my website each took a row as big as Send it, which put
  the box that makes another reel off the screen. With the biggest letters they go one under the
  other, as before.
- **The line that says what a reel is is gone from over a reel, for whoever made it.** They have seen
  it on the way. Whoever was sent the reel still has it. On a laptop at 1280 x 720 the three buttons
  now stand whole on the first screen.

| Under a reel somebody made, on a phone: before, then now. |
| --- |
| ![Two phone pictures of a made reel's page. Before: under the player, Send it, Save to Your reels and Put it on my website, three buttons each a row wide, down to the foot of the screen. Now: Send it a row wide, the other two side by side under it, and the box that makes another coming in under them.](log/v419-small-buttons.jpg) |

### Version 420

- **Whoever made a reel can change a line of it.** They press the words under the picture, type the right ones and press Change
  it, and hear that one line again in the same voice. Everything else stays as it was, and the link they sent plays the new line.
  Nobody else's page has any of this: their device has the reel's key ([service.md](../service.md#a-line-changed)).
- **The word pressed is the word picked out**, to be typed straight over: under the picture, in the box, and on the scenes under
  the reel, whose words are pressed too. A second tap on it puts the caret where the finger is. The picture says the new word as it is typed,
  so what everybody will see is seen before anything is sent. A line written anew has no one word to follow, so once it is sent the words
  under the picture are written to go with it, and are never the old line's.
- **Three ways were built and tried on made-up people who had never seen one**, as somebody whose reel says Monday for Tuesday. The words
  under the picture: 3 of 3 pressed Change the words first. The line as a row of words, each its own key: as many found it, and it took
  a press more. Every line in a box of its own under the reel: all three pressed the words under the picture anyway, took 15 wrong turns
  between them, and one never got there. So it is the first, with the best of the second: a tap picks up one whole word.
- **It says the link has it.** None of the nine could be sure that the link they had sent said Tuesday, and two sent it again to be safe.
  Now the page says "Done. Your link has it. Nothing to send again.", the one of four ways of saying it that left nobody
  wondering in twelve goes (each of the others left five), and Undo is beside it: "Put it back" was asked "Put what back?".
- **The line meant.** By the time a thumb is there the next line has often begun, so in its first moments Change the words opens the one just gone,
  unless they went to it by a press. Two keys for the line before and the line after were built, and nobody pressed them: they pressed
  Back. So they are gone.
- **A phone's keyboard** covers the foot of the page, and the page moves just enough to keep the box and its keys over it, as the box a question
  is typed in does. On paper, the scenes' words print as they did.
- **While a line is typed the picture holds still**, and so do the strip under it and the player's keys: a stray thumb played the reel on behind
  the box. Words typed and not sent are never thrown away for another line: a press on one goes back to them. Send it and Save to Your
  reels go until it is done: one of 31 who tried it typed Tuesday and pressed Save to Your reels, and their staff would still have heard Monday.

| A reel's page for whoever made it, on a phone: before, then now, then with a word pressed, then once it is changed. |
| --- |
| ![Four phone pictures of the same moment of a reel for a cafe's new staff, a fridge and a calendar in a kitchen. Before: under the picture, Clean fridge two every Monday, and the player's keys. Now: the same words with a dotted line under them, and a pencil with Change the words. With Monday pressed: the whole line in a white box, Monday picked out in blue, and two keys, Change it and Leave it. Changed: the calendar and the words say Tuesday, and under them Undo, and Done. Your link has it. Nothing to send again.](log/v420-change-a-line.jpg) |

### Version 421

- **The account's page begins with the plan, and the way to more.** With paying switched on, the only way to it was a small white key, See the
  plans, in the first of four cards, with no price by it: somebody signed in for the first time looked for it and could not find it. Now the
  first thing under Your account is a band of night: how many reels are left, when more come, what more costs,
  and one gold key, Get more reels. It is the only gold key in the page itself.
- **Nobody who pays is sold to.** The same band says what they have, when the next reels come and for how much, with Card and receipts,
  Change plan and Stop paying beside each other.
- **With paying switched off there is no price and no such key**, only how many are left and when more come. The price is never written in the
  page: it comes with the account, from the plans as they are set, in the money of where they are.
- **Three cards, not four**, as what is left and Your plan are one thing: side by side on a laptop, and the last fills its row on a tablet.

| The account page of somebody with 2 free reels left: before, then now. |
| --- |
| ![Two pictures each of a laptop and a phone. Before: Your account, 2 reels left this month, 3 more on 1 January, and four cards, the first Your plan with a small white key, See the plans. Now: a dark band first, with 2 free reels left this month, 3 more on 1 January, Get 10 a month for £1 (the plans of a made-up shop), Stop any time, in one press, a gold key, Get more reels, and a heap of six smiling Reelies; then three cards, Emails, Your reels and Signed in.](log/v421-account-page.jpg) |

### Version 422

- **The bar holds four things at most, each a way to make, watch, send or buy.** It held seven: How it works, Examples, Questions, Your reels,
  Make a pixel reel now, the country, and a person. None of them was the way to more reels, and on a phone all of them but three were behind
  Menu, beside a second button for the account.
- **What it holds is by who is looking.** Somebody new has Examples, Prices and Sign in. Somebody signed in has Your reels, and Get more reels,
  the one gold thing in it. Somebody who pays has Your reels and nothing to buy. A phone has the same, and lets go of one thing at a time where
  there is no room, each of which is somewhere else too.
- **Make a reel is never said twice on a screen.** It joins the bar as the box goes off the top, and goes as the box comes back.
- **One menu, under the little person**: how many reels are left, Your reels, Your plan, How it works and questions, Easier reading, Sign out. There
  is no Menu button.
- **How it works and the questions are one page**, with a way straight to the questions at its top. The old addresses still work.
- **Easier reading is by the box** on the home page, with its words, for somebody who has just met all of them, and first at the foot of every
  page. **The country** is beside it there, and with the voices, as who reads is somebody near there.
- **A phone held sideways** scrolls the menu to its last row.

| The bar for somebody signed in, on a laptop and a phone: before, then now with the menu open. |
| --- |
| ![Two pictures each of a laptop and a phone. Before: How it works, Examples, Questions, Your reels, a globe with UK, and a person; on the phone Menu, the globe and the person. Now: Your reels, a gold Get more reels, and the person with a menu open under it: 3 free reels left this month, 3 more on 1 January, then Your reels, Your plan, How it works and questions, Easier reading and Sign out.](log/v422-one-bar.jpg) |

### Version 423

- **Straight after paying, the first thing on the page is that it worked.** "Paid. Thank you." is the page's big words, once, and under them what was
  taken, how many new reels there are and by which day, what a month costs from then, where to stop, and that a receipt is coming. It was one small
  line under the box, "Thank you. That is paid.", which four fresh readers took five seconds to find, and none of them could then say what they had
  bought, until when, or whether more would be taken.
- **One screen for everybody signed in**: just paid, paying and back another day, and free. The box and what is beside it start and end on one line,
  and are as wide together as the bar. Two things to try, not four, where they stand one over another.
- **Make it is gold from the first**, and the line to write in is framed in ink. Gold round the line and white on the key, the key looked switched off.
- **"10 reels left", in words.** "10 left" in a box of its own looked like a key, and did not say of what.
- **The newest reel is one card with two keys in it, Watch and Send**, one size. Send it hung under the card, narrower than it, and Play was a small
  square in its corner. Pressed on a computer, Send copies the link and says so under the keys, and the page moves up just far enough to show it: on
  a laptop the words were under the bottom of the window, and the key looked dead.
- **The things to try are their questions alone**, with a tick on the one put in: the arrow up said nothing to anybody. **Read by Imogen** says what the
  name is.
- **The round fellow on the hill stands clear of the key in the window's corner**, at the top of the page and at its foot.

| Straight after paying, on a laptop and a phone: before, then now. The plan and its price are made up. |
| --- |
| ![Two pictures each of a laptop and a phone. Before: What shall we make?, a box framed in gold with a white Make it, Thank you, that is paid, small under it, and a reel beside it that starts higher and ends sooner, with Send it hanging under it. Now: Paid. Thank you, then You paid 1 pound, you have 10 new reels to make by 24 January, and what it is a month from then; under it a box with a gold Make it, and level with it the newest reel in one card with Watch and Send.](log/v423-just-paid.jpg) |

### Version 424

- **The front page's big words are "Ask anything. Watch the answer."** They were "Watch it. Don't read it.", which said what to do with a reel and not
  that you ask for one: 24 made-up visitors met the page both ways, and in 17 visits of 48 they saw that it takes a question, where 5 had. Shown the two
  together, they opened the new words 29 times and the old 15. No more of them made a reel, and more first took it for something for children (17 of
  48, where 7 had).
- **Each half keeps to one line**, the second marked in gold as before. The words are longer, so they are a little smaller on a phone, and with OpenDyslexic's
  wide letters; on a phone held on its side both halves share one line. With the biggest, widest letters on a phone they take three or four lines, where the
  old words took four or five.

| The front page on a laptop and a phone: before, then now. |
| --- |
| ![Two pictures each of a laptop and a phone. Before: Watch it, then Don't read it marked in gold, over the box to make a reel. Now the same page says Ask anything, then Watch the answer marked in gold.](log/v424-ask-anything.jpg) |

### Version 425

- **One line, everywhere.** "Ask anything. Watch the answer." is now in the browser's tab and a search's result, at the foot of every page, in the app's
  own words and in the picture a shared link shows. The reel that explains Pixel Reel still says the old one, as its words are recorded.
- **Reelie can be seen in the picture for a shared link.** A chat's small square shows only the middle of it, where there was nobody, and X lays
  the page's name over its bottom left, where Reelie stood: Reelie stands right of the middle now, seen in both. A morning, as the home page
  has, was tried too: five fresh readers of eight liked it better, which is not enough to say so, and the night stays.
- **At the foot each sentence keeps to a line of its own** where there is no room for both, not "Ask anything. Watch / the answer."

| The picture a shared link shows, whole and as a chat's small square: before, then now. |
| --- |
| ![Before: Watch it, Don't read it under a night sky, and a small round fellow in the bottom left corner, who is not in the small square. Now: Ask anything, Watch the answer, and the round fellow stands right of the middle, in the small square too.](log/v425-link-picture.jpg) |

### Version 426

- **While a reel is made, its picture is about what was asked, from the first second.** What somebody asked goes across the night sky in large letters, a
  gold light reading along it, and up to six pictures picked for it pop up beside Reelie, about two seconds in: for "why has my gas bill gone up", a
  meter, a house, a boiler, a washing machine, a bill and a calculator. For the first seven seconds or so there had been a face, a board with lines on it
  and an empty strip, the same for everybody.
- **Then each scene is drawn on a big screen that comes down**, more than twice as wide as the board was, over the last one, so the screen is never blank;
  a copy of each flies to the film strip, as before.
- **The pictures are the ones Claude Haiku picks for the writer anyway**, so they cost nothing more. Only its own are shown: the free look-up's, which stand
  in for it where it is late, had an ox for "how do vaccines work" and a mourning dress for a reel about somebody who had died. Where it chose none, Reelie
  waits alone under the words.
- **A letter pasted in is never written across the sky**, nor a photo's words: those stay where only whoever is close can read them.
- **The gold words under the picture say Making your reel** until the reel has its name. They said what was asked, which now stands over them and beside them.
- **Stop and change my question stays where it is** when the reel is given a name of two lines. It dropped a line just as somebody might press it.
- **Shown to eight fresh readers beside the one before**, twice each, in both orders, not told which was new. On a laptop all eight chose this one. On a
  phone seven of eight did for a question about volcanoes, and all eight for one about a gas bill. A third way was tried, with every scene in a box of its
  own on one cream board: it did no better than the old one, four to four ("like a worksheet"), so it is not here.

| A reel being made, three seconds after Make it, on a laptop and a phone: before, then now. |
| --- |
| ![Two pictures each of a laptop and a phone. Before: Reelie beside a small board with grey lines on it, over an empty film strip. Now: why has my gas bill gone up in large letters across a night sky, and under it Reelie, a gas meter, a house, a boiler and a washing machine stand in a row on the film strip.](log/v426-the-wait.jpg) |

### Version 427

- **The press page is a newspaper, The Daily Pixel.** It had the logos and no picture of a reel, sent a writer with a question to a website for
  programmers, and its first screen was half empty. Now its first screen has the line to copy, the address to write to, a film, and everything to use
  in one file (`service/press.mjs` puts it together from the page itself, so nothing on the page can be missing from it).
- **Seven pictures to print**, each a scene from a reel anybody can watch, 1920 by 1080, with Save under each in gold (`npm run site-art` draws them).
- **The film says what is so.** It told writers "It's free" and "just ask Claude", as neither is any more. The reel it is made from is written and read
  again (`reels/pixel-reel-till`), and the site plays that one too.
- **The film goes in anybody's own page** with one line of code, as a made reel does (`/watch/pixel-reel/embed`).
- **The small ads are where the logos, the colours and how to spell it went.** Lost: page three of a pension letter. Nobody has noticed.
- **An email address breaks after its @**, and only where it has a line to itself and still does not fit: at the biggest letters on a phone the one on
  the terms was cut in the middle of a word.
- **On the terms, the address to write to for your money back can be pressed.** It was plain words, and broke in the middle of one.
- Tried beside it: a plain page with every picture along the top. Eight fresh readers, each somebody different, were asked to find a picture they may
  print and an address to write to, on that, this and the old page, with no names on them. The first time five chose this one, so what the plain one did
  better (Save on every picture, the pictures before the facts) went into it; the second time seven did. The job went from hard (4.1 of 5) to easy (1.1).

| The press page on a laptop and a phone: before, then now. |
| --- |
| ![Two pictures each of a laptop and a phone. Before: Pixel Reel, in brief, over two columns of words. Now: a newspaper's front page, The Daily Pixel, with Boring letters turned into cartoons over a large picture, a film beside it, and a gold Save it all in one file.](log/v427-daily-pixel.jpg) |

### Version 428

- **With nothing to play its sound on, a reel goes on without it.** Somebody opened a reel in Firefox on a computer with no speakers, pressed Play, and it
  stood at its first picture for ever. Firefox says that a recording plays, and an instant later that it cannot, so the reel asked for its first line again
  and again. Now each line that cannot be heard takes the time it would have taken, with every word of it under the picture, as with the sound turned off.
  The next line is tried afresh, so speakers put back are heard. So too where they are taken away part of the way through a line, and where a device says
  that it plays and nothing moves for four seconds.
- **A key held down does one thing.** F held for three seconds filled the screen with the reel and shrank it again 42 times, and Space stopped it and
  started it 120 times. A screen that flashes more than three times a second can bring on a fit. The arrows still go on while they are held, at most three
  scenes a second. So in both players, here and in a chat.

### Version 429

- **A reel plays in half a phone's screen.** With another app in the other half, a reel that filled its own half had a picture 12 pixels tall: its words
  and its keys stood side by side under it, two rows of them. In a half screen (up to 34rem tall and 35 wide) the words now have the whole width, the keys
  one row, and the reel's name and time go, so its picture is 210 pixels tall of 360, and a phone on its side gives it 244 of 375 where it had 203. In the
  biggest letters the picture was not there at all; it has at least a third of the height, but for the very smallest halves, where the words come first.
- **"Make another?" keeps inside its box however large the letters are.** With a phone's own letters one size larger the ways to sign in ran 23 pixels off
  the screen, and at twice the size 193. Their words may take a second line now, and nothing goes past the edge up to twice the size.
- **A reel has its picture in Firefox 115**, the last for Windows 7 and 8, on a short laptop's screen. That browser does not know `:has()`, and one rule it
  cannot read throws away every other rule in the same list, so the player stood in half its width with a picture 0 by 0. No list in `site.css` mixes
  `:has()` with anything else now, and a test holds it to that.

| Half a phone's screen, and "Make another?" with letters half as large again: before, then now |
| --- |
| ![Two pairs of pictures from a phone. Before: half a screen with a sliver of picture over the words and four large keys, and ways to sign in cut off at the right edge. Now: a house fills the picture over two lines of words and one row of keys, and the ways to sign in are inside their box](log/v429-half-a-screen.jpg) |

### Version 430

- **The picture bank is somewhere to play.** It was a list, 600 screens long on a phone, that nobody would stay on. Now its first screen is a child's
  flap book cut in four, "A penguin / eats / a double-decker bus / on Mars", and the player acts it out beside it. Any line pressed turns over. Mix it
  all up turns all four: there are 7.8 million of them (`site/js/daft.js`, its lists `site/js/daft-list.js`).
- **A cartoon can be sent.** Its address says what is in it, the picture its link shows is that cartoon, and it opens on it.
- **Every picture is on a shelf**, one a group, slid along or opened out, so the page is about ten screens, not 600.
- **What a search is called comes first.** "Cat" gave cows and catfish before a cat.
- **The box to find a picture is at the very top**, and what it finds takes the place of the rest.
- Tried beside it: a guessing game, a picture slowly coming clear, whose first screen looked broken to three of eight. Eight fresh readers, each
  somebody different, were asked to find an otter, and which page they would stay on. The first time seven chose the flap book, but the box was under it
  and they looked in the wrong place, so it was not put in. With the box at the top all eight chose it, and all eight went straight to the box.

| The picture bank on a laptop and a phone: before, then now. |
| --- |
| ![Two pictures each of a laptop and a phone. Before: Picture bank over four rows of small buttons naming groups, then small animals in pale boxes. Now: a book of four flaps saying A penguin, eats, a double-decker bus, on Mars, beside a large picture of a penguin on Mars with a red bus in its beak, and under them Mix it all up in gold and Send to a friend.](log/v430-bank-play.jpg) |

### Version 431

- **When the robot check wants a tick, the tick box is in sight, and the page says to tick it.** Most people never meet Cloudflare's robot check. Now and
  then it is not sure of somebody and wants a tick in a box. That box came under the foot of a small phone's screen, and so did the words, which were "One
  moment.": somebody waited on the page while the page waited on them, for two minutes, and was then told it did not work. Now the box comes to the middle
  of the screen as Make it is pressed, and the words are "Tick the box to show you are not a robot." So too for Make a simpler one, Make a shorter one and
  signing in. Wanted while they are still typing, it moves nothing: it comes into sight at the press.
  On a phone 360 wide or less Cloudflare's wide box ran out of its panel, and at 320 off the screen: there it is their narrow one.

| A small phone (320 x 568) and a low laptop window (1280 x 580), as Make it is pressed and a tick is wanted: before, then now |
| --- |
| ![Two pictures each of a phone and a laptop. Before: the box with a question in it, Make it grey, and Cloudflare's box under the foot of the screen, or half of it. Now: Verify you are human, whole, in the middle of the screen, and under it Tick the box to show you are not a robot](log/v431-the-tick-in-sight.jpg) |

### Version 432

- **A reel's own link in the box opens that reel.** Somebody of 74 was sent a reel, went to the site, and put its link in the box, which says "A link, a
  question, anything". They were made another reel of it, five times of five, and it was the one free reel they had: "Sign in to make more." Now the box
  says "That is a reel already. Watch it" as the link goes in, and Make it opens it too. Nothing is made, and nothing is counted. So too without its
  "https", with a "www." in front, and with "Look at this" before it.

| A reel's own link put in the box, on a phone and a laptop: before, then now |
| --- |
| ![Two pictures each of a phone and a laptop. Before: another reel being made, called by the letters of the link. Now: the box with the link in it, and under it That is a reel already, Watch it](log/v432-its-own-link.jpg) |

### Version 433

- **A link with nothing at it opens lost property.** "Are these your teeth? Found in an apple." Not mine puts them back on their shelf and brings out the
  next thing, and the thirteenth is a film reel who has been waiting for you (`service/lost.mjs`). It was a test card that said No signal twice.
- **What has happened is the biggest thing on it**, then the way back, then a cartoon to watch. The joke was the headline at first: six of eight fresh
  readers chose it, but all eight said it shouted over what had gone wrong, so that one was not put in.
- **Addresses people guess go where they meant**: `/faq`, `/help`, `/contact`, `/pricing`, `/login` and others like them.
- Tried beside it: a television with nothing on this channel, whose next channels were real cartoons. Eight fresh readers who had tapped a friend's link
  chose lost property, eight of eight, and found it easier than the test card to know what had happened and what to press (1.1 of 5, where 5 is hard; the
  test card 2.1).

| A link with nothing at it, on a laptop and a phone: before, then now. |
| --- |
| ![Two pictures each of a laptop and a phone. Before: There is no page at this address, beside a television test card that says No signal. Now: There is no page here, The link may not be quite right, Back to the start in gold, Or watch one of our cartoons, and beside them a hatch signed Lost property, with shelves of odd things and a set of giant false teeth on its counter, labelled Are these your teeth? Found in an apple.](log/v433-lost-property.jpg) |

### Version 434

- **Everybody comes back on at the end of a reel, under its answer.** The end was a black box with "That is your reel." in it. Now what the reel taught
  goes across the night sky in large letters, and everybody and everything that was in it walks on again, Reelie first, and takes a bow, with Send it and
  Make another on the dark stage under their feet (`site/js/bow.js`). It takes four seconds and rests; with movement off they are simply there. Three
  ends were shown to eight fresh readers, side by side, twice each and in both orders: this one was chosen over the black box by all eight, on a phone and
  on a laptop, over the same cast without the answer by all eight, and no press was harder to find. Of the black box they said that it looked switched off.
  A maker's own ending is still all theirs, and in the biggest letters, where the buttons need the whole picture, it is plain as before.

| The end of a reel on a laptop and a phone: before, then now |
| --- |
| ![Two pictures each of a laptop and a phone. Before: a black box that says That is your reel. Now: the answer, such as Tiny germs blow gas bubbles in the cheese, across a night sky, over Reelie and everything from the reel standing in a row on a stage](log/v434-everybody-back-on.jpg) |

### Version 435

- **Somebody sent a reel is shown that reel, and nothing of how it came to be.** Bea asked for one reel for herself, then another beside it to send to
  her dad. The page she sent him said "< Before this:" over the player, with the name of the first one, and led him to it. Now only whoever made a reel is
  led back to the one before it, on the devices that have its key. What was typed for a reel is kept to whoever typed it in the same way
  (docs/service.md, "What somebody typed is theirs"). For whoever made it nothing has changed.

| The second of two reels, opened by somebody it was sent to, on a laptop and a phone: before, then now |
| --- |
| ![Two pictures each of a laptop and a phone. Before: over the player, Before this: How a volcano works, underlined, as a way to it. Now: the player alone under A pixel reel: a short cartoon, read aloud](log/v435-sent-the-second.jpg) |

### Version 436

- **Who to ring, before a reel nobody has checked.** Over a reel about somebody's health, money, rights or safety, in the place of the line that says
  what a reel is: what to do, then each number to ring, from the first second of the wait ([service.md](../service.md), "Who to ring"). Nothing more is
  pressed: Play is one press, as before, and an ordinary question's page is as it was.
- **A sentence, then each number as a key with its reason beside it.** It was first a sentence with the numbers in it, and on a phone "999 in danger,
  101 if not" broke over three lines round its keys.
- **A helpline that is shut says so, and when it opens.** National Debtline was shut from 12:30 on Christmas Eve until 4 January.
- **Beside the red "Call 999 now" there is nothing.** Under it "Nobody has checked this reel yet." made people with a pain in the chest doubt the 999.
- Shown to eight fresh readers each, at four in the morning on a phone, with today's page in the running and a pair the same as a trap. A child of four
  lost: eight of eight chose it over today's, and over the numbers in a sentence. A letter about bailiffs: the same. A pain in the chest: the red box
  alone. Asked what they would do next, all sixteen knew who to ring from this page, and none from today's; how sure they were, of 5, went from 1.0 to
  4.9 for the child and from 2.0 to 4.0 for the letter.
- On a phone 664 tall the small keys at the player's foot are under the screen's edge while the line is there. The big Play is on it, and a press on the
  picture pauses.

| On a phone, for a lost child, a letter about bailiffs and a pain in the chest. The cartoons are stand-ins, of other things. |
| --- |
| ![Six phone pictures, before and after. After: over the player, Ring the police now. Don't wait. Then two white keys, 999 in danger and 101 if not. Over a letter's reel: Ask National Debtline, free. 0808 808 4000 on a white key, Shut now. Opens 9am today, and Nobody has checked this reel yet. For a pain in the chest, the red box alone: Call 999 or go to A&E now](log/v436-who-to-ring-phone.jpg) |

| On a laptop |
| --- |
| ![Two laptop pictures. Before: nothing over the player. After: Ask National Debtline, free, the number on a white key, and Shut now. Opens 9am today, in one row](log/v436-who-to-ring-laptop.jpg) |

### Version 437

- **"Which one is you?", asked while a reel is made.** Most reels have somebody in them called You, and it was an outline with no face, or a woman
  nobody had asked for. Now, for the half minute there is nothing to do, thirty-six small people stand where three lines of words were. Press one and they
  drop into the row beside Reelie; when the reel plays, You is them, in whatever each scene has them wear, and they take the bow at the end
  (`site/js/looks.js`, `site/js/which.js`, `samePeople` in `src/pictures.js`). Nobody has to: the reel plays at the same moment either way.
- **It is never asked at the wrong moment.** Not where a question is about illness, death, money trouble or being hurt (`site/js/gentle.js`), nor over a
  photo, a paper or a link, nor where nothing is kept, and a reel like that never has them in it. It is kept on the one device, sent nowhere, not in the
  link or the video, and forgotten as somebody signs out.
- **Who is there matters more than how many.** Two ways were put beside the old one: these heads, and a crowd standing for a photo. Eight fresh readers chose
  the heads five times, the crowd twice and the old one once. The two who had not chosen the heads for want of somebody like them, a wheelchair you can see
  and a woman with no hair, were asked again once both were there, and both chose it: seven of eight, and changing a question no harder to do than before.
- Wide of words on purpose: "None of them" became "Draw me plain", as somebody who has had a year of being none of them should not have to press it.
- **All the way through** (mended the same day). They were You only where the word is under them. In 50 more places of the 265, in 15 of the kept reels, the scene
  names nobody, or says what You are at ("Washing up"), and a peg stood there again. Now whoever a reel calls You anywhere is You everywhere (`samePeople`).

| Waiting for a reel, then a scene of it, on a laptop, and the wait on a phone: before, then now |
| --- |
| ![Two rows of three pictures. Before: beside the reel being made, three lines that say it plays here when it is ready, send it to anybody, and it stays in Your reels; then the reel, where You is a gold outline beside a tub of popcorn. Now: Which one is you? Or just wait. Only this device knows, over six rows of six small faces of all kinds, two of them in wheelchairs; then the reel, where You is an older man with glasses and a stick beside the popcorn; and a phone, where somebody has just been chosen and stands at the end of the row beside Reelie.](log/v437-which-one-is-you.jpg) |

| Four scenes that name nobody: before, then now, for somebody who chose the man in the turban |
| --- |
| ![Two rows of four scenes: a market stall and a loaf, a planet and a star, a lock and a key, a compass and a map. Before: in each a gold peg of a person with no face. Now: in each the same man, with a dark turban, a white beard and an open grey shirt](log/v437-you-all-through.jpg) |

### Version 438

- **The front page's four answers are drawn.** "Why does popcorn pop?" showed a saucepan, a dial and the words "Pressure builds". It shows a kernel cut
  in half: the drops of water in it boil, steam fills it, and the shell splits. Each scene of the four is one big picture that shows its answer, cut open
  where the answer is inside and moving where the answer is a movement, for whoever cannot read or has the sound off. The words, the voice and the length
  are as they were. `drawn` is the new kind of picture (`docs/scenes.md`), and docs/service.md, "Drawn answers", says how one goes in.
- Each was tried blind against the one before: a test of our own, not a survey of visitors. Eight readings of each pair, with the same words under both and
  in a mixed order, asked which one tells the answer with the words covered and the sound off, and which is the better watch. All eight went to the drawn
  one both times, for all four. Where a scene was called weak and could be made plainer it was drawn again: the car that starts a jam is now seen
  slipping away over the hill.
- **What a reel plays from is squeezed as it is sent**: a drawn one is 50 to 85 KB, not 140 to 300.
- **It is painted once each time it changes**, eight times a second, and laid down whole in between. Painted box by box, it ran at 45 to 50 pictures a
  second in Safari's engine, on a page with nothing else on it; now it keeps up with the screen there.

| One scene of each of the four: before, then now |
| --- |
| ![Four pairs of pictures. Before: a saucepan beside a dial, a blue figure under a floating brain, a firefly between a flask and two red balls, and one blue car with a question mark. Now: a kernel of corn cut open and packed with steam over a flame, somebody walking a worn path with a tune going round in their head, two blue balls joined to a ring of orange ones in a bright glow, and a queue of braking cars while the yellow one that started it goes over the hill.](log/v438-drawn-answers.jpg) |

- **The kernel was drawn again** the same day. Cut in half, it was a wedge with a brown edge and something yellow in it: a slice of pizza. It is a plump
  golden grain now, broad at the top and narrowing to a pale tip, with its front cut away and the round of its shell left to see. A whole one lies beside
  it in the pan and a cob of corn stands behind, and hot starch is a pale jelly, where it was the yellow of cheese.
- Being the better of two had not shown that anybody could say what it was. So it was tried on readers who were told nothing, a test of our own and not a
  survey of visitors: twelve looks at four moments, with no words on them. None of the twelve said a kernel: a slice of bread, a pie, a chicken drumstick.
  Of the one that is here now, ten of twelve do.

| The kernel as the answer opens, with its parts named, and full of steam: before, then now |
| --- |
| ![Three pictures in two columns. Before: a wedge with a brown edge like a crust, blue drops or pale bubbles on it. Now: a golden grain of corn cut open, the same drops or bubbles inside it, a small whole grain on its left and a cob of corn in green leaves on its right](log/v438-a-grain-of-corn.jpg) |

- **Six more of the questions kept ready are drawn**: supermarkets, flamingos, tummy rumbles, tangled cables, the compass, and the sea in a shell. The
  same test of our own, not a survey of visitors, gave all eight readings of each pair to the drawn one, both for telling the answer and for watching.
- The scenes those readings called weakest were then mended. Heat leaving a flamingo's legs had been two-coloured squiggles that looked like small fish,
  and is plain arrows; the fingers round the shell had looked like logs, and are a hand; the very quiet place goes dark and still; squeezes that grow
  stronger have more lines beside them; the free tin has its own tag; and the bridge is seen pulling at the compass.

| One scene of each of the six: before, then now |
| --- |
| ![Six pairs of pictures. Before: small shelves, a person and a milk bottle in a row; a tiny flamingo in a glow; a stomach, a gut and a yellow figure side by side; a person, a coil of cable and a table; a small Earth in a glow; a yellow figure and a shell. Now: a child reaching past a full trolley for milk at the far end of the shop; a flamingo cut away, one leg warm in its feathers and one cold in the water; a shirt lifted over a tummy with the food and air inside it; one red cable tied in a knot in a drawer; the Earth cut open with its glowing core and the lines of its pull; and somebody listening to a shell while a clock ticks and a cat sleeps](log/v438-six-drawn-answers.jpg) |

- **Ten more are drawn**: twinkling stars, turning it off and on again, the holes in Swiss cheese, a stuck jar, a strong password, how bees make honey, the
  hiccup, the touchscreen, what a candle flame burns, and why honey never goes off. The same test of our own, not a survey of visitors, gave every reading
  of every pair to the drawn one, eight for each, both for telling the answer and for watching.
- What those readings called weakest, or a check of the facts called wrong, was mended before they went in. The bacteria in the cheese have no mouths and nibble
  nothing, since a child would think the holes were bitten out; what leaves drying honey is drops of water, where it had looked like steam from cooking; the hot road under the stars has lost a car that
  had nothing to do with stars; the muscle behind a hiccup jerks a long way down, where it had hardly moved; and the piles under the locks say they are guesses;
  and the grains that come in a jar of old honey are called sugar, where they had looked like something going bad.

| One scene of each of the ten: before, then now |
| --- |
| ![Ten pairs of pictures. Before, in each: a few small things standing side by side, such as a gold figure, a hand and a phone. Now: a face looking up at a star whose light is bent by warm and cold air; somebody with a hand to their head behind a desk buried in paper, a key in the middle; two pink bacteria filling a bubble with gas; a spoon tapping a jar's bent lid while air slips in under it; a gloved hand holding a stolen 1234 that opens lock after lock; a bee cut away, nectar running from the flower to a stomach of its own; somebody cut away, the muscle under the lungs pulled down as the hic comes out; a finger on a screen that is cut open, the charge under it gathered up; one candle smoking and the other lit again by a match; and three germs pulling faces at sour honey](log/v438-ten-drawn-answers.jpg) |

- **Five more are drawn**: the tiny hole in a plane window, why a kettle goes quiet, how a key knows its lock, why cling film clings, and why paper cuts hurt so
  much. They were the plainest left: the kettle's was a red kettle and a yellow figure standing by it, in every scene after the title. The same test of our
  own, not a survey of visitors, gave every reading of every pair to the drawn one, eight for each, both for telling the answer and for watching.
- What those readings called weakest, or a stranger could not name, was mended before they went in. Charge on the film was red plus signs, taken for first aid, and is
  a crackle of small bolts; film over a blue bowl looked like water in it, and the bowl is purple; a hand hid the hole in the key, which looked like a spanner; two wrong
  pins say "too high" and "too low"; air streams through the hole in the window, where dots had only turned up on the far side; and the knife goes through a tomato,
  never a finger, with the plaster on one finger of a whole hand.
- **Three more lines are put right**, as below. The hole lets air through the middle pane, not to it, so that only the outer one takes the push; and one sheet of cling
  film does not hold its own two sides together, two layers of it hold each other.

| One scene of each of the five: before, then now |
| --- |
| ![Five pairs of pictures. Before: a purple figure called Cabin air, a hole in some grass and a pane of glass; a red kettle and a yellow figure; a figure, a key and a padlock in a row; a woman, a roll of film and a bowl; a figure, a hand and a sheet of paper. Now: cabin air streaming through the hole in the middle pane into the space behind it; a kettle cut open, its bubbles reaching the top with no sound; a lock cut open, each tooth of the key under its own pin; film sliding off the wet rim of a bowl of salad; and a hand with a plaster round one finger](log/v438-five-drawn-answers.jpg) |

- **Fifteen lines in eight of them are put right.** A check of the drawings against the words had questioned the words. Each was looked up, and those that
  were wrong now say what is so: no air leaves a jar as it cools, the air outside presses its lid; no charge goes through the glass of a phone, your finger
  pulls on it from outside; a flamingo's knee does not lock, its own weight holds the leg; the toughest QR code can lose nearly a third of its pattern, which is
  not how many spares it carries; the soot in a candle flame glows yellow, not white; an avocado softens but does not sweeten; and a spider does touch
  its glue, which slides off the hairs of its legs. "Fiz" is "Fizz".
- They are said as well as written, and so is the heading over a scene where that was wrong too. The next press that finds a voice free has it read afresh, once
  for each voice, and it is there at once for everybody after. Until then it is handed out as it was. A reel somebody has already keeps the voice and the words
  it had (docs/service.md, "A line put right").

### Version 439

- **Nine more of the questions kept ready have drawn answers**: toothpaste and orange juice, noise-cancelling, printing money, shaken cola, tickling
  yourself, spiders and their webs, bananas, soap, and the torn QR code. Each scene is one big picture that shows its answer. "Why don't spiders stick to
  their own webs?" showed a web, a square called "Glue" and a spider, side by side. It shows the spider's foot coming down between the drops.
- Each was tried blind against the one before, eight readings of each, as in version 438 (a test of our own, not a survey of visitors). All eight went to
  the drawn one, on both questions, for all nine.
- Not put in: the stars. It did as well, but its main scene shows starlight as one thin beam that misses your eye, and starlight falls everywhere at once.

| One scene of six of the nine: before, then now |
| --- |
| ![Six pairs of pictures. Before, each is a few small things standing in a row in a room or a field with their names under them. Now: a red wave of noise meeting a blue one and going flat beside an ear, gas drifting from bananas over an apple, a tomato and an avocado, a ball of grease with soap stuck in it all round, foam bursting from a can cut open to show the bubbles, a phone filling in the torn corner of a QR code, and a spider's feet on a thread between the drops of glue.](log/v439-nine-drawn-answers.jpg) |

### Version 440

- **Somebody sent a reel sees its picture first, and one Play, under it.** The big Play stood in the middle of the picture, on the cat's face, on the
  price tag and half the shop, on the one thing that says "come and see". A second gold key, wider than Play on a phone, asked for the reel to be sent on
  before it had been watched. Now the picture is clear. Play is the key under it, gold, as wide as Back, Pause and Next will be, and it says how long it
  takes, as a person would: "57 seconds", "1 minute", "90 seconds". Back and Next come as it plays, in the same row, so nothing moves. Send it turns gold
  once they have played it, and Put it on my website is left to whoever made it. Eight fresh readers of eight chose it over the page as it was, on a phone
  and on a laptop, and every one of them pressed Play first on both. The sound key stays, for somebody on a train. Whoever made the reel sees their
  page as before, and so does a full screen. Where the biggest letters would push the key under the foot of the screen, the big Play is over the picture
  as it was.

| A reel somebody was sent, on a laptop and a phone: before, then now |
| --- |
| ![Two pictures each of a laptop and a phone. Before: a gold Play over a price tag and a shop, and a gold Send it under the reel. Now: the whole picture, a wide gold Play, 1 minute, under it, and Send it in cream](log/v440-play-under-the-picture.jpg) |

### Version 441

- **A letter to feed to Reelie, beside the box.** An example used to play there by itself with no sound. Now there is a page of small print, a penalty
  notice made out to Count Dracula, with a yellow note stuck over its heading: "Not yours. Phew." Reelie says "Feed me Dracula's letter". One press and he
  eats it, chews, and out of the top of his head comes the film of what it says: Dracula must pay £2.50 within 14 days (`service/letter.mjs`,
  `site/js/letter.js`). It is what Pixel Reel does, done by whoever came, in under five seconds, with nothing sent anywhere and no reel spent.
- **Then two ways on.** "Watch it" is the letter as a reel, 37 seconds with its voice, over the page (`reels/dracula-letter`, with a page of its own to
  send). "Now do mine", the one gold thing there, puts the cursor in the box and has it say "Paste yours, or add a photo". On a phone, where the box is just
  under it, the letter is a strip and he eats it sideways.
- **It must never be taken for theirs.** Eight fresh readers chose it over the example six to two, and over a letter that crumbles while you hold it eight to
  none, but several thought they had been fined. So it is Dracula's, in the biggest letters on it; the button and the answer say so; how to pay and the
  numbers to ring are off it; and the note covers "Penalty charge notice (PCN) - do not ignore". With that to be read, beside the note or under it, everybody
  asked again still had a second of fright first, as crooks send messages that begin just so. With all of it done, seven of the eight choose it.
- **Every word of it is on the page**, for a screen reader, with pictures kept still (straight to the answer) and with no scripts. By keyboard it is one key.
- The letter is the government's own sample, under the Open Government Licence, and the credits page says what was changed. It crosses at a quarter to ten
  at night, as the crossing is free after ten.

| The first screen on a laptop and a phone: before, then now |
| --- |
| ![Four rows of a laptop beside a phone. Before: beside the box, and over it on a phone, a dark card with a drawing of a letter, Your pension letter, in plain words, An example, and a gold Play. Now: a page of small print to Count Dracula with a yellow note stuck over its heading, Not yours. Phew., and Reelie at its foot saying Feed me Dracula's letter; then the last of it going into his mouth; then a film out of the top of his head, What it said: Dracula must pay £2.50 within 14 days, with Watch it, Now do mine in gold, and Again; and the same on a phone, as a strip over the box.](log/v441-feed-me-the-letter.jpg) |

### Version 442

- **Both sides of a letter go in the box.** A second photo took the place of the first, so a reel of a letter was made from half of it, and nobody could give
  the whole. Now up to four photos go in together, chosen at once or one after another, and are read as one letter, in that order. After the first the box
  says "Photo added. More pages? Add them too.", and then "2 photos added, read together as pages 1 and 2." Its X takes them all out. A fifth is named as
  not added, and a document still takes the place of whatever is there. So too for photos shared together from a phone's Share menu, where the second was
  dropped without a word (docs/service.md, "Several photos").
- **A reel made from one page of a letter says that there is more to read.**
- **A blurred photo of a letter is said to be blurred, before a reel is spent on it.** "Photo added, but it is blurred. A date or an amount may be read
  wrongly. Add a clearer one if you can." From such photos reels said £65.73 for £85.73, and the 8th for the 9th, as plain facts.

| The two sides of a letter, put in one after the other, on a phone and a laptop: before, then now |
| --- |
| ![Two pictures each of a phone and a laptop. Before: a chip that says Photo, and under the box, One photo or document for a reel. This one took the place of the first. Now: a chip that says 2 photos, and 2 photos added, read together as pages 1 and 2](log/v442-both-sides.jpg) |

### Version 443

- **The big words are the box.** "Ask anything." now stands in the line to write in, as large as it was over it, and "Watch the answer" is the key. So
  what somebody types is the page's big words: "Why do cats purr?" Before, the page said it twice, in big words and then in a small box called Make a
  reel with a pale key, and after five seconds 10 fresh readers in 16 knew what to press. Now it is 15 in 16, and all 16 can say what the page is for
  and find where to type, where a paper letter goes, what it costs and how to see it work first.
- **Today's page was in every choice.** Eight fresh readers of eight chose this on a phone, and seven of eight on a laptop. A first go lost on a laptop, five to
  three: its key hung under the box, as large as a heading, so it looked like a picture and not a key, and nothing said what the page does. So on a computer
  that is said first, over the box, with "a short cartoon" marked in gold, and the key is in the box's own row. On a phone the box comes first and it is said
  under the key. Reelie's letter goes under all that on a phone: over the box, all eight said it had lost them.
- **What is typed steps down as it grows** (`fitIn` in `site/js/notes.js`): as large as the big words, then smaller three times, all in the room they had, so
  nothing moves; then an ordinary line that grows as before. The things to try keep their room, so the hills no longer jump 165 pixels up the page at the first letter.
- **What may go in is said in words**, "Type a question, paste a link, or add a photo of a letter", as five fresh readers in six, asked to show it a paper letter, had not been sure.
  On a phone the paperclip is a camera. The voice key says "Read by Imogen" beside the other two, where a name alone made people ask who that was.
- **Where it cannot be so it is as it was**: somebody signed in, a browser with no scripts, one too old for nested styles, and a page where no reels are
  made. For a screen reader the line is called "Ask anything" and the page keeps its name.
- The reel on How it works says "press the gold button", as the key's words are not the same for somebody signed in.

| The first screen on a laptop and a phone: before, now, and once something is typed |
| --- |
| ![Three rows of a laptop beside a phone. Before: Ask anything, Watch the answer in big words, then a cream card called Make a reel with a thin line and a pale Make it. Now: what Pixel Reel does, then a white box with Ask anything in big grey letters, a camera or a paperclip, a microphone, Read by Imogen, and a wide gold key, Watch the answer. Then the same box with Why do cats purr? in its place, large and dark](log/v443-the-words-are-the-box.jpg) |

### Version 444

- **When a reel cannot be made, why is on the screen.** With a photo or a long question in the box, the line that said why (no internet, a busy
  minute, a day when the reels are all made) was under the foot of the screen: Make it was pressed and nothing happened. The page now moves just far
  enough to show it, and on a full day the reels that are ready under it. In eleven windows from 320 x 568 to 1920 x 1080, with the
  biggest letters too, it was whole on the screen in 108 presses of 187, and now in 187.
- **A letter put right after it was added still makes a reel.** Most browsers will not read a file that has changed since it was chosen, and the
  box passed on their own words about it, "typically due to permission problems", at every press. It keeps a copy as the file is
  added. The first press says the letter has changed or moved, and the next makes the reel from the copy. Firefox reads it as it is now, so there that is what goes.
- **The words in Send it's panel are beside their pictures on a phone** from the first, not only once the reel has been watched to its end.

| Make it pressed with no internet, on a phone and a laptop: before, then now |
| --- |
| ![Two pictures each of a phone and a laptop, with a long question in the box. Before: the box ends at Make it, at the foot of the screen, and nothing is said. Now: under Make it, You are not online. Check your internet, then try again](log/v444-why-it-could-not.jpg) |

### Version 445

- **The cast answer back.** A reel used to stop dead: what it taught in the sky, everybody back on for a bow, and nothing to do about them. Now each has
  a mark over it, and whichever is pressed says something for itself, in the sky, in the voice of something its size. "Nobody ever thanks the pan. Ask me
  how non-stick sticks." Then Watch it now plays that answer, a third of a second later, for nothing, as its reel is one kept ready. One with no question
  grumbles about the show: "Four scenes, and not one cup of tea." Reelie always knows another (`site/js/cast.js`, `service/backchat.mjs`).
- **Chosen six to two** over the reel read again in your own voice, and to none for the end as it was, by eight fresh readers. That one was built whole, from
  the microphone to a film on a phone: to most, reading seven lines aloud was homework. What they asked for is in: bigger marks, nobody goes dark once
  pressed, and Make another stays (but for the biggest letters on a phone, where there is room for one key).
- **Every line is written by hand**, 120 of them for 104 questions, and has to be true of everything that might say it. Two strangers read them all
  first, and on their own found the same mistakes: an anchor that said it floats, a golf ball with no dents.
- **Nothing changes until it is pressed.** The marks walk on with whoever they are over. A keyboard goes from one to the next, a screen reader hears each line,
  kept still a line is there whole, and with sound off nobody makes a noise. Where three keys do not fit, the keys give way, not the cast.
- **It keeps quiet** after a reel about loss, illness, money trouble or the law, where the page says who to ring, and for whoever was only sent it.
- **Back for their bow.** In a reel whose pictures are big drawn answers only Reelie came on at the end, as nobody else was in its pictures any more. Everybody does again.

| The end of a reel you made, on a laptop and a phone: before, then as it ends, then once the pan is pressed |
| --- |
| ![Three rows of a laptop beside a phone. Before: Water inside turns to steam and bursts it, across a night sky, and Reelie alone on the stage over Make another. Now: with Reelie are a popcorn kernel, a heap of powder, a drop of water, a cooker, a saucepan and a gauge, each with a small white question mark or exclamation mark over it. Then: the sky says Nobody ever thanks the pan. Ask me how non-stick sticks., a gold arrow is over the saucepan, and beside Make another is a new key, Watch it now](log/v445-the-cast-answer-back.jpg) |

### Version 446

- **The microphone hears in Firefox again.** Since its version 160 (10 November 2026) Firefox on a computer says it has speech recognition of its own. It must be
  downloaded first, and until it is, a page that starts it is told nothing, not even that it failed. So the box said "Listening" for as long as anybody
  talked, and wrote nothing down. It is passed over now, as Brave's is, and the page sends what is said to Pixel Reel to be written down, as it did before.
- **It turns itself off**, in every browser: when somebody turns to another tab or puts the phone away, and after half a minute with nothing new said. What was said until
  then is in the box. In Brave it had gone on sending the room to be written down, 24 times in the 12 seconds somebody was in another tab.
- **A busy second does not end it.** A piece of what was said that the service was too busy for is sent again, twice. Before, nothing after it was ever
  heard, and the box still said it was listening. If it cannot be heard at all, that is said at once: "Pixel Reel stopped hearing you. Type the rest."
  And no reel is made of half a question.
- **Where the browser cannot begin**, as Firefox cannot on a computer with nothing to play sound through, that is said within four seconds.

| A question asked out loud in Firefox: before, then now |
| --- |
| ![Two pictures of the front page on a laptop. Before: the box has a red edge and says Listening, with nothing written in it. Now: Why is my tomato plant yellow stands in the box in large letters](log/v446-heard-in-firefox.jpg) |

### Version 447

- **Somebody in trouble is met by who to ring, not by a cartoon.** A child who typed "my uncle keeps coming into my room" was asked "Which one is you?" over
  thirty-six faces, watched a teapot walk about while it was made, was given nobody to ring, and then a bow. Of 74 such questions, 36 were met like that.
- **Quiet, unless it is one of the site's own questions.** Over anything somebody types there are no faces to choose from, nothing walks about while it is made, and there
  is no bow, no answering back and no "Your turn" at its end. Where who to ring is open there is not even Reelie: a still night sky, and its number again. Claude's word that a question is ordinary is not enough. Asked of
  a hundred from somebody in trouble that sounded like idle curiosity ("do libraries let u stay after they close"), it called 11 ordinary.
- **Who to ring waits for nobody to be sure.** Where the words plainly say it, in a child's own spelling, the numbers open as they are typed, stand first
  over the reel, and the reel ends on one of them with a kind word and Play again. Under every other, one small line is always
  there: "Something wrong, for you or somebody you know? Who to ring". It stands over the reel where Claude cannot tell, or is late.
- **For whoever is sent it too**, and for reels made before today. They are told what the cartoon says, never what was typed: it may be about them.
- **It is in no list.** Not the log, the counts, the day book, nor the questions kept for the next to ask. Each number, its hours and what it costs were
  read today on its own page, Christmas hours too, and one that shuts early today says until when. Behind with the rent has Shelter and the council, not only food banks.
- **Measured**: of 398 from somebody in trouble, who to ring stood open over 271, the calm line over 50 and the small one under 77. Of 248 ordinary ones, 9 had
  who to ring over them.

| "my uncle keeps coming into my room", on a phone, while it is made and at its end: before, then now |
| --- |
| ![Two pairs of pictures of a phone. Before, while it is made: Reelie and a volcano under the words of the question, and Which one is you over rows of cartoon faces; and at its end Reelie, a clock and a star take a bow over Make another. Now: In danger now? Call 999, Childline 0800 1111, Samaritans 116 123, NSPCC 0808 800 5000, It is not your fault, You can tell them anything, over a still night sky; and at its end the same with Childline's number again over Play again](log/v447-who-to-ring.jpg) |
