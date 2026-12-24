"""Puts the 50 prospects into SPECREEL_MORNING_BRIEFING.md between the markers."""
import csv, pathlib, re
H = pathlib.Path(__file__).parent; B = H / '../../SPECREEL_MORNING_BRIEFING.md'; rows = list(csv.DictReader(open(H / 'prospects.csv', encoding='utf-8-sig')))
def host(u): return re.sub(r'^https?://(www\.)?', '', u.split()[0]).strip('/')
t = '| | Business | Product to pitch | Score |\n|---|---|---|---|\n' + '\n'.join(f"| {r['Rank']} | [{r['Business']}]({r['Website'].split()[0] if r['Website'].startswith('http') else 'https://' + r['Website'].split()[0]}) | {r['Product to pitch'].replace('|', '/')} | {r['Score']} |" for r in rows)
s = B.read_text(); s = re.sub(r'(<!-- prospects -->\n).*?(<!-- /prospects -->)', lambda m: m[1] + t + '\n' + m[2], s, flags=re.S); B.write_text(s)
