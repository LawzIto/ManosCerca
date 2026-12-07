import { Check, Clock, MapPin, Sparkles, Wrench, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Enums } from "@/types/database";

interface OrderTimelineProps {
  status: Enums<"request_status">;
  startedAt?: string | null;
  completedAt?: string | null;
}

export function OrderTimeline({ status, startedAt, completedAt }: OrderTimelineProps) {
  // Mapear status a fase numérica (1 a 5)
  let activePhase = 1;
  if (status === "aceptado") activePhase = 2; // En camino
  if (status === "en_progreso") activePhase = 4; // En ejecución
  if (status === "completado") activePhase = 5; // Finalizado

  const phases = [
    {
      num: 1,
      title: "Solicitud aceptada",
      desc: "Confirmada y agendada",
      icon: Check,
    },
    {
      num: 2,
      title: "En camino al domicilio",
      desc: "Trayecto GPS activo hacia la dirección",
      icon: MapPin,
    },
    {
      num: 3,
      title: "Llegada al domicilio",
      desc: "Diagnóstico y preparación de herramientas",
      icon: Wrench,
    },
    {
      num: 4,
      title: "Trabajo en ejecución",
      desc: startedAt ? "En curso actualmente" : "En ejecución técnica",
      icon: Zap,
    },
    {
      num: 5,
      title: "Finalización y cobro",
      desc: completedAt ? "Servicio completado con éxito" : "Pendiente de cierre y pago",
      icon: Sparkles,
    },
  ];

  return (
    <div className="flex flex-col rounded-2xl border border-[#E3E9F3] bg-white p-4 shadow-xs">
      <div className="mb-3 flex items-center justify-between border-b border-[#E3E9F3] pb-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#0B1F3A]">
          Progreso del Servicio
        </h3>
        <span className="flex items-center gap-1 text-[11px] font-medium text-[#5B6B82]">
          <Clock className="size-3" />
          Fase {activePhase} de 5
        </span>
      </div>

      <div className="flex flex-col">
        {phases.map((p) => {
          const isDone = p.num < activePhase || (activePhase === 5 && p.num === 5);
          const isCurrent = p.num === activePhase && activePhase < 5;
          const isLast = p.num === phases.length;


          return (
            <div key={p.num} className="flex gap-3">
              {/* Columna del nodo e indicador vertical */}
              <div className="flex flex-col items-center">
                {isDone ? (
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#12805C] text-white">
                    <Check className="size-4 stroke-[2.5]" />
                  </div>
                ) : isCurrent ? (
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#EEF3FC] ring-2 ring-[#0866FF]">
                    <div className="size-3 rounded-full bg-[#0866FF] animate-pulse" />
                  </div>
                ) : (
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-[#C9D3E3] bg-[#F4F7FC] text-[#5B6B82]">
                    <span className="text-[11px] font-medium">{p.num}</span>
                  </div>
                )}

                {/* Línea conectora */}
                {!isLast && (
                  <div
                    className={cn(
                      "w-0.5 flex-1 min-h-[22px]",
                      isDone ? "bg-[#12805C]" : "bg-[#E3E9F3]",
                    )}
                  />
                )}
              </div>

              {/* Columna de texto */}
              <div className="flex flex-col pb-3 pt-0.5">
                <span
                  className={cn(
                    "text-xs leading-tight",
                    isDone
                      ? "font-semibold text-[#0B1F3A]"
                      : isCurrent
                        ? "font-bold text-[#0866FF]"
                        : "font-normal text-[#5B6B82]",
                  )}
                >
                  {p.num}. {p.title}
                </span>
                <span
                  className={cn(
                    "text-[11px] leading-normal",
                    isCurrent ? "font-medium text-[#12805C]" : "text-[#5B6B82]",
                  )}
                >
                  {p.desc}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
