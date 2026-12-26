"""Run from the story-room folder: python3 -m unittest discover -s tests"""
import ast
import contextlib
import copy
import io
import json
import random
import sys
import tempfile
import unittest
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from storyroom import checks, compare, load, report, timing  # noqa: E402
from storyroom.cli import main  # noqa: E402
from storyroom.draft import SHAPES, draft, suggest  # noqa: E402

STORIES, BROKEN, CARDS = (ROOT / "examples" / name for name in ("stories", "broken", "cards"))


def raw(name):
    return json.loads((STORIES / f"{name}.json").read_text())


def read(*drafts):
    batch = load.Batch()
    for number, item in enumerate(drafts, 1):
        load._add(batch, copy.deepcopy(item), f"draft {number}")
    return batch


def found(story, level="fix"):
    """Rule names broken by one good-looking story."""
    batch = read(story)
    assert not batch.unreadable, batch.unreadable
    return {f["rule"] for f in checks.check_story(batch.stories[0]) if f["level"] == level}


def pair_found(data):
    batch = read(data)
    assert not batch.unreadable, batch.unreadable
    a, b = batch.stories
    return [{f["rule"] for f in checks.check_story(a, sibling=b)}, {f["rule"] for f in checks.check_story(b, sibling=a)},
            {f["rule"] for f in checks.check_pair(batch.pairs[0], [a, b])}]


def beat(story, name):
    return next(b for b in story["beats"] if b["id"] == name)


def run(*args):
    out, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        code = main([str(a) for a in args])
    return code, out.getvalue(), err.getvalue()


class Folder(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name)


class Examples(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.batch = load.load([STORIES])

    def test_six_alone_and_two_pairs(self):
        self.assertEqual([], self.batch.unreadable)
        self.assertEqual(6, sum("pair" not in s for s in self.batch.stories))
        self.assertEqual(2, len(self.batch.pairs))

    def test_no_example_breaks_a_rule(self):
        code, out, err = run("check", STORIES)
        self.assertEqual((0, ""), (code, err), out)

    def test_every_example_is_20_to_30_seconds_even_read_slowly(self):
        for story in self.batch.stories:
            m = timing.measure(story)
            self.assertGreaterEqual(m["runtime_fast_read"], 20, story["id"])
            self.assertLessEqual(m["runtime_slow_read"], 30, story["id"])

    def test_examples_vary(self):
        for key, counts in compare.spread(self.batch.stories).items():
            self.assertLessEqual(max(counts.values()), 2, key)
        self.assertEqual(10, len(compare.spread(self.batch.stories)["twist"]))
        self.assertEqual([], compare.compare(self.batch.stories)[1])

    def test_each_part_passes_without_the_other(self):
        for name in ("the-snowman-is-closer", "the-door-frame"):
            for number in (0, 1):
                data = raw(name)
                part = data["parts"][number]
                for key, things in data["shared"].items():
                    part[key] = {**things, **part.get(key, {})}
                batch = read(part)
                self.assertEqual([], batch.unreadable)
                rules = {f["rule"] for f in checks.check_story(batch.stories[0]) if f["level"] == "fix"}
                self.assertLessEqual(rules, {"prop-state"}, "only the props the other part moved may look odd alone")

    def test_every_score_has_a_reason_and_an_author(self):
        for story in self.batch.stories:
            for review in story["review"]:
                self.assertIn("not an audience", review["by"])
                self.assertEqual(set(load.CRITERIA), set(review["scores"]))

    def test_committed_reports_are_current(self):
        with tempfile.TemporaryDirectory() as temp:
            self.assertEqual(0, run("export", STORIES, "--out", temp)[0])
            made = {p.name: p.read_text() for p in Path(temp).iterdir()}
        kept = {p.name: p.read_text() for p in (ROOT / "examples" / "reports").iterdir()}
        self.assertEqual(set(made), set(kept))
        for name in made:
            self.assertEqual(made[name], kept[name], f"{name} is out of date. Export the examples again")


class Malformed(Folder):
    def problems(self, text, name="x.json"):
        path = self.folder / name
        path.write_bytes(text if isinstance(text, bytes) else text.encode())
        batch = load.load([path])
        self.assertEqual([], batch.stories)
        return " ".join(p for u in batch.unreadable for p in u["problems"])

    def test_bad_files_are_explained(self):
        for text, words in (("", "line 1"), ("{", "not valid JSON"), ("[]", "no drafts"), ("7", "must be an object"), ("null", "must be an object"),
                            (b"\xff\xfe\x00", "UTF-8"), ('{"title": "a", "title": "b"}', "twice"), ('{"title": NaN}', "NaN"),
                            ("[" * 200_000, "nested too deeply"), ('{"title": "!!!"}', "no plain letters"), ("[[]]", "not a list")):
            with self.subTest(text=text[:20]):
                self.assertIn(words, self.problems(text))

    def test_bad_cards_are_explained(self):
        self.assertIn('did you mean "premise"', self.problems("premis: x", "x.txt"))
        self.assertIn("repeats", self.problems("title: a\ntitle: b", "x.txt"))
        self.assertIn("no cards", self.problems("# nothing", "x.txt"))

    def test_every_problem_is_listed_at_once(self):
        batch = load.load([BROKEN / "malformed-fields.json"])
        text = "\n".join(batch.unreadable[0]["problems"])
        for words in ('did you mean "payoff"', "beats[2].hold: must be a number", 'did you mean "hill"', "beats[4].cast: must be a list", "between 1 and 5", "too short"):
            self.assertIn(words, text)

    def test_numbers_must_be_sane(self):
        for bad in (True, "4", -1, 0, 1e9, None, 10 ** 400, float("inf")):
            story = raw("one-boot")
            story["beats"][0]["hold"] = bad
            self.assertEqual(1, len(read(story).unreadable), bad)

    def test_ids_cannot_leave_the_folder(self):
        for bad in ("../x", "/etc/x", "a b", "A", "batch", "x" * 61, "a/b", "a\nb"):
            story = raw("one-boot")
            story["id"] = bad
            self.assertTrue(read(story).unreadable, bad)

    def test_one_bad_draft_does_not_stop_the_rest(self):
        good, bad = raw("one-boot"), raw("the-extra-hand")
        bad["beats"][0]["hold"] = "long"
        path = self.folder / "mixed.json"
        path.write_text(json.dumps([bad, good]))
        code, out, err = run("check", path)
        self.assertEqual(2, code)
        self.assertIn("one-boot (", out)
        self.assertIn("mixed.json, draft 1", err)

    def test_repeated_ids_are_refused_even_inside_a_pair(self):
        lone, pair = raw("one-boot"), raw("the-door-frame")
        lone["id"] = "shrinking"
        batch = read(lone, pair, raw("the-extra-hand"))
        load._refuse_repeated_ids(batch)
        self.assertEqual((["the-extra-hand"], []), ([s["id"] for s in batch.stories], batch.pairs))

    def test_pairs_need_two_parts_and_real_beats(self):
        pair = raw("the-door-frame")
        pair["parts"].pop()
        self.assertIn("exactly 2", " ".join(read(pair).unreadable[0]["problems"]))
        pair = raw("the-door-frame")
        pair["questions"][0]["beat"] = "nee"
        self.assertIn('did you mean "knee"', " ".join(read(pair).unreadable[0]["problems"]))

    def test_random_damage_never_crashes(self):
        """Swap random parts of real drafts for junk. Each result is refused with reasons, or checked and exported."""
        rng, junk = random.Random(3), [None, True, -1, 3.5, "", "x", "hook", [], ["x"], [None], [[1]], {}, {"x": 1}, {"is": 2}]
        sources = [raw(p.stem) for p in sorted(STORIES.glob("*.json"))]
        refused = 0
        for _ in range(1500):
            data = copy.deepcopy(rng.choice(sources))
            for _ in range(rng.randint(1, 2)):
                node = data
                while True:
                    keys = list(node) if isinstance(node, dict) else range(len(node))
                    key = rng.choice(list(keys))
                    if isinstance(node[key], (dict, list)) and node[key] and rng.random() < 0.8:
                        node = node[key]
                    else:
                        break
                if rng.random() < 0.3:
                    del node[key]
                else:
                    node[key] = copy.deepcopy(rng.choice(junk))
                if not data:
                    break
            batch = read(data)
            if batch.unreadable:
                refused += 1
                self.assertTrue(all(u["problems"] for u in batch.unreadable))
                continue
            findings = {}
            for pair in batch.pairs:
                findings[pair["id"]] = checks.check_pair(pair, batch.stories)
                report.pair_markdown(pair, batch.stories, findings[pair["id"]])
            for n, story in enumerate(batch.stories):
                other = batch.stories[1 - n] if batch.pairs else None
                report.story_markdown(story, checks.check_story(story, sibling=other), timing.PACE)
        self.assertTrue(500 < refused < 1500, refused)


class Timing(unittest.TestCase):
    def test_words(self):
        for line, count in (("Don't stop.", 2), ("well-known", 2), ("Wait — what?", 2), ("", 0), ("It’s over", 2), ("Ça va?", 2)):
            self.assertEqual(count, timing.words(line), line)

    def test_runtime_by_hand(self):
        story = read(raw("one-boot")).stories[0]
        story["beats"] = story["beats"][:1]
        b = story["beats"][0]
        b.update(hold=1.0, pause=0.6, text="")  # "What happened to your shoe?" "Traffic." = 6 words, 2 lines
        self.assertAlmostEqual(6 / 2.6 + 2 * 0.25 + 0.6, timing.measure(story)["runtime"], 2)
        b["hold"] = 9
        self.assertEqual(9, timing.measure(story)["runtime"])
        b.update(text="word " * 40)
        self.assertAlmostEqual(40 * 0.35, timing.measure(story)["runtime"], 2)

    def test_overlong_dialogue(self):
        story = load.load([BROKEN / "overlong-dialogue.json"]).stories[0]
        rules = {f["rule"] for f in checks.check_story(story)}
        self.assertLessEqual({"runtime", "talk-share", "talk-overrun", "line-length"}, rules)

    def test_too_short(self):
        story = raw("one-boot")
        for b in story["beats"]:
            b["hold"] = 1
        self.assertIn("runtime", found(story))

    def test_limits_are_inclusive(self):
        story = raw("one-boot")
        for b in story["beats"]:
            b.update(say=[], hold=5, pause=0, text="")
        self.assertNotIn("runtime", found(story))  # 6 beats of 5 s is exactly 30
        story["beats"][0]["hold"] = 5.1
        self.assertIn("runtime", found(story))

    def test_effort_explains_itself(self):
        for story in load.load([STORIES]).stories:
            e = timing.effort(story)
            self.assertEqual(e["points"], sum(w["points"] for w in e["why"]))


class FairPlay(unittest.TestCase):
    def test_clue_missing_and_heard_only(self):
        story = load.load([BROKEN / "clue-only-heard.json"]).stories[0]
        rules = {f["rule"]: f["where"] for f in checks.check_story(story) if f["level"] == "fix"}
        self.assertEqual({"clue-missing": "no-footprints", "clue-heard-only": "keep-cold"}, rules)

    def test_clue_after_the_reveal_does_not_count(self):
        story = raw("one-boot")
        beat(story, "boot")["seen"].remove("pink-smear")
        beat(story, "doors")["seen"] = ["pink-smear"]
        self.assertIn("clue-missing", found(story))

    def test_no_clues_listed(self):
        story = raw("one-boot")
        story["reveal_needs"] = []
        self.assertIn("clue-missing", found(story))

    def test_reveal_given_early_or_never(self):
        story = raw("one-boot")
        beat(story, "boot")["seen"].append(story["reveal"])
        self.assertIn("reveal-early", found(story))
        story = raw("one-boot")
        beat(story, "umbrella").update(seen=[], heard=[story["reveal"]])
        self.assertIn("reveal-missing", found(story))

    def test_no_reveal_beat(self):
        story = raw("one-boot")
        beat(story, "umbrella")["role"] = "tag"
        self.assertIn("roles", found(story))
        report.story_markdown(read(story).stories[0], [], timing.PACE)

    def test_loop_without_a_link(self):
        story = raw("one-boot")
        beat(story, "doors").update(scene="hill", props={})
        self.assertIn("loop-link", found(story, "look"))


class Continuity(unittest.TestCase):
    def test_broken_example(self):
        story = load.load([BROKEN / "broken-continuity.json"]).stories[0]
        rules = Counter(f["rule"] for f in checks.check_story(story) if f["level"] == "fix")
        self.assertEqual({"prop-state": 2, "knowledge": 1, "two-places": 1}, dict(rules))

    def test_backwards_story_is_judged_in_story_order(self):
        self.assertEqual(set(), found(raw("one-boot")))
        story = raw("one-boot")
        beat(story, "umbrella")["at"] = 21  # now she learns it after she uses it
        self.assertIn("knowledge", found(story))

    def test_jump_back_needs_a_cue(self):
        story = raw("one-boot")
        beat(story, "crushed")["time_cue"] = ""
        self.assertIn("time-cue", found(story))

    def test_consequence_before_choice(self):
        story = raw("the-ants-knew")
        beat(story, "squeak")["at"] = 1.5
        self.assertIn("cause-order", found(story))

    def test_absent_speaker(self):
        story = raw("breaking-out")
        del beat(story, "pods")["say"][0]["off"]
        self.assertIn("speaker-absent", found(story))

    def test_off_screen_change_needs_a_reason(self):
        story = raw("the-extra-hand")
        self.assertIn("prop-offscreen", found(story, "look"))
        del beat(story, "next")["props"]["swab"]["offscreen"]
        self.assertIn("prop-state", found(story))


class Pairs(unittest.TestCase):
    def test_second_episode_that_needs_a_recap(self):
        batch = load.load([BROKEN / "needs-recap.json"])
        first, second = batch.stories
        rules = Counter(f["rule"] for f in checks.check_story(second, sibling=first) if f["level"] == "fix")
        self.assertEqual({"needs-recap": 2, "recap-talk": 1}, dict(rules))
        self.assertIn("pair-question", {f["rule"] for f in checks.check_pair(batch.pairs[0], batch.stories)})

    def test_first_episode_that_needs_the_second(self):
        """Either part may be seen first, so the check runs both ways."""
        data = raw("the-door-frame")
        fact = data["parts"][1]["facts"].pop("house-empty")
        data["shared"]["facts"]["house-empty"] = fact
        data["parts"][0]["reveal_needs"].append("house-empty")
        self.assertIn("needs-recap", pair_found(data)[0])

    def test_contradiction_between_episodes(self):
        data = raw("the-snowman-is-closer")
        beat(data["parts"][1], "bandage")["props"]["axe"] = {"is": "on the ground"}
        first, second, both = pair_found(data)
        self.assertNotIn("prop-state", first | second)
        self.assertIn("prop-state", both)

    def test_question_must_be_visible_and_unanswered(self):
        data = raw("the-door-frame")
        del beat(data["parts"][1], "first-line")["props"]["frame"]
        self.assertIn("pair-question", pair_found(data)[2])
        data = raw("the-door-frame")
        beat(data["parts"][0], "knee")["seen"].append("baby-mark")
        self.assertIn("pair-question", pair_found(data)[2])
        data = raw("the-door-frame")
        data["questions"][0]["changed_by"] = 1
        data["questions"][0]["changed_in"] = "hole"
        self.assertIn("pair-question", pair_found(data)[2])


class Batches(Folder):
    def test_near_duplicate_with_new_names(self):
        a, b, c = load.load([CARDS / "batch.txt"]).stories
        flagged = [f["where"] for f in compare.compare([a, b, c])[1] if f["rule"] == "near-duplicate"]
        self.assertEqual([f"{a['id']} and {c['id']}"], flagged)

    def test_same_design_in_different_words(self):
        story, other = raw("no-fault-found"), raw("no-fault-found")
        other.update(id="other", premise="Loaves vanish nightly.", visual_clue="Crumbs lead upstairs.", choice="Bolt every cupboard.",
                     consequence="An infant howls.", payoff="Neighbours were feeding somebody hungry.")
        pairings, flagged = compare.compare(read(story, other).stories)
        self.assertLess(pairings[0]["words"], compare.WORDS_LIMIT)
        self.assertIn("near-duplicate", {f["rule"] for f in flagged})

    def test_overused_twist(self):
        stories = [copy.deepcopy(raw("one-boot")) for _ in range(4)]
        for n, story in enumerate(stories):
            story["id"] = f"s-{n}"
        self.assertIn("overused", {f["rule"] for f in compare.compare(read(*stories).stories)[1]})

    def test_drafts_use_the_writers_words_and_are_not_finished(self):
        out = self.folder / "new.json"
        self.assertEqual(0, run("draft", CARDS / "batch.txt", "--out", out)[0])
        batch = load.load([out])
        self.assertEqual([], batch.unreadable)
        self.assertEqual(3, len({s["shape"] for s in batch.stories}))
        for story in batch.stories:
            self.assertEqual({"unfinished"}, {f["rule"] for f in checks.check_story(story) if f["level"] == "fix"})
            text = " ".join(b["action"] for b in story["beats"])
            for key in load.INGREDIENTS:
                self.assertIn(story[key], text)
        self.assertEqual(1, run("check", out)[0])

    def test_every_shape_gives_a_readable_draft_in_time(self):
        card = load.load([CARDS / "batch.txt"]).stories[0]
        for name in SHAPES:
            batch = read(draft(card, name))
            self.assertEqual([], batch.unreadable, name)
            self.assertEqual({"unfinished"}, {f["rule"] for f in checks.check_story(batch.stories[0]) if f["level"] == "fix"}, name)

    def test_shapes_are_spread_over_a_batch(self):
        card, used = load.load([CARDS / "batch.txt"]).stories[0], Counter()
        for _ in range(16):
            used[suggest(card, used)[0]] += 1
        self.assertGreaterEqual(len(used), 6)
        self.assertLessEqual(max(used.values()), 4)

    def test_card_with_a_missing_ingredient(self):
        path = self.folder / "card.txt"
        path.write_text("title: Half a card\npremise: Something odd.")
        self.assertEqual(1, run("check", path)[0])
        code, out, _ = run("draft", path, "--out", self.folder / "d.json")
        self.assertEqual(1, code)
        self.assertIn("payoff is missing", out)
        self.assertFalse((self.folder / "d.json").exists())


class Files(Folder):
    def test_export_holds_everything_asked_for(self):
        self.assertEqual(0, run("export", STORIES / "one-boot.json", "--out", self.folder / "out")[0])
        data = json.loads((self.folder / "out" / "one-boot.json").read_text())
        self.assertEqual({"spoken_words", "estimated_runtime_seconds", "first_frame_action", "muted_viewing_clue", "payoff", "last_to_first_loop",
                          "required_props", "scenes", "production_effort"}, set(data["summary"]))
        self.assertTrue(all(data["summary"].values()))
        self.assertNotIn("opinions", data["measured"])
        text = (self.folder / "out" / "one-boot.md").read_text()
        for words in ("Spoken words", "Estimated runtime", "First-frame action", "Muted-viewing clue", "Payoff", "Last-to-first loop", "Required props", "Reusable scenes", "Production effort"):
            self.assertIn(f"| {words} |", text)
        self.assertLess(text.index("## Measured"), text.index("## Opinions"))

    def test_other_peoples_files_are_left_alone(self):
        (self.folder / "batch.md").write_text("my notes")
        code, _, err = run("export", STORIES / "one-boot.json", "--out", self.folder)
        self.assertEqual(2, code)
        self.assertIn("left alone", err)
        self.assertEqual(["batch.md"], [p.name for p in self.folder.iterdir()])
        path = self.folder / "edits.json"
        path.write_text("{}")
        self.assertEqual(2, run("draft", CARDS / "batch.txt", "--out", path)[0])
        self.assertEqual("{}", path.read_text())

    def test_exporting_twice_replaces_our_own_files(self):
        for _ in range(2):
            self.assertEqual(0, run("export", STORIES / "one-boot.json", "--out", self.folder)[0])

    def test_markdown_cannot_be_broken_by_a_draft(self):
        story = raw("one-boot")
        story["payoff"] = "a | b <script>alert(1)</script> `x`"
        text = report.story_markdown(read(story).stories[0], [], timing.PACE)
        self.assertNotIn("<script>", text)
        self.assertIn("a \\| b", text)

    def test_unscored_draft_asks_a_person(self):
        story = raw("one-boot")
        del story["review"]
        text = report.story_markdown(read(story).stories[0], [], timing.PACE)
        self.assertIn("Not scored yet", text)

    def test_cards_and_unreadable_drafts_are_reported(self):
        self.assertEqual(2, run("export", CARDS, BROKEN, "--out", self.folder)[0])
        self.assertIn("Could not be read", (self.folder / "batch.md").read_text())

    def test_readme_lists_the_real_rules(self):
        self.assertIn(report.rules_markdown().strip(), (ROOT / "README.md").read_text())

    def test_only_offline_standard_library_imports(self):
        allowed = {"__future__", "argparse", "collections", "dataclasses", "difflib", "itertools", "json", "pathlib", "re", "sys", "storyroom"}
        for path in [ROOT / "story_room.py", *(ROOT / "storyroom").glob("*.py")]:
            for node in ast.walk(ast.parse(path.read_text())):
                names = [a.name for a in node.names] if isinstance(node, ast.Import) else [node.module or ""] if isinstance(node, ast.ImportFrom) and not node.level else []
                self.assertLessEqual({n.split(".")[0] for n in names}, allowed, path.name)


if __name__ == "__main__":
    unittest.main()
