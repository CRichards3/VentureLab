"""Fills the workbook with 24 different shops and five worked by hand, recalculates each in LibreOffice, and compares every key answer with a separate Python model."""
import math, os, random, subprocess, sys, tempfile
from openpyxl import load_workbook
import build
R, G = build.R, build.G
def rnd2(x): return math.floor(x * 100 + .5 + 1e-9) / 100
def up(x): return math.ceil(round(x, 6))
def model(s):
    left = 0 if s['price'] <= 0 else s['price'] - s['goods'] - s['other'] - rnd2(s['card'] * (s['price'] * s['pct'] + s['fix'])); run = s['rent'] + s['hours'] * s['wage'] * s['days'] + s['power'] + s['repair'] + s['misc']
    be = lambda c: 'never' if left <= 1e-12 else up(c / s['days'] / left)
    you = left * s['now'] * s['days'] - run - s['loan']; cash, low, m1 = s['cash'], s['cash'], []
    for m in range(1, 13):
        rise = 1.03 if m >= 7 else 1; n = s['now'] * 1.02 ** (m - 1) * build.season[m - 1]; u = s['price'] - s['goods'] * rise - s['other'] - rnd2(s['card'] * (s['price'] * s['pct'] + s['fix'])); cash += u * n * s['days'] - run * rise - s['loan'] - s['owner']; low = min(low, cash)
    p = s['price'] * 1.1; l10 = p - s['goods'] - s['other'] - rnd2(s['card'] * (p * s['pct'] + s['fix']))
    mo = lambda c: 'never' if left <= 1e-12 else up(c / left); pace = lambda c: 'never' if left <= 1e-12 else be(c) * s['days']; bills = run + s['loan']
    return dict(opn=mo(run), ben=mo(bills), ownn=mo(bills + s['owner']), opu=pace(run), beu=pace(bills), ownu=pace(bills + s['owner']), left=left, op=be(run), be=be(run + s['loan']), own=be(run + s['loan'] + s['owner']), you=you, cash=cash, low=low, price10=l10 * s['now'] * s['days'] - run - s['loan'] - you, profit=you - s['owner'])
random.seed(7); cases = []
for i in range(24):
    p = round(random.uniform(1, 90), 2); cases.append(dict(price=p, goods=round(p * random.uniform(.05, .75), 2), other=random.choice([0, 0, round(p * .1, 2)]), pct=random.choice([.015, .026, .029, 0]), fix=random.choice([0, .1, .15, .3]), card=random.choice([1, .8, .5, 0]), rent=random.randint(0, 9000), hours=random.choice([0, 6, 12.5, 24, 40]), wage=round(random.uniform(12, 30), 2), power=random.randint(0, 2000), repair=random.randint(0, 1500), misc=random.randint(0, 1500), loan=random.choice([0, 400, 1000, 2500]), days=random.randint(1, 31), now=random.choice([5, 40, 120.5, 300]), owner=random.choice([0, 3000, 5000]), cash=random.choice([0, 8000, 40000])))
cases[0].update(goods=99, price=3)          # loses money on every sale
# Worked out by hand, not by the model above. (fewest a month, a day, that target for the month) for each finish line.
film = dict(price=3.79, goods=.9, other=0, pct=.026, fix=.15, card=1, rent=4500, hours=24, wage=18, power=900, repair=1200, misc=0, loan=1000, days=30, now=275, owner=5000, cash=15000)
hand = [('the film', film, .25, [(7410, 247, 7410), (7788, 260, 7800), (9682, 323, 9690)]),
        ('26 days, 20 hours at $20', dict(film, days=26, hours=20, wage=20), .25, [(6440, 248, 6448), (6819, 263, 6838), (8713, 336, 8736)]),
        ('nothing left from a sale', dict(film, goods=3.54), .25, [('never',) * 3] * 3),
        ('owner wants nothing', dict(film, owner=0), .25, [(7410, 247, 7410), (7788, 260, 7800), (7788, 260, 7800)]),
        ('owner wants $8,000, 26 days', dict(film, owner=8000, days=26), .25, [(6755, 260, 6760), (7134, 275, 7150), (10164, 391, 10166)])]
cases += [h[1] for h in hand]; tmp = tempfile.mkdtemp(); build.wb.save(f'{tmp}/base.xlsx')
for i, s in enumerate(cases):
    w = load_workbook(f'{tmp}/base.xlsx'); w['Inputs']['C5'] = 'My shop'
    for k, v in s.items(): w['Inputs'][f"D{R['_'+k]}"] = v
    w.save(f'{tmp}/c{i}.xlsx')
os.makedirs(f'{tmp}/out'); subprocess.run(['soffice', '--headless', '--convert-to', 'xlsx', '--outdir', f'{tmp}/out', f'{tmp}/base.xlsx'] + [f'{tmp}/c{i}.xlsx' for i in range(len(cases))], check=True, capture_output=True, timeout=240)
bad = n = 0
def cell(w, ref): sh, c = ref.replace('$', '').replace("'", '').split('!'); return w[sh][c].value
def check(name, got, want):
    global bad, n; n += 1; ok = got == want if isinstance(want, str) or isinstance(got, str) else abs(got - want) < max(.006, abs(want) * 1e-7)
    if not ok: bad += 1; print('DIFFERS', name, 'workbook', got, 'model', want)
for i, s in enumerate(cases):
    w = load_workbook(f'{tmp}/out/c{i}.xlsx', data_only=True); m = model(s)
    for k in ('left', 'op', 'be', 'own', 'opn', 'ben', 'ownn', 'opu', 'beu', 'ownu', 'you', 'profit'): check(f'shop {i} {k}', cell(w, G[k]), m[k])
    check(f'shop {i} cash', w['12 months']['O24'].value, m['cash']); check(f'shop {i} low', w['12 months']['O25'].value, m['low']); check(f'shop {i} price +10%', w['What if']['C8'].value, m['price10'])
    for sh in w: # no error values anywhere
        for row in sh.iter_rows():
            for c in row:
                if isinstance(c.value, str) and c.value.startswith('#'): check(f'shop {i} {sh.title}!{c.coordinate}', c.value, 'no error')
for i, (name, s, fee, want) in enumerate(hand, 24):
    a = load_workbook(f'{tmp}/out/c{i}.xlsx', data_only=True)['Answers']; check(f'{name}: card fee', -a['C8'].value, fee)
    for r, (m, d, u) in zip((14, 15, 16), want): check(f'{name}: D{r} fewest a month', a[f'D{r}'].value, m); check(f'{name}: E{r} a day', a[f'E{r}'].value, d); check(f'{name}: F{r} month at that target', a[f'F{r}'].value, u)
w = load_workbook(f'{tmp}/out/base.xlsx', data_only=True)       # the film's own numbers
for ref, want in (('E31', 57), ('E32', 221), ('E33', 232), ('E34', 247), ('E36', 260), ('E37', 323), ('D14', 7410), ('D15', 7788), ('D16', 9682), ('E15', 260), ('E16', 323), ('F15', 7800), ('F16', 9690)): check(f'film Answers!{ref}', w['Answers'][ref].value, want)
print(f'{n} checks, {bad} differ'); sys.exit(1 if bad else 0)
