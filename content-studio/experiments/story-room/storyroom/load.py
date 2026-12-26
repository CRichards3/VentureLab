"""Read cards (.txt) and stories (.json), and say exactly what is wrong with a bad one.

One unreadable draft never stops the rest of a batch.
"""
from __future__ import annotations

import difflib
import json
import re
from dataclasses import dataclass, field
from pathlib import Path

INGREDIENTS = ("premise", "visual_clue", "choice", "consequence", "payoff")
ROLES = ("hook", "clue", "choice", "consequence", "reveal", "tag")
CRITERIA = ("surprise", "fair_clue", "feeling", "clear_muted", "second_watch")
SLUG = re.compile(r"[a-z0-9]+(-[a-z0-9]+)*")
MAX_FILE = 2_000_000

STORY_KEYS = {
    "id", "title", "setting", "told_by", "shape", "emotion", "twist", *INGREDIENTS, "first_frame", "muted_clue",
    "loop", "facts", "reveal", "reveal_needs", "cast", "props", "scenes", "beats", "review", "note",
}
BEAT_KEYS = {
    "id", "role", "at", "time_cue", "scene", "cast", "action", "hold", "pause", "text", "say", "seen", "heard",
    "learns", "uses", "props", "special",
}
PAIR_KEYS = {"kind", "id", "title", "why_two", "shared", "parts", "questions", "note"}
SHARED_KEYS = {"facts", "cast", "props", "scenes"}
QUESTION_KEYS = {"asked_by", "beat", "prop", "question", "before", "changed_by", "changed_in", "fact", "after"}
SPECIAL = ("animal", "breakage", "cloth", "crowd", "fog", "smoke", "vehicle", "water", "particles")


@dataclass
class Batch:
    stories: list = field(default_factory=list)
    pairs: list = field(default_factory=list)
    unreadable: list = field(default_factory=list)  # [{"where": ..., "problems": [...]}]


class Problems(list):
    """Collects every problem in one draft, so a writer fixes them in one go."""

    def add(self, path: str, message: str) -> None:
        self.append(f"{path}: {message}" if path else message)

    def text(self, data: dict, key: str, path: str, required: bool = True) -> str:
        value = data.get(key)
        if value is None or (isinstance(value, str) and not value.strip()):
            if required:
                self.add(f"{path}{key}", "is missing or empty")
            return ""
        if not isinstance(value, str):
            self.add(f"{path}{key}", f"must be text, not {kind(value)}")
            return ""
        return " ".join(value.split())

    def number(self, data: dict, key: str, path: str, low: float, high: float, default: float | None = None) -> float:
        value = data.get(key, default)
        if value is None:
            self.add(f"{path}{key}", "is missing")
        elif isinstance(value, bool) or not isinstance(value, (int, float)):
            self.add(f"{path}{key}", f"must be a number, not {kind(value)}")
        elif not low <= value <= high:
            self.add(f"{path}{key}", f"must be between {low:g} and {high:g}, not {value}")
        else:
            return value
        return default if default is not None else low

    def group(self, data: dict, key: str, path: str, want: type, required: bool = False):
        value = data.get(key)
        if value is None:
            if required:
                self.add(f"{path}{key}", "is missing")
            return want()
        if not isinstance(value, want):
            self.add(f"{path}{key}", f"must be {'a list' if want is list else 'an object'}, not {kind(value)}")
            return want()
        return value

    def names(self, value, path: str, known: dict, what: str) -> list:
        """A list of ids, each of which must be declared."""
        if not isinstance(value, list):
            self.add(path, f"must be a list, not {kind(value)}")
            return []
        good = []
        for item in value:
            if not isinstance(item, str):
                self.add(path, f"must hold {what} names, not {kind(item)}")
            elif item not in known:
                self.add(path, f'names {what} "{item}", which is not declared{near(item, known)}')
            elif item not in good:
                good.append(item)
        return good

    def keys(self, data: dict, allowed: set, path: str) -> None:
        for key in data:
            if key not in allowed:
                self.add(path.rstrip("."), f'has an unknown field "{key}"{near(key, allowed)}')


def kind(value) -> str:
    if value is None:
        return "nothing"
    return {bool: "true/false", int: "a number", float: "a number", str: "text", list: "a list", dict: "an object"}[type(value)]


def near(word: str, options) -> str:
    match = difflib.get_close_matches(str(word), list(options), 1, 0.6)
    return f' (did you mean "{match[0]}"?)' if match else ""


def slug(text: str) -> str:
    return "-".join(re.findall(r"[a-z0-9]+", text.lower()))[:60].strip("-")


# ---------------------------------------------------------------- files

def load(paths) -> Batch:
    batch = Batch()
    for path in _files(paths, batch):
        try:
            if path.stat().st_size > MAX_FILE:
                raise ValueError("is larger than 2 MB, so it is probably not a draft")
            text = path.read_text(encoding="utf-8-sig")
            drafts = _cards(text) if path.suffix.lower() == ".txt" else _json(text)
        except UnicodeDecodeError:
            _reject(batch, str(path), ["is not UTF-8 text. Save it again as UTF-8"])
        except RecursionError:
            _reject(batch, str(path), ["is nested too deeply to be a draft"])
        except (OSError, ValueError) as error:
            _reject(batch, str(path), [str(error)])
        else:
            for number, draft in enumerate(drafts, 1):
                _add(batch, draft, str(path) if len(drafts) == 1 else f"{path}, draft {number}")
    _refuse_repeated_ids(batch)
    return batch


def _files(paths, batch):
    for path in map(Path, paths):
        if path.is_dir():
            found = sorted(p for p in path.iterdir() if p.suffix.lower() in (".json", ".txt") and p.is_file())
            if not found:
                _reject(batch, str(path), ["holds no .json or .txt drafts"])
            yield from found
        elif not path.exists():
            _reject(batch, str(path), ["does not exist"])
        elif path.suffix.lower() not in (".json", ".txt"):
            _reject(batch, str(path), ["must be a .json story or a .txt card file"])
        else:
            yield path


def _reject(batch, where, problems):
    batch.unreadable.append({"where": where, "problems": list(problems)})


def _json(text: str) -> list:
    def no_repeats(items):
        seen = {}
        for key, value in items:
            if key in seen:
                raise ValueError(f'has the field "{key}" twice in one object. JSON would silently drop the first')
            seen[key] = value
        return seen

    def no_constants(name):
        raise ValueError(f"holds {name}, which is not a usable number")

    try:
        data = json.loads(text, object_pairs_hook=no_repeats, parse_constant=no_constants)
    except json.JSONDecodeError as error:
        raise ValueError(f"is not valid JSON at line {error.lineno}, column {error.colno}: {error.msg}") from None
    if isinstance(data, dict) and set(data) == {"stories"}:
        data = data["stories"]
    drafts = data if isinstance(data, list) else [data]
    if not drafts:
        raise ValueError("holds no drafts")
    return drafts


CARD_KEYS = {
    "id": "id", "title": "title", "setting": "setting", "premise": "premise", "clue": "visual_clue",
    "visual clue": "visual_clue", "choice": "choice", "consequence": "consequence", "payoff": "payoff",
    "emotion": "emotion", "twist": "twist",
}


def _cards(text: str) -> list:
    """Cards are "name: words" lines. Indented lines continue the one above. A line of --- starts a new card."""
    cards, card, last = [], {}, None
    for number, line in enumerate(text.splitlines() + ["---"], 1):
        if re.fullmatch(r"-{3,}\s*", line):
            if card:
                cards.append(card)
            card, last = {}, None
        elif not line.strip() or line.startswith("#"):
            continue
        elif line[0].isspace() and last:
            card[last] += " " + line.strip()
        else:
            name, colon, words = line.partition(":")
            key = CARD_KEYS.get(name.strip().lower().replace("_", " "))
            if not colon or not key:
                raise ValueError(f'line {number} should start with a card field such as "premise:", not "{line.strip()[:40]}"'
                                 + (near(name.strip().lower(), CARD_KEYS) if colon else ""))
            if key in card:
                raise ValueError(f'line {number} repeats "{name.strip()}". Put --- between cards')
            card[key], last = words.strip(), key
    if not cards:
        raise ValueError("holds no cards")
    for card in cards:
        if "emotion" in card:
            start, arrow, end = card["emotion"].partition("->")
            card["emotion"] = {"from": start.strip(), "to": end.strip()} if arrow else {"from": "", "to": start.strip()}
        if "twist" in card:
            card["twist"] = {"mechanism": card["twist"], "how": ""}
    return cards


# ---------------------------------------------------------------- one draft

def _add(batch, draft, where):
    if not isinstance(draft, dict):
        return _reject(batch, where, [f"a draft must be an object, not {kind(draft)}"])
    if draft.get("kind") == "pair" or "parts" in draft:
        return _add_pair(batch, draft, where)
    problems = Problems()
    story = _story(draft, problems, {})
    if problems:
        return _reject(batch, where, problems)
    batch.stories.append(story)


def _add_pair(batch, data, where):
    problems = Problems()
    problems.keys(data, PAIR_KEYS, "pair")
    pair = {key: problems.text(data, key, "", key in ("id", "title")) for key in ("id", "title", "why_two", "note")}
    _check_id(pair["id"], problems)
    shared = problems.group(data, "shared", "", dict)
    problems.keys(shared, SHARED_KEYS, "shared")
    parts = problems.group(data, "parts", "", list, True)
    if len(parts) != 2:
        problems.add("parts", f"must hold exactly 2 episodes, not {len(parts)}")
    stories = []
    for number, part in enumerate(parts, 1):
        if not isinstance(part, dict):
            problems.add(f"parts[{number}]", f"must be an object, not {kind(part)}")
            continue
        own = Problems()
        story = _story(part, own, shared)
        story["pair"], story["part"] = pair["id"], number
        if not story["beats"]:
            own.add("beats", "an episode of a pair needs beats")
        problems.extend(f"part {number}, {p}" for p in own)
        stories.append(story)
    pair["questions"] = _questions(problems, data, stories) if len(stories) == 2 and not problems else []
    if problems:
        return _reject(batch, where, problems)
    pair["parts"] = [story["id"] for story in stories]
    batch.pairs.append(pair)
    batch.stories.extend(stories)


def _questions(problems, data, stories):
    questions = []
    for number, item in enumerate(problems.group(data, "questions", "", list), 1):
        path = f"questions[{number}]."
        if not isinstance(item, dict):
            problems.add(path[:-1], f"must be an object, not {kind(item)}")
            continue
        problems.keys(item, QUESTION_KEYS, path)
        q = {key: problems.text(item, key, path) for key in ("beat", "prop", "question", "before", "changed_in", "fact", "after")}
        for key in ("asked_by", "changed_by"):
            q[key] = problems.number(item, key, path, 1, 2)
            if q[key] not in (1, 2):
                problems.add(path + key, "must be 1 or 2")
                return []
        for key, part in (("beat", q["asked_by"]), ("changed_in", q["changed_by"])):
            beats = {beat["id"] for beat in stories[int(part) - 1]["beats"]}
            if q[key] and q[key] not in beats:
                problems.add(path + key, f'names beat "{q[key]}", which part {part} does not have{near(q[key], beats)}')
        questions.append(q)
    return questions


def _check_id(value, problems):
    if value and (not SLUG.fullmatch(value) or len(value) > 60):
        problems.add("id", f'"{value}" must be lower-case words joined by hyphens, at most 60 characters')
    elif value == "batch":
        problems.add("id", '"batch" is kept for the batch report')


def _story(data: dict, problems: Problems, shared: dict) -> dict:
    problems.keys(data, STORY_KEYS, "story")
    has_beats = "beats" in data  # a card may lack an ingredient; check then says which
    story = {key: problems.text(data, key, "", has_beats or key == "title") for key in ("title", *INGREDIENTS)}
    story["id"] = problems.text(data, "id", "", False) if data.get("id") is not None else slug(story["title"])
    if not story["id"]:
        problems.add("id", "is missing, and the title has no plain letters to make one from")
    _check_id(story["id"], problems)
    for key in ("setting", "told_by", "shape", "first_frame", "muted_clue", "note"):
        needed = has_beats and key in ("setting", "first_frame", "muted_clue")
        story[key] = problems.text(data, key, "", needed)
    for key, fields in (("emotion", ("from", "to")), ("twist", ("mechanism", "how")), ("loop", ("last_frame", "why"))):
        group = problems.group(data, key, "", dict, has_beats)
        problems.keys(group, set(fields), key)
        story[key] = {f: problems.text(group, f, f"{key}.", has_beats) for f in fields}

    facts = {**problems.group(shared, "facts", "shared.", dict), **problems.group(data, "facts", "", dict)}
    for name, words in facts.items():
        if not isinstance(words, str) or not words.strip():
            problems.add(f"facts.{name}", "must be a sentence")
    story["facts"] = facts
    for key, fields in (("cast", ("name", "look")), ("props", ("look", "start")), ("scenes", ("look", "reuse"))):
        story[key] = _things(problems, {**problems.group(shared, key, "shared.", dict), **problems.group(data, key, "", dict)},
                             key, fields, facts)
    story["own"] = {key: [n for n in problems.group(data, key, "", dict)] for key in ("facts", "cast", "props", "scenes")}

    beats = problems.group(data, "beats", "", list)
    if has_beats and not beats:
        problems.add("beats", "must hold at least one beat. Leave the field out if this is only a card")
    story["beats"] = [_beat(problems, beat, number, story) for number, beat in enumerate(beats, 1) if _is_beat(problems, beat, number)]
    ids = [beat["id"] for beat in story["beats"]]
    for name in sorted({i for i in ids if i and ids.count(i) > 1}):
        problems.add("beats", f'two beats are both called "{name}"')
    story["reveal"] = ""
    story["reveal_needs"] = []
    if has_beats:
        reveal = problems.text(data, "reveal", "")
        if reveal and reveal not in facts:
            problems.add("reveal", f'names fact "{reveal}", which is not declared{near(reveal, facts)}')
        story["reveal"] = reveal
        story["reveal_needs"] = problems.names(data.get("reveal_needs", []), "reveal_needs", facts, "fact")
    story["review"] = _review(problems, problems.group(data, "review", "", list))
    return story


def _things(problems, group, key, fields, facts):
    things = {}
    for name, value in group.items():
        path = f"{key}.{name}"
        if not isinstance(value, dict):
            problems.add(path, f"must be an object, not {kind(value)}")
            continue
        problems.keys(value, {*fields, "knows"} if key == "cast" else set(fields), path)
        things[name] = {f: problems.text(value, f, path + ".", f == "look") for f in fields}
        if key == "cast":
            things[name]["knows"] = problems.names(value.get("knows", []), path + ".knows", facts, "fact")
    return things


def _is_beat(problems, beat, number):
    if isinstance(beat, dict):
        return True
    problems.add(f"beats[{number}]", f"must be an object, not {kind(beat)}")
    return False


def _beat(problems, data, number, story):
    path = f"beats[{number}]."
    problems.keys(data, BEAT_KEYS, path)
    beat = {"id": problems.text(data, "id", path), "action": problems.text(data, "action", path)}
    beat["role"] = problems.text(data, "role", path)
    if beat["role"] and beat["role"] not in ROLES:
        problems.add(path + "role", f'"{beat["role"]}" is not one of {", ".join(ROLES)}')
    beat["time_cue"] = problems.text(data, "time_cue", path, False)
    beat["text"] = problems.text(data, "text", path, False)
    beat["scene"] = problems.text(data, "scene", path)
    if beat["scene"] and beat["scene"] not in story["scenes"]:
        problems.add(path + "scene", f'names scene "{beat["scene"]}", which is not declared{near(beat["scene"], story["scenes"])}')
    beat["at"] = problems.number(data, "at", path, -1e7, 1e7)
    beat["hold"] = problems.number(data, "hold", path, 0.5, 60)
    beat["pause"] = problems.number(data, "pause", path, 0, 60, 0)
    beat["cast"] = problems.names(data.get("cast", []), path + "cast", story["cast"], "character")
    for key in ("seen", "heard"):
        beat[key] = problems.names(data.get(key, []), path + key, story["facts"], "fact")
    beat["special"] = problems.names(data.get("special", []), path + "special", dict.fromkeys(SPECIAL), "special effect")
    beat["say"] = []
    for n, line in enumerate(problems.group(data, "say", path, list), 1):
        where = f"{path}say[{n}]"
        if not isinstance(line, dict):
            problems.add(where, 'must look like {"who": "...", "line": "..."}')
            continue
        problems.keys(line, {"who", "line", "off"}, where)
        who = problems.text(line, "who", where + ".")
        if who and who != "narrator" and who not in story["cast"]:
            problems.add(where + ".who", f'"{who}" is not in the cast{near(who, story["cast"])}. Use "narrator" for a voice-over')
        off = line.get("off", False)
        if not isinstance(off, bool):
            problems.add(where + ".off", "must be true or false")
        beat["say"].append({"who": who, "line": problems.text(line, "line", where + "."), "off": off is True})
    for key in ("learns", "uses"):
        beat[key] = {}
        for who, facts in problems.group(data, key, path, dict).items():
            if who not in story["cast"]:
                problems.add(path + key, f'names character "{who}", who is not in the cast{near(who, story["cast"])}')
            beat[key][who] = problems.names(facts, f"{path}{key}.{who}", story["facts"], "fact")
    beat["props"] = {}
    for name, state in problems.group(data, "props", path, dict).items():
        where = f"{path}props.{name}"
        if name not in story["props"]:
            problems.add(where, f"is not declared in props{near(name, story['props'])}")
        elif not isinstance(state, dict):
            problems.add(where, 'must look like {"is": "shut", "becomes": "open"}')
        else:
            problems.keys(state, {"is", "becomes", "offscreen"}, where)
            beat["props"][name] = {k: problems.text(state, k, where + ".", k == "is") for k in ("is", "becomes", "offscreen")}
    return beat


def _review(problems, reviews):
    """Opinions. Each score must come with a name and a reason, or it is refused."""
    result = []
    for number, item in enumerate(reviews, 1):
        path = f"review[{number}]."
        if not isinstance(item, dict):
            problems.add(path[:-1], f"must be an object, not {kind(item)}")
            continue
        problems.keys(item, {"by", "scores"}, path)
        entry = {"by": problems.text(item, "by", path), "scores": {}}
        for name, score in problems.group(item, "scores", path, dict, True).items():
            where = f"{path}scores.{name}"
            if name not in CRITERIA:
                problems.add(where, f"is not one of {', '.join(CRITERIA)}")
            elif not isinstance(score, dict):
                problems.add(where, 'must look like {"score": 3, "why": "..."}')
            else:
                problems.keys(score, {"score", "why"}, where)
                value = problems.number(score, "score", where + ".", 1, 5)
                if value != int(value):
                    problems.add(where + ".score", "must be a whole number from 1 to 5")
                why = problems.text(score, "why", where + ".")
                if why and len(why.split()) < 5:
                    problems.add(where + ".why", "is too short. Say what on screen earned the score")
                entry["scores"][name] = {"score": int(value), "why": why}
        result.append(entry)
    return result


def _refuse_repeated_ids(batch):
    """Exports are named by id, so two drafts with one id would overwrite each other."""
    seen, repeated = set(), set()
    for item in [*batch.stories, *batch.pairs]:
        (repeated if item["id"] in seen else seen).add(item["id"])
    if not repeated:
        return
    for name in sorted(repeated):
        _reject(batch, name, [f'more than one draft uses the id "{name}". Give each its own'])
    lost = {p["id"] for p in batch.pairs if p["id"] in repeated or repeated & set(p["parts"])}
    batch.pairs = [p for p in batch.pairs if p["id"] not in lost]
    batch.stories = [s for s in batch.stories if s["id"] not in repeated and s.get("pair") not in lost]
