"""ui/tables/play-dominoes.js: the picture of the line, drawn by the page's own
code, run in Node. Only the spinner has tiles off its sides: an arm never turns
its corner at a double, so a tile played on a double that isn't the spinner
lies in line with it, and no tile lands on another."""

from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

import pytest

PAGE_JS = Path(__file__).resolve().parents[1] / "ui" / "tables" / "play-dominoes.js"

# the layout and the picture, cut from the page between its own headings
DRAW = r"""
const fs = require("fs"), src = fs.readFileSync(process.argv[1], "utf8");
const cut = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to); if (a < 0 || b < a) throw new Error(`the page has no ${from} before ${to}`); return src.slice(a, b); };
let G = { last: null };
eval(cut("const ARMS", "let G, busy") + cut("const S = 30", "function boardSVG") + `
const drawn = (plays) => {
  const L = newLayout();
  for (const [t, arm] of plays) place(L, t, arm);
  const { tiles } = boardTiles(L), at = { left: 0, right: 0, up: 0, down: 0 };
  const out = [{ arm: "lead", tile: L.lead, x: tiles[0].x, y: tiles[0].y, upright: tiles[0].v, spinner: !!tiles[0].spin, box: rectOf(tiles[0].x, tiles[0].y, tiles[0].v) }];
  L.seq.forEach((arm, k) => { const t = tiles[k + 1]; out.push({ arm, tile: L.arms[arm][at[arm]++], x: t.x, y: t.y, upright: t.v, spinner: !!t.spin, box: rectOf(t.x, t.y, t.v) }); });
  return out;
};
const hands = () => {
  /* whole hands played at random, by a seeded count: any tile that fits, on any arm it fits */
  let s = 12345; const next = (k) => { s = (s * 1103515245 + 12345) % 2147483648; return s % k; };
  const all = [];
  for (let n = 0; n < 300; n++) {
    const bones = []; for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) bones.push([a, b]);
    const L = newLayout(), plays = [];
    const lead = bones.splice(next(bones.length), 1)[0]; place(L, lead, "lead"); plays.push([lead, "lead"]);
    for (;;) {
      const can = []; bones.forEach((t, i) => fitsOf(L, t).forEach((arm) => can.push([i, arm])));
      if (!can.length) break;
      const [i, arm] = can[next(can.length)], t = bones.splice(i, 1)[0];
      place(L, t, arm); plays.push([t, arm]);
    }
    all.push(plays);
  }
  return all;
};
console.log(JSON.stringify(process.argv[2] === "hands" ? hands().map((p) => ({ plays: p, drawn: drawn(p) })) : drawn(JSON.parse(process.argv[2]))));
`);
"""

pytestmark = pytest.mark.skipif(
    shutil.which("node") is None,
    reason="the picture is checked by the page's own code, run in Node",
)


def node(arg: str):
    got = subprocess.run(["node", "-e", DRAW, str(PAGE_JS), arg], capture_output=True, text=True, check=False)  # fmt: skip
    assert got.returncode == 0, got.stderr
    return json.loads(got.stdout)


def off_its_side(double: dict, after: dict) -> bool:
    """`after` hangs off an end of `double`, as only a spinner's arms do."""
    return (
        after["x"] != double["x"]
        if not double["upright"]
        else after["y"] != double["y"]
    )


def test_a_tile_played_on_a_double_that_isnt_the_spinner_lies_in_line_with_it():
    # 6|6 the spinner, the right arm out to 3|3 where its first leg ran long:
    # the 3|1 was drawn off the 3|3's end, as if the 3|3 were a second spinner
    line = node(
        json.dumps(
            [
                [[6, 6], "lead"],
                [[6, 4], "right"],
                [[4, 3], "right"],
                [[3, 3], "right"],
                [[3, 1], "right"],
            ]
        )
    )
    double, after = line[3], line[4]
    assert double["tile"] == [3, 3] and not double["spinner"]
    assert not off_its_side(double, after)
    assert (after["x"], after["y"]) == (double["x"] + 48, double["y"])


def test_a_double_never_turns_the_corner_itself():
    # the fifth tile down, a double where the leg ran long: it lay along the
    # side of the 2|3 before it, and the next tile came off its other side
    line = node(json.dumps([[[6, 6], "lead"], [[6, 4], "right"], [[4, 2], "right"], [[2, 3], "right"], [[3, 3], "right"], [[3, 1], "right"]]))  # fmt: skip
    before, double, after = line[3], line[4], line[5]
    assert double["tile"] == [3, 3] and double["upright"]
    assert before["y"] == double["y"] == after["y"]


def test_over_whole_hands_only_the_spinner_has_tiles_off_its_sides():
    """300 hands played out at random to the last tile that fits. A tile turns
    at a plain double only when the table is too full to do anything else: not
    once in a hand's first 23 tiles, and once in all 300. No tile lands on
    another in a hand's first 17."""
    hands = node("hands")
    assert len(hands) == 300
    doubles, off = 0, []
    for hand in hands:
        tiles = hand["drawn"]
        last: dict[str, dict] = {}
        for n, t in enumerate(tiles[1:], start=2):
            double = last.get(t["arm"])
            if double and double["tile"][0] == double["tile"][1]:
                doubles += 1
                if off_its_side(double, t):
                    off.append(n)
            last[t["arm"]] = t
        for i, a in enumerate(tiles[:17]):
            for b in tiles[i + 1 : 17]:
                wide = min(a["box"][2], b["box"][2]) - max(a["box"][0], b["box"][0])
                tall = min(a["box"][3], b["box"][3]) - max(a["box"][1], b["box"][1])
                assert not (wide > 0.5 and tall > 0.5), (
                    hand["plays"],
                    a["tile"],
                    b["tile"],
                )
    assert doubles > 300
    assert len(off) <= 1 and all(n > 23 for n in off), off
