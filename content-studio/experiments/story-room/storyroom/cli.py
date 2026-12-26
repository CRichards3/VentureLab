"""Command line. Exit code 0: nothing to fix. 1: a rule is broken. 2: something could not be read or written."""
from __future__ import annotations

import argparse
import sys
from collections import Counter
from pathlib import Path

from . import checks, compare, report, timing
from .draft import SHAPES, draft, suggest
from .load import load


def _pace(value: str) -> float:
    pace = float(value)
    if not 1 <= pace <= 5:
        raise argparse.ArgumentTypeError("must be between 1 and 5 words a second")
    return pace


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(prog="story_room.py", description="Plan, check and export 20 to 30 second animated mysteries. Offline: no accounts, keys or network.")
    commands = parser.add_subparsers(dest="command", required=True, metavar="command")
    paths = {"nargs": "+", "metavar": "FILE", "help": ".json stories, .txt cards, or a folder of them"}
    p = commands.add_parser("draft", help="turn cards into beat sheets to finish by hand")
    p.add_argument("files", **paths)
    p.add_argument("--out", type=Path, required=True, metavar="FILE.json", help="new file to write; an existing file is never replaced")
    group = p.add_mutually_exclusive_group()
    group.add_argument("--shape", choices=SHAPES, help="use this shape instead of the suggested one")
    group.add_argument("--all-shapes", action="store_true", help="write one draft in each shape, to compare")
    for name, words in (("check", "list what is broken and what a person must judge"), ("export", "write Markdown and JSON reports")):
        p = commands.add_parser(name, help=words)
        p.add_argument("files", **paths)
        p.add_argument("--pace", type=_pace, default=timing.PACE, help=f"spoken words a second (default {timing.PACE})")
        if name == "export":
            p.add_argument("--out", type=Path, required=True, metavar="FOLDER")
    commands.add_parser("rules", help="list every rule and its limit")
    commands.add_parser("shapes", help="list the story shapes that draft can use")
    args = parser.parse_args(argv)
    try:
        return {"draft": _draft, "check": _check, "export": _export, "rules": _rules, "shapes": _shapes}[args.command](args)
    except (OSError, ValueError) as error:
        print(f"Stopped: {error}", file=sys.stderr)
        return 2


def _rules(_args):
    print(report.rules_markdown())
    return 0


def _shapes(_args):
    for name, (words, beats) in SHAPES.items():
        print(f"{name}\n  {words}\n  {' > '.join(b[0] for b in beats)}, {sum(b[3] for b in beats):g} s of picture")
    return 0


def _draft(args):
    if args.out.suffix.lower() != ".json":
        raise ValueError("--out must name a .json file")
    if args.out.exists():
        raise ValueError(f"{args.out} already exists, and may hold your edits. Choose a new name")
    batch = load(args.files)
    drafts, used, broken = [], Counter(), False
    for card in batch.stories:
        found = [] if card["beats"] else [f for f in checks.check_story(card) if f["level"] == "fix"]
        if card["beats"] or found:
            broken = True
            print(f"{card['id']}: skipped. " + ("It already has beats." if card["beats"] else " ".join(f["message"] for f in found)))
            continue
        for shape in SHAPES if args.all_shapes else (None,):
            name, why = (shape, "one of every shape") if shape else (args.shape, "you asked for it") if args.shape else suggest(card, used)
            used[name] += 1
            made = draft(card, name, why)
            if shape:
                made["id"] = f"{made['id'][:40].strip('-')}-{shape.replace('_', '-')}"
            drafts.append(made)
            print(f"\n{made['id']}: {name}. {why}.")
            at = 0
            for beat in made["beats"]:
                print(f"  {at:4.1f} s  {beat['role']:<12} {beat['action']}")
                at += beat["hold"]
    if drafts:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        with args.out.open("x", encoding="utf-8") as file:
            file.write(report.to_json({"stories": drafts}))
        print(f"\nWrote {len(drafts)} to {args.out}. Replace every TO WRITE, then run check.")
    return _unreadable(batch) or int(broken)


def _examine(args):
    batch = load(args.files)
    by_id = {s["id"]: s for s in batch.stories}
    findings = {}
    for pair in batch.pairs:
        parts = [by_id[i] for i in pair["parts"]]
        findings[pair["id"]] = checks.check_pair(pair, parts)
        for part, other in (parts, parts[::-1]):
            findings[part["id"]] = checks.check_story(part, args.pace, other)
    for story in batch.stories:
        if story["id"] not in findings:
            findings[story["id"]] = checks.check_story(story, args.pace)
    pairings, across = compare.compare(batch.stories)
    broken = any(f["level"] == "fix" for found in findings.values() for f in found)
    return batch, by_id, findings, pairings, across, broken


def _check(args):
    batch, _, findings, pairings, across, broken = _examine(args)
    for story in batch.stories:
        m = timing.measure(story, args.pace)
        size = f"{m['runtime']:.1f} s, {m['spoken_words']} words" if story["beats"] else "card, no beats yet"
        _print(f"{story['id']} ({size})", findings[story["id"]])
    for pair in batch.pairs:
        _print(f"{pair['id']} (both parts together)", findings[pair["id"]])
    if len(batch.stories) > 1:
        _print("Across the batch", across)
        if pairings and not across:
            print(f"  Closest: {pairings[0]['a']} and {pairings[0]['b']}, {pairings[0]['words']:.0%} of words in common")
    return _unreadable(batch) or int(broken)


def _print(title, found):
    print(f"\n{title}" + ("" if found else "\n  no rule broken"))
    for f in sorted(found, key=lambda f: f["level"] != "fix"):
        print(f"  {f['level']:<4} {f['rule']:<18} {f['where']}: {f['message']} {f['do']}")


def _unreadable(batch):
    for item in batch.unreadable:
        print(f"\nCould not read {item['where']}", file=sys.stderr)
        for problem in item["problems"]:
            print(f"  {problem}", file=sys.stderr)
    return 2 if batch.unreadable else 0


def _export(args):
    batch, by_id, findings, pairings, across, broken = _examine(args)
    if not batch.stories:
        _unreadable(batch)
        raise ValueError("there was nothing to export")
    files, records = {}, []
    for story in batch.stories:
        records.append(report.record(story, findings[story["id"]], args.pace))
        files[f"{story['id']}.md"] = report.story_markdown(story, findings[story["id"]], args.pace)
        files[f"{story['id']}.json"] = report.to_json(records[-1])
    for pair in batch.pairs:
        parts = [by_id[i] for i in pair["parts"]]
        files[f"{pair['id']}.md"] = report.pair_markdown(pair, parts, findings[pair["id"]])
        files[f"{pair['id']}.json"] = report.to_json({"made_by": "story-room", **pair, "findings": findings[pair["id"]], "continuity": report.continuity(parts)})
    files["batch.md"] = report.batch_markdown(batch.stories, batch.pairs, findings, across, pairings, batch.unreadable, args.pace)
    files["batch.json"] = report.to_json({
        "made_by": "story-room", "stories": [{"id": r["id"], "title": r["title"], "stage": r["stage"], **r.get("summary", {}), "findings": r["findings"]} for r in records],
        "pairs": [p["id"] for p in batch.pairs], "findings": across, "closest": pairings[:5], "could_not_be_read": batch.unreadable})
    report.write_all(args.out, files)
    print(f"Wrote {len(files)} files to {args.out}. Start with {args.out / 'batch.md'}.")
    if broken:
        print("Some rules are broken. The reports list them.")
    return _unreadable(batch) or int(broken)
