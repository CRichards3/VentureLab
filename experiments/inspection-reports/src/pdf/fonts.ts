import r from '@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-400-normal.woff?inline';
import rx from '@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-ext-400-normal.woff?inline';
import b from '@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-700-normal.woff?inline';
import bx from '@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-ext-700-normal.woff?inline';
import m from '@fontsource/atkinson-hyperlegible-mono/files/atkinson-hyperlegible-mono-latin-400-normal.woff?inline';
import type { FontBytes } from './layout';
import { fromBase64 } from '../core/backup';

const bytes = (u: string) => fromBase64(u.slice(u.indexOf(',') + 1));
export const loadFonts = (): FontBytes => ({ regular: [bytes(r), bytes(rx)], bold: [bytes(b), bytes(bx)], mono: [bytes(m)] });
