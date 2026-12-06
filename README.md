# Carsystem · Una solicitud, un hilo (prototipo)

Prototipo del flujo de cotización de Carsystem para el Bootcamp 2, nivel intermedio. Mesa B-06.
Stack: **Next.js 14 (App Router) + Tailwind**, datos en **Supabase**, IA con **Gemini** desde el servidor,
correos y seguimiento con **Make**, tablero en **Power BI**. Despliegue en **Vercel** (gratis, HTTPS).

Datos: los del expediente (`data/expediente/*.csv`). `npm run build-seed` los convierte en `data/seed.json`:
12 referencias reales con existencias del conteo físico (INV-01) y 96 cotizaciones históricas como línea base (COT-01).

## Correr en local
Requisitos: Node.js 20.6 o superior.
```bash
npm install
copy .env.example .env.local   # en cmd (en PowerShell: Copy-Item)
npm run dev                    # http://localhost:3000
```
Sin variables, la app usa datos en memoria y tres usuarios locales: `cliente@local.test`, `asesor@local.test`, `gerencia@local.test`.

## Supabase (obligatorio en Vercel)
En Vercel cada petición puede caer en un servidor distinto: sin Supabase, las cotizaciones se pierden entre pantallas.
1. Crea un proyecto en Supabase y corre `supabase/schema.sql` en el SQL Editor (activa RLS en todas las tablas).
2. En `.env.local`: `NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`.
3. `npm run seed` carga referencias, clientes, histórico, ventas y campañas.

## Gemini
`GEMINI_API_KEY` y `GEMINI_MODEL` (por defecto `gemini-3.5-flash-lite`) solo como variables de entorno del servidor.
La IA clasifica la urgencia y redacta el borrador cuando no hay existencias, usando `data/base-conocimiento.json`.
Nunca da precios: el precio lo calcula `lib/rules.js` y lo confirma el asesor. Sin clave, usa un borrador de respaldo.

## Make
Un webhook (`MAKE_WEBHOOK_URL`) recibe cuatro eventos con su campo `evento`:
| Evento | Cuándo | Qué hace el escenario |
| --- | --- | --- |
| `respuesta_automatica` | Cotización con existencias | Correo al cliente con precio y vigencia |
| `aviso_asesor` | Cotización sin existencias | Correo al asesor con la urgencia |
| `respuesta_asesor` | El asesor confirma | Correo al cliente con el mensaje revisado |
| `seguimiento` | Cierre, solo si el cliente autorizó | Encuesta si se ganó, oferta si se perdió por precio (máx. 2 mensajes) |
El recordatorio a las 24 h lo programa Make; para la prueba del jurado el plazo baja a 2 minutos.

## Power BI
Obtener datos → Web:
- `https://TU-URL/api/reporte` → línea base, metas e indicadores actuales.
- `https://TU-URL/api/reporte/filas` → una fila por cotización (histórico + prototipo), sin datos personales.
Al **Actualizar**, el tiempo de respuesta cambia tras cada cotización nueva. Guarda el `.pbix` en la carpeta de entrega.

## Acceso
- **Cliente:** cotiza sin cuenta en `/cliente` (catálogo y cotización públicos, nunca reciben el costo).
- **Asesor y gerencia:** dos pasos. 1) correo de `INVITADOS` (formato `correo:rol`, roles `asesor` o `gerencia`), vigente hasta `ACCESO_HASTA`;
  2) contraseña propia y código de 6 dígitos de una app autenticadora (TOTP). La primera vez se muestra un QR y la persona crea su contraseña
  (mínimo 10 caracteres, letras y números; se guarda solo como hash scrypt). Después se piden contraseña y código.
- Los secretos 2FA viven en la tabla `usuarios_2fa` de Supabase. Para reiniciar a alguien (olvidó la contraseña, cambió de celular o es el jurado), borra su fila en esa tabla: vuelve a ver el QR y crea una contraseña nueva.
- La sesión se firma con `SESSION_SECRET` en una cookie httpOnly y el rol se lee siempre en el servidor.

## Recorrido para el jurado
1. **Cliente** (`/cliente`, o `/cliente?c=CMP-01` desde una campaña): busca por marca, línea y año, elige una referencia
   y pide la cotización. Con cantidad menor o igual a las existencias → precio y vigencia en segundos.
2. **Cliente** pide una cantidad mayor que las existencias (p. ej. 20 unidades de FR-101) → la IA clasifica y redacta.
3. **Asesor** (`/asesor`): revisa el borrador, confirma el precio y envía; luego cierra Ganada o Perdida
   (con motivo de la lista). Ganada descuenta existencias y avisa si la referencia queda bajo el mínimo.
4. **Gerencia** (`/gerencia`): Actualizar y ver los indicadores contra línea base y meta, cambiar precios
   (nunca bajo costo + margen mínimo), ver alertas de reposición y la auditoría.

## Controles de seguridad
| # | Control | Dónde |
| --- | --- | --- |
| 1 | Acceso solo para usuarios invitados | `middleware.js`, `/api/sesion`, `lib/invitados.js`, `lib/session.js` |
| 2 | Solo gerencia cambia precios; el cliente no ve el costo | `/api/precios`, `/api/catalogo` |
| 3 | Campos y Ley 1581 obligatorios | `/api/cotizar` (validación en el servidor) y `schema.sql` (checks) |
| 4 | Clave de Gemini fuera de la interfaz | `lib/ia.js`, variables de entorno; `.env.local` en `.gitignore` |
| 5 | Solo datos del caso | `data/expediente/` → `data/seed.json` |
| 6 | Usuario y hora de cada cambio | tabla `auditoria`, `/api/auditoria` |
| 7 | Respaldo y restauración | Exportación CSV de las tablas de Supabase + `npm run seed`; detalle en `/seguridad` |
| 8 | La IA clasifica y redacta; el asesor confirma precio y cierre | `lib/ia.js`, `/api/confirmar`, `/api/cerrar` |

## Reglas provisionales
`data/config.json` tiene margen mínimo, descuento de taller, vigencia, oferta de inauguración y metas
marcados como PROVISIONAL: los define el equipo y se declaran en el informe de negocio.
