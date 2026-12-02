-- Deshace 2026-12-02-seguimiento-y-mostrador.sql. Los pedidos guardados se conservan.
alter table public.orders drop constraint if exists orders_origen_valido;
alter table public.orders drop column if exists origen;
alter table public.businesses drop column if exists seguimiento;
