"""python3 build.py : draws the Specreel logo files. Needs fonttools and brotli. Letters come from Archivo (SIL OFL 1.1), drawn as outlines."""
import pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
H = pathlib.Path(__file__).parent; f = instantiateVariableFont(TTFont(H / '../studio/node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2'), {'wght': 740, 'wdth': 118}); gs, cm, u = f.getGlyphSet(), f.getBestCmap(), f['head'].unitsPerEm
def word(t, x, y, size, track=-.03):
    k, out = size / u, []
    for ch in t: g = cm[ord(ch)]; p = SVGPathPen(gs, ntos=lambda v: f'{v:.2f}'.rstrip('0').rstrip('.')); gs[g].draw(TransformPen(p, (k, 0, 0, -k, x, y))); out.append(p.getCommands()); x += (gs[g].width + track * u) * k
    return ''.join(out), x
d, end = word('Specreel', 51, 30.2, 34); (H / 'wordmark.path').write_text(d); print('width', round(end, 1))
M = lambda box, bars: f'<rect width="40" height="40" rx="4.5" fill="{box}"/><path d="M9.4 7.5h3.75v25H9.4zM15.6 11.6h3.75v16.8h-3.75zM21.9 15.6h3.75v8.8H21.9zM28.1 18.75h3.75v2.5H28.1z" fill="{bars}"/>'; W = round(end + 1)
def save(n, w, h, body, bg=None): (H / n).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w * 4}" height="{h * 4}">' + (f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else '') + body + '</svg>\n')
save('logo.svg', W, 40, M('#FFC91F', '#17181B') + f'<path fill="#17181B" d="{d}"/>'); save('logo-on-dark.svg', W, 40, M('#FFC91F', '#17181B') + f'<path fill="#FFFFFF" d="{d}"/>'); save('logo-one-colour.svg', W, 40, M('#17181B', '#FFFFFF') + f'<path fill="#17181B" d="{d}"/>'); save('mark.svg', 40, 40, M('#FFC91F', '#17181B')); save('avatar.svg', 40, 40, '<path d="M10.4 8h3.5v24h-3.5zM16.3 12h3.5v16h-3.5zM22.2 15.8h3.5v8.4h-3.5zM28.1 18.8h3.5v2.4h-3.5z" fill="#17181B"/>', '#FFC91F')
