import { Wallet } from "lucide-react";
import Link from "next/link";
import { requireRole } from "@/lib/auth/session";
import { formatCurrency, formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

// TODO: conectar Supabase cuando exista un registro de saldos y retiros.
const walletPreview: { available: number; destination: string } = {
  available: 485000,
  destination: "Nequi o Daviplata",
};

export const metadata = { title: "Billetera y ganancias" };
export default async function WalletPage() {
  const profile = await requireRole("professional");
  const db = await createClient();
  const [stats, jobs] = await Promise.all([
    db.rpc("get_my_stats"),
    db.from("service_requests").select("id,title,completed_at,accepted:proposals!service_requests_accepted_proposal_fk(price)")
      .eq("professional_id", profile.id).eq("status", "completado").order("completed_at", { ascending: false }).limit(20),
  ]);
  if (stats.error) throw stats.error;
  if (jobs.error) throw jobs.error;
  const totals = stats.data[0];
  return <>
    <h1 className="text-2xl font-bold">Billetera y ganancias</h1>
    <section className="grid gap-2 rounded-2xl bg-brand-navy p-6 text-white">
      <Wallet aria-hidden /><p>Valor acumulado de servicios</p><strong className="text-3xl">{formatCurrency(totals?.total_amount ?? 0)}</strong>
    </section>
    <section className="rounded-2xl border border-brand-border bg-white p-5"><h2 className="font-semibold">Rendimiento del mes</h2>
      <p className="mt-2 text-xl font-bold text-brand-green">{formatCurrency(totals?.month_amount ?? 0)}</p></section>
    <details className="rounded-2xl border border-brand-border bg-white p-5">
      <summary className="cursor-pointer font-semibold">Vista de ejemplo de retiros</summary>
      <p className="mt-3 text-sm text-brand-slate">Saldo de ejemplo disponible para retirar</p>
      <strong className="text-2xl">{formatCurrency(walletPreview.available)}</strong>
      <p className="text-sm">Destino de ejemplo · {walletPreview.destination}</p>
    </details>
    <section className="grid gap-3"><h2 className="font-semibold">Historial de servicios</h2>
      {jobs.data.map(job => <Link key={job.id} href={`/trabajos/${job.id}`} className="flex items-center justify-between gap-3 rounded-2xl border bg-white p-4">
        <span className="min-w-0"><strong className="block truncate">{job.title}</strong><small>{job.completed_at && formatDate(job.completed_at)}</small></span>
        <strong className="text-brand-green">{job.accepted && formatCurrency(job.accepted.price)}</strong></Link>)}
      {!jobs.data.length && <p className="rounded-2xl border bg-white p-5">Tus servicios completados aparecerán aquí.</p>}
      <Link className="font-semibold text-brand-electric" href="/historial">Ver historial completo ›</Link>
    </section></>;
}
