"""fetch_symbols.py: fetch the map maker's symbols from where they live. Python 3.9+.

    python map-symbols/fetch_symbols.py              (every set below)
    python map-symbols/fetch_symbols.py kenney-cartography
    python map-symbols/fetch_symbols.py --list

The art is never committed. This fetches it into ui/map-symbols/ (which git
ignores), one folder a set, each with a set.json saying what it holds, whose
it is and the words its licence was given in, and writes
ui/map-symbols/NOTICE.md for all of them. ui/build.py reads the set.json
files and the map maker offers each set under Symbol; with none fetched, the
map maker says how to fetch them and a map that names a symbol shows a ring
where it goes.

Every set here is CC0, chosen so Die-Namic stays Apache-2.0 compatible
(README.md beside this says why each one is). A set that isn't free to share
never goes in this list.

Each set comes as one archive, held to the SHA-256 it had when it was looked
at: an archive that differs is refused and nothing of it is kept, since art
that changed is art nobody here has seen. Only its symbols are taken out, each
a PNG named in plain letters and digits, written under its own name and
nowhere else. The art is black line on clear ground; the pages colour it.

It is resumable: a set already fetched whole from the same archive is left.

Exit codes: 0 every set fetched; 1 a set could not be fetched or its archive
differs; 2 refused (a set name this doesn't know).
"""

from __future__ import annotations

import hashlib
import http.cookiejar
import io
import json
import re
import sys
import time
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "ui" / "map-symbols"
UA = "die-namic-map-symbols/0.1 (fetches CC0 map symbols for a local game table)"
PNG = b"\x89PNG\r\n\x1a\n"
PLAIN = re.compile(r"[A-Za-z0-9_]+\.png")

SETS = {
    "gosbell-dungeon": {
        "name": "Classic Dungeon Map Symbols",
        "credit": "Mark Gosbell",
        "license": "CC0 1.0",
        "terms": 'Its page lists "Creative Commons Zero v1.0 Universal" and says "CC0. Feel free to attribute these '
        'as created by Mark Gosbell." The archive carries no licence file.',
        "source": "https://markgosbell.itch.io/classic-dungeon-map-symbols",
        "upload": 10815826,  # "Classic Dungeon Map Symbols - High Res.zip"
        "inside": "Classic Dungeon Map Symbols - High Res/",
        "sha256": "76280841cc5b85b24f3770f95c4e7f9dbe09b0ae5c557d3e916a48fe3e699d50",
        "symbols": 86,
    },
    "kenney-cartography": {
        "name": "Cartography Pack",
        "credit": "Kenney (www.kenney.nl)",
        "license": "CC0 1.0",
        "terms": 'License.txt in the archive: "License: (Creative Commons Zero, CC0)".',
        "source": "https://opengameart.org/content/cartography-pack",
        "url": "https://opengameart.org/sites/default/files/cartographypack.zip",
        "inside": "PNG/Retina/",
        "sha256": "5e0c41c70a4bf54fb7607520efda9a1d03a92082e258ec83c6f95c6730b27d85",
        "symbols": 83,
    },
}

failed: list[str] = []


def get(opener, url: str, data: dict | None = None) -> bytes:
    body = urllib.parse.urlencode(data).encode() if data is not None else None
    for i in range(4):
        try:
            req = urllib.request.Request(url, data=body, headers={"User-Agent": UA})
            with opener.open(req, timeout=90) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001 - every failure is retried, then reported
            wait = 20 * (i + 1) if "429" in str(e) else 3 * (i + 1)
            print(f"  retry in {wait}s: {url[:90]} ({e})", file=sys.stderr)
            time.sleep(wait)
    raise OSError(f"could not fetch {url}")


# ── one function a source: the set's archive, as bytes ───────────────────────
def direct(s: dict) -> bytes:
    return get(urllib.request.build_opener(), s["url"])


def itch(s: dict) -> bytes:
    """A free download from an itch.io page, as its own Download button asks
    for it: a download page for this visit, then that page's link to the file."""
    opener = urllib.request.build_opener(
        urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar())
    )
    page = json.loads(get(opener, s["source"] + "/download_url", {}))["url"]
    token = re.search(
        r'name="csrf_token" value="([^"]+)"',
        get(opener, page).decode("utf-8", "replace"),
    )
    if not token:
        raise OSError(f"{s['source']}: its download page has no form to ask with")
    link = json.loads(
        get(
            opener,
            f"{s['source']}/file/{s['upload']}?source=game_download",
            {"csrf_token": token.group(1)},
        )
    )
    if "url" not in link:
        raise OSError(f"{s['source']}: no link to the file ({link})")
    return get(opener, link["url"])


def symbols_in(s: dict, data: bytes) -> dict[str, bytes]:
    """The symbols an archive holds for this set, by file name. Refuses an
    archive that isn't the one looked at."""
    got = hashlib.sha256(data).hexdigest()
    if got != s["sha256"]:
        raise ValueError(
            f"its archive has changed since it was looked at (sha256 {got[:12]}…, expected {s['sha256'][:12]}…)"
        )
    out = {}
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        for m in z.infolist():
            name = m.filename[len(s["inside"]) :]
            if not m.filename.startswith(s["inside"]) or not PLAIN.fullmatch(name):
                continue
            png = z.read(m)
            if png.startswith(PNG):
                out[name] = png
    if len(out) != s["symbols"]:
        raise ValueError(
            f"it holds {len(out)} symbols, not the {s['symbols']} looked at"
        )
    return out


def lay(key: str, s: dict, data: bytes, out: Path) -> dict:
    """Write a set's symbols and its set.json under out/KEY."""
    files = symbols_in(s, data)
    folder = out / key
    folder.mkdir(parents=True, exist_ok=True)
    for name, png in files.items():
        (folder / name).write_bytes(png)
    meta = {"id": key, **{k: s[k] for k in ("name", "credit", "license", "terms", "source", "sha256")},
            "symbols": sorted(n[:-4] for n in files)}  # fmt: skip
    (folder / "set.json").write_text(json.dumps(meta, indent=1) + "\n")
    return meta


def held(key: str, s: dict, out: Path) -> bool:
    """Already fetched whole, from the archive this script names."""
    try:
        meta = json.loads((out / key / "set.json").read_text())
    except (OSError, ValueError):
        return False
    return meta.get("sha256") == s["sha256"] and all((out / key / f"{n}.png").is_file() for n in meta.get("symbols", [])) and len(meta.get("symbols", [])) == s["symbols"]  # fmt: skip


def notice(out: Path) -> None:
    lines = ["# The map symbols in this folder", "",
             "Fetched by map-symbols/fetch_symbols.py; never committed. Every set is CC0.", ""]  # fmt: skip
    for p in sorted(out.glob("*/set.json")):
        d = json.loads(p.read_text())
        lines += [f"## {d['name']} ({d['id']})", "", f"- By: {d['credit']}", f"- Licence: {d['license']}. {d['terms']}",
                  f"- From: {d['source']}", f"- Archive SHA-256: {d['sha256']}", ""]  # fmt: skip
    (out / "NOTICE.md").write_text("\n".join(lines))


FETCH = {"gosbell-dungeon": itch, "kenney-cartography": direct}


def main(argv: list[str]) -> int:
    if "--list" in argv:
        for k, s in SETS.items():
            print(f"{k:20} {s['symbols']:3} symbols  {s['license']}  ({s['source']})")
        return 0
    want = argv or list(SETS)
    unknown = [w for w in want if w not in SETS]
    if unknown:
        print(
            f"refused: no set named {', '.join(unknown)}; --list names them",
            file=sys.stderr,
        )
        return 2
    for key in want:
        s = SETS[key]
        if held(key, s, OUT):
            print(f"{key}: already here, {s['symbols']} symbols")
            continue
        print(f"{key}: fetching into {(OUT / key).relative_to(HERE.parent)}")
        try:
            archive = FETCH[key]
            meta = lay(key, s, archive(s), OUT)
            print(f"{key}: {len(meta['symbols'])} symbols")
        except (OSError, ValueError, KeyError, zipfile.BadZipFile) as e:
            failed.append(f"{key}: {e}")
    if any(OUT.glob("*/set.json")):
        notice(OUT)
    if failed:
        print(f"{len(failed)} not fetched:", file=sys.stderr)
        for f in failed:
            print("  " + f, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
