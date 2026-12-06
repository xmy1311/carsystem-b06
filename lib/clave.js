// Contraseñas del equipo: se guardan solo como hash scrypt con sal (nunca en texto plano).
import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto";

export const MIN_LARGO = 10;

export function validarNueva(clave) {
  const c = String(clave || "");
  if (c.length < MIN_LARGO) return `La contraseña debe tener al menos ${MIN_LARGO} caracteres.`;
  if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(c) || !/\d/.test(c)) return "La contraseña debe combinar letras y números.";
  return null;
}

export function hashClave(clave) {
  const sal = randomBytes(16);
  const hash = scryptSync(String(clave), sal, 32);
  return `scrypt$${sal.toString("base64")}$${hash.toString("base64")}`;
}

export function verificarClave(clave, guardado) {
  try {
    const [tipo, salB64, hashB64] = String(guardado || "").split("$");
    if (tipo !== "scrypt") return false;
    const esperado = Buffer.from(hashB64, "base64");
    const calculado = scryptSync(String(clave || ""), Buffer.from(salB64, "base64"), esperado.length);
    return timingSafeEqual(calculado, esperado);
  } catch {
    return false;
  }
}
