"""Turn five ingredients into a timed beat sheet to finish by hand.

There is no language model here. The tool places your own sentences, times them, sets word limits and asks
questions. It marks everything it cannot know as TO WRITE, and `check` refuses to pass a draft until those are gone.
"""
from __future__ import annotations

from collections import Counter

from .words import shared_words

# Each beat: role, ingredient it stages, story minute, seconds, most words, what to work out, how a jump back is shown.
SHAPES = {
    "evidence_first": ("Open on the odd thing itself. Best when the clue is strange enough to film.", (
        ("hook", "visual_clue", 0, 3.5, 7, "What is the clue doing in frame one? Something must already be moving.", ""),
        ("clue", "premise", 1, 4.5, 9, "Who needs this explained, and what do they wrongly expect?", ""),
        ("choice", "choice", 2, 4.5, 8, "What does the other option look like? Put both in one shot.", ""),
        ("consequence", "consequence", 3, 4.5, 6, "What breaks, moves or leaves because of the choice?", ""),
        ("reveal", "payoff", 4, 5, 8, "Which object from frame one looks different now?", ""),
        ("tag", "", 5, 3, 4, "Which movement here is finished by frame one?", ""))),
    "misread": ("The clue is seen early and explained wrongly. Best when there is an innocent reading.", (
        ("hook", "premise", 0, 3.5, 8, "Who states the wrong idea, and why would we believe them?", ""),
        ("clue", "visual_clue", 1, 5, 6, "How can the clue sit in plain sight while attention is on something else?", ""),
        ("choice", "choice", 2, 4, 6, "Show the choice being made because of the wrong idea.", ""),
        ("consequence", "consequence", 3, 4.5, 6, "What goes wrong that the wrong idea cannot explain?", ""),
        ("reveal", "payoff", 4, 5, 8, "Repeat the clue shot. What single change makes it mean the opposite?", ""),
        ("tag", "", 5, 3, 4, "Who else still believes the wrong idea?", ""))),
    "wrong_fix": ("Someone repairs the odd thing, and the repair shows why it was there. Best with a rule or a system.", (
        ("hook", "premise", 0, 3.5, 9, "What is being measured, checked or repaired as we arrive?", ""),
        ("clue", "visual_clue", 1, 4.5, 5, "What trace did people leave on it?", ""),
        ("choice", "choice", 2, 4, 4, "Make the repair one clear hand movement.", ""),
        ("consequence", "consequence", 60, 5.5, 6, "Who is hurt by the repair? Show their face, not a crowd.", ""),
        ("reveal", "payoff", 61, 5, 5, "Who knew all along? How does one look or gesture say so?", ""),
        ("tag", "", 120, 3.5, 4, "Does the fixer undo it? Show only the hand.", ""))),
    "aftermath_first": ("Open on the damage, then find the cause. Best when the consequence is the strongest picture.", (
        ("hook", "consequence", 10, 3.5, 6, "Which piece is still falling, spinning or dripping in frame one?", ""),
        ("clue", "visual_clue", 0, 5, 8, "What would be here if the obvious explanation were true, and is missing?", "TO WRITE: what the viewer sees that shows we went back"),
        ("choice", "choice", 5, 4.5, 6, "Why would a decent person choose this?", ""),
        ("consequence", "premise", 10, 4, 4, "Return to the first shot from the other side.", ""),
        ("reveal", "payoff", 11, 5, 6, "What did the first shot leave out of frame?", ""),
        ("tag", "", 12, 3, 4, "Can the last piece of damage be the first frame?", ""))),
    "backwards": ("Each beat is earlier than the last. Best when the ending is funny or puzzling by itself.", (
        ("hook", "consequence", 20, 4.5, 7, "What question does everyone in the shot want to ask?", ""),
        ("clue", "visual_clue", 12, 4.5, 6, "What is on somebody that they have not noticed?", "TO WRITE: a rewind the viewer can see"),
        ("consequence", "premise", 6, 4, 4, "What was left behind here?", "TO WRITE: a rewind the viewer can see"),
        ("choice", "choice", 4, 4.5, 4, "Show what is given up.", "TO WRITE: a rewind the viewer can see"),
        ("reveal", "payoff", 5, 5, 6, "Who was it for, and do they know?", ""),
        ("tag", "", 7, 3, 3, "How does this earliest moment push open the first frame?", ""))),
    "layers": ("Something is uncovered piece by piece. Best when the truth is hidden under a surface.", (
        ("hook", "visual_clue", 0, 4, 6, "Whose hand is uncovering it, and with what tool?", ""),
        ("clue", "premise", 5, 4.5, 8, "Which detail disagrees with the official story?", ""),
        ("choice", "choice", 10, 4.5, 6, "Who wants it left covered? Put them in the doorway.", ""),
        ("consequence", "consequence", 60, 4, 4, "What is lost by going on?", ""),
        ("reveal", "payoff", 61, 5.5, 7, "Pull back. What was the whole picture?", ""),
        ("tag", "", 120, 3, 4, "What else has the same surface?", ""))),
    "same_view": ("One framing, repeated, with one change each time. Best for something that creeps.", (
        ("hook", "premise", 0, 3.5, 5, "What is ordinary about this view, apart from one thing?", ""),
        ("clue", "visual_clue", 60, 4, 5, "What small thing inside the room changes along with it?", ""),
        ("clue", "", 120, 3.5, 3, "Same framing. What is worse?", ""),
        ("choice", "choice", 180, 4.5, 4, "What safe option is put down?", ""),
        ("consequence", "consequence", 240, 3.5, 0, "Same framing, worst version. Let it be silent.", ""),
        ("reveal", "payoff", 241, 6, 6, "Leave the framing for the first time. What was always just outside it?", ""),
        ("tag", "", 242, 3, 0, "Which movement resets the view?", ""))),
    "trail": ("Follow marks from their end to their maker. Best when the clue is a track, stain or thread.", (
        ("hook", "premise", 0, 3.5, 6, "What routine is interrupted?", ""),
        ("clue", "visual_clue", 10, 5, 5, "Which expected mark is missing from the trail?", ""),
        ("choice", "choice", 12, 4, 0, "What easier path is left behind?", ""),
        ("consequence", "consequence", 20, 4, 3, "What gets riskier with each step?", ""),
        ("reveal", "payoff", 21, 5.5, 5, "What was too big, small or close to be suspected?", ""),
        ("tag", "", 22, 4, 5, "What new mark does the follower leave?", ""))),
}


def suggest(card: dict, used: Counter) -> tuple[str, str]:
    """Pick a shape by word matching, then by what the batch has used least. The reason is always given."""
    def shared(a, b): return shared_words(card[a], card[b])
    if words := shared("visual_clue", "consequence"):
        names, why = ("aftermath_first", "same_view"), f"the clue and the consequence share {', '.join(words)}"
    elif words := shared("visual_clue", "choice"):
        names, why = ("wrong_fix", "misread"), f"the clue and the choice share {', '.join(words)}"
    elif words := shared("visual_clue", "payoff"):
        names, why = ("evidence_first", "layers"), f"the clue and the payoff share {', '.join(words)}"
    else:
        names, why = ("trail", "backwards"), "the clue shares no words with the later parts, so the order has to connect them"
    name = min(names, key=lambda n: (used[n], names.index(n)))
    fresh = min(SHAPES, key=lambda n: used[n])
    if used[name] > used[fresh] + 1:
        return fresh, f"{name} would fit because {why}, but this batch already uses it {used[name]} times"
    return name, f"{why[0].upper()}{why[1:]}. This is word matching, not judgement"


def draft(card: dict, shape: str, why: str = "you asked for it") -> dict:
    """A story file for `check` and `export`, holding only the writer's words and marked gaps."""
    beats, names = [], Counter()
    last = card["visual_clue"]
    for role, source, at, hold, limit, ask, cue in SHAPES[shape][1]:
        names[role] += 1
        words = card[source] if source else ""
        beats.append({
            "id": role if names[role] == 1 else f"{role}-{names[role]}", "role": role, "at": at, "scene": "place", "cast": ["lead"],
            **({"time_cue": cue} if cue else {}),
            "action": f"{words} TO WRITE: {ask} {f'Up to {limit} spoken words, or none.' if limit else 'No speech.'}".strip(),
            "hold": hold, "pause": 0.5, "say": [],
            "seen": (["clue"] if source == "visual_clue" else []) + (["turn"] if role == "reveal" else []),
            "props": {"clue-object": {"is": "TO WRITE: its state"}} if source == "visual_clue" or role in ("reveal", "tag") else {},
        })
    return {
        "id": card["id"], "title": card["title"], "setting": card["setting"] or "TO WRITE: one place that is easy to draw", "shape": shape,
        "note": f"Shape chosen: {why}.", "emotion": {k: v or "TO WRITE: a feeling" for k, v in card["emotion"].items()},
        "twist": {k: v or "TO WRITE: how the truth was hidden in plain sight" for k, v in card["twist"].items()},
        **{key: card[key] for key in ("premise", "visual_clue", "choice", "consequence", "payoff")},
        "first_frame": f"TO WRITE: {SHAPES[shape][1][0][5]}", "muted_clue": f"{last} TO WRITE: how it reads with no sound",
        "loop": {"last_frame": "TO WRITE: a movement that frame one finishes", "why": "TO WRITE: what frame one means the second time"},
        "facts": {"clue": card["visual_clue"], "turn": card["payoff"]}, "reveal": "turn", "reveal_needs": ["clue"],
        "cast": {"lead": {"look": "TO WRITE: a silhouette you would know in one second"}},
        "props": {"clue-object": {"look": "TO WRITE: the object that carries the clue"}},
        "scenes": {"place": {"look": "TO WRITE: what is in it", "reuse": "TO WRITE: what else it could be used for"}},
        "beats": beats,
    }
