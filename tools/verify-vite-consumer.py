"""Verify that production bundles keep packaged artwork and sound under a site subpath."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dist", required=True, type=Path, help="Output of tools/pack-npm.py")
    parser.add_argument("--vite", required=True, type=Path, help="Path to Vite's installed bin/vite.js")
    args = parser.parse_args()
    dist, vite = args.dist.resolve(), args.vite.resolve()
    manifest = json.loads((dist / "manifest.json").read_text())
    packages = {entry["name"]: entry["file"] for entry in manifest["packages"]}
    case_names = {
        "single": ("@brajesh31-dev/atlas-location-finder", "@brajesh31-dev/atlas-location-finder"),
        "umbrella": ("@brajesh31-dev/signal-atlas-ui", "@brajesh31-dev/signal-atlas-ui/location-finder"),
    }
    with tempfile.TemporaryDirectory(prefix="atlas-vite-") as temp:
        root = Path(temp)
        serve = root / "published"
        for case, (package, entry) in case_names.items():
            project = root / case
            project.mkdir()
            (project / "package.json").write_text('{"name":"atlas-fixture","private":true,"type":"module"}\n')
            subprocess.run(["npm", "install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund",
                            "--cache", str(root / "npm-cache"), str(dist / packages[package])],
                           cwd=project, check=True, capture_output=True, text=True)
            (project / "index.html").write_text(
                '<!doctype html><html lang="en"><meta charset="utf-8">'
                '<meta name="viewport" content="width=device-width,initial-scale=1">'
                '<atlas-location-finder survey-demo></atlas-location-finder>'
                '<script type="module" src="/entry.js"></script></html>')
            (project / "entry.js").write_text(
                f"import {json.dumps(entry)};\n"
                "document.querySelector('atlas-location-finder').locations = ["
                "{ id: 'market', code: 'M', name: 'Market', area: 'North', x: 35, y: 35, "
                "detail: 'Use the north entrance.' }];\n")
            subprocess.run(["node", str(vite), "build", f"--base=/atlas/consumer/{case}/",
                            f"--outDir={serve / 'atlas' / 'consumer' / case}"], cwd=project, check=True)
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=serve))
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"),
                    args=["--no-sandbox", "--no-zygote", "--single-process", "--disable-dev-shm-usage"])
                page = browser.new_page(viewport={"width": 940, "height": 820})
                page.add_init_script("""
                    window.clipState = 'unplayed';
                    const play = HTMLMediaElement.prototype.play;
                    HTMLMediaElement.prototype.play = function () {
                      return play.call(this).then(
                        () => { window.clipState = 'played'; },
                        err => { window.clipState = 'rejected'; throw err; });
                    };
                """)
                for case in case_names:
                    http_errors, page_errors = [], []
                    def on_response(response):
                        if response.status >= 400:
                            http_errors.append((response.status, response.url))
                    def on_error(error):
                        page_errors.append(str(error))
                    page.on("response", on_response)
                    page.on("pageerror", on_error)
                    page.goto(f"http://127.0.0.1:{server.server_port}/atlas/consumer/{case}/")
                    host = page.locator("atlas-location-finder")
                    img = host.locator(".map-image")
                    assert img.evaluate("async im=>{await im.decode();return im.naturalWidth>0}"), case
                    sound = host.locator(".sound")
                    if sound.get_attribute("aria-pressed") == "false":
                        sound.click()
                    host.get_by_role("button", name="Market map marker").click()
                    expect(host.get_by_text("Use the north entrance.", exact=True)).to_be_visible()
                    page.wait_for_function("window.clipState !== 'unplayed'")
                    assert page.evaluate("window.clipState") == "played", case
                    assert not http_errors and not page_errors, (case,http_errors,page_errors)
                    page.remove_listener("response", on_response)
                    page.remove_listener("pageerror", on_error)
                    print(f"PASS {case}: production subpath, packaged survey art, confirmed playable audio", flush=True)
                browser.close()
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    main()
