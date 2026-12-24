import type { Inspection, InspectionType, Item, Room } from './types';

export interface RoomTemplate { id: string; name: string; items: string[] }
const BASE = ['Walls and ceiling', 'Floor', 'Doors', 'Windows and coverings', 'Lights and outlets'];

export const OVERALL = 'Whole room view';

export const ROOM_TEMPLATES: RoomTemplate[] = [
  { id: 'entry', name: 'Entry', items: ['Front door and locks', 'Walls and ceiling', 'Floor', 'Lights and outlets', 'Smoke or CO alarm'] },
  { id: 'living', name: 'Living room', items: [...BASE, 'Heating or cooling unit'] },
  { id: 'kitchen', name: 'Kitchen', items: ['Countertop', 'Cabinets and drawers', 'Sink and tap', 'Cooktop and oven', 'Refrigerator', 'Walls and ceiling', 'Floor', 'Lights and outlets'] },
  { id: 'bedroom', name: 'Bedroom', items: [...BASE, 'Closet', 'Smoke or CO alarm'] },
  { id: 'bathroom', name: 'Bathroom', items: ['Tiles and grout', 'Bath or shower', 'Basin and tap', 'Toilet', 'Mirror and fittings', 'Floor', 'Fan and lights'] },
  { id: 'laundry', name: 'Laundry', items: ['Washer', 'Dryer', 'Walls and ceiling', 'Floor'] },
  { id: 'hall', name: 'Hall and stairs', items: ['Walls and ceiling', 'Floor', 'Handrail', 'Lights and outlets'] },
  { id: 'outside', name: 'Outside space', items: ['Surface or yard', 'Fence or railing', 'Exterior door', 'Exterior light'] },
  { id: 'garage', name: 'Garage or storage', items: ['Door and opener', 'Walls and ceiling', 'Floor'] },
  { id: 'keys', name: 'Keys and meters', items: ['Keys handed over', 'Electric meter reading', 'Gas meter reading', 'Water meter reading'] },
];

export const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
export const uid = () => {
  const b = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(b, (x) => x.toString(36).padStart(2, '0')).join('').slice(0, 18);
};

export function uniqueName(name: string, taken: string[]): string {
  const low = new Set(taken.map((t) => t.toLowerCase()));
  if (!low.has(name.toLowerCase())) return name;
  let n = 2; while (low.has(`${name} ${n}`.toLowerCase())) n++;
  return `${name} ${n}`;
}

export const newItem = (name: string, key = slug(name) || uid()): Item => ({ id: uid(), key, name, condition: 'not_checked', note: '', photos: [] });

export function roomFromTemplate(t: RoomTemplate, existing: Pick<Room, 'name'>[]): Room {
  const name = uniqueName(t.name, existing.map((r) => r.name));
  const views: Item[] = t.id === 'keys' ? [] : [{ ...newItem(OVERALL), view: true }];
  return { id: uid(), key: slug(name), name, template: t.id, items: [...views, ...t.items.map((n) => newItem(n))] };
}

/** Same rooms and items, nothing filled in. Keys carry over so the two records line up. */
export function roomsFromBaseline(b: Inspection): Room[] {
  return b.rooms.map((r) => ({ id: uid(), key: r.key, name: r.name, template: r.template, items: r.items.map((i) => ({ ...newItem(i.name, i.key), ...(i.view ? { view: true as const } : {}) })) }));
}

export function newInspection(o: { propertyId: string; type: InspectionType; date: string; inspector: string; tenants: string[]; rooms: Room[]; baselineId?: string }): Inspection {
  return { id: uid(), tenantRemarks: '', addenda: [], updatedAt: new Date().toISOString(), ...o };
}
