import { MapPin, ShieldCheck } from "lucide-react";
import Link from "next/link";

interface EmptyStateRadarProps {
  radiusKm?: number;
  hasWorkArea?: boolean;
}

export function EmptyStateRadar({ radiusKm = 5, hasWorkArea = true }: EmptyStateRadarProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E3E9F3] bg-white p-6 text-center shadow-xs">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-[#EEF3FC] text-[#0866FF]">
          <MapPin className="size-6" />
        </span>

        <h3 className="mt-3 text-base font-semibold text-[#0B1F3A]">
          Sin Solicitudes Cercanas
        </h3>
        <p className="mt-1 text-xs text-[#5B6B82] max-w-xs leading-relaxed">
          {hasWorkArea
            ? `No hay solicitudes dentro de ${radiusKm} km en este momento. Te notificaremos de inmediato apenas ingrese una.`
            : "No hay solicitudes pendientes en este momento. Configura tu zona para recibir alertas cercanas."}
        </p>

        <Link
          href="/perfil/zona"
          className="mt-5 flex h-[52px] w-full items-center justify-center gap-2 rounded-xl border border-[#0866FF] bg-white px-4 text-sm font-semibold text-[#0866FF] transition-colors hover:bg-[#EEF3FC] active:scale-[0.99]"
        >
          <MapPin className="size-4" />
          {hasWorkArea
            ? `Ampliar radio de búsqueda (${radiusKm + 5} km)`
            : "Configurar zona de trabajo"}
        </Link>
      </div>

      {hasWorkArea && (
        <div className="flex items-center justify-center gap-2 rounded-xl bg-[#EEF3FC] py-2.5 px-3 text-center text-xs font-medium text-[#0866FF]">
          <ShieldCheck className="size-4 shrink-0" />
          <span>Radio actual: {radiusKm} km · Zona activa</span>
        </div>
      )}
    </div>
  );
}
