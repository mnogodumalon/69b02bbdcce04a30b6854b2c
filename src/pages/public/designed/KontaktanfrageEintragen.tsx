// Generated from the plan — the page „kontaktanfrage-eintragen“: its workings are the hook, its look the block list.
import { DesignedPage, type BlockDrawers } from '@/components/public/DesignedPage';
import { DesignedEntry } from '@/components/public/DesignedEntry';
import { PAGE_BLOCKS } from '@/config/designs';
import { useKontaktanfrageEintragenPage } from '@/lib/journey/pages/KontaktanfrageEintragen';

// the drawers of the block types this page has — nothing else is loaded with it
const DRAW = { entry: DesignedEntry } as unknown as BlockDrawers;

export default function KontaktanfrageEintragen() {
  return <DesignedPage slug="kontaktanfrage-eintragen" blocks={PAGE_BLOCKS['kontaktanfrage-eintragen']} page={useKontaktanfrageEintragenPage()} draw={DRAW} />;
}
