import { z } from "zod";

const uuidSchema = z.uuid();

/**
 * [ALTA-4] Verifica que un string sea un UUID v4/v7 válido antes de consultarlo en BD.
 */
export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && uuidSchema.safeParse(value).success;
}

/**
 * [MEDIA-2] Filtra y sanitiza las URLs o paths de imágenes de solicitudes para
 * asegurar que pertenezcan exclusivamente al bucket `request-images` y al dueño.
 */
export function sanitizeRequestImageUrls(
  rawUrls: FormDataEntryValue[],
  ownerId: string,
): string[] {
  if (!isValidUuid(ownerId)) return [];

  const baseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
  const publicPrefix = `${baseUrl}/storage/v1/object/public/request-images/`;
  const authPrefix = `${baseUrl}/storage/v1/object/authenticated/request-images/`;

  const sanitized = rawUrls
    .map(String)
    .map((u) => u.trim())
    .map((url) => {
      if (baseUrl && url.startsWith(publicPrefix)) return url.slice(publicPrefix.length);
      if (baseUrl && url.startsWith(authPrefix)) return url.slice(authPrefix.length);
      return url;
    })
    .filter((path) => {
      if (!path || path.includes("..") || path.includes("\\")) return false;
      if (!path.startsWith(`${ownerId}/`)) return false;
      return /^[0-9a-f-]{36}\/[0-9a-f0-9_-]+\.(jpg|jpeg|png|webp|gif)$/i.test(path);
    });

  return Array.from(new Set(sanitized)).slice(0, 4);
}

/**
 * [MEDIA-3] Inspecciona los primeros 12 bytes reales del archivo (Magic Bytes)
 * para impedir que se suban archivos HTML/SVG/scripts disfrazados de imágenes.
 */
export async function hasValidImageMagicBytes(file: File): Promise<boolean> {
  if (file.size < 12) return false;
  const buffer = await file.slice(0, 12).arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return true;
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return true;
  }
  // GIF: "GIF8" (47 49 46 38)
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return true;
  }
  // WEBP: "RIFF" en 0..3 y "WEBP" en 8..11
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return true;
  }

  return false;
}

