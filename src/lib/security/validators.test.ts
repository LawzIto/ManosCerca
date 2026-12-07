import { describe, expect, it } from "vitest";

import {
  hasValidImageMagicBytes,
  isValidUuid,
  sanitizeRequestImageUrls,
} from "@/lib/security/validators";

const OWNER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_ID = "22222222-2222-4222-8222-222222222222";

describe("isValidUuid", () => {
  it("acepta UUIDs válidos y rechaza valores inválidos", () => {
    expect(isValidUuid(OWNER_ID)).toBe(true);
    expect(isValidUuid("no-es-uuid")).toBe(false);
    expect(isValidUuid(null)).toBe(false);
    expect(isValidUuid(123)).toBe(false);
  });
});

describe("sanitizeRequestImageUrls", () => {
  it("acepta rutas del dueño, quita prefijos del bucket, deduplica y limita a 4", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    const urls = sanitizeRequestImageUrls(
      [
        `${OWNER_ID}/a1b2c3d4-0001.webp`,
        `https://example.supabase.co/storage/v1/object/public/request-images/${OWNER_ID}/a1b2c3d4-0001.webp`,
        `https://example.supabase.co/storage/v1/object/authenticated/request-images/${OWNER_ID}/a1b2c3d4-0002.jpg`,
        `${OWNER_ID}/a1b2c3d4-0003.png`,
        `${OWNER_ID}/a1b2c3d4-0004.gif`,
        `${OWNER_ID}/a1b2c3d4-0005.webp`,
      ],
      OWNER_ID,
    );

    expect(urls).toEqual([
      `${OWNER_ID}/a1b2c3d4-0001.webp`,
      `${OWNER_ID}/a1b2c3d4-0002.jpg`,
      `${OWNER_ID}/a1b2c3d4-0003.png`,
      `${OWNER_ID}/a1b2c3d4-0004.gif`,
    ]);
  });

  it("rechaza rutas de otros usuarios, traversal y extensiones no permitidas", () => {
    expect(
      sanitizeRequestImageUrls(
        [
          `${OTHER_ID}/a1b2c3d4-0001.jpg`,
          `${OWNER_ID}/../${OTHER_ID}/a1b2c3d4-0002.jpg`,
          `${OWNER_ID}\\a1b2c3d4-0003.jpg`,
          `${OWNER_ID}/a1b2c3d4-0004.svg`,
          "https://evil.example/payload.png",
        ],
        OWNER_ID,
      ),
    ).toEqual([]);
    expect(sanitizeRequestImageUrls([`${OWNER_ID}/a1b2c3d4-0001.jpg`], "invalid-owner")).toEqual([]);
  });
});

describe("hasValidImageMagicBytes", () => {
  function makeFile(bytes: number[], name = "test.bin", type = "image/jpeg"): File {
    return new File([new Uint8Array(bytes)], name, { type });
  }

  it("acepta JPEG, PNG, GIF y WEBP válidos", async () => {
    const jpeg = makeFile([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = makeFile([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const gif = makeFile([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0, 0, 0, 0, 0]);
    const webp = makeFile([
      0x52, 0x49, 0x46, 0x46, 0x24, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
    ]);

    expect(await hasValidImageMagicBytes(jpeg)).toBe(true);
    expect(await hasValidImageMagicBytes(png)).toBe(true);
    expect(await hasValidImageMagicBytes(gif)).toBe(true);
    expect(await hasValidImageMagicBytes(webp)).toBe(true);
  });

  it("rechaza archivos pequeños o SVG/HTML disfrazados", async () => {
    const html = new File(["<svg onload=alert(1)>"], "fake.jpg", { type: "image/jpeg" });
    const tiny = makeFile([0xff, 0xd8, 0xff]);

    expect(await hasValidImageMagicBytes(html)).toBe(false);
    expect(await hasValidImageMagicBytes(tiny)).toBe(false);
  });
});
