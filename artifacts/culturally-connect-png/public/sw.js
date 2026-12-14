const STATIC_CACHE = "ccpng-static-v2";
const PUBLIC_API_CACHE = "ccpng-public-api-v2";
const PRECACHE = ["/", "/map", "/manifest.json", "/icon-192.png", "/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const oldCaches = ["static-v1", "api-v1", "culturally-connect-png-v1"];
    await Promise.all(oldCaches.map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function cacheResponse(cache, request, response) {
  if (response.ok) {
    try {
      await cache.put(request, response.clone());
    } catch {
      // A cache failure should not suppress a successful network response.
    }
  }
  return response;
}

async function loadPublicApi(request) {
  const cache = await caches.open(PUBLIC_API_CACHE);
  try {
    return await cacheResponse(cache, request, await fetch(request));
  } catch {
    return (await cache.match(request)) ?? new Response(
      JSON.stringify({ error: "Offline — cached data unavailable" }),
      { status: 503, headers: { "Content-Type": "application/json" } },
    );
  }
}

async function loadNavigation(request) {
  const cache = await caches.open(STATIC_CACHE);
  try {
    return await cacheResponse(cache, request, await fetch(request));
  } catch {
    return (await cache.match(request)) ?? (await cache.match("/")) ?? Response.error();
  }
}

async function loadAsset(request) {
  const cache = await caches.open(STATIC_CACHE);
  return (await cache.match(request)) ?? cacheResponse(cache, request, await fetch(request));
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/api/")) {
    // These province records are identical for all sessions. Moderation,
    // conversations and authentication always use the network.
    if (/^\/api\/provinces(?:\/[^/]+)?\/?$/.test(url.pathname)) {
      event.respondWith(loadPublicApi(request));
    }
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(loadNavigation(request));
  } else if (url.pathname.startsWith("/assets/") || /\.(?:js|css|png|jpe?g|svg|woff2)$/.test(url.pathname)) {
    event.respondWith(loadAsset(request));
  }
});
