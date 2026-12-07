"use client";

import { cn } from "@/lib/utils";
import { ClipboardList, Clock, Home, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const WORKER_TABS = [
  {
    id: "radar",
    label: "Radar",
    href: "/trabajos",
    icon: Home,
    exactMatch: true,
  },
  {
    id: "en_curso",
    label: "En curso",
    href: "/trabajos/mios",
    icon: ClipboardList,
    exactMatch: false,
    hasBadge: true,
  },
  {
    id: "billetera",
    label: "Billetera",
    href: "/billetera",
    icon: Sparkles,
    exactMatch: false,
  },
  {
    id: "historial",
    label: "Historial",
    href: "/historial",
    icon: Clock,
    exactMatch: false,
  },
];

export function WorkerBottomNav({ activeJobsCount = 0 }: { activeJobsCount?: number }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación principal de técnico"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-[#E3E9F3] bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom,8px)] pt-1.5 shadow-[0_-4px_20px_rgba(11,31,58,0.04)] md:hidden"
    >
      <div className="mx-auto flex h-14 max-w-md items-center justify-around px-2">
        {WORKER_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.exactMatch
            ? pathname === tab.href
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`);

          return (
            <Link
              key={tab.id}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex h-12 w-20 flex-col items-center justify-center gap-0.5 rounded-xl transition-all duration-150 active:scale-95",
                isActive
                  ? "bg-[#EEF3FC] text-[#0866FF]"
                  : "text-[#5B6B82] hover:text-[#0B1F3A]",
              )}
            >
              <div className="relative">
                <Icon className={cn("size-5", isActive ? "stroke-[2.2px]" : "stroke-[1.8px]")} />
                {tab.hasBadge && activeJobsCount > 0 && (
                  <span className="absolute -top-1 -right-2 flex size-3.5 items-center justify-center rounded-full bg-[#0866FF] text-[9px] font-bold text-white shadow-xs">
                    {activeJobsCount > 9 ? "9+" : activeJobsCount}
                  </span>
                )}
              </div>
              <span
                className={cn(
                  "text-[11px] leading-tight",
                  isActive ? "font-semibold text-[#0866FF]" : "font-normal text-[#5B6B82]",
                )}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
