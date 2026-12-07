"use client";

import { ImagePlus, Loader2, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { compressRequestImage } from "@/lib/image-compress";
import { hasValidImageMagicBytes } from "@/lib/security/validators";
import { createClient } from "@/lib/supabase/client";

const MAX_FILES = 4;
const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

interface UploadedImage {
  path: string;
  previewUrl: string;
}

interface Props {
  /** Nombre del campo hidden que se enviará con el form (puede repetirse). */
  fieldName?: string;
  onChange?: (paths: string[]) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

export function ImageUploader({ fieldName = "imageUrl", onChange, onUploadingChange }: Props) {
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const imagesRef = useRef<UploadedImage[]>([]);

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(() => {
    onUploadingChange?.(uploading);
  }, [onUploadingChange, uploading]);

  useEffect(() => {
    return () => {
      imagesRef.current.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    };
  }, []);

  const uploadFile = useCallback(async (file: File): Promise<string> => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("No autenticado");

    const ext = MIME_TO_EXT[file.type] ?? "jpg";
    const path = `${user.id}/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("request-images")
      .upload(path, file, { contentType: file.type, upsert: false });

    if (uploadError) throw uploadError;

    return path;
  }, []);

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;
      setError(null);

      const remaining = MAX_FILES - images.length;
      if (remaining <= 0) {
        setError(`Solo puedes subir hasta ${MAX_FILES} imágenes.`);
        return;
      }

      const toUpload = Array.from(files).slice(0, remaining);
      const oversized = toUpload.filter((f) => f.size > MAX_SIZE_BYTES);
      if (oversized.length > 0) {
        setError("Cada imagen debe pesar menos de 10 MB.");
        return;
      }
      const wrongType = toUpload.filter((f) => !ACCEPTED.includes(f.type));
      if (wrongType.length > 0) {
        setError("Solo se admiten imágenes JPG, PNG, WebP o GIF.");
        return;
      }

      for (const file of toUpload) {
        const isValid = await hasValidImageMagicBytes(file);
        if (!isValid) {
          setError("El archivo seleccionado no es una imagen válida (JPEG, PNG, WEBP o GIF).");
          return;
        }
      }

      setUploading(true);
      const tempPreviewUrls: string[] = [];
      try {
        const uploaded = await Promise.all(
          toUpload.map(async (file) => {
            const compressed = await compressRequestImage(file);
            const previewUrl = URL.createObjectURL(compressed);
            tempPreviewUrls.push(previewUrl);
            const path = await uploadFile(compressed);
            return { path, previewUrl };
          }),
        );
        const next = [...images, ...uploaded];
        setImages(next);
        onChange?.(next.map((img) => img.path));
      } catch (err) {
        tempPreviewUrls.forEach((url) => URL.revokeObjectURL(url));
        console.error("ImageUploader upload error:", err);
        setError("No se pudo subir una o más imágenes. Intenta de nuevo.");
      } finally {
        setUploading(false);
        if (inputRef.current) inputRef.current.value = "";
      }
    },
    [images, onChange, uploadFile],
  );

  const removeImage = useCallback(
    (index: number) => {
      const removed = images[index];
      if (removed) {
        URL.revokeObjectURL(removed.previewUrl);
        void createClient()
          .storage.from("request-images")
          .remove([removed.path])
          .then(({ error: rmErr }) => {
            if (rmErr) console.error("ImageUploader remove error:", rmErr);
          });
      }

      const next = images.filter((_, i) => i !== index);
      setImages(next);
      onChange?.(next.map((img) => img.path));
    },
    [images, onChange],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      void handleFiles(e.dataTransfer.files);
    },
    [handleFiles],
  );

  const canAdd = images.length < MAX_FILES && !uploading;

  return (
    <div className="flex flex-col gap-3">
      {/* Hidden inputs para el FormData */}
      {images.map((img) => (
        <input key={img.path} type="hidden" name={fieldName} value={img.path} />
      ))}

      {/* Zona de drop / botón */}
      {canAdd && (
        <div
          role="button"
          tabIndex={0}
          aria-label="Subir imágenes del problema"
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-muted-foreground/25 bg-muted/30 p-6 text-center text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {uploading ? (
            <Loader2 className="size-6 animate-spin text-primary" aria-hidden />
          ) : (
            <ImagePlus className="size-6 text-muted-foreground" aria-hidden />
          )}
          <span>
            {uploading ? "Optimizando y subiendo…" : "Haz clic o arrastra imágenes aquí"}
          </span>
          <span className="text-xs">JPG, PNG, WebP o GIF · máx. 10 MB · hasta {MAX_FILES} fotos</span>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED.join(",")}
            multiple
            className="sr-only"
            aria-hidden
            onChange={(e) => void handleFiles(e.target.files)}
          />
        </div>
      )}

      {/* Previews */}
      {images.length > 0 && (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Imágenes seleccionadas">
          {images.map((img, i) => (
            <li key={img.path} className="relative aspect-square overflow-hidden rounded-lg border bg-muted">
              <Image
                src={img.previewUrl}
                alt={`Imagen ${i + 1}`}
                fill
                className="object-cover"
                sizes="(max-width: 640px) 50vw, 25vw"
              />
              <Button
                type="button"
                size="icon"
                variant="destructive"
                className="absolute right-1 top-1 size-6 rounded-full p-0"
                onClick={() => removeImage(i)}
                aria-label={`Eliminar imagen ${i + 1}`}
              >
                <X className="size-3.5" aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
