"""prospects_a.json + prospects_b.json -> the best 50, ranked, as prospects.xlsx and prospects.csv."""
import csv, json, pathlib
from openpyxl import Workbook
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation
H = pathlib.Path(__file__).parent
DROP = {  # reason each researched business was left out
    'STEELPORT Knife Co.': 'Knives: ad platforms restrict them', 'Rhino Skin Solutions': 'Skincare: claim risk, low price', 'Seamus Golf': 'Weak evidence, address may be old',
    'Keap Candles': 'Address may be out of date, scent cannot be shown', 'Manready Mercantile': 'Low price, scent cannot be shown', 'Kona Dog Wear': 'Low price, few facts to show'}
NOTE = {'BALOLO': 'Germany: cold email to businesses generally needs prior consent. Use only if they contact you first.', 'splitkb.com': 'Netherlands: check local rules on cold email first.',
    'KRUVE': 'Canada: CASL applies. Read it before emailing.', 'Hemlock & Oak': 'Canada: CASL applies. Read it before emailing.', 'Fairfield Circuitry': 'Canada: CASL applies. Read it before emailing.',
    'Mark+Fold': 'UK: business email rules (PECR) apply. Limited companies may be emailed with an opt-out.', 'OREA': 'UK: business email rules (PECR) apply. Limited companies may be emailed with an opt-out.'}
P = [p for f in 'ab' for p in json.loads((H / f'prospects_{f}.json').read_text())]
P = sorted((p for p in P if p['business'] not in DROP), key=lambda p: -p['priority_score']); assert len(P) == 50, len(P)
cols = [('Rank', 6, None), ('Score', 7, 'priority_score'), ('Business', 24, 'business'), ('Website', 30, 'website'), ('Category', 20, 'category'), ('Product to pitch', 28, 'product'), ('Facts on the page', 44, 'product_facts'), ('Why they fit', 40, 'why_fit'), ('What an ad could show', 44, 'opportunity'), ('Business contact', 38, 'contact_channel'), ('Opening message', 60, 'opening_message'), ('Check before sending', 44, 'verify_before_sending'), ('Rules to check', 34, None), ('Evidence', 10, 'confidence'), ('Why this score', 44, 'score_reason'), ('Source', 40, 'source_url'), ('Running Meta ads?', 12, None), ('Status', 14, None), ('First message', 12, None), ('Follow-up due', 12, None), ('Outcome and notes', 34, None)]
rows = [[i + 1 if n == 'Rank' else NOTE.get(p['business'], '') if n == 'Rules to check' else p[k] if k else '' for n, _, k in cols] for i, p in enumerate(P)]
with open(H / 'prospects.csv', 'w', newline='', encoding='utf-8-sig') as f: w = csv.writer(f); w.writerow([c[0] for c in cols]); w.writerows(rows)
wb = Workbook(); s = wb.active; s.title = 'Prospects'; F = 'Arial'
s.append([c[0] for c in cols])
for r in rows: s.append(r)
for j, (n, wd, _) in enumerate(cols, 1):
    L = s.cell(1, j).column_letter; s.column_dimensions[L].width = wd; c = s.cell(1, j); c.font = Font(name=F, bold=True, color='FFFFFF', size=10); c.fill = PatternFill('solid', fgColor='17181B'); c.alignment = Alignment(vertical='center', wrap_text=True)
    for i in range(2, 52):
        c = s.cell(i, j); c.font = Font(name=F, size=10, bold=n in ('Business', 'Score')); c.alignment = Alignment(vertical='top', wrap_text=True)
        if n in ('Website', 'Source') and str(c.value).startswith('http'): c.hyperlink = str(c.value).split()[0]; c.font = Font(name=F, size=10, color='1746C8', underline='single')
        if n in ('Running Meta ads?', 'Status', 'First message', 'Follow-up due', 'Outcome and notes'): c.fill = PatternFill('solid', fgColor='FFF7DB')
        if n == 'Status': c.value = 'Not started'
        if n in ('First message',): c.number_format = 'yyyy-mm-dd'
        if n == 'Follow-up due': a = s.cell(1, j - 1).column_letter; c.value = f'=IF({a}{i}="","",{a}{i}+4)'; c.number_format = 'yyyy-mm-dd'
for i in range(2, 52): s.row_dimensions[i].height = 150
s.freeze_panes = 'D2'; s.auto_filter.ref = s.dimensions
st = next(s.cell(1, j).column_letter for j, c in enumerate(cols, 1) if c[0] == 'Status'); mt = next(s.cell(1, j).column_letter for j, c in enumerate(cols, 1) if c[0].startswith('Running'))
for ref, l in ((st, '"Not started,Checked,Sent,Followed up,Replied,Sample made,Ordered,No,Do not contact"'), (mt, '"Yes,No,Not checked"')): d = DataValidation(type='list', formula1=l, allow_blank=True); s.add_data_validation(d); d.add(f'{ref}2:{ref}51')
s.conditional_formatting.add(f'A2:P51', FormulaRule(formula=[f'${st}2="Ordered"'], fill=PatternFill('solid', bgColor='D9EFDF')))
t = wb.create_sheet('Progress'); R = [('Prospects', "=COUNTA(Prospects!C2:C51)"), ('Messages sent', f'=COUNT(Prospects!{s.cell(1, 19).column_letter}2:{s.cell(1, 19).column_letter}51)'), ('Replies, including no', f'=COUNTIF(Prospects!{st}2:{st}51,"Replied")+COUNTIF(Prospects!{st}2:{st}51,"Sample made")+COUNTIF(Prospects!{st}2:{st}51,"Ordered")+COUNTIF(Prospects!{st}2:{st}51,"No")'), ('Orders', f'=COUNTIF(Prospects!{st}2:{st}51,"Ordered")'), ('Reply rate', '=IF(B3=0,"",B4/B3)'), ('Order rate', '=IF(B3=0,"",B5/B3)'), ('Orders expected from 50 at base assumptions', '=50*0.06*0.25'), ('Orders from 50 that would be a clear yes', 3)]
t.append(['Outreach so far', '']); [t.append(r) for r in R]; t.column_dimensions['A'].width = 32; t.column_dimensions['B'].width = 14
for r in t.iter_rows():
    for c in r: c.font = Font(name=F, size=11, bold=c.row == 1)
t['B6'].number_format = t['B7'].number_format = '0.0%'
u = wb.create_sheet('Read me'); u.column_dimensions['A'].width = 110
for l in ['How this list was made', 'Researched on 24 December 2026 from search results. Company sites could not be opened from the build environment, so nothing here was seen on the live page.', 'Nobody has been contacted. Photos were not viewed. Whether each brand runs Meta ads was not checked: do that first, in the public Meta Ad Library.', 'Only published business contact channels are listed. No personal addresses, names of staff or private details were collected.', 'Score out of 100: how well the product suits this kind of ad (30), facts to show (20), evidence of a small independent brand (20), price (15), how easy they are to reach (15).', 'Yellow columns are yours to fill in. "Follow-up due" fills itself, four days after the first message.', 'Left out after research: ' + '; '.join(f'{k} ({v})' for k, v in DROP.items()) + '.']: u.append([l])
for i, r in enumerate(u.iter_rows()): r[0].font = Font(name=F, size=11, bold=i == 0); r[0].alignment = Alignment(wrap_text=True, vertical='top')
wb.save(H / 'prospects.xlsx'); print(len(P), 'prospects; top', [p['business'] for p in P[:10]])
