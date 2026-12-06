"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { avisarCambioSesion } from "../../components/RoleBar";

const INICIO = { asesor: "/asesor", gerencia: "/gerencia" };

async function enviar(cuerpo) {
  const r = await fetch("/api/sesion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
  return { ok: r.ok, datos: await r.json().catch(() => ({ error: "El servidor no respondió bien. Intenta de nuevo." })) };
}

function Paso({ n, actual, texto }) {
  return (
    <div className={`flex items-center gap-2 text-sm ${actual === n ? "font-semibold text-marca-primario" : "text-marca-texto/50"}`}>
      <span className={`flex h-6 w-6 items-center justify-center rounded-full ${actual === n ? "bg-marca-acento text-white" : "bg-gray-200"}`}>{n}</span>
      {texto}
    </div>
  );
}

export default function IngresarPage() {
  const [paso, setPaso] = useState(1);
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [clave2, setClave2] = useState("");
  const [codigo, setCodigo] = useState("");
  const [crearClave, setCrearClave] = useState(false);
  const [enrolamiento, setEnrolamiento] = useState(null);
  const [error, setError] = useState("");
  const [info, setInfo] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    fetch("/api/sesion", { cache: "no-store" }).then((r) => r.json()).then(setInfo).catch(() => {});
  }, []);

  function reiniciar() {
    setPaso(1); setClave(""); setClave2(""); setCodigo(""); setError("");
  }

  async function pasoCorreo(e) {
    e.preventDefault();
    setError(""); setEnviando(true);
    const { ok, datos } = await enviar({ paso: "correo", correo });
    setEnviando(false);
    if (!ok) return setError(datos.error || "No fue posible continuar.");
    setEnrolamiento(datos.enrolar ? { qr: datos.qr, secretoManual: datos.secretoManual } : null);
    setCrearClave(Boolean(datos.crearClave));
    setPaso(2);
  }

  async function pasoCodigo(e) {
    e.preventDefault();
    setError("");
    if (crearClave && clave !== clave2) return setError("Las dos contraseñas no coinciden.");
    setEnviando(true);
    const { ok, datos } = await enviar({ paso: "codigo", clave, codigo });
    setEnviando(false);
    if (!ok) {
      if (datos.error?.includes("venció") || datos.error?.includes("Demasiados")) reiniciar();
      setCodigo("");
      return setError(datos.error || "Contraseña o código incorrectos.");
    }
    avisarCambioSesion();
    const volver = new URLSearchParams(window.location.search).get("volver");
    window.location.href = volver && volver.startsWith("/") && !volver.startsWith("//") ? volver : INICIO[datos.sesion.rol];
  }

  return (
    <div className="mx-auto max-w-md space-y-4">
      <section className="rounded-xl bg-white p-6 shadow-sm">
        <h1 className="font-titulo text-2xl font-bold text-marca-primario">Ingreso del equipo</h1>
        <p className="mt-2 text-sm text-marca-texto/70">
          Para asesores y gerencia: correo invitado, contraseña y código de tu app autenticadora. Acceso vigente hasta el 12/12/2026, 11:59 p. m.
        </p>
        <p className="mt-1 text-sm text-marca-texto/70">
          ¿Eres cliente? <Link href="/cliente" className="text-marca-acento underline">Cotiza aquí sin registrarte</Link>.
        </p>

        <div className="mt-4 flex gap-6">
          <Paso n={1} actual={paso} texto="Correo invitado" />
          <Paso n={2} actual={paso} texto="Contraseña y código 2FA" />
        </div>

        {paso === 1 && (
          <form onSubmit={pasoCorreo} className="mt-4 space-y-3">
            <label className="block text-sm">Correo invitado
              <input type="email" required value={correo} onChange={(e) => setCorreo(e.target.value)}
                autoComplete="username" className="mt-1 w-full rounded border px-3 py-2" />
            </label>
            <button disabled={enviando} className="w-full rounded bg-marca-acento px-4 py-2 text-white disabled:opacity-50">
              {enviando ? "Verificando…" : "Continuar"}
            </button>
          </form>
        )}

        {paso === 2 && (
          <form onSubmit={pasoCodigo} className="mt-4 space-y-3">
            <p className="text-sm text-marca-texto/70">Correo: <b>{correo}</b> · <button type="button" className="underline" onClick={reiniciar}>cambiar</button></p>

            {enrolamiento && (
              <div className="rounded border border-amber-200 bg-amber-50 p-3 text-sm">
                <p className="font-medium">Primera vez: activa tu segundo factor.</p>
                <p className="mt-1">Escanea este QR con Google Authenticator, Microsoft Authenticator o Authy. Se muestra hasta que lo actives.</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={enrolamiento.qr} alt="Código QR para la app autenticadora" width={220} height={220} className="mx-auto my-3" />
                <p className="text-xs text-marca-texto/70">¿No puedes escanear? Escribe esta clave en la app: <code className="break-all">{enrolamiento.secretoManual}</code></p>
              </div>
            )}

            {crearClave ? (
              <>
                <p className="rounded bg-blue-50 p-2 text-xs">Crea tu contraseña: mínimo 10 caracteres, con letras y números. Solo tú la conoces.</p>
                <label className="block text-sm">Nueva contraseña
                  <input type="password" required minLength={10} value={clave} onChange={(e) => setClave(e.target.value)}
                    autoComplete="new-password" className="mt-1 w-full rounded border px-3 py-2" />
                </label>
                <label className="block text-sm">Repite la contraseña
                  <input type="password" required minLength={10} value={clave2} onChange={(e) => setClave2(e.target.value)}
                    autoComplete="new-password" className="mt-1 w-full rounded border px-3 py-2" />
                </label>
              </>
            ) : (
              <label className="block text-sm">Contraseña
                <input type="password" required value={clave} onChange={(e) => setClave(e.target.value)}
                  autoComplete="current-password" className="mt-1 w-full rounded border px-3 py-2" />
              </label>
            )}

            <label className="block text-sm">Código de 6 dígitos de tu app
              <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="mt-1 w-full rounded border px-3 py-2 tracking-[0.4em]" />
            </label>
            <button disabled={enviando || codigo.length !== 6 || !clave} className="w-full rounded bg-marca-acento px-4 py-2 text-white disabled:opacity-50">
              {enviando ? "Verificando…" : crearClave ? "Crear contraseña e ingresar" : "Ingresar"}
            </button>
          </form>
        )}
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </section>

      <section className="rounded-xl bg-white p-5 text-sm shadow-sm">
        <h2 className="font-titulo font-bold text-marca-primario">Para el jurado</h2>
        <p className="mt-1 text-marca-texto/70">
          El cliente cotiza sin cuenta en <Link href="/cliente" className="underline">/cliente</Link>. Para la bandeja del asesor y el tablero de gerencia
          hay un usuario de prueba por rol; el correo y la contraseña se entregan en el formulario docente. Al primer ingreso se escanea el QR y luego
          se usa el código de la app. Prueba con <code>externo@gmail.com</code> para ver el rechazo.
        </p>
        {info?.desarrolloLocal && (
          <p className="mt-2 rounded bg-amber-50 p-2 text-xs">Modo local: asesor@local.test · gerencia@local.test</p>
        )}
      </section>
    </div>
  );
}
