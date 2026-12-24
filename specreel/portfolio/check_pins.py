"""python3 check_pins.py : fails if any pointer in the portfolio lands beside the product instead of on it. Needs pillow."""
import json, pathlib, sys
from PIL import Image
H = pathlib.Path(__file__).parent; bad = n = 0
for f in sorted(H.glob('*/project.json')):
    p = json.loads(f.read_text()); ph = {x['id']: x for x in p['photos']}
    for q in p['brief']['points']:
        if not q.get('pin'): continue
        a = Image.open(f.parent / ph[q['pin']['photoId']]['src']).convert('RGBA').getchannel('A'); n += 1
        if a.getpixel((min(a.width - 1, int(q['pin']['x'] * a.width)), min(a.height - 1, int(q['pin']['y'] * a.height)))) < 200: bad += 1; print('beside the product:', f.parent.name, '-', q['text'])
print(f'{n} pins, {bad} wrong'); sys.exit(bool(bad))
