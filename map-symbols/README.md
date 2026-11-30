# map-symbols: the map maker's symbols, fetched, never committed

The map maker ([`ui/map-maker.html`](../ui/map-maker.html)) lays a map three
ways: the fair's tiles, ground painted a square at a time, and symbols set
down on top: a door, a chest, a castle, a stand of pines. The symbols are
other people's art. When it has been fetched, the map maker offers it under
**Symbol**, and the Table draws it on a world's map.

    python map-symbols/fetch_symbols.py                      # every set below
    python map-symbols/fetch_symbols.py kenney-cartography   # just one
    python map-symbols/fetch_symbols.py --list
    python ui/build.py                                       # then lay the pages again

The art lands in `ui/map-symbols/`, which git ignores, with a `set.json` for
each set and a `NOTICE.md` for all of them. Running it again fetches only
what's missing. With none fetched, the map maker says how to fetch them, and
a map that names a symbol shows a ring with its name where the symbol goes.

## The sets, and why each may be here

Die-Namic is to stay Apache-2.0 compatible, so a set goes in this list only
when its art is CC0 or public domain, as [the decks](../decks/README.md) are
held to.

| Set | Symbols | By | Licence, as its source states it | From |
|---|---|---|---|---|
| `gosbell-dungeon` | 86, top-down, for a dungeon: doors, stairs, traps, furniture | Mark Gosbell | his page lists "Creative Commons Zero v1.0 Universal" and says "CC0. Feel free to attribute these as created by Mark Gosbell."; the archive carries no licence file | markgosbell.itch.io/classic-dungeon-map-symbols |
| `kenney-cartography` | 83, for a countryside: castles, houses, trees, mountains, ships, roads | Kenney (www.kenney.nl) | `License.txt` in the archive: "License: (Creative Commons Zero, CC0)" | opengameart.org/content/cartography-pack |

These two were picked on 2026-11-29 from sets looked at side by side.
Looked at and left out: Gosbell's hand-drawn dungeon assets (isometric, so
they don't sit on a square grid), and the coloured CC0 sets, which are pixel
or rendered art and a different look.

## Held to what was looked at

Each set comes as one archive, and the script holds it to the SHA-256 it had
on the day it was looked at. An archive that differs is refused and nothing
of it is kept: art that changed is art nobody here has seen. To take a new
version, look at it, then change the hash and the count in
`fetch_symbols.py`.

Only the symbols come out of an archive: PNGs with plain names, from the one
folder the set names, each written under its own name in the set's folder.

## Black and white art, coloured by the look

Both sets are black line work on clear ground, and stay that way on disk.
The pages colour them: each of the map maker's looks (the Lantern Fair, the
Clockwork Cellar, the Ironworks, and parchment, brown ink on paper for any
story's map) has an ink and a fill, and a symbol's black
is drawn in the ink and its white in the fill. Gosbell's symbols have white
inside them, so they take both; Kenney's are outline only, so the ground
shows through them. The colours are `MAP_LOOK` in
[`ui/tables/fair-tiles.js`](../ui/tables/fair-tiles.js).

## On a map

A map in `box/maps/` keeps its ground and symbols beside its tiles:

    "ground":  [[3, 0, "floor"], [4, 0, "water"]],
    "symbols": [[3, 0, "gosbell-dungeon", "Chest1x1", 0]],

Ground is floor, wall, water, grass, sand, forest or rock. A symbol is its
square, its set, its name and its turn (0 to 3 quarter turns), one a square.
A symbol can be named as a place, as a square or a well can: `"at": "3,0:s"`.
The map keeps the symbol's name, never its art, so a map made with symbols
can be committed and shared; whoever opens it fetches the art themselves.
