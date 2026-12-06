-- Esquema de Carsystem para Supabase (Postgres).
-- 1) Ejecutar este archivo en el SQL Editor de Supabase.  2) Correr `npm run seed`.

create table if not exists referencias (
  id text primary key,                 -- SKU del expediente (FR-101 ...)
  nombre text not null,
  categoria text not null,
  fabricante text,
  referencia_fabricante text,
  compatibilidad text,
  especificacion text,
  garantia_meses int,
  precio_lista numeric not null,
  costo numeric not null,              -- nunca se envía al cliente
  existencias int not null default 0,  -- stock FÍSICO (INV-01)
  stock_registrado int,
  stock_minimo int,
  tiempo_reposicion_dias int
);

create table if not exists cotizaciones (
  id uuid primary key default gen_random_uuid(),
  referencia_id text not null references referencias(id),
  cantidad int not null check (cantidad between 1 and 50),
  tipo_cliente text not null check (tipo_cliente in ('taller','particular')),
  canal text not null check (canal in ('WhatsApp','Mostrador','Teléfono','Correo','Instagram')),
  campana text,                        -- código de campaña (?c=CMP-01)
  cliente_nombre text not null,
  cliente_correo text not null,
  mensaje text,
  autorizacion_1581 boolean not null check (autorizacion_1581),
  autoriza_seguimiento boolean not null default false,
  precio_unitario numeric,             -- lo calcula el servidor; nunca la IA
  precio numeric,
  vigencia_hasta timestamptz,
  respuesta_automatica boolean not null default false,
  urgencia text check (urgencia in ('alta','media','baja')),
  borrador_ia text,
  respuesta_asesor text,
  estado text not null default 'pendiente' check (estado in ('pendiente','respondida','ganada','perdida')),
  motivo_perdida text check (motivo_perdida in ('Precio','Compró a competidor','Respuesta tardía','Sin disponibilidad','Sin seguimiento')),
  usuario text,
  creada_en timestamptz not null default now(),
  respondida_en timestamptz,
  cerrada_en timestamptz
);

-- Histórico del expediente (línea base). Solo lectura.
create table if not exists cotizaciones_historicas (
  id text primary key, fecha date, cliente_id text, referencia_id text, cantidad int,
  canal text, horas_respuesta numeric, estado text, motivo_perdida text
);
create table if not exists clientes (
  id text primary key, nombre text, segmento text, canal_preferido text, zona text, condicion_pago text
);
create table if not exists ventas (
  id text primary key, cotizacion_id text, fecha date, cliente_id text, referencia_id text, cantidad int, valor_cop numeric
);
create table if not exists campanas (
  id text primary key, nombre text, canal text, inversion_cop numeric,
  cotizaciones_con_origen int, ventas_con_origen int, valor_ventas_con_origen_cop numeric
);

-- Trazabilidad (control 6): usuario y hora de cada cambio.
create table if not exists auditoria (
  id uuid primary key default gen_random_uuid(),
  entidad text not null,
  entidad_id text,
  accion text not null,
  usuario text,
  detalle text,
  en timestamptz not null default now()
);

-- 2FA del equipo (asesor y gerencia): secreto TOTP por correo
create table if not exists usuarios_2fa (
  correo text primary key,
  secreto text not null,
  clave_hash text,                     -- contraseña del equipo: solo hash scrypt
  activado boolean not null default false,
  activado_en timestamptz,
  creado_en timestamptz not null default now()
);
alter table usuarios_2fa enable row level security;

-- RLS activo y sin políticas: nadie entra con la clave pública (anon).
-- Solo la API (service role, en el servidor) lee y escribe.
alter table referencias enable row level security;
alter table cotizaciones enable row level security;
alter table cotizaciones_historicas enable row level security;
alter table clientes enable row level security;
alter table ventas enable row level security;
alter table campanas enable row level security;
alter table auditoria enable row level security;
