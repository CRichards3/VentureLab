import type { Condition } from '../core/types';
import { OVERALL } from '../core/templates';

/** [item name, earlier state, later state, picture view or views] where a state is [condition, note]. */
type S = [Condition, string];
export type SampleItem = [name: string, before: S, after: S, views: string[]];
export interface SampleRoom { name: string; template: string; items: SampleItem[] }
const ok: S = ['good', ''], nc: S = ['not_checked', ''];

export const SAMPLE_ROOMS: SampleRoom[] = [
  { name: 'Living room', template: 'living', items: [
    [OVERALL, nc, ['not_checked', 'Room empty and swept.'], ['living-overall']],
    ['Walls and ceiling', ['marked', 'Small tan patch on left wall, about 5 cm, low down near the outlet.'], ['damaged', 'Small tan patch near the outlet, as before. Four dark horizontal scuffs up to 60 cm long at chair height. Two screw holes and one filled patch above them.'], ['living-wall']],
    ['Floor', ok, ['damaged', 'Dark ring stain about 50 cm across, right of centre. Two parallel scratches about 60 cm long to the left of it.'], ['living-floor']],
    ['Doors', ok, ok, []],
    ['Windows and coverings', ok, ['damaged', 'Blind: three slats gone, four hanging at an angle. Glass and frame look the same.'], ['living-blinds']],
    ['Lights and outlets', ok, ok, ['living-outlet']],
    ['Heating or cooling unit', ['good', 'Radiator warm when tested.'], nc, []],
  ] },
  { name: 'Kitchen', template: 'kitchen', items: [
    [OVERALL, nc, nc, ['kitchen-overall']],
    ['Countertop', ok, ['damaged', 'Dark ring mark about 20 cm across, right of the cooktop. Light scratches to the left of it.'], ['kitchen-counter']],
    ['Cabinets and drawers', ok, ['damaged', 'Base cabinet right of the oven: door hangs at an angle and does not close.'], ['kitchen-door']],
    ['Sink and tap', ok, ok, []],
    ['Cooktop and oven', ['good', 'All four rings heat.'], ['good', 'All four rings heat.'], []],
    ['Floor', ok, ok, []],
  ] },
  { name: 'Bathroom', template: 'bathroom', items: [
    [OVERALL, nc, nc, ['bath-overall']],
    ['Tiles and grout', ok, ['damaged', 'One wall tile cracked into three pieces, top right corner gone. Fine line runs into the next tile.'], ['bath-tile']],
    ['Bath or shower', ['marked', 'Chip in the bath rim, about 3 cm, right side.'], ['marked', 'Chip in the bath rim, about 3 cm, right side.'], ['bath-chip']],
    ['Basin and tap', ok, ok, []],
    ['Towel rail', ok, ['missing', 'Rail and both brackets not there. Four open plug holes in the tiles.'], ['bath-rail']],
    ['Fan and lights', ok, ok, []],
  ] },
  { name: 'Bedroom', template: 'bedroom', items: [
    [OVERALL, nc, nc, ['bed-overall']],
    ['Floor', ok, ['marked', 'Red-brown stain on carpet about 40 cm across, two smaller spots beside it.'], ['bed-carpet']],
    ['Doors', ok, ['damaged', 'Hole about 12 cm wide in the lower left panel, with cracks running out from it.'], ['bed-door']],
    ['Window sill', ['marked', 'Paint flaking in two places, bare wood visible.'], ['good', 'Sill has been repainted.'], ['bed-sill']],
    ['Smoke or CO alarm', ['good', 'Sounded when test button pressed.'], ['good', 'Sounded when test button pressed.'], ['bed-alarm']],
    ['Closet', ok, ok, []],
  ] },
];
