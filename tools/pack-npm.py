"""Build separate npm tarballs and a dependency-free full-kit tarball; never publish."""
import argparse
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCOPE = "@brajesh31-dev"
KIT = "signal-atlas-ui"
MEDIA = {".webp", ".svg", ".avif", ".png", ".jpg", ".jpeg", ".wav", ".ogg", ".mp3", ".woff2"}


def npm(*args, cwd):
    result = subprocess.run(
        ["npm", *args, "--ignore-scripts", "--no-audit", "--no-fund", "--offline", "--cache", str(cwd.parent / ".npm-cache")],
        cwd=cwd, check=True, capture_output=True, text=True,
    )
    return result.stdout


def inventory():
    parts = {}
    for folder in sorted((ROOT / "kit").iterdir()):
        if not folder.is_dir():
            continue
        slug = folder.name
        if not re.fullmatch(r"[a-z]+(?:-[a-z0-9]+)*", slug):
            raise ValueError(f"Invalid component folder: {slug}")
        entry = folder / f"{slug}.js"
        if not entry.is_file() or entry.is_symlink():
            raise ValueError(f"Missing component module: {entry}")
        tag = f"atlas-{slug}"
        if not re.search(r"customElements\.define\(\s*['\"]" + tag + r"['\"]", entry.read_text()):
            raise ValueError(f"{entry} does not register {tag}")
        assets = []
        for file in sorted(folder.iterdir()):
            if file.suffix.lower() in MEDIA:
                if not file.is_file() or file.is_symlink():
                    raise ValueError(f"Invalid package asset: {file}")
                assets.append(file)
        parts[slug] = (entry, *assets)
    if not parts:
        raise ValueError("No components found")
    return parts


def copy_component(target, sources):
    target.mkdir(parents=True, exist_ok=True)
    for source in sources:
        shutil.copyfile(source, target / source.name)
    return sorted(file.name for file in sources)


def pack(source, output, version, name, summary, entry, files, parts=None):
    exports = {".": "./" + entry}
    if parts is not None:
        exports.update({f"./{slug}": f"./kit/{slug}/{slug}.js" for slug in parts})
    full_name = f"{SCOPE}/{name}"
    metadata = {
        "name": full_name, "version": version, "description": summary,
        "author": "Brajesh Kumar", "license": "MIT", "type": "module",
        "main": "./" + entry, "exports": exports, "files": sorted(files),
        "repository": {"type": "git", "url": "git+https://github.com/brajesh31-dev/signal-atlas-ui.git"},
        "publishConfig": {"access": "public"},
    }
    (source / "package.json").write_text(json.dumps(metadata, indent=2) + "\n")
    shutil.copyfile(ROOT / "LICENSE", source / "LICENSE")
    (source / "README.md").write_text(
        f"# {name}\n\n{summary}\n\n"
        f"After publication: `npm i {full_name}`. Browser ES modules; use a bundler or HTTP module paths.\n\n"
        "See [Signal Atlas usage and demos](https://github.com/brajesh31-dev/signal-atlas-ui).\n"
    )
    artifact, = json.loads(npm("pack", "--json", "--pack-destination", str(output), cwd=source))
    actual = {file["path"] for file in artifact["files"]}
    if actual != {*files, "package.json", "LICENSE", "README.md"}:
        raise ValueError(f"Unexpected package contents for {full_name}: {actual}")
    return {"name": full_name, "file": artifact["filename"], "exports": exports,
            "files": sorted(actual), "install": f"npm i {full_name}"}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--version", required=True)
    cli.add_argument("--output", type=Path, default=ROOT / "dist/npm")
    args = cli.parse_args()
    if not re.fullmatch(r"(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-[A-Za-z0-9.-]+)?", args.version):
        cli.error("Use an explicit npm version, such as 1.0.0 or 1.0.0-rc.1")
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=True)
    if any(output.iterdir()):
        cli.error("Output directory must be empty to avoid stale packages")
    parts = inventory()
    records = []
    with tempfile.TemporaryDirectory(prefix="atlas-pack-") as scratch:
        scratch = Path(scratch)
        whole = scratch / KIT
        files = ["signal-atlas.js"]
        for slug, sources in parts.items():
            part = scratch / slug
            component_files = copy_component(part, sources)
            records.append(pack(part, output, args.version, "atlas-" + slug,
                                f"{slug.replace('-', ' ').title()} · Signal Atlas web component.",
                                f"{slug}.js", component_files))
            files += [f"kit/{slug}/{file}" for file in copy_component(whole / "kit" / slug, sources)]
        wrapper = "".join(f"export * from './kit/{slug}/{slug}.js';\n" for slug in parts)
        (whole / "signal-atlas.js").write_text(wrapper)
        records.append(pack(whole, output, args.version, KIT, "Signal Atlas · Metro web components.",
                            "signal-atlas.js", files, parts))
    (output / "manifest.json").write_text(json.dumps({
        "version": args.version, "components": list(parts), "packages": records
    }, indent=2) + "\n")
    print(f"Packed {len(parts)} components and 1 full kit. Nothing published.")


if __name__ == "__main__":
    main()
