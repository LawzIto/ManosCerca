import { ArrowLeft, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { WorkAreaForm } from "@/components/profile/work-area-form";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Zona de Cobertura y Radio" };

export default async function CoveragePage() {
  const profile = await requireRole("professional");
  const db = await createClient();
  const { data, error } = await db
    .from("work_areas")
    .select("latitude,longitude,radius_km")
    .eq("professional_id", profile.id)
    .maybeSingle();

  if (error) throw error;

  return (
    <div className="flex flex-col gap-5 pb-20 md:pb-6">
      {/* Header con botón atrás */}
      <div className="flex items-center gap-2">
        <Link
          href="/perfil"
          className="inline-flex size-9 items-center justify-center rounded-xl border border-[#E3E9F3] bg-white text-[#0B1F3A] hover:bg-[#EEF3FC] transition-colors"
          aria-label="Volver al perfil"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <span className="text-sm font-semibold text-[#0B1F3A]">Zona de Cobertura</span>
      </div>

      <div className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight text-[#0B1F3A]">
          Punto central y radio de búsqueda
        </h1>
        <p className="text-xs text-[#5B6B82]">
          Solo verás solicitudes de trabajo que se encuentren dentro de tu radio de acción.
        </p>
      </div>

      {/* Mapa interactivo / vista satelital */}
      {data && (
        <div className="relative overflow-hidden rounded-2xl border border-[#E3E9F3] shadow-xs">
          <iframe
            title="Punto central de cobertura"
            loading="lazy"
            className="h-48 w-full border-0"
            src={`https://maps.google.com/maps?q=${data.latitude},${data.longitude}&z=13&output=embed`}
          />
          <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#0B1F3A] backdrop-blur-xs shadow-xs">
            <span className="size-2 rounded-full bg-[#0866FF]" />
            Radio activo: {data.radius_km} km
          </div>
        </div>
      )}

      {/* Formulario */}
      <div className="rounded-2xl border border-[#E3E9F3] bg-white p-5 shadow-xs">
        <WorkAreaForm
          defaults={
            data && {
              latitude: data.latitude,
              longitude: data.longitude,
              radiusKm: data.radius_km,
            }
          }
        />
      </div>

      {/* Privacidad Info */}
      <div className="flex items-center gap-3 rounded-2xl bg-[#EEF3FC] p-4 text-xs text-[#0866FF]">
        <ShieldCheck className="size-5 shrink-0" />
        <p>Tu ubicación de base nunca se comparte con clientes; solo se usa para calcular distancias aproximadas.</p>
      </div>
    </div>
  );
}
