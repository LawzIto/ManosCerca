"use client";

import { Check } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";

import { CategoryIcon } from "@/components/category-icon";
import { FormAlert } from "@/components/form-message";
import { updateMyCategories } from "@/lib/profile/actions";
import type { ProfileFormState } from "@/lib/profile/schemas";
import type { Tables } from "@/types/database";

type Category = Pick<Tables<"categories">, "id" | "slug" | "name">;

export function CategoriesForm({
  categories,
  selectedIds: initialSelectedIds,
}: {
  categories: Category[];
  selectedIds: number[];
}) {
  const [state, formAction, pending] = useActionState<ProfileFormState, FormData>(
    updateMyCategories,
    {},
  );

  const [selected, setSelected] = useState<number[]>(initialSelectedIds);

  useEffect(() => {
    if (state.success) toast.success(state.success);
  }, [state]);

  const toggleCategory = (id: number) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((catId) => catId !== id) : [...prev, id],
    );
  };

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state.error && <FormAlert variant="error">{state.error}</FormAlert>}

      <fieldset className="grid grid-cols-2 gap-3">
        <legend className="sr-only">Especialidades</legend>
        {categories.map((category) => {
          const isChecked = selected.includes(category.id);

          return (
            <label
              key={category.id}
              onClick={() => toggleCategory(category.id)}
              className="cursor-pointer select-none"
            >
              <input
                type="checkbox"
                name="categoryIds"
                value={category.id}
                checked={isChecked}
                onChange={() => {}}
                className="sr-only"
              />
              <div
                className={`flex h-[76px] items-center gap-3 rounded-2xl border p-3.5 transition-all active:scale-[0.98] ${
                  isChecked
                    ? "border-2 border-[#0866FF] bg-[#EEF3FC] shadow-xs"
                    : "border-[#E3E9F3] bg-white hover:border-[#0866FF]/30"
                }`}
              >
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    isChecked ? "bg-white text-[#0866FF] shadow-2xs" : "bg-[#F4F7FC] text-[#5B6B82]"
                  }`}
                >
                  <CategoryIcon slug={category.slug} className="size-5" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-xs font-bold text-[#0B1F3A]">
                    {category.name}
                  </span>
                  <span
                    className={`text-[10px] font-semibold ${
                      isChecked ? "text-[#12805C]" : "text-[#5B6B82]"
                    }`}
                  >
                    {isChecked ? "Activa" : "Inactiva"}
                  </span>
                </div>
              </div>
            </label>
          );
        })}
      </fieldset>

      <button
        type="submit"
        disabled={pending}
        className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#0866FF] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#0A4FCC] active:scale-[0.99] disabled:opacity-60"
      >
        <Check className="size-4 stroke-[2.5]" />
        {pending
          ? "Guardando…"
          : `Guardar especialidades (${selected.length} activas)`}
      </button>
    </form>
  );
}
