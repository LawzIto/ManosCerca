-- Actualizar updated_at automáticamente en cada upsert de ubicación y limpiar índice redundante.
revoke all on public.tracking_locations from anon;

drop index if exists public.tracking_locations_request_idx;

drop trigger if exists tracking_locations_set_updated_at on public.tracking_locations;
create trigger tracking_locations_set_updated_at
  before update on public.tracking_locations
  for each row execute function public.set_updated_at();
