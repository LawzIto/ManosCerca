/** Comprime y redimensiona imágenes en el navegador antes de subirlas al Storage. */
export async function compressRequestImage(
  file: File,
  options?: { maxDimension?: number; quality?: number },
): Promise<File> {
  if (typeof window === "undefined" || file.type === "image/gif") {
    return file;
  }

  const maxDimension = options?.maxDimension ?? 1600;
  const quality = options?.quality ?? 0.82;

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file);
    const largestSide = Math.max(bitmap.width, bitmap.height);
    const scale = largestSide > 0 ? Math.min(1, maxDimension / largestSide) : 1;

    if (scale === 1 && file.size <= 250 * 1024) {
      return file;
    }

    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);

    const toBlob = (type: string) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

    const blob = (await toBlob("image/webp")) ?? (await toBlob("image/jpeg"));
    if (!blob) return file;

    if (scale === 1 && blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "imagen";
    const ext = blob.type === "image/jpeg" ? "jpg" : "webp";
    return new File([blob], `${baseName}.${ext}`, { type: blob.type });
  } catch {
    return file;
  } finally {
    bitmap?.close();
  }
}
