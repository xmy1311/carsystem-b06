import { NextResponse } from "next/server";
import { listarAuditoria } from "../../../lib/db";
import { exigirRol } from "../../../lib/auth";

export const dynamic = "force-dynamic";

// GET /api/auditoria → últimos cambios con usuario y hora (control 6). Solo gerencia.
export async function GET(request) {
  const negado = await exigirRol(request, ["gerencia"]);
  if (negado) return NextResponse.json({ error: negado }, { status: 403 });
  return NextResponse.json({ auditoria: await listarAuditoria(50) });
}
