-- 2026-12-02 · Beta: seguimiento del pedido para el cliente (con WhatsApp) y pedidos tomados por el dueño.
-- Solo AGREGA columnas con valor por defecto: ningún drop, update ni delete. Se puede volver a correr.
-- Los negocios que ya existen no cambian: seguimiento = false (todo sigue por WhatsApp como hoy).
-- Para deshacer: 2026-12-02-seguimiento-y-mostrador-deshacer.sql

-- 1. Interruptor por negocio. Apagado = el pedido solo se manda por WhatsApp (como siempre).
--    Prendido = además se guarda con número y el cliente ve «Recibido → Preparando → Listo».
--    El dueño lo puede prender y apagar desde «Mi negocio».
alter table public.businesses add column if not exists seguimiento boolean not null default false;
grant select (seguimiento) on public.businesses to anon, authenticated;
grant update (seguimiento) on public.businesses to authenticated;

-- 2. De dónde salió el pedido: lo hizo el cliente desde el menú, o lo anotó el dueño en su panel.
alter table public.orders add column if not exists origen text not null default 'cliente';
alter table public.orders drop constraint if exists orders_origen_valido;
alter table public.orders add constraint orders_origen_valido check (origen in ('cliente', 'mostrador'));
grant select (origen) on public.orders to authenticated;
