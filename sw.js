/* קבצי האפליקציה: רשת קודם, מטמון כגיבוי. מוחק רק מטמונים של עצמו (צייד הדירות יושב באותו דומיין). */
const PRE = "board-", VERSION = PRE + "20261230194818";
const SHELL = ["./", "app.js", "app.css", "font.css", "manifest.webmanifest", "vendor/supabase.js", "fonts/hebrew.woff2", "fonts/latin.woff2", "icons/192.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PRE) && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request).then(r => r ?? caches.match("./"))));
});
