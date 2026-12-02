const CACHE_NAME = "imposter-pwa-v6";
const APP_SHELL_URL = new URL("./", self.registration.scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const shellResponse = await fetch(APP_SHELL_URL);
    if (!shellResponse.ok) throw new Error(`Failed to cache app shell: ${shellResponse.status}`);
    const html = await shellResponse.clone().text();
    await cache.put(APP_SHELL_URL, shellResponse);
    const assetUrls = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
      .map((match) => new URL(match[1], APP_SHELL_URL))
      .filter((url) => url.origin === self.location.origin)
      .map((url) => url.href);
    const workerUrls = [];
    await Promise.all(assetUrls.map(async (url) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Failed to cache app asset: ${url}`);
      const workerReferences = url.endsWith(".js")
        ? [...(await response.clone().text()).matchAll(/(?:\.\/)?qr-scanner-worker\.min-[\w-]+\.js/g)]
        : [];
      await cache.put(url, response);
      workerReferences.forEach(([workerUrl]) => workerUrls.push(new URL(workerUrl, url).href));
    }));
    if (!workerUrls.length) throw new Error("Failed to locate the QR scanner worker in app assets.");
    await Promise.all([...new Set(workerUrls)].map(async (url) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Failed to cache QR scanner worker: ${url}`);
      await cache.put(url, response);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames
      .filter((name) => name.startsWith("imposter-pwa-") && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);
  if (request.method !== "GET" || requestUrl.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cachedResponse = await cache.match(request);
    if (cachedResponse) return cachedResponse;

    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch (error) {
      if (request.mode === "navigate") {
        const appShell = await cache.match(APP_SHELL_URL);
        if (appShell) return appShell;
      }
      throw error;
    }
  })());
});
