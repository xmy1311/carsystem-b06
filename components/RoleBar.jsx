"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

const EVENTO = "carsystem-sesion";

/** Sesión actual, leída del servidor (cookie firmada). Devuelve [rol, sesion]. */
export function useRol() {
  const [sesion, setSesion] = useState(null);
  useEffect(() => {
    const leer = () =>
      fetch("/api/sesion", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => setSesion(d.sesion))
        .catch(() => setSesion(null));
    leer();
    window.addEventListener(EVENTO, leer);
    return () => window.removeEventListener(EVENTO, leer);
  }, []);
  return [sesion?.rol || null, sesion];
}

export const avisarCambioSesion = () => window.dispatchEvent(new Event(EVENTO));

/** fetch a la API. La cookie de sesión viaja sola; el rol lo decide el servidor. */
export async function api(ruta, _rol, opciones = {}) {
  const r = await fetch(ruta, {
    ...opciones,
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...(opciones.headers || {}) },
  });
  if (r.status === 401 && typeof window !== "undefined") {
    window.location.href = `/ingresar?volver=${encodeURIComponent(window.location.pathname)}`;
  }
  const datos = await r.json().catch(() => ({}));
  return { ok: r.ok, datos };
}

export default function RoleBar() {
  const [rol, sesion] = useRol();

  async function salir() {
    await fetch("/api/sesion", { method: "DELETE" });
    avisarCambioSesion();
    window.location.href = "/ingresar";
  }

  if (!sesion) {
    return <Link href="/ingresar" className="rounded bg-marca-acento px-3 py-1 text-sm text-white">Ingreso equipo</Link>;
  }
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="text-white/80">{sesion.correo}</span>
      <span className="rounded bg-white/10 px-2 py-0.5 capitalize">{rol}</span>
      <button onClick={salir} className="rounded bg-white/10 px-2 py-1 text-white/80 hover:bg-white/20">Salir</button>
    </div>
  );
}
