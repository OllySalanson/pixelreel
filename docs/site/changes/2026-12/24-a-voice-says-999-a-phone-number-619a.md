# A voice says 999, a phone number and a sum of money as a person does

- **Figures a voice stumbled over are put in words for it.** "Call 999", "Ring 0800 111 999" and "Pay £212.40" were given to the
  voice as they are written. Peter read phone numbers as a jumble, "2½ tablets" as "two half tablets", lost the minus of -5°C,
  and now and then stopped dead at a sum of money, so that the rest of the line was never said. Now the voice is given "nine
  nine nine" and "two hundred and twelve pounds forty" (`scripts/as-read.mjs`). The words on the screen stay as they were written.
- **A line cut short is read again**, three times at most (`scripts/pocket_speak.py`).
- **A picture after a figure waits for it to be said.** A line is timed by its letters, and "3,215" was counted as five. Against
  the real times of the words in 24 recordings, what comes after a figure arrived 0.69 seconds early on average, and 0.27 now
  (`src/figures.js`). With no figure in the line it is 0.22, as before.
