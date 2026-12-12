import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { PublicShell } from '@/components/PublicShell';
import { Button } from '@/components/ui/button';
import { Bound } from '@/components/blocks/Bound';
import { FieldErrorSummary } from '@/components/blocks/FieldErrorSummary';
import { SuccessCard } from '@/components/blocks/SuccessStep';
import { useStepForm, useJourneySubmit } from '@/lib/journey';
import { createPublicPort } from '@/lib/journey/publicPort';
import {
  loadPublicPagesConfig, prepareChallenge,
  type PublicPagesConfig, type PublicPageConfig,
} from '@/lib/publicClient';
import { tx } from '@/i18n';

const SLUG = 'eintragen';
const DRAFT_KEY = 'eintragen';

function EintragenForm({ cfg, page }: { cfg: PublicPagesConfig; page: PublicPageConfig }) {
  const port = useMemo(() => createPublicPort(cfg, page), [cfg, page]);
  const f = useStepForm('kontaktanfragen', {
    fields: ['name', 'email', 'konkretes_anliegen'],
    required: { name: true, email: true, konkretes_anliegen: false },
    autoComplete: true,
  });
  const submit = useJourneySubmit(
    port,
    [{ key: 'anfrage', entity: 'kontaktanfragen', form: f, primary: true }],
    { draftKey: DRAFT_KEY },
  );

  const appId = page.endpoints?.find(e => e.op === 'create')?.app_id;
  const warmUp = () => {
    if (appId) prepareChallenge(cfg, page, 'POST', `/apps/${appId}/records`);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submit.submitting) return;
    if (!f.validate()) return;
    await submit.run();
  };

  const restart = () => {
    submit.reset();
    f.reset();
  };

  if (submit.result) {
    return (
      <div data-journey-success="">
        <SuccessCard
          heading={tx('Danke für deinen Eintrag!')}
          rows={[
            { key: 'name', label: tx('Name'), value: String(f.get('name') ?? '') },
            { key: 'email', label: tx('E-Mail-Adresse'), value: String(f.get('email') ?? '') },
          ]}
          hint={tx('Das Team hat deine Angaben erhalten und meldet sich bei dir.')}
          actions={
            <Button type="button" variant="outline" className="min-h-11" data-journey-again="" onClick={restart}>
              {tx('Weiteren Eintrag erfassen')}
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} onFocusCapture={warmUp} noValidate className="space-y-5">
      <Bound form={f} name="name" placeholder={tx('Dein Name')} />
      <Bound form={f} name="email" placeholder={tx('name@beispiel.de')} />
      <Bound
        form={f}
        name="konkretes_anliegen"
        rows={4}
        hint={tx('Optional – worum geht es dir?')}
        placeholder={tx('Schreib uns kurz, was du möchtest')}
      />
      <FieldErrorSummary forms={[f]} />
      {submit.error && (
        <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm">
          <p className="font-medium">{tx('Das hat leider nicht geklappt.')}</p>
          <p className="text-muted-foreground">
            {submit.offline
              ? tx('Keine Verbindung — deine Eingaben sind gesichert.')
              : tx('Deine Eingaben sind noch da. Bitte versuch es gleich noch einmal.')}
          </p>
        </div>
      )}
      <Button type="submit" className="w-full min-h-11" disabled={submit.submitting}>
        {submit.submitting ? tx('Wird gesendet …') : submit.error ? tx('Erneut versuchen') : tx('Eintragen')}
      </Button>
    </form>
  );
}

export default function Eintragen() {
  const [cfg, setCfg] = useState<PublicPagesConfig | null>(null);
  const [page, setPage] = useState<PublicPageConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPublicPagesConfig(SLUG)
      .then(c => {
        setCfg(c);
        setPage(c?.pages[SLUG] ?? null);
      })
      .catch(() => {
        setCfg(null);
        setPage(null);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !cfg || !page) {
    return <PublicShell loading={loading} unavailable={!loading} />;
  }

  return (
    <PublicShell
      title={tx('Trag dich ein')}
      description={tx('Hinterlass uns deinen Namen und deine E-Mail-Adresse – wir melden uns bei dir.')}
    >
      <EintragenForm cfg={cfg} page={page} />
    </PublicShell>
  );
}
