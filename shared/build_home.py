"""Builds preview/index.html and its thumbnails. Run from anywhere: python3 shared/build_home.py"""
from pathlib import Path
from PIL import Image
import html, subprocess
R=Path(__file__).resolve().parent.parent; I=R/'preview/img'; I.mkdir(parents=True,exist_ok=True)
P=[ # slug, name, line, verdict, why, screenshot, score
('water-reports','Plainwater','Turns a messy lab file into the yearly water-quality report small systems must send.','Test first','Ranked 1 of 24. The law forces the work, and rules change on 1 January 2027. Free government tools are the threat.','landing-desktop.png',77),
('fence-quotes','Postline','Draw a fence, get materials, price and a customer proposal before leaving the driveway.','Test second','Ranked 4 of 24. Best seed idea, in a crowded field.','landing-desktop-1440.png',69),
('inspection-reports','Asfound','Before-and-after room records with photos, for small landlords.','Park','Ranked 14 of 24. The main rival costs $1 a unit a month.','landing-desktop.png',None),
('map-prints','Hachure','Printable art made from places and routes.','Keep as a side project','Ranked 18 of 24. The best-looking work here, in a crowded market.','landing-desktop.png',None),
('backyard-studio','Backyard Studio','Will it fit, what will it cost, and a packet contractors can bid on.','Park','Ranked 22 of 24. Only worth reviving if contractors would bid from the packet.','landing-desktop.png',None),
('product-video','Specreel','Vertical product adverts from your own photos, with every claim traced to a fact.','Kill as a product','Ranked 23 of 24. Very cheap rivals. The renderer is still useful to you.','landing-desktop.png',None)]
OUT={'water-reports':[('Sample report (PDF)','fixtures/output/larkmoor-report.pdf')],'fence-quotes':[('Sample proposal (PDF)','fixtures/sample-2-l-shape-gate-proposal.pdf')],'inspection-reports':[('Sample comparison (PDF)','fixtures/pdf/sample-comparison.pdf')],'map-prints':[('Sample print (PDF)','samples/prints/curtain-24x36.pdf')],'backyard-studio':[('Sample packet (PDF)','fixtures/sample-owner-packet.pdf')],'product-video':[('Flask video','renders/ostrel-flask.mp4'),('Backpack video','renders/karsk-pack.mp4'),('Lamp video','renders/pellam-lamp.mp4')]}
V=[('scale-theory','How big is a trillion?','Scale Theory','Complete pilot, 62 s',50),('shop-math','How many coffees before the owner gets paid?','Shop Math','Style test, 26 s',20.8),('borderline','Why is everyone in Canada down here?','Borderline','Style test, 18 s',12.5),('marbles','Can 10,000 marbles escape this?','Simulation Lab','Style test, 30 s',20),('inside-toilet','An airplane toilet is a hole with a very good door','Inside Everything','Style test, 20 s',10.5)]
e=html.escape; rows=''
for s,n,l,v,w,shot,_ in P:
    src=R/f'experiments/{s}/screenshots/{shot}'
    if not src.exists(): src=next(iter(sorted((R/f'experiments/{s}/screenshots').glob('*landing*desk*.png'))),None)
    if src: im=Image.open(src).convert('RGB'); im=im.crop((0,0,im.width,min(im.height,int(im.width*.625)))); im.thumbnail((1200,1200)); im.save(I/f'{s}.jpg',quality=84)
    live=(R/f'preview/{s}.html').exists()
    outs=''.join(f'<a href="../experiments/{s}/{u}">{e(t)}</a> ' for t,u in OUT[s] if (R/f'experiments/{s}/{u}').exists())
    rows+=f'''<article><a class="shot" href="{s}.html"><img src="img/{s}.jpg" alt="{e(n)} landing page" width="1200" height="750"></a><div><h3><a href="{s}.html">{e(n)}</a></h3><p>{e(l)}</p><p class="v"><b>{e(v)}.</b> {e(w)}</p><p class="d">{outs}</p><p class="d"><a href="docs/experiments__{s}__business.html">Business case</a> <a href="docs/experiments__{s}__research.html">Research</a> <a href="docs/experiments__{s}__readme.html">Run and test</a></p></div></article>\n'''
vids=''
for f,t,c,k,at in V:
    m=R/f'content-studio/renders/{f}.mp4'
    if m.exists(): subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',str(at),'-i',str(m),'-frames:v','1','-vf','scale=540:-1','-q:v','4',str(I/f'{f}.jpg')],check=True)
    vids+=f'<figure><video controls playsinline preload="none" poster="img/{f}.jpg" src="../content-studio/renders/{f}.mp4" width="1080" height="1920" aria-label="{e(t)}"></video><figcaption><b>{e(t)}</b><br>{e(c)}. {e(k)}, silent.</figcaption></figure>\n'
(R/'preview/index.html').write_text(f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Venture Lab</title><style>
:root{{--ink:#17201c;--mute:#53605a;--line:#c9d2cd;--bg:#f3f6f4;--link:#0b5d43}}*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:var(--ink);font:17px/1.5 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}}main{{max-width:1160px;margin:0 auto;padding:40px 24px 80px}}
h1{{font-size:clamp(34px,6vw,56px);line-height:1.05;letter-spacing:-.025em;margin:0 0 12px}}h2{{font-size:28px;letter-spacing:-.015em;margin:64px 0 8px}}h3{{font-size:25px;letter-spacing:-.01em;margin:0 0 6px}}p{{margin:0 0 12px;max-width:62ch}}a{{color:var(--link);text-underline-offset:3px}}a:focus-visible,video:focus-visible{{outline:3px solid #e0a100;outline-offset:3px}}
article{{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:32px;padding:28px 0;border-top:1px solid var(--line);align-items:start}}.shot img{{width:100%;height:auto;display:block;border:1px solid var(--line)}}.v{{color:var(--mute)}}.v b{{color:var(--ink)}}.d{{margin:0}}.d a{{display:inline-block;margin-right:18px;padding:10px 0;font-size:16px}}
.films{{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:18px;margin-top:20px}}figure{{margin:0}}video{{width:100%;height:auto;display:block;background:#0002}}figcaption{{font-size:15px;line-height:1.4;padding-top:10px;color:var(--mute)}}figcaption b{{color:var(--ink)}}
ul{{padding-left:20px;margin:12px 0}}li{{margin:8px 0}}@media(max-width:820px){{article{{grid-template-columns:1fr;gap:16px}}.films{{grid-template-columns:repeat(2,minmax(0,1fr))}}main{{padding:28px 18px 60px}}}}
</style></head><body><main><h1>Venture Lab</h1><p>Six working prototypes and five films, built on 24 December 2026. Everything opens from this folder with no internet connection. All customer data is invented.</p><p>Start with the <a href="docs/morning_briefing.html">morning briefing</a>.</p>
<h2>Prototypes, in the order I would test them</h2><p>Rankings come mostly from web search results. Nobody has been interviewed yet.</p>
{rows}<h2>Films</h2><p>Original animation, all drawn in code. No sound yet: each file has a timed script beside it for you to read. If one does not play, unzip <code>venture-lab-videos.zip</code> in the top folder. <a href="content-studio.html">Open the frame-by-frame player</a>.</p><div class="films">
{vids}</div><h2>Also here</h2><ul><li><a href="docs/research__idea_scorecard.html">All 24 ideas, scored</a></li><li><a href="docs/channels__channel_ranking.html">Eight channel concepts, ranked</a>, with the <a href="docs/channels__30_day_plan.html">30-day plan</a> and <a href="docs/channels__platform_policies.html">platform rules</a></li><li><a href="../content-studio/break-even-workbook/break-even-workbook.xlsx">Break-even workbook</a>, the first paid-product test for Shop Math</li></ul></main></body></html>''')
print('ok')
