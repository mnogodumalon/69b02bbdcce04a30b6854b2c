/**
 * Nachbearbeitung planen — 3-Schritt-Wizard.
 * Steps: 1) Kontaktanfrage wählen → 2) Details der Nachbearbeitung → 3) Prüfen & anlegen (optional Anfrage als kontaktiert markieren).
 * Reads: kontaktanfragen (useRecordSearch). Writes: nachbearbeitung (create), kontaktanfragen (update kontaktiert, optional).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useMemo, useState } from 'react';
import { IconMessage2 } from '@tabler/icons-react';
import { Checkbox } from '@/components/ui/checkbox';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import {
  useStepForm,
  useJourneySubmit,
  useRecordSearch,
  fieldText,
  nowIso,
} from '@/lib/journey';
import type { PlanStep } from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { tx } from '@/i18n';

const DRAFT_KEY = 'nachbearbeitung-planen';

export default function NachbearbeitungPlanenPage() {
  const [step, setStep] = useState(1);
  const [markContacted, setMarkContacted] = useState(false);

  const anfragen = useRecordSearch(servicePort, 'kontaktanfragen', {
    searchFields: ['name', 'email'],
    toItem: a => {
      const done = a.fields.kontaktiert === true;
      return {
        id: a.id,
        title: fieldText(a, 'name'),
        subtitle: [fieldText(a, 'email'), fieldText(a, 'konkretes_anliegen')].filter(Boolean).join(' · '),
        status: done
          ? { key: 'kontaktiert', label: tx('Kontaktiert') }
          : { key: 'offen', label: tx('Noch nicht kontaktiert') },
      };
    },
  });

  // unkontaktierte Anfragen zuerst
  const sortedItems = useMemo(
    () =>
      [...anfragen.select.items].sort((a, b) => {
        const ka = a.status?.key === 'kontaktiert' ? 1 : 0;
        const kb = b.status?.key === 'kontaktiert' ? 1 : 0;
        return ka - kb;
      }),
    [anfragen.select.items],
  );

  const f = useStepForm('nachbearbeitung', {
    fields: [
      'kontaktanfrage_ref',
      'datum_nachbearbeitung',
      'art_nachbearbeitung',
      'status_nachbearbeitung',
      'verantwortlich',
      'bemerkungen',
    ],
    steps: {
      kontaktanfrage_ref: 1,
      datum_nachbearbeitung: 2,
      art_nachbearbeitung: 2,
      status_nachbearbeitung: 2,
      verantwortlich: 2,
      bemerkungen: 2,
    },
    initial: { status_nachbearbeitung: 'offen', datum_nachbearbeitung: nowIso() },
  });

  const anfrageId = (f.get('kontaktanfrage_ref') as string | null) ?? null;
  const anfrage = anfrageId ? anfragen.recordOf(anfrageId) : undefined;
  const alreadyContacted = anfrage?.fields.kontaktiert === true;

  const plan: PlanStep[] = [
    { key: 'nachbearbeitung', entity: 'nachbearbeitung', form: f, primary: true },
  ];
  if (markContacted && anfrageId && !alreadyContacted) {
    plan.push({
      key: 'kontaktiert',
      label: tx('Anfrage als kontaktiert markieren'),
      entity: 'kontaktanfragen',
      updates: anfrageId,
      values: { kontaktiert: true },
      needs: ['nachbearbeitung'],
    });
  }
  const submit = useJourneySubmit(servicePort, plan, { draftKey: DRAFT_KEY });

  const reviewItems = anfrageId && !alreadyContacted
    ? [{
        key: 'markContacted',
        label: tx('Anfrage als kontaktiert markieren'),
        value: markContacted ? tx('Ja') : tx('Nein'),
      }]
    : [];

  return (
    <IntentWizardShell
      title={tx('Nachbearbeitung planen')}
      currentStep={step}
      onStepChange={setStep}
      forms={[f]}
      draftKey={DRAFT_KEY}
      intro={{
        description: tx('Plane die Nachbearbeitung zu einer Kontaktanfrage.'),
        needs: [tx('Name oder E-Mail der Anfrage'), tx('Termin und Art der Nachbearbeitung')],
      }}
    >
      <WizardStep label={tx('Anfrage')} heading={tx('Kontaktanfrage wählen')} description={tx('Zu welcher Anfrage planst du eine Nachbearbeitung?')}>
        <EntitySelectStep
          {...anfragen.select}
          items={sortedItems}
          selectedId={anfrageId}
          searchPlaceholder={tx('Name oder E-Mail suchen …')}
          emptyText={tx('Keine Kontaktanfrage gefunden.')}
          onSelect={id => {
            f.set('kontaktanfrage_ref', id, anfragen.labelOf(id));
            setMarkContacted(anfragen.recordOf(id)?.fields.kontaktiert !== true);
            setStep(2);
          }}
        />
      </WizardStep>

      <WizardStep label={tx('Details')} description={tx('Wann, wie und durch wen wird nachbearbeitet?')} needs={['kontaktanfrage_ref']}>
        <div className="space-y-4">
          {anfrage && (
            <div className="flex items-start gap-3 overflow-hidden rounded-xl border border-border bg-muted p-3">
              <IconMessage2 size={18} className="mt-0.5 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{fieldText(anfrage, 'name')}</p>
                <p className="truncate text-xs text-muted-foreground">{fieldText(anfrage, 'email')}</p>
                {fieldText(anfrage, 'konkretes_anliegen') && (
                  <p className="mt-1 line-clamp-3 text-sm text-foreground">{fieldText(anfrage, 'konkretes_anliegen')}</p>
                )}
              </div>
            </div>
          )}
          <Bound form={f} name="datum_nachbearbeitung" />
          <Bound form={f} name="art_nachbearbeitung" />
          <Bound form={f} name="status_nachbearbeitung" />
          <Bound form={f} name="verantwortlich" />
          <Bound form={f} name="bemerkungen" rows={3} />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => f.validate(['datum_nachbearbeitung', 'art_nachbearbeitung', 'status_nachbearbeitung', 'verantwortlich', 'bemerkungen'])}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!submit.done && (
          <SummaryStep
            forms={[f]}
            submit={submit}
            items={reviewItems}
            whatHappensNext={tx('Die Nachbearbeitung wird angelegt und mit der Kontaktanfrage verknüpft.')}
          >
            {anfrageId && !alreadyContacted && (
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-card p-3">
                <Checkbox
                  id="mark-contacted"
                  checked={markContacted}
                  onCheckedChange={c => setMarkContacted(c === true)}
                />
                <span className="text-sm text-foreground">{tx('Anfrage als kontaktiert markieren')}</span>
              </label>
            )}
          </SummaryStep>
        )}
      </WizardStep>

      {submit.result && (
        <SuccessStep
          result={submit.result}
          forms={[f]}
          submit={submit}
          title={tx('Nachbearbeitung angelegt')}
          next={[
            { label: tx('Nachbearbeitung abschließen'), href: '#/intents/nachbearbeitung-abschliessen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
