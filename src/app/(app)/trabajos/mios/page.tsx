import { ArrowRight, CheckCircle2, ClipboardList, Clock, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { RealtimeRefresh } from "@/components/realtime-refresh";
import { requireRole } from "@/lib/auth/session";
import { formatCurrency, formatRelativeTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mis Trabajos · En Curso" };

export default async function MyJobsPage() {
  const profile = await requireRole("professional");
  const supabase = await createClient();

  const [jobsResult, proposalsResult] = await Promise.all([
    supabase
      .from("service_requests")
      .select(
        `id, title, zone, budget_estimate, status, created_at, started_at,
         location:request_locations(address),
         category:categories(slug, name),
         client:profiles!service_requests_client_id_fkey(full_name),
         accepted_proposal:proposals!service_requests_accepted_proposal_fk(price)`,
      )
      .eq("professional_id", profile.id)
      .order("updated_at", { ascending: false })
      .limit(50),
    supabase
      .from("proposals")
      .select(
        `id, price, created_at,
         request:service_requests!proposals_request_id_fkey(id, title, zone, category:categories(slug, name))`,
      )
      .eq("professional_id", profile.id)
      .eq("status", "pendiente")
      .order("created_at", { ascending: false }),
  ]);

  if (jobsResult.error) throw jobsResult.error;
  if (proposalsResult.error) throw proposalsResult.error;

  const jobs = jobsResult.data;
  const activeJobs = jobs.filter(
    (job) => job.status === "aceptado" || job.status === "en_progreso",
  );
  const completedJobs = jobs.filter((job) => job.status === "completado");
  const proposals = proposalsResult.data.filter((p) => p.request);

  return (
    <div className="flex flex-col gap-6 pb-20 md:pb-6">
      <RealtimeRefresh
        channel={`mis-trabajos-${profile.id}`}
        subscriptions={[
          { table: "proposals", filter: `professional_id=eq.${profile.id}` },
          { table: "service_requests", filter: `professional_id=eq.${profile.id}` },
        ]}
      />

      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-[#0B1F3A]">Mis Trabajos</h1>
        <p className="text-sm text-[#5B6B82]">
          Supervisa tus órdenes en ejecución y cotizaciones pendientes.
        </p>
      </header>

      {/* SECCIÓN 1: TRABAJOS EN CURSO */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#0B1F3A]">
            En Curso ({activeJobs.length})
          </h2>
          {activeJobs.length > 0 && (
            <span className="flex size-2 rounded-full bg-[#12805C] animate-ping" />
          )}
        </div>

        {activeJobs.length > 0 ? (
          <div className="flex flex-col gap-3">
            {activeJobs.map((job) => {
              const price = job.accepted_proposal?.price ?? job.budget_estimate;

              return (
                <div
                  key={job.id}
                  className="flex flex-col gap-3 rounded-2xl border-2 border-[#0866FF]/30 bg-white p-4 shadow-xs transition-all hover:border-[#0866FF]/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF3FC] px-2.5 py-0.5 text-xs font-semibold text-[#0866FF]">
                      <span className="size-1.5 rounded-full bg-[#0866FF] animate-pulse" />
                      {job.status === "en_progreso" ? "En ejecución activa" : "Aceptado · En camino"}
                    </span>
                    {price != null && (
                      <span className="text-base font-bold text-[#12805C]">
                        {formatCurrency(price)}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <h3 className="text-base font-semibold text-[#0B1F3A]">{job.title}</h3>
                    <p className="flex items-center gap-1 truncate text-xs text-[#5B6B82]">
                      <MapPin className="size-3.5 shrink-0 text-[#0866FF]" />
                      <span>{job.location?.address ?? job.zone ?? "Ver dirección en la orden"}</span>
                      {job.client?.full_name && (
                        <span>· Cliente: {job.client.full_name}</span>
                      )}
                    </p>
                  </div>

                  <Link
                    href={`/trabajos/${job.id}`}
                    className="flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0866FF] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0A4FCC] active:scale-[0.99]"
                  >
                    <ClipboardList className="size-4" />
                    Ver orden de servicio en curso
                  </Link>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E3E9F3] bg-white p-6 text-center shadow-xs">
            <ClipboardList className="size-8 text-[#5B6B82]/50" />
            <p className="mt-2 text-xs font-medium text-[#5B6B82]">
              No tienes órdenes activas en este momento.
            </p>
            <Link
              href="/trabajos"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0866FF] hover:underline"
            >
              Buscar solicitudes en el Radar
              <ArrowRight className="size-3" />
            </Link>
          </div>
        )}
      </section>

      {/* SECCIÓN 2: COTIZACIONES PENDIENTES */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[#0B1F3A]">
          Cotizaciones Enviadas ({proposals.length})
        </h2>

        {proposals.length > 0 ? (
          <ul className="flex flex-col gap-2.5">
            {proposals.map((proposal) => (
              <li key={proposal.id}>
                <Link
                  href={`/trabajos/${proposal.request!.id}`}
                  className="flex flex-col gap-2 rounded-xl border border-[#E3E9F3] bg-white p-3.5 shadow-xs transition-all hover:border-[#0866FF]/30 active:scale-[0.99]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-[#0B1F3A]">
                      {proposal.request!.title}
                    </span>
                    <span className="shrink-0 text-xs font-bold text-[#0B1F3A]">
                      {formatCurrency(proposal.price)}
                    </span>
                  </div>

                  <p className="flex items-center gap-1 truncate text-[11px] text-[#5B6B82]">
                    <MapPin className="size-3 text-[#0866FF]" />
                    <span>{proposal.request!.zone ?? "Ubicación aproximada"}</span>
                    <span>· Enviada {formatRelativeTime(proposal.created_at)}</span>
                  </p>

                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7E6] px-2 py-0.5 text-[10px] font-semibold text-[#9A4B00]">
                      <Clock className="size-2.5" />
                      Esperando respuesta del cliente
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-xl border border-dashed border-[#E3E9F3] bg-white p-4 text-center text-xs text-[#5B6B82]">
            No tienes cotizaciones pendientes de respuesta.
          </div>
        )}
      </section>

      {/* SECCIÓN 3: HISTORIAL RECIENTE */}
      {completedJobs.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#0B1F3A]">
              Completados Recientes
            </h2>
            <Link href="/historial" className="text-xs font-semibold text-[#0866FF] hover:underline">
              Ver todo
            </Link>
          </div>

          <ul className="flex flex-col gap-2">
            {completedJobs.slice(0, 3).map((job) => {
              const price = job.accepted_proposal?.price ?? job.budget_estimate;

              return (
                <li key={job.id}>
                  <Link
                    href={`/trabajos/${job.id}`}
                    className="flex items-center gap-3 rounded-xl border border-[#E3E9F3] bg-white p-3 shadow-xs hover:border-[#0866FF]/20"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#E3F6EE] text-[#12805C]">
                      <CheckCircle2 className="size-4" />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-xs font-semibold text-[#0B1F3A]">
                        {job.title}
                      </span>
                      <span className="truncate text-[11px] text-[#5B6B82]">
                        {job.zone ?? "Servicio completado"}
                      </span>
                    </div>
                    {price != null && (
                      <span className="shrink-0 text-xs font-bold text-[#12805C]">
                        {formatCurrency(price)}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
