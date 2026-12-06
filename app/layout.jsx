import "./globals.css";
import Link from "next/link";
import RoleBar from "../components/RoleBar";

export const metadata = {
  title: "Carsystem · Una solicitud, un hilo",
  description: "Prototipo del flujo de cotización de Carsystem",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className="font-cuerpo">
        <header className="bg-marca-primario text-white">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="font-titulo text-lg font-bold">
              Carsystem <span className="text-marca-acento">·</span> una solicitud, un hilo
            </Link>
            <nav className="flex gap-3 text-sm">
              <Link href="/cliente" className="hover:text-marca-acento">Cliente</Link>
              <Link href="/asesor" className="hover:text-marca-acento">Asesor</Link>
              <Link href="/gerencia" className="hover:text-marca-acento">Gerencia</Link>
              <Link href="/seguridad" className="hover:text-marca-acento">Seguridad</Link>
            </nav>
            <RoleBar />
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
