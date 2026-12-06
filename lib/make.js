// Avisos a Make por webhook (correo al cliente, aviso al asesor, seguimiento).
// Si MAKE_WEBHOOK_URL no está configurada, no hace nada. Nunca bloquea el flujo.
export async function notificarMake(evento, datos) {
  const url = process.env.MAKE_WEBHOOK_URL;
  if (!url) return { enviado: false, motivo: "MAKE_WEBHOOK_URL sin configurar" };
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ evento, enviado_en: new Date().toISOString(), ...datos }),
    });
    return { enviado: r.ok };
  } catch {
    return { enviado: false, motivo: "Make no respondió" };
  }
}
