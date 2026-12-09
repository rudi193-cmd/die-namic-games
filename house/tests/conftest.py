"""A table's shelf made up here from the repository's own stories, worlds and
rules (every name in them is a character), laid by box/lay_shelf.py,
and the keeper's install from it by osier's runtime. OSIER names osier's git
(house_check sets it)."""

from __future__ import annotations

import json
import os
import subprocess
import sys
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

import pytest

HERE = Path(__file__).resolve().parents[1]
REPO = HERE.parent
OSIER = Path(os.environ.get("OSIER", REPO.parent / "osier"))
sys.path.insert(0, str(OSIER))
import addons  # noqa: E402


def run(*argv, cwd=None) -> subprocess.CompletedProcess:
    return subprocess.run([sys.executable, *map(str, argv)], capture_output=True,
                          text=True, stdin=subprocess.DEVNULL, cwd=cwd)  # fmt: skip


def rt(*argv, cwd=None) -> subprocess.CompletedProcess:
    return run(OSIER / "runtime.py", *argv, cwd=cwd)


def lay_shelf(out: Path) -> Path:
    """The shelf as the house reads it, laid by the repository's own box/lay_shelf.py."""
    got = run(REPO / "box" / "lay_shelf.py", "--to", out)
    assert got.returncode == 0, got.stderr
    return out


@pytest.fixture
def keeper(tmp_path):
    shelf = lay_shelf(tmp_path / "shelf")
    share = addons.WILLOW / "adapters" / "stdlib" / "share" / "share.py"
    key = run(share, "id", "--to", tmp_path / "registrar").stdout.split()[0]
    pol = tmp_path / "policy.json"
    got = run(OSIER / "addons.py", "policy", "--to", pol, "--id", tmp_path / "registrar",
              "--org", "Die-Namic", "--base", HERE / "shelf.json")  # fmt: skip
    assert got.returncode == 0, got.stderr
    box = tmp_path / "installs" / "gm"
    box.parent.mkdir()
    got = rt("start", "--box", box, "--key", tmp_path / "gm.key", "--archive", shelf,
             "--policy", pol, "--registrar", key)  # fmt: skip
    assert got.returncode == 0, got.stderr
    return {"tmp": tmp_path, "shelf": shelf, "box": box, "pol": pol, "key": key}


@pytest.fixture
def server():
    """A stand-in model server on 127.0.0.1, in OpenAI's chat JSON: it
    answers each the same and keeps what it was sent."""
    sent: list[dict] = []

    class Model(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def reply(self, doc: dict) -> None:
            body = json.dumps(doc).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            self.reply({"data": [{"id": "gm-test"}]})

        def do_POST(self):
            n = int(self.headers.get("Content-Length", 0))
            sent.append(json.loads(self.rfile.read(n)))
            text = "Who was there to see the lantern go out?"
            self.reply(
                {"choices": [{"message": {"role": "assistant", "content": text}}]}
            )

    httpd = HTTPServer(("127.0.0.1", 0), Model)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    yield {"url": f"http://127.0.0.1:{httpd.server_port}/v1", "sent": sent}
    httpd.shutdown()
