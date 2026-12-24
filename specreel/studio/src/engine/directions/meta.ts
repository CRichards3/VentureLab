import type { DirectionId } from '../types';
/** What a person choosing a direction needs to know. Kept apart from the drawing code so the storyboard can use it without a screen. */
export interface Meta { id: DirectionId; name: string; line: string; suits: string; bpm: number; /** below 1 = quicker cuts */ pace: number }
export const DIRS: Record<DirectionId, Meta> = {
  atelier: { id: 'atelier', name: 'Atelier', line: 'Daylight, one colour, lots of room', suits: 'Homeware, bags, skincare', bpm: 84, pace: 1.05 },
  kinetic: { id: 'kinetic', name: 'Kinetic', line: 'Big slanted type at full speed', suits: 'Sport, footwear, fitness', bpm: 132, pace: 0.86 },
  datum: { id: 'datum', name: 'Datum', line: 'Measured like a workshop drawing', suits: 'Tools, outdoor gear, desk hardware', bpm: 104, pace: 1 },
  salon: { id: 'salon', name: 'Salon', line: 'Dark room, single spotlight, serif', suits: 'Pens, watches, leather, spirits', bpm: 72, pace: 1.08 },
  parade: { id: 'parade', name: 'Parade', line: 'Colour blocks and bouncing shapes', suits: 'Toys, travel, gifts, pets', bpm: 116, pace: 0.95 },
  circuit: { id: 'circuit', name: 'Circuit', line: 'Black glass and moving light', suits: 'Keyboards, audio, chargers', bpm: 100, pace: 1 },
  hearth: { id: 'hearth', name: 'Hearth', line: 'Morning sun on a kitchen table', suits: 'Cookware, coffee, candles', bpm: 88, pace: 1.05 },
  bulletin: { id: 'bulletin', name: 'Bulletin', line: 'Loud, stuck-on, price first', suits: 'Offers, launches, best sellers', bpm: 124, pace: 0.88 },
};
export const ORDER: DirectionId[] = ['atelier', 'kinetic', 'datum', 'salon', 'parade', 'circuit', 'hearth', 'bulletin'];
