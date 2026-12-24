import type { FenceOption, Issue, Job, PriceBook, Site, TearOut } from './types';
import { layoutSite, stepGap, type Layout, type Post } from './layout';
import { segLength } from './geometry';
import { ceilE, fmtFt, num, plural, round } from './units';

export type LineGroup = 'Posts and concrete' | 'Fence' | 'Gates' | 'Tear-out and haul' | 'Labor';
export interface Line { id: string; group: LineGroup; itemId: string; label: string; unit: string; /** quantity charged */ qty: number; /** what the maths produced, before any override */ calcQty: number; overridden: boolean; unitCents: number; cents: number; /** plain-language working, one step per entry */ why: string[]; isMaterial: boolean }
export interface PostSpec { post: Post; stockFt: number; needFt: number; itemId: string }
export interface Takeoff { layout: Layout; lines: Line[]; posts: PostSpec[]; embedIn: number; holeDepthIn: number; laborHours: number; crewDays: number; issues: Issue[]; tearFt: number }

export const BAG_YIELD_CUFT: Record<50 | 60 | 80, number> = { 50: 0.375, 60: 0.45, 80: 0.6 };
const STOCK: Record<string, number[]> = { 'post-4x4': [8, 10, 12, 16], 'post-6x6': [8, 10, 12, 16], 'cl-line': [6, 8, 10, 12], 'cl-term': [6, 8, 10, 12], 'cl-gate': [6, 8, 10, 12], 'vy-post': [8, 9, 10, 12] };

/** Post embed: a third of the height above ground, at least 24 in, and never above the frost line. */
export const embedInches = (heightFt: number, frostIn: number) => Math.max(24, Math.ceil(heightFt * 4 - 1e-9), frostIn);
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
  const embed = embedInches(sp.heightFt, site.frostDepthIn), holeDepth = embed + sp.gravelIn;
  const embedWhy = embed === site.frostDepthIn && embed > Math.max(24, sp.heightFt * 4) ? `${embed} in below ground, to reach the frost depth you set` : sp.heightFt * 4 >= 24 ? `${embed} in below ground (a third of the ${sp.heightFt} ft height, never less than 24 in)` : `${embed} in below ground (the 24 in minimum)`;
  const classOf = (p: Post) => sp.kind === 'wood' ? (p.type === 'gate' ? 'post-6x6' : 'post-4x4') : sp.kind === 'vinyl' ? 'vy-post' : p.type === 'gate' ? 'cl-gate' : p.type === 'line' ? 'cl-line' : 'cl-term';
  const posts: PostSpec[] = layout.posts.map(post => {
    const cls = classOf(post), need = sp.heightFt + embed / 12 + post.stepUp, stocks = STOCK[cls]!;
    const stock = stocks.find(s => s >= need - 1e-6) ?? stocks[stocks.length - 1]!;
    if (stock < need - 1e-6 && !issues.some(i => i.code === 'post-too-long')) issues.push({ level: 'error', code: 'post-too-long', message: `Some posts need ${fmtFt(need)} and the longest stock is ${stock} ft. Lower the fence, the frost depth or the step.` });
    return { post, stockFt: stock, needFt: need, itemId: `${cls}-${stock}` };
  });
  const names = { end: 'end', corner: 'corner', line: 'line', gate: 'gate' } as const;
  for (const itemId of [...new Set(posts.map(p => p.itemId))].sort()) {
    const g = posts.filter(p => p.itemId === itemId), stepped = g.some(p => p.post.stepUp > 0.01);
    const mix = (['end', 'corner', 'gate', 'line'] as const).map(t => [t, g.filter(p => p.post.type === t).length] as const).filter(([, n]) => n).map(([t, n]) => `${n} ${names[t]}`).join(', ');
    const maxNeed = Math.max(...g.map(p => p.needFt));
    push('Posts and concrete', itemId, g.length, [
      `Counted off the drawing: ${mix}.`,
      `Each needs ${sp.heightFt} ft above ground + ${embedWhy}${stepped ? ' + the drop on stepped sides' : ''} = up to ${fmtFt(maxNeed)}.`,
      `Next stock length up is ${g[0]!.stockFt} ft.`,
    ]);
  }
  const nGate = posts.filter(p => p.post.type === 'gate').length, nOther = posts.length - nGate, square = sp.kind !== 'chainlink';
  const vOther = holeConcrete(sp.holeDiaIn, embed, sp.postWidthIn, square), vGate = holeConcrete(sp.gateHoleDiaIn, embed, sp.gatePostWidthIn, square);
  const vol = vOther * nOther + vGate * nGate;
  push('Posts and concrete', `conc-${sp.bagLb}`, withWaste(vol / BAG_YIELD_CUFT[sp.bagLb], sp.concreteWastePct), [
    `${plural(nOther, 'hole')} at ${sp.holeDiaIn} in wide × ${embed} in of concrete, less the post = ${num(vOther)} cu ft each.`,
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

  if (sp.kind === 'wood') {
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
    push('Gates', 'vy-insert', nGate, ['One stiffener inside each gate post, so the post does not bow under the gate.']);
    const w = round(leaves.reduce((a, b) => a + b, 0), 2);
    push('Gates', 'vy-gate', w, [`${plural(leaves.length, 'gate leaf', 'gate leaves')}, ${num(w)} ft of width in total.`]);
    layout.stretches.filter(s => s.grade === 'rack' && s.slope > 0.15).slice(0, 1).forEach(s => issues.push({ level: 'warn', code: 'vinyl-rack', segmentId: s.segmentId, message: `Vinyl panels only rack so far. One side is over 15% slope: check the maker's limit or switch that side to stepped.` }));
  } else {
    const g = layout.fenceFt, terms = posts.filter(p => p.post.type !== 'line').length, lineP = posts.length - terms;
    push('Fence', `cl-fabric-${sp.coating}-${sp.heightFt}`, ceilE(g * (1 + sp.wastePct / 100) / 50), [`${num(g, 1)} ft of fence along the ground, gates left out.`, `Add ${sp.wastePct}% and round up to whole 50 ft rolls.`]);
    const lay = sp.topRailStockFt - 0.5;
    push('Fence', 'cl-rail', ceilE(g * (1 + sp.wastePct / 100) / lay), [`Top rail runs the full ${num(g, 1)} ft.`, `${sp.topRailStockFt} ft lengths lose 6 in where they sleeve together, so each covers ${lay} ft.`, `Add ${sp.wastePct}% and round up.`]);
    const ties = lineP * sp.heightFt + ceilE(g / 2);
    push('Fence', 'cl-ties', ceilE(ties / 100), [`${lineP} line posts × ${sp.heightFt} ties (one per foot of height) + one every 2 ft of top rail = ${num(ties)} ties.`, 'Bags of 100, rounded up.']);
    const ends = layout.pulls * 2, bandsPer = Math.max(3, sp.heightFt - 1);
    push('Fence', 'cl-bar', ends, [`${plural(layout.pulls, 'pull')} of mesh between terminal posts, one bar at each end. A corner post takes two.`]);
    push('Fence', 'cl-tband', ends * bandsPer, [`${ends} tension bars × ${bandsPer} bands (one per foot of height, less one).`]);
    push('Fence', 'cl-bband', ends, [`One at each end of the top rail: ${layout.pulls} pulls × 2.`]);
    push('Fence', 'cl-railend', ends, [`One cup at each end of the top rail: ${layout.pulls} pulls × 2.`]);
    push('Fence', 'cl-loop', lineP, ['One loop cap per line post, to carry the top rail.']);
    push('Fence', 'cl-dome', terms, ['One cap per end, corner and gate post.']);
    push('Fence', 'cl-twire', ceilE(g + ends), [`${num(g, 1)} ft along the bottom, plus 1 ft at each end to tie off.`]);
    push('Fence', 'cl-rings', ceilE(ceilE(g / 2) / 100), [`One ring every 2 ft of tension wire = ${ceilE(g / 2)}.`, 'Bags of 100, rounded up.']);
    if (sp.coating === 'black') push('Fence', 'cl-black-extra', ceilE(g), [`Allowance for coated posts, rail and fittings over ${num(g, 1)} ft.`]);
    const w = round(leaves.reduce((a, b) => a + b, 0), 2);
    push('Gates', 'cl-leaf', w, [`${plural(leaves.length, 'gate leaf', 'gate leaves')}, ${num(w)} ft of width in total.`]);
    push('Gates', 'cl-gatehw', leaves.length, ['One hinge set per leaf.']);
  }
  if (sp.kind !== 'chainlink') push('Gates', 'gate-hinges', leaves.length, ['One hinge pair per leaf.']);
  push('Gates', 'gate-latch', layout.gates.length, ['One latch per gate.']);
  push('Gates', 'gate-drop', doubles, ['One drop rod per double gate, to hold the fixed leaf.']);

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
    else if (sp.kind === 'vinyl') lab('build', 'Fit vinyl panels', allBays.length * L.vinylPerPanel * (layout.fenceFt ? adj / layout.fenceFt : 1), [`${allBays.length} panels × ${L.vinylPerPanel} hr.`, ...adjWhy]);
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
