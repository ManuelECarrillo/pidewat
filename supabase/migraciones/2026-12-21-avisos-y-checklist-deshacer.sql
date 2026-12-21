-- Deshace 2026-12-21-avisos-y-checklist.sql. Los pedidos se conservan (solo se pierde qué renglones estaban marcados).
drop function if exists public.marcar_renglon(uuid, int, boolean);
alter table public.orders drop column if exists hechos;
drop table if exists public.push_subscriptions;
