"""Compare live assignment heads with STATUS.md without changing any branches."""
from itertools import combinations
from pathlib import Path
import subprocess
import sys


def git(*args):
    return subprocess.check_output(["git", *args], text=True).strip()


def assignments():
    for row in Path(__file__).with_name("STATUS.md").read_text().splitlines():
        if row.startswith("| VL-"):
            task, owner, branch, reviewed, report = (
                col.strip(" `") for col in row.strip("|").split("|")
            )
            yield task, owner, branch, reviewed, report


def review():
    tasks = list(assignments())
    if not tasks or len({t[2] for t in tasks}) != len(tasks):
        sys.exit("Check the assignment table in STATUS.md.")
    heads = {}
    for line in git("ls-remote", "--heads", "origin").splitlines():
        sha, ref = line.split()
        heads[ref[len("refs/heads/"):]] = sha
    if "main" not in heads:
        sys.exit("No main head visible. Check origin and access.")
    branches = {t[2] for t in tasks}
    refs = ["refs/heads/" + name for name in ["main", *sorted(branches & heads.keys())]]
    # Some cloud checkouts only track main. Fetch objects, leaving local refs alone.
    git("fetch", "--no-tags", "--no-write-fetch-head", "--refmap=", "origin", *refs)
    base = heads["main"]
    print("main", base)
    paths = {}
    for task, owner, branch, reviewed, report in tasks:
        print(task, owner, branch)
        if branch not in heads:
            print("  Branch unseen. Check renamed branches and PRs.")
            continue
        head = heads[branch]
        delta = "unchanged" if head.startswith(reviewed) else "REVIEW CHANGES"
        print(" ", head, delta, git("log", "-1", "--format=%s", head))
        changes = git("diff", "--no-renames", "--name-only", "-z", base + "..." + head)
        paths[task] = set(filter(None, changes.split("\0")))
        reports = [p for p in git("ls-tree", "-r", "--name-only", head).splitlines()
                   if p.split("/")[-1] == report]
        print(" ", len(paths[task]), "paths changed |", ", ".join(reports) or report + " unseen")
        if delta != "unchanged":
            print("  Last reviewed", reviewed, "| compare against this exact commit.")
    for a, b in combinations(paths, 2):
        overlap = sorted(paths[a] & paths[b])
        print(a, b, "shared paths:", ", ".join(overlap) or "none")
    for branch in sorted(heads.keys() - branches - {"main", "codex/venture-manager"}):
        print("Untracked by board:", branch, heads[branch])


if __name__ == "__main__":
    try:
        review()
    except subprocess.CalledProcessError:
        sys.exit("Review incomplete. Verify origin, access and history before updating status.")
