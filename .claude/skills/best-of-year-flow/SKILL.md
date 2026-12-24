---
name: best-of-year-flow
description: The "best of the year" bar for pixelreel.pro's whole visitor flow (landing, understanding it, making a first reel, waiting, watching, sharing, coming back), and how to test against it with four fresh-visitor personas in a real headless browser, score every step, and fix the weakest step first, one small PR at a time. Use when asked to make Pixel Reel's flow seamless, list-worthy or "best of the year", to judge first use of the website, or to pick the next thing to fix on it.
---

# Best of the year: the flow bar

Pixel Reel's website should be good enough to be picked for a list of the year's best websites
or new tools: the kind a newspaper's technology editor, Time's Best Inventions, the Webby
Awards or Awwwards would choose. This skill says what that bar is, how to walk the site
against it as real kinds of visitor, how to score what they meet, and how to work through
the scores.

The scores as last walked are in [scorecard.md](scorecard.md), and what has been done since in
`docs/site/changes/` (`npm run changes`). Read both first.

## What such lists reward

What each one says it judges by (read on 6 December 2026 at the addresses given):

| Who | What they judge | Where it says so |
| --- | --- | --- |
| Time, Best Inventions | Originality, efficacy, ambition and impact, among other factors | time.com, "How We Chose the Best Inventions" (each year's) |
| The Webby Awards, Websites and Mobile Sites | Content, structure and navigation, visual design, functionality, interactivity, innovation, overall experience | webbyawards.com/judging-criteria |
| Awwwards | Design 40%, usability 30%, creativity 20%, content 10% | awwwards.com/about-evaluation |
| A newspaper's picks of the year | No published rubric: an editor's choice | - |

A newspaper's pick has no rubric, so test for what one needs: after five minutes with the
site, could a writer say in two sentences what it is, what was lovely about it, and that it
just worked? Anything that would make them hedge ("once you work out where to type...") is a
fault.

## The seven things every step is scored on

Drawn from the lists above, for a free tool a stranger meets once:

1. **Clear in 5 seconds.** Someone who has never heard of it can say what it is and what to
   do next, from the screen in front of them, without scrolling or reading a paragraph.
2. **No friction to first use.** Something worth having before any effort: no sign-up, no
   setup, no reading needed to start, no guessing what to type. An example to press beats
   an instruction to read.
3. **Delight.** One moment worth telling someone about. Warmth, wit, a picture that lands.
   Never at the cost of clarity or speed.
4. **Speed.** It feels instant. Where it cannot be (Claude writing, Peter recording), the
   wait is honest about how long, shows progress, and is pleasant to sit through.
5. **Polish on phone and desktop.** Pixel perfect at 390 x 844, 320 x 700, 1280 x 800 and
   1366 x 650: nothing cut off, overlapping, jumping, misaligned or off the first screen that
   should be on it.
6. **Open to everyone.** Keyboard, screen reader, Easier reading at its biggest and in
   OpenDyslexic, high contrast, Still, sound off. The site's own rules in
   `docs/site/README.md` ("Who it is built for") are part of this bar.
7. **No dead ends, no jargon.** Every screen has one obvious next step, and every word is
   one a ten-year-old knows. A word only regulars know ("connector", "MCP", "notes" for a
   first question, "Claude" to someone who has never used it) needs the screen to make sense
   without it.

### Scoring

Score each of the seven from 1 to 5, for each step, as each persona:

- **5**: nothing to fix. A picky judge would point at it as an example to follow.
- **4**: works and is pleasant; one small thing a picky judge would notice.
- **3**: works, but the visitor hesitates, guesses, or has to read or watch to get through.
- **2**: the visitor is lost, stuck or annoyed; some would give up here.
- **1**: broken for this visitor.

A step scores its lowest mark: a beautiful screen with a dead end is a dead end. Top marks
means 5 in every cell, for every persona.

## The visitors

Walk as each of them, in a fresh browser (no Easier reading, no reels, nothing kept), and
think as they would. Do not know what you know about the site.

1. **Sam, a curious first-timer on a phone.** 390 x 844, an iPhone's user agent, touch.
   Tapped a link a friend put in a group chat. Half paying attention, thumbs only, sound
   probably off at first. Gives the site about ten seconds before going back to the chat.
   Tries: whatever the first screen offers; making one reel about something in their life.
2. **Priya, a journalist judging for a list.** 1280 x 800 laptop. Ten minutes, thirty sites
   to get through, and looking for a reason to cut it. Reads no more than a line at a time,
   tries the obvious thing first, then tries to break it (a long link, a PDF, a YouTube link,
   pressing things twice, going back). Wants the screenshot that sells it.
3. **Maureen, a visitor in her seventies who is not technical.** 1366 x 650 laptop, Easier
   reading at the biggest letters. Has never heard of Claude. Wary of any button that might
   buy, sign up or send something. Reads every word, slowly, and gets lost if the screen
   changes shape under her.
4. **Dev, a returning maker.** Made a reel on this phone yesterday (make one first, in the
   same browser). Comes back to find it, show a friend, and make another. Expects the site to
   remember them without an account.
5. **Jo, sent a reel with no words.** 412 x 915, an Android phone's user agent, touch. A
   relative put a reel's link in a family chat and said nothing else (make one first, then
   clear everything the browser keeps). Watches it on the bus, sound off at first, then wants
   one of their own about a letter (their phone contract), types it, sends it on, and comes
   back later. Jo's walk starts on the reel's page, so it has eight steps of its own: Land,
   Understand, Watch what they were sent, Start their own, Wait, Watch their own, Share, Come
   back.
6. **Lee, found it by searching.** 1536 x 730 laptop (a 1920 x 1080 screen at 125%, less the
   browser's bars). Their energy bill went up and its letter made no sense; they searched for a
   way to have it explained, and this site came up, with no one's link and no one to say what
   it is. Unsure: is it real, is it free, is there a catch, who is behind it, and what happens
   to what they give it. Looks around first (the home page, Questions, the privacy page), then
   types their own question in their own words. Leaves as soon as anything feels like a trick.
   Their marker is also asked where Lee would find each answer, or that they would not.

## The flow

The seven steps, in order. Every persona walks every step that applies to them.

| Step | Where | Top marks looks like |
| --- | --- | --- |
| 1. Land | `/`, the first screen | What it is, that it is free, and the one thing to press, all seen without scrolling. |
| 2. Understand | The home page under the box (the reel to watch first, the examples), and How it works (`/how`) | Nothing contradicts what this site does: if reels are made right here, nobody is told they need something else first. |
| 3. Start a first reel | `/` (the box) | It is obvious what to put in and there is something to press straight away; nothing needs watching or reading first. |
| 4. Wait | A made reel's page while it is written and recorded | It says how long, shows it moving, and plays as soon as it can. Nothing to do but wait, and nothing on screen asks for more. |
| 5. Watch | The player on the reel's page | Plays on the first press, captions readable, controls obvious, a clear end with what next. |
| 6. Share | Send it (a phone's share sheet with the video; on a computer the link copied and its panel: WhatsApp, Email, Download video, the QR code, Print the pictures), Save, the link's preview | One press to pass it on; the link looks good where it lands; whoever opens it knows what to do. |
| 7. Come back | `/`, `/yours` on a later visit | Their reels are easy to find from where they land, and making another is one press away. |

## Walking it

### A site to walk, at no cost

```sh
node scripts/flow-stand.mjs 8790    # the website, with Make it right here on
```

It is the real website and service, with a stand-in for Claude and for Peter: a reel asked
for is "written" as one of the example reels (picked by its words, or in turn) and "recorded"
with that reel's own clips, at about live's pace (`PIXELREEL_FLOW_PACE=0.2` for quicker). So a
made reel is real and has Peter's voice, though it may not be about what was asked. It pays
for nothing and loads no voice model. Start it in the background, keep its PID, and stop it by
that PID when done.

To judge what Claude writes, or the real wait, use the live site sparingly (each reel there
costs a few cents and counts against its limits) or the bench (`npm run bench`).

### A browser

One headless browser at a time, closed when finished (this machine is shared and has
crashed under load). Start one headless Chromium with a small viewport, then drive it with
`chrome-devtools-axi`:

```sh
chrome-devtools-axi emulate --viewport "390x844x1,mobile,touch" --user-agent "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
chrome-devtools-axi emulate --viewport "1280x800x1"
chrome-devtools-axi eval "localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: '3' }))"   # Maureen
```

- Press things the way the visitor would: `snapshot`, then `click` the uid by its name, in
  one command (refs go stale after any other command). A script's `.click()` is not a press.
- Take a picture of every step, and of each wait at 1, 5, 15 and 30 seconds.
- Measure, do not guess: seconds from landing to Peter's voice in your own reel; presses
  from landing to a playing reel of your own; whether the next thing to press is on the first
  screen (`getBoundingClientRect().bottom <= innerHeight`) at every size above.
- A full-page screenshot fails on the long home page: scroll (`scrollTo({ top, behavior:
  'instant' })`) and take one screen at a time.
- The headless browser has no mouse, no microphone and no clipboard, and refuses speech:
  `docs/site/README.md` ("Changing it") and the project's memory say how to stand in for each.
- It has no pointer at all (`pointer: none`), so in a short, wide window (no more than 500
  high, as a laptop zoomed to 150% is) the site takes it for a phone on its side and fills the
  screen on Play (`onItsSide`, `site/js/player.js`). Walking a computer there, stand in for its
  trackpad: before the page loads, make `matchMedia` answer `(pointer: fine)` and `(hover:
  hover)` true (round 129 lost its Watch and Share pictures to it).
- To walk with a screen reader (round 139), there is none to run, so take what one would say
  from Chrome's own accessibility tree over the browser's debugging connection: each page read
  from the top (`Accessibility.getFullAXTree`, in order, skipping ignored nodes), where each
  Tab lands (`Accessibility.getPartialAXTree` on `document.activeElement`), and what the page
  announces (a `MutationObserver` added before the page loads, noting each live region's words
  when they change). Give the marker the transcripts, with the pictures only to spot what is
  shown but never said. Two traps: the tree shows a slider's `aria-valuetext` as empty, though
  screen readers say it, so read the attribute; and a live region that arrives with its words
  as the page loads is read with the page, not announced, so note only changes after it is in.

### Fresh eyes

You will stop seeing what you have looked at all day. For each round, hand a fresh agent the
pictures of one persona's walk, saying which page and size each is, with the persona's
description and the seven things above, and ask it to score each step and say what would make
it hesitate. Give it the pictures, not your opinion of them. Measure anything it claims about
layout before believing it.

## The loop

1. Walk every persona through every step. Fill in [scorecard.md](scorecard.md): a mark for
   each of the seven per step, the step's mark (its lowest), and one line on why for any mark
   under 5.
2. Pick the weakest step: the lowest mark. On a tie, the one more personas meet; then the
   earlier in the flow, as every visitor passes it.
3. Fix its weakest cell in one small PR: one change a visitor would notice, with before and
   after pictures in the PR and a file of its own in `docs/site/changes/` (`npm run changes -- new
   "<what changed>"`, with its picture in `docs/site/log/`), as every site change has.
4. Walk that step again as every persona (a fix for one can hurt another), and the steps
   either side of it. Say how it went, and the mark before and after, under Walked in that file.
5. Back to 2, until every step scores 5 for everyone.

Run `scripts/site-fit.js` and `scripts/site-press.js` in the browser after changing the
site's scripts or styles, `npm run lint`, and the tests for what changed.

## What stays as it is

- **The site's own rules come first.** Built for people who find reading hard: plain words,
  big letters, cream paper, one big gold button that says what it does, nothing that starts
  sound or a reel unasked, nothing that jumps once drawn. `docs/site/README.md`.
- **Boxes:** one line to type in, a small paperclip and microphone, exactly
  one worded button for the main action, no sentences of instruction, the same box on every
  page that has it, and nothing a visitor picks starts the main action until that button is
  pressed.
- **Words and reels go together.** A part of the site that a reel explains says what its reel
  says: change one and change and re-record the other (`npm run voices <reel>`).
- **Not ours to change in a flow fix:** paid services and what they cost, the domain, the
  name, pricing, whether and where the site is published or listed, and the live service
  (say what a redeploy would ship; do not redeploy).
