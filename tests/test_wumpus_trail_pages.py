"""ui/tables/play-wumpus.js and play-trail.js: the rules the pages play, run in
Node against the willow add-ons, move for move. The same seed and moves must
tell the same game in the browser and on the record: what each move told, and
how it ended."""

from __future__ import annotations

import importlib.util
import json
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO / "box"))
import willow_pin

TABLES = REPO / "ui" / "tables"
pytestmark = pytest.mark.skipif(
    shutil.which("node") is None, reason="the pages' rules are run in Node"
)

# the stream the pages share (frame.src.html), and each page's rules, cut from
# their own sources between their own headings
RUN = r"""
const fs = require("fs");
const frame = fs.readFileSync(process.argv[1], "utf8"), page = fs.readFileSync(process.argv[2], "utf8");
const cut = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to); if (a < 0 || b < a) throw new Error(`no ${from} before ${to}`); return src.slice(a, b); };
const window = {};
eval(cut(frame, "const SHA_K", "/* oracle-text") + cut(page, "/* ---- the rules ---- */", "/* ---- the page ---- */") + `
const games = JSON.parse(process.argv[3]);
console.log(JSON.stringify(games.map(([seed, moves]) => {
  try { return window.__game(seed, moves); } catch (e) { return { refused: e.message }; }
})));
`.replace("window.__game", process.argv[4]));
"""


def add_on(name: str):
    path = willow_pin.root() / "adapters" / "stdlib" / name / f"{name.replace('-', '_')}.py"
    spec = importlib.util.spec_from_file_location(f"pinned_{name}", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def page_says(js: str, hook: str, games: list):
    got = subprocess.run(["node", "-e", RUN, str(TABLES / "frame.src.html"), str(TABLES / js), json.dumps(games), hook],
                         capture_output=True, text=True, check=False)  # fmt: skip
    assert got.returncode == 0, got.stderr
    return json.loads(got.stdout)


def add_on_says(mod, seed: str, moves: list):
    try:
        return mod.game(mod.seed_of(seed), moves)
    except ValueError as e:
        return {"refused": str(e)}


def wanted(mod, got: dict, keys: tuple) -> dict:
    return got if "refused" in got else {k: got[k] for k in keys}


def test_the_wumpus_page_plays_the_add_ons_game():
    wm = add_on("play-wumpus")
    keys = ("opening", "told", "arrows", "room", "status")
    games = []
    for i in range(60):
        seed = f"cave {i}"
        st, _ = wm.cave(wm.seed_of(seed))
        near = wm.CAVE[st["you"]]
        far = next(r for r in range(1, 21) if r not in near and r != st["you"])
        games += [
            [seed, []],
            [seed, [f"m{near[0]}", f"m{near[1]}"]],
            [seed, [f"s{near[0]}", f"s{near[1]}-{far}", f"s{near[2]}-{near[0]}-{near[1]}"]],
            [seed, [f"s{far}-{near[0]}-{far + 1 if far < 20 else 1}"]],
            [seed, [f"m{far}"]],
        ]
    mine = page_says("play-wumpus.js", "window.__wumpus", games)
    for (seed, moves), got in zip(games, mine):
        want = add_on_says(wm, seed, moves)
        assert ("refused" in got) == ("refused" in want), (seed, moves, got, want)
        if "refused" not in got:
            assert wanted(wm, got, keys) == wanted(wm, want, keys), (seed, moves)
    assert any(g.get("status") == "lost" for g in mine) or any(g.get("arrows", 5) < 5 for g in mine)
    assert len({tuple(map(tuple, g["told"])) for g in mine if "told" in g}) > 20


def test_the_wumpus_page_wins_down_the_tunnels_and_refuses_what_the_add_on_refuses():
    wm = add_on("play-wumpus")
    games = []
    for i in range(40):
        seed = f"hunt {i}"
        st, _ = wm.cave(wm.seed_of(seed))
        path = [st["wumpus"]]
        seen, todo = {st["you"]: None}, [st["you"]]
        while todo:
            x = todo.pop(0)
            for y in wm.CAVE[x]:
                if y not in seen:
                    seen[y] = x
                    todo.append(y)
        path = []
        at = st["wumpus"]
        while at != st["you"]:
            path.append(at)
            at = seen[at]
        games.append([seed, ["s" + "-".join(map(str, path[::-1]))]])
    games += [["x", ["z"]], ["x", ["m0"]], ["x", ["s1-2-1"]], ["x", ["s1-2-3-4-5-6"]], ["x", ["s21"]], ["x", ["m1"] * 201]]
    mine = page_says("play-wumpus.js", "window.__wumpus", games)
    won = 0
    for (seed, moves), got in zip(games, mine):
        want = add_on_says(wm, seed, moves)
        assert ("refused" in got) == ("refused" in want), (seed, moves)
        if "refused" not in got:
            assert got["told"] == want["told"] and got["status"] == want["status"]
            won += got["status"] == "won"
    assert won >= 30


def test_the_trail_page_plays_the_add_ons_game():
    tm = add_on("play-trail")
    keys = ("opening", "told", "status", "day", "miles", "alive", "food", "ammo", "oxen", "cash")
    kit = "buy/oxen=4+food=900+ammo=100+parts=3+medicine=3"
    plans = [
        [], [kit], [kit, "go"], [kit, "go", "hunt", "rest", "rest/bare", "go/grueling/bare"],
        [kit, "go/strenuous/meager", "go/strenuous/meager", "ford", "go", "ferry", "wait"],
        [kit] + ["go/grueling/bare"] * 40, [kit] + ["rest"] * 100, ["buy/food=10", "go"],
        ["buy/oxen=1", "go", "go", "go"], [kit, "hunt", "hunt", "hunt", "hunt", "hunt"],
        ["run"], ["go/fast/filling"], ["buy/food=1+food=2"], ["buy/horses=1"], ["buy/oxen=999"],
    ]
    games = []
    for i in range(40):
        for plan in plans:
            games.append([f"road {i}", plan])
        # a plain player, one who answers each river as it is met, played to its end on the add-on
        seed, moves = f"road {i}", [kit]
        for _ in range(240):
            g = add_on_says(tm, seed, moves)
            if "refused" in g:  # a purchase it couldn't pay for: the game stops there
                moves.pop()
                break
            if g["status"] != "open":
                break
            said = " ".join(g["told"][-1]) if g["told"] else ""
            if "feet deep" in said:
                moves.append("ferry" if int(said.split("It is ")[1].split()[0]) > 4 else "ford")
            elif "store is open" in said:
                moves.append("buy/food=200+ammo=20")
            elif g["food"] < 300 and g["ammo"] > 0:
                moves.append("hunt")
            else:
                moves.append("go")
        games.append([seed, moves])
    mine = page_says("play-trail.js", "window.__trail", games)
    ended = set()
    for (seed, moves), got in zip(games, mine):
        want = add_on_says(tm, seed, moves)
        assert ("refused" in got) == ("refused" in want), (seed, moves, got, want)
        if "refused" not in got:
            assert wanted(tm, got, keys) == wanted(tm, want, keys), (seed, moves)
            ended.add(got["status"])
    assert ended == {"won", "lost", "open"}
