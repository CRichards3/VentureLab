# Rooms and listing pictures

Everything here is made by our own code. No stock photos, no downloaded models, no AI images.

| File | Does |
|---|---|
| `rooms.py` | Models five rooms and renders each with a blank white print (Blender's Cycles) |
| `place_art.py` | Lays a drawing on the blank print and keeps the light that falls on it |
| `export_rooms.py` | Small blank rooms and frame positions for the practice shop |
| `art.mjs` | Draws all 12 listings in every color, plus close-ups at 300 dots per inch |
| `in_rooms.py` | Two room pictures per listing |
| `slides.cjs` | The other eight pictures per listing |

You only need this to change the pictures. The finished ones are in the Hachure download, in `etsy-images/`.

## Making them again

Blender needs its own Python environment. A room takes about four minutes on four processor cores.

```bash
python3 -m venv blender-env && blender-env/bin/pip install bpy==5.3.1 pillow numpy
mkdir rooms && for r in cabin sofa ledge night desk; do blender-env/bin/python rooms.py rooms $r portrait 1800 40; done   # also: square, landscape
node art.mjs art                                   # build experiments/map-prints first
blender-env/bin/python in_rooms.py rooms art etsy-images
NODE_PATH=$(npm root -g) node slides.cjs art etsy-images   # needs Playwright
```

## Limits

- They are pictures of a room that does not exist. Etsy wants the first photo to be a real one: print a copy and photograph it.
- The size on the wall is close, not exact. Frames are drawn for an 18 × 24 in, 24 × 18 in or 20 × 20 in print.
