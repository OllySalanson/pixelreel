# Putting the service online

The [service](service.md) runs anywhere a container runs. The `Dockerfile` holds all of it:
Node, ffmpeg, Python with Pocket TTS, and the voice model, so nothing downloads when it starts.
It never asks Hugging Face anything at run time either (`HF_HUB_OFFLINE=1` in the image): left
to itself Pocket TTS asks whether the model has changed every time the service wakes, and on
11 Dec 2026, rate limited there, the voice took nearly three minutes to load instead of
seconds. A model or voice the image was not built with fails at once instead of downloading.

```sh
docker build -t pixelreel .
docker run -p 8787:8787 -e PIXELREEL_URL=https://reels.example -v pixelreel-data:/data pixelreel
```

- `PIXELREEL_URL` must be the public `https://` address people and Claude reach it at.
- `/data` is where reels are kept. Give it a disk that survives restarts, or reels vanish.
- `PIXELREEL_TRUST_PROXY=1` is on in the image, as most hosts put a proxy in front that adds
  the caller's address to `X-Forwarded-For`. Turn it off (`0`) if yours does not, or callers
  could pretend to be someone else to get round the rate limits; set it to `2` if two
  proxies are in front (a load balancer and the host's own, say). After the first request
  the log has a line starting `callers:` that says how many addresses arrived and whether
  that matches. If it does not, fix the setting: with it too low everyone looks like one
  caller and shares one allowance.
- `GET /health` answers `ok` once it is up. The log's `answering ... seconds after starting` line
  says how soon. Whoever wakes a service that sleeps is waiting, so what can wait (its spare voice,
  the picture bank, the look over the reels it has kept) begins once they have their page and all it
  asks for, or after ten seconds (`calmed` in [`service/calm.mjs`](../service/calm.mjs)): anything new
  that is slow as it starts goes there too. The rules every question is read by are used once there as well
  (`service/practise.mjs`), as their first use is half a second's work. The scripts and styles are squeezed
  as the image is built (`scripts/squeeze.mjs`), each kept by its tag: one that is not there is squeezed as it is asked for.
  It is answered before anything else and sets nothing going: no count, no look at whether the owner
  is to be told something or Claude's words are to be read again. So where the service is paid for only
  while a request is open, asking for it is paid for as long as the answer takes and no longer.
- A deploy wakes the new copy before the old one is told to stop (SIGTERM, then ten seconds on
  Cloud Run), and the old one goes on writing and recording until then. So the new copy leaves
  every reel the store says is being written, recorded or drawn to it, and picks up what it left
  30 seconds after waking, once it has surely gone (`Reels.wake`, `HANDOVER_MS`;
  `after the copy before stopped:` in the log). Picked up at once, a reel the old copy was still
  writing failed under it, its visitor's go kept, and one it was recording was recorded twice
  (bug hunt, 18 Dec 2026). The old copy starts no more jobs, finishes the one in hand, and waits up
  to 4 seconds for the reels being written.
- **A reel still being written then goes to the new copy**, which writes it from the start under the
  same id (`service/handover.mjs`, 23 Dec 2026): the page waiting on it still says "Writing it", and is
  told nothing. In the log, the old copy says `stopping: ... handed to the copy that takes over`, and
  the new one `try: <id> taken over from the copy that is stopping`. What was asked, and what Claude had said of it
  (`asked`, for somebody's own trouble to be told to nobody by the new copy either), goes in one request to the
  site's own address (`PIXELREEL_URL`), signed with the reel store's secret (`PIXELREEL_S3_SECRET`), and is
  never put in the store or the log, as it may be somebody's photo or letter. It costs the writing begun
  by the old copy, a few pence at most. The visitor's go is counted once.
- One that nobody takes within 4.5 seconds fails, with its visitor told to make it again and given their go
  back (`stopping: ... still being written failed`). So do those where the store is a folder, not a bucket;
  where that release changes `PIXELREEL_S3_SECRET`; or where the new copy is of a build from before 23 Dec 2026.
- After a crash, with no old copy, what it was making waits those 30 seconds too. It finds what was left
  by the marks under `making/` in the store, one for each reel not finished (`MAKING` in
  `service/reels.mjs`), never by reading every reel: that took 43 ms a reel kept, 21 minutes at
  30,000 (scale hunt, 18 Dec 2026). The first start of a build with the marks reads every reel
  once, as the build before left none, and then writes `making/since.json`.
- `PIXELREEL_LISTED=1` lets search engines list the website, for once Pixel Reel is open to
  everyone. Until then leave it off: every page asks them to keep out, which also keeps
  their robots from waking a sleeping copy.
- `PIXELREEL_INDEXNOW=<a key you make up>` (8 to 128 letters, numbers and dashes, such as `openssl rand -hex 16` gives; it is
  no secret) has every release tell Bing, whose list DuckDuckGo uses too, and the other engines that take
  [IndexNow](https://www.indexnow.org/documentation) which pages are new, changed or gone, the one
  that sets it first. It needs `PIXELREEL_LISTED=1`, and no account. Google does not take it: give Google the site map in Search
  Console. `npm run tell-search` says what would be told, `-- --go` tells it, and `-- --log` says when they were told, of which pages, and what was
  answered. A release tells them where one of its checks needs a look, too.

## What the host needs

| | |
| --- | --- |
| Processor | 2 vCPUs. Pocket TTS records about 2.5 times faster than real time on 4. What runs side by side on them is in [service.md](service.md#a-rush-of-visitors). |
| Memory | 2 GB. The voice model and PyTorch take about 1 GB, which the service keeps loaded so reels start at once; a video about 300 MB more (two at once with 4 vCPUs); the box's Whisper model about 300 MB from when a page in Brave or Firefox opens the box or someone speaks (it is stopped after 15 minutes unused). |
| Disk for `/data` | About 1 MB a reel (recordings), plus about 1.7 MB a minute for any video. 10 GB is thousands of reels. |
| Image | 2.3 GB as stored: PyTorch, the English voice model, and six more languages' models at 219 MB each. |
| HTTPS | Claude only connects to `https://` addresses. |

## Choosing a host

Choosing a host is a decision to make once, with the costs in front of you. Whichever it is:

- **A small server of your own** (any VPS): run the image with a volume and a reverse proxy
  for HTTPS (Caddy does it in two lines). Fixed monthly cost, and you look after it.
- **A platform with volumes** (Fly.io, Railway, Render): point it at the `Dockerfile`, attach
  a volume at `/data`, set `PIXELREEL_URL`.
- **A platform without disks** (Cloud Run): it scales to nothing when idle, but its disk does
  not last, so reels go in a bucket instead (below). This is where Pixel Reel runs.

The service keeps its queue in memory, so run one copy of it. One copy with 2 vCPUs takes 200
new reels in an hour ([service.md](service.md#a-rush-of-visitors)); one with 4 vCPUs draws twice
the videos. For more than that, run more copies behind a shared object store and a shared queue
(a change for later, when there is the traffic for it).

## Keeping reels in a bucket

Set `PIXELREEL_S3_BUCKET` and the service keeps reels in an S3-style bucket
(`S3Store` in `service/store.mjs`) instead of `/data`:

| Setting | |
| --- | --- |
| `PIXELREEL_S3_ENDPOINT` | `https://storage.googleapis.com` for Google Cloud Storage, `https://<account id>.r2.cloudflarestorage.com` for Cloudflare R2. |
| `PIXELREEL_S3_BUCKET` | The bucket's name. |
| `PIXELREEL_S3_REGION` | `auto` (the default) suits both. |
| `PIXELREEL_S3_KEY_ID`, `PIXELREEL_S3_SECRET` | An HMAC key for a Cloud Storage service account, or an R2 API token's key pair. |

A call the bucket fails (a 5xx or 429) or never answers is tried again, four times in all. Each call waits
10 seconds for the bucket to answer, and 10 more for what it sends, with a second for each megabyte past that
(`STORE_WAIT_MS`): since 18 December 2026, before which a stuck connection held a reel's page 5 minutes a try.

Give the bucket no rule that deletes objects by age. A reel is kept until whoever made it
deletes it ([service.md](service.md#what-it-keeps-and-for-how-long)); Message in a Bottle keeps
its sites, the people on their lists and their keys under `bottles/`; the pictures the service
has drawn for the picture bank are kept for good under `bank/drawn/` ([bank.md](bank.md)): a
few hundred bytes each, a name and a drawing, nothing of anybody's reel; and the home page's
things to try are kept ready under `saved/` ([service.md](service.md#things-to-try-kept-ready)):
eight reels made by `npm run ready -- make` on a developer machine, with the copy before each.
Every cap's counts are kept under `counts/` ([service.md](service.md#counts-that-outlast-a-restart)):
a small file for each copy of the service that ran in the last day, which the service deletes itself,
and `counts/key`, which keys the numbers visitors are counted by and must stay.

Until 13 Dec 2026 the bucket had a rule deleting objects under `reels/` 30 days old, and the
service deleted them itself every hour. The service no longer does; the rule is taken away,
once, when the change that stopped it first goes live:

```sh
gcloud storage buckets update gs://pixelreel-515501-reels --clear-lifecycle --project pixelreel-515501
gcloud storage buckets describe gs://pixelreel-515501-reels --format='default(lifecycle_config)' --project pixelreel-515501   # nothing
```
Moving to R2 is a change of these settings (and copying any reels still wanted across).

## On Google Cloud Run

Pixel Reel runs as the Cloud Run service `pixelreel` in project `pixelreel-515501`, region
`europe-west1` (the nearest that maps custom domains). Reels are in the bucket
`pixelreel-515501-reels` (no delete rule, no public access), reached with an HMAC key of
the service account `pixelreel-run`, whose secret is the Secret Manager secret
`pixelreel-s3-secret`. `pixelreel.pro` and `www.pixelreel.pro` are domain mappings to that
service ("The address", below), so what it serves is what the site serves.

### Deploying main

Every change merged to main goes live this way, one deploy at a time, from a clean checkout of
main itself:

```sh
git fetch origin && git worktree add --detach ../pixelreel-deploy origin/main   # or any clean checkout at origin/main
cd ../pixelreel-deploy && npm ci
npm run deploy                      # or: npm run deploy -- --update-env-vars X=1
```

`npm run deploy` (`scripts/deploy.mjs`) does it all, and stops before deploying if anything is
wrong:

1. The checkout must be clean and exactly `origin/main`, and main's CI (`test`) must have
   passed on that commit (it waits up to 20 minutes for CI still running, and up to 15 while
   GitHub turns us away for asking too often). An unmerged or red
   commit is never deployed.
   Where GitHub started no run for the merge (29 Dec 2026), `gh workflow run ci.yml --ref main` starts it.
2. It waits for any other build of the service to finish. Two deploys can still be on their way at once, one building as
   the other goes live, so it asks live once more just before step 4, and stops where live has a commit that main did not
   have when this one began: else the older of the two could land on top of the newer.
3. It sends the site, some 15 MB, as fast as the line takes it. Where the line is shared, put a program at
   `~/.config/pixelreel/before-upload` that ends once it is free: it is run just before anything is sent, here and in step 4, and
   waited for however long that is. One that fails stops the release, with nothing sent or changed.
   Then it starts building the site's image ("The image, in two", below). While that builds it backs up
   Message in a Bottle's notes, and stops if one is already lost ("Keeping the notes safe", below).
4. It runs `gcloud run deploy pixelreel --image <what was built> --region europe-west1
   --project pixelreel-515501 --quiet`, with any settings given after `--`. That keeps every
   setting, secret and env var. The service serves the commit at `/version` (`deployed.json`, in
   the image). Where the site could not be built so, it says why and builds the whole image from the
   checkout instead (`--source .`), which takes about 10 minutes more.
5. It checks the new version lists every note the old one did.
6. It compares the service's settings (account, processor, memory, limits, every env var and
   secret, by name and value, never printed) before and after, and fails if any changed when
   none were given; then runs the live check (`scripts/live-check.mjs`): `/health`, the home
   page and How it works, `/version` naming the commit deployed, a one-scene reel made through `/mcp`,
   recorded, played and deleted, its page and video still gone twenty seconds on, and no error in the service's log since the deploy began. A request
   that does not get through at all is asked again twice, ten seconds apart, as a revision that
   has just taken the traffic can drop a connection. It also notes how many of the make
   page's things to try are kept ready (`/version`): after a deploy that changes the reel
   maker the ones kept before play on as they are, which is never a failure and needs nothing
   done. Never make them again as a part of a deploy: that is a job of its own, hours long, for
   when a maintainer asks for it by name ([service.md](service.md#things-to-try-kept-ready)). A note
   too says where Google Analytics' script has a part nobody here has looked at ([service.md](service.md#counting-visits)). The reels saved for questions people typed are never deleted by a deploy
   unless the change marks them faulty
   ([service.md](service.md#when-the-reel-maker-changes)).
7. It visits the live site in Safari's engine as it was in iOS 15.4, 17.4 and 18.0, on GitHub's machine
   (`scripts/visit-older-iphones.sh`, run by `scripts/visit.mjs`; about 3 minutes, free): Play plays a
   reel, Make it can be pressed, the name in the bar is clear of what stands beside it, Stop them stops
   an email's emails, and the box can be ticked on the way to a dearer plan. The last two are answered
   by the visit itself, so nobody's emails or plan are touched. An iPhone 6s or 7 can go no further than
   iOS 15, and from 12 to 23 December 2026 one pattern in a script, which Safari only learned in 16.4,
   kept the whole site from starting there, with every test green. Playwright's engine knows more than
   an iPhone of the version it says: the one that says 15.4 had `AbortSignal.timeout`, which no iPhone
   had before 16, so two keys that did nothing there passed (24 December 2026). What no such iPhone had,
   by MDN's table of which Safari learned what, is taken away from it first (`scripts/iphone-lacks.mjs`).
   Only scripts can be held to that: a style it should not know (`@container`, `(width < 40rem)`) it
   still obeys if its engine does, so look at its pictures too.

It ends with `DEPLOYED <commit> (<revision>)`, or says what needs a look. The live check can be
run on its own at any time: `npm run live-check -- --commit <sha>` (`--commit none` skips the
version check; `--since <ISO time>` sets how far back the log is read, ten minutes by default).
It makes and deletes one short reel, which needs no Claude call.

#### The image, in two

Nearly all of the image is the voices: Python, PyTorch and the models, 2.3 GB as stored. Until 23
December 2026 every deploy built and stored all of it again (6 minutes, and 4 more to store it), to
put perhaps a megabyte of new pictures online. Now it is two images (`scripts/image.mjs`):

- **The voices**, `pixelreel-voices` in the same image repository: everything in the `Dockerfile`
  above the line that starts `# --- The site`. Its tag is the month and a hash of that half and of the
  files it copies (`setup-voices.sh`, `voice-versions.txt`), so it is made again only by the first
  deploy after one of them changes, and by the first of each month, which brings in Debian's fixes
  (ffmpeg opens what strangers send). That deploy takes as long as the whole image does.
- **The site**, `pixelreel`: the rest of the `Dockerfile`, on top of the voices.

Measured on 22 December 2026: with the voices made, the site is built and stored in 2 minutes 21
seconds (fetching the voices to build on is most of it), where the whole image had taken 10 minutes 10;
making the voices as well takes 11 minutes 20. `docs/`, 50 MB of pictures nothing serves, is no longer
sent either.

There is still one `Dockerfile`, and it still makes the whole image by itself: `docker build .` for
anybody's own server, and `npm run deploy -- --whole` here, which is every deploy as it was. Use that if
the two halves are ever in doubt. Anything slow that rarely changes goes above the line, and nothing of
the site's own does, or every deploy makes the voices again (`test/image.test.js`).

When something goes wrong:

- **gcloud dies mid-build** ("gcloud crashed (ConnectionError)"): the build usually still
  finishes in the cloud but makes no revision. Do not build again. Find it with
  `gcloud builds list --region europe-west1 --limit 3`, read its image with
  `gcloud builds describe <id> --region europe-west1 --format="value(results.images[0].name,results.images[0].digest)"`,
  then `gcloud run deploy pixelreel --image <name>@<digest> --region europe-west1 --project pixelreel-515501 --quiet`
  and `npm run live-check -- --commit <sha>`. That keeps every setting too.
- **The live check fails**, or a check could not be made: the earlier revision is still there, and the deploy's last line
  names it, whatever it was that went wrong. Look at the site first: where only the connection of whoever deploys died, it
  is live and well, and `npm run live-check` says so. Else put the earlier one
  back with `npm run rollback -- <earlier revision>` (`scripts/rollback.mjs`; `npm run rollback`
  alone lists the latest revisions, the one serving and those too old). A deploy after a rollback
  gets no traffic until `npm run rollback -- --latest` sends it there, so put main right, deploy,
  then run that. Never send traffic to a revision with `gcloud run services update-traffic` by hand.
- **The oldest revision it is safe to roll back to is `pixelreel-00248-8bw`** (24 Dec 2026, commit
  7544e505). Every one before it was built before pull 1145, and tells anybody who has a reel's link what
  somebody typed to make it. And every one before `pixelreel-00168-lq8` (18 Dec 2026, commit
  46541e88) was built before pull 678, and as it starts it deletes every
  kept reel of a typed question made since (`saved: ... were taken away` in its log), so they are
  written and paid for again. `npm run rollback` refuses those (`TOO_OLD` in `scripts/rollback.mjs`,
  where a later change of the same kind adds its own line) unless given `--force`. If an older
  build has run on the store all the same, roll forward first, then bring back what it deleted:
  the bucket keeps a deleted file for 7 days (soft delete).
  `gcloud storage ls --soft-deleted -r -l gs://pixelreel-515501-reels/saved/` lists each, with when
  it was made and its generation (`#...`), and `gcloud storage restore gs://pixelreel-515501-reels/saved/<file>#<generation>`
  brings one back: restore only the newest copy of each file that is no longer there, never an
  older copy of one still there, which was replaced on purpose. The deploy's backup holds the notes only: `saved/` is 69 MB (26 reels on 18 Dec
  2026) and would be copied at every deploy, about a dozen a day, and never pruned, so it is left
  to the soft delete.
- The Windows gcloud resets the folder it is run from, and each call takes about a minute.

Never deploy with `gcloud run deploy` on its own, and never change a setting with
`--set-env-vars` or `--set-secrets` (they replace the whole list): add or change one with
`--update-env-vars` or `--update-secrets`.

### How it was first made

The settings the service was first made with:

```sh
gcloud run deploy pixelreel --source . --region europe-west1 --project pixelreel-515501 \
  --service-account pixelreel-run@pixelreel-515501.iam.gserviceaccount.com \
  --allow-unauthenticated --cpu 2 --memory 4Gi --no-cpu-throttling \
  --min-instances 0 --max-instances 1 --concurrency 40 --timeout 300 \
  --execution-environment gen2 --cpu-boost \
  --set-env-vars PIXELREEL_URL=https://pixelreel.pro,PIXELREEL_S3_ENDPOINT=https://storage.googleapis.com,PIXELREEL_S3_BUCKET=pixelreel-515501-reels,PIXELREEL_S3_KEY_ID=<hmac access id> \
  --set-secrets PIXELREEL_S3_SECRET=pixelreel-s3-secret:latest
```

Why these:

- `--no-cpu-throttling`: the voice and video are made in the background after the request
  that asked for them has been answered. Without it Cloud Run stops the processor between
  requests and jobs stall. It also means an awake copy is paid for until Cloud Run puts it to
  sleep, about 15 minutes after the last request ("Paid for only while it works", below, is the other way).
- `--max-instances 1`: the queue is in memory, so one copy (see above).
- `--memory 4Gi`: the voice model needs about 1.3 GB, and a Cloud Run copy's `/tmp`, where
  jobs work, is in memory too.
- `PIXELREEL_URL` is `https://pixelreel.pro`, so the links the service gives use it. The
  service's own address, `https://pixelreel-252679649337.europe-west1.run.app`, still answers.

Callers' addresses are kept out of the logs: the project's `_Default` log sink excludes Cloud
Run's request logs (`pixelreel-request-logs`), as the privacy page says. The image repository
keeps the latest two images.

### Paid for only while it works

With `--no-cpu-throttling`, as above, a copy is paid for from its first request until about 15 minutes after its last, whether or
not it is doing anything. In the week to 23 December 2026 it was paid for for 123 hours, and had a request open for an hour and
a quarter of them. With `--cpu-throttling` it is paid for only while a request is open, and stays as ready to answer: but the
processor stops between requests, so a reel begun by somebody who then shut the page would stay half made.

`PIXELREEL_KEEP_AWAKE=1` is what makes that safe (`service/keep-awake.mjs`). While there is work that nobody waits for, the
service keeps a request open to itself, at `PIXELREEL_URL`: a reel being written, read aloud or filmed, one being kept for the next
to ask, the voice loading as it starts, what the copy before left, counts to save, any email on its way. Each such request lasts at most 17 seconds, with
the next begun five seconds in, and the last one ends a second after the work does. So:

- **An answer that leaves work behind it** is sent once that request is open, a few hundredths of a second later, and after a
  second at the most whatever happens.
- **At a release** its next request reaches the copy that takes over, which says it is the newer (by `K_REVISION`). So the old one
  hands on what it has in hand, within ten seconds, without waiting to be told: the request before is open still, so it
  has its processor meanwhile. The host is not always quick to say so. On a throwaway copy on 24 December 2026 it took ten
  seconds at two releases and five minutes at two, when a copy with no request open had no processor, and the other fails a reel
  half written once 30 seconds are up. A reel whose words are written is handed on as well, to be read aloud there (`service/leaving.mjs`).
- **It stays until the host stops it**, answering whoever is still sent there, and hands on what they begin before they are
  answered. It went at once at first, and in a trial that day the host started another copy of the same release, twice, in which a
  reel was begun and not finished. A late copy like that knows by its release's number that another has its place, and hands on too.
- **A copy with it off says so as well** to one with it on, so that no reel is lost where both are switched back together (below).
- **Where the traffic is sent back to a copy** that has not been stopped yet, it finds that out as somebody next begins something, and
  makes reels itself again.
- **One of its requests lost on the way** changes nothing: those before it are open still, and it asks again a second later, or as soon
  as somebody's request reaches it: a new copy's first may come before the traffic does.
- **Nothing is held for ever.** Work still going after 20 minutes is let go of, and so is everything 20 minutes after
  anybody last asked the site for anything. The log says so (`keep awake: let go of ...`). It goes on whenever somebody next asks.
  Whoever only asks for `/health` is nobody: a timer may call it all day, and each call is paid for as long as its answer takes.
- **Its counts are looked at once a minute, and nothing is held for that** (`service/tally.mjs`): a look is not work. On 24 December 2026
  each was, by an oversight, a request held open for a second, every minute until 20 minutes after the last visitor. With nobody there for that long it does not look at all.
- **One copy at most** (`--max-instances 1`): with more, its request might reach another.
- **What somebody paid is theirs before Stripe has its answer**, so it never waits for the next visitor; the email that says so
  is work held for, as every email is. Where a page asks Stripe itself and is answered first, as Stripe was slow, the asking is
  finished all the same (`Till.fresh`).
- **Its own heavy work leaves one processor free** (`service/one-free.mjs`): the videos it draws, the voice that reads here and the ears
  are started with `taskset` on the first processor alone. The host shows five or six and gives two's worth of time (`--cpu 2`), so leaving
  out only the last of those shown would free nothing; with more than two paid for, one would be too few.
  Paid by the request, the host goes by how busy the processors are while one is open,
  which with work in hand is always, and over 90 per cent it lets fewer visitors in each second. On a throwaway copy on 24 December 2026,
  with two processors and a video begun every ten seconds, it turned away 18 of 100 visitors, and none of 200 with the work kept so. With the
  setting off, and nothing held back, it turned away none. A video takes over twice as long to draw so (12 seconds became about 30), one after another as before.
- **An email that goes by a clock is waited for**: word of new notes, ten quiet minutes after the last (`service/notes-told.mjs`),
  which keeps the service up for about 11 minutes for each lot of notes. The evening summary goes as a copy starts too, once a day.
- Nothing that has to be right waits until after an answer: the number to sign in with has gone before the page says so, and a reel
  is counted against somebody's plan before it is begun.

Both are switched on together, never `--cpu-throttling` alone, and go back together:

```sh
gcloud run services update pixelreel --region europe-west1 --project pixelreel-515501 \
  --cpu-throttling --update-env-vars PIXELREEL_KEEP_AWAKE=1
gcloud run services update pixelreel --region europe-west1 --project pixelreel-515501 \
  --no-cpu-throttling --update-env-vars PIXELREEL_KEEP_AWAKE=0
```

### The address

Pixel Reel is at `https://pixelreel.pro`; the connector address to paste into Claude is
`https://pixelreel.pro/mcp`. `pixelreel.pro` and `www.pixelreel.pro` are Cloud Run domain
mappings, made like this (all done; for another domain, or to make them again). The domain
must be verified for the Google account that makes them:

1. In [Search Console](https://search.google.com/search-console), add a **Domain** property for
   `pixelreel.pro`. It gives a TXT record (`google-site-verification=...`); add it at the
   domain's DNS host, then press Verify.
2. Make the mappings (once verified, or Google refuses and they must be deleted and made
   again): `gcloud beta run domain-mappings create --service pixelreel --domain
   pixelreel.pro --region europe-west1` (and again for `www.pixelreel.pro`).
3. At the DNS host, point the names at Google, replacing any records already there for them:

   | Name | Type | Value |
   | --- | --- | --- |
   | `@` | A | `216.239.32.21`, `216.239.34.21`, `216.239.36.21`, `216.239.38.21` (four records) |
   | `@` | AAAA | `2001:4860:4802:32::15`, `2001:4860:4802:34::15`, `2001:4860:4802:36::15`, `2001:4860:4802:38::15` (four records) |
   | `www` | CNAME | `ghs.googlehosted.com.` |

   `gcloud beta run domain-mappings describe --domain pixelreel.pro --region europe-west1`
   lists the records Google wants, if they ever differ.
4. Google issues the certificate once the records are seen, usually within an hour.

The site has one address, and a page asked for under `www.pixelreel.pro`, or with a full stop after either name, goes there for good
(301), with all that came after its `?` (`properHome` in `service/server.mjs`). Google takes the full stop off `pixelreel.pro.` before
the service hears it, so there the page goes home itself, before it is drawn (`site/js/boot.js`). Shown under the other name it looked right and nothing worked, as only
`https://pixelreel.pro` may ask for a reel or sign anybody in (24 Dec 2026). Only pages go: a POST, a file, `/mcp`, `/health`
and `/version` are answered under any name, and Google's own address for the service (`run.app`) answers everything as it did. Google
sends `http://` to `https://` itself, under the same name.

### Other languages and narrators

On in the image. It is built with the voice models for French, German, Spanish, Italian,
Portuguese and Dutch (`ARG VOICE_LANGUAGES` in the `Dockerfile`, 219 MB each) and
with five more narrators' voices beside Peter's: Anna, Vera, Stuart, Charles and Paul
(`ARG VOICE_NAMES`, small files), and it switches them on itself (`ENV PIXELREEL_LANGUAGES`
and `PIXELREEL_NARRATORS`, at the end of the `Dockerfile`). See
[service.md](service.md#other-languages) for what has and has not been checked about how
they sound.

- To offer fewer, change both lines for it in the `Dockerfile` (what is built in, and what
  is switched on) and deploy. Keep the two in step: a language or narrator switched on
  without its model in the image cannot be recorded, as the image's model folder is not
  writable and nothing is downloaded when the service runs.
- To switch them off without a new image:
  `gcloud run services update pixelreel --region europe-west1 --project pixelreel-515501 --update-env-vars PIXELREEL_LANGUAGES=,PIXELREEL_NARRATORS=`.
- The English model is kept loaded for good, about 0.8 GB. Another language's model is
  loaded into the same Python the first time a reel is in it and kept for the next, two
  at once unless `PIXELREEL_KEEP_LANGUAGES` says otherwise, at about 450 MB each: so the
  voice holds up to about 1.7 GB of the 4 GiB. Measured on a development machine, memory
  stayed level over seven changes of language. If the voice ever comes to hold more than
  2.6 GB it stops after the reel in hand and is started afresh, and the log says so.
- A narrator's voice is a file for each language, so the build fetches every narrator for
  every language, then loads each again with nothing allowed to be fetched
  (`scripts/setup-voices.sh`). A build with one missing stops there. The first image with
  the languages held only Peter's voice for them, so a French reel read by Anna could not
  be recorded; this check is what stops that happening again.

Measured on Cloud Run when they were switched on (22 November 2026, revision
`pixelreel-00019-g9r`, against the revision before):

| | Before | With six languages and five narrators |
| --- | --- | --- |
| Image, as stored | 1.14 GB | 2.14 GB (2.32 GB once every narrator's voice was built in for every language) |
| Container start | 1.8 to 2.9 seconds | 1.8 seconds |
| English voice loaded after start | 15.6 to 16.4 seconds | 14.5 seconds |
| Memory at rest, of 4 GiB | 18% | 21% |
| Memory while a French reel records | | 38% |
| English reel, six scenes: first line, playable, ready | | 7, 11 and 33 seconds |
| French reel, six scenes: first line, playable, ready | | 19, 38 and 51 seconds |

Since then the loaded voice holds other languages too. Measured on Cloud Run on
22 November 2026, revision `pixelreel-00029-7v2`, with a seven-scene French reel of 39
seconds, against the same reel on the revision before:

| | Model loaded for each reel | Held by the loaded voice |
| --- | --- | --- |
| French model loaded | each reel, in a second Python | once, in 2.8 seconds |
| The voice holds, with English and French | | 1228 MB |
| First French reel: first line, playable, ready | 14, 27 and 47 seconds | 12, 25 and 51 seconds |
| The next French reel: first line, playable, ready | 13, 25 and 45 seconds | 8, 12 and 45 seconds |

The first reel in a language still waits for its model and that narrator's voice in it;
the ones after start as soon as an English reel does.

The models are only read when a reel in that language is recorded, so the service starts
no slower. A reel in another language waits about 12 seconds longer for its first line,
while its model loads.


### Speechify's voices: Imogen

Not on yet: it waits for the owner's word. With Speechify's API key in a secret, Imogen reads every
reel, Speechify's other voices, in twenty-three accents, are the choice in place of Anna and the rest, and
Peter reads any reel Speechify cannot (see [service.md](service.md#speechifys-voices)). Nothing
needs building in: the voices are Speechify's, reached over its API. With the key in a file
(here `~/.config/speechify/key`), so that it is never typed or shown:

```sh
tr -d '\r\n' < ~/.config/speechify/key | gcloud secrets create pixelreel-speechify-key --data-file=- --project pixelreel-515501
gcloud secrets add-iam-policy-binding pixelreel-speechify-key --project pixelreel-515501 \
  --member serviceAccount:pixelreel-run@pixelreel-515501.iam.gserviceaccount.com --role roles/secretmanager.secretAccessor
gcloud run services update pixelreel --region europe-west1 --project pixelreel-515501 \
  --update-secrets PIXELREEL_SPEECHIFY_KEY=pixelreel-speechify-key:latest
```

The service says so in its first lines ("Speechify's Imogen reads every reel"). To go back to
Peter and the Pocket TTS narrators: `--remove-secrets PIXELREEL_SPEECHIFY_KEY`. What each reel
cost is in the logs, on the line that ends `of speech.`: "Speechify billed 539 characters.".

### Switching on Make it right here

It has been on at pixelreel.pro since 22 November 2026, with the key in the secret
`pixelreel-claude-key`. This is how it was switched on, and how to do it anywhere else. To
let visitors without Claude have the service write a reel for them from what
they type, paste, drop or photograph (see [service.md](service.md#make-it-right-here) for
what that costs and how it is kept safe), put a Claude API key in Secret Manager and switch
it on. With the key in a file (here `~/.config/pixelreel/claude-key`), so that it is never
typed or shown:

```sh
tr -d '\r\n' < ~/.config/pixelreel/claude-key | gcloud secrets create pixelreel-claude-key --data-file=- --project pixelreel-515501
gcloud secrets add-iam-policy-binding pixelreel-claude-key --project pixelreel-515501 \
  --member serviceAccount:pixelreel-run@pixelreel-515501.iam.gserviceaccount.com --role roles/secretmanager.secretAccessor
gcloud run services update pixelreel --region europe-west1 --project pixelreel-515501 \
  --update-env-vars PIXELREEL_TRY=1 --update-secrets ANTHROPIC_API_KEY=pixelreel-claude-key:latest
```

A new key later is a new version of the same secret (`gcloud secrets versions add
pixelreel-claude-key --data-file=-`) and a new revision ("A key that is refused", below). The model and the caps have defaults
(`claude-sonnet-5-5`, 5 an hour for each visitor, 30 a day for everyone); set
`PIXELREEL_TRY_MODEL`, `PIXELREEL_TRIES_PER_HOUR` or `PIXELREEL_TRIES_PER_DAY` the same way to
change them. What each reel took is in the logs: look for lines that start `try:`.

To switch it off again: `--update-env-vars PIXELREEL_TRY=0`. To stop new reels in a hurry and keep the box, with the reels
kept ready still to play: `--update-env-vars PIXELREEL_TRIES_PER_DAY=0`; visitors are told that none can be made
just now, over the box as they come and in the step before Pay. To let them in again: `--remove-env-vars PIXELREEL_TRIES_PER_DAY`.

### A key that is refused

Claude's key stopped working on 22 December 2026, some time after 11:49, and nobody knew until 22:25. No
reel was made in those hours, so nothing was refused and the log was empty: watching the log is not enough.

`npm run keys` (`scripts/keys.mjs`) asks Claude, OpenRouter and Speechify whether each still takes the live
service's key, with a question each answers for nothing, and counts the refusals in the live service's log
over the last day (no credit left, a spending limit reached). It also warns when OpenRouter's key has less than
$2 left or a week to live. It needs a gcloud signed in to the project, takes two or three minutes with the
Windows one, and never prints or keeps a key.

`npm run keys -- --watch` is for something that runs it by itself. It prints one line when there is news and
otherwise nothing, so it can be run every few minutes. Its brakes are its own: it asks once in 55 minutes at
most (it writes that down before it asks, in `~/.cache/pixelreel/keys.json`), says the same thing once in six
hours while it lasts, and once more when a refused key is taken again. Of credit that ran out it never says
that all is well, as nothing it can ask for nothing would tell it so. If it has not been able to look for three hours it
says that too.

To put a new key in, add it as a new version of the same secret, then make a new revision of the build that is
live, which takes minutes and builds nothing:

```sh
gcloud run services update pixelreel --region europe-west1 --project pixelreel-515501 \
  --update-secrets ANTHROPIC_API_KEY=pixelreel-claude-key:latest
```

### Switching on the front door

The front door ([service.md](service.md#the-front-door)) is off. In this order,
each step changing nothing a visitor sees until the last:

1. **Cloudflare Turnstile** (free): in the Cloudflare dashboard, Turnstile, add a widget named Pixel Reel for the
   hostname `pixelreel.pro` (and any other address the site answers at), Managed mode, no pre-clearance. Never switch
   on Bot Fight Mode: it would stop Claude's connector and the browser button. Keep its site key and secret key.
2. **Firestore** (made on 23 Dec 2026): a database of Pixel Reel's own, `pixelreel`, in Native mode in `europe-west1`, which
   the service's account may use, and no other. Never the project's default one: anything else in the project may use that.
   Google's free amount is for the default one only; this one costs nothing empty, and pennies for each 100,000 reads or writes.

   ```sh
   gcloud firestore databases create --database pixelreel --location europe-west1 --type firestore-native \
     --delete-protection --project pixelreel-515501
   gcloud projects add-iam-policy-binding pixelreel-515501 \
     --member serviceAccount:pixelreel-run@pixelreel-515501.iam.gserviceaccount.com --role roles/datastore.user \
     --condition 'title=pixelreel-database-only,expression=resource.name=="projects/pixelreel-515501/databases/pixelreel"'
   ```

   **Its spare copies** (Olly's yes, 26 Dec 2026): Google copies the whole of it once a day and keeps each copy 14 days, which
   comes to a fraction of a cent a month at this size. Before that it kept one hour of its past and nothing else. The privacy page, its cartoon and
   `/account/delete` say the 14 days, so they change with it:

   ```sh
   gcloud firestore backups schedules create --database pixelreel --recurrence daily --retention 14d --project pixelreel-515501
   gcloud firestore backups list --project pixelreel-515501
   ```

   A copy is only ever brought back into a new database (`gcloud firestore databases restore`), never over this one. Whoever
   deleted their account after the copy was made has it again in there: delete those again before the site is given it. The ones the
   old database has as `closed` are they.

   Nothing there needs a rule that deletes by age: an account is deleted by closing it, a day's sums (`days/`) are a
   few numbers, and a sign-in (`signins/<id>`) holds no address, only hashes, the day's sending times, and when an email there last came back (`SignIns.became`).
3. **Google sign-in** (optional; without it there is email only): in Google Cloud, APIs and Services, the OAuth
   consent screen (External, app name Pixel Reel, scopes `openid` and `email` only, the privacy page's address), then
   an OAuth client of type Web application with the redirect URI `https://pixelreel.pro/account/google/back`. Keep its
   client ID and secret.

   **Facebook sign-in** (optional): at developers.facebook.com, an app with the use case "Authenticate and request data
   from users with Facebook Login", asking for `email` and nothing else (`public_profile` comes with it). Under Facebook
   Login's settings, the redirect URI `https://pixelreel.pro/account/facebook/back`, and Client OAuth, Web OAuth and
   strict redirect URIs on. In its basic settings, the privacy page's address, an icon and a category, then set it Live:
   until then only the app's own people can use it. Keep its app ID and app secret.

   **Microsoft sign-in** (optional): at entra.microsoft.com, an app registration for accounts in any organisation and
   personal Microsoft accounts, with the web redirect URI `https://pixelreel.pro/account/microsoft/back`. Under Token
   configuration add the optional ID token claims `email` and `xms_edov` (the second says the address was checked; where the
   list does not offer it, add it to the manifest's `optionalClaims.idToken`). Without `xms_edov` it still works, with every
   address taken as unchecked. Keep its client ID and a client secret, which runs out: write down when.
4. **Resend**: verify the sending domain (its DNS records) and choose the sign-in address, such as
   `Pixel Reel <signin@pixelreel.pro>`. The key is Message in a Bottle's `PIXELREEL_RESEND_KEY`, already a secret
   where it is set; sign-in emails come first on its free 100 a day. On a bigger plan, say how many may go in a day with
   `PIXELREEL_MAILS_A_DAY=<number>`: until 25 Dec 2026 the 100 was in the code, so buying one changed nothing.
5. **Secrets**, each from a file so that it is never typed or shown (as above): `pixelreel-turnstile-secret`,
   `pixelreel-google-secret`, `pixelreel-facebook-secret` and `pixelreel-microsoft-secret` where those are used, and
   `pixelreel-door-secret`, 48 random letters that sign the cookies and seal the sign-in
   links (`openssl rand -base64 36 | tr -d '\n' > <file>`), each with `roles/secretmanager.secretAccessor` for the
   service's account.
6. **The privacy page's reel**: the pages and the reel that said there are no accounts, or nothing to sign up for, say
   otherwise while the door is on, as the door chooses (`doorWords` and `doorReel` in `service/site.mjs`: How it works,
   Add to your phone, the press kit, and `reels/site-privacy-door`, played instead of its reel). The privacy reel's copy
   tells who you are in the privacy page's own words (`privacyDoor`). Nothing is left to do here.
7. **Switch it on**, with the amounts decided:

   ```sh
   gcloud run services update pixelreel --region europe-west1 --project pixelreel-515501 \
     --update-env-vars PIXELREEL_DOOR=1,PIXELREEL_TURNSTILE_SITEKEY=<site key>,PIXELREEL_FIRESTORE_PROJECT=pixelreel-515501,PIXELREEL_GOOGLE_CLIENT_ID=<client id>,PIXELREEL_SIGN_IN_FROM='Pixel Reel <signin@pixelreel.pro>',PIXELREEL_FREE_POT=<pounds>,PIXELREEL_STOP=<pounds> \
     --update-secrets PIXELREEL_TURNSTILE_SECRET=pixelreel-turnstile-secret:latest,PIXELREEL_GOOGLE_SECRET=pixelreel-google-secret:latest,PIXELREEL_DOOR_SECRET=pixelreel-door-secret:latest
   ```

   For Facebook and Microsoft add `PIXELREEL_FACEBOOK_APP_ID` and `PIXELREEL_MICROSOFT_CLIENT_ID` to the first, and
   `PIXELREEL_FACEBOOK_SECRET=pixelreel-facebook-secret:latest` and
   `PIXELREEL_MICROSOFT_SECRET=pixelreel-microsoft-secret:latest` to the second. A company set up only in part keeps the
   whole door off, and the log says what is missing.

   Add `PIXELREEL_REELS_WITHOUT_ACCOUNT`, `PIXELREEL_REELS_PLAN_FREE` (`3/day`, `40/month`) and
   `PIXELREEL_REELS_PER_CONNECTION` (40 unless set) once their numbers are chosen; unset, nobody has an allowance of
   their own, as today. With `PIXELREEL_STOP` set, the day's money says when the day is full and the count of 30 reels
   goes, unless `PIXELREEL_TRIES_PER_DAY` is set. The log says at the start what is on (`the front door is on: ...`), or what is missing or
   wrong: live, the door stays off rather than take Cloudflare's test keys (they pass everyone) or
   `PIXELREEL_DOOR_DB=memory` (`doorSettings`).
   Then make a reel on the website from a phone and a computer, sign in each way, and check `npm run live-check`.

To switch it off again: `--update-env-vars PIXELREEL_DOOR=0`. Accounts and sums stay in Firestore for when it is on.

### Opening the till

The till ([service.md](service.md#the-till)) has been on since 23 December 2026. It was opened in this order, each step changing nothing a visitor sees until the last. For one open already, what is new is in step 3, *Upcoming renewal events*, and in step 6, `invoice.upcoming`, added to the destination there is:

1. **The front door is on** ([above](#switching-on-the-front-door)), with `PIXELREEL_STOP` and `PIXELREEL_REELS_PLAN_FREE` set.
2. **A Stripe account**, with the business's details, the bank account money is paid into, and proof of who owns it. Under
   Settings, Business, the public details: the name on a card statement and an address to write to.
3. **Stripe's settings**, on its practice side and again on its live side, which keep their own:
   - Settings, Billing, Customer portal: let customers change their card and see their invoices, not change plan nor cancel (Stripe has
     cancelling on: *Stop paying* on the account's own page does that, and says until when they have their reels). Press Save:
     until it is saved once, *Card and receipts* cannot open.
   - Stripe's own emails, only where Pixel Reel's (`service/letters.mjs`) do not say the same. **Off**: when a card payment fails
     (Billing, Revenue recovery, Emails), and successful payments (Business, Customer emails: its bill is always under *Card and
     receipts*). Never send `receipt_email`, which sends that receipt whatever this says. **On**: refunds, cards about to run out,
     renewals coming up, and the link to confirm a payment with its reminders, as some banks ask for that and nothing else answers them.
     Stripe's email of a renewal is not the reminder the law asks for every six months, as its own pages do not say that it has all of that in it: ours is.
   - Billing's settings, Upcoming renewal events: **7 days** before (or the nearest there is, up to 14). That message (`invoice.upcoming`, below) wakes a service nobody
     is visiting, so that our reminder goes in the days it is promised in.
   - Billing, Revenue recovery, Retries: once every try of a failed payment is used up, cancel the subscription.
4. **Practise**, with a restricted practice key (`rk_test_`) that may do just what the live one below may, which takes no money:

   ```sh
   PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=stripe PIXELREEL_STOP=5 PIXELREEL_STRIPE_KEY=$(cat <file>) node scripts/flow-stand.mjs
   ```

   Sign in, and pay with Stripe's practice cards: 4242 4242 4242 4242 pays, 4000 0000 0000 0002 is refused, and 4000 0000 0000 0341
   is taken as a new card but never pays, as a card that fails next month. 4000 0025 0000 3155 has a bank that asks first: on
   Stripe's page as it is bought, and again on the way to a dearer plan. Then stop, start again, take the dearer plan, and close
   the account. Stripe's messages cannot reach your own computer, so what is seen there is seen without them.
5. **The live key**: a restricted one (`rk_live_`: Create secret key, then permissions of your own), which may write Checkout Sessions, Customer portal, Subscriptions, Products,
   Prices and Invoices, and nothing else. Keep it in a file, and from there in Secret Manager as `pixelreel-stripe-key`, never
   typed or shown (as above).
6. **The webhook**: Workbench, Webhooks, Create an event destination, for your own account, with the payload **Snapshot** (not
   Thin), to `https://pixelreel.pro/account/stripe`, for `checkout.session.completed`, `customer.subscription.created`,
   `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed` and `invoice.upcoming`. Any API version
   of the same name as the till's own (`endive`, in `service/stripe.mjs`) will do: Stripe breaks nothing between them. Its signing
   secret (`whsec_`) goes in Secret Manager as `pixelreel-stripe-hook`.
7. **Switch it on**, with the plans decided. The setting for the plans has commas in it, so the list is parted by `|`:

   ```sh
   gcloud run services update pixelreel --region europe-west1 --project pixelreel-515501 \
     --update-env-vars '^|^PIXELREEL_TILL=1|PIXELREEL_PLANS=<plans>|PIXELREEL_SELLER=<name>|PIXELREEL_SELLER_WHO=<whose name and address that is>|PIXELREEL_SELLER_EMAIL=<address>' \
     --update-secrets PIXELREEL_STRIPE_KEY=pixelreel-stripe-key:latest,PIXELREEL_STRIPE_HOOK=pixelreel-stripe-hook:latest
   ```

   The log says at the start `the till is on: ...`, or what is missing or wrong. Then buy the cheapest plan with a real card, see
   it unlock, press Stop, and give the money back in Stripe.

**To stop selling, put `off` after every plan** in `PIXELREEL_PLANS`: nobody new can join, and whoever pays can still make their reels and
stop. Never only set `PIXELREEL_TILL=0`, or switch off the front door, while anybody pays: Stripe goes on taking their money, and they have
nowhere to stop it. Cancel every subscription in Stripe first.

**To give somebody their money back**: in Stripe, refund each payment they pressed Pay for in the 14 days before they wrote, to the end of the day the last of them is said to be (the first plan, or a move to a bigger one;
their account and our emails name the sum), and cancel the subscription at once. Their plan ends with it.

### The owner's page

`/owner` shows whoever owns the site their numbers, and tells them what happens on it ([service.md](service.md#the-owners-page)). It needs the front door on, and the
address they sign in with, which is kept in the service's settings alone, never in this repository:

```sh
gcloud run services update pixelreel --region europe-west1 --project pixelreel-515501 --update-env-vars PIXELREEL_OWNER=<address>
```

The log says at the start `the owner has a page of their own, and is told what happens`. Then, on each phone or computer that is to have
alerts: sign in, open Your account, press Your numbers, then Turn on alerts under them, Allow, and Try it. On an iPhone, put Pixel Reel on the home
screen first and do it from there. To stop it all, `--remove-env-vars PIXELREEL_OWNER`.

### Another writer: Muse Ember, through OpenRouter

To have Muse Ember write what it may (see [service.md](service.md#another-writer-muse-ember)),
put OpenRouter's key in Secret Manager, as Speechify's is, and name the writer. With the key in a
file (here `~/.config/openrouter/key`), so that it is never typed or shown:

```sh
tr -d '\r\n' < ~/.config/openrouter/key | gcloud secrets create pixelreel-openrouter-key --data-file=- --project pixelreel-515501
gcloud secrets add-iam-policy-binding pixelreel-openrouter-key --project pixelreel-515501 \
  --member serviceAccount:pixelreel-run@pixelreel-515501.iam.gserviceaccount.com --role roles/secretmanager.secretAccessor
gcloud run services update pixelreel --region europe-west1 --project pixelreel-515501 \
  --update-env-vars PIXELREEL_WRITER=openrouter:meta/muse-ember-1.1 --update-secrets PIXELREEL_OPENROUTER_KEY=pixelreel-openrouter-key:latest
```

The service says so in its first lines ("meta/muse-ember-1.1 writes what it may of the website's
reels"). OpenRouter's own spending limit on the key is the cap: set it on the key's page at
openrouter.ai (a hard limit, in US dollars), and check
at openrouter.ai/settings/privacy that the account keeps no prompts of its own (its logging is
off). Once the limit is reached, Claude writes every reel. The writer is part of the print of
the reel maker, so after this deploy the things to try must be made again (`npm run ready --
make`, from a checkout of the deployed commit). To go back to Claude alone, one step:
`--update-env-vars PIXELREEL_WRITER=claude` (the key can stay); the privacy page goes back too.
Links alone go back to Claude with `--update-env-vars PIXELREEL_LINKS=claude` (docs/service.md, "A link, read
by the service"); unset, they are Muse Ember's, with nothing more to set and no thing to try to make again.
Photos and documents alone go back to Claude with `--update-env-vars PIXELREEL_FILES=claude` (docs/service.md,
"Photos, documents and pasted letters"), in the same way.
Questions about today or lately alone go back to Claude with `--update-env-vars PIXELREEL_NOW=claude` (docs/service.md,
"A question about now, looked up for another writer"), in the same way. Each takes about a cent off the OpenRouter key's limit,
and while they are on the privacy page names Perplexity, whose search it is.

**To have Claude write first**, and Muse Ember only whatever Claude cannot ([service.md](service.md#claude-first)):
`--update-env-vars PIXELREEL_FIRST=claude,PIXELREEL_TRY_MODEL=claude-sonnet-5-6`, with `PIXELREEL_WRITER` and its key left as they are. It
costs about twice as much a reel, so check the credit on the Claude key first; if that runs out, Muse Ember writes
by itself and the log says `Claude is away`. The first lines of the log say it is on ("Claude writes first (PIXELREEL_FIRST)"). The things to
try play on as they are, and are not made again for this. To go back: `--remove-env-vars PIXELREEL_FIRST,PIXELREEL_TRY_MODEL`.

### Campaign days

For the days an advert runs, the day's 30 may be raised (docs/service.md, "When the day is
full, and campaign days"). Say which days, in UTC, and how many on each; every other day
keeps 30:

```sh
gcloud run services update pixelreel --region europe-west1 --project pixelreel-515501 \
  --update-env-vars PIXELREEL_CAMPAIGN_DAYS=2026-12-20..2026-12-22,PIXELREEL_CAMPAIGN_TRIES_PER_DAY=200
```

Several campaigns are days with commas between (`2026-12-20..2026-12-22,2027-01-05`), which
gcloud needs written with another separator: `--update-env-vars '^;^PIXELREEL_CAMPAIGN_DAYS=2026-12-20..2026-12-22,2027-01-05;PIXELREEL_CAMPAIGN_TRIES_PER_DAY=200'`.
It takes effect in the new revision a minute later, and `npm run deploy` keeps it. The log's
start line says it: "Make it right here is on: at most 30 reels a day (200 on 2026-12-20 to
2026-12-22, campaign days), ...". Days that have passed do nothing, so it can be left set;
to take it away, `--remove-env-vars PIXELREEL_CAMPAIGN_DAYS,PIXELREEL_CAMPAIGN_TRIES_PER_DAY`.

### Counting visits

The site counts its visits with Google Analytics (docs/service.md, "Counting visits"): the
property "Pixel Reel", web stream `https://pixelreel.pro`.

```sh
npm run deploy -- --update-env-vars PIXELREEL_ANALYTICS=G-MJV7K1QL78
```

`PIXELREEL_ANALYTICS=` (empty) switches it off, and the pages go back to loading nothing from
anywhere else.

### The Pixel Reel button

The browser extension (docs/extension.md) asks Make it right here for reels from its own
address, which the service turns away unless its ID is listed. Once the Chrome Web Store has
given it an ID (when it is first uploaded, before review):

```sh
npm run deploy -- --update-env-vars PIXELREEL_EXTENSIONS=<the ID>
```

Several IDs go comma-separated; empty turns every one away.

### Message in a Bottle

The note button (Message in a Bottle, a package of its own in the private repository
[OllySalanson/message-in-a-bottle](https://github.com/OllySalanson/message-in-a-bottle), [its README](https://github.com/OllySalanson/message-in-a-bottle#readme))
is built into the image from the packed copy in `vendor/` that `package.json` names, so the
build never needs to reach a private repository. To take its newest version, run `npm run
bottle-update` (which clones it with your own git sign-in, takes the commit on its main branch
that raised the version in its `package.json`, runs its checks there, and remakes the copy), then
commit `vendor/`, `package.json` and `package-lock.json`. The newest is never found from tags:
they stopped at v0.7.2 while main went on to 0.8.10, and the script then read only tags (18 Dec
2026). It says when main has commits not in a version yet or its newest tag is behind, stops when
a tag is ahead of main, and refuses to go back to an older version unless one is named: `npm run
bottle-update -- <tag, branch or commit>` takes that one. The bottle's own `bottles update-all`
runs that here, as `npm run bottle-update -- v<version>`, on a branch of a fresh clone, and opens
a pull request.

It is on when the service has its two
keys: `PIXELREEL_BOTTLE_KEY`, the owner's own key (its link is `https://pixelreel.pro/#bottle=<key>`,
after `#` so that no request log ever holds it,
and with it in the owner's browser `https://pixelreel.pro/bottle/admin` opens the page of queues), and
`PIXELREEL_BOTTLE_READER`, the admin key, which `npm run bottles` uses to add sites and people
and work through the notes. Both are Secret Manager secrets, made so that neither is typed or
shown:

```sh
for name in pixelreel-bottle-key pixelreel-bottle-reader; do
  openssl rand -hex 24 | tr -d '\n' | gcloud secrets create $name --data-file=- --project pixelreel-515501
  gcloud secrets add-iam-policy-binding $name --project pixelreel-515501 \
    --member serviceAccount:pixelreel-run@pixelreel-515501.iam.gserviceaccount.com --role roles/secretmanager.secretAccessor
done
gcloud run services update pixelreel --region europe-west1 --project pixelreel-515501 \
  --update-secrets PIXELREEL_BOTTLE_KEY=pixelreel-bottle-key:latest,PIXELREEL_BOTTLE_READER=pixelreel-bottle-reader:latest
```

Another Message in a Bottle service runs at
`https://ollysalanson.com/bottle` (a Node app on NameHero hosting, keeping its notes in a
folder there), ready for the client preview sites; until a site moves there (`bottles site move`),
its notes stay here. Its sites' Speak uses this service's `/hear`, so set
`--update-env-vars PIXELREEL_HEAR_FOR=https://ollysalanson.com` (docs/service.md, "Who may ask").

A person on a site's list can also send suggestions through Claude: `npm run bottles -- person
claude <site> <person>` prints an Add to Claude link to send them (one press of Add, once it
opens), and the address in it (`https://pixelreel.pro/bottle/mcp/<key>`), the package's README,
"In Claude". The key is in
the address, so it is in Cloud Run's request logs; turning the person off ends it.

A live site with no email set up can have a word instead (`npm run bottles -- site word <site>
<word>`): its people go to `<site>/suggest` (a page of the site's own with the line's
`data-suggest`), give the word and their name, and have the button for a year. Their suggestions
wait under Waiting on the page of queues until they are approved there once (or with `npm run
bottles -- person approve <site> <person>`); the package's README, "A live site's word".

The owner's key is `gcloud secrets versions access latest --secret pixelreel-bottle-key --project
pixelreel-515501`. To change it, add a new version of `pixelreel-bottle-key` and redeploy;
browsers holding the old one forget it. Everyone else's keys are kept (by their hash) in the
bucket under `bottles/`, and turned off with `npm run bottles -- person off`.

The bucket must never have a delete rule that reaches `bottles/` (see above), or every
client's link stops working.

#### Keeping the notes safe

The notes are what clients have told us, and are kept for good: nothing in Pixel Reel or the
bottle deletes one. Everything of the bottle's is in the reels' bucket under `bottles/` (each
note's `note.json` and `shot.jpg`, the sites and people, keys and codes), which no rule
touches. A new version or revision of the service reads the same bucket, so a deploy moves
nothing.

The client sites' notes have one home of their own:
the Bottle at `https://ollysalanson.com/bottle`, on NameHero (25 Nov 2026: preview sites
use Bottle at ollysalanson.com/bottle, not hosted on Pixel Reel). It runs the same package
(`~/bottle-app`, started by the host's Node from `app.cjs`, its settings in `settings.env`
beside it) and keeps its notes in `~/bottle-data/bottles`, outside the web folder. There is no
shell there, only SFTP (the key `~/.ssh/namehero_deploy`, and its login written `login@server:port` in
`~/.config/ollysalanson-bottle/sftp` or `NAMEHERO_SFTP`, kept on the machine and never in this public
repository: `sftpAddress` in `scripts/bottles-safe.mjs`), so a new version is put there by uploading
the unpacked package into `bottle-app/node_modules/message-in-a-bottle` (keeping the old one
aside) and then `bottle-app/tmp/restart.txt`. Pixel Reel keeps only its own site's notes, and
passes on anything that still comes to it for the client sites (`bottles site move`, below).
Everything here covers both places: `--of pixelreel` (the default) or `--of namehero`.

To make sure:

- **Backups**, in the bucket `pixelreel-515501-bottle-backups` (europe-west1, private), a folder
  each, named by when it was made: `20261127-093000/bottles/...` for Pixel Reel's,
  `namehero/20261127-093000/bottles/...` for NameHero's (fetched by SFTP). `npm run bottles-safe --
  backup [--of namehero]` makes one and checks it holds every note; `npm run deploy` makes one of
  Pixel Reel's before every deploy. `npm run bottles-safe -- list [--of namehero]` lists them.
  Make one of NameHero's before changing anything there.
- **A check that nothing has gone**: every note backed up since 25 December 2026 must still be listed
  by the service (until then only the last backup was looked at; all 238 of them were gone through that
  day, and no note had ever gone). They are in `kept.txt` beside the backups (`namehero/kept.txt` for
  NameHero's), each with the newest whole backup that has it. `npm run bottles-safe -- check` says
  `LOST: ...` for any that is not listed, with the command that puts it back, and goes on saying so
  until it is back, however many backups are made meanwhile. Where somebody asks for a note to be
  deleted, it goes from its place, from every backup (or `restore` would bring it back) and last from
  `kept.txt`, by hand. `npm run deploy` checks that the new version lists every note the old one
  did, and stops before deploying if a note is already lost.
- **Once a day**: `npm run bottles-safe -- daily` (run every hour or so by a watch) does both
  places: a backup when the last whole one is a day old, and the check; it prints only when a note is lost
  or a check could not be made (each place on its own, so one that cannot be reached is said and
  the other still looked at), never nothing when something is wrong. It needs a gcloud signed in
  to the project and the NameHero SFTP key; each gcloud call can take about a minute,
  so a run takes a few minutes.
- **Both places the same**, after copying a site from one to the other: `npm run bottles-safe --
  compare <site> [<site> ...]` says, for each site, how many notes each place holds and every
  note only one has or whose state differs.
- **Putting back**: `npm run bottles-safe -- restore <backup> [--of namehero]` copies back every
  file of that backup the place no longer has (cut off, run it again until it ends well: a picture may still be missing); it never replaces or deletes anything there, so a note marked
  since is kept as it is now. Between backups, the bucket keeps a deleted or replaced file for 7
  days (soft delete): `gcloud storage ls --soft-deleted gs://pixelreel-515501-reels/bottles/<id>/`
  and `gcloud storage restore` bring one back.

On the page, a note is kept in the visitor's browser until the service says it has it, so a
deploy (or the service asleep, or a dropped connection) while someone sends one only delays it
(the package's README, "A note is never lost on its way").

**One service per site.** A site's notes must be taken by one service only. If another Bottle
service takes over a site, copy the site's `bottles/` files across, then on the old one
`npm run bottles -- site move <site> <the new service's endpoint>`: everything that site's pages
ask is passed on to the new one from then on, and nothing is kept here (the package's README,
"Moving a site to another service").

#### Its email, through Resend

The invitations, sign-in links, news of what came of each person's notes, and word to the owner of
new notes go out through
[Resend](https://resend.com), on an account of the owner's own. Until the service has
both `PIXELREEL_RESEND_KEY` and `PIXELREEL_BOTTLE_MAIL_FROM`, it sends nothing and keeps each
email in its outbox (`npm run bottles -- outbox`); its log says which when it starts. To set it up:

1. Make a Resend account and add the domain the emails will come from (pixelreel.pro,
   say) under Domains. Add the DNS records Resend shows for it where that domain's DNS is kept,
   and wait until Resend says the domain is Verified.
2. Under API Keys, make a key with **Sending access** only, for that domain alone. It is shown
   once: copy it.
3. Keep it as the secret `pixelreel-resend-key` (pasted at the prompt, so it is in no file or
   history), and give the service the key and the address to send from:

   ```sh
   read -rs KEY && printf '%s' "$KEY" | gcloud secrets create pixelreel-resend-key --data-file=- --project pixelreel-515501 && unset KEY
   gcloud secrets add-iam-policy-binding pixelreel-resend-key --project pixelreel-515501 \
     --member serviceAccount:pixelreel-run@pixelreel-515501.iam.gserviceaccount.com --role roles/secretmanager.secretAccessor
   gcloud run services update pixelreel --region europe-west1 --project pixelreel-515501 \
     --update-secrets PIXELREEL_RESEND_KEY=pixelreel-resend-key:latest \
     --update-env-vars "PIXELREEL_BOTTLE_MAIL_FROM=<your name> <notes@pixelreel.pro>,PIXELREEL_BOTTLE_REPLY_TO=<your own address>"
   ```

   The from address must be on the verified domain. `PIXELREEL_BOTTLE_REPLY_TO` is your own
   address: pixelreel.pro takes no email (it has no MX record), so without it a client's reply
   bounces. With it, every email ends "Reply to this email to reach <your name>" and replies come to
   you, and so does word of new notes. Then send yourself a preview of the invitation
   (`npm run bottles -- invite <site> <person> --to <your address>`, which carries no working
   link) to see it arrive. When emails start to go, the outbox kept until then is emptied.
4. So that `npm run bottles -- people <site>` shows an email that bounced: in Resend, under
   Webhooks, add an endpoint `https://pixelreel.pro/bottle/resend` for `email.bounced`,
   `email.complained` and `email.delivered`, and keep its signing secret (`whsec_...`) as the
   secret `pixelreel-resend-webhook` the same way, given to the service as
   `--update-secrets PIXELREEL_RESEND_WEBHOOK_SECRET=pixelreel-resend-webhook:latest`.

To have what people write to hello@pixelreel.pro passed on to an inbox elsewhere ([service.md](service.md#email-to-hello)):

1. In Resend, open the domain and switch on **Receiving**. Add the MX record it shows, on the domain's bare name, where its DNS
   is kept. It must be the only MX record there, or the one with the lowest number.
2. Under API Keys, make a second key, with **Full access**: the one that may only send cannot read what arrives.
3. Under Webhooks, add `https://pixelreel.pro/hello/resend` for `email.received` only, and copy its signing secret.
4. Keep the three as secrets, each pasted at the prompt as above: `pixelreel-hello-key`, `pixelreel-hello-hook` and `pixelreel-hello-to`
   (the address it goes on to), each with `roles/secretmanager.secretAccessor` for the service's account. Then:

   ```sh
   gcloud run services update pixelreel --region europe-west1 --project pixelreel-515501 \
     --update-secrets PIXELREEL_HELLO_KEY=pixelreel-hello-key:latest,PIXELREEL_HELLO_HOOK=pixelreel-hello-hook:latest,PIXELREEL_HELLO_TO=pixelreel-hello-to:latest
   ```

5. The log says `what is written to hello@pixelreel.pro is passed on`. Write to it from another address, with a file, and answer
   what arrives. To stop, `--remove-secrets PIXELREEL_HELLO_KEY,PIXELREEL_HELLO_HOOK,PIXELREEL_HELLO_TO`.

To have the owner's page say how many of the site's own emails arrive ([service.md](service.md#the-owners-page)): in Resend, under Webhooks, add
`https://pixelreel.pro/mailed/resend` for `email.delivered`, `email.bounced`, `email.suppressed` and `email.complained`, keep its signing secret as
`pixelreel-mailed-hook` the same way, and give it to the service with `--update-secrets PIXELREEL_MAILED_HOOK=pixelreel-mailed-hook:latest`. The log says
`what becomes of each email sent is counted`. Without it the page says how many were sent, and that whether they arrived is not known.

If replies should one day land in an inbox at pixelreel.pro itself (`notes@pixelreel.pro`), that
needs mail hosting for the domain (its MX records, from a provider such as Fastmail or Google
Workspace, or Cloudflare Email Routing to forward to your own address); then set
`PIXELREEL_BOTTLE_REPLY_TO` to it, or leave it unset.

To stop sending again, `--remove-secrets PIXELREEL_RESEND_KEY`: the emails go back to the outbox.

### What it costs

Cloud Run bills an awake copy by the second, from the first request until it sleeps about
15 minutes after the last: about 2,000 vCPU-seconds a visit. The free allowance (240,000
vCPU-seconds and 450,000 GiB-seconds a month) covers about a hundred visits; each one after
that is about 4 US cents. The bucket, the image repository (about 25p) and the rest come to
well under a pound. A copy kept awake all month by steady traffic would cost about $110,
so watch the budget alert if it ever becomes popular: `--max-instances 1` caps it there.

**A bigger copy** is needed only if more than about 70 in 100 of 200 visitors an hour ask for
their video ([service.md](service.md#a-rush-of-visitors)): 4 vCPUs with the same 4 GiB
(`npm run deploy -- --cpu 4`), which draws two at once. Awake all month it would cost about
$210, against about $115 for this one, or about $7 a day against $4 for a launch day alone
(Belgium's instance-based prices: $0.000018 a vCPU-second, $0.000002 a GiB-second).

The home page's things to try are kept ready
([service.md](service.md#things-to-try-kept-ready)), made with `npm run ready -- make` on
a developer machine and a Claude Code login, never the website's Claude key: they cost the key and
Cloud Run nothing. They are made again only when a maintainer asks for it by name, and
every press of one costs nothing either. (Until 15 Dec 2026 the service made them itself,
on the key, and that day the key's credit ran out with four of them still to make.)

A reel about now (today's scores, the news) may search the web, on the same Claude key:
about a cent a search, at most two a reel and 100 a day (`PIXELREEL_SEARCHES_PER_DAY`), so
never more than about $1 a day besides the tokens ([service.md](service.md#a-question-about-now-web-search)).
Where Muse Ember writes, most are looked up on OpenRouter's key instead, for about a cent a reel in all.
