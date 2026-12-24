import type { CaptionStyle } from './hud.ts';
/** Two channels, two voices. Fonts are open licence (OFL). */
export const BRAND = {
  'shop-math': { font: '"Bricolage Grotesque Variable"', mono: '"Courier Prime"', ink: '#17241f', paper: '#fdf6e6', loss: '#ff5a3c', gain: '#3ddc84', accent: '#ffc53d', caption: { font: '"Bricolage Grotesque Variable"', weight: 800, size: 74, hot: '#ffc53d', stretch: 'condensed', y: 1400 } as CaptionStyle },
  'thousandfold': { font: '"Archivo Variable"', mono: '"Martian Mono Variable"', ink: '#10151a', paper: '#ffffff', loss: '#ff6a3d', gain: '#ffc21a', accent: '#ffc21a', caption: { font: '"Archivo Variable"', weight: 850, size: 68, hot: '#ffc21a', stretch: 'semi-condensed', y: 1410 } as CaptionStyle },
} as const;
