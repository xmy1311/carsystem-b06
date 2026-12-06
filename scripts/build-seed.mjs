// Genera data/seed.json a partir de los CSV del expediente (data/expediente/*.csv).
// Uso: npm run build-seed   (se corre una vez; el resultado se versiona)
// Solo datos del caso (control 5): no se inventa ninguna referencia, precio ni existencia.
import { readFile, writeFile } from "node:fs/promises";

const dir = new URL("../data/expediente/", import.meta.url);

// Parser CSV mínimo (comillas dobles, comas dentro de comillas, BOM).
function parseCSV(texto) {
  const t = texto.replace(/^﻿/, "");
  const filas = [];
  let fila = [], campo = "", enComillas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (enComillas) {
      if (c === '"' && t[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') enComillas = false;
      else campo += c;
    } else if (c === '"') enComillas = true;
    else if (c === ",") { fila.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      fila.push(campo); campo = "";
      if (fila.some((v) => v !== "")) filas.push(fila);
      fila = [];
    } else campo += c;
  }
  if (campo !== "" || fila.length) { fila.push(campo); filas.push(fila); }
  const [enc, ...datos] = filas;
  return datos.map((f) => Object.fromEntries(enc.map((k, j) => [k.trim(), (f[j] ?? "").trim()])));
}

const leer = async (nombre) => parseCSV(await readFile(new URL(nombre, dir), "utf8"));
const num = (v) => (v === "" || v == null ? null : Number(v));

const productos = await leer("productos.csv");
const inventario = await leer("inventario.csv");
const clientes = await leer("clientes.csv");
const cotizaciones = await leer("cotizaciones.csv");
const ventas = await leer("ventas.csv");
const campanas = await leer("campanas.csv");

const inv = Object.fromEntries(inventario.map((r) => [r.sku, r]));

// Catálogo: las 12 referencias reales. Existencias = stock FÍSICO (INV-01: el registrado no es confiable).
const referencias = productos.map((p) => {
  const i = inv[p.sku] || {};
  return {
    id: p.sku,
    nombre: p.producto,
    categoria: p.categoria,
    fabricante: p.marca,
    referencia_fabricante: p.referencia_fabricante,
    compatibilidad: p.compatibilidad,
    especificacion: p.especificacion,
    garantia_meses: num(p.garantia_meses),
    precio_lista: num(p.precio_cop),
    costo: num(i.costo_promedio_cop),
    existencias: num(i.stock_fisico),
    stock_registrado: num(i.stock_registrado),
    stock_minimo: num(i.stock_minimo),
    tiempo_reposicion_dias: num(i.tiempo_reposicion_dias),
  };
});

// Histórico del expediente (línea base). No se mezcla con las cotizaciones nuevas del prototipo.
const historico = cotizaciones.map((c) => ({
  id: c.cotizacion_id,
  fecha: c.fecha,
  cliente_id: c.cliente_id,
  referencia_id: c.sku,
  cantidad: num(c.cantidad),
  canal: c.canal || null,
  horas_respuesta: num(c.horas_respuesta),
  estado: c.estado.toLowerCase(),
  motivo_perdida: c.motivo_perdida || null,
}));

const mediana = (arr) => {
  const s = [...arr].sort((a, b) => a - b), m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const ganadas = historico.filter((c) => c.estado === "ganada").length;

const lineaBase = {
  fuente: "cotizaciones.csv del expediente (COT-01), jul–sep 2026",
  cotizaciones: historico.length,
  medianaRespuestaHoras: mediana(historico.map((c) => c.horas_respuesta)),
  tasaCierrePct: Math.round((ganadas / historico.length) * 1000) / 10,
  respuestasAutomaticasPct: 0,
  conCanalPct: Math.round((historico.filter((c) => c.canal).length / historico.length) * 1000) / 10,
  perdidasSinMotivo: historico.filter((c) => c.estado === "perdida" && (!c.motivo_perdida || c.motivo_perdida === "No registrado")).length,
};

const seed = {
  _nota: "Generado por scripts/build-seed.mjs desde data/expediente/*.csv. No editar a mano.",
  lineaBase,
  referencias,
  clientes: clientes.map((c) => ({
    id: c.cliente_id, nombre: c.nombre, segmento: c.segmento, canal_preferido: c.canal_preferido,
    zona: c.zona, condicion_pago: c.condicion_pago,
  })),
  historico,
  ventas: ventas.map((v) => ({ id: v.venta_id, cotizacion_id: v.cotizacion_id, fecha: v.fecha, cliente_id: v.cliente_id, referencia_id: v.sku, cantidad: num(v.cantidad), valor_cop: num(v.valor_cop) })),
  campanas: campanas.map((c) => ({
    id: c.campana_id, nombre: c.nombre, canal: c.canal, inversion_cop: num(c.inversion_cop),
    cotizaciones_con_origen: num(c.cotizaciones_con_origen), ventas_con_origen: num(c.ventas_con_origen),
    valor_ventas_con_origen_cop: num(c.valor_ventas_con_origen_cop),
  })),
};

await writeFile(new URL("../data/seed.json", import.meta.url), JSON.stringify(seed, null, 2) + "\n");
console.log(`seed.json: ${referencias.length} referencias, ${historico.length} cotizaciones históricas, línea base`, lineaBase);
