/* Service Worker for 泛函分析49题 · 手机刷题 (100% offline cache + safe auto-update) */
const CACHE_NAME = "fa49-pwa-v3";

const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./sw.js",
  "./app.css",
  "./app.js",
  "./data.js",
  "./katex.bundle.css",
  "./katex.bundle.js",
  "./apple-touch-icon.png",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes("/api/")) return;

  // Navigation requests: Network-First with offline fallback to cached ./index.html
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).then((resp) => {
        if (resp && resp.status === 200 && resp.type === "basic") {
          const isAppShell = url.pathname.endsWith("/") || url.pathname.endsWith("/index.html");
          if (isAppShell) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put("./index.html", copy));
          }
        }
        return resp;
      }).catch(() => caches.match("./index.html").then((c) => c || caches.match("./")))
    );
    return;
  }

  // Immutable assets (PNG icons): Cache-First
  if (/\.(png|jpg|jpeg|webp|svg|ico|woff2)$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((resp) => {
          if (resp && resp.status === 200 && resp.type === "basic") {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return resp;
        });
      })
    );
    return;
  }

  // App code & data (.js, .css, .json): Network-First with offline cache fallback
  event.respondWith(
    fetch(req, { cache: "no-cache" }).then((resp) => {
      if (resp && resp.status === 200 && resp.type === "basic") {
        const copy = resp.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
      }
      return resp;
    }).catch(() => caches.match(req))
  );
});
