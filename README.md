<p align="center">
  <a href="https://ollysalanson.github.io/pixelreel/">
    <img src="docs/readme/hero.svg" width="800" alt="The pixelreel showreel. The PIXELREEL logo slams down in a burst of confetti, then a parallax sunset, a star wipe, a muted mascot saying RUDE, a robot working for electricity and a fireworks finale. A Watch button sits in the corner.">
  </a>
</p>

<p align="center">
  <b>Explainer videos for people who don't read the docs.</b><br>
  Write a list of scenes. pixelreel turns it into a narrated pixel-art cartoon that plays in any
  browser. No video editor, no timeline, no render bar stuck at 99%.
</p>

<p align="center">
  <a href="https://ollysalanson.github.io/pixelreel/"><img alt="Watch the showreel" src="https://img.shields.io/badge/%E2%96%B6%20WATCH-the%20showreel-ffcc4d?style=for-the-badge&labelColor=0b1220"></a>
  <img alt="Runtime: 2 min 55" src="https://img.shields.io/badge/runtime-2%20min%2055-55d6be?style=for-the-badge&labelColor=0b1220">
  <img alt="Build step: none" src="https://img.shields.io/badge/build%20step-none-ebeac5?style=for-the-badge&labelColor=0b1220">
</p>

<p align="center">
  <a href="#twenty-seconds-to-your-first-reel">Quick start</a> ·
  <a href="#whats-in-the-box">Features</a> ·
  <a href="#where-it-earns-its-keep">Use cases</a> ·
  <a href="#plug-it-into-things">Integrations</a> ·
  <a href="#use-it-in-claude">Use it in Claude</a> ·
  <a href="#write-a-scene">Write a scene</a> ·
  <a href="#voices">Voices</a> ·
  <a href="#faq">FAQ</a>
</p>

---

The banner up there is a few seconds of the [showreel](https://ollysalanson.github.io/pixelreel/):
pixelreel explaining itself, made with pixelreel, voiced by an open speech model on a perfectly
ordinary computer. Click it. It's three minutes, there are jokes, and it beats reading the rest
of this page. (We'll still be here.)

## Twenty seconds to your first reel

You need [Node.js](https://nodejs.org/) 20 or newer. Nothing to install, nothing to build.

```sh
git clone https://github.com/OllySalanson/pixelreel.git && cd pixelreel
npm start                    # http://localhost:8000 plays the showreel
npm run new my-reel          # then open http://localhost:8000/?reel=my-reel
```

Edit `reels/my-reel/reel.js`, reload, and watch. Until you record the voices, your browser reads
each scene aloud in its own voice, which sounds like a satnav having a moment. When you're happy,
`npm run voices my-reel` records the real narration ([setup](#voices)).

Got Claude Code? Then it's [one line, and Claude writes the reel](#use-it-in-claude).

## What's in the box

<table>
  <tr>
    <td width="50%"><img src="docs/readme/pictures.svg" alt="A telly flicking through ready-made pictures: a ticked list, a terminal, a chat and a title."></td>
    <td><b>Scenes as data.</b> A reel is one small file: a list of scenes, each with a title, a
    caption, the words to say and a picture. Draw the picture in code, or skip the drawing and
    pick a ready-made one: a title, a list, everyday icons, a flow of steps, a do-this-not-that, a
    terminal, highlighted code, a chat, or pixel art of your own from rows of letters. Fill in the
    words and it animates itself.</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/readme/kit.svg" alt="A film reel mascot walking through a parallax sunset as the layers separate, then a huge burst of confetti."></td>
    <td><b>A pixel kit with ideas above its station.</b> Sprites, parallax hills, tweens with
    bounce, typewriter text, speech bubbles, dithering, screen shake, a camera that zooms, and
    confetti. Everything runs off the scene's clock, so every gag lands on the word that sets it
    up, and holds still when you pause.</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/readme/transitions.svg" alt="Five little screens looping a fade, a wipe, a dissolve, a slide and an iris between day and night."></td>
    <td><b>Transitions.</b> Fade, dissolve, wipe, slide, blinds, a cartoon iris, a flash and,
    yes, a star wipe. Set one for the whole reel or per scene. Anyone who asks their system for
    less motion gets plain cuts.</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/readme/controls.svg" alt="A tiny player being paused, skipped, scrubbed and muted by a mouse pointer. The mascot gets tape over its mouth and says RUDE."></td>
    <td><b>Captions and controls.</b> Captions type along as the narrator talks. Pause holds the
    frame, Play carries on from the same moment, the progress bar scrubs to any second, and the
    keyboard works too. Screen readers get every caption in full.</td>
  </tr>
</table>

- **A voice worth listening to.** [Pocket TTS](https://github.com/kyutai-labs/pocket-tts) records
  the narration offline, on your own CPU, in a warm British storyteller's voice. No cloud, no API
  key, no subscription. Change one line and only that line records again.
- **Plain files.** No server code, no accounts, no build step. Host it anywhere that serves a web page.
- **Banners for READMEs.** The banner maker turns a few seconds of any reel into an animated SVG
  that plays on GitHub. The one at the top of this page came out of it.

## Where it earns its keep

| Made for | Why it lands |
| --- | --- |
| **Onboarding** | New starters watch a two-minute tour instead of being handed the forty-page wiki and a lanyard. |
| **Release notes** | People actually watch them. Shocking, we know. |
| **Explaining a codebase or a pull request** | Walk a reviewer through the change before they open the diff and start having opinions. |
| **School lessons** | Volcanoes, fractions, the water cycle: short, narrated, captioned, and they keep the back row awake. |
| **Pitch decks** | A deck that presents itself, so you can concentrate on looking confident. |
| **Game trailers** | Pixel art is already your whole aesthetic. COMING SOON, in glorious 320 x 180. |
| **Status updates for a busy boss** | They won't read a document. They will absolutely watch a cartoon. Twice. |
| **Changelogs nobody reads** | Until now. |

## Plug it into things

- **GitHub Pages.** A workflow is included: turn on Pages and every push publishes every reel at
  `https://<you>.github.io/<repo>/?reel=<name>`.
- **Your website.** Add `&embed` to a reel's address and drop it in an iframe.
- **Your README.** The banner maker makes an animated, clickable banner from any reel, like the one
  you probably clicked to get here.
- **A script.** `npm run new my-reel -- --from notes.md` lays out a whole reel from a Markdown
  script, or from release notes as they come.
- **CI.** [An example workflow](docs/examples/release-reel.yml) turns every release's notes into a
  narrated reel and publishes it. Nobody lifts a finger. Fingers are overrated.
- **An AI agent.** Scenes are plain data, so an agent can write a reel, and `npm run check` tells it
  exactly what to fix. It won't even ask for a pay rise. For a reel that carries no code at all,
  it writes a [`reel.json`](docs/scenes.md#a-reel-as-data-reeljson) instead, and there's a JSON
  Schema to hand it.
- **One file.** `npm run page my-reel` packs a reel that is all data (no `draw` code), its pictures and
  its recordings into a single HTML file. Email it, drop it in a chat, open it from a download. No hosting, no internet.
- **A video.** `npm run video my-reel` draws the reel frame by frame into an MP4, captions and
  voice included, for WhatsApp, slide decks and video sites. No screen recording, no browser.
- **Claude.** Upload [the pixel-reel skill](#use-it-in-claude) and Claude makes reels for you in
  the chat.
- **Other voices.** Pick another Pocket TTS voice, switch to Kokoro, plug in another speech engine
  with `--command`, or record your own.

How-tos for all of it: [docs/sharing.md](docs/sharing.md).

## Use it in Claude

No code: Claude writes the reel for you and hands it to you.

### In Claude Code

One line, in your terminal (not inside Claude Code):

```sh
claude mcp add --transport http --scope user pixelreel https://pixelreel.pro/mcp
```

Then ask for one: *"Make me a pixel reel of what I changed today, for my boss."* You get a link to
a reel read by the warm recorded narrator. Its words go to pixelreel.pro, which keeps the reel
until you delete it, and anyone you send the link to can watch it.

Rather keep it on your own computer? Add the skill as a plugin instead. Claude makes one HTML
file, which your computer's own voice reads, and nothing is sent to pixelreel.pro:

```sh
claude plugin marketplace add OllySalanson/pixelreel --sparse .claude-plugin plugins
claude plugin install pixel-reel@pixelreel
```

(`--sparse` fetches only the plugin, not all of this project.) To get the newest version later,
run `claude plugin update pixel-reel@pixelreel`, or turn on auto-update for the `pixelreel`
marketplace under `/plugin` > Marketplaces. Inside a checkout of this project, Claude can also
record the narrator for you with `npm run voices`.

### In the Claude app, as a skill

1. Download [`skill/pixel-reel.zip`](skill/pixel-reel.zip).
2. In Claude, turn on code execution (Settings > Capabilities), then go to Customize > Skills,
   press **+**, choose **Upload a skill** and pick the ZIP. Skills work on every Claude plan.
3. Ask for one: *"Make me a pixel reel explaining how my new boiler's timer works."*

Claude writes the scenes, checks them with the player's own checks, and gives you one HTML file
to open and press Play. That page has no recorded voice: it starts with the sound off and moves
on by itself, and the Sound button reads it with your device's voice (the page says so under
the player, with a link to Peter's). For the warm recorded narrator, add the Pixel Reel
connector to Claude instead ([pixelreel.pro/claude](https://pixelreel.pro/claude)): where both
are added, the skill sends Claude to the connector. Or put the same `reel.json` in
`reels/<name>/` here, then run `npm run voices <name>` and `npm run page <name>`.

### In the Claude app, as a connector

Add Pixel Reel to Claude as a connector: Claude writes the scenes, the service records the
narrator and hands back a link to watch (and plays the reel right there in the chat), and an MP4
if you ask. The hosted one is free at `https://pixelreel.pro/mcp`: in Claude, Customize >
Connectors > Add > Add custom connector, or open [pixelreel.pro/add](https://pixelreel.pro/add),
which fills it in. [pixelreel.pro/claude](https://pixelreel.pro/claude) shows the steps. To run
your own, see [docs/service.md](docs/service.md).

## Write a scene

```js
export default {
  title: 'How tea is made',
  transition: 'dissolve',
  captions: 'typewriter',
  scenes: [
    {
      title: 'Picking',
      caption: 'Only the top two leaves and a bud are picked.',
      say: 'First, the picking. Only the top two leaves and a bud are taken from each bush.',
      draw(t, px) {
        px.sky('#0b1220', '#24476b');
        px.hills('#1f3b5e', 150, 24, t * 8);
        px.sign('PICKING', px.W / 2, px.tween(t, 0.5, 1, -30, 20, 'bounce'), 16, '#ffcc4d');
      }
    },
    {
      title: 'You will need',
      caption: 'A kettle, a teapot and a little patience.',
      picture: { type: 'list', items: ['A kettle', 'A teapot', 'Patience'] }
    }
  ]
};
```

Pictures are drawn on a 320 x 180 grid, scaled up crisply. `t` is seconds since the scene
started, so anything worked out from `t` moves in time with the voice. When the narration ends,
the player moves on by itself. To check a picture by eye, open `?reel=my-reel&scene=3&t=12`.

The full reference, with a tiny example of every field, picture, transition and kit helper, is
in [docs/scenes.md](docs/scenes.md). For a bigger example, the showreel is
[one file](reels/showreel/reel.js).

## Voices

```sh
scripts/setup-voices.sh      # once: Pocket TTS and its model, about 220 MB
npm run voices my-reel       # one small MP3 per scene
```

New reels are narrated by Pocket TTS's `peter_yearsley`, a warm British storyteller. The showreel
was recorded earlier with Kokoro's `bm_george`, and a reel keeps the narrator it was recorded
with. Fancy another? Try `-- --voice stuart_bell`, switch to Kokoro with `-- --voice bf_emma`,
plug in Piper, eSpeak or your Mac's own voice with `-- --command`, or record the lines yourself:
your recordings are never touched. Details in [docs/voices.md](docs/voices.md).

## FAQ

**Is it a video file?**
No, it's a web page that plays like a video, which is why it's tiny, sharp at any size, and you
can fix a typo without re-exporting anything. `npm run page` even makes it one file you can send.
Need an MP4 for WhatsApp or a slide deck? `npm run video` draws one, frame by frame, voice and all.

**Does the voice need the internet, or an account?**
Neither. Pocket TTS runs offline on an ordinary CPU, taking about as long to record a line as
to say it. The recordings are committed with the reel, so viewers just get small MP3s.

**Why pixel art?**
It's charming, it's quick to draw in code, a two-minute reel weighs less than one stock photo,
and nobody expects it to look like a Hollywood film. Low expectations, high delight.

**I can't draw.**
Same. Use the ready-made pictures: titles, lists, icons, flows, comparisons, terminals, code and
chats need no drawing at all.

**Can my AI agent write one?**
Yes. Point it at [docs/scenes.md](docs/scenes.md), have it run `npm run check`, and go and make a
cup of tea. In Claude, [the skill](#use-it-in-claude) does it for you.

**Is there really a star wipe?**
`transition: 'star'`. We're not proud of it.

## Project layout

```
index.html                  the player page
export.html                 the banner maker
src/                        the player: main.js (the page), player.js (timing), narrator.js
                            (clip, browser voice or timer), reel.js (checks a reel), kit.js
                            (the pixel kit), pictures.js (ready-made pictures), stage.js and
                            calm.js (things that happen in a place, and the place kept quiet
                            behind them), camera.js (how close they are seen),
                            said.js (when each word of a line is said),
                            icons.js and palette.js (their icons and colours), transitions.js,
                            timing.js, load.js, format.js (reel.json), and png.js and
                            flipbook.js for banners
reels/showreel/             the showreel, and its recorded narration
reels/what-is-pixelreel/    a smaller example
reels/pixel-reel/ ...       the reels the website plays, each a reel.json narrated by Peter
scripts/                    npm start, new, voices, check, page, video and skill, and
                            setup-voices.sh
skill/                      the Claude skill: SKILL.md and example.json, and the ZIP to upload
plugins/, .claude-plugin/   the same skill as a Claude Code plugin and marketplace
service/                    the Pixel Reel service: a Claude connector and a page for each reel
site/                       the website the service serves: pages, styles, scripts, fonts and art
docs/                       writing scenes, voices, sharing, and the pictures in this README
test/                       unit tests (node --test)
fonts/                      Orange Kid, the pixel font (CC0)
```

```sh
npm install     # the linter
npm test        # player timing, narrator, kit, pictures, transitions, tools, and every reel
npm run lint
npm run check   # every reel valid, and how much of it is recorded
```

## Credits and licences

pixelreel is released under the [Functional Source License, version 1.1, with the MIT future licence](LICENSE)
(FSL-1.1-MIT). It is free to read, change and use for yourself, but you may not run it as a
competing product, such as a paid Pixel Reel website of your own. Each version becomes MIT two years
after it is released. Versions published before 17 December 2026 remain under the MIT licence.

It stands on the shoulders of:

- **[Pocket TTS](https://github.com/kyutai-labs/pocket-tts)** by Kyutai, the speech model that
  records the narration. Its code is MIT and its weights are released under the
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) licence. The default voice,
  `peter_yearsley`, comes from [Voice-Zero](https://github.com/OwenTyme/voice-zero)'s selection of
  public domain LibriVox readings (CC0). pixelreel does not include the model;
  `scripts/setup-voices.sh` downloads it.
- **[Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M)** by hexgrad, the other speech model
  pixelreel can record with, and the one that narrates the example reels. Its weights are released
  under the Apache 2.0 licence. `scripts/setup-voices.sh kokoro` downloads it.
- **[kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx)** by thewh1teagle (MIT), which runs
  Kokoro on the CPU and hosts the model files used here.
- **Orange Kid**, the pixel font, by Ray Larabie of [Typodermic Fonts](https://typodermicfonts.com/),
  released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/) (public domain). See
  [fonts/LICENSE.txt](fonts/LICENSE.txt).

The showreel and the example reel are narrated by Kokoro, voice `bm_george`. Reelie, the film reel
in the showreel, is drawn in code and released with everything else under the same licence.
