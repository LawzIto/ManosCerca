// Service worker de ManosCerca: recibe notificaciones push y abre su enlace al tocarlas.
// El payload lo envía la Edge Function `send-push`: { title, body, link, tag }.

const OFFLINE_CACHE = "manoscerca-offline-v1";
self.addEventListener("install", (event) => event.waitUntil((async () => {
  const cache = await caches.open(OFFLINE_CACHE);
  await cache.add("/sin-conexion.html");
  await self.skipWaiting();
})()));
self.addEventListener("fetch", (event) => {
  if (event.request.mode === "navigate" && event.request.method === "GET") {
    event.respondWith(fetch(event.request).catch(async () =>
      (await caches.match("/sin-conexion.html")) || Response.error()));
  }
});
self.addEventListener("activate", (event) => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter((key) => key !== OFFLINE_CACHE).map((key) => caches.delete(key)));
  await self.clients.claim();
})()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: event.data?.text() };
  }

  event.waitUntil(
    self.registration.showNotification(data.title || "ManosCerca", {
      body: data.body || undefined,
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      tag: data.tag,
      data: { link: data.link || "/notificaciones" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const parsed = new URL(event.notification.data?.link || "/notificaciones", self.location.origin);
  const url = parsed.origin === self.location.origin
    ? parsed
    : new URL("/notificaciones", self.location.origin);

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      // Reutiliza una pestaña abierta de la app si la hay.
      const client = windows.find((w) => new URL(w.url).origin === url.origin);
      if (client) {
        await client.focus();
        return client.navigate(url.href);
      }
      return self.clients.openWindow(url.href);
    })(),
  );
});
