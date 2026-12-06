// Reglas de negocio de Carsystem. Viven en el SERVIDOR, no en la pantalla.
// La IA nunca entra aquí: el precio lo calcula esta función.
import seed from "../data/seed.json";
import config from "../data/config.json";

export { config };
export const lineaBase = seed.lineaBase;
export const metas = config.metas;
export const CANALES = config.canales;
export const TIPOS_CLIENTE = config.tiposCliente;
export const MOTIVOS_PERDIDA = config.motivosPerdida;

/** Precio mínimo permitido: costo + margen mínimo (ninguna regla ni oferta vende por debajo). */
export function precioMinimo(ref) {
  return Math.ceil(Number(ref.costo) * (1 + config.precios.margenMinimoPct / 100));
}

/**
 * Precio unitario según tipo de cliente y oferta vigente, con piso en costo + margen.
 * Devuelve { precioUnitario, total, vigenciaHasta, ajustadoAlMinimo }.
 */
export function calcularPrecio(ref, tipoCliente, cantidad = 1) {
  let precio = Number(ref.precio_lista);
  if (tipoCliente === "taller") precio *= 1 - config.precios.descuentoTallerPct / 100;

  const oferta = config.ofertaInauguracion;
  if (oferta.activa && oferta.vigenteHasta && new Date() <= new Date(oferta.vigenteHasta)) {
    precio *= 1 - oferta.descuentoPct / 100;
  }

  precio = Math.round(precio);
  const minimo = precioMinimo(ref);
  const ajustadoAlMinimo = precio < minimo;
  if (ajustadoAlMinimo) precio = minimo;

  const vigenciaHasta = new Date(Date.now() + config.precios.vigenciaHoras * 3600 * 1000).toISOString();
  return { precioUnitario: precio, total: precio * cantidad, vigenciaHasta, ajustadoAlMinimo };
}

/** Hay existencias si el stock físico cubre la cantidad pedida. */
export function hayExistencias(ref, cantidad) {
  return Number(ref.existencias) >= Number(cantidad);
}

/** Alerta de reposición: existencias por debajo del mínimo del inventario. */
export function necesitaReposicion(ref) {
  return ref.stock_minimo != null && Number(ref.existencias) < Number(ref.stock_minimo);
}
