"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { addDays, addWeeks, format, isSameDay, startOfWeek } from "date-fns";
import { it } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import BlocchiOrario, { BlocchiSovrapposti, DettaglioBlocco, useBlocchiVisibili, type Blocco } from "@/components/dashboard/BlocchiOrario";

export interface InterventoCalendario {
  id: string;
  customerName: string;
  serviceType: string;
  address: string;
  status: string;
  urgency: string;
  scheduledAt: string; // ISO
}

const START_HOUR = 7;
const END_HOUR = 20;
const HOUR_HEIGHT = 60;
const DURATA_MIN = 60; // un intervento occupa 1 ora in griglia (non c'è una durata salvata)

export default function CalendarioSettimanaInterventi({
  interventi,
  daPianificare,
}: {
  interventi: InterventoCalendario[];
  daPianificare: number;
}) {
  const [riferimento, setRiferimento] = useState(() => new Date());
  const [blocchi, ricaricaBlocchi] = useBlocchiVisibili();
  const [bloccoAperto, setBloccoAperto] = useState<Blocco | null>(null);
  const inizioSettimana = useMemo(() => startOfWeek(riferimento, { weekStartsOn: 1 }), [riferimento]);
  const giorni = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(inizioSettimana, i)), [inizioSettimana]);
  const ore = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);
  const adesso = new Date();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRiferimento((d) => addWeeks(d, -1))}
            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
            title="Settimana precedente"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setRiferimento(new Date())}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Oggi
          </button>
          <button
            type="button"
            onClick={() => setRiferimento((d) => addWeeks(d, 1))}
            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
            title="Settimana successiva"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="text-sm font-black text-slate-800 capitalize ml-1">
            {format(giorni[0], "d MMM", { locale: it })} – {format(giorni[6], "d MMM yyyy", { locale: it })}
          </span>
        </div>
        <BlocchiOrario
          etichetta="Metti in pausa le richieste"
          spiegazione="Nei giorni e negli orari indicati il sito non accetta nuove richieste di intervento (le emergenze passano sempre)."
          onCambiato={ricaricaBlocchi}
        />
      </div>

      {daPianificare > 0 && (
        <Link
          href="/dashboard/interventi"
          className="block text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2"
        >
          {daPianificare} {daPianificare === 1 ? "richiesta" : "richieste"} ancora da pianificare →
        </Link>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
        <div className="min-w-[760px]">
          <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-slate-200 bg-slate-50">
            <div />
            {giorni.map((g) => (
              <div key={g.toISOString()} className={`p-2 text-center border-l border-slate-200 ${isSameDay(g, adesso) ? "bg-indigo-50" : ""}`}>
                <div className="text-[11px] font-bold text-slate-500 uppercase">{format(g, "EEE", { locale: it })}</div>
                <div className={`text-sm font-black ${isSameDay(g, adesso) ? "text-indigo-700" : "text-slate-800"}`}>{format(g, "d")}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-[56px_repeat(7,1fr)]">
            <div>
              {ore.map((h) => (
                <div key={h} style={{ height: HOUR_HEIGHT }} className="text-[10px] font-bold text-slate-400 text-right pr-2 pt-0.5">
                  {String(h).padStart(2, "0")}:00
                </div>
              ))}
            </div>
            {giorni.map((g) => {
              const delGiorno = interventi.filter((i) => isSameDay(new Date(i.scheduledAt), g));
              return (
                <div key={g.toISOString()} className="relative border-l border-slate-200" style={{ height: HOUR_HEIGHT * ore.length }}>
                  {ore.map((h) => (
                    <div key={h} style={{ height: HOUR_HEIGHT }} className="border-b border-slate-100" />
                  ))}
                  <BlocchiSovrapposti blocchi={blocchi} giorno={g} startHour={START_HOUR} endHour={END_HOUR} hourHeight={HOUR_HEIGHT} onSelect={setBloccoAperto} />
                  {delGiorno.map((i) => {
                    const d = new Date(i.scheduledAt);
                    const minuti = d.getHours() * 60 + d.getMinutes();
                    const top = ((minuti - START_HOUR * 60) / 60) * HOUR_HEIGHT;
                    if (top < 0 || top > HOUR_HEIGHT * ore.length - 16) return null;
                    const emergenza = i.urgency === "EMERGENZA";
                    return (
                      <Link
                        key={i.id}
                        href="/dashboard/interventi"
                        className={`absolute left-1 right-1 z-20 rounded-lg border px-1.5 py-1 overflow-hidden text-[10px] leading-tight shadow-xs ${
                          emergenza ? "bg-red-50 border-red-300 text-red-800" : "bg-indigo-50 border-indigo-200 text-indigo-900"
                        }`}
                        style={{ top, height: Math.max((DURATA_MIN / 60) * HOUR_HEIGHT - 3, 30) }}
                        title={`${i.serviceType} · ${i.customerName} · ${i.address}`}
                      >
                        <div className="font-black truncate">{format(d, "HH:mm")} {i.customerName}</div>
                        <div className="truncate">{i.serviceType}</div>
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {bloccoAperto && (
        <DettaglioBlocco blocco={bloccoAperto} onChiudi={() => setBloccoAperto(null)} onCambiato={ricaricaBlocchi} />
      )}
    </div>
  );
}
