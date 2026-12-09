"""lay_shelf.py: the shelf an osier house reads, laid from where it lives. Python 3.9+.

    python box/lay_shelf.py --to SHELF [--table DIR]

SHELF gets three folders, the ones house/shelf.json mirrors in:

    stories/   the table's stories (markdown), or this repository's box/stories
    worlds/    the table's worlds (JSON), or this repository's box/worlds
    rules/     each game's README, as games/play-*/README.md, named for its game

With --table, stories/ and worlds/ come from a table `open_table.py` laid
(the stories a family wrote with write.py are there); without it, from the
box's own. It copies, never moves, and a second run brings what changed and
leaves anything else already in SHELF alone. It reads files, writes none of
the table's, seals nothing and touches no key.

Exit codes: 0 laid; 1 a folder asked for isn't there; 2 a bad command line.
"""

from __future__ import annotations

import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
GAMES = HERE.parent / "games"


def lay(src: Path, dst: Path, pattern: str) -> int:
    """Copy each file matching `pattern` in src to dst when it is new or has
    changed; returns how many were written."""
    dst.mkdir(parents=True, exist_ok=True)
    n = 0
    for f in sorted(src.glob(pattern)):
        to = dst / f.name
        if not to.exists() or to.read_bytes() != f.read_bytes():
            shutil.copyfile(f, to)
            n += 1
    return n


def cmd_lay(shelf: Path, table: Path | None) -> int:
    stories, worlds = (table / "stories", table / "worlds") if table else (HERE / "stories", HERE / "worlds")  # fmt: skip
    for need in (stories, worlds):
        if not need.is_dir():
            print(f"lay_shelf: no folder {need}", file=sys.stderr)
            return 1
    n = lay(stories, shelf / "stories", "*.md") + lay(
        worlds, shelf / "worlds", "*.json"
    )
    (shelf / "rules").mkdir(parents=True, exist_ok=True)
    for game in sorted(GAMES.glob("play-*/README.md")):
        to = shelf / "rules" / f"{game.parent.name}.md"
        if not to.exists() or to.read_bytes() != game.read_bytes():
            shutil.copyfile(game, to)
            n += 1
    print(f"laid {n} file(s) in {shelf}: stories/, worlds/, rules/")
    return 0


def main(argv: list[str]) -> int:
    opts = {"--to": None, "--table": None}
    it = iter(argv)
    for a in it:
        if a not in opts or opts[a] is not None:
            print(__doc__, file=sys.stderr)
            return 2
        opts[a] = next(it, None)
        if opts[a] is None:
            print(__doc__, file=sys.stderr)
            return 2
    if opts["--to"] is None:
        print(__doc__, file=sys.stderr)
        return 2
    table = Path(opts["--table"]) if opts["--table"] else None
    return cmd_lay(Path(opts["--to"]), table)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
