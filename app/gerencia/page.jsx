"use client";
import { useEffect, useState } from "react";
import { api, useRol } from "../../components/RoleBar";

const pesos = (n) => `$${Number(n).toLocaleString("es-CO")}`;
const v = (x, suf = "") => (x == null ? "sin datos aún" : `${x}${suf}`);

export default function GerenciaPage() {
  const [rol] = useRol();
  const [rep, setRep] = useState(null);
  const [refs, setRefs] = useState([]);
  const [precios, setPrecios] = useState({});
  const [auditoria, setAuditoria] = useState([]);
  const [aviso, setAviso] = useState("");

  async function cargar() {
    const [r1, r2, r3] = await Promise.all([api("/api/reporte", rol), api("/api/catalogo", rol), api("/api/auditoria", rol)]);
    setRep(r1.datos);
    setRefs(r2.datos.referencias || []);
    setAuditoria(r3.datos.auditoria || []);
  }
  useEffect(() => { if (rol === "gerencia") cargar(); }, [rol]); // eslint-disable-line react-hooks/exhaustive-deps

  async function guardarPrecio(ref) {
    const { ok, datos } = await api("/api/precios", rol, {
      method: "PATCH", body: JSON.stringify({ referenciaId: ref.id, precioLista: precios[ref.id] }),
    });
    setAviso(ok ? `Precio de ${ref.id} actualizado.` : datos.error);
    cargar();
  }

  if (!rol) return <p>Cargando…</p>;
  if (rol !== "gerencia") {
    return <p className="rounded bg-amber-50 p-4 text-sm">El tablero es solo para gerencia. Ingresa con un correo de gerencia.</p>;
  }
  if (!rep?.actual) return <p>Cargando…</p>;

  const a = rep.actual, b = rep.lineaBase, m = rep.metas;
  const reponer = refs.filter((r) => r.reposicion);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-titulo text-xl font-bold text-marca-primario">Tablero de gerencia</h1>
        <button onClick={cargar} className="rounded bg-marca-primario px-3 py-1 text-sm text-white">Actualizar</button>
      </div>
      {aviso && <p className="rounded bg-blue-50 p-3 text-sm">{aviso}</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi titulo="Mediana de respuesta" actual={v(a.medianaRespuestaHoras, " h")} base={`${b.medianaRespuestaHoras} h`} meta={`< ${m.medianaRespuestaHoras} h`} />
        <Kpi titulo="Respuestas automáticas" actual={v(a.respuestasAutomaticasPct, " %")} base={`${b.respuestasAutomaticasPct} %`} meta={`${m.respuestasAutomaticasPct} %`} />
        <Kpi titulo="Tasa de cierre" actual={v(a.tasaCierrePct, " %")} base={`${b.tasaCierrePct} %`} meta={`≥ ${m.tasaCierrePct} %`} />
        <Kpi titulo="Cotizaciones con canal" actual={v(a.conCanalPct, " %")} base={`${b.conCanalPct} %`} meta={`${m.conCanalPct} %`} />
      </div>

      <div className="rounded-xl bg-white p-4 text-sm shadow-sm">
        <h2 className="font-titulo font-bold text-marca-primario">Totales del prototipo</h2>
        <ul className="mt-2 grid grid-cols-2 gap-1 sm:grid-cols-5">
          <li>Creadas: <b>{a.totales.creadas}</b></li>
          <li>Respondidas: <b>{a.totales.respondidas}</b></li>
          <li>Pendientes: <b>{a.totales.pendientes}</b></li>
          <li>Ganadas: <b>{a.totales.ganadas}</b></li>
          <li>Perdidas: <b>{a.totales.perdidas}</b></li>
        </ul>
        <p className="mt-2 text-marca-texto/60">
          Conversión taller: {v(a.conversionPorSegmento.taller.tasaCierrePct, " %")} · particular: {v(a.conversionPorSegmento.particular.tasaCierrePct, " %")}.
          Línea base: {b.cotizaciones} cotizaciones del expediente. Power BI lee <code>/api/reporte</code> y <code>/api/reporte/filas</code>.
        </p>
      </div>

      <div className="rounded-xl bg-white p-4 text-sm shadow-sm">
        <h2 className="font-titulo font-bold text-marca-primario">Precios e inventario (solo gerencia)</h2>
        {reponer.length > 0 && (
          <p className="mt-2 rounded bg-amber-50 p-2">Reponer: {reponer.map((r) => `${r.id} (${r.existencias} de mínimo ${r.stock_minimo}, ${r.tiempo_reposicion_dias} días)`).join(" · ")}</p>
        )}
        <table className="mt-3 w-full text-left">
          <thead className="text-marca-texto/60">
            <tr><th>SKU</th><th>Producto</th><th>Costo</th><th>Precio lista</th><th>Existencias</th><th /></tr>
          </thead>
          <tbody>
            {refs.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="py-1">{r.id}</td>
                <td>{r.nombre}</td>
                <td>{pesos(r.costo)}</td>
                <td>
                  <input type="number" value={precios[r.id] ?? r.precio_lista} onChange={(e) => setPrecios((p) => ({ ...p, [r.id]: e.target.value }))}
                    className="w-28 rounded border px-2 py-0.5" />
                </td>
                <td className={r.reposicion ? "font-medium text-amber-700" : ""}>{r.existencias} / mín {r.stock_minimo}</td>
                <td><button onClick={() => guardarPrecio(r)} className="rounded bg-marca-acento px-2 py-0.5 text-white">Guardar</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl bg-white p-4 text-sm shadow-sm">
        <h2 className="font-titulo font-bold text-marca-primario">Últimos cambios (auditoría)</h2>
        <ul className="mt-2 space-y-1 text-marca-texto/70">
          {auditoria.length === 0 && <li>Sin cambios registrados.</li>}
          {auditoria.slice(0, 15).map((x) => (
            <li key={x.id}>{new Date(x.en).toLocaleString("es-CO")} · {x.usuario} · {x.accion} · {x.entidad} {x.entidad_id}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Kpi({ titulo, base, meta, actual }) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm">
      <div className="text-sm text-marca-texto/60">{titulo}</div>
      <div className="mt-1 font-titulo text-2xl font-bold text-marca-primario">{actual}</div>
      <div className="mt-2 flex gap-4 text-xs text-marca-texto/60">
        <span>Línea base: {base}</span>
        <span className="text-marca-acento">Meta: {meta}</span>
      </div>
    </div>
  );
}
