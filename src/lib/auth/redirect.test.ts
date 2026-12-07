import { describe, expect, it } from "vitest";

import { HOME_PATH, safeNextPath } from "@/lib/auth/redirect";

describe("safeNextPath", () => {
  it("conserva rutas internas válidas con query y hash", () => {
    expect(safeNextPath("/solicitudes")).toBe("/solicitudes");
    expect(safeNextPath("/trabajos/123?tab=1#top")).toBe("/trabajos/123?tab=1#top");
  });

  it("bloquea open redirects y caracteres de control", () => {
    expect(safeNextPath("//evil.com")).toBe(HOME_PATH);
    expect(safeNextPath("https://evil.com")).toBe(HOME_PATH);
    expect(safeNextPath("/\\evil.com")).toBe(HOME_PATH);
    expect(safeNextPath("/inicio\r\nSet-Cookie:a=1")).toBe(HOME_PATH);
    expect(safeNextPath(null)).toBe(HOME_PATH);
    expect(safeNextPath("")).toBe(HOME_PATH);
  });
});
