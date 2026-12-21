# The test bench

Sixteen fixed topics in `topics/`. Ten are documents of the kinds people bring: a gas bill, a
hospital letter, a council tax reminder, a how-to, a web page, a school letter, a bank's
warning, a phone contract, and two technical explainers. Six are questions somebody
types (their names begin `q-`): how bees make honey, why cats knead, how a plane stays up,
why yawning is catching, why the moon changes shape, how to bleed a radiator. After every
change to the pictures or to what Claude is told, they are written again and drawn beside the
last run, so better is seen, not guessed.

    ANTHROPIC_API_KEY=... npm run bench -- write <run>      # about 35 US cents with Sonnet
    npm run bench -- write <run> --login                    # the same, on a Claude Code login: no API key
    npm run bench -- sheet <before> <after>                 # bench/runs/<before>-vs-<after>.png

`write` uses the website's own writer (`service/writer.mjs`) with the service's checks and its
one round of putting a reel right, hands each reel its pictures from the picture bank as the
service does (docs/bank.md), and keeps each reel with its time and cost in `runs/<run>/`.
`--model`, `--effort` and `--only gas-bill,q-bees-honey` change what is run. `--login` asks every
Claude call through `claude -p` on the machine's Claude Code login (`scripts/claude-login.mjs`, as `npm run ready` does),
after a check that it is the login and not a key, and keeps the key sources each reel's calls used: it
spends none of the website's credit, but its tokens in carry Claude Code's own (about 585 a call).
Its time is `claude -p`'s, slower than the API's. `look` takes `--login` too, and has the critic look with
its own model and effort, as the service does, unless `--model` names another. A thing the bank
has no picture of is first set beside the pictures named in its own words, as the service does,
and Claude Haiku says if one shows the same thing (`service/match.mjs`, about a hundredth of a cent
a reel, kept in its `bank.matched` and `bank.matchCents`); one that is not is shown as the plain card
that stands for it, and `--draw` has it drawn as the service draws it, at about 7 US cents more a
picture. (Runs before 16 Dec 2026 named how much: `--draw medium`, the one way the service draws
now, or `high`.)
`sheet` draws each scene as it stands near the end of its line, at the picture's own size.

Keep the topics as they are: a run is only worth comparing with another on the same words.
The two technical explainers (`talking-helper`, `feedback-email`) were new on 17 Dec 2026, so runs
before then hold no reels of them.
`runs/cards` is the site as it was on 26 Nov 2026, before the stage: every picture a card.
`runs/stage` is the first run with the stage and its library (`--pictures stage`, the default).
`runs/before-bank` and `runs/bank` are the six questions on 11 Dec 2026, before the picture
bank and with it (`--draw medium`, 115 pictures in the bank): before, the bees reel had no bee
in it and a cat was the outline of a person.
`runs/puzzled` is not a topic run: it is live reels that puzzled people, two in the usability
test of 12 Dec 2026 and a thing to try on 20 Dec 2026, kept as the service made them (each names
where it came from and what puzzled), for the critic to be tried on (`npm run bench -- look
puzzled`, then `sheet puzzled puzzled-looked`): a second sun on the grass beside an Earth the same
size, Reelie saying "Happy birthday!" when nobody has a birthday, alarms ringing through their own
labels, and a plain grey rock labelled "Wet stone" read as a whetstone. `test/critic.test.js` holds
the free checks to finding the sun, the rings and the dry "Wet stone".
