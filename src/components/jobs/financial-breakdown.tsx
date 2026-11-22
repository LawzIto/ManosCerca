// TODO: conectar Supabase cuando existan comisiones liquidadas por orden.
import { formatCurrency } from "@/lib/format";

interface FinancialBreakdownProps {
  price: number;
  commissionRate?: number;
}

export function FinancialBreakdown({ price, commissionRate = 0.15 }: FinancialBreakdownProps) {
  const commission = Math.round(price * commissionRate);
  const netEarnings = price - commission;

  return (
    <div className="flex flex-col gap-2.5 rounded-2xl border border-[#E3E9F3] bg-white p-4 shadow-xs">
      <h3 className="text-xs font-bold uppercase tracking-wider text-[#0B1F3A]">
        Desglose Financiero de la Orden
      </h3>

      <div className="flex items-center justify-between text-xs">
        <span className="text-[#5B6B82]">Tarifa Base Servicio</span>
        <span className="font-semibold text-[#0B1F3A]">{formatCurrency(price)}</span>
      </div>

      <div className="flex items-center justify-between text-xs">
        <span className="text-[#5B6B82]">Comisión de ejemplo ({Math.round(commissionRate * 100)}%)</span>
        {/* En texto secundario slate #5B6B82 (no rojo agresivo) */}
        <span className="font-medium text-[#5B6B82]">-{formatCurrency(commission)}</span>
      </div>

      <div className="my-0.5 border-t border-[#E3E9F3]" />

      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#0B1F3A]">Ganancia neta estimada</span>
        <span className="text-base font-bold text-[#12805C]">{formatCurrency(netEarnings)}</span>
      </div>
    </div>
  );
}
