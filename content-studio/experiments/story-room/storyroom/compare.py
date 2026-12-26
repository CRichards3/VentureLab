"""Find drafts that are too alike. Shows the evidence; a person decides."""
from __future__ import annotations

from collections import Counter
from itertools import combinations

from .checks import finding
from .load import INGREDIENTS
from .words import content, overlap, shared_words

WORDS_LIMIT = 0.35    # share of meaningful words two drafts have in common
DESIGN_LIMIT = 4      # how many of the seven design points match


def _text(story):
    return " ".join(story[key] for key in INGREDIENTS)


def _design(story):
    first = next((line["line"] for beat in story["beats"] for line in beat["say"]), "")
    points = {
        "twist": story["twist"]["mechanism"].lower(), "shape": story["shape"].lower(), "ending feeling": story["emotion"]["to"].lower(),
        "starting feeling": story["emotion"]["from"].lower(), "told by": story["told_by"].lower(),
        "order of beats": " ".join(beat["role"] for beat in story["beats"]),
        "opening words": " ".join(first.lower().split()[:3]),
    }
    return {key: value for key, value in points.items() if value and "to write" not in value}


def alike(a: dict, b: dict) -> dict:
    ta, tb, da, db = _text(a), _text(b), _design(a), _design(b)
    return {"a": a["id"], "b": b["id"], "words": round(overlap(content(ta), content(tb)), 2), "shared_words": shared_words(ta, tb),
            "design": [key for key in da if da[key] == db.get(key)]}


def compare(stories: list) -> tuple[list, list]:
    """Every pairing, closest first, and the findings."""
    pairings = sorted((alike(a, b) for a, b in combinations(stories, 2)), key=lambda p: (-p["words"], -len(p["design"]), p["a"], p["b"]))
    found = []
    for p in pairings:
        reasons = []
        if p["words"] >= WORDS_LIMIT:
            reasons.append(f"{p['words']:.0%} of their meaningful words match ({', '.join(p['shared_words'][:8])})")
        if len(p["design"]) >= DESIGN_LIMIT:
            reasons.append(f"{len(p['design'])} of 7 design points match ({', '.join(p['design'])})")
        if reasons:
            found.append(finding("near-duplicate", f"{p['a']} and {p['b']}", "; ".join(reasons) + ".", "Would a viewer feel they had seen this already? Keep the better one, or change its twist, not its scenery."))
    return pairings, found + _overused(stories)


def spread(stories: list) -> dict:
    def count(values): return Counter(v.lower() for v in values if v and "TO WRITE" not in v)
    return {
        "setting": count(s["setting"] for s in stories), "ending feeling": count(s["emotion"]["to"] for s in stories),
        "twist": count(s["twist"]["mechanism"] for s in stories), "shape": count(s["shape"] for s in stories),
    }


def _overused(stories):
    limit = max(2, len(stories) // 3)
    return [finding("overused", key, f'"{value}" is used by {count} of {len(stories)} drafts.', "Change some of them, or make them on different days.")
            for key, counts in spread(stories).items() for value, count in counts.most_common() if count > limit]
