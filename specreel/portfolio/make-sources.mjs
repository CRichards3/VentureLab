// node make-sources.mjs <folder with the original downloads and index.json>
// Keeps a small copy of every ORIGINAL photo each ad was made from (for before-and-after pages) and writes CREDITS.md.
import { execFileSync } from 'node:child_process'; import { mkdirSync, readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
const here = import.meta.dirname, src = process.argv[2], ix = JSON.parse(readFileSync(join(src, 'index.json'))), out = [];
for (const d of readdirSync(here).filter((d) => existsSync(join(here, d, 'project.json')))) { const p = JSON.parse(readFileSync(join(here, d, 'project.json'))), rows = []; mkdirSync(join(here, d, 'source'), { recursive: true });
  for (const x of p.photos) { const m = ix.find((i) => i.name === d && String(i.k) === x.id); if (!m) continue; execFileSync('convert', [join(src, `${d}_${x.id}.jpg`), '-resize', '900x900>', '-strip', '-quality', '82', join(here, d, 'source', x.id + '.jpg')]); rows.push(`| ${p.brief.name} | ${d}/source/${x.id}.jpg | ${m.item} | ${m.image_id} | ${m.w} × ${m.h} |`); } out.push([d, p, rows]); }
const spare = readdirSync(here).filter((d) => existsSync(join(here, d, 'photos'))).flatMap((d) => { const f = join(here, d, 'project.json'), used = existsSync(f) ? JSON.parse(readFileSync(f)).photos.map((x) => x.src.split('/').at(-1)) : []; return readdirSync(join(here, d, 'photos')).filter((x) => !used.includes(x)).sort().map((x) => { const m = ix.find((i) => i.name === d && `${i.k}.webp` === x); if (!m) throw new Error(`No source known for ${d}/photos/${x}`); return `| ${d}/photos/${x} | ${m.item} | ${m.image_id} | ${m.w} × ${m.h} |`; }); });
const own = out.filter((o) => !o[2].length).map((o) => o[1].brief.name);
writeFileSync(join(here, 'CREDITS.md'), `# Where the pictures come from

**Every brand, product name, price, offer and web address in the portfolio is invented.** No real company ordered or approved any of these ads.

## Ordinary product photos (${out.length - own.length} ads)

From **Amazon Berkeley Objects** (c) 2021 Amazon.com, under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Data set: https://amazon-berkeley-objects.s3.amazonaws.com/index.html. Credit for the images: Amazon.com. Credit for building the data set: Matthieu Guillaumin (Amazon.com), Thomas Dideriksen (Amazon.com), Kenan Deng (Amazon.com), Himanshu Arora (Amazon.com), Jasmine Collins (UC Berkeley) and Jitendra Malik (UC Berkeley).

**Changes made:** backgrounds removed, photos resized and cropped, colours lit and animated. A maker's name or mark printed on five products (Dutch oven, suitcase, pen, backpack, shoe) was painted out, in the small copies too, because the brands here are invented (\`remove-marks.py\`). Measurements shown on screen come from the same data set's listing data, except where a brief marks a line as invented.

Amazon does not endorse Specreel. If you publish these ads, keep this credit somewhere people can find it.

| Ad | Small copy of the original | ABO item | ABO image | Original size |
|---|---|---|---|---|
${out.flatMap((o) => o[2]).join('\n')}

### Prepared but not used in any ad

Same data set, licence and changes. A real maker's mark may still show on these.

| File | ABO item | ABO image | Original size |
|---|---|---|---|
${spare.join('\n')}

## Our own 3D renders (${own.length} ads)

${own.join(', ')}: product, label and pictures were modelled and rendered in this repository (\`experiments/product-video/\`). They are **not** photographs, so do not present them as proof that ordinary photos work.

## Everything else

- **Sets, props, light, effects:** drawn in code in \`studio/src/engine\`. No stock.
- **Music and sound:** synthesised in code (\`studio/src/engine/music.ts\`). No samples or recordings.
- **Fonts:** SIL Open Font License 1.1. Listed in \`docs/LICENCES.md\`.
`); console.log(out.map((o) => o[0] + ':' + o[2].length).join(' '));
