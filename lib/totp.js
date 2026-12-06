// Segundo factor (2FA) con códigos TOTP de 6 dígitos cada 30 s (RFC 6238),
// compatibles con Google Authenticator, Microsoft Authenticator y Authy.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const ALFABETO = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const EMISOR = "Carsystem B-06";

/** Secreto nuevo de 160 bits en base32. */
export function nuevoSecreto() {
  let bits = "", salida = "";
  for (const b of randomBytes(20)) bits += b.toString(2).padStart(8, "0");
  for (let i = 0; i + 5 <= bits.length; i += 5) salida += ALFABETO[parseInt(bits.slice(i, i + 5), 2)];
  return salida;
}

function desdeBase32(texto) {
  let bits = "";
  for (const c of String(texto).replace(/=+$/, "").toUpperCase()) {
    const v = ALFABETO.indexOf(c);
    if (v >= 0) bits += v.toString(2).padStart(5, "0");
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}

/** Código de 6 dígitos para un contador dado (clave en bytes). */
export function hotp(clave, contador) {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(contador));
  const h = createHmac("sha1", clave).update(msg).digest();
  const o = h[h.length - 1] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1000000).padStart(6, "0");
}

/** Verifica el código aceptando un paso de 30 s antes o después (desfase del reloj). */
export function verificarCodigo(secreto, codigo, ahora = Date.now()) {
  const limpio = String(codigo || "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(limpio)) return false;
  const clave = desdeBase32(secreto);
  const paso = Math.floor(ahora / 30000);
  for (let d = -1; d <= 1; d++) {
    if (timingSafeEqual(Buffer.from(hotp(clave, paso + d)), Buffer.from(limpio))) return true;
  }
  return false;
}

/** Enlace otpauth:// que se convierte en el QR para la app autenticadora. */
export function uriOtpauth(correo, secreto) {
  const etiqueta = encodeURIComponent(`${EMISOR}:${correo}`);
  return `otpauth://totp/${etiqueta}?secret=${secreto}&issuer=${encodeURIComponent(EMISOR)}&algorithm=SHA1&digits=6&period=30`;
}

export const _base32 = desdeBase32; // solo para pruebas
