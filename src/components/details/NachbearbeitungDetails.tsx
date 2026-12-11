import type { Nachbearbeitung, Kontaktanfragen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface NachbearbeitungDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Nachbearbeitung;
  /** N:1-Ziel „Kontaktanfragen": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  kontaktanfragenList: Kontaktanfragen[];
  /** Klick auf die Kontaktanfragen-Relation → overlay.push auf dessen Detail. */
  onOpenKontaktanfragen?: (record: Kontaktanfragen) => void;
}

export function NachbearbeitungDetails({
  record,
  kontaktanfragenList,
  onOpenKontaktanfragen,
}: NachbearbeitungDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const kontaktanfrage_refTarget = kontaktanfragenList.find(r => r.record_id === extractRecordId(record.fields.kontaktanfrage_ref));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('nachbearbeitung', 'datum_nachbearbeitung')} value={record.fields.datum_nachbearbeitung} format="datetime" />
        <RecordField label={fieldLabel('nachbearbeitung', 'art_nachbearbeitung')} value={record.fields.art_nachbearbeitung} format="pill" />
        <RecordField label={fieldLabel('nachbearbeitung', 'status_nachbearbeitung')} value={record.fields.status_nachbearbeitung} format="pill" />
        <RecordField label={fieldLabel('nachbearbeitung', 'verantwortlich')} value={record.fields.verantwortlich} format="text" />
        <RecordField label={fieldLabel('nachbearbeitung', 'bemerkungen')} value={record.fields.bemerkungen} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('nachbearbeitung', 'kontaktanfrage_ref')}
          name={kontaktanfrage_refTarget ? (displayNameOf('kontaktanfragen', kontaktanfrage_refTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[kontaktanfrage_refTarget?.fields.email].filter(Boolean).join(' · ') || undefined}
          onClick={kontaktanfrage_refTarget && onOpenKontaktanfragen ? () => onOpenKontaktanfragen!(kontaktanfrage_refTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.NACHBEARBEITUNG} recordId={record.record_id} readOnly={!perms.canWrite('nachbearbeitung')} />
    </>
  );
}
