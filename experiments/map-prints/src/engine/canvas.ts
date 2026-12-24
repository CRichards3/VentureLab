import type { Path, Scene, SceneNode } from './scene';
export interface Ctx2D { setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void; [k: string]: any }
/** Fills and clips close themselves, and Chrome's closePath gets slower with every shape already in the path (25 s for one busy lake), so it is only called for outlines. */
function trace(ctx: Ctx2D, p: Path, close: boolean) {
  ctx.beginPath(); let i = 0; const q = p.xy;
  for (const o of p.ops) {
    if (o === 0) { ctx.moveTo(q[i], q[i + 1]); i += 2; } else if (o === 1) { ctx.lineTo(q[i], q[i + 1]); i += 2; }
    else if (o === 2) { ctx.bezierCurveTo(q[i], q[i + 1], q[i + 2], q[i + 3], q[i + 4], q[i + 5]); i += 6; } else if (close) ctx.closePath();
  }
}
/** Draw the scene with 1 mm = scale px; (ox,oy) px is where the trim corner lands. */
export function drawScene(ctx: Ctx2D, scene: Scene, scale: number, ox: number, oy: number, pxW: number, pxH: number) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = scene.background; ctx.fillRect(0, 0, pxW, pxH);
  ctx.setTransform(scale, 0, 0, scale, ox, oy); ctx.lineJoin = 'round';
  const draw = (nodes: SceneNode[]) => {
    for (const d of nodes) {
      if (d.k === 'group') { ctx.save(); if (d.clip) { trace(ctx, d.clip, false); ctx.clip(); } draw(d.children); ctx.restore(); continue; }
      if (d.path.empty) continue; trace(ctx, d.path, !!d.stroke);
      if (d.fill) { ctx.fillStyle = d.fill; ctx.fill(d.evenodd ? 'evenodd' : 'nonzero'); }
      if (d.stroke) { ctx.strokeStyle = d.stroke; ctx.lineWidth = d.w ?? 0.2; ctx.lineCap = d.cap ?? 'round'; ctx.setLineDash(d.dash ?? []); ctx.stroke(); }
    }
  };
  draw(scene.nodes);
}
