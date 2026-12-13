// Service worker PANGNUSA: selalu ambil versi terbaru dari internet,
// dan pakai salinan terakhir yang tersimpan kalau sedang offline.
const CACHE = 'pangnusa'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return
  // Semua halaman isinya index.html yang sama (aplikasi satu halaman), jadi disimpan dengan satu kunci.
  const kunci = req.mode === 'navigate' ? '/' : req

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const salinan = res.clone()
          caches.open(CACHE).then((c) => c.put(kunci, salinan))
        }
        return res
      })
      .catch(() => caches.match(kunci).then((r) => r ?? Response.error())),
  )
})
