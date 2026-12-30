// Service worker: lets the site open without internet.
// vite.config.ts fills in ASSETS with the built file names.
const ASSETS = __ASSETS__;
const VERSION = '__VERSION__';
const CACHE = `sichos-${VERSION}`;
const FONTS = 'sichos-fonts';
const PAGES = ['/', '/how-it-works'];
const SLOW_NETWORK_MS = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([...ASSETS, '/favicon.svg', '/manifest.webmanifest']);
    await Promise.all(PAGES.map(async (page) => {
      const response = await fetch(page, { cache: 'reload' });
      if (!response.ok) throw new Error(`Could not save ${page}`);
      await savePage(cache, page, response);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith('sichos-') && name !== CACHE && name !== FONTS)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(savedFirst(request, FONTS));
  } else if (url.origin !== self.location.origin) {
    return; // accounts and progress always go straight to the server
  } else if (request.mode === 'navigate') {
    const page = url.pathname.replace(/\/+$/, '') || '/';
    if (PAGES.includes(page)) event.respondWith(latestPage(event, page));
  } else if (ASSETS.includes(url.pathname) || url.pathname.startsWith('/assets/')) {
    event.respondWith(savedFirst(request, CACHE));
  } else if (url.pathname === '/favicon.svg') {
    event.respondWith(fetch(request).catch(() => caches.match('/favicon.svg')));
  }
});

// A page saved from a redirect can't answer a navigation, so store a clean copy
async function savePage(cache, page, response) {
  await cache.put(page, new Response(await response.blob(), { headers: response.headers }));
}

// Online visitors always get the newest page; the saved one covers no or slow internet
async function latestPage(event, page) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(page);
  const fresh = fetch(event.request).then((response) => {
    if (response.ok) event.waitUntil(savePage(cache, page, response.clone()));
    return response;
  });
  if (!saved) return fresh;
  const slow = new Promise((resolve) => setTimeout(resolve, SLOW_NETWORK_MS, saved));
  return Promise.race([fresh.catch(() => saved), slow]);
}

async function savedFirst(request, name) {
  const cache = await caches.open(name);
  const saved = await cache.match(request, { ignoreVary: true });
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok || response.type === 'opaque') await cache.put(request, response.clone());
  return response;
}
