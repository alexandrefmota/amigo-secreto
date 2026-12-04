// Service worker simples: guarda a casca do app pra abrir rápido; dados sempre vêm da internet.
const CACHE = 'amigo-secreto-v4';
const SHELL = ['./', './index.html', './app.js', './config.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Bibliotecas do Firebase e fontes têm versão fixa: guarda e usa direto (abre muito mais rápido)
  if (/gstatic\.com\/firebasejs\/|fonts\.(googleapis|gstatic)\.com/.test(u.href)) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { const c = r.clone(); caches.open(CACHE).then((ca) => ca.put(e.request, c)); return r; })));
    return;
  }
  if (u.origin !== location.origin) return;
  // Rede primeiro (sempre a versão mais nova); sem internet, usa a cópia guardada.
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { const c = r.clone(); caches.open(CACHE).then((ca) => ca.put(e.request, c)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
