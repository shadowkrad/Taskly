import { NextRequest, NextResponse } from "next/server";
import { prisma, ensureDatabaseSchema } from "@/lib/prisma";
import { puoOperare } from "@/lib/accesso";

const STATI = ["DISPONIBILE", "IN_INTERVENTO", "REPERIBILE", "NON_ATTIVO"];
const t = (v: unknown) => String(v ?? "").trim() || null;

let semeTecnici: Promise<void> | null = null;

async function elenco() {
  if (process.env.IS_DEMO !== "false") {
    // un solo inserimento dei dati di esempio, anche con richieste simultanee
    semeTecnici = semeTecnici || (async () => {
      if ((await prisma.tecnico.count()) > 0) return;
    await prisma.tecnico.createMany({
      data: [
        { nome: "Marco Rossi", ruolo: "Tecnico termoidraulico", telefono: "+39 340 1234567", mezzo: "Fiat Fiorino", zona: "Nord e centro", stato: "DISPONIBILE" },
        { nome: "Andrea Bianchi", ruolo: "Impianti elettrici e clima", telefono: "+39 349 9876543", mezzo: "Renault Kangoo", zona: "Sud e periferia", stato: "IN_INTERVENTO" },
        { nome: "Luca Verdi", ruolo: "Assistenza caldaie", telefono: "+39 333 4567890", mezzo: "Ford Transit", zona: "Tutta la provincia", stato: "REPERIBILE" },
      ],
    });
    })();
    await semeTecnici;
  }
  return prisma.tecnico.findMany({ orderBy: { nome: "asc" } });
}

export async function GET() {
  if (!(await puoOperare())) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  await ensureDatabaseSchema();
  return NextResponse.json({ tecnici: await elenco() });
}

export async function POST(req: NextRequest) {
  if (!(await puoOperare())) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  await ensureDatabaseSchema();
  const b = await req.json().catch(() => null);
  const nome = String(b?.nome || "").trim();
  if (!nome) return NextResponse.json({ error: "Scrivi il nome del tecnico" }, { status: 400 });
  const stato = STATI.includes(b?.stato) ? b.stato : "DISPONIBILE";
  const tecnico = await prisma.tecnico.create({
    data: { nome, ruolo: t(b.ruolo), telefono: t(b.telefono), mezzo: t(b.mezzo), zona: t(b.zona), stato },
  });
  return NextResponse.json({ tecnico }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  if (!(await puoOperare())) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  await ensureDatabaseSchema();
  const b = await req.json().catch(() => null);
  const id = String(b?.id || "");
  const nome = String(b?.nome || "").trim();
  if (!id || !nome) return NextResponse.json({ error: "Dati non validi" }, { status: 400 });
  const stato = STATI.includes(b?.stato) ? b.stato : "DISPONIBILE";
  const tecnico = await prisma.tecnico
    .update({ where: { id }, data: { nome, ruolo: t(b.ruolo), telefono: t(b.telefono), mezzo: t(b.mezzo), zona: t(b.zona), stato } })
    .catch(() => null);
  if (!tecnico) return NextResponse.json({ error: "Tecnico non trovato" }, { status: 404 });
  return NextResponse.json({ tecnico });
}

export async function DELETE(req: NextRequest) {
  if (!(await puoOperare())) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  await ensureDatabaseSchema();
  const id = req.nextUrl.searchParams.get("id") || "";
  await prisma.tecnico.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
