import { H, W, type Box } from './types';
/**
 * Region where every word must sit. It is the intersection of two overlay guides (see RESEARCH.md):
 *  - TikTok in-feed ads: 120 px either side, 240 px top. - Meta Reels: 14% top, 35% bottom, 6% sides.
 * Pictures and colour may bleed outside; text may not.
 */
export const SAFE: Box = { x: 120, y: 270, w: 840, h: 978 };
export const SAFE_R = SAFE.x + SAFE.w;
export const SAFE_B = SAFE.y + SAFE.h;
export const inside = (b: Box, s: Box = SAFE, tol = 1) => b.x >= s.x - tol && b.y >= s.y - tol && b.x + b.w <= s.x + s.w + tol && b.y + b.h <= s.y + s.h + tol;
export const overlaps = (a: Box, b: Box, gap = 0) => a.x < b.x + b.w - gap && b.x < a.x + a.w - gap && a.y < b.y + b.h - gap && b.y < a.y + a.h - gap;
export const inFrame = (b: Box) => b.x >= 0 && b.y >= 0 && b.x + b.w <= W && b.y + b.h <= H;
