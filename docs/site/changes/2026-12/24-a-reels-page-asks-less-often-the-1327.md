# A reel's page asks less often the longer it waits

While a reel is being made, its page asks the service how far it has got, every second or two, and it went on at that pace for as long as it took. A normal reel is ready in under a minute. One that was long in coming, in a tab somebody had left open, was asked after 60 times a minute; and on a busy day, with 47 reels in line, each page in line asked 900 times in its half hour.

Now it asks as often as before for the first two minutes of each step of the making, then every 5 seconds, and after ten minutes every 15. It never stops asking. While the voice is being added it keeps to every 2 seconds for ten minutes, as the reel may be playing by then and its next line must not come late (`askAgainIn` in `site/js/reels.js`).

Nothing on the page looks any different. Every other page (the front one, a finished reel, Your reels) was counted too: ten minutes left open, and none asks for anything.
