import { redirect } from "next/navigation";
import { puoOperare } from "@/lib/accesso";
import React from "react";
import { getServiceRequests } from "@/lib/interventions";
import { RapportiniView } from "@/components/admin/RapportiniView";

export const dynamic = "force-dynamic";

export default async function RapportiniPage() {
  if (!(await puoOperare())) redirect("/login");
  const interventi = await getServiceRequests();
  const sicuri = interventi.map((item) => ({
    ...item,
    createdAt: new Date(item.createdAt),
    updatedAt: new Date(item.updatedAt),
    scheduledAt: item.scheduledAt ? new Date(item.scheduledAt) : null,
    workReports: item.workReports?.map((r) => ({ ...r, createdAt: new Date(r.createdAt), updatedAt: new Date(r.updatedAt) })),
  }));
  return <RapportiniView interventi={sicuri} />;
}
