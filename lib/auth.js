// Rol del usuario, leído SIEMPRE en el servidor desde la sesión firmada (control 1 y 2).
import { COOKIE, verificar } from "./session";

export async function sesionDe(request) {
  return verificar(request.cookies.get(COOKIE)?.value);
}

export async function rolDe(request) {
  return (await sesionDe(request))?.rol || null;
}

export async function usuarioDe(request) {
  return (await sesionDe(request))?.correo || "cliente web";
}

/** Devuelve un mensaje de error si el rol no está permitido; null si puede seguir. */
export async function exigirRol(request, permitidos) {
  const rol = await rolDe(request);
  if (!rol) return "Inicia sesión con tu correo invitado y tu código 2FA.";
  return permitidos.includes(rol) ? null : `Acción permitida solo para: ${permitidos.join(", ")}.`;
}
