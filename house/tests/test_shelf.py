"""Die-Namic as an osier house: the whole shelf (stories, worlds and rules)
mirrored in, asked, brought up to date after a new story is laid, and the
game master's question for the night."""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from conftest import HERE, OSIER, addons, rt, run  # noqa: E402

SAID = "The table kept the lantern lit, and Oro said no to the stranger."


def served(keeper, question: str) -> list[str]:
    got = rt("ask", "--box", keeper["box"], question)
    assert got.returncode in (0, 42), got.stderr
    return [s["text"] for s in json.loads(got.stdout)["served"]]


def test_the_house_is_signed_in_with_the_game_master(keeper):
    house = json.loads(keeper["pol"].read_text())["house"]
    card = (HERE / "personas" / "game-master.md").read_text()
    assert house["voice"]["text"] == card
    assert house["mirror"]["needs"] == ["stories", "worlds", "rules", "binder"]
    assert "never name a player" in house["interviewer"].lower()
    assert "nothing is true at the table until" in card.lower()


def test_the_whole_shelf_comes_in(keeper):
    mirrored = keeper["box"].with_name("gm-files") / "shelf"
    for part in ("stories", "worlds", "rules", "binder"):
        assert any((mirrored / part).rglob("*.txt")), part
    assert any("lantern" in t.lower() for t in served(keeper, "lantern fair"))
    assert any("wasp" in t.lower() for t in served(keeper, "wasp nest cellar"))


def test_the_game_masters_binder_is_asked_with_its_folders_kept(keeper):
    mirrored = keeper["box"].with_name("gm-files") / "shelf" / "binder"
    assert any((mirrored / "monsters").rglob("*.txt"))
    assert any("hound" in t.lower() for t in served(keeper, "clockwork hound"))


def test_a_story_laid_on_the_shelf_comes_in_at_refresh(keeper):
    (keeper["shelf"] / "stories" / "the-hollow-bell.md").write_text(
        "# The Hollow Bell\n\nThe ferryman rang a bell that made no sound.\n"
    )
    assert not any("ferryman" in t.lower() for t in served(keeper, "ferryman bell"))
    got = rt("refresh", "--box", keeper["box"])
    assert got.returncode == 0, got.stdout + got.stderr
    assert any("ferryman" in t.lower() for t in served(keeper, "ferryman bell"))


def test_what_isnt_a_shelf_is_refused(keeper, tmp_path):
    (tmp_path / "loose").mkdir()
    got = rt("start", "--box", tmp_path / "b", "--key", tmp_path / "k", "--archive",
             tmp_path / "loose", "--policy", keeper["pol"], "--registrar", keeper["key"])  # fmt: skip
    assert got.returncode == 2
    assert "isn't Die-Namic's archive: no stories in it" in got.stderr


def test_ask_says_what_the_shelf_lacks_and_withholds_an_email(keeper):
    (keeper["shelf"] / "binder" / "people" / "innkeeper.md").write_text(
        "# Mags the innkeeper\n\nMags keeps the Lantern Inn. "
        "Letters for her go to mags@example.com.\n"
    )
    assert rt("refresh", "--box", keeper["box"]).returncode == 0
    got = rt("ask", "--box", keeper["box"], "Mags innkeeper zeppelin")
    assert got.returncode == 0, got.stderr
    doc = json.loads(got.stdout)
    note = next(s for s in doc["served"] if "Lantern Inn" in s["text"])
    assert note["lacks"] == ["zeppelin"]
    assert "mags@example.com" not in note["text"] and doc["withheld"] == {"email": 1}


def test_the_tables_lines_come_onto_the_shelf_and_are_kept(keeper):
    """A table's lines and veils (pile/our-lines.md) are laid into binder/ with
    the rest of its pile; on the shelf they are asked like any page, and the
    keeper's own page is what lines-veils holds a part to."""
    page = keeper["shelf"] / "binder" / "our-lines.md"
    page.write_text("# Our lines\n\n## Lines\n\n- spiders\n\n## Veils\n\n- kissing\n")
    assert rt("refresh", "--box", keeper["box"]).returncode == 0
    assert any("spiders" in t for t in served(keeper, "lines veils spiders"))
    got = rt("run", "--box", keeper["box"], "lines-veils", "--page", page, "touches",
             "A spider drops from the beam.")  # fmt: skip
    assert got.returncode == 0, got.stdout + got.stderr
    assert "line  spiders: it doesn't happen" in got.stdout
    got = rt("run", "--box", keeper["box"], "lines-veils", "--page", page, "touches",
             "The lantern gutters out.")  # fmt: skip
    assert got.returncode == 42 and "touches no line and no veil" in got.stdout


def test_the_game_master_asks_the_question_for_the_night(keeper, server):
    box = keeper["box"]
    got = run(OSIER / "addons.py", "add", "local-model", "--box", box, "--policy",
              keeper["pol"], "--registrar", keeper["key"])  # fmt: skip
    assert got.returncode == 42, got.stderr
    kernel = addons.WILLOW / "kernel.py"
    subj = next(w for w in run(kernel, "out", "--box", box).stdout.split()
                if w.startswith("proposal:"))  # fmt: skip
    assert run(kernel, "seal", "--box", box, subj).returncode == 0
    folder = keeper["tmp"] / "nights"
    folder.mkdir()
    got = rt("interview", "models", "--box", box, "--to", folder, "--may", "local")
    assert got.returncode == 0, got.stdout + got.stderr
    got = rt("interview", "ask", "--box", box, "--to", folder)
    assert "What did the table make true tonight" in got.stdout
    got = rt("interview", "answer", "--box", box, "--to", folder, "--text", SAID,
             "--local", server["url"])  # fmt: skip
    assert got.returncode == 0, got.stdout + got.stderr
    assert "would ask next: Who was there to see the lantern go out?" in got.stdout
    system = server["sent"][0]["messages"][0]["content"]
    assert system.startswith("# The Game Master\n")
    assert "never name a player" in system.lower()


def test_the_base_has_a_reason_each_and_no_add_on_twice():
    doc = json.loads((HERE / "shelf.json").read_text())
    for part in ("base", "allow"):
        assert all(r.strip().endswith(".") for r in doc[part].values())
    assert not set(doc["base"]) & set(doc["allow"])
