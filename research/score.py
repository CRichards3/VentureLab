#!/usr/bin/env python3
"""Compute weighted totals from scores.csv and refresh the tables in IDEA_SCORECARD.md.
Run: python3 score.py"""
import csv, pathlib, re, sys
D = pathlib.Path(__file__).resolve().parent
W = dict(demand=25, acquisition=25, diff=15, feasibility=15, economics=10, mvp=10)
ALT = {"equal": dict.fromkeys(W, 100/6),
       "demand-heavy": dict(demand=40, acquisition=20, diff=10, feasibility=10, economics=10, mvp=10),
       "builder-friendly": dict(demand=15, acquisition=15, diff=15, feasibility=25, economics=10, mvp=20)}
assert sum(W.values()) == 100
rows = list(csv.DictReader(open(D/"scores.csv", newline="")))
assert len(rows) == 24 and sum(r["seed"] == "yes" for r in rows) == 5
for r in rows:
    for k in W:
        r[k] = int(r[k]); assert 1 <= r[k] <= 5
def total(r, w): return sum(w[k]*r[k] for k in W)/5
def rank(w):
    # ties: demand, then acquisition, differentiation, economics, feasibility
    return sorted(rows, key=lambda r: (-round(total(r, w), 6), -r["demand"], -r["acquisition"], -r["diff"], -r["economics"], -r["feasibility"]))
order = rank(W)
alts = {n: {r["id"]: i+1 for i, r in enumerate(rank(w))} for n, w in ALT.items()}
t = ["| Rank | Idea | Customer | Demand | Differ. | Feasible | Acquire | Economics | MVP | **Total** | Confidence |",
     "|---|---|---|---|---|---|---|---|---|---|---|"]
s = ["| Idea | Base rank | "+" | ".join(ALT)+" |", "|---|---|"+"---|"*len(ALT)]
for i, r in enumerate(order, 1):
    seed = " (seed)" if r["seed"] == "yes" else ""
    t.append(f"| {i} | {r['idea']}{seed} | {r['customer']} | {r['demand']} | {r['diff']} | {r['feasibility']} | {r['acquisition']} | {r['economics']} | {r['mvp']} | **{total(r,W):.0f}** | {r['confidence']} |")
    s.append(f"| {r['idea']} | {i} | "+" | ".join(str(alts[n][r['id']]) for n in ALT)+" |")
f = D/"IDEA_SCORECARD.md"
if f.exists():
    x = f.read_text()
    for name, tab in (("RANKING", t), ("SENSITIVITY", s)):
        x, n = re.subn(rf"(<!-- {name} -->).*?(<!-- /{name} -->)", lambda m: m[1]+"\n"+"\n".join(tab)+"\n"+m[2], x, flags=re.S)
        assert n == 1, name
    f.write_text(x)
    heads = re.findall(r"^### (\d+)\. (.+?) — (\d+)", x, flags=re.M)
    want = [(str(i), r["idea"], f"{total(r,W):.0f}") for i, r in enumerate(order, 1)]
    if heads != want:
        for a, b in zip(heads, want):
            if a != b: print("HEADING MISMATCH", a, b)
        sys.exit(f"profile headings out of step ({len(heads)} found)")
print("\n".join(t)); print(); print("\n".join(s))
