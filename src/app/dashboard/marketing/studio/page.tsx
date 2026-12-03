import AddonModuleGuard from "@/components/dashboard/AddonModuleGuard";
import { TAAAAC_ADDONS } from "@/lib/taaaac-client";
import StudioGrafico, { type PresetCampagna } from "@/components/marketing/StudioGrafico";
import { Sparkles } from "lucide-react";

export const dynamic = "force-dynamic";

const PRESETS: PresetCampagna[] = [
  { id: "caldaia", nome: "Revisione Caldaia", kicker: "✦ MANUTENZIONE STAGIONALE ✦", titolo: "Controllo Caldaia & Fumi", sottotitolo: "Verifica completa di sicurezza, pulizia bruciatore e bollino blu.", badge: "Solo 79 €", temaAI: "clean modern home heating system maintenance professional technician" },
  { id: "clima", nome: "Sanificazione Clima", kicker: "✦ ARIA PULITA IN CASA ✦", titolo: "Check-up Climatizzatori", sottotitolo: "Igienizzazione filtri antibatterica e controllo gas refrigerante.", badge: "Da 59 €", temaAI: "modern minimalist air conditioning unit in bright clean living room" },
  { id: "pronto", nome: "Pronto Intervento", kicker: "✦ ASSISTENZA RAPIDA ✦", titolo: "Tecnico a Domicilio", sottotitolo: "Interventi rapidi su impianti idraulici, elettrici e termici.", badge: "Uscita Rapida", temaAI: "organized professional technician toolbag on clean workbench" },
  { id: "contratto", nome: "Piano Manutenzione", kicker: "✦ ZERO PENSIERI ✦", titolo: "Abbonamento Annuale", sottotitolo: "Controllo programmato con priorità su tutte le chiamate.", badge: "-15%", temaAI: "modern smart home thermostat glowing warm comfortable home" },
];

export default function TasklyStudioGraficoPage() {
  return (
    <AddonModuleGuard
      addonId={TAAAAC_ADDONS.MARKETING_1CLICK}
      title="Studio Grafico AI per Campagne & Manutenzioni"
      description="Crea locandine, avvisi stagionali, post e storie con il tuo logo, il tuo QR e uno sfondo professionale."
      icon="🎨"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-indigo-600" />
              Studio Grafico AI
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Descrivi il richiamo stagionale o l&apos;offerta tecnica, genera locandina e foto con AI e condividila su WhatsApp o social.
            </p>
          </div>
          <a
            href="/dashboard/marketing"
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition"
          >
            ← Torna alla Cabina Marketing
          </a>
        </div>
        <StudioGrafico settore="tecnico" presets={PRESETS} />
      </div>
    </AddonModuleGuard>
  );
}
