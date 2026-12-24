# Writing a creative direction

One file per direction, exporting a `Direction` (see `../kit.ts`). `atelier.ts` and `kinetic.ts` are the reference pieces.

- `theme(palette, look)` derives every colour from the product (`palette.vivid`, `.neutral`, `.light`, `.dark`, `.swatches`) or from the seller's `look.primary` / `look.accent`. It must work for white, black and vividly coloured products.
- `scene(kit)` returns a `Runner` for each scene type: hero, feature, number, detail, views, lifestyle, offer. `gl(t)` poses the set, `back(ctx, t)` draws type *behind* the product, `ink(ctx, t)` over it. All are pure functions of t (seconds in the scene). No `Math.random`, no clock, no state carried between frames.
- Work in design pixels: short side 1080. Use `split(f, share, aspect, flip)` for words and product areas. All words stay inside `f.safe`. Check all four formats.
- `kit.aim` frames the product; `kit.product` puts a photo in the set; `product.at(pin)` + `kit.px` give the screen position of a seller's pin. Only draw a pointer when `item.pin` exists.
- Anything in `scene.text` or `scene.items` may be missing, long (60+ characters) or short. Never invent words: the only text on screen is from the scene.
- Never tint, stretch or redraw the product. Shadows, glints, reflections and light on the set are fine.
- Beat length is `kit.beat`; scene length `kit.d`.
