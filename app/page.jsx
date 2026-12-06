import Link from "next/link";

export default function Home() {
  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-white p-6 shadow-sm">
        <h1 className="font-titulo text-2xl font-bold text-marca-primario">
          El repuesto correcto, a tiempo.
        </h1>
        <p className="mt-2 text-marca-texto/80">
          Prototipo del flujo de cotización de Carsystem. Cada solicitud es un hilo con dueño,
          registro y respuesta rápida. El cliente cotiza sin crear cuenta; asesores y gerencia ingresan con correo invitado y código 2FA.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Tarjeta href="/cliente" titulo="1. Cliente" texto="Sin registrarte: busca la referencia y pide la cotización. Con stock, el precio llega en segundos." />
        <Tarjeta href="/asesor" titulo="2. Asesor" texto="Sin stock, la IA redacta un borrador; tú confirmas el precio y cierras con motivo." />
        <Tarjeta href="/gerencia" titulo="3. Gerencia" texto="Tablero con línea base y metas: el tiempo cambia al actualizar." />
      </section>

      <p className="text-sm text-marca-texto/60">
        Datos del expediente de Carsystem: 12 referencias reales con existencias del conteo físico (INV-01) y línea base de 96 cotizaciones (COT-01).
      </p>
    </div>
  );
}

function Tarjeta({ href, titulo, texto }) {
  return (
    <Link href={href} className="block rounded-xl bg-white p-5 shadow-sm hover:ring-2 hover:ring-marca-acento">
      <h2 className="font-titulo font-bold text-marca-primario">{titulo}</h2>
      <p className="mt-1 text-sm text-marca-texto/70">{texto}</p>
    </Link>
  );
}
