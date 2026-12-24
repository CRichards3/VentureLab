import type { FenceOption, FenceSpec } from './types';
import { uid } from './units';

const base: FenceSpec = {
  systemId: '', kind: 'wood', heightFt: 6, maxSpacingFt: 8, layoutMode: 'even', minBayFt: 2, postWidthIn: 3.5, gatePostWidthIn: 5.5, holeDiaIn: 12, gateHoleDiaIn: 16, gravelIn: 4, bagLb: 60, wastePct: 5, concreteWastePct: 10,
  woodStyle: 'privacy', species: 'pine', picketWidthIn: 5.5, picketGapIn: 0, overlapIn: 1.5, rails: 3, railStockFt: 8, capTrim: false, coating: 'galv', topRailStockFt: 21,
};
/** CLFMI guide spec: 24 in holes, 3 in deeper for each foot over 4 ft. Home kits put 24 in of post in the ground. Kits add no waste to mesh or rail. */
const CHAIN: Partial<FenceSpec> = { wastePct: 0, embed: { baseIn: 24, overFt: 4, perFtIn: 3 }, postInGroundIn: 24, termHoleDiaIn: 10 };
export interface SystemDef { id: string; name: string; short: string; blurb: string; heights: number[]; spec: FenceSpec }
const S = (id: string, name: string, short: string, blurb: string, heights: number[], p: Partial<FenceSpec>): SystemDef => ({ id, name, short, blurb, heights, spec: { ...base, ...p, systemId: id } });
export const SYSTEMS: SystemDef[] = [
  S('wood-pine', 'Treated pine privacy', 'Pine privacy', 'Boards butted side by side on treated 4x4 posts set in concrete.', [4, 6, 8], {}),
  S('wood-cedar', 'Cedar privacy', 'Cedar privacy', 'Cedar boards side by side on treated 4x4 posts set in concrete.', [4, 6, 8], { species: 'cedar' }),
  S('wood-bob', 'Cedar board-on-board', 'Board-on-board', 'Overlapping cedar boards, so no gaps open up as the wood dries.', [4, 6, 8], { species: 'cedar', woodStyle: 'board-on-board', capTrim: true }),
  S('wood-picket', 'Spaced picket', 'Spaced picket', 'Narrow boards with an even gap. You can see through it and it lets the wind past.', [4, 6], { woodStyle: 'spaced', heightFt: 4, rails: 2, picketWidthIn: 3.5, picketGapIn: 2.5 }),
  S('cl-galv', 'Galvanized chain link', 'Chain link', 'Galvanized steel mesh with a top rail and a bottom tension wire.', [4, 5, 6, 8], { kind: 'chainlink', heightFt: 4, maxSpacingFt: 10, postWidthIn: 1.875, gatePostWidthIn: 2.875, holeDiaIn: 8, gateHoleDiaIn: 12, coating: 'galv', ...CHAIN }),
  S('cl-black', 'Black chain link', 'Black chain link', 'Black coated mesh, posts and rail. It disappears against planting.', [4, 5, 6, 8], { kind: 'chainlink', heightFt: 4, maxSpacingFt: 10, postWidthIn: 1.875, gatePostWidthIn: 2.875, holeDiaIn: 8, gateHoleDiaIn: 12, coating: 'black', ...CHAIN }),
  S('vinyl-privacy', 'White vinyl privacy', 'Vinyl privacy', 'Tongue-and-groove vinyl panels between routed 5x5 posts. No painting.', [4, 5, 6, 8], { kind: 'vinyl', postWidthIn: 5, gatePostWidthIn: 5, holeDiaIn: 12, gateHoleDiaIn: 12, layoutMode: 'full', wastePct: 0, embed: { baseIn: 30, overFt: 6, perFtIn: 5 }, concreteTopIn: 3, rackIn: 3 }),
];
/** Sold by supply yards. Kept apart from SYSTEMS so the contractor tool and its saved jobs do not change. */
export const YARD_SYSTEMS: SystemDef[] = [
  ...SYSTEMS.map(s => ({ ...s, spec: { ...s.spec, orderDetail: true } })),
  S('wood-panel', 'Ready-made wood panels', 'Wood panels', 'Pre-assembled 8 ft panels fixed between treated 4x4 posts.', [4, 6], { kind: 'woodpanel', maxSpacingFt: 99.5 / 12, layoutMode: 'full', gravelIn: 4, wastePct: 0, rackIn: 1, orderDetail: true }),
  S('alum-flat', 'Aluminum, flat top', 'Aluminum', 'Powder-coated aluminum panels between punched posts. Rust-free and see-through.', [4, 5, 6], { kind: 'aluminum', heightFt: 4, maxSpacingFt: 72.5 / 12, postWidthIn: 2, gatePostWidthIn: 2, holeDiaIn: 8, gateHoleDiaIn: 10, gravelIn: 0, rackIn: 6, layoutMode: 'full', minBayFt: 1.5, wastePct: 0, orderDetail: true }),
  S('split-rail', 'Split rail', 'Split rail', 'Rough rails slotted into posts. Marks a boundary; it will not hold a small dog without mesh.', [3, 4], { kind: 'splitrail', heightFt: 4, maxSpacingFt: 10, postWidthIn: 5, gatePostWidthIn: 5, holeDiaIn: 10, gateHoleDiaIn: 12, gravelIn: 0, layoutMode: 'full', minBayFt: 2, wastePct: 0, orderDetail: true }),
];
export const systemDef = (id: string) => SYSTEMS.find(s => s.id === id) ?? YARD_SYSTEMS.find(s => s.id === id) ?? SYSTEMS[0]!;
/** Rails by height: 2 up to 4 ft, 3 up to 6 ft, 4 above. */
export const railsFor = (h: number) => (h <= 4 ? 2 : h <= 6 ? 3 : 4);
export const specFor = (id: string, p: Partial<FenceSpec> = {}): FenceSpec => { const s = { ...systemDef(id).spec, ...p }; return { ...s, rails: p.rails ?? (s.kind === 'splitrail' ? (s.heightFt <= 3 ? 2 : 3) : railsFor(s.heightFt)) }; };
export function optionFor(tier: string, systemId: string, p: Partial<FenceSpec> = {}): FenceOption {
  const d = systemDef(systemId), spec = specFor(systemId, p);
  return { id: uid('o'), tier, title: `${spec.heightFt} ft ${lower(d.name)}`, blurb: d.blurb, enabled: true, spec, qtyOverrides: {} };
}
export const lower = (s: string) => s[0]!.toLowerCase() + s.slice(1);
export const defaultOptions = (): FenceOption[] => [optionFor('Good', 'wood-pine'), optionFor('Better', 'wood-cedar'), optionFor('Best', 'wood-bob')];
export const autoTitle = (s: FenceSpec) => `${s.heightFt} ft ${lower(systemDef(s.systemId).name)}`;
/** Swap system or height; the title and blurb follow unless they were rewritten by hand. */
export function respec(o: FenceOption, p: { systemId?: string; heightFt?: number }): FenceOption {
  const sys = systemDef(p.systemId ?? o.spec.systemId), h = p.heightFt ?? o.spec.heightFt, heightFt = sys.heights.includes(h) ? h : sys.spec.heightFt;
  const spec = p.systemId && p.systemId !== o.spec.systemId ? specFor(sys.id, { heightFt }) : { ...o.spec, heightFt, rails: railsFor(heightFt) };
  return { ...o, spec, title: o.title === autoTitle(o.spec) ? autoTitle(spec) : o.title, blurb: o.blurb === systemDef(o.spec.systemId).blurb ? sys.blurb : o.blurb, qtyOverrides: {} };
}
/** Three options that make sense next to the system someone picked. */
export const trioFor = (id: string): FenceOption[] => { const [a, b, c] = id.startsWith('cl-') ? ['cl-galv', 'cl-black', 'vinyl-privacy'] : id.startsWith('vinyl') ? ['wood-pine', 'wood-cedar', 'vinyl-privacy'] : ['wood-pine', 'wood-cedar', 'wood-bob']; return [optionFor('Good', a!), optionFor('Better', b!), optionFor('Best', c!)]; };
