"""Turns raw renders into the sample JPEGs: 960x720, slight colour lift, and a burnt-in "sample render" label.
  python scripts/finish_photos.py RAW_DIR"""
import glob, os, sys
from PIL import Image, ImageDraw, ImageEnhance, ImageFont
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, '..', 'fixtures', 'photos'); os.makedirs(out, exist_ok=True)
font = ImageFont.load_default(17)
for f in sorted(glob.glob(os.path.join(sys.argv[1], '*.png'))):
    im = Image.open(f).convert('RGB').resize((960, 720), Image.LANCZOS)
    im = ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.35)).enhance(1.10)
    d = ImageDraw.Draw(im); t = 'Sample render, not a photo'; w = d.textlength(t, font=font)
    d.rectangle((960 - w - 20, 690, 960, 720), fill=(14, 27, 46)); d.text((960 - w - 10, 695), t, font=font, fill=(255, 255, 255))
    im.save(os.path.join(out, os.path.basename(f)[:-4] + '.jpg'), quality=80, optimize=True, progressive=False)
