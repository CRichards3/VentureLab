import font from '@fontsource-variable/overpass/files/overpass-latin-wght-normal.woff2?inline';
import { sampleClean, sampleMessy } from '../src/engine/project';
import { checklist, standalone } from '../src/engine/report';
export const samples = () => ({ 'larkmoor-report': standalone(sampleMessy(), font), 'larkmoor-checklist': checklist(sampleMessy(), font), 'quarry-bend-report': standalone(sampleClean(), font) });
