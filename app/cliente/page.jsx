"use client";
import { useEffect, useState } from "react";
import { api } from "../../components/RoleBar";

const CANALES = ["WhatsApp", "Mostrador", "Teléfono", "Correo", "Instagram"];
const pesos = (n) => `$${Number(n).toLocaleString("es-CO")}`;

export default function ClientePage() {
  const rol = null; // el cliente cotiza sin iniciar sesión
  const [filtro, setFiltro] = useState({ q: "", marca: "", linea: "", anio: "" });
  const [refs, setRefs] = useState([]);
  const [sel, setSel] = useState(null);
  const [form, setForm] = useState({ cantidad: 1, tipoCliente: "particular", canal: "WhatsApp", nombre: "", correo: "", mensaje: "" });
  const [ok1581, setOk1581] = useState(false);
  const [okSeguimiento, setOkSeguimiento] = useState(false);
  const [campana, setCampana] = useState(null);
  const [res, setRes] = useState(null);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function buscar() {
    const qs = new URLSearchParams(Object.entries(filtro).filter(([, v]) => v)).toString();
    const { datos } = await api(`/api/catalogo?${qs}`, rol);
    setRefs(datos.referencias || []);
  }
  useEffect(() => {
    // Código de campaña desde el enlace o QR: /cliente?c=CMP-01
    const c = new URLSearchParams(window.location.search).get("c");
    if (c) setCampana(c.toUpperCase());
  }, []);
  useEffect(() => { buscar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const campo = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function cotizar() {
    setError(""); setRes(null); setEnviando(true);
    const { ok, datos } = await api("/api/cotizar", rol, {
      method: "POST",
      body: JSON.stringify({
        referenciaId: sel.id, ...form, cantidad: Number(form.cantidad), campana,
        autorizacion1581: ok1581, autorizaSeguimiento: okSeguimiento,
      }),
    });
    setEnviando(false);
    if (!ok) return setError(datos.error || "No se pudo cotizar.");
    setRes(datos);
    buscar();
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section className="rounded-xl bg-white p-5 shadow-sm">
        <h1 className="font-titulo text-xl font-bold text-marca-primario">Busca tu repuesto</h1>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <input value={filtro.marca} onChange={(e) => setFiltro({ ...filtro, marca: e.target.value })} placeholder="Marca (Mazda)" className="rounded border px-3 py-2" />
          <input value={filtro.linea} onChange={(e) => setFiltro({ ...filtro, linea: e.target.value })} placeholder="Línea (Logan)" className="rounded border px-3 py-2" />
          <input value={filtro.anio} onChange={(e) => setFiltro({ ...filtro, anio: e.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder="Año" className="rounded border px-3 py-2" />
        </div>
        <div className="mt-2 flex gap-2">
          <input value={filtro.q} onChange={(e) => setFiltro({ ...filtro, q: e.target.value })} placeholder="Pieza o referencia (frenos, FR-101…)"
            className="w-full rounded border px-3 py-2" onKeyDown={(e) => e.key === "Enter" && buscar()} />
          <button onClick={buscar} className="rounded bg-marca-primario px-4 py-2 text-white">Buscar</button>
        </div>
        {campana && <p className="mt-2 text-xs text-marca-texto/60">Llegaste por la campaña {campana}.</p>}
        <ul className="mt-4 space-y-2">
          {refs.length === 0 && <li className="text-sm text-marca-texto/60">No hay referencias con ese filtro.</li>}
          {refs.map((r) => (
            <li key={r.id}>
              <button onClick={() => { setSel(r); setRes(null); setError(""); }}
                className={`w-full rounded border p-3 text-left ${sel?.id === r.id ? "ring-2 ring-marca-acento" : ""}`}>
                <div className="font-medium">{r.nombre} <span className="text-xs text-marca-texto/50">{r.id}</span></div>
                <div className="text-sm text-marca-texto/60">{r.fabricante} {r.referencia_fabricante} · {r.compatibilidad}</div>
                <span className={`mt-1 inline-block rounded px-2 py-0.5 text-xs ${r.existencias > 0 ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
                  {r.existencias > 0 ? `En existencia (${r.existencias})` : "Sin existencias (va al asesor)"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="font-titulo text-xl font-bold text-marca-primario">Pide la cotización</h2>
        {!sel && <p className="mt-2 text-sm text-marca-texto/60">Elige una referencia a la izquierda.</p>}
        {sel && (
          <div className="mt-3 space-y-3">
            <p className="text-sm">Seleccionado: <b>{sel.nombre}</b> · lista {pesos(sel.precio_lista)} c/u</p>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-sm">Nombre
                <input value={form.nombre} onChange={campo("nombre")} className="mt-1 w-full rounded border px-3 py-2" />
              </label>
              <label className="block text-sm">Correo
                <input type="email" value={form.correo} onChange={campo("correo")} className="mt-1 w-full rounded border px-3 py-2" />
              </label>
              <label className="block text-sm">Tipo de cliente
                <select value={form.tipoCliente} onChange={campo("tipoCliente")} className="mt-1 w-full rounded border px-3 py-2">
                  <option value="particular">Particular</option>
                  <option value="taller">Taller</option>
                </select>
              </label>
              <label className="block text-sm">Canal
                <select value={form.canal} onChange={campo("canal")} className="mt-1 w-full rounded border px-3 py-2">
                  {CANALES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
              <label className="block text-sm">Cantidad
                <input type="number" min="1" max="50" value={form.cantidad} onChange={campo("cantidad")} className="mt-1 w-full rounded border px-3 py-2" />
              </label>
            </div>
            <label className="block text-sm">Mensaje (opcional)
              <textarea value={form.mensaje} onChange={campo("mensaje")} rows={2} maxLength={800}
                placeholder="Ej.: el carro está en el taller y lo necesito hoy" className="mt-1 w-full rounded border px-3 py-2" />
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" checked={ok1581} onChange={(e) => setOk1581(e.target.checked)} className="mt-1" />
              Autorizo el tratamiento de mis datos para responder esta cotización (Ley 1581 de 2012). Obligatorio.
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" checked={okSeguimiento} onChange={(e) => setOkSeguimiento(e.target.checked)} className="mt-1" />
              Acepto recibir hasta dos mensajes de seguimiento sobre esta cotización. Puedo darme de baja cuando quiera. Opcional.
            </label>
            <button onClick={cotizar} disabled={enviando} className="rounded bg-marca-acento px-4 py-2 text-white disabled:opacity-50">
              {enviando ? "Cotizando…" : "Cotizar"}
            </button>
            {error && <p className="text-sm text-red-600">{error}</p>}
            {res && !res.sinStock && (
              <div className="rounded bg-green-50 p-3 text-sm">
                <b>Precio: {pesos(res.cotizacion.precio)}</b> ({form.cantidad} × {pesos(res.cotizacion.precio_unitario)})<br />
                Vigente hasta {new Date(res.cotizacion.vigencia_hasta).toLocaleString("es-CO")}.<br />
                Te enviamos el detalle a tu correo.
              </div>
            )}
            {res && res.sinStock && (
              <div className="rounded bg-amber-50 p-3 text-sm">
                No hay existencias suficientes ahora. Tu solicitud quedó registrada y un asesor te confirma disponibilidad y precio por correo.
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
