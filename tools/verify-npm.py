"""Exercise each installed tarball in Chromium without reaching a registry."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
import shlex
from pathlib import Path
import subprocess
import tempfile
from threading import Thread

from playwright.sync_api import sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def verify(page, origin, dist, consumer, record, components):
    consumer.mkdir()
    (consumer / "package.json").write_text('{"name":"atlas-consumer","private":true}\n')
    subprocess.run(
        ["npm", "install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund", "--cache", str(consumer.parent / ".npm-cache"),
         str(dist / record["file"])], cwd=consumer, check=True, capture_output=True, text=True,
    )
    installed = consumer / "node_modules" / record["name"]
    manifest = json.loads((installed / "package.json").read_text())
    assert manifest["name"] == record["name"]
    assert manifest["exports"] == record["exports"]
    assert not any(manifest.get(field) for field in ("scripts", "dependencies", "devDependencies"))
    assert {str(f.relative_to(installed)) for f in installed.rglob("*") if f.is_file()} == set(record["files"])
    path = "./node_modules/" + record["name"] + "/"
    imports = {
        record["name"] + (specifier[1:] if specifier != "." else ""): path + target[2:]
        for specifier, target in record["exports"].items()
    }
    tags = ["atlas-" + slug for slug in components]
    script = ["<meta charset=utf-8>", "<script type=importmap>" + json.dumps({"imports": imports}) + "</script>"]
    script += [f"<{tag}></{tag}>" for tag in tags]
    script += ['<script type=module>']
    script += [f"import {json.dumps(name)};" for name in imports]
    script += ['document.body.dataset.ready = "true";', '</script>']
    (consumer / "index.html").write_text("\n".join(script))
    errors = []
    def on_error(error):
        errors.append(str(error))
    page.on("pageerror", on_error)
    page.goto(f"{origin}/{consumer.name}/index.html")
    page.locator('body[data-ready="true"]').wait_for()
    for tag in tags:
        assert page.locator(tag).evaluate("node => Boolean(customElements.get(node.localName) && node.shadowRoot)")
    media_files = [file for file in record["files"] if file.endswith((".webp", ".png", ".svg", ".wav", ".ogg"))]
    invalid = page.evaluate("""async urls => {
      const bad = [];
      for (const url of urls) {
        if (/\\.(webp|png|svg)$/.test(url)) {
          const img = new Image();
          img.src = url;
          try { await img.decode(); if (!img.naturalWidth) bad.push(url); }
          catch { bad.push(url); }
        } else {
          const response = await fetch(url);
          if (!response.ok || (await response.arrayBuffer()).byteLength < 44) bad.push(url);
        }
      }
      return bad;
    }""", [path + file for file in media_files])
    assert not invalid, invalid
    assert not errors, errors
    page.remove_listener("pageerror", on_error)
    print(f"PASS {record['name']}: clean install, {len(tags)} custom elements, {len(media_files)} media files", flush=True)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--dist", type=Path, default=Path(__file__).resolve().parents[1] / "dist/npm")
    args = cli.parse_args()
    dist = args.dist.resolve()
    index = json.loads((dist / "manifest.json").read_text())
    with tempfile.TemporaryDirectory(prefix="atlas-install-") as scratch:
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=scratch))
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(
                    executable_path=os.environ.get("CHROMIUM"),
                    args=["--no-sandbox", "--disable-dev-shm-usage", *shlex.split(os.environ.get("ATLAS_CHROMIUM_ARGS", ""))],
                )
                page = browser.new_page()
                for i, record in enumerate(index["packages"]):
                    components = index["components"] if record["name"].endswith("/signal-atlas-ui") else [record["name"].split("/atlas-")[1]]
                    verify(page, f"http://127.0.0.1:{server.server_port}", dist,
                           Path(scratch) / f"consumer-{i}", record, components)
                browser.close()
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    main()
