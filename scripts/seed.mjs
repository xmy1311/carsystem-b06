// Carga data/seed.json (datos del expediente) en Supabase.
// Uso: npm run seed   (lee .env.local con --env-file; requiere Node 20.6 o superior)
import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local.");
  process.exit(1);
}

const seed = JSON.parse(await readFile(new URL("../data/seed.json", import.meta.url), "utf8"));
const supabase = createClient(url, key, { auth: { persistSession: false } });

const tablas = [
  ["referencias", seed.referencias],
  ["clientes", seed.clientes],
  ["cotizaciones_historicas", seed.historico],
  ["ventas", seed.ventas],
  ["campanas", seed.campanas],
];
for (const [tabla, filas] of tablas) {
  const { error } = await supabase.from(tabla).upsert(filas);
  if (error) {
    console.error(`Error cargando ${tabla}:`, error.message);
    process.exit(1);
  }
  console.log(`${tabla}: ${filas.length} filas`);
}
