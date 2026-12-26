"""Crude word matching, kept simple so a person can redo it. It does not understand meaning."""
from __future__ import annotations

import re

COMMON = set("""a an and are as at be been but by for from had has have he her hers him his i if in into is it its me my no not of off on
one or our out over she so than that the their them then there they this to too two under up was we were what when where which who whose will
with you your after again all before behind down each every own told just more most never only other same still through while back here how very""".split())


def content(text: str) -> set:
    """The words that carry meaning, with common endings cut off."""
    return {stem(w) for w in re.findall(r"[^\W\d_]+", text.lower().replace("’", "'").replace("'s", "")) if len(w) > 1 and w not in COMMON}


def shared_words(a: str, b: str) -> list:
    """Words two texts have in common, as they are written in the first."""
    both = content(a) & content(b)
    found = {}
    for word in re.findall(r"[^\W\d_]+", a.lower()):
        if stem(word) in both:
            found.setdefault(stem(word), word)
    return sorted(found.values())


def stem(word: str) -> str:
    for ending, keep in (("ies", "y"), ("ing", ""), ("ed", ""), ("es", ""), ("s", "")):
        if word.endswith(ending) and len(word) - len(ending) >= 3 and not word.endswith("ss"):
            word = word[: -len(ending)] + keep
            break
    return word[:-1] if word.endswith("e") and len(word) > 3 else word


def overlap(a: set, b: set) -> float:
    return len(a & b) / len(a | b) if a | b else 0.0
