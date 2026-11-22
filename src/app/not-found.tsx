import Link from "next/link";
import { SearchX } from "lucide-react";
export default function NotFound() {
  return <section className="m-auto grid w-full max-w-md justify-items-center gap-4 p-6 text-center">
    <SearchX className="size-16 rounded-2xl bg-brand-ice p-3 text-brand-electric" />
    <p className="text-sm text-brand-slate">Error 404</p><h1 className="text-2xl font-bold">Página no encontrada</h1>
    <p>El enlace ya no está disponible o tu cuenta no tiene acceso.</p>
    <Link href="/inicio" className="rounded-full bg-brand-electric px-6 py-3 font-semibold text-white">Volver al inicio</Link>
  </section>;
}
