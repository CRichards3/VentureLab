"""Builds Break-Even-Workbook.xlsx. Run: python3 build.py   Then test it: python3 test_workbook.py
Only functions that Excel, Google Sheets and LibreOffice share are used, so nothing breaks when a buyer opens it elsewhere."""
import sys
from openpyxl import Workbook
from openpyxl.chart import BarChart, LineChart, ScatterChart, Reference, Series
from openpyxl.chart.label import DataLabelList
from openpyxl.chart.shapes import GraphicalProperties
from openpyxl.chart.text import RichText
from openpyxl.drawing.text import CharacterProperties, Paragraph, ParagraphProperties
from openpyxl.formatting.rule import CellIsRule, FormulaRule, ColorScaleRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Protection, Side
from openpyxl.utils import get_column_letter as L
from openpyxl.worksheet.datavalidation import DataValidation

GREEN, INK, CREAM, AMBER, RED, PALE, LINE, GREY = '17392C', '1C2422', 'FBF6EA', 'FFC53D', 'C8412B', 'EFE7D3', 'D8CDB4', '6B6F6A'
F = lambda size=11, bold=False, color=INK, italic=False: Font(name='Arial', size=size, bold=bold, color=color, italic=italic)
fill = lambda c: PatternFill('solid', fgColor=c)
thin = Side(style='thin', color=LINE); under = Border(bottom=thin); box = Border(left=thin, right=thin, top=thin, bottom=thin)
USD2, USD0, PCT, INT = '$#,##0.00;[Red]-$#,##0.00;$0.00', '$#,##0;[Red]-$#,##0;$0', '0.0%', '#,##0'

wb = Workbook(); wb.remove(wb.active)
def sheet(name, title, sub, widths, tab=GREEN):
    ws = wb.create_sheet(name); ws.sheet_view.showGridLines = False; ws.sheet_properties.tabColor = tab; ws.sheet_view.zoomScale = 110
    for i, w in enumerate(widths, 1): ws.column_dimensions[L(i)].width = w
    for r in (1, 2, 3):
        for c in range(1, len(widths) + 1): ws.cell(r, c).fill = fill(GREEN)
    ws.row_dimensions[1].height = 12; ws.row_dimensions[2].height = 34; ws.row_dimensions[3].height = 24
    ws['B2'] = title; ws['B2'].font = F(22, True, 'FFFFFF'); ws['B2'].alignment = Alignment(vertical='center')
    ws['B3'] = sub; ws['B3'].font = F(11, False, 'DDE8DF'); ws['B3'].alignment = Alignment(vertical='top')
    ws.page_setup.orientation = 'landscape'; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0 if name == 'Notes' else 1; ws.page_setup.orientation = 'portrait' if name in ('Answers', 'What if') else 'landscape'; ws.print_options.horizontalCentered = True; ws.page_margins.left = ws.page_margins.right = ws.page_margins.top = ws.page_margins.bottom = .4; ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.protection.sheet = True; ws.protection.formatColumns = False; ws.protection.formatRows = False; ws.protection.formatCells = False   # no password: Review > Unprotect
    return ws
def put(ws, ref, v, fmt=None, font=None, bg=None, al=None, bd=None):
    c = ws[ref]; c.value = v; c.font = font or F()
    if fmt: c.number_format = fmt
    if bg: c.fill = fill(bg)
    if al: c.alignment = al
    if bd: c.border = bd
    return c
wrap = Alignment(wrap_text=True, vertical='top'); right = Alignment(horizontal='right'); mid = Alignment(horizontal='center', vertical='center')
def head(ws, r, labels, c0=2, bg=PALE):
    for i, t in enumerate(labels): put(ws, f'{L(c0+i)}{r}', t, font=F(10, True), bg=bg, bd=under, al=Alignment(horizontal='left' if i == 0 else 'right', wrap_text=True, vertical='center'))
def section(ws, r, t, n):
    for c in range(2, 2 + n): ws.cell(r, c).border = Border(bottom=Side(style='medium', color=GREEN))
    put(ws, f'B{r}', t, font=F(13, True, GREEN), bd=Border(bottom=Side(style='medium', color=GREEN)))
def style(ch, title, w, h, x=None, y=None):
    ch.title = title; ch.width = w; ch.height = h; ch.roundedCorners = False; ch.title.overlay = False
    if ch.legend: ch.legend.position = 'b'; ch.legend.overlay = False
    small = RichText(p=[Paragraph(pPr=ParagraphProperties(defRPr=CharacterProperties(sz=900, latin=None)), endParaRPr=CharacterProperties(sz=900))])
    for ax, t in ((ch.x_axis, x), (ch.y_axis, y)):
        ax.delete = False; ax.txPr = small
        if t: ax.title = t; ax.title.overlay = False
    ch.title.tx.rich.p[0].r[0].rPr = CharacterProperties(sz=1300, b=True)
    ch.y_axis.majorGridlines.spPr = GraphicalProperties(ln=None); ch.y_axis.majorGridlines.spPr.ln = __import__('openpyxl.drawing.line', fromlist=['LineProperties']).LineProperties(solidFill='E3DBC8', w=6350)

# ------------------------------------------------------------------ Start
st = sheet('Start', 'How many sales until I make money?', 'A break-even workbook for shops, cafés, salons, trucks and stalls', [3, 30, 18, 18, 18, 46, 3], AMBER)

# ------------------------------------------------------------------ Inputs
SC = ['My shop', 'Coffee shop', 'Barber shop', 'Food truck', 'Bakery stall']       # columns D..H
ip = sheet('Inputs', 'Inputs', 'Type in the yellow cells. Everything else works itself out.', [3, 38, 15, 14, 14, 14, 14, 14, 62, 3], AMBER)
put(ip, 'B5', 'Show results for', font=F(12, True)); put(ip, 'C5', 'Coffee shop', font=F(12, True, '0000FF'), bg='FFFF00', bd=box, al=mid)
put(ip, 'D5', '◄ pick “My shop” once your numbers are in. The other four are made-up examples to learn from.', font=F(10, color=GREY))
dv = DataValidation(type='list', formula1='"' + ','.join(SC) + '"', allow_blank=False, showErrorMessage=True, errorTitle='Pick from the list', error='Choose one of the five shops in the list.'); ip.add_data_validation(dv); dv.add('C5')
R = {}
rows = [
 ('#', 'One sale'),
 ('item', 'What do you sell? (one word)', None, ['sale', 'coffee', 'haircut', 'meal', 'loaf'], 'The word used on the other pages.'),
 ('price', 'Average price of one sale', USD2, [None, 3.79, 32, 13.5, 6.5], 'What a typical customer pays, before sales tax. If people buy two things, use the total.'),
 ('goods', 'Materials in one sale', USD2, [None, .90, 1.5, 4.6, 1.9], 'Everything used up by that sale: ingredients, cup, bag, waste.'),
 ('other', 'Other cost of one sale', USD2, [0, 0, 0, 0, 0], 'Commission, royalty or delivery fee, if you pay one on every sale.'),
 ('pct', 'Card fee: percent', PCT, [.026, .026, .026, .026, .026], 'From your card company. 2.6% plus 15¢ was a published in-person rate when this was made. Check yours.'),
 ('fix', 'Card fee: fixed, per sale', USD2, [.15, .15, .15, .15, .15], 'The cents part of the same fee.'),
 ('card', 'Share of sales paid by card', '0%', [1, 1, .85, .95, .7], '100% is the cautious choice.'),
 ('#', 'Monthly costs, whatever you sell'),
 ('rent', 'Rent', USD0, [None, 4500, 2600, 900, 450], 'Include service charges. For a truck or stall: pitch fees and storage.'),
 ('hours', 'Paid staff hours per open day', '0.0', [None, 24, 9, 10, 6], 'Add up everyone. Two people for 12 hours is 24. Leave yourself out.'),
 ('wage', 'Full cost of one staff hour', USD2, [None, 18, 22, 18, 17], 'Wage plus payroll tax and insurance, often 8% to 15% on top.'),
 ('power', 'Power, water, gas, internet', USD0, [None, 900, 350, 700, 120], ''),
 ('repair', 'Insurance and repairs', USD0, [None, 1200, 300, 800, 90], ''),
 ('misc', 'Everything else', USD0, [None, 0, 250, 300, 80], 'Software, marketing, licenses, bookkeeping, cleaning.'),
 ('loan', 'Loan and lease payments', USD0, [None, 1000, 0, 1150, 0], 'The whole payment, because the whole payment leaves the bank.'),
 ('#', 'Opening and sales'),
 ('days', 'Days open per month', INT, [None, 30, 24, 22, 13], 'Between 1 and 31.'),
 ('now', 'Sales per open day', '#,##0.0', [None, 275, 17, 88, 70], 'Today’s real number, or your honest guess.'),
 ('#', 'You'),
 ('owner', 'Pay you want each month', USD0, [None, 5000, 4000, 4500, 1200], 'Before income tax. Not in the first break-even numbers, on purpose.'),
 ('cash', 'Cash in the bank on day one', USD0, [None, 15000, 6000, 12000, 1500], 'Used by the 12-month plan.'),
]
r = 7
head(ip, r, ['', 'In use'] + SC + ['']); put(ip, f'I{r}', 'Notes', font=F(10, True), bg=PALE, bd=under, al=Alignment(indent=1, horizontal='left')); ip[f'C{r}'].fill = fill(GREEN); ip[f'C{r}'].font = F(10, True, 'FFFFFF'); r += 1
for row in rows:
    if row[0] == '#': section(ip, r, row[1], 8); ip.row_dimensions[r].height = 24; ip[f'B{r}'].alignment = Alignment(vertical='bottom'); r += 1; continue
    k, label, fmt, vals, note = row; R[k] = f'Inputs!$C${r}'; R['_' + k] = r
    put(ip, f'B{r}', label, bd=under); blank = '0' if k != 'item' else '"sale"'
    put(ip, f'C{r}', f'=IF(INDEX(D{r}:H{r},MATCH($C$5,$D$7:$H$7,0))="",{blank},INDEX(D{r}:H{r},MATCH($C$5,$D$7:$H$7,0)))', fmt, F(11, True), PALE, right, under)
    for i, v in enumerate(vals):
        c = put(ip, f'{L(4+i)}{r}', v, fmt, F(11, False, '0000FF'), 'FFFF00' if i == 0 else 'FFFDF6', right, box); c.protection = Protection(locked=False)
    put(ip, f'I{r}', note, font=F(10, color=GREY), al=Alignment(wrap_text=True, vertical='center', indent=1, horizontal='left')); [setattr(ip[f'{x}{r}'], 'alignment', Alignment(horizontal=None if x == 'B' else 'right', vertical='center')) for x in 'BCDEFGH']; ip.row_dimensions[r].height = 18 if len(note) < 66 else 30; r += 1
ip['C5'].protection = Protection(locked=False); ip.freeze_panes = 'D8'
def rule(keys, typ, op, a, b=None, title='', msg=''):
    d = DataValidation(type=typ, operator=op, formula1=a, formula2=b, allow_blank=True, showErrorMessage=True, errorTitle=title, error=msg, showInputMessage=False); ip.add_data_validation(d)
    for k in keys: d.add(f"D{R['_'+k]}:H{R['_'+k]}")
rule(['price', 'goods', 'other', 'fix', 'rent', 'wage', 'power', 'repair', 'misc', 'loan', 'now', 'owner'], 'decimal', 'greaterThanOrEqual', '0', None, 'Numbers only', 'Type a number that is zero or more, without a $ sign or words.')
rule(['cash'], 'decimal', 'between', '-10000000', '10000000', 'Numbers only', 'Type a number, without a $ sign or words.')
rule(['pct'], 'decimal', 'between', '0', '0.5', 'Check the percent', 'Type it as a percent, such as 2.6%. The most this cell takes is 50%.')
rule(['card'], 'decimal', 'between', '0', '1', 'Check the percent', 'Type a percent between 0% and 100%.')
rule(['days'], 'whole', 'between', '1', '31', 'Check the days', 'Type a whole number between 1 and 31.')
rule(['hours'], 'decimal', 'between', '0', '1000', 'Check the hours', 'Type hours per day, zero or more.')
rule(['item'], 'textLength', 'between', '1', '16', 'Keep it short', 'One word, up to 16 letters.')

# ------------------------------------------------------------------ Answers
an = sheet('Answers', 'Answers', None, [3, 44, 16, 16, 16, 18, 16, 46, 3])
an['B3'] = f'="Showing: "&Inputs!$C$5&".  Change the shop on the Inputs page."'
G = {}
section(an, 5, 'What one sale leaves you', 4)
def line(ws, r, label, f, fmt, key=None, bold=False, note=None, col='C', notecol='D'):
    put(ws, f'B{r}', label, font=F(11, bold), bd=under); put(ws, f'{col}{r}', f, fmt, F(11, bold), al=right, bd=under)
    if note: put(ws, f'{notecol}{r}', note, font=F(10, color=GREY), al=Alignment(indent=1, horizontal='left'))
    if key: G[key] = f"{ws.title if ' ' not in ws.title else chr(39)+ws.title+chr(39)}!${col}${r}"
line(an, 6, 'Price', f"={R['price']}", USD2)
line(an, 7, 'Materials', f"=-{R['goods']}", USD2)
line(an, 8, 'Card fee, to the nearest cent', f"=IF({R['price']}<=0,0,-ROUND({R['card']}*({R['price']}*{R['pct']}+{R['fix']}),2))", USD2, 'fee')
line(an, 9, 'Other cost of one sale', f"=-{R['other']}", USD2)
line(an, 10, 'Left from each sale', '=SUM(C6:C9)', USD2, 'left', True, 'This is what pays the bills.')
section(an, 12, 'The numbers to beat', 6); head(an, 13, ['', 'Monthly bill', 'Fewest sales a month', 'Daily target', 'Daily target × days open', 'Today you are']); an.row_dimensions[13].height = 30
mb = lambda cost: f"=IF({G['left']}<=0,\"never\",ROUNDUP(ROUND({cost}/{G['left']},6),0))"      # the fewest whole sales that cover a month
be = lambda cost: f"=IF({G['left']}<=0,\"never\",IF({R['days']}<=0,\"-\",ROUNDUP(ROUND({cost}/{R['days']}/{G['left']},6),0)))"
W = f"{R['hours']}*{R['wage']}*{R['days']}"; RUN = f"({R['rent']}+{W}+{R['power']}+{R['repair']}+{R['misc']})"
for r, label, cost, key, note in [
    (14, '1  Doors stay open', RUN, 'op', 'Rent, staff and running costs are covered. Loans and you are not.'),
    (15, '2  Nobody is owed', f"{RUN}+{R['loan']}", 'be', 'Loan payments covered too. This is the break-even in the film.'),
    (16, '3  You get paid', f"{RUN}+{R['loan']}+{R['owner']}", 'own', 'Every bill, and the pay you asked for.')]:
    put(an, f'B{r}', label, font=F(12, True), bd=under); put(an, f'C{r}', '=' + cost, USD0, al=right, bd=under); G[key + 'm'] = f'Answers!$C${r}'
    put(an, f'E{r}', be(f'C{r}'), INT, F(14, True, GREEN), CREAM, right, under); put(an, f'D{r}', mb(f'C{r}'), INT, al=right, bd=under); put(an, f'F{r}', f"=IF(ISNUMBER(E{r}),E{r}*{R['days']},E{r})", INT, al=right, bd=under); G[key + 'n'] = f'Answers!$D${r}'; G[key + 'u'] = f'Answers!$F${r}'
    put(an, f'G{r}', f'=IF(ISNUMBER(E{r}),{R["now"]}-E{r},"-")', '+#,##0.0" over";[Red]-#,##0.0" short";"level"', al=right, bd=under); put(an, f'H{r}', note, font=F(10, color=GREY), al=Alignment(wrap_text=True, vertical='center', indent=1, horizontal='left')); [setattr(an[f'{x}{r}'], 'alignment', Alignment(horizontal=None if x == 'B' else 'right', vertical='center')) for x in 'BCDEFG']; an.row_dimensions[r].height = 30; G[key] = f'Answers!$E${r}'
put(an, 'B17', f"=IF({R['price']}<=0,\"Type in a price on the Inputs page to begin.\",IF({R['days']}<=0,\"Type in how many days a month you open.\",IF({G['left']}<=0,\"Each sale loses money. Selling more makes it worse: raise the price or cut the cost of a sale first.\",\"\")))", font=F(11, True, RED))
put(an, 'B18', '“Fewest” is the least that covers the month. The daily target rounds up to a whole sale, so hitting it every open day sells a few more.', font=F(10, color=GREY))
section(an, 19, 'A typical month at today’s sales', 4)
line(an, 20, 'Money in', f"={R['price']}*{R['now']}*{R['days']}", USD0, 'rev', True)
line(an, 21, 'Materials, card fees and other costs of each sale', f"=-({R['price']}-{G['left']})*{R['now']}*{R['days']}", USD0, 'var')
line(an, 22, 'Rent, staff and running costs', f"=-{G['opm']}", USD0)
line(an, 23, 'Left after running the shop', '=SUM(C20:C22)', USD0, 'oper', True, 'Operating profit: the shop itself, before loans.')
line(an, 24, 'Loan and lease payments', f"=-{R['loan']}", USD0)
line(an, 25, 'Left for you', '=C23+C24', USD0, 'you', True, 'What the shop could pay you, before income tax.')
line(an, 26, 'Pay you want', f"=-{R['owner']}", USD0)
line(an, 27, 'Left after paying you', '=C25+C26', USD0, 'profit', True, 'Real profit, before income tax.')
section(an, 29, 'Which sale pays which bill, on a normal day', 5); head(an, 30, ['Bill', 'Cost a day', 'Sales it takes', 'Paid off by sale', ''])
bills = [('Rent', R['rent']), ('Staff', W), ('Power, water, gas, internet', R['power']), ('Insurance and repairs', R['repair']), ('Everything else', R['misc']), ('Loan and lease payments', R['loan']), ('You', R['owner'])]
for i, (n, c) in enumerate(bills):
    r = 31 + i; put(an, f'B{r}', n, bd=under); put(an, f'C{r}', f"=IF({R['days']}<=0,0,{c}/{R['days']})", USD2, al=right, bd=under)
    put(an, f'E{r}', f"=IF({G['left']}<=0,0,ROUNDUP(ROUND(SUM(C$31:C{r})/{G['left']},6),0))", INT, F(11, True), al=right, bd=under); put(an, f'D{r}', f'=E{r}-' + ('0' if i == 0 else f'E{r-1}'), INT, al=right, bd=under)
c = BarChart(); c.type = 'bar'; c.add_data(Reference(an, min_col=4, min_row=30, max_row=37), titles_from_data=True); c.set_categories(Reference(an, min_col=2, min_row=31, max_row=37)); c.legend = None; c.gapWidth = 40; style(c, 'Sales a day it takes to pay each bill', 16, 8.4); c.x_axis.scaling.orientation = 'maxMin'; c.series[0].graphicalProperties.solidFill = GREEN; c.dataLabels = DataLabelList(); c.dataLabels.showVal = True
for a in ('showSerName', 'showCatName', 'showLegendKey', 'showPercent'): setattr(c.dataLabels, a, False)
c.y_axis.numFmt = '#,##0'; an.add_chart(c, 'G19')
section(an, 40, 'Money in against money out', 5); head(an, 41, ['Sales a day', 'Money in, a day', 'Money out, a day', 'Money out with your pay', ''])
for i in range(21):
    r = 42 + i; put(an, f'B{r}', f"=IF(ISNUMBER({G['own']}),ROUND(MAX({G['own']},{R['now']},10)*1.5/20*{i},0),{i*10})", INT, al=Alignment(horizontal='left'), bd=under)
    put(an, f'C{r}', f"=B{r}*{R['price']}", USD0, al=right, bd=under); put(an, f'D{r}', f"=IF({R['days']}<=0,0,{G['bem']}/{R['days']}+B{r}*({R['price']}-{G['left']}))", USD0, al=right, bd=under); put(an, f'E{r}', f"=IF({R['days']}<=0,0,D{r}+{R['owner']}/{R['days']})", USD0, al=right, bd=under)
s = ScatterChart(); s.style = 13; s.scatterStyle = 'lineMarker'
for col, colr, dash in ((3, '2E8B57', None), (4, RED, None), (5, 'E0A100', 'dash')):
    q = Series(Reference(an, min_col=col, min_row=42, max_row=62), Reference(an, min_col=2, min_row=42, max_row=62), title_from_data=False, title=['Money in', 'Money out', 'Money out with your pay'][col - 3]); q.marker.symbol = 'none'; q.graphicalProperties.line.solidFill = colr; q.graphicalProperties.line.width = 28000; q.smooth = False
    if dash: q.graphicalProperties.line.dashStyle = dash
    s.series.append(q)
style(s, 'Where the lines cross, you break even', 16, 9.5, 'Sales a day', 'Dollars a day'); s.y_axis.numFmt = '$#,##0'; s.x_axis.numFmt = '#,##0'; s.x_axis.majorGridlines = None; an.add_chart(s, 'G38')

# ------------------------------------------------------------------ What if
wi = sheet('What if', 'What if', 'Change one thing and see what moves. Nothing here changes your inputs.', [3, 40, 14, 14, 14, 14, 14, 14, 14, 14, 3])
section(wi, 5, 'Which 10% matters most?', 5); put(wi, 'B6', 'Each line improves one thing by', font=F(11)); c = put(wi, 'C6', .10, '0%', F(11, True, '0000FF'), 'FFFF00', right, box); c.protection = Protection(locked=False)
d = DataValidation(type='decimal', operator='between', formula1='0.01', formula2='0.5', showErrorMessage=True, errorTitle='Check the percent', error='Type a percent between 1% and 50%.'); wi.add_data_validation(d); d.add('C6')
head(wi, 7, ['Change', 'Extra for you a month', 'New break-even a day'])
P, Q, O, D, N = R['price'], R['goods'], R['other'], R['days'], R['now']; feeF = lambda p: f"ROUND({R['card']}*({p}*{R['pct']}+{R['fix']}),2)"; BEM, LEFT = G['bem'], G['left']
def lev(r, name, left, cost, days, now):
    put(wi, f'B{r}', name, bd=under); put(wi, f'C{r}', f"=(({left})*{now}*{days}-({cost}))-{G['you']}", '+$#,##0;[Red]-$#,##0;$0', F(11, True), al=right, bd=under)
    put(wi, f'D{r}', f'=IF(({left})<=0,"never",IF({days}<=0,"-",ROUNDUP(ROUND(({cost})/({days})/({left}),6),0)))', INT, al=right, bd=under)
up, dn = '(1+$C$6)', '(1-$C$6)'; fixedday = f"({R['rent']}+{R['power']}+{R['repair']}+{R['misc']}+{R['loan']})"
lev(8, 'Raise the price, keep every customer', f"{P}*{up}-{Q}-{O}-{feeF(P+'*'+up)}", BEM, D, N)
lev(9, 'Sell more at the same price', LEFT, BEM, D, f'({N}*{up})')
lev(10, 'Cut staff hours', LEFT, f"{fixedday}+{W}*{dn}", D, N)
lev(11, 'Cut the cost of materials', f"{P}-{Q}*{dn}-{O}-{feeF(P)}", BEM, D, N)
lev(12, 'Cut the rent', LEFT, f"{BEM}-{R['rent']}*$C$6", D, N)
lev(13, 'Cut the card percentage', f"{P}-{Q}-{O}-ROUND({R['card']}*({P}*{R['pct']}*{dn}+{R['fix']}),2)", BEM, D, N)
c = BarChart(); c.type = 'bar'; c.add_data(Reference(wi, min_col=3, min_row=7, max_row=13), titles_from_data=True); c.set_categories(Reference(wi, min_col=2, min_row=8, max_row=13)); c.legend = None; c.gapWidth = 45; style(c, 'Extra for you a month', 16, 7.2); c.x_axis.scaling.orientation = 'maxMin'; c.series[0].graphicalProperties.solidFill = 'E0A100'; c.y_axis.numFmt = '$#,##0'; wi.add_chart(c, 'F5')
section(wi, 21, 'How many customers can I lose if I raise the price?', 5); put(wi, 'B22', 'New price'); c = put(wi, 'C22', 4.25, USD2, F(11, True, '0000FF'), 'FFFF00', right, box); c.protection = Protection(locked=False)
d = DataValidation(type='decimal', operator='greaterThanOrEqual', formula1='0', showErrorMessage=True, errorTitle='Numbers only', error='Type a price, zero or more.'); wi.add_data_validation(d); d.add('C22'); d.add('C27'); d.add('C28')
line(wi, 23, 'Left from each sale at the new price', f"=C22-{Q}-{O}-{feeF('C22')}", USD2)
line(wi, 24, 'Sales a day that leave you just as well off', f'=IF(C23<=0,"never",{LEFT}*{N}/C23)', '#,##0.0', bold=True)
line(wi, 25, 'So you can lose this share of your sales', f'=IF(ISNUMBER(C24),IF({N}<=0,0,1-C24/{N}),"-")', PCT, bold=True, note='Below zero means a lower price needs this many more sales.')
section(wi, 26, 'Is an extra hour worth opening?', 5); put(wi, 'B27', 'Paid staff in that hour'); c = put(wi, 'C27', 2, '0.0', F(11, True, '0000FF'), 'FFFF00', right, box); c.protection = Protection(locked=False)
put(wi, 'B28', 'Extra power and other costs, that hour'); c = put(wi, 'C28', 3, USD2, F(11, True, '0000FF'), 'FFFF00', right, box); c.protection = Protection(locked=False)
line(wi, 29, 'Cost of the hour', f"=C27*{R['wage']}+C28", USD2); line(wi, 30, 'Sales in that hour that pay for it', f'=IF({LEFT}<=0,"never",ROUNDUP(ROUND(C29/{LEFT},6),0))', INT, bold=True, note='Rent is already paid whether you open or not, so it is left out.')
steps = [-.2, -.15, -.1, -.05, 0, .05, .1, .15, .2]
section(wi, 32, 'Break-even sales a day, if price and materials both move', 9); put(wi, 'B33', 'Price across, materials down', font=F(10, color=GREY))
section(wi, 45, 'Left for you a month, if price and sales both move', 9); put(wi, 'B46', 'Price across, sales a day down', font=F(10, color=GREY))
for top, base, rowname in ((34, Q, 'goods'), (47, N, 'now')):
    put(wi, f'B{top}', '', bg=PALE)
    for j, s_ in enumerate(steps[:8] if False else steps[1:]): put(wi, f'{L(3+j)}{top}', f'={P}*(1+{s_})', USD2, F(10, True), PALE, right, under)
    for i, s_ in enumerate(steps):
        rr = top + 1 + i; put(wi, f'B{rr}', f'={base}*(1+{s_})', USD2 if rowname == 'goods' else '#,##0.0', F(10, True), PALE, right, under)
        for j in range(8):
            p, col = f'{L(3+j)}${top}', L(3 + j)
            if rowname == 'goods': f = f'=IF({p}-$B{rr}-{O}-{feeF(p)}<=0,"never",IF({D}<=0,"-",ROUNDUP(ROUND({BEM}/{D}/({p}-$B{rr}-{O}-{feeF(p)}),6),0)))'; fm = INT
            else: f = f'=({p}-{Q}-{O}-{feeF(p)})*$B{rr}*{D}-{BEM}'; fm = USD0
            put(wi, f'{col}{rr}', f, fm, F(10), al=right, bd=box)
wi.conditional_formatting.add('C35:J43', ColorScaleRule(start_type='min', start_color='BFE3C8', mid_type='percentile', mid_value=50, mid_color='FFF6DC', end_type='max', end_color='F3B9A8')); wi.conditional_formatting.add('C48:J56', ColorScaleRule(start_type='min', start_color='F3B9A8', mid_type='num', mid_value=0, mid_color='FFF6DC', end_type='max', end_color='BFE3C8'))

# ------------------------------------------------------------------ 12 months
mo = sheet('12 months', '12-month plan', 'Will the cash last until the shop pays for itself?', [3, 36] + [11.5] * 12 + [13, 3])
put(mo, 'B5', 'Sales growth each month'); put(mo, 'B6', 'New price from month…'); put(mo, 'B7', '…which is'); put(mo, 'B8', 'Costs rise in month 7 by')
for ref, v, fm, dvv in (('C5', .02, PCT, ('decimal', '-0.5', '0.5', 'Type a percent between -50% and 50%.')), ('C6', 0, '0;-0;"no change"', ('whole', '0', '12', 'Type a month from 1 to 12, or 0 for no change.')), ('C7', 4.25, USD2, ('decimal', '0', '1000000', 'Type a price, zero or more.')), ('C8', .03, PCT, ('decimal', '-0.5', '0.5', 'Type a percent between -50% and 50%.'))):
    c = put(mo, ref, v, fm, F(11, True, '0000FF'), 'FFFF00', right, box); c.protection = Protection(locked=False); d = DataValidation(type=dvv[0], operator='between', formula1=dvv[1], formula2=dvv[2], showErrorMessage=True, errorTitle='Check this one', error=dvv[3]); mo.add_data_validation(d); d.add(ref)
put(mo, 'E5', 'Month 1 starts at today’s sales from the Inputs page. Set the busy and quiet months in the yellow row.', font=F(10, color=GREY)); put(mo, 'E6', '=IF(O25<0,"Warning: the cash runs out in month "&MIN(C26:N26)&". You would need "&TEXT(-O25,"$#,##0")&" more on day one.","The cash lasts all year. The lowest point is "&TEXT(O25,"$#,##0")&".")', font=F(12, True, GREEN))
mo.conditional_formatting.add('E6', FormulaRule(formula=['$O$25<0'], font=Font(color=RED, bold=True)))
head(mo, 10, ['Month'] + list(range(1, 13)) + ['Year'])
labels = [(11, 'Busy or quiet month', '0%'), (12, 'Sales a day', '#,##0.0'), (13, 'Price', USD2), (14, 'Money in', USD0), (15, 'Costs of each sale', USD0), (16, 'Rent, staff and running costs', USD0), (17, 'Left after running the shop', USD0), (18, 'Loan and lease payments', USD0), (19, 'Left for you', USD0), (20, 'You take', USD0), (21, 'Left after paying you', USD0), (23, 'Cash at the start of the month', USD0), (24, 'Cash at the end of the month', USD0), (25, 'Lowest cash', USD0), (26, 'Months that end below zero', '0')]
for r, t, f in labels: put(mo, f'B{r}', t, font=F(11, r in (14, 17, 19, 21, 24)), bd=under)
c = put(mo, 'B9', 'Pay yourself from month…'); c = put(mo, 'C9', 1, INT, F(11, True, '0000FF'), 'FFFF00', right, box); c.protection = Protection(locked=False); d = DataValidation(type='whole', operator='between', formula1='1', formula2='13', showErrorMessage=True, errorTitle='Check the month', error='Type a month from 1 to 12, or 13 for not this year.'); mo.add_data_validation(d); d.add('C9')
season = [.92, .94, 1, 1, 1.02, 1.02, .97, .97, 1.02, 1.04, 1.05, 1.05]; ds = DataValidation(type='decimal', operator='between', formula1='0', formula2='5', showErrorMessage=True, errorTitle='Check the percent', error='100% is a normal month. Type a percent between 0% and 500%.'); mo.add_data_validation(ds)
for m in range(12):
    x, pv = L(3 + m), L(2 + m); c = put(mo, f'{x}11', season[m], '0%', F(11, False, '0000FF'), 'FFFF00', right, box); c.protection = Protection(locked=False); ds.add(f'{x}11')
    rise = f'IF({x}$10>=7,1+$C$8,1)'
    for r, f in [(12, f'={N}*(1+$C$5)^({x}$10-1)*{x}11'), (13, f'=IF(AND($C$6>0,{x}$10>=$C$6),$C$7,{P})'), (14, f'={x}12*{x}13*{D}'), (15, f"=-({Q}*{rise}+{O}+{feeF(x+'13')})*{x}12*{D}"), (16, f"=-{G['opm']}*{rise}"), (17, f'=SUM({x}14:{x}16)'), (18, f"=-{R['loan']}"), (19, f'={x}17+{x}18'), (20, f"=IF({x}$10>=$C$9,-{R['owner']},0)"), (21, f'={x}19+{x}20'), (23, f"={R['cash']}" if m == 0 else f'={pv}24'), (24, f'={x}23+{x}21'), (26, f'=IF({x}24<0,{x}10,"")')]:
        put(mo, f'{x}{r}', f, dict((a, c_) for a, _, c_ in labels)[r], F(10, r in (14, 17, 19, 21, 24)), al=right, bd=under)
for r in (14, 15, 16, 17, 18, 19, 20, 21): put(mo, f'O{r}', f'=SUM(C{r}:N{r})', USD0, F(10, True), CREAM, right, under)
put(mo, 'O12', '=AVERAGE(C12:N12)', '#,##0.0', F(10, True), CREAM, right, under); put(mo, 'O24', '=N24', USD0, F(10, True), CREAM, right, under); put(mo, 'O25', f"=MIN({R['cash']},C24:N24)", USD0, F(10, True), CREAM, right, under)
mo.freeze_panes = 'C11'
c = LineChart(); c.add_data(Reference(mo, min_col=2, max_col=14, min_row=24), titles_from_data=True, from_rows=True); c.set_categories(Reference(mo, min_col=3, max_col=14, min_row=10)); c.legend = None; style(c, 'Cash at the end of each month', 17, 8, 'Month'); c.y_axis.numFmt = '$#,##0'; c.series[0].graphicalProperties.line.solidFill = GREEN; c.series[0].graphicalProperties.line.width = 34000; c.series[0].smooth = False; c.x_axis.tickLblPos = 'low'; mo.add_chart(c, 'B28')
c = BarChart(); c.grouping = 'clustered'; [c.add_data(Reference(mo, min_col=2, max_col=14, min_row=k), titles_from_data=True, from_rows=True) for k in (17, 21)]; c.set_categories(Reference(mo, min_col=3, max_col=14, min_row=10)); style(c, 'What each month leaves', 19, 8, 'Month'); c.y_axis.numFmt = '$#,##0'; c.gapWidth = 60; c.series[0].graphicalProperties.solidFill = GREEN; c.series[1].graphicalProperties.solidFill = 'E0A100'; c.x_axis.tickLblPos = 'low'; mo.add_chart(c, 'H28')

# ------------------------------------------------------------------ Compare
co = sheet('Compare', 'Compare', 'Your shop beside four made-up examples, with the same sums.', [3, 42, 15, 15, 15, 15, 15, 3])
head(co, 5, ['', *SC])
def I(k, i): return f"Inputs!{L(4+i)}${R['_'+k]}"
comp = [(6, 'Price', USD2, lambda i, x: f"={I('price', i)}"), (7, 'Left from each sale', USD2, lambda i, x: f"=IF({I('price', i)}<=0,0,{I('price', i)}-{I('goods', i)}-{I('other', i)}-ROUND({I('card', i)}*({I('price', i)}*{I('pct', i)}+{I('fix', i)}),2))"),
 (8, 'Share of the price you keep', PCT, lambda i, x: f'=IF({x}6=0,0,{x}7/{x}6)'), (9, 'Monthly bills', USD0, lambda i, x: f"={I('rent', i)}+{I('hours', i)}*{I('wage', i)}*{I('days', i)}+{I('power', i)}+{I('repair', i)}+{I('misc', i)}+{I('loan', i)}"),
 (10, 'Sales a day to break even', INT, lambda i, x: f"=IF(OR({x}7<=0,{I('days', i)}=0),\"-\",ROUNDUP(ROUND({x}9/{I('days', i)}/{x}7,6),0))"), (11, 'Sales a day to pay the owner too', INT, lambda i, x: f"=IF(OR({x}7<=0,{I('days', i)}=0),\"-\",ROUNDUP(ROUND(({x}9+{I('owner', i)})/{I('days', i)}/{x}7,6),0))"),
 (12, 'Sales a day today', '#,##0.0', lambda i, x: f"={I('now', i)}"), (13, 'Left for the owner a month', USD0, lambda i, x: f"={x}7*{x}12*{I('days', i)}-{x}9"), (14, 'Cushion above break-even', '0%;[Red]-0%', lambda i, x: f'=IF(ISNUMBER({x}10),IF({x}12=0,0,1-{x}10/{x}12),"-")')]
for r, t, fm, fn in comp:
    put(co, f'B{r}', t, font=F(11, r in (10, 11, 13)), bd=under)
    for i in range(5): x = L(3 + i); put(co, f'{x}{r}', fn(i, x), fm, F(11, r in (10, 11, 13)), CREAM if i == 0 else None, right, under)
put(co, 'B15', 'The cushion is how far sales can fall before the bills stop being covered.', font=F(10, color=GREY))
c = BarChart(); c.add_data(Reference(co, min_col=2, max_col=7, min_row=10), titles_from_data=True, from_rows=True); c.add_data(Reference(co, min_col=2, max_col=7, min_row=11), titles_from_data=True, from_rows=True); c.add_data(Reference(co, min_col=2, max_col=7, min_row=12), titles_from_data=True, from_rows=True); c.set_categories(Reference(co, min_col=3, max_col=7, min_row=5)); style(c, 'Sales a day: needed, and today', 24, 9); c.gapWidth = 70; c.y_axis.numFmt = '#,##0'
for q, k in zip(c.series, (GREEN, 'E0A100', 'A9B8AE')): q.graphicalProperties.solidFill = k
co.add_chart(c, 'B17')

# ------------------------------------------------------------------ Notes
no = sheet('Notes', 'Notes', 'What the words mean, where the example comes from, and what this workbook leaves out.', [3, 34, 104, 3])
notes = [('#', 'Three finish lines, and why they are different'),
 ('Doors stay open', 'Sales cover rent, staff, power, insurance, repairs and the rest. Accountants call this operating break-even. A shop below this line loses money every day it opens.'),
 ('Nobody is owed', 'Sales also cover the loan and lease payments. The shop’s bank balance stops falling, but the owner has worked for nothing. This is the 260 in the film.'),
 ('You get paid', 'Sales cover every bill and the pay you asked for. In the film’s example that is 323 a day for $5,000 a month, before tax. Only money beyond this line is real profit.'),
 ('#', 'How the sums work'),
 ('Left from each sale', 'Price, minus materials, minus the card fee, minus any other cost of that sale. The card fee is rounded to the nearest cent on each sale: 25¢ in the example, where the exact sum is 24.85¢.'),
 ('Break-even sales', 'Monthly bills, divided by days open, divided by what each sale leaves, rounded up to a whole sale. You cannot sell part of a coffee.'),
 ('Two monthly numbers', 'The fewest sales a month is the monthly bill divided by what each sale leaves, rounded up once. In the film’s example that is 7,788 coffees. The same target every day rounds up each day instead: 260 a day for 30 days is 7,800. Busy days can make up for quiet ones, so 7,788 is what the month really needs. 260 is what to aim for each day.'),
 ('Which sale pays which bill', 'Bills are stacked in a fixed order: rent, staff, power, insurance and repairs, the rest, the loan, you. The order is only a way to picture it. The total is the same in any order.'),
 ('#', 'The coffee shop example'),
 ('Published numbers', 'Price $3.79: the median US price of a regular coffee on Toast, October 2026. (It was $3.80 in November.) Card fee 2.6% plus 15¢: Square’s in-person rate on its Free plan. Both were read on the companies’ own pages on 25 December 2026. They change, so check them before you quote them.'),
 ('Assumptions', 'Everything else in the coffee column is a round number chosen to be plausible for a small US café, not data from a real shop. The barber, food truck and bakery columns are entirely made up.'),
 ('#', 'What this leaves out'),
 ('Income tax', 'Every “left for you” figure is before income tax.'),
 ('Sales tax', 'Leave it out of your price. You collect it and pass it on.'),
 ('Loan interest and wear', 'The whole loan payment counts here, because it leaves the bank. Your tax return counts only the interest, and spreads the cost of equipment over years, so its profit figure will differ.'),
 ('Start-up costs', 'What you spent before opening is not here. Divide it by “left after paying you” to see how many months it takes to earn back.'),
 ('Advice', 'This is a calculator, not financial advice. Check big decisions with an accountant who can see your books.'),
 ('#', 'Using the file'),
 ('Which programs', 'Made for Excel. It uses only functions that Google Sheets and LibreOffice also have. Tested by recalculating in LibreOffice.'),
 ('Locked cells', 'Formulas are locked so they cannot be typed over by accident. There is no password: in Excel, choose Review, then Unprotect Sheet.'),
 ('Keep a clean copy', 'Save one untouched copy before you start, and a new copy for each idea you want to test.')]
r = 5
for a, b in [(n[0], n[1]) for n in notes]:
    if a == '#': r += 0 if r == 5 else 1; section(no, r, b, 2); r += 1; continue
    put(no, f'B{r}', a, font=F(11, True), al=wrap, bd=under); put(no, f'C{r}', b, al=wrap, bd=under); no.row_dimensions[r].height = 16 * (1 + len(b) // 104) + 6; r += 1

# ------------------------------------------------------------------ Start page content
put(st, 'B5', 'The short answer', font=F(13, True, GREEN)); put(st, 'F5', 'Three steps', font=F(13, True, GREEN), al=Alignment(indent=1, horizontal='left')); st.row_dimensions[6].height = 34; st.row_dimensions[8].height = 24
put(st, 'B6', '=Inputs!$C$5', font=F(11, color=GREY))
for ref, t, key in (('B', 'to keep the doors open', 'op'), ('C', 'to owe nobody', 'be'), ('D', 'to pay yourself', 'own')): pass
for col, key, t in (('C', 'op', 'keeps the doors open'), ('D', 'be', 'and nobody is owed'), ('E', 'own', 'and you get paid')):
    for rr in (7, 8, 9): st[f'{col}{rr}'].fill = fill(CREAM)
    put(st, f'{col}7', '=' + G[key], INT, F(30, True, GREEN if key != 'own' else 'B57A00'), CREAM, mid); put(st, f'{col}8', '="a day"', font=F(10, color=GREY), bg=CREAM, al=mid); put(st, f'{col}9', t, font=F(10, True), bg=CREAM, al=Alignment(horizontal='center', wrap_text=True, vertical='center'))
st.row_dimensions[7].height = 46; st.row_dimensions[9].height = 30
put(st, 'B7', f'="Sales of one "&{R["item"]}&", per day"', font=F(12, True), al=Alignment(vertical='center', wrap_text=True)); put(st, 'B11', 'Each sale leaves'); put(st, 'C11', '=' + G['left'], USD2, F(12, True), al=right)
put(st, 'B12', 'Sales a day now'); put(st, 'C12', f"={R['now']}", '#,##0.0', F(12, True), al=right); put(st, 'B13', 'Left for you a month'); put(st, 'C13', '=' + G['you'], USD0, F(12, True), al=right)
put(st, 'B14', f"=IF(Answers!B17<>\"\",Answers!B17,IF({R['now']}>={G['own']},\"You cover every bill and your own pay.\",IF({R['now']}>={G['be']},\"The bills are covered. Your full pay is not.\",IF({R['now']}>={G['op']},\"The shop runs, but the loan is not covered.\",\"The shop loses money each day it opens.\"))))", font=F(12, True, RED))
for i, t in enumerate(['1  Go to Inputs. Fill in the yellow column called My shop.', '2  At the top of that page, pick My shop from the list.', '3  Read Answers. Then try ideas in What if.']): put(st, f'F{6+i}', t, font=F(12), al=Alignment(vertical='center', wrap_text=True, indent=1, horizontal='left'))
section(st, 16, 'What is inside', 5)
for i, (a, b) in enumerate([('Inputs', 'About 20 numbers you already know. Four finished examples sit beside yours.'), ('Answers', 'Three break-even points, a month at today’s sales, and which sale pays which bill.'), ('What if', 'Which 10% helps most, how many customers a price rise can cost you, whether an extra hour pays.'), ('12 months', 'Growth, busy and quiet months, and whether the cash lasts.'), ('Compare', 'Your shop beside a café, a barber, a food truck and a bakery stall.'), ('Notes', 'Plain definitions, sources, and what the sums leave out.')]):
    r = 17 + i; c = put(st, f'B{r}', a, font=Font(name='Arial', size=11, bold=True, color='1F5FA8', underline='single'), bd=under); c.hyperlink = f"#'{a}'!A1"; put(st, f'C{r}', b, bd=under); [setattr(st.cell(r, k), 'border', under) for k in (4, 5, 6)]; st.row_dimensions[r].height = 20
section(st, 24, 'Colors', 5); put(st, 'B25', 'Type here', font=F(11, False, '0000FF'), bg='FFFF00', bd=box, al=mid); put(st, 'C25', 'Yellow cells are yours to change.', al=Alignment(indent=1, horizontal='left')); put(st, 'B26', 'Worked out for you', font=F(11, True), bg=PALE, bd=box, al=mid); put(st, 'C26', 'These are formulas. They are locked, with no password.', al=Alignment(indent=1, horizontal='left'))
put(st, 'B28', 'Companion to the Shop Math film “Coffee number 200, and still losing money”. Example numbers are samples, not advice. All figures are before income tax.', font=F(10, color=GREY))
wb.move_sheet('Start', -(len(wb.sheetnames) - 1) if wb.sheetnames.index('Start') else 0); wb.active = 0
wb.properties.title = 'Break-even workbook'; wb.properties.creator = 'Shop Math'
if __name__ == '__main__': out = sys.argv[1] if len(sys.argv) > 1 else 'Break-Even-Workbook.xlsx'; wb.save(out); print('saved', out)
