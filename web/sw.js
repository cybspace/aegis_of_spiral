/**
 * Service Worker for Aegis of the Spiral (Zero-Build Static PWA + TMA).
 * - Network-First (2500ms timeout) for app code (.html, .css, .js).
 * - Cache-First for static icons.
 * - Navigation always resolves ./index.html (ignoring query params like ?api=...).
 * - Strict bypass for non-GET and cross-origin requests (GAS / telegram.org).
 */

const CACHE_NAME = 'aegis-spiral-v10';
const NETWORK_TIMEOUT_MS = 4500;

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './assets/jrpg/automaton_idle.png',
  './assets/jrpg/boss_archon_druaga.png',
  './assets/jrpg/boss_drill_warden.png',
  './assets/jrpg/boss_synchro_golem.png',
  './assets/jrpg/elias_cast.png',
  './assets/jrpg/elias_idle.png',
  './assets/jrpg/hero_attack.png',
  './assets/jrpg/hero_block.png',
  './assets/jrpg/hero_idle.png',
  './assets/jrpg/lira_cast.png',
  './assets/jrpg/lira_idle.png',
  './assets/jrpg/mole_idle.png',
  './assets/jrpg/ren_cast.png',
  './assets/jrpg/ren_idle.png',
  './assets/jrpg/rune_mage_cast.png',
  './assets/jrpg/rune_mage_idle.png',
  './assets/jrpg/sky_knight_attack.png',
  './assets/jrpg/sky_knight_idle.png',
  './assets/jrpg/slime_idle.png',
  './js/app.js',
  './js/audio/sfx.js',
  './js/data/encounters.js',
  './js/data/heroes.js',
  './js/data/story.js',
  './js/engine/clock.js',
  './js/engine/combat-engine.js',
  './js/engine/rng.js',
  './js/platform/telegram.js',
  './js/render/arena-renderer.js',
  './js/render/iso.js',
  './js/render/jrpg-icons.js',
  './js/render/jrpg-sprites.js',
  './js/render/particles.js',
  './js/render/sumi-characters.js',
  './js/render/sumi-icons.js',
  './js/render/theme-manager.js',
  './js/storage/codex-store.js',
  './js/ui/campfire-scene.js',
  './js/ui/tower-map.js',
  './js/ui/tutorial.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        PRECACHE_ASSETS.map((url) =>
          fetch(url, { cache: 'reload' })
            .then((res) => (res.ok ? cache.put(url, res) : null))
            .catch(() => null),
        ),
      ),
    ),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

function fetchWithTimeout(req, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('SW_TIMEOUT')), timeoutMs);
    const url = typeof req === 'string' ? req : req.url;
    fetch(url, { cache: 'reload' })
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetchWithTimeout('./index.html', NETWORK_TIMEOUT_MS)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html')),
    );
    return;
  }

  if (url.pathname.includes('/icons/')) {
    event.respondWith(
      caches.match(req).then(
        (cached) =>
          cached ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  event.respondWith(
    fetchWithTimeout(req, NETWORK_TIMEOUT_MS)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req)),
  );
});
