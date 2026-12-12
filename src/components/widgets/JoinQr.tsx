/**
 * widgets/JoinQr.tsx — the plan's public pages as BOUND QR codes and links.
 *
 * @since 2026-11-26 (a QR view asked for its page by an entity the page has no link to and
 *        read „noch nicht veröffentlicht“ over a published page)
 *
 * GENERATED FROM THE PLAN — one component and one hook per public page, already tied to
 * its page. Place it; never name an entity or a slug, never call PublicPageQr or
 * usePublicPageLink yourself for a page listed here:
 *   <KontaktanfrageEintragenQr size="34vh" />   → #/public/kontaktanfrage-eintragen (one link for everybody)
 *   <EintragenQr size="34vh" />   → #/public/eintragen (one link for everybody)
 * Every component takes the QR's own props (size, showLink, linkClassName …).
 */
import { PublicPageQr, usePublicPageLink, type PublicPageQrProps } from '@/components/widgets/PublicPageQr';

type QrProps = Omit<PublicPageQrProps, 'entity' | 'recordId' | 'page'>;
type ForRecord = QrProps & { recordId: string | null | undefined };

/** „kontaktanfrage-eintragen“ — one link for everybody — Interessierte tragen ihren Namen, ihre E-Mail-Adresse und ihr Anliegen ein. Die Anfrage landet direkt im Kontaktmanagement. */
export function KontaktanfrageEintragenQr(qr: QrProps) {
  return <PublicPageQr entity="" recordId={null} page="kontaktanfrage-eintragen" {...qr} />;
}
export function useKontaktanfrageEintragenLink() {
  return usePublicPageLink('', null, 'kontaktanfrage-eintragen');
}

/** „eintragen“ — one link for everybody — Trag dich ein */
export function EintragenQr(qr: QrProps) {
  return <PublicPageQr entity="" recordId={null} page="eintragen" {...qr} />;
}
export function useEintragenLink() {
  return usePublicPageLink('', null, 'eintragen');
}
