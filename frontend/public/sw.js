/* eslint-disable no-restricted-globals */
/* Deprem Yardım Ağı — Offline-First Service Worker */
const CACHE_NAME = "deprem-yardim-shell-v1";
const RUNTIME_CACHE = "deprem-yardim-runtime-v1";

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      const urls = ["/", "/panel", "/giris", "/kayit", "/surucu", "/manifest.json"];
      return Promise.allSettled(urls.map((u) => cache.add(u).catch(() => {})));
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME && k !== RUNTIME_CACHE).map((k) => caches.delete(k)))
      )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isNav = request.mode === "navigate";
  const isStatic = url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/_next/");
  const isApi = url.pathname.startsWith("/api/");

  if (isNav || isStatic) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then((cache) =>
        fetch(request)
          .then((res) => {
            if (res.ok && res.type !== "opaqueredirect") {
              try { cache.put(request, res.clone()); } catch (_) {}
            }
            return res;
          })
          .catch(() => cache.match(request).then((cached) => cached || caches.match("/")))
      )
    );
    return;
  }

  if (isApi && request.method === "GET") {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then((cache) =>
        fetch(request)
          .then((res) => {
            if (res.ok) try { cache.put(request, res.clone()); } catch (_) {}
            return res;
          })
          .catch(() => cache.match(request))
      )
    );
    return;
  }

  event.respondWith(fetch(request).catch(() => caches.match(request)));
});
