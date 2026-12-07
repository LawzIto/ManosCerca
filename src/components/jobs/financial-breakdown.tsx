import { formatCurrency } from "@/lib/format";

interface FinancialBreakdownProps {
  price: number | null;
}

export function FinancialBreakdown({ price }: FinancialBreakdownProps) {
  if (price == null) return null;

  return (
    <div className="flex flex-col gap-2.5 rounded-2xl border border-[#E3E9F3] bg-white p-4 shadow-xs">
      <h3 className="text-xs font-bold uppercase tracking-wider text-[#0B1F3A]">
        Resumen Económico de la Orden
      </h3>

      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[#5B6B82]">Valor acordado del servicio</span>
        <span className="text-base font-bold text-[#12805C]">{formatCurrency(price)}</span>
      </div>

      <p className="border-t border-[#E3E9F3] pt-2 text-[11px] text-[#5B6B82]">
        Pago acordado directamente con el cliente. Sin comisiones en línea por ahora.
      </p>
    </div>
  );
}
