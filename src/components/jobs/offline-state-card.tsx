"use client";

import { Clock, Zap } from "lucide-react";

import { useWorkerAvailabilityStore } from "@/stores/worker-availability-store";

export function OfflineStateCard({ radiusKm = 5 }: { radiusKm?: number }) {
  const updateAvailability = useWorkerAvailabilityStore((s) => s.updateAvailability);
  const isPending = useWorkerAvailabilityStore((s) => s.isPending);

  return (
    <div className="flex flex-col gap-4">
      {/* Offline Card */}
      <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E3E9F3] bg-white p-6 text-center shadow-xs">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-[#EEF3FC] text-[#5B6B82]">
          <Zap className="size-6" />
        </span>

        <h3 className="mt-3 text-base font-semibold text-[#0B1F3A]">
          Estás en Modo Desconectado
        </h3>
        <p className="mt-1 text-xs text-[#5B6B82] max-w-xs leading-relaxed">
          No recibirás solicitudes en tu radio ({radiusKm} km). Activa tu disponibilidad para volver a trabajar.
        </p>

        <button
          type="button"
          disabled={isPending}
          onClick={() => void updateAvailability(true)}
          className="mt-5 flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#0866FF] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#0A4FCC] active:scale-[0.99] disabled:opacity-60"
        >
          <Zap className="size-5" />
          {isPending ? "Conectando…" : "Conectarme para recibir trabajos"}
        </button>
      </div>

      {/* Tip Card de Horas Pico */}
      <div className="flex items-center gap-3.5 rounded-2xl border border-[#E3E9F3] bg-white p-4 shadow-xs">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF7E6] text-[#9A4B00]">
          <Clock className="size-5" />
        </span>
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="text-xs font-semibold text-[#0B1F3A]">Horas de Alta Demanda</span>
          <span className="text-[11px] leading-tight text-[#5B6B82]">
            Horas pico (11:30 AM - 2:30 PM): +40% de solicitudes en tu zona.
          </span>
        </div>
      </div>
    </div>
  );
}
