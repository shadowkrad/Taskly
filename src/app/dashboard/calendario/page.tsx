import { redirect } from "next/navigation";
import { puoOperare } from "@/lib/accesso";
import React from "react";
import { getServiceRequests } from "@/lib/interventions";
import { CalendarDays } from "lucide-react";
import CalendarioSettimanaInterventi from "@/components/dashboard/CalendarioSettimanaInterventi";

export const dynamic = "force-dynamic";

export default async function CalendarioInterventiPage() {
  if (!(await puoOperare())) redirect("/login");
  const interventions = await getServiceRequests();
  const pianificati = interventions.filter(
    (i) => (i.status === "PIANIFICATO" || i.status === "IN_CORSO") && i.scheduledAt
  );
  const daPianificare = interventions.filter((i) => i.status === "IN_ATTESA").length;

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2.5">
          <CalendarDays className="w-6 h-6 text-indigo-600" />
          Calendario Interventi
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Gli interventi pianificati settimana per settimana. Le fasce a righe grigie sono bloccate: online non si ricevono richieste.
        </p>
      </div>

      <CalendarioSettimanaInterventi
        daPianificare={daPianificare}
        interventi={pianificati.map((i) => ({
          id: i.id,
          customerName: i.customerName,
          serviceType: i.serviceType,
          address: i.address,
          status: i.status,
          urgency: i.urgency,
          scheduledAt: new Date(i.scheduledAt as Date).toISOString(),
        }))}
      />
    </div>
  );
}
