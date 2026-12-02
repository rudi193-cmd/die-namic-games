# antislop audit 001: follow-up, 2026-12-02

What was fixed of [audit 001](audit-001-2026-12-01.md), on the owner's word
of 2026-12-02: "Do the twelve, and discard the em dashes." The twelve are
1, 2, 5, 7, 8, 9, 10, 13, 14, 17, 22 and 26. Numbers not named were not
touched.

Each fix was measured after, the way the audit measured before: every page
rebuilt and loaded in headless Chromium at 375 and 1280 wide.

## Fixed

| # | Finding | What changed | Before | After |
|---|---|---|---|---|
| 1 | Tarot overflows a phone | The cards are sized from the screen, three abreast at most, and wrap | page 389 wide at 375 | 375; cards 92px on a phone, 112px on a desktop |
| 2 | Map Maker's save panel spills | A panel's contents can no longer widen it; the JSON scrolls in its own box | 24px past the panel | inside it, at both widths |
| 5 | Header text on the lighter lids | The header wears the lid's colour 26% deeper, and its text is no longer faded | Dice 2.76, Crazy Eights 2.79, Catgrid 3.20, The Table 3.62 | none under 4.5 on any page |
| 7 | Faint notes on the felt | One grey, lightened (`--chalk-faint`), and the seat that isn't one is no longer faded | 3.9 to 4.38; 3.18 | 5.15 or better on every felt |
| 8 | Tap targets under 44px | The back link, toggles, buttons, zoom controls, fields, the record's summary, dominoes' tiles, and the lids' titles and "Open" | 17 to 40px | none under 44px on any page |
| 9 | Fields with no visible label | A label you can see on each: The Table's question, its three offer fields, Map Maker's four, the Horoscope lid's name | 8 hidden, 1 with no name | none |
| 10 | "five worlds", "5 worlds" typed in | Both counted from the worlds the page holds | 5 against 6 | 6 and 6 |
| 13 | Tarot ignores reduced motion | The flip has no transition when the setting asks for none | 7 elements still moving | 0 |
| 14 | Cursors | Disabled buttons show not-allowed; selects show a pointer | default on both | as said |
| 17 | "Ask" with nothing typed | It says: "Type a question first: a name, a rule, a thing in the binder." | nothing | that line |
| 22 | The Table's Offers selects unstyled | Dressed as Map Maker's are, one class for both | browser grey, 19px | the page's own, 44px |
| 26 | The box dialog uses `100vh` | `100dvh` | | |

Finding 16, on the owner's word the same day ("take them out please"):

- The three world titles now read "Aetheris: The Waking Tide", "Hasbeen:
  Late Shift" and "Ironworks: Last Pour", in `box/worlds/` and
  `the-table/worlds/`, and in the three tests that name them.
- The one mark that was the page's own, the empty tally in Dominoes, is a
  middle dot.
- The em dashes inside those worlds' own telling (their scenes and beats)
  were not asked about and are as written.

## The keyboard, findings 3 and 4

On the owner's word of 2026-12-02: "Yes, do the keyboard ones."

| # | Finding | What changed | Checked by keys alone |
|---|---|---|---|
| 4 | Lantern Fair and Map Maker can't be played by keyboard | The board every tile game shares takes focus and shows a marker: arrows move it a square (a quarter of one with Shift, for a place inside a tile), Enter or Space taps where it stands, plus and minus zoom, and the view follows it | A whole turn of Lantern Fair: a tile laid, a piece set on it, North's reply, the turn back. Ground painted in Map Maker |
| 4 | Life's canvas is click-only | Paused, the board takes focus: arrows move a marker a cell, Enter or Space turns it on or off, and the keys stay with the board as it is drawn anew | 77 cells to 78 to 79, focus kept |
| 3 | The lid toys are mouse-only | A toy that takes a tap takes Enter or Space. The cat grid moves a marker with the arrows instead | 19 of the 20 toys; the twentieth, the horoscope, is a field you type in and always was reachable |

Three lids (Dominoes, Lantern Fair, Map Maker) have no toy to reach:
finding 21, still open.

What the keyboard check does not show:

- It was Chromium driven by a script, not a person and not a screen reader.
  The board says where the marker is ("square 2, 1") through a live
  region; how that reads aloud was not heard.
- Setting a piece in Lantern Fair means walking the marker onto the piece's
  spot in quarter steps. It works, and it is slower than a tap.
- One of three scripted turns of Lantern Fair did not finish: the script
  only tried the four spots round the first tile, and that game's tile fit
  none of them. The same would stop a mouse.

One fault made on the way: Life's board is drawn anew on every change, and
taking the old one away blurred it, which redrew it again and threw an
error. Caught by the first keys-only run; the blur now waits to see whether
the keys really left.

## Not done, and why

- **6, small print on the lids.** Still failing on ten pairings (the Dice
  lid 2.76, the Quiz lid 2.98). Not in the twelve; it waits on the front
  page being redone.

## One fix that was wrong first

Tarot's cards were first sized as a share of their row. A drawn card sits
in a wrapper of its own, so the share was of nothing and the cards came out
22px wide. Caught by clicking through a draw at phone width; sized from the
screen instead.

## Checked

- All 13 pages at both widths: no horizontal overflow, no console errors,
  no control under 44px, no field without a visible label, no text under
  4.5:1 outside finding 6.
- Die-Namic's own tests: 368 pass, 1 skipped.
- the-table's `tests/test_stream.py`, one of the three tests changed, could
  not be run here: it needs a willow-bot checkout the session doesn't have,
  and failed to load before the change too. Its one changed line is the
  title, as the world file now has it.
- What is served: no secret, no personal number, and no outside address but
  the fonts and the links to willow's cards.

Not checked: a real phone, a screen reader, and 200% zoom, as before.

## Still open

6, 12, 15, 18, 19, 20, 21, 24, 25.
Closed by the new front page on 2026-12-01: 11 and 23.
