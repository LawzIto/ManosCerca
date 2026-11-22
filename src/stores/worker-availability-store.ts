"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

type WorkerAvailabilityState = {
  isAvailable: boolean;
  setIsAvailable: (available: boolean) => void;
  toggleAvailability: () => void;
};

export const useWorkerAvailabilityStore = create<WorkerAvailabilityState>()(
  persist(
    (set) => ({
      isAvailable: true,
      setIsAvailable: (isAvailable) => set({ isAvailable }),
      toggleAvailability: () => set((state) => ({ isAvailable: !state.isAvailable })),
    }),
    {
      name: "worker-availability",
    },
  ),
);
