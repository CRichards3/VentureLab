import type { Hud } from './hud.ts';
import type { Stage } from './stage.ts';
/** What a scene file must return. `pose` places everything for time t; `overlay` draws flat graphics. */
export interface Shoot { pose(t: number, v: string): void; overlay(h: Hud, t: number, v: string): void; samples?: number }
export type MakeScene = (stage: Stage) => Promise<Shoot> | Shoot;
