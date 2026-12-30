# Search engines are told at every release, and what they answered is kept

- **A release with one check that needed a look told nobody.** On 29 December 2026 one line in the log left 103 changed pages untold until it was done by hand. They are told of what the
  live site really says, whatever version that is, so a release tells them now as soon as the new version answers for itself.
- **What was answered is kept with what was told**: `npm run tell-search -- --log` says when, of which pages, and whether it was 200 (received) or 202 (received, and the key still to be looked at).
  Before, all that was kept was the day of the last one.
