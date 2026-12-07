"use client";

import { cn } from "@/lib/utils";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

interface CategoryItem {
  id: number;
  slug: string;
  name: string;
  count?: number;
}

interface CategoryFilterChipsProps {
  categories: CategoryItem[];
  totalCount: number;
  selectedCategorySlug?: string;
  hasMySpecialties?: boolean;
}

export function CategoryFilterChips({
  categories,
  totalCount,
  selectedCategorySlug,
}: CategoryFilterChipsProps) {
  const searchParams = useSearchParams();
  const currentCategory = searchParams.get("categoria") ?? selectedCategorySlug;

  const isAll = !currentCategory || currentCategory === "todas";

  return (
    <nav
      aria-label="Filtrar solicitudes por categoría"
      className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 py-1 no-scrollbar"
    >
      <Link
        href="/trabajos"
        className={cn(
          "inline-flex h-10 shrink-0 items-center justify-center rounded-full border px-4 text-xs font-semibold transition-all active:scale-95",
          isAll
            ? "border-[#0866FF] bg-[#0866FF] text-white shadow-xs"
            : "border-[#E3E9F3] bg-white text-[#5B6B82] hover:border-[#0866FF]/30 hover:text-[#0B1F3A]",
        )}
      >
        Todos ({totalCount})
      </Link>

      {categories.map((cat) => {
        const isActive = currentCategory === cat.slug;
        const countText = cat.count !== undefined ? ` (${cat.count})` : "";

        return (
          <Link
            key={cat.id}
            href={`/trabajos?categoria=${cat.slug}`}
            className={cn(
              "inline-flex h-10 shrink-0 items-center justify-center rounded-full border px-4 text-xs transition-all active:scale-95",
              isActive
                ? "border-[#0866FF] bg-[#0866FF] font-semibold text-white shadow-xs"
                : "border-[#E3E9F3] bg-white font-medium text-[#5B6B82] hover:border-[#0866FF]/30 hover:text-[#0B1F3A]",
            )}
          >
            {cat.name}
            {countText}
          </Link>
        );
      })}
    </nav>
  );
}
