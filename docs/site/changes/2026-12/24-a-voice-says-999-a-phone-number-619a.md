# Peter says 999, a phone number and a sum of money as a person does

- **Figures Peter and the other free voices stumbled over are put in words for them.** "Call 999", "Ring 0800 111 999" and "Pay £212.40" were given to the
  voice as they are written. Peter read phone numbers as a jumble, "2½ tablets" as "two half tablets", lost the minus of -5°C,
  and stopped dead at a sum with pence in it, so that the rest of the line was never said. Now the voice is given "nine
  nine nine" and "two hundred and twelve pounds forty" (`scripts/as-read.mjs`). The words on the screen stay as they were written. Imogen and Speechify's other voices read all of these well, and nothing changes for them.
- **A line cut short is read again**, three times at most (`scripts/pocket_speak.py`).
- **A picture after a figure waits for it to be said.** A line is timed by its letters, and "3,215" was counted as five. Against
  the real times of the words, what comes after a figure arrived 0.69 seconds early on average with Peter and 0.51 with Imogen, and
  0.27 and 0.26 now (`src/figures.js`).
