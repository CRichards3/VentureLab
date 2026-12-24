"""Builds OUTREACH_DRAFTS.md and the two workbooks from ../prospects.csv. Run: python3 build_workbooks.py, then recalculate."""
import csv, re
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter as L
from openpyxl.worksheet.datavalidation import DataValidation
H = Path(__file__).resolve().parent
rows = list(csv.DictReader(open(H.parent / 'prospects.csv')))
F, HEAD, INPUT = 'Arial', PatternFill('solid', fgColor='1F4634'), PatternFill('solid', fgColor='FFFF99')
line = Border(bottom=Side(style='thin', color='D5DAD6'))
def cell(ws, ref, v, bold=False, color='000000', fmt=None, fill=None, wrap=False, size=10):
    c = ws[ref]; c.value = v; c.font = Font(name=F, bold=bold, color=color, size=size); c.alignment = Alignment(wrap_text=wrap, vertical='top')
    if fmt: c.number_format = fmt
    if fill: c.fill = fill
    return c
def header(ws, r, names, widths=None):
    for i, n in enumerate(names, 1):
        cell(ws, f'{L(i)}{r}', n, True, 'FFFFFF', fill=HEAD, wrap=True)
        if widths: ws.column_dimensions[L(i)].width = widths[i - 1]
def subject(x):
    t = x['suggested_pitch'].lower()
    if 'sketch' in t or 'draw their fence' in t or 'photo' in t: return 'Fence sketches your customers send in'
    if 'form' in t: return 'Fence requests from your website form'
    if 'calculator' in t or 'estimator' in t or 'instant quote' in t: return 'Corners and gates in your fence estimates'
    if 'pickup' in t: return 'Fence lists for your pickup customers'
    return 'Material lists for fence customers'
def email(x):
    return ("Hi [name],\n\n" + x['suggested_pitch'].strip() + "\n\nIt is new and no yard is using it yet, so I would value your opinion even if the answer is no.\n\n"
            "[Your name]\n[Phone]\n[Postal address]\nIf you would rather not hear from me, reply \"no\" and I will not write again.")
md = ["# First emails, one per yard", "", "**Drafts only. None has been sent.** They were written from search results, not from the websites. Open each site first and do the check listed. Fill in every bracket. Best first.", ""]
for x in rows:
    md += [f"## {x['rank']}. {x['business_name']}, {x['city']}, {x['state']}", "", f"**Reach them:** {x['contact_channel']}" + (f" ([contact page]({x['contact_page_url']}))" if x['contact_page_url'].startswith('http') else ''), "", f"**Check first:** {x['check_before_sending']}", "", f"**Subject:** {subject(x)}", "", *['> ' + s if s else '>' for s in email(x).split('\n')], ""]
(H / 'OUTREACH_DRAFTS.md').write_text('\n'.join(md))

wb = Workbook(); ws = wb.active; ws.title = 'Prospects'
cols = [('rank','Rank',6),('priority_score','Score',7),('business_name','Business',28),('city','City',16),('state','State',7),('website','Website',30),('contact_channel','How to reach them',34),('contact_page_url','Contact page',30),('business_type','Type',24),('sells_to','Sells to',18),('fence_materials_seen','Fence sold',28),('existing_estimating_functionality','Estimating today',44),('observation_confidence','Confidence',11),('specific_observed_opportunity','Opportunity',44),('suggested_pitch','Pitch',60),('check_before_sending','Check before sending',44),('score_reason','Why this score',40),('source_urls','Sources',40),('how_read','How we read it',28)]
header(ws, 1, [c[1] for c in cols], [c[2] for c in cols])
for r, x in enumerate(rows, 2):
    for i, (k, _, _) in enumerate(cols, 1):
        v = x[k]; v = int(v) if k in ('rank', 'priority_score') else v
        c = cell(ws, f'{L(i)}{r}', v, wrap=True); c.border = line
        if k in ('website', 'contact_page_url') and str(v).startswith('http'): c.hyperlink = v; c.font = Font(name=F, size=10, color='1155CC', underline='single')
ws.freeze_panes = 'D2'; ws.auto_filter.ref = f'A1:{L(len(cols))}{len(rows)+1}'
e = wb.create_sheet('First emails'); header(e, 1, ['Rank', 'Business', 'Subject', 'Email (draft, not sent)'], [6, 30, 36, 100])
for r, x in enumerate(rows, 2):
    for i, v in enumerate([int(x['rank']), x['business_name'], subject(x), email(x)], 1): cell(e, f'{L(i)}{r}', v, wrap=True).border = line
e.freeze_panes = 'C2'
g = wb.create_sheet('Call log'); names = ['Date', 'Business', 'Spoke to', 'Decides? (Y/N)', 'Fence requests last week', 'Homeowner share', 'Minutes for the last one', 'Has a planner?', 'Score (0 to 10)', 'Offered pilot? (Y/N)', 'Paid? (Y/N)', 'Their exact words', 'Next step']
cell(g, 'A1', 'Fill in one row after every call. Row 5 is an invented example: delete it before you start. The totals ignore it.', True); header(g, 4, names, [12, 28, 18, 10, 12, 11, 12, 14, 10, 11, 10, 50, 28])
cell(g, 'A2', 'Calls logged'); cell(g, 'B2', '=COUNTA(B6:B205)'); cell(g, 'C2', '5+ requests a week'); cell(g, 'D2', '=COUNTIF(E6:E205,">=5")'); cell(g, 'E2', 'Paid'); cell(g, 'F2', '=COUNTIF(K6:K205,"Y")')
cell(g, 'G2', 'Stop rule'); cell(g, 'H2', '=IF(B2<10,"Keep going: "&(10-B2)&" more calls",IF(D2<3,"Stop: too few requests",IF(F2=0,"Stop: nobody paid","Continue")))', True)
for i, v in enumerate(['2027-01-05', 'EXAMPLE, invented', 'Counter lead', 'N', 6, 0.4, 25, 'No', 7, 'Y', 'N', 'EXAMPLE: "Saturdays are the problem."', 'Demo Thursday'], 1): cell(g, f'{L(i)}5', v, color='7A7A7A', fmt='0%' if i == 6 else None, wrap=True)
for ref in ('D6:D205', 'J6:J205', 'K6:K205'):
    d = DataValidation(type='list', formula1='"Y,N"', allow_blank=True); g.add_data_validation(d); d.add(ref)
for r in range(6, 206): g[f'F{r}'].number_format = '0%'
g.freeze_panes = 'C5'; wb.save(H / 'Postline prospects.xlsx')

wb = Workbook(); a = wb.active; a.title = 'Assumptions'; a.column_dimensions['A'].width = 46; a.column_dimensions['B'].width = 14; a.column_dimensions['C'].width = 80
cell(a, 'A1', 'Postline pricing. Change the yellow cells; every other number follows.', True, size=13); cell(a, 'A2', 'No yard has paid or been asked. Blue numbers are our guesses unless the note says otherwise.')
header(a, 4, ['Assumption', 'Value', 'Where it comes from'])
A = [('Set-up fee ($)', 500, '$#,##0', 'Our proposal. MAPQX asks $1,500 and Fencify $500 a location (search results).'),
 ('Set-up time (hours)', 8, '0.0', 'Guess, for five fence styles. Time the first yard.'), ('Your time ($ an hour)', 40, '$#,##0', 'Guess. Put in what you would pay someone.'),
 ('Support (hours a yard each month)', 1, '0.0', 'Guess. Price files and questions.'), ('Hosting share ($ a yard each month)', 3, '$#,##0.00', 'Guess. One small server, spread over the first few yards.'),
 ('Card fee, percent', 0.029, '0.0%', 'Common published card rate. Check your provider.'), ('Card fee, fixed ($)', 0.30, '$#,##0.00', 'As above.'),
 ('Yards approached for each sale', 20, '0', 'Guess, and hopeful for cold contact. Replace after ten conversations.'), ('Hours for each yard approached', 1, '0.0', 'Guess: reading, writing, calling, some demos.'),
 ('Yards lost each month', 0.03, '0.0%', 'Guess. About 31% a year. Winter will be worse than summer.'), ('New yards approached each month', 40, '0', 'Guess. About two each working day.'),
 ('Requests a yard each month', 10, '0', 'Unknown. The most important number to learn.'), ('Pay-per-request price ($)', 10, '$#,##0', 'Guess. We found no benchmark for a material-only request.'), ('Prospects on our list', len(rows), '0', 'Postline prospects.xlsx.')]
for r, (n, v, f, s) in enumerate(A, 5): cell(a, f'A{r}', n); cell(a, f'B{r}', v, color='0000FF', fmt=f, fill=INPUT); cell(a, f'C{r}', s, wrap=True)
S = {k: f'Assumptions!$B${5+i}' for i, k in enumerate(['setup', 'suh', 'rate', 'sup', 'host', 'pct', 'fix', 'per', 'hrs', 'churn', 'reach', 'req', 'ppl', 'list'])}
p = wb.create_sheet('Price options'); header(p, 1, ['Per yard, each month', '$49', '$99', '$149', '$199', 'Pay per request'], [44, 13, 13, 13, 13, 16])
body = [('Price ($)', [49, 99, 149, 199, f'={S["req"]}*{S["ppl"]}'], '$#,##0.00'), ('Card fee ($)', '={c}2*' + S['pct'] + '+' + S['fix'], '$#,##0.00'), ('Hosting ($)', '=' + S['host'], '$#,##0.00'), ('Support time ($)', f'={S["sup"]}*{S["rate"]}', '$#,##0.00'),
 ('Left after your time ($)', '={c}2-{c}3-{c}4-{c}5', '$#,##0.00;($#,##0.00);-'), ('Margin after your time', '={c}6/{c}2', '0%'), ('Margin ignoring your time', '=({c}2-{c}3-{c}4)/{c}2', '0%'),
 ('Yards for $1,000 a month', '=ROUNDUP(1000/{c}2,0)', '0'), ('Yards for $5,000 a month', '=ROUNDUP(5000/{c}2,0)', '0'), ('Yards to approach for $1,000', '={c}9*' + S['per'], '#,##0'), ('Yards to approach for $5,000', '={c}10*' + S['per'], '#,##0'),
 ('Times the size of our list, for $1,000', '={c}11/' + S['list'], '0.0x'), ('Support hours a month at $5,000', '={c}10*' + S['sup'], '0'), ('Cost to win one yard in your time ($)', f'={S["per"]}*{S["hrs"]}*{S["rate"]}', '$#,##0'),
 ('Set-up fee less set-up time ($)', f'={S["setup"]}-{S["suh"]}*{S["rate"]}', '$#,##0;($#,##0);-'), ('Months to earn back the cost of winning a yard', '=IF({c}6<=0,"never",MAX(0,({c}15-{c}16)/{c}6))', '0.0')]
for r, (n, v, f) in enumerate(body, 2):
    cell(p, f'A{r}', n, r in (6, 9, 10))
    for i, c in enumerate('BCDEF'):
        x = v[i] if isinstance(v, list) else v.format(c=c); cell(p, f'{c}{r}', x, r in (6, 9, 10), '0000FF' if isinstance(x, int) else '000000', f)
    for c in 'ABCDEF': p[f'{c}{r}'].border = line
p.freeze_panes = 'B2'
m = wb.create_sheet('24 months'); cell(m, 'A1', 'Monthly price ($)', True); cell(m, 'B1', 149, color='0000FF', fmt='$#,##0', fill=INPUT); cell(m, 'C1', 'Fractions of a yard are averages. This is arithmetic on guesses, not a forecast.')
header(m, 3, ['Month', 'Yards approached so far', 'New yards', 'Yards lost', 'Yards paying', 'Monthly income ($)', 'Set-up income ($)', 'Hours: selling, set-up, support'], [9, 14, 11, 11, 13, 16, 15, 20])
for k in range(1, 25):
    r = k + 3; prev = f'E{r-1}' if k > 1 else '0'
    for c, v, f in [('A', k, '0'), ('B', f'=A{r}*{S["reach"]}', '#,##0'), ('C', f'={S["reach"]}/{S["per"]}', '0.0'), ('D', f'={prev}*{S["churn"]}', '0.0'), ('E', f'={prev}+C{r}-D{r}', '0.0'), ('F', f'=E{r}*$B$1', '$#,##0'), ('G', f'=C{r}*{S["setup"]}', '$#,##0'), ('H', f'={S["reach"]}*{S["hrs"]}+C{r}*{S["suh"]}+E{r}*{S["sup"]}', '0')]: cell(m, f'{c}{r}', v, fmt=f).border = line
cell(m, 'A29', 'First month at $1,000', True); cell(m, 'E29', '=IF(MAX(F4:F27)<1000,"not in 24 months",INDEX(A4:A27,MATCH(TRUE,INDEX(F4:F27>=1000,0),0)))', True)
cell(m, 'A30', 'First month at $5,000', True); cell(m, 'E30', '=IF(MAX(F4:F27)<5000,"not in 24 months",INDEX(A4:A27,MATCH(TRUE,INDEX(F4:F27>=5000,0),0)))', True)
cell(m, 'A31', 'Yards approached by then for $1,000', True); cell(m, 'E31', f'=IF(ISNUMBER(E29),E29*{S["reach"]},"-")', True, fmt='#,##0'); m.freeze_panes = 'A4'
wb.save(H / 'Postline pricing.xlsx')
