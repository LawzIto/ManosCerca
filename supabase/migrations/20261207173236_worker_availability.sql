-- Persistencia de disponibilidad del profesional en BD para filtrar alertas y sincronizar dispositivos.
alter table public.profiles
  add column if not exists is_available boolean not null default true;

-- Privilegios por columna en profiles (profiles usa SELECT/UPDATE por columna)
grant select (is_available) on public.profiles to authenticated;
grant update (is_available) on public.profiles to authenticated;

-- Actualizar notify_new_request() para omitir profesionales pausados (is_available = false)
create or replace function public.notify_new_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_category text;
begin
  if new.latitude is null or new.longitude is null then
    return new;
  end if;

  select name into v_category from public.categories where id = new.category_id;

  insert into public.notifications (user_id, type, title, body, link, request_id)
  select
    a.professional_id,
    'solicitud_cercana',
    'Nueva solicitud cerca: ' || v_category,
    new.title || ' · a ' || replace(to_char(d.km, 'FM990.0'), '.', ',') || ' km',
    '/trabajos/' || new.id,
    new.id
  from public.work_areas a
  join public.profiles p
    on p.id = a.professional_id
   and p.role = 'professional'
   and p.is_available = true
  cross join lateral (
    select public.distance_between_km(a.latitude, a.longitude, new.latitude, new.longitude) as km
  ) d
  where a.professional_id <> new.client_id
    and d.km <= a.radius_km
    and (
      not exists (select 1 from public.professional_categories pc where pc.professional_id = a.professional_id)
      or exists (
        select 1 from public.professional_categories pc
        where pc.professional_id = a.professional_id and pc.category_id = new.category_id
      )
    )
  order by d.km
  limit 200;

  return new;
end;
$$;

revoke execute on function public.notify_new_request() from public, anon, authenticated;
