// Lista blanca de correos invitados del equipo (asesor y gerencia) con su rol.
// El cliente NO inicia sesión: cotiza desde /cliente sin cuenta.
// Se define en la variable de entorno INVITADOS, nunca en el repositorio:
//   INVITADOS=jurado.asesor@ejemplo.com:asesor,jurado.gerencia@ejemplo.com:gerencia
// El acceso vence en ACCESO_HASTA (por defecto el 12 de diciembre de 2026 a las 11:59 p. m., hora de Colombia).
const ROLES = ["asesor", "gerencia"];

// Solo en desarrollo local y sin INVITADOS: tres usuarios de prueba para correr la app.
const LOCALES = "asesor@local.test:asesor,gerencia@local.test:gerencia";

export function accesoHasta() {
  return new Date(process.env.ACCESO_HASTA || "2026-12-12T23:59:00-05:00");
}

export function listaInvitados() {
  const crudo = process.env.INVITADOS || (process.env.NODE_ENV === "production" ? "" : LOCALES);
  const mapa = new Map();
  for (const par of crudo.split(",")) {
    const [correo, rol] = par.split(":").map((s) => (s || "").trim().toLowerCase());
    if (correo && ROLES.includes(rol)) mapa.set(correo, rol);
  }
  return mapa;
}

export function rolInvitado(correo) {
  return listaInvitados().get(String(correo || "").trim().toLowerCase()) || null;
}

export const esDesarrolloLocal = () => !process.env.INVITADOS && process.env.NODE_ENV !== "production";
