// Solo el equipo invitado (asesor y gerencia) entra a la bandeja y al tablero (control 1).
// Públicos: inicio, cotización del cliente (sin cuenta), inicio de sesión, seguridad y reportes agregados para Power BI.
import { NextResponse } from "next/server";
import { COOKIE, verificar } from "./lib/session";

const PUBLICAS = ["/cliente", "/ingresar", "/seguridad", "/api/sesion", "/api/reporte", "/api/catalogo", "/api/cotizar"];

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  if (pathname === "/" || PUBLICAS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return NextResponse.next();

  const sesion = await verificar(request.cookies.get(COOKIE)?.value);
  if (sesion) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Inicia sesión con tu correo invitado y tu código 2FA." }, { status: 401 });
  }
  const url = request.nextUrl.clone();
  url.pathname = "/ingresar";
  url.search = pathname === "/" ? "" : `?volver=${encodeURIComponent(pathname + request.nextUrl.search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
