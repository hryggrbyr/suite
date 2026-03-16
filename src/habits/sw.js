// suite/src/habits/sw.js
// Service Worker for Habit Tracker PWA

const CACHE_NAME = "habits-app-v1";
const STATIC_CACHE = "habits-static-v1";
const DYNAMIC_CACHE = "habits-dynamic-v1";

// Habit Tracker app scope
const APP_SCOPE = "/habits/";

// Static assets to cache
const STATIC_ASSETS = [
  "/",
  "/habits/",
  "/habits/index.html",
  "/habits/create.html",
  "/habits/edit.html",
  "/assets/css/global.css",
  "/assets/js/main.js",
  "/assets/icons/icon-192.png",
  "/assets/icons/icon-512.png",
  "/favicon.ico",
];

// Install event - cache static assets
self.addEventListener("install", (event) => {
  console.log("[Habits SW] Installing...");
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => {
        console.log("[Habits SW] Caching static assets");
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => self.skipWaiting()),
  );
});

// Activate event - clean old caches
self.addEventListener("activate", (event) => {
  console.log("[Habits SW] Activating...");
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) => name !== STATIC_CACHE && name !== DYNAMIC_CACHE)
            .map((name) => caches.delete(name)),
        );
      })
      .then(() => self.clients.claim()),
  );
});

// Fetch event - handle requests
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== "GET") {
    return;
  }

  // Skip requests outside our scope
  if (!url.pathname.startsWith(APP_SCOPE)) {
    return;
  }

  // Handle static assets - cache-first
  if (STATIC_ASSETS.some((asset) => url.pathname.includes(asset))) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // Handle API requests - network-first with cache fallback
  if (url.pathname.includes("api.github.com")) {
    event.respondWith(networkFirstWithCache(request, DYNAMIC_CACHE));
    return;
  }

  // Handle other requests - network-first
  event.respondWith(networkFirst(request));
});

// Cache-first strategy
async function cacheFirst(request, cacheName) {
  const cachedResponse = await caches.match(request);
  if (cachedResponse) {
    return cachedResponse;
  }

  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    return new Response("Offline", { status: 503 });
  }
}

// Network-first with cache fallback
async function networkFirstWithCache(request, cacheName) {
  const cachedResponse = await caches.match(request);

  const fetchPromise = fetch(request)
    .then(async (networkResponse) => {
      if (networkResponse.ok) {
        const cache = await caches.open(cacheName);
        cache.put(request, networkResponse.clone());
      }
      return networkResponse;
    })
    .catch(() => cachedResponse || new Response("Offline", { status: 503 }));

  if (cachedResponse) {
    return fetchPromise.catch(() => cachedResponse);
  }

  return fetchPromise;
}

// Network-first strategy
async function networkFirst(request) {
  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    return caches.match(request);
  }
}

// Handle messages from clients
self.addEventListener("message", (event) => {
  if (event.data === "skipWaiting") {
    self.skipWaiting();
  }
});
