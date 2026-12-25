# A name with a cake in it has no empty box

- **A reel called "Happy birthday Nan" and a cake had an empty box after "Nan" in the picture its link shows, and in its video.** One named in Chinese or Hindi was a whole row of boxes. A tester found it with
  only the letters the live service has: the site's own, and DejaVu's (`Dockerfile`). In a browser the letters come from the visitor's own device, so nobody saw it on the page.
- **Now a little picture is left out of what is drawn on the server**, with the gap it leaves: the link's picture, and the video's titles, words and a payer's own name at its end (`scripts/letters.mjs`). The
  page still has it. A name in writing there are no letters for is "A pixel reel".
- **Names in Polish, Ukrainian, Greek, Arabic, Hebrew, Armenian, Georgian and Vietnamese are drawn as they were.** DejaVu's own list of its letters says it has them.
- **Not covered**: a label with a cake in it inside a drawing, and a caption wholly in Chinese in the video. Letters for those would add about 60 MB to the image.
- Tested by drawing: a card named with a cake is the same picture as one without, and so is every frame of a film. Both tests fail without the change.
