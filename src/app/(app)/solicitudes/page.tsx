import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { RealtimeRefresh } from "@/components/realtime-refresh";
import { REQUEST_CARD_COLUMNS, RequestCard } from "@/components/requests/request-card";
import { buttonVariants } from "@/components/ui/button";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mis solicitudes" };

const PAGE_SIZE = 20;

const STATUS_FILTERS = [
  { key: "todas", label: "Todas" },
  { key: "activas", label: "Activas" },
  { key: "completado", label: "Completadas" },
  { key: "cancelado", label: "Canceladas" },
] as const;

type StatusFilter = (typeof STATUS_FILTERS)[number]["key"];

function parseStatusFilter(value: string | string[] | undefined): StatusFilter {
  const raw = Array.isArray(value) ? value[0] : value;
  return STATUS_FILTERS.some((f) => f.key === raw) ? (raw as StatusFilter) : "todas";
}

function parsePage(value: string | string[] | undefined): number {
  const raw = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(raw) && raw > 0 ? raw : 1;
}

function buildHref(estado: StatusFilter, pagina: number): string {
  const params = new URLSearchParams();
  if (estado !== "todas") params.set("estado", estado);
  if (pagina > 1) params.set("pagina", String(pagina));
  const query = params.toString();
  return query ? `/solicitudes?${query}` : "/solicitudes";
}

export default async function RequestsPage({ searchParams }: PageProps<"/solicitudes">) {
  const profile = await requireRole("client");
  const resolvedParams = await searchParams;
  const estado = parseStatusFilter(resolvedParams.estado);
  const page = parsePage(resolvedParams.pagina);
  const from = (page - 1) * PAGE_SIZE;

  const supabase = await createClient();
  let query = supabase
    .from("service_requests")
    .select(REQUEST_CARD_COLUMNS)
    .eq("client_id", profile.id);

  if (estado === "activas") {
    query = query.in("status", ["pendiente", "aceptado", "en_progreso"]);
  } else if (estado === "completado" || estado === "cancelado") {
    query = query.eq("status", estado);
  }

  const { data: rows, error } = await query
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE);

  if (error) throw error;

  const hasNextPage = rows.length > PAGE_SIZE;
  const requests = hasNextPage ? rows.slice(0, PAGE_SIZE) : rows;

  return (
    <div className="flex flex-col gap-6">
      <RealtimeRefresh
        channel={`solicitudes-${profile.id}`}
        subscriptions={[{ table: "service_requests", filter: `client_id=eq.${profile.id}` }]}
      />

      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#062244]">Mis solicitudes</h1>
          <p className="text-sm text-[#5B6B7F]">Revisa el estado y cotizaciones de tus pedidos</p>
        </div>
        <Link
          href="/solicitudes/nueva"
          className={buttonVariants({
            variant: "default",
            size: "sm",
            className: "font-semibold shadow-sm",
          })}
        >
          <Plus className="size-4" aria-hidden />
          Nueva
        </Link>
      </header>

      <nav aria-label="Filtrar solicitudes por estado" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 no-scrollbar">
        {STATUS_FILTERS.map((filter) => {
          const isCurrent = estado === filter.key;
          return (
            <Link
              key={filter.key}
              href={buildHref(filter.key, 1)}
              aria-current={isCurrent ? "page" : undefined}
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-full border border-[#E3E9F3] bg-white px-4 text-xs font-semibold text-[#5B6B82] shadow-2xs transition-all hover:border-[#0866FF]/30 hover:text-[#0B1F3A] active:scale-95 aria-[current=page]:border-[#0866FF] aria-[current=page]:bg-[#0866FF] aria-[current=page]:text-white"
            >
              {filter.label}
            </Link>
          );
        })}
      </nav>

      {requests.length > 0 ? (
        <>
          <ul className="flex flex-col gap-3">
            {requests.map((request) => (
              <li key={request.id}>
                <RequestCard request={request} />
              </li>
            ))}
          </ul>

          {(page > 1 || hasNextPage) && (
            <nav aria-label="Paginación de solicitudes" className="flex items-center justify-between gap-3 pt-2">
              {page > 1 ? (
                <Link
                  href={buildHref(estado, page - 1)}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Anterior
                </Link>
              ) : (
                <span />
              )}
              <span className="text-xs font-medium text-[#5B6B7F]">Página {page}</span>
              {hasNextPage ? (
                <Link
                  href={buildHref(estado, page + 1)}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Siguiente
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#D0D9E8] bg-white p-10 text-center shadow-xs">
          <p className="font-semibold text-base text-[#062244]">
            {estado === "todas"
              ? "No tienes solicitudes activas"
              : "No hay solicitudes en este estado"}
          </p>
          <p className="mt-1 text-sm text-[#5B6B7F] max-w-xs">
            {estado === "todas"
              ? "Publica lo que necesitas arreglar y los profesionales de tu barrio te enviarán cotizaciones."
              : "Prueba con otro filtro o crea una nueva solicitud."}
          </p>
          <Link
            href={estado === "todas" ? "/solicitudes/nueva" : buildHref("todas", 1)}
            className={buttonVariants({
              variant: "default",
              size: "default",
              className: "mt-5 font-semibold shadow-sm",
            })}
          >
            {estado === "todas" ? (
              <>
                <Plus className="size-4" aria-hidden />
                Pedir mi primer servicio
              </>
            ) : (
              "Ver todas las solicitudes"
            )}
          </Link>
        </div>
      )}
    </div>
  );
}
