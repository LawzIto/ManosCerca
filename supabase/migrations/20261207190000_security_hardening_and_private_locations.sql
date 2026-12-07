-- =============================================================================
-- Bloque 3: Endurecimiento de seguridad
-- 1. Separar dirección exacta y coordenadas GPS a `public.request_locations`
--    (solo visibles para el cliente dueño o el profesional asignado en estado
--    activo `aceptado` / `en_progreso`), evitando filtración por API y Realtime.
-- 2. Redondear `distance_km` a múltiplos de 0.5 km (anti-trilateración).
-- 3. Acotar lectura del bucket `request-images` a solicitudes abiertas o asignadas.
-- 4. Validar endpoints Web Push contra allowlist de proveedores legítimos (anti-SSRF).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Zona aproximada pública en service_requests + tabla privada request_locations
-- ---------------------------------------------------------------------------
alter table public.service_requests
  add column if not exists zone text check (zone is null or char_length(zone) <= 100);

grant update (zone) on public.service_requests to authenticated;

create table if not exists public.request_locations (
  request_id uuid primary key references public.service_requests (id) on delete cascade,
  address    text not null check (char_length(address) between 1 and 300),
  latitude   double precision check (latitude between -90 and 90),
  longitude  double precision check (longitude between -180 and 180),
  updated_at timestamptz not null default now()
);

create index if not exists request_locations_coords_idx
  on public.request_locations (latitude, longitude)
  where latitude is not null and longitude is not null;

drop trigger if exists request_locations_set_updated_at on public.request_locations;
create trigger request_locations_set_updated_at
  before update on public.request_locations
  for each row execute function public.set_updated_at();

-- Migrar datos existentes de service_requests -> request_locations antes de eliminar columnas
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'service_requests' and column_name = 'address'
  ) then
    insert into public.request_locations (request_id, address, latitude, longitude)
    select id, coalesce(nullif(trim(address), ''), 'Dirección no especificada'), latitude, longitude
    from public.service_requests
    on conflict (request_id) do nothing;
  end if;
end
$$;

alter table public.request_locations enable row level security;
revoke all on public.request_locations from anon;

drop policy if exists "request_locations: cliente o profesional asignado activo" on public.request_locations;
create policy "request_locations: cliente o profesional asignado activo"
  on public.request_locations for select to authenticated
  using (
    exists (
      select 1 from public.service_requests r
      where r.id = request_id
        and (
          r.client_id = auth.uid()
          or (r.professional_id = auth.uid() and r.status in ('aceptado', 'en_progreso'))
        )
    )
  );

drop policy if exists "request_locations: el cliente crea la de su solicitud" on public.request_locations;
create policy "request_locations: el cliente crea la de su solicitud"
  on public.request_locations for insert to authenticated
  with check (
    exists (
      select 1 from public.service_requests r
      where r.id = request_id
        and r.client_id = auth.uid()
        and r.status = 'pendiente'
    )
  );

drop policy if exists "request_locations: el cliente edita mientras está pendiente" on public.request_locations;
create policy "request_locations: el cliente edita mientras está pendiente"
  on public.request_locations for update to authenticated
  using (
    exists (
      select 1 from public.service_requests r
      where r.id = request_id
        and r.client_id = auth.uid()
        and r.status = 'pendiente'
    )
  )
  with check (
    exists (
      select 1 from public.service_requests r
      where r.id = request_id
        and r.client_id = auth.uid()
        and r.status = 'pendiente'
    )
  );

-- RPC atómica (security invoker: aplican todas las RLS) para crear solicitud + ubicación privada
create or replace function public.create_service_request(
  p_category_id smallint,
  p_title text,
  p_description text,
  p_address text,
  p_zone text default null,
  p_latitude double precision default null,
  p_longitude double precision default null,
  p_budget_estimate numeric default null,
  p_image_urls text[] default '{}'
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_request_id uuid;
begin
  insert into public.service_requests (
    client_id,
    category_id,
    title,
    description,
    zone,
    budget_estimate,
    image_urls
  )
  values (
    auth.uid(),
    p_category_id,
    p_title,
    p_description,
    nullif(trim(coalesce(p_zone, '')), ''),
    p_budget_estimate,
    coalesce(p_image_urls, '{}')
  )
  returning id into v_request_id;

  insert into public.request_locations (request_id, address, latitude, longitude)
  values (v_request_id, p_address, p_latitude, p_longitude);

  return v_request_id;
end;
$$;

revoke execute on function public.create_service_request(smallint, text, text, text, text, double precision, double precision, numeric, text[]) from public, anon;
grant execute on function public.create_service_request(smallint, text, text, text, text, double precision, double precision, numeric, text[]) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Trigger de alertas cercanas en request_locations + anti-trilateración
-- ---------------------------------------------------------------------------
drop trigger if exists service_requests_notify_new on public.service_requests;

create or replace function public.notify_new_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request  public.service_requests;
  v_category text;
begin
  if new.latitude is null or new.longitude is null then
    return new;
  end if;

  select * into v_request from public.service_requests where id = new.request_id;
  if not found or v_request.status <> 'pendiente' then
    return new;
  end if;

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

drop trigger if exists request_locations_notify_new on public.request_locations;
create trigger request_locations_notify_new
  after insert on public.request_locations
  for each row execute function public.notify_new_request();

-- Distancia aproximada redondeada a 0.5 km (mín. 0.5 km) leyendo request_locations
create or replace function public.distance_km(public.service_requests)
returns double precision
language sql
stable
security definer
set search_path = ''
as $$
  select
    case
      when rl.latitude is null or rl.longitude is null then null
      else greatest(
        0.5,
        round((public.distance_between_km(a.latitude, a.longitude, rl.latitude, rl.longitude) * 2)::numeric) / 2.0
      )::double precision
    end
  from public.work_areas a
  join public.request_locations rl on rl.request_id = $1.id
  where a.professional_id = auth.uid();
$$;

-- Solicitudes pendientes dentro del radio del profesional usando request_locations
create or replace function public.get_nearby_requests(p_category_ids smallint[] default null)
returns setof public.service_requests
language sql
stable
security definer
set search_path = ''
as $$
  select r.*
  from public.service_requests r
  join public.work_areas a on a.professional_id = auth.uid()
  left join public.request_locations rl on rl.request_id = r.id
  where public.current_role_is('professional')
    and r.status = 'pendiente'
    and r.client_id <> auth.uid()
    and (p_category_ids is null or r.category_id = any (p_category_ids))
    and (
      rl.latitude is null
      or rl.longitude is null
      or (
        rl.latitude between a.latitude - a.radius_km / 111.0 and a.latitude + a.radius_km / 111.0
        and rl.longitude between a.longitude - a.radius_km / (111.32 * greatest(cos(radians(a.latitude)), 0.01))
                            and a.longitude + a.radius_km / (111.32 * greatest(cos(radians(a.latitude)), 0.01))
        and public.distance_between_km(a.latitude, a.longitude, rl.latitude, rl.longitude) <= a.radius_km
      )
    );
$$;

revoke execute on function public.distance_km(public.service_requests) from public, anon;
revoke execute on function public.get_nearby_requests(smallint[]) from public, anon;
grant execute on function public.distance_km(public.service_requests) to authenticated;
grant execute on function public.get_nearby_requests(smallint[]) to authenticated;

-- Eliminar columnas sensibles de service_requests (ya migradas a request_locations)
drop index if exists public.service_requests_location_idx;
alter table public.service_requests
  drop column if exists address,
  drop column if exists latitude,
  drop column if exists longitude;

-- ---------------------------------------------------------------------------
-- 3. Acotar lectura del bucket request-images a solicitudes abiertas o asignadas
-- ---------------------------------------------------------------------------
create or replace function public.can_read_request_image(p_object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (storage.foldername(p_object_name))[1] = auth.uid()::text
    or exists (
      select 1
      from public.service_requests r
      where (
        p_object_name = any (r.image_urls)
        or exists (
          select 1
          from unnest(r.image_urls) as u
          where u like '%/request-images/' || p_object_name
        )
      )
      and (
        r.client_id = auth.uid()
        or (r.status = 'pendiente' and public.current_role_is('professional'))
        or (r.professional_id = auth.uid() and r.status in ('aceptado', 'en_progreso', 'completado'))
      )
    );
$$;

revoke execute on function public.can_read_request_image(text) from public, anon;
grant execute on function public.can_read_request_image(text) to authenticated;

drop policy if exists "request-images: lectura para participantes" on storage.objects;
create policy "request-images: lectura para participantes"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'request-images'
    and public.can_read_request_image(name)
  );

-- ---------------------------------------------------------------------------
-- 4. Anti-SSRF en save_push_subscription: permitir solo hosts Web Push legítimos
-- ---------------------------------------------------------------------------
create or replace function public.save_push_subscription(
  p_endpoint text,
  p_p256dh text,
  p_auth text,
  p_user_agent text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_endpoint !~* '^https://(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/' then
    raise exception 'Endpoint de notificación no permitido';
  end if;

  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300))
  on conflict (endpoint) do update
    set user_id = excluded.user_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        user_agent = excluded.user_agent,
        created_at = now();
end;
$$;

revoke execute on function public.save_push_subscription(text, text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;
