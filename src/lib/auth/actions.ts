"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { authErrorMessage } from "@/lib/auth/errors";
import { HOME_PATH, safeNextPath } from "@/lib/auth/redirect";
import { loginSchema, passwordSchema, signUpSchema, type AuthActionState } from "@/lib/auth/schemas";
import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

function formValues(formData: FormData, keys: string[]) {
  return Object.fromEntries(keys.map((key) => [key, String(formData.get(key) ?? "")]));
}

async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  }

  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "";
  if (/^[a-z0-9.-]+(:\d+)?$/i.test(host)) {
    const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
    return `${isLocal ? "http" : "https"}://${host}`;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("Falta NEXT_PUBLIC_SITE_URL en producción");
  }
  return "http://localhost:3000";
}

export async function signIn(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const values = formValues(formData, ["email"]);
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) return { error: authErrorMessage(error), values };

  redirect(safeNextPath(parsed.data.next));
}

export async function signUp(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const values = formValues(formData, ["role", "fullName", "phone", "email"]);
  const parsed = signUpSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const { role, fullName, phone, email, password } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Lo lee el trigger handle_new_user para crear el perfil.
      data: { role, full_name: fullName, phone },
      emailRedirectTo: `${await siteOrigin()}/auth/confirm?next=${HOME_PATH}`,
    },
  });
  if (error) return { error: authErrorMessage(error), values };

  // Con confirmación de correo desactivada, Supabase devuelve la sesión directamente.
  if (data.session) redirect(HOME_PATH);

  return {
    success: `Te enviamos un enlace a ${email}. Ábrelo para activar tu cuenta.`,
  };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function requestRecovery(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const email = z.email().safeParse(formData.get("email"));
  if (!email.success) return { error: "Ingresa un correo válido." };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: `${await siteOrigin()}/auth/confirm?next=/restablecer`,
  });
  if (error) return { error: authErrorMessage(error) };
  return { success: "Si el correo está registrado, recibirás un enlace para restablecer tu contraseña." };
}

export async function changePassword(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  await requireProfile();
  const password = passwordSchema.safeParse(formData.get("password"));
  if (!password.success) {
    return {
      error:
        password.error.issues[0]?.message ??
        "Usa una contraseña de al menos 8 caracteres con letras y números.",
    };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: password.data });
  if (error) return { error: authErrorMessage(error) };
  redirect(HOME_PATH);
}
