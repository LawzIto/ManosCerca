import { ArrowLeft, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { ActionButton } from "@/components/action-button";
import { ClientAddressCard } from "@/components/jobs/client-address-card";
import { FinancialBreakdown } from "@/components/jobs/financial-breakdown";
import { OrderTimeline } from "@/components/jobs/order-timeline";
import { ProposalForm } from "@/components/proposals/proposal-form";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { RequestSummary } from "@/components/requests/request-summary";
import { ReviewSection } from "@/components/reviews/review-section";
import { WorkerTracker } from "@/components/tracking/worker-tracker";
import { requireRole } from "@/lib/auth/session";
import { formatCurrency } from "@/lib/format";
import { withdrawProposal } from "@/lib/proposals/actions";
import { updateJobStatus } from "@/lib/requests/actions";
import { getSignedRequestImages } from "@/lib/requests/signed-images";
import { createClient } from "@/lib/supabase/server";
import type { Enums } from "@/types/database";

export const metadata: Metadata = { title: "Detalle de Trabajo" };

export default async function JobDetailPage({ params }: PageProps<"/trabajos/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const profile = await requireRole("professional");
  const supabase = await createClient();

  const { data: job, error } = await supabase
    .from("service_requests")
    .select(
      `id, title, description, zone, budget_estimate, image_urls, status, created_at, started_at, completed_at, professional_id, distance_km,
       location:request_locations(address, latitude, longitude),
       category:categories(slug, name),
       client:profiles!service_requests_client_id_fkey(full_name, rating_avg, rating_count),
       proposals!proposals_request_id_fkey(id, price, message, eta_minutes, status)`,
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  if (!job) notFound();

  const signedImageUrls = await getSignedRequestImages(job.image_urls);
  const jobWithSignedImages = {
    ...job,
    address: job.location?.address ?? null,
    image_urls: signedImageUrls,
  };

  const isAssignedToMe = job.professional_id === profile.id;
  const myProposal = job.proposals[0];
  const orderPrice = myProposal?.price ?? job.budget_estimate ?? null;

  return (
    <div className="flex flex-col gap-4 pb-20 md:pb-6">
      <RealtimeRefresh
        channel={`trabajo-${job.id}`}
        subscriptions={[
          { table: "service_requests", filter: `id=eq.${job.id}` },
          { table: "proposals", filter: `request_id=eq.${job.id}` },
        ]}
      />

      {/* Header con botón atrás */}
      <div className="flex items-center gap-2">
        <Link
          href={isAssignedToMe ? "/trabajos/mios" : "/trabajos"}
          className="inline-flex size-9 items-center justify-center rounded-xl border border-[#E3E9F3] bg-white text-[#0B1F3A] hover:bg-[#EEF3FC] transition-colors"
          aria-label="Volver"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <span className="text-sm font-semibold text-[#0B1F3A]">
          {isAssignedToMe ? `Orden #${job.id.slice(0, 8)}` : "Detalle de Solicitud"}
        </span>
      </div>

      {isAssignedToMe ? (
        job.status === "completado" ? (
          <div className="flex flex-col gap-4">
            <OrderTimeline
              status={job.status}
              startedAt={job.started_at}
              completedAt={job.completed_at}
            />
            <ReviewSection
              requestId={job.id}
              userId={profile.id}
              counterpartName={job.client?.full_name || "el cliente"}
            />
            <RequestSummary request={jobWithSignedImages} />
          </div>
        ) : (
          <AssignedJobSection
            jobId={job.id}
            status={job.status}
            startedAt={job.started_at}
            completedAt={job.completed_at}
            clientLat={job.location?.latitude}
            clientLng={job.location?.longitude}
            clientAddress={job.location?.address ?? job.zone ?? "Dirección no disponible"}
            clientName={job.client?.full_name}
            clientRating={job.client?.rating_avg}
            price={orderPrice}
            request={jobWithSignedImages}
          />
        )
      ) : (
        <>
          {/* Resumen de la Solicitud del Cliente */}
          <RequestSummary request={jobWithSignedImages} />

          {/* Estado de Cotización Propia */}
          {myProposal?.status === "pendiente" ? (
            <div className="flex flex-col gap-3 rounded-2xl border border-[#0866FF]/30 bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-[#0B1F3A]">Tu cotización enviada</h3>
                  <p className="text-xs text-[#5B6B82]">Esperando respuesta del cliente.</p>
                </div>
                <span className="text-base font-bold text-[#12805C]">
                  {formatCurrency(myProposal.price)}
                </span>
              </div>

              {myProposal.message && (
                <p className="rounded-xl bg-[#F4F7FC] p-3 text-xs text-[#0B1F3A]">
                  &ldquo;{myProposal.message}&rdquo;
                </p>
              )}

              {myProposal.eta_minutes != null && (
                <p className="flex items-center gap-1.5 text-xs text-[#5B6B82]">
                  <Clock className="size-3.5 text-[#0866FF]" />
                  Llegada estimada en ~{myProposal.eta_minutes} minutos
                </p>
              )}

              <ActionButton
                variant="outline"
                className="mt-2 h-11 rounded-xl text-xs font-semibold text-[#5B6B82]"
                action={withdrawProposal.bind(null, myProposal.id, job.id)}
                confirmMessage="¿Retirar tu cotización? Podrás volver a cotizar mientras la solicitud siga abierta."
                successMessage="Cotización retirada"
                pendingLabel="Retirando…"
              >
                Retirar cotización
              </ActionButton>
            </div>
          ) : job.status === "pendiente" ? (
            <ProposalForm
              requestId={job.id}
              defaults={
                myProposal
                  ? { price: myProposal.price, etaMinutes: myProposal.eta_minutes, message: myProposal.message }
                  : undefined
              }
            />
          ) : (
            <div className="rounded-2xl border border-dashed border-[#E3E9F3] bg-white p-6 text-center text-xs text-[#5B6B82]">
              Esta solicitud ya fue asignada o no está disponible.
            </div>
          )}
        </>
      )}
    </div>
  );
}

function AssignedJobSection({
  jobId,
  status,
  startedAt,
  completedAt,
  clientLat,
  clientLng,
  clientAddress,
  clientName,
  clientRating,
  price,
  request,
}: {
  jobId: string;
  status: Enums<"request_status">;
  startedAt?: string | null;
  completedAt?: string | null;
  clientLat?: number | null;
  clientLng?: number | null;
  clientAddress: string;
  clientName?: string | null;
  clientRating?: number | null;
  price: number | null;
  request: React.ComponentProps<typeof RequestSummary>["request"];
}) {
  if (status === "cancelado") {
    return (
      <div className="flex flex-col gap-4">
        <div className="rounded-2xl border border-dashed border-[#E3E9F3] bg-white p-6 text-center text-sm text-[#5B6B82]">
          El cliente canceló este servicio.
        </div>
        <RequestSummary request={request} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Card Cliente con Botones Llamar, WhatsApp y Waze */}
      <ClientAddressCard
        requestId={jobId}
        clientName={clientName}
        clientRating={clientRating}
        address={clientAddress}
        latitude={clientLat}
        longitude={clientLng}
      />

      {/* Resumen y fotos del problema reportado */}
      <RequestSummary request={request} />

      {/* Línea de tiempo vertical de 5 fases */}
      <OrderTimeline
        status={status}
        startedAt={startedAt}
        completedAt={completedAt}
      />

      {/* Desglose Financiero */}
      <FinancialBreakdown price={price} />

      {/* Tracker GPS en Vivo */}
      {(status === "aceptado" || status === "en_progreso") && (
        <WorkerTracker
          requestId={jobId}
          clientLat={clientLat}
          clientLng={clientLng}
          clientAddress={clientAddress}
        />
      )}

      {/* Botones de Acción de Estado (52px de alto) */}
      <div className="mt-2">
        {status === "aceptado" ? (
          <ActionButton
            size="lg"
            className="flex h-[52px] w-full items-center justify-center rounded-xl bg-[#0866FF] text-sm font-semibold text-white shadow-xs hover:bg-[#0A4FCC]"
            action={updateJobStatus.bind(null, jobId, "en_progreso")}
            successMessage="Trabajo iniciado"
            pendingLabel="Iniciando…"
          >
            Iniciar trabajo en sitio
          </ActionButton>
        ) : (
          <ActionButton
            size="lg"
            className="flex h-[52px] w-full items-center justify-center rounded-xl bg-[#12805C] text-sm font-semibold text-white shadow-xs hover:brightness-95"
            action={updateJobStatus.bind(null, jobId, "completado")}
            confirmMessage="¿Confirmas que terminaste el trabajo?"
            successMessage="¡Trabajo completado!"
            pendingLabel="Guardando…"
          >
            Marcar como terminado
          </ActionButton>
        )}
      </div>
    </div>
  );
}
