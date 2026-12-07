"use client";

import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button, buttonVariants } from "@/components/ui/button";

export default function AppSectionError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("AppSectionError", error);
  }, [error]);

  return (
    <section className="mx-auto my-6 grid w-full max-w-md justify-items-center gap-4 rounded-3xl border border-[#E3E9F3] bg-white p-7 text-center shadow-xs">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-[#FDECEE] text-[#D92D3A]">
        <AlertTriangle className="size-7" aria-hidden />
      </span>
      <div className="space-y-1.5">
        <h1 className="text-xl font-bold text-[#0B1F3A]">No pudimos cargar esta vista</h1>
        <p className="text-sm text-[#5B6B82]">
          Verifica tu conexión e intenta de nuevo en unos segundos.
        </p>
      </div>
      <div className="flex w-full flex-col gap-2 sm:flex-row">
        <Button type="button" onClick={reset} className="flex-1 rounded-full">
          Reintentar
        </Button>
        <Link
          href="/inicio"
          className={buttonVariants({ variant: "outline", className: "flex-1 rounded-full" })}
        >
          Ir al inicio
        </Link>
      </div>
    </section>
  );
}
