"""Builds src/engine/rule.json from the saved eCFR text in rule-source/. Nothing here is retyped by hand.

Source: https://www.ecfr.gov/api/versioner/v1/full/<date>/title-40.xml?part=141&subpart=O
Run: python3 scripts/extract-rule.py
"""
import html, json, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
MAIN, NEXT = '2024-07-01', '2025-07-01'
IDS = {'ecoli': 'E. coli', 'turbidity': 'Turbidity (NTU)', 'alpha': 'Alpha emitters (pCi/L)', 'radium': 'Combined radium (pCi/L)', 'uranium': 'Uranium (pCi/L)',
  'antimony': 'Antimony (ppb)', 'arsenic': 'Arsenic (ppb)', 'barium': 'Barium (ppm)', 'beryllium': 'Beryllium (ppb)', 'cadmium': 'Cadmium (ppb)', 'chromium': 'Chromium (ppb)',
  'cyanide': 'Cyanide (ppb)', 'fluoride': 'Fluoride (ppm)', 'mercury': 'Mercury [inorganic] (ppb)', 'nitrate': 'Nitrate (ppm)', 'nitrite': 'Nitrite (ppm)', 'selenium': 'Selenium (ppb)',
  'thallium': 'Thallium (ppb)', 'chlorine': 'Chlorine (ppm)', 'chloramines': 'Chloramines (ppm)', 'tthm': 'TTHMs [Total trihalomethanes] (ppb)', 'haa5': 'Haloacetic Acids (HAA) (ppb)',
  'lead': 'Lead', 'copper': 'Copper (ppm)', 'pfoa': 'PFOA (ng/l)', 'pfos': 'PFOS (ng/l)', 'pfhxs': 'PFHxS (ng/l)', 'pfna': 'PFNA (ng/l)', 'hfpo-da': 'HFPO-DA (ng/l)',
  'atrazine': 'Atrazine (ppb)', 'pce': 'Tetrachloroethylene (ppb)', 'tce': 'Trichloroethylene (ppb)', 'benzene': 'Benzene (ppb)', 'vinyl-chloride': 'Vinyl Chloride (ppb)',
  'carbofuran': 'Carbofuran (ppb)', 'dbcp': 'Dibromochloropropane (ppt)'}
clean = lambda x: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', x))).strip()

def load(date):
    s = (root / f'rule-source/subpart-O-{date}.xml').read_text(encoding='utf-8')
    i = s.index('Appendix A to Subpart O of Part 141')
    table = {}
    for r in re.findall(r'<TR.*?</TR>', s[i:], re.S):
        c = [clean(x) for x in re.findall(r'<T[DH][^>]*?(?:/>|>(.*?)</T[DH]>)', r, re.S)]
        if len(c) == 7 and any(c[1:]): table[c[0]] = dict(zip(['mgL', 'times', 'limit', 'goal', 'source', 'health'], c[1:]))
    return [clean(p) for p in re.findall(r'<(?:P|FP|HD\d)[^>]*>(.*?)</(?:P|FP|HD\d)>', s[:i], re.S)], table

paras, table = load(MAIN); nparas, ntable = load(NEXT)
def one(start, ps=paras):
    hit = [p for p in ps if p.startswith(start) or re.sub(r'^\([^)]+\) ', '', p).startswith(start)]
    assert len(hit) == 1, (start, len(hit)); return re.sub(r'^(\([^)]+\) )+', '', hit[0])
def after(start, ps=paras):
    p = one(start, ps); return p
sample = lambda start: one(start).split('using language such as: ', 1)[1]
out = {
  'edition': MAIN, 'nextEdition': NEXT, 'fetched': '2026-12-24',
  'url': f'https://www.ecfr.gov/on/{MAIN}/title-40/chapter-I/subchapter-D/part-141/subpart-O',
  'nextUrl': f'https://www.ecfr.gov/on/{NEXT}/title-40/chapter-I/subchapter-D/part-141/subpart-O',
  'definitions': [one(x) for x in ['Maximum Contaminant Level Goal or MCLG', 'Maximum Contaminant Level or MCL', 'Contaminant: Any', 'Treatment Technique: A', 'Action Level: The', 'Maximum residual disinfectant level goal or', 'Maximum residual disinfectant level or']],
  'general': [one(x) for x in ['Both tap water and bottled water', 'Contaminants are any physical', 'Microbial contaminants, such', 'Inorganic contaminants, such', 'Pesticides and herbicides, which', 'Organic chemical contaminants, including', 'Radioactive contaminants, which', 'To protect public health, the', 'Drinking water, including bottled water, may']],
  'vulnerable': one('All reports must prominently display').split('following language: ', 1)[1],
  'arsenic': sample('Must include in its report a short informational statement about arsenic'),
  'nitrate': sample('Must include a short informational statement about the impacts of nitrate'),
  'lead': one('Lead can cause serious health problems'), 'leadNext': one('Lead can cause serious health effects in people', nparas),
  'share': [p for p in paras if p.startswith('Please share') or 'lease share this' in p][0],
  'appendix': {k: table[v] for k, v in IDS.items()}, 'appendixNext': {'lead': ntable['Lead (mg/L)']},
}
(root / 'src/engine/rule.json').write_text(json.dumps(out, indent=1, ensure_ascii=False) + '\n', encoding='utf-8')
print(out['share']); print(out['leadNext']); print(len(out['appendix']))
for k in IDS:
    if k != 'lead' and ntable[IDS[k]] != table[IDS[k]]: print('next edition differs:', k)
