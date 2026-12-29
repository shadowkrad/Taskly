"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FileCheck2, Euro, CheckCircle2, Clock, PenLine, MapPin } from "lucide-react";
import type { ServiceRequestItem } from "@/lib/interventions";
import { WorkReportModal } from "./WorkReportModal";

export function RapportiniView({ interventi }: { interventi: ServiceRequestItem[] }) {
  const router = useRouter();
  const [aperto, setAperto] = useState<ServiceRequestItem | null>(null);

  const emessi = interventi.filter((i) => i.workReports && i.workReports.length > 0);
  const daFare = interventi.filter(
    (i) => (!i.workReports || i.workReports.length === 0) && (i.status === "COMPLETATO" || i.status === "IN_CORSO")
  );

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2.5">
          <FileCheck2 className="w-6 h-6 text-indigo-600 shrink-0" /> Rapportini
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Il resoconto di ogni lavoro: ore, materiali, totale e firma del cliente. Compili il rapportino qui sotto, quando il lavoro è finito.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-bold text-slate-800">Da compilare ({daFare.length})</h2>
        {daFare.length === 0 ? (
          <p className="text-sm text-slate-500 bg-white border border-slate-200 rounded-2xl p-4">
            Nessun lavoro in attesa di rapportino. Quando un intervento è in corso o completato, compare qui.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {daFare.map((i) => (
              <div key={i.id} className="p-4 bg-white rounded-2xl border border-amber-200 space-y-2 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-slate-900 truncate">{i.customerName}</h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                    {i.status === "COMPLETATO" ? "Lavoro finito" : "In corso"}
                  </span>
                </div>
                <p className="text-xs text-slate-500 line-clamp-2">{i.serviceType} · {i.description}</p>
                <p className="text-xs text-slate-500 flex items-center gap-1"><MapPin className="w-3.5 h-3.5 shrink-0" /><span className="truncate">{i.address}</span></p>
                <button type="button" onClick={() => setAperto(i)} className="w-full min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5">
                  <PenLine className="w-4 h-4" /> Compila rapportino
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-bold text-slate-800">Rapportini emessi ({emessi.length})</h2>
        {emessi.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500">
            <FileCheck2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold">Nessun rapportino emesso finora</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {emessi.map((i) => {
              const r = i.workReports![0];
              return (
                <div key={r.id} className="p-4 bg-white rounded-2xl border border-slate-200 space-y-2 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {r.customerSignature ? "Firmato" : "Emesso"}
                    </span>
                    <span className="text-sm font-bold text-slate-800 flex items-center gap-0.5"><Euro className="w-3.5 h-3.5 text-emerald-600" />{r.totalAmount.toFixed(2)}</span>
                  </div>
                  <h3 className="font-bold text-slate-900 truncate">{i.customerName}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2">{r.technicianNotes || "Intervento completato regolarmente."}</p>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-slate-400" />{r.hoursWorked} ore</span>
                    <span>{r.paymentStatus === "SALDATO" ? "Pagato" : "Da pagare"}</span>
                  </div>
                  <button type="button" onClick={() => setAperto(i)} className="w-full min-h-[44px] rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50">Apri</button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {aperto && (
        <WorkReportModal
          intervention={aperto}
          onClose={() => setAperto(null)}
          onSuccess={() => { setAperto(null); router.refresh(); }}
        />
      )}
    </div>
  );
}
