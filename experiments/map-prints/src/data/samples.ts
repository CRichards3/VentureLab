import marathon from './samples/made-up-marathon.bin?inline';
import canyon from './samples/made-up-canyon-crossing.bin?inline';
import ridge from './samples/made-up-ridge-day.bin?inline';
import { inflateText } from './bin';
export const SAMPLES = [
  { id: 'marathon', file: 'made-up-marathon.gpx', label: 'Made-up marathon, San Francisco', note: '42.2 km. Invented. Nobody ran it and no race uses this course.', uri: marathon },
  { id: 'canyon', file: 'made-up-canyon-crossing.gpx', label: 'Made-up canyon day, Grand Canyon', note: '16 km. Invented. Not a trail, not for navigation.', uri: canyon },
  { id: 'ridge', file: 'made-up-ridge-day.gpx', label: 'Made-up ridge day, Mount Rainier', note: '13.6 km. Invented. Not a trail, not for navigation.', uri: ridge },
] as const;
export type SampleId = (typeof SAMPLES)[number]['id'];
export const sampleText = (id: SampleId) => inflateText(SAMPLES.find(s => s.id === id)!.uri);
