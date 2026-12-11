/**
 * EntityCrud — pre-generated CRUD + overlay plumbing for the dashboard.
 * Compose it; NEVER re-roll dialog state, submit handlers, an overlay stack
 * or a RecordOverlayHost in the page — this file owns all of it.
 *
 * API at a glance:
 *   const data = useDashboardData();
 *   const crud = useEntityCrud(data, {
 *     // optional — the ONE semantic slot on the overlay: the record's next
 *     // workflow step. Return undefined for types without one.
 *     footer: (top) => top.type === 'nachbearbeitung'
 *       ? { label: …, onClick: () => … }
 *       : undefined,
 *   });
 *
 *   `top.type` is the SAME camelCase key as `crud.<entity>` — one spelling
 *   per entity, everywhere in this API.
 *   …
 *   crud.nachbearbeitung.openCreate({ …defaults })   // create dialog, prefilled — defaults are
 *                                       // shape-tolerant: bare lookup keys / record ids are fine
 *   crud.nachbearbeitung.openEdit(record)            // edit dialog (recordId + defaults wired)
 *   crud.nachbearbeitung.openDetail(record)          // record overlay — pass the RAW record,
 *                                       // enrichment is resolved inside
 *   crud.overlay                         // RecordOverlayStack<OverlayItem> for drills:
 *                                       // push / pop / replace / close
 *   crud.enriched.nachbearbeitung              // the display-ready array for EVERY entity —
 *                                       // Enriched* where relations exist, the raw array
 *                                       // otherwise. Reuse these; never call enrich*()
 *                                       // in the page, and never guess which entity has
 *                                       // one: they all do.
 *   {crud.surfaces}                      // render ONCE at the end of the page JSX:
 *                                       // all entity dialogs + the overlay host
 *
 * Built in (do NOT re-implement): optimistic update + Rückgängig counter-write
 * on edit, fetchAll-on-error, edit-from-overlay, and per-entity overlay bodies
 * (RecordHeader + <{Entity}Details> with every relation reachable and the
 * contextual "+" prefilled; list-field back-references additionally get a
 * "choose existing" picker that links an EXISTING record — built in, do not
 * re-roll). Drag writes (onEventDrop/onCardMove) stay YOURS:
 * optimistic setter first, PATCH in background, undoToast with counter-write.
 *
 * Overlay content per entity (the host renders these — you never compose
 * Details blocks yourself):
 *   nachbearbeitung: kontaktanfrage_ref, datum_nachbearbeitung, art_nachbearbeitung, status_nachbearbeitung, verantwortlich, bemerkungen  ·  → kontaktanfragen
 *   kontaktanfragen: name, email, notizen, kontaktiert, konkretes_anliegen  ·  ← nachbearbeitung (list + contextual +)
 */
import { useState, useMemo, type ReactNode } from 'react';
import type { Nachbearbeitung, Kontaktanfragen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { enrichNachbearbeitung } from '@/lib/enrich';
import type { EnrichedNachbearbeitung } from '@/types/enriched';
import { useDashboardData } from '@/hooks/useDashboardData';
import {
  useRecordOverlayStack, RecordOverlayHost, RecordHeader,
  type RecordOverlayStack,
} from '@/components/widgets/RecordView';
import { NachbearbeitungDialog, type NachbearbeitungDialogDefaults } from '@/components/dialogs/NachbearbeitungDialog';
import { NachbearbeitungDetails } from '@/components/details/NachbearbeitungDetails';
import { KontaktanfragenDialog, type KontaktanfragenDialogDefaults } from '@/components/dialogs/KontaktanfragenDialog';
import { KontaktanfragenDetails } from '@/components/details/KontaktanfragenDetails';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { t, appLabel } from '@/i18n';
import { undoToast } from '@/lib/polish';
import { usePermissions } from '@/lib/permissions';
import { toast } from 'sonner';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import { displayNameOf, displayPart } from '@/lib/journey/rules';
import { formatDate } from '@/lib/formatters';

// The overlay union — one branch per entity, `record` typed the way the data
// flows: Enriched* where enrichment exists, the raw record type otherwise.
// The host resolves enrichment itself; pages pass raw records everywhere.
export type OverlayItem =
  | { type: 'nachbearbeitung'; record: EnrichedNachbearbeitung }
  | { type: 'kontaktanfragen'; record: Kontaktanfragen };

/** The useDashboardData() return — pass it in, never re-fetch inside. */
export type EntityCrudData = ReturnType<typeof useDashboardData>;

export interface EntityCrudOptions {
  /** Per-type overlay footer — the record's next workflow step. */
  /** The action may return a sentence — the reason the step was NOT taken; the overlay shows it under the button. */
  footer?: (top: OverlayItem) => ReactNode | { label: ReactNode; onClick: () => void | string | Promise<void | string> } | undefined;
  placement?: 'side' | 'center';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface EntityCrudApi<TRecord, TDefaults> {
  /** Open the create dialog, optionally prefilled (shape-tolerant defaults). */
  openCreate: (defaults?: TDefaults) => void;
  /** Open the edit dialog for a record (recordId + defaults are wired). */
  openEdit: (record: TRecord) => void;
  /** Open the record overlay (raw record is fine — enrichment resolved inside). */
  openDetail: (record: TRecord) => void;
  /** May the signed-in user create/change records of this list? (the
   *  platform's rights — show a „+ Neu“ only when true; openCreate/openEdit
   *  refuse with a notice otherwise). */
  canWrite: boolean;
}

export interface EntityCrud {
  /** The overlay stack for drills: push / pop / replace / close. */
  overlay: RecordOverlayStack<OverlayItem>;
  /** Render ONCE at the end of the page JSX — all dialogs + the overlay host. */
  surfaces: ReactNode;
  nachbearbeitung: EntityCrudApi<Nachbearbeitung, NachbearbeitungDialogDefaults>;
  kontaktanfragen: EntityCrudApi<Kontaktanfragen, KontaktanfragenDialogDefaults>;
  /** The display-ready array per entity: Enriched* where an enrich function
   *  exists, the raw array otherwise. One key per entity so no page has to
   *  know which is which. Reuse these; never re-enrich in the page. */
  enriched: { nachbearbeitung: EnrichedNachbearbeitung[]; kontaktanfragen: Kontaktanfragen[] };
}

export function useEntityCrud(data: EntityCrudData, options?: EntityCrudOptions): EntityCrud {
  const overlay = useRecordOverlayStack<OverlayItem>();
  // the platform's rights of the signed-in user (lib/permissions.ts) — unknown = allowed
  const perms = usePermissions();
  const refuse = () => { toast.error(t('perm_denied_title'), { description: t('perm_denied_desc') }); };
  const [nachbearbeitungDialog, setNachbearbeitungDialog] = useState<{ defaults?: NachbearbeitungDialogDefaults; editing?: Nachbearbeitung } | null>(null);
  const [kontaktanfragenDialog, setKontaktanfragenDialog] = useState<{ defaults?: KontaktanfragenDialogDefaults; editing?: Kontaktanfragen } | null>(null);
  const enrichedNachbearbeitung = useMemo(() => enrichNachbearbeitung(data.nachbearbeitung, { kontaktanfragenMap: data.kontaktanfragenMap }), [data.nachbearbeitung, data.kontaktanfragenMap]);

  function detailNachbearbeitung(record: Nachbearbeitung, push = false) {
    const rec = enrichedNachbearbeitung.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'nachbearbeitung', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitNachbearbeitung(fields: Nachbearbeitung['fields']) {
    const editing = nachbearbeitungDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setNachbearbeitung(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateNachbearbeitungEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('nachbearbeitung')} — ${t('crud_updated')}`, async () => {
        data.setNachbearbeitung(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateNachbearbeitungEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('nachbearbeitung', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createNachbearbeitungEntry(fields);
      undoToast(`${appLabel('nachbearbeitung')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('nachbearbeitung', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailKontaktanfragen(record: Kontaktanfragen, push = false) {
    const item: OverlayItem = { type: 'kontaktanfragen', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitKontaktanfragen(fields: Kontaktanfragen['fields']) {
    const editing = kontaktanfragenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setKontaktanfragen(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateKontaktanfragenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('kontaktanfragen')} — ${t('crud_updated')}`, async () => {
        data.setKontaktanfragen(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateKontaktanfragenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('kontaktanfragen', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createKontaktanfragenEntry(fields);
      undoToast(`${appLabel('kontaktanfragen')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('kontaktanfragen', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  const surfaces = (
    <>
      <NachbearbeitungDialog
        open={nachbearbeitungDialog !== null}
        onClose={() => setNachbearbeitungDialog(null)}
        onSubmit={submitNachbearbeitung}
        defaultValues={nachbearbeitungDialog?.defaults}
        recordId={nachbearbeitungDialog?.editing?.record_id}
        kontaktanfragenList={data.kontaktanfragen}
        enablePhotoScan={AI_PHOTO_SCAN['Nachbearbeitung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Nachbearbeitung']}
      />
      <KontaktanfragenDialog
        open={kontaktanfragenDialog !== null}
        onClose={() => setKontaktanfragenDialog(null)}
        onSubmit={submitKontaktanfragen}
        defaultValues={kontaktanfragenDialog?.defaults}
        recordId={kontaktanfragenDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Kontaktanfragen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Kontaktanfragen']}
      />
      <RecordOverlayHost
        overlay={overlay}
        placement={options?.placement}
        size={options?.size}
        footer={options?.footer}
        render={(top) => {
          if (top.type === 'nachbearbeitung') {
            return (
              <>
                <RecordHeader title={displayNameOf('nachbearbeitung', top.record.fields as Record<string, unknown>) || appLabel('nachbearbeitung')} subtitle={top.record.fields.datum_nachbearbeitung ? formatDate(top.record.fields.datum_nachbearbeitung) : undefined} />
                <NachbearbeitungDetails
                  record={top.record}
                  kontaktanfragenList={data.kontaktanfragen}
                  onOpenKontaktanfragen={(r) => detailKontaktanfragen(r, true)}
                />
              </>
            );
          }
          if (top.type === 'kontaktanfragen') {
            return (
              <>
                <RecordHeader title={displayNameOf('kontaktanfragen', top.record.fields as Record<string, unknown>) || appLabel('kontaktanfragen')} subtitle={undefined} />
                <KontaktanfragenDetails
                  record={top.record}
                  nachbearbeitungList={data.nachbearbeitung}
                  onOpenNachbearbeitung={(r) => detailNachbearbeitung(r, true)}
                  onAddNachbearbeitung={perms.canWrite('nachbearbeitung') ? () => setNachbearbeitungDialog({ defaults: { kontaktanfrage_ref: createRecordUrl(APP_IDS.KONTAKTANFRAGEN, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          return null;
        }}
        canEdit={(top) => {
          if (top.type === 'nachbearbeitung') return perms.canWrite('nachbearbeitung');
          if (top.type === 'kontaktanfragen') return perms.canWrite('kontaktanfragen');
          return true;
        }}
        onEdit={(top) => {
          overlay.close();
          if (top.type === 'nachbearbeitung') setNachbearbeitungDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'kontaktanfragen') setKontaktanfragenDialog({ editing: top.record, defaults: top.record.fields });
        }}
      />
    </>
  );

  return {
    overlay,
    surfaces,
    nachbearbeitung: {
      openCreate: (defaults?: NachbearbeitungDialogDefaults) => (perms.canWrite('nachbearbeitung') ? setNachbearbeitungDialog({ defaults }) : refuse()),
      openEdit: (record: Nachbearbeitung) => (perms.canWrite('nachbearbeitung') ? setNachbearbeitungDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Nachbearbeitung) => detailNachbearbeitung(record, false),
      canWrite: perms.canWrite('nachbearbeitung'),
    },
    kontaktanfragen: {
      openCreate: (defaults?: KontaktanfragenDialogDefaults) => (perms.canWrite('kontaktanfragen') ? setKontaktanfragenDialog({ defaults }) : refuse()),
      openEdit: (record: Kontaktanfragen) => (perms.canWrite('kontaktanfragen') ? setKontaktanfragenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Kontaktanfragen) => detailKontaktanfragen(record, false),
      canWrite: perms.canWrite('kontaktanfragen'),
    },
    enriched: { nachbearbeitung: enrichedNachbearbeitung, kontaktanfragen: data.kontaktanfragen },
  };
}
