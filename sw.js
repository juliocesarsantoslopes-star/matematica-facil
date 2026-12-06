const CACHE = "desafio-v8";
const FILES = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png", "og.png"];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(FILES.map(f =>
        fetch(new Request(f, { cache: "reload" })).then(r => { if (r.ok) return c.put(f, r); }).catch(() => {})
      )))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const u = new URL(e.request.url);
  const font = u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com";
  if (u.origin === location.origin) {
    // Rede primeiro: sempre pega a versão nova quando há internet; usa o cache só offline.
    e.respondWith(
      Promise.race([
        fetch(e.request.url, { cache: "no-cache" }),
        new Promise((_, rej) => setTimeout(rej, 4000))
      ]).then(r => {
        if (r && r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); }
        return r;
      }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(h => h || caches.match("index.html")))
    );
  } else if (font) {
    e.respondWith(
      caches.match(e.request).then(hit => {
        const net = fetch(e.request).then(r => {
          if (r && (r.ok || r.type === "opaque")) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); }
          return r;
        }).catch(() => hit);
        return hit || net;
      })
    );
  }
});
