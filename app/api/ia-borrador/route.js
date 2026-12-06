import { NextResponse } from "next/server";
import { getCotizacion, getReferencia, actualizarCotizacion, registrarAuditoria } from "../../../lib/db";
import { clasificarYRedactar } from "../../../lib/ia";
import { exigirRol, usuarioDe } from "../../../lib/auth";

// POST /api/ia-borrador { cotizacionId }  → el asesor pide un borrador nuevo.
// La IA clasifica y redacta; NUNCA fija precio.
export async function POST(request) {
  const negado = await exigirRol(request, ["asesor", "gerencia"]);
  if (negado) return NextResponse.json({ error: negado }, { status: 403 });

  const { cotizacionId } = await request.json().catch(() => ({}));
  const cot = await getCotizacion(cotizacionId);
  if (!cot) return NextResponse.json({ error: "Cotización no encontrada." }, { status: 404 });

  const ref = await getReferencia(cot.referencia_id);
  const ia = await clasificarYRedactar(ref, cot.mensaje);
  await actualizarCotizacion(cot.id, { urgencia: ia.urgencia, borrador_ia: ia.borrador });
  await registrarAuditoria({ entidad: "cotizacion", entidadId: cot.id, accion: "borrador_ia", usuario: await usuarioDe(request), detalle: { ia: ia.fuente } });
  return NextResponse.json(ia);
}
