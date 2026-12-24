import type { Direction } from '../kit';
import { DIRS } from './meta';
import { atelier } from './atelier';
export const bulletin: Direction = { ...atelier, ...DIRS.bulletin };
