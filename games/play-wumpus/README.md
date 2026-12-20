# play-wumpus

Hunt the Wumpus in a cave of twenty rooms: pits, bats and a crooked arrow, the cave drawn from a seed and every move played again to check.

A willow add-on, and it stays in willow: Die-Namic plays it there, pinned by its files' hashes ([../../willow.pin.json](../../willow.pin.json)). Its card, with everything it does and refuses: [play-wumpus in willow](https://github.com/willow-memory/Willow/tree/7f0e5cf570b5f608d6cfdf86592b1184b3a693d4/adapters/stdlib/play-wumpus).

## Playing it

```
python games/play.py play-wumpus --table DIR play --moves m2,m3,s4-8
python games/play.py play-wumpus --table DIR play --seed "my cave"
python games/play.py play-wumpus --table DIR check
```

On a box laid by `box/open_table.py`, `--table DIR` plays on its record.

You can't see the wumpus, the pits or the bats, only smell, feel and hear them from the next room over. `m5` walks to room 5; `s4-8-12` shoots one of your five arrows through up to five rooms. The game is one row on the record, through the kernel, and `check` plays every game on it again from its own seed.

## Where it came from

Hunt the Wumpus (Gregory Yob, 1973), the rules written fresh in willow. No package was built on: the one on PyPI that is the game is GPL-3.
