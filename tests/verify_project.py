#!/usr/bin/env python3
"""
Project integrity & HTTP smoke-test verifier for Aegis of the Spiral (Zero-Build Static PWA/TMA).
Uses Python 3 stdlib only.
"""

from __future__ import annotations

import functools
import http.server
import json
import os
import re
import socketserver
import sys
import threading
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT / "web"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):  # noqa: A002
        pass


def fail(msg: str, errors: list[str]) -> None:
    errors.append(msg)


def check_manifest(errors: list[str]) -> None:
    manifest_path = WEB_DIR / "manifest.webmanifest"
    if not manifest_path.is_file():
        fail("Missing web/manifest.webmanifest", errors)
        return
    try:
        data = json.loads(manifest_path.read_text(encoding="utf-8"))
    except Exception as exc:
        fail(f"Invalid manifest.webmanifest JSON: {exc}", errors)
        return

    for key in ("start_url", "scope"):
        val = data.get(key, "")
        if not val.startswith("./"):
            fail(f"manifest.{key} must be relative ('./...'), got {val!r}", errors)

    for icon in data.get("icons", []):
        src = icon.get("src", "")
        rel = src.removeprefix("./")
        icon_file = WEB_DIR / rel
        if not icon_file.is_file() or icon_file.stat().st_size == 0:
            fail(f"Manifest icon missing or empty: {src}", errors)


def check_sw_precache(errors: list[str]) -> list[str]:
    sw_path = WEB_DIR / "sw.js"
    if not sw_path.is_file():
        fail("Missing web/sw.js", errors)
        return []

    sw_text = sw_path.read_text(encoding="utf-8")
    match = re.search(r"PRECACHE_ASSETS\s*=\s*\[(.*?)\];", sw_text, re.S)
    if not match:
        fail("PRECACHE_ASSETS array not found in web/sw.js", errors)
        return []

    assets = re.findall(r"'([^']+)'|\"([^\"]+)\"", match.group(1))
    listed = [a or b for a, b in assets]

    for item in listed:
        if not item.startswith("./"):
            fail(f"PRECACHE_ASSETS entry must be relative: {item}", errors)
            continue
        if item == "./":
            continue
        target = WEB_DIR / item.removeprefix("./")
        if not target.is_file():
            fail(f"PRECACHE_ASSETS file does not exist: {item}", errors)

    # Every production JS/CSS file under web/js and web/css must be precached
    listed_set = set(listed)
    for folder in ("js", "css"):
        base = WEB_DIR / folder
        if not base.is_dir():
            continue
        for file_path in base.rglob("*"):
            if not file_path.is_file():
                continue
            if file_path.suffix not in (".js", ".css"):
                continue
            rel = "./" + file_path.relative_to(WEB_DIR).as_posix()
            if rel not in listed_set:
                fail(f"Asset missing from PRECACHE_ASSETS in sw.js: {rel}", errors)

    return listed


def check_security_and_html(errors: list[str]) -> None:
    index_path = WEB_DIR / "index.html"
    if not index_path.is_file():
        fail("Missing web/index.html", errors)
        return
    html = index_path.read_text(encoding="utf-8")

    if re.search(r"<script[^>]+telegram\.org/js/telegram-web-app\.js", html, re.I):
        fail("index.html must NOT load telegram-web-app.js synchronously", errors)

    # Check all web source files for hardcoded secrets / GAS URLs / query tokens
    gas_re = re.compile(r"https://script\.google\.com/macros/s/[A-Za-z0-9_-]{20,}/exec")
    query_token_re = re.compile(r"[?&]token=")
    for file_path in WEB_DIR.rglob("*"):
        if not file_path.is_file() or file_path.suffix not in (".html", ".js", ".css"):
            continue
        text = file_path.read_text(encoding="utf-8")
        if gas_re.search(text):
            fail(f"Hardcoded GAS URL found in {file_path.relative_to(ROOT)}", errors)
        if query_token_re.search(text):
            fail(f"Query token pattern found in {file_path.relative_to(ROOT)}", errors)

    # Verify static el('id') / getElementById('id') calls exist in index.html
    html_ids = set(re.findall(r'\bid="([^"]+)"', html))
    app_js = WEB_DIR / "js" / "app.js"
    if app_js.is_file():
        app_text = app_js.read_text(encoding="utf-8")
        referenced = set(re.findall(r"(?:getElementById|\bel)\(\s*['\"]([^'\"]+)['\"]\s*\)", app_text))
        for dom_id in sorted(referenced):
            if dom_id not in html_ids:
                fail(f"DOM id '{dom_id}' referenced in app.js not found in index.html", errors)


def check_esm_imports(errors: list[str]) -> None:
    import_re = re.compile(r"""(?:from|import)\s+['"](\.[^'"]+)['"]""")
    for js_file in WEB_DIR.rglob("*.js"):
        text = js_file.read_text(encoding="utf-8")
        for rel_spec in import_re.findall(text):
            resolved = (js_file.parent / rel_spec).resolve()
            if not resolved.is_file():
                fail(
                    f"Broken ESM import '{rel_spec}' in {js_file.relative_to(ROOT)}",
                    errors,
                )


def run_http_smoke_test(precache: list[str], errors: list[str]) -> None:
    handler = functools.partial(QuietHandler, directory=str(WEB_DIR))
    with socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler) as httpd:
        port = httpd.server_address[1]
        thread = threading.Thread(target=httpd.serve_forever, daemon=True)
        thread.start()
        try:
            opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
            targets = precache + ["./test.html", "./tests/combat-engine.test.js"]
            for item in targets:
                path = "/" if item == "./" else "/" + item.removeprefix("./")
                url = f"http://127.0.0.1:{port}{path}"
                try:
                    with opener.open(url, timeout=5) as res:
                        body = res.read()
                        if res.status != 200 or len(body) == 0:
                            fail(f"HTTP smoke failed for {item}: status={res.status} len={len(body)}", errors)
                except Exception as exc:
                    fail(f"HTTP smoke error for {item}: {exc}", errors)
        finally:
            httpd.shutdown()


def main() -> int:
    errors: list[str] = []
    check_manifest(errors)
    precache = check_sw_precache(errors)
    check_security_and_html(errors)
    check_esm_imports(errors)
    if precache:
        run_http_smoke_test(precache, errors)

    if errors:
        print("VERIFICATION FAILED:")
        for e in errors:
            print(f"  - {e}")
        return 1

    print(f"VERIFICATION OK: manifest, {len(precache)} precached assets, ESM imports, DOM IDs, security & HTTP smoke test passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
