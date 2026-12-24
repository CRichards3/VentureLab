"""Turns the Markdown documents into plain web pages in preview/docs so they open anywhere.
Needs the 'markdown' package (pip install markdown). Run: python3 shared/build_docs.py"""
from pathlib import Path
import re, html, os, shutil, markdown
R=Path(__file__).resolve().parent.parent; O=R/'preview/docs'; shutil.rmtree(O,ignore_errors=True); O.mkdir(parents=True)
SRC=[R/f for f in ('MORNING_BRIEFING.md','README.md','PROGRESS.md','DECISIONS.md')]+sorted((R/'research').glob('*.md'))+sorted((R/'channels').glob('*.md'))+sorted((R/'reports').glob('*.md'))+sorted((R/'experiments').glob('*/*.md'))+[R/'content-studio/README.md']
SRC=[s for s in SRC if s.exists()]
def out(p): return O/(str(p.relative_to(R).with_suffix('')).replace('/','__').lower()+'.html')
CSS=''':root{--ink:#17201c;--line:#c9d2cd;--bg:#f3f6f4;--link:#0b5d43}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}main{max-width:820px;margin:0 auto;padding:28px 20px 80px;overflow-wrap:anywhere}h1{font-size:clamp(30px,5vw,42px);line-height:1.1;letter-spacing:-.02em}h2{font-size:26px;line-height:1.2;margin:44px 0 10px}h3{font-size:20px;margin:28px 0 6px}a{color:var(--link);text-underline-offset:3px}a:focus-visible{outline:3px solid #e0a100;outline-offset:3px}.t{overflow-x:auto;margin:16px 0}table{border-collapse:collapse;font-size:16px;overflow-wrap:normal}th,td{text-align:left;vertical-align:top;padding:8px 14px 8px 0;border-bottom:1px solid var(--line)}pre{background:#fff;border:1px solid var(--line);padding:12px 14px;overflow-x:auto}code{font:15px/1.5 ui-monospace,Menlo,Consolas,monospace}li{margin:5px 0}nav a{display:inline-block;padding:10px 0}'''
bad=[]
for s in SRC:
    t=s.read_text(); d=out(s)
    t=re.sub(r'(?m)^(?![ \t]*(?:[-*+]|\d+\.)\s|\s*$|\|)(.+)\n(?=[ \t]*(?:[-*+]|\d+\.)\s)',r'\1\n\n',t)  # GitHub style: lists may follow a line directly
    t=re.sub(r'(?m)^(?!\||\s*$)(.+)\n(?=\|)',r'\1\n\n',t)
    t=re.sub(r'(?m)^(\s*[-*] )\[( |x)\] ',lambda m:m[1]+('☑ ' if m[2]=='x' else '☐ '),t)
    h=markdown.markdown(t,extensions=['tables','fenced_code','sane_lists'],tab_length=2)
    h=h.replace('<table>','<div class="t"><table>').replace('</table>','</table></div>')
    def link(m):
        u=html.unescape(m[1])
        if re.match(r'(https?:|mailto:|#)',u): return m[0]
        f,_,a=u.partition('#'); q=(s.parent/f).resolve()
        if not q.exists(): bad.append(f'{s.relative_to(R)} -> {u}')
        if q in SRC: q=out(q)
        return f'href="{html.escape(os.path.relpath(q,O))}{"#"+a if a else ""}"'
    h=re.sub(r'href="([^"]+)"',link,h)
    h=re.sub(r'src="(?!https?:|data:)([^"]+)"',lambda m:f'src="{os.path.relpath((s.parent/m[1]).resolve(),O)}"',h)
    ti=re.search(r'(?m)^# (.+)',s.read_text()); ti=ti[1] if ti else s.stem
    d.write_text(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{html.escape(ti)}</title><style>{CSS}</style></head><body><main><nav><a href="../index.html">Venture Lab home</a></nav>{h}</main></body></html>')
print(len(SRC),'pages;',len(bad),'broken links'); [print(' ',b) for b in bad]
