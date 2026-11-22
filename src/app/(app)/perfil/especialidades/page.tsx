import { ArrowLeft, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { CategoriesForm } from "@/components/profile/categories-form";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mis Especialidades" };

export default async function SpecialtiesPage() {
  const profile = await requireRole("professional");
  const db = await createClient();

  const [categories, selected] = await Promise.all([
    db.from("categories").select("id, slug, name").order("sort_order"),
    db.from("professional_categories").select("category_id").eq("professional_id", profile.id),
  ]);

  if (categories.error) throw categories.error;
  if (selected.error) throw selected.error;

  return (
    <div className="flex flex-col gap-5 pb-20 md:pb-6">
      {/* Header con botón atrás */}
      <div className="flex items-center gap-2">
        <Link
          href="/perfil"
          className="inline-flex size-9 items-center justify-center rounded-xl border border-[#E3E9F3] bg-white text-[#0B1F3A] hover:bg-[#EEF3FC] transition-colors"
          aria-label="Volver al perfil"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <span className="text-sm font-semibold text-[#0B1F3A]">Mis Especialidades</span>
      </div>

      <div className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight text-[#0B1F3A]">
          Selecciona tus oficios principales
        </h1>
        <p className="text-xs text-[#5B6B82]">
          Recibirás solicitudes y alertas en tiempo real en tu radio de cobertura de estas áreas.
        </p>
      </div>

      {/* Formulario con grilla de oficios */}
      <CategoriesForm
        categories={categories.data}
        selectedIds={selected.data.map((item) => item.category_id)}
      />

      {/* Tip de Certificaciones Técnicas SENA */}
      <div className="flex items-center gap-3 rounded-2xl border border-[#E3E9F3] bg-white p-4 shadow-xs">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#E3F6EE] text-[#12805C]">
          <ShieldCheck className="size-5" />
        </span>
        <div className="flex flex-col">
          <span className="text-xs font-semibold text-[#0B1F3A]">Certificaciones Técnicas</span>
          <span className="text-[11px] text-[#5B6B82]">
            Tus especialidades verificadas con soporte técnico oficial (ej. SENA) generan mayor confianza.
          </span>
        </div>
      </div>
    </div>
  );
}
