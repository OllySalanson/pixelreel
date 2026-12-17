# Listing Pixel Reel in Claude's connector directory

Pixel Reel can already be added to Claude by hand: [pixelreel.pro/claude](https://pixelreel.pro/claude),
or the short link `pixelreel.pro/add`. This page is everything needed to list it in Claude's own
**connector directory**, where anyone using Claude can find it and add it with one press.

Nothing here has been submitted. The owner submits it, with the owner's own Claude account
([The steps](#the-steps)). Read [The one big problem](#the-one-big-problem-the-voice) first.

- [The one big problem: the voice](#the-one-big-problem-the-voice)
- [What only the owner can give](#what-only-the-owner-can-give)
- [How listing works](#how-listing-works)
- [How long review takes](#how-long-review-takes)
- [Every rule, and where Pixel Reel stands](#every-rule-and-where-pixel-reel-stands)
- [The form, filled in](#the-form-filled-in)
- [The pictures for the listing](#the-pictures-for-the-listing)
- [The steps](#the-steps)
- [After it is listed](#after-it-is-listed)
- [Where each fact comes from](#where-each-fact-comes-from)

Checked against Anthropic's pages on 29 November 2026. They change: read them again before
submitting.

## The one big problem: the voice

Anthropic's [Software Directory Policy](https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy),
section 4, lists things the directory does not allow "unless otherwise expressly permitted by us
in writing". Item **4B** is software that uses AI models to make images, video or audio. Its
part (b), "Audio and voice models", names **text-to-speech**. The only exception is for
design tools that make pictures such as slides and diagrams, and it does not cover sound.
The [review criteria](https://claude.com/docs/connectors/building/review-criteria) say the
same: connectors that "Generate images, video, or audio through AI models" are not supported.

Every Pixel Reel is read aloud by a voice that Pocket TTS, an AI speech model, makes from the
reel's words. So, as the rules are written, Pixel Reel is the kind of connector the directory
turns away. The form also asks for a tick in a box about **AI media generation** (step 9 below),
which cannot be ticked truthfully as things stand.

The pictures are not the problem: they are drawn by Pixel Reel's own code from a fixed library
of pixel art, not made by an AI image model.

The choices:

1. **Ask Anthropic first (recommended).** Email `mcp-review@anthropic.com` before submitting,
   asking for written permission under section 4. A draft is below. If they say yes, submit
   with their email to hand. If no, nothing is lost.
2. **Submit anyway and see.** The automatic check is likely to stop it, and a refusal may
   make a later request harder.
3. **Make a directory version with no AI voice.** The player already falls back to the
   device's own reading voice when a reel has no recordings. A version of the connector that
   never records would fit the rules, but it would lose Peter, which is most of what makes a
   reel good. This is a product change, not a form-filling one.
4. **Stay out of the directory.** Keep the Add to Claude link, which works on every plan.

A draft of the email for choice 1 (to change as needed):

> Subject: Pixel Reel connector: asking about section 4B before we submit
>
> Hello. Pixel Reel (https://pixelreel.pro) is a remote MCP connector that turns something
> wordy (a letter, a bill, how something works) into a short pixel-art explainer, read aloud.
> It is made for people who find reading hard: dyslexic readers first.
>
> Before submitting it to the directory we want to check section 4B of the Software Directory
> Policy. Each reel's narration is made with Pocket TTS, Kyutai's open speech model, run on
> our own server. It reads the reel's words in one of a few fixed narrators. It cannot copy
> anyone's voice, and it makes no music and no other sound. The pictures are drawn by our own
> code from a fixed library of pixel art, not by an image model.
>
> Would Anthropic permit this in writing under section 4, or should we not submit?
> The connector is at https://pixelreel.pro/mcp (no sign-in needed) if you would like to try it.
>
> Thank you,
> [name], [company name]

## What only the owner can give

- **The answer about the voice**, above.
- **A paid Claude plan.** Only paid plans can submit. On a Team or Enterprise plan, an Owner
  submits.
- **A company name, its website and a primary contact** for review emails (the form's
  Company step). The website can be `https://pixelreel.pro`.
- **A support contact**: an email address people can use, for questions and for security
  reports. The privacy page still says "[contact to be added]" for this too
  (`site/pages/privacy.md`).
- **Approval of the privacy and terms pages.** Both still say "Draft: not final yet". The
  form needs a privacy policy link, and Anthropic says a missing or incomplete one means
  instant rejection. Taking the draft lines out is the owner's call.
- **The final say on the words** in [The form, filled in](#the-form-filled-in).
- **Whether to raise the limits** (see rule 5B below): the directory could bring far more
  people than the shared allowance now lets in.

## How listing works

From [Submit a connector to the directory](https://claude.com/docs/connectors/building/submission)
and [Publish to the directory](https://claude.com/docs/directory/publish):

1. The owner opens Anthropic's portal at `https://claude.ai/directory/manage`, signed in to a paid
   Claude account, and presses **Submit new**, then **MCP connector**.
2. The owner fills in ten steps (Connection, Tools, Listing, Use cases, Company, Authentication, Data
   handling, Test & launch, Compliance, Review and submit). Each is filled in below.
3. Anthropic checks it automatically against the policy. If it passes, it is listed as a
   **Community** connector by default.
4. Some submissions are also read by a person. Anthropic may move a listing up to
   **Verified**, where a reviewer tries each tool. There is no separate application for
   Verified.
5. **Approved is not live.** Once approved, the owner presses **Publish** in the portal. If the listing
   is edited before publishing, it goes back for review again
   ([Submission status](https://claude.com/docs/directory/submission-status)).

The statuses shown: Draft, In review, Changes requested, Not approved, Approved,
Published.

## How long review takes

Anthropic gives no time. Its words: "Review time isn't fixed. Your submission's current state
shows in the portal" ([Publish](https://claude.com/docs/directory/publish)), and "Some
submissions also get a review from a person, and those review times vary with queue volume"
([Submission](https://claude.com/docs/connectors/building/submission)). Verified review is
"higher touch and slower" ([Review criteria](https://claude.com/docs/connectors/building/review-criteria)).
Questions about a submission go to `mcp-review@anthropic.com`, with the listing's name, the
organisation that submitted it, and the status the portal shows.

## Every rule, and where Pixel Reel stands

The policy's sections, and the portal's own checks. "Done" means Pixel Reel meets it today, on
`main`.

| Rule | What it asks | Pixel Reel | |
| --- | --- | --- | --- |
| Remote, HTTPS | A public `https://` address, a normal port, reachable by IPv4, no redirect to another host | `https://pixelreel.pro/mcp`: answers `tools/list` with 200, no redirect, an IPv4 address | Done |
| 5F Transport | Streamable HTTP | Stateless Streamable HTTP (`service/server.mjs`) | Done |
| 5D Sign-in | OAuth 2.0 if it signs people in; "none" is allowed for a connector without accounts ([Authentication](https://claude.com/docs/connectors/building/authentication)) | No accounts, no sign-in | Done |
| 5C Tool names | 64 characters or fewer | `reel_format`, `make_reel`, `get_reel`, `get_reel_video`, `delete_reel` | Done |
| 5E Annotations | A `title` on every tool, and `readOnlyHint` or `destructiveHint` | Every tool has both; `delete_reel` is destructive (`test/service.test.js` checks) | Done |
| 2A, 2B Descriptions | Narrow, true to what the tool does | Each says what it does and when it is for | Done |
| 2D to 2G, prompt injection | "Describe what the tool does, and don't tell Claude how to behave"; never ask Claude to use other tools | `make_reel`'s description no longer tells Claude how to answer: that is in its result now, where it belongs. Nothing points Claude at other tools or outside instructions | Done (this change) |
| 5A Errors | Helpful messages, never a bare "Internal Server Error" | A reel with problems comes back listing each one. Limits say when to try again. Anything unexpected now says what happened and what to do, and the detail goes to the log | Done (this change) |
| 5B Token-frugal | Answers sized to the task | Results are a sentence or two. The tool list is large (about 27,000 characters, mostly `make_reel`'s schema), and `reel_format` is about 18,000 characters, read only when Claude wants the full guide | Watch: a reviewer may ask |
| 1E, 1G Conversation data | Take only what the tool needs; never read Claude's memory, chat history or files | Pixel Reel gets only the reel Claude writes. One of its ready-made prompts is "A reel of this chat": Claude writes the reel from the chat, at the person's request, and Pixel Reel never sees the chat itself. The privacy page now says this | Done; be ready to explain the prompt |
| 1D, 3A Privacy policy | A clear link, covering what is collected, how it is used and kept, who it is shared with, how long, and a contact | [pixelreel.pro/privacy](https://pixelreel.pro/privacy). Now also says what Claude sends, the notebook line kept for each reel, that the critic shows a reel to Claude to check it, and that it runs on Google Cloud in Europe | Needs the owner: still marked draft, no contact |
| 3I Terms | Agree to Anthropic's Software Directory Terms; Pixel Reel's own terms page | [pixelreel.pro/terms](https://pixelreel.pro/terms) | Needs the owner: still marked draft |
| 3B Support | Verified contact and support channels, including for security | None yet | Needs the owner |
| 3C Documentation | How it works, what it is for, how to sort out problems | [pixelreel.pro/claude](https://pixelreel.pro/claude): how to add it, what Claude can do with it, and "If it goes wrong" (added in this change) | Done |
| 3D Test account | A test account with sample data | Nothing to sign in to. "Community listings don't need a test account" ([Testing](https://claude.com/docs/connectors/building/testing)) | Done |
| 3E Examples | At least three working example prompts | Six, in [Use cases](#4-use-cases) | Done |
| 3F Owns its domain | The connector's address and everything it shows are its own | Everything is on `pixelreel.pro`. The player in the chat may reach only that address | Done |
| 3G, 3H Upkeep | Keep it working; tell Anthropic of big changes | The owner's promise | Needs the owner |
| 4A, 4C, 4D, 4E | No payments, adverts, adult content, or ways round safeguards | None | Done |
| **4B AI media** | No AI-made images, video or audio; text-to-speech named | Every reel is read by an AI voice | **Blocked**: see [The one big problem](#the-one-big-problem-the-voice) |
| MCP App | The player in the chat: style, both light and dark, keyboard, contrast ([Design guidelines](https://claude.com/docs/connectors/building/mcp-apps/design-guidelines)) | The player keeps its own night-sky look in both, rather than Claude's colours. It tells a screen reader what it is doing | Watch: a reviewer may ask |
| App icon | A PNG of 64 to 128 pixels, under 10 KB, inside the connector's own answer | `site/art/icon-128.png` (1 KB), now carried in the server's `icons` (this change) | Done |
| 1F, Terms | No one else's trademarks or IP; never suggest Anthropic endorses it | Pixel art and voices are credited ([pixelreel.pro/credits](https://pixelreel.pro/credits)) | Done |
| Limits | Not set by Anthropic | Each caller 10 reels and 10 videos an hour; everyone on Claude 60 reels an hour between them; 300 reels a day in all ([service.md, Limits](service.md#limits)) | Needs the owner: see below |

**The limits.** Claude calls a connector from Anthropic's own addresses, so Pixel Reel counts
everyone on Claude together: 60 reels an hour between them, and 300 a day for the whole
service. That is fine while people add it by hand. A directory listing could bring many more,
and once the hour's 60 are made, the next person is told to wait. Raising
`PIXELREEL_CLAUDE_PER_HOUR` and `PIXELREEL_REELS_PER_DAY` costs more: each reel is recorded on
the service's own computer, and the critic's look costs about 5 US cents a reel (capped at
`PIXELREEL_CRITIC_PER_DAY`, 100). The owner's call, before publishing.

**Listed in search engines.** The website still asks search engines not to list it
(`PIXELREEL_LISTED` is off) until it is chosen to be listed, though Pixel Reel is open to
everyone. The directory needs the privacy and documentation pages to be public, which they are
(anyone can open them); being listed in search engines is not asked for.

## The form, filled in

Copy each answer into the portal as it is, unless it needs changing.

### 1. Connection

- **Server URL:** `https://pixelreel.pro/mcp`
- **Users connect to different URLs:** No.

### 2. Tools

The portal reads these from the server. Each should show its title and no warning:

| Tool | Title | Kind |
| --- | --- | --- |
| `reel_format` | How to write a pixel reel | Read-only |
| `make_reel` | Make a pixel reel | Write |
| `get_reel` | Check on a pixel reel | Read-only |
| `get_reel_video` | Get a pixel reel as a video | Write |
| `delete_reel` | Delete a pixel reel | Write, destructive |

If any is flagged, stop and fix it in `service/mcp.mjs` first.

### 3. Listing

- **Server name** (100 characters at most): `Pixel Reel`. If the portal says the name is taken, use
  `Pixelreel Pro`. A look at [claude.com/connectors](https://claude.com/connectors) on 29
  November 2026 found no "Pixel Reel" or "Pixelreel", but only part of its list of 1,229 could
  be read.
- **One-liner** (200 at most; this is 128):

  > Turns anything wordy into a short pixel-art cartoon, read aloud by a warm narrator: for anyone who would rather watch than read.

- **Description** (2,000 at most; this is about 1,150):

  > Pixel Reel turns something wordy into a short pixel-art explainer that plays like a little cartoon, read aloud by a warm British storyteller. It is made for people who would rather watch than read, and dyslexic readers first.
  >
  > Ask Claude for a pixel reel about anything: a letter or a bill, a document or a web page, how something works, or what a chat worked out. Claude writes the scenes, one idea at a time, each with a short caption, a picture and a line or two for the storyteller to say. The reel plays right in the chat within seconds, while the rest of the voice is recorded, and it has its own link to send to someone else.
  >
  > Ask for a change ("make the last scene funnier") and only the changed lines are recorded again. Ask for a video to send on WhatsApp. Ask Claude, in the chat where it was made, to delete a reel and it is gone at once, with its recordings. Nobody else can delete it.
  >
  > There is no account and nothing to sign in to. A reel is kept until whoever made it deletes it. Anyone with a reel's link can watch it, so a reel of a letter leaves out names, addresses and account numbers unless asked.
  >
  > Pixel Reel keeps only the reel Claude sends: never the chat, files or anything Claude remembers.

- **Categories** (one to five): Education, Productivity, Creative. (The directory's own filter
  offers these names; pick the nearest the portal offers.)
- **Documentation URL:** `https://pixelreel.pro/claude`
- **Privacy policy URL:** `https://pixelreel.pro/privacy`
- **Support contact:** the owner's support email (to choose).
- **Icon:** `site/art/icon-512.png` (512 by 512 PNG, Reelie on the night sky). Anthropic gives
  no size; if the portal wants something smaller, `site/art/icon-192.png` or
  `site/art/icon-128.png`.
- **URL slug:** `pixel-reel`. It cannot be changed once published.

### 4. Use cases

- **Primary use cases:**
  1. Explain a letter, bill or form: what it says, what to do and by when.
  2. Explain how something works, step by step, in pictures.
  3. Sum up a long document or web page: the few things that matter.
  4. Sum up what a chat worked out and what happens next.
- **What people need first:** nothing. No account, no plan, no setup.
- **Reads, writes or both:** both. It writes reels on Pixel Reel's own service (and deletes them,
  when whoever made them asks), and reads back how a reel is getting on.
- **Example prompts** (policy 3E asks for three; the first four made the pictures below, and the last two are what `make_reel`'s `improves` and `get_reel_video` are for):
  1. "Make me a pixel reel about how to read my gas meter."
  2. "Make me a pixel reel about how a heat pump keeps a house warm."
  3. "Make me a pixel reel of this letter, so my dad can watch it instead of reading it: ..."
     (with a letter pasted in)
  4. "Make me a pixel reel showing how to make a good cup of tea."
  5. "Make the last scene funnier." (after a reel is made)
  6. "Can I have that as a video for WhatsApp?"

### 5. Company

- **Company name:** the owner to give.
- **Website:** `https://pixelreel.pro`
- **Primary contact:** the owner's email. Anthropic writes to it if it needs anything.

### 6. Authentication

- **How users authenticate:** none. Pixel Reel has no accounts. ("none" is supported by
  default: [Authentication](https://claude.com/docs/connectors/building/authentication).)
- **Request headers:** none.

### 7. Data handling

- **The API behind it:** Pixel Reel's own (first party).
- **Personal health data:** no.
- **Sponsored content:** no.

### 8. Test & launch

Confirm every tool was run. The owner can do it in a minute: add `https://pixelreel.pro/mcp`
as a custom connector, then in one chat ask, in turn: "Make me a pixel reel about how to read
my gas meter.", "How is it getting on?", "Can I have it as a video?", "Delete it." That calls
`make_reel` (and usually `reel_format`), `get_reel`, `get_reel_video` and `delete_reel`. Never
put a password or key in the portal: Pixel Reel needs none.

### 9. Compliance

Seven boxes, all needed: directory guidelines, first-party API use, financial transactions, AI
media generation, prompt injection, conversation data collection, and public documentation.
Six are true of Pixel Reel today. **AI media generation is not**, unless Anthropic has said yes
in writing: see [The one big problem](#the-one-big-problem-the-voice).

### 10. Review and submit

Read the portal's warnings. Then submit.

### Also asked for

- **Allowed link URIs:** `https://pixelreel.pro`. The player in the chat opens a reel's own page
  there; with this set, people are not asked to confirm each time.
- **Detail card description** (MCP Apps only; written by the owner, and Anthropic cannot change it):

  > Plays your reel right here in the chat, as soon as the narrator has started reading. Press Play, or open it on its own page to send to someone.

## The pictures for the listing

The player in the chat is an MCP App, so the listing shows a carousel: three to five PNG
pictures, each at least 1,000 pixels wide, cropped to the player alone (no prompt in the
picture), each with the prompt that made it given separately. They are in
[`docs/claude-directory/`](claude-directory/):

| Picture | Prompt to give with it |
| --- | --- |
| `1-gas-meter.png` | Make me a pixel reel about how to read my gas meter. |
| `2-heat-pump.png` | Make me a pixel reel about how a heat pump keeps a house warm. |
| `3-council-tax-letter.png` | Make me a pixel reel of this letter, so my dad can watch it instead of reading it. |
| `4-cup-of-tea.png` | Make me a pixel reel showing how to make a good cup of tea. |

Each reel was written by Claude (Sonnet 5.5) through the connector, from these prompts, on 29
November 2026, and shown in the real in-chat player, framed as a chat does
(`scripts/chat-stand-in.mjs`). They were made on a service with silence for a voice, as a
picture has no sound. To make them again after the player changes:
run a service, ask a real Claude each prompt (see [service.md, What Claude is told](service.md#what-claude-is-told)),
then frame each reel with `scripts/chat-stand-in.mjs` at 1,200 pixels wide and take a picture
part way through a scene. Anthropic offers a Figma template for these
(linked from [Submission](https://claude.com/docs/connectors/building/submission)), which is
optional.

## The steps

For the owner, in order:

1. Decide about the voice ([The one big problem](#the-one-big-problem-the-voice)). If asking
   Anthropic first, send the email and wait for the answer.
2. Choose a support email. Put it in the privacy page's Questions, and approve the privacy and
   terms pages (take out the "Draft" lines). A worker can make that change once the address is
   known.
3. Decide whether to raise the limits for Claude ([Every rule](#every-rule-and-where-pixel-reel-stands)).
4. Make sure the live service runs the newest `main` (`npm run deploy`, docs/deploy.md), so
   the tools and icon the portal reads are the ones described here.
5. Sign in to Claude with a paid plan, and open `https://claude.ai/directory/manage`.
6. Press **Submit new**, then **MCP connector**, and fill in each step from
   [The form, filled in](#the-form-filled-in). Upload the icon and the four pictures with
   their prompts.
7. Submit. Watch the status in the portal. Anthropic emails the primary contact if it needs
   anything.
8. When it says **Approved**, press **Publish**. Do not edit the listing between approval and
   publishing, or it goes back for review.

## After it is listed

From [Managing your listing](https://claude.com/docs/connectors/building/managing-your-listing.md)
and [After publishing](https://claude.com/docs/connectors/building/after-publishing.md):

- Changing a tool needs no new submission: deploy, and the server answers with the new tools.
  Changing the names on the listing, or its display name, waits for a reviewer.
- Tell Anthropic (`mcp-review@anthropic.com`) of any big change: what it does, the tool
  descriptions, what it keeps, or its address. They may review it again.
- The slug never changes.
- The portal shows a health badge and how much it is used (up to a day late).
- `service/mcp.mjs` describes the tools; a change to what Claude is told should still be tried
  with a real session first ([service.md](service.md#what-claude-is-told)).

## Where each fact comes from

Anthropic's own pages, read on 29 November 2026:

- [Submit a connector to the directory](https://claude.com/docs/connectors/building/submission)
- [Review criteria](https://claude.com/docs/connectors/building/review-criteria)
- [Authentication](https://claude.com/docs/connectors/building/authentication)
- [Testing](https://claude.com/docs/connectors/building/testing)
- [Troubleshooting](https://claude.com/docs/connectors/building/troubleshooting)
- [Managing your listing](https://claude.com/docs/connectors/building/managing-your-listing.md)
- [After publishing](https://claude.com/docs/connectors/building/after-publishing.md)
- [MCP Apps: getting started](https://claude.com/docs/connectors/building/mcp-apps/getting-started)
- [MCP Apps: design guidelines](https://claude.com/docs/connectors/building/mcp-apps/design-guidelines)
- [Connectors directory](https://claude.com/docs/connectors/directory)
- [Publish to the directory](https://claude.com/docs/directory/publish)
- [Submission status](https://claude.com/docs/directory/submission-status)
- [Verification](https://claude.com/docs/connectors/verification)
- [Anthropic Software Directory Policy](https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy)
- [Anthropic Software Directory Terms](https://support.claude.com/en/articles/13145338-anthropic-software-directory-terms)
- [The public directory](https://claude.com/connectors)

Pixel Reel's side: [service.md](service.md) (the connector, its tools and limits),
`service/mcp.mjs` (what Claude is told), `site/pages/privacy.md`, `site/pages/terms.md` and
`site/pages/claude.html`.

The Claude Code plugin in `plugins/pixel-reel/` is a different thing, with its own directory
and form ([Submit your plugin](https://claude.com/docs/plugins/submit)); it is not covered here.
