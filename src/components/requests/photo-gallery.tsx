"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

export function PhotoGallery({ images }: { images: string[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const close = useCallback(() => setActiveIndex(null), []);
  const prev = useCallback(() => {
    setActiveIndex((current) =>
      current === null ? null : (current - 1 + images.length) % images.length,
    );
  }, [images.length]);
  const next = useCallback(() => {
    setActiveIndex((current) => (current === null ? null : (current + 1) % images.length));
  }, [images.length]);

  useEffect(() => {
    if (activeIndex === null) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      else if (event.key === "ArrowLeft" && images.length > 1) prev();
      else if (event.key === "ArrowRight" && images.length > 1) next();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeIndex, close, images.length, next, prev]);

  if (images.length === 0) return null;

  return (
    <div>
      <p className="mb-2 text-xs font-medium text-[#5B6B7F]">Fotos del problema</p>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Fotos del problema">
        {images.map((url, i) => (
          <li
            key={url}
            className="relative aspect-square overflow-hidden rounded-xl border border-[#EAF2FF] bg-[#F3F6FA]"
          >
            <button
              type="button"
              onClick={() => setActiveIndex(i)}
              aria-label={`Ver foto ${i + 1}`}
              className="relative block h-full w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0866FF]"
            >
              <Image
                src={url}
                alt={`Foto del problema ${i + 1}`}
                fill
                className="object-cover transition-opacity hover:opacity-90"
                sizes="(max-width: 640px) 50vw, 25vw"
              />
            </button>
          </li>
        ))}
      </ul>

      {activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Foto ${activeIndex + 1} de ${images.length}`}
          onClick={close}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
        >
          <span className="absolute left-4 top-4 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">
            {activeIndex + 1} / {images.length}
          </span>

          <button
            type="button"
            onClick={close}
            aria-label="Cerrar visor"
            className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
          >
            <X className="size-5" aria-hidden />
          </button>

          {images.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                prev();
              }}
              aria-label="Foto anterior"
              className="absolute left-3 top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80 sm:left-5"
            >
              <ChevronLeft className="size-6" aria-hidden />
            </button>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative h-[80vh] w-full max-w-4xl"
          >
            <Image
              src={images[activeIndex]}
              alt={`Foto del problema ${activeIndex + 1}`}
              fill
              className="object-contain"
              sizes="100vw"
              priority
            />
          </div>

          {images.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                next();
              }}
              aria-label="Siguiente foto"
              className="absolute right-3 top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80 sm:right-5"
            >
              <ChevronRight className="size-6" aria-hidden />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
