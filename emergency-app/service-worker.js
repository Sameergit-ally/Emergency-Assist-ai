// ============================================================
// SERVICE WORKER - emergency-app/service-worker.js
// This file makes the app work OFFLINE by saving (caching)
// all important files to the browser's local storage.
// ============================================================

// The name of our "cache bucket" where we save all files
const CACHE_NAME = 'emergency-app-v1';

// List of all files we want to save for offline use
const FILES_TO_CACHE = [
  './',
  './index.html',
  './style.css',
  './script.js',
  './data.json',
  './manifest.json'
];

// ============================================================
// EVENT: install
// This runs ONCE when the service worker is first installed.
// We use this to download and save all the files.
// ============================================================
self.addEventListener('install', (event) => {
  console.log('[ServiceWorker] Installing...');

  // waitUntil tells the browser: "don't finish installing until this is done"
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[ServiceWorker] Caching all app files');
      // Add all files in our list to the cache
      return cache.addAll(FILES_TO_CACHE);
    })
  );

  // Activate the new service worker immediately (don't wait)
  self.skipWaiting();
});

// ============================================================
// EVENT: activate
// This runs after install. We clean up any OLD caches here.
// ============================================================
self.addEventListener('activate', (event) => {
  console.log('[ServiceWorker] Activating...');

  event.waitUntil(
    // Get a list of all existing caches
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          // If a cache name doesn't match our current one, delete it
          if (cacheName !== CACHE_NAME) {
            console.log('[ServiceWorker] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );

  // Take control of all open browser tabs immediately
  self.clients.claim();
});

// ============================================================
// EVENT: fetch
// This runs every time the browser requests a file (HTML, CSS, etc.)
// We intercept the request and try to serve from CACHE first.
// If not in cache, we try the network.
// ============================================================
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // If we found the file in cache, return it (works OFFLINE!)
      if (cachedResponse) {
        return cachedResponse;
      }

      // If not in cache, try to fetch from the network
      return fetch(event.request).then((networkResponse) => {
        // If we got a valid response, save it to cache for next time
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone(); // We need to clone it before caching
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      }).catch(() => {
        // If both cache AND network fail, show a simple offline page
        console.warn('[ServiceWorker] Fetch failed for:', event.request.url);
      });
    })
  );
});
