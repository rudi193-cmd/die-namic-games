"""box/verdict.py: share's `receive` read in either vocabulary, and a line it
can't place is never taken in."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "box"))
import pytest
import verdict


@pytest.mark.parametrize(
    "line, word",
    [
        ("package:ab12  holds", "good"),
        ("package:ab12  good", "good"),
        ("package:ab12  holds, but not for you", "not-for-you"),
        ("package:ab12  not-for-you", "not-for-you"),
        ("package:ab12  does not hold", "broken"),
        ("package:ab12  broken", "broken"),
        ("", "broken"),
        ("package:ab12  perhaps", "broken"),
    ],
)
def test_each_word_share_has_said_reads_as_the_rows_own(line, word):
    assert verdict.of(line) == word
