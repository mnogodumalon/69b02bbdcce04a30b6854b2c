/**
 * Nachbearbeitung abschließen — 3-Schritt-Wizard.
 * Steps: 1) Offene Nachbearbeitung wählen → 2) Ergebnis notieren → 3) Prüfen & abschließen.
 * Reads: nachbearbeitung (nur offen / in Bearbeitung), kontaktanfragen (Name über ctx.ref).
 * Writes: nachbearbeitung (Status abgeschlossen, Bemerkungen, Verantwortlich), kontaktanfragen (kontaktiert = true, optional).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { format, parseISO } from 'date-fns';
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
  fieldLookup,
  fieldDate,
  fieldRef,
} from '@/lib/journey';
import type { PlanStep } from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { tx } from '@/i18n';

const OPEN_STATES = ['offen', 'in_bearbeitung'];

export default function NachbearbeitungAbschliessenPage() {
  const [step, setStep] = useState(1);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [markContacted, setMarkContacted] = useState(true);

  const nachbearbeitungen = useRecordSearch(servicePort, 'nachbearbeitung', {
    searchFields: ['verantwortlich'],
    filter: "r.v_status_nachbearbeitung in ['offen', 'in_bearbeitung']",
    where: r => OPEN_STATES.includes(fieldLookup(r, 'status_nachbearbeitung')?.key ?? ''),
    toItem: (n, ctx) => {
      const datum = fieldDate(n, 'datum_nachbearbeitung');
      const art = fieldLookup(n, 'art_nachbearbeitung')?.label;
      const wer = fieldText(n, 'verantwortlich');
      const parts = [datum ? format(parseISO(datum), 'dd.MM.yyyy HH:mm') : '', art ?? '', wer].filter(Boolean);
      const status = fieldLookup(n, 'status_nachbearbeitung');
      return {
        id: n.id,
        title: ctx.ref('kontaktanfrage_ref') ?? tx('Ohne Kontaktanfrage'),
        subtitle: parts.join(' · '),
        status: status ?? undefined,
      };
    },
  });

  const ergebnis = useStepForm('nachbearbeitung', {
    fields: ['bemerkungen', 'verantwortlich'],
    steps: { bemerkungen: 2, verantwortlich: 2 },
  });

  const picked = pickedId ? nachbearbeitungen.recordOf(pickedId) : undefined;
  const kontaktId = picked ? fieldRef(picked, 'kontaktanfrage_ref') : null;
  const kontaktName = picked ? nachbearbeitungen.refLabel(picked, 'kontaktanfrage_ref') : undefined;

  const plan: PlanStep[] = [
    {
      key: 'nachbearbeitung',
      entity: 'nachbearbeitung',
      form: ergebnis,
      updates: pickedId ?? undefined,
      values: { status_nachbearbeitung: 'abgeschlossen' },
      primary: true,
    },
    ...(markContacted && kontaktId
      ? [
          {
            key: 'kontaktanfrage',
            entity: 'kontaktanfragen' as const,
            updates: kontaktId,
            values: { kontaktiert: true },
            needs: ['nachbearbeitung'],
          },
        ]
      : []),
  ];
  const submit = useJourneySubmit(servicePort, plan, { draftKey: 'nachbearbeitung-abschliessen' });

  const pick = (id: string) => {
    const rec = nachbearbeitungen.recordOf(id);
    setPickedId(id);
    ergebnis.set('bemerkungen', rec ? fieldText(rec, 'bemerkungen') : '');
    ergebnis.set('verantwortlich', rec ? fieldText(rec, 'verantwortlich') : '');
    setStep(2);
  };

  return (
    <IntentWizardShell
      title={tx('Nachbearbeitung abschließen')}
      currentStep={step}
      onStepChange={setStep}
      loading={nachbearbeitungen.select.loading}
      forms={[ergebnis]}
      draftKey="nachbearbeitung-abschliessen"
      intro={{
        description: tx('Eine offene Nachbearbeitung abschließen und die Kontaktanfrage als kontaktiert markieren.'),
        needs: [tx('Die offene Nachbearbeitung'), tx('Das Ergebnis in ein paar Worten')],
      }}
    >
      <WizardStep label={tx('Nachbearbeitung')} description={tx('Welche offene Nachbearbeitung schließt du ab?')}>
        <EntitySelectStep
          {...nachbearbeitungen.select}
          selectedId={pickedId}
          onSelect={pick}
          create={false}
          searchPlaceholder={tx('Nach verantwortlicher Person suchen …')}
          emptyText={tx('Keine offene Nachbearbeitung vorhanden. Neue Nachbearbeitungen legst du über „Nachbearbeitung planen“ an.')}
        />
      </WizardStep>

      <WizardStep label={tx('Ergebnis')} description={tx('Halte fest, wie die Nachbearbeitung ausgegangen ist.')}>
        {pickedId ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {tx`Nachbearbeitung zu: ${kontaktName ?? tx('Kontaktanfrage')}`}
            </p>
            <Bound form={ergebnis} name="bemerkungen" rows={4} />
            <Bound form={ergebnis} name="verantwortlich" />
            <label className="flex items-start gap-3 rounded-xl border border-border bg-card p-3 min-h-11 cursor-pointer">
              <Checkbox
                checked={markContacted}
                onCheckedChange={c => setMarkContacted(c === true)}
                className="mt-0.5"
              />
              <span className="text-sm text-foreground">{tx('Kontaktanfrage als kontaktiert markieren')}</span>
            </label>
            <StepNav
              onBack={() => setStep(1)}
              onNext={() => ergebnis.validate(['bemerkungen', 'verantwortlich'])}
              nextStepLabel={tx('Prüfen')}
            />
          </div>
        ) : (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
          </StepNav>
        )}
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!submit.done && (
          <SummaryStep
            forms={[ergebnis]}
            submit={submit}
            items={[
              {
                key: '_nachbearbeitung',
                label: tx('Nachbearbeitung'),
                value: kontaktName ?? tx('Ohne Kontaktanfrage'),
                step: 1,
                keys: ['_recordId'],
              },
              { key: '_status', label: tx('Neuer Status'), value: tx('Abgeschlossen') },
              {
                key: '_kontaktiert',
                label: tx('Kontaktanfrage'),
                value: markContacted && kontaktId ? tx('Wird als kontaktiert markiert') : tx('Bleibt unverändert'),
              },
            ]}
            whatHappensNext={tx('Die Nachbearbeitung gilt danach als abgeschlossen und erscheint nicht mehr in der Auswahl.')}
          />
        )}
      </WizardStep>

      {submit.result && (
        <SuccessStep
          result={submit.result}
          forms={[ergebnis]}
          submit={submit}
          title={tx('Nachbearbeitung abgeschlossen')}
          next={[
            { label: tx('Nachbearbeitung planen'), href: '#/intents/nachbearbeitung-planen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
          actions={{ copy: false, print: false }}
        />
      )}
    </IntentWizardShell>
  );
}
