# Cambios v2.2 (6 de diciembre de 2026)

- El cliente cotiza sin iniciar sesión: `/cliente`, `/api/catalogo` y `/api/cotizar` son públicos (sin costos).
- Ingreso del equipo (asesor y gerencia) con doble autenticación: correo invitado + contraseña propia (hash scrypt, se crea en el primer ingreso) + código TOTP de app autenticadora, con QR la primera vez (como la versión de v0).
- Tabla `usuarios_2fa` en Supabase; máximo 5 intentos de código por paso; auditoría de ingresos, rechazos y códigos fallidos.
- Gemini con tiempo máximo de 20 s, registro de errores y modelo por defecto `gemini-3.5-flash-lite`.

# Cambios v2.1 (6 de diciembre de 2026)

- Seguridad traída de la versión publicada en v0: ingreso solo con correo invitado (lista INVITADOS con rol por correo), acceso hasta el 12/12/2026 11:59 p. m., rechazo de correos externos.
- Sesión firmada (HMAC-SHA256) en cookie httpOnly; el rol ya no viaja en un encabezado que cualquiera puede cambiar.
- `middleware.js` bloquea páginas y API sin sesión; públicas solo /ingresar, /seguridad y los reportes agregados.
- Página /seguridad con los 8 controles, cómo verificarlos y las decisiones de nube.
- Auditoría con el correo de quien hace cada cambio, incluidos ingresos y rechazos.

# Cambios v2 (6 de diciembre de 2026)

- Flujo: la bandeja del asesor muestra pendientes y respondidas; ambas ramas se cierran; campo cantidad; sin existencias = cantidad mayor que el stock físico.
- Datos: 12 referencias reales, histórico de 96 cotizaciones, clientes, ventas y campañas desde los CSV del expediente; línea base calculada (mediana 4 h, cierre 45,8 %).
- Catálogo por marca, línea y año sobre el campo de compatibilidad.
- Canal Correo; motivos de pérdida en lista; nombre, correo, mensaje, código de campaña y autorización de seguimiento separada.
- Seguridad: el cliente ya no recibe el costo; rol validado en el servidor en todas las rutas; solo gerencia cambia precios (con piso costo + margen); auditoría escrita en cada cambio; RLS en el esquema.
- IA: clasifica urgencia y redacta automáticamente al llegar la solicitud; usa la base de conocimiento; respuesta en JSON; clave en encabezado; modelo configurable.
- Make: cuatro eventos por webhook (respuesta automática, aviso al asesor, respuesta del asesor, seguimiento).
- Reporte: indicadores de respuestas automáticas, canal, conversión por segmento y por campaña, ROAS del expediente; `/api/reporte/filas` para Power BI.
- Gerencia: tabla de precios editable, alerta de reposición bajo el stock mínimo y últimos cambios.
- Técnico: imports JSON sin `assert`, `npm run seed` con `--env-file`, descuento por cantidad, `randomUUID` de `node:crypto`. Compila con `next build` y se probaron las dos ramas.
