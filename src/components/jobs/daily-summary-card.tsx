import { formatCurrency } from "@/lib/format";

interface DailySummaryProps {
  monthEarnings?: number;
  servicesCount?: number;
  rating?: number;
  ratingCount?: number;
}

export function DailySummaryCard({
  monthEarnings = 0,
  servicesCount = 0,
  rating = 0,
  ratingCount = 0,
}: DailySummaryProps) {
  return (
    <div className="flex w-full flex-col justify-center rounded-2xl border border-[#E3E9F3] bg-white px-4 py-3 shadow-xs">
      <span className="text-xs font-normal text-[#5B6B82]">Ganado este mes</span>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <span className="text-xl font-bold tracking-tight text-[#0B1F3A]">
          {formatCurrency(monthEarnings)}
        </span>
        <span className="text-xs font-medium text-[#5B6B82]">
          {servicesCount} {servicesCount === 1 ? "servicio" : "servicios"} ·{" "}
          {ratingCount > 0 ? `${Number(rating).toFixed(1)} ★` : "Sin reseñas"}
        </span>
      </div>
    </div>
  );
}
