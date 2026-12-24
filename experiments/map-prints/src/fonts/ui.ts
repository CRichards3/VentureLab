import { fromDataUri } from '../data/bin';
import { FILES } from './load';
/** the interface uses the same embedded files as the prints, so nothing is bundled twice */
export function loadUiFonts() {
  const add = (fam: string, w: string, files: string[]) => files.forEach((u, i) => { const f = new FontFace(fam, fromDataUri(u).buffer as ArrayBuffer, { weight: w, unicodeRange: i ? 'U+0100-02AF, U+1E00-1EFF' : 'U+0000-00FF, U+2000-206F, U+20AC, U+2122, U+2190-2193, U+2212, U+00D7' }); document.fonts.add(f); void f.load(); });
  add('Studio', '500', FILES.familjen); add('Studio', '700', FILES.familjenBold); add('Gauge', '400', FILES.martian);
}
