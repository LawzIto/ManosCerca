"use client";

import { cn } from "@/lib/utils";
import { useEffect } from "react";

import { useWorkerAvailabilityStore } from "@/stores/worker-availability-store";

export function AvailabilityRow({ initialAvailable }: { initialAvailable: boolean }) {
  const storeAvailable = useWorkerAvailabilityStore((s) => s.isAvailable);
  const isPending = useWorkerAvailabilityStore((s) => s.isPending);
  const hydrate = useWorkerAvailabilityStore((s) => s.hydrate);
  const updateAvailability = useWorkerAvailabilityStore((s) => s.updateAvailability);

  useEffect(() => {
    hydrate(initialAvailable);
  }, [hydrate, initialAvailable]);

  const isAvailable = storeAvailable ?? initialAvailable;

  return (
    <div className="flex h-16 w-full items-center justify-between rounded-2xl border border-[#E3E9F3] bg-white px-4 py-3 shadow-xs">
      <div className="flex flex-col gap-0.5 min-w-0 pr-3">
        <span className="text-sm font-semibold text-[#0B1F3A] truncate">
          {isAvailable ? "Disponible para trabajos" : "Pausado (No disponible)"}
        </span>
        <span
          className={cn(
            "text-xs truncate transition-colors",
            isAvailable ? "text-[#12805C] font-medium" : "text-[#5B6B82]",
          )}
        >
          {isAvailable
            ? "Recibiendo solicitudes en tiempo real"
            : "No recibirás alertas en tu radio"}
        </span>
      </div>

      {/* Switch Táctil Grande (52x32px) */}
      <button
        type="button"
        role="switch"
        aria-checked={isAvailable}
        disabled={isPending}
        onClick={() => void updateAvailability(!isAvailable)}
        className={cn(
          "relative inline-flex h-8 w-[52px] shrink-0 cursor-pointer rounded-full p-1 transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0866FF] focus-visible:ring-offset-2 disabled:opacity-60",
          isAvailable ? "bg-[#12805C]" : "bg-[#E3E9F3]",
        )}
      >
        <span className="sr-only">Cambiar disponibilidad</span>
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none inline-block size-6 rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out",
            isAvailable ? "translate-x-5" : "translate-x-0",
          )}
        />
      </button>
    </div>
  );
}
