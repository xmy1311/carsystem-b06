import { NextResponse } from "next/server";
import { listarCotizaciones, getReferencias } from "../../../lib/db";
import { exigirRol } from "../../../lib/auth";

export const dynamic = "force-dynamic";

// GET /api/cotizaciones?estado=pendiente,respondida  → bandeja del asesor y gerencia.
export async function GET(request) {
  const negado = await exigirRol(request, ["asesor", "gerencia"]);
  if (negado) return NextResponse.json({ error: negado }, { status: 403 });

  const estados = (new URL(request.url).searchParams.get("estado") || "").split(",").filter(Boolean);
  const refs = Object.fromEntries((await getReferencias()).map((r) => [r.id, r]));
  const orden = { alta: 0, media: 1, baja: 2 };
  let cots = await listarCotizaciones();
  if (estados.length) cots = cots.filter((c) => estados.includes(c.estado));
  cots = cots
    .map((c) => ({ ...c, producto: refs[c.referencia_id]?.nombre, existencias: refs[c.referencia_id]?.existencias }))
    .sort((a, b) => (orden[a.urgencia] ?? 3) - (orden[b.urgencia] ?? 3) || b.creada_en.localeCompare(a.creada_en));
  return NextResponse.json({ cotizaciones: cots });
}
