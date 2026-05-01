const CACHE = "pennywise-v7";
const ASSETS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/css/variables.css",
  "/css/base.css",
  "/css/layout.css",
  "/css/components.css",
  "/css/dashboard.css",
  "/css/transactions.css",
  "/css/budgets.css",
  "/css/goals.css",
  "/css/recurring.css",
  "/css/auth.css",
  "/css/accounts.css",
  "/css/networth.css",
  "/css/settings.css",
  "/css/ai.css",
  "/js/app.js",
  "/js/api.js",
  "/js/store.js",
  "/js/utils.js",
  "/js/quickAdd.js",
  "/js/firebase-config.js",
  "/js/auth.js",
  "/js/ai.js",
  "/js/icons.js",
  "/js/pages/dashboard.js",
  "/js/pages/transactions.js",
  "/js/pages/budgets.js",
  "/js/pages/goals.js",
  "/js/pages/recurring.js",
  "/js/pages/settings.js",
  "/js/pages/networth.js",
  "/js/pages/accounts.js",
  "/js/pages/household.js",
  "/js/pages/transfer.js",
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  const url = e.request.url;

  // Skip non-http schemes (chrome-extension://, etc.)
  if (!url.startsWith("http")) return;

  // Skip missing assets — let browser handle the 404 naturally
  if (url.includes("favicon.ico") || url.includes("/icons/")) return;

  // Network-only for API calls — fall back to empty array offline
  if (url.includes("/api/")) {
    e.respondWith(
      fetch(e.request).catch(() =>
        new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } })
      )
    );
    return;
  }

  // Network-first for Firebase / Google CDN
  if (url.includes("gstatic.com") || url.includes("googleapis.com") || url.includes("firebaseapp.com")) {
    e.respondWith(
      fetch(e.request).catch(async () => {
        const cached = await caches.match(e.request);
        return cached || new Response("", { status: 503 });
      })
    );
    return;
  }

  // Cache-first for everything else
  e.respondWith(
    caches.match(e.request).then(async cached => {
      if (cached) return cached;
      try {
        const res = await fetch(e.request);
        if (res && res.status === 200 && e.request.method === "GET") {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      } catch {
        return new Response("Offline", { status: 503 });
      }
    })
  );
});
