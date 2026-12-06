// Capa de datos. Usa Supabase si hay variables de entorno; si no, un store en
// memoria sembrado desde seed.json (SOLO desarrollo local: en Vercel no persiste).
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import seed from "../data/seed.json";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const usandoSupabase = Boolean(url && key);
const supabase = usandoSupabase ? createClient(url, key, { auth: { persistSession: false } }) : null;

export const backend = usandoSupabase ? "supabase" : "memoria";

// ---- Store en memoria (fallback de desarrollo) ----
const g = globalThis;
g.__carsystemMem ??= {
  referencias: structuredClone(seed.referencias),
  cotizaciones: [],
  auditoria: [],
};
const mem = g.__carsystemMem;

function revisar({ data, error }) {
  if (error) throw new Error(`Supabase: ${error.message}`);
  return data;
}

// ---------- Referencias ----------
export async function getReferencias() {
  if (usandoSupabase) return revisar(await supabase.from("referencias").select("*").order("id")) || [];
  return mem.referencias;
}

export async function getReferencia(id) {
  if (usandoSupabase) return revisar(await supabase.from("referencias").select("*").eq("id", id).maybeSingle());
  return mem.referencias.find((r) => r.id === id) || null;
}

export async function actualizarReferencia(id, cambios) {
  if (usandoSupabase) return revisar(await supabase.from("referencias").update(cambios).eq("id", id).select().single());
  const ref = mem.referencias.find((r) => r.id === id);
  if (ref) Object.assign(ref, cambios);
  return ref;
}

/** Descuenta la cantidad vendida (nunca deja existencias negativas). */
export async function descontarExistencias(id, cantidad) {
  const ref = await getReferencia(id);
  if (!ref) return null;
  const nuevas = Math.max(0, Number(ref.existencias) - Number(cantidad || 1));
  return actualizarReferencia(id, { existencias: nuevas });
}

// ---------- Cotizaciones ----------
export async function crearCotizacion(cot) {
  if (usandoSupabase) return revisar(await supabase.from("cotizaciones").insert(cot).select().single());
  const row = { id: randomUUID(), creada_en: new Date().toISOString(), estado: "pendiente", ...cot };
  mem.cotizaciones.push(row);
  return row;
}

export async function getCotizacion(id) {
  if (usandoSupabase) return revisar(await supabase.from("cotizaciones").select("*").eq("id", id).maybeSingle());
  return mem.cotizaciones.find((c) => c.id === id) || null;
}

export async function actualizarCotizacion(id, cambios) {
  if (usandoSupabase) return revisar(await supabase.from("cotizaciones").update(cambios).eq("id", id).select().single());
  const row = mem.cotizaciones.find((c) => c.id === id);
  if (row) Object.assign(row, cambios);
  return row;
}

export async function listarCotizaciones() {
  if (usandoSupabase) return revisar(await supabase.from("cotizaciones").select("*").order("creada_en", { ascending: false })) || [];
  return [...mem.cotizaciones].sort((a, b) => b.creada_en.localeCompare(a.creada_en));
}

// ---------- Auditoría (control 6: usuario y hora de cada cambio) ----------
export async function registrarAuditoria({ entidad, entidadId, accion, usuario, detalle }) {
  const fila = { entidad, entidad_id: String(entidadId ?? ""), accion, usuario, detalle: detalle ? JSON.stringify(detalle) : null };
  if (usandoSupabase) {
    await supabase.from("auditoria").insert(fila);
    return;
  }
  mem.auditoria.push({ id: randomUUID(), en: new Date().toISOString(), ...fila });
}

export async function listarAuditoria(limite = 50) {
  if (usandoSupabase) return revisar(await supabase.from("auditoria").select("*").order("en", { ascending: false }).limit(limite)) || [];
  return [...mem.auditoria].reverse().slice(0, limite);
}

// ---------- Segundo factor (2FA) del equipo ----------
// Tabla usuarios_2fa: correo, secreto TOTP (base32), activado. Solo la API la lee (RLS sin políticas).
g.__carsystemMem.dosfa ??= {};

export async function getSegundoFactor(correo) {
  if (usandoSupabase) return revisar(await supabase.from("usuarios_2fa").select("*").eq("correo", correo).maybeSingle());
  return mem.dosfa[correo] || null;
}

export async function guardarSegundoFactor(correo, cambios) {
  if (usandoSupabase) {
    // Con secreto nuevo se crea (o reemplaza) la fila; sin secreto solo se actualiza (p. ej. activar),
    // porque un upsert sin "secreto" viola la restricción NOT NULL de la columna.
    const consulta = cambios.secreto
      ? supabase.from("usuarios_2fa").upsert({ correo, ...cambios }, { onConflict: "correo" })
      : supabase.from("usuarios_2fa").update(cambios).eq("correo", correo);
    return revisar(await consulta.select().single());
  }
  mem.dosfa[correo] = { correo, ...(mem.dosfa[correo] || {}), ...cambios };
  return mem.dosfa[correo];
}
