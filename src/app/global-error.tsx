"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("GlobalError", error);
  }, [error]);

  return (
    <html lang="es">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F4F7FC",
          color: "#0B1F3A",
          fontFamily: "system-ui, -apple-system, sans-serif",
          padding: "1.5rem",
        }}
      >
        <section
          style={{
            width: "100%",
            maxWidth: "26rem",
            borderRadius: "1.5rem",
            border: "1px solid #E3E9F3",
            backgroundColor: "#FFFFFF",
            padding: "2rem",
            textAlign: "center",
          }}
        >
          <h1 style={{ margin: "0 0 0.5rem", fontSize: "1.25rem", fontWeight: 700 }}>
            Algo salió mal
          </h1>
          <p style={{ margin: "0 0 1.5rem", fontSize: "0.875rem", color: "#5B6B82" }}>
            Ocurrió un error inesperado en ManosCerca. Intenta recargar esta pantalla.
          </p>
          <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center" }}>
            <button
              type="button"
              onClick={reset}
              style={{
                border: "none",
                borderRadius: "9999px",
                backgroundColor: "#0866FF",
                color: "#FFFFFF",
                padding: "0.625rem 1.25rem",
                fontSize: "0.875rem",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Reintentar
            </button>
            <Link
              href="/inicio"
              style={{
                border: "1px solid #E3E9F3",
                borderRadius: "9999px",
                backgroundColor: "#FFFFFF",
                color: "#0B1F3A",
                padding: "0.625rem 1.25rem",
                fontSize: "0.875rem",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Volver al inicio
            </Link>
          </div>
        </section>
      </body>
    </html>
  );
}
