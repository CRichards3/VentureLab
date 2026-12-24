import type { RefId } from './types';
/** Everyday objects with published sizes, used for the to-scale scene. Heights and widths in mm. */
export const REFS: Record<RefId, { id: RefId; name: string; h: number; w: number; source: string }> = {
  card: { id: 'card', name: 'Bank card', h: 53.98, w: 85.6, source: 'ISO/IEC 7810 ID-1' },
  a4: { id: 'a4', name: 'A4 sheet', h: 297, w: 210, source: 'ISO 216' },
  can: { id: 'can', name: '330 ml can', h: 115, w: 66, source: 'nominal standard 330 ml can' },
  tennis: { id: 'tennis', name: 'Tennis ball', h: 67, w: 67, source: 'ITF ball size, 65.4–68.6 mm' },
};
