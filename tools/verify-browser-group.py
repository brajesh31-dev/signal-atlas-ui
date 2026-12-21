"""Run all files matching verify-*.py when the numbered groups are combined."""
import argparse
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("index", type=int)
parser.add_argument("total", type=int)
parser.add_argument("--list", action="store_true", help="Show this group's files without running them")
args = parser.parse_args()
if not 0 <= args.index < args.total:
    parser.error("expected 0 <= index < total")
files = sorted(root.glob("verify-*.py"))
if len(files) < args.total:
    parser.error("more groups than browser suites")
for file in files[args.index::args.total]:
    print(file.name, flush=True)
    if not args.list:
        subprocess.run([sys.executable, str(file)], cwd=root, check=True)
