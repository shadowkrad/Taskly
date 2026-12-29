import { NextRequest, NextResponse } from "next/server";
import { prisma, ensureDatabaseSchema } from "@/lib/prisma";
import { puoOperare } from "@/lib/accesso";

const t = (v: unknown) => String(v ?? "").trim() || null;
const num = (v: unknown) => {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : NaN;
};

let semePrestazioni: Promise<void> | null = null;

async function elenco() {
  if (process.env.IS_DEMO !== "false") {
    // un solo inserimento dei dati di esempio, anche con richieste simultanee
    semePrestazioni = semePrestazioni || (async () => {
      if ((await prisma.prestazione.count()) > 0) return;
    await prisma.prestazione.createMany({
      data: [
        { titolo: "Pronto intervento idraulico H24", descrizione: "Perdite d'acqua, allagamenti, tubature rotte e spurghi urgenti.", dirittoChiamata: 80, tariffaOraria: 45, emergenza: true },
        { titolo: "Manutenzione e revisione caldaia", descrizione: "Controllo fumi, pulizia bruciatore e libretto d'impianto.", dirittoChiamata: 90, tariffaOraria: null },
        { titolo: "Riparazione guasto elettrico", descrizione: "Salvavita, quadro elettrico e dispersioni.", dirittoChiamata: 70, tariffaOraria: 40, emergenza: true },
        { titolo: "Climatizzatore: installazione e pulizia", descrizione: "Ricarica gas, pulizia filtri e verifica del rendimento.", dirittoChiamata: 60, tariffaOraria: 40 },
      ],
    });
    })();
    await semePrestazioni;
  }
  return prisma.prestazione.findMany({ orderBy: [{ emergenza: "desc" }, { titolo: "asc" }] });
}

export async function GET() {
  if (!(await puoOperare())) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  await ensureDatabaseSchema();
  return NextResponse.json({ prestazioni: await elenco() });
}

function leggi(b: any) {
  const titolo = String(b?.titolo || "").trim();
  const diritto = num(b?.dirittoChiamata);
  const oraria = num(b?.tariffaOraria);
  if (!titolo) return { errore: "Scrivi il nome della prestazione" };
  if (Number.isNaN(diritto) || Number.isNaN(oraria)) return { errore: "I prezzi devono essere numeri (es. 45 oppure 45,50)" };
  return {
    dati: { titolo, descrizione: t(b.descrizione), dirittoChiamata: diritto ?? 0, tariffaOraria: oraria, emergenza: Boolean(b.emergenza), attiva: b.attiva !== false },
  };
}

export async function POST(req: NextRequest) {
  if (!(await puoOperare())) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  await ensureDatabaseSchema();
  const r = leggi(await req.json().catch(() => null));
  if (!r.dati) return NextResponse.json({ error: r.errore }, { status: 400 });
  return NextResponse.json({ prestazione: await prisma.prestazione.create({ data: r.dati }) }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  if (!(await puoOperare())) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  await ensureDatabaseSchema();
  const b = await req.json().catch(() => null);
  const r = leggi(b);
  if (!r.dati || !b?.id) return NextResponse.json({ error: r.errore || "Dati non validi" }, { status: 400 });
  const prestazione = await prisma.prestazione.update({ where: { id: String(b.id) }, data: r.dati }).catch(() => null);
  if (!prestazione) return NextResponse.json({ error: "Prestazione non trovata" }, { status: 404 });
  return NextResponse.json({ prestazione });
}

export async function DELETE(req: NextRequest) {
  if (!(await puoOperare())) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  await ensureDatabaseSchema();
  await prisma.prestazione.delete({ where: { id: req.nextUrl.searchParams.get("id") || "" } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
