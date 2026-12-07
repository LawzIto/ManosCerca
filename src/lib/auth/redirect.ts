/** Ruta a la que se entra tras iniciar sesión. */
export const HOME_PATH = "/inicio";

/** Acepta solo rutas internas para evitar open redirects (`//evil.com`, `https://…`). */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || /[\r\n\t\\]/.test(next)) {
    return HOME_PATH;
  }
  try {
    const parsed = new URL(next, "http://localhost");
    if (parsed.origin !== "http://localhost") return HOME_PATH;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return HOME_PATH;
  }
}
