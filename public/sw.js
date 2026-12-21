// Service worker mínimo: permite instalar Pidewat en el celular y recibir avisos de pedidos nuevos.
// No guarda nada en caché para que el dueño siempre vea sus datos al día.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});

// Aviso de pedido nuevo (lo manda el servidor cuando un cliente hace un pedido)
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Pedido nuevo en Pidewat", {
    body: d.body || "Abre Pidewat para verlo.",
    tag: d.tag || "pidewat",
    renotify: true,
    requireInteraction: true,
    vibrate: [200, 100, 200, 100, 200],
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    data: { url: d.url || "/panel/pedidos" },
  }));
});

// Al tocar el aviso: si Pidewat ya está abierto, se va a Pedidos ahí mismo; si no, lo abre
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "/panel/pedidos", self.location.origin).href;
  e.waitUntil((async () => {
    const abiertas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of abiertas) {
      if (new URL(c.url).origin === self.location.origin && "focus" in c) {
        await c.focus();
        if ("navigate" in c) await c.navigate(url).catch(() => {});
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});
