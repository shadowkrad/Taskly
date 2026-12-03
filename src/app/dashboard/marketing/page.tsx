import AddonModuleGuard from "@/components/dashboard/AddonModuleGuard";
import MarketingHub from "@/components/marketing/MarketingHub";
import { TAAAAC_ADDONS } from "@/lib/taaaac-client";

export const dynamic = "force-dynamic";

export default function TasklyMarketingPage() {
  return (
    <AddonModuleGuard
      addonId={TAAAAC_ADDONS.MARKETING_1CLICK}
      title="Marketing, Compleanni, Richiami & Studio Grafico AI"
      description="Invia richiami manutenzione, auguri di compleanno con buono sconto, premi fedeltà e locandine AI su WhatsApp."
      icon="📣"
    >
      <MarketingHub settore="tecnico" />
    </AddonModuleGuard>
  );
}
