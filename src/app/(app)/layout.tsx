import { ClientHomeLayout } from "@/components/client-home-layout";
import Link from "next/link";

import { AppNav } from "@/components/app-nav";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { BrandLogo } from "@/components/brand";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { NotificationListener } from "@/components/notifications/notification-listener";
import { UserAvatar } from "@/components/profile/user-avatar";
import { WorkerAvatar } from "@/components/profile/worker-avatar";
import { WorkerBottomNav } from "@/components/worker-bottom-nav";
import { HOME_PATH } from "@/lib/auth/redirect";
import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();
  const supabase = await createClient();

  const isWorker = profile.role === "professional";

  const [{ count: unread }, activeJobsResult] = await Promise.all([
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", profile.id)
      .is("read_at", null),
    isWorker
      ? supabase
          .from("service_requests")
          .select("id", { count: "exact", head: true })
          .eq("professional_id", profile.id)
          .in("status", ["aceptado", "en_progreso"])
      : Promise.resolve({ count: 0 }),
  ]);

  const activeJobsCount = activeJobsResult?.count ?? 0;

  const standard = (
    <>

      <header className="sticky top-0 z-30 border-b border-[#E3E9F3] bg-white/95 backdrop-blur shadow-[0_2px_12px_rgba(11,31,58,0.03)]">
        <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between px-4">
          <Link href={HOME_PATH} className="flex items-center" aria-label="ManosCerca">
            <BrandLogo variant="horizontal" color="color" className="h-8 w-auto min-w-[120px]" priority />
          </Link>
          <div className="flex items-center gap-1.5">
            <NotificationBell unread={unread ?? 0} />
            <SignOutButton />
            <Link
              href="/perfil"
              aria-label="Mi perfil"
              className="rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {isWorker ? (
                <WorkerAvatar
                  name={profile.full_name}
                  url={profile.avatar_url}
                  initialAvailable={profile.is_available}
                />
              ) : (
                <UserAvatar name={profile.full_name} url={profile.avatar_url} />
              )}
            </Link>
          </div>
        </div>
        <div className={isWorker ? "hidden md:block" : "block"}>
          <AppNav role={profile.role} />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-5 pb-24 md:pb-8">
        {children}
      </main>
      {isWorker && <WorkerBottomNav activeJobsCount={activeJobsCount} />}
    </>
  );

  return <>
    <NotificationListener userId={profile.id} />
    {profile.role === "client" ? (
      <ClientHomeLayout name={profile.full_name} avatar={profile.avatar_url} unread={unread ?? 0}>
        {children}
      </ClientHomeLayout>
    ) : standard}
  </>;
}
