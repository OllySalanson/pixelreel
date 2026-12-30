<p align="center">
  <a href="https://pixelreel.pro"><img src="site/art/press-a-letter-becomes-a-pixel-reel.png" width="800" alt="Pixel art. At home, a woman watches a letter go into a television and come out as a cartoon. A sign says A pixel reel."></a>
</p>

# Pixel Reel

**Ask anything. Watch the answer.**

Pixel Reel turns a question, a letter, a link or a photo into a short pixel-art cartoon, read to you
in a warm voice. It is for people who find reading hard work, and anybody who would simply rather
watch.

### ▶ [Make one at pixelreel.pro](https://pixelreel.pro)

Three are free every month with a free account. No card, and no sign-up to start. [Prices](https://pixelreel.pro/plans)

| [How does a volcano work?](https://pixelreel.pro/watch/volcano) | [What does this pension letter want?](https://pixelreel.pro/watch/pension-letter) | [Why is the sky blue?](https://pixelreel.pro/watch/blue-sky) |
| --- | --- | --- |
| [![A volcano throws out lava and smoke at night. A sign says Whoosh.](site/art/press-a-volcano.png)](https://pixelreel.pro/watch/volcano) | [![A woman stands by a big pink piggy bank and a tall pile of coins.](site/art/press-a-pension.png)](https://pixelreel.pro/watch/pension-letter) | [![The sun's light splits into six colours. A sign says Every colour.](site/art/press-why-the-sky-is-blue.png)](https://pixelreel.pro/watch/blue-sky) |

An AI writes each reel and a computer voice reads it, so it can get things wrong. For money, health
or the law, check with a real person.

A reel can be all in French, German, Spanish, Italian, Portuguese or Dutch: type "in French please"
after your question.

[Examples](https://pixelreel.pro/examples) · [How it works](https://pixelreel.pro/how) ·
[Privacy](https://pixelreel.pro/privacy) · [For the press](https://pixelreel.pro/press) ·
[hello@pixelreel.pro](mailto:hello@pixelreel.pro)

## Use it in Claude

Add Pixel Reel to Claude and ask it for a reel: *"Make me a pixel reel about this letter."*
[pixelreel.pro/claude](https://pixelreel.pro/claude) shows the steps.

In Claude Code it is one line, in your terminal:

```sh
claude mcp add --transport http --scope user pixelreel https://pixelreel.pro/mcp
```

The words of a reel made that way go to pixelreel.pro, which keeps the reel until you delete it.
Anyone you send its link to can watch it.

**Rather not send it to pixelreel.pro?** The skill has Claude make one HTML file on your own computer, read by your
device's own voice:

```sh
claude plugin marketplace add OllySalanson/pixelreel --sparse .claude-plugin plugins
claude plugin install pixel-reel@pixelreel
```

In the Claude app, turn on code execution (Settings > Capabilities), then upload
[`skill/pixel-reel.zip`](skill/pixel-reel.zip) under Customize > Skills.

## What is in here

This is the code of pixelreel.pro, and of the player that shows every reel.

| Folder | What it is |
| --- | --- |
| [`src/`](src) | The player: draws the pictures, keeps time with the voice, and shows the captions. Plain JavaScript, with no build step. |
| [`service/`](service) | The server: takes what somebody asks, has the reel written and its voice recorded, and serves the pages. [docs/service.md](docs/service.md) |
| [`site/`](site) | The website: pages, styles, scripts and art. [docs/site/](docs/site/README.md) |
| [`bank/`](bank) | Thousands of small pixel pictures, and the words that find each. [docs/bank.md](docs/bank.md) |
| [`reels/`](reels), [`answers/`](answers) | The reels the site plays itself, and pictures drawn for some of its answers. |
| [`skill/`](skill), [`plugins/`](plugins) | The Claude skill, and the same as a Claude Code plugin. |
| [`extension/`](extension) | A button for Chrome and Brave that makes a reel of the page you are on. [docs/extension.md](docs/extension.md) |

### Run it

You need [Node.js](https://nodejs.org/) 22.

```sh
git clone https://github.com/OllySalanson/pixelreel.git && cd pixelreel
npm start          # http://localhost:8000 plays a reel in the player
```

The whole website runs on your own computer too, with a little more to install:
[docs/service.md](docs/service.md#run-it).

### Write a reel by hand

A reel is a list of scenes, each with a title, a caption, the words to say and a picture.

```sh
npm run new my-reel         # then open http://localhost:8000/?reel=my-reel
scripts/setup-voices.sh     # once: fetches the voice and what it runs on (needs Python 3.11 to 3.13)
npm run voices my-reel      # records it, on your own computer
```

- [Writing scenes](docs/scenes.md): every picture, transition and effect
- [Voices](docs/voices.md): setting up the recorded voice, or using your own
- [Sharing](docs/sharing.md): one file to send, a video, or your own page

### Before you change something

```sh
npm install
npm test
npm run lint
npm run check      # every reel is valid
```

Something wrong with a reel or a page? Write to [hello@pixelreel.pro](mailto:hello@pixelreel.pro).
Something wrong in the code? [Open an issue](https://github.com/OllySalanson/pixelreel/issues).

## Licence and credits

Pixel Reel is released under the [Functional Source License, version 1.1, with the MIT future licence](LICENSE)
(FSL-1.1-MIT). It is free to read, change and use for yourself, but you may not run it as a
competing product, such as a paid Pixel Reel website of your own. Each version becomes MIT two years
after it is released. Versions published before 17 December 2026 remain under the MIT licence.

The website's credits are on [its credits page](https://pixelreel.pro/credits). What the code here uses:

- **[Pocket TTS](https://github.com/kyutai-labs/pocket-tts)** by Kyutai, which records the voice on
  your own computer. Its code is MIT and its weights are released under the
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) licence. The voice it uses unless told
  otherwise, `peter_yearsley`, comes from [Voice-Zero](https://github.com/OwenTyme/voice-zero)'s
  selection of public domain LibriVox readings (CC0). The model is not in here;
  `scripts/setup-voices.sh` downloads it.
- **[Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M)** by hexgrad, the other speech model it
  can record with. Its weights are released under the Apache 2.0 licence. It reads the player's
  [showreel](reels/showreel/reel.js) and [one smaller example](reels/what-is-pixelreel), voice `bm_george`.
- **[kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx)** by thewh1teagle (MIT), which runs
  Kokoro and hosts the model files used here.
- **Orange Kid**, the pixel font, by Ray Larabie of [Typodermic Fonts](https://typodermicfonts.com/),
  released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/) (public domain). See
  [fonts/LICENSE.txt](fonts/LICENSE.txt).
