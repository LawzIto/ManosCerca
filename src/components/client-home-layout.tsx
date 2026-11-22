"use client";

import { ClipboardList, Clock, House, Plus, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/brand";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { UserAvatar } from "@/components/profile/user-avatar";
import { SignOutButton } from "@/components/auth/sign-out-button";

const links = [
  { href: "/inicio", label: "Inicio", icon: House },
  { href: "/solicitudes", label: "Solicitudes", icon: ClipboardList },
  { href: "/solicitudes/nueva", label: "Pedir un servicio", icon: Plus },
  { href: "/historial", label: "Historial", icon: Clock },
  { href: "/perfil", label: "Perfil", icon: User },
];

export function ClientHomeLayout({ children, name, avatar, unread }: {
  children: React.ReactNode;

  name: string;
  avatar: string | null;
  unread: number;
}) {
  const pathname = usePathname();
  const wide = pathname === "/inicio" || pathname === "/historial";
  const active = links.filter(link => pathname === link.href || pathname.startsWith(link.href + "/")).at(-1)?.href;

  return <>
    <header className="sticky top-0 z-30 border-b border-brand-border bg-white">
      <div className="mx-auto flex h-14 max-w-[1320px] items-center gap-5 px-5 lg:h-16">
        <Link href="/inicio" aria-label="ManosCerca" className="min-w-0"><BrandLogo className="h-8 w-auto max-w-full object-contain" /></Link>
        <nav aria-label="Principal" className="hidden items-center gap-6 text-sm lg:flex">
          {links.filter(({ href }) => ["/inicio", "/solicitudes", "/historial"].includes(href)).map(({ href, label }) =>
            <Link key={href} href={href} aria-current={href === active ? "page" : undefined} className="aria-[current=page]:font-bold aria-[current=page]:text-brand-electric">{label}</Link>)}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <NotificationBell unread={unread} />
          <div className="hidden lg:block"><Link href="/perfil" aria-label="Mi perfil"><UserAvatar name={name} url={avatar} /></Link></div>
          <SignOutButton />
        </div>
      </div>
    </header>
    <main className="w-full min-w-0 max-w-full overflow-x-hidden lg:overflow-visible">
      <div className={`mx-auto flex w-full min-w-0 flex-col gap-5 px-5 pt-5 pb-[calc(7rem+env(safe-area-inset-bottom))] lg:py-8 ${wide ? "max-w-[680px] lg:max-w-[1320px]" : "max-w-2xl"}`}>{children}</div>
    </main>
    <nav aria-label="Principal" className="fixed bottom-0 left-0 right-0 z-50 border-t border-brand-border bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="mx-auto grid h-[76px] max-w-lg grid-cols-5 items-center px-2">
        {links.map(({ href, label, icon: Icon }) => href === "/solicitudes/nueva" ?
          <Link key={href} href={href} aria-label={label} className="mx-auto grid size-[52px] -translate-y-6 place-items-center rounded-full bg-brand-electric text-white ring-4 ring-white"><Icon /></Link> :
          <Link key={href} href={href} aria-current={href === active ? "page" : undefined} className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[11px] text-brand-slate aria-[current=page]:bg-brand-ice aria-[current=page]:text-brand-electric"><Icon size={20} />{label}</Link>)}
      </div>
    </nav>
  </>;
}
