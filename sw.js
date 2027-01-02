const C='papatyam-v19';
const APP=['./','./index.html','./manifest.json','./icon.svg','./archive.html','./grammatik.html','./studio.html','./lern.html','./artikel.html','./artikel.css?v=1','./artikel-daten.js?v=1','./artikel.js?v=1'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(APP)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k.startsWith('papatyam-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){let copy=r.clone();caches.open(C).then(c=>c.put(e.request,copy)).catch(()=>{})}return r}).catch(()=>caches.match(e.request).then(async r=>{if(r)return r;if(e.request.mode==='navigate'){const url=new URL(e.request.url);if(url.pathname.endsWith('/artikel.html')){const cached=await caches.match(new URL('./artikel.html',self.location.href));if(cached)return cached}return (await caches.match(new URL('./index.html',self.location.href)))||Response.error()}return Response.error()})));
});

