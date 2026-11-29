"""map-symbols/fetch_symbols.py: the map maker's symbols, fetched and never
committed. Nothing here goes to the network: each test hands the script an
archive made on the spot. An archive is held to the SHA-256 it had when it
was looked at, only plainly named PNGs under the set's own folder come out of
it, each written under its own name, and a set already fetched whole is left.
And the pages' drawing of a symbol (ui/tables/fair-tiles.js, run in Node):
its art in the look's ink when its set was fetched, a ring with its name when
it wasn't, and never a path made from a name that isn't plain."""

from __future__ import annotations

import hashlib
import importlib.util
import io
import json
import shutil
import subprocess
import zipfile
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location(
    "fetch_symbols", ROOT / "map-symbols" / "fetch_symbols.py"
)
fetch = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fetch)

PNG = fetch.PNG + b"not really a picture"


def archive(members: dict[str, bytes]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for name, data in members.items():
            z.writestr(name, data)
    return buf.getvalue()


def a_set(data: bytes, symbols: int) -> dict:
    return {"name": "Test Symbols", "credit": "nobody", "license": "CC0 1.0", "terms": "Said so.", "source": "https://example.invalid/set",
            "inside": "Pack/PNG/", "sha256": hashlib.sha256(data).hexdigest(), "symbols": symbols}  # fmt: skip


MEMBERS = {
    "Pack/PNG/Door1x1.png": PNG,
    "Pack/PNG/castle.png": PNG,
    "Pack/PNG/notes.txt": b"read me",  # not a symbol
    "Pack/PNG/fake.png": b"<svg onload=...>",  # named a PNG, isn't one
    "Pack/PNG/../../../escaped.png": PNG,  # would be written outside its folder
    "Pack/PNG/deep/er.png": PNG,  # a folder inside: not a plain name
    "Pack/Vector/all.svg": b"<svg/>",  # outside the set's folder
    "Elsewhere/Door1x1.png": PNG,
}


def test_only_plainly_named_pngs_under_the_sets_folder_are_kept_each_under_its_own_name(
    tmp_path,
):
    data = archive(MEMBERS)
    meta = fetch.lay("test-set", a_set(data, 2), data, tmp_path / "out")
    assert meta["symbols"] == ["Door1x1", "castle"]
    assert sorted(p.name for p in (tmp_path / "out" / "test-set").iterdir()) == [
        "Door1x1.png",
        "castle.png",
        "set.json",
    ]
    assert [
        p.name for p in tmp_path.rglob("*.png") if p.parent.name != "test-set"
    ] == []
    kept = json.loads((tmp_path / "out" / "test-set" / "set.json").read_text())
    assert (
        kept["license"] == "CC0 1.0"
        and kept["terms"] == "Said so."
        and kept["credit"] == "nobody"
    )
    assert (
        kept["sha256"] == hashlib.sha256(data).hexdigest()
        and kept["source"] == "https://example.invalid/set"
    )


def test_an_archive_that_changed_since_it_was_looked_at_is_refused_and_nothing_of_it_kept(
    tmp_path,
):
    data = archive(MEMBERS)
    s = a_set(data, 2)
    other = archive({**MEMBERS, "Pack/PNG/new.png": PNG})
    with pytest.raises(ValueError, match="has changed since it was looked at"):
        fetch.lay("test-set", s, other, tmp_path / "out")
    assert not (tmp_path / "out").exists()


def test_an_archive_with_a_different_count_of_symbols_is_refused(tmp_path):
    data = archive(MEMBERS)
    with pytest.raises(ValueError, match="holds 2 symbols, not the 3 looked at"):
        fetch.lay("test-set", a_set(data, 3), data, tmp_path / "out")
    assert not (tmp_path / "out").exists()


def test_a_set_fetched_whole_is_left_and_one_with_a_symbol_gone_is_fetched_again(
    tmp_path, monkeypatch, capsys
):
    data = archive(MEMBERS)
    s = a_set(data, 2)
    asked = []
    monkeypatch.setattr(fetch, "SETS", {"test-set": s})
    monkeypatch.setattr(
        fetch, "FETCH", {"test-set": lambda _s: asked.append(1) or data}
    )
    monkeypatch.setattr(fetch, "OUT", tmp_path / "ui" / "map-symbols")
    monkeypatch.setattr(fetch, "HERE", tmp_path / "map-symbols")
    monkeypatch.setattr(fetch, "failed", [])
    assert fetch.main([]) == 0 and len(asked) == 1
    notice = (tmp_path / "ui" / "map-symbols" / "NOTICE.md").read_text()
    assert (
        "Test Symbols (test-set)" in notice
        and "CC0 1.0. Said so." in notice
        and s["sha256"] in notice
    )
    assert fetch.main([]) == 0 and len(asked) == 1, "already here: not asked for again"
    assert "already here" in capsys.readouterr().out
    (tmp_path / "ui" / "map-symbols" / "test-set" / "castle.png").unlink()
    assert fetch.main([]) == 0 and len(asked) == 2


def test_a_set_that_cant_be_fetched_is_said_and_a_name_it_doesnt_know_refused(
    tmp_path, monkeypatch, capsys
):
    def down(_s):
        raise OSError("could not fetch https://example.invalid/set")

    monkeypatch.setattr(fetch, "SETS", {"test-set": a_set(b"", 2)})
    monkeypatch.setattr(fetch, "FETCH", {"test-set": down})
    monkeypatch.setattr(fetch, "OUT", tmp_path / "ui" / "map-symbols")
    monkeypatch.setattr(fetch, "HERE", tmp_path / "map-symbols")
    monkeypatch.setattr(fetch, "failed", [])
    assert fetch.main([]) == 1
    assert "test-set: could not fetch" in capsys.readouterr().err
    assert not (tmp_path / "ui" / "map-symbols" / "NOTICE.md").exists()
    assert fetch.main(["castles"]) == 2
    assert "no set named castles" in capsys.readouterr().err


def test_every_set_is_cc0_says_where_its_terms_are_and_is_pinned():
    assert set(fetch.SETS) == set(fetch.FETCH)
    for key, s in fetch.SETS.items():
        assert s["license"] == "CC0 1.0", key
        assert "CC0" in s["terms"] and s["source"].startswith("https://"), key
        assert len(s["sha256"]) == 64 and int(s["sha256"], 16) >= 0, key


DRAW = r"""
const fs = require("fs"), vm = require("vm");
const ctx = { document: { createElement: () => ({}), head: { append() {} } }, esc: (s) => String(s).replace(/</g, "&lt;"), window: {},
  GAME: { symbolSets: [{ id: "gosbell-dungeon", symbols: ["Chest1x1", "TableLong2x1"] }] } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[1], "utf8") + "\nthis.api = { symbolG, groundG, symbolName, MAP_DEFS, MAP_LOOK, GROUNDS };", ctx);
const { symbolG, groundG, symbolName, MAP_DEFS, MAP_LOOK, GROUNDS } = ctx.api;
console.log(JSON.stringify({
  chest: symbolG({ x: 2, y: 3, set: "gosbell-dungeon", name: "Chest1x1", rot: 1 }, "cellar"),
  long: symbolG({ x: 0, y: 0, set: "gosbell-dungeon", name: "TableLong2x1", rot: 0 }, "fair"),
  unfetched: symbolG({ x: 0, y: 0, set: "kenney-cartography", name: "castle", rot: 0 }, "fair"),
  sly: symbolG({ x: 0, y: 0, set: "../decks", name: "x\" onload=\"y", rot: 0 }, "fair"),
  water: groundG({ x: 1, y: 2, kind: "water" }, "ironworks"),
  names: ["Altar1x1", "StairSpiralCircleDown1x1", "Stairs1x1_01", "treePines"].map(symbolName),
  defs: MAP_DEFS, looks: Object.keys(MAP_LOOK), every: Object.values(MAP_LOOK).every((L) => GROUNDS.every((g) => /^#[0-9a-f]{6}$/.test(L[g])) && L.ink && L.fill),
}));
"""


@pytest.mark.skipif(
    shutil.which("node") is None,
    reason="the drawing is checked by the pages' own code, run in Node",
)
def test_a_symbol_is_drawn_in_the_looks_ink_or_as_a_ring_when_its_art_isnt_here():
    got = subprocess.run(["node", "-e", DRAW, str(ROOT / "ui" / "tables" / "fair-tiles.js")], capture_output=True, text=True, check=False)  # fmt: skip
    assert got.returncode == 0, got.stderr
    d = json.loads(got.stdout)
    assert (
        'href="map-symbols/gosbell-dungeon/Chest1x1.png"' in d["chest"]
        and 'filter="url(#ink-cellar)"' in d["chest"]
    )
    assert 'transform="rotate(90 250 350)"' in d["chest"], (
        "turned about its own square's middle"
    )
    assert 'width="186" height="86"' in d["long"], (
        "a symbol two squares wide runs on from its square"
    )
    assert (
        "<image" not in d["unfetched"]
        and "<circle" in d["unfetched"]
        and "castle" in d["unfetched"]
    )
    assert (
        "<image" not in d["sly"]
        and "href" not in d["sly"]
        and 'onload="' not in d["sly"]
    )
    assert (
        d["water"] == '<rect x="100" y="200" width="100" height="100" fill="#2a617d"/>'
    )
    assert d["names"] == ["altar", "stair spiral circle down", "stairs", "tree pines"]
    assert d["looks"] == ["parchment", "fair", "cellar", "ironworks"] and d["every"]
    assert all(f'<filter id="ink-{k}"' in d["defs"] for k in d["looks"])
