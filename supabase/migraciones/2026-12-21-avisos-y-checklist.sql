-- 2026-12-21 · Avisos al celular del dueño cuando entra un pedido + checklist por pedido (idea de Dante).
-- Solo AGREGA: una tabla nueva, una columna con valor por defecto y una función. Ningún drop, update ni delete
-- de datos existentes. Se puede volver a correr. Para deshacer: 2026-12-21-avisos-y-checklist-deshacer.sql

-- 1. Celulares que pidieron avisos (uno por navegador). Solo el servidor (service role) los lee y escribe:
--    ni el público ni los dueños pueden ver los de nadie desde el navegador.
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (length(endpoint) < 1000),
  p256dh text not null check (length(p256dh) < 200),
  auth text not null check (length(auth) < 100),
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_negocio on public.push_subscriptions (business_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;

-- 2. Checklist: qué renglones del pedido ya están (posición del renglón en items, empezando en 0).
alter table public.orders add column if not exists hechos smallint[] not null default '{}';
grant select (hechos) on public.orders to authenticated;

-- Marca o desmarca un renglón sin pisar lo que marcó otro celular al mismo tiempo.
-- security invoker: corre con los permisos del dueño, así RLS solo le deja tocar pedidos de su negocio.
create or replace function public.marcar_renglon(orden uuid, renglon int, hecho boolean)
returns table (marcados smallint[], estado_actual text) language sql security invoker set search_path = public as $$
  update public.orders set
    hechos = case
      when hecho then (select coalesce(array_agg(distinct x order by x), '{}') from unnest(hechos || renglon::smallint) x)
      else array_remove(hechos, renglon::smallint)
    end,
    -- Si empiezan a marcar un pedido nuevo, ya lo están preparando (el cliente lo ve en su página)
    estado = case when hecho and estado = 'nuevo' then 'preparando' else estado end,
    updated_at = now()
  where id = orden and renglon >= 0 and renglon < jsonb_array_length(items) and estado in ('nuevo', 'preparando')
  returning orders.hechos, orders.estado;
$$;
revoke execute on function public.marcar_renglon(uuid, int, boolean) from public, anon;
grant execute on function public.marcar_renglon(uuid, int, boolean) to authenticated;
grant update (hechos) on public.orders to authenticated;
