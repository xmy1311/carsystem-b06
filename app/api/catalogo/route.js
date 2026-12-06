import { NextResponse } from "next/server";
import { getReferencias } from "../../../lib/db";
import { coincide } from "../../../lib/compat";
import { rolDe } from "../../../lib/auth";
import { necesitaReposicion } from "../../../lib/rules";

export const dynamic = "force-dynamic";

// GET /api/catalogo?q=&marca=&linea=&anio=
// El cliente NUNCA recibe el costo (control 2): se quita aquí, en el servidor.
export async function GET(request) {
  const rol = await rolDe(request);
  const p = new URL(request.url).searchParams;
  const filtro = { q: p.get("q"), marca: p.get("marca"), linea: p.get("linea"), anio: p.get("anio") };

  const refs = (await getReferencias()).filter((r) => coincide(r, filtro));
  const salida = refs.map((r) => {
    const { costo, stock_registrado, ...publico } = r;
    if (rol === "gerencia") return { ...r, reposicion: necesitaReposicion(r) };
    return publico;
  });
  return NextResponse.json({ referencias: salida });
}
