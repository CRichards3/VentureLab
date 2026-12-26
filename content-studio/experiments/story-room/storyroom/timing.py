"""Count words, estimate runtime and estimate effort. Every number here can be redone by hand."""
from __future__ import annotations

import re

PACE = 2.6        # spoken words a second. Assumption: an unhurried read. Nobody has recorded these stories.
SLOW, FAST = 2.2, 3.2
BREATH = 0.25     # seconds of silence after each spoken line. Assumption.
READING = 0.35    # seconds a viewer needs for each word of on-screen writing. Assumption.
RUNTIME = (20, 30)
TALK_SHARE = 0.6
LINE_WORDS = 12
OVERRUN = 0.5
FIRST_BEAT = 5
PER_ACTION = 1.0  # seconds for each sentence of action. A crude guard against beats too full to draw.

# Effort weights are our guess at relative work, not hours. Change them here if your own work says otherwise.
EFFORT = {"beat": 1, "scene": 3, "character": 2, "speaker": 1, "prop": 1, "prop_change": 1}
SPECIAL_EFFORT = {"crowd": 3, "water": 3, "animal": 3, "breakage": 2, "vehicle": 2, "cloth": 2, "particles": 2, "smoke": 1, "fog": 1}
BANDS = ((24, "small"), (36, "medium"))


def words(line: str) -> int:
    """Spoken words. "don't" is one word, "well-known" is two, and a lone dash is none."""
    return len(re.findall(r"[^\W_]+(?:['’][^\W_]+)*", line))


def actions(beat: dict) -> int:
    """Sentences of three words or more. "Dusk." and "Same shot." cost no time."""
    return sum(words(part) >= 3 for part in re.split(r"[.!?]", beat["action"]))


def beat_time(beat: dict, pace: float) -> dict:
    count = sum(words(line["line"]) for line in beat["say"])
    speech = count / pace
    talk = speech + BREATH * len(beat["say"]) + beat["pause"]
    reading = words(beat["text"]) * READING
    return {"beat": beat["id"], "words": count, "speech": speech, "talk": talk, "picture": beat["hold"], "reading": reading,
            "seconds": max(beat["hold"], talk, reading)}


def measure(story: dict, pace: float = PACE) -> dict:
    beats = [beat_time(beat, pace) for beat in story["beats"]]
    total = sum(b["seconds"] for b in beats)
    speech = sum(b["speech"] for b in beats)
    at = 0.0
    for beat in beats:
        beat["starts"] = at
        at += beat["seconds"]
    other = {name: sum(beat_time(b, rate)["seconds"] for b in story["beats"]) for name, rate in (("slow", SLOW), ("fast", FAST))}
    result = {
        "spoken_words": sum(b["words"] for b in beats), "on_screen_words": sum(words(b["text"]) for b in story["beats"]),
        "runtime": total, "runtime_fast_read": other["fast"], "runtime_slow_read": other["slow"], "speech": speech,
        "no_speech": total - speech, "talk_share": speech / total if total else 0, "pace": pace, "beats": beats,
    }
    return _round(result)


def _round(value):
    if isinstance(value, float):
        return round(value, 2)
    if isinstance(value, dict):
        return {k: _round(v) for k, v in value.items()}
    return [_round(v) for v in value] if isinstance(value, list) else value


def used(story: dict) -> dict:
    """What the beats really use, in order of first appearance, and in which beats."""
    result = {"scenes": {}, "cast": {}, "props": {}}
    for beat in story["beats"]:
        result["scenes"].setdefault(beat["scene"], []).append(beat["id"])
        for key in ("cast", "props"):
            for name in beat[key]:
                result[key].setdefault(name, []).append(beat["id"])
    return result


def effort(story: dict) -> dict:
    """Points for comparing stories with each other. They are not hours, days or money."""
    use = used(story)
    speakers = {line["who"] for beat in story["beats"] for line in beat["say"]}
    changes = sum(bool(state["becomes"]) for beat in story["beats"] for state in beat["props"].values())
    lines = [("beats", len(story["beats"]), EFFORT["beat"]), ("scenes to build", len(use["scenes"]), EFFORT["scene"]),
             ("characters on screen", len(use["cast"]), EFFORT["character"]), ("voices", len(speakers), EFFORT["speaker"]),
             ("props", len(use["props"]), EFFORT["prop"]), ("prop changes to animate", changes, EFFORT["prop_change"])]
    for name in sorted({s for beat in story["beats"] for s in beat["special"]}):
        lines.append((f"special: {name}", 1, SPECIAL_EFFORT[name]))
    points = sum(count * each for _, count, each in lines)
    band = next((name for top, name in BANDS if points <= top), "large")
    return {"points": points, "band": band, "why": [{"what": w, "count": c, "each": e, "points": c * e} for w, c, e in lines if c]}
