import { z } from "zod";

const ALLOWED_PUSH_HOST =
  /^(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/i;

export const pushSubscriptionSchema = z.object({
  endpoint: z
    .url({ protocol: /^https$/ })
    .max(1000)
    .refine(
      (value) => {
        try {
          return ALLOWED_PUSH_HOST.test(new URL(value).hostname);
        } catch {
          return false;
        }
      },
      "Proveedor de notificaciones no permitido",
    ),
  p256dh: z.string().min(1).max(200),
  auth: z.string().min(1).max(100),
  userAgent: z.string().max(300).optional(),
});

export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;
