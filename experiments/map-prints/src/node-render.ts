import { loadFonts } from './fonts/load'; import { compose, COMPS } from './compositions'; import { showDesign } from './compositions/presets'; import { parseGpx } from './engine/gpx'; import { buildTrack } from './engine/track'; import { sampleText } from './data/samples'; import { toPdf } from './engine/pdf'; import { toSvg } from './engine/svg';
import type { CompId, Design } from './compositions/design';
export const ids = COMPS.map(c => c.id);
export function render(id: CompId, over: Partial<Design> = {}) { loadFonts(); const { design, sample } = showDesign(id, over); const scene = compose(design, sample ? { track: buildTrack(parseGpx(sampleText(sample)).points), sample: true } : null); return { scene, design, pdf: () => toPdf(scene, { bleed: 0 }), svg: () => toSvg(scene) }; }
