"use client";

import { toast } from "sonner";
import { create } from "zustand";

import { setMyAvailability } from "@/lib/profile/actions";

type WorkerAvailabilityState = {
  isAvailable: boolean | null;
  isPending: boolean;
  hydrate: (available: boolean) => void;
  updateAvailability: (next: boolean) => Promise<void>;
};

export const useWorkerAvailabilityStore = create<WorkerAvailabilityState>()((set, get) => ({
  isAvailable: null,
  isPending: false,
  hydrate: (available) => set({ isAvailable: available }),
  updateAvailability: async (next) => {
    if (get().isPending) return;
    const previous = get().isAvailable ?? !next;
    set({ isAvailable: next, isPending: true });
    try {
      const result = await setMyAvailability(next);
      if (result?.error) {
        set({ isAvailable: previous });
        toast.error(result.error);
      }
    } catch {
      set({ isAvailable: previous });
      toast.error("No pudimos actualizar tu disponibilidad. Intenta de nuevo.");
    } finally {
      set({ isPending: false });
    }
  },
}));
