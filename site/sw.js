// Guarda o app e os jogos no celular: abrem sem internet. Os vídeos nunca são guardados.
const VERSAO = '__VERSAO__', CACHE = 'kaleo-' + VERSAO, dev = VERSAO.startsWith('__');
const BASE = [...['01', '02', '07', '08', '09', '10', '11', '13', '14', '17', '19', '21', '22'].map(n => `capas/${n}.jpg`), './', 'app.css', 'app.js', 'jogos.js', 'manifest.webmanifest', 'jogos/img.json', 'icones/logo.png', 'icones/192.png', ...['baloes', 'sombra', 'meias', 'esconde', 'banda', 'quebra'].map(n => `jogos/capas/${n}.jpg`), ...['ceu', 'muro', 'varal', 'quintal', 'palco'].map(n => `jogos/img/fundo_${n}.jpg`),
  ...['move', 'pop', 'conta1', 'conta2', 'conta3', 'conta4', 'conta5', 'certo', 'nao', 'achei', 'pula', 'festa', 'xilo1', 'xilo2', 'xilo3', 'xilo4', 'xilo5', 'xilo6', 'tambor', 'latido', 'chocalho', 'sapo', 'base', 'tema'].map(n => `jogos/som/${n}.mp3`)];

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE), m = await (await fetch('jogos/img.json', { cache: 'no-cache' })).json();
  await c.addAll([...BASE, ...Object.keys(m).map(n => `jogos/img/${n}.webp`)].map(u => new Request(u, { cache: 'no-cache' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('kaleo-') && k !== CACHE) await caches.delete(k); await self.clients.claim(); })()));

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.mp4') || e.request.headers.has('range')) return;
  const lista = u.pathname.endsWith('/dados.json');
  e.respondWith((async () => {
    const c = await caches.open(CACHE), g = await c.match(e.request, { ignoreSearch: true });
    if (g && !lista && !dev) return g;
    try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch (erro) { if (g) return g; if (e.request.mode === 'navigate') { const i = await c.match('./'); if (i) return i; } throw erro; }
  })());
});
