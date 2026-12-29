"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Layers, AlertTriangle, Plus, Pencil, Trash2, X } from "lucide-react";

type Prestazione = { id: string; titolo: string; descrizione: string | null; dirittoChiamata: number; tariffaOraria: number | null; emergenza: boolean; attiva: boolean };
type Form = { id: string; titolo: string; descrizione: string; dirittoChiamata: string; tariffaOraria: string; emergenza: boolean; attiva: boolean };
const vuoto: Form = { id: "", titolo: "", descrizione: "", dirittoChiamata: "", tariffaOraria: "", emergenza: false, attiva: true };
const euro = (n: number) => `€ ${n.toFixed(2).replace(".", ",")}`;

export default function ListinoPage() {
  const [elenco, setElenco] = useState<Prestazione[]>([]);
  const [caricamento, setCaricamento] = useState(true);
  const [form, setForm] = useState<Form | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);

  const carica = useCallback(async () => {
    const r = await fetch("/api/listino-prestazioni", { cache: "no-store" }).catch(() => null);
    if (r?.ok) setElenco((await r.json()).prestazioni || []);
    setCaricamento(false);
  }, []);
  useEffect(() => { carica(); }, [carica]);

  const salva = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSalvo(true); setErrore(null);
    const r = await fetch("/api/listino-prestazioni", { method: form.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setSalvo(false);
    if (!r.ok) { setErrore((await r.json().catch(() => ({}))).error || "Non sono riuscito a salvare"); return; }
    setForm(null); carica();
  };
  const elimina = async (p: Prestazione) => {
    if (!confirm(`Togliere «${p.titolo}» dal listino?`)) return;
    await fetch(`/api/listino-prestazioni?id=${p.id}`, { method: "DELETE" });
    carica();
  };
  const campo = "w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-400";

  return (
    <div className="space-y-5">
      <div className="pb-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2.5">
            <Layers className="w-6 h-6 text-indigo-600 shrink-0" /> Listino
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">I tuoi servizi con il costo della chiamata e la tariffa all&apos;ora.</p>
        </div>
        <button type="button" onClick={() => { setErrore(null); setForm({ ...vuoto }); }} className="min-h-[44px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5">
          <Plus className="w-4 h-4" /> Aggiungi servizio
        </button>
      </div>

      {caricamento ? (
        <p className="text-sm text-slate-500">Caricamento…</p>
      ) : elenco.length === 0 ? (
        <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500">
          <Layers className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-semibold">Il listino è ancora vuoto</p>
          <p className="text-xs text-slate-400 mt-1">Premi «Aggiungi servizio» per inserire il primo.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {elenco.map((p) => (
            <div key={p.id} className={`p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3 min-w-0 ${p.attiva ? "" : "opacity-60"}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900">{p.titolo}</h3>
                  {p.descrizione && <p className="text-xs text-slate-500 mt-1">{p.descrizione}</p>}
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  {p.emergenza && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Emergenza</span>
                  )}
                  {!p.attiva && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">Nascosto</span>}
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
                <span className="font-semibold text-slate-700">Chiamata: {euro(p.dirittoChiamata)}</span>
                <span className="text-indigo-600 font-bold">{p.tariffaOraria != null ? `${euro(p.tariffaOraria)} all'ora` : "Compreso nel prezzo"}</span>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => { setErrore(null); setForm({ id: p.id, titolo: p.titolo, descrizione: p.descrizione || "", dirittoChiamata: String(p.dirittoChiamata), tariffaOraria: p.tariffaOraria != null ? String(p.tariffaOraria) : "", emergenza: p.emergenza, attiva: p.attiva }); }} className="flex-1 min-h-[44px] rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 flex items-center justify-center gap-1.5 hover:bg-slate-50">
                  <Pencil className="w-4 h-4" /> Modifica
                </button>
                <button type="button" onClick={() => elimina(p)} aria-label={`Elimina ${p.titolo}`} className="min-w-[44px] min-h-[44px] rounded-xl border border-red-200 text-red-600 flex items-center justify-center hover:bg-red-50"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {form && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setForm(null)}>
          <form onSubmit={salva} onClick={(e) => e.stopPropagation()} className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl p-5 space-y-3 max-h-[92vh] overflow-y-auto pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-lg">{form.id ? "Modifica servizio" : "Nuovo servizio"}</h3>
              <button type="button" onClick={() => setForm(null)} aria-label="Chiudi" className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"><X className="w-5 h-5" /></button>
            </div>
            <label className="block text-xs font-semibold text-slate-600">Nome del servizio *
              <input className={`${campo} mt-1`} value={form.titolo} onChange={(e) => setForm({ ...form, titolo: e.target.value })} required />
            </label>
            <label className="block text-xs font-semibold text-slate-600">Descrizione
              <textarea className={`${campo} mt-1`} rows={3} value={form.descrizione} onChange={(e) => setForm({ ...form, descrizione: e.target.value })} />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-slate-600">Costo della chiamata (€)
                <input className={`${campo} mt-1`} inputMode="decimal" value={form.dirittoChiamata} placeholder="80" onChange={(e) => setForm({ ...form, dirittoChiamata: e.target.value })} />
              </label>
              <label className="block text-xs font-semibold text-slate-600">Tariffa all&apos;ora (€)
                <input className={`${campo} mt-1`} inputMode="decimal" value={form.tariffaOraria} placeholder="vuoto = compreso" onChange={(e) => setForm({ ...form, tariffaOraria: e.target.value })} />
              </label>
            </div>
            <label className="flex items-center gap-3 min-h-[44px] text-sm text-slate-700"><input type="checkbox" className="w-5 h-5" checked={form.emergenza} onChange={(e) => setForm({ ...form, emergenza: e.target.checked })} /> È un servizio di emergenza</label>
            <label className="flex items-center gap-3 min-h-[44px] text-sm text-slate-700"><input type="checkbox" className="w-5 h-5" checked={form.attiva} onChange={(e) => setForm({ ...form, attiva: e.target.checked })} /> Mostralo nel listino</label>
            {errore && <p className="text-sm text-red-600">{errore}</p>}
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setForm(null)} className="flex-1 min-h-[44px] rounded-xl border border-slate-200 text-sm font-semibold text-slate-700">Annulla</button>
              <button type="submit" disabled={salvo} className="flex-1 min-h-[44px] rounded-xl bg-indigo-600 text-white text-sm font-semibold disabled:opacity-60">{salvo ? "Salvo…" : "Salva"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
