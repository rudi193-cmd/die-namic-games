"""box/lay_shelf.py: the shelf an osier house reads, laid from where it lives.

What is held here: the three folders are laid, a table's own stories come
instead of the box's when --table names one, a second run writes nothing
that hasn't changed and takes nothing away, and a table with no stories is
refused."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

BOX = Path(__file__).resolve().parents[1] / "box"


def lay(*argv) -> subprocess.CompletedProcess:
    return subprocess.run([sys.executable, BOX / "lay_shelf.py", *map(str, argv)],
                          capture_output=True, text=True, check=False)  # fmt: skip


def test_the_three_folders_are_laid_from_the_box(tmp_path):
    got = lay("--to", tmp_path)
    assert got.returncode == 0, got.stderr
    assert (tmp_path / "stories" / "wasp-nest.md").is_file()
    assert (tmp_path / "worlds" / "lantern-fair.json").is_file()
    assert (tmp_path / "rules" / "play-checkers.md").is_file()
    assert (tmp_path / "binder" / "house-rules.md").is_file()
    assert (tmp_path / "binder" / "monsters" / "clockwork-hound.md").is_file()


def test_a_tables_own_stories_come_when_a_table_is_named(tmp_path):
    table = tmp_path / "table"
    (table / "stories").mkdir(parents=True)
    (table / "worlds").mkdir()
    (table / "pile" / "sessions").mkdir(parents=True)
    (table / "pile" / "our-lines.md").write_text("## Lines\n- spiders\n")
    (table / "pile" / "sessions" / "2026-12-09.md").write_text("The bell rang.\n")
    (table / "stories" / "the-hollow-bell.md").write_text("# The Hollow Bell\n")
    (table / "worlds" / "the-hollow-bell.json").write_text("{}\n")
    shelf = tmp_path / "shelf"
    assert lay("--to", shelf, "--table", table).returncode == 0
    assert (shelf / "stories" / "the-hollow-bell.md").is_file()
    assert not (shelf / "stories" / "wasp-nest.md").exists()
    assert (shelf / "binder" / "our-lines.md").read_text().startswith("## Lines")
    assert (shelf / "binder" / "sessions" / "2026-12-09.md").is_file()
    assert not (shelf / "binder" / "house-rules.md").exists()


def test_a_second_run_writes_only_what_changed_and_takes_nothing_away(tmp_path):
    assert lay("--to", tmp_path).returncode == 0
    (tmp_path / "stories" / "mine.md").write_text("kept\n")
    got = lay("--to", tmp_path)
    assert "laid 0 file(s)" in got.stdout
    assert (tmp_path / "stories" / "mine.md").read_text() == "kept\n"
    (tmp_path / "stories" / "wasp-nest.md").write_text("changed\n")
    assert "laid 1 file(s)" in lay("--to", tmp_path).stdout


def test_a_table_with_no_stories_is_refused_and_a_bad_line_is_two(tmp_path):
    assert lay("--to", tmp_path / "s", "--table", tmp_path / "none").returncode == 1
    bare = tmp_path / "bare"
    (bare / "stories").mkdir(parents=True)
    (bare / "worlds").mkdir()
    assert lay("--to", tmp_path / "s", "--table", bare).returncode == 1  # no pile
    assert lay().returncode == 2
    assert lay("--to").returncode == 2
