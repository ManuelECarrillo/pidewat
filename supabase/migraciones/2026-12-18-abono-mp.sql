-- Aplicar antes de publicar el webhook. Las tablas, la llave única mp_id
-- y sus políticas ya existen. No se modifican registros históricos.
begin;

create or replace function public.abonar_pago_mp(
  p_negocio uuid, p_plan text, p_monto numeric, p_meses integer, p_mp_id text
) returns boolean
language plpgsql security invoker
set search_path = ''
set timezone = 'UTC'
as $$
declare
  registro uuid;
begin
  if p_negocio is null or p_plan is null or p_plan not in ('base', 'plus')
     or p_monto is null or p_monto < 0.01 or p_monto >= 100000000
     or p_meses is null or p_meses not in (1, 12) or p_mp_id is null
     or (p_meses = 1 and p_mp_id !~ '^ap_[0-9]+$')
     or (p_meses = 12 and p_mp_id !~ '^p_[0-9]+$') then
    raise exception 'Datos de pago inválidos';
  end if;

  -- Serializa abonos distintos recibidos a la vez para el mismo negocio.
  perform 1 from public.businesses where id = p_negocio for update;
  if not found then raise exception 'El negocio no existe'; end if;

  insert into public.payments (business_id, amount, method, months, mp_id)
    values (p_negocio, p_monto, 'mercadopago', p_meses, p_mp_id)
    on conflict (mp_id) do nothing returning id into registro;
  if registro is null then
    if not exists (select 1 from public.payments where mp_id = p_mp_id
                   and business_id = p_negocio and amount = p_monto and months = p_meses) then
      raise exception 'Referencia inconsistente';
    end if;
    return false;
  end if;

  update public.businesses set
    paid_until = greatest(now(), paid_until, trial_ends_at) + make_interval(months => p_meses),
    plan = p_plan, paused = false
  where id = p_negocio;
  if not found then raise exception 'No se pudo aplicar el abono'; end if;
  return true;
end;
$$;

revoke all on function public.abonar_pago_mp(uuid,text,numeric,integer,text) from public, anon, authenticated;
grant execute on function public.abonar_pago_mp(uuid,text,numeric,integer,text) to service_role;
commit;
