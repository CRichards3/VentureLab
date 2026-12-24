import { compose } from '../compositions';
import type { Design, RouteInput } from '../compositions/design';
import { NeedsData, refId, type DataRef } from '../data/need';
import type { Scene } from '../engine/scene';
import type { Service } from '../build/service';
/** Draws a design, fetching map data as the drawing asks for it. Returns the pieces it used, so they can be kept with the order. */
export async function drawDesign(design: Design, route: RouteInput | null, service: Service): Promise<{ scene: Scene; refs: DataRef[] }> {
  const refs: DataRef[] = []; for (let i = 0; i < 16; i++) { try { return { scene: compose(design, route), refs }; } catch (e) { if (!(e instanceof NeedsData)) throw e; if (refs.some(r => refId(r.kind, r) === refId(e.ref.kind, e.ref))) throw new Error(`Map data for ${refId(e.ref.kind, e.ref)} was fetched but the drawing still cannot use it.`); refs.push(e.ref); await service.load(e.ref); } }
  throw new Error('This drawing asked for too many pieces of map data.');
}
