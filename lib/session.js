// Sesión firmada en una cookie httpOnly (control 1).
// Usa Web Crypto (HMAC-SHA256), que funciona en el middleware (edge) y en las rutas (Node).
export const COOKIE = "carsystem_sesion";
const enc = new TextEncoder();

const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const desdeB64url = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

function secreto() {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production") throw new Error("Falta SESSION_SECRET (mínimo 32 caracteres).");
  return "solo-desarrollo-local-no-usar-en-produccion-0000";
}

async function clave() {
  return crypto.subtle.importKey("raw", enc.encode(secreto()), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

/** Crea el valor de la cookie: datos.firma */
export async function firmar(datos) {
  const cuerpo = b64url(enc.encode(JSON.stringify(datos)));
  const firma = await crypto.subtle.sign("HMAC", await clave(), enc.encode(cuerpo));
  return `${cuerpo}.${b64url(firma)}`;
}

/** Devuelve { correo, rol, exp } si la cookie es válida y no ha vencido; si no, null. */
export async function verificar(valor) {
  try {
    if (!valor || !valor.includes(".")) return null;
    const [cuerpo, firma] = valor.split(".");
    const ok = await crypto.subtle.verify("HMAC", await clave(), desdeB64url(firma), enc.encode(cuerpo));
    if (!ok) return null;
    const datos = JSON.parse(new TextDecoder().decode(desdeB64url(cuerpo)));
    if (!datos.exp || Date.now() > datos.exp) return null;
    return datos;
  } catch {
    return null;
  }
}
