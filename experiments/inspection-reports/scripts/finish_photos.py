"""Turns raw renders into the sample JPEGs: 800x600, slight colour lift, and a burnt-in "sample render" label.
  python scripts/finish_photos.py RAW_DIR"""
import glob, os, sys
from PIL import Image, ImageDraw, ImageEnhance, ImageFont
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, '..', 'fixtures', 'photos'); os.makedirs(out, exist_ok=True)
font = ImageFont.load_default(14)
for f in sorted(glob.glob(os.path.join(sys.argv[1], '*.png'))):
    im = Image.open(f).convert('RGB').resize((800, 600), Image.LANCZOS)
    im = ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.35)).enhance(1.10)
    d = ImageDraw.Draw(im); t = 'Sample render, not a photo'; w = d.textlength(t, font=font)
    d.rectangle((800 - w - 16, 574, 800, 600), fill=(14, 27, 46)); d.text((800 - w - 8, 579), t, font=font, fill=(255, 255, 255))
    im.save(os.path.join(out, os.path.basename(f)[:-4] + '.jpg'), quality=80, optimize=True, progressive=False)
