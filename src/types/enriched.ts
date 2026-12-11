import type { Nachbearbeitung } from './app';

export type EnrichedNachbearbeitung = Nachbearbeitung & {
  kontaktanfrage_refName: string;
};
