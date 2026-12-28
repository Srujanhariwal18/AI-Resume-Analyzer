// Only immutable app code, fonts and language files are eligible. Never cache API calls or user input.
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) =>
        cache.addAll(
          urls.filter(
            (u) =>
              !u.startsWith("/ocr/") &&
              !u.startsWith("/language/") &&
              !u.startsWith("/assets/device.worker-"),
          ),
        ),
      ),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith("careerlens-") && name !== cacheName)
          await caches.delete(name);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const request = event.request,
    url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== location.origin ||
    url.search ||
    url.pathname.startsWith("/api")
  )
    return;
  const path = url.pathname === "/" ? "/index.html" : url.pathname;
  if (!urls.includes(path)) return;
  event.respondWith(
    caches
      .open(cacheName)
      .then((cache) => cache.match(path))
      .then(async (r) => {
        if (r) return r;
        const response = await fetch(request);
        if (
          response.ok &&
          !response.headers.get("content-type")?.includes("text/html")
        ) {
          const copy = response.clone();
          await caches
            .open(cacheName)
            .then((cache) => cache.put(path, copy))
            .catch(() => {});
        }
        return response;
      }),
  );
});
