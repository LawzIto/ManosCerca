import { describe, expect, it } from "vitest";

import { passwordSchema } from "@/lib/auth/schemas";

describe("passwordSchema", () => {
  it("acepta contraseñas válidas de al menos 8 caracteres con letras y números", () => {
    expect(passwordSchema.safeParse("Manos123").success).toBe(true);
    expect(passwordSchema.safeParse("claveSegura99!").success).toBe(true);
  });

  it("rechaza contraseñas débiles o demasiado largas", () => {
    expect(passwordSchema.safeParse("Abc123").success).toBe(false);
    expect(passwordSchema.safeParse("sololetras").success).toBe(false);
    expect(passwordSchema.safeParse("12345678").success).toBe(false);
    expect(passwordSchema.safeParse(`${"a1".repeat(40)}`).success).toBe(false);
  });
});
