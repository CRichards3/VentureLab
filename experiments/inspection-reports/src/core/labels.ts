import type { Condition, InspectionType } from './types';

export const CONDITIONS: Condition[] = ['good', 'marked', 'damaged', 'missing', 'not_checked'];

export const CONDITION_LABEL: Record<Condition, string> = {
  good: 'Good', marked: 'Marked', damaged: 'Damaged', missing: 'Missing', not_checked: 'Not checked',
};

export const CONDITION_MEANING: Record<Condition, string> = {
  good: 'No marks or defects seen.',
  marked: 'A stain, scuff, scratch, chip or discolouration is visible.',
  damaged: 'Broken, cracked, torn, holed or not working.',
  missing: 'Expected here, but not present at the visit.',
  not_checked: 'Not looked at, or could not be reached.',
};

export const TYPE_LABEL: Record<InspectionType, string> = { move_in: 'Move-in', move_out: 'Move-out', routine: 'Routine' };

/** Printed on every report and shown in the app. Deliberately contains no conclusion. */
export const SCOPE_NOTE =
  'This record describes what was seen and photographed on the dates shown. It draws no conclusion about why anything changed or what should happen next. It is not legal advice.';
