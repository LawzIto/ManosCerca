import { Check, ChevronRight, Clock, MapPin } from "lucide-react";
import Link from "next/link";

import { CategoryIcon } from "@/components/category-icon";
import { formatCurrency, formatDistance, formatRelativeTime } from "@/lib/format";
import type { Tables } from "@/types/database";

export type JobCardData = Pick<
  Tables<"service_requests">,
  "id" | "title" | "zone" | "budget_estimate" | "scheduled_at" | "created_at" | "distance_km"
> & {
  category: Pick<Tables<"categories">, "slug" | "name"> | null;
  /** Por RLS, solo contiene la cotización del propio profesional (si existe). */
  proposals: Pick<Tables<"proposals">, "status">[];
};

/** Columnas para `.select()` que coinciden con `JobCardData`. */
export const JOB_CARD_COLUMNS =
  "id, title, zone, budget_estimate, scheduled_at, created_at, distance_km, category:categories(slug, name), proposals!proposals_request_id_fkey(status)" as const;

export function JobCard({ job }: { job: JobCardData }) {
  const quoted = job.proposals?.some((proposal) => proposal.status === "pendiente");

  // Es urgente cuando no tiene fecha programada (solicitud inmediata de radar)
  const isUrgent = !job.scheduled_at;

  if (isUrgent) {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-[#E3E9F3] bg-white p-4 shadow-xs transition-all hover:border-[#0866FF]/30 hover:shadow-sm">
        {/* Franja lateral roja de 4px para urgencia */}
        <div className="absolute inset-y-0 left-0 w-1 bg-[#D92D3A]" />

        <div className="pl-1.5 flex flex-col gap-3">
          {/* Fila superior: Badge de urgencia + Presupuesto */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FDECEE] px-2.5 py-0.5 text-[11px] font-semibold text-[#D92D3A]">
                <Clock className="size-3" />
                URGENTE · Inmediato
              </span>
              {quoted && (
                <span className="inline-flex items-center rounded-full bg-[#E3F6EE] px-2 py-0.5 text-[11px] font-semibold text-[#12805C]">
                  Ya cotizaste
                </span>
              )}
            </div>

            {job.budget_estimate != null && (
              <span className="text-base font-bold text-[#12805C]">
                {formatCurrency(job.budget_estimate)}
              </span>
            )}
          </div>

          {/* Fila central: Ícono + Título + Distancia / Dirección */}
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF3FC] text-[#0866FF]">
              <CategoryIcon slug={job.category?.slug ?? ""} className="size-5" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <h3 className="truncate text-sm font-semibold text-[#0B1F3A]">{job.title}</h3>
              <p className="flex items-center gap-1 truncate text-xs text-[#5B6B82]">
                <MapPin className="size-3.5 shrink-0 text-[#0866FF]" />
                {job.distance_km != null && (
                  <span className="font-semibold text-[#0866FF]">
                    {formatDistance(job.distance_km)} ·
                  </span>
                )}
                <span className="truncate">{job.zone ?? "Dirección protegida hasta aceptar"}</span>
              </p>
            </div>
          </div>

          {/* Fila inferior: Botones táctiles de 52px */}
          <div className="mt-1 flex items-center gap-2">
            <Link
              href={`/trabajos/${job.id}`}
              className="flex h-[52px] flex-1 items-center justify-center rounded-xl border border-[#E3E9F3] bg-white text-xs font-semibold text-[#5B6B82] transition-colors hover:bg-[#F4F7FC] active:scale-[0.99]"
            >
              Ver detalles
            </Link>
            <Link
              href={`/trabajos/${job.id}`}
              className="flex h-[52px] flex-[1.6] items-center justify-center gap-1.5 rounded-xl bg-[#0866FF] text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0A4FCC] active:scale-[0.99]"
            >
              <Check className="size-4 stroke-[2.5]" />
              {quoted ? "Ver mi cotización" : "Aceptar / Cotizar"}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Variante Regular / Programada
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#E3E9F3] bg-white p-4 shadow-xs transition-all hover:border-[#0866FF]/30 hover:shadow-sm">
      {/* Fila superior: Badge informativo + Presupuesto */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF3FC] px-2.5 py-0.5 text-[11px] font-semibold text-[#0866FF]">
            Programado
          </span>
          {quoted && (
            <span className="inline-flex items-center rounded-full bg-[#E3F6EE] px-2 py-0.5 text-[11px] font-semibold text-[#12805C]">
              Ya cotizaste
            </span>
          )}
        </div>

        {job.budget_estimate != null && (
          <span className="text-base font-bold text-[#12805C]">
            {formatCurrency(job.budget_estimate)}
          </span>
        )}
      </div>

      {/* Fila central: Ícono + Título + Distancia / Dirección */}
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF3FC] text-[#0866FF]">
          <CategoryIcon slug={job.category?.slug ?? ""} className="size-5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="truncate text-sm font-semibold text-[#0B1F3A]">{job.title}</h3>
          <p className="flex items-center gap-1 truncate text-xs text-[#5B6B82]">
            <MapPin className="size-3.5 shrink-0 text-[#0866FF]" />
            {job.distance_km != null && (
              <span className="font-semibold text-[#0866FF]">
                {formatDistance(job.distance_km)} ·
              </span>
            )}
            <span className="truncate">{job.zone ?? "Dirección protegida hasta aceptar"}</span>
          </p>
        </div>
      </div>

      {/* Fila inferior: Enlace discreto a detalles */}
      <div className="flex items-center justify-between border-t border-[#E3E9F3]/60 pt-2 text-xs text-[#5B6B82]">
        <span>Publicado {formatRelativeTime(job.created_at)}</span>
        <Link
          href={`/trabajos/${job.id}`}
          className="inline-flex items-center gap-1 font-semibold text-[#0866FF] hover:underline"
        >
          <span>Ver detalles completos</span>
          <ChevronRight className="size-4" />
        </Link>
      </div>
    </div>
  );
}
