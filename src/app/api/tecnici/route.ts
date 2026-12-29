import { NextRequest, NextResponse } from "next/server";
import { prisma, ensureDatabaseSchema } from "@/lib/prisma";
import { puoOperare } from "@/lib/accesso";
import { elencoTecnici } from "@/lib/tecnici";

const STATI = ["DISPONIBILE", "IN_INTERVENTO", "REPERIBILE", "NON_ATTIVO"];
const t = (v: unknown) => String(v ?? "").trim() || null;

export async function GET() {
  if (!(await puoOperare())) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  await ensureDatabaseSchema();
  return NextResponse.json({ tecnici: await elencoTecnici() });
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
  await prisma.serviceRequest.updateMany({ where: { tecnicoId: id }, data: { tecnicoId: null } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
