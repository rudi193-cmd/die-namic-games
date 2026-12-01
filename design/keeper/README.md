# The keeper, kept here until it can go to willow

A draft of a willow add-on, `score-sheet`: a game's score kept the paper
way, on a card the table wrote and sealed. It knows no game. The card is a
section of a page in the table's binder, sealed as a rule, that says what
each box can hold; the keeper obeys it.

It is not Die-Namic's code and is not run from here. It is kept in this
folder only because willow's branch for this session carries an open pull
request (willow #406) that it isn't part of, and a scratch folder doesn't
outlive a session. When #406 is settled it goes to willow, as
`adapters/stdlib/score-sheet/`, with its card, and this folder is removed.

- `score_sheet.py`: the add-on, as drafted on 2026-12-01.
- `test_score_sheet.py`: its 117 tests, which pass in a willow checkout at
  that path (they find the kernel and the rules add-on from there, so they
  don't run from this folder).

A card, as the keeper reads it:

    ## Toy
    - ones: 0 to 5
    - sixes: 0 to 30 by 6
    - full house: 0 or 25
    - extra: 100 (any number of times)
    - top bonus: 35 when ones and sixes make 20

The family's own card is theirs to write, in their binder, and to seal.
