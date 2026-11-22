import { FileQuestion } from "lucide-react";
import Link from "next/link";

export default function MissingRequest() {
  return <section className="mx-auto grid max-w-md justify-items-center gap-4 rounded-3xl border border-brand-border bg-white p-6 text-center">
    <FileQuestion className="size-14 rounded-2xl bg-brand-ice p-3 text-brand-electric" />
    <h1 className="text-xl font-bold">Solicitud no encontrada</h1>
    <p className="text-sm text-brand-slate">El enlace ya no está disponible o la solicitud pertenece a otra cuenta.</p>
    <Link className="rounded-full bg-brand-electric px-6 py-3 font-semibold text-white" href="/solicitudes">Volver a mis solicitudes</Link>
    <Link className="text-sm text-brand-electric" href="/inicio">Ir al inicio</Link>
  </section>;
}
