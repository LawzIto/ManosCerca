import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { CategoryIcon } from "@/components/category-icon";
import { StatsGrid } from "@/components/profile/stats-grid";
import { Stars } from "@/components/reviews/stars";
import { Badge } from "@/components/ui/badge";
import { HOME_PATH } from "@/lib/auth/redirect";
import { requireProfile } from "@/lib/auth/session";
import { formatCurrency, formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Historial" };

export default async function HistoryPage({ searchParams }: PageProps<"/historial">) {
  const profile = await requireProfile();
  if (profile.role === "admin") redirect(HOME_PATH);
  const isProfessional = profile.role === "professional";
  const cancelled = isProfessional && (await searchParams).estado === "cancelado";
  const supabase = await createClient();

  const [servicesResult, reviewsResult] = await Promise.all([
    supabase
      .from("service_requests")
      .select(
        `id, title, completed_at, cancelled_at,
         category:categories(slug, name),
         accepted:proposals!service_requests_accepted_proposal_fk(price),
         client:profiles!service_requests_client_id_fkey(full_name),
         professional:profiles!service_requests_professional_id_fkey(full_name)`,
      )
      .eq(isProfessional ? "professional_id" : "client_id", profile.id)
      .eq("status", cancelled ? "cancelado" : "completado")
      .order(cancelled ? "cancelled_at" : "completed_at", { ascending: false })
      .limit(50),
    supabase.from("reviews").select("request_id, rating").eq("reviewer_id", profile.id),
  ]);

  if (servicesResult.error) throw servicesResult.error;
  if (reviewsResult.error) throw reviewsResult.error;

  const services = servicesResult.data;
  const myRatings = new Map(reviewsResult.data.map((review) => [review.request_id, review.rating]));
  const basePath = isProfessional ? "/trabajos" : "/solicitudes";

  return (
    <div className="flex flex-col gap-6 pb-20 md:pb-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-[#0B1F3A]">Historial</h1>
        <p className="text-sm text-[#5B6B82]">
          {isProfessional ? "Tus trabajos completados y cancelados." : "Los servicios que ya recibiste."}
        </p>
      </header>

      <StatsGrid profile={profile} />

      <section className="space-y-3">
        {isProfessional && (
          <nav aria-label="Estado del trabajo" className="flex gap-2">
            {[
              ["/historial", "Completados"],
              ["/historial?estado=cancelado", "Cancelados"],
            ].map(([href, label], index) => (
              <Link
                key={href}
                href={href}
                aria-current={Number(cancelled) === index ? "page" : undefined}
                className="inline-flex h-10 items-center justify-center rounded-full border border-[#E3E9F3] bg-white px-4 text-xs font-semibold text-[#5B6B82] transition-all active:scale-95 hover:border-[#0866FF]/30 hover:text-[#0B1F3A] aria-[current=page]:border-[#0866FF] aria-[current=page]:bg-[#0866FF] aria-[current=page]:text-white shadow-2xs"
              >
                {label}
              </Link>
            ))}
          </nav>
        )}
        <h2 className="font-semibold">{cancelled ? "Cancelados" : "Completados"}</h2>
        {services.length > 0 ? (<>
          <div className="hidden overflow-x-auto rounded-2xl border border-brand-border bg-white lg:block"><table className="w-full text-left text-sm">
            <thead className="bg-brand-ice"><tr>{["Servicio y especialidad", isProfessional ? "Cliente" : "Técnico asignado", "Fecha", "Estado", "Valor COP", "Acción"].map(title => <th key={title} className="px-4 py-3">{title}</th>)}</tr></thead>
            <tbody>{services.map(service => { const date = service.completed_at ?? service.cancelled_at; return <tr key={service.id} className="border-t">
              <td className="p-4"><strong>{service.title}</strong><br />{service.category?.name}</td><td className="p-4">{(isProfessional ? service.client : service.professional)?.full_name ?? "—"}</td>
              <td className="p-4">{date && formatDate(date)}</td><td className="p-4">{cancelled ? "Cancelado" : "Completado"}</td>
              <td className="p-4">{service.accepted && !cancelled ? formatCurrency(service.accepted.price) : "—"}</td><td className="p-4"><Link className="font-semibold text-brand-electric" href={`${basePath}/${service.id}`}>{cancelled || myRatings.has(service.id) ? "Ver detalle" : "Calificar"}</Link></td>
            </tr>; })}</tbody></table></div>
          <ul className="flex flex-col gap-2 lg:hidden">
            {services.map((service) => {
              const counterpart = isProfessional ? service.client : service.professional;
              const myRating = myRatings.get(service.id);
              const date = service.completed_at ?? service.cancelled_at;
              return (
                <li key={service.id}>
                  <Link
                    href={`${basePath}/${service.id}`}
                    className="flex items-center gap-3 rounded-2xl border bg-white p-4 transition-colors hover:bg-muted/50"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted">
                      <CategoryIcon slug={service.category?.slug ?? ""} className="size-5" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate font-medium">{service.title}</span>
                        {service.accepted && !cancelled && (
                          <span className="shrink-0 font-semibold tabular-nums">
                            {formatCurrency(service.accepted.price)}
                          </span>
                        )}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {counterpart?.full_name || (isProfessional ? "Cliente" : "Profesional")}
                        {date && ` · ${formatDate(date)}`}
                      </span>
                      {cancelled ? <Badge>Cancelado</Badge> : myRating ? (
                        <Stars rating={myRating} className="self-start [&_svg]:size-3" />
                      ) : (
                        <Badge className="self-start border-transparent bg-amber-500/15 text-amber-800 dark:text-amber-300">
                          Pendiente de calificar
                        </Badge>
                      )}
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul></>
        ) : (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            {cancelled ? "No tienes trabajos cancelados. " : isProfessional
              ? "Aún no has completado trabajos. "
              : "Aún no tienes servicios completados. "}
            <Link
              href={isProfessional ? "/trabajos" : "/solicitudes/nueva"}
              className="underline underline-offset-4"
            >
              {isProfessional ? "Ver trabajos disponibles" : "Pedir un servicio"}
            </Link>
          </p>
        )}
      </section>
    </div>
  );
}
