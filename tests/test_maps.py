"""box/maps: the towns laid with the map maker, one a world, each held to the
tiles the pages draw (ui/tables/fair-tiles.js, read by Node as the pages read
it): every tile one the fair has, one a spot, and every named place on a tile
that has that kind of place, no name twice. Its edges need not match and it
need not be in one piece: those are the tile game's rules, not a map's. Its
ground is of the kinds the pages colour, and its symbols are one a square,
turned 0 to 3, each from a set map-symbols/fetch_symbols.py fetches; the art
itself is never here, so a symbol is held to its name only. A symbol can be
a named place. A map names its world, which is in box/worlds/."""

from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
MAPS = sorted((ROOT / "box" / "maps").glob("*.json"))
TILES_JS = ROOT / "ui" / "tables" / "fair-tiles.js"

CHECK = r"""
const fs = require("fs"), vm = require("vm");
const ctx = { document: { createElement: () => ({}), head: { append() {} } }, esc: (s) => s, window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[1], "utf8") + "\nthis.api = { T, key, mapTiles, mapSymbols, placeAt, GROUNDS };", ctx);
const { T, key, mapTiles, mapSymbols, placeAt, GROUNDS } = ctx.api;
const out = [];
for (const path of process.argv.slice(2)) {
  const m = JSON.parse(fs.readFileSync(path, "utf8")), why = [];
  const seen = new Set();
  for (const [x, y, id, rot] of m.tiles) {
    if (!T[id]) why.push(`${x},${y}: ${id} isn't one of the fair's tiles`);
    if (![0, 1, 2, 3].includes(rot)) why.push(`${x},${y}: its turn is 0 to 3`);
    if (seen.has(key(x, y))) why.push(`${x},${y}: two tiles on one spot`);
    seen.add(key(x, y));
  }
  const tiles = mapTiles({ ...m, tiles: m.tiles.filter((t) => T[t[2]]) });
  for (const [x, y, kind] of m.ground || []) if (!GROUNDS.includes(kind)) why.push(`${x},${y}: ${kind} isn't a kind of ground`);
  const marked = new Set();
  for (const [x, y, set, name, rot] of m.symbols || []) {
    if (!/^[a-z0-9-]+$/.test(set) || !/^[A-Za-z0-9_]+$/.test(name)) why.push(`${x},${y}: ${set}/${name} isn't a symbol's name`);
    if (![0, 1, 2, 3].includes(rot)) why.push(`${x},${y}: its symbol's turn is 0 to 3`);
    if (marked.has(key(x, y))) why.push(`${x},${y}: two symbols on one square`);
    marked.add(key(x, y));
  }
  const names = new Set();
  for (const p of m.places) {
    if (!placeAt(tiles, p.at, mapSymbols(m))) why.push(`${p.name}: nothing at ${p.at} can be named`);
    if (names.has(p.name.toLowerCase())) why.push(`${p.name}: named twice`);
    names.add(p.name.toLowerCase());
  }
  out.push({ path, why });
}
console.log(JSON.stringify(out));
"""

pytestmark = pytest.mark.skipif(shutil.which("node") is None, reason="the maps are checked by the pages' own tile code, run in Node")


def checked(*paths: Path) -> list[dict]:
    got = subprocess.run(["node", "-e", CHECK, str(TILES_JS), *map(str, paths)], capture_output=True, text=True, check=False)  # fmt: skip
    assert got.returncode == 0, got.stderr
    return json.loads(got.stdout)


WORLDS = {w["id"]: w for w in (json.loads(p.read_text()) for p in (ROOT / "box" / "worlds").glob("*.json"))}
SETS = ("fair", "cellar", "ironworks", "parchment")


def test_there_is_a_map_and_each_names_a_world_in_the_box():
    assert MAPS, "box/maps holds the Lantern Fair's map at least"
    for p in MAPS:
        m = json.loads(p.read_text())
        assert p.stem == m["world"] and m["world"] in WORLDS, p.name
        assert m.get("set", "fair") in SETS, p.name


@pytest.mark.parametrize("path", MAPS, ids=lambda p: p.stem)
def test_every_map_holds_to_the_tiles(path):
    assert checked(path)[0]["why"] == []


@pytest.mark.parametrize("path", MAPS, ids=lambda p: p.stem)
def test_a_worlds_map_has_the_worlds_places_on_it(path):
    m = json.loads(path.read_text())
    assert {p["name"] for p in WORLDS[m["world"]]["places"]} <= {p["name"] for p in m["places"]}


def test_the_cellar_and_the_ironworks_are_mapped_in_their_own_look():
    looks = {json.loads(p.read_text())["world"]: json.loads(p.read_text()).get("set", "fair") for p in MAPS}
    assert looks == {"lantern-fair": "fair", "clockwork-cellar": "cellar", "ironworks-last-pour": "ironworks"}


def test_a_map_that_doesnt_hold_is_named_by_what_is_wrong(tmp_path):
    good = json.loads(MAPS[0].read_text())
    bad = {**good, "tiles": [*good["tiles"], [99, 99, "lane", 0], [good["tiles"][0][0], good["tiles"][0][1], "castle", 0]],
           "places": [*good["places"], {"name": good["places"][0]["name"].upper(), "at": "0,0:nowhere"}]}  # fmt: skip
    path = tmp_path / "bad.json"
    path.write_text(json.dumps(bad))
    why = " | ".join(checked(path)[0]["why"])
    assert "castle isn't one of the fair's tiles" in why and "two tiles on one spot" in why
    assert "aren't joined" not in why and "named twice" in why and "can be named" in why


def test_a_map_is_not_the_tile_game_its_edges_need_not_match_nor_its_tiles_touch(tmp_path):
    # a lane laid across the foot of a canal, and a well off on its own: the tile game refuses both, a map keeps them
    path = tmp_path / "odd.json"
    path.write_text(json.dumps({"world": "lantern-fair", "seed": "", "tiles": [[0, 0, "canal", 0], [1, 0, "canal", 0], [0, 1, "lane", 1], [7, -4, "well", 0]], "places": []}))  # fmt: skip
    assert checked(path)[0]["why"] == []


def test_a_map_holds_ground_and_symbols_and_a_symbol_can_be_a_named_place(tmp_path):
    good = {"world": "lantern-fair", "seed": "", "tiles": [[0, 0, "start", 0]],
            "ground": [[3, 0, "floor"], [4, 0, "water"]],
            "symbols": [[3, 0, "gosbell-dungeon", "Chest1x1", 0], [9, 9, "kenney-cartography", "castle", 3]],
            "places": [{"name": "The strongroom", "at": "3,0:s"}]}  # fmt: skip
    path = tmp_path / "room.json"
    path.write_text(json.dumps(good))
    assert checked(path)[0]["why"] == []
    bad = {**good, "ground": [[3, 0, "lava"]],
           "symbols": [*good["symbols"], [3, 0, "gosbell-dungeon", "Bed1x1", 4], [5, 5, "../decks", "x/y", 0]],
           "places": [{"name": "Nowhere", "at": "7,7:s"}]}  # fmt: skip
    path.write_text(json.dumps(bad))
    why = " | ".join(checked(path)[0]["why"])
    assert "lava isn't a kind of ground" in why and "its symbol's turn is 0 to 3" in why and "two symbols on one square" in why
    assert "isn't a symbol's name" in why and "Nowhere: nothing at 7,7:s can be named" in why


def test_a_symbol_on_a_box_map_is_from_a_set_the_fetch_script_fetches():
    import importlib.util

    spec = importlib.util.spec_from_file_location("fetch_symbols", ROOT / "map-symbols" / "fetch_symbols.py")
    fetch = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(fetch)
    for p in MAPS:
        for x, y, kind, *_ in json.loads(p.read_text()).get("symbols", []):
            assert kind in fetch.SETS, f"{p.name}: {x},{y} is from {kind}, which fetch_symbols.py doesn't fetch"
