/** Display list in millimetres. Origin = top-left of the TRIM box; art may run into negative space (bleed). */
export class Path {
  ops: number[] = []; // 0 move, 1 line, 2 cubic, 3 close
  xy: number[] = [];
  moveTo(x: number, y: number) { this.ops.push(0); this.xy.push(x, y); return this; }
  lineTo(x: number, y: number) { this.ops.push(1); this.xy.push(x, y); return this; }
  curveTo(a: number, b: number, c: number, d: number, x: number, y: number) { this.ops.push(2); this.xy.push(a, b, c, d, x, y); return this; }
  close() { this.ops.push(3); return this; }
  get empty() { return this.ops.length === 0; }
  add(p: Path) { for (const o of p.ops) this.ops.push(o); for (const v of p.xy) this.xy.push(v); return this; }
  /** flat [x,y,x,y…] */
  poly(pts: ArrayLike<number>, closed = true) {
    if (pts.length < 4) return this;
    this.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) this.lineTo(pts[i], pts[i + 1]);
    if (closed) this.close();
    return this;
  }
  rect(x: number, y: number, w: number, h: number) { return this.poly([x, y, x + w, y, x + w, y + h, x, y + h]); }
  ellipse(cx: number, cy: number, rx: number, ry = rx) {
    const k = 0.5522847498;
    return this.moveTo(cx + rx, cy)
      .curveTo(cx + rx, cy + k * ry, cx + k * rx, cy + ry, cx, cy + ry).curveTo(cx - k * rx, cy + ry, cx - rx, cy + k * ry, cx - rx, cy)
      .curveTo(cx - rx, cy - k * ry, cx - k * rx, cy - ry, cx, cy - ry).curveTo(cx + k * rx, cy - ry, cx + rx, cy - k * ry, cx + rx, cy).close();
  }
  /** A dot: near-zero-length line, drawn with a round cap. Far smaller in the file than four béziers. */
  dot(x: number, y: number) { return this.moveTo(x, y).lineTo(x + 0.004, y); }
  map(f: (x: number, y: number) => [number, number]) {
    const p = new Path(); p.ops = this.ops.slice();
    for (let i = 0; i < this.xy.length; i += 2) { const [a, b] = f(this.xy[i], this.xy[i + 1]); p.xy.push(a, b); }
    return p;
  }
  bounds() {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < this.xy.length; i += 2) {
      const x = this.xy[i], y = this.xy[i + 1];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    return { x0, y0, x1, y1 };
  }
}

export interface PathNode {
  k: 'path'; path: Path; fill?: string; evenodd?: boolean;
  stroke?: string; w?: number; cap?: 'butt' | 'round'; dash?: number[];
  /** set for outlined text, so checks and exporters still know what it says */
  text?: string; sizeMm?: number; capMm?: number; role?: 'credit' | 'title' | 'text';
}
export interface GroupNode { k: 'group'; clip?: Path; children: SceneNode[] }
export type SceneNode = PathNode | GroupNode;

export interface Scene {
  w: number; h: number; // trim, mm
  background: string;
  nodes: SceneNode[];
  title: string;
  credits: string[];
  /** metres on the ground per mm of paper, where that means something */
  metresPerMm?: number;
  /** tolerance of the baked source geometry, metres */
  sourceToleranceM?: number;
  notes: string[];
  /** the map view actually used after clamping to the data; px,py = where its centre sits on the sheet, w = the width that `span` covers, mm */
  view?: { cx: number; cy: number; span: number; w: number; px: number; py: number };
  /** where on Earth the view's metres are measured from */
  origin?: { lat: number; lon: number };
}

/** Art is always drawn this far past the trim edge, whatever bleed is exported. */
export const OVERDRAW = 6;

export function* walk(nodes: SceneNode[]): Generator<PathNode> {
  for (const n of nodes) if (n.k === 'group') yield* walk(n.children); else yield n;
}
export const fill = (path: Path, color: string, extra: Partial<PathNode> = {}): PathNode => ({ k: 'path', path, fill: color, ...extra });
export const stroke = (path: Path, color: string, w: number, extra: Partial<PathNode> = {}): PathNode => ({ k: 'path', path, stroke: color, w, cap: 'round', ...extra });
export const group = (children: SceneNode[], clip?: Path): GroupNode => ({ k: 'group', children, clip });
