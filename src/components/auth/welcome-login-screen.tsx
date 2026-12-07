import { MapPin, ShieldCheck, Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { LoginForm } from "@/components/auth/login-form";
import { ServicesExplorer } from "@/components/auth/services-explorer";
import { BrandIcon, BrandLogo } from "@/components/brand";
import { createClient } from "@/lib/supabase/server";

const TRUST_PILLARS = [
  {
    Icon: ShieldCheck,
    title: "Técnicos verificados",
    description: "Validamos documentos y antecedentes.",
  },
  {
    Icon: Zap,
    title: "Rápido y seguro",
    description: "Accede en minutos y con total confianza.",
  },
  {
    Icon: MapPin,
    title: "En tu ciudad",
    description: "Encuentra técnicos cerca de ti.",
  },
] as const;

export async function WelcomeLoginScreen({
  next,
  notice,
}: {
  next?: string;
  notice?: string;
}) {
  const supabase = await createClient();
  const { data: categories } = await supabase
    .from("categories")
    .select("id, slug, name")
    .order("sort_order");

  const categoryList = categories ?? [];

  const loginCard = (
    <div className="rounded-3xl border border-white/90 bg-white p-6 shadow-[0_18px_45px_rgba(6,34,68,0.12)] sm:p-7">
      <div className="mb-5 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#EEF3FC]">
          <BrandIcon color="color" className="size-9 object-contain" priority />
        </span>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#062244]">
          Iniciar sesión
        </h2>
        <p className="mt-1 text-xs text-[#5B6B82]">
          Accede a tu cuenta de ManosCerca
        </p>
      </div>

      <LoginForm next={next} notice={notice} />
    </div>
  );

  const blueUnderline = (
    <svg
      viewBox="0 0 210 14"
      fill="none"
      aria-hidden
      className="mt-1.5 h-3 w-44 text-[#0866FF] lg:w-52"
    >
      <path
        d="M3 10.5C58 2.5 142 1.5 207 7.5"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );

  return (
    <>
      {/* ESCRITORIO: Bienvenida inmersiva + tarjeta elevada + banda inferior de servicios */}
      <div className="hidden lg:flex lg:min-h-screen lg:flex-col">
        <div className="relative flex flex-1 flex-col overflow-hidden bg-gradient-to-br from-[#DCEBFF] via-[#EAF3FF] to-[#B7D8FF]">
          <Image
            src="/images/hero-technician.jpg"
            alt="Técnico confiable de ManosCerca"
            fill
            priority
            sizes="100vw"
            className="select-none object-cover object-[18%_center]"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/60 to-[#9CC9FF]/35"
          />

          <header className="relative z-10 mx-auto flex w-full max-w-6xl justify-center px-6 pt-6">
            <Link href="/" className="inline-flex items-center" aria-label="ManosCerca">
              <BrandLogo variant="horizontal" color="color" className="h-10 w-auto" priority />
            </Link>
          </header>

          <main className="relative z-10 mx-auto my-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)_400px] items-center gap-10 px-6 py-8">
            <div className="pl-[36%] xl:pl-[38%]">
              <p className="text-[11px] font-bold tracking-[0.14em] text-[#0866FF] uppercase">
                BIENVENIDO A MANOSCERCA
              </p>
              <h1 className="mt-2 text-4xl leading-[1.12] font-bold tracking-tight text-[#062244] xl:text-[42px]">
                Servicios confiables, cerca de ti
              </h1>
              {blueUnderline}

              <ul className="mt-7 space-y-4">
                {TRUST_PILLARS.map(({ Icon, title, description }) => (
                  <li key={title} className="flex items-start gap-3.5">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/90 text-[#0866FF] shadow-xs backdrop-blur-xs">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#062244]">{title}</p>
                      <p className="text-xs text-[#42546B]">{description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="w-full">{loginCard}</div>
          </main>
        </div>

        <ServicesExplorer categories={categoryList} />
      </div>

      {/* MÓVIL / TABLET: Hero compacto + 3 pilares + tarjeta de login + acordeón de servicios */}
      <div className="flex min-h-screen flex-col bg-[#F4F7FC] lg:hidden">
        <div className="relative overflow-hidden bg-gradient-to-b from-[#DCEBFF] to-[#F4F7FC] pb-12">
          <Image
            src="/images/hero-technician.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="select-none object-cover object-[14%_top] opacity-95"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-l from-white/85 via-white/55 to-transparent"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-t from-[#F4F7FC] via-[#F4F7FC]/20 to-transparent"
          />

          <header className="relative z-10 flex justify-center pl-14 pr-4 pt-4">
            <Link href="/" className="inline-flex items-center" aria-label="ManosCerca">
              <BrandLogo variant="horizontal" color="color" className="h-8 w-auto" priority />
            </Link>
          </header>

          <div className="relative z-10 ml-auto w-[60%] max-w-[260px] pr-4 pt-5 pb-3">
            <p className="text-[10px] font-bold tracking-[0.12em] text-[#0866FF] uppercase">
              BIENVENIDO A MANOSCERCA
            </p>
            <h1 className="mt-1 text-xl leading-tight font-bold tracking-tight text-[#062244] sm:text-2xl">
              Servicios confiables, cerca de ti
            </h1>
            {blueUnderline}
          </div>
        </div>

        <main className="relative z-10 mx-auto -mt-8 flex w-full max-w-md flex-1 flex-col gap-4 px-4 pb-8">
          <ul className="grid grid-cols-3 gap-2">
            {TRUST_PILLARS.map(({ Icon, title }) => (
              <li
                key={title}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-white bg-white/95 p-2.5 text-center shadow-xs backdrop-blur-xs"
              >
                <span className="flex size-8 items-center justify-center rounded-xl bg-[#EEF3FC] text-[#0866FF]">
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="text-[11px] leading-tight font-semibold text-[#062244]">
                  {title}
                </span>
              </li>
            ))}
          </ul>

          {loginCard}

          <ServicesExplorer categories={categoryList} />
        </main>
      </div>
    </>
  );
}
