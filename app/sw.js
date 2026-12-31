// Garde l'appli sur l'appareil. La version est calculée par outils/version.mjs.
const VERSION = '99db77839ba1', FICHIERS = ['./', 'version.js', 'feries.js', 'moteur.js', 'nuages.js', 'mega.js', 'phrases.js', 'planner.js', 'synchro.js', 'art.js', 'peintre.js', 'scene.js', 'manifest.webmanifest', 'rubik-400.woff2', 'rubik-500.woff2', 'rubik-700.woff2', 'icone-192.png', 'icone-512.png', 'icone-ios.png'];
self.addEventListener('install', e => e.waitUntil(caches.open('planner-' + VERSION).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('planner-') && k !== 'planner-' + VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const cle = e.request.mode === 'navigate' ? './' : u.pathname;
  e.respondWith(caches.open('planner-' + VERSION).then(c => c.match(cle)).then(r => r || fetch(e.request)));
});
