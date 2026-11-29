/* Frakoblet bruk. Egne filer hentes fra nett først, så oppdateringer kommer fram; hurtiglageret er reserve. */
const CACHE="femte-maske-1";
const PDF="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
const OWN=["./","index.html","data.js","verktoy.js","diagram.js","ark.js","manifest.webmanifest","icon.svg","icon-180.png"];
const EXT=[PDF+"pdf.min.js",PDF+"pdf.worker.min.js","https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700&family=Figtree:wght@400;500;600&display=swap"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(async c=>{
  await c.addAll(OWN);
  await Promise.allSettled(EXT.map(u=>fetch(u,{mode:"no-cors"}).then(r=>c.put(u,r))));
  self.skipWaiting();
})));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET") return;
  const url=new URL(e.request.url), own=url.origin===location.origin;
  if(!own&&!/^(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com)$/.test(url.hostname)) return;
  const keep=r=>{if(r.ok||r.type==="opaque"){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r};
  e.respondWith(own
    ?fetch(e.request,{cache:"no-cache"}).then(keep).catch(()=>caches.match(e.request,{ignoreSearch:true}))
    :caches.match(e.request).then(hit=>hit||fetch(e.request).then(keep)));
});
