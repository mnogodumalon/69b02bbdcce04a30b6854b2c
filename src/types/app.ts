import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Nachbearbeitung {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    kontaktanfrage_ref?: RecordUrl; // applookup -> URL zu 'Kontaktanfragen' Record
    datum_nachbearbeitung?: string; // Format: YYYY-MM-DD oder ISO String
    art_nachbearbeitung?: LookupValue;
    status_nachbearbeitung?: LookupValue;
    verantwortlich?: string;
    bemerkungen?: string;
  };
}

export interface Kontaktanfragen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    name?: string;
    email?: string;
    notizen?: string;
    kontaktiert?: boolean;
    konkretes_anliegen?: string;
  };
}

export const APP_IDS = {
  NACHBEARBEITUNG: '69bb41d9c419152324811e48',
  KONTAKTANFRAGEN: '69b02bad11bb2cfdeef7b830',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'nachbearbeitung': {
    art_nachbearbeitung: [{ key: "telefonat", get label() { return lookupLabel('nachbearbeitung', 'art_nachbearbeitung', "telefonat") ?? "Telefonat"; } }, { key: "email", get label() { return lookupLabel('nachbearbeitung', 'art_nachbearbeitung', "email") ?? "E-Mail"; } }, { key: "meeting", get label() { return lookupLabel('nachbearbeitung', 'art_nachbearbeitung', "meeting") ?? "Meeting"; } }, { key: "sonstiges", get label() { return lookupLabel('nachbearbeitung', 'art_nachbearbeitung', "sonstiges") ?? "Sonstiges"; } }],
    status_nachbearbeitung: [{ key: "offen", get label() { return lookupLabel('nachbearbeitung', 'status_nachbearbeitung', "offen") ?? "Offen"; } }, { key: "in_bearbeitung", get label() { return lookupLabel('nachbearbeitung', 'status_nachbearbeitung', "in_bearbeitung") ?? "In Bearbeitung"; } }, { key: "abgeschlossen", get label() { return lookupLabel('nachbearbeitung', 'status_nachbearbeitung', "abgeschlossen") ?? "Abgeschlossen"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'nachbearbeitung': {
    'kontaktanfrage_ref': 'applookup/select',
    'datum_nachbearbeitung': 'date/datetimeminute',
    'art_nachbearbeitung': 'lookup/select',
    'status_nachbearbeitung': 'lookup/select',
    'verantwortlich': 'string/text',
    'bemerkungen': 'string/textarea',
  },
  'kontaktanfragen': {
    'name': 'string/text',
    'email': 'string/email',
    'notizen': 'string/textarea',
    'kontaktiert': 'bool',
    'konkretes_anliegen': 'string/textarea',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateNachbearbeitung = StripLookup<Nachbearbeitung['fields']>;
export type CreateKontaktanfragen = StripLookup<Kontaktanfragen['fields']>;