import { NextResponse } from "next/server";
import { getReferencia, crearCotizacion, registrarAuditoria } from "../../../lib/db";
import { calcularPrecio, hayExistencias, config, CANALES, TIPOS_CLIENTE } from "../../../lib/rules";
import { clasificarYRedactar } from "../../../lib/ia";
import { notificarMake } from "../../../lib/make";
import { usuarioDe } from "../../../lib/auth";

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CAMPANA = /^[A-Z0-9-]{2,20}$/;

// POST /api/cotizar
// { referenciaId, cantidad, tipoCliente, canal, nombre, correo, mensaje?, campana?, autorizacion1581, autorizaSeguimiento? }
// Con existencias: precio y vigencia en segundos + correo por Make.
// Sin existencias: Gemini clasifica y redacta, queda pendiente y Make avisa al asesor.
export async function POST(request) {
  const b = await request.json().catch(() => ({}));
  const cantidad = Number(b.cantidad);
  const nombre = String(b.nombre || "").trim();
  const correo = String(b.correo || "").trim().toLowerCase();
  const campana = b.campana ? String(b.campana).trim().toUpperCase() : null;

  // Validación de entradas (control 3) + Ley 1581 obligatoria
  const errores = [];
  if (!b.referenciaId) errores.push("referencia");
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > config.limites.cantidadMaxima) errores.push(`cantidad (1 a ${config.limites.cantidadMaxima})`);
  if (!TIPOS_CLIENTE.includes(b.tipoCliente)) errores.push("tipo de cliente");
  if (!CANALES.includes(b.canal)) errores.push("canal");
  if (nombre.length < 2 || nombre.length > 80) errores.push("nombre");
  if (!CORREO.test(correo)) errores.push("correo válido");
  if (campana && !CAMPANA.test(campana)) errores.push("código de campaña");
  if (errores.length) return NextResponse.json({ error: `Revisa: ${errores.join(", ")}.` }, { status: 400 });
  if (b.autorizacion1581 !== true) {
    return NextResponse.json({ error: "Falta la autorización de tratamiento de datos (Ley 1581 de 2012)." }, { status: 400 });
  }

  const quien = await usuarioDe(request);
  const ref = await getReferencia(b.referenciaId);
  if (!ref) return NextResponse.json({ error: "Referencia no encontrada." }, { status: 404 });

  const ahora = new Date().toISOString();
  const comun = {
    referencia_id: ref.id,
    cantidad,
    tipo_cliente: b.tipoCliente,
    canal: b.canal,
    campana,
    cliente_nombre: nombre,
    cliente_correo: correo,
    mensaje: b.mensaje ? String(b.mensaje).slice(0, 800) : null,
    autorizacion_1581: true,
    autoriza_seguimiento: b.autorizaSeguimiento === true,
    creada_en: ahora,
  };

  if (hayExistencias(ref, cantidad)) {
    const { precioUnitario, total, vigenciaHasta } = calcularPrecio(ref, b.tipoCliente, cantidad);
    const cot = await crearCotizacion({
      ...comun,
      precio_unitario: precioUnitario,
      precio: total,
      vigencia_hasta: vigenciaHasta,
      estado: "respondida",
      respuesta_automatica: true,
      respondida_en: new Date().toISOString(),
      usuario: "sistema",
    });
    await registrarAuditoria({ entidad: "cotizacion", entidadId: cot.id, accion: "respuesta_automatica", usuario: quien, detalle: { precio: total } });
    await notificarMake("respuesta_automatica", {
      cotizacion_id: cot.id, correo, nombre, producto: ref.nombre, cantidad, precio: total, vigencia_hasta: vigenciaHasta,
      autoriza_seguimiento: comun.autoriza_seguimiento,
    });
    return NextResponse.json({ sinStock: false, cotizacion: { id: cot.id, precio: total, precio_unitario: precioUnitario, vigencia_hasta: vigenciaHasta } });
  }

  // Sin existencias suficientes: no hay precio; la IA prepara y el asesor confirma.
  const ia = await clasificarYRedactar(ref, comun.mensaje);
  const cot = await crearCotizacion({
    ...comun,
    estado: "pendiente",
    respuesta_automatica: false,
    urgencia: ia.urgencia,
    borrador_ia: ia.borrador,
    usuario: "sistema",
  });
  await registrarAuditoria({ entidad: "cotizacion", entidadId: cot.id, accion: "creada_sin_existencias", usuario: quien, detalle: { urgencia: ia.urgencia, ia: ia.fuente } });
  await notificarMake("aviso_asesor", { cotizacion_id: cot.id, producto: ref.nombre, cantidad, urgencia: ia.urgencia });
  return NextResponse.json({ sinStock: true, cotizacion: { id: cot.id } });
}
