import { fromBase64 } from '../core/backup';
import { buildSample } from './build';

const files = import.meta.glob<string>('../../fixtures/photos/*.jpg', { eager: true, query: '?inline', import: 'default' });
export const pictureUrl = (name: string) => files[`../../fixtures/photos/${name}.jpg`];
export const PICTURE_SIZE = { width: 800, height: 600 };
const bytes = (name: string) => { const u = pictureUrl(name); if (!u) throw new Error(`Sample picture ${name} is missing.`); return fromBase64(u.slice(u.indexOf(',') + 1)); };
export const makeSample = () => buildSample(bytes, PICTURE_SIZE);
