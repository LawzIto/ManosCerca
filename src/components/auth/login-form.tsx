"use client";

import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useActionState, useState, useSyncExternalStore } from "react";

import { FieldError, FormAlert } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn } from "@/lib/auth/actions";
import type { AuthActionState } from "@/lib/auth/schemas";

const REMEMBERED_EMAIL_KEY = "manoscerca:remembered-email";
const REMEMBERED_EMAIL_EVENT = "manoscerca:remembered-email-change";

function subscribeRememberedEmail(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(REMEMBERED_EMAIL_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(REMEMBERED_EMAIL_EVENT, callback);
  };
}

function getRememberedEmail(): string | null {
  try {
    return window.localStorage.getItem(REMEMBERED_EMAIL_KEY);
  } catch {
    return null;
  }
}

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, formAction, pending] = useActionState<AuthActionState, FormData>(signIn, {});
  const rememberedEmail = useSyncExternalStore(
    subscribeRememberedEmail,
    getRememberedEmail,
    () => null,
  );
  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  const [rememberDraft, setRememberDraft] = useState<boolean | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const email = emailDraft ?? state.values?.email ?? rememberedEmail ?? "";
  const rememberEmail = rememberDraft ?? Boolean(rememberedEmail);

  const errors = state.fieldErrors;
  const alert = state.error ?? notice;

  const handleSubmit = () => {
    try {
      if (rememberEmail && email.trim()) {
        window.localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim());
      } else {
        window.localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }
      window.dispatchEvent(new Event(REMEMBERED_EMAIL_EVENT));
    } catch {
      // Ignorar si localStorage no está disponible
    }
  };

  return (
    <form action={formAction} onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      {alert && <FormAlert variant="error">{alert}</FormAlert>}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email" className="sr-only">
          Correo electrónico
        </Label>
        <div className="relative">
          <Mail
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#5B6B82]"
            aria-hidden
          />
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="Correo electrónico"
            required
            value={email}
            onChange={(event) => setEmailDraft(event.target.value)}
            aria-invalid={Boolean(errors?.email)}
            aria-describedby="email-error"
            className="h-11 rounded-xl border-[#DCE5F2] bg-white pl-10 text-sm text-[#0B1F3A] placeholder:text-[#7A8AA0]"
          />
        </div>
        <FieldError id="email-error" messages={errors?.email} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password" className="sr-only">
          Contraseña
        </Label>
        <div className="relative">
          <Lock
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#5B6B82]"
            aria-hidden
          />
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Contraseña"
            required
            aria-invalid={Boolean(errors?.password)}
            aria-describedby="password-error"
            className="h-11 rounded-xl border-[#DCE5F2] bg-white pl-10 pr-10 text-sm text-[#0B1F3A] placeholder:text-[#7A8AA0]"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            className="absolute right-2.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-[#5B6B82] transition-colors hover:bg-[#EEF3FC] hover:text-[#0B1F3A]"
          >
            {showPassword ? (
              <EyeOff className="size-4" aria-hidden />
            ) : (
              <Eye className="size-4" aria-hidden />
            )}
          </button>
        </div>
        <FieldError id="password-error" messages={errors?.password} />
      </div>

      <div className="flex items-center justify-between gap-2 text-xs">
        <label className="flex cursor-pointer items-center gap-2 text-[#5B6B82] select-none">
          <input
            type="checkbox"
            checked={rememberEmail}
            onChange={(event) => {
              const checked = event.target.checked;
              setRememberDraft(checked);
              if (!checked) {
                try {
                  window.localStorage.removeItem(REMEMBERED_EMAIL_KEY);
                  window.dispatchEvent(new Event(REMEMBERED_EMAIL_EVENT));
                } catch {
                  // Ignorar
                }
              }
            }}
            className="size-3.5 rounded border-[#C7D3E3] accent-[#0866FF]"
          />
          Recordar correo
        </label>

        <Link
          href="/recuperar"
          className="font-semibold text-[#0866FF] hover:underline"
        >
          ¿Olvidaste tu contraseña?
        </Link>
      </div>

      <Button
        type="submit"
        size="default"
        className="mt-0.5 h-11 w-full rounded-full bg-[#0866FF] text-sm font-semibold text-white shadow-sm hover:bg-[#0A4FCC]"
        disabled={pending}
      >
        {pending ? "Iniciando sesión…" : "Iniciar sesión"}
      </Button>

      <div className="relative my-0.5 flex items-center">
        <div className="h-px flex-1 bg-[#E3E9F3]" />
        <span className="px-3 text-xs font-medium text-[#5B6B82]">o</span>
        <div className="h-px flex-1 bg-[#E3E9F3]" />
      </div>

      <Link
        href="/registro"
        className="flex h-11 w-full items-center justify-center rounded-full border border-[#0866FF] bg-white text-sm font-semibold text-[#0B1F3A] transition-colors hover:bg-[#EEF3FC]"
      >
        Crear cuenta
      </Link>
    </form>
  );
}
