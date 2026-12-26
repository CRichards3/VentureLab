"""Compare live assignment heads with STATUS.md without changing branches."""
from dataclasses import dataclass
from itertools import combinations
from pathlib import Path
import re
import subprocess
import sys


def git(*args):
    return subprocess.check_output(["git", *args], text=True).rstrip("\n")


@dataclass(frozen=True)
class Task:
    key: str
    branch: str
    base: str
    reviewed: str
    report: str
    scope: str = ""


def assignments(board):
    header = ()
    for line in board.splitlines():
        if not line.startswith("|"):
            header = ()
            continue
        fields = tuple(x.strip(" `") for x in line.strip("|").split("|"))
        if fields[0] in {"Task", "ID"}:
            header = fields
            continue
        if not fields[0].startswith("VL-"):
            continue
        if len(fields) != len(header):
            raise ValueError(f"Check the table for {fields[0]}")
        row = dict(zip(header, fields))
        if "Directory" in row:
            scope = "content-studio/experiments/" + row["Directory"] + "/"
            yield Task(row["Task"], row["Branch"], row["Base"], row["Reviewed"],
                       scope + "README.md", scope)
        else:
            yield Task(row["ID"], row["Branch"], "main", row["Reviewed"],
                       row["Expected report"])


def review():
    tasks = list(assignments(Path(__file__).with_name("STATUS.md").read_text()))
    branches = {t.branch for t in tasks}
    if not tasks or len(branches) != len(tasks) or len({t.key for t in tasks}) != len(tasks):
        sys.exit("Check for duplicate or missing assignments.")
    heads = {}
    for line in git("ls-remote", "--heads", "origin").splitlines():
        sha, ref = line.split()
        heads[ref[len("refs/heads/"):]] = sha
    if "main" not in heads:
        sys.exit("No main head visible. Check origin and access.")
    refs = ["refs/heads/" + name for name in ["main", *sorted(branches & heads.keys())]]
    git("fetch", "--no-tags", "--no-write-fetch-head", "--refmap=", "origin", *refs)
    print("main", heads["main"])
    paths = {}
    for t in tasks:
        print(t.key, t.branch)
        if t.branch not in heads:
            print("  No visible push. Check renamed branches and PRs.")
            continue
        head = heads[t.branch]
        if t.base != "main" and not re.fullmatch("[0-9a-f]{7,40}", t.base):
            raise ValueError("Invalid base for " + t.key)
        base = heads["main"] if t.base == "main" else git("rev-parse", "--verify", t.base+"^{commit}")
        delta = "unchanged" if head.startswith(t.reviewed) else "REVIEW CHANGES"
        print(" ", head, delta, repr(git("log", "-1", "--format=%s", head)))
        if t.scope and git("merge-base", base, head) != base:
            print("  WRONG BASE. Check ancestry before review.")
            continue
        changes = git("diff", "--no-renames", "--name-only", "-z", base+"..."+head)
        paths[t.key] = set(filter(None, changes.split("\0")))
        tree = git("ls-tree", "--full-tree", "-rz", "--name-only", head).split("\0")
        reports = [p for p in tree if p == t.report or (not t.scope and p.endswith("/"+t.report))]
        print(" ", len(paths[t.key]), "paths from", base[:7], "|", repr(reports or t.report+" unseen"))
        if t.scope:
            outside = sorted(p for p in paths[t.key] if not p.startswith(t.scope))
            if outside:
                print("  OUT OF SCOPE", repr(outside))
            if heads.get("claude/vigilant-dirac-4vhau9") != base:
                print("  Parent moved or missing. Check PR base.")
        if delta != "unchanged":
            print("  Last reviewed", t.reviewed, "| inspect this head before acceptance.")
    for a, b in combinations(paths, 2):
        overlap = sorted(paths[a] & paths[b])
        if overlap:
            print(a, b, "shared paths:", repr(overlap))
    for branch in sorted(heads.keys() - branches - {"main", "codex/venture-manager"}):
        print("Untracked by board:", branch, heads[branch])


if __name__ == "__main__":
    try:
        review()
    except (subprocess.CalledProcessError, ValueError, KeyError) as exc:
        sys.exit(f"Review incomplete. Check the board, access and history. {exc}")
