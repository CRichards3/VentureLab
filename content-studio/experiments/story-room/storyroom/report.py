"""Write the reports: Markdown for people, JSON for other tools."""
from __future__ import annotations

import json
import re
from pathlib import Path

from . import timing
from .checks import RULES, in_story_order, reveal_index
from .load import CRITERIA

MARK = "<!-- Made by Story Room. Edit the story file, not this one. -->"
CRITERIA_ASK = {
    "surprise": "Is the turn hard to see coming?",
    "fair_clue": "Looking back, was the clue plainly there?",
    "feeling": "Does somebody change, and do you care?",
    "clear_muted": "Would a stranger retell it after watching without sound?",
    "second_watch": "Does the first frame mean something new the second time?",
}


def record(story: dict, findings: list, pace: float) -> dict:
    """Everything known about one story, split into measured facts, opinions and questions."""
    base = {"made_by": "story-room", "id": story["id"], "title": story["title"], "pair": story.get("pair"), "part": story.get("part")}
    if not story["beats"]:
        return {**base, "stage": "card", "findings": findings, "review": story["review"], "story": _clean(story)}
    m, use = timing.measure(story, pace), timing.used(story)
    at = reveal_index(story)
    clues = [{"fact": story["facts"][f], "seen_in": [b["id"] for b in story["beats"][:at] if f in b["seen"]]} for f in story["reveal_needs"]]
    return {
        **base, "stage": "story",
        "summary": {
            "spoken_words": m["spoken_words"], "estimated_runtime_seconds": m["runtime"],
            "first_frame_action": story["first_frame"], "muted_viewing_clue": story["muted_clue"], "payoff": story["payoff"],
            "last_to_first_loop": story["loop"],
            "required_props": [{"id": p, "look": story["props"][p]["look"], "beats": b} for p, b in use["props"].items()],
            "scenes": [{"id": s, "look": story["scenes"][s]["look"], "beats": b, "reuse": story["scenes"][s]["reuse"]} for s, b in use["scenes"].items()],
            "production_effort": timing.effort(story),
        },
        "measured": m, "clues_before_the_reveal": clues, "continuity": continuity([story]), "findings": findings,
        "opinions": story["review"], "review_prompts": prompts(story), "story": _clean(story),
    }


def _clean(story):
    return {k: v for k, v in story.items() if k not in ("own", "review")}


def continuity(parts: list) -> dict:
    """Props, knowledge and timeline in story order. For a pair, both parts share one clock."""
    beats = in_story_order([{**b, "id": f"part {s['part']}: {b['id']}" if len(parts) > 1 else b["id"], "from": s} for s in parts for b in s["beats"]])
    props, knows, timeline = {}, {}, []
    for beat in beats:
        story = beat["from"]
        timeline.append({"at": beat["at"], "beat": beat["id"], "scene": beat["scene"], "who": beat["cast"], "time_cue": beat["time_cue"]})
        for name, state in beat["props"].items():
            props.setdefault(name, []).append({"at": beat["at"], "beat": beat["id"], **{k: v for k, v in state.items() if v}})
        for who, facts in beat["learns"].items():
            knows.setdefault(who, []).extend({"at": beat["at"], "beat": beat["id"], "learns": story["facts"][f]} for f in facts)
    start = {who: [s["facts"][f] for f in c["knows"]] for s in parts for who, c in s["cast"].items() if c["knows"]}
    present = {who for beat in beats for who in beat["cast"]}
    never = [] if len(parts) > 1 else [{"who": who, "never_learns": s["facts"][s["reveal"]]} for s in parts for who in timing.used(s)["cast"]
             if who in present and s["reveal"] and not any(s["reveal"] in b["learns"].get(who, []) for b in beats) and s["reveal"] not in s["cast"][who]["knows"]]
    return {"timeline": timeline, "props": props, "known_from_the_start": start, "learned": knows, "never_learns_the_reveal": never}


def prompts(story: dict) -> list:
    """Questions for a person. Each quotes the story, because the tool cannot answer them."""
    at = reveal_index(story)
    first, last = story["beats"][0], story["beats"][-1]
    ask = [f"Show a friend only the first {timing.beat_time(first, timing.PACE)['seconds']:.0f} seconds, with no sound. What do they want to know next? You want it to be about: {story['premise']}"]
    if at:
        shown = [b["id"] for b in story["beats"][:at] if set(b["seen"]) & set(story["reveal_needs"])]
        ask.append(f"Stop just before the reveal ({story['beats'][at]['id']}). Can they guess it? If everyone can, the clue in {', '.join(shown) or 'no beat'} is too loud. If nobody accepts it afterwards, it is too quiet.")
    ask += [f"Does the choice cost something you can see? {story['choice']}",
            f"Put the last frame ({last['id']}) beside the first ({first['id']}). Do shape, direction of movement and light match?",
            "Does it remind you of an existing film, book or series? The tool only compares drafts with each other."]
    offs = [b["id"] for b in story["beats"] for s in b["props"].values() if s["offscreen"]]
    if offs:
        ask.append(f"Something changes off screen before {', '.join(offs)}. Would a viewer accept it?")
    if story.get("pair"):
        ask.append("Show this episode to someone who has not seen the other. Do they ask what they missed?")
    return ask


# ---------------------------------------------------------------- Markdown

def cell(value) -> str:
    return re.sub(r"([\\|`*_<>\[\]])", r"\\\1", " ".join(str(value).split()))


def table(heads, rows) -> list:
    rows = list(rows)
    return [f"| {' | '.join(heads)} |", f"|{'---|' * len(heads)}", *(f"| {' | '.join(cell(c) for c in row)} |" for row in rows), ""] if rows else ["None.", ""]


def _findings(found) -> list:
    if not found:
        return ["No rule is broken. That does not make it a good story.", ""]
    return table(("", "Rule", "Where", "What", "What to do"), ((f["level"], f["rule"], f["where"], f["message"], f["do"]) for f in sorted(found, key=lambda f: f["level"] != "fix")))


def story_markdown(story: dict, found: list, pace: float) -> str:
    r = record(story, found, pace)
    out = [MARK, f"# {cell(story['title'])}", ""]
    if not story["beats"]:
        out += ["A card, not yet a beat sheet. Run `draft` on it.", "", *table(("Part", "Words"), ((k.replace("_", " "), story[k]) for k in ("premise", "visual_clue", "choice", "consequence", "payoff"))), "## Checks", "", *_findings(found)]
        return "\n".join(out)
    s, m = r["summary"], r["measured"]
    e = s["production_effort"]
    facts = [f"**Setting:** {cell(story['setting'])}", f"**Feeling:** {cell(story['emotion']['from'])} → {cell(story['emotion']['to'])}",
             f"**Twist:** {cell(story['twist']['mechanism'])}. {cell(story['twist']['how'])}"]
    if story["told_by"]:
        facts.append(f"**Told by:** {cell(story['told_by'])}")
    if story.get("pair"):
        facts.insert(0, f"**Part {story['part']} of `{story['pair']}`.** It must work on its own.")
    if story["note"]:
        facts.append(f"**Note:** {cell(story['note'])}")
    out += [cell(story["premise"]), "", *(f"- {f}" for f in facts), "", "## At a glance", ""]
    out += table(("", ""), [
        ("Spoken words", s["spoken_words"]),
        ("Estimated runtime", f"{m['runtime']:.1f} s with pauses, at {pace:g} words a second ({m['runtime_fast_read']:.1f} s fast read, {m['runtime_slow_read']:.1f} s slow read)"),
        ("First-frame action", story["first_frame"]), ("Muted-viewing clue", story["muted_clue"]), ("Payoff", story["payoff"]),
        ("Last-to-first loop", f"{story['loop']['last_frame']} Second time round: {story['loop']['why']}"),
        ("Required props", "; ".join(f"{p['id']}: {p['look']}" for p in s["required_props"]) or "none"),
        ("Reusable scenes", "; ".join(f"{x['id']}: {x['reuse'] or 'no reuse written down'}" for x in s["scenes"])),
        ("Production effort", f"{e['points']} points, {e['band']}"),
    ])
    out += ["## Beat sheet", ""]
    out += table(("Starts", "Beat", "What we see", "What we hear", "On-screen words"), (
        (f"{t['starts']:.1f} s", f"{b['id']} ({b['role']})" if b["id"] != b["role"] else b["id"], f"{b['time_cue'] + '. ' if b['time_cue'] else ''}{b['action']}",
         " ".join(f"{'Narrator' if line['who'] == 'narrator' else story['cast'][line['who']]['name'] or line['who']}: “{line['line']}”" for line in b["say"]) or "No speech", b["text"] or "none")
        for b, t in zip(story["beats"], m["beats"])))
    out += ["## Measured", "", "Rules with a stated limit. `fix` breaks a rule. `look` needs a person.", "", *_findings(found)]
    out += ["**How the time adds up.** Each beat lasts as long as the longest of its picture, its speech with pauses, and its reading time.", ""]
    out += table(("Beat", "Words", "Speech and pauses", "Picture", "Reading", "Lasts"), ((t["beat"], t["words"], *(f"{t[k]:.1f} s" for k in ("talk", "picture", "reading", "seconds"))) for t in m["beats"]))
    out += ["**Clues seen before the reveal**", "", *table(("The viewer sees", "In"), ((c["fact"], ", ".join(c["seen_in"]) or "nowhere") for c in r["clues_before_the_reveal"]))]
    out += ["**Production effort.** Points compare stories with each other. They are not hours or money, and the weights are our guess.", "",
            *table(("Counted", "How many", "Each", "Points"), ((w["what"], w["count"], w["each"], w["points"]) for w in e["why"]))]
    out += ["## Continuity record", "", *_continuity(r["continuity"], {who: c["name"] or who for who, c in story["cast"].items()})]
    out += ["## Opinions", "", "Scores from 1 to 5, given by a named reviewer. They are never added up and say nothing about how many people will watch.", ""]
    out += table(("Question", "Score", "By", "Why"), ((CRITERIA_ASK[k], f"{v['score']}/5", o["by"], v["why"]) for o in story["review"] for k, v in o["scores"].items()))[:None if story["review"] else 0] \
        or ["Not scored yet. A person should answer:", "", *(f"- {CRITERIA_ASK[k]} (`{k}`)" for k in CRITERIA), ""]
    out += ["## Ask a person", "", *(f"{n}. {cell(p)}" for n, p in enumerate(r["review_prompts"], 1)), ""]
    return "\n".join(out)


def _continuity(c, names) -> list:
    def who(ids): return ", ".join(names.get(i, i) for i in ids) or "nobody"
    out = ["**Timeline**, in story order. Minutes count from the story's own zero.", "",
           *table(("Minute", "Beat", "Scene", "Who", "How a jump back is shown"), ((f"{t['at']:g}", t["beat"], t["scene"], who(t["who"]), t["time_cue"] or "no jump") for t in c["timeline"]))]
    out += ["**Props**", "", *table(("Prop", "Beat", "Is", "Becomes", "Changed off screen because"), (
        (name, s["beat"], s["is"], s.get("becomes", "same"), s.get("offscreen", "no")) for name, states in c["props"].items() for s in states))]
    know = [(names.get(w, w), "the start", f) for w, fs in c["known_from_the_start"].items() for f in fs]
    know += [(names.get(w, w), x["beat"], x["learns"]) for w, xs in c["learned"].items() for x in xs]
    know += [(names.get(x["who"], x["who"]), "not in this story", x["never_learns"]) for x in c["never_learns_the_reveal"]]
    return out + ["**Who knows what, and since when**", "", *table(("Who", "Since", "Fact"), know)]


def pair_markdown(pair: dict, parts: list, found: list) -> str:
    names = {who: c["name"] or who for s in parts for who, c in s["cast"].items()}
    out = [MARK, f"# {cell(pair['title'])}", "", cell(pair["why_two"]), "",
           *table(("Part", "Episode", "Its own reveal"), ((s["part"], s["title"], s["payoff"]) for s in parts)),
           "## What each episode leaves open, and how the other changes it", ""]
    for q in pair["questions"]:
        a, b = parts[int(q["asked_by"]) - 1], parts[int(q["changed_by"]) - 1]
        out += [f"**{cell(q['question'])}** Asked by *{cell(a['title'])}* ({cell(q['beat'])}), changed by *{cell(b['title'])}* ({cell(q['changed_in'])}).", "",
                f"- Having seen only that episode: {cell(q['before'])}", f"- After the other: {cell(q['after'])}", ""]
    return "\n".join([*out, "## Checks across both parts", "", *_findings(found), "## Shared continuity record", "", *_continuity(continuity(parts), names)])


def batch_markdown(stories, pairs, findings, batch_found, pairings, unreadable, pace) -> str:
    out = [MARK, "# Batch report", "", "## Measured", ""]
    rows = []
    for s in stories:
        n = {level: sum(f["level"] == level for f in findings[s["id"]]) for level in ("fix", "look")}
        if s["beats"]:
            m, e = timing.measure(s, pace), timing.effort(s)
            rows.append((s["title"], s["id"], f"{m['runtime']:.1f} s", m["spoken_words"], f"{e['points']}, {e['band']}", n["fix"], n["look"]))
        else:
            rows.append((s["title"], s["id"], "card", "card", "card", n["fix"], n["look"]))
    out += table(("Story", "File", "Runtime", "Spoken words", "Effort points", "To fix", "To look at"), rows)
    if pairs:
        out += ["## Two-part stories", "", *table(("Pair", "File", "Parts", "To fix", "To look at"), (
            (p["title"], p["id"], ", ".join(p["parts"]), *(sum(f["level"] == level for f in findings[p["id"]]) for level in ("fix", "look"))) for p in pairs))]
    out += ["## Across the batch", "", *(_findings(batch_found) if batch_found else ["No near duplicates and nothing overused.", ""])]
    closest = [p for p in pairings if p["words"] or p["design"]][:5]
    out += ["**Closest pairings.** Word matching cannot see two stories that tell the same idea in different words, so read these yourself.", "",
            *table(("Stories", "Words in common", "Which", "Design points in common"), ((f"{p['a']} and {p['b']}", f"{p['words']:.0%}", ", ".join(p["shared_words"][:8]) or "none", ", ".join(p["design"]) or "none") for p in closest))]
    out += ["## Opinions", "", "Scores from 1 to 5, given by named reviewers. Reasons are in each story's report. They are not added up, and none is a prediction.", ""]
    out += table(("Story", "By", *(c.replace("_", " ") for c in CRITERIA)), ((s["title"], o["by"], *(o["scores"].get(c, {}).get("score", "not scored") for c in CRITERIA)) for s in stories for o in s["review"]))
    if unreadable:
        out += ["## Could not be read", "", *table(("Where", "Problem"), ((u["where"], p) for u in unreadable for p in u["problems"]))]
    return "\n".join(out)


def rules_markdown() -> str:
    return "\n".join(table(("Group", "Rule", "Level", "What it checks"), ((g, name, level, what) for name, (g, level, what) in RULES.items())))


# ---------------------------------------------------------------- files

def write_all(folder: Path, files: dict) -> None:
    """Write every file, or none if one of them is not ours to replace."""
    if folder.exists() and not folder.is_dir():
        raise ValueError(f"{folder} is a file, not a folder")
    for name in files:
        path = folder / name
        if path.exists() and not _ours(path):
            raise ValueError(f"{path} was not made by Story Room, so it was left alone. Nothing was written. Choose another --out folder")
    folder.mkdir(parents=True, exist_ok=True)
    for name, text in files.items():
        (folder / name).write_text(text, encoding="utf-8")


def _ours(path: Path) -> bool:
    try:
        start = path.read_text(encoding="utf-8")[:200]
    except (OSError, UnicodeDecodeError):
        return False
    return start.startswith(MARK) or start.startswith('{\n  "made_by": "story-room"')


def to_json(data) -> str:
    return json.dumps(data, indent=2, ensure_ascii=False) + "\n"
