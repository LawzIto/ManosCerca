"use client";

import { ChevronRight, LayoutGrid } from "lucide-react";
import { useState } from "react";

import { CategoryIcon } from "@/components/category-icon";
import { cn } from "@/lib/utils";

type CategoryItem = {
  id: number;
  slug: string;
  name: string;
};

export function ServicesExplorer({ categories }: { categories: CategoryItem[] }) {
  const [open, setOpen] = useState(false);

  if (categories.length === 0) return null;

  return (
    <>
      {/* Escritorio: banda inferior tranquila e informativa */}
      <section
        aria-label="Nuestros servicios"
        className="hidden border-t border-white/75 bg-gradient-to-b from-[#EAF2FF]/80 to-[#F4F7FC] py-7 lg:block"
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center">
            <h2 className="text-lg font-bold tracking-tight text-[#062244]">
              Explora nuestros servicios
            </h2>
            <p className="mt-0.5 text-xs text-[#5B6B82]">
              Encuentra el técnico que necesitas, cuando lo necesites.
            </p>
          </div>

          <ul className="mt-5 grid grid-cols-4 gap-3 xl:grid-cols-8">
            {categories.map((category) => (
              <li
                key={category.id}
                className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-[#E3E9F3] bg-white/90 px-3 py-3.5 text-center shadow-2xs"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-[#EEF3FC] text-[#062244]">
                  <CategoryIcon slug={category.slug} className="size-5" />
                </span>
                <span className="text-xs font-medium text-[#062244]">{category.name}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Móvil: acordeón discreto al pie */}
      <section aria-label="Nuestros servicios" className="lg:hidden">
        <div className="overflow-hidden rounded-2xl border border-[#E3E9F3] bg-white shadow-xs">
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((prev) => !prev)}
            className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F4F7FC]/70"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF3FC] text-[#0866FF]">
              <LayoutGrid className="size-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-[#062244]">
                Explora nuestros servicios
              </span>
              <span className="block truncate text-[11px] text-[#5B6B82]">
                Plomería, cerrajería, electricidad y más.
              </span>
            </span>
            <ChevronRight
              className={cn(
                "size-4 shrink-0 text-[#5B6B82] transition-transform duration-200",
                open && "rotate-90",
              )}
              aria-hidden
            />
          </button>

          {open && (
            <div className="border-t border-[#E3E9F3] bg-[#F4F7FC]/50 px-3 pb-3.5 pt-3">
              <ul className="grid grid-cols-4 gap-2">
                {categories.map((category) => (
                  <li
                    key={category.id}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-[#E3E9F3] bg-white px-1.5 py-2.5 text-center"
                  >
                    <span className="flex size-8 items-center justify-center rounded-lg bg-[#EEF3FC] text-[#062244]">
                      <CategoryIcon slug={category.slug} className="size-4" />
                    </span>
                    <span className="max-w-full text-[11px] leading-tight font-medium text-[#062244] [overflow-wrap:anywhere]">
                      {category.name}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2.5 text-center text-[11px] text-[#5B6B82]">
                Inicia sesión o crea tu cuenta para pedir un servicio.
              </p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
