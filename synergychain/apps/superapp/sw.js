'use strict';
const CACHE_PREFIX = 'sinergy-superapp-shell-';
const CACHE_NAME = CACHE_PREFIX + 'v3';
const scopeUrl = new URL(self.registration.scope);
const shell = {
  index: new URL('index.html', scopeUrl).href,
  manifest: new URL('manifest.json', scopeUrl).href,
  catalog: new URL('catalog-manifest.js', scopeUrl).href,
};
const shellRequests = [shell.index, shell.manifest, shell.catalog].map(url => new Request(url, { credentials: 'omit' }));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(shellRequests)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(
    names.filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME).map(name => caches.delete(name))
  )));
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== scopeUrl.origin || !url.pathname.startsWith(scopeUrl.pathname)) return;
  if (/\/(?:api|ws)(?:\/|$)/i.test(url.pathname)) return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match(shell.index)));
    return;
  }

  if (url.href === shell.index || url.href === shell.manifest || url.href === shell.catalog) {
    event.respondWith(caches.match(url.href).then(cached => cached || fetch(new Request(url.href, { credentials: 'omit' }))));
  }
});
