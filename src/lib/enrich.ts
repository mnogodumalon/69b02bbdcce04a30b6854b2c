import type { EnrichedNachbearbeitung } from '@/types/enriched';
import type { Kontaktanfragen, Nachbearbeitung } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { displayPart } from '@/lib/journey/rules';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => displayPart(r.fields[f])).filter(Boolean).join(' ').trim();
}

interface NachbearbeitungMaps {
  kontaktanfragenMap: Map<string, Kontaktanfragen>;
}

export function enrichNachbearbeitung(
  nachbearbeitung: Nachbearbeitung[],
  maps: NachbearbeitungMaps
): EnrichedNachbearbeitung[] {
  return nachbearbeitung.map(r => ({
    ...r,
    kontaktanfrage_refName: resolveDisplay(r.fields.kontaktanfrage_ref, maps.kontaktanfragenMap, 'name'),
  }));
}
