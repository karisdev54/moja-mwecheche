// Offline page, cached app files, and phone push alerts.
const OFFLINE = "offline-v5";
const FILES = "files-v1";
const MAX_FILES = 150;

// Never cache on your own computer or local network, so development never shows old code
const DEV = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(self.location.hostname);

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(OFFLINE).then((c) => c.add("/offline.html")).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== OFFLINE && k !== FILES).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function remember(request, response) {
  const cache = await caches.open(FILES);
  await cache.put(request, response);
  const keys = await cache.keys();
  if (keys.length > MAX_FILES) await Promise.all(keys.slice(0, keys.length - MAX_FILES).map((k) => cache.delete(k)));
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match("/offline.html").then((r) => r || Response.error())));
    return;
  }

  // Built app files have a fingerprint in their name, so a saved copy is always the right one
  if (!DEV && url.origin === self.location.origin && url.pathname.startsWith("/_next/static/")) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) e.waitUntil(remember(req, res.clone()));
            return res;
          })
      )
    );
  }
});

self.addEventListener("push", (e) => {
  let data = {};
  try {
    data = e.data ? e.data.json() : {};
  } catch {
    data = { title: "KEY AND GO", body: e.data ? e.data.text() : "" };
  }
  e.waitUntil(
    self.registration.showNotification(data.title || "KEY AND GO", {
      body: data.body || "",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: data.tag || undefined,
      data: { href: data.href || "/dashboard" },
    })
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const raw = e.notification.data && e.notification.data.href;
  const href = typeof raw === "string" && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/dashboard";
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ("focus" in c) {
          return c.focus().then(() => ("navigate" in c ? c.navigate(href) : undefined)).catch(() => self.clients.openWindow(href));
        }
      }
      return self.clients.openWindow(href);
    })
  );
});