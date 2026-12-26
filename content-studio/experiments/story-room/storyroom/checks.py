"""Transparent checks. Each finding names its rule, the evidence and what to do.

"fix" means a stated rule is broken. "look" means only a person can decide.
Characters live in story order (`at`); viewers live in screen order. Keeping the two apart is what
lets a story run backwards without being called a contradiction.
"""
from __future__ import annotations

import re

from . import timing
from .load import INGREDIENTS
from .words import content

RULES = {
    # rule: (group, level, what it checks)
    "ingredient-missing": ("measured", "fix", "A card has a premise, visual clue, choice, consequence and payoff"),
    "runtime": ("measured", "fix", f"Estimated runtime is {timing.RUNTIME[0]} to {timing.RUNTIME[1]} seconds at the chosen pace"),
    "runtime-slow-read": ("measured", "look", f"A slow reader ({timing.SLOW} words a second) still finishes in {timing.RUNTIME[1]} seconds"),
    "talk-share": ("measured", "fix", f"Speech fills no more than {timing.TALK_SHARE:.0%} of the runtime"),
    "talk-overrun": ("measured", "look", f"Speech outlasts a beat's picture by no more than {timing.OVERRUN} seconds"),
    "busy-beat": ("measured", "look", f"Each sentence of action (three words or more) has at least {timing.PER_ACTION:g} second"),
    "line-length": ("measured", "look", f"No spoken line is longer than {timing.LINE_WORDS} words"),
    "digits-in-speech": ("measured", "look", 'Speech spells numbers out. "8:10" is counted as two words but may be said as three'),
    "unfinished": ("measured", "fix", "No TO WRITE marks are left"),
    "roles": ("measured", "fix", "There is a clue, a choice, a consequence and a reveal"),
    "first-frame": ("measured", "look", f"The first beat holds {timing.FIRST_BEAT} seconds or less and does not open on a title, logo or fade"),
    "unused": ("measured", "look", "Everything declared is used by a beat"),
    "clue-missing": ("fair play", "fix", "Every fact the reveal needs reaches the viewer in an earlier beat"),
    "clue-heard-only": ("fair play", "fix", "Every fact the reveal needs is seen, so it works on mute"),
    "reveal-missing": ("fair play", "fix", "The reveal beat shows the revealed fact on screen"),
    "reveal-early": ("fair play", "fix", "No beat before the reveal gives it away"),
    "clue-payoff-link": ("fair play", "look", "The clue and the payoff share at least one word"),
    "loop-link": ("fair play", "look", "The last beat and the first share a scene or a prop"),
    "prop-state": ("continuity", "fix", "Each prop is in the state the last beat left it in, in story order"),
    "prop-offscreen": ("continuity", "look", "A prop that changes off screen has a reason written down"),
    "knowledge": ("continuity", "fix", "Nobody uses a fact before they learn it, in story order"),
    "two-places": ("continuity", "fix", "Nobody is in two scenes at one moment"),
    "speaker-absent": ("continuity", "fix", 'A speaker is in the beat, or is marked "off"'),
    "cause-order": ("continuity", "fix", "The consequence happens after the choice, in story order"),
    "time-cue": ("continuity", "fix", "A jump back in time has something on screen to show it"),
    "viewer-behind": ("continuity", "look", "Nobody acts on something the viewer has not been given"),
    "needs-recap": ("pair", "fix", "An episode never depends on something only the other episode shows"),
    "recap-talk": ("pair", "fix", 'Nobody says "last time", "previously", "part one" or similar'),
    "pair-question": ("pair", "fix", "Each episode leaves a question on screen that the other changes, whichever comes first"),
    "near-duplicate": ("batch", "look", "No two drafts share too many words or too much of their design"),
    "overused": ("batch", "look", "No setting, feeling, twist or shape carries more than a third of a batch"),
}
RECAP = re.compile(r"\b(last time|last episode|previously|part (one|two|1|2)|as (you|we) saw|you may remember|if you missed|"
                   r"the story so far|in the (last|first|other) (episode|part|video)|earlier episode|catch up)\b", re.I)
STATIC = re.compile(r"\b(title card|logo|fades? in|fade from black|establishing shot|black screen|opening credits)\b", re.I)


def finding(rule: str, where: str, message: str, do: str) -> dict:
    group, level, _ = RULES[rule]
    return {"rule": rule, "group": group, "level": level, "where": where, "message": message, "do": do}


def in_story_order(beats: list) -> list:
    return sorted(beats, key=lambda beat: beat["at"])  # stable: beats at one moment keep their screen order


def reveal_index(story: dict) -> int | None:
    return next((n for n, beat in enumerate(story["beats"]) if beat["role"] == "reveal"), None)


def check_story(story: dict, pace: float = timing.PACE, sibling: dict | None = None) -> list:
    if not story["beats"]:
        return _card(story)
    return [*_measured(story, pace), *_fair_play(story, sibling), *_continuity(story["beats"], story, alone=True),
            *_viewer(story, sibling), *(_recap_talk(story) if sibling else [])]


def _card(story):
    found = [finding("ingredient-missing", "card", f"The {key.replace('_', ' ')} is missing.", "Write one sentence for it.")
             for key in INGREDIENTS if not story[key]]
    return found + _clue_payoff(story)


def _clue_payoff(story):
    if story["visual_clue"] and story["payoff"] and not content(story["visual_clue"]) & content(story["payoff"]):
        return [finding("clue-payoff-link", "clue and payoff", "The visual clue and the payoff have no word in common.",
                        "Would a stranger see that one explains the other? If not, bring the clue back in the payoff.")]
    return []


def _measured(story, pace):
    found, m = [], timing.measure(story, pace)
    low, high = timing.RUNTIME
    if not low <= round(m["runtime"], 1) <= high:
        long = m["runtime"] > high
        found.append(finding("runtime", "whole story", f"Runs an estimated {m['runtime']:.1f} s at {pace:g} words a second. The limit is {low} to {high} s.",
                             f"Cut about {m['runtime'] - high:.1f} s, longest beat first." if long else f"Add about {low - m['runtime']:.1f} s of picture, not talk."))
    elif round(m["runtime_slow_read"], 1) > high:
        found.append(finding("runtime-slow-read", "whole story", f"A slow reader takes {m['runtime_slow_read']:.1f} s.", "Read it aloud with a timer before animating."))
    if m["talk_share"] > timing.TALK_SHARE:
        found.append(finding("talk-share", "whole story", f"Speech fills {m['talk_share']:.0%} of the runtime ({m['spoken_words']} words).",
                             "Cut lines that say what the picture already shows."))
    for beat, time in zip(story["beats"], m["beats"]):
        if time["talk"] - time["picture"] > timing.OVERRUN:
            found.append(finding("talk-overrun", beat["id"], f"Speech and pauses take {time['talk']:.1f} s but the picture is planned for {time['picture']:g} s.",
                                 "Shorten the line, or give the picture something to do."))
        if timing.actions(beat) * timing.PER_ACTION > time["seconds"]:
            found.append(finding("busy-beat", beat["id"], f"{timing.actions(beat)} sentences of action in {time['seconds']:.1f} s.", "Cut an action, or give the beat more time."))
        for line in beat["say"]:
            count = timing.words(line["line"])
            if count > timing.LINE_WORDS:
                found.append(finding("line-length", beat["id"], f'{count} words in one line: "{line["line"]}"', "Say it aloud once. Split or cut it if you need a breath."))
            if re.search(r"\d", line["line"]):
                found.append(finding("digits-in-speech", beat["id"], f'The word count may be low: "{line["line"]}"', "Write the number the way it is said."))
    todo = sorted(_unfinished(story))
    if todo:
        found.append(finding("unfinished", ", ".join(todo[:4]) + (", ..." if len(todo) > 4 else ""), f"{len(todo)} part{'s' * (len(todo) > 1)} still marked TO WRITE.", "Finish them, then check again."))
    missing = [role for role in ("clue", "choice", "consequence", "reveal") if role not in {b["role"] for b in story["beats"]}]
    if missing:
        found.append(finding("roles", "whole story", f"No beat has the role {' or '.join(missing)}.", "Add the beat, or give an existing beat that role."))
    first = story["beats"][0]
    static = STATIC.search(f"{story['first_frame']} {first['action']}")
    if static or m["beats"][0]["seconds"] > timing.FIRST_BEAT:
        why = f'It opens on "{static[0]}".' if static else f"The first beat lasts {m['beats'][0]['seconds']:.1f} s."
        found.append(finding("first-frame", first["id"], why, "Start with something already moving that raises the question."))
    use = timing.used(story)
    facts = {f for b in story["beats"] for f in [*b["seen"], *b["heard"], *sum(b["learns"].values(), []), *sum(b["uses"].values(), [])]}
    for key, names in (("facts", facts), ("cast", {*use["cast"], *(line["who"] for b in story["beats"] for line in b["say"])}), ("props", use["props"]), ("scenes", use["scenes"])):
        idle = [name for name in story["own"][key] if name not in names]
        if idle:
            found.append(finding("unused", key, f"Declared but never used: {', '.join(idle)}.", "Remove it, or put it in a beat."))
    return found


def _unfinished(value, path=""):
    if isinstance(value, str):
        return {path} if "TO WRITE" in value else set()
    if isinstance(value, dict):
        return set().union(*(_unfinished(v, f"{path}.{k}" if path else str(k)) for k, v in value.items()))
    if isinstance(value, list):
        return set().union(*(_unfinished(v, f"{path}.{v['id']}" if isinstance(v, dict) and v.get("id") else path) for v in value))
    return set()


def _fair_play(story, sibling):
    found, beats, at = _clue_payoff(story), story["beats"], reveal_index(story)
    if at is None:
        return found  # the roles rule already says so
    before, reveal, facts = beats[:at], beats[at], story["facts"]
    seen = {f for beat in before for f in beat["seen"]}
    heard = {f for beat in before for f in beat["heard"]}
    elsewhere = _given(sibling["beats"]) if sibling else set()
    if not story["reveal_needs"]:
        found.append(finding("clue-missing", "reveal_needs", "No clue is listed for the reveal.", "List the facts a viewer needs to guess it, then show each one first."))
    for fact in story["reveal_needs"]:
        if fact in seen:
            continue
        if fact in heard:
            found.append(finding("clue-heard-only", fact, f'"{facts[fact]}" is only heard before the reveal.', "Show it as well. Many people watch without sound."))
        elif fact in elsewhere:
            found.append(finding("needs-recap", fact, f'The reveal needs "{facts[fact]}", which only {sibling["title"]} shows.',
                                 "Show it here before the reveal, or build the reveal on something else."))
        else:
            found.append(finding("clue-missing", fact, f'The reveal needs "{facts[fact]}", but no earlier beat gives it.', "Show it in a beat before the reveal."))
    if story["reveal"] in seen | heard:
        early = next(b["id"] for b in before if story["reveal"] in b["seen"] + b["heard"])
        found.append(finding("reveal-early", early, "This beat already gives the reveal away.", "Hide it, or move the reveal here and cut what follows."))
    if story["reveal"] not in reveal["seen"]:
        how = "only heard, not seen" if story["reveal"] in reveal["heard"] else "not in the reveal beat"
        found.append(finding("reveal-missing", reveal["id"], f"The revealed fact is {how}.", "Make the picture tell it. Add the fact to this beat's seen list once it does."))
    first, last = beats[0], beats[-1]
    if first["scene"] != last["scene"] and not set(first["props"]) & set(last["props"]):
        found.append(finding("loop-link", last["id"], "The last beat shares no scene or prop with the first.", "End on a shape, object or movement that the first frame continues."))
    return found


def _given(beats):
    return {f for beat in beats for f in [*beat["seen"], *beat["heard"]]}


def _continuity(beats, story, alone):
    """Prop, knowledge and place checks. For a pair this runs twice: each part alone, then both on one clock.

    A part alone may open on props the other part has already moved, and on things a character learned there.
    So its props start as first seen, and knowledge is judged only on the shared clock.
    """
    part = alone and bool(story.get("pair"))
    found, facts, order = [], story["facts"], in_story_order(beats)
    props = {name: "" if part else p["start"] for name, p in story["props"].items()}
    left_by = {}
    knows = {who: set(c["knows"]) for who, c in story["cast"].items()}
    for beat in order:
        for name, state in beat["props"].items():
            if props[name] and _same(props[name]) != _same(state["is"]):
                was = f'{left_by.get(name, "its starting state")} left {name} "{props[name]}", but here it is "{state["is"]}"'
                if state["offscreen"]:
                    found.append(finding("prop-offscreen", beat["id"], f"{was}. Reason given: {state['offscreen']}", "Will a viewer accept this without seeing it happen?"))
                else:
                    found.append(finding("prop-state", beat["id"], f"{was}.", "Correct one of them, show the change, or give a reason in offscreen."))
            props[name], left_by[name] = state["becomes"] or state["is"], beat["id"]
        for who, learned in beat["learns"].items():
            knows[who].update(learned)
        for who, needed in beat["uses"].items():
            for fact in needed:
                if fact not in knows[who] and not part:
                    later = next((b["id"] for b in order if fact in b["learns"].get(who, [])), None)
                    found.append(finding("knowledge", beat["id"], f'{_name(story, who)} acts on "{facts[fact]}" '
                                         + (f"but learns it later, in {later}." if later else "but never learns it."),
                                         "Let them learn it first, or change what they do."))
    moments = {}
    for beat in order:
        for who in beat["cast"]:
            scene, other = moments.setdefault((beat["at"], who), (beat["scene"], beat["id"]))
            if scene != beat["scene"]:
                found.append(finding("two-places", beat["id"], f"{_name(story, who)} is also in {scene} at the same moment (beat {other}).", "Change the time of one beat, or who is in it."))
    return found


def _viewer(story, sibling):
    """Checks that depend on screen order, which is the only order a viewer has."""
    found, given, beats = [], set(), story["beats"]
    elsewhere = _given(sibling["beats"]) if sibling else set()
    shown = {story["reveal"]}  # hiding the reveal is the point of a mystery
    here = _given(beats)
    for number, beat in enumerate(beats):
        given |= {*beat["seen"], *beat["heard"]}
        for line in beat["say"]:
            if line["who"] not in {"narrator", *beat["cast"]} and not line["off"]:
                found.append(finding("speaker-absent", beat["id"], f'{_name(story, line["who"])} speaks but is not in the beat.', 'Add them to cast, or mark the line "off": true.'))
        if number and beat["at"] < beats[number - 1]["at"] and not beat["time_cue"]:
            found.append(finding("time-cue", beat["id"], f"The story jumps back from {beats[number - 1]['at']:g} to {beat['at']:g} minutes with nothing to show it.", "Write a time_cue that can be seen, not only heard."))
        for who, needed in beat["uses"].items():
            for fact in needed:
                if fact in given | shown:
                    continue
                shown.add(fact)
                if fact in elsewhere and fact not in here:
                    found.append(finding("needs-recap", beat["id"], f'{_name(story, who)} acts on "{story["facts"][fact]}", which only {sibling["title"]} shows.',
                                         "Show it here in one glance, or remove the dependence."))
                else:
                    found.append(finding("viewer-behind", beat["id"], f'{_name(story, who)} acts on "{story["facts"][fact]}" before the viewer has it.', "Is that a hook or a confusion? Ask someone who has not read the script."))
    choices = [b for b in beats if b["role"] == "choice"]
    results = [b for b in beats if b["role"] == "consequence"]
    if choices and results and max(b["at"] for b in results) <= min(b["at"] for b in choices):
        found.append(finding("cause-order", results[0]["id"], "In story time the consequence does not come after the choice.", "Correct the times, or the roles."))
    return found


def _recap_talk(story):
    found = []
    for beat in story["beats"]:
        for words in [line["line"] for line in beat["say"]] + [beat["text"], beat["time_cue"]]:
            match = RECAP.search(words)
            if match:
                found.append(finding("recap-talk", beat["id"], f'"{match[0]}" tells the viewer they have missed something.', "Cut it. Show the one thing they need instead."))
    return found


def check_pair(pair: dict, parts: list) -> list:
    """Both episodes on one clock, then the two questions."""
    one = parts[0]
    both = {**one, **{key: {**one[key], **parts[1][key]} for key in ("facts", "cast", "props")}}
    beats = [{**beat, "id": f"part {part['part']}: {beat['id']}"} for part in parts for beat in part["beats"]]
    said = {(f["rule"], f["message"]) for part in parts for f in _continuity(part["beats"], part, alone=True)}
    found = [f for f in _continuity(beats, both, alone=False) if (f["rule"], re.sub(r"part [12]: ", "", f["message"])) not in said]
    asked = {q["asked_by"] for q in pair["questions"]}
    for number in (1, 2):
        if number not in asked:
            found.append(finding("pair-question", f"part {number}", f"{parts[number - 1]['title']} leaves no question for the other part to change.", "Leave one visible thing unexplained after the reveal."))
    for q in pair["questions"]:
        found += _question(q, parts)
    return found


def _question(q, parts):
    if q["asked_by"] == q["changed_by"]:
        return [finding("pair-question", f"part {q['asked_by']}", "The same part asks and changes this question.", "The other episode must change it.")]
    asking, changing = parts[q["asked_by"] - 1], parts[q["changed_by"] - 1]
    asked = next(b for b in asking["beats"] if b["id"] == q["beat"])
    changed = next(b for b in changing["beats"] if b["id"] == q["changed_in"])
    where, found = f"part {q['asked_by']}: {q['beat']}", []
    def bad(message, do): found.append(finding("pair-question", where, message, do))
    if q["prop"] not in asked["props"]:
        bad(f"The question is about {q['prop']}, which this beat does not show.", "Put it on screen. A question only in dialogue is lost on mute.")
    if q["prop"] not in changed["props"]:
        bad(f"Part {q['changed_by']} answers in {q['changed_in']}, but {q['prop']} is not on screen there.", "Show the same object in both episodes.")
    if q["fact"] not in changed["seen"]:
        bad(f"The answer is not seen in part {q['changed_by']}, beat {q['changed_in']}.", "Show the answer, and add it to that beat's seen list.")
    if q["fact"] in _given(asking["beats"]):
        bad("The asking episode already gives the answer.", "Hold it back, or ask something else.")
    if q["before"] == q["after"]:
        bad("The viewer believes the same thing before and after.", "Say what the other episode changes.")
    return found


def _name(story, who):
    return story["cast"][who]["name"] or who


def _same(state):
    return " ".join(re.findall(r"\w+", state.lower()))


