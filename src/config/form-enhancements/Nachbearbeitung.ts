// Auto-generated. Per-entity form-enhancements config for "Nachbearbeitung".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["kontaktanfrage_ref", {"row": ["art_nachbearbeitung", "status_nachbearbeitung"], "cols": "1fr 1fr"}, {"row": ["datum_nachbearbeitung", "verantwortlich"], "cols": "1fr 1fr"}, "bemerkungen"],
  defaults: {
    'datum_nachbearbeitung': { kind: 'today', withTime: true },
    'status_nachbearbeitung': { kind: 'lookup', key: 'offen', label: 'Offen' },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
