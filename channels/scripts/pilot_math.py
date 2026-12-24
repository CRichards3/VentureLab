#!/usr/bin/env python3
"""Arithmetic behind PILOT_FACTS.md. Run: python3 pilot_math.py
Inputs marked SOURCED are cited in PILOT_FACTS.md; ASSUMED are ours."""
from math import floor
IN = 0.0254                      # metres per inch, exact
L, W, T = 6.14, 2.61, 0.0043     # SOURCED note size, inches
GRAM = 1.0                       # SOURCED approx. mass per note, g
STRAP, BUNDLE, PAK = 100, 1000, 16000   # SOURCED notes per unit
PAL_L, PAL_W = 48, 40            # SOURCED common pallet footprint, inches
PAL_H = 5.0                      # ASSUMED wooden pallet height, inches
NOTES_PER_PALLET = 1_000_000     # ASSUMED load: $100M in $100s
PITCH = (105.0, 68.0)            # SOURCED FIFA recommended, metres
LIBERTY = 92.99                  # SOURCED ground-to-torch, metres
vol_in3 = L*W*T
vol_m3 = vol_in3*IN**3
print(f"one note: {vol_in3:.6f} in3 = {vol_m3*1e6:.4f} cm3; thickness {T*25.4:.4f} mm")
print(f"strap {STRAP*T:.2f} in; bundle {BUNDLE*T:.2f} in = {BUNDLE*T*2.54:.2f} cm; bundle {BUNDLE*vol_m3*1000:.4f} L")
A = PITCH[0]*PITCH[1]
for name, usd in (("$1M",1e6),("$1B",1e9),("$1T",1e12)):
    n = usd/100; v = n*vol_m3; h = n*T*IN
    print(f"\n{name}: notes={n:,.0f} straps={n/STRAP:,.0f} bundles={n/BUNDLE:,.0f} cash_paks={n/PAK:,.3f}")
    print(f"  mass={n*GRAM/1000:,.0f} kg = {n*GRAM/453.59237:,.0f} lb")
    print(f"  volume={v:,.6f} m3 = {v*1000:,.1f} L; cube side={v**(1/3):.3f} m = {v**(1/3)/0.3048:.2f} ft")
    print(f"  single stack={h:,.3f} m = {h/0.3048:,.2f} ft = {h/1609.344:,.3f} mi; Statues of Liberty={h/LIBERTY:,.2f}")
    print(f"  pallets={n/NOTES_PER_PALLET:,.2f}; spread over pitch {A:,.0f} m2: depth={v/A:.6f} m = {v/A/IN:.3f} in")
    s = usd; print(f"  that many seconds: {s/86400:,.2f} days = {s/86400/365.25:,.3f} years")
a = floor(PAL_L/L)*floor(PAL_W/W); b = floor(PAL_L/W)*floor(PAL_W/L); per = max(a,b)
print(f"\nPALLET: bundles per layer {a} (long side on 48) or {b} (short side on 48) -> {per}")
print(f"  1,000 bundles = {1000/per:.2f} layers -> 10 layers, cash height {10*BUNDLE*T:.1f} in, with pallet {10*BUNDLE*T+PAL_H:.1f} in")
print(f"  load {NOTES_PER_PALLET/1000:,.0f} kg = {NOTES_PER_PALLET/453.59237:,.0f} lb")
pl, pw = PAL_L*IN, PAL_W*IN; fp = pl*pw
print(f"  10,000 pallets single layer, no gaps: {1e4*fp:,.0f} m2 = {1e4*fp/A:.2f} pitches; 100x100 grid = {100*pl:.1f} x {100*pw:.1f} m")
slots = floor(PITCH[0]/pl)*floor(PITCH[1]/pw)
print(f"  pallet slots on one pitch, no aisles: {floor(PITCH[0]/pl)} x {floor(PITCH[1]/pw)} = {slots}; two-high holds {2*slots:,}; two-high height {2*(43+PAL_H):.0f} in = {2*(43+PAL_H)*IN:.2f} m")
print(f"\nSpending $1M/day: $1T lasts {1e12/1e6/365.25:,.0f} years; $1B lasts {1000/365.25:.2f} years")
print(f"BEP mile check: 63,360 in / 0.0043 = {63360/T:,.0f} notes; 14.5M per mile implies {63360/14.5e6:.6f} in per note")
print(f"$1T share of $1,988.8B in $100 notes: {1000/1988.8:.1%}")
print("\nSensitivity to thickness (loose or used notes):")
for t in (0.0043, 63360/14.5e6, 0.0050):
    v = 1e10*L*W*t*IN**3; print(f"  {t:.5f} in: {v:,.0f} m3, pitch depth {v/A:.2f} m, stack {1e10*t*IN/1000:,.0f} km")
