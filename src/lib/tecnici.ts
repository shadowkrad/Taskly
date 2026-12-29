import { prisma, ensureDatabaseSchema } from "@/lib/prisma";

let semeTecnici: Promise<void> | null = null;

/** Nella demo, se la squadra è vuota, inserisce 3 tecnici di esempio (una sola volta) e li assegna agli interventi di esempio. */
async function inserisciTecniciDiEsempio() {
  if ((await prisma.tecnico.count()) > 0) return;
  await prisma.tecnico.createMany({
    data: [
      { id: "demo-tec-1", nome: "Marco Rossi", ruolo: "Tecnico termoidraulico", telefono: "+39 340 1234567", mezzo: "Fiat Fiorino", zona: "Nord e centro", stato: "DISPONIBILE" },
      { id: "demo-tec-2", nome: "Andrea Bianchi", ruolo: "Impianti elettrici e clima", telefono: "+39 349 9876543", mezzo: "Renault Kangoo", zona: "Sud e periferia", stato: "IN_INTERVENTO" },
      { id: "demo-tec-3", nome: "Luca Verdi", ruolo: "Assistenza caldaie", telefono: "+39 333 4567890", mezzo: "Ford Transit", zona: "Tutta la provincia", stato: "REPERIBILE" },
    ],
  });
  const assegnazioni: Record<string, string> = {
    "demo-req-1": "demo-tec-2",
    "demo-req-2": "demo-tec-1",
    "demo-req-3": "demo-tec-3",
    "demo-req-5": "demo-tec-1",
    "demo-req-6": "demo-tec-2",
  };
  for (const [req, tec] of Object.entries(assegnazioni)) {
    await prisma.serviceRequest.updateMany({ where: { id: req, tecnicoId: null }, data: { tecnicoId: tec } }).catch(() => null);
  }
}

/** Squadra tecnici, con il numero di lavori ancora aperti di ciascuno. */
export async function elencoTecnici() {
  await ensureDatabaseSchema();
  if (process.env.IS_DEMO !== "false") {
    semeTecnici = semeTecnici || inserisciTecniciDiEsempio().catch(() => undefined);
    await semeTecnici;
  }
  const tecnici = await prisma.tecnico.findMany({ orderBy: { nome: "asc" } });
  const aperti = await prisma.serviceRequest
    .groupBy({ by: ["tecnicoId"], where: { tecnicoId: { not: null }, status: { in: ["IN_ATTESA", "PIANIFICATO", "IN_CORSO"] } }, _count: { _all: true } })
    .catch(() => []);
  const conteggio = new Map(aperti.map((a) => [a.tecnicoId as string, a._count._all]));
  return tecnici.map((t) => ({ ...t, lavoriAperti: conteggio.get(t.id) || 0 }));
}
