-- =============================================================================
-- Bloque 4: Rendimiento de consultas geográficas y conteos agregados por categoría
-- =============================================================================

-- 1. Índice compuesto para acotar búsquedas por caja geográfica sobre work_areas
create index if not exists work_areas_coords_idx
  on public.work_areas (latitude, longitude);

-- 2. Optimizar notify_new_request() con bounding box (radio máx. 100 km) antes de Haversine
create or replace function public.notify_new_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request  public.service_requests;
  v_category text;
  v_lat_span double precision := 100.0 / 111.0;
  v_lon_span double precision;
begin
  if new.latitude is null or new.longitude is null then
    return new;
  end if;

  select * into v_request from public.service_requests where id = new.request_id;
  if not found or v_request.status <> 'pendiente' then
    return new;
  end if;

  v_lon_span := 100.0 / (111.32 * greatest(cos(radians(new.latitude)), 0.01));
  select name into v_category from public.categories where id = v_request.category_id;

  insert into public.notifications (user_id, type, title, body, link, request_id)
  select
    a.professional_id,
    'solicitud_cercana',
    'Nueva solicitud cerca: ' || v_category,
    v_request.title || ' · a ~' || replace(to_char(greatest(0.5, round((d.km * 2)::numeric) / 2.0), 'FM990.0'), '.', ',') || ' km',
    '/trabajos/' || v_request.id,
    v_request.id
  from public.work_areas a
  join public.profiles p
    on p.id = a.professional_id
   and p.role = 'professional'
   and p.is_available = true
  cross join lateral (
    select public.distance_between_km(a.latitude, a.longitude, new.latitude, new.longitude) as km
  ) d
  where a.professional_id <> v_request.client_id
    and a.latitude between new.latitude - v_lat_span and new.latitude + v_lat_span
    and a.longitude between new.longitude - v_lon_span and new.longitude + v_lon_span
    and d.km <= a.radius_km
    and (
      not exists (select 1 from public.professional_categories pc where pc.professional_id = a.professional_id)
      or exists (
        select 1 from public.professional_categories pc
        where pc.professional_id = a.professional_id and pc.category_id = v_request.category_id
      )
    )
  order by d.km
  limit 200;

  return new;
end;
$$;

revoke execute on function public.notify_new_request() from public, anon, authenticated;

-- 3. RPC agregada de conteo de solicitudes disponibles por categoría (evita traer toda la tabla a JS)
create or replace function public.get_available_request_counts()
returns table (category_id smallint, request_count integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_area public.work_areas;
begin
  if not public.current_role_is('professional') then
    return;
  end if;

  select * into v_area
  from public.work_areas
  where professional_id = auth.uid();

  if found then
    return query
    select r.category_id, count(*)::int as request_count
    from public.service_requests r
    left join public.request_locations rl on rl.request_id = r.id
    where r.status = 'pendiente'
      and r.client_id <> auth.uid()
      and (
        rl.latitude is null
        or rl.longitude is null
        or (
          rl.latitude between v_area.latitude - v_area.radius_km / 111.0 and v_area.latitude + v_area.radius_km / 111.0
          and rl.longitude between v_area.longitude - v_area.radius_km / (111.32 * greatest(cos(radians(v_area.latitude)), 0.01))
                              and v_area.longitude + v_area.radius_km / (111.32 * greatest(cos(radians(v_area.latitude)), 0.01))
          and public.distance_between_km(v_area.latitude, v_area.longitude, rl.latitude, rl.longitude) <= v_area.radius_km
        )
      )
    group by r.category_id;
  else
    return query
    select r.category_id, count(*)::int as request_count
    from public.service_requests r
    where r.status = 'pendiente'
      and r.client_id <> auth.uid()
    group by r.category_id;
  end if;
end;
$$;

revoke execute on function public.get_available_request_counts() from public, anon;
grant execute on function public.get_available_request_counts() to authenticated;
