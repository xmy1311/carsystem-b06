"use client";
import { useEffect, useState } from "react";
import { api, useRol } from "../../components/RoleBar";

const MOTIVOS_PERDIDA = ["Precio", "Compró a competidor", "Respuesta tardía", "Sin disponibilidad", "Sin seguimiento"];
const pesos = (n) => `$${Number(n).toLocaleString("es-CO")}`;
const COLOR_URGENCIA = { alta: "bg-red-100 text-red-800", media: "bg-amber-100 text-amber-800", baja: "bg-gray-100 text-gray-700" };

export default function AsesorPage() {
  const [rol] = useRol();
  const [cots, setCots] = useState([]);
  const [textos, setTextos] = useState({});
  const [motivos, setMotivos] = useState({});
  const [aviso, setAviso] = useState("");

  async function cargar() {
    const { ok, datos } = await api("/api/cotizaciones?estado=pendiente,respondida", rol);
    if (ok) setCots(datos.cotizaciones || []);
  }
  useEffect(() => { if (rol) cargar(); }, [rol]); // eslint-disable-line react-hooks/exhaustive-deps

  async function regenerar(c) {
    const { ok, datos } = await api("/api/ia-borrador", rol, { method: "POST", body: JSON.stringify({ cotizacionId: c.id }) });
    if (ok) { setTextos((t) => ({ ...t, [c.id]: datos.borrador })); cargar(); }
  }

  async function confirmar(c) {
    const { ok, datos } = await api("/api/confirmar", rol, {
      method: "POST", body: JSON.stringify({ cotizacionId: c.id, respuesta: textos[c.id] ?? c.borrador_ia }),
    });
    setAviso(ok ? "Precio confirmado y respuesta enviada." : datos.error);
    cargar();
  }

  async function cerrar(c, resultado) {
    const { ok, datos } = await api("/api/cerrar", rol, {
      method: "POST", body: JSON.stringify({ cotizacionId: c.id, resultado, motivo: motivos[c.id] }),
    });
    if (!ok) return setAviso(datos.error);
    setAviso(datos.alertaReposicion ? "Cerrada. Atención: esta referencia quedó bajo el stock mínimo; avisa a gerencia para reponer." : `Cotización cerrada como ${resultado}.`);
    cargar();
  }

  if (!rol) return <p>Cargando…</p>;

  const pendientes = cots.filter((c) => c.estado === "pendiente");
  const respondidas = cots.filter((c) => c.estado === "respondida");

  return (
    <div className="space-y-6">
      {aviso && <p className="rounded bg-blue-50 p-3 text-sm">{aviso}</p>}

      <section className="space-y-3">
        <h1 className="font-titulo text-xl font-bold text-marca-primario">Por confirmar (sin existencias) · {pendientes.length}</h1>
        {pendientes.length === 0 && <p className="text-sm text-marca-texto/60">No hay solicitudes pendientes.</p>}
        {pendientes.map((c) => (
          <div key={c.id} className="rounded-xl bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className={`rounded px-2 py-0.5 text-xs font-medium ${COLOR_URGENCIA[c.urgencia] || ""}`}>Urgencia {c.urgencia || "—"}</span>
              <b>{c.producto}</b> × {c.cantidad} · {c.tipo_cliente} · {c.canal}{c.campana ? ` · ${c.campana}` : ""}
              <span className="text-marca-texto/60">· existencias {c.existencias} · {new Date(c.creada_en).toLocaleString("es-CO")}</span>
            </div>
            <p className="mt-1 text-sm text-marca-texto/70">{c.cliente_nombre} · {c.cliente_correo}{c.mensaje ? ` · «${c.mensaje}»` : ""}</p>
            <label className="mt-2 block text-xs text-marca-texto/60">Borrador de la IA (revísalo antes de enviar; la IA no da precios)</label>
            <textarea value={textos[c.id] ?? c.borrador_ia ?? ""} onChange={(e) => setTextos((t) => ({ ...t, [c.id]: e.target.value }))}
              rows={3} className="mt-1 w-full rounded border p-2 text-sm" />
            <div className="mt-2 flex gap-2">
              <button onClick={() => regenerar(c)} className="rounded bg-marca-primario px-3 py-1 text-sm text-white">Regenerar con IA</button>
              <button onClick={() => confirmar(c)} className="rounded bg-marca-acento px-3 py-1 text-sm text-white">Confirmar precio y enviar</button>
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="font-titulo text-xl font-bold text-marca-primario">Por cerrar (respondidas) · {respondidas.length}</h2>
        {respondidas.length === 0 && <p className="text-sm text-marca-texto/60">No hay cotizaciones por cerrar.</p>}
        {respondidas.map((c) => (
          <div key={c.id} className="rounded-xl bg-white p-4 shadow-sm">
            <div className="text-sm">
              <b>{c.producto}</b> × {c.cantidad} · {pesos(c.precio)} · {c.tipo_cliente} · {c.canal}
              <span className="text-marca-texto/60"> · {c.respuesta_automatica ? "respuesta automática" : `confirmó ${c.usuario}`} · vence {new Date(c.vigencia_hasta).toLocaleString("es-CO")}</span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button onClick={() => cerrar(c, "ganada")} className="rounded bg-green-600 px-3 py-1 text-sm text-white">Ganada</button>
              <select value={motivos[c.id] || ""} onChange={(e) => setMotivos((m) => ({ ...m, [c.id]: e.target.value }))} className="rounded border px-2 py-1 text-sm">
                <option value="">Motivo de pérdida…</option>
                {MOTIVOS_PERDIDA.map((m) => <option key={m}>{m}</option>)}
              </select>
              <button onClick={() => cerrar(c, "perdida")} className="rounded bg-red-600 px-3 py-1 text-sm text-white">Perdida</button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
