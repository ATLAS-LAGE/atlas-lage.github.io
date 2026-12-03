// ATLAS Lage – Offline-Speicher der App selbst (die Karten liegen getrennt im App-Speicher).
// Bei jeder neuen Version die Nummer erhöhen, damit Geräte die neue Fassung übernehmen.
const CACHE = 'atlas-lage-v1';
const DATEIEN = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Zuerst aus dem Speicher (funktioniert ohne Netz), im Hintergrund bei Netz aktualisieren.
self.addEventListener('fetch', function(e){
  const r = e.request;
  if(r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(function(c){
      return c.match(r, { ignoreSearch: true }).then(function(treffer){
        const netz = fetch(r).then(function(antwort){
          if(antwort && antwort.ok) c.put(r, antwort.clone());
          return antwort;
        }).catch(function(){ return null; });
        if(treffer) return treffer;
        return netz.then(function(a){
          if(a) return a;
          if(r.mode === 'navigate') return c.match('./index.html');
          return new Response('', { status: 504 });
        });
      });
    })
  );
});
