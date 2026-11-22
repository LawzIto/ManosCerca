"use client";

import { useWorkerAvailabilityStore } from "@/stores/worker-availability-store";
import { CategoryFilterChips } from "@/components/jobs/category-filter-chips";
import { EmptyStateRadar } from "@/components/jobs/empty-state-radar";
import { JobCard, type JobCardData } from "@/components/jobs/job-card";
import { OfflineStateCard } from "@/components/jobs/offline-state-card";

interface RadarFeedProps {
  jobs: JobCardData[];
  categories: { id: number; slug: string; name: string; count?: number }[];
  totalJobsCount: number;
  radiusKm?: number;
  hasWorkArea: boolean;
  selectedCategorySlug?: string;
}

export function RadarFeed({
  jobs,
  categories,
  totalJobsCount,
  radiusKm = 5,
  hasWorkArea,
  selectedCategorySlug,
}: RadarFeedProps) {
  const isAvailable = useWorkerAvailabilityStore((s) => s.isAvailable);

  // Estado Desconectado
  if (!isAvailable) {
    return <OfflineStateCard radiusKm={radiusKm} />;
  }

  // Estado Disponible
  return (
    <div className="flex flex-col gap-4">
      {/* Filtros de Categorías */}
      <CategoryFilterChips
        categories={categories}
        totalCount={totalJobsCount}
        selectedCategorySlug={selectedCategorySlug}
      />

      {/* Lista de Solicitudes o Estado Vacío */}
      {jobs.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {jobs.map((job) => (
            <li key={job.id}>
              <JobCard job={job} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyStateRadar radiusKm={radiusKm} hasWorkArea={hasWorkArea} />
      )}
    </div>
  );
}
