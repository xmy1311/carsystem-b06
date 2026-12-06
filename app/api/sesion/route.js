import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { COOKIE, firmar, verificar } from "../../../lib/session";
import { rolInvitado, accesoHasta, esDesarrolloLocal } from "../../../lib/invitados";
import { registrarAuditoria, getSegundoFactor, guardarSegundoFactor } from "../../../lib/db";
import { nuevoSecreto, verificarCodigo, uriOtpauth } from "../../../lib/totp";
import { validarNueva, hashClave, verificarClave } from "../../../lib/clave";

export const dynamic = "force-dynamic";
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PASO1 = "carsystem_paso1"; // cookie corta entre el correo y el código 2FA
const MAX_INTENTOS = 5;
const seguro = process.env.NODE_ENV === "production";

// GET /api/sesion → sesión actual { correo, rol } o null
export async function GET(request) {
  const s = await verificar(request.cookies.get(COOKIE)?.value);
  return NextResponse.json({
    sesion: s ? { correo: s.correo, rol: s.rol } : null,
    accesoHasta: accesoHasta().toISOString(),
    desarrolloLocal: esDesarrolloLocal(),
  });
}

// POST /api/sesion
//   { paso: "correo", correo }            → correo invitado: pide contraseña y código (QR la primera vez)
//   { paso: "codigo", clave, codigo }     → contraseña + código 2FA correctos: abre la sesión.
//     Si el usuario aún no tiene contraseña, la crea en este paso (el código 2FA prueba que es él).
export async function POST(request) {
  const b = await request.json().catch(() => ({}));
  if (Date.now() > accesoHasta().getTime()) {
    return NextResponse.json({ error: "El acceso al prototipo terminó el 12 de diciembre de 2026." }, { status: 403 });
  }
  return b.paso === "codigo" ? pasoCodigo(request, b) : pasoCorreo(b);
}

async function pasoCorreo(b) {
  const correo = String(b.correo || "").trim().toLowerCase();
  if (!CORREO.test(correo)) return NextResponse.json({ error: "Escribe un correo válido." }, { status: 400 });

  const rol = rolInvitado(correo);
  if (!rol) {
    await registrarAuditoria({ entidad: "sesion", entidadId: "", accion: "ingreso_rechazado", usuario: correo });
    return NextResponse.json({ error: "Este correo no está invitado. El ingreso es solo para asesores y gerencia del equipo y el jurado." }, { status: 403 });
  }

  let factor = await getSegundoFactor(correo);
  let enrolamiento = null;
  if (!factor?.activado) {
    // Primera vez: se crea el secreto y se muestra el QR una sola vez, hasta que se confirme con un código.
    if (!factor?.secreto) factor = await guardarSegundoFactor(correo, { secreto: nuevoSecreto(), activado: false });
    const uri = uriOtpauth(correo, factor.secreto);
    enrolamiento = { qr: await QRCode.toDataURL(uri, { margin: 1, width: 220 }), secretoManual: factor.secreto };
  }

  const exp = Date.now() + 10 * 60 * 1000;
  const res = NextResponse.json({ paso: "codigo", correo, enrolar: Boolean(enrolamiento), crearClave: !factor?.clave_hash, ...enrolamiento });
  res.cookies.set(PASO1, await firmar({ correo, rol, intentos: 0, exp }), {
    httpOnly: true, secure: seguro, sameSite: "strict", path: "/api/sesion", expires: new Date(exp),
  });
  return res;
}

async function pasoCodigo(request, b) {
  const pre = await verificar(request.cookies.get(PASO1)?.value);
  if (!pre) return NextResponse.json({ error: "El paso del correo venció. Vuelve a escribir tu correo." }, { status: 401 });
  if (pre.intentos >= MAX_INTENTOS) {
    return NextResponse.json({ error: "Demasiados intentos. Vuelve a empezar con tu correo." }, { status: 429 });
  }

  const factor = await getSegundoFactor(pre.correo);
  const creando = !factor?.clave_hash;
  if (creando) {
    const problema = validarNueva(b.clave);
    if (problema) return NextResponse.json({ error: problema }, { status: 400 });
  }
  const claveOk = creando || verificarClave(b.clave, factor.clave_hash);
  if (!factor?.secreto || !claveOk || !verificarCodigo(factor.secreto, b.codigo)) {
    await registrarAuditoria({ entidad: "sesion", entidadId: "", accion: "ingreso_2fa_rechazado", usuario: pre.correo });
    const res = NextResponse.json({ error: "Contraseña o código incorrectos. Usa el código actual de tu app autenticadora." }, { status: 401 });
    res.cookies.set(PASO1, await firmar({ ...pre, intentos: pre.intentos + 1 }), {
      httpOnly: true, secure: seguro, sameSite: "strict", path: "/api/sesion", expires: new Date(pre.exp),
    });
    return res;
  }

  const cambios = {};
  if (!factor.activado) Object.assign(cambios, { activado: true, activado_en: new Date().toISOString() });
  if (creando) cambios.clave_hash = hashClave(b.clave);
  if (Object.keys(cambios).length) await guardarSegundoFactor(pre.correo, cambios);

  const exp = Math.min(Date.now() + 8 * 3600 * 1000, accesoHasta().getTime()); // sesión de 8 horas como máximo
  await registrarAuditoria({ entidad: "sesion", entidadId: "", accion: "ingreso_2fa", usuario: pre.correo });
  const res = NextResponse.json({ sesion: { correo: pre.correo, rol: pre.rol } });
  res.cookies.set(COOKIE, await firmar({ correo: pre.correo, rol: pre.rol, exp }), {
    httpOnly: true, secure: seguro, sameSite: "lax", path: "/", expires: new Date(exp),
  });
  res.cookies.set(PASO1, "", { httpOnly: true, path: "/api/sesion", maxAge: 0 });
  return res;
}

// DELETE /api/sesion → cerrar sesión
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
