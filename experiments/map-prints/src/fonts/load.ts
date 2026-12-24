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
import slab from '@fontsource/alfa-slab-one/files/alfa-slab-one-latin-400-normal.woff?inline';
import slabX from '@fontsource/alfa-slab-one/files/alfa-slab-one-latin-ext-400-normal.woff?inline';
export const FILES: Record<FontKey, string[]> = {
  league: [league, leagueX], barlow: [barlow, barlowX], barlowBold: [barlowB, barlowBX], oldstandard: [os, osX], oldstandardItalic: [osI, osIX], oldstandardBold: [osB, osBX],
  syne: [syne, syneX], martian: [martian, martianX], archivo: [archivo, archivoX], familjen: [familjen, familjenX], familjenBold: [familjenB, familjenBX], slab: [slab, slabX],
};
let done = false;
export function loadFonts() { if (done) return; for (const k of Object.keys(FILES) as FontKey[]) registerFont(k, FILES[k].map(u => fromDataUri(u).buffer as ArrayBuffer)); done = true; }
