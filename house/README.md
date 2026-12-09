# Die-Namic: the house

A table's whole shelf as a Willow box on the keeper's own machine: the
stories a night is played from, the worlds they are set in, and the rules of
every game on the shelf and the game master's own binder, mirrored in at start and again at refresh; the game
master's own voice, asking one question a night about what the table made
true; and the keeping a shelf needs to outlast its keeper. It runs on
[osier](https://github.com/rudi193-cmd/osier), by its pin; **there is no
runtime code here**. The game side stays where it is (`box/`, `games/`,
`ui/`); this folder is only the shape osier asks of a house.

| File | What it is |
|---|---|
| [shelf.json](shelf.json) | the base the box runs, what the keeper may add, and the house: the mirror, the voice, the question's job, the questions |
| [personas/game-master.md](personas/game-master.md) | the game master's voice, as a Willow persona card (new here, not taken from an app) |
| [questions.txt](questions.txt) | the question for the night, memoir's format |
| [osier.pin.json](osier.pin.json) | the osier this runs on, by commit |
| [tests/](tests/) | a shelf made up from this repository's stories, worlds, rules and binder: mirrored, refreshed, asked (what it lacks said, an email withheld), a folder that isn't a shelf refused, the table's lines and veils kept, and a night's question |

## The lines

1. **One box per keeper.** The shelf, its box, record and key stay on the
   keeper's own machine; nothing in it leaves (`local-model` included).
2. **Every name is a character.** Nothing about the people at the table is
   kept: the seats are the story's characters, in the record, the answers
   and the night's questions.
3. **Nothing is true at the table until the game master says so.** A
   script or a model may suggest; only the game master's seal makes it so.

What is the shelf's own:

1. **The archive is the whole shelf.** Four folders: `stories/` (markdown,
   as `box/stories`), `worlds/` (JSON, as `box/worlds`), `rules/` (a
   game's README, as `games/play-*/README.md`) and `binder/` (the GM's own
   notes, folders kept: the table's `pile/`, with its lines and veils, or
   `box/binder`), laid by
   [box/lay_shelf.py](../box/lay_shelf.py), from a played table when
   `--table` names one so the stories a family wrote are on it; the box
   mirrors what the folders hold.
2. **The interview is the night's, and the narrator is the game master.**
   The follow-up asks what the table made true and who was there as a
   character; it never names a player. The seats are the story's
   characters, as everywhere in Die-Namic.
3. **Nothing is true until the game master says so.** The voice answers from
   the shelf's lines only, and a model that suggests waits on the seal.

## Running it

    export WILLOW=~/github/Willow OSIER=~/github/osier

    # lay the shelf: stories/, worlds/ and rules/ in a folder you keep
    python box/lay_shelf.py --to ~/shelf --table ~/.die-namic/table
    python $WILLOW/adapters/stdlib/share/share.py id --to ~/shelf-id
    python $OSIER/addons.py policy --to ~/shelf-policy.json --id ~/shelf-id \
        --org "Die-Namic" --base house/shelf.json
    python $OSIER/runtime.py start --box ~/shelf-box/box --key ~/shelf-key/box.key \
        --archive ~/shelf --policy ~/shelf-policy.json --registrar KEY
    python $OSIER/runtime.py refresh --box ~/shelf-box/box    # after a new story
    python $OSIER/runtime.py interview models --box ~/shelf-box/box --to ~/shelf/nights --may local
    python $OSIER/runtime.py interview ask --box ~/shelf-box/box --to ~/shelf/nights

## The check

    WILLOW=~/github/Willow python $OSIER/house_check.py house

## Not yet

- **The osier pin is moved by hand**, after `house_check.py` passes on the
  new commit.
- **The game master's card is a first draft, and too long for a small
  model.** Reviewed 2026-12-09, left open on purpose: the keeper's work is
  with very small models, where a long prompt costs more than it gives.
  Known, not yet changed: the card says "You are the table's game master",
  which puts a model in the GM's chair when it may only suggest; its
  "every roll is honest" line is about records the shelf doesn't hold; it
  and it never says to quote a rule's section and name the game. The fix
  is a shorter card, tried on the small model itself, not a longer one.
  Tried 2026-12-09, and not taken: two shorter cards against this one, on
  Qwen2.5 0.5B, Coder 1.5B and 3B instruct, three shelf questions and
  three follow-ups, the card sent as the system prompt with no
  sentence-check. Neither was better. A set phrase for a gap ("say 'The
  shelf doesn't say.'") leaked into the follow-up, which is the card and
  the interviewer's job together: Coder 1.5B said it to all three, and to
  a dice rule the shelf does hold. "Quote the line you use" had the 3B
  quote the line and answer nothing. Every card let the models make up
  what the stranger wants; only the old one had both the 1.5B and the 3B
  answer the dice question right. A gap is better held by code than by the
  card: `suggest` through a server holds an answer to its cited passages
  with sentence-check, which this trial left out.
- **The voice is shown the table's lines only when they are near.** The
  lines and veils are on the shelf (`binder/our-lines.md`, laid from the
  table's pile) and `lines-veils` holds a part to them, but `suggest` shows
  the model only the passages near the question: a line the question
  doesn't touch isn't in front of it.
- **Decks, maps and the pages.** `decks/`, `map-symbols/` and `ui/` are not
  on the shelf: only what a table reads or plays from is.
