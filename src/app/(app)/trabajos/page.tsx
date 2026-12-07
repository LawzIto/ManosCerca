import type { Metadata } from "next";

import { AvailabilityRow } from "@/components/jobs/availability-row";
import { DailySummaryCard } from "@/components/jobs/daily-summary-card";
import { JOB_CARD_COLUMNS } from "@/components/jobs/job-card";
import { RadarFeed } from "@/components/jobs/radar-feed";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Radar de Trabajos" };

export default async function AvailableJobsPage({ searchParams }: PageProps<"/trabajos">) {
  const profile = await requireRole("professional");
  const { categoria } = await searchParams;

  const supabase = await createClient();
  const [{ data: categories }, { data: mine }, { data: workArea }, { data: statsData }] =
    await Promise.all([
      supabase.from("categories").select("id, slug, name").order("sort_order"),
      supabase.from("professional_categories").select("category_id").eq("professional_id", profile.id),
      supabase.from("work_areas").select("radius_km, latitude, longitude").eq("professional_id", profile.id).maybeSingle(),
      supabase.rpc("get_my_stats"),
    ]);

  const stats = statsData?.[0] ?? { completed_count: 0, total_amount: 0, month_amount: 0 };

  const selected = categories?.find((category) => category.slug === categoria);
  const myCategoryIds = (mine ?? []).map((row) => row.category_id);
  const showMine = !categoria && myCategoryIds.length > 0;
  const categoryIds = selected ? [selected.id] : showMine ? myCategoryIds : undefined;

  // Consulta de solicitudes disponibles
  let jobsQuery;
  if (workArea) {
    jobsQuery = supabase
      .rpc("get_nearby_requests", { p_category_ids: categoryIds })
      .select(JOB_CARD_COLUMNS)
      .order("distance_km", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(50);
  } else {
    jobsQuery = supabase
      .from("service_requests")
      .select(JOB_CARD_COLUMNS)
      .eq("status", "pendiente")
      .neq("client_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(50);
    if (categoryIds) jobsQuery = jobsQuery.in("category_id", categoryIds);
  }

  // Consulta total para calcular conteos en chips
  const totalQuery = workArea
    ? supabase.rpc("get_nearby_requests").select("id, category_id")
    : supabase.from("service_requests").select("id, category_id").eq("status", "pendiente").neq("client_id", profile.id);

  const [{ data: jobs, error }, { data: allAvailable }] = await Promise.all([
    jobsQuery,
    totalQuery,
  ]);

  if (error) throw error;

  const totalCount = allAvailable?.length ?? (jobs?.length ?? 0);

  // Mapear categorías con sus respectivos conteos
  const categoryCounts = (allAvailable ?? []).reduce<Record<number, number>>((acc, item) => {
    acc[item.category_id] = (acc[item.category_id] ?? 0) + 1;
    return acc;
  }, {});

  const enrichedCategories = (categories ?? []).map((cat) => ({
    ...cat,
    count: categoryCounts[cat.id] ?? 0,
  }));

  return (
    <>
      <RealtimeRefresh
        channel="trabajos-disponibles"
        subscriptions={[{ table: "service_requests" }]}
      />

      <div className="flex flex-col gap-3.5">
        {/* Fila de Disponibilidad con interruptor táctil (52px) */}
        <AvailabilityRow initialAvailable={profile.is_available} />

        {/* Resumen del Día: Ganancias del mes y calificación */}
        <DailySummaryCard
          monthEarnings={Number(stats.month_amount)}
          servicesCount={stats.completed_count}
          rating={Number(profile.rating_avg)}
          ratingCount={profile.rating_count}
        />

        {/* Feed del Radar: Estados Dinámicos (Desconectado, Vacío o Lista con Urgencias) */}
        <RadarFeed
          jobs={jobs ?? []}
          categories={enrichedCategories}
          totalJobsCount={totalCount}
          radiusKm={workArea?.radius_km ?? 5}
          hasWorkArea={Boolean(workArea)}
          selectedCategorySlug={selected?.slug}
          initialAvailable={profile.is_available}
        />
      </div>
    </>
  );
}
