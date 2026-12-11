import type { Kontaktanfragen, Nachbearbeitung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface KontaktanfragenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Kontaktanfragen;
  /** 1:N „Nachbearbeitung" (kontaktanfrage_ref): VOLLE Liste — der Block filtert auf diesen Record. */
  nachbearbeitungList: Nachbearbeitung[];
  /** Zeilen-Klick → overlay.push auf das Nachbearbeitung-Detail (nie der Edit-Dialog). */
  onOpenNachbearbeitung: (record: Nachbearbeitung) => void;
  /** Kontextuelles „+": öffnet den Nachbearbeitung-Dialog mit diesem Record vorgesetzt. */
  onAddNachbearbeitung?: () => void;
}

export function KontaktanfragenDetails({
  record,
  nachbearbeitungList,
  onOpenNachbearbeitung,
  onAddNachbearbeitung,
}: KontaktanfragenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('kontaktanfragen', 'name')} value={record.fields.name} format="text" />
        <RecordField label={fieldLabel('kontaktanfragen', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('kontaktanfragen', 'notizen')} value={record.fields.notizen} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('kontaktanfragen', 'kontaktiert')} value={record.fields.kontaktiert} format="bool" />
        <RecordField label={fieldLabel('kontaktanfragen', 'konkretes_anliegen')} value={record.fields.konkretes_anliegen} format="longtext" className="md:col-span-2" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('nachbearbeitung')}
        items={nachbearbeitungList.filter(r => extractRecordId(r.fields.kontaktanfrage_ref) === record.record_id)}
        map={r => ({ name: displayNameOf('nachbearbeitung', r.fields as Record<string, unknown>) || appLabel('nachbearbeitung'), meta: displayPart(r.fields.datum_nachbearbeitung) })}
        onOpen={onOpenNachbearbeitung}
        onAdd={onAddNachbearbeitung}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.KONTAKTANFRAGEN} recordId={record.record_id} readOnly={!perms.canWrite('kontaktanfragen')} />
    </>
  );
}
