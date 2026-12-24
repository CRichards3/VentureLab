export type Condition = 'good' | 'marked' | 'damaged' | 'missing' | 'not_checked';
export type InspectionType = 'move_in' | 'move_out' | 'routine';

/** An instant plus the offset of the device that recorded it, so it prints the same everywhere. */
export interface Stamp { utc: string; offsetMin: number }

export interface PhotoMeta {
  id: string;
  /** SHA-256 (hex) of the exact bytes stored by the app. */
  sha256: string;
  mime: 'image/jpeg';
  width: number;
  height: number;
  bytes: number;
  /** Device clock when the picture was added to the record. */
  added: Stamp;
  /** Local date-time the camera wrote into the file ("2025-03-03T10:14:00"), when there was one. */
  cameraTime?: string;
  /** Earlier photo this one was taken to match. */
  matches?: string;
}

export interface Item {
  id: string;
  /** Stable across inspections of one property; used to line records up. */
  key: string;
  name: string;
  /** A photo of the whole room. It has no condition of its own, so nothing is claimed about the room as a whole. */
  view?: true;
  condition: Condition;
  note: string;
  photos: PhotoMeta[];
}

export interface Room { id: string; key: string; name: string; template: string; items: Item[] }

export interface Addendum { id: string; by: 'landlord' | 'tenant'; at: Stamp; text: string }

export interface Property {
  id: string;
  address: string;
  unit: string;
  createdAt: string;
  updatedAt: string;
  sample?: boolean;
}

export interface Inspection {
  id: string;
  propertyId: string;
  type: InspectionType;
  /** Calendar date of the visit, YYYY-MM-DD. */
  date: string;
  inspector: string;
  tenants: string[];
  /** Remarks made by the tenant or their representative during the visit. */
  tenantRemarks: string;
  rooms: Room[];
  /** Earlier inspection the room list was copied from. */
  baselineId?: string;
  updatedAt: string;
  /** Address is copied in at locking, so later edits to the property never alter a locked record. */
  locked?: { at: Stamp; fingerprint: string; address: string; unit: string };
  addenda: Addendum[];
  sample?: boolean;
}

export interface PhotoBlob { id: string; mime: 'image/jpeg'; data: Uint8Array<ArrayBuffer> }
