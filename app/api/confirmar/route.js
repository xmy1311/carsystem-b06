import { NextResponse } from "next/server";
import { getCotizacion, getReferencia, actualizarCotizacion, registrarAuditoria } from "../../../lib/db";
import { calcularPrecio } from "../../../lib/rules";
import { exigirRol, usuarioDe } from "../../../lib/auth";
import { notificarMake } from "../../../lib/make";

// POST /api/confirmar { cotizacionId, respuesta? }
// El asesor confirma el precio (lo calcula la regla, no la IA) y envía la respuesta.
export async function POST(request) {
  const negado = await exigirRol(request, ["asesor", "gerencia"]);
  if (negado) return NextResponse.json({ error: negado }, { status: 403 });

  const { cotizacionId, respuesta } = await request.json().catch(() => ({}));
  const cot = await getCotizacion(cotizacionId);
  if (!cot) return NextResponse.json({ error: "Cotización no encontrada." }, { status: 404 });
  if (cot.estado !== "pendiente") return NextResponse.json({ error: "Solo se confirman cotizaciones pendientes." }, { status: 409 });

  const ref = await getReferencia(cot.referencia_id);
  const { precioUnitario, total, vigenciaHasta } = calcularPrecio(ref, cot.tipo_cliente, cot.cantidad);
  const usuario = await usuarioDe(request);
  const texto = String(respuesta || cot.borrador_ia || "").slice(0, 2000);

  const act = await actualizarCotizacion(cot.id, {
    precio_unitario: precioUnitario,
    precio: total,
    vigencia_hasta: vigenciaHasta,
    respuesta_asesor: texto,
    estado: "respondida",
    respondida_en: new Date().toISOString(),
    usuario,
  });
  await registrarAuditoria({ entidad: "cotizacion", entidadId: cot.id, accion: "precio_confirmado", usuario, detalle: { precio: total } });
  await notificarMake("respuesta_asesor", {
    cotizacion_id: cot.id, correo: cot.cliente_correo, nombre: cot.cliente_nombre, producto: ref.nombre,
    cantidad: cot.cantidad, precio: total, vigencia_hasta: vigenciaHasta, mensaje: texto, autoriza_seguimiento: cot.autoriza_seguimiento,
  });
  return NextResponse.json({ cotizacion: act });
}
