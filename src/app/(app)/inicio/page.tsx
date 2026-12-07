import { ChevronRight, LockKeyhole, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { CategoryIcon } from "@/components/category-icon";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { ContactCard } from "@/components/requests/contact-card";
import { REQUEST_CARD_COLUMNS, RequestCard } from "@/components/requests/request-card";
import { ServiceStepper } from "@/components/requests/service-stepper";
import { ClientTrackingMap } from "@/components/tracking/client-tracking-map";
import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Inicio" };

const categoryOrder = ["plomeria", "cerrajeria", "electricidad", "carpinteria", "pintura", "albanileria", "gasfiteria", "limpieza"];

function categoryRank(slug: string) {
  const index = categoryOrder.indexOf(slug);
  return index < 0 ? categoryOrder.length : index;
}

export default async function HomePage() {
  const profile = await requireProfile();
  if (profile.role === "professional") redirect("/trabajos");
  const firstName = profile.full_name.trim().split(/\s+/)[0];
  const greeting = firstName ? `Hola, ${firstName}` : "Hola";

  if (profile.role !== "client") return <header><h1 className="text-2xl font-bold">{greeting}</h1><p>Administrador</p></header>;

  const supabase = await createClient();
  const [categories, requests, active] = await Promise.all([
    supabase.from("categories").select("id, slug, name").order("sort_order"),
    supabase.from("service_requests").select(REQUEST_CARD_COLUMNS)
      .eq("client_id", profile.id).order("created_at", { ascending: false }).limit(3),
    supabase.from("service_requests")
      .select("id, title, status, zone, location:request_locations(address, latitude, longitude), category:categories(name), professional:profiles!service_requests_professional_id_fkey(full_name, rating_avg, rating_count)")
      .eq("client_id", profile.id).in("status", ["aceptado", "en_progreso"])
      .order("updated_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (categories.error) throw categories.error;
  if (requests.error) throw requests.error;
  if (active.error) throw active.error;
  const job = active.data;
  const tracking = job ? await supabase.from("tracking_locations").select("worker_latitude, worker_longitude, updated_at")
    .eq("request_id", job.id).maybeSingle() : null;

  return (
    <div className="grid w-full min-w-0 max-w-full grid-cols-1 items-start gap-5 text-[#062244] lg:grid-cols-[minmax(0,680fr)_minmax(0,540fr)] lg:gap-12">
      <RealtimeRefresh channel={`inicio-${profile.id}`} subscriptions={[{ table: "service_requests", filter: `client_id=eq.${profile.id}` }]} />
      <div className="grid min-w-0 grid-cols-1 gap-5 lg:gap-6">
        <header className="flex min-h-[60px] items-start justify-between gap-2">
          <div className="min-w-0"><h1 className="break-words text-2xl font-bold lg:text-[28px]">{greeting}</h1>
            <p className="mt-1 text-sm text-brand-slate lg:text-[15px]">¿Qué servicio necesitas resolver hoy?</p></div>
          <span className="rounded-full bg-[#EAF2FF] px-4 py-1.5 text-xs font-semibold text-brand-electric lg:hidden">Cliente</span>
        </header>
        <Link href="/solicitudes/nueva" className="flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-brand-electric px-5 text-[15px] font-semibold text-white hover:brightness-95 lg:w-80">
          <Plus size={20} />Pedir un servicio
        </Link>
        <section>
          <h2 className="mb-3 text-[11px] font-semibold tracking-wide text-brand-slate uppercase">Categorías principales</h2>
          <div className="grid grid-cols-4 gap-2 lg:gap-3">
            {categories.data.slice().sort((a, b) => categoryRank(a.slug) - categoryRank(b.slug)).map(category => (
              <Link key={category.id} href={`/solicitudes/nueva?categoria=${category.slug}`}
                className="flex min-h-[86px] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl bg-[#EAF2FF] px-1 py-2 text-center hover:bg-blue-100 xl:flex-row xl:gap-2">
                <span className="grid size-[38px] shrink-0 place-items-center rounded-xl bg-white"><CategoryIcon slug={category.slug} className="size-5" /></span>
                <span className="max-w-full text-[11px] leading-tight font-medium [overflow-wrap:anywhere] xl:text-[13px]">{category.name}</span>
              </Link>
            ))}
          </div>
        </section>
        <div className="flex min-h-8 items-center justify-center gap-2 rounded-2xl border border-brand-border bg-white px-3 py-2 text-[11px] text-brand-slate lg:min-h-16 lg:justify-start lg:bg-[#EAF2FF] lg:px-5 lg:text-sm">
          <LockKeyhole className="size-4 shrink-0" />Tu número queda oculto hasta que aceptes una cotización.
        </div>
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-5">
        {job && <section className="space-y-3">
          <h2 className="text-xs font-semibold tracking-wide text-brand-slate uppercase">Solicitud activa en curso</h2>
          <div className="grid gap-4 rounded-3xl border border-brand-border bg-white p-5">
            <ServiceStepper currentStatus={job.status} />
            <div><Link href={`/solicitudes/${job.id}`} className="break-words font-bold hover:underline">{job.title}</Link>
              <p className="text-xs text-brand-slate">{job.professional?.full_name} · {job.category?.name}{job.professional && job.professional.rating_count > 0 && ` · ★ ${job.professional.rating_avg}`}</p></div>
            <ContactCard requestId={job.id} title="Contacto" />
            <ClientTrackingMap key={job.id} requestId={job.id} workerName={job.professional?.full_name || "el profesional"} clientAddress={job.location?.address ?? job.zone ?? "Dirección del servicio"} clientLat={job.location?.latitude} clientLng={job.location?.longitude} initialTracking={tracking?.data} />
          </div>
        </section>}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2"><h2 className="font-bold">Tus solicitudes</h2>
            <Link href="/solicitudes" className="inline-flex items-center text-[13px] font-semibold text-brand-electric">Ver todas<ChevronRight size={16} /></Link></div>
          {requests.data.length ? <ul className="grid grid-cols-1 gap-3">{requests.data.map(request => <li key={request.id}><RequestCard request={request} /></li>)}</ul>
            : <p className="rounded-2xl border border-brand-border bg-white p-5 text-sm text-brand-slate">Aún no has pedido ningún servicio.</p>}
        </section>
      </div>
    </div>
  );
}
