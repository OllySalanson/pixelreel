# Voices

A reel speaks in one of three ways, best first:

1. **A recorded clip** for the scene, made by `npm run voices` (or by you).
2. **The browser's own voice**, when a scene has no recording yet, so a brand new reel plays
   straight away. It sounds like a satnav having a moment, so record before you share. On the
   website it reads only a reel with no recordings at all, never one scene between two that have
   them: a missing one is asked for again, three times in three seconds, and then the scene goes
   by unsaid with every word of its line on the screen.
3. **Silence**, timed as if someone were speaking, with Sound off or no voice at all.

A clip the internet takes away part way (a train in a tunnel) is not the browser's voice's to
read: the pictures wait with "Waiting for the internet." under them, and the clip carries on
from where it stopped once the internet comes back (`src/narrator.js`). And when the phone stops a clip itself (a call, headphones
out, the screen locked), the reel pauses at that word and Play carries on from it.

Clips are matched to scenes by their exact words, not their position, so you can reorder
scenes freely. Change a scene's words and it falls back to the browser's voice until you
record again, so the voice never says something the caption does not.

- [Record with Pocket TTS](#record-with-pocket-tts)
- [What it is given to read](#what-it-is-given-to-read)
- [How loud it is](#how-loud-it-is)
- [How fast it is](#how-fast-it-is)
- [Pick a voice](#pick-a-voice)
- [Record with Kokoro](#record-with-kokoro)
- [Use another speech engine](#use-another-speech-engine)
- [Use your own voice](#use-your-own-voice)

## Record with Pocket TTS

pixelreel records with [Pocket TTS](https://github.com/kyutai-labs/pocket-tts), a small open
speech model from Kyutai. It runs offline on an ordinary CPU, nothing is sent anywhere, and its
default narrator, `peter_yearsley`, is a warm British storyteller made from public domain
LibriVox readings.

**Install once.** You need Python 3.11 to 3.13, `curl` and [ffmpeg](https://ffmpeg.org/)
(`sudo apt install ffmpeg` or `brew install ffmpeg`), and on a Mac, Apple silicon and macOS 14
or later. Then:

```sh
scripts/setup-voices.sh
```

This makes a Python environment in `.venv/` with `pocket-tts`, PyTorch for the CPU and
`soundfile` (about 1 GB in all), and downloads the model (about 220 MB) into the Hugging Face
cache, `~/.cache/huggingface`. `.venv/` is ignored by git. Set `PIXELREEL_PYTHON` to use a
Python you already have.

**Its versions.** `scripts/voice-versions.txt` names the exact version of every Python package
the voice uses, and `scripts/setup-voices.sh` and the image install each at that version and no
other (pip's `--constraint`), so a new release upstream cannot change what a build gets. On
16 December 2026, before they were pinned, a build took tokenizers 1.0.0 the minute its Linux
copy came out. Pocket TTS 4.0.1 cannot read its words with it (its `Tokenizer` has no
`get_vocab_size` or `encode` any more), so every deploy failed. A new Python package goes in
the file too. On Linux only PyTorch itself comes from PyTorch's own index for the CPU: what it
needs comes from PyPI with Pocket TTS, as that index holds just a few versions of each (its
newest setuptools was 78.1.0, so with 79.0.1 pinned no image could be built). To move to newer
versions, do it on purpose, and on the image's Python: Debian's 3.11. A newer Python picks
versions 3.11 cannot install, and another 3.11 (such as uv's) starts each environment with
newer pip and setuptools than Debian's, which hid that setuptools pin from its first check:

```sh
grep '^#' scripts/voice-versions.txt > notes && mv notes scripts/voice-versions.txt   # only its notes
docker build -t pixelreel .
docker run --rm --user root --entrypoint sh pixelreel -c \
  '.venv/bin/python -m pip install --quiet "kokoro-onnx>=0.4,<1" && .venv/bin/python -m pip freeze --all' \
  | sed 's/+cpu$//' >> scripts/voice-versions.txt
```

Then build the image again with them, record a reel with it and listen to it before it is deployed.

**Record.**

```sh
npm run voices my-reel
```

This writes one small MP3 per scene into `reels/my-reel/audio/`, plus `manifest.json`, which
tells the player which clip belongs to which words. Each clip takes about as long to make as it
does to say. Run it again after editing: only lines whose words changed are recorded again, and
clips nothing uses any more are deleted. It uses two CPU threads so the machine stays usable;
`THREADS=4 npm run voices my-reel` is faster.

**A reel keeps its narrator.** `manifest.json` remembers who recorded the reel, and a later
`npm run voices` carries on with the same engine and voice, so changing one line never leaves
a reel with two narrators. The example reels were recorded with Kokoro, so they stay with
Kokoro. Choosing another voice or engine records every clip again.

| Option (after `--`) | Default | |
| --- | --- | --- |
| `--engine` | `pocket` | `pocket` for Pocket TTS or `kokoro` for [Kokoro](#record-with-kokoro). |
| `--voice` | `peter_yearsley` | A Pocket TTS voice, or a Kokoro one such as `bm_george`, which picks Kokoro by itself. |
| `--lang` | `english` | The language the reel's words are in, for Pocket TTS: `french`, `german`, `spanish`, `italian`, `portuguese` or `dutch`. Each is a model of its own, about 220 MB, fetched the first time. A reel keeps its language, like its narrator. |
| `--bitrate` | `48k` | Mono MP3 bitrate: about 350 KB a minute of speech. |
| `--all` | | Record every clip again. |
| `--command` | | Record with [another speech engine](#use-another-speech-engine). |

## What it is given to read

A free voice is given the words of the line, with the figures it would stumble over put in words
(`scripts/as-read.mjs`): "Call 999" is "call nine nine nine", tax code 1257L is "twelve fifty-seven L", "£212.40" is "two hundred and twelve
pounds forty", and "at 8.45" is "at eight forty-five". What is on the screen stays as it was
written. As they were written, Peter stopped dead at some sums of money, so that the rest of the
line was lost, and a phone number came out as a jumble (24 December 2026). Speechify's voices say all of
these right as they are written, and are given them so. A line in another language is left as it is.

Peter is given every plain number from a hundred up, and every year and temperature, in words too
(`PLAIN`, 25 December 2026). Forty lines were read twice as figures and twice in words, and two listening
programs wrote down what they heard: as figures 14 of the 40 were wrong, "206 bones" as 26, 1,665 as "one", 1914 as
"nineteen", and in words none was. Below a hundred, with a point or a per cent, he had every one right as it is
written, so those are left. A number that is a name is given him figure by figure (`NAMED`): "account ending 4821" was
42021 at every reading, and "Room 204" two out of four. One with a unit or a letter against it is left. Kokoro is given them as they are, as it was. A recording is named by the words it was given, so one read before this has the name it had then,
and is still found and played by it (`namesBefore` in `scripts/voices.mjs`); only where a line of its reel is changed is each with such a number in it read again, as one in three was wrong. What is
measured or counted (`MEASURES`, `MANY`) is said as a sum, never as a year is: "your loan is 1250 pounds" was "twelve fifty pounds", which is £12.50 to whoever hears it.
A website's address is said with its dots (`SITE`, 29 December 2026): Peter left them out of all seven he was given as they are written, and "gov.uk" was heard as "Gov, you keep"; given "gov dot UK" he had all seven right.

A line Pocket TTS still stops dead in, which is one read in under 0.03 seconds a letter, is read again, three times
at most, and the longest is kept (`scripts/pocket_speak.py`).

## How loud it is

Every recording is brought to -16 LUFS, which is about where phones, podcasts and video sites sit, so no narrator is
quieter than the next (`scripts/loudness.mjs`). Left alone, Peter comes out at about -30 and Imogen at -15, so a reel he read was a
third as loud as one she read (24 December 2026). A recording gets one steady gain, 24 decibels at most, and only a peak that
would go over the top is held down. One that is within a decibel already, or silent, is left alone.

A recording made before that is levelled the next time you run `npm run voices` on its reel, and not read again. Its name
changes, so a phone that has kept the quiet one asks for the new one. Your own recordings are never touched.

## How fast it is

Every new recording is as fast as whoever read it (31 December 2026): about 190 words a minute for Peter and 185 for
Speechify's narrators, in the middle. Only a line that races is eased, whoever reads it: one at over 211 is brought down to 205, and
every other is exactly as it was read (`RACES` in `scripts/pace.mjs`). Of 406 lines that Peter had read, 84 would be, by a quarter
at most, and none of the other narrators' 53. Whoever wants it slower or quicker has the speed key on the player.

From 26 to 31 December 2026 each line was slowed to an even, calm pace instead, 140 to 168 words a minute, as one line at 150 came
beside the next at 250 (`scripts/pace.mjs`). That was too slow to listen to. The site's own films and the answers' were put back from the recordings of before (31 December 2026),
with nothing read again; what else was made then stays as it is, and a reel is at one pace:

- **A reel with a slowed line has every line slowed**, one you change and record again too. `npm run voices <reel> -- --all`
  reads the whole of it again as fast as it is read. Sixteen of the reels here are so still, those with a line first read in those days.
- **A reel with none has only its racing lines eased**, whenever it was recorded. A recording's name says which it is (`pace` in `clipFile`,
  `paceFor` in `scripts/voices.mjs`), so nothing has to be kept beside it.
- The rests between lines are the player's own (`GAP_MS` in `src/timing.js`) and are the same for both.

Slowing a line is done to the finished recording, by one steady amount for the whole line, with ffmpeg's `atempo`, which keeps his voice
as deep as it was. His rests between sentences grow with it, and so does every time that is known of the line: how long it
lasts, when each word is said (`said`), and when each picture comes. Nothing is read again for it.

- **Up to about one and a half times as long, it cannot be told from a line he read slowly.** A model trained on people's
  marks for recorded voices gave a quick reading slowed to a slow one's length 4.24 of 5, and his own slow readings 4.20. At
  1.45 times as long it gave 4.08, and at 1.6, 3.96. A line that needs more than 1.45 is better read again, a few times, and
  the calmest kept, as nine were.
  On the recordings kept here, before and after (26 December 2026), Peter's 90 went from 4.25 to 4.16 and the other narrators' 53
  from 4.06 to 3.99, and a speech recogniser misheard 1.8 words in 100 of his where it had misheard 1.4, and 2.4 of theirs where it
  had 1.6: a small loss, some of it from being squeezed a second time. No person has compared them yet.
- `rubberband`, ffmpeg's other way, was marked 2.2 to 2.9 at 1.3 times as long, in each of three settings.
- A narrator with a speed of their own to set (Kokoro), another language, and your own recordings are left as they are.

The times in a reel's `reel.json` (`start`, `every`, `times`, and a move's `at`) are yours to move when you read it again at another pace.
`test/pace.test.js` fails where a slowed reel kept here has a line that is quicker than the rest.

## The answers' own lines

`answers/voice` holds what Peter has read of the answers' films for the website to keep: every line put right since its film was
recorded (`service/mends.mjs`), and the whole of the few that somebody else read first (`WHOLE` in `service/spoken.mjs`). After
either changes, run

```sh
npm run voices answers/voice
```

It reads only the new lines and takes away those nobody says any more. Listen to what is new, and commit it.

Ten of them were first read while lines were slowed, so there is only a slow recording of each: they are in `answers/voice/slowed`, and
the seven films they are in stay slow (`PACES` in `service/spoken.mjs`). To put one right, take its line out of the `manifest.json` there with
its recording, and run the same command.

## Pick a voice

```sh
npm run voices my-reel -- --voice stuart_bell
```

Some English voices: `peter_yearsley` and `stuart_bell` (storytellers from LibriVox readings),
`charles` and `paul` (English men), `anna` and `vera` (English women); `michael`, `jane`, `mary`
and `eve` (American). Pocket TTS's [voice list](https://github.com/kyutai-labs/pocket-tts#the-generate-command)
has the rest. Pocket TTS has no speed setting. It can also copy a voice from a short recording,
but that needs a separate model you must accept terms for; see its documentation.

## Record with Kokoro

[Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) is another open model that runs offline on
the CPU, through [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx). It has more voices
and languages and a speed setting, and the example reels are narrated by its `bm_george`.
Install it too with:

```sh
scripts/setup-voices.sh kokoro
```

This adds `kokoro-onnx`, and downloads the Kokoro v1.0 model files (about 350 MB) into
`models/`, which git ignores. Set `KOKORO_HOME` to keep them somewhere else. Then name a Kokoro
voice, or the engine:

```sh
npm run voices my-reel -- --voice bf_emma --speed 1
npm run voices my-reel -- --engine kokoro
```

| Option (after `--`) | Default | |
| --- | --- | --- |
| `--voice` | `bm_george` | A warm British male voice. |
| `--speed` | `0.92` | Slightly slower than normal, for explaining. |
| `--lang` | `en-gb` | Pronunciation. Use `en-us` with American voices. |

Some English voices: `bm_george`, `bm_fable`, `bm_lewis`, `bf_emma`, `bf_isabella` (British);
`am_michael`, `am_adam`, `af_heart`, `af_bella` (American, with `--lang en-us`). Kokoro's
[voice list](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md) has the rest,
including other languages.

## Use another speech engine

Any program that can turn words into an audio file will do. Give `--command` a command line
with `{out}` where the file should go; it gets each scene's words on its standard input.
ffmpeg turns whatever it writes into a small MP3. A reel recorded this way needs the same
`--command` each time you record it again.

```sh
# Piper, another open, offline voice
npm run voices my-reel -- --command "piper --model en_GB-alan-medium.onnx --output_file {out}"

# eSpeak NG, tiny and very robotic
npm run voices my-reel -- --command "espeak-ng --stdin -v en-gb -w {out}"

# the voice built into a Mac
npm run voices my-reel -- --command "say -o {out} --data-format=LEI16@22050"
```

A cloud voice works the same way: write a little script that reads the words, calls the
service and saves the audio to the path it is given, then point `--command` at it. Changing
the command records every clip again.

## Use your own voice

Record each line yourself, as an MP3 (or anything browsers play), and put the files in the
reel's `audio/` folder. Then list them in `audio/manifest.json`, each with the scene's exact
words (its `say`, or its caption if it has no `say`) and its length in seconds:

```json
{
  "clips": [
    { "text": "First, the picking. Only the top two leaves and a bud are taken.", "file": "picking.mp3", "seconds": 6.4 }
  ]
}
```

`npm run check my-reel` lists any scene still without a recording. Your files are safe from
`npm run voices`: it only ever records, replaces or deletes the clips it named itself, so you
can record some lines and let Pocket TTS do the rest.
