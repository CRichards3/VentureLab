import { fromDataUri } from '../data/bin';
import { registerFont, type FontKey } from '../engine/text';
import league from '@fontsource/league-gothic/files/league-gothic-latin-400-normal.woff?inline';
import leagueX from '@fontsource/league-gothic/files/league-gothic-latin-ext-400-normal.woff?inline';
import barlow from '@fontsource/barlow-condensed/files/barlow-condensed-latin-500-normal.woff?inline';
import barlowX from '@fontsource/barlow-condensed/files/barlow-condensed-latin-ext-500-normal.woff?inline';
import barlowB from '@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff?inline';
import barlowBX from '@fontsource/barlow-condensed/files/barlow-condensed-latin-ext-700-normal.woff?inline';
import os from '@fontsource/old-standard-tt/files/old-standard-tt-latin-400-normal.woff?inline';
import osX from '@fontsource/old-standard-tt/files/old-standard-tt-latin-ext-400-normal.woff?inline';
import osI from '@fontsource/old-standard-tt/files/old-standard-tt-latin-400-italic.woff?inline';
import osIX from '@fontsource/old-standard-tt/files/old-standard-tt-latin-ext-400-italic.woff?inline';
import osB from '@fontsource/old-standard-tt/files/old-standard-tt-latin-700-normal.woff?inline';
import osBX from '@fontsource/old-standard-tt/files/old-standard-tt-latin-ext-700-normal.woff?inline';
import syne from '@fontsource/syne/files/syne-latin-800-normal.woff?inline';
import syneX from '@fontsource/syne/files/syne-latin-ext-800-normal.woff?inline';
import martian from '@fontsource/martian-mono/files/martian-mono-latin-400-normal.woff?inline';
import martianX from '@fontsource/martian-mono/files/martian-mono-latin-ext-400-normal.woff?inline';
import archivo from '@fontsource/archivo-black/files/archivo-black-latin-400-normal.woff?inline';
import archivoX from '@fontsource/archivo-black/files/archivo-black-latin-ext-400-normal.woff?inline';
import familjen from '@fontsource/familjen-grotesk/files/familjen-grotesk-latin-500-normal.woff?inline';
import familjenX from '@fontsource/familjen-grotesk/files/familjen-grotesk-latin-ext-500-normal.woff?inline';
import familjenB from '@fontsource/familjen-grotesk/files/familjen-grotesk-latin-700-normal.woff?inline';
import familjenBX from '@fontsource/familjen-grotesk/files/familjen-grotesk-latin-ext-700-normal.woff?inline';
import slab from '@fontsource/bevan/files/bevan-latin-400-normal.woff?inline';
import slabX from '@fontsource/bevan/files/bevan-latin-ext-400-normal.woff?inline';
import jostLight from '@fontsource/jost/files/jost-latin-300-normal.woff?inline';
import jostLightX from '@fontsource/jost/files/jost-latin-ext-300-normal.woff?inline';
import jost from '@fontsource/jost/files/jost-latin-400-normal.woff?inline';
import jostX from '@fontsource/jost/files/jost-latin-ext-400-normal.woff?inline';
import jostBold from '@fontsource/jost/files/jost-latin-600-normal.woff?inline';
import jostBoldX from '@fontsource/jost/files/jost-latin-ext-600-normal.woff?inline';
import cormorant from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff?inline';
import cormorantX from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-ext-500-normal.woff?inline';
import cormorantItalic from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-italic.woff?inline';
import cormorantItalicX from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-ext-500-italic.woff?inline';
import cormorantBold from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-700-normal.woff?inline';
import cormorantBoldX from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-ext-700-normal.woff?inline';
import pinyon from '@fontsource/pinyon-script/files/pinyon-script-latin-400-normal.woff?inline';
import pinyonX from '@fontsource/pinyon-script/files/pinyon-script-latin-ext-400-normal.woff?inline';
import bodoni from '@fontsource/bodoni-moda/files/bodoni-moda-latin-500-normal.woff?inline';
import bodoniX from '@fontsource/bodoni-moda/files/bodoni-moda-latin-ext-500-normal.woff?inline';
import bodoniItalic from '@fontsource/bodoni-moda/files/bodoni-moda-latin-500-italic.woff?inline';
import bodoniItalicX from '@fontsource/bodoni-moda/files/bodoni-moda-latin-ext-500-italic.woff?inline';
import instrument from '@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff?inline';
import instrumentX from '@fontsource/instrument-serif/files/instrument-serif-latin-ext-400-normal.woff?inline';
import instrumentItalic from '@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff?inline';
import instrumentItalicX from '@fontsource/instrument-serif/files/instrument-serif-latin-ext-400-italic.woff?inline';
import instrumentSans from '@fontsource/instrument-sans/files/instrument-sans-latin-500-normal.woff?inline';
import instrumentSansX from '@fontsource/instrument-sans/files/instrument-sans-latin-ext-500-normal.woff?inline';
import instrumentSansBold from '@fontsource/instrument-sans/files/instrument-sans-latin-700-normal.woff?inline';
import instrumentSansBoldX from '@fontsource/instrument-sans/files/instrument-sans-latin-ext-700-normal.woff?inline';
import shoulders from '@fontsource/big-shoulders-display/files/big-shoulders-display-latin-800-normal.woff?inline';
import shouldersX from '@fontsource/big-shoulders-display/files/big-shoulders-display-latin-ext-800-normal.woff?inline';
import fell from '@fontsource/im-fell-english/files/im-fell-english-latin-400-normal.woff?inline';
import fellItalic from '@fontsource/im-fell-english/files/im-fell-english-latin-400-italic.woff?inline';
import fellSC from '@fontsource/im-fell-english-sc/files/im-fell-english-sc-latin-400-normal.woff?inline';
/** Latin first, then extended Latin. IM Fell has no extended set, so Old Standard lends those letters. */
export const FILES: Record<FontKey, string[]> = {
  league: [league, leagueX], barlow: [barlow, barlowX], barlowBold: [barlowB, barlowBX], oldstandard: [os, osX], oldstandardItalic: [osI, osIX], oldstandardBold: [osB, osBX],
  syne: [syne, syneX], martian: [martian, martianX], archivo: [archivo, archivoX], familjen: [familjen, familjenX], familjenBold: [familjenB, familjenBX], slab: [slab, slabX],
  jostLight: [jostLight, jostLightX], jost: [jost, jostX], jostBold: [jostBold, jostBoldX], cormorant: [cormorant, cormorantX], cormorantItalic: [cormorantItalic, cormorantItalicX], cormorantBold: [cormorantBold, cormorantBoldX], pinyon: [pinyon, pinyonX], bodoni: [bodoni, bodoniX], bodoniItalic: [bodoniItalic, bodoniItalicX], instrument: [instrument, instrumentX], instrumentItalic: [instrumentItalic, instrumentItalicX], instrumentSans: [instrumentSans, instrumentSansX], instrumentSansBold: [instrumentSansBold, instrumentSansBoldX], shoulders: [shoulders, shouldersX], fell: [fell, osX], fellItalic: [fellItalic, osIX], fellSC: [fellSC, osX],
};
let done = false;
export function loadFonts() { if (done) return; for (const k of Object.keys(FILES) as FontKey[]) registerFont(k, FILES[k].map(u => fromDataUri(u).buffer as ArrayBuffer)); done = true; }
