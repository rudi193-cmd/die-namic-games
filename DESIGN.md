# DESIGN: Die-Namic's pages

**A draft, not settled.** Written 2026-12-01 from what the pages already do
and from one conversation. The owner has more to say; nothing here is
decided until he says so. Each line is marked:

- **[said]** the owner's own words or choice
- **[built]** what the pages in `ui/` do today
- **[read]** an agent's reading, to be corrected
- **[open]** not decided

## Settled

- [said] Who keeps score is chosen at the table. A game first asks who has
  the notebook tonight; "the notebook keeps itself" is one of the answers.
  When a person keeps it, they write the scores in and the page checks the
  sums, speaking up only when one is off.
- [said] The front page has four doors: Dice, Cards, Tiles, The table.
  Puzzles are off the front.
- [said] The front page's picture is the owner's to make, from
  `design/front-picture-brief.md`.
- [said] The picture is chosen: `ui/room/shelves.jpg`, "a good enough
  picture", made with Gemini.
- [built] The front page is that picture with the name and the four doors on
  its shadowed wall. Below it the page is the tabletop, each door's boxes
  laid on it, the rest "at the back of the cupboard". The page's wall, table
  and lamp colours are taken from the picture.
- [built] The notebook sits on the table's edge and opens: who is at the
  table, and who keeps score tonight. Kept in the browser. The play pages do
  not read it yet, and the open notebook says so.
- [said] The notebook takes nicknames and initials, not full names: "Anyone
  sitting at the table would remember who those people were." (2026-12-02)
- [said] A nickname at the table is the same kind of thing as a character
  in a story: "Characters in a story, are just nicknames for that character.
  They could even have their own nicknames for their characters." So the
  table's rule, that the record keeps characters and seats and never who sat
  in them, holds the notebook as it is written. (2026-12-02)
- [read] Still an agent's choices on the front page, to be corrected: the
  line "What's coming off the shelf tonight?", the four typefaces (unchanged
  from before), each door's one-line description, and the "still to be made"
  lines naming 10,000, Canasta and a five-dice game.
- [said, 2026-12-01] What the notebook is: "real cards with the notebook
  keeping score. I think that's what the notebook should really be. Rules
  (official and house) and the score keeper."
- [said, 2026-12-01] Hidden hands on a screen: "I do want to do hidden hands
  at some point, but let's focus on what the table would need on all the
  games for the notebook."
- [read] So the games are played with real pieces at the real table, and
  the page's first job is the notebook. Playing a game on the screen is the
  second thing, for when the pieces aren't to hand.
- [said, 2026-12-01] Whose seal: "The device that is keeping score would be
  the one that seals it." Whoever has the notebook tonight, their device
  seals the night's scores. An agent still never seals.
- [built, before today] The notebook is the table's box at home
  (`~/.die-namic/table`, kept by `box/play.py`): the binder holds the rules,
  sealed a section at a time; the record holds what happened; the table's
  own dice are typed in and kept as said. See `box/family-night.md` and
  `boxes/looks/my-table.md`, which were not read before this file was begun.

## Identity

- [said] "I've never been one for conventional design."
- [built] Things, not screens. The front page is a cupboard: box lids
  standing on wooden planks. A play page is a card table under one lamp: the
  header wears the game's lid colour, the felt is that colour darkened.
- [built] Every lid's art is a small toy that does something when poked.
- [read] The side panels on the play pages (thin-bordered boxes, small
  capital headings) are the one part that reads as an app, not a thing.
- [said] The front page as he sees it: "something like the background image
  in UTETY. An image of a stocked game shelves, and then on top, maybe
  simple. Dice. Deck of Cards. Ttrpg..."
- [read] UTETY's is one painted room, full width, warm and lived in (a hall
  of worn desks, a candle, a chalkboard), with a few plain words laid over
  it. So: the shelves become a picture of a real place, and the page on top
  is a few doors named for what you hold, not twenty-two lids.
- [open] Is "everything is a physical thing" the rule?
- [open] One house with rooms (cupboard, table, parchment map), or each game
  its own world with only the frame shared?

## Personality

- [said] The fun wanted is the fun of the UTETY pages, offered as "more about
  vibe than a design choice for this page".
- [read] What that fun is made of, from `apps/utety-chat/web` in the store:
  - The page never admits it is joking. A sober university site, seal and
    Latin and all, about a sentient rotisserie chicken.
  - Deadpan. Absurd things filed like paperwork: "Gerald attends. The Street
    performs."
  - Jokes kept where few people read: the footer, the founding date ("Est.
    1095, one year before Oxford"), one wrong letter ("The Syllabus is
    Mendatory").
  - Mock gravity about small things.
  - The stock template used knowingly: a statistics bar that counts "1
    Sentient Rug".
  - Warmth. The store's VISION.md says the cast "aren't branding. They're
    the interface."
- [built] Die-Namic already talks this way in places: "Poke the lids", "Sit
  down", "saves nothing", "A fact becomes canon only when you seal it."
- [read] So: the house plays it straight, the small print is where the fun
  lives, and the record is the straight man. No wacky visuals.
- [open] Whether the part he likes is the deadpan, the worldbuilding, or
  something not yet named.
- [open] Whether the UTETY cast appears in Die-Namic at all.

## Palette

- [built] No single palette, on purpose. Each box has its own lid colour and
  ink. The constants: chalk for text, wood for shelves, one yellow for "go"
  and for stickers.
- [built] The front page's wall is dark green with a faint stripe; play
  pages sit on near-black.
- [open] Everything.

## Typography

- [built] Bowlby One for lids and titles, Bricolage Grotesque for controls,
  Literata for anything that reads as story, JetBrains Mono for the record's
  commands and small labels.
- [read] None has a written reason yet. The mono small labels are the
  weakest: they are the smallest type on the pages and the hardest to read.
- [open] Everything.

## Mood

- [said] Of the pages as they stand: "it still doesn't feel like a place I'd
  sit my family down in front of. There's no soul to it yet."
- [built] A lit room at night. Fixed dark, with a reason in the source: "a
  lit cupboard in any room."
- [said] What the family plays: "a lot of Carcassone, Dominos, DnD, and when
  my folks are here, 10,000 and Canasta."
- [read] Three generations, then, and every one of the five is a long game
  round a table with a running score somebody keeps.
- [said] Yahtzee too, "forgot about that one".
- [said] Who keeps score: "Score has been done by me, but ... I've started
  throwing the notebook at them" (the kids).
- [said] No running joke or grudge: "just the normal fun tropes that come
  with them."
- [read] The notebook is the thing in the room that matters, and it is
  changing hands. The pages have nothing like it yet.
- [read] No lore to be invented for the family. The fun is the games' own.
- [open] Who is at the table. The README says "family night"; the Table page
  serves a game master with a binder. Those are different pages.

## Dials

- [built] As the pages stand: ENERGY 3 on the front page and 2 on the play
  pages, RHYTHM 2, MOTION 1 (things move only when touched).
- [open] Not declared by the owner.

## For the filter

Two lines antislop needs, so it asks instead of flagging:

- [read] Fiction that is plainly fiction is content, not a fabricated claim.
  What a player relies on stays true: what a game saves, and what the
  "checked" stickers count.
- [read] Em dashes in the owner's own writing are his voice and stay. Agents
  add none of their own.
- [open] Both wait on his yes.
