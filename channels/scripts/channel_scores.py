#!/usr/bin/env python3
"""Weighted scores for CHANNEL_RANKING.md. Scores are judgement, 1 (poor) to 10 (strong).
Run: python3 channel_scores.py"""
CRIT = ["audience","originality","repeatable","sources","cost","non_ad"]
W = dict(audience=20, originality=20, repeatable=20, sources=15, cost=10, non_ad=15)
S = {
 "Scale Theory":     [8,6,9,9,8,5],
 "Business Decoded": [7,6,8,7,8,9],
 "Borderline":       [8,5,8,9,8,5],
 "Simulation Lab":   [7,5,9,9,8,3],
 "The Real Cost":    [7,6,6,4,6,6],
 "Alternate Earth":  [7,5,6,7,5,4],
 "Inside Everything":[9,5,4,6,3,6],
 "Tiny Spaces":      [6,5,5,5,5,7],
}
def total(row, w): return 10*sum(a*w[c] for a,c in zip(row,CRIT))/sum(w.values())
def rank(w): return sorted(((total(r,w),n) for n,r in S.items()), reverse=True)
if __name__ == "__main__":
    assert sum(W.values()) == 100
    print("BASE", W)
    for t,n in rank(W): print(f"  {n:18s} {S[n]}  {t:.1f}")
    alts = {
     "equal weights": {c:1 for c in CRIT},
     "audience first (40)": dict(audience=40,originality=15,repeatable=15,sources=10,cost=10,non_ad=10),
     "policy risk first (originality 40)": dict(audience=15,originality=40,repeatable=15,sources=10,cost=5,non_ad=15),
     "revenue first (non-ad 40)": dict(audience=15,originality=15,repeatable=15,sources=10,cost=5,non_ad=40),
     "ignore non-ad revenue": dict(audience=25,originality=25,repeatable=20,sources=20,cost=10,non_ad=0),
    }
    for k,w in alts.items():
        print(k+": "+", ".join(f"{n} {t:.1f}" for t,n in rank(w)[:4]))
    print("\nOne-point wobble: how often each concept is in the top two when every single score moves by -1 or +1, one at a time")
    top = {n:0 for n in S}; runs = 0
    for n in S:
        for i in range(len(CRIT)):
            for d in (-1,1):
                old = S[n][i]; S[n][i] = max(1,min(10,old+d))
                for _,m in rank(W)[:2]: top[m]+=1
                runs += 1; S[n][i] = old
    for n,c in sorted(top.items(), key=lambda x:-x[1]):
        if c: print(f"  {n}: {c}/{runs}")
