export default function Loading() {
  return <div role="status" className="mx-auto grid w-full max-w-2xl gap-4 py-3 motion-safe:animate-pulse">
    <span className="sr-only">Cargando ManosCerca…</span>
    <div className="h-7 w-44 rounded-xl bg-brand-border" />
    {[1, 2, 3].map(row => <div key={row} className="flex gap-4 rounded-2xl border border-brand-border bg-white p-5">
      <div className="size-12 rounded-xl bg-brand-ice" /><div className="flex-1 space-y-3"><div className="h-4 w-2/3 rounded bg-brand-ice" /><div className="h-3 w-1/2 rounded bg-brand-ice" /></div>
    </div>)}
  </div>;
}
