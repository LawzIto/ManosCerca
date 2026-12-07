import { describe, expect, it } from "vitest";

import { pushSubscriptionSchema } from "@/lib/push/schemas";

const BASE = {
  p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM",
  auth: "tBHItJI5svbpez7KI4CCXg",
};

describe("pushSubscriptionSchema", () => {
  it("acepta endpoints HTTPS de proveedores Web Push permitidos", () => {
    expect(
      pushSubscriptionSchema.safeParse({
        ...BASE,
        endpoint: "https://fcm.googleapis.com/fcm/send/abc123",
      }).success,
    ).toBe(true);
    expect(
      pushSubscriptionSchema.safeParse({
        ...BASE,
        endpoint: "https://updates.push.services.mozilla.com/wpush/v2/abc123",
      }).success,
    ).toBe(true);
    expect(
      pushSubscriptionSchema.safeParse({
        ...BASE,
        endpoint: "https://web.push.apple.com/QAbc123",
      }).success,
    ).toBe(true);
    expect(
      pushSubscriptionSchema.safeParse({
        ...BASE,
        endpoint: "https://wns2-bl2p.notify.windows.com/w/?token=abc",
      }).success,
    ).toBe(true);
  });

  it("rechaza HTTP o hosts arbitrarios (anti-SSRF)", () => {
    expect(
      pushSubscriptionSchema.safeParse({
        ...BASE,
        endpoint: "http://fcm.googleapis.com/fcm/send/abc123",
      }).success,
    ).toBe(false);
    expect(
      pushSubscriptionSchema.safeParse({
        ...BASE,
        endpoint: "https://169.254.169.254/latest/meta-data/",
      }).success,
    ).toBe(false);
    expect(
      pushSubscriptionSchema.safeParse({
        ...BASE,
        endpoint: "https://evil.example/push",
      }).success,
    ).toBe(false);
  });
});
