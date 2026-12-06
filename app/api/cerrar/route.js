import { NextResponse } from "next/server";
import { getCotizacion, getReferencia, actualizarCotizacion, descontarExistencias, registrarAuditoria } from "../../../lib/db";
import { MOTIVOS_PERDIDA, necesitaReposicion } from "../../../lib/rules";
import { exigirRol, usuarioDe } from "../../../lib/auth";
import { notificarMake } from "../../../lib/make";

// POST /api/cerrar { cotizacionId, resultado: "ganada"|"perdida", motivo }
// Se cierra una cotización respondida (de cualquiera de las dos ramas).
// Perdida exige motivo de la lista. Ganada descuenta la cantidad vendida.
export async function POST(request) {
  const negado = await exigirRol(request, ["asesor", "gerencia"]);
  if (negado) return NextResponse.json({ error: negado }, { status: 403 });

  const { cotizacionId, resultado, motivo } = await request.json().catch(() => ({}));
  const cot = await getCotizacion(cotizacionId);
  if (!cot) return NextResponse.json({ error: "Cotización no encontrada." }, { status: 404 });
  if (cot.estado !== "respondida") return NextResponse.json({ error: "Primero confirma el precio; solo se cierran cotizaciones respondidas." }, { status: 409 });
  if (!["ganada", "perdida"].includes(resultado)) return NextResponse.json({ error: "Resultado inválido." }, { status: 400 });
  if (resultado === "perdida" && !MOTIVOS_PERDIDA.includes(motivo)) {
    return NextResponse.json({ error: "Elige el motivo de la pérdida." }, { status: 400 });
  }

  const usuario = await usuarioDe(request);
  let alertaReposicion = false;
  if (resultado === "ganada") {
    const ref = await descontarExistencias(cot.referencia_id, cot.cantidad);
    alertaReposicion = ref ? necesitaReposicion(ref) : false;
  }
  const act = await actualizarCotizacion(cot.id, {
    estado: resultado,
    motivo_perdida: resultado === "perdida" ? motivo : null,
    cerrada_en: new Date().toISOString(),
    usuario,
  });
  await registrarAuditoria({ entidad: "cotizacion", entidadId: cot.id, accion: `cerrada_${resultado}`, usuario, detalle: { motivo: motivo || null } });

  // Seguimiento (Make decide el mensaje): encuesta si se ganó, oferta si se perdió por precio.
  if (cot.autoriza_seguimiento) {
    const ref = await getReferencia(cot.referencia_id);
    await notificarMake("seguimiento", {
      cotizacion_id: cot.id, correo: cot.cliente_correo, nombre: cot.cliente_nombre, producto: ref?.nombre,
      resultado, motivo: motivo || null, accion: resultado === "ganada" ? "encuesta" : motivo === "Precio" ? "oferta" : "ninguna",
    });
  }
  return NextResponse.json({ cotizacion: act, alertaReposicion });
}
