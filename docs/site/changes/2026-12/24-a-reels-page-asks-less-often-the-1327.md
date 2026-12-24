# A reel's page asks less often the longer it waits

- **While a reel was being made, its page asked how far it had got every second or two, for as long as it took.** A normal reel is ready in under a minute.
  One that was long in coming, in a tab somebody had left open, was asked after 60 times a minute; and with 47 reels in line, each page in line asked 900
  times in its half hour.
- **Now it asks as often as before for the first two minutes of each step, then every 5 seconds, and after ten minutes every 15.** It never stops asking.
  While the voice is being added it keeps to every 2 seconds for ten minutes, as the reel may be playing by then and its next line must not come late
  (`askAgainIn` in `site/js/reels.js`).
- Nothing on the page looks any different. The front page, a finished reel and Your reels were counted too, left open for ten minutes: none asks for anything.
