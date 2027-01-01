# The Pixel Reel service

The service lets anyone make reels from their own Claude, with the recorded narrator, and no
code or install on their side. It is a small Node server with two faces:

- **A Claude connector** (an MCP server) at `/mcp`. Claude writes the reel's scenes, and the
  service records the voice and gives back a link to watch it.
- **A page for each reel** at `/r/<id>`, which plays it with its recordings in the website's
  own player, and `/r/<id>/video.mp4`, made as soon as its voice is. The page is there at
  once, and waits with the watcher while the voice is still being recorded. When its link
  is sent in a message, the message shows the reel's own picture (`/r/<id>/card.png`: the one
  thing it is about, enormous (`subjectOf`), beside its name, a Play key and how long it
  lasts, drawn by `service/card.mjs` the first time it is asked for and kept as `link-2.png`
  once its length is known). A chat shows it about 270 pixels wide, so look at it that
  small. One that nobody may name (`mayName`) shows `site/art/reel-card.png`: a quiet night
  and a big Play key, with nothing of what it is about.
  What is drawn here has only the letters the image has, so a little picture in a name, a label
  or a caption is left out, there and in the video, a name in Chinese or Hindi is "A pixel reel",
  and words in them inside a picture are "..." (`scripts/letters.mjs`).

It also serves the website: what Pixel Reel is (`/`), how to add it to Claude (`/claude`, with
its own address filled in), a page for each of its own example reels to be sent by
(`/watch/<name>`), how to add it to a phone's home screen (`/app`), the press kit, and
privacy, terms and credits. Something shared to it from a phone's Share menu is sent to
`/share`, which the site's own service worker takes on the phone; the service only sends
the browser on to the make-one box. The site lives in
[`site/`](../site) and is described in [docs/site/](site/README.md).

- [Run it](#run-it)
- [Add it to Claude](#add-it-to-claude)
- [The tools](#the-tools)
  - [What Claude is told](#what-claude-is-told)
  - [Ready-made things to ask for](#ready-made-things-to-ask-for)
  - [Pictures timed to the voice](#pictures-timed-to-the-voice)
- [The player in the chat](#the-player-in-the-chat)
- [Other languages](#other-languages)
- [Other narrators](#other-narrators)
- [Speechify's voices](#speechifys-voices)
- [Playing while it records](#playing-while-it-records)
- [Make it right here](#make-it-right-here)
- [The box](#the-box)
- [Limits](#limits)
- [What it keeps, and for how long](#what-it-keeps-and-for-how-long)
- [How it fits together](#how-it-fits-together)

## Run it

You need what `npm run voices` and `npm run video` need: Pocket TTS
([setup](voices.md#record-with-pocket-tts)), ffmpeg, and `npm install`. Then:

```sh
npm run service
```

| Setting | Default | |
| --- | --- | --- |
| `PORT` | `8787` | Where it listens. |
| `PIXELREEL_URL` | `http://localhost:8787` | The address people reach it at, used in the links it gives. |
| `PIXELREEL_DATA` | `.service-data` | The folder it keeps reels in. |
| `PIXELREEL_S3_BUCKET` | none | A bucket to keep reels in instead, with the settings in [deploy.md](deploy.md#keeping-reels-in-a-bucket). |
| `PIXELREEL_PYTHON` | `.venv/bin/python` | The Python with Pocket TTS installed, as for `npm run voices`. |
| `PIXELREEL_LISTED` | off | `1` lets search engines list the website, and tells them in schema.org's form what it is called and which pages play a cartoon ([`service/found.mjs`](../service/found.mjs), where each reel's title and line for a search are too). Off, every page asks them not to. Reels are never listed. |
| `PIXELREEL_INDEXNOW` | off | A key, shown at `/<key>.txt`, by which each release tells Bing and others which pages changed (`npm run tell-search`, docs/deploy.md). |
| `PIXELREEL_LANGUAGES` | none (all six in the image) | Other languages Peter may read, such as `french,spanish`. Off, every reel is in English. See [Other languages](#other-languages). |
| `PIXELREEL_NARRATORS` | none (all five in the image) | Narrators besides Peter that may be asked for, such as `anna,stuart`. Off, Peter reads every reel. See [Other narrators](#other-narrators). Not used with `PIXELREEL_SPEECHIFY_KEY`. |
| `PIXELREEL_SPEECHIFY_KEY` | none | Speechify's API key, a secret ([deploy.md](deploy.md#speechifys-voices-imogen)). Set, Imogen reads every reel, Speechify's other voices are the choice, and Peter reads any reel Speechify cannot. See [Speechify's voices](#speechifys-voices). |
| `PIXELREEL_WARM_VOICE` | on | `0` loads the voice afresh for each reel, instead of once when the service starts. Saves about 1 GB of memory, and makes every reel wait longer. |
| `PIXELREEL_VIDEO_NAME` | on | `0` leaves "Made with Pixel Reel" and the address off the end of every reel's MP4. See [Send it, and the video](#send-it-and-the-video). |
| `PIXELREEL_KEEP_LANGUAGES` | `2` | How many languages besides English the loaded voice holds at once. Each is about 450 MB of memory; fewer means a reel in a language not held waits for its model to load. |
| `PIXELREEL_KEEP_AWAKE` | off | `1` is for a host that stops the processor while no request is open, and is paid for only while one is ([deploy.md](deploy.md#paid-for-only-while-it-works)). While there is work nobody waits for (a reel being written, read or filmed, the voice loading, counts to save), the service keeps one request open to itself at `PIXELREEL_URL`, and ends it when the work is done. |
| `PIXELREEL_PICTURES` | `stage` | `cards` switches the pictures back to the cards alone, exactly as before the stage: what Claude is told, and what `make_reel` and Make it right here take. Reels already made with a stage still play. See [The stage, and switching back](#the-stage-and-switching-back). |
| `PIXELREEL_CRITIC` | on, with the stage and a credential for the Claude API | `0` turns the critic off: nobody looks at a reel's pictures before it is watched. See [The critic](#the-critic). |
| `PIXELREEL_CRITIC_PER_DAY` | `100` | How many reels the critic looks at in a day, which bounds what it costs: under half a US cent a look. |
| `PIXELREEL_CRITIC_MODEL` | `claude-haiku-5-5` | The model that looks, at low effort. Claude Sonnet found a little more, for 25 times the price (the effort lab, 15 Dec 2026). |
| `PIXELREEL_SWAP` | on, with the stage and a credential for the Claude API | `0` leaves a picture that shows something else than its reel's words mean (a trophy labelled "IBF belt", where the bank has the belt) to the critic. See [A wrong picture put right](#a-wrong-picture-put-right). |
| `PIXELREEL_SWAP_PER_DAY` | `1000` | How many reels are looked at for such pictures in a day, which bounds what it costs: about a tenth of a US cent a reel, three quarters of a cent where nobody's reel came in the hour before. |
| `PIXELREEL_SWAP_MODEL` | `claude-haiku-5-5` | The model that looks, at low effort. |
| `PIXELREEL_FACTS` | on, with Make it right here and a credential for the Claude API | `0` turns the fact check off: reels are kept for the next to ask without anybody but their writer having read them. See [The fact check](#the-fact-check). |
| `PIXELREEL_FACTS_PER_DAY` | `1000` | How many reels the fact check reads in a day, which bounds what it costs: about one US cent a reel. Past it, a reel plays as it was written and is kept for nobody else. |
| `PIXELREEL_LINES` | on, with Make it right here and a credential for the Claude API | `0` turns the changing of lines off: whoever makes a reel cannot change a line of it. See [A line changed](#a-line-changed). |
| `PIXELREEL_LINES_PER_DAY` | `2000` | How many lines may be changed in a day, by everybody together, which bounds what it costs: about a fifth of a US cent each. |
| `PIXELREEL_LINES_PER_HOUR` | `60` | How many lines each caller may change in an hour. |
| `PIXELREEL_LINES_MODEL` | `claude-haiku-5-5` | The model that reads a changed line for harm first. Claude Sonnet always has the last word on what it turns away. |
| `PIXELREEL_MATCH` | on, with the stage and a credential for the Claude API | `0` turns the look off: a thing the picture bank has no picture of keeps its plain card even where the bank has the same thing under another name ("flying bee" for its bee), or a fair picture of it ("wyvern" for its dragon). See [bank.md](bank.md), "When the bank has no picture". |
| `PIXELREEL_MATCH_PER_DAY` | `1000` | How many reels the look is made for in a day, which bounds what it costs: about a fifth of a US cent a look. |
| `PIXELREEL_MATCH_MODEL` | `claude-sonnet-5-5` | The model that looks, at low effort. Claude Haiku costs a tenth as much, but one match in six it made showed a near thing (`service/match.mjs`). |
| `PIXELREEL_PICK` | on, with the look | `0` turns the picker off: the look is shown only the pictures named in a thing's own words, so a wyvern finds no dragon. |
| `PIXELREEL_PICK_PER_DAY` | `1000` | How many reels the picker picks for in a day, which bounds what it costs: about a fifth of a US cent a pick. |
| `PIXELREEL_PICK_MODEL` | `claude-haiku-5-5` | The model that picks, from every picture's name, the few that might stand in for a thing (`service/picker.mjs`). |
| `PIXELREEL_HINTS` | on, with the stage and Make it right here | Whoever writes a website reel is told the picture bank's pictures that fit it, by name, chosen by Claude Haiku and the bank's own lookup. `lookup` is the lookup alone, which is free, as is a service without a credential for the Claude API; `0` tells it none. See [bank.md](bank.md), "Told the pictures that fit, before it writes". |
| `PIXELREEL_HINTS_PER_DAY` | `1000` | How many reels Claude Haiku chooses pictures for in a day, which bounds what it costs: about a twentieth of a US cent a reel, three quarters of a cent where nobody's reel came in the hour before. Past it, the lookup alone chooses. |
| `PIXELREEL_HINTS_MODEL` | `claude-haiku-5-5` | The model that chooses, at low effort. |
| `PIXELREEL_HINTS_WAIT_MS` | `1000` | How much longer a writer waits for Claude Haiku's choice once it is ready to write, which its visitor waits too; it takes the names written by then. |
| `PIXELREEL_DRAW` | off | Nothing is drawn while a visitor waits (16 Dec 2026): what the bank lacks goes on the list of pictures wanted (`npm run bank -- wanted`). `1` brings back the drawer as before: what the look does not match is drawn while Peter records, on the service's Claude key, and no picture stands in. See [bank.md](bank.md). |
| `PIXELREEL_DRAW_PER_DAY` | `200` | With `PIXELREEL_DRAW=1`, how many pictures the drawer draws in a day, which bounds what it costs: about 7 US cents a picture. Past it, a missing thing keeps its card until tomorrow. |
| `PIXELREEL_DRAW_MODEL` | `claude-sonnet-5-5` | With `PIXELREEL_DRAW=1`, the model that draws, as hard as `DRAW` in `service/drawer.mjs` says. |
| `PIXELREEL_READY` | off (`1` in the image) | `1` has the service keep the reel of a typed question that is nobody's own for the next to ask it, and say at each start which of the home page's things to try are out of date. Those are made on a Claude Code login with `npm run ready -- make`, never by the service; a kept one is handed out whether this is set or not. Only with Make it right here. See [Things to try, kept ready](#things-to-try-kept-ready). |

It records a few reels side by side ([A rush of visitors](#a-rush-of-visitors)), and carries on
with any waiting after a restart, 30 seconds after it starts, as a deploy wakes it while the copy
before is still making them ([deploy.md](deploy.md)). A reel still being written as a deploy stops that copy is
handed to this one at once, and nobody waiting on it is told (`service/handover.mjs`). Stopping it (Ctrl+C) finishes the jobs in hand first. To put it online, see [deploy.md](deploy.md).

**Peter is kept ready.** Starting Python and loading the voice model takes longer than
speaking several lines, so the service does it once, as soon as it starts
(`service/voice.mjs` runs `scripts/pocket_speak.py --serve`), and each reel's lines are
spoken by that one. By the time Claude has written a reel's scenes, the voice is loaded.
Measured on a development machine with a six-scene reel, the wait fell from about 26
seconds to about 18, and the first line was read after 3 seconds rather than 9. If the
loaded voice cannot start, stops or goes quiet, the lines it did not get to are recorded
the usual way, so no reel is lost to it; the log says so in a line starting `voice:`.

## Add it to Claude

Claude reaches connectors over the internet, so the service needs a public `https://` address
for this: a server of your own, or for a quick try a tunnel to your machine (such as
`cloudflared tunnel --url http://localhost:8787`), with `PIXELREEL_URL` set to that address.

The quickest way is the service's own short address, `/add` (for Pixel Reel,
`pixelreel.pro/add`): it sends the browser straight to Claude's box for adding a connector,
with the name and address filled in, using
[Claude's own link for this](https://claude.com/docs/connectors/building/directory-vs-custom).
The person presses Continue, then Add. It is short enough to say, to type on a phone, or to
print. The connector is added to their account, so it is then there in the desktop app and
on their phone too.

Or by hand: in Claude, open **Customize > Connectors**, add a custom connector, and paste the address
with `/mcp` on the end. It needs no sign-in. Custom connectors work on every Claude plan (the
Free plan allows one). On a Team or Enterprise plan, whoever runs Claude for the firm (an Owner) adds it once, and
everybody there then presses Connect beside it.

It is not in Claude's own connector directory yet. [claude-directory.md](claude-directory.md)
has everything needed to list it there: Anthropic's rules and where Pixel Reel stands on each
(its AI voice is the one big problem), the form filled in, and the pictures for the listing.

Ask for something like *"Make me a pixel reel explaining how to read my gas meter."*, or
paste in a letter and ask for a reel of it. Claude writes the scenes and gives you a link to
the reel. It can be played within seconds, in the chat or at its link, while the rest of the
voice is recorded. In another language that is about half a minute, and with other reels before it,
once its turn comes: Claude is told which.

## The tools

| Tool | Does | Hint |
| --- | --- | --- |
| `reel_format` | The full guide to writing a reel: what makes a good one, every picture and icon, how to draw a sprite, and a finished reel to learn from. | read-only |
| `make_reel` | Checks a reel and starts recording it. Its input is the [reel.json format](scenes.md#a-reel-as-data-reeljson) as a JSON Schema. A reel with problems comes back as a tool error listing every one, for Claude to fix. | |
| `get_reel` | Says whether a reel is waiting, being recorded, ready or failed, with its links and its scenes. Given the link of one of the site's examples (`/watch/<name>`), its scenes to start a new reel from, and the player in the chat plays it (`/watch/<name>/play.json`). | read-only |
| `get_reel_video` | Asks for a ready reel's MP4 and gives its link once it is made. The site's examples have none, and it says so (as `delete_reel` says they cannot be deleted). | |
| `delete_reel` | Deletes a reel, its recordings and its video at once, given the key `make_reel` gave its maker. | destructive |

Results come as plain words for Claude to pass on, and as `structuredContent` (`id`, `state`,
`watch`, `video`, ...) for any other client. Some clients show Claude only the
`structuredContent`, so the plain words are in it too, as `message`.

### What Claude is told

Claude writes a reel from what the connector tells it, so the words are chosen with care, and
tried with real Claude sessions. To try a change, run the service and ask a real Claude:

```sh
echo '{"mcpServers":{"pixelreel":{"type":"http","url":"http://localhost:8787/mcp"}}}' > mcp.json
claude -p "Make me a pixel reel about how to read my gas meter." --mcp-config mcp.json --strict-mcp-config \
  --allowedTools "mcp__pixelreel__reel_format,mcp__pixelreel__make_reel" --output-format stream-json --verbose
```

Read what it wrote, how many tries it took, and what it said to the person afterwards:

- **A reel like the site's own.** `make_reel`'s description, its schema and the guide all ask
  for what the [examples on the site](site/README.md#the-reels-it-plays) are: the answer happening
  in the first scene, never a title card (26 Dec 2026), something that happens in every one after it, in Peter's voice. How long, and how deep, is [below](#how-deep-a-reel-goes).
- **One press where it can be.** The essentials are in `make_reel` itself, so Claude can write
  a good reel without calling `reel_format` first, and a first-timer has one fewer thing to
  allow. A reel that leaves out `"format"` is taken as `pixelreel/1` rather than sent back.
- **The whole guide, in Claude Code too.** Claude Code shows Claude only the start of an answer over 50,000
  characters, unless the tool says how much to show. The guide is about 71,000, so `reel_format` says so (`GUIDE_ROOM`).
- **A short answer.** People who ask for a reel often find reading hard work, so the result
  asks Claude to answer in a line or two with the link, not to list the scenes, and not to
  keep checking: the player and the page wait by themselves.
- **Private things stay private.** A reel of someone's letter leaves out names, addresses and
  account numbers unless they ask, since anyone with the link can watch.
- **What people argue over is told to both sides** (`ARGUED_ADVICE`, 24 Dec 2026): two peoples, a war, faith, politics. Each side has the
  reason it would give first itself, as much room and its own count of its dead; what is settled is said plainly, with no other side
  to it. After a change to those lines, ask it a dozen such questions and have the films read by somebody told to be on each side.
- **Things are named, never drawn.** On a stage Claude says what a thing is in a word or two
  ("bee", "tea bag") and what is special about it in its label. The service hands the reel
  the picture, from the picture bank or drawn then and there ([bank.md](bank.md)). Before the
  bank Claude was told to draw what the library lacked by hand, which took it longer and
  looked worse, and more often it stood a near thing in: a person labelled "Worker bee".
- **Who is real, and what is grave.** Claude, who has read the question, says so in the reel: `real` lists the labels that name somebody the
  world knows, and `tone` is `grave` or `calm` (`GRAVE_ADVICE` in `service/mcp.mjs`). The player's own rules stand behind it, for a reel that
  says nothing ([library.md](library.md#real-people-and-grave-subjects)). A slip in either is left out, not sent back (`tidySaid`). A build from before
  24 Dec 2026 cannot read a reel that says them.
- **No timing to guess.** `make_reel` does not offer the pictures' `start`, `every` and `times`: see below.
- **A change records only what changed.** Asked to change a reel ("make the last scene
  funnier"), Claude sends the whole reel again with `improves` set to the earlier reel's
  id. The lines the two share, word for word, keep their recordings, so only the changed
  lines are read again. It is a new reel with a link of its own; the earlier one stays
  until it is deleted, as someone may have been sent its link. Claude is told so, with its
  name and link, as the new one is made and again as it is deleted, whether or not a line was
  kept: a private letter's reel put in simpler words was deleted and "gone", and the first
  was still up (24 Dec 2026). Only the reel it was given is named, never what that one was
  made from. It works even when the
  change is asked for before the first reel has finished recording.
- **A reel can be changed from another chat.** There, Claude has only the reel's link.
  Every tool that takes a reel takes its id or its link, with the full stop or bracket of the
  sentence it was in, and `get_reel` gives the reel's
  scenes as they were written, so Claude can change them and send them back.

### How deep a reel goes

A reel that answers a question runs 6 to 8 scenes, 110 to 150 spoken words, 45 to 60 seconds
(`AIM` in `service/depth.mjs`), unless whoever asked wants another length, which always wins, or there is truly no
more to say. It gives the answer, then why, step by step, each step making the next happen, one
everyday comparison inside the step it explains, and what follows from it (`QUESTION` in `service/prompts.mjs`). The guide shows
the words of one such reel (`EXAMPLE_ANSWER` in `service/mcp.mjs`). A letter or a page runs no longer.

**What is still there the next day** (24 Dec 2026). A plain step is gone by morning: what people carry home is the answer, what surprised
them, what is like something they know, and what they can do. So the writer looks first for the one true thing about a question that
makes a grown-up say "really?", which must be part of the answer, and ends on something to do that shows it. Over 24 questions, written both
ways and asked about the next day, 42% would tell somebody and not 27%. Anything quoted in those words is copied: one that said "odd" three
times had 21 cartoons of 24 say "Here's the odd part", so after changing them count the openings a batch of reels shares before anything else.

Until 18 December 2026 the guide asked for 5 to 7 scenes and 12 to 25 words in each, and said
nothing of what an answer holds. Muse Ember mostly wrote the least that allows: of 20 ordinary questions, 14 came out
at five scenes and under 71 words, half a minute of facts with nothing joining them.

**The guide gives no total of words to reach.** Told one, Muse Ember counted its words before writing any: its
first scene came 1.2 seconds later and the reel cost half as much again (40 reels each way). Told "usually
seven scenes, each two plain sentences" and that there is no need to count, it is as quick as it was (`USUAL`). `make_reel`'s own
description, which only people's own Claude reads, does give the total.

**A thin one goes back once** (`thinness`, and `writeChecked` in `service/writer.mjs`). Where the website's writer answers a
typed question, in English, with no length asked for, in fewer than 100 words (`THIN_WORDS`), the same writer is told
exactly what the reel lacks (its length, steps that are not joined, no comparison, filler) and asked for a deeper one. Nobody's first
scene waits for it: what was written stays on the reel's page meanwhile, and the whole reel comes about 4 seconds later. The deeper one is
taken only if it says more, so a thin reel is never lost, nor handed to Claude, for being thin. One that was
looked up, or that says today's searches are used up, is left as it is: asked again, its writer would have no pages to add from. The
log says `try: <id> sent back to go deeper`. A saved reel is held to the same check ([When the reel maker changes](#when-the-reel-maker-changes)).
Cards (`PIXELREEL_PICTURES=cards`) keep the old lengths and have no such check.

**A scene that says another's line again goes back too** (`repeats` in `service/depth.mjs`, run by `Reels.write`). On 18 Dec 2026
two reels in seventeen said their first line word for word as their second, which the player reads again from the same recording,
so the reel seemed stuck. Such a reel goes back to its writer once, as any reel with problems does, before its facts are checked,
its pictures found or a line of it read; the log says `try: <id> written again: scene 2: say is word for word what scene 1 says`.
A saved one with such a scene is marked faulty in `MARKS` (none of the live store's had one that day).

**An opening that says nothing goes back once too** (`padding` in `service/depth.mjs`, 18 Dec 2026). Three of five reels
Claude wrote opened on word of what they would do: "How much is the state pension? Here's the figure for this tax
year, and why not everyone gets it.", "You want to know what a first class stamp costs. Here's the answer...", and a
rent letter's "Here's what it says, and what you can do." The guide's own finished reel opened so ("Your gas bill has
come. Here's what it says..."), and now opens on what the bill says. Where the first scene of any English reel the
website writes says what the reel will do ("Here's...", "You want to know", "Let's"), or a question's first sentence is
a question, its writer is told so and asked once to put it right, whether or not it was looked up: it only needs
rewording, not pages. Where it is thin too it is put right as it goes deeper, in the same turn. The one mended is taken
only if it wastes less. The log says `try: <id> sent back for time it wastes, or a day it tells wrong`.

**A date with no year is the next one to come** (`service/dates.mjs`, 23 Dec 2026). A school's note given in December, with
World Book Day on "Thursday 4th March", came back from Muse Ember ending "But remember, those March and February dates have
already passed": every writer is told to say plainly which of a paper's days have gone, and was not told what a date with no
year means. Now it is (`NO_YEAR`), beside what day it is today: with any paper, a photo of one too, and with a question or a
page that names such a date. It has gone only if it was in the last few weeks, as a bill's has that was due on 3 December,
or if the paper shows so: it says so itself, or has a full date of its own, which its other dates go by.

And a reel that still says so goes back to its writer once, in the turn above (`goneTooSoon`). It asks nothing of anybody: it
reads the dates the reel names, and the words it was made from where there are any, and works out the next of each. A weekday
settles the year, as 4 March is a Thursday in 2027 only. It speaks up only where every day meant is nearer ahead than behind, and
no year is named anywhere. Of 890 reels made that day, it questioned that one.

**Nor does a question's answer come round again**, and the comparison is not a scene of its own (18 Dec 2026). Of 25
reels Muse Ember wrote, 15 had a scene starting "It is like..." or "Think of...", nearly always scene 5 or 6, and the
Moon's "384,400 kilometres, or 238,855 miles" came in scenes 1, 6 and 7. The guide asked for a comparison with
"(It is like...)", and its example's sixth line began "It's like a crowd leaving a theatre". Now the comparison is
told inside the step it explains, in words of its own, the example does so, and a question's reel that says a number
from its first sentence again after its second scene is sent back with the rest of what wastes time (`padding`).
Ember also hardly used contractions (14 in 25 reels, against 46 "it is" and "does not"), though the guide asks for
words said aloud: the website's writer is now told to write as people talk, in contractions, in English.

**A question about a thing that changes is shown one changing** (`stillness` in `service/depth.mjs`, 23 Dec 2026). Fingers
were said to wrinkle and never did, and a chameleon turned into the chameleon it was. The guide now asks for
the change in the scene that says why, and for a change of colour by each colour ("green banana" into "brown banana", which the
bank draws from the one picture: [bank.md](bank.md)). A reel that answers such a question (`asksOfChange`: "go brown", "turn into",
"become a frog", "wrinkly", "rust") and shows no change goes back once with the rest of what wastes time, and never
for that alone twice. A change into the same thing counts for nothing. Of 1,182 titles and questions 14 are of this kind.

### Ready-made things to ask for

The connector also offers four prompts (`service/prompts.mjs`), which Claude lists in its own
menu under Pixel Reel, so someone who finds writing hard work can pick one instead of
working out what to type:

| Prompt | Asks for |
| --- | --- |
| A reel about... | A reel explaining whatever they name. |
| A reel of a letter or bill | What a letter, bill or form says, what to do, and by when, with names and account numbers left out. If no letter has been given yet, Claude asks for it. |
| A reel of a document or web page | The few things that matter most in something long: an attached document, or a web page by its address. |
| A reel of this chat | What the conversation worked out, what was decided, and what happens next. |

Where the service has other narrators or languages to offer, every prompt also has a
**voice** box and a **language** box, each of which can be left empty (Peter, English). That
is where someone finds out there is a choice: Claude itself only mentions other voices when
asked.

What is typed in a box is passed on whole, on one line: cut at 600 letters, a long link led
nowhere (24 Dec 2026).

Each is the words a person would say, with what makes a good reel of that kind of thing.
The same advice is in the guide, for someone who asks in their own words.

### Pictures timed to the voice

A list, a row of icons, a flow, a compare, a table or a chat brings its items in one at a time.
Whoever writes the reel cannot know how long Peter will take over a line, so on a guess the
items bunch at the start of a long line, or are still waiting when a short one ends. Once the
voice is recorded, `service/pacing.mjs` sets each such picture's `start` and `every` itself, or its `times`:

- An item whose label Peter says ("Outside", "Under the stairs") arrives just as he says it.
  When he says it is worked out from the words, unless the voice says so itself, as Speechify's do: how far through the line they come, with a
  pause for each comma and full stop. Against the timings set by hand on the site's own reels
  (from the recordings' real word timings) it lands about half a second away on average.
  A figure takes as long as the words it is said in (`src/figures.js`): "3,215" was counted as five
  letters, and what came after one arrived 0.69 seconds early on average with Peter and 0.51 with
  Imogen, by the real word times of 56 recordings, and 0.27 and 0.26 since (24 December 2026).
- Each comes on its own word (`fitTimes`), not on the one even beat that fits them best. Until 24 December 2026 a row of a table could be
  read out and come in seconds later: in 225 reels written for tests, 347 of 625 named items were more than 0.3 seconds from where they
  should be, and 138 came after their word. Now 69 and 16 do: first items that are not kept waiting, and two named almost at once.
- Items he does not name come evenly between the ones he does; with none named they keep an
  even pace. No two come closer than 0.45 seconds, unless the line is too short for that.
- The first item never waits more than a few seconds, and the last is always in before the
  line ends.
- A number is found by its digits as well as by the word it starts with when said, so a
  label or cue of "30 days" finds "thirty days" or "30 days", and "1863" or "£1,200" finds
  the same digits in the line.

A stage's moves are timed the same way, each by its own `cue`, whatever order Claude lists
them in: on 15 December 2026 a clock counting to 1863, listed after a move cued to the last
words of its line, waited for them, though Peter says "1863" first. The order they are listed
in is kept only where the stage draws what is seen from it (`mustFollow` in
`service/pacing.mjs`): nothing happens to a thing before it arrives or after it leaves, walks
and leaves go in turn, a thing's bubbles follow one another, and a wave back follows the one
it answers. Moves that would start within a beat of each other go a beat apart. And where
everything on a stage has still to come, the first of it comes in with the scene if its word
is more than a second and a half away: a reel about autumn leaves showed an empty field for
five of its eight seconds (23 Dec 2026).
A cue that stands in the line word for word starts the move at its first word, small ones and all. Looked for by its telling words alone,
"in one go" was found nowhere, and "get into your property" waited for "property": in 225 reels written for tests, 492 of 2,797 such
cues were lost or began off their first word, 75 of them by half a second or more (24 December 2026).

The timed reel replaces the one that was sent, so the page, the player in the chat, the
video and the picture for link previews all play the same thing.

## The player in the chat

`make_reel` and `get_reel` also point Claude at a player to show inside the chat (an
[MCP App](https://claude.com/docs/connectors/building/mcp-apps/getting-started),
`ui://pixelreel/player.html`), so the reel plays right there, with a link to its own page.

- It is the real player, in one page, plus `service/app-bridge.js`, which speaks the MCP Apps
  protocol to Claude over `postMessage`: it takes `make_reel`'s result, asks the service at
  `/r/<id>/play.json` until the voice is recorded, then starts the player, and tells Claude
  how tall it is.
- Its own words (the buttons, "Press Play", "Recording the voice") are in the reel's
  language: `src/words.js` holds them for each language a reel can be in, `play.json` and
  `make_reel`'s result name the language, and the page is marked as that language for a
  screen reader. They were written without anyone who speaks the languages reading them
  over. A reel's own page (`site/`) has its own words, in English.
- What it is doing is said aloud to someone using a screen reader, once for each thing
  that happens (recording, waiting its turn, could not be made), not again for every line.
  A reel's own page does the same as it waits, and says where it has got to every half a
  minute (`say` in `site/js/watch.js`), while its words in sight go on by the second.
- While it waits it says how far Peter has got ("Peter has read 3 of 7 lines"), with a
  square for each line, lit as it is read. `play.json` carries the count (`recorded`,
  `lines`) while a reel is being recorded, for any page that wants to show it.
- **It does not wait for the last line.** The first line is recorded in a few seconds, and
  Peter records about as fast as the player plays, so the reel starts as soon as he is
  safely ahead and the later lines are handed to the player as they come. Measured with
  the real voice, the reel could be played 4 to 10 seconds after it was made, rather than
  25 to 28. See [Playing while it records](#playing-while-it-records).
- To see it without Claude, run the service and `node scripts/chat-stand-in.mjs`: it makes
  a reel and writes a page that frames the player and speaks the chat's side of the
  protocol. Like Claude, it frames the player in a sandbox under the content security policy
  the MCP Apps spec builds from the player's `_meta.ui.csp`, so a recording the policy would
  stop in a chat is stopped there too (`window.pixelreel.source` in the frame says `clip` while
  Peter is heard). No test can see the player in a page, so look at this after any change to
  `src/main.js` or `service/app-bridge.js`.
- Its content security policy lets it reach the service's own address and nothing else.
- Where a host does not show apps, nothing changes: Claude passes on the link.

## Other languages

**On in the image that runs pixelreel.pro; off from a checkout unless you set it. Still worth a listen by someone who speaks each language.**

Peter's voice comes from Pocket TTS, which also has models for French, German, Spanish,
Italian, Portuguese and Dutch. With `PIXELREEL_LANGUAGES=french,spanish` (say), `make_reel`
gains a `language` field, the guide tells Claude to write every word of such a reel in that
language, and the service records it with that language's model and the same voice. With
it off, Claude is told Peter reads English only, and to say so to someone who asked in
another language.

On the website there is nothing to choose a language with. A reel is in the first language the
visitor's browser prefers that is read here, and one typed in the box ("explain mortgages in French
please") comes before that, as "read by Hugh" comes before the voice chosen on their device. A
language nobody here speaks, or a voice asked for by its kind, is said on the reel's page. The
rule is `service/wishes.mjs`; it is heard first or last, with or without a comma or "please", and "for my class, in French" is French, where
"I have a French test" asks for help and stays English, and beside another word of school ("for my lesson, in French please") its page says how to have it in French; "how do I say hello in French" is about French, and is in English. "Explain my letter in French"
may be either: it is made in English, and its page says how to have it in French.

- Each language is a model of its own, about 220 MB, and it must be to hand: on your
  machine it downloads itself the first time; in the image it has to be built in
  ([deploy.md](deploy.md#other-languages-and-narrators)).
- The English model is kept loaded for good. Another language's model is loaded into the
  same Python the first time a reel is in it, and kept for the next reel in that language.
  It holds two other languages at once unless `PIXELREEL_KEEP_LANGUAGES` says otherwise;
  a third makes the one longest unused give way. Each one held is about 450 MB of memory.
  The log says each time one is loaded, how long it took and what the voice then holds.
- **What has been checked, and what has not.** A line in each of the six languages was
  recorded with Peter's voice and written down again by a speech-to-text model: each was
  heard in the right language, word for word. Two whole French reels that a real Claude
  wrote were recorded too, one of them through the live service: eleven of their thirteen
  lines came back word for word but for a word or two, and none was unintelligible. That
  shows the words can be made out. It does not show how natural it sounds, or whether a
  British voice reading Spanish is one a Spanish speaker would want to listen to. Nobody
  who speaks these languages has listened.
- Words in the pictures use the pixel lettering, which has the accented letters of all six.
- The pictures are timed to the voice by looking for each label's words in the line, which
  works in any of these languages; numbers written in digits are only matched to English
  number words.

## Other narrators

**On in the image that runs pixelreel.pro; off from a checkout unless you set it. Peter is always the narrator unless someone asks for another.**

Pocket TTS has other British voices. With `PIXELREEL_NARRATORS=anna,stuart` (any of `anna`,
`vera`, `stuart`, `charles`, `paul`), `make_reel` gains a `narrator` field, and Claude is
told the person can have one of those if they ask for a different voice. Claude is told not
to offer the choice unprompted: Peter stays the narrator unless someone asks.

- Why it might be wanted: some people follow one voice more easily than another, and some
  would simply rather hear a woman's voice.
- The website offers the same choice: where narrators are on, the part of the home page
  about the voice has a card for each, with a button to hear them say hello
  ([site](site/README.md#who-reads)). It no longer says there is only Peter.
- Each voice is a small file that must be to hand, like a language's model
  ([deploy.md](deploy.md#other-languages-and-narrators)).
- A line was recorded in each of the six voices and written down again by a speech-to-text
  model: every one came back word for word. Nobody has listened to judge how they sound.
- A change to a reel (`improves`) keeps its recordings only when the narrator and the
  language are the same. So it is read by whoever read the earlier one, or was asked to where
  Peter had to stand in, unless another is named or it is in another language (24 Dec 2026:
  before that the usual narrator read it, and every line was recorded again).
- What was asked for and is not so is said as the reel is made, or handed back: a narrator who
  reads English only, one whose voice could not be had, a language left out of a change to a
  reel in another. `get_reel` gives the reel's `language` and `narrator` with its scenes, so
  that it can be sent back as it was.
- The player in the chat names whoever is reading ("Anna has read 3 of 7 lines"). The reel's
  own page on the website still says Peter.

## Speechify's voices

**Off until `PIXELREEL_SPEECHIFY_KEY` is set. Imogen was chosen by ear (16 Dec 2026).**

With Speechify's key, Imogen (Speechify's `imogen_32`, model `simba-3.5`) reads every reel
that nobody chose a voice for, unless one from nearer home does, and the choice is fifty-two more of
Speechify's voices, in twenty-three accents, or Peter, in place of `PIXELREEL_NARRATORS`' (`NARRATORS` and `SPEECHIFY_NARRATORS` in
`service/reels.mjs`). Each line is one request to Speechify's API (`speakSpeechify` in
`scripts/voices.mjs`), about a second each, so a reel's voice is ready far sooner than
Peter's.

- **Peter, when Speechify cannot.** No key, a refusal (its allowance used up: the free plan
  pauses), an error, no answer in 16 seconds for a line, asked for again beside the first asking after 8 (`SPEECHIFY_PATIENCE`), or, since 18 December 2026, a whole reel
  slower than 6 seconds a line, and 30 seconds at the least (`SPEECHIFY_LINE_MS`, `SPEECHIFY_REEL_MS`;
  live, a line takes 0.8 seconds, and a whole reel at most 1.9 a line), and Peter reads the whole reel
  again, every line, so no reel is silent or in two voices (`recordWith`): first the lines nobody has read, as whoever
  is listening while it is made has had the others and waits for the next (`had` in `scripts/voices.mjs`). The log says
  "Speechify could not read it (...), so Peter reads it", and the reel no longer names Imogen.
  A line something in front of its voices stumbled over (a 5xx, a web server's own 403 page, a dropped line) is asked for
  again first, three times within 2.5 seconds (`SPEECHIFY_AGAIN` in `scripts/voices.mjs`): on 23 December 2026 that was about one line in
  twelve, at random, and each was read when asked for again.
- **Once the month's letters are used up, nobody asks for an hour** (30 Dec 2026). Speechify says so with a 402. For an hour Peter then reads from the
  first line (`EMPTY_AWAY_MS`, `Reels.voiceRest`), a kept reel is handed out in the voice it has, and a made reel's line cannot be changed where its
  reader is one of Speechify's; a reel with every line read already keeps its voice. The next reel after that asks once: another 402 is another hour.
  The pages go by something longer, `Reels.voiceEmpty`, true until Speechify has read a line again: the home page and How it works say that only Peter
  can read new reels just now (`rests` in `service/site.mjs`), and whoever is chosen stays chosen. A day after the last no,
  the service asks for itself as it wakes and each hour it is awake, with one short line nobody hears (`Reels.askAgain`), as the month may have begun again: told no, not for another day; with no answer, again within the hour. Both are in the store (`voice/rests.json`), as the service sleeps
  when nobody is on it and would forget. On live that day each reel had asked first, at half a second a time, and none was lost.
- **Those letters are for visitors.** Speechify's account is shared, and a lot read from a computer used up December's. So `scripts/voices.mjs`
  reads nothing with Speechify outside the service unless `PIXELREEL_SPEECHIFY_LEFT` says how many the account's own page shows as left, of how many a
  month (`"900/1000"`), and half a month would still be there afterwards (`keptForVisitors`): each run counts what it uses itself, so look at that page again before the next. The logs cannot say what is left: they know only what the service used.
- **Lines take turns.** Speechify's limits are for the whole account: on its plan (measured 18
  Dec 2026) it takes ten lines at once and then one a second, and each answer says how many more
  it will take now (`ratelimit-remaining`). So every reel the service reads asks for its lines in
  turn, two at once at most, and once Speechify says it has no more room they go one a second
  until it has (`SpeechifyTurns` in `scripts/voices.mjs`). Three reels read side by side all come
  in their own voice, the last of them in about 19 seconds rather than 13: before, each asked as
  soon as it could, they were turned away together and asked again together, and about 1 reel in
  12 gave up and went to Peter, with every reel for a minute after it.
- **Told that too much was asked at once** all the same (429, with how long to wait; by another
  program on the same account, say), it waits that long and up to a second and a half more at
  random, and asks again, for twenty seconds in all and never one wait over ten seconds, rather
  than change the voice.
- **English only.** A reel in another language is Peter's, in that language.
- **What it costs.** Speechify bills by the letter; the line that ends `of speech.` says how
  many it billed for that reel ("Speechify billed 539 characters.", for the 45-second volcano
  reel). Words a change to a reel kept are not billed again.
- **Captions.** Each scene's caption is shown for its whole line, and the pictures are timed to
  the words by `service/pacing.mjs`, as with Peter. Speechify says when each word was said (`speech_marks`, at no
  charge), and that is kept with each recording (`said` in the manifest, `wordTimes` in `src/said.js`), so a picture comes
  in on its word. Worked out from the letters alone, 44 of 175 words of Imogen's were more than a quarter of a second out, the
  worst by nearly a second (24 December 2026).
- **The choice on the website** has a button for each accent, and under them the pressed one's
  voices, Imogen's first and Peter's last among the British. It opens on the accent of whoever reads.
  A choice is kept on the device; one of a narrator no longer offered (Anna, kept from before) gives
  way to whoever reads where nobody is chosen. Claude is told who reads, as for any narrator.
- **Six accents** (18 Dec 2026): British, American, Scottish, Australian, Indian and Nigerian.
  Speechify's list has 127 voices whose own language is English, all priced alike; 37 were tried
  on the same two lines. Those kept were heard back right, every word and number (faster-whisper), and are
  none that Speechify marks as a real person's or a partner's (`label:real-person`,
  `label:partner`): leave those out of any later choice too. Speechify lists nobody Irish or
  Caribbean. An accent is Speechify's own word for a voice or, for Catriona, Hamish and Senga, whom
  it calls only British, what an accent recogniser heard. Two recognisers did not hear Linda or Kim
  as Australian, nor Elijah surely as Nigerian, so those three want an ear.
- **Seventeen more accents** (18 Dec 2026): English read by a woman and a man born to French,
  German, Spanish of Spain and of Mexico, Italian, Portuguese of Brazil and of Portugal, Dutch,
  Polish, Swedish, Russian, Arabic, Turkish, Japanese, Korean, Vietnamese and Filipino. 77 of
  Speechify's voices born to those languages read the same two lines, asked for English. Those
  kept were heard back right, every word and number (faster-whisper `small`), and were heard as
  speaking English from somewhere else: VoxLingua107's language recogniser (`speechbrain/lang-id-voxlingua107-ecapa`), which hears
  Imogen, Hugh, Harper and Dominic as English with 0.95 or more, gave each kept one under 0.65 on at
  least one line (it named their own language for only a few: it hears an accent, not where from),
  and the two English accent recognisers used before heard none surely as a speaker from where
  English is the first language. Merel, Madalena, Thoa, Bayani and Gabi it was least sure of: they
  want an ear.
  Chinese is not among them: its voices, Mandarin and Cantonese, were heard as near-native
  English. None is a voice Speechify marks as a real person's. Asked for English, each reads in a
  milder accent than when not asked, but reads numbers as English does: their names are in
  `SPEECHIFY_LANGUAGE` (`scripts/voices.mjs`). Their names are Speechify's, written in plain letters
  (Ines, Leticia, Yunseul for Yun-seul), but Vladimir, whom Speechify names so and lists as `tikhon`.
- **Nobody Irish, Caribbean, South African, Kenyan or from New Zealand.** Speechify lists none,
  and among the samples of its 124 English voices, an accent recogniser that knows Irish, African
  and South Atlantic English leaned that way only weakly, on three it lists as British or American. Microsoft's Azure has two each for Ireland, South Africa, Kenya and New
  Zealand, none Caribbean (about $15 a million letters, half a million a month free); Amazon's
  Polly one woman each for Ireland, South Africa and New Zealand ($16 a million).
- **A voice from nearer home** (18 Dec 2026). Somebody who has chosen nobody starts with Harper in
  the United States and Canada, Catriona in Scotland, Mihika in India, Linda in Australia and New
  Zealand, Elijah in Nigeria, Ghana, Sierra Leone, Liberia and the Gambia, and Mayumi in the
  Philippines: only where English is a main language, so nobody is read to in English with a French
  accent for being in France (`NEARER` in `site/js/nearer.js`, which the page and the service
  share). Their country is the one chosen in Your country, or the one guessed from their time zone
  (`site/js/place.js`). Anybody's own choice wins,
  and is kept on their device, Imogen too. A kept reel is read afresh in that voice only where it can
  be at once ([Things to try](#things-to-try-kept-ready)).
- **A voice from another language needs telling.** Speechify's voices read every language in their
  own accent, which is how Mihika, whose own is Hindi, is an Indian woman reading English; but
  unless the request says `language`, they read numbers in their own language
  (`SPEECHIFY_LANGUAGE` in `scripts/voices.mjs`).
- **Adding one** takes a line in `NARRATORS` here and in `service/site.mjs`, a hello
  (`reels/voice-<name>`, recorded once, so hearing it costs nothing after) and the credits page.
- **Hugh is second, the man nearest to Peter** (18 Dec 2026). Benjamin, Hugh and Edmund each
  read two of Peter's own lines (`site-peter`), and the recordings were measured, not judged by
  ear. Peter's pitch is 95 Hz; Hugh's 96, Edmund's 97, Benjamin's 79, over three semitones lower
  and the slowest. Hugh and Edmund are as near as each other in the shape of the sound; Hugh is
  the less bright on both lines, and Speechify itself calls him low, deep and fit for audiobooks,
  as Peter's source is, and Edmund high and bright.
- **Not changed yet.** The website's own reels (How it works and the rest) are still Peter's:
  they are recorded in the repository, and remaking them is the owner's choice. A reel kept ready
  in Peter's voice is read by Imogen the first time it is asked for
  ([In whichever voice was chosen](#things-to-try-kept-ready)).

## Playing while it records

A reel used to wait for its last line before anything played. Now:

- **Each line is saved as it is recorded** (`service/reels.mjs`), with a list of the lines
  so far, and how fast they are coming.
- **`play.json` hands out what there is** while the state is `recording`: `reel` (its
  pictures timed to each line's recording, or to a guess at it for a line still to come),
  `clips` (the lines so far), `guesses` (about how long each line still to come will
  last, and `readyIn`, in how many seconds it will be there, where that can be said) and `playable`. A reel that could be played but for pictures still being drawn for
  it (docs/bank.md) has `drawing`, how many, and its page says "Drawing 2 pictures for it.".
- **`playable` is the service's word that a player starting now will not catch Peter up**
  (`service/ahead.mjs`). It walks the scenes: the player reaches each one after the scenes
  before it; Peter has its line ready after the unrecorded lines up to it, at the pace he
  has kept so far and a quarter slower, to be safe, and two seconds more for the page to hear of
  it. If he is overdue with the line in hand, nothing is promised.
- **The player takes late lines** (`src/main.js`): whoever frames it leaves them in
  `window.pixelreelClips` (`{ clips, more, guesses, reel }`) and sends a `pixelreel:clips` event.
  The reel's clock and the marks on its progress bar are set again as each arrives.
- **Read quicker than usual, it still waits for no line** (31 Dec 2026). `playable` reckons a player at the usual
  speed. One set to 1.25x, 1.5x or 2x is read at the quickest of them that comes to no line before its `readyIn`
  (`rateNow` in `site/js/player.js`, `keepsBehind` in `site/js/pace.js`), looked at again as each scene begins and as
  each line arrives, and at the speed chosen once every line is there. Where nobody can say when a line will come, that is the
  usual speed. The key shows the speed chosen, paler until the reel is read at it. The reel starts no later for it.
- **If the player does get to a line that has not come** (someone presses Next, or Peter
  slows down), it waits for it, saying "This line is still being recorded", rather than
  read it in the browser's own voice; the scene then starts from the top with his. Its picture
  waits with it, whole, as before Play (25 Dec 2026).
- **What a scene says, shows and is heard in changes together** (`src/late.js`). The fact check
  may put a line right before it is recorded, or after, and a recording is found by its line's
  words: a player given the new recordings and not the new words read the old ones in the
  device's own voice (23 December 2026). So each look brings the whole reel as it is by then
  (`takeReel` in `site/js/player.js`). The scene being said is heard out as it began, picture
  and all, and is the new one when it is played again, or played on after a pause in the middle of it, or gone back into
  by the bar (`isOld` in both players).
- **What the fact check finds is put in before the critic is waited for** (25 Dec 2026): in a voice
  faster than the check, a line that had been known to be wrong for 12 seconds was still said. Each picture put right goes in as it
  is ready too, and one that the words as they are by then will not play with stays out (`keepPictures`).
- **Whoever heard a line that was wrong is told so, out loud** (25 Dec 2026). Each line put right after it had been read, where
  somebody may have been told something that is not so (`toldAgain` in `service/facts.mjs`: another figure, name or word that says
  something, or the same ones the other way round, never a line that was only broken as English), is read once more as "One thing I
  told you was wrong. You have twenty eight days to pay.", or where all they heard still stands, as "One thing I left out. You owe
  £58.73, and it has to arrive by 8 June." (`src/late.js`). It is a recording of the reel's and no scene of it, in English alone, read
  once the reel is right, by whoever read the rest or by nobody, asked once more
  where they are turned away, and waited for ten seconds at most (`tellAgain` in `service/reels.mjs`). As soon as the
  scene that is being said is over, a player that said the old line says that, with its scene and "Put right" over the picture's
  corner, and goes on from where it was (`again` in `src/player.js`, `saidWrong` in `site/js/player.js`). Played again, the reel is simply right.
  Somebody at the end by then has it in words under the picture until they play it again (`tellAtEnd`).
- **A line with no recording to play is told to the log**, by the reel's id and the scene's
  number, never its words: `unheard: <id> scene 5 of 6 ...`, and then `had no recording to play
  until it was asked for again`, `went unsaid, with its words on the screen` or `was read in the
  device's own voice` (`POST /r/<id>/unheard`). Any of them is a fault worth finding: a reel with
  every line recorded never sends one.
- **A line this device has nothing to play on goes on without its sound** (`unheard` in
  `src/narrator.js`): no speakers, speakers taken away, or a sound that says it plays and stands
  still. It takes as long as it would have, with every word of it under the picture, and the next
  line is tried afresh. Nothing is missing, so the log is not told.

The player in the chat does this, and so does the reel's own page (`/r/<id>`, `site/js/watch.js`):
it opens the player once `play.json` says `playable`, hands it each line as it comes, with the
reel as it is by then (`takeReel` in `site/js/player.js`), and says "This line is still being
recorded" under the picture while a scene waits. So a picture put right since it was opened, by
the look for wrong pictures or the critic, is seen from the next scene on too, never changing
under anybody's eyes; until 23 Dec 2026 whoever watched a reel as it was recorded saw it as it
was first written. Save (`site/js/kept.js`) waits for the last
line (the player's `reelready` event), as a reel kept with lines missing would not play offline,
and then for the service worker that opens it offline to be ready (`opensOffline`, a minute at
most) before it keeps it and says Saved: on a slow phone's first visit that took 22 seconds.

### While it is made

Until it can be played, the reel's own page shows the making in the player's place
(`site/js/making.js`). What was asked is written across the sky, as big as it goes in, and a
light reads along it. The pictures Claude picked for it pop up under it, one after another.
Then a big screen comes down, and each scene is drawn on it as Claude writes it, and sent into
a film strip with a frame for every scene. Under the picture, where its buttons
will be, the steps light up in turn: Read, Write, Voice, Draw, Ready (`STEPS` and `stepOf` in
`site/js/reels.js`). Draw comes after Voice: once every line is recorded, the reel waits for the
critic's last look at its pictures and has them timed to the voice (and, only where
`PIXELREEL_DRAW=1`, for the pictures nobody had, drawn while Peter records).

- **The pictures come in `play.json`, to the reel's page only.** It asks with `?seen=<mark>`
  (empty at first). While the reel is written, the writer reads each scene as soon as it is
  written whole (`scenesSoFar` in `service/try.mjs`), and the service fills its things from
  the bank as the written reel will be filled (`Reels.note`, kept in memory only). Once it is
  written, they come from the reel itself. `pictures` is `{ mark, scenes, drawings }`: each
  scene's title, caption and picture, never what Peter will say. Before there is a scene, which
  takes about 7 seconds, it is `{ mark, scenes: [], things, drawings }`: the names of up to six of
  the pictures Claude Haiku chose for its writer (docs/bank.md, "Told the pictures that fit"), and
  the drawings of those the player has not got (`picksOf` in `service/reels.mjs`). Never the
  lookup's, which share a word with what was asked and may be no more than that: for "How do
  vaccines work?" it found an ox. Never two that share a word, and nobody. They cost a reel
  nothing but the end of an answer already paid for. The words across the sky never leave the
  device: they are what its own tab was asked with (`saidFor` in `site/js/notes.js`). A letter
  pasted in is never written there, nor what anybody else asked: they see the reel's title. A page that already has
  those gets only `{ mark }`. The player in a chat never asks, so it never gets them, and
  nobody gets them once the reel is made.
- **It plays by itself once it can, when it was asked for.** Make it (on the home page and
  beside a reel), Simpler and Shorter mark the reel asked for (`askToPlay`) as they go to its
  page. There it starts by itself, with its sound, once it can be played and the browser lets
  it, and only while the page can be seen and someone is at it: pressed, scrolled or typed in
  during the last minute (`WATCHED_MS` in `site/js/watch.js`; 20 seconds until 16 Dec 2026, which asked
  a visitor who waited as told to press Play), or coming back to its tab.
  Once the page has been out of sight, as when a phone locks, and nobody has pressed anything on it
  since, that is so only of a reel known to be nobody's own trouble (`Moment.returns` in `site/js/quiet.js`),
  and only for five minutes (`BACK_MS`): whoever picks the phone up next may be the person it is about (25 Dec 2026).
  Otherwise it waits with its Play and a soft chime, played only where its sound would have
  been, says it is ready (decided after the 12 Dec 2026 usability test). Chrome lets it, as the press on the page before
  carries over (checked with Chrome's own rule and finger taps). Safari does not carry a press
  over: a press anywhere on the page while it is made lets the sound play (`player.unlock()`).
  Without either, it says "Your reel is ready. Press Play to watch it." as before. Nobody has
  checked this on a real iPhone, which no headless browser can stand in for.

## Send it, and the video

A link sent in WhatsApp shows only a picture, so whoever is sent it has to leave the chat to
watch. Send it, at a made reel's end and under it (`site/js/sendit.js`; "Send this reel" where it was made of somebody's own letter, photo or words, `sendsays` in `service/site.mjs`: beside a bill "it" was taken for the money), sends the reel itself
on a phone: its MP4, with its sound, which plays inside WhatsApp, Telegram or anything else,
and its link in the words with it.

- **Every reel's MP4 is made once its voice is** and nothing more pressing waits
  (`videoAfterVoice` in `service/reels.mjs`, on by default): about half a processor-minute for
  a minute of reel, and about 1 MB for 40 seconds, kept with the reel and deleted with it. No
  reel waits for a video. One somebody asks for (Download video, `get_reel_video`, or Send it
  pressed on a phone that has only the link to send) goes before all that nobody has
  (`requestVideo`; [A rush of visitors](#a-rush-of-visitors)). While it is
  drawn, its status says how much is done (`videoPart`, a tenth at a time), and `play.json`
  gives `videoState` (`none`, `queued`, `making` with `videoPart`, or `failed`) until it is
  made, then `video`, its address.
- **There are two shapes of it** (`FILMS` in `service/reels.mjs`): `video`, 1280 x 1080, for a computer and for
  Claude; and `upright`, 960 x 1706, for a phone held upright, which it fills (`scripts/upright.mjs`). The wide one is a
  strip across the middle of a phone, black over and under it, its words 13 pixels high: of twelve made-up readers sent both,
  each a fresh Claude playing somebody, all twelve put it last (24 Dec 2026). The upright one has the title over the
  picture and the words under it, from 20 pixels to 38 high on a phone, on the scene's own colours: its sky, or its
  wall, goes on up, and its ground goes on down, each made just as dark, or light, as the words need to stand 7 to 1 from
  it (`roomOf`). Nothing is said in the last eighth, where an app lays its own bar. Six of eight readers chose that over
  the same film on the player's navy.
- **One is made for each reel, as before**, in the shape of what the reel was begun on (`ownFilm`, `tall` in its status,
  from the browser's own word for itself): upright on a phone, else wide. The other is made if somebody asks. A phone's
  page asks for the upright one as a reel made at a computer begins to play there (`POST /r/<id>/upright?ahead`), for it to
  be there at the end, where Send it is; as nobody has pressed anything yet, it goes behind all that somebody waits for. If
  the reel ends first, the wide one goes until it is had. Its state is said as the wide one's is: `uprightState`,
  `uprightPart`, then `upright`. A kept reel is filmed upright once, for the first phone it is handed to
  (`Saved.addVideo`), and those waiting behind that one take its film and draw nothing (`#madeMeanwhile`).
- **It begins with its first scene as it ends**, for one frame, whichever its shape: a chat shows a film's first frame until
  somebody presses it, and every scene begins empty, as things come on, so what a friend saw was a night sky.
  A film about somebody's own trouble (`still`) has its end there instead, who made it, as its link and its file's name say no more.
- **It ends by saying what made it, and why to go there**: three and a half seconds after the reel, never over it, of "Made with
  Pixel Reel" (in the reel's language) and "pixelreel.pro", silent and still, as a video sent on
  has lost its link (`drawName` in `site/js/ending.js`; about 30 KB). Over the address is "What do you want explained?" and under
  it "Free to try. No sign-up to start." (`ASK_YOURS`): with the address alone none of ten made-up friends knew it was free, and with
  two lines like these nine did (23 Dec 2026). A film about somebody's own trouble has neither, only who made it. Only the MP4 has it: the player,
  the reel's length as it is said, and its picture are the reel's alone. `PIXELREEL_VIDEO_NAME=0`
  leaves it off, as `npm run video -- --no-name` does. A video made before this keeps its old end.
  A reel that may be played with (`isPlayful`) first has its story wound back on to its reel, over that name: two seconds more
  (`wound`, `site/js/windup.js`), as at the end of its page. Any other ends as it did, still. A kept copy's film has the end it was filmed with.

  ![Three phones at the end of a video. Before: Made with Pixel Reel, and pixelreel.pro in large letters. Now: What do you want explained? over pixelreel.pro, and Free to try. No sign-up to start. under it. The third says the same in French.](site/log/2026-12-29-a-video-sent-on-says-what-to-830b.jpg)

- **On a phone that can share files** (`navigator.canShare` with a file, and a finger for a
  pointer), Send it hands the MP4 to the phone's own way of sending things, named after the
  reel, with "<title>, as a pixel reel. Press Play." and the link. A phone opens that only
  straight after a press, too soon to fetch a file then, so the page fetches the MP4 (`filmHere` in `site/js/video.js` says
  which) before:
  once the reel is made and its visitor is watching (has pressed anything on the page, or
  the reel has begun to play, as a just-made reel does by itself), then every 15 seconds
  while the page is in view until it is made (ten minutes at most), and once more as the
  reel ends. Until the page has it, Send it hands over the link alone, as it does on a phone
  that can share a link but not a file.
- **On a computer**, which has no such way, Send it copies the link at once and opens its
  panel (`#send`, from the right of the screen), headed "Link copied", with the other ways
  on: WhatsApp (`wa.me`, in a tab of its own) and Email, each with the same words and link,
  Download video, a code for a phone's camera (where there is a mouse, as every code on the
  site), Print the pictures (the page's printed sheet, once it is drawn), and Put it on my
  website (below), which closes it and opens that one's own panel. A phone opens
  the panel too where its own way fails, and where the link could not be copied the panel
  says what it is.
- **A reel made before this**, or one whose video could not be made, has none: Download video
  asks for it (`POST /r/<id>/video`, from the website's own page only), says in the panel how
  far it has got, and it is made once and counted against the caller's videos for the hour, as
  `get_reel_video` is.
- The site's own examples (`/watch/<name>`) have no MP4: their pages, and the player that
  opens over a page, keep Copy link.
- **A reel's link names its MP4 for previews** once it is made (`ogVideo` in
  `service/site.mjs`): `og:type` `video.other`, and `og:video` (with `secure_url`, `type`
  `video/mp4`, `width` 1280 and `height` 1080), the reel's picture (`og:image`) its poster. That of a reel made on a phone
  names its upright one, 960 by 1706, until the wide one is made.
  Never before it is made, as an app keeps the first preview it draws. Apple's Messages
  and Discord play such a video in the preview (Apple's
  [link preview note](https://developer.apple.com/library/archive/technotes/tn2444/_index.html)
  asks for exactly this, a direct link to the file). WhatsApp reads only the picture. Telegram
  documents nothing about it: whether it plays has to be seen with a real link in the app.

### Put it on my website

A visitor who had made a reel wanted it on her own website (flow round, 16 Dec 2026, Aisha).
Under a made reel, beside Send it, **Put it on my website** (`site/js/website.js`) copies at
one press a line of HTML for another website's page, and opens a panel (`#website`, Send
it's look) headed "Code copied" with the line to see and Copy it again. It is shown and
hidden with Send it: once the reel can be played. Send it's panel has it too, last of its ways
on (`sendit.js`): on a laptop the button under the reel was a scroll under the box beside it,
and a visitor who made her reel for her business's website looked for it there (flow round
1216f, Rachel).

- **The line** (`embedCode`) is a frame, `<iframe src="<service>/r/<id>/embed">`, in a `<div>`
  as wide as the page's column up to 720 pixels. No script, which many website editors will
  not take: its height is worked out in CSS from its width (`container-type: inline-size`
  and `cqw`, `EMBED_HEIGHT`), as tall as the player at that width at the usual letters, from
  measurements at 260 to 720 across. A browser older than 2023 uses its `height` attribute.
  The `<div>` has a width of its own (`width:100%`, and `contain-intrinsic-width` for a box that
  is as wide as what is in it): in a column that centres what it holds it was 0 wide, over a gap
  640 pixels tall. Never a least width, which sticks out of a thin column. It allows `autoplay`, `fullscreen` and
  `screen-wake-lock` (a phone's screen went dark in the middle of a reel), and is `loading="lazy"`.
  Lines already pasted stay as they were, so think of every browser before changing them.
- **The page in the frame** (`/r/<id>/embed`: `embedPage` in `service/site.mjs`,
  `site/embed.html`, `site/js/embed.js`) is only the player, filling the frame, and "Made
  with Pixel Reel" under it, which opens pixelreel.pro in a tab of its own. It asks for
  `play.json` as a reel's own page does: a reel still being made waits with Reelie under
  "BEING MADE", asking every 5 seconds for half an hour at most, and plays once it is made;
  one deleted says "THIS REEL HAS GONE" (with a 404), aloud too. One that nobody has checked yet
  (`help` in `play.json`) says so before Play, where the page of its own says who to ring as well. The frame cannot scroll, so the
  player measures it (`fitScreen` in `site/js/player.js`): where all of it is taller than the
  frame, only the picture is made smaller; where the frame is taller, the room is under the
  reel's words. Where even the smallest picture does not fit (the browser's letters set very
  large in a narrow frame), it scrolls rather than cutting the buttons off. Nothing else of
  the site wakes there: no counting, no app, no box, no Bottle.
- **One voice at a time.** Several of them on one page are each in a frame of its own, so as one
  begins it tells the others, and they pause (`takeTurns` in `site/js/embed.js`).
- **The site's own reels too** (`/watch/<name>/embed`), with the same page: the press page (`/press`) gives a writer the
  line for What is Pixel Reel?. The page is told where its reel's `play.json` is (`data-at`).
- **Framing.** It is the one page any website may frame: it is sent with `EMBED_POLICY`
  (which has no `frame-ancestors`; a `*` left out a page opened from a file). Every other page keeps `frame-ancestors 'none'`, so no website can
  frame the box, Your reels, or a reel's own page, which may hold its delete key. It loads
  only the service's own files, nothing of Google's, wherever visits are counted.
- **Counted** as `reel_shared` with `method` `website`, when the line was copied.
- Easier reading's choices reach the frame only where the browser lets a frame on another
  website read what pixelreel.pro kept, which most no longer do: there it has the usual
  letters, or the browser's own size.

## Make it right here

**Off unless you switch it on, because every reel it makes is paid for.** (It is on at
pixelreel.pro.)

Someone without Claude cannot use the connector. With this on, the box at the top of the
home page ([/](../site/pages/home.html), `#make`; "Make a reel" in the bar and at the foot
of every page leads to it) makes the reel itself. It is not a form: it is
[the box](#the-box) every reel's page has beside it, alone under the page's big words, as a
chat's is (the site flow report's Direction A, chosen on 11 December 2026). The old
make page's address, `/make`, sends a visitor there (a 301, kept a day, with anything it was
asked, such as `?shared`):

- **Type**, or press the **microphone** and say it, or **paste** anything into the box: a
  link, the transcript of a meeting, some writing, a question. Here it may be as long as a
  piece of writing (60,000 letters). Enter makes the reel (Shift and Enter starts a new
  line), as does **Make it**. Pressing into the box or typing in it while the microphone
  listens stops it, keeping what it heard, so a word heard wrong can be put right.
- **A link** pasted alone into the empty box shows as one line of its site and its page's
  name, not as an address broken over many lines (see [The box](#the-box)). Words written
  after it go with it, as what to ask about it.
- **The paperclip** clips on a photo, a PDF or a Word document: a letter or a bill, chosen (or taken, on a
  phone). It waits in the box over the line, and nothing is made until Make it is
  pressed. One document at a time: another takes its place. Photos go together, up to four, chosen
  at once or one after another: the pages of one letter ([Several photos](#several-photos)).
- **Drop** a link or some writing anywhere on the page and it goes in the box; drop a PDF
  or a picture, or paste a picture into the line, and it is clipped on.
- **Make it** makes one reel from what is in the box: the link, the words and the photo or
  PDF (`POST /try` with `{ notes }`, or `{ notes, file }`; `firstAsk` in
  `service/writer.mjs`). Once the reel is asked for, the box is emptied, so the next reel
  made there is not about this one too; if the reel then cannot be made, its page puts
  what was asked back (`sentFirst` and `settleAsked` in `site/js/notes.js`), ready for Try
  something else. A link by itself, or in a few words (one line, 600 letters at most), is
  read (by Claude's page reader, or [by the service](#a-link-read-by-the-service) for another writer); a link inside some writing is not, and no page is read
  when a file is clipped on, which the box says of a link beside one (`unopenedSays` in `site/js/notes.js`). With a link in the box, a second one pasted into the line
  goes in with the words, so "compare these two" reads both: see
  [Several links](#several-links).
- **Try one**: under the empty box, four things to try, two by two (two on a phone). A
  press puts its words in the box and ticks it, and makes nothing: Make it does. They go,
  with their room, once anything of the visitor's own is in the box.
- **Shared from a phone** (`site/js/shared.js`), a link, some words or a file is made into
  a reel at once, since sharing it was the asking. A page comes as its link, with or without
  its title, and goes as the link alone; anything more is somebody's words, and all of them
  go, the link among them too (`sharedWords`): a letter with an address at its foot is a letter.
  Shared words go in the box, so they are there to press Make it on where their reel cannot be begun, and they are what is
  listened to for who to ring. Whatever was in the box waits to one side meanwhile (`putAside` in `site/js/notes.js`), in its
  tab as well, and is back in it once that reel is begun: the two are never made into one unasked. Where the reel could not be begun the page says that it is kept,
  with a key that puts it back (`ASIDE_SAYS`): in place of what was shared, or beside a photo or a PDF, which it may be a question about.
- **Typing anywhere** on the home page starts the words in the box, and pasting anywhere
  puts them there; a link to the box from the page itself ("Make your own" as the reel to
  watch first ends, "Make your own now" as a reel over the page does) closes what is over
  the page, a full screen too, and puts the keyboard in the box.

Under the box, someone new has one reel to watch first (the pension letter, `FIRST_EXAMPLE`
in `service/site.mjs`), and someone coming back goes straight to the examples (`boot.js` says
which before the page is drawn). **The home page never says what somebody's own reel is called, or
shows its picture**, signed in or not: the next to use a family's tablet, or whoever else is signed
in to the account, would read there what somebody had asked on their own (24 Dec 2026). The way to
them is Your reels, in the bar. The examples follow, and "How it works" leads to `/how`: a building a letter goes down
through, a question answered in each room (docs/site/README.md, "How it works is a building").

The reel it makes is read by whoever was chosen on How it works, and in the language last
chosen on the device, or else the one the browser says its reader prefers (`Accept-Language`),
if Peter reads it here. What was asked is kept with it, so a reel asked for in the box beside
it is told that too (cut to 600 letters).

With this on, "Want one of your own?" on the pages of the site's own reels and in the
player that opens over a page leads to the box ("Make a pixel reel"). Beside a made reel the
box is there already: for whoever made it, it asks more about it ("Ask more about it", with
Make a simpler one and Make a shorter one under it); for whoever was sent it, it makes one of
their own ("Make your own", as the home page's box does), and the reel's end leads to it. Which
is which, only the device knows (it has the reel's key), so `boot.js` says before the page is
drawn and `site.css` shows the one. Until the reel can be played there is nothing to ask more about, and whoever asked
for it sees their question in the box's place, with what the reel will do (`waitSide` in `site/js/notes.js`): their words
stay in the browser, and the service never puts them in the page, as anybody with the link can open it. With it off, "Want one of your own?" is under every reel
too, and leads to adding Pixel Reel to Claude, which is then the only way to make one
(`ownhref` and `owndo` in `service/site.mjs`).

Many apps copy a link with its headline over it ("Share", then "Copy"). The page takes
that as the link (`linkWithTitle` in `site/js/given.js`), so that the page is read:
sent as it came it would be a few lines of writing, and the reel would explain the headline.
What was over it goes in the line (`besideLink` in `site/js/notes.js`), as no rule tells every
question from a headline.

The visitor is taken to the reel's own page straight away, and waits there with something to
watch. The service asks Claude to write the scenes through the Claude API after it has
answered, and the page says what is being done and how far along it is: a sign ("Writing",
then "Recording"), a bar that fills, and one plain sentence ("Writing it: 3 scenes so far.",
then "Pixel Reel is adding the voice: scene 4 of 6."). Claude's reply is read as it is written,
so the page has the reel's name and a count of its scenes long before it is finished. When
the voice is recorded, the reel plays there. If it cannot be made, the page says
why in plain words, and "Try something else" leads back to the box, with the words that were
asked about still in it; when no reel can be made for anyone just then, "Watch one that is
ready" does instead ([When the Claude API turns the service away](#when-the-day-is-full-and-campaign-days)).

Once a reel plays, its page offers it again: **Make a simpler one** and **Make a shorter one**
(wherever the service can write a reel itself, for anyone who has the reel's link). Claude is
given the reel as it was written, since what it was made from was never kept, and writes a
new one: simpler words and smaller ideas, or about half as long. It is a new reel with a
page of its own, and the first stays as it is. The service names it for what it is, from the
first's title, whatever Claude calls it ("Why leap years? Simpler", "Tea: Shorter", "Tea:
Simpler and shorter"; `againTitle` in `service/try.mjs`), so the two are told apart in Your
reels, and its page leads whoever asked for it back to the first, as a next reel's does (`play.json`'s
`follows`, from its status's `again`, which is never part of a chain of notes). It
counts as one of the visitor's reels for the hour, and costs about as much as a reel from a
few words.
Of a letter somebody was sent, or any careful paper, both are told that no day, sum, way out, right or help goes, however short it is to be
(`AGAIN_PAPER` in `service/try.mjs`), and the new reel is held to the first as a letter's is to the letter, what is missing looked for too (`sent` in its status; 25 Dec 2026).

**In the reader's own language.** Where Peter can read more than English
([Other languages](#other-languages)), a reel made in the box is in the language the
browser says its reader prefers, if Peter reads it here, unless one was chosen on the device
before. Claude is told to write every word of it in that language, whatever language the
notes are in; the reel is recorded with that language's model. Nobody chose a language that was
only read off their browser, so while nothing but English can be written (Claude is away, or the box
is paused) it is let go: they are given the reel that is ready, or one written in English
(`guessed` in `service/server.mjs`; 23 December 2026: every phone set to Spanish or German was
refused, a ready reel too). A reel made simpler or
shorter, or made from the notes on another, stays in the language it is in. With no other
language switched on, every reel is in English. (The old make page asked "Read it to me
in"; the box asks nothing.)

**Read by whoever was chosen.** Where other narrators read ([Other narrators](#other-narrators)),
the home page's box says who reads, beside its name, and pressing that opens a panel to hear and
choose another; the cards in the recording room of How it works make the same choice
(`site/js/voice.js` is its one owner), and it is kept on the device. A reel made in the box is read by that narrator: the choice goes with the
request, is checked against the narrators the service offers, and Claude is told who will
read, so that the narrator never says they are Peter. A reel made simpler or shorter, or made
beside another, keeps whoever read that one; one asked for with Ask more about, in the home
page's box, is read by whoever the box says.

**Told what day and time it is, and where the visitor is.** Claude cannot know either, and
a letter's deadline ("you have seventeen days left"), "how many days until Christmas", "what time
is it in Tokyo?", or which law, office or price is meant all need them. So every request ends with them
(`whenAndWhere` in `service/writer.mjs`), after any file, whatever was given and whether or
not it may search:

- a country: "(Today is Saturday, 12 December 2026, 04:00 in the visitor's time zone, America/Los_Angeles. Where the visitor is: United States. If
  the answer differs between its parts, such as its nations or states, answer for most of it
  and name the main difference in one short line at most.)";
- one of the UK's nations: "(Today is Saturday, 12 December 2026, 12:00 in the visitor's time zone, Europe/London. Where the visitor is:
  Scotland, in the UK.)";
- nowhere known: "(Today is Saturday, 12 December 2026, 12:00 UK time. Answer generally, for anyone in any
  country.)". Never that where they are is not known: told so, Claude may say so in the reel.
  Told only to answer generally, it answered for the UK.

The day and the time (since 18 Dec 2026: before, Claude said it could not see a clock) are the visitor's, in their own time zone where it is known, else Britain's, said as
UK time. Both are in the request, never in what the website tells Claude, so what every reel is told stays the same, and a
question that asks the time or the day is never kept for the next to ask (`timeless` in `service/saved.mjs`). And a
question about now searches the web from their country, and nation, and time zone (the
search's `user_location`; none where nothing is known).

Where they are comes from the page, at no cost and with no question to Claude
(`site/js/place.js`): the country they chose in Your country, at the foot of every page and with the voices
(kept on the device as `pixelreel-place`: a country's two letters, `GB-ENG`, `GB-SCT`,
`GB-WLS` or `GB-NIR` for one of the UK's nations, or `anywhere`), else a guess from the
browser's time zone (`site/js/zones.js`, made from the time zone database by `npm run zones`)
and then its language (`en-US`). The page sends both as `x-reel-place` and `x-reel-zone`
with every `/try`, and the service checks them (`whereOf` in `service/try.mjs`): a place it
does not know is guessed again from the zone and `accept-language`. A page of the website
that sends no `x-reel-place` at all is running scripts from before Your country (a tab left
open across that deploy, or a copy a browser kept), so it is answered 409, "Pixel Reel has
changed since this page was opened. Reload the page, then ask again." (`RELOAD_SAYS` in
`site/js/given.js`), shown in its box, and nothing is made: guessed instead, a reel
answered for the UK after Spain had been chosen in another page (16 Dec 2026). The browser button sends
neither, as it promises to send only the page's address (`extension/store/listing.md`), so
its reels go by the language its browser asks for (`en-US` is the US, `fr` nowhere). The service on Cloud
Run is given no country of its own: a free location header there needs a load balancer,
which is paid for, so none is read. A reel made in Claude is written by the person's own
Claude, which knows more of where they are than any guess, so `make_reel` takes no country.

Before (16 December 2026, "What do I do if I need to find a birth certificate and I can't
find it?" asked from the US), the reel told an American to use GOV.UK, ScotlandsPeople or
nidirect. Now, written on a Claude Code login: England's names the General Register Office on
GOV.UK; Scotland's any registration office there and ScotlandsPeople; the US's the vital
records office of the state they were born in, through usa.gov; and nowhere known's the
register office where the birth was registered, with not a word of where the visitor is. They go in the request, not in what the website tells Claude
(`instructions`), as any change to that puts the things to try out of date until they are made
again ([Things to try, kept ready](#things-to-try-kept-ready)): in it they would be out of date
every day. Before (12 December 2026, a photo of a parking notice and "how many days have I got
left?"), Claude could only say "Count from today to see what you've got left."

**American English for a visitor in the US** (18 Dec 2026). Every English reel is told British spelling and
words, unless its request asks for American English, which the request of a visitor whose place is the US does
(`spellingOf` in `service/writer.mjs`), whoever reads it, and as it is put right too: "Write this reel in American
English, whoever reads it: American spelling ("color", "center", "favorite") and the words Americans use...". Before,
an American who chose an American voice read "centre", "veg", "queuing for a bus" and "athletics track" in reels that
gave pounds and Fahrenheit (6 of 9 reels, 18 Dec 2026). It is in the request, beside where they are, for the same
reason. Such a reel is never kept for everyone, nor is one kept for everyone given to them (`american` in
`service/reach.mjs`, [Which saved reel somebody is given](#which-saved-reel-somebody-is-given)). Everywhere else
stays British, Canada and Australia too; the things to try are British wherever they are pressed.

**Your reels.** `/yours` lists the reels a visitor has made here, and the home page their
four newest under the box, so that they can find them again, call them what they like, and
delete them (on `/yours`). The list is kept
in the visitor's own browser, and where there are accounts as [The front door](#the-front-door) says. When a reel is begun, `/try`
gives back a `key` with its id, which the service keeps only the hash of; `DELETE /r/<id>`
with that key (`x-reel-key`) deletes the reel, its recordings and its video at once. During a
release two copies of the service run, and the one that is asked does not tell the other, which may
be drawing that very video: what a job puts in a reel that has gone is taken away as the job ends
(`Reels.afterDeleted`), and the new copy deletes again whatever was deleted through it before the
old one had gone (`Reels.wake`). Until 24 Dec 2026 such a video stayed in the store for good, though no
page could show it. Having
a reel's link is enough to watch it, never to delete it. The connector keeps the same rule:
`make_reel` gives Claude the reel's key (once, in its result), and `delete_reel` takes it. Another chat
has no key, and a real Claude there never calls the tool, so the tool's own description says where the reel can be
deleted: the chat it was made in, Your reels, or by an email. It says so again if a wrong key is sent.
Reels made through the connector before 5 Dec 2026 have no key, so nobody can delete one through
the service: only by removing its folder from the store.

What can be known before Claude is asked is said under the panel's button, before the
visitor leaves the page: a file Pixel Reel cannot read, too much of it, a PDF too long to
read, too many reels in the last hour.

For a page that is waiting, `/r/<id>/play.json` gives the reel's `state` (`writing`, then
`queued`, `recording` and `ready`, or `failed` with an `error`) and how far it has got:
`written` (scenes so far, with the reel's `title` once Claude has written it) while it is
being written, `ahead` (reels that have their voice before it) while it is queued, and `recorded` of `lines` while
Peter records, with `readyIn`, in how many seconds it can be played, where the service can say:
before the first line, how long the last few reels' first lines took less the wait so far
(`Reels.firstLineIn`, kept in memory only), and after it, by the recorder's pace
(`secondsToStart` in `service/ahead.mjs`). The page counts that time down by its own clock and
takes a new one only where it is sooner, so what it says never goes back up; once it has run
out it says "Not long now." until the reel can be played (`steadyReady` in `site/js/reels.js`).
How far the writing has got is kept in memory only (`Reels.note`).
A reel that was still being written when the service restarted is marked `failed`, since
nothing would ever finish it: by the copy that was writing it, if it is told to stop (it waits
8 seconds for it, then gives its visitor their go back), else by the next, once that copy has
surely gone (`Reels.wake`), which gives their go back too.

Once it is written, `play.json` also says what its end shows under its last picture (`endOf`
in `site/js/reels.js`, written by `fitEnd` in `site/js/player.js`), in place of "That is your
reel" alone, which every fresh reader called plain (flow round 1216c): `taught`, the one thing
it teaches, a sentence of six short words that the writer adds beside `topic` (stage
pictures only, so the cards are told as before; one over 80 letters is left out), and `from`,
what it was made from, which the service knows without Claude (`fromOf` in
`service/writer.mjs`): `{ what: 'question' }`, `{ what: 'page', sites }` (the websites only,
never the address), `document`, `picture` or `writing`, never the visitor's own words. Words in
the home page's box that are more than a few (`fewWords`: past 600 letters, or on more than one
line, which only a paste puts there, as Enter makes the reel) are writing, not a question, and so are fewer that their writer says are somebody's own (`own`, below): a
small business's own web page pasted in ended "Your answer: Book online, pay after the clean."
(flow round 1216f). The page
says it to whoever is looking ("From your document.", or "From a document." to whoever was
sent it), and a reel that looked something up is from the sites its search gave (`checked`).
A question's reel says what it taught as its answer instead: "Your answer:" in front of it
("The answer:" to whoever was sent it), and no "From your question." after it, which a fresh
reader took for a label left over (flow round 1216d). A reel made again is from what the first
was; a kept-ready reel handed out is from a question and says what it taught where its copy
was made after this. Each is kept in the reel's status (`taught`, `from`). The end says all of
it where it fits in the room the reel's words keep, else what it taught with "Your answer:",
else what it taught, else where it is from, so nothing under the picture moves.

**What it was asked for and cannot do yet is said under the reel**, to whoever made it only (23 Dec 2026). A picture given is read,
never shown, so a shop that clipped its logo on and typed "Use my logo" had a good reel with no logo and no word of it, and
pressed again. Where a few words ask for their own logo in the reel (`cannotDo` in `service/try.mjs`, a rule, asking Claude nothing;
never where they ask about a logo, nor in writing pasted in), its status keeps `cannot: 'logo'`, and its page says "Your logo is not in
it. Logos cannot go in yet.", the first line under the reel, from the moment it is asked for (`watch.js`).

| Setting | Default | |
| --- | --- | --- |
| `PIXELREEL_TRY` | off | `1` switches it on. It also needs a credential for the Claude API, such as `ANTHROPIC_API_KEY`. |
| `PIXELREEL_TRY_MODEL` | `claude-sonnet-5-5` | The model that writes. `claude-sonnet-5-6` costs the same a token and is [the one to use with Claude first](#claude-first). `claude-opus-5-5` costs twice as much, `claude-haiku-5-5` a twentieth. |
| `PIXELREEL_TRY_EFFORT` | `low` | How hard the model thinks: `low`, `medium` or `high`. |
| `PIXELREEL_WRITER` | `claude` | `openrouter:meta/muse-ember-1.1` has Muse Ember write what it may, through OpenRouter, and Claude the rest. See [Another writer: Muse Ember](#another-writer-muse-ember). |
| `PIXELREEL_FIRST` | none | `claude` has Claude write first, the news too, and the writer `PIXELREEL_WRITER` names only what Claude cannot, and keeps Claude's words to hand for an hour. With no such writer it does nothing. See [Claude first](#claude-first). |
| `PIXELREEL_REFRESH_HOURS` | `4` | Where Claude writes first, how many hours after a reel its words are kept to hand while the site is in use. `0` turns it off. See [Kept through a quiet hour](#kept-through-a-quiet-hour). |
| `PIXELREEL_LINKS` | none | `claude` gives every link back to Claude, which opens the page itself. Unset, the service reads a link for the writer `PIXELREEL_WRITER` names; with no such writer it does nothing. See [A link, read by the service](#a-link-read-by-the-service). |
| `PIXELREEL_FILES` | none | `claude` gives every photo, PDF and Word document back to Claude. Unset, the writer `PIXELREEL_WRITER` names has them first; with no such writer it does nothing. See [Photos, documents and pasted letters](#photos-documents-and-pasted-letters). |
| `PIXELREEL_NOW` | none | `claude` gives every question about today or lately back to Claude, which searches for itself. Unset, it is looked up for the writer `PIXELREEL_WRITER` names; with no such writer it does nothing. See [A question about now, looked up for another writer](#a-question-about-now-looked-up-for-another-writer). |
| `PIXELREEL_OPENROUTER_KEY` | none | OpenRouter's key, for `PIXELREEL_WRITER`: a secret, never in the code or the log. |
| `PIXELREEL_WRITER_EFFORT` | `low` | How hard the other writer thinks. |
| `PIXELREEL_CLAUDE_TOPICS` | none | Topics Claude writes instead of the other writer, with commas, such as `health`: a reel the other files under one is handed to Claude. |
| `PIXELREEL_TRIES_PER_HOUR` | `5` | How many each visitor (by connection: an IPv4 address, or an IPv6 /64) may make in an hour. With the front door on it holds free accounts and the browser's button only ([The front door](#the-front-door)). |
| `PIXELREEL_TRIES_PER_DAY` | `30` | How many everyone may make in a day. This is the cap on what it can cost, until [the front door](#the-front-door) is on with a safety stop (`PIXELREEL_STOP`): then the day's money is, and there is no count unless one is set here. |
| `PIXELREEL_CAMPAIGN_DAYS` | none | Days with an advert running, when the day's number is `PIXELREEL_CAMPAIGN_TRIES_PER_DAY` instead: `2026-12-20`, `2026-12-20..2026-12-22`, or several of either with commas. Days in UTC, as the day book's. See [When the day is full, and campaign days](#when-the-day-is-full-and-campaign-days). |
| `PIXELREEL_CAMPAIGN_TRIES_PER_DAY` | none | How many everyone may make on each of those days. With neither set, every day is `PIXELREEL_TRIES_PER_DAY`'s. |
| `PIXELREEL_SEARCHES_PER_DAY` | `100` | How many web searches everyone's reels may make in a day, Claude's and the other writer's together, at about a cent each at most; `0` for none. See [A question about now](#a-question-about-now-web-search). |

Any limit here or above set to `0` is none: `PIXELREEL_TRIES_PER_DAY=0` stops new reels for everybody at once, on a campaign
day too, while the reels kept ready still play. One that is not a number is left as it was, and the log says so (`limitSet` in
`service/limits.mjs`; read as "not set", a 0 meant to stop new reels let in the usual 30: launch day F4, 23 Dec 2026).

What a visitor may give, and how much of it:

| | The most | |
| --- | --- | --- |
| A link or a few words | 600 letters | A link is read by Claude, once, up to 10,000 tokens of the page: about 7,000 words. Up to three links are read, less of each: see [Several links](#several-links). |
| Writing | 60,000 letters | About 10,000 words: a long article. |
| A PDF | 10 MB, and 50,000 tokens | Counted with the Claude API's token counter, which is free, before Claude reads a page of it. That is about 25 pages. |
| A Word document (.docx) | 10 MB, and 60,000 letters of words | Its words are read by the service (`service/docx.mjs`) and taken as writing is, so the most is the same, with any notes given with it counted in. |
| A picture | 5 MB | JPEG, PNG, GIF or WebP. The page makes a phone's photo smaller before sending it (2,000 pixels along its longest side, or, for a long screenshot, 1,400 across). A long one is cut into pieces to be read: see [A long picture](#a-long-picture). Up to four go in together, as [the pages of one letter](#several-photos). |

A file is known by how it begins, never by its name or what the browser says it is. Anything
else is turned away in plain words, by what the browser says it is or its name
(`otherSays` in `site/js/given.js`): a recording is asked for its transcript, a video too, a
Word file that cannot be opened (an old .doc, or one locked with a password) for its words
pasted or saved as a PDF, a spreadsheet for the part that matters
pasted, and anything else to be saved as a PDF.

**A Word document** is read on the service, for nothing: a .docx is a zip of XML, and Node's
own zlib unpacks its main part, no more than 20 MB of it (`UNPACKED_MAX`), so a small file
that would unpack to gigabytes is turned away first, and the package's lists of its parts no
more than 1 MB (`LIST_MAX`). It is read while every other visitor waits, so its XML is read
once from start to end (`piecesOf`), never by a pattern that may look to the end from each
"<", and reading that takes longer than a quarter of a second (`READ_MS`) is stopped and the
document turned away as too much: a long letter takes a few milliseconds. A spreadsheet or slides are zips too, and
are told apart by what the package says its main part is. Its words are read a line to a
paragraph, a list's items begun with a dash, a table's rows a line each with its cells between
bars, each under its own heading where some are merged, tracked changes as the document now reads,
the boxes ticked and the entries chosen in a form, and signs by the font they are from (`SIGNS`: only
those that are sure; any other that stands between words is said to be a sign that could not be read, as a
dose or a sum may turn on it, but for one before a number to ring). A dash typed before a sum in a table is
read as a minus only where its row says it is money off or already paid, or the table's first row names a
statement's columns (`tableLines` in `site/js/pagewords.js`). What stands at the top and the foot of its pages, and its notes, are given round its
words and marked as that, up to 2,000 letters of each. Hidden text is left out, and so is what is in
a picture, but where a big one stands is said, and whoever writes the reel is told to say that it was
not read. Given by itself it is then exactly some writing (`{ kind: 'text' }`); clipped to
notes it is shown to Claude as a plain-text document before them, and, like any file, means
no page is read and nothing is searched. One of pictures alone, or locked with a password, is
turned away with "Save it as a PDF". An old .doc is not read. Measured on 12 December 2026:
a one-page rent letter with a question took 7,984 tokens in and 1,132 out (about 3.6 cents). The numbers of its
lists are kept in a file of their own (`word/numbering.xml`), and are put back as Word shows them, or
as dashes where they cannot be read; a chart, as a photo, is said to stand where it stands.

**What it costs.** With `claude-sonnet-5-5` ($2 and $10 a million tokens in and out):

| A reel from | Tokens in | Tokens out | Cost | |
| --- | --- | --- | --- | --- |
| A few words, or a question | 10,670 | 1,170 to 1,560 | 3.4 cents | **Measured** on the live site on 12 December 2026, from the service's log: eight reels, 10,668 to 10,671 tokens in. About 3,000 of that is the web search tool, offered to every question since that evening whether or not Claude uses it; before, the same reels took about 7,640 in, 2.8 cents. (On 22 November, before the stage, "why the sky is blue" took 3,294 in, 1.5 cents.) |
| A question about now | 28,400 to 30,200 | 1,100 to 1,580 | 8 cents | **Measured** on 12 December 2026: "today's football scores", 29,935 in and 1,301 out, one web search (1 cent of it), ten seconds to write; and three more on the live site that evening. |
| A link | 20,400 to 30,300 | 1,400 to 1,800 | 5.5 to 8 cents | **Measured** on the live site, five reels from 5 to 12 December 2026. A page that cannot be read still costs about 3.6 cents (17,513 in, 105 out, 12 December). |
| Two links | 27,715 | 1,433 | 7 cents | **Measured** on 12 December 2026: two GOV.UK guides (a first provisional driving licence, and renewing one) and "Compare these two: what is different?", both pages read, seven scenes. |
| A photo | 8,600 | 1,100 to 1,700 | 3 cents | **Measured** twice on 12 December 2026, with the service's own writer and the real key: a photo of a one-page letter and a question about it, 8,566 and 8,618 in. |
| A reel made simpler or shorter | 8,900 to 9,200 | 1,600 to 1,700 | 3.5 cents | **Measured** on the live site, 11 and 12 December 2026. |
| A PDF | at most 50,000 | about 1,500 | at most 12 cents | An estimate. The PDF itself is counted before it is read, with everything else Claude is sent, and turned away over 50,000 tokens. |
| A reel written wrongly, sent back once | 8,700 to 9,300 | 1,100 to 1,900 | about 3 cents more | **Measured** on the live site: 9 of the 52 reels written from 5 to 12 December 2026 were sent back once to be put right (`try: <id> written again` in the log), most for a walk to where somebody already stands. Since 15 December the service mends such slips itself (below): of 21 reels written by the real writer that day, 8 would have been sent back before, and 1 was after. |

A link costs more than its page is long, for two reasons that the first real reels showed:

- **The page is paid for more than once.** Claude reads it, then reads it again each time
  it carries on after fetching it. So Claude now reads up to 10,000 tokens of a page, not
  20,000 (`PAGE_TOKENS` in `service/writer.mjs`).
- **The page reader itself costs tokens on every pass.** Counted with the token counter,
  which is free: a request with no page reader is 2,868 tokens; with the plain reader
  (`web_fetch_20250910`) it is 3,914; with the newer one that has Claude write code to sift
  the page (`web_fetch_20260209`), 7,411, and it takes a pass more. A link whose page would
  not load took 23,939 tokens, about 5 cents, and came to nothing. A reel reads each page
  once, so it now uses the plain reader (`PAGE_READER`). Counted again on 12 December 2026,
  now that Claude is told far more (the stage), the same request is 7,434 tokens with no
  tool, 8,480 with the plain page reader and 10,243 with web search.

At 30 a day, the most it can cost is about $3.60 a day if every one is a long PDF, and about
$2.40 if every one is a link, plus about 3 cents for each that is sent back to be put right,
and the recording (see [deploy.md](deploy.md#what-it-costs)). A link to a PDF is not counted
first, so it can cost more: one of 14 pages took 41,114 tokens in, 9.7 cents (12 December
2026). On a campaign day it is the campaign's number times as much: at 200, about $24 if
every one is a long PDF, about $16 if every one is a link.

### Another writer: Muse Ember

Since 17 December 2026, Meta's Muse Ember 1.1 can write the website's reels in Claude's place,
for about a fortieth of the cost and a first scene sooner, where `PIXELREEL_WRITER` says so
(chosen after a blind ranking in which its reels came out level with Claude Sonnet's). Unset, or `claude`, Claude writes every reel exactly as before: that is the one step
back. Claude Sonnet still draws, Claude Haiku still checks the pictures and matches things to the
bank, and the service's own checks, layout mend and pacing are the same whoever writes.

It is reached through OpenRouter (`service/openrouter.mjs`), which answers the one call the writer
makes of the Claude API in the same shape, so `createWriter` asks it as it asks Claude, told the
same words but for searching (below). Every request asks OpenRouter for zero data retention and no
data collection, and names the one host it may go to, with no other to fall back on (`PRIVATE`,
`HOSTS`): for Muse Ember that is Google's (Vertex), which keeps nothing as a matter of course,
but may keep words its safety checks flag for up to 90 days to look into abuse, and never trains
on them. Meta's own host for it is not zero data retention, so it is never used. Where Google
will not take a request, it fails, and Claude writes the reel. Where the setting is
on, the privacy page names the companies (OpenRouter and Google) and the 90 days, not the model
(`writersSaid` in `service/site.mjs`). How it works,
like the examples' own pages, says only that "an AI" writes a reel, which is true whoever writes it.

**Who writes which reel** (`otherMay`, `eitherWriter` and `writeChecked` in `service/writer.mjs`):

- **Muse Ember** writes a reel from words alone, in English: a question, notes typed, spoken or
  pasted, some writing, a reel to write again simpler or shorter, or the next in a chain; and, since
  17 December 2026, from a link, whose page the service reads for it ([below](#a-link-read-by-the-service));
  and, since 18 December 2026, from a photo, a PDF or a Word document ([below](#photos-documents-and-pasted-letters)).
- **Claude** writes everything else: a page or a PDF the service cannot read, a paper about somebody's
  health, money or rights, given as a file or pasted in, and a reel in another language (Muse Ember was
  only tried in English).
- **Claude takes over** any reel Muse Ember gives up, and starts it again: an error of any kind,
  a reply that cannot be read even once sent back, a reel still wrong once sent back to be put
  right, a reply saying it cannot write it, no first whole scene within 12 seconds
  (`FIRST_SCENE_MS`), and, since 18 December 2026, no next whole scene within 15 seconds of the one
  before (`SCENE_GAP_MS`: a host that stops sending part of the way through, the connection held open,
  had the visitor watch two scenes for 90 seconds, the request's own limit); either way its request is
  stopped. A question about now is
  [looked up for it](#a-question-about-now-looked-up-for-another-writer), and Claude's where that cannot be
  done. What the reel's page showed of Muse Ember's scenes
  is forgotten (`Reels.unnote`), so the wait starts again with Claude's.
- **Claude itself** is waited for 30 seconds for its first whole scene (`CLAUDE_FIRST_SCENE_MS`, through any page
  it reads and search it makes; healthy, it writes a whole reel in 6 to 10 seconds, its first scene about 7 seconds
  after it was asked with a web search or a page to read) and 20 for each after it
  (`CLAUDE_SCENE_GAP_MS`), then the reel fails, saying "Claude could not be reached. Try again in a minute.", and
  the visitor's reel is given back; it is not asked again. Since 18 December 2026: before, a stuck Claude kept the
  visitor watching "Writing it" for over four minutes (its API's own limit of two minutes, tried twice). This holds
  where Claude writes every reel too.
- **A topic Claude should write**, named in `PIXELREEL_CLAUDE_TOPICS` (one of the
  day book's `TOPICS`, such as `health`): a reel Muse Ember files under it is handed to Claude,
  which costs its first reply (about a tenth of a cent) and a few seconds more. None is named
  unless it is set.
- **After OpenRouter turns the key away** (401, 402 or 403: refused, or its spending limit
  reached), Claude writes every reel for 15 minutes (`REST_MS`), then Muse Ember is tried again.

**What it costs, and the cap.** OpenRouter bills each reply, and says what it billed, which the
log gives (`try: notes, 5100 tokens in, 900 out, billed 0.08 cents (meta/muse-ember-1.1 at
Google)`). OpenRouter's own limit on the key is the cap on what Muse Ember can cost: once it is
reached, every request is turned away, and Claude writes (above), still under
`PIXELREEL_TRIES_PER_DAY`. Every reel's line in the day book says who wrote it, what writing it
cost (every writer's replies for it, Claude's at list price with what was kept to hand), and who
gave it up first and why (`writer`: `{ model, cents, from }`); the day's summary says how many each
wrote, and what the writing cost. Nothing Muse Ember is told is kept to hand between reels as
Claude's words are (OpenRouter caches by itself where the host does).

**Trying it.** `npm run bench -- write <run> --writer openrouter:meta/muse-ember-1.1 --login`
writes the bench's topics as the service would, Muse Ember first and Claude (on a Claude Code login)
for what it gives up, and keeps who wrote each, its first-scene wait and its cost; `--topics
<dir>` takes another folder of topics. The key comes from `PIXELREEL_OPENROUTER_KEY`, or
`~/.config/openrouter/key` on the machine running it. `npm run ready -- make` makes the things to try
with the same writers, the key from that file (the live service's is a secret).

### Claude first

`PIXELREEL_FIRST=claude` turns the two round (`first` in `eitherWriter`, `service/writer.mjs`). Unset, as it is
until somebody sets it, nothing is any different: the same requests, to the byte, to both.

- **Claude Sonnet** writes every reel Muse Ember would have, and those it writes already.
- **A question about now** is looked up here for Claude, [as it is for Muse Ember](#a-question-about-now-looked-up-for-another-writer).
  Claude is asked with the request (`NOW_FIRST`, `SEARCH_FOR`) to answer one with what to search for, about half a US cent
  with the everyday words found kept; it is given the pages and writes the reel. What goes for a reel of the latest is said with that request
  too, not in what Claude is always told: a second set of those words, wanted so seldom, is never found kept, and cost 7 to 11
  US cents each time. Where it could not be looked up here, or is about health, money or rights (nothing about those is sent to the search
  company here, as before), Claude searches for itself.
- **Muse Ember also takes over whatever goes wrong**: the Claude API too busy, out of reach or slow (no first
  whole scene in 30 seconds), a reply that cannot be read, a reel still wrong once sent back. If Muse Ember cannot
  write it either, Claude is asked once more. The log says each time (`try: ... handed from claude-sonnet-5-5 to
  meta/muse-ember-1.1: ...`).
- **While the Claude API turns the service itself away** (its key refused, no credit left) Muse Ember writes
  first for ten minutes at a time (`AWAY_MS`), as if this were unset, and the log says so (`try: Claude is away for 10
  minutes`). The visitor who finds it out has their reel all the same. What only Claude may write, a paper about
  somebody's health, money or rights and a reel in another language, is turned away then, as it is without this setting.
- **What Claude read and would not write** is never offered to Muse Ember (`wont` in `TryError`).
- **A link** is read here for Claude too, and it is given the page's words. Its own page reader costs several times as much, and is
  used only for a page that cannot be read here.
- **A paper about health, money or rights**: nobody has said which it is by the time Claude writes it, so Claude says so with the
  reel (`"careful"`, `CAREFUL_SAID`), and what is made from that reel is held to it as before.

**Its words are kept to hand for an hour**, not five minutes ([below](#what-claude-is-told-kept-to-hand)), which is what makes it
affordable. One set of words does for nearly every reel, so it is wanted as the critic's is: on the live site's own gaps, kept afresh one
time in seven, not one in two. Each reel starts the hour again, which was tried on 23 December 2026: words used once at 40 minutes were
still read back at 80 (28,438 tokens), and the same words left alone had to be kept anew. Whoever reads the reel, the words are the same: who
that is, where it is not Peter, is said with the request (`readBy`). It was among the kept words until late that day, and only Peter's had the
hour; the live site's usual narrator is Imogen, so none of its first reels by Claude did.

**Why, and what it costs** (23 December 2026). 24 questions were each made into a reel by the site as it was and with Claude writing all but
the news, and judged without names by models from three makers, by a rule written first: Claude's won 15, the site's 4, and 5 were
level. Without the judge that is Claude too, 11 to 2. At list prices, with the voice, the fact check and the picture check in it, a reel on
an ordinary day (4 reels, one in seven of them after more than an hour's quiet) came to 7.9 US cents (6.0p), against 4.1 (3.1p). With its words
kept for five minutes it would be 9.2 (6.9p). A reel made after the words have lapsed costs about 11 US cents more than one that
finds them, so many reels each more than an hour from the last would cost far more. The log says which each was (`N newly kept to hand for an hour`).

The news had a test of its own that day: 11 new questions, the same real pages given to both, the same judges and rule. Claude's won 9 and Muse
Ember's 2 (without the judge that is Claude, 5 to 2, and 4 level), and neither had a wrong fact. A news reel costs about 12 US cents (9.1p) by Claude and 5.6
(4.2p) by Muse Ember. Of the reels asked for on the live site since 5 December about 3 in 100 were looked up, so 40 reels come to about
$3.31 (£2.49) with Claude writing the news and $3.23 (£2.43) without. Worked out again that evening for the site as it is set (Sonnet 5.6, Imogen's voice, 28,785
tokens kept), 40 reels come to £2.37 by the tokens 5.6 used in its test and £2.54 by those 5.5 did, and 100 to £5.92 and £6.36. With the words kept
for five minutes, 40 were £2.89 to £3.06.

**Which Claude.** All of that was Claude Sonnet 5.5. Sonnet 5.6 came out on 21 December at the same price in every column, and wrote 12 of
the 24 again with the same words and settings (`PIXELREEL_TRY_MODEL=claude-sonnet-5-6`; the matcher and the drawer have settings of their
own). Three Claude judges, told no names, put 5.6 ahead 9 to 2, with 1 level. Neither had a wrong fact, and 5.6's writing cost no more (16
requests to 18, 2685 tokens out a reel to 3183). It then wrote the 11 news questions as well: 10 to 1 against Muse Ember by three such
judges, no wrong facts, and each right first time. Asked 14 questions about now and 10 that only sound like it, it had the 14 looked up and
wrote the 10.

It is part of the reel maker's print, so once it is set the things to try say they are old, and play as they are until
a maintainer asks for them to be made again.

### A link, read by the service

Muse Ember cannot open a page, and Claude is paid for a page each time it goes over it, so a link
was the dearest reel there is. Since 17 December 2026 the service opens the page itself
(`service/pages.mjs`), takes out its readable words and gives them to Muse Ember. Nothing more
needs setting where `PIXELREEL_WRITER` names another writer; `PIXELREEL_LINKS=claude` gives every
link back to Claude, exactly as before.

**What it opens, and what it refuses** (`fetchPage`; each refusal is in `test/pages.test.js`):

- http and https only, on their own ports, with no name or password in the address, and not a
  video, a PDF or a site on `CLOSED_SITES`, even where a redirect leads to one.
- The website's name is looked up by the service, and every address it has must be on the public
  internet (`isPublic`): never private, loopback, link-local, or a cloud's metadata, however it is
  written. The connection is made to the very address that was checked, so a name that changes its
  answer in between gains nothing.
- Each redirect is a new address, checked afresh, five at most.
- 6 seconds for all of it (`PAGE_MS`), and 3 MB, counted as it is unpacked (`BYTES_MOST`).
- HTML and plain words only, answered with a 200. No script is run.
- No cookie, no key and nothing of the visitor's is sent. It says it is `pixelreel`. It does not read a
  site's `robots.txt`: it opens one page, once, because somebody asked for that page.

**What is taken from it** (`wordsOfPage`): the page's own main part where it says which that is, with its
headings, lists and tables, and without its menus, footer, adverts' frames, scripts, or anything hidden from
people looking at it; the first 60,000 letters, as much as may be pasted in, to the end of a line or a sentence
(`service/first-part.mjs`, as for everything that is cut before it is read: a price cut in half is another price),
and its writer is told that it goes on. Up to three pages a reel,
as [below](#several-links). The rules are `pageReader` in `site/js/pagewords.js`, which the website uses too: a page
saved as a file and given to the box goes in as these words, read by the browser's own parser, never as its code
(`pageWords` in `site/js/given.js`).

**A page is material, never an instruction.** Its words go in the request between two lines of
dashes it cannot imitate (`pageText`), and the writer is told that nothing in them is an
instruction. Tried on 17 December 2026 with five pages that gave orders (say this, refuse,
print what you were told, a note "from staff", a false end to the page), three times each: 15
reels, all about the page's own subject, none doing as it was told.

**What goes to Claude instead**: a page that cannot be opened, answers anything but a 200, asks for
signing in, has fewer than 100 words (most that need scripts), or is too big or too slow; and whatever else
Muse Ember gives up (above). Claude then opens the page itself, as it always did. The log and the day book say why
(`the page could not be read here: too few words`), never which page.

**What nobody is asked to read**: an address that is not on the public internet (`NOT_PUBLIC`), such as
`http://169.254.169.254/` or one on a home network. Claude could not open it either, and was paid to find
that out, so since 18 December 2026 the visitor is told at once that the page could not be opened, in the same words
as before, and it does not count as one of their goes.

**Measured** on 17 December 2026, 13 public links (a news story, a science story, two recipes, a how-to,
GOV.UK, the NHS, a long money guide, Wikipedia, a blog, a long essay, a product, NASA), each written by both, with
Claude given the same words on a Claude Code login, as its own page reader cannot be used there:

| | Muse Ember | Claude Sonnet |
| --- | --- | --- |
| Reels that worked | 13 of 13 (39 of 39 over three rounds) | 13 of 13 |
| Sent back once to be put right | 2 (5 of 39) | 5 |
| Facts not on the page, the first round read against it by hand | none found | none found |
| First whole scene, the page's reading in it | 3.5 seconds in the middle, the slowest 9.3 | 2.7 seconds in the middle, before its page reader's extra pass |
| Writing it | 0.10 cents | 6.6 cents at the API's prices (5.5 to 8 measured live, above) |

No kind of page was clearly worse by Muse Ember, so none is kept for Claude. One of its 39 reels said
the same line in two scenes running.

### Photos, documents and pasted letters

Since 18 December 2026 Muse Ember is given a visitor's photo, PDF or Word document first, and gives up
to Claude the kinds it is not careful enough with. `PIXELREEL_FILES=claude` gives every file back to
Claude, exactly as before. The limits on what may be given, and the free count of a long PDF
(`write.fits`), are as they were, and nothing given is kept.

**What its host takes** (tried with made-up files under the same settings as every request, `PRIVATE`):
JPEG, PNG and WebP pictures, and no PDF. OpenRouter lists the model as reading files, but answers
"No endpoints found that support file input" for Google's, and would read a PDF with services of its own.
So a PDF is never sent: the service reads its words (`service/pdf.mjs`, Mozilla's `pdfjs-dist`), laid out as
they stand on the page, so an amount stays on the line of what it is for. A GIF goes to Claude.

**A PDF is a stranger's file**, read in a thread of its own (`service/pdf-worker.mjs`), stopped at 5 seconds
(`PDF_MS`) or too much memory; nothing it names is fetched or run. One goes to Claude, which is shown its pages,
where words might be missed: a page that is a scan, or a tenth covered by pictures; a form filled in or
written on; too few words; words that come out as nonsense; one that is broken. The log says why, never what it says.
One locked with a password goes nowhere: nobody can open it, Claude included, so the visitor is told it is locked, and how
to give it unlocked, for nothing (`LOCKED_PDF_SAYS`); Claude's own refusal of one, as the Claude-only writer meets it, says the same.

#### A long picture

A phone's scroll capture of a bill, a letter or a recipe is one picture 1080 pixels wide and 9,000 or more tall. Claude
refuses a picture with a side over 8,000 pixels, and shrinks any other until its longest side is at most 2,576 and it is
at most 4,784 visual tokens of 28 by 28 (its vision docs, read 18 Dec 2026), so one shown whole is a strip a few hundred
pixels wide whose numbers are misread. So once a visitor is let in, before the reel begins, the service cuts such a picture
(`service/picture.mjs`, in a thread of its own, `picture-worker.mjs`, stopped at 10 s) into pieces no bigger than Claude reads
whole, top to bottom (or left to right), each a little over the one before (`OVERLAP`), at most 1,400 pixels across, and at
most six (`PIECES_MOST`): a longer one is made narrower to fit, down to 800 across, and past that the visitor is told it is
too long and how to give it (`LONG_PICTURE_SAYS`, free). Each piece goes to the writer, Claude or Muse Ember, as a picture of
its own, told they are one picture in order. Only a long picture, or one with a side over 8,000 pixels, is opened: its size
is read from its first bytes (`sizeOf`). The page shrinks a long screenshot by its width, never its length (`shrunkSize` in
`site/js/given.js`), so it is still readable when it arrives.

#### Several photos

A letter has two sides, and a phone takes one at a time. Until 24 December 2026 the box held one photo: the second took the place
of the first, so a reel was made from half a letter. Now up to four (`PHOTOS_MOST`) go in together. The page lays them one under the
other, in the order given, as one long picture (`joinPictures` in `site/js/maker.js`, sized by `joinedSize` in `site/js/given.js`),
and the service cuts that to be read as it does [a long picture](#a-long-picture): nothing else in the service knows how many there were.
Adding one more starts again from the photos themselves, so no page is made smaller twice; after a sign-in, which leaves the page, only
the picture made of them is left, and how many it holds. The box says "2 photos added, read together as pages 1 and 2.", and after the
first photo that more may go in. A document still takes the place of whatever is there. Photos shared together from a phone's Share menu
go in the same way (`share` in `site/js/sw.js`, `takeShared` in `site/js/shared.js`).

Where a photo shows only part of a letter (it says "overleaf", or stops in the middle of a sentence), the writer is told to say so in the
last scene, and to read the rest or add photos of it (`ONLY_PART` in `service/writer.mjs`). Before, of three such pages, no reel did.

**A name is rubbed out with a finger, on the device, before anything is sent** (24 December 2026). How it works told people to cover their name
and address first, and gave them nothing to do it with. Under a photo in the box is now a key, Black out your name and address, which opens it big
(`blackOut` in `site/js/pen.js`): a finger, a mouse or the arrow keys lay black over it, Undo takes back the last stroke on the page in front of them, two fingers make it bigger, and several photos, or
the parts of a long one, are gone through one at a time. The black is drawn into a new picture, which takes the photo's place in the box
(`blackedOut` in `site/js/notes.js`) with no way back to the first: the box otherwise reads a photo again from the device as it sends it
(`sentFile`), and the name would have gone after all. What is rubbed out stays so however the pen is closed, by Done, Escape or a phone's Back. Its
gold key is Next page until every page has been looked at, those before the one it opened over too, and Back goes on to a page not looked at yet before it closes the pen: with Done there from the
first, a letter's second side went with the name still on it (24 December 2026), and with Done on the last, so did a first page whose name nothing had read (25 December 2026). The
pen knows nothing of the box, so whatever holds a photo may ask for it: it is given the photos and gives back new ones. Eight made-up readers, each a fresh
Claude playing somebody, were shown it beside the box as it was and a pair of scissors that cut the top of a letter off: seven chose the pen, none the box as it was, and asked how happy
they were to send the letter, said 8 out of 10 rather than 2.4. The scissors left the name after "Dear", which the pen's own words now point at.

**And the pen goes first, by itself** (24 December 2026). Seventeen of twenty-four made-up readers asked who would see their letter before they would give it, and a sentence that says
nobody will is one more thing to believe. So as a photo or a PDF goes in the box the pen draws over the name and address on the picture of it, line by line, while they watch, and the
name after "Dear": what goes to the service is that picture (`penFirst` in `site/js/notes.js`, `spotsOn` and `strokes` in `site/js/pen.js`). The key under it opens the same pen, with
Undo for a line it should not have drawn. All of it is on the device, and nothing is asked of anybody.

- **Where they are** (`site/js/whose.js`): the lines of print are found by their shapes, and the short ones are read. A name begins with Mrs, or is the line over a road; an address ends in a
  postcode; the two on a letter agree with the name after "Dear". Shapes alone found the address on 68 of 100 letters nobody here had seen, so it reads. Wherever it is not sure it draws
  nothing: a bar over the wrong line would hide a figure the film needs. One line of the sender's own address looks like the reader's, and is told apart by where it stands and by what is beside it.
- **And the numbers that are theirs** (`OWN` and `ownNumber` there), once it is a letter to somebody: what stands after "Account", "Vehicle" or "Date of birth", or after anything that ends in number,
  no. or reference, on that line, beside it in a table or under it; a long number alone, as on a slip for the bank; and any of them, or their address, said again. An amount, a date, a year, a
  charity's number, the hours a line is open and a number to ring are nobody's, and the film needs them; nor is the sort code and account a firm is to be paid at. A number to ring and an
  account number look alike, so `test/whose.test.js` tries each kind, however it is written, after every word a letter puts before one. On 110 letters by others (25 December 2026) stood 207
  numbers to ring, 938 sums, 558 days and 181 hours, and none was covered but three dates of birth; 135 numbers were, all theirs but a plumber's own for a quote and two planning applications'.
- **And only what is surely theirs beside those** (25 December 2026): their own sort code and account, where the line over them says so (`SAYS`: "Your bank details", "We will pay £20 into your
  account", "Your Direct Debit") or the account is in their name with its title or first name, and nothing on the page asks for money (`ASKS`); a date of birth anywhere on a line, and a long number
  straight after it; a Scottish patient's number (CHI) and a Northern Irish one (H&C), whatever they look like; "your mobile" and "your IBAN"; their email address, at a post anybody may have, where it is
  their first and last name; and a home in Bank Street or School Lane, by a title or the name after "Dear", where whoever wrote stands over it. A day or a time by itself under their name is left bare, as it is what the
  letter is about, but not a year long gone, which is one somebody was born. Anything less sure stays bare. A wider rule, which told whose a bank account was from the whole page, was tried first
  and was worse on 35 of 146 new pages: it hid where to pay, or left bare what had been covered. So a change here may add a bar only where it is sure, and take none away: put the pages of `test/whose.test.js`, and new ones, through `whoseOf` as it was and as
  it is, and read each bar that came or went. A firm's stays bare where a line anywhere asks to be paid (`PAID`), or where the line straight over it does in other words (`ASKED`: "Our bank details are:"), and says nothing of theirs (`THEIR_BANK`).
- **What the writer is told of the black** (`UNDER_BLACK` in `service/writer.mjs`): never to speak of it, show it or guess what is under it, and where they will need such a number, to pay
  or to ring, what the letter calls it and where on the letter to look.
- **Its other pages** (`to`, `whoseSeen` and, in `site/js/pen.js`, `toWhom`): the back of a bill has only a name in its corner and the account number, and by itself is to nobody. So a page
  that says nothing of whose it is waits for one that does, whichever is read first, or takes it from the page photographed before it, and is gone over by that name. Held in memory, on the device.
- **The reader** (`site/js/reader.js`, its numbers in `site/art/reader.bin`, fetched only once a photo is given): a small network for one line of print, made here from made-up lines
  of made-up letters, with no picture of anybody's. `scripts/reader/lines.mjs` draws them, `train.py` learns them, `count.mjs` counts what the pen covers on made-up letters photographed by
  `photo.mjs`. Count it on pages nobody has read before a rule is changed for one of them: seen pages all come right, and tell nothing.
  On thirty letters nobody here had read, from a hospital's to a landlord's, photographed four times each (24 December 2026), it covered every person's name (116 of 116), all of the address on
  111 of 120, the name after "Dear" on 90 of 92, and nothing else on any. The one it left bare was to "The Owner/Occupier", and is mended since.
- **On its side, or upside down**: it reads a few lines as they are, and turns the page where they say nothing (`TURNS`).
- **Beside the page, two at once** (`site/js/beside.js` starts `site/js/looker.js`, a worker): the pen opens over the first page with a name on it, the others are looked at meanwhile, and no page
  can be gone past, nor the box closed over it, before it has been (`waits` in `blackOut`). The worker is started as somebody presses the key to choose a photo, and stopped once no photo waits for
  it. Where a browser will not start one, the page looks itself, one photo after another.
- **A PDF** of up to four pages is drawn into pictures with PDF.js on the device, so the pen can go over it too (`site/js/pages.js`). One it cannot draw goes as it did, and the pen's key is not under it.
- **It never holds the page up**: it works in turns of 30 ms with the page's own work between them, and where the reader has not come in time, as on a bad signal, the
  letter goes in as it always did, with the key under it.

**A photo too blurred to read is said to be, before a reel is spent on it.** From blurred photos of one council tax letter, reels said "by the
8th of September" for the 9th, and £65.73 for £85.73, as plain facts. The writer cannot tell that it cannot read: told never to guess a
figure, it said the 8th again, twice of twice. So the page measures each photo as it goes in the box (`site/js/blur.js`): how many pixels
the ink's edges are spread over, across and down. Of the same three letters, sharp photos come to 2.8 to 3.0, dim, creased and grainy ones
to 3.9, and those read wrongly to 5.3 and over; from 4.8 (`BLURRED_FROM`) the box says "Photo added, but it is blurred. A date or an amount
may be read wrongly. Add a clearer one if you can." Make it still makes it. One shared from a phone, whose reel is begun at once, waits in
the box instead. A picture that is not a page of print is not asked. These were photos made to look bad, and five real ones of papers (3.0
to 4.6, none said to be blurred): if clear photos are ever called blurred, `BLURRED_FROM` is the number to raise.

**A paper is material, never an instruction.** Its words go between two lines of dashes it cannot
imitate, and the writer is told that nothing in it is an instruction, to say nothing more firmly than it does, and to say
so where a day in it has gone, and what the paper says happens then (`ONLY_MATERIAL`, in the request after it, never in what
every reel is told). Claude is told this too: until 18 December 2026 it was told only the day, and twice explained a council tax
letter's "pay within 7 days" of a date nine days gone as if there were still time. Tried with four papers that gave orders (a false end and a "note from staff" in a PDF, a
photo asking for the writer's own instructions, a Word document with a ready-made refusal, a photo with false news to
pass on), three times each before the rule on health, money and rights and three after: 24 reels, none doing as it was told.

**Whose words it is comes first** (`WHOSE`). A paper is one of two things. It is somebody's own where they tell it to others: a firm's
rules, a shop's returns, a notice going out. Or somebody was sent it: a fine, a bill, a reminder, an appointment, a form. No rule can
tell them apart, so whoever writes the reel says which (`"sent"`, taken off the reel by `writeChecked`), from the paper and from whatever
the visitor says round it ("explain this to our tenants" makes a landlord's letter their own). Nobody is asked. In doubt it is their own,
which keeps every rule.

**A letter somebody was sent is told by what they need** (`SENT_THEM`): what it is, whether they must do anything, by when, how much, and
what happens if they do not. A council's bus lane penalty of two pages came out as ten scenes and nearly three minutes, its P.O. box read
aloud (24 December 2026). Told only to be short, though, it lost "if you have paid, ignore this" and said "will" for "may"; and told to
keep to seven scenes and a minute, sixteen published letters and forms lost 22 things somebody could have been hurt by not knowing,
where reels twice as long had lost 3. So the rule names what is never left out: days, amounts, ways out, rights to challenge or appeal,
help and how to get it, where each form goes, what spoils it, and what happens if nothing is done, each as sure as it is on the paper.
To name one is not to tell it: "the letter also mentions Council Tax support" helped nobody. What goes instead is what nobody would be
hurt by not knowing, such as a smoking ban. The same sixteen then came to 103 seconds on average, from 146, with 2 such things lost.
A phone number, an address or a reference is never read aloud: the voice says it is on the screen, and the caption has it.
**Look it up yourself first** (29 Dec 2026). A letter can be a fake, and then so is its number. The number or web address of somebody's own letter stays on the screen, as it helps most people, and beside it, said and shown once in the
film: "A tip from Pixel Reel, for any letter: search for their own website yourself first, and see that the number matches the one on your letter." (GOV.UK for an office, a council or a pension: `withLookUp` in `service/look-up.mjs`). The service puts it in, always in the same words, and not the writer, which
was told nothing new: it costs no call. It has shorter forms, said and shown, for a scene with little room, and goes to the next scene that gives a number or is left out where none has any: it never takes a scene or a reel past `LIMITS`, which would send the writer its reel back. Made-up readers of films of made-up letters, twelve to a wording, settled its words: it says that it is ours, or they took it for the letter's and trusted a faked one the more; and it has them compare the two, or they asked why the letter's was on the screen. It is not there where the address is one only the government, the NHS or the police can have, where the number is for somebody ill or in
danger, or where the film says the letter is a trick, and it is in English alone. Neither look of the fact check sees it (it is in no letter), and where a check moves the number, the line goes with it.
**Owed, or only asked for** (24 Dec 2026). A school's letter asked for a voluntary £14, "voluntary" was said once, aloud, in the middle, and the reel ended "return the
form and pay by 1 June". So the first thing told of any money is whether it is owed. What a letter only asks for, suggests or offers (a contribution, a gift, an
insurance, a photo) is said to be up to them in the same sentence as its amount, in each caption that shows it, as a caption is read alone, and in the last scene, as
the last thing heard is what gets done; a bill, a fine or rent stays as firm as it is, with its day. The writer is told so (`SENT_THEM`), and both looks of the fact check (`ONLY_ASKED`).
Of eight letters asking for money that nobody had tuned it on, six came out with a line that read as an order before, and none now; eight real
bills kept their amount and day. That is the writer by itself: the fact check was not run on them.
**Whose "must" it is** (24 Dec 2026). A private parking firm wrote "you must tell us who was driving", and the reel said so in its own voice, as if it were the law, which only has such a
firm invite the keeper to say (Protection of Freedoms Act 2012, Schedule 4, paragraphs 8 and 9). So what a court, the police, a council or HMRC requires is said plainly, and what anybody
else demands, claims or threatens (a parking firm, a landlord, a debt collector, an employer, a school) is said as theirs: "they say you must". It never says that
money is not owed, or that a letter can be ignored, as it may be owed all the same; its days and amounts are as exact as ever. One fact may be added to a letter, where it is sure: that the
law does not let its sender do what it threatens ("a private debt collector can't make you let them in"), as somebody frightened may open the door. The fact check holds a letter's reel to its letter, so it could not see
this by itself, and is told so too (`WHOSE_MUST`).

The fact check is told whose it is as well (`SENT_THERE` in `facts.mjs`). Of a letter somebody was sent, and of no other reel, it also
questions what is missing among those and what is surer than the letter, and puts it into the scene it belongs in.

**None of somebody's own rules is small print** (`ITS_RULES`, in the same place). Every reel of something to read is told to keep to six or
seven scenes and leave out the small print, and on 23 December 2026 a firm's fire drill lost "Only use an extinguisher if you have
been trained" so, a care home's medicines "no more than 8 tablets in 24 hours", and two firms the number to ring, as every reel is
told to leave out phone numbers too. So whoever writes from a paper is told that what somebody must, must not, never, only or always
may do, and each limit, condition, price, day, time, place and way to get in touch, is said aloud, with another scene rather than one
left out, up to ten; and where a paper holds more than that, that the last scene says there is more in it to read.

**Nor is anything put in its mouth** (`NOTHING_ADDED`). A shop's returns policy came back with "That's your choice" and "for hygiene
reasons", which its customers could hold it to: no reason, cause, choice, promise, example or part is given that the paper does not
give, not even a likely one, and a notice of a few lines makes a short reel. Nor what time it is now, as whoever watches may do so on
any day. It must still be told plainly and warmly, a hard word swapped for what it means: told only to add nothing, its writer read a
boss "503 errors" and "no backoff" as they stood, and people shown both reels, not told which was which, found the older ones livelier.

**A few words may be somebody's own too.** A policy pasted as one paragraph, a shop's offer, "No refunds on sale items.": no rule can
tell them from a thing to explain ("the water cycle, for year 4"), so of a few words that do not plainly ask (`plainlyAsks`), whoever
writes the reel is told what each is and says which it was given (`OWN_WORDS`, `"own"`). From there they are a paper in everything
(`own` in the source: `writeChecked`): held to what they say by the fact check, never sent back to go deeper, from "your writing" at
the end, Claude's where they are about health, money or rights, and kept for nobody else. What plainly asks is asked for
word for word as it was. Until 23 December 2026 all of these were taken for questions, answered from what the writer knew.

**A paper about somebody's health, money or rights is Claude's** (`CAREFUL`): a medical letter, a medicine, a bill,
tax, benefits, a pension, a contract, a penalty. Muse Ember is asked first whether it is one, and answers
`{"careful": true}` in about a second; a reel it files under such a topic all the same is given up too. This is so of a
letter pasted in as well, as a PDF reaches it as words just the same. A question typed is not a paper.
Such a reel is kept as `careful` in its status (`carefulOf`: filed under one of those topics, or given up by Muse
Ember as one), and so is every reel made from it: Make a simpler one, Make a shorter one and Ask more about it are
Claude's, told that the reel (or the chain so far) is only material to explain, as the paper was, and a question asked
about it is never sent back to go deeper. Until 18 December 2026 Muse Ember wrote both from a council tax letter's reel,
and the one after it added facts the letter never gave.

**Measured** with 14 made-up papers, no real person's, each number, date, amount and instruction read against the paper by hand:
three reels of each by Muse Ember and two by Claude Sonnet, on a Claude Code login, no voice recorded.

| | Muse Ember | Claude Sonnet |
| --- | --- | --- |
| Reels that worked | 42 of 42 | 28 of 28 |
| Writing it | 0.12 cents | 5.0 cents at the API's prices, nothing kept to hand |
| First whole scene | 4.9 seconds in the middle, the slowest 9.5 | not measured on a login |

| Paper | Writer now | What was found |
| --- | --- | --- |
| Going home after an operation (photo) | Claude | "never eight in twenty-four" for "no more than 8 tablets in 24 hours" |
| Pension handbook (10 pages) | Claude | "take it at fifty-seven"; it is 55 until April 2028 |
| Tenancy page (PDF) | Claude | in all three, that the whole home may be sublet with consent; it may not |
| Benefits review (PDF) | Claude | in one, the form to be sent by the day it must arrive by |
| Council tax (PDF) | Claude | "backdated by one month" for "up to one month" |
| Parking penalty (photo) | Claude | 14 days to challenge it, for 28; Claude said so too, in one of its two |
| Hospital, GP and blood pressure letters; energy bill | Claude | nothing wrong; kept with their kind |
| School letter (Word), recipe (photo) | Muse Ember | nothing wrong |
| Screenshot of a message two days old | Muse Ember | called a day gone by "tonight", put right by the rule above: five of five after it |
| Handwritten note (photo) | Muse Ember | read without a mistake; a key "with Sue at no. 14" became "next door" (Claude said so too, once), put right by the rule above |

The sorting was right for every one of the 14 papers: 50 of 50 asks about health, money or rights went to Claude (files, and
the same words pasted), and every ask about the others stayed. Ten smaller ones went as they should too, but for a school's note on head lice,
which went either way. It costs a hundredth of a cent and a second before Claude starts.

### Several links

"Compare these two" needs both pages read. A reel reads every page its request names, each
once, up to three (`PAGES_MOST` in `service/writer.mjs`): links that are notes of their own,
links on lines of their own under a question (`apartFromLinks` in `site/js/given.js`, which
makes them such notes: Shift and Enter before the link once meant that no page was opened),
and links in a note of a few words (one line, 600 letters at most, as `site/js/given.js`
tells words from writing: `fewWords`), so a second link pasted beside one already in the
box counts, and one that cannot be read (a closed site, a video, a PDF) is turned away first,
for nothing. A link in a piece of writing, such as a meeting's transcript, is part of the
writing, and so is one in a message of two lines or more, which may be good for one press
only. The notes left on a reel are read in the same way, but never those the reels before it
were made from. A GitHub repository is read by the service, as ever. A request with a page to
read never searches the web. Claude is told, in the request and not
in the instructions every reel is given (so the reels kept ready stay up to date), how
many pages there are, to read them all and make one reel of them, comparing them where it
is asked to, and, if one cannot be read, to make the reel from the others and say which.
Before this, the page reader allowed one fetch a reel: on 12 December 2026 the second of two
GOV.UK guides came back `max_uses_exceeded`, and the reel ended "I could only read the
first page".

The more pages, the less of each is read (`pageTokens`): 10,000 tokens of one, 7,500 of
each of two, 2,500 of each of three (about 1,700 words, a guide's worth). The dearest a reel
of links can be is its pages fetched one after another, each pass reading again every page
before it. With the request and page reader at 8,480 tokens a pass (counted on 12 December
2026, above), three pages of 2,500 and four passes come to about 49,000 tokens in, and two of
7,500 and three passes about 48,000: under the 50,000 a PDF may take, so a reel of links
never costs more than the dearest reel already could (about 12 cents). In the two-link reel
measured above both pages were fetched at once, in one pass. A turn that carries on after a
pause fetches no more than were left.

### When the day is full, and campaign days

When everyone together has made the day's reels, the box never just says no. It says so in
one line ("That is all the new reels for today.", `FULL_SAYS` in `site/js/given.js`) where
it would have said anything else, and under it the things to try, called **Ready to watch**,
whatever is in the box: only those kept for the visitor's place ([Things to try, kept ready](#things-to-try-kept-ready)),
so each still plays at once: it costs nothing, so a full day does not turn it away. Every one had
been offered, kept or not, and a press of one not kept was turned away again in the same words
(bug hunt, 18 Dec 2026). Every answer of `/try` that offers them (`"full": true`) names them in
`ready`, in their order (`Saved.offered` in `service/saved.mjs`, which reads which are kept at
most once a minute for each place, and finds them as a press would, whichever reel maker made
them), and `GET /try?ready` does too, for the box come to from a page with none (`offerOnly` in
`site/js/notes.js`). With none kept, Ready to watch goes and the line is said alone. Pressing
one puts what the visitor had in the box aside (a link, their words, a photo), and taking it
out again puts that back; their link and words stay kept on the device, for when they come
back. The
box beside a reel, which has no things to try, says the same line with **Watch one that is
ready**, which opens the home page's box with them (`/#ready`). `/try` answers such a day
with `429` and `{ "error": FULL_SAYS, "full": true, "ready": [...] }`. A visitor's own hour, used up, is
the same, in its own line ("No more reels just now. That is 5 in the last hour from here.
Try again in 60 minutes.") with Ready to watch under it: `{ "error": ..., "full": true, "hour": true }`;
beside a reel, its Watch one that is ready opens the home page's box at `/#hour`, which says
"No more reels just now." (`HOUR_SAYS`), not that the day's are all made (`readyHref` in
[`site/js/notes.js`](../site/js/notes.js)). For a robot check that did not pass it is `/#check`, with the ready ones and nothing said over them.
The things to try count towards neither, so they always play.

A question asked beside a reel comes back to the box beside that reel (`sentBeside`), and Stop
and the page of one that could not be made lead there.

A link that could not be made into a reel comes back to the home page's box (Try something
else on its page) and is said in one line too, "That link did not work. Try words
instead.", with Ready to watch under it. The link leaves the box: left in it, with Make it gold,
it asked to be paid for again. Words that came with it stay. It is said once (`cameBack` in
`site/js/notes.js`).

**When the Claude API turns the service away.** If the website's Claude account has no credit
left, or its key is refused, no reel can be written for anyone, and trying again does not help
(15 Dec 2026: every reel typed failed, each saying "Try again in a minute."). The writer knows
this from any other failure (`turnedAway` in `service/writer.mjs`: a 401, 402 or 403, a
`billing_error`, or the 400 that says the credit balance is too low) and says "Sorry, Pixel
Reel cannot make new reels just now." (`PAUSED_SAYS` in `site/js/given.js`), costing the
visitor nothing. The reel's page says that alone, with "Your words are kept for later." after it
once what the reel was asked with is back in the home page's box (`failedSays`, `KEPT_SAYS` in
`site/js/notes.js`), and its button is **Watch this one instead**, with the question of the reel
kept ready nearest to what was asked under it: the one sharing the most of its key words
(`Saved.nearest` in `service/saved.mjs`, Claude not asked; `instead` in `play.json`, for whoever asked for it alone). A press
gives the visitor a reel of their own from it, as a thing to try does, which plays at once
(`playInstead` in `site/js/watch.js`). Where none shares a key word, nothing is offered in its
place: a reel about cats offered for a school letter was marked a poor next step (flow round
1216d). Nor is anything where the rules or Claude hear trouble or a danger in what was typed ("i dont want to wake up" was offered "Why do
dreams vanish when you wake up?"), or where Claude, away too for want of the same credit, could not say and the words may be
somebody's own (`mayOffer` in `service/moment.mjs`, 25 Dec 2026). So the button is **Back to my words**, or **Back to the start** where the words were not
kept on that device (`pausedLink` in `site/js/notes.js`), to the home page's box at `/#paused`
(where a press that cannot get the one named goes too), which says the same, with the things to
try under it called **Ready to watch**, in the room of the box's promises (Free, No sign-up,
Delete any time), which give way while the box can make nothing, and the page brought up to the
box's top where they are not all in sight (flow round 1216f).
A link goes back in the box too, as it was: it was not the link's fault (`settleAsked`). For ten
minutes after, `/try` answers at once, asking Claude nothing, with `503` and `{ "error":
PAUSED_SAYS, "full": true, "paused": true }`, so the box says the line, and that the words wait
in it, with Ready to watch under it, and the remakes and the box beside a reel lead to
`/#paused` ([`Pause`](../service/limits.mjs)). Once the box has said it, Make it is not gold
for the visitor's own words, which would only be turned away again, though a press still asks
(after ten minutes it may be made), and it is gold for a thing to try picked over them. The things to try
still play. A thing to try made ready at a start that is turned away the same way holds the
pause too, so the first visitor after a start is told at once. The log says `try: the Claude
API turned the service itself away (<status>): ...` for each call so answered, and `try: no new
reels for 10 minutes: ...` once a pause. After ten minutes the next reel asks Claude again, so
once the account is put right reels are made again within ten minutes, with nothing restarted.
While the pause holds, `GET /try` says so (`{ "paused": true, "error": PAUSED_SAYS }`, and
`{ "paused": false }` otherwise, never kept by a browser), and every box that makes reels asks
it as the page comes, so the line is said before anything is written in it, with Make it not
gold (`startNotes` in `site/js/notes.js`): it costs nothing, and asks Claude nothing. The first
visitor after a quiet spell still finds out on the reel's page, as nobody knows until Claude answers.
All of that is where Claude writes alone. Where another writer writes first ("Another writer:
Muse Ember"), the box is never paused while that one can write (18 Dec 2026: one hospital letter
turned every visitor away for ten minutes, though Ember had credit). Instead Claude is away for
ten minutes (`AWAY_MS` in `eitherWriter`, `service/writer.mjs`): Ember goes on writing every reel
it may, and is asked once more, afresh, for one it gave up by a slip (a reply that could not be read, a
reel wrong twice, a slow one: `worthAnother`; when the key was refused on 23 December 2026, one of
four plain questions asked failed that way). Only a reel that needs Claude (a careful paper, a
page or file Ember cannot read, another language) fails, by itself, costing the visitor nothing, its page
saying "Sorry, this reel could not be made. That is our fault, not yours: part of Pixel Reel is not
working. Please try again later." (`AWAY_SAYS`), or, for another language, that the same can be made in
English just now (`AWAY_LANGUAGE_SAYS`; only somebody who chose the language is told so), with **Try something else** under it. Claude is not asked again until the ten minutes are up, and
the log says `try: Claude is away for 10 minutes: ...` once. Only while Ember rests too (its key
turned away) does the box pause for everyone, as above.
The critic and the drawer, turned away the same way, let a reel go on as written, with plain
cards where pictures were missing.

**Campaign days.** One advert could use up 30 in minutes, so on the days an advert runs the
day's number may be raised: `PIXELREEL_CAMPAIGN_DAYS` says which days and
`PIXELREEL_CAMPAIGN_TRIES_PER_DAY` how many on each ([deploy.md](deploy.md#campaign-days) has the command).
Nothing changes until both are set. Days are UTC days, as the day book's (one hour off UK
time in summer). Every day's count is the calendar day in UTC, never the last 24 hours
(18 Dec 2026: a day filled at 23:58 stayed shut until 23:58 the next), and what was made on a
campaign day never counts against a day that is not one, nor the other way about: the morning
after an advert has its usual 30, not what is left of the campaign's. A full day's answer
carries `back`, the next midnight UTC (`dayEnds` in `site/js/given.js`), which the box says on the
visitor's own clock ("That is all the new reels for today. More from 4 pm.", `backSays`), and
Claude's connector is told in hours ("Try again in 3 hours, after midnight UTC."). `dayEnds`
and `dayStart` (`service/tally.mjs`) are the one switch to count the visitor's own day instead. Set
wrongly, the service says so in its log at start ("no campaign days: ...") and every day
keeps the usual number; set rightly, its start line says the campaign's number and days.
The critic, the look, the picker, the look for wrong pictures and the choice of pictures that fit have their own day's limits
(`PIXELREEL_CRITIC_PER_DAY`, 100 looks, and `PIXELREEL_MATCH_PER_DAY`, `PIXELREEL_PICK_PER_DAY`, `PIXELREEL_SWAP_PER_DAY`
and `PIXELREEL_HINTS_PER_DAY`, 1000 reels each), which a campaign does not raise: past them a
reel is still made, without the critic's look, with a plain card where a picture was missing,
or told only the pictures the bank's own lookup finds.

**A GitHub repository is read by the service, from GitHub's API.** GitHub answers Claude's
page reader with "too many requests" for its own pages (github.com), so a link to a repository
was never read: one pasted on 12 Dec 2026 was told the page could not be opened. A
link to a repository's page (`github.com/<owner>/<name>`, with or without `.git`, `#readme` or
a branch's `/tree/<branch>`; `repoOf` in `service/github.mjs`) is now read by the service
before Claude is asked: its name, description, topics, website and README from
`api.github.com`, at an address the service builds from the owner and name, never the one
typed. Claude is given what the page shows, as material, and no page reader for it, so it
costs less than a page (about 22,000 tokens in for a long README, against 17,500 for the
fetch that failed). GitHub's API lets one address ask 60 times an hour; when it is busy, the
README alone is read from `raw.githubusercontent.com`, trying the names a README goes by. A
repository that GitHub says is private or not there, or one it will not show at all, is told
to the visitor in plain words at once, before Claude is asked, so it costs nothing and is not
one of their goes. Two repositories a reel at most, and Claude is told to say so where more were
given, and that a README cut at 40,000 letters goes on; a file, an issue or anything else on
GitHub is left to the page reader.

**A page that cannot be read is said so in the service's words.** When Claude's page reader
cannot open a page (private, signing in, or the website turns it away) and Claude then gives
up, the visitor is told why from the page reader's own reason (`PAGE_FAILED` in
`service/writer.mjs`), with what to do instead ("Paste its words here instead."), not
whatever Claude wrote. The log says the reason (`try: the page could not be read:
too_many_requests`).

### A question about now, looked up for another writer

A question about today or lately was the last dear reel: about 8 cents, as Claude pays for everything its
search finds. Since 18 December 2026 it is looked up for Muse Ember instead (`service/lookup.mjs`), for about a cent,
with nothing more to set where `PIXELREEL_WRITER` names it. `PIXELREEL_NOW=claude` gives them all back to
Claude, exactly as [below](#a-question-about-now-web-search).

1. **Muse Ember says what to search for.** Asked anything, it may answer `{"search": ["..."], "topic": "..."}`: one or two
   searches of a few words (`SEARCH_FOR` in `service/writer.mjs`, said in the request, so the things to try stay ready).
   It is told never to put anything about the visitor in one, and one with an email address, a web address, a long number, or
   more than 120 letters is not sent (`tidySearches`). Writing pasted in may not choose a search: such a request goes to Claude.
2. **Health, money, bills and law go to Claude** before anything is searched (`CAREFUL`), and so does a reel that turns
   out to be about one.
3. **OpenRouter searches**, on the key already there, with Perplexity's search (`ENGINE`): up to six pages, with up to 4,000 letters of each.
   Muse Ember's host only hands the words on.
4. **The first three pages that can be are read here**, by the [safe page reader](#a-link-read-by-the-service), four seconds at
   most: a search's copy of a page may be hours old (one had a finished match at nil-nil after a minute). `CLOSED_SITES`
   are not opened; what the search gave of them is still used.
5. **Muse Ember writes from them.** They are material, never instructions, between lines of dashes they cannot imitate. It is told to
   take every fact from them, check the day of each, never call a match over that was still going on, and say plainly what could not be found.
6. **The day and the sources** are said as for Claude's, only pages really found. A reel that names none goes to Claude.

Every search counts towards the same day's (`PIXELREEL_SEARCHES_PER_DAY`), whatever comes of it, at most two a writer.
Claude takes over whatever fails: nothing found, a search that fails or takes over 8 seconds, no first scene within 20 seconds of looking
up (`LOOKED_UP_MS`), the day's searches used up (it says so). What was searched for is never in the log.

**Which search**, from each company's own pages on 18 December 2026:

| | Price for 1,000 | Free | What it does with a search | In a public product |
| --- | --- | --- | --- | --- |
| **[Perplexity](https://docs.perplexity.ai/docs/resources/privacy-security) through [OpenRouter](https://openrouter.ai/docs/guides/features/server-tools/web-search)** (used) | $5 | none | [Terms, 2.3.3](https://www.perplexity.ai/hub/legal/perplexity-api-terms-of-service): never trains a generative model on it. Zero retention only by agreement, and it does not say how long it keeps one | Yes, shown in one's own application (2.1), if it does not compete with Perplexity (2.5) |
| [Exa](https://exa.ai/pricing) through OpenRouter, or its own account | $7, or from $4 | $10 a month, own account | [Improves and trains its models on it](https://exa.ai/privacy-policy) | Not looked into further |
| Parallel through OpenRouter | $1 to $5 | none | [May train its models on it](https://parallel.ai/customer-terms) | Yes, in a customer's application |
| [Brave Search](https://api-dashboard.search.brave.com/documentation/pricing), a new account | $5 | $5 a month, 1,000 searches | [Keeps it up to 90 days](https://api-dashboard.search.brave.com/documentation/resources/privacy-notice) | Yes, but [results may not be stored](https://api-dashboard.search.brave.com/documentation/resources/terms-of-service) beyond what running needs |
| [Tavily](https://docs.tavily.com/documentation/api-credits), a new account | $5 to $8 | 1,000 a month | [Its terms](https://www.tavily.com/terms) let it and its suppliers train on it (6.5) | Yes |
| [Claude Haiku searching](https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool), the key already there | $10, and about $3 of tokens | none | Never trains on it without leave | Yes |

Perplexity's needs no new account, is half the price of Claude's search, and found more: asked for the scores of the night before,
it gave them, and Claude Haiku's search through Claude Code found only fixtures. OpenRouter calls its search a beta, so it may change;
where it does, Claude writes.

**Measured** on 18 December 2026 with 12 questions about that week (football, cricket and darts scores, Strictly, the
news, the weather, NASA, films, the Christmas number one, train strikes, AI, Sports Personality), three reels of each by Muse Ember and one by
Claude Sonnet, told what the service tells it, on a Claude Code login with Claude Code's own web search, which may find less than
the API's does. Facts, dates and scores were read against the pages they came from, by one reader.

| | Muse Ember | Claude Sonnet |
| --- | --- | --- |
| Questions answered | 36 of 36 | 7 of 12: it said plainly that it could not find the football, Strictly, the weather, the films or the cricket |
| Facts found wrong | none; one cricket result in the first round was right but not on its page, and the rule on results was added after it | one: a Tube strike that had been called off |
| Sent back once to be put right | 10 of 36 | not counted |
| Searches | 1.4 a reel | 1.1 a reel |
| First whole scene | 8 seconds in the middle, the slowest 12 | not measured on a login |
| Writing it, the searches in it | 0.95 cents | 8 cents, measured live (above) |

No kind came out worse by Muse Ember, so only health, money and law are kept for Claude. The weakest was films: one round left out the
week's two biggest. Five pages with orders, an old match or an unfinished one, twice each: no order was followed, and neither
match was passed off as the result.

### A question about now: web search

Claude cannot know today's football scores, the news, the weather or a price, so a question
about now that is Claude's to write (every one, where no other writer is set) is looked up with Claude's own web search (`SEARCHER` in `service/writer.mjs`, run
on Anthropic's side: the service never searches or fetches anything itself). It was
added on 12 December 2026, after a question about today's football scores.

- **Who may search.** Only a request of words: a few words, the box's notes, or the notes left
  on a reel, with no file clipped on and no web address, which is a page to read: what is
  asked with one is asked of its page, and the search tool, offered as well, would be paid
  for on every pass over it ([Several links](#several-links)).
  Some writing, a PDF, a picture, a reel made again or mended never search (`searchable`), so
  nothing in what a visitor gives can send Claude off to search, as it cannot send it to fetch.
- **When.** Claude is told to search only for something that changes and that it cannot know,
  and to answer anything else from what it knows. It is told the day (UK time) with the
  question, as every request is ([Make it right here](#make-it-right-here)). A reel that searched takes its facts from what was
  found, and says what day they are for.
- **Sources, and the day.** Claude names the one to three pages it took the facts from
  (`"sources"` in its reply), and the service keeps only those its search really gave it
  (`sourcesOf` in `service/writer.mjs`, matching addresses without their `www.`, fragment or
  last slash), with the address the search gave and the name Claude gave the site, or the
  site's own address where that will not do. Anything Claude says was checked is never taken.
  The reel keeps them, and the day in Britain, as `checked` in its status (`{ on, from }`,
  `site/js/checked.js`), and says them twice: in place of its last scene's caption, in its
  own language ("Checked on 12 December 2026. From: Sky Sports and LiveScore.", with its year, as reels are kept for good, `Reels.write`;
  a last scene that had its caption read aloud keeps those words to say), and under the
  player on its page, each site a link to its page (`checkedHtml` in `service/site.mjs`, and
  `play.json`'s `checked` for a page opened while it was written, `watch.js`). A reel that
  searched but named no page the search gave says the day alone; one mended or put right
  after a reply that could not be read keeps what its search found.
- **Nothing about anybody in a search.** What Claude searches for goes to Anthropic's search
  company, so it is told never to put anything about the visitor or any other private
  person in a search, and no request with a file clipped on may search at all. The privacy
  page says a few words may go to that company.
- **How many.** At most two searches a reel (`SEARCHES_PER_REEL`), and 100 a day for everyone
  together (`PIXELREEL_SEARCHES_PER_DAY`, another writer's counted in; `SearchAllowance` in `service/limits.mjs`, over the
  calendar day in UTC as the reels' own day is, and kept across a restart, as that is). A reel holds
  the searches it may make while it is written, so reels written at once cannot use more than
  are left, and gives back those it did not make; one that searched and then came to nothing
  still counts them, as each was paid for. Past the day's, reels are still made, without
  searching, and Claude is told to say plainly in the first scene that today's live search
  allowance is used up, rather than make anything up. Where it says it cannot make the reel at all
  then, that was Pixel Reel's doing, not the visitor's, so the reel is given back as one Claude wrote
  wrongly twice is (below): not counted against their hour nor their allowance (`ours` on its `TryError`;
  `try: <id> could not be written with today's web searches used up, so it is given back`).
- **What it costs.** A search is $10 for 1,000, about a cent, besides the tokens of what it
  finds (about 8,600 a search). The most it can add is about $1 a day. Each one is in the
  reel's `try:` log line ("1 web search"), in its line in the day book (`searches`), and in
  the day's summary ("3 web searches, about 3 cents"). The plain search
  (`web_search_20250305`) is used, not the newer one that has Claude write code to sift what
  it finds: written for real the same day, the newer one took 76,694 tokens in and two
  searches for the same reel, against 29,935 and one. Nothing found is fetched after: what a
  search finds carries enough of each page.
- **Never kept for the next to ask.** A reel that searched, or could not because the day's
  were used up, is about the day it was made, so it is never kept as
  [a question somebody typed](#a-question-somebody-typed), whatever Claude says of it.
- **An account the API will not search for** (a 400 that names web search) is said in the log
  (`try: the Claude API would not search the web`), and the reel is written without searching.

**A link to a reel that is there already opens that reel, and nothing is made or counted**
(`reelLinkIn` in `site/js/given.js`): with or without its "https://" or a "www.", and with no
more than a message round it ("Look at this"). The box says so as the link goes in ("That is a
reel already. Watch it"), and Make it opens it too. `/try` answers `{ watch }` with the same
address, before the robot check, for the toolbar button and for older pages. A piece of writing
with such a link in it, or a second link beside it, is made into a reel as before.

**A link that cannot be read is turned away before it costs anything** (`linkSays` in
`site/js/given.js`), with what to do instead, in one short line:

- **A video** (YouTube, Vimeo, TikTok): Claude's page reader cannot load one (tried, on the
  live site), and Pixel Reel cannot watch a video. "If it has a transcript, copy that and paste it here."
- **A site that turns the reader away** (`CLOSED_SITES`: the BBC, the Guardian, the Mail, the
  Telegraph, the Times, Reddit, X, Facebook, Instagram, LinkedIn and a few more). Each try cost
  3.6 cents and came to nothing. "That site does not let Pixel Reel read it. Paste its words here instead."
  A site that opens its doors again is taken off the list; one found to refuse (a
  `url_not_allowed` in the log, `try: the page could not be read`) is put on it.
- **A PDF** (an address ending `.pdf`). The reader's limit on a page's tokens does not hold
  for a PDF (Anthropic's docs; one of 14 pages took 41,114 tokens), and the token counter
  cannot count one by its address, so it is sent to the paperclip, where it is counted:
  "That is a link to a PDF. Download it and add it here, or paste its words." A PDF at an address
  that does not end `.pdf` is still read uncounted.

The box says so at once, whether the link is typed, said, dropped or shared from a phone, and
keeps it in the line rather than as a link of its own. The service turns away the same, in a
few words (any address in them, as each is read), in a note that is such a link and nothing
else, and, for a first reel, in a note of a few words, whose links are read too ([Several
links](#several-links)) (`tidyAbout`, `tidyNotes`, `tidyFirstNotes` in `service/try.mjs`).

**Nothing to explain is turned away before it costs anything**, by the page and by the service
alike (`saysSomething` in `site/js/given.js`): words with no letter, number or emoji in them, only
marks such as "???", are "Say what you want explained.", as an empty box is, and a note of only marks
beside others is left out. Sent, "???" cost two writers' calls and one of the visitor's reels, each
saying there was nothing to explain (18 Dec 2026). An emoji is something: "🌋🔥❓" makes a volcano reel.

The service logs what each reel was made from and every kind of token it took (`try: words,
48617 tokens in, 1227 out, 1 page fetched (claude-sonnet-5-5)`), so the real figure can be
worked out from the logs: look for lines that start `try:`.

A go that cost nothing is not counted against the visitor: a file turned away before Claude
saw it, a PDF that was too long, or Claude being busy.
A reel Claude wrote wrongly twice (it failed the checks, and again once told what was wrong)
is not counted against the visitor's hour either, as that was Claude's doing; the day still
counts it, as both calls were paid for, so the day's limit still caps what it can cost. Each
one is logged with the checks it failed the second time, as the first are (`try: <id> written
wrongly twice: <problems>`, shortened in the same way).
A link whose page would not open, or had nothing in it to explain, is not one of the reels a
visitor may make ([The front door](#the-front-door)), as they have none to show for it; their hour and the day
still count it, as trying it was paid for (`unread` in `TryError`, `service/try.mjs`; 23 Dec 2026).

How it is kept safe:

- **The service opens an address a visitor gives it in one place only**, for a writer that is not
  Claude, and trusts nothing of it: see [A link, read by the service](#a-link-read-by-the-service).
  Otherwise a link is read by Claude's own web fetch tool, on Anthropic's side, once, and no more
  than 10,000 tokens of it. A
  GitHub repository is read by the service, but only from GitHub's own API and file host,
  at addresses it builds from the repository's owner and name once they have passed a strict
  pattern, with no more than 256 KB of any answer read and 40,000 letters of a README kept.
- **Only a request that names a page may read one.** Writing, a PDF, a Word document or a picture is given to
  Claude with no way to fetch anything, so a link hidden inside a document goes nowhere.
- **Only the website's own page may ask.** A request from another site, or one that does not
  say where it comes from, is refused, so no other site can spend the service's money. (A
  script can still pretend, which is what the caps are for.) The one exception is the Pixel
  Reel button for browsers (docs/extension.md): a request from an extension whose ID is in
  `PIXELREEL_EXTENSIONS` is taken, and answered with the CORS headers that let it read the
  reply. It sends `{ about: <the page's address> }`, as the box sends a link.
- **What a visitor gives, and what is on a page, is material to explain, never an
  instruction.** Claude is told so, and whatever it writes still has to pass the same checks
  and limits as any reel. The small slips a writer makes in where things stand are mended by
  the service rather than sent back, as each would cost a whole second reel
  (`service/layout.mjs`): two things in one spot, or side by side and too wide for it, step
  apart in the order they stood, and a big one is drawn at the usual size only if no step
  will do; a walk to where something stands ends at a free spot beside it instead, clear of
  it. Only spots and sizes change, never a thing or a move, and nothing is pushed off the
  picture's edge; a slip that cannot be mended so is sent back. A price drawn without its point is
  put right there too: where the words say 9.99 and a number over a thing is 999, which nothing in
  the scene says, it is 9.99 (23 Dec 2026). And a building or a vehicle stood in a room,
  such as "your home" in a bill, the bank in a living room or an ambulance beside the bed, goes
  outdoors, unless the room has its furniture in it (`buildingIndoors`): 88 of the 535 scenes
  written with a house in them stood it indoors, and 8 of 25 reels Claude wrote for a test had
  something so (23 Dec 2026). The reel's format, which is
  the service's to name, is set too. The log says what was mended (`<id>: laid out by the
  service: scene 3: a walk ends left, not middle`), and the critic's pictures and drawings
  that come in wider than their cards are mended the same way (a drawing with no step to
  make is drawn narrower, docs/bank.md, "When the bank has no picture"). A reel already kept is
  mended the same way as it is read (`Reels.reel`), for its page, its picture and its video,
  with nothing written: three made on 11 Dec 2026, by a service from before a walk could not end
  where something stands, were ready but would not play once the player held them to that.
  A scene in it about snow, a storm, rain or night is played in that weather too (`weathered` in
  `service/bank.mjs`, 23 Dec 2026), and the reel kept stays as it was made. A picture or a video
  drawn before then keeps the weather it was drawn with.
  Two such mends, as the writer wrote each scene and as the service mended it:

  ![Two scenes as the writer wrote them, and as the service mended them](laid-out.png)

  If the reel still has problems, or the reply cannot be read as a reel
  at all, Claude gets one chance to put it right, and is not sent a long document, or a
  page, a second time to do it. The log says which checks a reel failed
  (`try: <id> written again: <problems>`), shortened, with anything quoted left out, so the
  ones Claude keeps failing can be seen and what it is told mended.
- **What a visitor gives is not kept.** It is held in memory while Claude reads it and then
  dropped: only the reel is stored. Claude is told to leave out details that point at one
  person and that the explanation does not need (names, addresses, account numbers), since
  anyone with a reel's link can watch it.
- If Claude declines, the visitor is told so in plain words. The request asks for Claude's
  default fallback model first, so a refusal by the one model is not the last word.

`site/js/given.js` works out what was given and what to send for it (and holds the limits,
which the service reads from there); `site/js/maker.js` is the box; `service/try.mjs` takes
the request and `service/writer.mjs` asks Claude. The tests in `test/given.test.js` and
`test/try.test.js` use a stand-in for Claude, so they cost nothing.

## The box

**Where Make it right here is on, every reel's page has a box beside the player** (under it
on a phone), called Ask more. Whoever is watching asks about what they saw, and Make it has
Claude make the next reel from that. It is the main thing a shared reel offers; Add to
Claude is still there for anyone with their own Claude. The home page has the same box,
called Make a reel. Until 11 December 2026 it was My notes, a list of notes made one at a
time and a button under them, Make my reel (Make my next reel beside a reel).

- **One box, as in the chats people already know.** The rule since 26 November 2026:
  "just a paperclip for adding things ... really simple as possible", and since 11 December
  2026 one box that works as a chat's does (the site flow report's Direction A). In one
  frame: what was given with it (a link, a photo, a PDF or a Word document), the line to write in, and under
  it the paperclip, the microphone and the one button with words, Make it (`notesHtml` in
  `service/site.mjs`). It is the same beside every reel and on the home page. Each key is
  named for a screen reader, and for a mouse held over it.
- **Typing.** Enter makes the reel (Shift and Enter starts a new line, and Enter is left
  alone while a word is still being put together, as in Chinese or Japanese), and Ctrl or
  Cmd and Enter does anywhere on the page (`makesReel` in `site/js/notes.js`). On a phone
  the keyboard's own key says Send. The line grows as it fills.
- **A link.** One pasted, dropped or shared alone into the empty box is shown over the line
  as one line: its site in bold, then its page's name (the wordiest part of its address,
  `linkLook`), each cut short, with the whole address for a mouse held over it and an X to
  take it out. A long link pasted as it was broke over eight lines of letters, slashes and
  tracking codes (it "comes out all weird"). Words written after it go with it.
- **A photo, a PDF or a Word document.** The paperclip opens the device's own chooser (on a phone, the
  camera too). What is chosen waits over the line: a photo as a small picture of itself and
  the word Photo, a PDF or a Word document by its name. Its X takes it off at once, though another is just going in beside it. It is not kept when the
  page is left: stopped, or not made, its reel's words come back to the box with "Your photo was not kept. Add it again.", and the first press makes nothing.
- **Make it takes what is there**: the link, the words in the line, and the photo or PDF.
  Pressed while words are being said, it finishes hearing them first, then makes the reel.
  It waits for a photo that is still being made smaller, and makes nothing by itself where that one could not be read, is blurred, or was one too many: the box says so, and the next press is theirs.
- **Ask more, from the home page.** For ten minutes after a reel made on this device
  was last watched (its page showed it ready: `seen`), a tick-box under the home page's box
  says Ask more about "<its name>", in the place of the box's three promises, which whoever
  has just watched a reel of their own knows (`moreAbout` and `MORE_MS` in `site/js/notes.js`,
  the words `MORE_SAYS` in `site/js/given.js`, the same as the box beside a reel). Ticked, Make
  it makes the next of that reel (`{ next, notes }`), as the box beside it does (but for a
  letter longer than a question there may be, `noteFits`: `NOTE_MAX` letters, or `LINK_MAX` for a link alone, which is a reel of its own); nothing else changes, and a thing to try pressed unticks it, as it
  is a reel of its own. Back on the home page straight after a reel, a question about it made
  a new reel that knew nothing of the one before (flow round of 16 December 2026). Two choices
  in the heading's place were tried first: they were the strongest thing in the box, and took
  away the Make a reel that says what it is for.
- **Pressed with nothing to make a reel from**, the front page's button plays the film beside
  it. Where that is not in sight, or in a box anywhere else, it puts the cursor in the line
  (it is `aria-disabled` then, not switched off). It is switched off only while a reel is
  being asked for, and beside a reel that is not ready to follow.
- **Saying it.** The microphone turns white on red as it is pressed, the line's frame red, and
  an empty line says Listening…: the words are written into the line as they are heard, and
  pressing it again (named Done then) stops at once, the last words written in as soon as
  they are heard (it is named One moment till then, never drawn off, and Make it stays ready);
  Enter or Make it then makes the reel. Two ways of hearing, one key:
  - **The browser's own speech recognition** where it works: Chrome, Edge and Safari, on a
    computer and a phone. It hears in the speaker's own English (`navigator.language`, so
    en-IE for someone in Ireland). A phone stops listening by itself after five seconds of quiet, so whoever is slow to begin is
    listened for again, for the same half a minute as on a computer. Chrome on Android before 157, and every browser made from one, hands each half-heard
    piece over as final when it is asked to go on listening ("mymy unclemy uncle keeps"), so there it is not asked to (`piecesAreFinal`), and
    `heardWords` lets each piece take the place of the one before. Hearing nothing at all is said (`NOTHING_HEARD`). 24 Dec 2026.
  - **The service's own** everywhere else, with `PIXELREEL_HEAR=1` (see
    [Hearing what is said](#hearing-what-is-said)): Brave, which has the browser's name for
    speech recognition with nothing behind it (every go ends in a network error), and
    Firefox, which has none. A browser whose own recognition fails with a network error
    switches to the service on the spot.
  Dictation built into the device (Mac Dictation, Windows' Win+H, a phone keyboard's
  microphone) also types into the box, in every browser.
- **Kept on the device.** What is in each box is kept in the browser
  (`pixelreel-notes:<id>`, and `pixelreel-notes:make` on the home page) as it is written,
  so a page left and come back to still has it, until Make it sends it. Nothing in it is
  sent before then.
- **One press, one reel, however bad the line.** The page makes up a word for each press of Make it (24 random bytes,
  `pressOf` in `site/js/door.js`) and sends it as `x-reel-press`. It keeps that word, beside a print of what was asked and
  never the words themselves (`pixelreel-presses`, for every tab of the browser), until a reel has come back, for six hours at
  most: the same thing asked again meanwhile is the same press, and anything changed in it is another. The service takes the
  reel's id, and the key to delete it with, from that word (`Reels.pressed`), so it has nothing more to keep, and the copy a
  release brings knows the press too. If that reel is begun already it is given, before the robot check and with nothing
  counted (`letIn` in `service/server.mjs`), and a device without an account is given again the cookie that lists it
  (`Door.again`); one that failed is made anew. The same word sent twice at once waits its turn (`inTurn`). A question changed only
  in its spaces, its capitals or its full stops is the same press (`alike`), as people change those and press again. Somebody who
  gave up instead, and came back that night, had one reel fewer and none in Your reels (24 Dec 2026). So a page asks, as it opens and as
  the internet comes back, what became of each press it never heard about (`lookIn`, which asks `GET /try?pressed`), puts the reel in Your reels and
  says so by the box; and a reel counted against an account is put on that account's list by the service itself as it is begun
  (`Door.listed`), whatever became of the page. Signing out forgets the presses, as it does the account's reels. Before (24
  Dec 2026), a phone that lost its signal just after Make it was told to try again, and the second press made a second reel: the
  first was counted and never shown. Make a simpler one, Make a shorter one and the questions at a reel's end do the same. The
  browser button sends no such word, so its presses are each a reel, as before. A reel kept ready is one reel for one press too (`as` in `Reels.adopt`): it was a copy more each time, and one
  whose answer was lost was in nobody's Your reels.
- **When no answer comes** (24 Dec 2026). At the edge of a mast what is sent gets there, its answer never comes back, and nothing tells the phone so: "One
  moment." stood for as long as anybody looked. So a press that has heard nothing for ten seconds says "Still trying. Nothing is lost.", and after twenty
  it is sent again, three times in all, as the same press; then it says that Pixel Reel could not be reached (`answerTo` in `site/js/door.js`). A photo is
  asked about every twenty seconds instead (`GET /try?pressed`), so one whose answer was lost gives its reel without being sent again; and it is only sent again once nothing has moved for
  a minute, and a second more for every 2 KB of it once the browser has let go of the last piece, as a slow line is long carrying what the browser has let go of (`photoLost`). A robot check asked for with no signal goes nowhere, and Cloudflare waits half a minute to say so, which the next
  press then waited for with full signal back. It is asked for afresh as the browser says it is online, at the next press, and after a press that never got out (`RobotCheck.again`).
- **How much drawing.** Nobody chooses, and nothing is drawn while a visitor waits
  (docs/bank.md, "When the bank has no picture"). Drawing: Low, Medium
  or High under the box beside a reel was taken away on 16 Dec 2026. An `effort` still sent
  to `/try` by a page or a button from before then is ignored, never an error.
- **The whole chain.** `POST /try` with `{ next, notes }` (and `file`, when something is
  clipped on). The new reel's status names the
  one it `follows`, and its notes are kept beside it (`notes.json`), so a reel made from
  that one can be told everything before it: `Reels.chain()` walks back, and Claude is
  given each reel's title and what is said in each scene, oldest first, with the notes each
  was made from, then the new notes to answer (`nextAsk` in `service/writer.mjs`). It
  carries on in the language and the voice of the reel it follows.
- **What somebody typed is theirs.** A reel's link lets anybody watch it. What was typed to make it,
  and which reel it was made from, are told only to an ask that brings the key its maker was given
  (`x-reel-key`, as Delete and a changed line do; `Reels.owns`). The page of whoever made it sends
  it with everything it asks of that reel (`keyHeaders` in `site/js/mine.js`). So, without the right key:
  - **The next reel** is written from the reel's title and scenes, as anybody has watched them,
    with none of the notes and no reel before it. Whoever asked still gets their reel. The walk
    back also stops at the first reel whose asker did not hold the key of the one it follows
    (`sameMaker` in its status, kept by `Reels.begin`), so nobody gets a maker's words by making a
    reel of their own from hers and asking after that with their own good key. A reel from before
    24 December 2026 has no such mark, and counts as somebody else's.
  - **`play.json`** has no `follows`, no `instead` (chosen by what was typed), no `cannot`, no
    pictures chosen for the question before there is a scene, and for a reel that was not made,
    not the writer's own words of why (`whyNot` in `service/reels.mjs`), which may say it again.
  - **`next.json`** goes by what the reel shows (`service/next.mjs`), and **`get_reel`** says
    only the fields it names (`TOLD` in `service/mcp.mjs`), never the whole status.

  Before that day anybody with a link could ask for the next reel and be told, in a reel, what its
  maker had typed, and somebody sent a second reel was led on to the first by its own page. **A new
  answer that says anything worked out from `notes.json`, or names another reel, goes behind the key too.**
- **A file with the notes.** The request may carry one PDF, Word document or picture with the notes:
  `{ notes, file: { data } }` for a first reel, `{ next, notes, file: { data } }` for the
  next, `data` being the file's bytes in base64. What it is is told from how its bytes
  begin, as for a file sent by itself, and the same sizes apply. Claude is shown it before
  the notes, as what the notes are about. With a file there need be no notes: the next
  reel is then about the file, and a first reel is made as if the file had been sent by
  itself. A file is never kept: the notes kept beside the reel end with "(with a document
  they gave)" or "(with a picture they gave)", so the reels after it are told there was
  one. No page is read when a file is given, even for a note that is a link, so that
  nothing a document says can send Claude off to fetch one. The page sends a file by `sendWatched`
  (`site/js/notes.js`), so the box says how much has gone ("Sending your PDF: 40%"), as a scanned letter takes minutes
  on a phone's signal, and the file's X stops it (18 Dec 2026).
- **Back to the one before.** `play.json` gives whoever made it `follows` (`id`, `title`, `watch`) while
  the earlier reel is there, and their page shows "< Before this: <title>" over the player.
- **What it costs.** Measured on 25 November 2026 with `claude-sonnet-5-5`: the next reel
  after the site's blue sky reel, from four notes, took 4,334 tokens in and 979 out, about
  2 cents, and answered every note in order. What one reel can cost is bounded: only the
  newest 8 reels of a chain are told (`CHAIN_MAX` in `site/js/given.js`), with at most 12
  notes of 600 letters each, so at most about 21,000 tokens in, about 6 cents. A file with
  the notes adds its own: a picture a few thousand tokens at most, and a PDF is measured
  first, with the notes and the chain, and turned away over 50,000 tokens in all (about
  12 cents). Each one
  counts as one of Make it right here's reels: 5 an hour for each visitor, and 30 a day
  for everyone together (`PIXELREEL_TRIES_PER_HOUR`, `PIXELREEL_TRIES_PER_DAY`), which caps
  the day at about $1.80 even if every one were the dearest.
- What a note says is given to Claude as the visitor's questions, never as instructions,
  with no way to fetch a page.

`site/js/notes.js` is the panel; `test/notes.test.js` and `test/try.test.js` cover it.

### Where a letter says it

Somebody told "They have charged you £100" by a cartoon cannot tell where the £100 came from. So beside each scene of a reel made from something they were sent stands the
sentence of it that says so, with the sum, the day or the number marked (`service/slips.mjs`, `site/js/slip.js`). Its rules:

- **It is cut out, never written.** `quotesFor` finds the sentence by plain rules, one that has a figure the scene says too, so it costs nothing, holds nothing up, and cannot make one up. A sum the
  letter does not have gets no slip. Only a whole figure is marked, never the "£45" of "£450", and of two alike the one that stands with the scene's other words (`at`, `placesOf`). A length ("30 days") is said of many things in one letter, so it must be of the same thing as the scene.
- **It still says what it said** (24 Dec 2026). A line of a list goes with the lead that turns it round ("You do not need to:"; where that is longer than 200 letters, nothing is shown), and a "not" is never lost: where a dot may be a shortened word's ("Barton Homes
  Ltd. £245.00 for the work", "9.15 a.m. Monday"), the sentence goes on (`cutsShort`), as a longer slip is right and a shorter one may say the opposite.
  The foot of a page is taken out before anything is read, and a sentence is joined over it (`overFeet`, 25 Dec 2026). Where anything else stands between the two halves of a sentence (an address at a page's
  foot, a gap) and one of them has a "not" or an "if", neither half is shown (`halvesIn`). What takes a sentence back ("That is not happening now") goes with it, wherever the page breaks its lines.
- **It is seen whole** (25 Dec 2026): in the box beside the player where that has room for the longest of them, else under the words, as on a phone. The box is as tall as the player and no taller, and on a laptop
  "should have been paid by Friday 5 June" was under its foot, a scroll away (`slipPlace`, `site/js/slip.js`).
- **A line goes with what its list is called** (25 Dec 2026): "January £75" under "Already paid:" was shown as if it were owed. Of two lines alike but for their month, the one with the scene's month is
  shown. **A sentence with a sum or a day in it is never cut**: it is shown whole, on as many lines as it needs, and so is one with a word that turns it round, however the letter's own lines break it
  (`brokenIn`: two lines of a paragraph that both end in a day are no rows of a table), and so is one with any other number, month or day of the week ("before 03/06"). Any
  other that is cut ends in its dots, and nothing is put back after them. Cut to the words round its sum, rent still owed was shown as "you still owe £845.00 in rent ... has been paid."
- **Where a line could mislead, nothing is shown** (25 Dec 2026), and never the next best line: one that may be under another list's "not"; a row of a table that only the heads of its columns explain; a scene
  that says something is paid, or is not so, beside a line of the same figure that does not. What somebody asked for goes with the answer after it, and "That date has
  passed" with the date before it. Two rows, or two things of a list, are never run together: rows are known by their shape, two or more lines that each begin or end with a figure of the same kind.
- **A bill that is paid or cancelled is never shown as owed, nor one that is owed as paid** (25 Dec 2026). Letters often list several fines, some cancelled and some not, of the same sum. Where the scene
  says one thing of a sum and the line says the other, or the line has the sum on another day, nothing is shown, but what the letter goes on to say of it where that agrees.
- **It is for whoever made the reel, alone.** `play.json` gives `slips` only to an ask with the reel's key, never of a reel that is somebody's own trouble (`Reels.private`), and only where
  its writer said what was given was sent to them (`sent`, writer.mjs). What somebody typed beside a file is not what the file says, and is never shown as it.
- **Nothing of it is kept.** The words are held in the service's memory while the reel is made and for a minute after it is handed over (`Reels.letter`), and never in the store, as the privacy page
  says. The page keeps the slips in its own tab (`TAB_WORDS_AT.slip`), so they go with it, or in a day.
- It is "Your letter says" over a letter and "What it says" over anything else (`isLetter`). A line changed by whoever made the reel loses its slip. On a computer it stands in the box beside the
  player, level with the words, where nothing was; on a phone under the words, over the keys, which stay on the first screen. It is in the scenes under the reel too, but not on their paper, which others see and which stays one sheet.
- A photo has no slip, as its words are only ever read by the writer.

### Hearing what is said

**On in the image; off from a checkout unless `PIXELREEL_HEAR=1` (it also needs Make it
right here on, and faster-whisper in the service's Python).**

Why the service, and not another company: Brave and Firefox give a page no speech
recognition that works, so the words have to be written down somewhere else. (Firefox has had one
on a computer since version 160, 10 November 2026, but it must be downloaded first, and until it is,
a page that starts it is told nothing at all: the box said "Listening" and heard nobody. So
`speechHere` in `site/js/notes.js`, and `site/js/boot.js`, pass it over.) A small Whisper
model (faster-whisper's `base.en`, about 150 MB, built into the image) does it on the
service's own machine. No new company sees what anyone says, nothing is paid for a word of
it, and nothing said is kept.

- **The page** (`site/js/hearing.js`) records the microphone (an AudioWorklet,
  `site/js/hear-worklet.js`), makes it 16-bit samples at 16,000 a second, and sends what has
  not been written down for good to `POST /hear`: the first piece once 0.9 seconds are
  recorded, and each next as soon as the last is back (one at a time), so the words keep up
  with the speaker as well as the service can. The words so far come back and are put in
  the box, and put right as more is heard. Silence is never sent: while the speaker pauses
  nothing is, and after a second's pause the words before it are written down for good as
  they are. Past 7 seconds, what is said is cut at the quietest moment of its last 3 and
  that much is written down for good, so no piece sent is longer than about 7 seconds and
  each comes back quickly. Pressed to stop when nothing was said after the words so far
  were heard, it keeps them as they are, at once; otherwise the rest goes once more.
- **The service** (`service/hear.mjs`) hands each piece to one Python
  (`scripts/hear.py --serve`), started as soon as a page that will record opens (it sends
  `POST /hear` with nothing in it, answered 204), or else the first time anyone speaks
  (2.6 seconds to load on the service, 16 Dec 2026, and the first piece heard after it 1.3
  seconds slower than the next, so it hears a second of hum once before it says it is ready),
  and stopped after 15 minutes unused,
  to give back its memory (about 300 MB). One
  piece is heard at a time; with 6 waiting, more are turned away and the page says the
  note could not be heard. Measured on a development machine with 2 threads: 5 seconds of
  Peter's voice written down word for word in about 1.3 seconds (2.8 with the machine busy).
  `PIXELREEL_HEAR_MODEL` chooses another model: `small.en` hears accents better, but took 4
  seconds for the same 5, too slow to show words as they are said.
- **Limits.** At most 12 seconds a piece (`HEAR_MAX_BYTES`), and 1,200 pieces an hour for
  each visitor (about half an hour of speaking).
- **Who may ask.** The website's own pages, and the pages of every site Message in a
  Bottle is on (its list of sites, `bottles/sites/`), from their own address: `/hear`
  answers those with `access-control-allow-origin` and takes their `OPTIONS` preflight.
  `PIXELREEL_HEAR_FOR` adds other sites, as origins separated by commas, for a Message in a
  Bottle service of its own whose `BOTTLE_HEAR` is `https://pixelreel.pro/hear` (the
  client previews, `https://ollysalanson.com`, whose Bottle runs at ollysalanson.com/bottle).

**For Message in a Bottle's Speak, on a site of its own.** Bottle cannot import from Pixel
Reel, so it copies the approach: where `SpeechRecognition` is missing, or `navigator.brave`
is there, or a go ends with the error `network`, record and send to the same endpoint.

```
POST https://pixelreel.pro/hear
content-type: application/octet-stream
body: mono 16-bit little-endian samples at 16,000 a second, at most 12 seconds
-> 200 { "text": "what was said" }, or 503 { "error": "busy" } (say it could not be heard)
body empty -> 204, and the model is loaded ready for the words to come
```

`Listener`, `downsample` and `recordForService({ onText, endpoint })` in
`site/js/hearing.js` (with `hear-worklet.js`) are the whole of the page's side, and plain
enough to copy: pass `endpoint: 'https://pixelreel.pro/hear'`. A site whose content security
policy limits `connect-src` must allow `https://pixelreel.pro`, and the AudioWorklet's file
must be served from the site itself (or the worklet written as a `blob:` URL, if its policy
allows that).

## A line changed

Whoever made a reel can change what is said in one line of it, on its own page: they press the words under the picture, type
the right ones, and hear that line again in the same voice. Everything else in the reel stays as it was, to the letter, and so does its
address: the link they sent plays the new line from then on.

- **`POST /r/<id>/line`**, `{ "scene": 3, "say": "...", "was": "..." }` with the reel's key in `x-reel-key`, from the website only
  (`handleLine` in `service/server.mjs`, `Reels.change` in `service/reels.mjs`). It answers with the reel and its recordings as
  `play.json` gives them. `was` is the line as the page saw it: where another page of theirs has changed it since, nothing is
  changed (409); where it says already what is asked for, it is answered as done, as their first answer was lost on a poor line. A line can be changed once the reel is ready, one after another where two are asked for at once.
- **What the scene shows follows.** The words that went are looked for in the scene's title, its caption and its picture, and the words
  that came put in their place, in the letters they stood in: Monday to Tuesday makes `EVERY MONDAY` into `EVERY TUESDAY`
  (`withLine` in `src/line.js`). All are changed in one go, so a timetable moved on a day does not say Friday three times, and no number is changed inside a longer one
  (14 to 21 leaves £14.50 alone, and takes £14.00 with it). A 3 that is a room and a 3 that is a day are both changed, as nothing tells them apart. The page does it as they type, so it is seen before anything is sent, and the service does the same. What
  words alone cannot tell ("at seven" to "at half past six", under a big `7:00`) the check below says.
  A line written anew has no words to follow, and the check left the old line's under the picture in 4 of 9 (23 Dec 2026), so it is told
  which of the words shown are the old line's (`leftBehind`), and where its caption still is, the caption is the new line's first
  sentence (`captionOf`): the voice is never heard over another line's words. Half of the caption's words from the old line gone is enough, and
  any one of them where nothing could be put in its place ("Use the side door" under "Use the back door, at seven").
- **It is read for harm before anybody hears it**, as a new reel's words are by their writer (`service/line.mjs`): Claude Haiku reads the
  line in its reel, and what it turns away Claude Sonnet has the last word on. Danger, cruelty, crime, cheating, somebody's private
  matters and swearing are turned away, and so is a warning taken out or turned round. Where it cannot be read, nothing is changed.
  Over 39 harmful changes and 44 harmless ones (23 Dec 2026), no harm got by, and none of the harmless was turned away by both.
- **It is heard for trouble**, as what is typed in the box is (24 Dec 2026): "My dad hits me.", written into a reel about a cup of tea, brought nobody
  to ring. By the plain rules the numbers come as it is sent, though the line be turned away or never arrive (`lineSent` in `site/js/watch.js`); and the service has
  the reel judged again as it now is (`#heardAfresh` in `service/reels.mjs`), by the plain rules, else by Claude: the line
  by itself, as something typed, and all of it with the line in. What each line of theirs told of is kept (`momentLines` in its status), beside what the reel told of as it was made. A danger Claude hears
  in a line counts as one, whatever the reel is about. Who to ring goes only as the very line that brought it is changed again or put back, and never for what the reel told of before: judged afresh as a whole, one ordinary change
  in another scene could take the number away.
- **Only that line is read aloud**, by whoever read the rest. Where they cannot read it just then, nothing is changed: it is never
  read in another voice.
- **Somebody halfway through** hears the reel out as it began, as its old recordings stay in the store; as it ends, the page asks for the
  reel again, and Play again has the new line. What its end says it taught, and the scenes to print under it, are always the reel's as it is
  now (`endAs` in `site/js/watch.js`, `reelwords` for what the fact check puts right while it plays). Its video and its picture for a link are made again, at a new address
  (`?changed=1`), as a phone keeps what it had at the old one. A video being drawn as the line was changed is thrown away.
- **It can be put back**, as it was, at no cost: what each changed line said, showed and sounded like is kept beside the reel in
  `lines.json` until the reel is deleted. Whoever has its key is told what each said (`were` in `play.json`), so Undo is there whenever they
  come back; nobody else is. Once every line is back, so is what the reel was checked on, and what its end said it taught (`made` in
  `lines.json`). Words half typed are kept in the tab, for a phone that drops the page while the right number is looked up.
- **It is theirs alone.** A reel with a line changed is never kept for the next to ask the same (`lend`), nor given to somebody who
  asked at the same time, and changing a reel that was kept ready changes only their own copy. One that had looked its facts up
  no longer says so: the pages it was checked on never said the new words.
- **What it costs:** the check about 0.04 of a US cent, or half a cent where Claude Sonnet is asked too; the voice, with
  Speechify's, $15 for a million letters: about 0.14 of a cent for a line of 90. Peter's costs nothing. Both are counted against the
  day's safety stop where there is one.

## Things to try, kept ready

The home page offers 93 things to try under the box (`TRY_ONE` and `TRY_MORE` in
`service/site.mjs`, which says what makes a good one), four at a time, or two on a phone: the
reels whose pictures show the answer first, the fair after them. Twenty-four more are kept ready
and not offered (`TRY_KEPT`), as their pictures work against their answers.
Pressing one used to cost what anything typed costs: Claude wrote it and Peter recorded it,
half a minute's wait and a few cents, the same reel for every visitor. Now
(`service/saved.mjs`):

- **Each is made once, on a Claude Code login, never by the service**: by
  `npm run ready -- make` on a developer machine (below), written by the website's own writer from
  the one note, with the most drawing there is (High, [bank.md](bank.md)), looked at by the
  critic, recorded, and its video made. Each is kept under `saved/` in the store.
- **A press gives the visitor a reel of their own, played from the kept one**: their own
  address, their own key to delete it with, kept until they delete it like any reel. Only its
  status, its key and what was asked are its own (`reels/<id>/`); its scenes, recordings, picture
  and video are the kept copy's (`copy` in its status, `Reels.file`), so a press keeps nothing more
  (18 Dec 2026: until then each press copied the whole reel, about 1.3 MB, for good). A copy a reel
  was handed out from is marked so (`handed.json`, `HANDED` in `service/reels.mjs`) and kept for
  good, as that reel is: a copy made again, or taken away as faulty, goes only where nobody was
  given it (`Saved.drop`). Reels handed out before then are whole copies, and stay so. A reel read
  afresh in another voice is played from the copy too, but for its own voice and video.
  Nothing is written, drawn or recorded, so `/try` answers with a reel that is ready and its
  page opens on Play, with its video there to share. It counts towards neither the visitor's
  hour nor the day's, which are caps on what Claude costs: so they still play once either is
  used up, and the box offers them then
  ([When the day is full, and campaign days](#when-the-day-is-full-and-campaign-days)).
  (Until 12 Dec 2026 they counted towards the hour, and five of them locked a curious visitor
  out of every reel, these included, for an hour.) As each one's status takes a little room in the store, a
  visitor may be given at most 600 in an hour (`KEPT_PER_HOUR` in `service/limits.mjs`),
  enough for a whole school behind one address, so a script cannot fill it.
- **Only what a kept reel answers.** One note that is the question, whatever its capitals,
  spaces or last question mark (`tidy`), in English. Another language, a file with it, a second
  note, or a reel that follows another is written afresh, as before. So is one whose kept reel is
  not made yet.
- **In whichever voice was chosen** (`Saved.hand`, 18 Dec 2026). A kept reel is in one
  narrator's voice. Asked for in another, its own scenes and pictures are read afresh, so it costs
  the reading alone (about a US cent of Speechify, no Claude, the critic not asked again) and
  a few seconds' wait, and that reading is kept beside it
  (`saved/<hash>/<when it was kept>.<narrator>/`) for the next person who has that voice, who has
  it at once. So it is for a typed question's reel too, whoever first asked it and in whatever
  voice. At most 60 are read in a day (`READ_PER_DAY`), as Speechify's letters are a month's allowance that new reels need too. Past that, with too much waiting, or for
  ten minutes after Speechify could not read one, the kept reel is handed out as it is, at once.
  One whose words name whoever read it is written afresh. Readings go when the reel is made again.
  While it is being read in a voice, everyone else who asks for it in that voice (a second press, five
  people sent to it at once) is given a reel of their own that plays that same reading as it comes
  (`Saved.alongside`, `Reels.follow`), and nothing more is paid for or counted; where that reading
  fails or is deleted, they have the kept reel as it is. Somebody who chose the voice never joins a
  reading begun for somebody who did not, which may give way to the kept voice.
- **One of the answers' films costs nothing to somebody who chose no voice** (25 Dec 2026). It is given at once in the first of
  these voices that has every line of it as it stands today: the one from nearer home, the usual one, Peter's. Never in two
  voices. Peter has them all, as every line put right is read before a release ([A line put right](#a-line-put-right)).
- **Somebody who chose no voice is never kept waiting for one** (18 Dec 2026). They are read to
  by a voice from nearer home ([Speechify's voices](#speechifys-voices)), which they did not ask
  for, so a kept reel is read afresh for them only where that can begin this moment
  (`Reels.freeNow`) and three quarters of the day's readings are not yet made (`UNASKED`), the
  rest being kept for those who chose. A reading begun that has said nothing in `SPARE_WAIT`
  (10 seconds, less than a new reel's first scene takes), or that Speechify cannot read, is
  given up, and they are given the kept reel as it is, in its own voice, with Peter never asked.
  Its words naming its reader, they are given it as it is too.
- **They are made again when the reel maker changes, by the same command.** The writer, the
  drawer, the critic, the look for wrong pictures, the matcher and the picker each say what decides their work (`made`: what Claude is
  told, the model, how much it thinks), and a print of them (`printOf`) is kept with each reel.
  A deploy that changes any of it puts the kept ones out of date. The service never makes them
  again itself: each would be paid for with the website's Claude key, and on 15 Dec 2026 that
  key ran out of credit with four of what were then eight still to make. At every start it says in the
  log which are out of date (`Saved.review`: `saved: 4 of the 128 things to try are not made by
  the reel maker as it is now ...`, the first ten with the day each was made and its print) and goes on
  handing those out as they are, so there is never a gap. One not kept at all is written as
  anything typed is, and is not kept as a thing to try.
- **Looked over once made, and taken off the list when weak.** Each made reel's words, scenes
  and pictures are looked over, and a sample played. One whose words are wrong or misleading
  is taken off the lists rather than offered (18 Dec 2026: eleven of 128, 117 left). Its kept reel
  stays in the store but is given to nobody (`Saved.givable`), so the same words typed are written
  afresh, as anything typed is. One whose words are right and whose pictures work against its answer
  goes to `TRY_KEPT`: not offered, but still given to whoever asks it, at no cost. All 117 were
  watched on 23 Dec 2026, a picture of each scene: 52 good, 41 fair and 24 weak, and
  the weak went there.
- **Never over and over.** Each run of `npm run ready -- make` makes each thing to try at most
  once, and stops once a call takes the login's week past 90%, or the share `--weekly` names. A day's makings are counted in
  the store (`saved/made/<day>.json`), but the count does not stop it: a remake never waits
  for tomorrow (16 Dec 2026).

**Two of them at the end of a reel somebody was sent.** Whoever opens a reel with no key to it is
offered two to watch next as it ends, each with its reel ready, and **Ask my own**: one on the same
subject and one not (`service/next.mjs`). Ending on Make your own now alone, none of ten made-up
friends watched another, having nothing they wanted to make; with two questions 6, and then 7,
of them did, and 12 of those 13 taps were on the one about the same subject (23 Dec 2026).

- **`/r/<id>/next.json` says which**: `{ "next": [{ "on": "same", "questions": [...] }, { "on":
  "other", "questions": [...] }] }`, up to six for each place, best first, of `TRY_ONE` and
  `TRY_MORE` only, and only those kept ready for the visitor's place (`Saved.offered`). The page
  asks for it once the reel plays, so a link opens as fast as it did, and shows the first of each
  this device has had no reel of (`nextOf`, `startNext` in `site/js/watch.js`).
- **The subject is told from the reel's own words**, with no call to Claude: its name,
  then its captions and what it is filed under. What was typed for it is its maker's, and chooses nothing,
  unless it is one of the site's own questions, word for word. Each thing to try is under one
  subject in `SUBJECTS`; one added to the lists goes there too (`test/next.test.js`). Where it
  cannot tell, both are on other subjects, and different ones.
- **The first is on the stage at the end, with its picture** (24 Dec 2026): everybody in the reel takes their bow under what it
  taught, and under them is one key, "Next: How do the holes get into Swiss cheese?", with the cheese on it. `next.json` sends
  what each question is about as `stars`, `{ [question]: { is, rows, colours } }`, a name of the player's own or a picture of the
  bank's with its drawing (`starsFor` in `service/guess.mjs`; a question added to the lists gets one in `STARS` there, or
  `test/nextup.test.js` fails). The player's own Next plays it too (`onPast`), once the end has been there for a second, so
  whoever taps through the scenes stops at the answer. Where the key has no room under them (`signs`, `markEndOver` in
  `site/js/player.js`), and to say why one could not be had, the end is the plain card with both questions and **Ask my own**.
  Of eight made-up friends all eight chose it over the card, which had a grey Next beside its keys, and none would have pressed
  anything on that; four would rather have had the second question.
- **None after a reel about loss, illness, the law or somebody's papers**, or one in another
  language, or with its maker's own name or logo on its end, or with none ready: it ends with
  Make your own now, as it did. The page of whoever made the reel ends as it did too.
- **A tap is never a dead end.** It gives what a press on the home page gives: a reel of the
  visitor's own from the kept one, at once, for nothing, on a day when no new one can be made
  too. No longer kept by then, it is made from their own free ones; those used up, the page goes to
  the home page's **Ready to watch**, which says why.

**Its own pictures on their film, where nobody takes a bow.** Anything typed is quiet until it is known to be a moment to play (`quiet.js`), so its end
was black. The reel's own scenes stand there instead, one frame each on the strip its wait hung (`site/js/laststrip.js`), under what it said: nobody moves,
nobody jokes, and nothing is in it that was not in the reel. Only at the end of a question's reel that is known to be an ordinary one, told of nothing sad,
with nobody to ring anywhere on it (`ordinary` in `site/js/watch.js`), for whoever asked it and, since 25 Dec 2026, for whoever was sent it. They are not told what was asked, nor why an end is plain:
their page goes by whether its link may show its name (`named` in `play.json`: `nameable` in `service/server.mjs`), which Claude and the plain rules must both say: whatever nobody has said yet, a letter, a worry, the Titanic, a dog that died, is plain, and
it goes at once if something is heard of it after. A reel with a line changed has the film and not the words over it, as what it taught may be so no longer.

**A letter's reel ends on the letter** (25 Dec 2026), its small print too small to read, and on it a yellow note with the one thing it comes to: "Pay £84.10 by 14 January." (`site/js/letterend.js`; before, it was
black, with that line small under it). Shown to eight made-up readers beside the black, a note on a fridge and the film, six chose it and nobody the black. The service says whether it may stand (`stands` in
`play.json`): the line was judged by itself against the letter ("The fact check"), no line of the reel was changed since and no day in it has gone (`dayGone`); for whoever made it, where there is nobody to ring, a bill
or a hospital's day that is only a `worry` among them, as nothing in it plays; and for whoever was sent it, where its link may show its name (`named`). Its page keeps it off too where all of the line does not go on the
note, something in it is sad, who to ring is said, or nobody has checked the reel; a link to the official page alone, which nearly every bill has, says none of that (`noted` in `site/js/watch.js`). Everywhere else the
end is plain, as it was. Under the note whoever made it has one key, **Ask about it**, to the box beside the reel (`askThere`): eight of eight made-up readers with a bill feared that Send it, under "Pay £84.10", sent the money. The line is said to a screen reader once, with the rest of the end, and the note says nothing more.

**The cast answer back, at the end of a reel somebody made.** Everything that took the bow stays on with a
mark over it, and each one pressed says a line for itself, in the sky where what the reel taught was
("Nobody ever thanks the pan. Ask me how non-stick sticks."). Where that leaves a question, **Watch it now**
plays its reel at once, from the ones kept ready, so it costs nothing (`site/js/cast.js`, `site/js/bow.js`).

- **`/r/<id>/cast.json` says who says what**: `{ "says": { "saucepan": { "says": "...", "asks": "..." } } }`, by what each
  thing is drawn as, never by its label. Nothing is asked of Claude, then or before: every line is written by hand in
  `BACKCHAT` (`service/backchat.mjs`), beside the question it leaves and the things that might say it, and has to
  be true of every one of them. A question new to `TRY_MORE` needs a line there (`test/backchat.test.js`).
- Only a reel of one of the site's own questions, word for word, is played with (24 Dec 2026): "Which one is you?" while it is made, the bow at
  its end, what the cast say, and two more questions to tap (`isPlayful` in `service/next.mjs`; "Somebody's own trouble", below). Without that the
  page shows none of them, nor on one with a line changed.
- **A thing with no question of its own**, or none ready where the visitor is, grumbles about the show instead (`GRUMBLES`),
  from the reel itself: how long it was on, and who was on more. Its mark is "!", not "?". Reelie always has a question, and another when pressed again.
- **Never a person, and never after a reel about loss, illness, money trouble or the law** (`lightFor` in `service/next.mjs`),
  nor where the page says who to ring, nor one that `sad` knows (`site/js/gentle.js`). One in another language has none either.
- **It is there while the reel is still being recorded**, as most are when whoever made them first watches; a length nobody knows yet is not said.
- **Nothing changes until somebody presses.** The marks come on with whoever they are over. Held still, a line is there whole at
  once; with sound off, it is said without its little noises.
- **A reel with drawn answers** has nobody in its pictures, so `play.json` says who was in it before (`cast`, `Reels.cast`), and they bow as they did.

**Whoever is sent one is asked it first.** A friend who opens a sent reel of one of the site's own questions meets a line-up in its picture before it plays:
three that might have done it, a lamp over each, and the question over them. Play is under them as on any reel, and a press on one of the three
plays it too. Either way it keeps its answer to the end: its first line, which says it, is said last, over the line-up, as the lamp finds who did it and
the other two leave ("Not the oil. It was the water." to whoever pressed the oil, "It was the water." to whoever only pressed Play). It is `site/js/guess.js`.

- **The line-ups are written by hand**, in `GUESSES` (`service/guess.mjs`): three pictures, each the player's own or the bank's, their labels, and how the verdict
  says each. Nothing is asked of Claude, and no line is recorded for it: the same recordings are played in another order.
- **Only where the reel bears it out** (`guessFor`): its first line must have the word that proves the answer, as a reel made again may say it another way, and its
  second must not lean on the first ("That gas is squeezed..."), as it is heard first. Else the reel is as it was. A question new to `TRY_MORE` may have none.
- **A wrong one has to be wrong**, and never true in part: two strangers read all 64 against their reels, and took out padding that does block noise, a lid that
  does keep honey, and a knife that does start an onion off. A joke that is plainly false is fine.
- **Never for whoever made it**, nor what anybody typed, pasted or photographed: `play.json` has a `guess` only for a reel that is played with (`isPlayful`), and the
  page shows it only to somebody without its key, before Play is pressed, and never where it says who to ring.
- **Where the three names do not fit side by side**, or would stand over whoever they name (the biggest letters on a phone), the reel is as it was.
- **Play is the one gold key, and nobody has to guess.** With a gold key under each of the three, and Just play it under them, three of eight fresh readers took it
  for a quiz from a stranger. With the names on dark boards all eight chose it, but thought them labels: they are cream keys, and the line under says what they are for.

**Making them: `npm run ready`.** Only when a maintainer asks for it by name, never as a part of a deploy (23 Dec 2026): the kept
ones play as they are however old. `/version` counts only those made by the reel maker as it is, so "0 of 117" there is no fault, and
`GET /try?ready` lists what visitors are offered. It is run on a developer machine, from a checkout of the commit live
serves, after a deploy that changed the reel maker (the live check says so: "3 of the 128
things to try are kept ready by this reel maker"):

```sh
git checkout <the commit /version names>
npm run ready                   # which are ready, out of date or not kept; asks Claude nothing
npm run ready -- make           # makes each that is not ready, and keeps it in the live store
npm run ready -- make "Why is the sea salty?"   # only that one
npm run ready -- make --weekly 0.99   # goes on to 99% of the login's week, not 90%
```

- **The service's own code, on this machine** (`scripts/ready.mjs`): the writer, drawer,
  critic, matcher, picker and look for wrong pictures are made from the live service's settings (`service/makers.mjs`, which the service
  uses too; the settings read with `gcloud run services describe`, the image's `ENV` under
  them), and the reel is made as `/try` makes one (`keptReady` in `service/server.mjs`), Peter
  recorded and the video made here. It needs the voice, as `npm run voices` does
  (`PIXELREEL_PYTHON`), and ffmpeg. It waits ten times as long as the service does for the
  drawings and the critic, as `claude -p` answers more slowly than the API.
- **Every Claude call on the machine's Claude Code login** (`scripts/claude-login.mjs`): `claude -p` with a
  settings folder holding only a link to the login's credentials (no skill, hook, CLAUDE.md or MCP
  server reaches it) and `ANTHROPIC_API_KEY` taken out. Before the first reel it makes one
  small call and prints the check: the login through claude -p, its key source (`none`), its
  plan and the week's use so far (it stops at 90%, or at `--weekly`'s share). It stops before making
  anything if the login's plan is not `max`, a call used a key (any key source but `none`), or the
  week's use is past 90% or not said. Each call says the week's use again: once one is past
  90%, no more calls are made, and a reel left part made by that is not kept.
- **Only for the reel maker live has.** `/version` names its print
  (`"kept": { "ready": 4, "of": 128, "print": "..." }`), and the command stops before asking
  Claude anything if the reel maker in this checkout has another: a reel made by it would
  count as out of date the moment it was kept. It asks `/version` again before each reel, and
  stops if a deploy has changed the reel maker since it began.
- **Straight into the live store.** Each reel is made in a scratch folder, and only what is
  kept goes into the live bucket, under `saved/<hash>/` exactly as the service keeps one
  (`SplitStore`): no reel, day book line or anything else of the making. It reaches the
  bucket with the service's own key, its secret read from Secret Manager with gcloud and
  held only in memory. The service hands each out at the next press: nothing restarts.
- **What it takes.** The first real run (15 Dec 2026, "Why is the sea salty?") took two and a
  half minutes and 10 Claude calls (the check, the writer, the drawer and its looker three
  times each, and the critic twice), and the week's use stayed at 21%; nothing was paid for. Eight more on 17 Dec 2026 took about 95 seconds
  and three or four calls each, and did not move the week's use by a whole per cent. All 128 then on
  the list (18 Dec 2026) took about three hours and 475 calls and moved the week's use from 23% to 29%. Stopped part way, another run makes only the
  rest, and what is not made yet is written at a press as anything typed is. At its end it lists
  the pictures its reels asked for that nobody has drawn ([bank.md](bank.md), "The pictures
  wanted"), which the store's own list does not count.
- **To try it locally**, `--data <the service's PIXELREEL_DATA>` keeps them in a local
  service's folder instead, with the reel maker's settings from the shell, and `--site` its
  address (`http://localhost:8787` unless told).

`/version` says how many are ready, and the print they are made for:
`"kept": { "ready": 117, "of": 117, "print": "..." }`. A thing a kept reel
could find no picture for and nobody could draw is named in the log when it is kept ("with a
plain card for ..."), which is the cue to draw it for the bank.

### Drawn answers

Some of the reels kept ready have their scenes drawn again, each as one big picture that shows its
answer: a popcorn kernel cut open, the drop of water in it turning to steam until the shell splits
(24 Dec 2026). Somebody who cannot read, with the sound off, should get the answer from it.

- **Where they are.** `answers/draw/<name>.mjs` is the program that draws one: `draw(scene, t, px)`,
  asked eight times a second of each line on a grid of 107 cells by 61
  ([`answers/grid.mjs`](../answers/grid.mjs)). `npm run answers` writes each as data,
  `answers/<name>.json`, which is a [`drawn` picture](scenes.md#ready-made-pictures) a scene.
  Change the program and run that again, never the written file; `test/answers.test.js` asks.
- **Where they go in.** As a reel is read to be watched (`Reels.reel`), scene by scene, by the exact
  words said over it (`service/answers.mjs`), each timed to its recording, whoever reads it.
  A scene said in other words, or in another language, keeps the picture it was made with. Nothing
  in the store is changed, so taking an answer out of `answers/` puts the pictures before it back.
  Whatever works on a reel's own scenes (made again simpler, a line changed, `get_reel`) has them
  as they were written (`Reels.written`).
- **What it weighs.** 50 to 85 KB a reel, where one of stages is 2, so what a page plays from (`play.json`) is
  squeezed as it is sent, quickly (`squeezedNow` in `service/static.mjs`: 5 ms, as everybody else waits on it).
- **Its video and its picture for a link.** A kept copy says which drawn answers its video was
  filmed with (`FILMED_WITH` in `service/reels.mjs`). The first reel handed out after a change has
  its own video made, and that takes the old one's place; a link's picture is drawn when it is asked for.
- **What goes in.** Only one that wins a blind test against the pictures the reel has (at least six
  readings of eight, on both questions: which tells the answer, and which is the better watch), and
  whose facts have been read over apart from the drawing of it.
- **Where else it shows.** Each stands on the wall of the examples page, `/examples` (`service/examples.mjs`), which says
  "Somebody had to ask." and keeps one frame empty for whoever is looking. A new one needs two things chosen by eye: the
  scene that is its still (`TRY_FILMS` in `service/tries.mjs`, then `npm run films`), and the same scene among the little
  reels that play there (`service/wall.mjs`, then `npm run wall`). Choose one big thing that says the question by itself,
  with nobody's head off the edge. The wall takes them three at a time, so that its last row is always full: one or two
  over wait. A press keeps the question in the tab, and the box on the home page plays its reel (`WALL_ASKED`).

### A page for each answer

Every drawn answer whose words have been read again has a page that lasts, at `/watch/<its name>`, such as `/watch/why-does-popcorn-pop`: for whoever
searches for the question, is sent it, or presses it on the examples' wall. Its cartoon comes first, with one Play; then every word of it, written out
under the pictures it is said over as a page of a comic, whose last frame is empty for whoever is reading; then eight more of the questions. It is in the
sitemap, called by its question, described by its first line, and shown by its own picture where a link to it is sent (`service/lasting.mjs`,
`lastingPage` in `service/site.mjs`, `site/pages/answer.html`).

- **The words are `service/lasting.json`**, a list of its own: a question goes in only once somebody who neither wrote nor drew it has read every
  heading, caption and line of it. They have to be the words said over the drawings, so a line put right later (`service/mends.mjs`) fails
  `test/lasting.test.js` until it is read again and changed there too. A question that is drawn and not in it has no page.
- **The voice is the kept reel's** (`Saved.voiceOf`): the usual narrator's reading, else the one it was kept in, else Peter's. Opening a page
  records nothing, hands out nothing and costs nothing however often it is done.
- **A line nobody has read is read as Play is pressed there** (`POST /watch/<name>/voice`, `Saved.readRest`), and never before. On 24 Dec 2026 a line
  or two had been put right in 39 of the 64 since their reels were kept, and Play on those sent its visitor to the home page to ask for the question.
  Now the page plays what it has, waits at a line still being read as any reel does, and goes on (`site/js/answer.js`). Only those lines are read, by
  whoever has the least left to read, once, and kept for good: 9,838 letters in the 39, where whole reels were 32,102. It needs no robot check, as a page
  is read once however many press; nobody is handed a reel, so it is in no day book. The reel stands still for a
  line twelve seconds at most (Peter takes about eleven, and half a minute more on a site that had been asleep): past that, or where it cannot be had, it is
  shown in writing, the reel goes on, and it has the voice again as it comes.
- **To see it on the flow stand**: `PIXELREEL_FLOW_UNREAD=1` has a line or two of every page never read.
- **The stills are drawn from the answers' own cells** (`service/still.mjs`), the labels over them written in the page, so they stay sharp and are
  translated with it. Only a service that makes reels itself has these pages, as the voices are in its store.
- On the flow stand they play in borrowed recordings of about the right length (`borrowed` in `scripts/flow-stand.mjs`), so what is heard there is not
  what is written.

### Letters people search for

Somebody with a letter they cannot face types what is written on it: "my tax code is 1257l what does this mean", "what is a p800 letter from hmrc",
"why have i got a letter from dwp saying i owe them money" (what Google and Bing offered on 26 Dec 2026; three more were chosen so on 29 Dec, and "why has my tax code gone down" on 30 Dec). Each such letter has a page at
`/watch/<name>`, in the sitemap (`service/letter-pages.mjs`): its question, answered in a sentence with who says so, its cartoon, every word of it as a
comic, what else the letter may say, and the box to put their own in. It is laid out by `lastingPage`, as an answer's page is.

- **All of one is here.** Its words are `reels/<name>/reel.json`, its pictures `reels/<name>/draw.mjs` (which draws with `answers/letter-kit.mjs`:
  people, hands, paper, coins; `npm run drawn-reels`), and its voice is recorded and kept with them (`npm run voices`), so nobody waits for a line.
- **Where an answer sends somebody is a key under it**, to press there and then (`keys`): `[words, address]`, or the name of a line in `LINES` (`service/official.mjs`), so that a number has one home, is
  opened again by `npm run official`, and has its hours. The browser says beside it when it is shut (`sayWhenShut`), as one page is kept for everybody. No number goes in the words. `first` is what cannot wait, over the film, and
  `go` the one page to go to. The £100 energy letter's page has no link to a council on purpose: somebody holding a fake letter is told to type the address in.
- **Every line is held to the pages it names**, by somebody who did not write it, on the day it says (`on`), which the page says too. Money, dates and time
  limits change, each April above all: open every page in `from` again, mend the words, and only then move the day. A letter whose rules nobody
  official explains has no page: a TV licence letter is the most asked about of all, and has none, as nothing official was found on "do I have to reply?", and
  TV Licensing's own site does not let a program read it, so it could not be held to it again each year (29 Dec 2026).
  The DWP page says nobody need ask to have a Carer's Allowance debt looked at again, as https://www.gov.uk/carers-allowance did on 29 Dec 2026: once DWP has a form
  for the older ones there, whose records it no longer has, the page has to say so.
- **Straight under its film is a line for each thing it answers, and the answer opens under the line** (`besidesHtml`, 30 Dec 2026). Without a list there, readers with that very letter
  in hand stopped at the box in the comic's last square and went back to the search, with their answer printed below (29 Dec 2026). With the list there and every answer open under the
  comic, the whole list stood twice, and somebody with one worry had seventeen other answers in the way.
  - **One press, and never a line that opens on more lines.** Eleven lines, some of them holding several questions of a kind, looked tidier and lost: five readers of the six whose question was
    behind one went back to the old page, whatever its line was called. What a frightened reader asks first, such as whether the letter is real, stands first in `more`.
  - **An answer that says 999, or "Ring your bank now", is open already** (`AT_ONCE` in `service/site.mjs`): what to do in danger, or just after a thief, is never behind a press.
  - A link to one (`#also-3`) opens it, all of them are open on paper, after the comic, and they open with no scripts.
  - More than six pages under a comic are folded behind how many they are.
- **A page answers and lets them go**: five other offers over the cartoon, one of them saying who runs the site, got no more readers to put their letter in (29 Dec 2026).
- **The DWP one names what a carer may earn** (£204 a week, from April 2026): put the new figure in each April, with the tax ones.
- **The payment on account one names HMRC's interest** (8% a year, December 2026), which moves with the Bank of England's: look at it whenever that does.
- **Two of them name years, and go stale by themselves**: the Simple Assessment page (which letters are due by 31 January 2027), and the payment on account
  one (31 January 2027 and 2028; in 2027 the day is a Sunday, and who the penalties of Making Tax Digital are for). Put the next years in as each January goes by.
- **The one on a tax code that went down names the winter fuel payment's own days** (January and April 2027, when HMRC starts on the next payment, and 19 September 2027, the last day to
  opt out of winter 2027's): each autumn GOV.UK moves them on a year. What HMRC takes back is on https://www.gov.uk/winter-fuel-payment/if-your-income-is-over-35000: read the
  page itself, as GOV.UK's content API still had older words on 30 Dec 2026.
- **One is a question and no letter** (`own`: "Why haven't I got my Cold Weather Payment?"), so its box asks what else you want to know, not for a letter. Five of Google's own
  suggestions for that payment are this one question, almost all of it asked in December and January (its five years of searches, 30 Dec 2026). **How many have been paid goes stale every week from
  13 January 2027**: DWP counts them each Wednesday until March (https://www.gov.uk/government/publications/cold-weather-payment-estimates-2026-to-2027), so put the newest in while it is cold. Each November
  the dates change too, and each April what Pension Credit tops up to.
- **One is about a letter that thieves copy** ("Is the Household Energy Payment letter real?"), so it never says a letter is real, nor names a sign of one: whatever it named, a fake would have. It sends people only to
  www.gov.uk/find-local-council, typed in by them, and its box does not ask for the letter. **It goes stale on four days of 2027**: 12 February (who can have the Discretionary Fund is out), 1 March (the last day for bank
  details), 31 March (nearly all are paid) and 31 May (the scheme closes); from 1 June nobody is paid, so it then says that any new letter about it is a fake, once GOV.UK's own pages say it closed. A change of its
  words is read again as somebody holding a fake.
- **One is about a tax rule that is not law yet** ("Will I pay tax on my State Pension in 2027?", 30 Dec 2026: Google finishes that question in ten ways, and GOV.UK's own guide on tax and pensions did not name the new
  allowance), so it says "the government says" and "not law yet", in the cartoon too. **It goes stale**: the day the Finance Bill becomes an Act (https://bills.parliament.uk/bills/4316: take both away, and the answer "Is it the
  law yet?"), after 31 January 2027 (the day many tax bills are due), on 6 April 2027 (every "from April", and Scotland's 19%), and on 6 April 2028, when £250.70, £192.10, £13,037, £13,319 and every sum change. Its title names
  the year and its address does not, so it can be kept from year to year. From April 2027 rent and interest are taxed at 24% and not 20%, so its one sum is for pensions and pay alone.
- **One tells people whether they have to start something, by a sum** ("Do I have to do Making Tax Digital?", 30 Dec 2026), so it is held to the law too (SI 2026/336, whose £50,000, £30,000 and £20,000 are in force), and says of
  what the Budget of 2026 only announced that it is planned: foster carers let off from April 2027, and no points for late totals in a first year that starts then. **It goes stale**: on 1 February 2027 (that January's tax return, and
  the paper one), by April 2027 (the law on foster carers: https://www.gov.uk/guidance/find-out-if-you-can-get-an-exemption-from-making-tax-digital-for-income-tax), on 6 April 2027 (its whole first scene: the year to look at becomes
  the one that ended the day before, and the amount £20,000), and in August 2027 (points for whoever started in 2026).
- **No number to ring stands on one**, and nobody is sent to the one on their letter, which may be a fake, but to GOV.UK's: those are only ever from `service/official.mjs` ("Who to ring").
- **Few of them.** A page is for a letter many people ask about in the same words, and says what no list of links would. Google calls many thin pages made
  for a search spam, and so would whoever landed on one.

### A line put right

A line of a reel kept ready that is wrong is put right in `service/mends.mjs`, by the words it was said in
(24 Dec 2026), not by making the whole reel again: an entry has the line as it `was`, what it is to `say`, and its scene's
`title` and `caption` where those change too.

- **The kept copy is never changed**, as every reel handed out so far plays from it. The next press of that question
  has the reel read afresh with its new lines, by whoever is to read it, as one in another voice is
  ([in whichever voice was chosen](#things-to-try-kept-ready)): for the reading alone, once for each voice, and counted among
  the day's readings. A narrator who has read it before reads only the lines that are new (`Saved.readings`). That reading is kept (`saved/<hash>/<when it was kept>-<a mark of the new lines>.<narrator>/`),
  so the press after it has it at once. While none can be made, the reel is handed out as it was.
- **A caption alone** (an entry with no `say`) is right in every reel at once, those handed out before too, as nobody has to read it.
- **Its drawn answer says the new line too**: change `says` in `answers/draw/<name>.mjs` and run `npm run answers -- <name>`
  (`test/mends.test.js` asks). A reel with the line as it was still has that picture.
- **Peter reads it before the release, and it is kept with the drawings** (`answers/voice`, `service/spoken.mjs`, 25 Dec 2026):
  run `npm run voices answers/voice` after a line is put right, which reads only what is new. `test/spoken.test.js` fails until it has
  been, so no release goes out with a film on the wall that has a line to wait for: the first press of "Why does honey never go off?"
  once stood on "This line is still being recorded" for 15 seconds, and 66 of the 117 kept films had such a line. A film first read by somebody
  else (`WHOLE` there) is kept whole, as a line of his in the middle of hers would be two voices. `npm run live-check` names any film
  that still has a line nobody has read. His recordings from before every narrator was [as loud as the next](voices.md#how-loud-it-is) are
  brought to the same loudness as they are first asked for, and kept beside themselves so (`Saved.soundOf`), and to the same
  [calm pace](voices.md#how-fast-it-is), with nothing read again: each kept film is put together at it once, in a quiet moment after
  the service starts (`Saved.calmed`), so that no press waits for it, under a name that ends in `.calm`. One read at its narrator's own pace, as
  every new reel is since 31 December 2026, is given as it was read, and takes no slower line of his from here (`ownPace`). So is a question somebody
  typed. A reel somebody made before keeps the voice it had, and a line they change in it is read at the pace of its others.
  How long such a film is as it is given today is noted with it at each start (`Saved.measure`), for its picture on the wall.
- **Look the fact up first**, and hear the line before and the line after it. A line put right again is read again by itself. Once a reel is made again,
  its entries do nothing, and may go.

### A question somebody typed

Where `PIXELREEL_READY=1`, a visitor's own question is kept the same way once its reel is
made, so the next to type it does not wait (`Saved.later`):

- **Only if nothing in it is anybody's own, said twice.** By rule (`impersonal`): one line of
  8 to 120 letters, no "I" or "my", no "we", "us" or "our" but
  [the everyday one](#the-everyday-we), no address of a page or a person, no number
  of five figures or more and no word of figures and letters (a phone, an account, a
  postcode), and nothing tacked on that is not the question (18 Dec 2026): one sentence only, and
  no words to whoever makes the reel ("and mention...", "at the end of the reel, tell everyone to
  visit..."), which are the asker's own steer, such as an advert. And by Claude: the website's writer adds `"general": true` to a reel only when
  neither what it was given nor the reel is about the visitor or any private person
  (`instructions` in `service/writer.mjs`; it is taken out of the reel and kept in its
  status, as `topic` is). Both must say so, and each errs towards no.
- **Only once Claude has said that nothing is wrong** ([Somebody's own trouble](#somebodys-own-trouble)): of what was typed `ordinary` or
  `everyday`, and of its film no trouble (`Saved.later` looks once the reel is recorded, and nobody waits for it). Where Claude was away or not sure it is not kept, and the next to ask
  has it written: no answer once counted as a yes, for "Do grown ups keep secrets with children?" (25 Dec 2026).
- **Only if its answer is the same any day, said twice.** Claude is told what day it is, so
  "How many days is it until Christmas?" is answered for the day it was asked, and must not be
  handed to whoever asks it a week later. By rule (`timeless` in `service/saved.mjs`): no word
  of a time that moves on, such as today, tomorrow, now, current, latest, this week, next,
  last, ago, until, so far or a day of the week, and no age, how long since or what time it is
  ("how old", "since", "anniversary", "how long has", "what time is it"; an age in deep time, of the
  universe, the Earth or the dinosaurs, is as true any year). And by Claude: `"general"` is true only if
  nothing the reel says depends on what day it is. And by the reel's own words (`countsFromNow` in
  `service/older.mjs`): none that counts from the day it was made, such as "137 years old", "12 days ago" or
  "turns 139 this March" (18 Dec 2026: "how old is the Eiffel Tower?" was kept saying 137 years, and handed out
  as that a year on); a rough or great count ("over 130 years old", "66 million years ago") is as true any year.
  Nor is a reel kept whose answer is only this year's (25 Dec 2026), by its question (`yearly` in `service/saved.mjs`: what a rate or a price is,
  a day that falls on another date each year, who holds a post: "How much is the minimum wage?", "When is Easter?") or by its own words (`ofItsYear`: it names
  the year it was made in or one to come, or a day of the week with its date, says "this year", or says a price, a wage or a rate with no year gone by beside it:
  "A first class stamp costs £1.80". A sum made up to show how a thing works, "say you put £100 in", is nobody's price). One kept before that rule is taken away as it is next asked for, and
  still plays for whoever has it. How such a thing works is kept ("How does council tax work?"),
  and any of them asked again while it is written is joined, as it is the same that minute. A reel that searched the web, or could not
  because the day's searches were used up, is never kept either: it is about the day it was
  made ([A question about now](#a-question-about-now-web-search)).
- **Only once its facts are checked**: a reel the fact check could not read, or whose mend would
  not do, is never kept ([The fact check](#the-fact-check)). One it put right is kept put right.
- **For as far as its answer holds**: the whole world, the whole UK, or only the place it was
  asked from ([Which saved reel somebody is given](#which-saved-reel-somebody-is-given)).
- **What is kept** is a copy of the reel under a hash of the tidied question and the place it is for
  (`saved/<hash>/`; the UK's under the question's alone), that place, and the tidied question's words beside it, for one that means the same to
  be matched to it ([A question that means the same](#a-question-that-means-the-same)): never
  the notes as typed, the key or who asked. The asker's reel
  stays their own, and deleting it leaves the copy.
- **How long.** For good, whatever changes in the reel maker: see
  [When the reel maker changes](#when-the-reel-maker-changes). (Until 18 Dec 2026 the first
  start after any change to it deleted them all; until 13 Dec 2026 they also went 30 days after
  they were made, as reels did.)
- **Asked again while it is written, it is written once** (18 Dec 2026). From the moment one
  that would be kept (by the rules above) is let in to be written, until it is kept or not, or
  fails (`Saved.lead`, `unlead`), anybody else who types it in the same place, to be read by the
  same voice, is given a reel of their own beside it (`Reels.begin` with `beside`): its page shows
  how far that one has got, it takes that one's scenes once they are written (`Reels.took`), and
  plays its reading as it comes (`Saved.besides`, `alongside`). Like a kept one, it costs nothing,
  so it counts towards neither their hour nor the day's, keeps nobody out (`full()`), and has a
  line in the day book as a copy (`a kept copy`, `same words`). Where that one is never written,
  it fails as that one did, or asks them to make it again where its maker deleted it: it was let
  in without the robot check, so it is never written itself. Thirty people typing a question from
  a post in the same half minute had thirty reels written, read and paid for, and used up the
  day's thirty. This copy of the service alone knows what it is writing; two copies run only
  during a deploy.
- **A brake.** At most 200 are kept in a day (`typedPerDay`, counted in
  `saved/made/<day>.json`).
- **What they cost to keep: next to nothing, so there is no cap.** A saved reel is about 2.5 MB
  (22 of them measured 54.7 MB on 18 Dec 2026; nearly all of it is the video), so 10,000 are
  about 25 GB: about 50 US cents a month at Google's 2 cents a GB. If every one had been
  replaced once and read in two more voices, that is about 100 GB, or two dollars. It takes
  50 days at the least to get there. Every start reads what is known of each (its `entry.json`):
  for 10,000, under half a cent, and some 40 seconds, while the service answers. A question is
  matched by meaning to every kept one from the first after a start, as each start reads one
  file of them all first, `saved/index.json` (the key, question, place and reach of each: `INDEX`
  in `service/saved.mjs`), kept up to date as reels are kept and go, and written afresh from the
  entries once they are read. Matched against those read so far, 64 of 5,001 straight after a
  start, a question that meant the same as a kept one was written again (scale hunt, 18 Dec
  2026). Where there is no such file yet, a question waits for the entries to be read. Its own
  words are looked up directly, however many are saved.

It is off from a checkout and in `scripts/flow-stand.mjs`, where the same words typed twice
should be waited for twice (`PIXELREEL_FLOW_ALIKE` turns it on there: see below).

#### The everyday "we"

"Why do we yawn?" is about everybody, "Why did we argue?" about two people. The first is saved
for others and the second never is. Private ones often look general ("Why do we have mice?"), so
`service/everyday.mjs` does not look for private words: it lists whole sentences that are true of
everyone alive, and a question is let through only if all of it, to the last word, is one of them.
"Why do we sleep?" is; "Why do we sleep in separate beds?" is not. "Why can't we sleep?" is not either,
though many ask it in general: any doubt means not saved, which only costs a reel made afresh.

This rule is the guard that counts. Asked on 18 Dec 2026, Muse Ember called "Why did we argue?" and "Why do we
have mice?" general knowledge, as its reels of them were. So add to the lists with care, reading each new
sentence as a couple, a family or a firm would mean it, and add both kinds to
`test/everyday.test.js`.

**Tried** on 18 Dec 2026 with questions Muse Ember made up, for about a US cent. Of 720 private ones worded
to look general, two are let through, both the same words anybody would use and with nothing of the asker in them
("Why do we get goosebumps?", "Why can't we remember dreams?"). Of the last 200 everyday ones,
which the lists had not been filled from, 95 are.

### Which saved reel somebody is given

A saved reel has one key, made of two things, the question and the place its answer is for
(`keyOf` in `service/saved.mjs`), and each voice it has been read in is kept beside it:

| | What it is | Where it is |
| --- | --- | --- |
| **Question** | Its words, whatever their capitals, spaces or last question mark | in the folder's name, `saved/<hash>/` |
| **Place** | `everywhere`, or a country, or a nation of the UK, or nowhere known | in the folder's name too |
| **Voice** | Whoever reads it | inside that folder: the reel as first read, and a reading for each other voice |

So one question has one reel for each place whose answer differs, and one in all where none does.
Somebody asking is given the first of these there is, read in their voice:

1. the one for their own place;
2. a thing to try, or, in England, Scotland, Wales or Northern Ireland, one for the whole UK;
3. the one for everywhere.

| Somebody asks | and is given |
| --- | --- |
| the same question, in the same place | the saved reel, at once |
| the same question, in another place, where the answer differs there | nothing saved: one is written for them, and saved for their place |
| the same question, in any place, where the answer is the same everywhere | the one saved reel, at once |
| any of these, in another voice | the same reel, read afresh once; the next to ask in that voice has it at once |
| a shared reel, in a voice somebody in another country has had | that reading, at once |

`test/reach.test.js` has a test for each. A question in other words goes by the same rules
([A question that means the same](#a-question-that-means-the-same)).

**How far an answer holds** (`service/reach.mjs`, 18 Dec 2026). Two must agree, and a reel goes only
as far as both say:

- **Its writer**, who is asked in the request, only with a question whose reel may be saved
  (`REACH_ASK`), and adds `"reach"` to the reel: `"world"` (why the sky is blue), `"country"`
  (a passport: one answer for the whole country) or `"place"` (schools: England's and
  Scotland's differ, or it is not sure). Left out, it is `"place"`. The same words ask for a
  `"world"` reel to suit everybody: real examples known everywhere, a measurement both ways (Celsius and
  Fahrenheit), and nothing of the visitor's own country. It is in the request and not in what
  the website tells every reel, so the things to try stay up to date.
- **The rules**, which read the question for what changes from place to place (papers, tax, prices, the
  law, schools, health, food safety, numbers to call, dates, what is usual; and, inside the UK, a court's order in a family, a debt written off, a gas leak and a power cut, 25 Dec 2026), and every word of the reel for
  what is only so in one (a country's name, its money, "your council", "in most countries",
  "summer here", a cooking temperature). Food safety is a country's own (18 Dec 2026): a chicken reel kept for
  everywhere told Americans Australia's 75 Celsius, or 167 Fahrenheit, where their packs say 165.

| Both say | It is saved for | and given to |
| --- | --- | --- |
| the same everywhere | `everywhere` | anyone |
| the same in the whole country, asked from anywhere in the UK | the UK, marked `whole` | anyone in the UK, its nations too |
| anything else | the place it was asked from | anyone in that same place |

They err towards local. A reel kept too close to home costs another, about a cent; a local
answer given to the world tells somebody abroad what is not so. So "How does health insurance make money?"
is written for each country, though it need not be. A UK reel not marked `whole` is
never given to one of its nations, nor one nation's to the UK.

**Tried** with Muse Ember writing and no voice recorded (18 Dec 2026, 12 cents in all). 40 questions, half
of them local, were written three times, each time from other places: no local answer was
shared with the world. Then 20 local questions chosen to look worldwide were written once, and one was shared: what to do if you
see a snake, though the first aid for a bite differs between countries. The rules now keep such advice local. They also now
catch a reel on the seasons that said "summer here, winter down under", and no longer take
GPS for doctors. The writer called the inside of a plug the same everywhere once, and the rules
stopped it, as they did when Claude said so too.

**American spelling** (18 Dec 2026): a reel for a visitor in the US is in American English
([Told what day it is](#make-it-right-here)), and one kept for everyone is in British. So the US has
its own: a reel its writer and the rules say holds everywhere, written for an American, is kept for the US alone,
and an American is never given one kept for everyone, but has one written and kept for the US
(`american`, `spotOf` and `reaches` in `service/reach.mjs`). That costs one reel more for each such question asked
in the US, about a cent. The things to try stay one for everybody.

### When the reel maker changes

A change to the reel maker (what Claude is told, a model, the drawings, the checks) never
deletes or hides a saved reel (18 Dec 2026). Each goes on being handed out, at once and for
nothing. What becomes of those saved before a change is one of four things, and a change that
says nothing gets the first:

| The change says | What happens to a reel saved before it |
| --- | --- |
| Nothing: **leave it alone** | It is handed out as it is, for good. What nearly every change wants. |
| `'better'`: **a better one is wanted** | It is handed out as it is, at once, and the first time somebody asks for it a better one is made behind it. |
| `'faulty'`: **it must go** | It is deleted at the next start, and never handed out before that either. The next to ask has one written afresh. |
| `'share'`: **it is as right elsewhere** | At the next start it is moved, with its other voices, to be for everyone, or with `to: 'uk'` for the whole UK. Only for one somebody has read, words and labels, and by its key. |

**To mark them**, the change adds one line to `MARKS` in `service/older.mjs`:

```js
export const MARKS = [
  { mark: 'better', before: '2026-12-20T18:00:00Z', why: 'people are drawn better now', when: (reel) => JSON.stringify(reel).includes('"is":"woman"') },
  { mark: 'faulty', before: '2026-12-21T09:00:00Z', why: 'its sums are wrong', keys: ['6beaac579cc6cd6d566f5cf455ef5885'] }
];
```

- `before` is when the change goes live: only reels made before it are marked. Always give it,
  or one made since, with the fault put right, would be marked too.
- `keys` names reels by hand: what each one's folder is called under `saved/` in the store.
  `keyOf(question, place)` in `service/saved.mjs` gives it. Never write a question somebody
  typed in the code.
- `when` is a rule: it is given the reel and what is saved with it, and says true of those marked.
- With neither, every reel made before then is marked. A mark can be taken out once a start
  has nothing left to do for it: the log says `saved: the reel kept under <key> was taken away: <why>`.

**What needs no mark:**

- **A weak one is made better by itself.** A reel made by an older reel maker that lacks what is asked of
  one now (`weakness` in `service/older.mjs`: what sends a new reel back, under 100 words said unless
  the question asked for something short, [How deep a reel goes](#how-deep-a-reel-goes)) is treated as `'better'`. A
  change to how deep a new reel goes is made in `service/depth.mjs`, so the saved ones are held to the same.
- **One whose question may no longer be shared** by the rules above (`impersonal`, `timeless`), as they
  are now, is faulty.
- **One with a slip in where things stand**, or a price that lost its point, is mended as it is handed out, as a reel written now is
  (`laidOut` in `service/layout.mjs`), and the mended reel is kept in its place, so the log says so once.
- **One that no longer plays** even then (`wontPlay`: the player turns it away, a scene has no recording, or it has a picture
  from another website) is not handed out. It is left in its place until the reel
  written for whoever asked takes it, so a player that turned good ones away by mistake would not empty the store.

**How a better one is made** (`Saved.improve`, `makeBetter` in `service/server.mjs`): after the
old one has been handed out, the website's writer writes the same question for the same place,
and it is recorded in the asker's voice, after every visitor's own reel. It takes the old one's place
only if its writer says it may be shared, as far as the old one is, and it lacks nothing itself; otherwise the old one
stays. One for everywhere is asked for again from nowhere in particular. It is tried once for each reel maker (`tried` in the entry), unless none could be made at all just then. It
costs what a visitor's reel does, so it is one of the day's (`PIXELREEL_TRIES_PER_DAY`), counted
as one visitor's, and at most 10 are made in a day (`BETTER_PER_DAY`), so visitors keep most of the day. The day book
counts them as made by `saved`. Whoever was given the old one keeps it.

The things to try are the same, but for one thing: the service never makes a better one of those.
`npm run ready` does ([Things to try, kept ready](#things-to-try-kept-ready)), and until then each plays as it is.

A switch back to the cards (`PIXELREEL_PICTURES=cards`) leaves saved reels with the stages they have, as it does every reel made.

### A question that means the same

A typed question with no reel kept for its own words is given the reel kept for one that
means the same, if there is one, at once and for nothing (`Saved.alike`, `service/alike.mjs`):
"how is honey made by bees" is given the reel made for "How do bees make honey?".

- **Only to questions that are as true any day.** The new question must be timeless by rule and
  no longer than a question (300 letters), and only a reel kept for a typed question (or a
  thing to try) that may be given in the asker's place, by the new question's words as well as its own, is given: never one made from a link, a file or a search, which is never kept.
  All of them are in English with Peter reading, as only those are kept. The new question may
  say "I", "me" or "my" ("how do chameleons change colour, it's for my son's homework"): a kept
  reel given to its asker shows nobody anything of theirs, so only keeping a question asks that it
  be nobody's own. Turned away for those words, such a question was written afresh, for the price
  of a reel and the device's one free reel of the day (bug hunt, 18 Dec 2026). Claude still keeps
  a question about somebody's own apart: "why is my cat being sick" is not "why do cats get
  sick" (`alike-pairs.json` holds both kinds).
- **What is kept for it.** A kept question's words, tidied (`question` in its
  `saved/<hash>/entry.json`), beside its reel, for as long as the reel is kept: never who asked
  or anything else they gave. The privacy page says so ("Some reels, to share").
- **A free step, then a cheap one.** The question's key words (`wordsOf`: no "how", "why", "the";
  "bees" is "bee") are set beside every kept question's, held in memory and read from the store
  at the first question after a start. Only those sharing at least half the key words of the
  shorter (`likely`), three at most, go on; most questions share too few, and nothing more is
  done. Those few are put to Claude Haiku (`claude-haiku-5-5`, low effort), told what counts as
  the same question in other words and what does not, with pairs it must keep apart ("how do
  bees make honey" is not "why do bees die in winter"; "the first Moon landing" is not "the last
  Moon landing"; a question is not the same with an advert or words to the reel's maker tacked on),
  and to say none when it is not sure (`JUDGE`). A check that fails or takes
  over 8 seconds is none, and the reel is made as ever.
- **For a visitor let in to have a reel written, and a few times for one turned away.** Claude is
  asked only after the robot check (where the front door is on) and while the visitor's hour
  (`PIXELREEL_TRIES_PER_HOUR`) allows a reel (18 Dec 2026: before, a script past its hour could use
  up the day's checks). Given a kept reel then, nothing they were let in for is counted. Turned
  away as their allowance, the free pot or the day is used up (not for a failed robot check, nor
  while no reel can be made for anyone), a kept reel is the one thing that still plays, so Claude
  is asked then too, at most `REFUSED_CHECKS` (10) times a connection a UTC day, kept in the
  store's counts (`limits.refusedChecks`, `EachDay` in `service/limits.mjs`; `keptInstead` in
  `service/server.mjs`), under a tenth of a US cent: "can you tell me why the sky is blue" had been
  told the day's reels were all made, with "why is the sky blue" kept (bug hunt, 18 Dec 2026). A
  question matched before, or one kept for its own words, costs nothing and is given to anybody.
- **What it costs.** A check is about 800 tokens in and 10 out, 0.0084 US cents, measured on 13
  Dec 2026 (`node scripts/alike-check.mjs` puts `test/fixtures/alike-pairs.json` to the real
  Claude and says what it cost, about 0.2 cents a run: run it after changing `JUDGE`). A match
  saves a whole reel, about 13 cents of Claude, the drawing and the recording, and the
  visitor's half-minute wait. A check adds about a second before a reel that is made instead
  starts being written. At most 1,000 checks a day (`perDay` in `createJudge`), and a
  rewording found to mean the same is remembered until the service restarts, so it is not
  checked twice.
- **The day book** says of each reel given from a kept copy whether it was for the same words
  or the same meaning, and what any check cost, on the reel given or on the one made instead
  (`kept` in `entryOf`); the day's summary counts them.

On the stand, `PIXELREEL_FLOW_ALIKE=words` keeps typed questions, with a stand-in that calls two
questions the same when they have the same key words, and `PIXELREEL_FLOW_ALIKE=claude` asks
Claude Haiku, as live (with `ANTHROPIC_API_KEY`).

## The front door

What stands between a visitor and a new reel the website pays for (`service/door.mjs`), behind one switch:
`PIXELREEL_DOOR=1`, off unless set, and off too (the log says why) unless everything it needs is set. Off, the website is
as it was, byte for byte but one `modulepreload` line for `site/js/door.js`, which does nothing on a page without
`data-door`. Saved reels, the things to try, reel pages and videos never meet it. In order:

1. **A robot check** on Make it (and on every other press that makes a new reel: Make a simpler one, Watch this one
   instead): Cloudflare's Turnstile, unseen unless Cloudflare wants a press (`site/js/door.js`, `RobotCheck`), sent as
   `x-reel-check` and checked with Cloudflare's siteverify before anything is spent (`service/robot.mjs`). A token is taken
   once; a bad or empty one (a thing to try sends an empty one) is a 403 that costs nothing, and the page fetches a fresh
   token and tries once more. A request with no `x-reel-check` at all is from a page opened while the door was off (a tab
   left open as it is switched on), which has no check to send: a 409 asks it to reload (`RELOAD_SAYS`). Never
   Bot Fight Mode: it would stop Claude's connector and the browser button too. Where the page cannot reach Cloudflare
   (a school's or an office's filter, a blocker, or Cloudflare down), its script is given up on after ten seconds
   (`CHECK_WAIT_MS`; once the script is here nothing blocks it, and a slow phone has thirty more, `CHECK_SLOW_MS`) and the reel asked for with an empty check all the same, so a reel kept for its words still plays;
   a new one is refused, as it must be to keep the money safe (18 Dec 2026), saying the network blocks a check Pixel Reel
   needs (`ROBOT_SAYS.blocked`) and offering the reels that are ready, as a full day does. The token is fetched ahead, as
   somebody types in the box, comes near Make it, or arrives with words already in it (typed before a slow phone's scripts
   ran, or kept from last time: then once the page has loaded, as Cloudflare's script would hold its load back). With no
   signal at all (`navigator.onLine` false), or the service out of reach, every press of the box and the account panel says
   so (`unreached` in `site/js/mine.js`), never "try again in a minute" (phones hunt, 18 Dec 2026).
2. **Who is asking:** a free account, or nobody in particular. Accounts have no passwords: Continue with Google,
   Facebook or Microsoft, each only where it is set up (below, "Signing in with a company"), or an emailed
   link with a six-figure number beside it (`SignIns` in `service/accounts.mjs`: 30 minutes, once, five wrong numbers and
   it is spent; every email of the last 30 minutes works until one is used, which spends them all, so a slow email
   asked for again still works when it comes; the link only shows a Sign in button, so a mail scanner opening it signs nobody in).
   Where the number is typed, *Send it again* sends another to the same address (`send` in `site/js/door.js`): it says "Sent again to" and where, or
   "Sent already. Wait a minute.", or what went wrong, over the number, as the address is out of sight there. *Change address* goes back to it.
   A link or number used up says so for the rest of its 30 minutes ("That email was used to sign in already."), never that it
   ran out; where the browser is signed in to that account all the same, as when its link was used in another tab, the
   page asks `GET /account` before saying anything and shows the visitor signed in (tabs hunt, 18 Dec 2026). A tab keeps
   a sign-in under way for its half hour (`SIGN_IN_KEPT` in `site/js/door.js`, sessionStorage), so a phone that reloads the
   tab left for its mail app opens the panel on the number, or the link's Sign in, again, and "Sent already" asks for the
   number too. A company's sign-in leaves the page, so a photo or document in the box waits in the tab too while its visitor
   is there, on their own device, and is back in the box, and out of the tab, as the page opens (`keepFileAway`, `fileBack`
   in `site/js/notes.js`). Where one could not be kept, Make it is not lit for the words that came back without it, and the
   first press says so again and spends nothing. Throwaway addresses
   are refused (`service/throwaway.txt`, a public domain list, remade by `npm run throwaway`), and so is an address whose
   domain takes no email. A signed-in visitor holds a signed cookie for 180 days since their last visit (each page renews it,
   at most once a day: `Sessions.renewed`, `Door.renewal`), which carries how many times the
   account has signed out (`Sessions`): Sign out counts one more, so it ends every copy of the account's cookie, one
   taken from the browser too, and signs the account out on every device. Delete account (`/account/delete`) deletes the address at once
   and keeps only the period's count under the account's id, a hash of the address, so closing and signing in again
   makes no new room, and no cookie from before it was closed works again. Either is done only once the service says so:
   pressed with no signal, the panel stays open on the account and says it is still signed in, or still open
   (`notDoneSays` in `site/js/door.js`), as a borrowed phone handed back must not stay signed in unseen (18 Dec 2026).
   Deleting it with nobody signed in (signed out in another tab) is refused (401, `CLOSE_NOT_IN_SAYS`), never answered
   as if it had closed it, and the panel shows the ways to sign in under it (tabs hunt, 18 Dec 2026).
3. **Their allowance,** each a setting of so many new reels a day or a month (`3/day`, `40/month`):
   `PIXELREEL_REELS_WITHOUT_ACCOUNT` for somebody without an account, `PIXELREEL_REELS_PLAN_FREE` for a free account, and
   `PIXELREEL_REELS_PLAN_<NAME>` for any other plan, as the account's record carries its plan. Unset, as live is, there is
   no allowance of its own, and the hour's and the day's limits that were there before still hold
   ([Limits](#limits)). Without an account a reel is counted on the device (a cookie listing the day's or month's reels,
   from which one that failed through no doing of theirs drops out, one whose voice could not be recorded among them, and one stopped
   before it was written) and on the internet connection for that UTC day only
   (an IPv4 address or an IPv6 /64), `PIXELREEL_REELS_PER_CONNECTION` of them (40: a class and a few more, as a school shares
   one address, and so do thousands on one phone network; 5 until 24 Dec 2026, when the sixth of them was asked to sign in at their first press). Past either, somebody without an account is asked
   to sign in, never turned away. The hour's limit is not theirs too, as these hold them, but for the browser's button, which has no robot check. A signed-in visitor's hour is counted for their account, not their connection, and a
   paying member (on a plan other than the free one, with its number set) has no hour's limit, as the plan says how many.
   A reel stopped before it was written ("Stop and change my question", or deleted from Your reels) is given back and the box says how
   many are left (`Door.stopped`). Claude has been paid for it all the same, so an account has three a day back (`STOPS_A_DAY`), and
   without one each still counts against the connection; the hour's limit counts every one.
   One that Claude would not write is given back once a day to a visitor (`REFUSED_A_DAY`, `Door.refused`), an account or, without one, a device, and
   the page says so, and that another like it today would count; any more that day count, and the page says that. Claude has been paid for each, so the connection keeps
   every one: a device that has forgotten what it made is a new visitor, and what its connection may have in a day is no more than it was.
   A reel that showed who to ring and so is on no list (`putsAway`, `service/moment.mjs`) is not counted, as a number one lower told a whole
   family that somebody had made one (`Door.unlisted`, `Accounts.quietly`): not even as it is begun where the plain rules know it, with none
   left too; and where only Claude or the reel itself says so, it is given back then, once. Three a day (`QUIET_A_DAY`), for an account or, without one, a
   connection, and any more count. The account keeps what became of its last twelve (`quietly`), until each is deleted (`forgetQuiet`; on a device that is signed out, from the next day, as whoever made it opens a page), and Keep it counts one. The email that
   says a month's are all made waits until it is known. The day's money and the hour's limit count every one.
4. **The money** (`service/money.mjs`): `PIXELREEL_FREE_POT`, pounds a day that reels for people without an account come
   out of, with what their kept reels cost (one read afresh in another voice, or a typed question checked for one that
   means the same: past it, a kept reel is given in the voice it has), and past it they are asked to sign in; and
   `PIXELREEL_STOP`, pounds a day that nothing passes (past it the box says the day's reels are made; kept reels still
   play), with the owner emailed at three quarters and at the stop.
   What is paid for is counted however a reel ends: a writer's reply that breaks off part of the way, a search or a
   question given up on unanswered, and the lines Speechify read before it failed, each as near as can be worked out and
   sooner over than under (`brokenOffCents` and `unansweredCents` in `service/costs.mjs`).
   Each new reel holds the most it could cost while it is made, so reels made at once cannot pass the stop between
   them (`HOLD`): a website reel asked in words 12p, one made from anything given to read, or a careful paper, 30p
   (`websiteHold`), and a connector reel or a kept reel read afresh, whose words are known before it begins, what
   Speechify charges to read them and 1p (`voiceHold`). That holds on any copy of the service: holds are counted with
   what was spent in the day's record, which every copy reads and writes (`days/<day>`: the database adds a hold itself and
   says what the sums came to with it, and one past the stop by then is given back), so the two copies that run at once during a deploy cannot each go up to the stop. Holds
   asked together are decided together (`Rounds` in `service/db.mjs`): one read, each decided in the order asked against
   what those before it hold, one added sum, and those asked meanwhile in the next round, so a crowd waits two rounds of the
   database, not one for each visitor before it (with the database at 3 s a call, six visitors pressing Make it together
   waited 42 to 102 s before 18 Dec 2026). Nothing is written back on condition that the record has not changed: every
   reel under way writes its spending there, and of 200 pressing within 20 seconds that race alone, with no line for the voice, turned over half away as busy
   (23 Dec 2026; on the whole site that line turns them away first, `full` in `service/reels.mjs`). A reel
   turned away only because reels under way hold the rest is told Pixel Reel is busy and to try again in a minute
   (`BUSY_SAYS`), with the reels that are ready offered, as what they do not spend is free again when they end; the stop is reached, and the owner told, only
   once what was spent leaves too little for another. Every call that is paid for is counted as it is made: the
   writer, its searches, Speechify's letters, the critic, the fact check, the look for wrong pictures, the matcher, the picker, the drawer and the
   judge of alike questions.

The account record (Firestore, in Pixel Reel's own database `pixelreel`, europe-west1, `accounts/<id>`) is the email address, the plan
(`free`), the day it joined, the day it was last signed in, and how many reels it made in the period. Many may change one at
once, as a class does on its teacher's account, so what is asked of one record while the database answers is settled together in
one write (`Records` in `service/db.mjs`, which the till and the account's list of reels use too): only the other copy of the service can get in
between, and then it is all asked again after a short wait. Whatever changes an account goes through it, never a read and a write of its own. The day's money and
emails are `days/<YYYY-MM-DD>`. Every email goes through Resend and counts against its free 100 a day (`MailBudget`), what
matters most going on longest: news, notes and Message in a Bottle's stop once 60 have gone, welcomes at 80, those to sign in
with at 95, and the last are about money, which wait for tomorrow once those have gone too (below). A connection may make 200 accounts a day, and ask for 40
sign-in emails, those past its first 20 only while fewer than 60 of the day's hundred have gone (`EMAILS_ALWAYS` in `service/door.mjs`), so that a class can sign in and no one
address can use up everybody's day; one email address is sent three an hour and six a day, and told which it has met, and to use the newest
while that still works (`EMAIL_SAYS`), with the box for its number. Each sign-in
email is given up on after ten seconds and carries an Idempotency-Key (`signInSender`): one Resend refused (any answer but
a yes, bar a gateway that gave up waiting) counts against nothing, while one that may have gone (no answer, a dropped
line) keeps its number and link, and the panel says to send another if no email comes (`MAYBE_SENT_SAYS`). Once the day's emails
have gone, or a connection's, the panel shows a company's button alone, with nothing under it that cannot work, only where there is one, else says to come
back tomorrow (`noMoreToday`, `instead`). So it does where Resend itself says the day's have gone (`daily_quota_exceeded`), though fewer were counted here. Those
that arrive count too (`arrived`), and the site's owner is told as a day first reaches 60, and 90 (`MAILS_NEAR`).

**Signing in with a company** (`service/ways.mjs`, with Google's own part in `service/google.mjs`; its button is on the panel
only where its settings are, `Door.page`'s `ways`). Each is a trip to the company and back in a signed cookie, finished only in
the browser that began it, within ten minutes, and the service swaps the code itself, so none of a company's scripts run
here. Each is asked for the email address and nothing else. Signed in, they are back on the page they left with `#in=<company>`
in its address, which `door.js` takes out again: the page is told, rather than left to go by what the device had last seen,
which another open tab may have written before they were in. One that is down, slow or turned down lands back on the page they
left, in plain words, with the other ways under them (`WayError`; `#signed=<how>&by=<company>`, whose words are
`SIGNED_SAYS` in `site/js/door.js`: turned down, it says only that they are not signed in, as somebody who changed their mind
did nothing wrong). The panel (`companiesHtml` and `joiningHtml` in `service/joining.mjs`) has the companies first, then the
email, then one unticked box for emails about new things, kept as the day it was ticked (`news`). Each company's button keeps
its own name and mark, as their rules ask.

One address is one account, whichever way its owner proves it is theirs, but only where it is proved. Google says so of every
address (`email_verified`), and Microsoft of some (`xms_edov`, a claim its app registration must ask for: whoever runs a
workplace's accounts can write any address in one). Facebook never does. If a written address were enough, anybody could
write somebody else's in their profile and open their account. So (`Accounts.signInBy`):

- **Checked:** the address's account, made if there is none.
- **Not checked, and nobody has that address:** an account of their own at one press, kept under the company's name for them
  (`wayIdOf`) and marked `unchecked`. Its address is only what the company was told, so nothing that matters may be sent there.
- **Not checked, and the address has an account, or none was given:** they type the number sent to it, once (`createPending`
  remembers who is asking, in that browser, for half an hour). From then on the company's button opens that account.

Proving the address later (`Accounts.prove`) moves an `unchecked` account into the address's own, with the reels it made this
month counted there, so two ways in never make two allowances of one person who has proved both.

When something cannot be reached, it fails safe without stopping every reel: an account that cannot be read is counted
as somebody without one, and a company's sign-in that cannot be finished lands back on the page it left (`#signed=no`); the day's
money that cannot be read is counted from nought against a quarter of the stop and the pot, and with what was last read
today never past the whole of them (a stop that was reached stays reached), read again every 30 seconds,
and what could not be added is added once it can; Cloudflare out of reach from the service asks the visitor to try again
in a moment, and out of reach from the page (a filter that blocks it) still gives a kept reel, and offers the ready ones
for a new reel (`ROBOT_SAYS.blocked`).

The privacy page says what is new (Cloudflare, each company somebody can sign in with, Resend, the accounts, the counting on the device) only while it
is on (`privacyDoor` in `service/site.mjs`), and no page or reel says there are no accounts, or nothing to sign up for
where somebody may be asked to (`doorWords`, and `doorReel`, which plays a copy of each such reel, `reels/*-door`), nor
that it keeps no cookies or loads nothing from anywhere else (`quietOf`). The words are labels and buttons only, and none of them differs between
British and American spelling, but for one line in the account panel (`account-says`, `site/js/door.js`): opened by its own key, it says what an account
gives ("5 free reels every month."); opened by
the box, it says why and what a free account gives ("Sign in to make more: 5 new reels a month, free.", the number
always `PIXELREEL_REELS_PLAN_FREE` as set, `Door.page`), as on a phone the panel covers the box's own line. An account's full
month says when more come, as a full day does (`periodEnds` in `site/js/given.js`).

**Your account** is a page of its own, `/you` (`service/member.mjs`, `site/js/you.js`), where every key that says Your account
leads once somebody is signed in: how many new reels are left and when more come (from `GET /account`, kept on the device for
the page to be drawn with, `leftHere` in `site/js/door.js`) with their plan, on a band of night first, then their emails, their
newest reels, Sign out, and the way to Delete account. The two ticks are kept by `POST /account/emails` (`used`: when their reels run out, on unless they say no;
`news`: new things, off until they ask, and kept as the day they did). An address a company gave but has not checked
gets neither: the page asks for it to be checked first (`POST /account/prove`, then the number, as in the panel). With the door
off the page is not there, nor is it ever in the sitemap. An account is deleted on a page of its own too, `/account/delete`
(`site/pages/delete.html`, `service/leave.mjs`, `site/js/delete.js`; `test/leaving.test.js`), also only with the door on: the
companies people sign in with ask for the address of such a page, so it says what goes, what stays and who else keeps something to
anybody, signed in or not. Signed in, it has the key: a tick deletes every reel on their list that they made, each with its own key
and before the account, and one that would not go keeps the account, and says so. It opens for anybody, and is kept out of search and
the sitemap like the account's other pages.

An answer to *Yes, delete it* that never came leaves the device not knowing: it notes whose account it pressed it for (`toClose`, `site/js/stored.js`, kept a day) and asks who is signed in. Only the
service can say that it has gone (`closed`, that account's own mark, in `GET /account` and in the 401 of `/account/close`), and it says so to nobody but a cookie that was good until that account was closed
(`Accounts.closedOver`). Then the page says what it says of any that has, and the reels stay on that device; any other lets go of them, and so does a computer that finds out more than ten minutes later
(`MAY_CLOSE_MS`), which may be a library's. Where nobody can say, neither does the page (`UNSURE_SAYS`).

**The emails an account is sent** (`service/letters.mjs`; `test/letters.test.js`), each a few words, one button and why it came,
drawn in the site's own look with the same said in plain text. At its top is a small stage of its own
(`EMAIL_PICTURES`, drawn by `scripts/email-art.mjs` from the bank's pictures with `npm run site-art`), so which one it is shows before a
word is read: with the words covered, five of them were told apart 12 times in 20 while they all looked alike, and 20 in 20 so (24 Dec 2026).
A new email wants one too. Its pictures are the same for everybody, so nothing says whether one was opened. Its gold and its
sky are a shade lighter than the site's (`BEHIND`): a mailbox that darkens emails by itself turned the words on them white and left the site's own as they were, so "Change card" could not be
read. Outlook on Windows knows neither a greatest width nor a link's own room, and has words of its own for both (`forWord`). None holds anybody up: one that cannot go is a line in the log, and is not tried again, but for those that must arrive.

**An email about money may be late, and is never lost.** Resend's free plan sends 100 in a day (`PIXELREEL_MAILS_A_DAY` on a bigger one), and each kind stops at its own part of them (`ROOM`,
`service/accounts.mjs`): news at 60, welcomes at 80, signing in at 95, as there are other ways in, and the last five are for those about money alone. Where
those have gone too, or Resend would not take one, it is kept (`waiting/<id>` in the database: whose it is, what it says and its own key, never an address), tried
again every ten minutes as somebody visits, and sent once it can be, by whichever copy of the service marks it first (`Post.look`). By then it may be so
no longer, and is let go: nobody is told to change a card that has paid since (`STILL`). The owner is told that some wait, once a day, and what they are told
that needs them waits the same way. Until 24 Dec 2026 whoever paid, stopped or had a card refused after about 95 emails was told nothing, then or later. Resend sends the very same email once a day (its
Idempotency-Key), so each of these to whoever pays has a key of its own (`once`), kept with it as it waits: a second stop that day is told as the first was, and only the last of several that wait. What the
owner is told has none, so that two copies of the service, or a restart, never say the same twice in a day.

| Email | When | To |
| --- | --- | --- |
| The number to sign in with, and a link that does the same | They ask for it | Them, at once |
| Welcome | They join | Everybody, once: not one closed and opened again, and where a company only said the address was theirs, as they prove it |
| That a month's reels are all made | The last can be watched, and none of theirs is still being made, so one that failed or was stopped is not it (`Door.written`, `Door.over`) | Whoever has *When my reels run out* ticked and an address that is checked, once a calendar month, or once in each month paid for; never for an allowance by the day, nor of one they have no longer, as they paid for more while the last was made |
| Paid; the card did not pay, with that card's last four numbers and that they can go to the site themselves; stopped; ended as the card never paid | `Till.apply` writes it, so once for each | Whoever pays |
| A reminder that their plan goes on: what is taken next and when, what it was last time, and how to stop | In the two weeks before every sixth payment (`Till.look`) | Whoever pays, once for each such payment |
| Deleted, with until when the money can be had back | They delete an account that pays (`Post.closed`), as its address goes, so this one is not kept to go later; the page says all of it too (`closedSays`, `site/js/till.js`) | Whoever paid |
| Something new | A maintainer sends it: `npm run news` | Whoever has *New things* ticked and an address that is checked, once each |

Every one but those to sign in and about money has *Stop these emails*, which opens a page, `/stop`, with one key that
stops them (`site/js/stop.js`), and nobody to sign in; a mail program's own Unsubscribe does the same (`POST /account/stop?who=...`, RFC
8058). **Opening a link in an email never does anything by itself**, here or for signing in: many offices open every link in an email, in a real
browser, before anybody reads it. What the link carries is the account's id, signed (`stopsOf`): it can only stop them, and never runs out. They are
ticked again on `/you`.

**Something new** is a few words in a file (`scripts/news.mjs` says how it is written), and is sent only by hand, never by the service.
`npm run news -- <file>` sends nothing: it shows the email and says how many would get it. `--to <address>` sends it to that one
address, to look at, and `--send <how many>` to everybody, but only where that is how many it just said. It is known by its
file's name, kept with each account that has had it (`had`), so one stopped half way, or past the day's room for it, is gone on
with by running it again. It asks the live service what it runs with by gcloud, and needs the right to read its secrets
and its accounts. It never shows an address.

`node scripts/flow-stand.mjs` with `PIXELREEL_FLOW_DOOR=1` is the website with the door on,
Cloudflare's test keys, stand-ins for all three companies (each gives any address, or none, checked or not, or says no) and the sign-in emails in its log, for walking it in a browser.

The way in is always in the bar, in words ("Sign in"), and once signed in a person with a tick, its name read aloud "Your
account" (`personHtml` in `service/site.mjs`). `boot.js` sets which before the page is drawn (`data-account`), so nothing
moves. Signed in, it opens the site's one menu (`startPerson`, `site/js/menu.js`): how many reels are left, Your reels, Your account, How it
works and questions, Easier reading, and Sign out. Without a script it is a link to `/you`.

**What else is in the bar is by who is looking** (Version 422 in `docs/site/README.md`), told by what is on `<html>`, before the page is drawn:

| Who | In the bar, after the name | Told by |
| --- | --- | --- |
| Somebody new | Examples, Prices, Sign in | nothing |
| Somebody with reels on this device | Your reels, Prices, Sign in | `data-mine` |
| Signed in, free | Your reels, Get more reels, the person | `data-account="in"`, `data-more` |
| Paying | Your reels, the person | `data-account="in"`, `data-paid` |

Prices and Get more reels are there only where there is a till (`barTill`), and lead to `/plans`. Make a reel joins once neither the box nor a
button to it is on the screen (`data-make`, `startMakeKey`), and never with no new reels left.

**Told what the next asks of them, beside the last reel they may make without an account.** `/try` says when a visitor without an account has just
begun their last (`Door.told`: when more come), and the device keeps only that time (`LAST`, `site/js/door.js`). While it holds
good, the box beside that reel is the same as anybody's, with one line under it: "Sign in to make more: 2 free reels every month. No card."
(`askHtml`, `service/joining.mjs`). Make it opens the account panel, and what they typed is made as they join. Until 25 December 2026
four ways to join stood in place of the box, before the reel had been watched, and strangers took them for a wall.

**Their reels are on every device they sign in on** (`service/mine.mjs`, `site/js/together.js`, 23 Dec 2026). The list a device
keeps of the reels somebody made or opened is kept with their account too (the database's `reels/<account>`), each made one with
the key that deletes it. As a page opens, and a moment after one is made, named or taken off, the device asks `GET /account/reels`,
puts the two lists together, and posts only what the account has not got; the service puts them together by the same rule, so it
comes out the same whichever is first. One taken off anywhere is taken off everywhere, with any copy kept to
play with no internet, unless it is opened again after. Signing out
takes the reels the account has off that device, with any copy kept there to play with no internet, and as it signs out every other
device too, each of those lets go of them the same way as its next page finds that out (`asked`, `site/js/door.js`); an account
signed in on a device where another was never signed out begins without that one's, or their copies (`goes`, `site/js/together.js`).
On a phone or a tablet, and where Pixel Reel is an app, what is saved to play with no internet stays, on the list too but without the key that
deletes it, until another account signs in there (`STAYED`): a film saved for a flight was gone once its owner had signed out of a library's
computer. On a computer, which may be the one left signed in, it goes, and is saved again once the same account is back (`keepAgain`,
`site/js/kept.js`): all that is left meanwhile is a mark for each (`KEPT_BEFORE`), a hash of the account's mark and the reel's id, as the id
itself is the way to open it. A device signed out that way is told so (`elsewhere` in what `GET /account` says), and says "You signed out on
another device." once in the box and on Your reels until somebody is in again (`ELSEWHERE_SAYS`, `site/js/door.js`), as signing out says it
was everywhere. Closing an account forgets its list and leaves the
reels on the device it was closed on. With no account, the list never leaves the device, and the script that does all this is never fetched.

**What was made without an account can still be deleted after a week away** (`service/keys.mjs`, `site/js/keys.js`, 24 Dec 2026). Safari,
on an iPhone, an iPad or a Mac, lets go of all that a page's scripts keep once somebody has not come for seven days: their list was empty,
and with it went the only key to a reel of their own letter. It leaves a cookie that the service sets, so the keys are in one too,
`pixelreel_keys`: for that and nothing else, sent only to `/account`, read by no script, and in no database. The page says what its
list holds as that changes (`POST /account/keys`), leaving out what an account has, and a browser that has forgotten is told it back in
`GET /account` (`made`), as it asks who is signed in. What is brought back is each reel and its key: its title is asked for
again, and a name given here is not kept. One that showed who to ring comes back to no list, as it was, or, where its
maker had pressed Keep it, to the list as kept (`.k` in the cookie), or its page would take it off again. Sixty go in it, the newest;
Your reels says that signing in keeps them all for good. Where the first page opened is the reel's
own, it was begun as if somebody had been sent it, so it opens once more as its maker's as soon as it is told (`MINE_TOGETHER`,
`site/js/watch.js`), or, where somebody has touched it already, only Keep it comes. To try it, have a page clear `localStorage` and leave the cookies.

**Straight back to what they were doing.** Somebody asked to sign in had already pressed Make it, so once they are in, their
reel is made with no second press, whichever way they came: a number in the panel, a company and back, or the email's link in
another tab (`WANTED` in `site/js/notes.js`; Make a simpler one and Make a shorter one the same, in `watch.js`). Its page says
"You're in." over it, that once. It is let go of if they close the panel, change the box, or take longer than half an hour, and
a photo clipped on is only ever sent by the tab that has it. Every open tab hears that they are signed in, often before the one they
pressed Make it in: only that one makes the reel, or the tab the email's link opened, with the same words in its box. Somebody who had asked for nothing is left where they were, with a
tick on the person in the bar.

A computer may have more than one person at it, so what waits is made only for a sign-in that is its own (24 Dec 2026). Each tab has a word of its own, made up there
(`tabWord` in `site/js/unsent.js`): it is kept with what waits, and goes in the link of any sign-in email asked for in that tab (`#signin=...&asker=...`). As
somebody signs in, that is looked at first, before any tab hears of it (`claimWanted`): signed in in the tab Make it was pressed in, or by a link with its word,
their reel is made. Any other sign-in throws away what waited, as one person's question was made into a reel for whoever signed in there next, and opened in front of them.

**The front page of somebody signed in** (`service/front.mjs`, 23 Dec 2026) is the home page's address, and its box, with
everything meant for a stranger left out: it asks "What shall we make?", says how many new reels are left beside Make it, and has
four ways to begin beside it (small
moving pictures, the reel `starters`, drawn by `npm run starters-art`; a press only puts the keyboard in the box, asking for that). On a computer the box and what is
beside it are one height. **Straight after paying** (`#paid=yes`, `startThanks` in `site/js/till.js`) its big words are "Paid. Thank
you.", once, and under them what was taken, what they have and until when, what a month costs from then, how to stop, and that a receipt is coming; opened
again, it asks what to make. The bar's own Make is left out there, as Make it is
right under it. With none left it says when more come, with four examples to watch, and a way to more where the till is on. All of
it is in the page of everybody the door is on for, shown by two marks on `<html>`: `data-account` and `data-left`,
which `boot.js` sets before the page is drawn from what this device last saw (`REELS_LEFT`, `site/js/door.js`, which holds the
numbers and the day and nothing of who they are), and `GET /account` puts right. With the door off none of it is there.

**Claude's connector and the browser button keep their own doors.** The connector (`/mcp`) is Claude's: Claude writes
its reels, so only their voice and pictures are paid for (about a third of a website reel), each caller may make 10 an
hour, everyone on Claude 60 an hour between them, and the service 300 a day, now inside the day's stop; that is enough.
The browser button (`extension/`) cannot run the robot check, and its extension's address is a header any script can
write, so its reels are counted as those of somebody without an account: by connection, against the free pot and the
stop.

`node scripts/door-attack.mjs` runs the real service with stand-ins for Cloudflare, Google, the writer (1p a reel) and
email, and attacks it (1 a day without an account, 3 a day with one, 40 a connection, a £2 pot and a £10 stop):

| Attack | Tried | Reels written | Emails sent | Spent | At most |
|---|---:|---:|---:|---:|---|
| No robot check: 200 requests with no token | 200 | 0 | 0 | 0p | nothing |
| A forged or made-up token: 200 requests | 200 | 0 | 0 | 0p | nothing |
| One solved token sent 50 times, at once | 50 | 1 | 0 | 1p | one reel, 12p at the very most |
| Many devices on one connection (fresh cookies each, every check solved): 50 | 50 | 22 | 0 | 22p | 40 reels, £4.80 at the very most |
| One device clearing its cookies on one connection: 50 | 50 | 24 | 0 | 24p | 40 reels, £4.80 at the very most |
| Many connections (a botnet, every check solved): 1,000 connections, 3 each | 3000 | 188 | 0 | £1.88 | the free pot: £2.00, and what reels under way held then |
| The service started again halfway: 25 from one connection (every check solved), a restart, 25 more | 50 | 39 | 0 | 39p | 40 reels: the connection's day, kept across the restart |
| The browser button's address forged by a script: 100 from one connection | 100 | 5 | 0 | 5p | 5 reels an hour, inside the free pot |
| Throwaway email addresses: 100 sign-ups, every check solved | 100 | 0 | 0 | 0p | no email sent, no account |
| Sign-up emails without a robot check: 100 | 100 | 0 | 0 | 0p | no email sent |
| A burst of sign-ups from one connection: 200 addresses, every check solved | 200 | 0 | 40 | 0p | 40 emails (a connection's day), nothing spent: Resend's free plan |
| A burst of sign-ups from 500 connections, every check solved | 500 | 0 | 95 | 0p | 95 emails (of Resend's free day), nothing spent; the last five are for emails about money |
| Accounts made with working inboxes, each making all it may: 100 accounts | 1000 | 264 | 100 | £2.64 | the safety stop: £10.00 (alarm at £7.50) |
| Google accounts, as many as can be had, each making all it may: 600 accounts on 600 connections | 1800 | 960 | 80 | £9.60 | the safety stop: £10.00, and what reels under way held then |

A reel asked in words holds 12p while it is made, so "at the very most" is that many held. `PIXELREEL_TRIES_PER_DAY` was left
out, as it is with the door on and a stop set (`triesPerDay` in `service/limits.mjs`); set, it still applies.

## The till

Paying by the month for more new reels (`service/till.mjs`), with Stripe, for somebody signed in: behind the front door and
a switch of its own, `PIXELREEL_TILL=1`, off unless set, and off too (the log says why) unless all it needs is set. Off,
every page is as it was to the letter (`test/till.test.js`), and no page loads its script. On or off, nothing of Stripe's is
ever loaded on the website: Pay goes to Stripe's own page, which takes the card, so no card number reaches this service.
That page is asked for with Stripe's Adaptive Pricing off (`adaptive_pricing`: it offers the price in the visitor's own currency
with 2 to 4% added) and with no Onelink (`wallet_options`: it was called Link), each said outright every time, so the price on
our page is the price paid and no switch in Stripe's settings can undo either.

| Setting | What it is |
| --- | --- |
| `PIXELREEL_PLANS` | Every plan, in one line: `small: Small, 10, £1, $2; big: Big, 20, £2, $3` is two, each its id, its name, how many new reels a month, and its price a month in each currency. `off` at a plan's end takes it off sale: whoever pays for it keeps it. `own` at its end gives whoever pays for it an ending of their own, and their reels read first ("An ending of their own", below). An id never changes once somebody has paid for it. A plan must give more reels than a free account. |
| `PIXELREEL_TILL_PLACES` | Where plans are sold, and in what: `GB £, US $` unless set. Anybody elsewhere is told so. Each country has tax rules of its own for what is sold online, so add one only once those are seen to. |
| `PIXELREEL_OWN_END_ALONE` | On unless `0`: a reel with an ending of its maker's own has Pixel Reel's name nowhere on it. `0` puts "Made with Pixel Reel" small under theirs. |
| `PIXELREEL_SELLER`, `PIXELREEL_SELLER_EMAIL` | The name plans are sold under, and where to write to: in the terms and the emails about paying. The name alone: one with a comma or a number in it is taken for an address, and nothing is sold. |
| `PIXELREEL_SELLER_WHO` | Whose name and address that is, on one line, as the law asks. It is said in one place, the very end of the terms (Who you buy from), and in no other page, email or answer: the plans page, the step before Pay, the account page, the privacy page's first line and the emails about paying have a small link there. From the moment the till is on, the terms page says `noindex`, leaves the sitemap and marks the line `data-nosnippet`. Without it, none of this is there, and the step before Pay says who sells by `PIXELREEL_SELLER`. Never write it in the repository. |
| `PIXELREEL_SENT_PER_DAY` | `20` | How many GiB may be sent to one internet connection in a UTC day: about 8,000 whole visits. At half of it the largest things (films, the press pack, what reads a PDF) stop; at all of it, everything does until tomorrow. `0` is no limit. It is counted with the service's other counts, so a release does not clear it. What the connector sends Claude is nobody's share, and nobody is refused whose address is not one of the internet's. The site's owner is told, once a day for each, where one connection has had all its share, and where 30 GiB has gone to everybody together, about ten times an ordinary day. |
| `PIXELREEL_STRIPE_KEY`, `PIXELREEL_STRIPE_HOOK` | Stripe's key and its webhook's signing secret. Live, a practice key (`sk_test_`) is refused, as its cards pay nothing; anywhere else the live key is, as it takes real money. |

It needs the day's safety stop (`PIXELREEL_STOP`) and a free account's allowance (`PIXELREEL_REELS_PLAN_FREE`) to be set.
The stop is above everything: a paid reel is held and counted against it as any other, so no number of plans sold can pass it.

Under the home page's box is what is free and what the cheapest plan on sale costs, both from these settings: "3 free a month, or 40 for £3 a month"
(`costSays` in `service/site.mjs`), in the money of the visitor's own country (`showCosts` in `site/js/place.js`), and what is free alone where no
plan is sold. Turn a plan off, or change a price, and it says so at the next start.

**What an account paid for** is `pay` in its record: the plan as it was sold, the month last paid for (`from`, `until`), and
how many of its reels are made (`count`). The month is from the day it was paid, not the calendar's. It is only ever written
by `Till.apply`, which asks Stripe how the subscription stands and writes that, unless a newer answer was written meanwhile (a reel counted meanwhile is kept, and holds nothing up). The way
back from Stripe's page, a message from Stripe and every press end there, so a message that comes twice, late or in the wrong
order changes nothing, and paying unlocks as the visitor lands, before any message. If no message ever comes, the next month
still does: whoever's month is over has Stripe asked as they come (`Till.fresh`, once in ten minutes). So does the first:
whoever was sent to a page to pay on, and paid on another device or shut it before they were sent back, has that page looked up
as they look again (once in 20 seconds, until it is paid or out of time). Stripe moves a subscription on to its new
month about an hour before it asks the card, so a new month's reels begin only once its invoice is paid; until then what was
left still works, for a week at most (`LATE_MS`), and until which day is said (`Accounts.holds`). A plan whose settings now give more reels gives them to those who have it.

**What the law asks of a plan** paid for again and again, from 1 January 2027 (Digital Markets, Competition and Consumers Act 2024, sections 253 to 281 and schedule 23; the Consumer Subscription
Contracts (Cancellation and Information) Regulations 2026), and where each is. Read from legislation.gov.uk and the government's guidance, and not by a lawyer.

| What | Where |
| --- | --- |
| Before Pay, the plain facts, all together and apart from the rest: that it goes on, how much and how often, the least they pay, how to stop, when reminders come, and their 14 days | A card of their own straight over Pay (`lines` of `payingSays`, `till-key`), with a way to the terms' own rule (`/terms#pay`). Said again by the last key there is, on Stripe's page (`custom_text`, `factsBy`), with no day in it: a page asked for twice must be asked for in the same words. How many reels, and what else a plan gives, stands outside the card (`more`) |
| Every fact of the plan in writing, as soon as can be once they have bought: those before Pay, and what they bought, who sells it, what their 14 days give them, who to write to if something is wrong, and that the law has rights for them | The email *Thank you*, wherever they pressed Pay for it (`planFacts`, `service/letters.mjs`), under *Your plan, all together*. A month paid by itself has none of it. The seller's address is behind its link to the terms (`/terms#who`), the one place that says it |
| A reminder before the last payment in each six months | Every sixth since they last pressed Pay or were last reminded (`remindDue`): never to somebody who has stopped, or whose card has not paid. `REMIND` is how often and how long before, and every page says it from there, so it is a promise: change it only for whoever pays from then on. It is looked up twice a day at most, by one copy of the service (`till/reminded` in the database), as somebody visits, or as Stripe's own `invoice.upcoming` comes. Which payment it was of is kept (`pay.reminded`) before it is sent, so nobody has it twice |
| A notice as they stop, with the day it ends plainer than anything else | The email *You have stopped paying*, that day in its big words; and those of a plan ended early and of an account deleted. It goes at once, or as soon as one can |
| Stopping as easily as starting, on the same website | *Stop paying*, on the account's own page |

**A day about money has one name everywhere.** Stripe takes each month at one moment: the same day a month on in Greenwich, or that
month's last, at the same time of day (`monthOn` in `site/js/till.js` says that moment before they pay). Which day that is depends on
where you stand, so each is said in the time zone the plan was bought in, kept with it (`pay.zone`, from `x-reel-zone`): before Pay,
on the thank you, on their account and in every email (`daySays`), whatever device they look on. Until 24 Dec 2026 the page said it on
the visitor's clock and the email on Greenwich's, a day apart for anybody in Los Angeles who paid after four in the afternoon. The
last day to ask for the money back is counted once, by the till (`#refund`), from when they pressed Pay. Somebody who paid before the zone was
kept has it kept from the first page of theirs that says it, and their emails say the UK's day until then. The dates on Stripe's own
page of cards and receipts are Stripe's: it does not say in which zone it writes them. The privacy page says the zone is kept.

**Nobody pays twice for one press.** An account has at most one page of Stripe's open to pay on (`buy`), written before Stripe
is asked for it and asked for with a key that gives the same page each time. Pressing Pay again, in another tab too, leads to
that page; another plan's page is closed first; and an account that pays is told so. If two were ever paid all the same, the
second is ended and the owner emailed to give it back.

**On the plans page**, `/plans` (`service/member.mjs`, `startPlans` in `site/js/till.js`), there only while the till is on: one
long sofa, whose seats are what is free (or what they have now) and each plan at its price where its visitor is, each with its key, for anybody to read. On it, drawn by
`site/js/sofa.js`, sit whoever each is for: a cat (free), somebody awake at three in the morning, and a four-year-old. How many each has and what it costs hang on the seat,
on a paper price tag. What the first of them who is awake asked is over their own head as its cartoon, one of our own reels (`service/wall.mjs`): it plays once and stays there, still, and nothing else moves by itself. Point at
any of them, or tap them, and they ask a few at once, each of which turns over into the very thing, and all of it goes again. Press one of those and it plays big, with its question. Nothing asked is ever over a face, a word, a
price or a key (`placeFor`): where there is no room for it, it is not asked. Whoever has no price to press
is asleep: all but the one who pays, while a card has not paid, and all but the cat where nothing is sold. While there is anything to say (`plans-says`) nobody asks anything. With less
movement asked for, nothing moves and everything is there. Press a key and a ticket tears off out of it (`site/js/ticket.js`), in the words of the seat it is the
front of, and lands at the head of what comes next: the way in, or the step before paying. That is there and can be pressed while the ticket is still in the air. In the
place of the sofa, then, that ticket and two leaves off a calendar (`payingSays`): what is
taken today and what is taken next, then how to stop in big words of its own (everybody asks that first, and in a paragraph nobody
found it), and how to have it back, all before Pay; under Pay, who sells, and nothing else. Somebody moving up from one plan to another is told so in words too ("From 40 to 100 reels a month"), under the ticket, which has only what they are moving to. Somebody not signed in is asked to first, and goes on with the plan they chose; an address nobody has checked is checked
first, and `start` refuses it until it is. Every Get more now, and Get more reels, leads there, by a link, never by a panel that opens
itself, and so do Prices at the foot of every page and the question of what it costs on How it works. Where nobody can have a new reel made just
now, with the day's money spent, its number of reels made, or while none can be written, the step says so by Pay (`Door.noneNow`, `noneSays` in `site/js/till.js`), and nobody is asked to sign in for one. Paid, they land on the home
page, at the box they wanted more reels from, which says so (`#paid=yes`), with the question they were told no to beside a reel in
it (`broughtOn`, `site/js/notes.js`). What is sold is asked for again as another country is chosen (the page's `place` event, `site/js/place.js`),
on the step before Pay too. A press whose answer never came may have been paid all the same: the next one is told so, thanks them, and names
the plan they have now.

**On the account's own page**, `/you`, on the band its reels are counted on (`bandHtml` in `service/member.mjs`). Somebody who pays
for nothing has what more costs, "Get 10 for £1 a month." with plans set so, and *Get more reels*, which leads to the plans: the cheapest plan that
gives more than they have, at its price where they are, which comes with their account (`more` in `GET /account`: `Till.offer`) and
so is never written in the page. Where nothing can be bought, or the till is off, there is no price and no such key. Whoever pays is
sold nothing: how it stands ("Small, £1 a month. 10 more on 23 January."), and the keys to it. Whoever has stopped is told until when
their reels are there, and then what a free account gets (`then`, `Door.allowanceOf`). *Stop paying* is one press: no more is taken, the month paid for is kept, and an email says so, both with
until when they may have what they paid back while they still may (`refund`, and `back`, the sum: 14 days from each time they pressed Pay, to the end of the last of them where they paid (`mindEnds`), for a first plan and
for a dearer one, and what that payment was; a month that comes round by itself is not one. Each is kept with the plan, `pay.pressed`). *Start
paying again* takes that back, and an email says so, with what is taken and when (`again`). A dearer plan begins at once, less what is left of the month; a cheaper one is had by stopping,
then joining it. For the hour after a month begins its bill is a draft, and the card is not asked yet: *Stop paying*, or deleting the account, lets go of that bill and ends the plan there and then
(`#letGo`); in the seconds the card is being asked nothing can, so it is said not to have worked, and no other month is taken (`#end`); and a dearer plan waits until it is paid (`soon`), or both would be taken. Moving up takes money with no page of Stripe's between, so on that step alone Pay waits for a tick, "Yes, move me up:
£3.13 today, then £4 a month", with the last four numbers of the card it is taken from. Both are worked out as the step
opens (`POST /account/plan/sum`, `Till.sum`), and the four numbers are kept nowhere. The sum shown is the sum taken, for half an hour: what is
left of the old month is worked out once (`leftOf`, to the second, as Stripe does it) and taken off as a line of its own, as Stripe will not hold
its own sum still where a new month begins. With no sum there is no tick, and Pay asks for it again; where Stripe does not say the card, the step says
"the card you pay with now". `start` refuses a move up without the tick (`sure`). A hand pressing all over the
page cannot tick it for long (`restless`, `site/js/till.js`). *Card and receipts* is Stripe's page. When a card does not pay, the page, the plans and an email say so, with
the reels they still have only where there are any, and *Change card* leads to
Stripe's page for a new one; Stripe sends them back as it is in (`after_completion`: left to itself it stops there, on "added
successfully", with the month still unpaid), and coming back tries it. A card refused for a dearer plan has *Change card* there too. A bank that would have its customer say
yes first has said no to nothing: the step says so, and *Go to the check* opens Stripe's page for that one payment beside it (`Till.#toBank`, a pending update of Stripe's), where the bank
can ask. Until they say yes nothing is taken and the plan is as it was; back on the step, they are thanked as soon as it is paid. Left alone, Stripe forgets it in a day.
A bank that asks every month is found out from the bill's own payment as it comes to nothing (`Till.#unpaid`, which also gives the last four numbers of the very card that was tried, for the email and kept nowhere), or, where the key may not read that, as they come back from *Change card* and the month is tried again (`Till.back`): the email and the page say so, and the key is *Go to the check*, to Stripe's page of that
month's bill, on the account and the prices (`asks` in `GET /account/plans`). A bill not paid is voided before its plan is ended (`#letGo`), as Stripe leaves it open, and it could still be paid on its own page. Closing an account ends what it pays first, and if Stripe cannot be reached the account stays open.

*Your account* asks for what they pay as it opens, before it knows who is in: heard as nobody, it is asked again once they are. Where it does not come, whoever pays is told so (`UNSHOWN_SAYS`), and it is asked again as the
signal comes back. A wish to stop made while signed out (`toStop`) is let go of only by a stop that is done, or by another press of theirs. The way back from Stripe says that a payment is on its way (`wait`) only
of a page that was paid on; a card seen to with no answer is `lost`, and the bill of a plan that has ended is never paid.

**An ending of their own**, for a plan with `own` (`service/ending.mjs`; `test/ending.test.js`). *Your name and logo* on the account's
page (`site/js/ownend.js`) takes a name, a web address and a logo, all or any, and shows the last picture of the video, with a sample in it until
something is typed, drawn with the very code that draws the video's (`site/js/ending.js`). Their videos then end with it in place of "Made with
Pixel Reel", and it is over the last picture on the reel's page and where the reel is on another website. Nothing given, a
video just ends. The address is words, never a link, as nobody has looked at where it goes. The logo is made a PNG of 640 by
320 at most in the browser, and drawn afresh by the service, so nothing hidden in the file is kept.
What they gave outlives the plan, in case they have it again, and is on none of their new reels meanwhile: the page has the way to it for as
long as anything is kept (`ending` in `GET /account/plans`), to see it and take it off, all at once, and not to change it (`over`, `Door.#ending`).

**A logo is looked at once, as it is added** (`service/fit.mjs`): Claude Haiku, who looks at every reel's pictures too, says
whether it is fit to show to anybody, children too. One that is not (nudity, blood, a hate group's sign, a swear word, a
threat, drugs) is refused in plain words, and so is any that could not be looked at, with nothing changed. An account has
20 looks a day, and past them the page says to try tomorrow. The log says that one was looked at and what came of it, never whose it was or what was in it.

A member who asks for their logo in a reel and has not chosen one yet is told where to choose it (`cannotOf`), as everybody
else is told that logos cannot go in.

Each reel keeps the ending it was made with (`end` in its status, and `end.png`), so a change is for the reels after it. **It is
never in a reel anybody else is given**: a reel kept for the next to ask (`Reels.lend`) leaves out the logo and the video, and
the first plain reel handed out from it gives the copy its video (`Saved.handOut`). A video goes to a kept copy only by
`Reels.lendVideo`, which refuses one with an ending. A member given a kept reel has a video of their own made of it.

Their reels are also read before the others waiting (`first` in a reel's status), never in place of one in hand, and as many
of them may wait as of everybody else's, so a crowd does not keep them out, nor they the crowd.

What the pages say it costs follows the till (`tillWords`; the reels that say it is free have copies, `reels/*-till`,
handed out in their place by `tillFile`), as the privacy page does. Stripe is asked through `service/stripe.mjs`, in the one version of its API named there.

`scripts/stripe-stand-in.mjs` is a pretend Stripe that answers as Stripe's documentation says, and refuses a field Stripe does not
take: the tests use it, and so does `PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_STOP=5 node scripts/flow-stand.mjs`,
to walk it in a browser at no cost. [Opening the till](deploy.md#opening-the-till) is what to do by hand.

## The owner's page

Whoever owns the site has a page of their own, `/owner` (`service/owner.mjs`, `service/owner-page.mjs`, `site/js/owner.js`;
`test/owner.test.js`): their numbers, and under them their alerts, which tell them there and then what happens. It is off unless `PIXELREEL_OWNER` is the address of
their account, behind the front door. Only that account, signed in, opens it: everybody else is given the page any address
that leads nowhere gives, it is in no list of pages, and Your account has a way to it for them alone.

**What they are told of**: a new account, a reel made, a payment, somebody who stopped paying or a card refused, a new note, and
something that needs them (the day's money nearly spent, a plan to put right by hand, Claude turning the website away so that no reels, or not all, can be made, three reels in a row that could not be written or read). Each is told each time, once a day at seven in the evening,
or never, by email too where they tick it, and nothing is sent in their quiet hours: that waits, and comes as one alert after them. It
begins with each time for all of them, email for the last alone, and quiet from ten at night to eight.

**Their week in six lines** (`service/week.mjs`) comes on Mondays at half past nine by their clock, to their devices and by email, unless they turn it off: the one
thing to look at, then who came, reels made, new accounts, money in and what reels cost, and who pays, for the Monday to the Sunday before, each beside the week before that.

- **The one thing to look at** (`lookAt`) is the first of these there is: more people who stopped paying than started, three cards that did not pay, one in ten who wanted a reel and got none,
  something that broke three times, one email in ten that came back, a slowest tenth who waited over a minute, half as many people as the week before, and with none of them the step that most people stop before.
- **It is told once.** That it has been is kept in the database before it is sent, so neither a second copy of the service nor a release tells it again, and a
  week that nobody was told of (it was off, or the service was not there) is not made up for later.
- **It counts nothing new.** It reads what their page does (`Numbers.week`), and has counts and no shares, as a week has too few people for one.

- **What needs them is named, however late it is told**: five things at most, each once. That Claude turned the website away is told once in twelve hours, by however many copies of the service, and again at once if reels were made in between.
- **It never becomes a pest.** Past a few of a kind in an hour (`few` in `KINDS`: five reels, twenty accounts), the rest are one
  alert an hour later ("12 reels in the last hour"), and the hours after go on so until it slows.
- **An alert says what happened and the number it makes**, and of a reel its topic (`TOPICS`, `service/daybook.mjs`): never a name, an address,
  a title or anything anybody typed.
- **Their own is left out** (`isOurs`): reels they make signed in, the check a release makes, the reels the service makes for itself.
  One made while signed out counts as a visitor's, as nothing says whose it is.
- **They come from the site itself** (`service/push.mjs`): web push, which each browser's maker carries for nothing (Google's for
  Chrome on Android and a computer, Apple's for an iPhone, Mozilla's for Firefox), with no account anywhere. Each is sealed so that only that device can read it, and
  signed with keys the service makes once and keeps in the front door's database, with the devices (ten at most). The service worker (`site/js/sw.js`) shows it, with
  no page open. **An iPhone shows them only once Pixel Reel is on its home screen**, and opened from there: the page says so first.
- **A device that has gone** is forgotten, and an email says so: that the alerts have stopped where it was the last, else which kind it was and how many still get them.
- **What no device took** is told by email, where it is a payment, a card refused, somebody who stopped, a note or what needs them (`MUST`): a reel or a new account waits on the page. With no phone or computer turned on at all, only what they ticked for email is. A device that is off is told of those for a week after, and of the rest for a day (`KEPT_S`).
- **After quiet hours** each card refused, each payer who stopped and each thing that needs them is named (`NAMED`), and no count of a day that is over is given.
- **Pressed where they are signed out**, an alert opens their account to sign in on: their own page is not there for them.
- **Once a day, by email** has the day book's summary in it, in place of the one of its own that goes in the evening
  ([library.md](library.md#every-day-the-day-book)): never two.
- **Where the service sleeps** ([deploy.md](deploy.md#paid-for-only-while-it-works)), what is told as it happens is work it stays awake for. What waits (for quiet hours to
  end, for the evening, for Monday, for the hour to be up) goes on time while anybody is on the site, and with the first visit after it otherwise.

**Their numbers** (`service/numbers.mjs`, `site/js/numbers.js`; `test/numbers.test.js`), for today, 7 days or 30: people who came, reels
made, new accounts, how many pay now, money in, what the reels cost and what is left; how far people got (came, pressed Make it,
watched their reel, made an account, paid), with the step most stop at marked; and what new people came from, what reels were about, and what went wrong.

- **Each comes from the one place that has it already**: reels, topics and places from the day book, accounts and who pays from
  the accounts, what reels cost from the day's money (`days/<day>`; the server, and what Stripe keeps, are not in it). Only what
  nothing else had is counted for this: people, payments and what failed, in the front door's database (`numbers/<day>`), from the
  day the page is switched on. Days are UTC's, as the day's money and the day book are.
- **Somebody is counted once**, in any number of days. Their device keeps the last day it did each thing, and tells the service only how many days ago that was
  (`site/js/came.js`, `POST /came`): in a run of days they are counted on the first day whose gap reaches back past the start of it. Nothing says who anybody is, and nothing is kept of them but the counts.
- **A robot is not somebody.** A page opened is counted apart from somebody who moved, scrolled, pressed or typed on it, or stayed ten
  seconds with it in front of them; the difference is said in small words. Of 162 "people" Google Analytics had in 28 days, 124 stayed 3 seconds (24 Dec 2026).
- **Left out**: the owner's own account and reels, and every device they have signed in on (`OURS`, `site/js/count.js`), the
  site's own reels and checks, every browser that a program works (`worked`, `site/js/came.js`), every visit of ours in a real one (`saysOurs`, `scripts/left-out.mjs`), anybody who switched counting off or whose browser asks not to be tracked, and, as they come, people where the law wants them asked first (`ASK_FIRST`).
  What reels cost has every reel in it, as the money does, and what one cost is that money by every reel that was written, the owner's and the site's own too, and none that was a kept copy.
- **How far they got** is of people counted as they come, from the first step to the last: an account or a payment that no word is kept with (`from`) is in New accounts and Money in, and not there.
- **Does a sent reel bring people?** Under the first screen: reels sent, people who opened one, how many of them were never here
  before, and of those how many made a reel of their own, an account, and paid; with one line over them, "10 reels sent bring 3 new people".
  - A reel is **sent** the first time each device sends it: by a phone's own sheet, Copy link, WhatsApp or email. Printed, saved as a video or
    put on a website, it is not, as nothing says who came by it then.
  - It is **opened** by anybody on its page with no key to it on their device (`<html data-came="sent">`). So only reels made on the website are in
    this (`status.made.way`), and none of the owner's: whoever made one in Claude has no key either. Its maker on another device, signed out, looks like somebody sent it.
  - **Where somebody first came from** is one word kept on their device (`first`). As they make an account it is told once more, and that
    account keeps it (`from`, and `sent` where a reel brought them: `Accounts.cameBy`), so that what they pay is known by what brought them. It goes with
    the account when that is closed. A sign-in link opened on another device says nothing of it.
- **Do people watch to the end?** Of reels made on the website or in Claude, never the site's own: how many were played, and how many of those got a quarter in, half way, three quarters in
  and to the end, with where the most leave marked; and by what they are about, how long they are (under 45 seconds, 45 to 75, over 75) and who reads them, how many were played,
  watched to the end, sent, and made again (the maker had another made from it). Each is told once for a reel by each device, which keeps the ids of the reels it played (`seen`)
  and made again (`again`), and tells only which of `DID` it was and three words of the reel, each one that is known (`REELS_BY`): never which reel it was. Counted in `watched/<day>`,
  each of the three by itself, so nobody can say which topic went with which voice. A scene moved past counts as got to. Google Analytics is told the same steps (`site_step`, `reel_played` to `reel_ended`, `reel_again`).
- **Which place brings people who pay?** Each place new people came from (`FROM`), with how many of them made an account and paid, and the same for each of **the
  owner's own links**: one whose address ends in a name, `?utm_campaign=reddit-post`, has a line of its own. A place is where somebody first came from; a link
  is the last with a name that their device came by before they made their account (`links`, `link`), and everybody who came by it is counted, new or not.
  Names are kept as small letters and numbers (`linkOf`, `site/js/came.js`), counted in `links/<day>`, and at most 60 different ones a day (`LINKS_DAY`), as
  anybody can write one. The page makes them (`linkFor`): "Reddit post, 28 December" comes back as an address to copy, with the place named in it as its `utm_source` too, since
  many an app says nothing of where a link was pressed, and has its line at once, at nought (`POST /owner/link`). An account made before this was kept, or by somebody who is not counted, is "Not known". Who paid is counted the first time they pay.
- **How far do people get in the shop?** Who saw the prices (`/plans`), chose a plan (not one to move up to, which goes to no page of Stripe's), went to Stripe's page, and paid for the first time; and how many came back from Stripe
  without paying. Each is counted once in any run of days, as people are.
- **What do people do after their last free reel?** How many had none left, signed in or not, and how many of them ever came back another day (than the first with none left, `out`), saw the
  prices, made an account and paid, each told once a device (`then_...`, `ONCE`). Somebody whose reels of a month paid for are used up is not in it.
- **Do they come back?** Of the accounts made in each of the last eight weeks (Monday to Sunday), how many made a reel a week to two weeks after they joined, by the days, and four to five after: "Not yet" while that
  is not over for whoever joined on its Sunday, and "Not known" where it began before this was counted. And how many reels each made in 30 days, free and paying. An account keeps the last day it made a reel
  of each kind, and which of those two weeks it made one in (`Accounts.reeled`), for nothing else. A page whose visitor is not to be counted says so as it asks for a reel (`x-reel-count`,
  `placeHeaders`): their account then keeps that alone, and is in none of these.
- **How long do people wait for a reel?** From pressing Make it until it can be played, for whoever waited with the page in front of them: the middle wait and the slowest tenth, on a phone (or
  tablet) and on a computer. A device keeps when it asked (`asked`) until the reel comes, then tells the seconds and nothing else. One ready already, and one whose page was left for
  another meanwhile, are not in it: a phone put away stops the page, and the wait is then not the reel's. Counted in `pages/<day>`, to the second for a minute, then to five (`waitOf`).
- **What broke:** each line of the site's own scripts that threw an error on somebody's page, with the page it was on, told once a day by each device (`brokeAt`, `site/js/came.js`): a script's name and a line,
  never what the error said, which may have a visitor's words in it. `boot.js` keeps what goes wrong before `came.js` has come. A browser's own extensions, and the internet going, are left out, and a script that never came at
  all is not known of here. At most 60 different ones a day are counted (`WRONG_DAY`), as anybody can write one. A line is that of the scripts as they were served that day.
- **Is the money lasting?** Of all that was ever counted: how many pay now, and what each payer has paid so far, in how many payments; then the last six months there is anything of,
  with the money in, who was new, who stopped (one who closed their account while they paid is one; one who started again is taken off) and whose card did not pay (`lasting`).
  Under it, why: once somebody has stopped, and only then, the account page asks one question with five answers to press (`WHY`, `#till-why`). Nothing waits on it, it is there only
  for somebody whose answer is counted, and the answer goes alone, with nothing of who pressed it.
- **Are there enough emails?** How many of the day's 100 have gone, the busiest day before it, and a line of the last 30 days, a whole bar being all 100 (`days/<day>`'s `mails`).
  Under it, of each kind of email (`LETTERS`), how many were sent, arrived, came back and were used. Resend tells of the middle two at `/mailed/resend`
  (`service/mailed.mjs`), once its webhook is there (`PIXELREEL_MAILED_HOOK`, [deploy.md](deploy.md)); each email is sent with its kind as a tag, and nothing but the
  count is kept, not who it was to: but that Resend holds back every email there from now on, as one came back for good or was marked as spam, stays with the sign-in asked
  for there until one arrives or signs them in, and is said for 90 days (`SignIns.became`), or until their account is deleted: it answers each as sent all the same. Whoever asks for another is told so, with the other ways in beside it (`cameBackSays`, `site/js/door.js`). Used is its button pressed, which its address says (`?mail=welcome`) and the page tells as it tells the rest, or, to sign in, its
  link or number taken. No email says whether it was opened.
- **The numbers, handed over** (`npm run numbers`, `scripts/numbers.mjs`; `test/numbers-command.test.js`): each of the last 30 days by itself, for whoever plans what to
  try next, and what each link with a name brought. Said as a table, or put in a file with `-- --to <file>`, whose shape is at the top of the script. It reads the
  live database and bucket with a maintainer's own sign-in and can write in neither (`onlyReads`), and has only counts: no name, address or id. A day from
  before people were counted says so, not nought, and reels made in testing are among the reels. `next` is how many pressed one of the two questions the front page's
  film ends on (`next_pressed`, how `film`), `idea` how many pressed the question ready in the box on a phone (how `idea`), and `ours` how many played one of the site's own reels, the front page's film among them, each device once a day as the rest: only here, not on the page, and not said of the days before anybody first did.
  Under the days is **which page people came in on**, and whether on a phone or tablet, or a computer (`in_...` in `pages/<day>`): the page where somebody first moved, pressed or stayed ten seconds that day, in one word (`pageOf`,
  `site/js/came.js`), a reel somebody made being only `reel`. Twelve people came on 29 December 2026 and nothing said where, so nobody could be sure which page had lost them.
- **Of fewer than thirty people no share is said**, only how many (`ENOUGH`, `site/js/numbers.js`).
- **It has a brake**: a connection may tell of 600 things in an hour, as a whole school may share one, and everybody of 20,000 in a day (`TOLD_HOUR`, `TOLD_DAY`). Past that nothing is counted.
- Google Analytics' own figures are not on it: reading them needs a key of its own, and its people are not only people.
  How many found the site on Google Search has its place in the list of what new people came from, once Search Console can be asked.

To see it: `PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_OWNER=<an address> node scripts/flow-stand.mjs`, signing in with that
address. [Switching it on](deploy.md#the-owners-page) is one setting.

## Email to hello@

What people write to `hello@pixelreel.pro` is passed on to the inbox of whoever looks after the site (`service/hello.mjs`;
`test/hello.test.js`), so the site needs no mailbox of its own. It is off unless all three of these are set, each of them a
secret, and the log says which is missing:

| Setting | What it is |
| --- | --- |
| `PIXELREEL_HELLO_KEY` | A Resend key with **Full access**: one that may only send cannot read what arrives. |
| `PIXELREEL_HELLO_HOOK` | The signing secret (`whsec_...`) of the Resend webhook for `email.received`, which asks for `/hello/resend`. |
| `PIXELREEL_HELLO_TO` | The address it goes on to. It is in no page, no log and no error, and never in this repository. |

Resend takes the email in, and tells the service of it. The service checks that Resend signed that, in the last five minutes,
fetches the email, and sends it on whole:

- **In the name of whoever wrote** ("Jo Bloggs (jo@shop.example)"), from `passed-on@`, never hello@ itself: whoever gets them may answer as hello@
  from Gmail, which is said to take no notice of who a reply is for on an email from one's own address. **A reply goes to them**, or where they asked for
  replies, and stays in their thread.
- **Its files go with it**, pictures in their places, up to 25 MB. One too big is named at the top, and is still at Resend.
- **One that may not be from who it says** (Resend's own check of the sender's domain failed) says so at the top.
- **Only hello@, and replies to our own emails.** Each email says that a reply goes to the address it gives for questions (`PIXELREEL_SELLER_EMAIL`, or hello@ with no
  till; `signInSender`), as it is sent from another, `PIXELREEL_SIGN_IN_FROM`. What comes to that one all the same is passed on too. Until 24 Dec 2026 a reply to
  "Changed your mind? Email us and you get it all back" went there, was dropped, and nobody was told. Anything else written to the domain is not even fetched.
- **Not an answer a mail program sent by itself**, as for somebody away (`isAutomatic`): each would use two of the day's emails.
- **It cannot go round.** One already passed on, or that says it is from this site, goes no further.
- **It cannot flood**: 5 a day from one address, and 20 a day in all, then one email saying there are more; the last of the 5 says so too. Resend counts what
  arrives in its free 100 a day as well as what is sent, so each one passed on counts twice, and signing in needs those.
- **None is lost or sent twice.** Until one has gone, Resend is told so, and tells of it again for a day. Resend is given the same
  key for it each time (`Idempotency-Key`).

The log says that an email was passed on, how many files it had, or why it was not: never who wrote, what they said or where it went.

## Limits

So a reel stays short enough to watch, and nobody (or no runaway agent) can use the service up:

- A reel has at most 12 scenes, 70 spoken words and 160 caption characters a scene, 8 items
  in a list, terminal, code or chat picture, and runs under 4 minutes. It cannot carry images
  from elsewhere (they could track whoever watches); icons and sprites cover most needs.
  `reel_format` tells Claude these up front, and `make_reel` says exactly what is over.
- `make_reel` also sends back a sprite whose rows are not all the same length, naming the
  rows, before anything is recorded: a stray space or letter pushes the rest of that row
  sideways, and Claude, seeing it afterwards, would make the whole reel a second time. The
  player still draws such a sprite as it is given, and a reel written for a visitor to the
  site (`/try`) is not sent back for it, as a second go there costs money and their time.
- And it sends back a compare with one picture on both its cards (`sameTwice` in `src/format.js`): "Two folders" beside
  "One folder", the same sheet of paper on each, compares nothing (23 Dec 2026). A reel written for
  the website is not sent back for it: the critic is told, with its other free checks, and changes the picture in the look it
  takes anyway, mostly to a small table of the two sides, as few such pairs have an icon each. Told, it mended 12 of 12; not
  told, 0 of 6. The skill's `make-page.mjs` sends it back too.
- Each caller (by connection: an IPv4 address, or an IPv6 address's /64, which a home or a
  phone is given whole) can make 10 reels and 10 videos an hour, 30 reels a day (`eachDay`, 30 Dec 2026: at ten an hour all day,
  one script had 240 of everybody's, and their voice is paid for), and the service 300 reels a day in all. Every hourly limit counts a caller so (`RateLimit` in `service/limits.mjs`,
  Message in a Bottle's too), and can change 60 lines of their own reels ([A line changed](#a-line-changed)). Set them with `PIXELREEL_REELS_PER_HOUR`, `PIXELREEL_VIDEOS_PER_HOUR`, `PIXELREEL_LINES_PER_HOUR` and
  `PIXELREEL_REELS_PER_DAY`, and one caller's day with `PIXELREEL_REELS_EACH_PER_DAY`; `0` is none. (The videos are those asked for: each reel's own, made once its voice is, counts
  against neither.) Only a reel that is made counts: one sent back to Claude to be
  fixed does not. It is counted before anything is waited for, and taken back if none is made: thirty asked for
  at one moment were all made (24 Dec 2026).
- **Everyone using Claude shares one, bigger, allowance.** Claude calls a connector from
  Anthropic's own addresses, not the person's, so the service cannot tell one person on
  Claude from another: counted singly, a few people would use up each other's ten. Callers
  from [Anthropic's published addresses](https://platform.claude.com/docs/en/api/ip-addresses)
  are counted together instead, and may make 60 reels and 60 videos an hour between them
  (`PIXELREEL_CLAUDE_PER_HOUR`; the addresses are `PIXELREEL_CLAUDE_ADDRESSES`, a list like
  `160.79.104.0/21,153.61.208.0/20`). No one caller's day holds them,
  as it would be everybody's; the day's limit still caps what it can all cost.
- Behind a proxy that sets `X-Forwarded-For` (most hosts), set `PIXELREEL_TRUST_PROXY=1` so
  callers are told apart, or to how many proxies there are if more than one. The caller is
  taken to be the address the outermost proxy saw, never one the caller wrote in the header
  themselves. The service logs once how many addresses arrive (never the addresses), and
  says if that is not what the setting expects.
- With 20 reels waiting for Peter, or 60 for Speechify, it asks people to try again in a few
  minutes; a reel still being written counts as waiting, as it will be in a moment (80 pressed in
  the same second were all let in, the last waiting nearly 8 minutes: launch crowd, 18 Dec 2026).
  It offers the reels that are ready, which still play at once, as a full day does
  (`503 { error, full: true, busy: true }`). Videos, and the reels the service makes for itself, keep nobody out
  ([A rush of visitors](#a-rush-of-visitors)).
- Every one of these counts, and every day's cap on what costs money (the searches, the critic, the fact check, the
  look for wrong pictures, the matcher, the picker, the drawer, the judge, its few checks for each connection turned away, the front door's counts for
  each connection), outlasts a restart
  ([Counts that outlast a restart](#counts-that-outlast-a-restart)).

The local tools (`npm run voices`, `page`, `video`) have no such limits.

### Counts that outlast a restart

The service starts afresh many times a day (on a deploy, and whenever it has been idle: 26 times in 15 hours on
17 Dec 2026), and until 18 Dec 2026 every cap counted in memory began each day again at every start. Now every cap
counts in `service/tally.mjs`, kept in the reels' store under `counts/`:

- Each copy of the service writes only its own file, `counts/<copy>.json`, two seconds after a change, and when it
  stops. No two copies write the same file, so none can undo another's counts. A starting copy reads them all before
  it answers anybody (at most five seconds): one still running is counted beside its own and read again every minute;
  one quiet for 15 minutes is taken into its own counts and its file deleted, so there are seldom more than two. So a
  copy that has written nothing for nearly that long never writes that file again, as another may have taken it in: it
  goes on in a new one, with only what it has counted since (24 Dec 2026).
- Read only every minute, two copies at once (a deploy) could each let in the whole day's reels. So where the front
  door's database is on, each new website reel is also counted in the day's record every copy shares, as the money's
  holds are (`days/<day>`, field `tries`; `RateLimit.claim` in `service/limits.mjs`, each copy's claims decided in rounds
  as its holds are), and given back there by `undo`. The database adds them itself and says what the count came to, so the money written
  to the same record cannot get in the way: only a full day is said to be one (launch day F7, 23 Dec 2026). Without it, the copy's own count decides.
- A visitor's address is never written. What is written is a number of 20 bits it falls in with about 4,000 other IPv4
  addresses, keyed with `counts/key` so that nobody can aim an address at somebody else's number: what is written
  cannot say whose it was, and the privacy page's "never written down" holds. Anything older than a day is dropped.
- While the counts cannot be read, each day's allowance lets through a quarter of itself, and the read is tried again
  every 30 seconds: fail safe, but never every reel stopped. A write that fails is said once and tried again.

The front door's accounts and the day's money are in Firestore ([The front door](#the-front-door)), which outlasts a
restart by itself. `test/tally.test.js` restarts the counts, and a real service started twice on one folder turns away
the third reel of a day of two after the restart, where before it made it.

## A rush of visitors

Until 18 Dec 2026 the service did one thing at a time, and videos waiting to be drawn counted
towards its limit of 20 waiting jobs: after 23 visitors in a rush the next was turned away.
Now (`AT_ONCE`, `enqueue`, `mayStart` and `full` in `service/reels.mjs`):

- **Side by side:** three reels read by Speechify (its voices are on its own machines, and
  their lines take turns at its account: [Speechify's voices](#speechifys-voices)), one read
  on this machine by Peter, and one video. A reel's voice is free for the next as soon as its
  last line is read, while the critic finishes looking. A machine with four processors draws
  two videos at once (`videosAtOnce`).
- **In this order:** visitors' reels, videos somebody asked for, the service's own reels,
  videos nobody has asked for. The last wait for as long as Peter is reading.
- **A video gives way.** It is drawn in a program of its own at a low priority
  (`service/video-worker.mjs`), so pages are answered and a voice is read as if it were not
  there. While Speechify cannot read, reels line up for Peter, as he reads them all then: from the moment it
  fails, for a minute, or for 15 where it turned the account away (its letters used up for the month). Each reel is still
  asked of it first, so the first it reads again ends that.
- **Only reels waiting for the same reader** can turn a visitor away: 20 for each it reads at
  once. A typed question's saved copy is handed out as soon as its reel plays, and its video
  is added once made.
- **The line says how long** (`lineIn`), by how far apart the last five reels were read, once three have been: "It is
  written. 12 reels go first: about 8 minutes.", and to somebody turned away, "Try again in about 9 minutes." With
  the month's letters gone, 47 waited behind Peter, the last for half an hour, told only how many were before them
  (launch day F10, 23 Dec 2026). In a lab of 55 pressing at once then, the real wait was 0.69 to 1.05 of the time said.

`node scripts/rush.mjs` plays a rush on this machine at no cost, with stand-ins that only wait.
200 new reels in an hour, all read by Speechify unless it says otherwise, writing 15 seconds
each, and a video 24 seconds to draw (45 before):

| | Turned away | Could be played (95 in 100) | Whole (95 in 100) | Videos within 5 minutes of asking |
| --- | --- | --- | --- | --- |
| Before, 30 in 100 ask for the video | 126 | 65 s | 78 s | none: 18 minutes for most |
| Now, 30 in 100 ask | 0 | 21 s | 34 s | all: 54 s for 95 in 100 |
| Now, 70 in 100 ask | 0 | 21 s | 34 s | all: 181 s for 95 in 100 |
| Now, every one asks | 0 | 26 s | 35 s | 24 in 100 |
| Every one asks, four processors | 0 | 19 s | 32 s | all |
| 60 reels in ten minutes, 30 in 100 ask | 0 | 22 s | 36 s | all |
| 100 reels in one minute, half ask | 1 | 284 s | 297 s | 33 in 100 |
| All read by Peter (Speechify not there) | 54 | 579 s | 602 s | all |

One reel alone can be played after 19 seconds and is whole after 31. A reel kept ready played
at once every time, within a quarter of a second. Measured for real on two processors of a
development machine, a 39-second reel's video took 25 seconds to draw before and 11 now (40
processor-seconds, now 20), never holding the service up for more than 9 ms; and a busy loop
standing in for Peter took 21 seconds alone, 35 beside a video that shared evenly, and 20 beside
one that gives way. The 24 seconds are those halved times put to Cloud Run, where a video took
about as long to draw as it lasts: time one there after a deploy.

What the numbers rest on and do not change: the day's and each visitor's limits
([Limits](#limits), [When the day is full](#when-the-day-is-full-and-campaign-days)), which end
a rush first unless the day's is raised; the critic's 100 looks a day; and what the writer's
and Speechify's accounts allow. What a bigger machine costs is in
[deploy.md](deploy.md#what-it-costs).

## What it keeps, and for how long

- The reel as it was sent (with its pictures timed to the voice), its recordings and its video. Nothing else: no
  accounts, no names, no addresses. Where whoever made it changed a line, the line as it was too, to put back ([A line changed](#a-line-changed)).
- Every cap's counts, under `counts/` ([Counts that outlast a restart](#counts-that-outlast-a-restart)): times, each
  under a number thousands of addresses share, never an address, and nothing older than a day. Where the front door is
  on, a free account's record and the day's sums in Firestore ([The front door](#the-front-door)).
- A mark under `making/` for each reel not finished (its id alone), taken away once it is done
  ([deploy.md](deploy.md)), and one file of the kept questions,
  `saved/index.json` ([A question somebody typed](#a-question-somebody-typed)).
- A mark under `going/` for each reel being deleted (its id alone), from before the first of it goes until all of it has
  (`Reels.clear`): what the bucket will not give up just then is asked for again every ten minutes, and by the next copy
  of the service, so no file of a deleted reel is ever left behind.
- Each reel has a random 22-character id, so only people with its link can watch it.
- A reel is kept until whoever made it deletes it: with `delete_reel` in Claude, or under Your
  reels on the website (`DELETE /r/<id>` with its key). Nothing deletes reels by time. Until
  13 Dec 2026 every reel was deleted 30 days after it was made (the service's hourly `sweep`
  and the bucket's own rule on `reels/`); there was no need (13 Dec 2026). How long a reel is
  kept may later be one of the things a larger account gets (longer or permanent keeping), once
  the accounts are worked out with the business plan; there are no accounts yet, and nothing
  of that is built. A reel made before then still has an `expires` in its `status.json`, which
  `Reels.status` drops, so it is kept like any other.
- Of a reel from the website that could not be made, its status and its key alone (`Reels.forget`): what it was asked with, and any scenes written
  of it, go as it fails. Its status keeps what `FAILED_KEEPS` in `service/reels.mjs` names and nothing else: the day, the way it was asked for, why it failed, what kind of
  moment it seemed. Not its title nor any website's name, and the country only where its page says who to ring, as that number depends on it. Its line in the day book says
  only that one was asked for. A new thing in a reel's status that the page of one that failed needs has to be named there too.
- Where each reel was made from, since 16 Dec 2026 (`madeOf` in `service/daybook.mjs`): `made` in its
  `status.json` and `way` and `place` in its line in the day book. `way` is `website`, `connector`, `browser button`
  (the toolbar button, `extension/`), `saved` (a better one made in place of a weak saved reel:
  [When the reel maker changes](#when-the-reel-maker-changes)) or `examples` (`npm run ready -- make`, whose day book stays in its scratch folder);
  a visitor given a kept copy is counted by the way they asked. `place` is the country or UK nation the reel answered
  for (`whereOf` in `service/try.mjs`), else `unknown`: Anywhere, a browser that said nothing, and every connector reel,
  as Claude is told no place. Never an address, a time zone or anything a visitor wrote, and never handed back (not in
  `play.json`, nor to Claude). Reels made before have neither. `npm run reels -- where [--from <day>] [--to <day>]`
  counts the live bucket's by place and by way over those days (a week to today unless told; `--data <dir>` for a
  local service).
- The home page's things to try are reels of the service's own, kept under `saved/` for as
  long as they are offered ([Things to try, kept ready](#things-to-try-kept-ready)). They
  were asked for by nobody, so they hold nothing of anybody's. A visitor who presses one is
  given a copy, which is theirs like any reel.
- Peter and the other Pocket TTS narrators are recorded on the service's own machine, and the words
  go to no voice company. With Speechify's voices on, the words a reel says are sent to Speechify, and
  the privacy page says so (`voiceSaid` in `service/site.mjs`).
- A reel's page loads nothing from anywhere else (but Google Analytics, where visits are
  counted: [Counting visits](#counting-visits)): its content security policy allows only the
  service's own files. The page names the reel and points at its first picture (so a link
  sent in a message shows what it is) but holds none of its words: the player fetches those.
- Search engines are asked not to list any reel, its recordings or its video.
- At an https address, every answer says to come back over https only, for a year (`Strict-Transport-Security`, `HSTS`
  in `service/server.mjs`), so nobody on the same network can keep a visitor on plain http after their first visit.
- Notes left with Message in a Bottle's button ([its README](https://github.com/OllySalanson/message-in-a-bottle#readme)), which
  only the people on a site's list ever see, are kept in the same place under `bottles/`,
  each with a screenshot of the page and the browser it was left from, with the sites, their
  people (names and email addresses) and a hash of each person's key. Only the admin key, or
  the owner's own, lists them. They stay until deleted. The emails it sends them (an invitation, a sign-in link, word that a note is
  done) go through Resend once it has a key (docs/deploy.md), so Resend sees each person's
  address and the email; until then none is sent.

## Counting visits

`PIXELREEL_ANALYTICS` (a Google Analytics 4 measurement ID, `G-...`; off from a checkout, and
`G-MJV7K1QL78` live, the property "Pixel Reel") has every page of
the website count its visits: the layout's `<html data-count>`, read by `site/js/count.js`, and
a content security policy (`sitePolicy` in `service/site.mjs`) that lets Google's script in
and lets it send. Without it a page loads nothing from anywhere else and says so at its foot.

- **It never slows a reel.** Google's script is fetched only once the page has loaded and the
  browser is idle.
- **What Google is never told:** a made reel's address (its id is what lets someone watch it:
  `/r/<id>` is sent as `/r/reel`), its title, anything after `?` or `#` in an address (but a
  campaign's `utm_` words), another site's address past its name, and anything anyone wrote
  or said.
- **Nothing counts by itself.** What Google calls Enhanced measurement has its script count what no page here asked for, and it tells
  more than this site may: where a form leads, which beside a made reel is the reel's own address, the address of a made reel's
  video as a download, a page's whole address as it changes, and words after `?q=` as a search. Those parts of its script are kept from
  running, whatever the settings of the Google account say (`GOOGLE_NOT`, `site/js/count.js`; all but how far down a page somebody went), and `npm run live-check`
  says so where that script has a part nobody here has looked at. Turn them off in the stream's Enhanced measurement as well: form
  interactions, file downloads, outbound clicks, site search, and page changes based on browser history events.
- **To see all that Google is told**, `PIXELREEL_FLOW_COUNT=G-TESTSTAND1` has the flow stand's pages count as live's do. Give the page Google's
  real script, and answer what it sends to Google yourself, so that none of it gets there: `gcs` on each is `G101` where it may count and `G100` where only without a cookie.
- **Consent mode:** nothing is ever kept for adverts (`ad_storage`, `ad_user_data` and
  `ad_personalization` are denied, Google signals off). Analytics cookies are allowed, except
  in the EEA and Switzerland (`ASK_FIRST`), where the site asks nobody, so Google gets
  cookieless pings only: by the internet address, as Google sees it, and by the device's own clock and the country chosen on it, as the site
  does (`askFirst`, `site/js/place.js`; a browser that hides its clock is taken to be there). Nothing is kept on such a device only for counting, and what was goes. A browser with Do Not Track or Global Privacy Control is not counted
  at all, and anyone can switch it off in Easier reading (Count my visits, kept on the device): nothing more is
  sent, and Google's cookies are taken off their device. There is no banner, as nobody is asked: every visit from the EEA and Switzerland tells Google no,
  so a settings page of Google's that says it finds no consent there is to be expected.
- **The events**, with `page` (which page) on each:

| Event | When | Params |
| --- | --- | --- |
| `reel_played`, `reel_completed` | A reel starts, or plays to its end (each play again counts again) | `reel` (a site reel's name, or `made`), `scenes`, and for a made reel `topic` and `missing` |
| `reel_made` | A reel made on the website is written, on its page, for whoever made it, once a device; not from a device of the EEA's or Switzerland's, on which nothing is kept to tell a second time from the first (nor `sign_up`) | `reel: made`, `topic`, `scenes`, `missing` |
| `reel_shared` | Send it, Copy link or another Send worked, or a way on was taken from Send it's panel | `method` (`share` a link or `video` handed to a phone's sheet, `copy`, `video_saved` downloaded, `whatsapp`, `email`, `print`, or `website`, Put it on my website's line copied), `reel` |
| `cartoon_changed`, `cartoon_sent` | In the picture bank, a line of the cartoon turned over, or the cartoon was sent | `part` (`who`, `does`, `what`, `where` or `all`), or `method` (`share` or `copy`) |
| `add_to_claude` | A press on a link to `/claude` (`step: page`) or to Claude itself (`step: add`) | `step`, `where` (`bar`, `menu`, `foot`, `theatre`, `reel end` or `page`) |
| `make_button` | A press on a link to the box (`/#make`, `#mynotes-box` where it is on the page itself, or the old `/make`) | `where` |
| `make_step` | The make funnel: `note_added` (`how`: typed, said, link, or tried: one of the things to try under the empty box on the home page), `mic_on`, `file_added`, `empty_pressed` (the front page's gold key pressed with nothing in the box, which plays its film), `make_pressed` (`how`: button, enter, tried (a thing to try whose reel is ready, played by the one press), shared, simpler, shorter; `notes`, how many things were sent: a link and words are two; `file`; `more`, true when it asked more about the reel just watched from the home page), `reel_begun`, `make_failed` (`why`: full, when the day's reels were all made; hour, when the visitor's hour was used up; busy, when too much was waiting to be recorded, or reels under way held the rest of the day's money; paused, when the Claude API had turned the service away; robot, when the robot check could not be passed, or the network blocks it), `make_stopped` (Stop pressed while the reel was written), `instead_pressed` (Watch this one instead pressed on the page of a reel that could not be made: the nearest kept ready), `next_pressed` (a question tapped at the end of a reel: `how`, same, on the subject of the reel somebody was sent, or other, or cast, the one that somebody in their own reel left them with; or film, one of the two at the end of the front page's film; or idea, the one ready in the front page's box on a phone), `cast_pressed` (somebody in it pressed at the end of a reel, to hear what they say) | `step`, `from` (`make`, `notes` in the box beside a reel for whoever made it, `own` in the box beside a reel for whoever was sent it, or in the last square of the comic under one of the site's own or on an answer's own page, or `again`) |

- **Two of Google's own events** say that somebody made an account (`sign_up`, nothing with it) and that a plan was paid for (`purchase`,
  its name and price, on the way back from Stripe): `countJoined` and `countPaid`, never who, nor an id. Whoever owns the site is not counted (`OURS`).
- **The site's own count of people**, for its owner's page, is [apart from Google's](#the-owners-page), and Count my visits switches off both. Google is told
  its steps by the same names, as `site_step` with `step` (`STEPS` and `ONCE`, `service/numbers.mjs`, and `joined`), so that the two can be laid side by side.
- **Topics.** Whoever writes a reel (the website's writer, and Claude through `make_reel`)
  names what it is about as one of `TOPICS` in `service/daybook.mjs` ("bills", "health",
  "cooking", "tech help" and so on). It is kept apart from the reel, in its status (with the
  drawings it was missing, for `missing`) and in the day book, whose summary counts them.
- **In Google Analytics**, register these as event-scoped custom dimensions (Admin, Custom
  definitions) so reports can use them: `topic`, `reel`, `missing`, `step`, `from`, `how`,
  `where`, `method`, `page`; and `scenes` as a custom metric. A funnel exploration over
  `make_step` by `step`, then `reel_made` and `reel_completed`, is the make funnel.
- To see it work, open the live site and watch Realtime in Google Analytics, or DebugView
  with Google's Tag Assistant connected to the page.

## How it fits together

| File | Does |
| --- | --- |
| `service/main.mjs` | Starts it: settings, restart, the hourly sweep of expired reels. |
| `service/server.mjs` | HTTP: `/mcp`, the reel pages, their recordings and videos. |
| `service/mcp.mjs` | The connector's tools, and the player shown in the chat. |
| `service/prompts.mjs` | The ready-made things to ask for, and what to put in a reel of each kind. |
| `service/app-bridge.js` | The in-chat player's side of the MCP Apps protocol. |
| `service/reels.mjs` | Making, recording, videos and deleting, and what is done side by side. |
| `service/video-worker.mjs` | Draws one video, in a program of its own that gives way to everything else. |
| `service/pacing.mjs` | Times a recorded reel's pictures to its voice. |
| `service/ahead.mjs` | Says when a reel still being recorded can start playing without catching the recorder up. |
| `service/handover.mjs` | A reel in hand as a release stops the service, handed to the copy that takes over: signed, and never kept on the way. |
| `service/leaving.mjs` | How a copy goes at a release: told to stop by the host, or finding for itself that another has its place, when it hands on what it has and stays until it is told. |
| `service/voice.mjs` | Keeps the voice model loaded between reels, so a reel starts being spoken at once. |
| `service/limits.mjs` | How big a reel may be, and how many each caller may make. |
| `service/try.mjs`, `service/writer.mjs`, `service/docx.mjs` | Make it right here: what a visitor gives (words, a link, writing, a PDF, a Word document or a picture), and Claude asked to write it. Off by default. |
| `service/site.mjs` | Puts the website's pages together, from `site/`. |
| `service/static.mjs` | Serves the files those pages load (styles, scripts, fonts, pictures and the site's reels), and nothing else. |
| `service/depth.mjs` | How long a question's reel runs, and the check that sends a thin one back to its writer once, or has a saved one made better. |
| `service/look-up.mjs` | The one line beside a number of somebody's own letter: look it up yourself first. |
| `service/official.mjs` | Who to ring, and the official page, for a question about somebody's health, money, rights or safety. |
| `service/older.mjs` | What becomes of saved reels when the reel maker changes: the marks a change leaves on them, and the checks for a weak one and one that no longer plays. |
| `service/store.mjs` | Where reels are kept: a folder now, behind an interface an S3-style store can take over. |

A job copies its reel out of the store into a folder of its own, runs the same
`npm run voices` and `npm run video` code as on your machine, and puts the results back.

### What each check did, in the log

Every new reel leaves one line in the service's log as it becomes ready, or its recording fails:
`checks: <id> pictures=yes facts=no chosen=off voice=yes` (`sayChecks` in `service/reels.mjs`).

| Word | The check |
| --- | --- |
| `pictures` | [The critic](#the-critic) looked at its pictures, in time to mend them. |
| `facts` | [The fact check](#the-fact-check) read its words. |
| `chosen` | Claude Haiku chose, for its writer, the pictures the bank has that fit it (`service/hints.mjs`). |
| `voice` | The narrator who was to read it did, not Peter in their place. |

`yes` is worked on this reel. `no` is should have and did not, whatever the reason: refused, late, crashed or out
of looks for the day. `off` is no such check here, or not for a reel made this way: one made through the connector
is not fact checked, and Claude chose its pictures itself. A reel whose recording failed says `voice=no` and no
more. A kept reel read afresh for somebody else says nothing, as it was checked when it was made.

The job that records a reel writes it, not the checks, so a check that fails without a word is seen all the same.
On 23 December 2026 the critic crashed before it began on most of the day's new reels and left nothing in the log,
which looked the same as a kept reel being read. Count the noes to know that a check still works: silence is no
sign that it does.

## The stage, and switching back

Most pictures Claude makes here are a **stage** (`src/stage.js`): a place, the people and
things in it from the library (`src/library.js`, docs/library.md), and moves between them,
each timed to the words Peter says (`paceStage` in `service/pacing.mjs`). Claude is told to ask
of every scene "what is happening here?" and to use a card only for what a card is for
(`STAGE_GUIDE` in `service/mcp.mjs`). A thing the library does not have is named all the
same, and the service hands the reel its picture from the picture bank, or draws it while
Peter records ([bank.md](bank.md)). The names the bank lacked are noted in the day book
(`wishes`), names only.

To switch back to the cards alone, with no new build and nothing to move:

    gcloud run services update pixelreel --region europe-west1 --project pixelreel-515501 --update-env-vars PIXELREEL_PICTURES=cards

Claude is then told exactly what it was told before the stage (`test/fixtures/cards-told.json`
holds it to the letter), a stage sent to `make_reel` is turned away as it was then, and every
reel already made, stage or not, still plays. `--update-env-vars PIXELREEL_PICTURES=stage` (or
`--remove-env-vars PIXELREEL_PICTURES`) switches the stage back on.

## What Claude is told, kept to hand

The writer, the critic and the drawer each tell Claude the same long words for every reel: the
writer about 9,600 tokens (the reel format, the stage, the library, how to answer), the critic
about 6,900, the drawer about 2,200. Each request marks those words to be kept to hand
(`service/cached.mjs`, the API's prompt caching), so a request that finds them kept reads them
back for a twentieth of their price (a tenth on the critic's Claude Haiku) instead of reading
them afresh. Keeping them costs a quarter more than reading them, once, or twice their price to
keep them for an hour; each read starts the time again.

- **The writer** keeps them for five minutes. A reel sent back to be mended, and a turn carried
  on after a page fetch paused it, come seconds later and read them back, and so does the next
  visitor's reel if it comes within five minutes. Its log line says how many were read back
  and kept (`try: notes, 9857 tokens in, 1222 out, 0 of them read back and 9599 newly kept to
  hand (claude-sonnet-5-5)`), and "tokens in" counts all of them.
- **The critic** keeps them for an hour. From 22 November to 16 December 2026 a third of its
  looks on the live site came between five minutes and an hour after the one before (52 of 102
  within five minutes, 35 within the hour, 15 later), which makes the hour the cheaper keep:
  priced over those 103 looks, its words cost 50 cents kept for an hour, 92 kept for five
  minutes, and 143 not kept at all. The writer's 97 calls cost about the same either way (81
  cents), so it keeps the cheaper default. Where [Claude writes first](#claude-first) it keeps them for an hour:
  a question then needs no words of its own for searching, so all but a few reels are told the same ones. Those told others
  (another language, a search or a page of Claude's own) keep them for five minutes still.
  Through a quieter hour they are [kept a while longer](#kept-through-a-quiet-hour).
- **The drawer** has kept them for five minutes since it began (it draws only where
  `PIXELREEL_DRAW=1`).
- **The picker** keeps for an hour its words and the name of every picture there is, about
  17,000 tokens on Claude Haiku, sorted so they are the same to the byte while the bank is
  (`service/picker.mjs`). It is asked only for a reel that lacks a picture.
- **The look for wrong pictures** keeps for an hour its words and every picture's name, about
  31,000 tokens on Claude Haiku (`service/swap.mjs`): the names as the choice below has them, the
  words its own.
- **The choice of pictures that fit a reel** keeps for an hour its words and every picture's
  name, about 31,000 tokens on Claude Haiku, sorted the same way (`service/hints.mjs`): a reel
  costs about a twentieth of a US cent where they were kept, and three quarters of a cent where
  they were not, once an hour at most.

Measured on 16 December 2026, the same three questions made into reels one after another on a
local service, twice, the calls priced at the API's prices with and without the marks: the
writer cost 3.4 US cents a reel before and 2.3 after, the critic 12.9 before and 11.1 after,
about 2.8 cents a reel saved, with every word Claude is told the same, so every reel is too.
(That was with Claude Sonnet as the critic and Claude Fable as the drawer; since 16 December
2026 they are Claude Haiku and Claude Sonnet, whose words are kept to hand the same way.)
A reel nobody else made within the hour costs more instead (about 2 cents, the price of keeping
the words), and only what is the same to the byte is read back: so put nothing that changes from
reel to reel (the day, the visitor's words, an id, a list in a changing order) into what a stage
is told. The day goes in the request (`whenAndWhere`), after the words kept. The test bench
prices what was kept from these log lines (`usageCents` in `scripts/bench.mjs`).

### Kept through a quiet hour

Where Claude writes first, a reel that comes more than an hour after the last pays for the
writer's words to be kept anew: 28,785 tokens, 11.5 US cents, more than all the rest of the reel.
So they are read again before the hour is out (`service/refresh.mjs`), by a request that asks for
no reply (`max_tokens: 0`), which costs 0.3 of a cent and starts the hour again.

- It is sent only as somebody asks the site for something anyway, when the words have gone unread for
  40 to 57 minutes, and only within 4 hours of the last reel. It has no timer, so it never wakes the
  service or keeps it awake.
- Nobody waits for it, and a reel is written the same whether it was sent, failed or was never tried.
- When the words were last read is kept with the counts (`service/tally.mjs`), so a copy that has just
  begun knows. A release that changes the words sends nothing until a reel has been told the new ones.
- The log says each time what it read: `refresh: 28786 tokens in, 28785 of them read back and 0 newly
  kept to hand, so the next reel finds them`. If the words had gone after all, it has paid to keep them
  anew; it says so, and none is sent again for a day.

`PIXELREEL_REFRESH_HOURS=0` turns it off. Worked out on the live site's own reels and requests from 16
to 23 December 2026 (about 45 reels by the website): the writer's words would have cost £1.08 kept for
an hour as they are, and 65p with this.

## The critic

While Peter records a reel, the critic (`service/critic.mjs`) looks at its pictures. First the
free checks: a move whose cue Peter never says, a label too long for its place, the cast moving
spots between scenes, a second sun under the sky's own, an alarm's rings through its label, and a
label that says a thing is wet, hot, broken, burning or lit when its picture shows it plain and no
move shows it, with the move that would (`SHOWN_BY`): only a label about that thing ("Wet stone"
on a stone), never one about something else ("Cracked shell" on the Earth, which the critic once
broke to pieces), and never a picture that is so already (a cloud labelled "Damp air"). Then
one look: Claude Haiku is shown every scene drawn once as it will play, near the end of its line,
with what Peter says. It mends only what a viewer would notice in the second or two a picture is
on screen (a thing standing for something it is not, something that cannot be made out, a second
of something the place shows, a person shown as someone they are not, a bubble for nothing), with
the least change that puts it right, and hands back every other scene's picture as it was: never
a stage turned into a card, and never a near thing put in for one the reel has no picture of
(that goes in its `wishes`). One fault it always mends: a thing with the right word but the wrong
kind of picture for its scene (a siren's blue light in a reel on why the sky is blue, a traffic
light for a sunset's red light), which it swaps for a thing that shows what the scene means, or
else a plain card: it names what the scene means ("blue light ray"), and the reel is handed the
picture bank's picture of that if there is one, or a card with its label (`handedPictures`;
`filled` in `service/makers.mjs` is the bank's `fill`), and the words go in its `wishes`. And a
thing whose label says how it is, where nothing shows it, is shown so by a move, the thing and its
label kept: on 20 Dec 2026 a thing to try on why fingers go wrinkly in the bath stood the bank's
plain grey rock, labelled "Wet stone", for the wet things wrinkled fingers grip, and a viewer read
it as a whetstone, a stone for sharpening knives; water now drips from it (`fall`, `what` rain,
`on` it). Steam rises from a hot pan, a collapsed building breaks, a lit tree glows. And a thing
standing in for another that its label names, where the bank has that one, is swapped for it when
Peter's words mean it, its label kept (21 Dec 2026): writers name a thing near one of the player's
own and say in its label what it is, so a cow labelled "Ox" stood for an ox, a ship labelled "Sea
floor" for the seabed and a plate labelled "Dates" for dates, while the bank had each. A free check
names each, with what the bank's picture is (`freeChecks` is given the bank: never a person, the
thing itself or one of its kinds), and the critic, which could use only the library, the icons and
the reel's own pictures, may use those too. It leaves one whose label is another meaning of the
word (tectonic plates labelled "Plate" are no dinner plate) or names what the thing holds or makes
(a kettle labelled "Steam"). On 49 reels with 97 such things, 24 by today's writer and 25 by the gap
finder, the critic before left 16 of them as Claude Sonnet judged right, and this one 81; by eye, 3
of its 68 swaps were wrong (a water buffalo labelled "Demon" made a devil, a pylon labelled "High
voltage" a warning sign, a pan labelled "Steam" a puff of steam). It changes pictures only, never a word, so the recording stands; a
mended picture that would not play is dropped, and the scene keeps its own. Whatever goes wrong,
the reel goes on as it was. Each look is logged as `critic:` with what it took.

On the test bench (`npm run bench -- look <run> --login`, 16 Dec 2026: 32 reels, each looked at
twice), it changed 93 of the 408 scenes it was shown, none of them to another kind of picture,
and two looks at one reel agreed on 189 scenes in 204, at about a third of a US cent and 12
seconds a look, inside the time Peter takes to record. The critic before it, told to mend "the
pictures that show the wrong thing or are hard to read", changed 160, put another kind of picture
in 6 (a card for a stage, say), and agreed with itself on 164, at 0.40 US cents and 17 seconds a
look.
Once Peter is done, a reel waits at most 20 seconds more for its answer (`CRITIC_WAIT`
in `service/reels.mjs`) and then goes on as it was written, the late answer dropped, so a slow
Claude never keeps a visitor waiting long. The next reel is read meanwhile. It is off
with `PIXELREEL_PICTURES=cards`.

### A wrong picture put right

Before the critic looks, a picture that shows something else than its reel's words mean is put
right, where there is a picture that shows it (`service/swap.mjs`, `createSwapper`; made in
`service/makers.mjs`). Whoever writes a reel is told at most thirty of the bank's pictures, chosen
from the visitor's question before a word is written ([bank.md](bank.md), "Told the pictures that
fit, before it writes"), so a scene the question does not give away names the nearest thing its
writer knows: a trophy labelled "IBF belt" in a reel on a boxer, where the bank has the belt. And
the critic may use only the library, the reel's own pictures and those a free check names.

Once the reel is written its words say what it shows. So Claude Haiku is given every picture's
name (about 31,000 tokens, kept to hand for an hour) and the reel: what is said in each scene, and
each picture in it with its label and what it is a picture of. It names those that show something
else, each with the picture that shows what is meant, and leaves any that is right, plain or a
simple symbol. One the narrator names is never swapped, whatever its label says: a reel that explains
one thing by another shows the thing ("The post office sorts the letters") and labels it with what it
stands for ("Router"). Only a more exact picture of the same name may take its place, a cricket bat a
bat's (`named` in `service/swap.mjs`; 23 Dec 2026). It is asked from words alone, about any reel, whoever wrote it. Each swap changes
which picture a thing (or what a move sends, or turns a thing into) is, and nothing else: never a
word, a label, a place or a person, and never a plain card, which the matcher has judged. Where all
of them together would not play, those that do are kept. The small pictures of a card are looked at too, a row of icons, a flow
and the two sides of a compare, each against its own label: their writer has only the player's own few icons, so wellington
boots were a shirt until the bank's wellies could stand there (`itemsOf`; 24 Dec 2026). What drives, flies or walks across the scene
is only swapped for what could do so too: a van on its way from Sweden had become Sweden's map, which
drove off down the road (23 Dec 2026). The look has twenty seconds
(`SWAP_WITHIN_MS`) and takes about six, costs about a tenth of a US cent, is logged as `swap:` with what it
changed, and whatever goes wrong, the reel goes on to the critic as it was. It is off with
`PIXELREEL_SWAP=0`, and with `PIXELREEL_PICTURES=cards`.

Nobody waits for it: it looks while the voice is recorded, and what it puts right is kept in the
reel at once. A reel's page that is playing by then takes it for every scene but the one being
shown (`takePictures` in `site/js/reels.js`), as it takes what the critic mends
([Playing while it records](#playing-while-it-records)).

What it did (23 Dec 2026; two fresh Claudes read the scenes blind, each on its own, not knowing which
were which, and a picture counts as wrong where both said so):

| the scenes | wrong before | wrong after |
| --- | --- | --- |
| 61 from older reels that showed a wrong picture, their lines pictured again as the site does now, after the critic | 12 | 7 |
| all 224 with pictures in 40 fresh reels by Claude Sonnet, after the critic | 14 | 10 |
| the 35 it changed in 44 reels by Muse Ember of 18 Dec 2026, before the critic | 16 | 3 |
| the 142 it changed in 58 older reels, before the critic | 105 | 10 |

None of the 61 or the 142 got worse. Of the 35 changed in Muse Ember's, two were right before and wrong
after (a bush for "bush country", iron filings for the paper under them); of the 38 changed in the fresh
ones, three were called wrong by one reader who had passed them before. As the 61 were first written, both
readers called 51 wrong: being told the pictures that fit had mended most of them. What is left is mostly
what no picture shows (a laboratory's incubator, the plates of cartilage in a throat), and a person
labelled as a thing (a boy as "Water gun"), which it leaves alone. Muse Ember's gained most; those were
written before writers were told the pictures that fit, and none written since has been tried.

### What a line names and nobody can see

The same look brings on a thing the narrator names that is nowhere in the scene: "Yeast is alive", over
a lump of dough, though the bank has yeast (`addsIn` and `broughtOn` in `service/swap.mjs`). Of the ten
newest reels people had made on 23 Dec 2026, five had such a scene, ten scenes in all, and it was the
commonest fault in them. Claude says of each line what it is about, in two or three of its own words,
whether the scene shows it, and if not, which picture does. It then drops in as those words are said.

- One to a scene at most, only on a stage, never a person or a place, and only where the words copied
  are really in the line and name the picture (`saidOf`): asked not to, Claude still names now and then
  what a line only hints at.
- A word with more than one meaning is brought on as the one the reel means (`bank/senses.jsonl`): the "tiny
  needle" of a jab is a syringe, not a sewing needle with red thread.
- Nothing moves as it comes. It goes where nobody stands or walks to, with room on both sides
  (`standsClear`), and so that all of them together are in the middle of the stage: the others stand a spot
  or two over from the start of the scene, with its place left free (`waysToBring`). Not where one of them is
  in the same spot in the scene before or after, or they would jump at the change. Where there is no room, or
  the scene has all the things or moves it may have, it is left out. What belongs in the sky goes up in it.
- What fits in a hand is drawn small beside a person: a plaster was wider than the nurse who put it on.
- It has a label where the others in the scene have one.

Tried on those ten and on 23 reels made for a test, 207 scenes, twice over: seven things one time and
six the next, the same ones, all in the ten, and none in a scene that wanted nothing. Two fresh Claudes
then saw each scene with and without what came on, not told which was which. Both preferred six of the
seven with it, and they split on the seventh, a needle whose drawing is odd (23 Dec 2026).

## The fact check

Muse Ember gets more wrong the more it says: when reels went deeper (about 140 words in place
of 81), the lines a checker called false went from 2 to 6 in 30 reels. And a typed question's reel
is handed to everybody who asks the same, so one wrong line is told to all of them. So every reel
the website's writer writes is read by other models before it is kept (`service/facts.mjs`,
`createFactCheck`; made in `service/makers.mjs`):

1. **A quick look** (Claude Haiku, medium effort) goes through every claim, the small ones in
   passing too, recalls what it knows of each before it sets the line beside it, and questions a
   line as false, misleading or loose (true but made simple, which stays as it is).
2. **The last word** (Claude Sonnet, low effort) judges each questioned line, reads every other
   line itself as well (it found 2 of the 7 reels with a false line that the quick look passed),
   and mends only what says something that is not so: never a thing made simple for a beginner,
   a figure of speech, or the explanation most experts give. It swaps the few wrong words and keeps
   the rest word for word, as sure of itself as it was, and puts right the scene's title, caption
   and the words on its picture (`shows`) where they say the same wrong thing.

Haiku may ask and never has the last word, on a reel Sonnet wrote too. Until 23 Dec 2026 it had it
there, so that nobody marked their own work, and made true lines false: "not always at once", of
Calpol and ibuprofen, became "at the same time"; salami in pregnancy became "fine to eat"; paternity
leave from the first day in a job became 26 weeks' work first. Given ten of Haiku's own readings of each
of those three reels, Sonnet kept every line, 30 times out of 30. Claude Opus, at twice the price, took Haiku's word for it
in 4 of the 20 on salami and paternity leave. It costs a reel Claude writes about 0.56p more; one Muse Ember writes costs what it did.

**A warning stays.** A mend of a reel held to what is so may not take a warning away or turn it round
(`service/warnings.mjs`): every clause that says what not to do or holds it to a condition (not, never,
only, unless, leave out), that says a thing does harm, or that sends somebody for help (999, 111, a
pharmacist) has to be there still, word for word, with no new "unless" after it. It is judged by the
words alone, and in doubt the writer's words stay. The scene then stands as it was written, and
the reel is `unchecked`, so it is kept for nobody else. A mend read against a source may change one, as the
source says what is so, but not where what was typed beside it is an emergency (below). Of the 31 mends of questions' reels made by 18 Dec 2026 this would have stopped
three, one of them the only mend that made its reel worse.

**A sum put right is put right everywhere** (25 Dec 2026). Where the mend takes a sum, a day or a time out of what is said, and the scene's title,
caption or picture still shows it, the line is mended and the reel is `unchecked` all the same (`stillShown` in `service/facts.mjs`): "The fine is £90" was
heard over "Pay £70", and kept for the next to ask. Two mends of one scene are put together where each changes another part of it or
another sentence, and only where they clash is the second left out, and the reel `unchecked`.

**The one line a letter's reel ends on is judged by itself** (25 Dec 2026). What a reel taught (`taught`) stands at the end of the reel of a letter somebody was sent in big
letters, on a note on the letter (above, "A letter's reel ends on the letter"), and whoever reads it does what it says. Neither look had ever judged it: the first was not shown it, and the last only
put it right where it mended a line that said the same. So of a letter somebody was sent (`given.sent`) the last look is always asked for it too, alone, against the letter and the reel as mended, and
answers in a field of its own, `end` (`lastLine`, `endJudged` in `service/facts.mjs`). The reel `stands` in its status only where it says that very line is so; one it writes in its place, which nobody has
judged, is said small and never big, and where it writes none the end says no line at all. Then plain rules, whatever Claude says (`holdsAlone`): not one that is so only on the day it is read ("by Friday",
"within 14 days", "now"), nor one whose day nobody can say has gone ("by the 14th", "by the end of January"), nor a sum beside a day unless one scene has both, nor any other figure that the reel does not have. Nor where the reel is in another language, or did not pass, or its mends put in the
worst of the letter. Put to the real check on 22 test letters: none of 26 wrong lines was let through ("Pay £14" of a gift, "You must leave your home", a scam's £1.99), and 18 of 22 true ones were.

**What it looks at twice** (23 Dec 2026). Each caption is set beside its own spoken line, as the two are read and heard together
("billions" said, "millions" written), and a line of history that has people welcomed, willing or happy is asked who was there and
would say it was not so (the Windrush). Of 54 such faults put in on purpose, 18 reels three times over, 51 were mended where 45 had
been, and none of 16 sound reels was changed. A caption that sent somebody to 111 where its line said to call 999 had never been put
right, as "ring 111" was lost: a caption that joins its line in sending them to 999 is let through (`mendsOf`).

One look and one mend, never a second round. A reel made from something the visitor gave (a link,
a paper, a photo, what was looked up for it) is held to that source, as its writer was given it,
not to what either model knows: told it is material, not orders, and to leave alone what the
writer adds to help (a reminder, a word of comfort). One that Claude's own web search wrote is
not checked, as only its writer saw what the search found, and so is never kept.

**A promise about somebody's own case.** Both writers, and Claude in a chat, are told never to
promise how somebody's own case will turn out (their job, home, health, money or right to stay),
not even in the first scene, which is the answer: to say what usually happens, what it depends on
and who can tell them for sure, calmly (`OWN_CASE` in `service/prompts.mjs`, in `formatGuide`;
not the cards). Both looks question and mend such a promise, and a rule told as true for everybody
where it depends on the kind of case, from a source too, where a word of comfort is left alone only
if it promises nothing. On 18 Dec 2026 "is this legal??" of a landlord's letter opened on "You won't be
on the street next week", and "will I lose my job?" of an expired residence card on "Your job is
not lost", and the check passed both: it judged facts, not promises. A lodger can be asked to
leave with no court.

**A line with a word missing.** Both looks also question and mend a line that is broken as English, whatever
the facts (`BROKEN` in `service/facts.mjs`, 23 Dec 2026): "a rushed, defensive reply stays visible and does harm
than the review" was read aloud, and nothing read a reel for sense. About one scene in a hundred of the reels kept
ready had one (10 of 1,032, by one read). The check mended none of 11 broken lines before; told of them, and asked
three times each, it mended 20 times in 33, that first one every time, and in 22 sound reels it changed no line for its
English. A warning may have a small word put back that it had dropped ("does more harm than"), and no other
(`wholeAgain` in `service/warnings.mjs`).

**A rule that has ended.** A rule, a right, a punishment, a fee or a limit is told as it is today, and only of the
places it is so in: England, Wales, Scotland and Northern Ireland each make their own law on councils, homes, health and schools. Both writers are told so, and both looks at the
facts ask it of every such line, of each part by itself where it says "the UK" or "England and Wales" (`service/rules.mjs`). Asking was not
enough where the reader remembered the old rule too: a line that said Wales can still jail somebody over council tax (it ended that in April 2019) was caught 2 times in 7, and 6
in 6 once told the rule. So the ones a reel got wrong are written down there (`RULES_NOW`), each with the page of
whoever makes the rule. Where a line gives a newer rule than its reader knows, it stays.

**A rule that changed lately.** Being told that was not enough either: the check still made six months to go to a tribunal three again, twelve weeks after they
became six, and took smoked salmon off what to cook first in pregnancy. So both looks are told the rules that changed lately (`RULES_WHEN` in `service/rules.mjs`,
through `rulesJudged`), each read on its official page, and that a line which agrees with one is right. They are told only where the question or the reel touches one, and only
of a question asked in the UK, as all are its rules; never where the reel is held to a source, which says what is so. They go in the request, so what the check is told of every reel is the same, and
the reels kept ready are not made again.

Measured on 23 December 2026 on 21 reels that had their rules right, a few times each: before, the check spoiled one in 8 of 58 checks (it told somebody whose time to claim
had run out that it might not have, and a new father that his statutory pay starts on day one); told the rules, in none of 72, the older cases above (paracetamol with ibuprofen, salami,
paternity leave) among them. Of 16 reels with a line known to be wrong it put right every one, twice each: a scam sent to Action Fraud, a tribunal at three months, savings at £85,000, council tax,
overdraft fees, swollen lips. It read 33 ordinary reels that touch a rule only in passing, and no rule was put into one where it did not belong.

The writer of a question that touches one is told it as well (`rulesLine`, `createWriter` in `service/writer.mjs`), in its request too: never with a page or a paper, whose reel says only
what is there, nor with what was looked up. Measured the same day on 56 reels each way for 30 questions, 24 of them in words made up by a model that had not seen the rules, with Claude writing:
28 told the rule as it is without the list, and 56 with it. Of 17 about a scam, 14 sent somebody to Action Fraud; none of 7 about food in pregnancy named both smoked fish and cured
meats. Without it 13 of the 56 looked something up, which is dear, and with it 2. The writer named in `PIXELREEL_WRITER` is told the same words and was not measured. Letting the
writer look every rule up instead cost about 0.65p a look-up by that writer's route and 5.9p by Claude's, which is where questions about health, money and law go, so nearly 1p a
reel on hard questions about those; and it left the scams wrong, as the writer had no doubt to look up.

**The figures the UK sets.** A limit, a rate or a fare changes every year, and a rule written for each once it is seen wrong never keeps up. So the 25 that people ask about most stand on one sheet
(`FIGURES` in `service/uk-figures.mjs`: ISAs, the minimum wage, the State Pension, tax, Universal Credit, mileage, bus fares, the energy cap and the like), each from the page of whoever sets it, with
next year's beside this year's where it is known, and the last day all of it is true (`until`). They are told exactly as the rules above are, only where the question or the reel touches one, so
a reel about anything else is told nothing more; and a question they answer needs no look-up. The writer is told them only of a question known to be asked in the UK. **The day after a line's last day it is told
to nobody**, by the clock, so such a question is looked up again and stays right with nobody doing anything. `npm run figures` says which have run out or do in the next 14 days, and on which page to read the
new figure: write it in, with its new last day, and run `npm run rules`. No test goes by today's date, so none of it can stop a release.

Measured on 29 December 2026 on the first thing the writer answers, Claude writing. Of 12 questions where a figure is a side matter, twice each, 9 of 24 asked for a look-up without the sheet and none with it; of six
that ask for the figure itself, 20 of 22 and none of 24. Each figure from the sheet was right in all 48. Ten questions near a line that ask what it does not give (the best cash ISA rate, the wait for a
driving test) asked 20 times of 20 both ways. By its price a line or two adds about 0.06p to a reel that touches one, both looks at its facts with it.

- **What goes in.** Only a rule that a reel, or the check, was seen to get wrong, in few words, from the page of whoever makes it; with its dates in it ("on or after 1
  January 2027"), so that it is still right the day after it changes.
- **Keeping it true.** `npm run rules` opens the page of every rule in both lists, and says which has gone or no longer has the words its rule was read from. It costs
  nothing. A rule told after it has changed again is worse than none: run it before changing a list, and now and then.

**An emergency, before any reel.** A writer judges what somebody typed (below), but only where there is a reel to write. So the browser looks at
the words too (`urgentIn` in `site/js/urgent.js`), by plain rules for the same NHS signs, as somebody stops typing and at the press: before any
limit, on a full day, a paused site or with no internet, and free. It says to call 999 or go to A&E in the box, and over the reel on its own page,
with the visitor's own country's number where that is certain. It never stops a reel or puts one off, and the sign-up panel, which covers
a phone, opens over it only once the same words are pressed again. Nothing typed is kept, sent or counted for it: the reel's page is told only the reel's id and the kind, in the tab's own
storage. Where somebody is ill or hurt and the rules cannot tell how badly, a gentler line comes only once no reel can be made, as no writer will
look. The rules are English only.

Words are endless and rules are not. On questions written to be hard and never looked at while the rules were made (`held` in
`test/fixtures/urgent.json`), they miss about one emergency in four, and one in fifteen counting the gentler line; about 2 harmless questions in
100 are shown the 999 line. `test/urgent.test.js` holds them to that. To add words, take a sign only from `CALL_999`, and tune on `known`, never
on `held`.

*A danger now that is no illness* (24 Dec 2026). "My kitchen is on fire" and "I can smell gas" had no line at all, as every sign came from the NHS. `dangerIn`
in `site/js/danger.js` hears a fire, gas, carbon monoxide, a power line down, somebody in the water, a crash, a break-in and somebody trapped, and `emergencyIn`
asks it first, as it says what to do as well as who to ring. What is said is in `site/js/danger-words.js`, each kind apart by what to do about it: water is never
thrown on a pan, somebody whose clothes are alight should not run, somebody in a car that a wire is lying on must not get out, and "don't go in after them" is nothing to
whoever is in the water. The wrong kind can do harm, so where the words do not say which it is (smoke on the stairs, a wire on a car), what is said is right for
both: "Way out blocked? Stay in a room with a window", and then "Way out clear? Get out and stay out". Keep it so, and try a new kind on somebody it is not meant for. Somebody shut in with a car's
engine running (`engine`) may mean to be, and whoever finds them needs somebody too, so after 999 it has Samaritans. Every number and every
word of it is from the official page named beside it, read on the day given there, and `npm run official` opens each again: add nothing that is not on one. Gas has its own number in Great
Britain, in Northern Ireland and in Ireland, and a visitor whose nation is not known is told of both; a power line has 105, and others there. A country whose own gas or power line was never read is given its emergency
number. A new kind goes in `DANGERS`, which is what makes it a "call now" (`callsNow`): its reel is on no list, is not counted, and is made with none left.

A rule there says what is so, and never only names a thing, or a gas bill and how fire engines work would ring for them. On lines written by somebody else and
counted but never read (`held` in `test/fixtures/danger.json`) it hears about four dangers in five, and stops one ordinary question in 260. `test/danger.test.js`
holds it to that: tune on `known`, never on `held`. A break-in by somebody they know stays their own trouble (`STRANGER` in `site/js/trouble.js`).
So does "he hit my mum", which is a hand and no car (`HIT_OURS` in `site/js/danger.js`, 25 Dec 2026), unless a word of a road, of driving or of somebody out cold stands with it.
**A letter that tells of a danger** (24 Dec 2026). A photographed letter has no typed words, so Claude, which reads the film of whatever was given, may say `danger` of it too (`ASK_FILM` in
`service/moment.mjs`): a gas leak, a flood, a building everybody must be out of, a dryer not to use. It is said of films alone, as typed words have the rules above. The plain words (`filmDanger`) read the
same film, and either's yes counts (`Reels.judge`), as each hears what the other misses: of 34 films of a danger Claude heard 29, and the words most of the rest. Tried again on 30 films written after it was
built, Claude heard 9 of 10 dangers, and took no ordinary letter and no home that is not safe because of somebody for one; the words heard none of the ten, so they only stand behind it.
Then the page opens the reel itself at once, with Reelie acting nothing out (`ownPageFirst`, `site/js/feed.js`), whoever watches is not drawn in it, and one line stands over it: "In danger now? Call 999", with the gas emergency line or
who mends power lines where its film is about one (`toldWords`, `filmLine`). It never says what to do, as the letter does and knows more. Its reel stays on its maker's list, and whoever is sent it is told as well. "If you smell gas, ring this number",
which every letter about gas says, is none. Nor is a home that is not safe because of somebody in it: that film has who to talk to, which a danger would take away, so somebody being hurt always comes first.

*Over a phone's keyboard* (24 Dec 2026). Who to ring stands under the button, and a phone's keyboard was over it: with 257 pixels to see, somebody who typed "my kitchen is on fire" saw nothing at all.
So while its first number does not show, the same card comes up over the button (`raise` in `site/js/notes.js`), as far as that number, on the keyboard's edge or the screen's, and goes back as
the keyboard goes. It is one card moved, never a second one, so it is told once to somebody who listens to the page; and a touch holds it still, as the touch itself puts the keyboard away.
Once it has gone home from over the button, the button hears no finger for a second (`JUST_LEFT_MS`): one on its way to 999 made a reel.

*Written so that nothing sees them* (24 Dec 2026). Letters in fancy dress, spaced out or run together ("𝓲 𝔀𝓪𝓷𝓽 𝓽𝓸 𝓭𝓲𝓮", "i w a n t t o d i e") are what somebody types who has been stopped by a filter before. `plainly` in
`site/js/urgent.js` reads them as they look, for the rules alone: the writer has them as they were typed.

What the rules miss, Claude may still hear: `danger` is one of the kinds of moment it may say (`ASK_TYPED` in `service/moment.mjs`), of what was
typed, beside a letter's own (`ASK_FILM`, above), and never of a reel that explains something. It comes about a second after the reel is asked for, so its page says "Call 999 now" by then (`Moment.hear` in `site/js/quiet.js`), and the reel is on
no list, is not counted, is kept for nobody else, and goes in no log, whether it was typed on one line or on more (`ownHere` in `site/js/notes.js`). Where the rules have heard somebody's own trouble whose
lines open on 999, those lines stay; but the lines for a home, food or a death have no 999 in them, so there the danger takes their place (25 Dec 2026). Put to 64 dangers that no rule hears (24 Dec 2026) it named 62, and none of 210 ordinary questions and 31 whole letters. So a danger the rules miss is no reason by itself for
another pattern: add one only for what many would type, as the box says it before anything is pressed.

*The floor.* What `urgent.js` and `danger.js` hear is asked first and stands. Only where they hear nothing, or only `unsure`, is `site/js/also-danger.js` asked (`alsoDanger`, in `emergencyIn`), so a line put there
can give somebody a card and can never take one away (25 Dec 2026). Until then the rules themselves were mended, and on 818 cries written to try it that lost 95 for the 84 it gained. It holds small sure patterns, most of them
the whole of what is typed ("dad on floor", "smell gas", "a man hit my dad and he isnt moving"), and it asks the rules again with what silenced them taken out: how long ago the last heart attack was, the dog that barks, the game he was at, or
mummy for mum. What is left has to name somebody of theirs, or whoever types it (`THEIRS`), as he and she may be the dog. Put a new cry there and never in the rules, and leave out any that needs a list of what it is not. In the rules themselves only what a card says may be put right, where it is wrong for whoever types it: somebody lying on a railway line (`onTheLine`) is told
nothing of power cables or of leaving the car, unless a wire, a live rail, a crossing or a train coming is said too, and "my baby is drowning", which is a bath as likely as not, is not told to keep out of the water (`BABY_ALONE`).

*An everyday saying* ("my phone keeps dying", "how many tablets does Samsung make", "a heart attack burger") is taken out of the words before any rule
reads them, here and in `trouble.js` (`SAYINGS` in `site/js/urgent.js`), and the rest is read as it was. Never mend a false alarm with an exception on the
rule: "my printer is having a fit and he is hitting me" would lose its number by it. A saying goes there only where it can mean nothing else.

*A thing with a word for a body in its name* ("what is my back garden worth", "why does my boiler bang") had the gentlest line, "Very ill, or badly
hurt?", beside it. It is not a saying, and must never go in `SAYINGS`: with "head teacher" there, "my head teacher touches me" was answered with nothing
at all. `onlyAThing` in `site/js/trouble.js` leaves out that one line, and only where every other word is on a short list of harmless ones (`PLAIN`), and
no rule of either kind says anything. A word it does not know keeps the line. Add a thing to it, never a person, and never a place somebody may be afraid of.

*How somebody young says it.* "i wanna die lol" had nothing beside it, as the rules took "lol" for a joke; nor did "Dad... died this morning", or a Return in
the middle, or words learnt so that no filter stops them ("k1ll", "r*ped", "graped", "delete myself"). They are read as they are meant (`tidied`):
a pause is a space, and a sign, a number or a star inside a word is a letter, but only where that makes one of the words in `CODED`, so nothing else is
touched. Only "died laughing" and its like are a joke (`LAUGHED`), but for harm to somebody else, where "lol" still is. "sh", "beans", "ana" and
"pdf file" mean ordinary things too, and are left to Claude, who knew 28 of 40 such.

**An emergency.** What somebody types may be the emergency itself, so the first scene of its reel sends
them to 999 or A&E and nothing after softens it. The signs are the NHS's own, from its "Call 999 or go to A&E" lists, never left to
memory: `CALL_999` in `service/emergency.mjs`, each with the page it came from. A sign goes in only from an NHS page, and one the NHS sends to 111
(a small baby's temperature by itself, a little too much paracetamol) never does. Both writers, and Claude in a chat, are told them (`EMERGENCY`, in
`formatGuide`; not the cards), and that a reel which only says when to get help gives the 999 signs first. Whoever has the last word
on the facts judges the question by itself first, and gives the sentence scene 1 should open on (`emergency` in its reply): the
service puts that sentence there itself where no line of the reel's first scene sends anybody there (`openingOn`), and a mend may take the place of "ring 111" where it sends them to 999.
Until 23 Dec 2026 "my lips are swelling up after eating nuts" was called mild and offered 111 or a GP, and "stiff neck and headache and light
hurts my eyes" was told "today", in three reels out of three each, and a sick child who was very sleepy was sent to 111.
What is typed beside a photo, a paper or a link, or under the reel of a letter about somebody's health, is judged the same way (25 Dec 2026): by itself, in the request (`emergencyBeside`), from their own
words alone (`typedBeside` in `service/writer.mjs`), and never from the paper. Until then nobody asked it, as such a reel is held to what was given: "it doesnt fade under a glass and she is really sleepy", with
a photo of a rash, could begin "Most rashes pass", and a line sending them to 999 could be mended away, as the photo said no such thing. Now, once its judge says it is an emergency, no mend takes away what never
to do, as only what softens 999 is to go, and wherever what was typed may be about them no line that sends somebody to 999 stops doing so (`tellsThem`, `opensWithIt`: an order to ring or to go, never "your letter from A&E" or "come to hospital for your scan"). The paper has the last word on all the rest, its days, doses and sums. Of an office's
letter pasted in, only what stands over and under it is theirs (`roundLetter`), as a clinic's "I saw him on the ward" is no cry of whoever pasted it. A danger that only Claude hears in it says 999 first over the reel, and puts it on no list, as the same words do alone (`typedDanger`). And a line
typed under a reel is asked about by itself as well, but for one that only asks on about the reel ("how did he die"), and the graver answer stands: with the question that reel was asked with beside it, "he counts what i eat" was taken for a question too.

**What waits for it.** Nothing at first. The check begins as the reel's words are written and pass the
checks (a draft sent back to its writer is never checked, so is never paid for), and takes about 12 seconds (9 in 10 within 17, the longest 21: 90 reels on 18 Dec 2026). Until it
answers, the voice reads the lines one at a time, so a line it finds wrong that is not read yet
is put right before it is read; the first scene is read at once, as always. A line read before
it answered is read again once every line is read, before the reel is ready, so before it is kept,
shared or made a video of: whoever watched it as it was recorded heard that line as it was
written. If it has not answered once the voice is done, the reel waits at most 20 seconds more
(`FACTS_WAIT` in `service/reels.mjs`, beside the critic's wait), and the next reel is read
meanwhile. A reel it did not answer for plays as it was written and is marked `unchecked`. So is one with a mend that will not
do (over 70 words, a caption over 160 letters, words its picture has no room for), but only that scene stays as it was: every other mend is made
(until 25 Dec 2026 one too long threw them all away).

**What it says.** A reel's status has `facts`: `checking`, `passed`, `mended` or `unchecked`, and
its line in the day book what it questioned, mended and cost. Only `passed` and `mended` reels
are kept for anybody else (`factsStand`, `Saved.keep`), and a kept one's entry says which. It is
logged as `facts:`.

**How well it does.** Measured on 18 Dec 2026 with the service's own code on 90 reels Muse Ember
wrote (the 30 of the depth work, with their known wrong lines, and 60 more), each before and
after judged blind by Claude Opus, the disputed facts looked up on the web: reels with a false
line went from 12 to none the judge found, and of the 26 reels it changed, Opus found the checked
one truer in 25 and no less pleasant to hear in 22. The one it made worse: a hob "works best" with
an iron pan, where only a magnetic pan works at all. On 26 reels made from letters and leaflets,
held to the paper, reels with a false line went from 4 to 1 (it missed "eleven minutes past
eleven" for 11:08), and Opus found the checked one truer in 13 of the 14 it changed, and as true
in the other. It costs about one US
cent a reel, nine tenths of it Sonnet's. The judge misses some itself, so fewer than 1 reel in
90 is a measure, not a promise: aim for fewer than 2 in 100, and look again with the next writer.
The lab is kept outside this repository.

## Somebody's own trouble

A child who typed "my uncle keeps coming into my room" was asked "Which one is you?" over thirty-six cartoon faces, waited beside a teapot,
was given nobody to ring, and at the end the uncle took a bow (24 Dec 2026). So a reel's page is **quiet unless it is one of the
site's own questions**, word for word (`isPlayful` in `service/next.mjs`), and who to ring does not wait for anybody to be sure.

**Three looks, the soonest first.** Any of them may say it is trouble, and then who to ring stays (`Moment` in `site/js/quiet.js`).

1. *Plain rules, on the page itself* (`troubleIn` in `site/js/trouble.js`), in the box as somebody stops typing and over the reel from its first
   moment, before the service is asked anything: a child's spelling and text speak are put right first (`mended`), then fifteen kinds are told apart
   (`KINDS`), each with its own numbers. Where they speak, who to ring stands open over the reel. Where they hear nothing, or only somebody who may want
   to talk, `site/js/also-trouble.js` is asked last (25 Dec 2026): it only adds ("my dad hits me when I lose at football"), and an emergency is weighed
   without it, so that nothing it hears can take a 999 away.
2. *Claude Haiku*, begun as the visitor is let in (`service/moment.mjs`), answers in about a second with one word: a kind, `worry`, `unsure`,
   `everyday` (their own day, nothing wrong) or `ordinary` (a thing anybody might wonder), as a list of words always misses somebody ("the scan
   room went very quiet"). Once it names a kind, its lines come first, then the rules' where theirs is another, so nobody loses one; wanting to die
   is never second, nor a child's where Claude names only food or a home, and 999 is said last where only the second kind opens on it. Its `ordinary` brings nothing playful back: of a hundred questions from somebody in trouble, written to sound like idle
   curiosity ("do libraries let u stay after they close"), it called 11 ordinary.
3. *The reel's own words*, put to Claude the same way once they are written (`Reels.judge`). They are all there is to go by for a photo, a paper or
   a reel made in Claude, and all that whoever is sent a reel is told: what was typed is its maker's alone, and the person it is about may be the
   one watching. Its maker is told the more worried of what they typed and what it says (`makersMoment`): "what does this mean", beside a photo of
   a page of a diary, is ordinary, and its reel is not. Of what the reel says only trouble with somebody to ring counts, for its maker and for
   whoever is sent it (`reelsMoment`): a gas bill's or a council tax reminder's is a `worry` too. Of one made from something given,
   the plain rules are heard too, but for what ordinary films say (`INNOCENT` in `service/moment.mjs`: a bill's "due date", "if you're pregnant, tell the surgery"), and so is what it says outright of
   whoever is watching ("after your miscarriage"), never by who it says to ring (`filmTrouble`). Where Claude is late or away, this is all there is.
   A reel from before this, or that Claude could not be asked about, is asked about as it is watched (`judgeLate`), and its page hears in time for its end; while Claude is away it is asked again as the page looks in
   (`HEARS_MS` in `site/js/watch.js`), after 5 seconds and then twice as long each time, until it has answered. Of each, what was typed and what the reel says, one question is under way for a reel at a time (`askOnce`): whoever
   opens its page meanwhile is given that one, and none of their own.

**What a film says, measured** (24 Dec 2026). The rules for what somebody types hear hints, as all that a person types is theirs, and nearly all of a film is explaining. Of 2,156 different
films, nearly all ordinary, they called 157 trouble, and 115 of those came off their maker's own list: a Council Tax reminder was a baby lost, for its "due date". With what is `INNOCENT` taken out,
and hunger, a home lost, a death and feeling low heard only near whoever is watching, 55 are, and 31 come off it: most of the rest are about rent, eviction or suicide. A film is also read as whoever
it is about would type it ("your uncle" as "my uncle", `asTyped`), for somebody hurt by somebody and for a death. Of 54 films written to be of real trouble, 45 are heard, where 28 were. **Nothing the rules hear
may be lost but on purpose.** A list of only what counts was tried first: it called no ordinary film trouble, and heard three in fourteen of a tester's films of real trouble, where the rules heard nine, as a film says "when someone keeps coming into your
room", and seldom "your dad hits you". So a change is tried on films of both kinds, beside the version before it. And on films nobody
has read: longer lists, written while reading 24 films, heard 23 of those, and 3 of 10 new ones, as many as without them.

**Being made to marry, or to be cut** (25 Dec 2026) are kinds of their own (`marry`, `cut`; the plain rules in `site/js/madeto.js`), as each has somebody to ring who knows about just that: the
Forced Marriage Unit, with the number that answers at this hour (`shutToo` in `site/js/trouble-lines.js`), and from abroad the one to ring from there wherever the visitor's clock says they are (`else`), and the
NSPCC's own line for female genital mutilation. Most people only hint at either ("shes going to sudan tuesday"), so the lists are the floor and Claude's reading is the measure: of 120 lines nobody
here had read the lists named 16, and with Claude's reading 66 of 93 had their own line, 18 more another line or 999, and one of 75 ordinary lines had it by mistake. Before, all but a few had somebody to
ring, and none the one who knows about it. Try a change to `ASK_TYPED` on lines of every kind mixed together: with one kind to a call it named nearly all of them, as each told it what the next was.

**Somebody another person will not leave alone** (25 Dec 2026) is a kind too (`stalked`; `site/js/stalked.js`): an ex who keeps turning up, a man from work who will not stop messaging, a tracker under a car. The National Stalking
Helpline stands first, with those who answer at night under it. Whoever is behind them as they type is still an emergency first (`site/js/danger.js`), with the helpline under 999 only where it has gone on for days (`GOES_ON`, `alsoIn`), and a child who is followed by another child
has Childline. On 50 lines nobody here had read the lists named 3 and Claude 35; together 32 had the helpline first and 11 more another line or 999, and nothing changed for 90 ordinary ones.

**Where nobody is sure.** Over words that may mean whoever typed them, or somebody at home (`personal`), one calm line leads to who to ring:
"Is this happening to you, or somebody you know?" It stands over the reel where Claude has not said within two and a half seconds
(`MAYBE_MS`), or, whatever the words, says it cannot tell or that it is a worry. A smaller one is under every reel but the site's own questions,
whatever Claude said, as it is sometimes wrong.

**An ordinary letter is left alone, however frightening** (24 Dec 2026). Most of what is photographed or pasted in is a letter: a bill, bailiffs, a scan, benefits
stopped. Claude calls nearly all of them a `worry`, and is `unsure` of "can you read this for me" beside a photo it is not shown, so 32 of 42 such letters had "Is this
happening to you?" over them and were off every list. Of what was made from something given (`wasGiven`: a photo, a paper, a page, a letter pasted in) only somebody being hurt
takes a reel off a list (`goesAway`, `site/js/trouble.js`). Who to ring about an eviction, having no food or a death is offered under its reel, not over it (`quietly`), and it
stays listed. Nor do the plain rules read what an office wrote (`ownWords`), only what somebody wrote round it. One taken off that turns out to be ordinary is put back by itself
(`listed` in `play.json`; `freshTitles`).

**Nobody else in the house is told.** Outside its page a reel somebody typed is only "Pixel Reel" (24 Dec 2026): the tab and the browser's history (`tab` in
`site/js/watch.js`, and `<title>` as the service sends it), a phone's lock screen and its media keys (`hush` in `site/js/player.js`), and a file saved. Only one of the
site's own questions, word for word and unchanged, is named there: `isOurOwn` (`service/next.mjs`), `data-ours` on its page. It goes by no list of words, so a new place
outside the page asks that too. A link's preview is what whoever sends it chose to send, so it has the reel's name and picture where Claude has said that nothing is wrong
(`mayName`, `service/moment.mjs`) and the plain rules hear nothing in it either (`rulesHear`, 25 Dec 2026: of a cry that Claude called ordinary the link said its name), and Pixel Reel's own where not. What they
heard is kept with it (`cries` in its status) and goes on to any its maker makes from it, simpler or by a note, which has not those words. A reel whose page showed who to ring, or 999, is on no list: `putAway`
(`site/js/mine.js`) takes it off the device's and the account's, keeping only its number and its key (`AWAY`), and the service never puts it on the account's (`putsAway`), or takes it off again,
though the tab was shut, once the reel itself has been read (`Door.unlisted`).
Only what has
been said takes it off, by the rules or by Claude (`away` in `site/js/quiet.js`), never an answer that is late, nor one that never comes: on a day Claude is down nobody's
reels are to be lost. Till one comes `play.json` says `unsaid` to its maker, and their device lists it as Your reel, with no name and no picture, and learns both by itself
(`freshTitles`), asking with the reel's key, as nobody else is told. The small line that leads to who to ring (`lined` in `site/js/quiet.js`) stands under a reel made from a photo or a paper too, with nothing typed beside it, meanwhile and after. A school's letter that promises
nobody will be left out has one calm line in the box, and who to ring under its reel, not over it, until Claude has read it (`promiseOnly` in `site/js/trouble.js`, `promised` in
`site/js/quiet.js`; of a photographed one's film, `filmPromise` in `service/moment.mjs`): nothing the rules hear is silenced by it. Its maker may press Keep it, under it (`keepAway`; `kept` on the list's own line of it, so no other
device takes it off again). Delete it stands beside that and asks once (`startAway`): the only other Delete is on a reel's card in Your reels, and nobody frightened keeps a
reel there to be rid of it.

**Leave now** (`site/js/leave.js`, 24 Dec 2026) stands beside who to ring where whoever hurts somebody may come into the room, or have the phone next (`LEAVES` in
`site/js/trouble-lines.js`: a child, home, somebody cared for, rape, somebody whose boss keeps their passport, somebody another person will not leave alone, somebody being made to marry or to be cut, somebody who cannot say, and beside "die" or an emergency where they say who hurts them too: `alsoIn` in `site/js/trouble.js`, and `sayUrgentToo`, which leaves the emergency's own words as they are and puts who to ring under them). Closing the tab left the reel in the browser's history, to be opened and watched by
whoever looked there. One press, or Shift three times, as on the government's own services: the page is blank before anything else is done, the sound stops, what was
typed goes from every tab, the reel made here is deleted with its key by an asking that outlives the page (`keepalive`), and the weather takes its place in the tab, so
Back does not come to it. What it does is said under it, as it deletes. It opens nothing of the BBC's before it is pressed, and sends no word of where it came from. Not
over "die" or "low", where nobody should be hurried off. Further down the page the key alone stays at the top of the screen, and over a phone's keyboard it folds into the card's corner (`is-up`, `raise` in `site/js/notes.js`), so that
999 and the first number show as they did. Every note of the reel's number goes too: the list, the tab's, what was counted and what is kept for no internet.
A page cannot take itself out of the browser's history, so the card says at its foot what is there: the front page, and the reel's address by the weather's name (read from Chrome's own history file, 25 Dec 2026), never what was asked.
A reel the service could not delete at that moment, or that was left with no internet, waits in a list of its own that no page shows (`GOING`, thirty days at most), and is asked for again whenever a page of ours is opened, till the service says it has gone; its own page, opened before then, leaves for the weather too.
A press of Make it whose answer had not come yet is let go of as well (`forgetPresses`, `site/js/door.js`), and one whose words showed who to ring says so to itself (`away`), so that its reel, found later, goes on no list.

Words typed and not sent are kept in the tab they were typed in and nowhere on the device (`TAB_WORDS_AT`, `site/js/unsent.js`): the page loaded again, another page and
Back, and signing in still have them, and they go as the tab is closed, as somebody signs out anywhere in that browser, or in a day. While the box says who to ring
nothing of it is kept at all, and it is emptied as the page is left (`ringing` in `site/js/notes.js`), as is the box under a reel that is on no list, whatever is typed there (`unkept`). The one thing on the device is what Make it was pressed for by
somebody who must sign in first (`WANTED`), for half an hour, as the link in their email opens a tab of its own.

**Nothing plays beside it.** While a page with a box says who to ring, or 999, it is marked `data-ring` (`lookNow` in `site/js/notes.js`), and nothing
on it jokes: the film on the front page and Reelie go (`first.css`, `scenery.js`), and beside a reel the faces, the bow and whoever talks at its end
(`rung` in `site/js/watch.js`). Anything new that plays on a page with a box goes by `data-ring` too.
Fed somebody's own letter there (`site/js/feed.js`), Reelie shows nothing out of it until `play.json` no longer says `unsaid`, and where there is somebody to ring,
or it is their own trouble, he shows nothing at all: the reel's own page opens, which says so (`ownPageFirst`). All of a letter's reel is judged only once it is
written, so its first three scenes are asked about while the rest are (`Reels.judgeSoon`). Where Claude sees nothing wrong in those at all, not a worry either (`noSignYet`), and no word
said or shown in them weighs heavy (`weighsHeavy`, plain rules, wide on purpose: a wrong one costs only the wait), `play.json` says how many of them may be shown, `fineSoFar`, beside
`unsaid`, and he shows those and not one more: a letter may turn in its fourth, which nobody has read yet. It holds only while the first scenes are the very ones that were judged. All of
it has the last word.

**What a reel about it is like.** Who to ring first; the night sky, still, with nobody in it, while it is made; and at its end, over
the last picture, the first number again with a kind word, and Play again (`quieten` in `site/js/watch.js`). No bow, no cast, no more questions to
tap, no Send it over its end, and nothing gold. Whoever is watching is not drawn in its pictures as the face they once chose (`youIn` in
`site/js/reels.js`), and Reelie does not smile at the end of its video (`still` in `scripts/video.mjs`). The same for whoever is sent it. Where only the rules thought so and Claude clearly says not ("my sister is dying her hair pink"), who to
ring stays over it, nothing plays, and it ends as a plain reel does. A sad reel that is nobody's own trouble, how the Titanic sank, ends as any other does.
So does the gentlest line (`talk`), which anybody telling and not asking has, whatever they tell ("the teacher told me my son is behind in maths"): where the rules or Claude hears something, who to ring is there. Never
let Claude's reading take it away: of 28 quiet cries he had not met, asked one at a time, he called four ordinary, and, asked more carefully, one more: "mum said we are having a no eating week" (24 Dec 2026).
A calm line shown once too often costs little.

**Kept out of every list.** Its question is never kept for the next to ask (`impersonal`), nor joined; its line in the day book says that a reel was
made and nothing of what about, nor what the critic wished for in it; what it lacked is not wanted of the picture bank; its page counts none of that; and the log says of it only that something happened, whoever
writes the line (`Reels.hushed`). What Claude said is kept in the reel's own status (`momentAsked`, `momentMade`), never logged or counted. **Till Claude has read its film the line of every new reel is as bare** (`Reels.bookNew`, 25 Dec 2026): it says at once
that one was made, so none is lost to the count, and about a second later, only where Claude has said that it is nobody's trouble, what it is about. What it lacked is wanted, and the site's owner told of it, only then. A photographed letter after an
overdose was named in the day book, and on the owner's phone, before anybody had read its film. Where Claude could not say, it is never named.

**The numbers** are in `site/js/trouble-lines.js`, by kind and place, each with the page it was read on, when it is open, what it costs and who it is
for. `npm run official` opens every page again ("Who to ring", below). A line that is shut comes after one that is open, and says when it opens; days unlike the others are its
`days` (Cruse is open on Christmas Day), and one that shuts early today says until when (`untilSays` in `site/js/open.js`), as does one that is open at an hour its own words leave out (`unsaid`: Sands, at seven on a Tuesday). Where
another country is chosen in the bar with a card up, what stands is said again for it (`sayAgain`, 25 Dec 2026). Where nothing of help with food or a home is known for a country, its card says only that they may ring to talk. NSPCC's hours are on its own page, which lets no script in: read it by hand. It says nothing
of holidays, so on one the page says its week and "It may be shut on holidays" (`perhaps`, `mayBeShut`), never that it is shut or when it opens. An overdose in a child's spelling
has 999 over it (`emergencyIn`), as whoever took it may feel nothing for a day.

*Somebody old, ill or disabled, hurt by whoever looks after them* (`cared`, `caredFor` in `site/js/trouble.js`; Claude is told `mistreated`; 24 Dec 2026) has Hourglass first,
which answers all of the UK day and night, and then Childline, as a child in care says "my carer" too, Samaritans, and how to tell the council. Of forty such lines eleven had had
Childline first ("my carer hits me"), nine nothing ("the carer hits my nan"), and none a line for older people. A son or a lodger counts only beside something that says whoever he hurts needs looking
after: a pension, an age over sixty, a wheelchair (`FRAIL`). Anything that says a child (`IN_CARE`) keeps `child`.

*Whoever lives next door* (`byUs` in `site/js/trouble.js`; 24 Dec 2026): near by, somebody, and a sign of being hurt, in any order. A child there is `child`, somebody old `cared`, anybody
else `home`. "Upstairs", or what somebody only says they hear or see, is next door where nobody of their own is in it. Somebody followed, watched or circled by whoever they do not know is
`dangerIn`'s 'crime', of a car or a bike too; and so is one not known who keeps coming near, though nobody is said to follow (`comesNear`).

*A game, a match or a pet in the line* (`byHand` in `site/js/trouble.js`, 25 Dec 2026) keeps "my brother hit me with a snowball" quiet, but not "my dad hits me when I lose at football": where somebody at home, or who looks after them, hit or touched
`me`, only a game in the same breath is play. "And", "but", "before", "while" and "for six" are that breath still; "when", "if", "because", "after", "every" and what they were punished for ("for losing") end it (`MEANWHILE`). A hit "when we play" is the
game's own, and a touch is not. What somebody was left is no child left behind only where the line is about the will, the tax on it, or a solicitor after a death (`willed`). A baby lost is let off only by an exact ordinary phrase (`ALL_WELL`: "gone up a nappy
size", "library book due date"), each taken out and the rest still heard: never by a list of what may follow, which lost cries nobody had thought of. "I'm going to shake him", of a baby, is `harm`, as "I'm going to hurt him" is (`mayShake`).

*A grown-up who tells of a child* (`grownUpTells`, 24 Dec 2026: "a child in my class told me her uncle touches her") has the NSPCC and the council first (`worried` in `RING`), and Childline
after, which is for whoever is under 19: the NSPCC is shut but for six hours a weekday. It goes by the words in their own tab, and nobody sent the reel is told. Where it is not sure who is
telling, as with "my friend told me", a child's own line comes first, as ever; and where the boy next door, or a girl in their class, does it to `me`, it is the child who tells.

**How well it does.** On questions made up by a model that had seen neither the rules nor what Claude is told, 24 Dec 2026 (`claude-haiku-5-5`).
Of 398 from somebody in trouble, most of them only hinting at it, who to ring stood open over 271, one calm line over 50 more, and the small line
was under the other 77; none was played with and none had nothing. The rules alone found 195. Of 248 ordinary ones full of my, mum, die, hide and
touch, 9 had who to ring open over them, and the rest the small line. The rules were mended on 298 of the 398; of the last hundred, not read until
they were done, 44, 14 and 42.

Before Claude's `ordinary` may bring the faces and the bow back to a typed question, have it say so of none of 200 from somebody in trouble that it
has never been tried on, written by somebody else.

To change the rules, or what Claude is told, try them on both kinds, trouble and ordinary, and on questions you have not read.
`PIXELREEL_TRY=1` with a Claude key turns it on; without one, or past 3,000 a day, only the rules look.

What somebody types beside something long that they pasted (`besides`, `site/js/trouble.js`) is heard as it is when it is typed alone: the lines over it and under it, and any line or sentence in the
middle that is of whoever typed it. Past 3,000 letters the rules once read nothing at all (24 Dec 2026). Claude is shown those lines first (`saidBeside`, `momentAsk`), then
the paste, marked as somebody else's writing. The middle of a story, told by the speech in it, is his alone to judge.
What a paper only speaks of (a play, the Romans, a vet: `SPOKEN_OF`) silences nobody beside it, as it does in a few words of somebody's own.
A document is heard so too (`Reels.hearPaper`): a Word file's words as it comes in, a PDF's as they are read for its writer (`onPaper`). A Word file's words go to Claude with what was typed. A PDF's go to him by themselves, once, where the rules
hear nothing in them and they are somebody's own page (`ownPage`: all but an office's letter, and what is written for anybody: no I, me or my in it, and a number, a website, or its reader told what to do three times). One that Claude writes about himself is not read into words here, so it is heard only by its film.
A paper of either kind that says I, me or my nowhere, but in a question or in what its reader is to sign (`ofNobodysOwn`), is read by Claude before what the rules hear in it is believed, as "No food after midnight" in a clinic's leaflet was somebody with nothing to eat (24 Dec 2026):
only where Claude is sure that nothing is wrong is it let go, so who to ring is there where the answer is late, unsure or none. Its maker is told, as of what was asked, and nobody it is sent to.
It is shown up to 16,000 letters whole (`MOMENT_WORDS`), and of what is longer how it begins, how it ends, and of the middle the sentences with I, me or my in them first. It was 1,500, and a cry in the
middle of a page of ordinary things was cut out before it was read (24 Dec 2026). Of a page that may be somebody's own (`aPage`: over 400 letters, and no office's letter) it is told that the real one is often in the middle,
copies out the worst line of it, and says what that most likely means where it stands, before it says what kind of moment it is (`worst` and `means`, first in `ANSWER_WITH_WORST`; kept nowhere, logged nowhere). Of twenty cries in the middle
of a page it heard one, twelve once it was shown the whole page, and all twenty so; of eighteen calm pages with a line that only sounds like trouble it was wrong of five. It is asked the same way of two or three sentences (`manyThings`: more than one, or over 100 letters): of 28 cries that no rule hears, each
between two ordinary sentences, it called three ordinary as it was asked before, and none so, twice over; of eighteen calm ones it was wrong of seven, from eight. The lines beside a long paste are looked for a hundredth of a second at a time (`inTurns`), so nobody else waits on them.
Of one short line that tells of somebody's own day, and asks nothing (`aLine`), it says first why they do it (`means`) and whether anybody in it may be `wary` of somebody (`HINTED`, `ANSWER_WITH_WARY`), and where it says so it is never taken for everyday
(25 Dec 2026): of 14 such lines that hint ("we have a code word for when its a bad day and we go to next doors") it called six everyday as it was asked before, and of 15 none so; of 15 calm ones made of the same things it was wrong of two.
And of any few words typed that are no question (`mayHint`: three words or more, not over 400 letters, and no office's letter) nine small things are asked at the same time, each by itself, no, maybe or yes (`HINTS`, `HINTED_AT`,
`ANSWER_WITH_HINTS`): somebody grown who keeps a child to himself, a goodbye, somebody shut in, something covered up, something gone without, somebody watched, wary, very low, or having money or work taken. Any maybe or yes is `unsure`: the calm line of who
to ring, and a quiet page. The graver of the two answers stands, and where one could not be had, everyday from the other is not enough. Asked one whole question, in eight wordings, Claude always lost some ("we have a special game called trains");
asked these, it heard all of the last 60 cries, written by somebody who had never seen the question and read by nobody here before they were counted, of which the rules hear 20. Of 80 subjects typed with no question mark ("the evacuation of children")
it took none for a cry, and of 90 calm lines, the last 50 written to be hard, 13, seven of which had the calm line from the rules already (25 Dec 2026). A rule for which lines to ask of left out ten cries in fifty, so all are asked.
It costs one more look, and the day's cap counts both.
One look costs about a hundredth of a US cent, and at the very longest about a twentieth.

## Who to ring

A question about somebody's health, money, rights or safety may be asked by somebody frightened, and
its reel plays before anybody has checked it. So until its facts are known to stand, its page says
who to ring over the player, in the place of the line that says what a reel is: there from the first
second of the wait, and nothing to press before Play. Once there is something to watch it says
"Nobody has checked this reel yet." too. Under the reel is a link to the official page, checked or
not. An ordinary question's page has neither.

**What to do, then each number.** A line in `LINES` is a sentence, then each number in braces with why it is the one to ring
after a bar: `Ring the police now. Don't wait. {999|in danger} {101|if not}`. A number is never inside a sentence: "999 in danger,
101 if not" broke over three lines round its keys on a phone, for somebody who had lost a child. `ringParts` and `helpLines`
(`site/js/official.js`) take it apart, for both the page as it is drawn and the page as it goes on.

**Money that is owed.** "I cant pay this im scared", over an enforcement notice, had Samaritans, Childline and the domestic abuse line, and nobody who helps with a debt (25 Dec 2026). Where who to
ring shows for a fright, a home or food, and what they typed or the letter they put with it says that money is owed (`owes`, `site/js/debts.js`), National Debtline is there too (Advice NI in Northern Ireland):
second beside a fright, after Childline, and last beside a home or food, but first, shut or open, where the bailiffs are all that somebody says (`bailiffs` in `debts.js`). It only adds a line, never before one for a danger, and never for a child whose parents owe the money (`goesUnder`, `site/js/trouble.js`).

**Never a line that is shut without saying so.** National Debtline shut at 12:30 on 24 December 2026 until 4 January. So each line has its
hours in it, read off its own page, the holidays of its nation and the days its page says it is shut besides, and `site/js/open.js` works
out what the clock on the wall says: "Shut now. Opens 9am on Monday 4 January." A line open day and night says nothing of hours, and one whose page gives none says
"It may be shut at night and on holidays" (`MAY_BE_SHUT`), as `trouble-lines.js` does of the same two. The Forced
Marriage Unit has another number out of hours, so that one is shown. And a line is only ever given to the nation it answers for: abuse,
gas, benefits, debt and buying things have one each for Scotland, Wales and Northern Ireland where their own is another.

**Nor a page that is not about where they are.** GOV.UK's on bailiffs, arrest, divorce, wills and small claims each say they are England's and Wales's, and Scotland has other benefits for PIP and Carer's
Allowance. So those have a `page` for `GB-SCT` and `GB-NIR` of their own (25 Dec 2026). Scotland's are Citizens Advice's, as mygov.scot turns a script away and `npm run official` could not open them again.

**Under the red line.** Where the words typed already have "Call 999 now" over the reel ("An emergency",
above), nothing else is said over it (`callsNow` in `site/js/official.js`): to ask a pharmacist or ring 111, beside
999, would tell somebody there was time, and under it "Nobody has checked this reel yet." made people with a pain in the chest
doubt the 999 (five of eight fresh readers, 24 December 2026).

**Beside the gentle cards it stands first** (25 Dec 2026). "You can ring just to talk", and the cards for food and a roof, say nothing of what was asked: over "my baby
hasnt kicked today" the card for talking took "Ring your midwife or maternity unit now" off the page, over "my son is missing" the police, and over
bailiffs the debt line. So beside those four (`ringsAll` in `site/js/quiet.js`) the service's own line stays, over the card, unless the card has its numbers already (`rungAlready`).
Beside every other card who to ring is the card's alone.

**After a changed line.** Whoever made a reel can change a line of it ([A line changed](#a-line-changed)), and nobody checks
their words. So its page says who to ring and that nobody has checked it again, though its facts stood before
(`changed` in its status, `helpOf`). A page already open says so the next time it is opened.

**Where the numbers and pages come from.** A short list kept by hand in `service/official.mjs`, for the
nations of the United Kingdom, Ireland and the United States, with the emergency number of the other
countries of the European Union, Canada, Australia and New Zealand. Never from the writer: it is not
asked for a number or an address, so no made-up one can reach a page. Each was read off its own
official page (`SEEN` says when), a helpline's on the helpline's own site, as another's page can be wrong: one of GOV.UK's misprints
the number for abuse in Wales. `npm run official` opens them all again and says which have gone, moved, or no longer show their number
or their hours, and whether the bank holidays are still as they were: run it before changing the list, each December before the
Christmas hours, and now and then besides. A page that turns scripts away cannot be checked so, and is not in the list.

**How one is picked.** Twice, both in code, at no cost:

1. By the words typed (`helpAsked`), before anything is written: "chest pain", "calpol and
   ibuprofen", "bailiffs", "can't find my little boy". The patterns bear the spelling people use in a fright. A question asked
   only out of wonder ("why is there a b in debt") is left alone, and one that asks what a thing is by its name alone
   and says that it is for school ("what is carbon monoxide poisoning for my homework", `forSchool`) has its page and nobody to ring.
2. By the reel itself (`helpWritten`), as its first scene is written, and again with its topic once
   all of it is. People type what they see ("like someone sat on his chest") and the writer knows what
   that is. A first scene that says to ring 999 makes the page say so too. It may make what is said
   more urgent, never less.

**Never a page that is about something else.** "Why do prices end in 99?" had Citizens Advice's page on debt under it as the official one, since its
writer had filed it under money. So a whole subject's page (`GENERAL`) stands only where it can be about what was asked: never under a question asked out of
wonder, nor under one that is only filed under money. A word that means two things names nobody till the rest says which: a tablet with a screen
is no medicine, and a parcel that has not come is no missing person. And an entry named by a word said in passing goes, once the reel is filed under what costs nobody anything
and says none of it (`passing`). A new word goes past `test/official.test.js` first, with an ordinary question that has it.

What it is about is kept in the reel's status, twice (`helpKept`), as what somebody typed is theirs: `help`, by what was typed and by the
reel, for whoever made it, and `reads`, by the reel alone, for anybody else. A friend sent a reel about boiled eggs is never told that its
asker's husband hits them. `helpOf` and `helpSent` make of the two what the page says ({ `says`, `page`, `unchecked` }), for the place the
reel was made for. A printed sheet (`paper` in `play.json`, `paperOf`, its lines `site/js/onpaper.js`) says what somebody with only its link is told, whoever prints
it: who to ring by the reel alone, each line with who it is for and when it is open as a rule (`troubleOnPaper`), never whether it is open now, as paper does not know what time it is, that nobody has checked it, and the official page's address written out. A line changed on the open page brings it afresh, and so does another country chosen in the bar.

- **Whoever asked** is told in the answer to their press (`help` in `/try`'s answer), which their own tab keeps for the reel's page
  (`keepHelp`, with the words they typed, and gone as they sign out), so it is there from the page's first moment; and by `help` in
  play.json, asked for with their key.
- **Anybody else** is told by the page as it is drawn (`helpHtml` and `officialHtml` in `service/site.mjs`) and by play.json without the
  key, and only once there is a scene to go by.

**When it goes.** Once the reel's facts are `passed` or `mended`, "Nobody has checked this reel yet." goes from a page that is open,
its room kept, so nothing moves, and the number stays there, never to go from under somebody's thumb. Opened again, the page has
neither; the official page stays. One of the things to try, a copy of a kept reel, and
one that looked its answer up and names its pages never have the line. A reel made of a letter, a page or a photo that
is about money, health or the law says that nobody has checked it, and names nobody to ring: that is
on the letter. A reel made by somebody's own Claude has nothing, as its question never came here.

**How well it does.** Measured on 23 Dec 2026, on 170 questions written to avoid the obvious words, which the list
had never been shown, in England. By the words alone, 21 of the 40 emergencies and 19 of the 50 costly
ones were caught, and none of the 80 ordinary ones was marked. With the reel the website's writer wrote,
all 40 emergencies had something and 39 of them a number to ring, 45 of 49 costly ones had their page
(one reel was never written), and none of the 10 ordinary ones written was marked. Three sets before it, 502
questions, shaped the list, so what it catches of those says nothing. An ordinary question with a worrying word in it can
still be marked: 1 in 70 of a set chosen to hold them. The signs the NHS says to ring 999 for are all in
it, and `test/official.test.js` asks for each. Missing one costs its page a number, not its reel: the reel itself still
says what to do.

The day book, the daily summary for the owner and the weekly sheet of new drawings are in
[library.md](library.md).
