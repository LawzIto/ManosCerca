"use client";

import Link from "next/link";
import { useActionState } from "react";
import { KeyRound } from "lucide-react";
import { FormAlert } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { changePassword, requestRecovery } from "@/lib/auth/actions";

export function RecoveryForm({ reset = false }: { reset?: boolean }) {
  const [state, action, pending] = useActionState(reset ? changePassword : requestRecovery, {});
  return <section className="grid gap-5 rounded-3xl border border-brand-border bg-white p-6">
    <KeyRound className="size-12 rounded-2xl bg-brand-ice p-3 text-brand-electric" />
    <h1 className="text-2xl font-bold">Restablece tu contraseña</h1>
    {state.success ? <FormAlert variant="success">{state.success}</FormAlert> : <form action={action} className="grid gap-4">
      {state.error && <FormAlert variant="error">{state.error}</FormAlert>}
      <Label htmlFor="credential">{reset ? "Nueva contraseña" : "Correo registrado"}</Label>
      <Input id="credential" required type={reset ? "password" : "email"} name={reset ? "password" : "email"} minLength={reset ? 8 : undefined} autoComplete={reset ? "new-password" : "email"} />
      {reset && (
        <p className="text-xs text-[#5B6B7F]">
          Mínimo 8 caracteres, con al menos una letra y un número.
        </p>
      )}
      <Button type="submit" disabled={pending}>{pending ? "Enviando…" : reset ? "Guardar contraseña" : "Enviar enlace de recuperación"}</Button>
    </form>}
    <Link href="/login" className="text-center text-sm font-semibold text-brand-electric">Volver a iniciar sesión</Link>
  </section>;
}
