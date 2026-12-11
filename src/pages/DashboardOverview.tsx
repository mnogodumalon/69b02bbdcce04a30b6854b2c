import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { IconAlertTriangle, IconPlus, IconPhoneCall } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import type { EnrichedNachbearbeitung } from '@/types/enriched';
import { LOOKUP_OPTIONS, lookupOption } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { lookupKey, formatDate } from '@/lib/formatters';
import { tx, appLabel } from '@/i18n';
import { useClock, gruss, namen, undoToast } from '@/lib/polish';
import { countOf } from '@/config/plan';
import { Button } from '@/components/ui/button';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { HeroBanner } from '@/components/HeroBanner';
import { KanbanWidget, type KanbanCard, type KanbanColumn, type KanbanTone } from '@/components/widgets/KanbanWidget';

const NEXT: Record<string, string | undefined> = { offen: 'in_bearbeitung', in_bearbeitung: 'abgeschlossen' };

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { nachbearbeitung, setNachbearbeitung, kontaktanfragen, setKontaktanfragen, fetchAll } = data;
  const clock = useClock();
  const today = format(clock, 'yyyy-MM-dd');
  const [filter, setFilter] = useState<'all' | 'today' | 'unassigned'>('all');

  // One shared write path: board, work list, hero and overlay footer.
  const setStatus = (id: string, key: string, prev: string | undefined, msg: string) => {
    setNachbearbeitung(list => list.map(n => n.record_id === id
      ? { ...n, fields: { ...n.fields, status_nachbearbeitung: lookupOption('nachbearbeitung', 'status_nachbearbeitung', key) } } : n));
    LivingAppsService.updateNachbearbeitungEntry(id, { status_nachbearbeitung: key }).catch(() => fetchAll());
    undoToast(msg, () => {
      if (!prev) return;
      setNachbearbeitung(list => list.map(n => n.record_id === id
        ? { ...n, fields: { ...n.fields, status_nachbearbeitung: lookupOption('nachbearbeitung', 'status_nachbearbeitung', prev) } } : n));
      LivingAppsService.updateNachbearbeitungEntry(id, { status_nachbearbeitung: prev }).catch(() => fetchAll());
    });
  };
  const advance = (r: { record_id: string; fields: { status_nachbearbeitung?: { key: string } } }) => {
    const cur = lookupKey(r.fields.status_nachbearbeitung);
    const next = cur ? NEXT[cur] : undefined;
    if (!cur || !next) return;
    setStatus(r.record_id, next, cur, tx`Status: ${lookupOption('nachbearbeitung', 'status_nachbearbeitung', next).label}`);
  };

  const crud = useEntityCrud(data, {
    footer: top => {
      if (top.type !== 'nachbearbeitung') return undefined;
      const next = NEXT[lookupKey(top.record.fields.status_nachbearbeitung) ?? ''];
      if (!next) return undefined;
      return { label: tx`Weiter: ${lookupOption('nachbearbeitung', 'status_nachbearbeitung', next).label}`, onClick: () => advance(top.record) };
    },
  });
  const items: EnrichedNachbearbeitung[] = crud.enriched.nachbearbeitung;

  const columns = useMemo<KanbanColumn[]>(
    () => (LOOKUP_OPTIONS['nachbearbeitung']?.['status_nachbearbeitung'] ?? []).map(o => ({ key: o.key, label: o.label })),
    [],
  );

  const dayOf = (r: EnrichedNachbearbeitung) => (r.fields.datum_nachbearbeitung ?? '').slice(0, 10);
  const isOpen = (r: EnrichedNachbearbeitung) => lookupKey(r.fields.status_nachbearbeitung) !== 'abgeschlossen';
  const overdue = items.filter(r => isOpen(r) && dayOf(r) && dayOf(r) < today)
    .sort((a, b) => dayOf(a).localeCompare(dayOf(b)));
  const todays = items.filter(r => isOpen(r) && dayOf(r) === today);
  const unassigned = items.filter(r => isOpen(r) && !r.fields.verantwortlich);
  const dueList = items.filter(r => isOpen(r) && dayOf(r) && dayOf(r) <= today)
    .sort((a, b) => dayOf(a).localeCompare(dayOf(b)));
  const notContacted = kontaktanfragen.filter(k => !k.fields.kontaktiert);

  const shown = items.filter(r =>
    filter === 'today' ? dayOf(r) === today : filter === 'unassigned' ? isOpen(r) && !r.fields.verantwortlich : true);

  const toneFor = (r: EnrichedNachbearbeitung): KanbanTone => {
    const s = lookupKey(r.fields.status_nachbearbeitung);
    if (s === 'abgeschlossen') return 'default';
    if (s === 'in_bearbeitung') return 'primary';
    return 'warning';
  };
  const cards: KanbanCard[] = shown
    .slice().sort((a, b) => (a.fields.datum_nachbearbeitung ?? '').localeCompare(b.fields.datum_nachbearbeitung ?? ''))
    .map(r => ({
      id: `nachbearbeitung:${r.record_id}`,
      column: lookupKey(r.fields.status_nachbearbeitung) ?? columns[0]?.key ?? '',
      title: r.kontaktanfrage_refName || r.fields.art_nachbearbeitung?.label || '—',
      subtitle: [r.fields.art_nachbearbeitung?.label, r.fields.datum_nachbearbeitung ? formatDate(r.fields.datum_nachbearbeitung) : null, r.fields.verantwortlich].filter(Boolean).join(' · '),
      tone: toneFor(r),
    }));

  const moveCard = (cardId: string, newColumn: string) => {
    const id = cardId.split(':')[1];
    const rec = items.find(r => r.record_id === id);
    if (!rec) return;
    const prev = lookupKey(rec.fields.status_nachbearbeitung);
    if (prev === newColumn) return;
    setStatus(id, newColumn, prev, tx`Status: ${lookupOption('nachbearbeitung', 'status_nachbearbeitung', newColumn).label}`);
  };

  const nameOf = (r: EnrichedNachbearbeitung) => r.kontaktanfrage_refName || r.fields.art_nachbearbeitung?.label || '—';

  const markContacted = (id: string, name: string) => {
    setKontaktanfragen(list => list.map(k => k.record_id === id ? { ...k, fields: { ...k.fields, kontaktiert: true } } : k));
    LivingAppsService.updateKontaktanfragenEntry(id, { kontaktiert: true }).catch(() => fetchAll());
    undoToast(tx`${name} — als kontaktiert markiert`, () => {
      setKontaktanfragen(list => list.map(k => k.record_id === id ? { ...k, fields: { ...k.fields, kontaktiert: false } } : k));
      LivingAppsService.updateKontaktanfragenEntry(id, { kontaktiert: false }).catch(() => fetchAll());
    });
  };

  let context: string;
  if (overdue.length > 0) context = tx`${namen(overdue.map(nameOf))} wartet schon länger auf Nachbearbeitung.`;
  else if (todays.length > 0) context = tx`Heute stehen ${namen(todays.map(nameOf))} an.`;
  else if (notContacted.length > 0) context = tx`Noch nicht kontaktiert: ${namen(notContacted.map(k => k.fields.name ?? ''))}.`;
  else context = tx`Alles erledigt — keine offenen Nachbearbeitungen.`;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
        </div>
        {crud.nachbearbeitung.canWrite && (
          <Button onClick={() => crud.nachbearbeitung.openCreate({ status_nachbearbeitung: 'offen', datum_nachbearbeitung: format(clock, "yyyy-MM-dd'T'HH:mm") })}>
            <IconPlus size={16} className="shrink-0" />
            <span>{tx('Neue Nachbearbeitung')}</span>
          </Button>
        )}
      </div>

      <DashboardGrid
        variant="wide"
        hero={overdue.length > 0 && (
          <HeroBanner
            icon={<IconAlertTriangle size={18} />}
            action={{ label: tx('Bearbeitung starten'), onClick: () => advance(overdue[0]) }}
          >
            <b>{namen(overdue.map(nameOf))}</b> {tx('überfällig')} — {tx('fällig war')} {formatDate(overdue[0].fields.datum_nachbearbeitung)}.
          </HeroBanner>
        )}
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Heute')} value={todays.length}
              onClick={() => setFilter(f => f === 'today' ? 'all' : 'today')} active={filter === 'today'}
            />
            <StatStripItem
              title={tx('Ohne Verantwortliche')} value={unassigned.length}
              tone={unassigned.length > 0 ? 'warning' : 'default'}
              onClick={() => setFilter(f => f === 'unassigned' ? 'all' : 'unassigned')} active={filter === 'unassigned'}
            />
          </StatStrip>
        }
        primary={
          <KanbanWidget
            cards={cards}
            columns={columns}
            defaultCollapsed={['abgeschlossen']}
            onCardClick={card => {
              const rec = items.find(r => r.record_id === card.id.split(':')[1]);
              if (rec) crud.nachbearbeitung.openDetail(rec);
            }}
            onCardMove={moveCard}
            onAddCard={crud.nachbearbeitung.canWrite ? (column => crud.nachbearbeitung.openCreate({ status_nachbearbeitung: column })) : undefined}
          />
        }
        aside={
          <>
            <WorkList
              title={tx('Fällig & überfällig')}
              items={dueList.map(r => ({
                id: r.record_id,
                title: nameOf(r),
                secondLine: <>
                  <span className={dayOf(r) < today ? 'font-medium text-destructive' : 'font-medium text-amber-600'}>
                    {dayOf(r) < today ? tx('Überfällig') : tx('Heute')}
                  </span>
                  <span className="text-muted-foreground"> · {formatDate(r.fields.datum_nachbearbeitung)}</span>
                </>,
                action: NEXT[lookupKey(r.fields.status_nachbearbeitung) ?? '']
                  ? { label: tx('Weiter'), onClick: () => advance(r) } : undefined,
              }))}
              onItemClick={id => { const r = items.find(x => x.record_id === id); if (r) crud.nachbearbeitung.openDetail(r); }}
              empty={{ text: tx('Nichts fällig — alles im Zeitplan.') }}
            />
            <WorkList
              title={tx('Noch nicht kontaktiert')}
              items={notContacted.map(k => ({
                id: k.record_id,
                title: k.fields.name ?? '—',
                secondLine: <span className="text-muted-foreground">{k.fields.email}</span>,
                action: { label: tx('Kontaktiert'), onClick: () => markContacted(k.record_id, k.fields.name ?? '') },
              }))}
              onItemClick={id => { const k = kontaktanfragen.find(x => x.record_id === id); if (k) crud.kontaktanfragen.openDetail(k); }}
              empty={{
                text: tx('Alle Anfragen sind kontaktiert.'),
                action: crud.kontaktanfragen.canWrite ? { label: tx('Neue Anfrage'), onClick: () => crud.kontaktanfragen.openCreate({}) } : undefined,
              }}
            />
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
