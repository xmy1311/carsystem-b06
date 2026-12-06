import { NextResponse } from "next/server";
import { getReferencia, actualizarReferencia, registrarAuditoria } from "../../../lib/db";
import { precioMinimo } from "../../../lib/rules";
import { exigirRol, usuarioDe } from "../../../lib/auth";

// PATCH /api/precios { referenciaId, precioLista }  → solo gerencia cambia precios (control 2).
export async function PATCH(request) {
  const negado = await exigirRol(request, ["gerencia"]);
  if (negado) return NextResponse.json({ error: negado }, { status: 403 });

  const { referenciaId, precioLista } = await request.json().catch(() => ({}));
  const ref = await getReferencia(referenciaId);
  if (!ref) return NextResponse.json({ error: "Referencia no encontrada." }, { status: 404 });
  const nuevo = Math.round(Number(precioLista));
  if (!Number.isFinite(nuevo) || nuevo < precioMinimo(ref)) {
    return NextResponse.json({ error: `El precio no puede ser menor que costo + margen mínimo ($${precioMinimo(ref).toLocaleString("es-CO")}).` }, { status: 400 });
  }
  const act = await actualizarReferencia(ref.id, { precio_lista: nuevo });
  await registrarAuditoria({ entidad: "referencia", entidadId: ref.id, accion: "precio_cambiado", usuario: await usuarioDe(request), detalle: { antes: ref.precio_lista, despues: nuevo } });
  return NextResponse.json({ referencia: act });
}
