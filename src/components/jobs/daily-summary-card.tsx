import { formatCurrency } from "@/lib/format";

interface DailySummaryProps {
  todayEarnings?: number;
  servicesCount?: number;
  rating?: number;
}

export function DailySummaryCard({
  todayEarnings = 0,
  servicesCount = 0,
  rating = 5.0,
}: DailySummaryProps) {
  return (
    <div className="flex w-full flex-col justify-center rounded-2xl border border-[#E3E9F3] bg-white px-4 py-3 shadow-xs">
      <span className="text-xs font-normal text-[#5B6B82]">Ganancias acumuladas</span>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <span className="text-xl font-bold tracking-tight text-[#0B1F3A]">
          {formatCurrency(todayEarnings)}
        </span>
        <span className="text-xs font-medium text-[#5B6B82]">
          {servicesCount} {servicesCount === 1 ? "servicio" : "servicios"} · {rating > 0 ? rating.toFixed(1) : "5.0"} ★
        </span>
      </div>
    </div>
  );
}
