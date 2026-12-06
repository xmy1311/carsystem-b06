import { NextResponse } from "next/server";
import { listarCotizaciones } from "../../../lib/db";
import { lineaBase, metas } from "../../../lib/rules";
import seed from "../../../data/seed.json";

export const dynamic = "force-dynamic";

const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : null);
function mediana(arr) {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b), m = Math.floor(s.length / 2);
  return Math.round((s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) * 100) / 100;
}
const cierre = (lista) => {
  const g = lista.filter((c) => c.estado === "ganada").length;
  const p = lista.filter((c) => c.estado === "perdida").length;
  return { ganadas: g, perdidas: p, tasaCierrePct: pct(g, g + p) };
};

// GET /api/reporte → indicadores para el tablero y para Power BI (conector Web).
// Sin datos personales: solo agregados. Línea base = histórico del expediente.
export async function GET() {
  const cots = await listarCotizaciones();
  const respondidas = cots.filter((c) => c.respondida_en);
  const horas = respondidas.map((c) => (new Date(c.respondida_en) - new Date(c.creada_en)) / 3600000);
  const total = cierre(cots);

  const segmentos = Object.fromEntries(["taller", "particular"].map((s) => [s, cierre(cots.filter((c) => c.tipo_cliente === s))]));

  const campanas = {};
  for (const c of cots.filter((c) => c.campana)) {
    campanas[c.campana] ??= { cotizaciones: 0, ganadas: 0, valorGanadoCop: 0 };
    campanas[c.campana].cotizaciones++;
    if (c.estado === "ganada") { campanas[c.campana].ganadas++; campanas[c.campana].valorGanadoCop += Number(c.precio || 0); }
  }

  const roasExpediente = seed.campanas.map((c) => ({
    campana: c.id, nombre: c.nombre, inversionCop: c.inversion_cop, ventasCop: c.valor_ventas_con_origen_cop,
    roas: c.inversion_cop ? Math.round((c.valor_ventas_con_origen_cop / c.inversion_cop) * 100) / 100 : null,
  }));

  return NextResponse.json({
    generadoEn: new Date().toISOString(),
    lineaBase,
    metas,
    actual: {
      medianaRespuestaHoras: mediana(horas),
      respuestasAutomaticasPct: pct(cots.filter((c) => c.respuesta_automatica).length, cots.length),
      tasaCierrePct: total.tasaCierrePct,
      conCanalPct: pct(cots.filter((c) => c.canal).length, cots.length),
      conversionPorSegmento: segmentos,
      porCampana: campanas,
      recuperadasTrasRecordatorio: null, // lo registra el escenario de seguimiento de Make
      ventaCruzada: null, // regla de E-Commerce pendiente
      totales: {
        creadas: cots.length,
        respondidas: respondidas.length,
        pendientes: cots.filter((c) => c.estado === "pendiente").length,
        ganadas: total.ganadas,
        perdidas: total.perdidas,
      },
    },
    roasExpediente,
  });
}
