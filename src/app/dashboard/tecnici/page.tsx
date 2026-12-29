"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Users, Phone, MapPin, Truck, Plus, Pencil, Trash2, X } from "lucide-react";

type Tecnico = { lavoriAperti?: number; id: string; nome: string; ruolo: string | null; telefono: string | null; mezzo: string | null; zona: string | null; stato: string };
const vuoto = { id: "", nome: "", ruolo: "", telefono: "", mezzo: "", zona: "", stato: "DISPONIBILE" };
const STATI: Record<string, { testo: string; classe: string }> = {
  DISPONIBILE: { testo: "Disponibile", classe: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  IN_INTERVENTO: { testo: "In intervento", classe: "bg-blue-50 text-blue-700 border-blue-200" },
  REPERIBILE: { testo: "Reperibile", classe: "bg-amber-50 text-amber-700 border-amber-200" },
  NON_ATTIVO: { testo: "Non attivo", classe: "bg-slate-100 text-slate-500 border-slate-200" },
};

export default function TecniciPage() {
  const [elenco, setElenco] = useState<Tecnico[]>([]);
  const [caricamento, setCaricamento] = useState(true);
  const [form, setForm] = useState<typeof vuoto | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);

  const carica = useCallback(async () => {
    const r = await fetch("/api/tecnici", { cache: "no-store" }).catch(() => null);
    if (r?.ok) setElenco((await r.json()).tecnici || []);
    setCaricamento(false);
  }, []);
  useEffect(() => { carica(); }, [carica]);

  const salva = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSalvo(true); setErrore(null);
    const r = await fetch("/api/tecnici", { method: form.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setSalvo(false);
    if (!r.ok) { setErrore((await r.json().catch(() => ({}))).error || "Non sono riuscito a salvare"); return; }
    setForm(null); carica();
  };
  const elimina = async (t: Tecnico) => {
    if (!confirm(`Togliere ${t.nome} dalla squadra?`)) return;
    await fetch(`/api/tecnici?id=${t.id}`, { method: "DELETE" });
    carica();
  };
  const campo = "w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-400";

  return (
    <div className="space-y-5">
      <div className="pb-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2.5">
            <Users className="w-6 h-6 text-indigo-600 shrink-0" /> Tecnici
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">La tua squadra: chi è disponibile, il numero, il mezzo e la zona.</p>
        </div>
        <button type="button" onClick={() => { setErrore(null); setForm({ ...vuoto }); }} className="min-h-[44px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5">
          <Plus className="w-4 h-4" /> Aggiungi tecnico
        </button>
      </div>

      {caricamento ? (
        <p className="text-sm text-slate-500">Caricamento…</p>
      ) : elenco.length === 0 ? (
        <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500">
          <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-semibold">Nessun tecnico ancora</p>
          <p className="text-xs text-slate-400 mt-1">Premi «Aggiungi tecnico» per inserire la tua squadra.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {elenco.map((t) => {
            const s = STATI[t.stato] || STATI.DISPONIBILE;
            return (
              <div key={t.id} className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-sm shrink-0">
                    {t.nome.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()}
                  </div>
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${s.classe}`}>{s.testo}</span>
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 truncate">{t.nome}</h3>
                  {t.ruolo && <p className="text-xs text-indigo-600 font-medium">{t.ruolo}</p>}
                </div>
                <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                  {t.telefono && <a href={`tel:${t.telefono}`} className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-slate-400" />{t.telefono}</a>}
                  {t.zona && <p className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-slate-400" />{t.zona}</p>}
                  {t.mezzo && <p className="flex items-center gap-2"><Truck className="w-3.5 h-3.5 text-slate-400" />{t.mezzo}</p>}
                  <p className="flex items-center gap-2 font-semibold text-slate-700">🔧 {t.lavoriAperti ? `${t.lavoriAperti} lavori aperti` : "Nessun lavoro aperto"}</p>
                </div>
                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={() => { setErrore(null); setForm({ id: t.id, nome: t.nome, ruolo: t.ruolo || "", telefono: t.telefono || "", mezzo: t.mezzo || "", zona: t.zona || "", stato: t.stato }); }} className="flex-1 min-h-[44px] rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 flex items-center justify-center gap-1.5 hover:bg-slate-50">
                    <Pencil className="w-4 h-4" /> Modifica
                  </button>
                  <button type="button" onClick={() => elimina(t)} aria-label={`Elimina ${t.nome}`} className="min-w-[44px] min-h-[44px] rounded-xl border border-red-200 text-red-600 flex items-center justify-center hover:bg-red-50">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {form && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setForm(null)}>
          <form onSubmit={salva} onClick={(e) => e.stopPropagation()} className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl p-5 space-y-3 max-h-[92vh] overflow-y-auto pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-lg">{form.id ? "Modifica tecnico" : "Nuovo tecnico"}</h3>
              <button type="button" onClick={() => setForm(null)} aria-label="Chiudi" className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"><X className="w-5 h-5" /></button>
            </div>
            <label className="block text-xs font-semibold text-slate-600">Nome e cognome *
              <input className={`${campo} mt-1`} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} required />
            </label>
            <label className="block text-xs font-semibold text-slate-600">Specialità
              <input className={`${campo} mt-1`} value={form.ruolo} placeholder="es. Impianti elettrici" onChange={(e) => setForm({ ...form, ruolo: e.target.value })} />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-slate-600">Telefono
                <input className={`${campo} mt-1`} type="tel" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
              </label>
              <label className="block text-xs font-semibold text-slate-600">Stato
                <select className={`${campo} mt-1`} value={form.stato} onChange={(e) => setForm({ ...form, stato: e.target.value })}>
                  {Object.entries(STATI).map(([k, v]) => <option key={k} value={k}>{v.testo}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold text-slate-600">Mezzo
                <input className={`${campo} mt-1`} value={form.mezzo} placeholder="es. Fiat Fiorino" onChange={(e) => setForm({ ...form, mezzo: e.target.value })} />
              </label>
              <label className="block text-xs font-semibold text-slate-600">Zona
                <input className={`${campo} mt-1`} value={form.zona} placeholder="es. Nord e centro" onChange={(e) => setForm({ ...form, zona: e.target.value })} />
              </label>
            </div>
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
