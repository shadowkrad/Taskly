import { NextResponse } from "next/server";
import { prisma, ensureDatabaseSchema } from "@/lib/prisma";
import { puoOperare } from "@/lib/accesso";
import { notificheCompleanni, notificheFestivita } from "@/lib/compleanni-notifiche";
import { getProssimeFestivitaTaskly } from "@/lib/festivita-italiane";

export const dynamic = "force-dynamic";

/** Notifiche della campanella: compleanni di oggi e dei prossimi 7 giorni (1.3.3). */
export async function GET() {
  if (!(await puoOperare())) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }
  try {
    await ensureDatabaseSchema();
    const clienti = await prisma.customer
      .findMany({
        where: { birthDate: { not: null }, phone: { not: "CANCELLATO" } },
        select: { id: true, name: true, phone: true, email: true, birthDate: true },
      })
      .catch(() => []);
    const festivita = await getProssimeFestivitaTaskly(7).catch(() => []);
    const notifiche = [...notificheFestivita(festivita), ...notificheCompleanni(
      clienti.map((c) => (({ id: c.id, nome: c.name, contatto: c.phone || c.email, nascita: c.birthDate }))),
    )];
    return NextResponse.json({ notifiche });
  } catch (error) {
    console.error("Errore fetch notifiche:", error);
    return NextResponse.json({ notifiche: [] });
  }
}
