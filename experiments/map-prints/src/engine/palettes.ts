export interface Palette {
  id: string; name: string; note: string;
  paper: string; ink: string; accent: string; pop: string;
  /** low ground / slow → high ground / fast */ ramp: string[];
  /** block colours, neighbouring bearings sit next to each other */ tiles: string[];
  water: string; park: string;
  /** two inks and what they make where they overprint */ trio: [string, string, string];
  night: { sky: string; haze: string; ground: string; water: string; lights: [string, string, string]; moon: string };
  swatches: string[];
}
const p = (x: Omit<Palette, 'swatches' | 'trio'> & { trio: string[] }): Palette => ({ ...x, trio: x.trio as [string, string, string], swatches: [x.paper, x.tiles[0], x.tiles[2], x.accent, x.tiles[4], x.ink] });
export const PALETTES: Palette[] = [
  p({ id: 'lido', name: 'Lido', note: 'Pool blue, swimsuit red, noon white',
    paper: '#F3F6F5', ink: '#12284C', accent: '#FF4B33', pop: '#FFD23F',
    ramp: ['#0F4C81', '#2C8FC4', '#86CDE0', '#FCE9C9', '#FF9E7A', '#F2452F'],
    tiles: ['#FF4B33', '#FF8A73', '#FFC2B5', '#8FD0E6', '#2C8FC4', '#12467F'], water: '#BFE3EC', park: '#5FBF9F',
    trio: ['#8FD0E6', '#FF8A73', '#12467F'],
    night: { sky: '#FF7A5C', haze: '#FFB49A', ground: '#0E2A54', water: '#091D3E', lights: ['#FFE9D2', '#7FC7E6', '#FF7A5C'], moon: '#FFF3E6' } }),
  p({ id: 'allotment', name: 'Allotment', note: 'Runner bean, beetroot, wet soil',
    paper: '#EFF1E6', ink: '#1F2B1E', accent: '#C2255C', pop: '#F2A7C3',
    ramp: ['#17402C', '#2F7043', '#7FA94A', '#CFD48A', '#F0B9C6', '#C2255C'],
    tiles: ['#1F5B3A', '#4F8F48', '#A9BF5A', '#F2A7C3', '#D9527F', '#8E1B45'], water: '#A8CBD0', park: '#CBD79A',
    trio: ['#A9BF5A', '#F2A7C3', '#8E1B45'],
    night: { sky: '#F2A7C3', haze: '#F9CFDD', ground: '#143524', water: '#0C261A', lights: ['#F7F6DC', '#A9CF6A', '#F06E9C'], moon: '#FFFBEF' } }),
  p({ id: 'tarmac', name: 'Tarmac', note: 'Wet asphalt, road paint, hi-vis',
    paper: '#E9EBEA', ink: '#23262A', accent: '#F0F31A', pop: '#FF5D1F',
    ramp: ['#2B3036', '#4C545C', '#7D868E', '#B4BBC0', '#DDE1E2', '#F0F31A'],
    tiles: ['#23262A', '#4C545C', '#8A939A', '#BFC5C9', '#F0F31A', '#FF5D1F'], water: '#CDD5DA', park: '#9FA9A6',
    trio: ['#B4BBC0', '#F0F31A', '#23262A'],
    night: { sky: '#D9DEDF', haze: '#C5CCCE', ground: '#1D2023', water: '#121416', lights: ['#F0F31A', '#C9D0D4', '#FF5D1F'], moon: '#FFFFFF' } }),
  p({ id: 'loganberry', name: 'Loganberry', note: 'Jam, custard, enamel blue',
    paper: '#FBF4F1', ink: '#3B0F2B', accent: '#1746D1', pop: '#FFC94D',
    ramp: ['#3B0F2B', '#7D1740', '#C42B4F', '#F0716A', '#FBB7A0', '#FFE2A6'],
    tiles: ['#7D1740', '#C42B4F', '#F0716A', '#FBB7A0', '#FFC94D', '#1746D1'], water: '#C9D6F5', park: '#E9C6C0',
    trio: ['#FFC94D', '#F0716A', '#7D1740'],
    night: { sky: '#C42B4F', haze: '#E4606A', ground: '#2C0B22', water: '#1B0615', lights: ['#FFE2A6', '#FBB7A0', '#6F8FF2'], moon: '#FFEFD0' } }),
  p({ id: 'larch', name: 'Larch', note: 'October hillside, lichen, tent orange',
    paper: '#EDF0EE', ink: '#1C3037', accent: '#FF5A1F', pop: '#F6B53B',
    ramp: ['#17363C', '#2F6266', '#7FA08E', '#D9C98A', '#EE9A3C', '#C9491C'],
    tiles: ['#17454B', '#3F7C7C', '#9DB8A6', '#E8D08A', '#EE9A3C', '#C9491C'], water: '#A9CBD3', park: '#B7C4A0',
    trio: ['#E3BF66', '#3F7C7C', '#B93F16'],
    night: { sky: '#EE9A3C', haze: '#F6C27A', ground: '#132C33', water: '#0B1E24', lights: ['#FFF0CF', '#8FC1BC', '#FF7A3D'], moon: '#FFF8E6' } }),
  p({ id: 'cyanotype', name: 'Cyanotype', note: 'One blue, washed out by hand',
    paper: '#F1F5F8', ink: '#0B2B55', accent: '#0B2B55', pop: '#6FA7D6',
    ramp: ['#0B2B55', '#17467F', '#2F6DAE', '#6FA7D6', '#B2D2EA', '#E9F2F8'],
    tiles: ['#0B2B55', '#17467F', '#2F6DAE', '#5C97CB', '#94BFE1', '#C7DEEF'], water: '#DCE9F2', park: '#A9CBE6',
    trio: ['#94BFE1', '#5C97CB', '#0B2B55'],
    night: { sky: '#DCE9F2', haze: '#B2D2EA', ground: '#0B2B55', water: '#071F40', lights: ['#FFFFFF', '#8FBBE0', '#CFE4F4'], moon: '#FFFFFF' } }),
  p({ id: 'proof', name: 'Black proof', note: 'One black, one red, no apologies',
    paper: '#F5F5F3', ink: '#141414', accent: '#E3170A', pop: '#8C8C88',
    ramp: ['#141414', '#3A3A39', '#6B6B68', '#A3A39F', '#D2D2CE', '#F0F0ED'],
    tiles: ['#141414', '#2B2B2A', '#4A4A48', '#75756F', '#A3A39F', '#E3170A'], water: '#E2E3E1', park: '#C9CAC6',
    trio: ['#C4C4BF', '#E3170A', '#141414'],
    night: { sky: '#E3170A', haze: '#C9160B', ground: '#111111', water: '#1C1C1C', lights: ['#FFFFFF', '#A8A8A4', '#E3170A'], moon: '#F5F5F3' } }),
  p({ id: 'saltmarsh', name: 'Saltmarsh', note: 'Samphire, mud, heather, low sun',
    paper: '#F0EFEC', ink: '#2E2A45', accent: '#E8553E', pop: '#C8B6E2',
    ramp: ['#2E2A45', '#5B4E86', '#9A86BE', '#D6B9CF', '#EFC7A6', '#F2E6B8'],
    tiles: ['#3E3766', '#7466A8', '#B7A3D6', '#A9C08E', '#5E8A6A', '#E8553E'], water: '#C9D8DD', park: '#C2CFA5',
    trio: ['#B7A3D6', '#E8705A', '#3E3766'],
    night: { sky: '#C8B6E2', haze: '#E3D3E6', ground: '#262240', water: '#19162D', lights: ['#F2E6B8', '#A99BE0', '#F07A5E'], moon: '#FFFDF2' } }),
];
export const paletteById = (id: string) => PALETTES.find(x => x.id === id) ?? PALETTES[0];
