# The Pixel Reel button for Chrome and Brave

A browser extension: one button in the toolbar. Press it on any web page and Pixel Reel makes
a reel about that page. The reel opens in a new tab beside it, on its own page on
pixelreel.pro, the same page a reel made on the website opens on. It is in `extension/`.

## How listing works, in plain words

To be found in the Chrome Web Store (the shop where Chrome and Brave get extensions), an
extension needs a publisher and a review.

1. **A developer account.** The owner signs in to the Chrome Web Store's Developer Dashboard with a
   Google account, agrees to the developer agreement, and pays a one-time fee of 5 US dollars.
   Google then asks for a contact email (which it checks), and whether Pixel Reel is a trader
   (a business) or not, for the EU's rules. A trader's name, address and phone are shown on
   the listing.
2. **The listing.** The owner uploads the packed extension (a zip file) and fills in its page: the
   name, a description, pictures, a category, a privacy policy link, and a form that says what
   data it handles and why it needs each permission. Everything to paste and upload is ready
   in `extension/store/`.
3. **The review.** Google's reviewers, and their automatic checks, look at the code and the
   listing. Google says most reviews finish within a few days, and some take a few weeks.
   They take longer for a new developer and a new extension (both true here), and for
   extensions that ask to see every website (this one does not). After three weeks, Google
   says to contact developer support.
4. **Publishing.** Once it passes, the owner presses Publish (within 30 days, or it goes back to
   being a draft). Then anyone can install it with one press of "Add to Chrome".

What the reviewers check:

- **One purpose.** It does one thing, said plainly. Here: make a pixel reel about the page.
- **Permissions it truly needs.** The button asks only for `activeTab`: it may see the
  address of the page it is pressed on, and only then. It shows no warning when it is
  installed. It cannot see other tabs, history, or any page it is not pressed on.
- **Data matches the privacy policy.** What the form says the extension collects must match
  what it does and what the privacy policy says. It sends the page's address to Pixel Reel
  and nothing else; the policy (pixelreel.pro/privacy, "The Pixel Reel button for your
  browser") says so.
- **No code from elsewhere.** Everything it runs is in the package. It loads nothing from
  the internet but the answers of pixelreel.pro.
- **An honest listing.** The name, words and pictures match what it does, and it does not
  copy another product's name or look.

Brave installs from the Chrome Web Store, so the one listing covers Chrome and Brave. Updates
go through the same review: change `version` in `extension/manifest.json`, pack it again and
upload it.

## What happens when someone presses it

1. The browser lets the button see the address of the page it was pressed on (activeTab).
2. Its little window shows Reelie with "Making your reel..." and sends the address to
   `POST https://pixelreel.pro/try` as `{ about: <address> }`, exactly as the box on the home page sends
   a link (docs/service.md, "Make it right here"). The page is read from its address, by the service or by Claude, so
   a page behind a sign-in cannot be made into a reel, and nothing of the page itself is sent.
3. The service answers at once with the reel's page. The button opens it in a new tab beside
   the page, with the reel's delete key after the `#` (`/r/<id>#key=...`), and closes. The
   page keeps the key in "Your reels" on that device (`takeKey` in `site/js/mine.js`) and
   takes it out of the address bar, so a copied address does not carry it.
4. The reel's page waits with Reelie while Claude writes it and Peter records it, then plays
   it, as it does for every reel made on the website.

If it cannot make a reel, the window says why in plain words (not a web page; a file on the
computer, such as a PDF opened in the browser, with a button to the box on the home page, which can take it; a page
only on the person's own network, which the website could never read; the website's
own reasons, such as too many reels this hour, a video, or a site that will not let Pixel Reel
read it, the last with the button to the box, where its words can be pasted), with Try again only where
trying again may help (no internet, or a fault at Pixel Reel's end).

Where the front door is on and the service asks for an account (`signup`), the button cannot sign anybody in, nor tell
that somebody has (it holds no cookie). It says "Make this one on the Pixel Reel website." and its button opens the box
with the page in it, for a press of Make it (23 Dec 2026). The address goes after the `#` (`/#make=<address>`, `boxWith`
in `extension/ask.js`), so it is not sent anywhere until then, and the box takes only a link so (`handedOver` in
`site/js/notes.js`), in place of any link it held.

The service only takes requests from an extension it knows: its ID must be in
`PIXELREEL_EXTENSIONS`. A web page cannot pretend to be an extension, so this keeps the same
rule as before: no other website can spend Pixel Reel's money. The same per-visitor limits
apply (5 reels an hour, 30 a day between everyone, unless set otherwise).

## Making the package

```sh
npm run extension
```

draws the icons and the store's pictures from Reelie (`site/js/sprites.js`), copies in the
letters (Orange Kid and Lexend, with their licence), and packs `.extension/pixel-reel-<version>.zip`
for the store. The drawn files in `extension/` are committed; run it again after changing
Reelie, the letters or the manifest. `test/extension.test.js` checks the letters match the
site's, that every file the manifest names is there, and that it asks for no permission but
`activeTab`.

## Trying it on this computer

1. `npm run extension -- --site http://localhost:8787` makes `.extension/dev/`, a copy that
   asks a service on this computer instead of pixelreel.pro.
2. In Chrome or Brave, open `chrome://extensions` (Brave: `brave://extensions`), switch on
   Developer mode, press "Load unpacked" and choose `.extension/dev/`. Note the ID it shows.
3. Run the service with Make it right here on and that ID:
   `PIXELREEL_TRY=1 PIXELREEL_EXTENSIONS=<id> npm run service` (it costs a few cents a reel:
   docs/service.md). Pin the button, open any web page and press it.

An unpacked extension's ID comes from the folder it is loaded from, so it stays the same as
long as the folder does.

## Submitting it: the steps

Nothing here has been done yet: no account, no payment, no upload.

1. **Check the name.** Search the Chrome Web Store for "Pixel Reel". The name is "Pixel Reel"
   (29 Nov 2026); if an extension of that name is already there, use "Pixelreel Pro"
   instead: change `name` and `short_name` in `extension/manifest.json`, the name in
   `extension/store/listing.md`, and run `npm run extension` again.
2. **Register.** Go to https://chrome.google.com/webstore/devconsole, sign in with the Google
   account Pixel Reel should belong to, accept the agreement and pay the 5 dollar fee. Fill
   in the account page: publisher name "Pixel Reel", a contact email (verify it from the
   email Google sends), and the trader declaration.
3. **Pack it.** In a checkout of main: `npm ci && npm run extension`. The file to upload is
   `.extension/pixel-reel-0.1.0.zip`.
4. **Upload it.** In the dashboard press "New item" and choose the zip. Google gives it its
   ID now (32 letters, shown on the item's page and in its address).
5. **Let the service take it.** Before submitting, give the live service that ID, or the
   button will be turned away once it is published:
   `npm run deploy -- --update-env-vars PIXELREEL_EXTENSIONS=<the ID>` (docs/deploy.md).
   Check with a request that pretends to come from it:
   `curl -s -o /dev/null -w '%{http_code}\n' -X OPTIONS -H 'origin: chrome-extension://<the ID>' https://pixelreel.pro/try`
   should print 204.
6. **Store listing tab.** Paste the words from `extension/store/listing.md`; category
   "Education" (or "Productivity"); language English. Upload the pictures from
   `extension/store/`: the three `screenshot-*.png` (1280 x 800), `promo-small.png` (the
   440 x 280 small promo tile) and, if wanted, `promo-marquee.png` (1400 x 560). The 128 icon
   comes from the package. Homepage: https://pixelreel.pro. Support: the contact address of
   the privacy page, once it has one.
7. **Privacy tab.** Paste the single purpose and the `activeTab` justification from
   `extension/store/listing.md`. "Are you using remote code?" No. Data usage: tick "Web
   history" (the address of the page it is pressed on), and tick all three statements (not
   sold, not used for anything unrelated to making the reel, not used for credit). Privacy
   policy: https://pixelreel.pro/privacy. That page is still marked as a draft with no
   contact address: finish it first, as reviewers read it.
8. **Distribution tab.** Public, all regions, free.
9. **Submit for review.** Then wait for Google's email. Once it passes, press Publish.
10. **Link to it.** Once it is live, the website could say so (a line on the home page
    with the store link). That is a change to the site, for another day.

## Not done, on purpose

- Firefox: it would need a few changes (its own manifest keys and add-on site, Mozilla's
  review), and the service to accept `moz-extension://` addresses.
- The reel is in English, read by Peter. Choosing a language or narrator would need a small
  settings page, and the service to say which it offers.
