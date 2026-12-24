"""Shop Math break-even workbook. Every result is a live formula; blue cells are inputs. Run: python3 build.py"""
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.chart import LineChart, Reference
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
from pathlib import Path
G='1F5A45'; IN=PatternFill('solid',fgColor='EAF2FB'); HEAD=PatternFill('solid',fgColor=G); OUT=PatternFill('solid',fgColor='F3EFE2')
F=lambda **k: Font(name='Arial',size=k.pop('size',11),**k); thin=Side(style='thin',color='C9C9C9')
wb=Workbook(); s=wb.active; s.title='Shop'; s.sheet_view.showGridLines=False
for c,w in zip('ABCDEF',(34,15,15,15,3,54)): s.column_dimensions[c].width=w
def put(ws,ref,v,fmt=None,font=None,fill=None,al=None):
    c=ws[ref]; c.value=v; c.font=font or F();
    if fmt:c.number_format=fmt
    if fill:c.fill=fill
    if al:c.alignment=al
    return c
def head(ws,row,cells,last='D'):
    for col in 'ABCDEFGH'[:'ABCDEFGH'.index(last)+1]: ws[f'{col}{row}'].fill=HEAD
    for col,t in cells.items(): put(ws,f'{col}{row}',t,font=F(bold=True,color='FFFFFF'),fill=HEAD,al=Alignment(horizontal='left' if col=='A' else 'right'))
def inp(ws,ref,v,fmt): c=put(ws,ref,v,fmt,F(color='0000FF'),IN); c.border=Border(bottom=thin); return c
put(s,'A1','How many do you need to sell before you get paid?',font=F(bold=True,size=16,color=G)); s.row_dimensions[1].height=26
put(s,'A2','Fill in the blue cells. Everything else calculates. Sample numbers are an invented coffee shop.',font=F(color='555555'))
head(s,4,{'A':'What you sell','B':'Price','C':'Cost each','D':'Share of sales'})
for i,(n,p,c,m) in enumerate([('Regular coffee',3.79,.90,.45),('Latte or cappuccino',5.25,1.25,.35),('Pastry',4.00,1.60,.15),('Bag of beans',16.00,9.00,.05)]):
    r=5+i; inp(s,f'A{r}',n,None); inp(s,f'B{r}',p,'$#,##0.00'); inp(s,f'C{r}',c,'$#,##0.00'); inp(s,f'D{r}',m,'0%')
for r in (9,10): inp(s,f'A{r}',None,None); inp(s,f'B{r}',None,'$#,##0.00'); inp(s,f'C{r}',None,'$#,##0.00'); inp(s,f'D{r}',None,'0%')
put(s,'A11','Shares must add to 100%',font=F(italic=True,color='555555')); put(s,'D11','=SUM(D5:D10)','0%',F(bold=True)); put(s,'F5','Share of sales counts items, not dollars: 45% means 45 of every 100 items sold.',font=F(color='555555'),al=Alignment(wrap_text=True,vertical='top'))
put(s,'F6','Cost each: ingredients and packaging only. Wages go below.',font=F(color='555555'),al=Alignment(wrap_text=True,vertical='top'))
head(s,13,{'A':'Bills every month','B':'Per month'},'D')
for i,(n,v) in enumerate([('Rent',4500),('Wages, including payroll taxes',12960),('Power, water, internet',900),('Insurance, software, repairs',1200),('Loan payments',1000),('Marketing',0),('Other',0)]): inp(s,f'A{14+i}',n,None); inp(s,f'B{14+i}',v,'$#,##0')
put(s,'A21','Total bills',font=F(bold=True)); put(s,'B21','=SUM(B14:B20)','$#,##0',F(bold=True))
head(s,23,{'A':'About the shop','B':''},'D')
for r,n,v,f in [(24,'Days open per month',30,'0'),(25,'Card fees (% of price)',.029,'0.0%'),(26,'Items sold per day now',240,'0'),(27,'Monthly pay you want to take',5000,'$#,##0')]: put(s,f'A{r}',n); inp(s,f'B{r}',v,f)
head(s,29,{'A':'Answers','B':''},'D')
rows=[(30,'Average price per item','=IFERROR(SUMPRODUCT(B5:B10,D5:D10)/D11,0)','$#,##0.00'),(31,'Left from each item after costs','=IFERROR(SUMPRODUCT(B5:B10-C5:C10,D5:D10)/D11-B30*B25,0)','$#,##0.00'),
(32,'Items per day to cover the bills','=IF(OR(B31<=0,B24<=0),"Never",ROUNDUP(B21/B31/B24-0.000000001,0))','#,##0'),(33,'Items per day to pay yourself too','=IF(OR(B31<=0,B24<=0),"Never",ROUNDUP((B21+B27)/B31/B24-0.000000001,0))','#,##0'),
(34,'What you take home now, per month','=B26*B24*B31-B21','$#,##0;[Red]-$#,##0'),(35,'Same, as a share of sales','=IFERROR(B34/(B26*B24*B30),0)','0.0%;[Red]-0.0%')]
for r,n,f,fmt in rows: put(s,f'A{r}',n,font=F(bold=r in(32,33)),fill=OUT); put(s,f'B{r}',f,fmt,F(bold=True,size=13 if r in(32,33) else 11),OUT,Alignment(horizontal='right'))
put(s,'F30','Before tax. Not accounting, tax or legal advice.',font=F(color='555555')); put(s,'F32','=IF(ROUND(D11,4)<>1,"Fix the shares first: they add to "&TEXT(D11,"0%"),IF(B34>=B27,"You are above your pay target.",IF(B34>=0,"Bills are covered. Your pay is "&TEXT(B27-B34,"$#,##0")&" short.","Short of the bills by "&TEXT(-B34,"$#,##0")&" a month.")))',font=F(bold=True,color=G),al=Alignment(wrap_text=True,vertical='top'))
s.conditional_formatting.add('D11',FormulaRule(formula=['ROUND($D$11,4)<>1'],font=Font(color='FFFFFF',bold=True),fill=PatternFill('solid',bgColor='C0392B')))
dv=DataValidation(type='decimal',operator='greaterThanOrEqual',formula1='0',showErrorMessage=True,error='Enter zero or a positive number.'); s.add_data_validation(dv)
for rg in ('B5:C10','B14:B20','B24','B26:B27'): dv.add(rg)
dp=DataValidation(type='decimal',operator='between',formula1='0',formula2='1',showErrorMessage=True,error='Enter a percentage from 0% to 100%.'); s.add_data_validation(dp); dp.add('D5:D10'); dp.add('B25')
w=wb.create_sheet('What if'); w.sheet_view.showGridLines=False
for c,x in zip('ABCDEF',(34,16,16,16,16,16)): w.column_dimensions[c].width=x
put(w,'A1','Try three changes side by side',font=F(bold=True,size=16,color=G)); put(w,'A2','Changes are applied to the numbers on the Shop sheet. Nothing there is altered.',font=F(color='555555'))
head(w,4,{'A':'Change','B':'Today','C':'Raise prices','D':'Rent goes up','E':'Fewer staff'},'E')
for r,n,vals,f in [(5,'Price change',(0,.05,0,0),'0%'),(6,'Items sold change',(0,-.03,0,-.05),'0%'),(7,'Item cost change',(0,0,0,0),'0%'),(8,'Bills change per month',(0,0,800,-2000),'$#,##0;[Red]-$#,##0')]:
    put(w,f'A{r}',n); [inp(w,f'{c}{r}',v,f) for c,v in zip('BCDE',vals)]
head(w,10,{'A':'Result'},'E')
for c in 'BCDE':
    cost=f"(Shop!$B$30*(1-Shop!$B$25)-Shop!$B$31)"
    put(w,f'{c}11',f"=Shop!$B$30*(1+{c}5)*(1-Shop!$B$25)-{cost}*(1+{c}7)",'$#,##0.00'); put(w,f'{c}12',f"=Shop!$B$21+{c}8",'$#,##0')
    put(w,f'{c}13',f'=IF(OR({c}11<=0,Shop!$B$24<=0),"Never",ROUNDUP({c}12/{c}11/Shop!$B$24-0.000000001,0))','#,##0',F(bold=True)); put(w,f'{c}14',f"=Shop!$B$26*(1+{c}6)*Shop!$B$24*{c}11-{c}12",'$#,##0;[Red]-$#,##0',F(bold=True)); put(w,f'{c}15',f"={c}14-$B$14",'+$#,##0;[Red]-$#,##0;$0')
for r,n in [(11,'Left from each item'),(12,'Bills per month'),(13,'Items per day to break even'),(14,'Take-home per month'),(15,'Difference from today')]: put(w,f'A{r}',n,font=F(bold=r in(13,14)))
d=wb.create_sheet('Chart'); d.sheet_view.showGridLines=False
for c,x in zip('ABCD',(16,16,16,16)): d.column_dimensions[c].width=x
put(d,'A1','Where the lines cross is break-even',font=F(bold=True,size=16,color=G)); head(d,3,{'A':'Items per day','B':'Left after costs','C':'Bills','D':'Bills + your pay'})
for i in range(21):
    r=4+i; put(d,f'A{r}',f'=ROUND(IF(ISNUMBER(Shop!$B$33),Shop!$B$33,Shop!$B$26)*1.6/20*{i},0)','#,##0'); put(d,f'B{r}',f'=A{r}*Shop!$B$24*Shop!$B$31','$#,##0'); put(d,f'C{r}','=Shop!$B$21','$#,##0'); put(d,f'D{r}','=Shop!$B$21+Shop!$B$27','$#,##0')
ch=LineChart(); ch.add_data(Reference(d,min_col=2,max_col=4,min_row=3,max_row=24),titles_from_data=True); ch.set_categories(Reference(d,min_col=1,min_row=4,max_row=24)); ch.height=11; ch.width=20; ch.x_axis.title='Items per day'; ch.y_axis.title='Dollars per month'; ch.x_axis.delete=False; ch.y_axis.delete=False; ch.y_axis.numFmt='$#,##0'; ch.legend.position='b'; ch.x_axis.tickLblSkip=4
for ser,col in zip(ch.series,('1F5A45','D6452F','D9A441')): ser.graphicalProperties.line.solidFill=col; ser.graphicalProperties.line.width=28000; ser.smooth=False
d.add_chart(ch,'F3')
for ws in wb: ws.page_setup.orientation='landscape'; ws.page_setup.fitToWidth=1; ws.page_setup.fitToHeight=1; ws.sheet_properties.pageSetUpPr.fitToPage=True
out=Path(__file__).parent/'break-even-workbook.xlsx'; wb.save(out); print(out)
