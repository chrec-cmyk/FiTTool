/* FiTTool 1.0. Only public app files enter this cache; diary data stays in its encrypted local vault. */
'use strict';
const BASE = new URL('./', self.location.href);
const VERSION = '2027-01-01-live-1';
const CACHE_PREFIX = 'fittool-app:' + encodeURIComponent(BASE.pathname) + ':';
const CACHE_NAME = CACHE_PREFIX + VERSION;
const INDEX = new URL('index.html', BASE).href;
const ASSETS = ['index.html', 'barcode.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'].map(path => new URL(path, BASE).href);
const OPTIONAL = ['quagga.min.js','tesseract.min.js','worker.min.js','tesseract-core-lstm.js','tesseract-core-lstm.wasm','eng.traineddata.gz'].map(file=>new URL('vendor/barcode/'+file,BASE).href);
const ALLOWED = new Set([...ASSETS,...OPTIONAL]);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Installation succeeds only when all required public files are available.
    await cache.addAll(ASSETS.map(url => new Request(url, {cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== BASE.origin) return;
  const canonical = new URL(url.pathname, BASE.origin).href;
  const isEntry = canonical === BASE.href || canonical === INDEX;
  // Avoid caching unknown URLs, credentials, uploads or any future data endpoints.
  if (!isEntry && !ALLOWED.has(canonical)) return;
  const cacheKey = isEntry ? INDEX : canonical;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      // Fresh HTML on the next visit, without reloading the currently open page.
      const response = await fetch(request, {cache:'no-store', signal:controller.signal});
      if (response.ok && response.type !== 'opaque') {
        try { await cache.put(cacheKey, response.clone()); } catch (_) { /* A full app cache must not block a working online response. */ }
        return response;
      }
      const cached = await cache.match(cacheKey);
      return cached || response;
    } catch (_) {
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
      return new Response('FiTTool ist noch nicht offline verfügbar. Bitte einmal mit Internet öffnen.', {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    } finally {
      clearTimeout(timer);
    }
  })());
});
