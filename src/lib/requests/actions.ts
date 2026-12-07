"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireRole } from "@/lib/auth/session";
import { createRequestSchema, type RequestFormState } from "@/lib/requests/schemas";
import { isValidUuid, sanitizeRequestImageUrls } from "@/lib/security/validators";
import { createClient } from "@/lib/supabase/server";

const FORM_KEYS = ["categoryId", "title", "description", "address", "zone", "budgetEstimate"];

export async function createServiceRequest(
  _prev: RequestFormState,
  formData: FormData,
): Promise<RequestFormState> {
  const values = Object.fromEntries(FORM_KEYS.map((key) => [key, String(formData.get(key) ?? "")]));
  const parsed = createRequestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const profile = await requireRole("client");
  const { categoryId, title, description, address, zone, budgetEstimate, latitude, longitude } =
    parsed.data;

  // Las imágenes ya fueron subidas al storage desde el cliente; sanitizamos y guardamos las rutas.
  const imageUrls = sanitizeRequestImageUrls(formData.getAll("imageUrl"), profile.id);

  const supabase = await createClient();
  const { data: requestId, error } = await supabase.rpc("create_service_request", {
    p_category_id: categoryId,
    p_title: title,
    p_description: description,
    p_address: address,
    p_zone: zone ?? undefined,
    p_latitude: latitude ?? undefined,
    p_longitude: longitude ?? undefined,
    p_budget_estimate: budgetEstimate ?? undefined,
    p_image_urls: imageUrls,
  });

  if (error || !requestId) {
    console.error("createServiceRequest", error);
    return { error: "No pudimos publicar tu solicitud. Intenta de nuevo.", values };
  }

  revalidatePath("/solicitudes");
  revalidatePath("/inicio");
  redirect(`/solicitudes/${requestId}`);
}

export async function cancelServiceRequest(requestId: string): Promise<{ error?: string }> {
  if (!isValidUuid(requestId)) return { error: "ID de solicitud no válido." };
  await requireRole("client");
  const supabase = await createClient();
  const { error } = await supabase.rpc("update_request_status", {
    p_request_id: requestId,
    p_status: "cancelado",
  });

  if (error) {
    console.error("cancelServiceRequest", error);
    return { error: "No se pudo cancelar la solicitud." };
  }

  revalidatePath("/solicitudes");
  revalidatePath(`/solicitudes/${requestId}`);
  revalidatePath("/inicio");
  revalidatePath("/historial");
  return {};
}

export async function acceptProposal(
  proposalId: string,
  requestId: string,
): Promise<{ error?: string }> {
  if (!isValidUuid(proposalId) || !isValidUuid(requestId)) {
    return { error: "Identificador no válido." };
  }
  await requireRole("client");
  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_proposal", { p_proposal_id: proposalId });

  if (error) {
    console.error("acceptProposal", error);
    return { error: "No se pudo aceptar la cotización. Es posible que ya no esté disponible." };
  }

  revalidatePath("/solicitudes");
  revalidatePath(`/solicitudes/${requestId}`);
  revalidatePath("/inicio");
  return {};
}

/** El profesional asignado inicia o completa el trabajo. */
export async function updateJobStatus(
  requestId: string,
  status: "en_progreso" | "completado",
): Promise<{ error?: string }> {
  if (!isValidUuid(requestId)) return { error: "ID de solicitud no válido." };
  await requireRole("professional");
  const supabase = await createClient();
  const { error } = await supabase.rpc("update_request_status", {
    p_request_id: requestId,
    p_status: status,
  });

  if (error) {
    console.error("updateJobStatus", error);
    return { error: "No se pudo actualizar el estado del trabajo." };
  }

  revalidatePath("/trabajos");
  revalidatePath("/trabajos/mios");
  revalidatePath(`/trabajos/${requestId}`);
  revalidatePath("/billetera");
  revalidatePath("/historial");
  revalidatePath("/", "layout");
  return {};
}
