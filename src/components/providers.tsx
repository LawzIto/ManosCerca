"use client";

import { useEffect } from "react";

import { Toaster } from "@/components/ui/sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(console.error);
  }, []);

  return (
    <>
      {children}
      <Toaster richColors position="top-center" />
    </>
  );
}
