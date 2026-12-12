/**
 * pages — the plan's DESIGNED public pages as data: ONE spec per page (`orchestrator/pagespec.py`), generated
 * from plan + structure. Its parts are in the plural (sources with their role, creates, selections,
 * counters, previews, extras); `src/config/entries.ts` and `src/config/lists.ts` are VIEWS of it.
 */
import type { PageSpec } from '@/lib/journey/pageSpec';

/** slug → the page's spec. Empty when the plan has no designed page shape. */
export const PAGES: Record<string, PageSpec> = {
  "kontaktanfrage-eintragen": {
    "slug": "kontaktanfrage-eintragen",
    "shape": "entry",
    "frame": {
      "link": null
    },
    "sources": [],
    "creates": [
      {
        "role": "main",
        "entity": "kontaktanfragen",
        "fields": [
          {
            "key": "name",
            "required": true
          },
          {
            "key": "email",
            "required": true
          },
          {
            "key": "notizen",
            "required": false
          },
          {
            "key": "konkretes_anliegen",
            "required": false
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "linkRef": null,
        "shownRef": null
      }
    ],
    "selections": [],
    "counters": [],
    "previews": [],
    "extras": [],
    "reads": {},
    "choices": []
  },
  "eintragen": {
    "slug": "eintragen",
    "shape": "entry",
    "frame": {
      "link": null
    },
    "sources": [],
    "creates": [
      {
        "role": "main",
        "entity": "kontaktanfragen",
        "fields": [
          {
            "key": "name",
            "required": true
          },
          {
            "key": "email",
            "required": true
          },
          {
            "key": "konkretes_anliegen",
            "required": false
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "linkRef": null,
        "shownRef": null
      }
    ],
    "selections": [],
    "counters": [],
    "previews": [],
    "extras": [],
    "reads": {},
    "choices": []
  }
};
