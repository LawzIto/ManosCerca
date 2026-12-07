import type { Metadata } from "next";

import { WelcomeLoginScreen } from "@/components/auth/welcome-login-screen";

export const metadata: Metadata = { title: "Ingresar" };

const NOTICES: Record<string, string> = {
  enlace_invalido: "El enlace no es válido o expiró. Intenta ingresar o regístrate de nuevo.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams;

  return (
    <WelcomeLoginScreen
      next={typeof next === "string" ? next : undefined}
      notice={typeof error === "string" ? NOTICES[error] : undefined}
    />
  );
}
