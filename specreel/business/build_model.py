"""Writes model.xlsx: every number that drives the plan is one yellow cell on the first sheet. Nothing here is a result. No order has been taken."""
import pathlib
from openpyxl.worksheet.properties import PageSetupProperties
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
F = 'Arial'; IN = PatternFill('solid', fgColor='FFF2C2'); HD = PatternFill('solid', fgColor='17181B'); wb = Workbook()
def head(s, r, vals): 
    for j, v in enumerate(vals, 1): c = s.cell(r, j, v); c.font = Font(name=F, bold=True, color='FFFFFF', size=10); c.fill = HD; c.alignment = Alignment(wrap_text=True, vertical='center')
def put(s, r, vals, fmt=None, bold=False):
    for j, v in enumerate(vals, 1): c = s.cell(r, j, v); c.font = Font(name=F, size=10, bold=bold); c.alignment = Alignment(wrap_text=True, vertical='top'); c.number_format = fmt if fmt and j > 1 else 'General'
def inp(c): c.fill = IN; c.font = Font(name=F, size=10, color='0000FF')
a = wb.active; a.title = 'Assumptions'; a['A1'] = 'Specreel: what the plan depends on'; a['A1'].font = Font(name=F, bold=True, size=14); a['A2'] = 'Change a yellow cell and every sheet follows. "Evidence" says how much to trust it.'; a['A2'].font = Font(name=F, size=10)
head(a, 4, ['Input', 'Weak', 'Base', 'Good', 'Unit', 'Evidence'])
A = [('Minutes to check and write to one prospect', 12, 10, 8, 'min', 'ASSUMPTION. Messages are drafted; this is checking the live page, Ad Library and sending', '0'),
 ('Reply rate to a personalised first message', .034, .06, .10, '%', 'Weak = average cold-email reply rate, 3.43%, read in search results. Base and good are ASSUMPTIONS', '0.0%'),
 ('Replies that become a first order', .20, .25, .35, '%', 'ASSUMPTION', '0%'), ('Hours on a sample for each reply', 1.0, .75, .5, 'h', 'ASSUMPTION. Watermarked stills or a 6 s cut from photos they send', '0.00'),
 ('Orders from one customer in a year', 1.2, 2, 4, 'orders', 'ASSUMPTION. The most important unknown. Test it in the first 30 days', '0.0'),
 ('Photo check and cut-out', .6, .4, .25, 'h', 'ASSUMPTION. The software takes seconds; the time is looking and fixing', '0.00'), ('Facts, sources and sign-off', .5, .4, .3, 'h', 'ASSUMPTION', '0.00'), ('Design, versions and checking', 1.4, 1.0, .6, 'h', 'ASSUMPTION', '0.00'), ('One round of changes', .7, .5, .3, 'h', 'ASSUMPTION', '0.00'), ('Messages, invoice, delivery', .4, .3, .2, 'h', 'ASSUMPTION', '0.00'),
 ('Card fee, percent', .029, .029, .029, '%', 'Common US online card rate. Check your provider', '0.0%'), ('Card fee, fixed', .30, .30, .30, '$', 'As above', '$0.00'), ('Software, domain and email per month', 40, 30, 20, '$', 'ASSUMPTION. The studio itself has no running cost', '$0'), ('Working hours in a month', 120, 120, 120, 'h', 'ASSUMPTION. One person, leaving room for the rest of running a business', '0')]
for i, (n, w, b, g, u, e, f) in enumerate(A, 5):
    put(a, i, [n, w, b, g, u, e]); 
    for c in (a.cell(i, 2), a.cell(i, 3), a.cell(i, 4)): inp(c); c.number_format = f
r0 = {n: i for i, (n, *_) in enumerate(A, 5)}; g = lambda n, col='C': f"Assumptions!${col}${r0[n]}"
for c, w in zip('ABCDEF', (46, 11, 11, 11, 9, 80)): a.column_dimensions[c].width = w
prodrows = ['Photo check and cut-out', 'Facts, sources and sign-off', 'Design, versions and checking', 'One round of changes', 'Messages, invoice, delivery']
prod = lambda col: f"SUM(Assumptions!{col}{r0[prodrows[0]]}:{col}{r0[prodrows[-1]]})"
o = wb.create_sheet('One order'); o['A1'] = 'What one $149 order is worth'; o['A1'].font = Font(name=F, bold=True, size=14); put(o, 2, ['Price tested', 149]); inp(o['B2']); o['B2'].number_format = '$0'
head(o, 4, ['', 'Weak', 'Base', 'Good']); R = {}
def row(k, f, fmt, bold=False): r = 5 + len(R); R[k] = r; put(o, r, [k] + [f(c) for c in 'BCD'], fmt, bold)
X = lambda n, c: f"Assumptions!{c}{r0[n]}"
row('Prospects written to for one new customer', lambda c: f"=1/({X('Reply rate to a personalised first message', c)}*{X('Replies that become a first order', c)})", '0')
row('Hours to win one customer', lambda c: f"={c}{R['Prospects written to for one new customer']}*{X('Minutes to check and write to one prospect', c)}/60+{X('Hours on a sample for each reply', c)}/{X('Replies that become a first order', c)}", '0.0')
row('Hours to win, shared over their orders', lambda c: f"={c}{R['Hours to win one customer']}/{X('Orders from one customer in a year', c)}", '0.0')
row('Hours to make one ad', lambda c: '=' + prod(c), '0.0'); row('Card fee', lambda c: f"=$B$2*{X('Card fee, percent', c)}+{X('Card fee, fixed', c)}", '$0.00'); row('Left after fee', lambda c: f"=$B$2-{c}{R['Card fee']}", '$0.00')
row('Per hour, making only', lambda c: f"={c}{R['Left after fee']}/{c}{R['Hours to make one ad']}", '$0'); row('Per hour, making and selling', lambda c: f"={c}{R['Left after fee']}/({c}{R['Hours to make one ad']}+{c}{R['Hours to win, shared over their orders']})", '$0', True)
put(o, 15, ['Reading: the ad itself pays. Finding the buyer is what costs. A second order from the same customer is worth more than any price change.']); o.merge_cells('A15:D16'); o.column_dimensions['A'].width = 46
for c in 'BCD': o.column_dimensions[c].width = 13
m = wb.create_sheet('Price options'); m['A1'] = 'Six ways to charge, base case'; m['A1'].font = Font(name=F, bold=True, size=14); head(m, 3, ['Option', 'Price', 'Ads', 'Hours, compared with one standard ad', 'Price per ad', 'Hours in total', 'Left after fee', 'Per hour, making only', 'Per hour with selling (new customer, one purchase)', 'Verdict'])
O = [('$49 introductory ad', 49, 1, .8, 'No. Sets the price people remember and attracts buyers who will not pay $149'), ('$99 single ad', 99, 1, 1, 'Fallback if ten good prospects like the sample but refuse $149'), ('$149 single ad (test this)', 149, 1, 1, 'Start here. In line with the lowest finished-service prices found'), ('$249 full set: 4 shapes, 2 directions', 249, 1, 1.45, 'Offer beside it. Same facts and photos, so the extra time is small'), ('$595 agency pack of 5', 595, 5, .75, 'After five finished pieces. One sale, five ads'), ('$399 a month, 4 ads', 399, 4, .8, 'Only for a customer who has already bought twice')]
for i, (n, p, q, h, v) in enumerate(O, 4):
    put(m, i, [n, p, q, h, f'=B{i}/C{i}', f'=C{i}*D{i}*{prod("C")}', f"=B{i}*(1-{g('Card fee, percent')})-{g('Card fee, fixed')}", f'=G{i}/F{i}', f"=G{i}/(F{i}+'One order'!$C${R['Hours to win one customer']})", v])
    for c in (2, 3, 4): inp(m.cell(i, c))
    for c, f in ((2, '$0'), (4, '0%'), (5, '$0'), (6, '0.0'), (7, '$0'), (8, '$0'), (9, '$0')): m.cell(i, c).number_format = f
put(m, 11, ['Self-serve software at $19 a month']); put(m, 12, ['Subscribers needed for $5,000 a month', '=ROUNDUP(5000/19,0)'], '0'); put(m, 13, ['Before hosting, support, refunds and adverts. The closest app already offers 30 videos for $19, and Meta, Google and Amazon give theirs away.'])
for c, w in zip('ABCDEFGHIJ', (40, 10, 8, 18, 11, 11, 12, 13, 22, 66)): m.column_dimensions[c].width = w
m.row_dimensions[3].height = 45
t = wb.create_sheet('Targets'); t['A1'] = 'What each goal would take'; t['A1'].font = Font(name=F, bold=True, size=14); t['A2'] = 'Base case. Scenarios, not forecasts.'; t['A2'].font = Font(name=F, size=10)
head(t, 4, ['Goal', 'Single ads', 'Full sets', 'Agency packs', 'Revenue', 'New customers', 'Prospects to write to', 'Hours making', 'Hours selling', 'Hours in total', 'Fits one person in a month?', 'What has to be true'])
T = [('First $100', 1, 0, 0, 1, 'One stranger pays. Nothing else matters yet'), ('First $1,000', 4, 2, 0, 5, 'One of five customers comes back'), ('$5,000 a month', 8, 6, 4, 6, 'Three or four agencies buy a pack every month. Direct sales alone will not get here'), ('$10,000 a month', 8, 8, 12, 7, 'Mostly agencies, and making an ad takes half the time assumed here, or someone is paid to help')]
for i, (n, s1, s2, s3, nc, w) in enumerate(T, 5):
    put(t, i, [n, s1, s2, s3, f"=B{i}*'Price options'!$B$6+C{i}*'Price options'!$B$7+D{i}*'Price options'!$B$8", nc, f"=ROUNDUP(F{i}*'One order'!$C${R['Prospects written to for one new customer']},0)", f"=B{i}*'Price options'!$F$6+C{i}*'Price options'!$F$7+D{i}*'Price options'!$F$8", f"=F{i}*'One order'!$C${R['Hours to win one customer']}", f'=H{i}+I{i}', f"=IF(J{i}<={g('Working hours in a month')},\"Yes\",\"No, about \"&TEXT(J{i}/{g('Working hours in a month')},\"0.0\")&\" people\")", w])
    for c in (2, 3, 4, 6): inp(t.cell(i, c))
    for c, f in ((5, '$#,##0'), (7, '0'), (8, '0'), (9, '0'), (10, '0')): t.cell(i, c).number_format = f
for c, w in zip('ABCDEFGHIJKL', (20, 9, 9, 9, 11, 11, 13, 10, 10, 10, 20, 62)): t.column_dimensions[c].width = w
t.row_dimensions[4].height = 45
put(t, 11, ['New customers a month are guesses for a business that already has some repeat buyers. Early months will be mostly selling.']); 
for s in wb: s.sheet_view.showGridLines = False; s.page_setup.orientation = 'landscape'; s.page_setup.fitToWidth = 1; s.page_setup.fitToHeight = 0; s.sheet_properties.pageSetUpPr = PageSetupProperties(fitToPage=True)
t.merge_cells('A11:L11'); m.merge_cells('A13:J13')
wb.save(pathlib.Path(__file__).parent / 'model.xlsx')
