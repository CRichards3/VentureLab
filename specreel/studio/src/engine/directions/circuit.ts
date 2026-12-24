import type { Direction } from '../kit';
import { DIRS } from './meta';
import { atelier } from './atelier';
export const circuit: Direction = { ...atelier, ...DIRS.circuit };
