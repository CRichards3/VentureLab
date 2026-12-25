import type { FenceOption, Issue, Job, PriceBook, Site, TearOut } from './types';
import { CORNER_DEG, layoutSite, stepGap, type Layout, type Post } from './layout';
import { segEnds, segLength, turnAt } from './geometry';
import { ceilE, fmtFt, num, plural, round } from './units';

export type LineGroup = 'Posts and concrete' | 'Fence' | 'Gates' | 'Tear-out and haul' | 'Labor';
export interface Line { id: string; group: LineGroup; itemId: string; label: string; unit: string; /** quantity charged */ qty: number; /** what the maths produced, before any override */ calcQty: number; overridden: boolean; unitCents: number; cents: number; /** plain-language working, one step per entry */ why: string[]; isMaterial: boolean }
export interface PostSpec { post: Post; stockFt: number; needFt: number; itemId: string }
export interface Takeoff { layout: Layout; lines: Line[]; posts: PostSpec[]; embedIn: number; holeDepthIn: number; laborHours: number; crewDays: number; issues: Issue[]; tearFt: number }

export const BAG_YIELD_CUFT: Record<50 | 60 | 80, number> = { 50: 0.375, 60: 0.45, 80: 0.6 };
const STOCK: Record<string, number[]> = { 'post-4x4': [8, 10, 12, 16], 'post-6x6': [8, 10, 12, 16], 'cl-line': [6, 8, 10, 12], 'cl-term': [6, 8, 10, 12], 'cl-gate': [6, 8, 10, 12], 'vy-post': [8, 9, 10, 12] };
for (const t of ['line', 'end', 'corner', 'blank']) STOCK[`vy-${t}`] = [6, 7, 8, 9, 10, 12];
for (const t of ['line', 'end', 'corner', 'gate']) STOCK[`al-${t}`] = [6, 7, 8, 9, 10];
/** Gate leaves are stocked in whole feet of opening. */
export const LEAF_WIDTHS = [3, 4, 5, 6];
/** A vinyl gate kit can be cut narrower on site but never widened, so it gets no tolerance. */
export const leafSize = (openingFt: number, kind = '') => LEAF_WIDTHS.find(w => w >= openingFt - (kind === 'vinyl' ? 0.02 : 0.26));
const CHAIN_ORDER = [6, 7, 8, 9, 10, 12];
const GATE_FAMILY: Record<string, string> = { vinyl: 'vy', aluminum: 'al', woodpanel: 'wp', splitrail: 'sr', chainlink: 'cl' };

/** The general rule: a third of the height above ground, at least 24 in. */
export const THIRD = { baseIn: 24, overFt: 6, perFtIn: 4 };
/** Hole depth for a height and a maker's rule, and never above the frost line. */
export const embedInches = (heightFt: number, frostIn: number, r = THIRD) => Math.max(Math.ceil(r.baseIn + r.perFtIn * Math.max(0, heightFt - r.overFt) - 1e-9), frostIn);
/** Concrete for one hole: hole cylinder less the post, over the embedded depth. */
export const holeConcrete = (diaIn: number, embedIn: number, postIn: number, square: boolean) => {
  const hole = Math.PI * (diaIn / 24) ** 2, post = square ? (postIn / 12) ** 2 : Math.PI * (postIn / 24) ** 2;
  return Math.max(0, hole - post) * (embedIn / 12);
};
/** Pickets to cover a width: n boards and n-1 gaps. A negative gap is an overlap. */
export const picketsFor = (widthFt: number, picketIn: number, gapIn: number) => (widthFt <= 0 ? 0 : Math.max(1, ceilE((widthFt * 12 + gapIn) / (picketIn + gapIn))));

/** First-fit-decreasing cut plan: sticks of `stock` needed to cut every piece. Pieces longer than stock use several sticks. */
export function sticksFor(pieces: number[], stock: number): number {
  let n = 0; const left: number[] = [];
  for (let p of [...pieces].sort((a, b) => b - a)) {
    while (p > stock + 1e-6) { n++; p -= stock; }
    if (p <= 1e-6) continue;
    const k = left.findIndex(r => r >= p - 1e-6);
    if (k >= 0) left[k]! -= p; else { n++; left.push(stock - p); }
  }
  return n;
}
const withWaste = (n: number, pct: number) => (n <= 0 ? 0 : ceilE(n * (1 + pct / 100)));
const groupBays = (bs: number[]) => { const m = new Map<string, number>(); bs.forEach(b => { const k = fmtFt(b); m.set(k, (m.get(k) ?? 0) + 1); }); return [...m].map(([k, n]) => `${n} at ${k}`).join(', '); };

export function takeoff(site: Site, option: FenceOption, book: PriceBook, rates: Job['rates']): Takeoff {
  const sp = option.spec, layout = layoutSite(site, sp), issues: Issue[] = [...layout.issues];
  const lines: Line[] = [];
  const push = (group: LineGroup, itemId: string, qty: number, why: string[], opt: { id?: string; label?: string; unit?: string; cents?: number; material?: boolean } = {}) => {
    if (!(qty > 0)) return;
    const item = book[itemId], id = opt.id ?? itemId, o = option.qtyOverrides[id];
    const overridden = o !== undefined && Number.isFinite(o) && o >= 0, q = overridden ? o : qty;
    const unitCents = opt.cents ?? item?.cents ?? 0;
    if (opt.cents === undefined && !item) issues.push({ level: 'error', code: 'no-price', message: `"${itemId}" is not in the price book, so it has no price.` });
    else if (unitCents === 0) issues.push({ level: 'warn', code: 'zero-price', message: `${item?.label ?? opt.label} is priced at $0.` });
    lines.push({ id, group, itemId, label: opt.label ?? item?.label ?? itemId, unit: opt.unit ?? item?.unit ?? 'each', qty: q, calcQty: qty, overridden, unitCents, cents: Math.round(q * unitCents), why: overridden ? [...why, `You changed this from ${num(qty)} to ${num(q)}.`] : why, isMaterial: opt.material ?? true });
  };

  // ---------- posts, holes, concrete ----------
  const rule = sp.embed ?? THIRD, plain = embedInches(sp.heightFt, 0, rule), embed = embedInches(sp.heightFt, site.frostDepthIn, rule), holeDepth = embed + sp.gravelIn;
  const setIn = embed > plain ? embed : Math.min(embed, sp.postInGroundIn ?? embed);
  const embedWhy = embed > plain ? `${embed} in below ground, to reach the frost depth you set` : setIn < embed ? `${setIn} in below ground (the hole itself goes to ${embed} in)` : !sp.embed && sp.heightFt >= 6 ? `${embed} in below ground (a third of the ${sp.heightFt} ft height, never less than 24 in)` : `${embed} in below ground (the ${sp.embed ? 'minimum set for this fence' : '24 in minimum'})`;
  // How many stretches of fence meet each post, and whether they meet in a straight line. This decides how a routed post is cut.
  const meets = new Map<number, number>();
  layout.stretches.forEach(x => [x.startPost, x.endPost].forEach(i => meets.set(i, (meets.get(i) ?? 0) + 1)));
  const inner = (p: Post) => !layout.stretches.some(x => layout.posts[x.startPost] === p || layout.posts[x.endPost] === p) && p.type === 'line';
  const routed = (p: Post): 'line' | 'end' | 'corner' | 'blank' => { if (inner(p)) return 'line'; const n = meets.get(layout.posts.indexOf(p)) ?? 0; return n >= 2 ? (p.atCorner ? 'corner' : 'line') : n === 1 ? 'end' : 'blank'; };
  const classOf = (p: Post) => sp.kind === 'woodpanel' ? (p.type === 'gate' ? 'post-6x6' : 'post-4x4') : sp.kind === 'aluminum' ? (p.type === 'gate' ? 'al-gate' : `al-${p.type}`) : sp.kind === 'splitrail' ? `sr-${routed(p) === 'blank' ? 'end' : routed(p)}` : sp.kind === 'vinyl' && sp.orderDetail ? `vy-${routed(p)}` : sp.kind === 'wood' ? (p.type === 'gate' ? 'post-6x6' : 'post-4x4') : sp.kind === 'vinyl' ? 'vy-post' : p.type === 'gate' ? 'cl-gate' : p.type === 'line' ? 'cl-line' : 'cl-term';
  const posts: PostSpec[] = layout.posts.map(post => {
    const cls = classOf(post);
    if (sp.kind === 'splitrail') return { post, stockFt: sp.heightFt <= 3 ? 5.5 : 6.5, needFt: sp.heightFt + 2, itemId: `${cls}-${sp.rails}` };
    const need = sp.heightFt + setIn / 12 + post.stepUp, stocks = sp.orderDetail && cls.startsWith('cl-') ? CHAIN_ORDER : STOCK[cls]!;
    const stock = stocks.find(s => s >= need - 1e-6) ?? stocks[stocks.length - 1]!;
    if (stock < need - 1e-6 && !issues.some(i => i.code === 'post-too-long')) issues.push({ level: 'error', code: 'post-too-long', message: `Some posts need ${fmtFt(need)} and the longest stock is ${stock} ft. Lower the fence, the frost depth or the step.` });
    return { post, stockFt: stock, needFt: need, itemId: `${cls}-${stock}` };
  });
  const names = { end: 'end', corner: 'corner', line: 'line', gate: 'gate' } as const;
  for (const itemId of [...new Set(posts.map(p => p.itemId))].sort()) {
    const g = posts.filter(p => p.itemId === itemId), stepped = g.some(p => p.post.stepUp > 0.01);
    const mix = (['end', 'corner', 'gate', 'line'] as const).map(t => [t, g.filter(p => p.post.type === t).length] as const).filter(([, n]) => n).map(([t, n]) => `${n} ${names[t]}`).join(', ');
    const maxNeed = Math.max(...g.map(p => p.needFt));
    push('Posts and concrete', itemId, g.length, sp.kind === 'splitrail' ? [`Counted off the drawing: ${mix}.`, 'Posts are slotted for the rails, so ends, corners and line posts are different pieces.'] : [
      `Counted off the drawing: ${mix}.`,
      `Each needs ${sp.heightFt} ft above ground + ${embedWhy}${stepped ? ' + the drop on stepped sides' : ''} = up to ${fmtFt(maxNeed)}.`,
      `Next stock length up is ${g[0]!.stockFt} ft.`,
    ]);
  }
  const nGate = posts.filter(p => p.post.type === 'gate').length, nOther = posts.length - nGate, square = sp.kind !== 'chainlink';
  const pour = embed - (sp.concreteTopIn ?? 0), topWhy = sp.concreteTopIn ? `, stopping ${sp.concreteTopIn} in below the surface` : '';
  const vOther = holeConcrete(sp.holeDiaIn, pour, sp.postWidthIn, square), vGate = holeConcrete(sp.gateHoleDiaIn, pour, sp.gatePostWidthIn, square);
  const nTerm = sp.kind === 'chainlink' && sp.termHoleDiaIn ? posts.filter(p => p.post.type === 'end' || p.post.type === 'corner').length : 0, vTerm = nTerm ? holeConcrete(sp.termHoleDiaIn!, pour, 2.375, false) : 0;
  const tamped = sp.kind === 'splitrail', nSet = tamped ? 0 : nOther, vol = vOther * (nSet - nTerm) + vTerm * nTerm + vGate * nGate;
  push('Posts and concrete', `conc-${sp.bagLb}`, withWaste(vol / BAG_YIELD_CUFT[sp.bagLb], sp.concreteWastePct), [
    tamped ? 'Split rail posts are set in tamped soil or gravel. Only gate posts get concrete.' : `${plural(nOther - nTerm, 'hole')} at ${sp.holeDiaIn} in wide × ${pour} in of concrete${topWhy}, less the post = ${num(vOther)} cu ft each.`,
    ...(nTerm ? [`${plural(nTerm, 'end or corner hole')} at ${sp.termHoleDiaIn} in wide = ${num(vTerm)} cu ft each.`] : []),
    ...(nGate ? [`${plural(nGate, 'gate post hole')} at ${sp.gateHoleDiaIn} in wide = ${num(vGate)} cu ft each.`] : []),
    `${num(vol, 1)} cu ft in total. A ${sp.bagLb} lb bag makes ${BAG_YIELD_CUFT[sp.bagLb]} cu ft.`,
    `Add ${sp.concreteWastePct}% for uneven holes and round up to whole bags.`,
  ]);
  if (sp.gravelIn > 0) {
    const gv = (Math.PI * (sp.holeDiaIn / 24) ** 2 * nOther + Math.PI * (sp.gateHoleDiaIn / 24) ** 2 * nGate) * (sp.gravelIn / 12);
    push('Posts and concrete', 'gravel', ceilE(gv / 0.5), [`${sp.gravelIn} in of gravel under ${plural(posts.length, 'post')} = ${num(gv, 1)} cu ft.`, 'Half a cubic foot per bag, rounded up.']);
  }

  const allBays = layout.stretches.flatMap(s => s.bays);
  const bayWhy = `${plural(layout.stretches.length, 'stretch', 'stretches')} between fixed posts, split into ${plural(allBays.length, 'bay')}: ${groupBays(allBays)}. None is over your ${fmtFt(sp.maxSpacingFt)} limit.`;
  const leaves = layout.gates.flatMap(g => Array.from({ length: g.leaves }, () => g.leafWidth));
  const doubles = layout.gates.filter(g => g.leaves === 2).length;

  // Whole leaves, in the sizes a yard stocks.
  const gateLeaves = () => {
    const fam = GATE_FAMILY[sp.kind]!, by = new Map<number, number>();
    layout.gates.forEach(g => { const z = leafSize(g.leafWidth, sp.kind); if (!z) { issues.push({ level: 'warn', code: 'gate-custom', gateId: g.gate.id, message: `A ${fmtFt(g.leafWidth)} gate leaf is wider than the ${LEAF_WIDTHS.at(-1)} ft stock size, so it needs a custom gate. It is not in the total.` }); return; } by.set(z, (by.get(z) ?? 0) + g.leaves); });
    [...by].sort((a, b) => a[0] - b[0]).forEach(([z, n]) => push('Gates', `gl-${fam}-${sp.heightFt}-${z}`, n, [`${plural(n, 'gate leaf', 'gate leaves')} for a ${z} ft opening. A double gate uses two.`]));
  };
  const oddCorners = (lead: string) => { for (const run of site.runs) run.points.forEach((_, i) => { const t = turnAt(run, i); if (t !== null && Math.abs(t) >= CORNER_DEG && Math.abs(Math.abs(t) - 90) > 8 && !issues.some(x => x.code === 'odd-corner')) issues.push({ level: 'warn', code: 'odd-corner', message: `${lead} This plan has a corner that is not square, so ask the yard which post or bracket to use.` }); }); };

  if (sp.kind === 'aluminum' || sp.kind === 'woodpanel' || sp.kind === 'splitrail') {
    const n = allBays.length;
    if (sp.kind === 'aluminum') {
      push('Fence', `al-panel-${sp.heightFt}`, withWaste(n, sp.wastePct), [bayWhy, 'One panel per bay. A short bay uses a full panel cut down, and the offcut is not reused.']);
      push('Fence', 'al-cap', posts.length, ['One cap per post.']);
      push('Fence', 'al-screws', ceilE(n * 2 * (sp.heightFt >= 5 ? 4 : 3) / 50), [`${plural(n, 'panel')} × ${sp.heightFt >= 5 ? 4 : 3} rails × 2 ends, one screw each.`, 'Bags of 50, rounded up.']);
      oddCorners('Aluminum corner posts are punched for square corners.');
      const big = layout.gates.find(g => g.leafWidth * sp.heightFt > 24.5);
      if (big) issues.push({ level: 'warn', code: 'gate-post-size', gateId: big.gate.id, message: 'This gate leaf is over 24 square feet. Many makers want a 4 in gate post at that size, not the 2 in post on this list. Ask the yard.' });
    } else if (sp.kind === 'woodpanel') {
      push('Fence', `wp-panel-${sp.heightFt}`, withWaste(n, sp.wastePct), [bayWhy, 'One ready-made panel per bay. A short bay uses a full panel cut down, and the offcut is not reused.']);
      push('Fence', 'wp-bracket', n * sp.rails * 2, [`${plural(n, 'panel')} × ${sp.rails} rails × 2 ends, one bracket each.`]);
      push('Fence', 'wp-cap', posts.filter(p => p.itemId.startsWith('post-4x4')).length, ['One cap per 4x4 post.']);
    } else {
      push('Fence', 'sr-rail', withWaste(n * sp.rails, sp.wastePct), [bayWhy, `${plural(n, 'section')} × ${sp.rails} rails. A short section uses full rails cut down.`]);
    }
    gateLeaves();
  } else if (sp.kind === 'wood') {
    const gap = sp.woodStyle === 'privacy' ? 0 : sp.woodStyle === 'spaced' ? sp.picketGapIn : -Math.min(sp.overlapIn, sp.picketWidthIn - 0.5);
    const pieces = layout.stretches.flatMap(s => s.bays.flatMap(b => Array.from({ length: sp.rails }, () => b)));
    const sticks = sticksFor(pieces, sp.railStockFt);
    push('Fence', `rail-${sp.railStockFt}`, withWaste(sticks, sp.wastePct), [bayWhy, `${allBays.length} bays × ${sp.rails} rails = ${pieces.length} rail pieces, each cut to run post center to post center.`, `Cut from ${sp.railStockFt} ft lengths, using offcuts where they fit: ${sticks} lengths.`, `Add ${sp.wastePct}% waste and round up.`]);
    const per = layout.stretches.map(s => picketsFor(s.level + sp.postWidthIn / 12, sp.picketWidthIn, gap));
    const gatePk = leaves.map(w => picketsFor(w, sp.picketWidthIn, gap));
    const base = per.reduce((a, b) => a + b, 0), gBase = gatePk.reduce((a, b) => a + b, 0);
    const wNom = sp.picketWidthIn > 4 ? 6 : 4, hStock = [4, 6, 8].find(h => h >= sp.heightFt) ?? 8;
    push('Fence', `picket-${sp.species}-${wNom}-${hStock}`, withWaste(base + gBase, sp.wastePct), [
      gap === 0 ? `Boards are ${sp.picketWidthIn} in wide with no gap.` : gap > 0 ? `Boards are ${sp.picketWidthIn} in wide with a ${gap} in gap, so one every ${sp.picketWidthIn + gap} in.` : `Boards are ${sp.picketWidthIn} in wide and overlap ${-gap} in, so one every ${round(sp.picketWidthIn + gap, 2)} in.`,
      `Each stretch is covered to the outside of its posts and rounded up on its own: ${per.length > 8 ? num(base) : per.join(' + ')}${per.length > 1 ? ` = ${num(base)}` : ''} boards.`,
      ...(layout.stretches.some(s => s.slope > 0) ? ['On slopes boards stand plumb, so they are counted on the level distance, not the ground distance.'] : []),
      ...(gBase ? [`Gate leaves need ${gBase} more.`] : []),
      `Add ${sp.wastePct}% waste and round up.${hStock !== sp.heightFt ? ` Cut down from ${hStock} ft boards.` : ''}`,
    ]);
    if (sp.capTrim) {
      const capPieces = layout.stretches.flatMap(s => s.bays), cs = sticksFor(capPieces, 8);
      push('Fence', 'cap-8', withWaste(cs, sp.wastePct), [`One cap board over each of ${allBays.length} bays, cut from 8 ft boards: ${cs}.`, `Add ${sp.wastePct}% waste and round up.`]);
      push('Fence', 'trim-8', withWaste(cs, sp.wastePct), [`One trim board under the cap on each bay: ${cs}.`, `Add ${sp.wastePct}% waste and round up.`]);
    }
    const nails = (base + gBase) * sp.rails * 2, screws = pieces.length * 4 + leaves.length * 16;
    push('Fence', 'nails', ceilE(nails / 1000), [`${num(base + gBase)} boards × ${sp.rails} rails × 2 nails = ${num(nails)} nails.`, 'Boxes of 1,000, rounded up.']);
    push('Fence', 'screws', ceilE(screws / 250), [`${pieces.length} rail pieces × 4 screws${leaves.length ? ` + 16 for each of ${plural(leaves.length, 'gate leaf', 'gate leaves')}` : ''} = ${num(screws)} screws.`, 'Boxes of 250, rounded up.']);
    const walk = leaves.filter(w => w <= 5).length, wide = leaves.length - walk;
    push('Gates', 'gate-frame-walk', walk, [`${plural(walk, 'leaf', 'leaves')} up to 5 ft wide.`]);
    push('Gates', 'gate-frame-wide', wide, [`${plural(wide, 'leaf', 'leaves')} over 5 ft wide.`]);
  } else if (sp.kind === 'vinyl') {
    push('Fence', `vy-panel-${sp.heightFt}`, withWaste(allBays.length, sp.wastePct), [bayWhy, 'One panel kit per bay. Short bays use a full panel cut down; the offcut is not reused.', ...(sp.wastePct ? [`Add ${sp.wastePct}% waste and round up.`] : [])]);
    push('Fence', 'vy-cap', posts.length, ['One cap per post.']);
    const tall = sp.heightFt >= 7;
    push('Gates', 'vy-insert', tall ? posts.length : nGate, [tall ? 'One stiffener inside every post. Makers ask for this on fences over 6 ft.' : 'One stiffener inside each gate post, so the post does not bow under the gate.']);
    const w = round(leaves.reduce((a, b) => a + b, 0), 2);
    if (sp.orderDetail) { gateLeaves(); oddCorners('Vinyl corner posts are routed for square corners.'); }
    else push('Gates', 'vy-gate', w, [`${plural(leaves.length, 'gate leaf', 'gate leaves')}, ${num(w)} ft of width in total.`]);
    if (sp.rackIn === undefined) layout.stretches.filter(s => s.grade === 'rack' && s.slope > 0.15).slice(0, 1).forEach(s => issues.push({ level: 'warn', code: 'vinyl-rack', segmentId: s.segmentId, message: `Vinyl panels only rack so far. One side is over 15% slope: check the maker's limit or switch that side to stepped.` }));
  } else {
    const g = layout.fenceFt, terms = posts.filter(p => p.post.type !== 'line').length, lineP = posts.length - terms;
    push('Fence', `cl-fabric-${sp.coating}-${sp.heightFt}`, ceilE(g * (1 + sp.wastePct / 100) / 50), [`${num(g, 1)} ft of fence along the ground, gates left out.`, `${sp.wastePct ? `Add ${sp.wastePct}% and round` : 'Round'} up to whole 50 ft rolls.`]);
    const lay = sp.topRailStockFt - 0.5;
    push('Fence', 'cl-rail', ceilE(g * (1 + sp.wastePct / 100) / lay), [`Top rail runs the full ${num(g, 1)} ft.`, `${sp.topRailStockFt} ft lengths lose 6 in where they sleeve together, so each covers ${lay} ft.`, `${sp.wastePct ? `Add ${sp.wastePct}% and round` : 'Round'} up to whole lengths.`]);
    const ties = lineP * sp.heightFt + ceilE(g / 1.5);
    push('Fence', 'cl-ties', ceilE(ties / 100), [`${lineP} line posts × ${sp.heightFt} ties (one per foot of height) + one every 18 in of top rail = ${num(ties)} ties.`, 'Bags of 100, rounded up.']);
    const ends = layout.pulls * 2, bandsPer = Math.max(3, sp.heightFt - 1);
    push('Fence', 'cl-bar', ends, [`${plural(layout.pulls, 'pull')} of mesh between terminal posts, one bar at each end. A corner post takes two.`]);
    push('Fence', 'cl-tband', ends * bandsPer, [`${ends} tension bars × ${bandsPer} bands (one per foot of height, less one).`]);
    push('Fence', 'cl-bband', ends * 2, [`One at each end of the top rail and one at each end of the bottom wire: ${layout.pulls} pulls × 4.`]);
    push('Fence', 'cl-railend', ends, [`One cup at each end of the top rail: ${layout.pulls} pulls × 2.`]);
    push('Fence', 'cl-loop', lineP, ['One loop cap per line post, to carry the top rail.']);
    push('Fence', 'cl-dome', terms, ['One cap per end, corner and gate post.']);
    push('Fence', 'cl-twire', ceilE(g + ends), [`${num(g, 1)} ft along the bottom, plus 1 ft at each end to tie off.`]);
    push('Fence', 'cl-rings', ceilE(ceilE(g / 1.5) / 100), [`One ring every 18 in of tension wire = ${ceilE(g / 1.5)}.`, 'Bags of 100, rounded up.']);
    if (sp.coating === 'black') push('Fence', 'cl-black-extra', ceilE(g), [`Allowance for coated posts, rail and fittings over ${num(g, 1)} ft.`]);
    const w = round(leaves.reduce((a, b) => a + b, 0), 2);
    if (sp.orderDetail) gateLeaves(); else push('Gates', 'cl-leaf', w, [`${plural(leaves.length, 'gate leaf', 'gate leaves')}, ${num(w)} ft of width in total.`]);
    if (sp.orderDetail && (sp.brace ?? sp.heightFt >= 8)) push('Fence', 'cl-brace', ends, ['One brace rail with a truss rod at each end of every pull of mesh, to stop the end posts leaning.']);
    if (sp.orderDetail && g > 25) { const rolls = Math.floor(g / 50 + 1e-9), over = g - rolls * 50; if (rolls > 0 && over > 0.05 && over / g < 0.03) issues.push({ level: 'warn', code: 'roll-over', message: `This fence is ${fmtFt(over)} longer than ${plural(rolls, 'whole roll')} of mesh, so the list has one more. Mesh stretches a little: ask the yard whether ${rolls} would do, or shorten the plan.` }); }
  }
  // One set of hinges per leaf, whatever the fence: a pool job swaps the standard set, it never adds to it.
  if (sp.poolGate) push('Gates', 'gate-hinges-self', leaves.length, ['One self-closing hinge pair per leaf, because this fence is around a pool.']);
  else if (sp.kind === 'chainlink') push('Gates', 'cl-gatehw', leaves.length, ['One hinge set per leaf.']);
  else push('Gates', 'gate-hinges', leaves.length, ['One hinge pair per leaf.']);
  push('Gates', sp.poolGate ? 'gate-latch-pool' : 'gate-latch', layout.gates.length, [sp.poolGate ? 'One self-latching pool latch per gate.' : 'One latch per gate.']);
  push('Gates', 'gate-drop', doubles, ['One drop rod per double gate, to hold the fixed leaf.']);

  // A panel can only angle so far to follow the ground. The limit is inches of rise across one bay.
  if (sp.rackIn !== undefined) {
    const steep = layout.stretches.filter(s => s.grade === 'rack' && s.slope > 0).map(s => ({ s, rise: Math.max(...s.bays) * 12 * Math.sin(Math.atan(s.slope)) })).filter(x => x.rise > sp.rackIn! + 0.05).sort((a, b) => b.rise - a.rise)[0];
    if (steep) {
      const far = !!sp.orderDetail && (sp.kind === 'woodpanel' || steep.rise > sp.rackIn * 2.34);
      issues.push({ level: far ? 'error' : 'warn', code: sp.kind === 'vinyl' ? 'vinyl-rack' : 'panel-rack', segmentId: steep.s.segmentId, message: sp.kind === 'woodpanel' ? 'Ready-made wood panels are square and do not follow a slope. Set the sloped side to stepped.' : `The ground rises ${num(steep.rise, 1)} in across one panel, and these panels angle about ${sp.rackIn} in. ${far ? 'They will not fit. Set that side to stepped.' : 'Check the limit with the maker, or set that side to stepped.'}` });
    }
  }
  if (sp.orderDetail) {
    const onSlope = layout.gates.find(g => Math.abs(site.runs.flatMap(r => r.segments).find(s => s.id === g.segmentId)?.slopePct ?? 0) >= 4);
    if (onSlope) issues.push({ level: 'warn', code: 'gate-slope', gateId: onSlope.gate.id, message: 'A gate sits on a sloped side. Gates hang level, so one bottom corner will be high or it will hit the ground. Move it to a flat spot, or hang it to swing downhill.' });
    const tee = site.runs.some(r => !r.closed && [r.points[0], r.points[r.points.length - 1]].some(p => p && site.runs.some(o => o !== r && o.segments.some((_, i) => { const [a, b] = segEnds(o, i), L2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2; if (L2 < 0.01) return false; const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L2)); return Math.hypot(p.x - a.x - t * (b.x - a.x), p.y - a.y - t * (b.y - a.y)) < 0.75; }))));
    if (tee) issues.push({ level: 'warn', code: 'tee', message: 'Two fence lines meet in the middle of a side. The list counts a post for each. One three-way post may do both jobs, so ask the yard.' });
  }

  const gap = stepGap(layout);
  if (gap > 0.5) issues.push({ level: 'warn', code: 'step-gap', message: `Stepped sections leave up to ${fmtFt(gap)} open under the low end. Closer posts make smaller steps. The proposal tells the customer.` });
  // ---------- tear-out ----------
  const tear = new Map<TearOut, number>(); let tearPosts = 0;
  for (const run of site.runs) run.segments.forEach((s, i) => { if (s.tearOut === 'none') return; const L = segLength(run, i); if (L < 0.05) return; tear.set(s.tearOut, (tear.get(s.tearOut) ?? 0) + L); tearPosts += ceilE(L / 8) + 1; });
  const tearFt = [...tear.values()].reduce((a, b) => a + b, 0);
  const loads = tearFt > 0 ? ceilE(tearFt / rates.tearFtPerLoad) : 0;
  push('Tear-out and haul', 'dump', loads, [`${num(tearFt, 1)} ft of old fence marked for tear-out.`, `One load per ${rates.tearFtPerLoad} ft, rounded up.`], { material: false });

  // ---------- labor ----------
  const L = rates.labor, hrs = (h: number) => ceilE(h * 4) / 4;
  const lab = (id: string, label: string, h: number, why: string[]) => push('Labor', 'labor', hrs(h), [...why, 'Person-hours, rounded up to the quarter hour.'], { id: `lab-${id}`, label, unit: 'hr', cents: rates.laborCentsPerHour, material: false });
  if (posts.length) {
    lab('setup', 'Lay out, set up and clean up', L.setup, [`Flat ${L.setup} hours per job.`]);
    lab('posts', 'Dig and set posts', nOther * L.perPost + nGate * L.perGatePost, [`${nOther} posts × ${L.perPost} hr${nGate ? ` + ${nGate} gate posts × ${L.perGatePost} hr` : ''}.`]);
    const slopeF = (s: number) => (s >= 0.15 ? 1.25 : s >= 0.05 ? 1.1 : 1), tallF = sp.heightFt > 6 ? 1.25 : 1;
    const adj = layout.stretches.reduce((a, s) => a + s.ground * slopeF(s.slope), 0) * tallF;
    const adjWhy = [...(adj > layout.fenceFt * tallF + 0.01 ? ['Sides at 5% slope or more take 10% longer; 15% or more take 25% longer.'] : []), ...(tallF > 1 ? ['Fences over 6 ft take 25% longer.'] : [])];
    if (sp.kind === 'wood') { const f = L.woodPerFt * (sp.woodStyle === 'board-on-board' ? L.bobFactor : 1); lab('build', 'Hang rails and boards', adj * f, [`${num(layout.fenceFt, 1)} ft × ${round(f, 3)} hr per ft${sp.woodStyle === 'board-on-board' ? ` (board-on-board takes ${L.bobFactor}× as long)` : ''}.`, ...adjWhy]); if (sp.capTrim) lab('cap', 'Fit cap and trim', layout.fenceFt * L.capPerFt, [`${num(layout.fenceFt, 1)} ft × ${L.capPerFt} hr per ft.`]); }
    else if (sp.kind !== 'chainlink') lab('build', sp.kind === 'vinyl' ? 'Fit vinyl panels' : 'Fit panels and rails', allBays.length * L.vinylPerPanel * (layout.fenceFt ? adj / layout.fenceFt : 1), [`${allBays.length} panels × ${L.vinylPerPanel} hr.`, ...adjWhy]);
    else { const terms = posts.filter(p => p.post.type !== 'line').length; lab('build', 'Hang rail and stretch mesh', adj * L.chainPerFt + terms * L.chainPerTerminal, [`${num(layout.fenceFt, 1)} ft × ${L.chainPerFt} hr per ft + ${terms} terminal posts × ${L.chainPerTerminal} hr.`, ...adjWhy]); }
    const walks = layout.gates.length - doubles;
    if (layout.gates.length) lab('gates', 'Build and hang gates', walks * L.walkGate + doubles * L.doubleGate, [[walks ? `${plural(walks, 'walk gate')} × ${L.walkGate} hr` : '', doubles ? `${plural(doubles, 'double gate')} × ${L.doubleGate} hr` : ''].filter(Boolean).join(' + ') + '.']);
    if (tearFt > 0) lab('tear', 'Tear out and load old fence', tearFt * L.tearPerFt + tearPosts * L.tearPerPost, [`${num(tearFt, 1)} ft × ${L.tearPerFt} hr + about ${tearPosts} old posts × ${L.tearPerPost} hr.`]);
    const ob = site.obstacles.reduce((a, o) => a + Math.max(0, o.extraHours), 0);
    if (ob > 0) lab('obst', 'Work around obstacles', ob, [`Extra hours you set on ${plural(site.obstacles.filter(o => o.extraHours > 0).length, 'obstacle')}.`]);
  }
  const laborHours = round(lines.filter(l => l.group === 'Labor').reduce((a, l) => a + l.qty, 0), 2);
  return { layout, lines, posts, embedIn: embed, holeDepthIn: holeDepth, laborHours, crewDays: rates.crewSize > 0 && rates.hoursPerDay > 0 ? laborHours / (rates.crewSize * rates.hoursPerDay) : 0, issues, tearFt };
}
