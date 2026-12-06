import { NextResponse } from "next/server";
import { listarCotizaciones } from "../../../../lib/db";
import seed from "../../../../data/seed.json";

export const dynamic = "force-dynamic";

// GET /api/reporte/filas → una fila por cotización (histórico + prototipo) para Power BI.
// Sin nombre ni correo del cliente: solo lo necesario para los indicadores.
export async function GET() {
  const historico = seed.historico.map((c) => ({
    origen: "historico",
    id: c.id,
    fecha: c.fecha,
    referencia_id: c.referencia_id,
    cantidad: c.cantidad,
    tipo_cliente: null,
    canal: c.canal,
    campana: null,
    horas_respuesta: c.horas_respuesta,
    respuesta_automatica: false,
    estado: c.estado,
    motivo_perdida: c.motivo_perdida,
    valor_cop: null,
  }));
  const prototipo = (await listarCotizaciones()).map((c) => ({
    origen: "prototipo",
    id: c.id,
    fecha: c.creada_en.slice(0, 10),
    referencia_id: c.referencia_id,
    cantidad: c.cantidad,
    tipo_cliente: c.tipo_cliente,
    canal: c.canal,
    campana: c.campana,
    horas_respuesta: c.respondida_en ? Math.round(((new Date(c.respondida_en) - new Date(c.creada_en)) / 3600000) * 1000) / 1000 : null,
    respuesta_automatica: Boolean(c.respuesta_automatica),
    estado: c.estado,
    motivo_perdida: c.motivo_perdida || null,
    valor_cop: c.precio ?? null,
  }));
  return NextResponse.json([...historico, ...prototipo]);
}
