"""verdict.py: what share's `receive` said of a package, in the words a record keeps. Python 3.9+.

    import verdict
    verdict.of("package:ab12…  holds")   # "good"

`share receive` prints whether a package holds ("holds", "holds, but not
for you", "does not hold"; before willow's 79261eb4 it printed "good",
"not-for-you" and "broken"), and writes its `received` row in the old words
either way. The box keeps the row's words, so this reads both, from the end
of the first line, and says "broken" of anything it cannot place: a package
is taken in only on a plain yes.
"""

from __future__ import annotations

TAKEN = {"holds": "good", "good": "good"}


def of(first: str) -> str:
    """The row's word for the first line `share receive` printed."""
    line = first.strip().lower()
    if line.endswith(("does not hold", "broken")):
        return "broken"
    if line.endswith(("but not for you", "not-for-you")):
        return "not-for-you"
    last = line.split()[-1] if line.split() else ""
    return TAKEN.get(last, "broken")
