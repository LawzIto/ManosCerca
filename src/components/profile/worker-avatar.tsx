"use client";

import { cn } from "@/lib/utils";
import { useEffect } from "react";

import { UserAvatar } from "@/components/profile/user-avatar";
import { useWorkerAvailabilityStore } from "@/stores/worker-availability-store";

export function WorkerAvatar({
  name,
  url,
  initialAvailable,
  className,
}: {
  name: string;
  url: string | null | undefined;
  initialAvailable: boolean;
  className?: string;
}) {
  const storeAvailable = useWorkerAvailabilityStore((s) => s.isAvailable);
  const hydrate = useWorkerAvailabilityStore((s) => s.hydrate);

  useEffect(() => {
    hydrate(initialAvailable);
  }, [hydrate, initialAvailable]);

  const isAvailable = storeAvailable ?? initialAvailable;

  return (
    <div className="relative inline-flex items-center justify-center">
      <UserAvatar
        name={name}
        url={url}
        className={cn(
          "size-9 border-[1.5px] border-[#0866FF] bg-[#EEF3FC] text-[#0866FF]",
          className,
        )}
        fallbackClassName="text-xs font-bold text-[#0866FF] bg-[#EEF3FC]"
      />
      <span
        className={cn(
          "absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-[1.5px] border-white shadow-xs transition-colors",
          isAvailable ? "bg-[#12805C]" : "bg-[#5B6B82]",
        )}
        title={isAvailable ? "Disponible" : "Desconectado"}
      />
    </div>
  );
}
