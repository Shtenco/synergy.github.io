'use strict';

const CACHE_PREFIX = 'synergy-lead-radar-shell-';
const CACHE_NAME = CACHE_PREFIX + 'v1';
const scopeUrl = new URL(self.registration.scope);
const homeUrl = scopeUrl.href;
const shellUrl = new URL('index.html', scopeUrl).href;
const manifestUrl = new URL('manifest.json', scopeUrl).href;
const publicAssetUrls = [
  '../../assets/portal-theme-system.css',
  '../../assets/portal-theme-switch.css',
  '../../assets/portal-premium.css',
  '../../assets/portal-sitemap.css',
  '../../assets/portal-theme-switch.js',
  '../../assets/pages-runtime.js',
  '../finance/icons/logo.svg',
].map(path => new URL(path, scopeUrl).href);
const allowedUrls = new Set([homeUrl, shellUrl, manifestUrl, ...publicAssetUrls]);
const shellRequests = [...allowedUrls].map(url => new Request(url, { credentials: 'omit' }));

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
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scopeUrl.origin || !allowedUrls.has(url.href)) return;
  if (/\/(?:api|ws)(?:\/|$)/i.test(url.pathname)) return;

  event.respondWith(fetch(new Request(url.href, { credentials: 'omit', cache: 'no-cache' })).then(response => {
    if (response.ok && response.type === 'basic') {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(url.href, copy)));
    }
    return response;
  }).catch(() => caches.match(url.href).then(cached => cached || ([homeUrl, shellUrl].includes(url.href) ? caches.match(shellUrl) : Promise.reject(new Error('Offline asset not cached'))))));
});
