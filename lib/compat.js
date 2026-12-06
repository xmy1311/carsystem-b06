// Filtro del catálogo por marca, línea y año del vehículo.
// En el expediente la compatibilidad es texto libre, p. ej. "Mazda 3 (2014–2019); Mazda 2 (2015–2020)".

const sinTildes = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Rangos de años presentes en el texto: [[2014, 2019], ...]. */
function rangos(texto) {
  return [...String(texto || "").matchAll(/\((\d{4})\s*[\u2013-]\s*(\d{4})\)/g)].map((m) => [Number(m[1]), Number(m[2])]);
}

export function coincide(ref, { q, marca, linea, anio }) {
  const texto = sinTildes(`${ref.nombre} ${ref.categoria} ${ref.fabricante} ${ref.compatibilidad} ${ref.id}`);
  const compat = sinTildes(ref.compatibilidad);
  if (q && !sinTildes(q).split(/\s+/).every((p) => texto.includes(p))) return false;
  if (marca && !compat.includes(sinTildes(marca))) return false;
  if (linea && !compat.includes(sinTildes(linea))) return false;
  if (anio) {
    const r = rangos(ref.compatibilidad);
    // Sin rango de años en el texto: no se descarta (lo confirma el asesor).
    if (r.length && !r.some(([a, b]) => Number(anio) >= a && Number(anio) <= b)) return false;
  }
  return true;
}
